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

  // 속도·가성비 최우선 + 타임아웃 방지용 검증 모델 순서 (고속 모델 우선)
  const defaultModels = [
    'gemini-3.5-flash',
    'gemini-3-flash-preview',
    'gemini-3.8-flash',
    'gemini-3.5-flash-lite'
  ];
  const models = Array.isArray(body.preferredModels) && body.preferredModels.length
    ? [...new Set([...body.preferredModels, ...defaultModels])]
    : defaultModels;

  function buildGenConfigForModel(modelName) {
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
