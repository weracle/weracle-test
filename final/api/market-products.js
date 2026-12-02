const { createClient } = require('@supabase/supabase-js');

function setCors(res) {
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,POST,PUT,DELETE');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization'
  );
}

function checkIsAdmin(profile, user) {
  const email = ((profile && profile.email) || (user && user.email) || '').toLowerCase().trim();
  if (email === 'boheomdapda@gmail.com') return true;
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

module.exports = async function handler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(200).end();

  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !supabaseServiceKey) {
      return res.status(500).json({ error: 'Server configuration error' });
    }

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { autoRefreshToken: false, persistSession: false }
    });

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
      .select('email, role, user_grade, access_grades, team')
      .eq('id', user.id)
      .single();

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

      const row = {
        id: id,
        category: String(body.category || payloadData.category || (id === '__policy_images__' ? '_policy' : 'binder')),
        title: String(body.title || payloadData.title || id),
        data: payloadData,
        sort_order: parseInt(body.sort_order ?? (id === 'item1' ? 0 : 10), 10) || 0,
        is_active: true
      };

      const { data, error } = await supabaseAdmin
        .from('market_products')
        .upsert(row, { onConflict: 'id' })
        .select('*')
        .single();

      if (error) {
        return res.status(500).json({ error: error.message });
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

      if (error) return res.status(500).json({ error: error.message });
      return res.status(200).json({ success: true, deletedId: id });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('[api/market-products] Error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
};
