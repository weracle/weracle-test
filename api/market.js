const { createClient } = require('@supabase/supabase-js');

const VALID_STATUSES = ['주문접수', '입금확인', '시안제작중', '배송중', '배송완료', '주문취소'];

function setCors(res) {
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization'
  );
}

function checkIsAdmin(profile, user) {
  const email = ((profile && profile.email) || (user && user.email) || '').toLowerCase().trim();
  if (email === 'boheomdapda@gmail.com' || email === 'bohwan5189@gmail.com') return true;
  if (!profile) return false;
  const gradeStr = ((profile.user_grade || '') + ',' + (profile.access_grades || '') + ',' + (profile.role || '')).toLowerCase();
  const grades = gradeStr.split(',').map(s => s.trim()).filter(Boolean);
  return (
    grades.includes('m') ||
    grades.includes('admin') ||
    grades.includes('manager') ||
    grades.includes('관리자') ||
    grades.includes('총괄관리자') ||
    grades.includes('운영자') ||
    profile.team === '관리자' ||
    profile.team === '본사'
  );
}

async function handleProducts(req, res, supabaseAdmin) {
  // 1. GET: 전체 상품 및 공통 정책 이미지 조회 (공개)
  if (req.method === 'GET') {
    const { data, error } = await supabaseAdmin
      .from('market_products')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false });

    if (error) {
      return res.status(500).json({ error: error.message, code: error.code });
    }
    return res.status(200).json({ success: true, rows: data || [] });
  }

  // 이하 쓰기/삭제 작업은 관리자 인증 필수
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: '관리자 로그인이 필요합니다.' });
  }
  const token = authHeader.split(' ')[1];
  const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);
  if (authError || !user) {
    return res.status(401).json({ error: '유효하지 않은 로그인 세션입니다.' });
  }

  const { data: adminProfile } = await supabaseAdmin
    .from('profiles')
    .select('email, user_grade, access_grades, team')
    .eq('id', user.id)
    .maybeSingle();

  if (!checkIsAdmin(adminProfile, user)) {
    return res.status(403).json({ error: '관리자 권한이 필요합니다.' });
  }

  // 2. POST / PUT: 상품 또는 공통 정책 이미지 저장(Upsert)
  if (req.method === 'POST' || req.method === 'PUT') {
    const body = req.body || {};
    const id = String(body.id || (body.product && body.product.id) || '').trim();
    const payloadData = body.data || body.product || null;

    if (!id || !payloadData) {
      return res.status(400).json({ error: '상품 ID와 데이터가 필요합니다.' });
    }

    // sort_order 보존: 명시 값이 없으면 기존 행의 sort_order 유지, 신규 행만 기본값 부여
    let sortOrder;
    const rawSort = body.sort_order ?? payloadData.sort_order;
    if (rawSort !== undefined && rawSort !== null && rawSort !== '' && Number.isFinite(Number(rawSort))) {
      sortOrder = parseInt(rawSort, 10);
    } else {
      const { data: existingRow } = await supabaseAdmin
        .from('market_products')
        .select('sort_order')
        .eq('id', id)
        .maybeSingle();
      if (existingRow && Number.isFinite(Number(existingRow.sort_order))) {
        sortOrder = parseInt(existingRow.sort_order, 10);
      } else {
        sortOrder = id === 'item1' ? 0 : (id === '__policy_images__' ? 999 : 10);
      }
    }

    const row = {
      id: id,
      category: String(body.category || payloadData.category || (id === '__policy_images__' ? '_policy' : 'binder')),
      title: String(body.title || payloadData.title || id),
      data: payloadData,
      sort_order: sortOrder,
      is_active: true
    };

    const { data, error } = await supabaseAdmin
      .from('market_products')
      .upsert(row, { onConflict: 'id' })
      .select('*')
      .single();

    if (error) {
      return res.status(500).json({ error: error.message, code: error.code });
    }
    return res.status(200).json({ success: true, row: data });
  }

  // 3. DELETE: 상품 삭제
  if (req.method === 'DELETE') {
    const id = String((req.query && req.query.id) || (req.body && req.body.id) || '').trim();
    if (!id) return res.status(400).json({ error: '삭제할 상품 ID가 필요합니다.' });

    const { error } = await supabaseAdmin
      .from('market_products')
      .delete()
      .eq('id', id);

    if (error) return res.status(500).json({ error: error.message, code: error.code });
    return res.status(200).json({ success: true, deletedId: id });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}

