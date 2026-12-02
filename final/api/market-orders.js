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
  if (email === 'boheomdapda@gmail.com') return true;
  if (!profile) return false;
  const gradeStr = ((profile.user_grade || '') + ',' + (profile.access_grades || '') + ',' + (profile.role || '')).toLowerCase();
  const grades = gradeStr.split(',').map(s => s.trim()).filter(Boolean);
  if (
    grades.includes('m') ||
    grades.includes('admin') ||
    grades.includes('manager') ||
    grades.includes('관리자') ||
    grades.includes('총괄관리자') ||
    grades.includes('운영자') ||
    profile.team === '관리자' ||
    profile.team === '본사'
  ) {
    return true;
  }
  return false;
}

module.exports = async function handler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(200).end();

  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: '로그인이 필요합니다.' });
    }
    const token = authHeader.split(' ')[1];

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !supabaseServiceKey) {
      return res.status(500).json({ error: 'Server configuration error: missing Supabase credentials' });
    }

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { autoRefreshToken: false, persistSession: false }
    });

    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);
    if (authError || !user) {
      return res.status(401).json({ error: '유효하지 않은 로그인 세션입니다.' });
    }

    const { data: userProfile } = await supabaseAdmin
      .from('profiles')
      .select('id, name, nickname, email, phone, company, role, user_grade, access_grades, team')
      .eq('id', user.id)
      .single();

    const isAdmin = checkIsAdmin(userProfile, user);

    // 1. GET: 주문 조회 (scope=all & 관리자 -> 전체 주문 / 그 외 -> 본인 주문만)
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

    // 3. PATCH: 주문 진행단계 / 송장번호 업데이트 (관리자 전체 수정 / 고객은 주문접수 단계 취소만 허용)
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
        // 일반 고객: 본인 주문 && 아직 '주문접수' 상태일 때만 취소 허용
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
  } catch (err) {
    console.error('[api/market-orders] Error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
};
