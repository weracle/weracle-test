/**
 * Weracle Branding Market - Unified Realtime Order & Product Sync Engine
 * ---------------------------------------------------------------------------
 * 공용 모듈 (branding/market.html, management/control_tower.html, login/mypage.html 공용)
 * 1순위: Vercel 보안 API (/api/market-orders, /api/market-products)
 * 2순위: Supabase RLS 직접 연동 (window.sb)
 * 3순위: LocalStorage 안전 폴백 (SQL 미실행 / file:// 로컬 미리보기 시에도 화면 깨짐 방지)
 */
(function (window) {
  'use strict';

  const PIPE_STEPS = ['주문접수', '입금확인', '시안제작중', '배송중', '배송완료'];
  const ALL_STATUSES = ['주문접수', '입금확인', '시안제작중', '배송중', '배송완료', '주문취소'];
  const CARRIERS = ['우체국택배', 'CJ대한통운', '한진택배', '로젠택배', '롯데택배'];
  const LOCAL_ORDERS_KEY = 'weracle_shop_orders';

  const STATUS_STYLE = {
    '주문접수':   { bg: '#fef3c7', color: '#b45309', border: '#fde68a', icon: '📝' },
    '입금확인':   { bg: '#e0f2fe', color: '#0369a1', border: '#bae6fd', icon: '💳' },
    '시안제작중': { bg: '#ede9fe', color: '#6d28d9', border: '#ddd6fe', icon: '🎨' },
    '배송중':     { bg: '#dbeafe', color: '#1d4ed8', border: '#bfdbfe', icon: '🚚' },
    '배송완료':   { bg: '#dcfce7', color: '#15803d', border: '#bbf7d0', icon: '✅' },
    '주문취소':   { bg: '#fee2e2', color: '#b91c1c', border: '#fecaca', icon: '❌' }
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function getTrackingUrl(carrier, trackingNumber) {
    const num = String(trackingNumber || '').replace(/[^0-9a-zA-Z]/g, '');
    if (!num) return '';
    const c = String(carrier || '우체국택배');
    if (c.includes('CJ')) return 'https://trace.cjlogistics.com/next/tracking.html?wblNo=' + encodeURIComponent(num);
    if (c.includes('한진')) return 'https://www.hanjin.com/kor/CMS/DeliveryMgr/WaybillResult.do?mCode=MN038&wblnumText2=' + encodeURIComponent(num);
    if (c.includes('로젠')) return 'https://www.ilogen.com/web/personal/trace/' + encodeURIComponent(num);
    if (c.includes('롯데')) return 'https://www.lotteglogis.com/home/reservation/tracking/linkView?InvNo=' + encodeURIComponent(num);
    return 'https://service.epost.go.kr/trace.RetrieveDomRcvTraceList.comm?sid1=' + encodeURIComponent(num);
  }

  function getActiveSupabase() {
    try { if (window.parent && window.parent !== window && window.parent.sb) return window.parent.sb; } catch (e) {}
    if (window.sb) return window.sb;
    if (window.supabase && window.SUPABASE_CONFIG && window.SUPABASE_CONFIG.url && window.SUPABASE_CONFIG.anonKey) {
      try {
        window.sb = window.supabase.createClient(window.SUPABASE_CONFIG.url, window.SUPABASE_CONFIG.anonKey);
        return window.sb;
      } catch (e) {}
    }
    return null;
  }

  async function getAuthContext() {
    let token = '';
    let user = null;
    let profile = null;

    try { if (window.parent && window.parent !== window && window.parent.currentUser) user = window.parent.currentUser; } catch (e) {}
    try { if (window.parent && window.parent !== window && window.parent.currentProfile) profile = window.parent.currentProfile; } catch (e) {}
    if (!user && window.currentUser) user = window.currentUser;
    if (!profile && window.currentProfile) profile = window.currentProfile;

    let sb = getActiveSupabase();
    if (!sb && isHttpOrigin() && typeof window.initSupabaseConfigOnly === 'function') {
      try {
        sb = await window.initSupabaseConfigOnly();
      } catch (e) {}
    }
    if (sb && sb.auth) {
      try {
        const { data } = await sb.auth.getSession();
        if (data && data.session) {
          token = data.session.access_token || '';
          if (!user && data.session.user) user = data.session.user;
        }
      } catch (e) {}
    }

    if (!token) {
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith('sb-') && k.endsWith('-auth-token')) {
            const parsed = JSON.parse(localStorage.getItem(k) || 'null');
            if (parsed && parsed.access_token) {
              token = parsed.access_token;
              if (!user && parsed.user) user = parsed.user;
              break;
            }
          }
        }
      } catch (e) {}
    }

    // 부모 창이 명시적으로 로그아웃 상태면 오래된 cached_profile 무시
    let parentLoggedOut = false;
    try {
      if (window.parent && window.parent !== window && 'currentUser' in window.parent && window.parent.currentUser === null && !token) {
        parentLoggedOut = true;
      }
    } catch (e) {}

    if (!profile && !parentLoggedOut && (user || token)) {
      try {
        const raw = localStorage.getItem('cached_profile');
        if (raw) profile = JSON.parse(raw);
      } catch (e) {}
    }

    const isAdmin = checkIsAdminLocal(profile, user);
    return { sb, token, user, profile, isAdmin };
  }

  function checkIsAdminLocal(profile, user) {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get('admin') === 'true' || urlParams.get('role') === 'admin') return true;
      if (urlParams.get('admin') === 'false' || urlParams.get('role') === 'user') return false;
    } catch (e) {}
    const email = ((profile && profile.email) || (user && user.email) || '').toLowerCase().trim();
    if (email === 'boheomdapda@gmail.com') return true;
    if (!profile) return false;
    const gradeStr = ((profile.user_grade || '') + ',' + (profile.access_grades || '') + ',' + (profile.role || '')).toLowerCase();
    const grades = gradeStr.split(',').map(s => s.trim()).filter(Boolean);
    return (
      grades.includes('manager') ||
      grades.includes('admin') ||
      grades.includes('m') ||
      grades.includes('관리자') ||
      grades.includes('총괄관리자') ||
      grades.includes('운영자') ||
      profile.team === '관리자' ||
      profile.team === '본사' ||
      profile.is_admin === true
    );
  }

  function normalizeOrder(row) {
    if (!row || typeof row !== 'object') return null;
    const createdRaw = row.created_at || row.createdAt || row.date || new Date().toISOString();
    let dateStr = row.date || '';
    if (!dateStr || /^\d{4}-\d{2}-\d{2}T/.test(dateStr)) {
      try {
        const d = new Date(createdRaw);
        dateStr = isNaN(d.getTime()) ? String(createdRaw) : d.toLocaleString('ko-KR');
      } catch (e) { dateStr = String(createdRaw); }
    }
    let status = row.status || '주문접수';
    if (status === '제작중') status = '시안제작중';
    if (status === '완료') status = '배송완료';

    return {
      id: row.id || ('ORD-' + Date.now()),
      userId: row.user_id || row.userId || '',
      date: dateStr,
      createdAt: createdRaw,
      updatedAt: row.updated_at || row.updatedAt || createdRaw,
      buyerName: row.buyer_name || row.buyerName || '고객',
      buyerPhone: row.buyer_phone || row.buyerPhone || '',
      buyerEmail: row.buyer_email || row.buyerEmail || '',
      buyerCompany: row.buyer_company || row.buyerCompany || '',
      address: row.shipping_address || row.address || '',
      memo: row.shipping_memo || row.memo || '',
      engraveText: row.engrave_text || row.engraveText || '요청 없음',
      payMethod: row.pay_method || row.payMethod || 'vbank',
      paymentStatus: row.payment_status || row.paymentStatus || (['입금확인', '시안제작중', '배송중', '배송완료'].includes(status) ? 'paid' : 'unpaid'),
      items: Array.isArray(row.items) ? row.items : [],
      totalAmount: parseInt(row.total_amount ?? row.totalAmount ?? 0, 10) || 0,
      status: status,
      carrier: row.carrier || '우체국택배',
      trackingNumber: row.tracking_number || row.trackingNumber || '',
      adminMemo: row.admin_memo || row.adminMemo || ''
    };
  }

  function readLocalOrders() {
    try {
      const raw = localStorage.getItem(LOCAL_ORDERS_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr.map(normalizeOrder).filter(Boolean) : [];
    } catch (e) { return []; }
  }

  function writeLocalOrders(list) {
    try {
      localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(list || []));
    } catch (e) {}
  }

  function isHttpOrigin() {
    return window.location.protocol === 'http:' || window.location.protocol === 'https:';
  }

  function isMissingTableError(errMsg) {
    const s = String(errMsg || '').toLowerCase();
    return s.includes('does not exist') || s.includes('could not find the table') || s.includes('42p01') || s.includes('pgrst205');
  }

  // =========================================================================
  // 1. 주문 조회 (scope: 'mine' | 'all')
  // =========================================================================
  async function fetchOrders(scope) {
    const targetScope = scope || 'mine';
    const ctx = await getAuthContext();

    // 1) Primary: Vercel Serverless API (/api/market?resource=orders)
    if (isHttpOrigin() && ctx.token) {
      try {
        const res = await fetch('/api/market?resource=orders&scope=' + encodeURIComponent(targetScope), {
          method: 'GET',
          headers: { 'Authorization': 'Bearer ' + ctx.token }
        });
        if (res.ok) {
          const json = await res.json();
          if (json && json.success && Array.isArray(json.orders)) {
            const normalized = json.orders.map(normalizeOrder).filter(Boolean);
            if (targetScope === 'all') writeLocalOrders(normalized);
            return { orders: normalized, source: 'api', needsSql: false, isAdmin: !!json.isAdmin };
          }
        } else {
          const errJson = await res.json().catch(() => ({}));
          if (isMissingTableError(errJson.error)) {
            return { orders: readLocalOrders(), source: 'local', needsSql: true, error: errJson.error };
          }
        }
      } catch (e) {}
    }

    // 2) Fallback: Direct Supabase RLS Query
    if (ctx.sb && ctx.user && ctx.user.id) {
      try {
        let q = ctx.sb.from('market_orders').select('*').order('created_at', { ascending: false }).limit(300);
        if (targetScope !== 'all') {
          q = q.eq('user_id', ctx.user.id);
        }
        const { data, error } = await q;
        if (!error && Array.isArray(data)) {
          const normalized = data.map(normalizeOrder).filter(Boolean);
          if (targetScope === 'all') writeLocalOrders(normalized);
          return { orders: normalized, source: 'supabase', needsSql: false, isAdmin: ctx.isAdmin };
        }
        if (error && isMissingTableError(error.message || error.code)) {
          return { orders: readLocalOrders(), source: 'local', needsSql: true, error: error.message };
        }
      } catch (e) {}
    }

    // 3) Fallback: Local Cache (filtered by user if 'mine' and logged in)
    let local = readLocalOrders();
    if (targetScope === 'mine' && ctx.user && ctx.user.id) {
      const mine = local.filter(o => !o.userId || o.userId === ctx.user.id || (ctx.profile && o.buyerPhone && o.buyerPhone === ctx.profile.phone));
      local = mine;
    }
    return { orders: local, source: 'local', needsSql: false, isAdmin: ctx.isAdmin };
  }

  // =========================================================================
  // 2. 고객 신규 주문 생성
  // =========================================================================
  async function createOrder(orderPayload) {
    const ctx = await getAuthContext();
    const norm = normalizeOrder(Object.assign({}, orderPayload, {
      userId: (ctx.user && ctx.user.id) || '',
      buyerEmail: (ctx.user && ctx.user.email) || (ctx.profile && ctx.profile.email) || '',
      status: '주문접수',
      paymentStatus: 'unpaid'
    }));

    // 1) Primary: Vercel Serverless API
    if (isHttpOrigin() && ctx.token) {
      try {
        const res = await fetch('/api/market?resource=orders', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + ctx.token
          },
          body: JSON.stringify(norm)
        });
        if (res.ok) {
          const json = await res.json();
          if (json && json.success && json.order) {
            const saved = normalizeOrder(json.order);
            const cache = readLocalOrders().filter(o => o.id !== saved.id);
            cache.unshift(saved);
            writeLocalOrders(cache);
            return { success: true, order: saved, source: 'api' };
          }
        } else {
          const errJson = await res.json().catch(() => ({}));
          if (!isMissingTableError(errJson.error) && res.status >= 400 && res.status < 500) {
            return { success: false, error: errJson.error || '주문 접수에 실패했습니다.' };
          }
        }
      } catch (e) {}
    }

    // 2) Fallback: Direct Supabase RLS Insert
    if (ctx.sb && ctx.user && ctx.user.id) {
      try {
        const dbRow = {
          id: norm.id,
          user_id: ctx.user.id,
          buyer_name: norm.buyerName,
          buyer_phone: norm.buyerPhone,
          buyer_email: norm.buyerEmail,
          buyer_company: norm.buyerCompany,
          shipping_address: norm.address,
          shipping_memo: norm.memo,
          engrave_text: norm.engraveText,
          pay_method: norm.payMethod,
          payment_status: 'unpaid',
          items: norm.items,
          total_amount: norm.totalAmount,
          status: '주문접수',
          carrier: norm.carrier || '우체국택배',
          tracking_number: ''
        };
        const { data, error } = await ctx.sb.from('market_orders').insert(dbRow).select('*').single();
        if (!error && data) {
          const saved = normalizeOrder(data);
          const cache = readLocalOrders().filter(o => o.id !== saved.id);
          cache.unshift(saved);
          writeLocalOrders(cache);
          return { success: true, order: saved, source: 'supabase' };
        }
      } catch (e) {}
    }

    // 3) Local Fallback
    const cache = readLocalOrders().filter(o => o.id !== norm.id);
    cache.unshift(norm);
    writeLocalOrders(cache);
    return { success: true, order: norm, source: 'local' };
  }

  // =========================================================================
  // 3. 주문 단계/송장 업데이트 (관리자 단계 전환 & 고객 주문접수 취소)
  // =========================================================================
  async function updateOrder(orderId, patch) {
    const ctx = await getAuthContext();
    const payload = Object.assign({ orderId: orderId }, patch);

    // 1) Primary: Vercel Serverless API
    if (isHttpOrigin() && ctx.token) {
      try {
        const res = await fetch('/api/market?resource=orders', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + ctx.token
          },
          body: JSON.stringify(payload)
        });
        if (res.ok) {
          const json = await res.json();
          if (json && json.success && json.order) {
            const saved = normalizeOrder(json.order);
            const cache = readLocalOrders().map(o => o.id === saved.id ? saved : o);
            writeLocalOrders(cache);
            return { success: true, order: saved, source: 'api' };
          }
        } else {
          const errJson = await res.json().catch(() => ({}));
          if (!isMissingTableError(errJson.error) && res.status >= 400 && res.status < 500) {
            return { success: false, error: errJson.error || '상태 변경 권한이 없거나 요청에 실패했습니다.' };
          }
        }
      } catch (e) {}
    }

    // 2) Fallback: Direct Supabase RLS Update
    if (ctx.sb && ctx.user) {
      try {
        const dbPatch = {};
        if (patch.status !== undefined) {
          dbPatch.status = patch.status;
          if (['입금확인', '시안제작중', '배송중', '배송완료'].includes(patch.status)) dbPatch.payment_status = 'paid';
          else if (patch.status === '주문접수') dbPatch.payment_status = 'unpaid';
        }
        if (patch.trackingNumber !== undefined) {
          dbPatch.tracking_number = String(patch.trackingNumber || '').trim();
          if (dbPatch.tracking_number && !dbPatch.status) {
            dbPatch.status = '배송중';
            dbPatch.payment_status = 'paid';
          }
        }
        if (patch.carrier !== undefined) dbPatch.carrier = patch.carrier;
        if (patch.adminMemo !== undefined) dbPatch.admin_memo = patch.adminMemo;

        const { data, error } = await ctx.sb
          .from('market_orders')
          .update(dbPatch)
          .eq('id', orderId)
          .select('*')
          .single();

        if (!error && data) {
          const saved = normalizeOrder(data);
          const cache = readLocalOrders().map(o => o.id === saved.id ? saved : o);
          writeLocalOrders(cache);
          return { success: true, order: saved, source: 'supabase' };
        }
      } catch (e) {}
    }

    // 3) Local Fallback
    const cache = readLocalOrders();
    let updatedOrder = null;
    const nextList = cache.map(o => {
      if (o.id === orderId) {
        updatedOrder = Object.assign({}, o, patch);
        if (patch.trackingNumber && !patch.status && updatedOrder.status !== '배송완료' && updatedOrder.status !== '주문취소') {
          updatedOrder.status = '배송중';
        }
        return updatedOrder;
      }
      return o;
    });
    writeLocalOrders(nextList);
    return { success: true, order: updatedOrder, source: 'local' };
  }

  // =========================================================================
  // 4. 주문 삭제 (관리자 전용)
  // =========================================================================
  async function deleteOrder(orderId) {
    const ctx = await getAuthContext();

    if (isHttpOrigin() && ctx.token) {
      try {
        const res = await fetch('/api/market?resource=orders&orderId=' + encodeURIComponent(orderId), {
          method: 'DELETE',
          headers: { 'Authorization': 'Bearer ' + ctx.token }
        });
        if (res.ok) {
          writeLocalOrders(readLocalOrders().filter(o => o.id !== orderId));
          return { success: true, source: 'api' };
        } else {
          const errJson = await res.json().catch(() => ({}));
          if (!isMissingTableError(errJson.error) && res.status >= 400 && res.status < 500) {
            return { success: false, error: errJson.error || '삭제 권한이 없습니다.' };
          }
        }
      } catch (e) {}
    }

    if (ctx.sb && ctx.user) {
      try {
        const { error } = await ctx.sb.from('market_orders').delete().eq('id', orderId);
        if (!error) {
          writeLocalOrders(readLocalOrders().filter(o => o.id !== orderId));
          return { success: true, source: 'supabase' };
        }
      } catch (e) {}
    }

    writeLocalOrders(readLocalOrders().filter(o => o.id !== orderId));
    return { success: true, source: 'local' };
  }

  // =========================================================================
  // 5. 상품, 이미지 업로드 및 공통 안내 이미지 실시간 DB 동기화 (market_products)
  // =========================================================================
  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target.result);
      reader.onerror = () => reject(new Error('파일을 읽을 수 없습니다.'));
      reader.readAsDataURL(file);
    });
  }

  function loadImageFromSrc(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('이미지를 불러올 수 없습니다.'));
      img.src = src;
    });
  }

  async function compressImageToDataUrl(fileOrDataUrl, opts) {
    const options = opts || {};
    const maxWidth = options.maxWidth || 1400;
    const maxHeight = options.maxHeight || 1400;
    const quality = options.quality || 0.84;

    const rawDataUrl = (typeof fileOrDataUrl === 'string')
      ? fileOrDataUrl
      : await readFileAsDataUrl(fileOrDataUrl);

    if (typeof rawDataUrl !== 'string' || !rawDataUrl.startsWith('data:image/')) {
      return rawDataUrl;
    }
    // GIF 애니메이션이나 SVG는 그대로 유지
    if (rawDataUrl.startsWith('data:image/gif') || rawDataUrl.startsWith('data:image/svg')) {
      return rawDataUrl;
    }

    try {
      const img = await loadImageFromSrc(rawDataUrl);
      let w = img.naturalWidth || img.width || 0;
      let h = img.naturalHeight || img.height || 0;
      if (!w || !h) return rawDataUrl;

      const scale = Math.min(1, maxWidth / w, maxHeight / h);
      const targetW = Math.max(1, Math.round(w * scale));
      const targetH = Math.max(1, Math.round(h * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return rawDataUrl;

      // JPEG 변환 대비 흰 배경이 필요한 경우에만 채움 (WebP는 투명 채널 지원)
      ctx.clearRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);

      let outUrl = '';
      try {
        const webpUrl = canvas.toDataURL('image/webp', quality);
        if (webpUrl && webpUrl.startsWith('data:image/webp')) {
          outUrl = webpUrl;
        }
      } catch (e) {}

      if (!outUrl) {
        const bgCanvas = document.createElement('canvas');
        bgCanvas.width = targetW;
        bgCanvas.height = targetH;
        const bgCtx = bgCanvas.getContext('2d');
        bgCtx.fillStyle = '#ffffff';
        bgCtx.fillRect(0, 0, targetW, targetH);
        bgCtx.drawImage(img, 0, 0, targetW, targetH);
        outUrl = bgCanvas.toDataURL('image/jpeg', quality);
      }

      // 리사이즈가 없었고 원본이 더 작으면 원본 유지
      if (scale === 1 && rawDataUrl.length < outUrl.length) {
        return rawDataUrl;
      }
      return outUrl;
    } catch (e) {
      return rawDataUrl;
    }
  }

  async function uploadImage(fileOrDataUrl, opts) {
    const options = opts || {};
    const folder = options.folder || 'products';
    const compressedDataUrl = await compressImageToDataUrl(fileOrDataUrl, options);

    if (typeof compressedDataUrl !== 'string' || !compressedDataUrl.startsWith('data:image/')) {
      return { success: true, url: compressedDataUrl, source: 'existing' };
    }

    const ctx = await getAuthContext();
    if (isHttpOrigin() && ctx.token) {
      try {
        const res = await fetch('/api/market?resource=upload-image', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + ctx.token
          },
          body: JSON.stringify({
            dataUrl: compressedDataUrl,
            folder: folder
          })
        });
        const json = await res.json().catch(() => ({}));
        if (res.ok && json && json.success && json.url) {
          return { success: true, url: json.url, source: 'storage', path: json.path };
        }
      } catch (e) {}
    }

    return { success: true, url: compressedDataUrl, source: 'inline-compressed' };
  }

  async function fetchProducts() {
    const ctx = await getAuthContext();

    if (isHttpOrigin()) {
      try {
        const res = await fetch('/api/market?resource=products', { method: 'GET' });
        if (res.ok) {
          const json = await res.json();
          if (json && json.success && Array.isArray(json.rows)) {
            return { rows: json.rows, source: 'api', synced: true };
          }
        }
      } catch (e) {}
    }

    if (ctx.sb) {
      try {
        const { data, error } = await ctx.sb
          .from('market_products')
          .select('*')
          .eq('is_active', true)
          .order('sort_order', { ascending: true })
          .order('created_at', { ascending: false });
        if (!error && Array.isArray(data)) {
          return { rows: data, source: 'supabase', synced: true };
        }
      } catch (e) {}
    }

    return { rows: [], source: 'local', synced: false };
  }

  async function saveProduct(productObj) {
    if (!productObj || !productObj.id) {
      return { success: false, error: '상품 ID가 비어 있습니다.' };
    }

    // 로컬 file:// 미리보기 환경에서만 로컬 저장 허용
    if (!isHttpOrigin()) {
      return { success: true, source: 'local', offline: true };
    }

    const ctx = await getAuthContext();
    let lastError = '';
    let lastStatus = 0;
    let needsSql = false;

    const payloadBody = {
      id: productObj.id,
      category: productObj.category || 'binder',
      title: productObj.title || productObj.id,
      data: productObj
    };
    if (productObj.sort_order !== undefined && productObj.sort_order !== null && Number.isFinite(Number(productObj.sort_order))) {
      payloadBody.sort_order = parseInt(productObj.sort_order, 10);
    }

    const bodyJson = JSON.stringify(payloadBody);
    const payloadBytes = new Blob([bodyJson]).size;
    if (payloadBytes > 4.2 * 1024 * 1024) {
      return {
        success: false,
        status: 413,
        source: 'local',
        error: `상품 데이터 용량(${(payloadBytes / (1024 * 1024)).toFixed(2)}MB)이 서버 한도(4.2MB)를 초과했습니다. 이미지를 줄이거나 개수를 줄여주세요.`
      };
    }

    if (ctx.token) {
      try {
        const res = await fetch('/api/market?resource=products', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + ctx.token
          },
          body: bodyJson
        });
        lastStatus = res.status;
        if (res.status === 413) {
          return {
            success: false,
            status: 413,
            source: 'local',
            error: '전송 용량이 서버 한도(4.5MB)를 초과했습니다. 이미지를 줄이거나 다시 업로드해 주세요.'
          };
        }
        const json = await res.json().catch(() => ({}));
        if (res.ok && json && json.success) {
          return { success: true, source: 'api', row: json.row };
        }
        lastError = (json && json.error) || ('서버 오류 (HTTP ' + res.status + ')');
        if (isMissingTableError(lastError)) needsSql = true;
        if (res.status === 401 || res.status === 403) {
          return { success: false, status: res.status, source: 'local', error: lastError };
        }
      } catch (e) {
        lastError = (e && e.message) || '네트워크 통신 오류';
      }
    } else {
      lastError = '관리자 로그인 세션(토큰)이 없습니다. 다시 로그인해 주세요.';
    }

    if (ctx.sb && ctx.user) {
      try {
        const upsertRow = {
          id: productObj.id,
          category: productObj.category || 'binder',
          title: productObj.title || productObj.id,
          data: productObj,
          is_active: true
        };
        if (payloadBody.sort_order !== undefined) {
          upsertRow.sort_order = payloadBody.sort_order;
        }
        const { error } = await ctx.sb
          .from('market_products')
          .upsert(upsertRow, { onConflict: 'id' });
        if (!error) return { success: true, source: 'supabase' };
        lastError = error.message || lastError;
        if (isMissingTableError(error.message)) needsSql = true;
      } catch (e) {
        lastError = (e && e.message) || lastError;
      }
    }

    return {
      success: false,
      source: 'local',
      status: lastStatus,
      needsSql,
      error: lastError || '서버 DB 저장에 실패했습니다.'
    };
  }

  async function deleteProduct(productId) {
    const id = String(productId || '').trim();
    if (!id) return { success: false, error: '삭제할 상품 ID가 없습니다.' };

    if (!isHttpOrigin()) {
      return { success: true, source: 'local', offline: true, deletedId: id };
    }

    const ctx = await getAuthContext();
    let lastError = '';
    let lastStatus = 0;
    let needsSql = false;

    if (ctx.token) {
      try {
        const res = await fetch('/api/market?resource=products&id=' + encodeURIComponent(id), {
          method: 'DELETE',
          headers: { 'Authorization': 'Bearer ' + ctx.token }
        });
        lastStatus = res.status;
        const json = await res.json().catch(() => ({}));
        if (res.ok && json && json.success) {
          return { success: true, source: 'api', deletedId: id };
        }
        lastError = (json && json.error) || ('서버 오류 (HTTP ' + res.status + ')');
        if (isMissingTableError(lastError)) needsSql = true;
        if (res.status === 401 || res.status === 403) {
          return { success: false, status: res.status, source: 'local', error: lastError };
        }
      } catch (e) {
        lastError = (e && e.message) || '네트워크 통신 오류';
      }
    } else {
      lastError = '관리자 로그인 세션(토큰)이 없습니다. 다시 로그인해 주세요.';
    }

    if (ctx.sb && ctx.user) {
      try {
        const { error } = await ctx.sb
          .from('market_products')
          .delete()
          .eq('id', id);
        if (!error) return { success: true, source: 'supabase', deletedId: id };
        lastError = error.message || lastError;
        if (isMissingTableError(error.message)) needsSql = true;
      } catch (e) {
        lastError = (e && e.message) || lastError;
      }
    }

    return {
      success: false,
      source: 'local',
      status: lastStatus,
      needsSql,
      error: lastError || '서버 DB에서 상품을 삭제하지 못했습니다.'
    };
  }

  async function savePolicyImages(policyObj) {
    if (!policyObj) return { success: false, error: '공통 안내 이미지 데이터가 없습니다.' };
    return saveProduct({
      id: '__policy_images__',
      category: '_policy',
      title: '공통 안내 이미지',
      sort_order: 999,
      ...policyObj
    });
  }

  // =========================================================================
  // 6. 공용 UI 렌더러 (5단계 배송 스텝바 & 상태 배지)
  // =========================================================================
  function renderStatusBadgeHtml(status) {
    const st = STATUS_STYLE[status] || STATUS_STYLE['주문접수'];
    return `<span style="display:inline-flex; align-items:center; gap:4px; padding:3px 9px; border-radius:999px; font-size:11.5px; font-weight:800; background:${st.bg}; color:${st.color}; border:1px solid ${st.border}; white-space:nowrap;">${st.icon} ${escapeHtml(status || '주문접수')}</span>`;
  }

  function renderOrderStepBarHtml(status) {
    if (status === '주문취소') {
      return `<div style="padding:8px 12px; border-radius:8px; background:#fef2f2; border:1px solid #fecaca; color:#b91c1c; font-size:12px; font-weight:800; text-align:center;">❌ 취소된 주문입니다</div>`;
    }
    const curIdx = PIPE_STEPS.indexOf(status);
    const safeIdx = curIdx === -1 ? 0 : curIdx;
    return `
      <div style="display:flex; align-items:center; justify-content:space-between; gap:4px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:9px 10px; overflow-x:auto;">
        ${PIPE_STEPS.map((step, i) => {
          const isDone = i < safeIdx;
          const isCur = i === safeIdx;
          const dotBg = isCur ? '#0284c7' : (isDone ? '#10b981' : '#e2e8f0');
          const dotCol = (isCur || isDone) ? '#ffffff' : '#94a3b8';
          const txtCol = isCur ? '#0284c7' : (isDone ? '#0f172a' : '#94a3b8');
          const fw = isCur ? '900' : (isDone ? '700' : '600');
          return `
            <div style="display:flex; flex-direction:column; align-items:center; gap:4px; flex:1; min-width:52px;">
              <div style="width:22px; height:22px; border-radius:50%; background:${dotBg}; color:${dotCol}; font-size:10.5px; font-weight:900; display:flex; align-items:center; justify-content:center; ${isCur ? 'box-shadow:0 0 0 3px rgba(2,132,199,0.22);' : ''}">
                ${isDone ? '✓' : (i + 1)}
              </div>
              <span style="font-size:10.5px; font-weight:${fw}; color:${txtCol}; white-space:nowrap;">${step}</span>
            </div>
            ${i < PIPE_STEPS.length - 1 ? `<div style="height:2px; flex:0.6; min-width:10px; background:${i < safeIdx ? '#10b981' : '#e2e8f0'}; margin-bottom:16px;"></div>` : ''}
          `;
        }).join('')}
      </div>
    `;
  }

  window.WeracleMarketSync = {
    PIPE_STEPS,
    ALL_STATUSES,
    CARRIERS,
    STATUS_STYLE,
    escapeHtml,
    getTrackingUrl,
    getAuthContext,
    normalizeOrder,
    fetchOrders,
    createOrder,
    updateOrder,
    deleteOrder,
    fetchProducts,
    saveProduct,
    deleteProduct,
    savePolicyImages,
    uploadImage,
    compressImageToDataUrl,
    renderStatusBadgeHtml,
    renderOrderStepBarHtml
  };
})(window);