async function handleImageUpload(req, res, supabaseAdmin) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: '관리자 로그인이 필요합니다.' });
  }
  const token = authHeader.split(' ')[1];
  const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);
  if (authError || !user) {
    return res.status(401).json({ error: '유효하지 않은 로그인 세션입니다.' });
  }

  const { data: adminProfile } = await supabaseAdmin
    .from('profiles')
    .select('email, user_grade, access_grades, team')
    .eq('id', user.id)
    .maybeSingle();

  if (!checkIsAdmin(adminProfile, user)) {
    return res.status(403).json({ error: '관리자 권한이 필요합니다.' });
  }

  const body = req.body || {};
  const dataUrl = String(body.dataUrl || '');
  const match = dataUrl.match(/^data:image\/(jpeg|jpg|png|webp|gif);base64,([A-Za-z0-9+/=\s]+)$/i);
  if (!match) {
    return res.status(400).json({ error: '지원하지 않는 이미지 형식입니다. (JPEG/PNG/WebP/GIF만 가능)' });
  }

  const rawExt = match[1].toLowerCase();
  const ext = rawExt === 'jpeg' ? 'jpg' : rawExt;
  const contentType = rawExt === 'jpg' ? 'image/jpeg' : ('image/' + rawExt);
  const buffer = Buffer.from(match[2].replace(/\s+/g, ''), 'base64');

  if (!buffer.length || buffer.length > 4 * 1024 * 1024) {
    return res.status(413).json({ error: '이미지 용량이 4MB를 초과했습니다.' });
  }

  const folder = String(body.folder || 'products').replace(/[^a-zA-Z0-9_-]/g, '') || 'products';
  const now = new Date();
  const ymd = now.getFullYear().toString()
    + String(now.getMonth() + 1).padStart(2, '0')
    + String(now.getDate()).padStart(2, '0');
  const rand = Math.random().toString(36).slice(2, 8);
  const fileName = `${ymd}_${Date.now()}_${rand}.${ext}`;
  let bucketName = 'ad_media';
  let storagePath = `market/${folder}/${fileName}`;

  let uploadRes = await supabaseAdmin.storage
    .from(bucketName)
    .upload(storagePath, buffer, {
      contentType,
      cacheControl: '31536000',
      upsert: true
    });

  if (uploadRes.error) {
    // Fallback to dedicated market-images bucket if ad_media fails
    bucketName = 'market-images';
    storagePath = `${folder}/${fileName}`;
    uploadRes = await supabaseAdmin.storage
      .from(bucketName)
      .upload(storagePath, buffer, {
        contentType,
        cacheControl: '31536000',
        upsert: true
      });
    if (uploadRes.error && /bucket.*not.*found|not found/i.test(String(uploadRes.error.message || ''))) {
      await supabaseAdmin.storage.createBucket(bucketName, {
        public: true,
        fileSizeLimit: 10 * 1024 * 1024,
        allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
      });
      uploadRes = await supabaseAdmin.storage
        .from(bucketName)
        .upload(storagePath, buffer, {
          contentType,
          cacheControl: '31536000',
          upsert: true
        });
    }
  }

  if (uploadRes.error) {
    return res.status(500).json({ error: '스토리지 업로드 실패: ' + uploadRes.error.message });
  }

  const { data: pub } = supabaseAdmin.storage.from(bucketName).getPublicUrl(storagePath);
  if (!pub || !pub.publicUrl) {
    return res.status(500).json({ error: '이미지 공개 URL 생성에 실패했습니다.' });
  }

  return res.status(200).json({
    success: true,
    url: pub.publicUrl,
    path: storagePath,
    size: buffer.length
  });
}

async function handleOrders(req, res, supabaseAdmin) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: '로그인이 필요합니다.' });
  }
  const token = authHeader.split(' ')[1];

  const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);
  if (authError || !user) {
    return res.status(401).json({ error: '유효하지 않은 로그인 세션입니다.' });
  }

  const { data: userProfile } = await supabaseAdmin
    .from('profiles')
    .select('id, name, nickname, email, phone, company, user_grade, access_grades, team')
    .eq('id', user.id)
    .maybeSingle();

  const isAdmin = checkIsAdmin(userProfile, user);

  // 1. GET: 주문 조회
  if (req.method === 'GET') {
    const scope = (req.query && req.query.scope) || 'mine';
    let query = supabaseAdmin
      .from('market_orders')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(300);

    if (!(scope === 'all' && isAdmin)) {
      query = query.eq('user_id', user.id);
    }

    const { data, error } = await query;
    if (error) {
      return res.status(500).json({ error: error.message, code: error.code });
    }
    return res.status(200).json({ success: true, isAdmin, orders: data || [] });
  }

  // 2. POST: 고객 신규 주문 접수
  if (req.method === 'POST') {
    const body = req.body || {};
    const buyerName = String(body.buyerName || body.buyer_name || '').trim();
    const buyerPhone = String(body.buyerPhone || body.buyer_phone || '').trim();
    const shippingAddress = String(body.address || body.shipping_address || '').trim();
    const items = Array.isArray(body.items) ? body.items : [];

    if (!buyerName || !buyerPhone || !shippingAddress) {
      return res.status(400).json({ error: '주문자 성함, 연락처, 배송지 주소는 필수입니다.' });
    }
    if (items.length === 0) {
      return res.status(400).json({ error: '주문할 상품이 비어 있습니다.' });
    }

    const computedTotal = items.reduce((sum, it) => sum + (parseInt(it.totalPrice, 10) || 0), 0);
    const totalAmount = computedTotal > 0 ? computedTotal : (parseInt(body.totalAmount || body.total_amount, 10) || 0);

    const now = new Date();
    const ymd = now.getFullYear().toString()
      + String(now.getMonth() + 1).padStart(2, '0')
      + String(now.getDate()).padStart(2, '0');
    const orderId = (body.id && String(body.id).startsWith('ORD-'))
      ? String(body.id).slice(0, 40)
      : ('ORD-' + ymd + '-' + Math.floor(1000 + Math.random() * 9000));

    const insertRow = {
      id: orderId,
      user_id: user.id,
      buyer_name: buyerName,
      buyer_phone: buyerPhone,
      buyer_email: user.email || (userProfile && userProfile.email) || '',
      buyer_company: String(body.buyerCompany || body.buyer_company || (userProfile && userProfile.company) || '').trim(),
      shipping_address: shippingAddress,
      shipping_memo: String(body.memo || body.shipping_memo || '').trim(),
      engrave_text: String(body.engraveText || body.engrave_text || '요청 없음').trim(),
      pay_method: String(body.payMethod || body.pay_method || 'vbank').trim(),
      payment_status: 'unpaid',
      items: items,
      total_amount: totalAmount,
      status: '주문접수',
      carrier: '우체국택배',
      tracking_number: ''
    };

    const { data, error } = await supabaseAdmin
      .from('market_orders')
      .insert(insertRow)
      .select('*')
      .single();

    if (error) {
      return res.status(500).json({ error: error.message, code: error.code });
    }
    return res.status(200).json({ success: true, order: data });
  }

  // 3. PATCH: 주문 진행단계 / 송장번호 업데이트
  if (req.method === 'PATCH') {
    const body = req.body || {};
    const orderId = String(body.orderId || body.id || '').trim();
    if (!orderId) {
      return res.status(400).json({ error: '주문번호(orderId)가 필요합니다.' });
    }

    const { data: existing, error: findErr } = await supabaseAdmin
      .from('market_orders')
      .select('*')
      .eq('id', orderId)
      .single();

    if (findErr || !existing) {
      return res.status(404).json({ error: '해당 주문을 찾을 수 없습니다.' });
    }

    const updates = {};

    if (isAdmin) {
      if (body.status !== undefined) {
        const nextStatus = String(body.status).trim();
        if (!VALID_STATUSES.includes(nextStatus)) {
          return res.status(400).json({ error: '유효하지 않은 주문 상태입니다: ' + nextStatus });
        }
        updates.status = nextStatus;
        if (['입금확인', '시안제작중', '배송중', '배송완료'].includes(nextStatus)) {
          updates.payment_status = 'paid';
        } else if (nextStatus === '주문접수') {
          updates.payment_status = 'unpaid';
        }
      }
      if (body.trackingNumber !== undefined || body.tracking_number !== undefined) {
        const tn = String(body.trackingNumber ?? body.tracking_number ?? '').trim();
        updates.tracking_number = tn;
        if (tn && !updates.status && existing.status !== '배송완료' && existing.status !== '주문취소') {
          updates.status = '배송중';
          updates.payment_status = 'paid';
        }
      }
      if (body.carrier !== undefined) {
        updates.carrier = String(body.carrier || '우체국택배').trim();
      }
      if (body.adminMemo !== undefined || body.admin_memo !== undefined) {
        updates.admin_memo = String(body.adminMemo ?? body.admin_memo ?? '').trim();
      }
      if (body.paymentStatus !== undefined || body.payment_status !== undefined) {
        updates.payment_status = String(body.paymentStatus ?? body.payment_status).trim();
      }
    } else {
      if (existing.user_id !== user.id) {
        return res.status(403).json({ error: '권한이 없습니다.' });
      }
      if (body.status === '주문취소' && existing.status === '주문접수') {
        updates.status = '주문취소';
      } else {
        return res.status(403).json({ error: '입금확인 이후 주문은 고객센터/관리자에게 문의해 주세요.' });
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: '변경할 항목이 없습니다.' });
    }

    const { data: updated, error: updErr } = await supabaseAdmin
      .from('market_orders')
      .update(updates)
      .eq('id', orderId)
      .select('*')
      .single();

    if (updErr) {
      return res.status(500).json({ error: updErr.message });
    }
    return res.status(200).json({ success: true, order: updated });
  }

  // 4. DELETE: 주문 삭제 (관리자 전용)
  if (req.method === 'DELETE') {
    if (!isAdmin) {
      return res.status(403).json({ error: '관리자 권한이 필요합니다.' });
    }
    const orderId = String((req.query && req.query.orderId) || (req.body && (req.body.orderId || req.body.id)) || '').trim();
    if (!orderId) {
      return res.status(400).json({ error: '삭제할 주문번호가 필요합니다.' });
    }
    const { error: delErr } = await supabaseAdmin
      .from('market_orders')
      .delete()
      .eq('id', orderId);

    if (delErr) {
      return res.status(500).json({ error: delErr.message });
    }
    return res.status(200).json({ success: true, deletedId: orderId });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}

async function handleGemini(req, res) {
  const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_GEMINI_API_KEY || '').trim();

  if (req.method === 'GET') {
    return res.status(200).json({
      success: true,
      configured: !!apiKey
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!apiKey) {
    return res.status(503).json({
      error: 'GEMINI_API_KEY_NOT_CONFIGURED',
      message: '서버에 GEMINI_API_KEY 환경변수가 아직 등록되지 않았습니다.'
    });
  }

  const body = (typeof req.body === 'string') ? JSON.parse(req.body || '{}') : (req.body || {});
  const parts = Array.isArray(body.parts) ? body.parts : [];
  if (!parts.length) {
    return res.status(400).json({ error: '분석할 콘텐츠(parts)가 비어 있습니다.' });
  }

  const isImageMode = body.mode === 'image';

  // 속도·가성비 최우선 + 타임아웃 방지용 검증 모델 순서 (고속 모델 우선)
  const defaultModels = isImageMode
    ? [
        'gemini-3.1-flash-image-preview',
        'gemini-2.5-flash-image',
        'gemini-2.0-flash-exp-image-generation'
      ]
    : [
        'gemini-3.5-flash',
        'gemini-3-flash-preview',
        'gemini-2.5-flash',
        'gemini-3.8-flash',
        'gemini-3.5-flash-lite'
      ];
  const models = Array.isArray(body.preferredModels) && body.preferredModels.length
    ? [...new Set([...body.preferredModels, ...defaultModels])]
    : defaultModels;

  function buildGenConfigForModel(modelName) {
    if (isImageMode) {
      return Object.assign(
        { responseModalities: ['IMAGE'] },
        body.generationConfig || {}
      );
    }
    const base = Object.assign(
      { response_mime_type: 'application/json', temperature: 0.1, maxOutputTokens: 16384 },
      body.generationConfig || {}
    );
    // 느린 내부 사고(Thinking)로 인한 504 타임아웃 원천 차단
    if (modelName === 'gemini-3-flash-preview') {
      base.thinkingConfig = { thinkingLevel: 'minimal' };
    } else if (modelName === 'gemini-3.8-flash' || modelName === 'gemini-3.5-flash' || modelName === 'gemini-flash-latest') {
      base.thinkingConfig = { thinkingBudget: 0 };
    } else {
      delete base.thinkingConfig;
    }
    return base;
  }

  const startTs = Date.now();
  const HARD_DEADLINE_MS = 260000;
  const errs = [];

  for (const m of models) {
    const elapsed = Date.now() - startTs;
    const remain = HARD_DEADLINE_MS - elapsed;
    if (remain < 15000) break;

    const controller = new AbortController();
    const perAttemptMs = Math.min(115000, remain);
    const timer = setTimeout(() => controller.abort(), perAttemptMs);

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const upstream = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ role: 'user', parts }],
          generationConfig: buildGenConfigForModel(m)
        })
      });
      clearTimeout(timer);
      const json = await upstream.json().catch(() => ({}));
      if (!upstream.ok || json.error) {
        errs.push(`[${m}] ${json.error?.message || upstream.status}`);
        continue;
      }
      if (isImageMode) {
        const resParts = json?.candidates?.[0]?.content?.parts || [];
        const imgPart = resParts.find(p => p && p.inlineData && p.inlineData.data);
        if (!imgPart) {
          errs.push(`[${m}] empty image response`);
          continue;
        }
        return res.status(200).json({
          success: true,
          model: m,
          inlineData: {
            mimeType: imgPart.inlineData.mimeType || 'image/png',
            data: imgPart.inlineData.data
          }
        });
      }
      const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      if (!text) {
        errs.push(`[${m}] empty response`);
        continue;
      }
      return res.status(200).json({ success: true, model: m, text });
    } catch (e) {
      clearTimeout(timer);
      errs.push(`[${m}] ${e.name === 'AbortError' ? '응답 시간 초과' : (e.message || String(e))}`);
    }
  }

  return res.status(502).json({
    error: 'AI 분석 응답이 지연되었습니다. 잠시 후 다시 시도하거나 파일 용량/페이지 수를 확인해 주세요.',
    details: errs.slice(0, 3)
  });
}


// =========================================================================
// 홈페이지 방문 수 · 페이지별 접속 수 · 특정 서비스 이용 수 통합 통계 API
// =========================================================================
function toKstDateKey(isoStr) {
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return '';
  const kst = new Date(d.getTime() + 9 * 60 * 60 * 1000);
  return kst.toISOString().slice(0, 10);
}

async function handleAnalytics(req, res, supabaseAdmin) {
  if (req.method === 'POST') {
    const body = (typeof req.body === 'string') ? JSON.parse(req.body || '{}') : (req.body || {});
    const eventType = String(body.event_type || '').trim();
    if (!['visit', 'page_view', 'service_use'].includes(eventType)) {
      return res.status(400).json({ success: false, error: 'Invalid event_type' });
    }
    const row = {
      event_type: eventType,
      page_key: body.page_key ? String(body.page_key).slice(0, 80) : null,
      page_label: body.page_label ? String(body.page_label).slice(0, 120) : null,
      service_key: body.service_key ? String(body.service_key).slice(0, 80) : null,
      service_label: body.service_label ? String(body.service_label).slice(0, 120) : null,
      visitor_id: body.visitor_id ? String(body.visitor_id).slice(0, 80) : null,
      session_id: body.session_id ? String(body.session_id).slice(0, 80) : null,
      user_id: body.user_id ? String(body.user_id).slice(0, 80) : null,
      user_name: body.user_name ? String(body.user_name).slice(0, 80) : null,
      user_email: body.user_email ? String(body.user_email).slice(0, 120) : null,
      meta: (body.meta && typeof body.meta === 'object') ? body.meta : {}
    };
    const { error } = await supabaseAdmin.from('site_analytics_logs').insert([row]);
    if (error) {
      const msg = String(error.message || '');
      if (msg.includes('does not exist') || msg.includes('Could not find the table') || error.code === '42P01') {
        return res.status(200).json({ success: false, tableMissing: true });
      }
      return res.status(500).json({ success: false, error: msg });
    }
    return res.status(200).json({ success: true });
  }

  if (req.method === 'GET') {
    const range = String((req.query && req.query.range) || '7d').toLowerCase();
    const now = new Date();
    const kstNow = new Date(now.getTime() + 9 * 60 * 60 * 1000);
    const todayKey = kstNow.toISOString().slice(0, 10);

    let sinceIso = null;
    if (range === 'today') {
      // KST 00:00:00 in UTC
      sinceIso = new Date(todayKey + 'T00:00:00+09:00').toISOString();
    } else if (range === '7d') {
      sinceIso = new Date(now.getTime() - 7 * 86400000).toISOString();
    } else if (range === '30d') {
      sinceIso = new Date(now.getTime() - 30 * 86400000).toISOString();
    }

    // Fetch up to 20,000 recent logs in range (paginated in 1000-row chunks if needed)
    let allRows = [];
    const pageSize = 1000;
    const maxPages = 15;
    for (let page = 0; page < maxPages; page++) {
      let q = supabaseAdmin
        .from('site_analytics_logs')
        .select('id,created_at,event_type,page_key,page_label,service_key,service_label,visitor_id,session_id,user_id,user_name,user_email')
        .order('created_at', { ascending: false })
        .range(page * pageSize, (page + 1) * pageSize - 1);
      if (sinceIso) q = q.gte('created_at', sinceIso);
      const { data, error } = await q;
      if (error) {
        const msg = String(error.message || '');
        if (msg.includes('does not exist') || msg.includes('Could not find the table') || error.code === '42P01') {
          return res.status(200).json({ success: true, tableMissing: true });
        }
        return res.status(500).json({ success: false, error: msg });
      }
      if (!data || !data.length) break;
      allRows = allRows.concat(data);
      if (data.length < pageSize) break;
    }

    // Also build 14-day daily buckets (KST)
    const dailyMap = new Map();
    for (let d = 13; d >= 0; d--) {
      const dt = new Date(kstNow.getTime() - d * 86400000);
      const key = dt.toISOString().slice(0, 10);
      dailyMap.set(key, { date: key, label: key.slice(5).replace('-', '/'), visits: 0, pageViews: 0, serviceUses: 0, uvSet: new Set() });
    }

    let visits = 0, pageViews = 0, serviceUses = 0;
    let todayVisits = 0, todayPageViews = 0, todayServices = 0;
    const uvSet = new Set();
    const pageMap = new Map();
    const serviceMap = new Map();
    const userMap = new Map();

    for (const r of allRows) {
      const dk = toKstDateKey(r.created_at);
      const actorId = r.user_id || r.visitor_id || r.session_id || ('anon_' + r.id);
      uvSet.add(actorId);

      const dBucket = dailyMap.get(dk);
      if (dBucket) dBucket.uvSet.add(actorId);

      if (r.event_type === 'visit') {
        visits++;
        if (dk === todayKey) todayVisits++;
        if (dBucket) dBucket.visits++;
      } else if (r.event_type === 'page_view') {
        pageViews++;
        if (dk === todayKey) todayPageViews++;
        if (dBucket) dBucket.pageViews++;
        const pk = r.page_label || r.page_key || '기타 페이지';
        if (!pageMap.has(pk)) pageMap.set(pk, { key: r.page_key || pk, label: pk, count: 0, actors: new Set() });
        const pe = pageMap.get(pk);
        pe.count++;
        pe.actors.add(actorId);
      } else if (r.event_type === 'service_use') {
        serviceUses++;
        if (dk === todayKey) todayServices++;
        if (dBucket) dBucket.serviceUses++;
        const sk = r.service_label || r.service_key || '기타 서비스';
        if (!serviceMap.has(sk)) serviceMap.set(sk, { key: r.service_key || sk, label: sk, count: 0, actors: new Set() });
        const se = serviceMap.get(sk);
        se.count++;
        se.actors.add(actorId);
      }

      if (r.user_email || r.user_name) {
        const uk = r.user_email || r.user_name;
        if (!userMap.has(uk)) {
          userMap.set(uk, { name: r.user_name || uk, email: r.user_email || '-', visits: 0, pageViews: 0, serviceUses: 0, total: 0, lastAt: r.created_at });
        }
        const ue = userMap.get(uk);
        if (r.event_type === 'visit') ue.visits++;
        else if (r.event_type === 'page_view') ue.pageViews++;
        else if (r.event_type === 'service_use') ue.serviceUses++;
        ue.total++;
        if (r.created_at > ue.lastAt) ue.lastAt = r.created_at;
      }
    }

    const topPages = Array.from(pageMap.values())
      .map(x => ({ key: x.key, label: x.label, count: x.count, uniqueUsers: x.actors.size }))
      .sort((a, b) => b.count - a.count);

    const topServices = Array.from(serviceMap.values())
      .map(x => ({ key: x.key, label: x.label, count: x.count, uniqueUsers: x.actors.size }))
      .sort((a, b) => b.count - a.count);

    const topUsers = Array.from(userMap.values())
      .sort((a, b) => (b.serviceUses * 3 + b.pageViews + b.visits) - (a.serviceUses * 3 + a.pageViews + a.visits))
      .slice(0, 15);

    const daily = Array.from(dailyMap.values()).map(d => ({
      date: d.date, label: d.label, visits: d.visits, uv: d.uvSet.size, pageViews: d.pageViews, serviceUses: d.serviceUses
    }));

    const recentLogs = allRows.slice(0, 40).map(r => ({
      created_at: r.created_at,
      event_type: r.event_type,
      page_label: r.page_label || r.page_key || '-',
      service_label: r.service_label || r.service_key || '-',
      user_name: r.user_name || (r.user_email ? r.user_email.split('@')[0] : '방문자'),
      user_email: r.user_email || ''
    }));

    return res.status(200).json({
      success: true,
      range,
      todayKey,
      kpi: {
        visits,
        uniqueVisitors: uvSet.size,
        pageViews,
        serviceUses,
        todayVisits,
        todayPageViews,
        todayServices,
        totalEvents: allRows.length
      },
      daily,
      topPages,
      topServices,
      topUsers,
      recentLogs
    });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}

module.exports = async function handler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(200).end();

  try {
    const resource = String((req.query && req.query.resource) || 'orders').toLowerCase();
    if (resource === 'gemini') {
      return await handleGemini(req, res);
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || 'https://tjohrovsvgnkrlqhjkwt.supabase.co';
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !supabaseServiceKey) {
      return res.status(500).json({ error: 'Server configuration error: missing Supabase credentials' });
    }

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { autoRefreshToken: false, persistSession: false }
    });

    if (resource === 'analytics') {
      return await handleAnalytics(req, res, supabaseAdmin);
    }
    if (resource === 'upload-image') {
      return await handleImageUpload(req, res, supabaseAdmin);
    }
    if (resource === 'products') {
      return await handleProducts(req, res, supabaseAdmin);
    }
    return await handleOrders(req, res, supabaseAdmin);
  } catch (err) {
    console.error('[api/market] Error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
};
