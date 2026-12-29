const popbill = require('popbill');
const fs = require('fs');
const path = require('path');
const os = require('os');

// 팝빌 연동 설정 (실발송 모드: IsTest = false)
const isTestMode = process.env.POPBILL_IS_TEST === 'true';

popbill.config({
  LinkID: process.env.POPBILL_LINK_ID || 'WERACLELAB',
  SecretKey: process.env.POPBILL_SECRET_KEY || 'dJeTv/Yfc5xc8xfImnY2ypmt1aVfv/tG4LcPzP1FBec=',
  IsTest: isTestMode,
  defaultErrorHandler: function(err) {
    console.error('[Popbill Default Error]', err);
  }
});

const faxService = popbill.FaxService();
const kakaoService = popbill.KakaoService();

const VIP_MONTHLY_FAX_QUOTA = 20;
const SVIP_MONTHLY_FAX_QUOTA = 30;
const DEFAULT_SUPABASE_URL = 'https://tjohrovsvgnkrlqhjkwt.supabase.co';
const DEFAULT_SUPABASE_ANON = 'sb_publishable_m2fpA60L66F8uGnynEbmvg_BBepUlmR';

function getSupabaseCreds() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || DEFAULT_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON;
  return { url, key, hasServiceRole: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY) };
}

// 한국시간(KST, UTC+9) 기준 현재 월(YYYY-MM) 반환 -> 매월 1일 00:00 KST 자동 초기화 기준
function getCurrentKstMonth() {
  const now = new Date();
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const y = kst.getUTCFullYear();
  const m = String(kst.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}
function getCurrentKstDate() {
  const kst = new Date(Date.now() + 9 * 60 * 60 * 1000);
  return `${kst.getUTCFullYear()}-${String(kst.getUTCMonth() + 1).padStart(2, '0')}-${String(kst.getUTCDate()).padStart(2, '0')}`;
}
function computePersonalCycleKey(settings) {
  const today = getCurrentKstDate();
  const st = (settings && typeof settings === 'object') ? settings : {};
  const subStart = /^\d{4}-\d{2}-\d{2}/.test(String(st.sub_start || '')) ? String(st.sub_start).slice(0, 10) : '';
  const subEnd = /^\d{4}-\d{2}-\d{2}/.test(String(st.sub_end || '')) ? String(st.sub_end).slice(0, 10) : '';
  const isExpired = Boolean(subEnd && today > subEnd);
  if (subStart && today >= subStart) {
    const [sy, sm, sd] = subStart.split('-').map(Number);
    const addM = (k) => {
      const tm = (sy * 12 + (sm - 1)) + k;
      const ny = Math.floor(tm / 12), nm = (tm % 12) + 1;
      const maxD = new Date(Date.UTC(ny, nm, 0)).getUTCDate();
      return `${ny}-${String(nm).padStart(2, '0')}-${String(Math.min(sd, maxD)).padStart(2, '0')}`;
    };
    for (let k = 0; k < 240; k++) {
      if (today < addM(k + 1)) return { cycleKey: addM(k), nextResetDate: addM(k + 1), subEnd, isExpired };
    }
  }
  return { cycleKey: getCurrentKstMonth(), nextResetDate: '', subEnd, isExpired };
}

function parseGradeTokens(rawGrade) {
  return String(rawGrade || 'basic')
    .toLowerCase()
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
}

function isUnlimitedFaxGrade(rawGrade) {
  const tokens = parseGradeTokens(rawGrade);
  return tokens.some(g => ['manager', 'admin', 'family', '식구'].includes(g));
}

function isSvipFaxGrade(rawGrade) {
  if (isUnlimitedFaxGrade(rawGrade)) return false;
  const tokens = parseGradeTokens(rawGrade);
  return tokens.includes('svip');
}

function isVipFaxGrade(rawGrade) {
  if (isUnlimitedFaxGrade(rawGrade) || isSvipFaxGrade(rawGrade)) return false;
  const tokens = parseGradeTokens(rawGrade);
  return tokens.some(g => ['vip', 'premium'].includes(g));
}

function getMonthlyFaxQuotaForGrade(rawGrade) {
  if (isSvipFaxGrade(rawGrade)) return SVIP_MONTHLY_FAX_QUOTA;
  if (isVipFaxGrade(rawGrade)) return VIP_MONTHLY_FAX_QUOTA;
  return 0;
}

// 팝빌 승인 카카오 알림톡 템플릿
const TEMPLATES = {
  ING: {
    code: '026100002382',
    raw: `[위라클] 보험금 청구서 팩스 발송 접수 안내
안녕하세요 #{담당자명}님,
위라클 보상케어 지원센터입니다.
위라클 시스템을 통해 접수된 #{고객명}님의 보험금 청구 서류를 #{보험사명}(으)로 안전하게 전송하고 있습니다.
■ 고객(피보험자): #{고객명} 님
■ 접수 보험사: #{보험사명}
■ 발송 페이지: 총 #{페이지수}장 (서류 첨부 포함)
■ 팩스 접수번호: #{접수번호}
통신사 팩스망을 통해 전송이 완료되는 즉시(약 3~5분 소요), 최종 전송 결과 알림톡을 다시 안내해 드리겠습니다.
※ 문의: 위라클 고객지원센터 031-875-5188`
  }
};

function fillTemplate(raw, vars) {
  let content = raw.replace(/\r\n/g, '\n');
  for (const [k, v] of Object.entries(vars)) {
    content = content.split(`#{${k}}`).join(v != null ? String(v) : '');
  }
  return content;
}

// 알림톡 발송 헬퍼 (SMS 대체문자 발신번호 미등록 시 일반 알림톡으로 자동 폴백)
function sendAlimtalk(corpNum, templateCode, sender, content, receiver, receiverName) {
  return new Promise((resolve) => {
    if (!receiver) {
      console.warn('[Alimtalk] 수신자 휴대폰 번호가 없어 발송을 건너뜁니다.');
      return resolve({ success: false, reason: 'No receiver' });
    }
    const cleanReceiver = String(receiver).replace(/[^0-9]/g, '');
    if (!cleanReceiver) {
      console.warn('[Alimtalk] 유효하지 않은 수신자 휴대폰 번호입니다.');
      return resolve({ success: false, reason: 'Invalid receiver' });
    }

    const trySend = (altType) => {
      kakaoService.sendATS_one(
        corpNum,
        templateCode,
        sender,
        content,
        content,
        altType,
        '',
        cleanReceiver,
        receiverName || '담당자',
        (receiptNum) => {
          console.log(`[Alimtalk Success] 코드: ${templateCode}, 접수번호: ${receiptNum}, 수신: ${cleanReceiver}`);
          resolve({ success: true, receiptNum });
        },
        (error) => {
          console.warn(`[Alimtalk Attempt Warning] 코드: ${templateCode}, 에러: ${error.code} - ${error.message}`);
          // 발신번호 미등록(-30000007, -30000008, -30000006, -15001014) 시 대체문자 없이 순수 알림톡으로 재전송
          if (altType === 'C' && (error.code === -30000007 || error.code === -30000008 || error.code === -30000006 || error.code === -15001014)) {
            console.log('[Alimtalk] 대체문자 없이 순수 알림톡으로 재시도합니다...');
            trySend('');
          } else {
            resolve({ success: false, error });
          }
        }
      );
    };

    trySend('C');
  });
}

// 팩스 전송 메타데이터 저장 (웹훅에서 알림톡 발송 시 고객명, 보험사명, 설계사 연락처 참조용)
async function saveFaxMeta(receiptNum, meta) {
  try {
    const { url, key } = getSupabaseCreds();

    await fetch(`${url}/rest/v1/partners_settings`, {
      method: 'POST',
      headers: {
        'apikey': key,
        'Authorization': `Bearer ${key}`,
        'Content-Type': 'application/json',
        'Prefer': 'resolution=merge-duplicates'
      },
      body: JSON.stringify({
        key: `fax_${receiptNum}`,
        value: meta,
        description: `팩스 발송 메타데이터 (${meta.clientName || '고객'} - ${meta.companyName || '보험사'})`
      })
    });
  } catch (err) {
    console.warn('[saveFaxMeta Notice]', err.message);
  }
}

// 팩스 전송 가능 횟수 사전 검증 (+ 매월 1일 KST 기준 VIP 30회 자동 초기화)
async function checkUserFaxQuota(userId) {
  const currentMonth = getCurrentKstMonth();
  if (!userId) return { allowed: true, unlimited: false, currentCount: 0, month: currentMonth };

  try {
    const { url, key } = getSupabaseCreds();

    const res = await fetch(`${url}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=id,user_grade,fax_count,settings`, {
      headers: { 'apikey': key, 'Authorization': `Bearer ${key}` }
    });
    const users = await res.json();
    if (!Array.isArray(users) || users.length === 0) {
      return { allowed: true, unlimited: false, currentCount: 0, month: currentMonth };
    }

    const u = users[0];

    // 관리자(manager, admin) 및 식구(family, 식구, svip, vip+family 포함)는 무제한 전송 허용
    if (isUnlimitedFaxGrade(u.user_grade)) {
      return { allowed: true, unlimited: true, currentCount: Number(u.fax_count ?? 0), month: currentMonth };
    }

    const isSvip = isSvipFaxGrade(u.user_grade);
    const isVip = isVipFaxGrade(u.user_grade) || isSvipFaxGrade(u.user_grade);
    const monthlyQuota = getMonthlyFaxQuotaForGrade(u.user_grade);
    const currentSettings = (u.settings && typeof u.settings === 'object') ? { ...u.settings } : {};
    let currentCount = Number(u.fax_count ?? 0);
    let resetApplied = false;

    const cycle = computePersonalCycleKey(currentSettings);
    // 1) 구독 만료일(sub_end) 초과 시 자동 BASIC 전환 + 팩스 0회 처리
    if (monthlyQuota > 0 && cycle.isExpired) {
      await fetch(`${url}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}`, {
        method: 'PATCH',
        headers: { 'apikey': key, 'Authorization': `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_grade: 'basic', fax_count: 0 })
      }).catch(() => {});
      return {
        allowed: false, unlimited: false, currentCount: 0, resetApplied: false, month: currentMonth,
        message: `구독 기간(${cycle.subEnd})이 만료되어 BASIC 등급으로 자동 전환되었습니다. 연장 후 이용해 주세요.`
      };
    }
    // 2) 개인 결제일 기준 주기 리셋 (미설정 시 월 1일 폴백)
    const lastCycleKey = currentSettings.fax_reset_cycle || currentSettings.fax_reset_month || '';
    if (monthlyQuota > 0 && lastCycleKey !== cycle.cycleKey) {
      const nextSettings = { ...currentSettings, fax_reset_month: currentMonth, fax_reset_cycle: cycle.cycleKey };
      const patchRes = await fetch(`${url}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}`, {
        method: 'PATCH',
        headers: {
          'apikey': key,
          'Authorization': `Bearer ${key}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          fax_count: monthlyQuota,
          settings: nextSettings
        })
      });
      if (patchRes.ok) {
        currentCount = monthlyQuota;
        resetApplied = true;
        console.log(`[Fax Cycle Reset] ${isSvip ? 'SVIP' : 'VIP'} 유저 ${userId} (${cycle.cycleKey}) 팩스 ${monthlyQuota}회 자동 초기화 완료`);
      } else {
        console.warn('[Fax Monthly Reset Patch Warning]', patchRes.status);
      }
    }

    if (currentCount <= 0) {
      return {
        allowed: false,
        unlimited: false,
        currentCount: 0,
        resetApplied,
        month: currentMonth,
        message: monthlyQuota > 0
          ? `이번 달 제공된 ${isSvip ? 'SVIP' : 'VIP'} 팩스 발송 횟수(${monthlyQuota}회)를 모두 소진하셨습니다. 다음 달 1일에 ${monthlyQuota}회로 자동 초기화됩니다.`
          : '보유하신 팩스 전송 가능 횟수(0회)를 모두 소진하셨습니다. VIP(월 20회) · SVIP(월 30회) 멤버십 구독 시 이용 가능합니다.'
      };
    }

    return { allowed: true, unlimited: false, currentCount, resetApplied, month: currentMonth };
  } catch (e) {
    console.warn('[checkUserFaxQuota Warning]', e.message);
    return { allowed: true, unlimited: false, currentCount: 0, month: currentMonth };
  }
}

// 팩스 발송 성공 시 잔여 횟수 1회 자동 차감 (관리자/식구/위라클/SVIP는 무제한으로 미차감)
async function deductUserFaxQuota(userId) {
  if (!userId) return null;

  try {
    const { url, key } = getSupabaseCreds();
    const currentMonth = getCurrentKstMonth();

    const getRes = await fetch(`${url}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=id,user_grade,fax_count,settings`, {
      headers: { 'apikey': key, 'Authorization': `Bearer ${key}` }
    });
    const users = await getRes.json();
    if (!Array.isArray(users) || users.length === 0) return null;

    const u = users[0];

    // 관리자/식구/위라클(vip, family)/SVIP는 무제한이므로 차감하지 않음
    if (isUnlimitedFaxGrade(u.user_grade)) {
      return { deducted: false, unlimited: true, remaining: Number(u.fax_count ?? 0) };
    }

    const isVip = isVipFaxGrade(u.user_grade);
    const currentSettings = (u.settings && typeof u.settings === 'object') ? { ...u.settings } : {};
    const currentCount = Number(u.fax_count ?? 0);
    const nextCount = Math.max(0, currentCount - 1);

    const patchBody = { fax_count: nextCount };
    if (isVip && currentSettings.fax_reset_month !== currentMonth) {
      patchBody.settings = { ...currentSettings, fax_reset_month: currentMonth };
    }

    await fetch(`${url}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      headers: {
        'apikey': key,
        'Authorization': `Bearer ${key}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(patchBody)
    });
    console.log(`[Fax Deduct Success] 유저 ${userId} 팩스 잔여량: ${currentCount} -> ${nextCount}회`);
    return { deducted: true, unlimited: false, remaining: nextCount };
  } catch (e) {
    console.warn('[deductUserFaxQuota Warning]', e.message);
    return null;
  }
}

// Vercel Cron 또는 관리자 호출 권한 검증 (월간 일괄 초기화용)
async function verifyAdminOrCron(req) {
  // 1. Vercel Cron 공식 헤더
  if (req.headers['x-vercel-cron']) {
    if (!process.env.CRON_SECRET) return true;
    if (req.headers.authorization === `Bearer ${process.env.CRON_SECRET}`) return true;
  }

  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.split(' ')[1];

  // 2. CRON_SECRET 직접 일치
  if (process.env.CRON_SECRET && token === process.env.CRON_SECRET) {
    return true;
  }

  // 3. 관리자 Supabase JWT 검증
  try {
    const { url, key } = getSupabaseCreds();
    const userRes = await fetch(`${url}/auth/v1/user`, {
      headers: { 'apikey': key, 'Authorization': `Bearer ${token}` }
    });
    if (!userRes.ok) return false;
    const authUser = await userRes.json();
    if (!authUser || !authUser.id) return false;

    const email = String(authUser.email || '').toLowerCase().trim();
    if (email === 'boheomdapda@gmail.com' || email === 'bohwan5189@gmail.com') {
      return true;
    }

    const profRes = await fetch(`${url}/rest/v1/profiles?id=eq.${encodeURIComponent(authUser.id)}&select=email,role,user_grade,access_grades,team`, {
      headers: { 'apikey': key, 'Authorization': `Bearer ${key}` }
    });
    const profs = await profRes.json();
    if (!Array.isArray(profs) || profs.length === 0) return false;
    const p = profs[0];
    const combined = `${p.user_grade || ''},${p.access_grades || ''},${p.role || ''}`.toLowerCase().split(',').map(s => s.trim());
    return (
      combined.some(g => ['admin', 'manager', 'm', '관리자', '총괄관리자', '운영자'].includes(g)) ||
      p.team === '관리자' ||
      p.team === '본사'
    );
  } catch (e) {
    console.warn('[verifyAdminOrCron Warning]', e.message);
    return false;
  }
}

// 매월 1일 전체 순수 VIP 회원 팩스 30회 일괄 초기화 (이미 이번 달 초기화된 회원은 건너뜀)
async function resetAllVipFaxMonthly() {
  const currentMonth = getCurrentKstMonth();
  const { url, key } = getSupabaseCreds();

  const res = await fetch(`${url}/rest/v1/profiles?select=id,user_grade,fax_count,settings`, {
    headers: { 'apikey': key, 'Authorization': `Bearer ${key}` }
  });
  const users = await res.json();
  if (!Array.isArray(users)) {
    return { success: false, month: currentMonth, message: 'Failed to load profiles' };
  }

  let totalVip = 0;
  let resetCount = 0;

  for (const u of users) {
    if (!isVipFaxGrade(u.user_grade)) continue;
    totalVip++;
    const currentSettings = (u.settings && typeof u.settings === 'object') ? { ...u.settings } : {};
    if (currentSettings.fax_reset_month === currentMonth) continue;

    const nextSettings = { ...currentSettings, fax_reset_month: currentMonth };
    const patchRes = await fetch(`${url}/rest/v1/profiles?id=eq.${encodeURIComponent(u.id)}`, {
      method: 'PATCH',
      headers: {
        'apikey': key,
        'Authorization': `Bearer ${key}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        fax_count: VIP_MONTHLY_FAX_QUOTA,
        settings: nextSettings
      })
    });
    if (patchRes.ok) {
      resetCount++;
    }
  }

  console.log(`[Fax Monthly Reset All] ${currentMonth}: 대상 VIP ${totalVip}명 중 ${resetCount}명 30회 초기화 완료`);
  return { success: true, month: currentMonth, totalVip, resetCount };
}

module.exports = async function handler(req, res) {
  // CORS 헤더 설정
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Vercel Cron: 매월 1일 VIP 팩스 30회 일괄 초기화 엔드포인트 (GET /api/send-fax?action=monthly_reset_all)
  if (req.method === 'GET' && req.query && req.query.action === 'monthly_reset_all') {
    try {
      const authorized = await verifyAdminOrCron(req);
      if (!authorized) {
        return res.status(403).json({ success: false, message: 'Forbidden: Cron or Admin authorization required' });
      }
      const result = await resetAllVipFaxMonthly();
      return res.status(200).json(result);
    } catch (err) {
      console.error('[Fax Monthly Reset GET Error]', err);
      return res.status(500).json({ success: false, message: err.message || 'Monthly reset error' });
    }
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Method Not Allowed' });
  }

  let tempFilePath = null;

  try {
    let body = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch (pe) {
        return res.status(400).json({ success: false, message: 'Invalid JSON body' });
      }
    }

    // 1. 로그인/페이지 진입 시 VIP 월간 30회 자동 초기화 & 최신 잔여 횟수 동기화 액션
    if (body && body.action === 'sync_quota') {
      const targetUserId = body.userId;
      if (!targetUserId) {
        return res.status(400).json({ success: false, message: 'userId is required' });
      }
      const quota = await checkUserFaxQuota(targetUserId);
      return res.status(200).json({
        success: true,
        unlimited: Boolean(quota.unlimited),
        fax_count: quota.currentCount ?? 0,
        resetApplied: Boolean(quota.resetApplied),
        month: quota.month || getCurrentKstMonth()
      });
    }

    // 2. 관리자 컨트롤타워에서 호출하는 전체 VIP 월간 30회 일괄 초기화 액션
    if (body && body.action === 'monthly_reset_all') {
      const authorized = await verifyAdminOrCron(req);
      if (!authorized) {
        return res.status(403).json({ success: false, message: 'Forbidden: Admin authorization required' });
      }
      const result = await resetAllVipFaxMonthly();
      return res.status(200).json(result);
    }

    const {
      userId,
      receiverNumber,
      receiverName,
      pdfBase64,
      pdfUrl,
      senderNumber,
      plannerPhone,
      plannerName,
      clientName,
      companyName,
      callCenter,
      pageCount
    } = body || {};

    if (!receiverNumber || (!pdfBase64 && !pdfUrl)) {
      return res.status(400).json({
        success: false,
        message: '필수 전송 정보가 누락되었습니다. (수신번호 또는 PDF 데이터 누락)'
      });
    }

    // 3. 서버 측 팩스 잔여 횟수 사전 검증 (+ 매월 1일 VIP 30회 자동 리셋)
    if (userId) {
      const quotaCheck = await checkUserFaxQuota(userId);
      if (!quotaCheck.allowed) {
        return res.status(403).json({
          success: false,
          code: 'FAX_QUOTA_EXHAUSTED',
          currentCount: 0,
          message: quotaCheck.message || '보유하신 팩스 전송 가능 횟수(0회)를 모두 소진하셨습니다.'
        });
      }
    }

    // 파일 생성 (/tmp 경로)
    tempFilePath = path.join(os.tmpdir(), `claim_${Date.now()}_${Math.random().toString(36).substring(7)}.pdf`);
    let pdfBuffer;
    if (pdfUrl) {
      console.log('[Fax] Downloading PDF from URL:', pdfUrl);
      const fetchRes = await fetch(pdfUrl);
      if (!fetchRes.ok) {
        throw new Error('스토리지에서 PDF 파일을 가져오지 못했습니다. (HTTP ' + fetchRes.status + ')');
      }
      const arrayBuf = await fetchRes.arrayBuffer();
      pdfBuffer = Buffer.from(arrayBuf);
    } else {
      const cleanBase64 = String(pdfBase64).replace(/^data:application\/pdf;base64,/, '').trim();
      pdfBuffer = Buffer.from(cleanBase64, 'base64');
    }
    fs.writeFileSync(tempFilePath, pdfBuffer);

    const corpNum = process.env.POPBILL_CORP_NUM || '1168180481';
    const sender = senderNumber || process.env.POPBILL_SENDER || '0318755188';
    const cleanReceiver = receiverNumber.replace(/[^0-9]/g, '');

    const faxOptions = {
      SenderNum: sender,
      SenderName: '',
      Receiver: cleanReceiver,
      ReceiverName: receiverName || '보험금청구담당자',
      FilePaths: [tempFilePath],
      ReserveDT: '',
      AdsYN: false,
      Title: '보험금청구서류',
      RequestNum: ''
    };

    const sendFn = typeof faxService.sendFax === 'function'
      ? (s, e) => faxService.sendFax(corpNum, faxOptions, s, e)
      : (typeof faxService.sendFAX === 'function'
        ? (s, e) => faxService.sendFAX(corpNum, sender, cleanReceiver, receiverName || '보험금청구담당자', [tempFilePath], '', '', '', false, '보험금청구서류', '', s, e)
        : null);

    if (!sendFn) {
      throw new Error('팝빌 FaxService 전송 함수(sendFax)를 찾을 수 없습니다.');
    }

    sendFn(
      async (receiptNum) => {
        try {
          if (tempFilePath && fs.existsSync(tempFilePath)) fs.unlinkSync(tempFilePath);
        } catch (e) {}

        // 0. 팩스 발송 성공 시 DB 잔여 횟수 1회 실제 차감 (관리자/식구/위라클/SVIP 제외)
        const deductResult = userId ? await deductUserFaxQuota(userId) : null;

        // 1. 웹훅 콜백 및 결과 조회를 위한 메타데이터 저장
        const meta = {
          receiptNum,
          userId: userId || '',
          plannerPhone: plannerPhone || '',
          plannerName: plannerName || '담당자',
          clientName: clientName || '고객',
          companyName: companyName || receiverName || '보험사',
          callCenter: callCenter || '대표번호',
          pageCount: pageCount || 1,
          sender: sender,
          receiverNumber: cleanReceiver,
          createdAt: new Date().toISOString()
        };
        await saveFaxMeta(receiptNum, meta);

        // 2. [템플릿 1: 접수 안내 026100002382] 카카오 알림톡 자동 전송
        if (plannerPhone) {
          try {
            const alimContent = fillTemplate(TEMPLATES.ING.raw, {
              '담당자명': meta.plannerName,
              '고객명': meta.clientName,
              '보험사명': meta.companyName,
              '페이지수': meta.pageCount,
              '접수번호': receiptNum
            });
            await sendAlimtalk(corpNum, TEMPLATES.ING.code, sender, alimContent, plannerPhone, meta.plannerName);
          } catch (kakaoErr) {
            console.error('[Alimtalk Send Failed]', kakaoErr);
          }
        }

        // 통합 통계 서버 기록 (비동기 무차단)
        try {
          const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || DEFAULT_SUPABASE_URL;
          const sbKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
          if (sbKey) {
            fetch(sbUrl + '/rest/v1/site_analytics_logs', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', apikey: sbKey, Authorization: 'Bearer ' + sbKey, Prefer: 'return=minimal' },
              body: JSON.stringify({
                event_type: 'service_use',
                page_key: 'claim',
                page_label: '보험금 청구',
                service_key: 'claim_fax',
                service_label: '보험금 청구 · 팩스 발송',
                user_name: (meta && meta.plannerName) || null,
                meta: { company: (meta && meta.companyName) || '', pages: (meta && meta.pageCount) || 1 }
              })
            }).catch(() => {});
          }
        } catch (_) {}

        return res.status(200).json({
          success: true,
          receiptNum: receiptNum,
          remainingFaxCount: deductResult && !deductResult.unlimited ? deductResult.remaining : undefined,
          unlimitedFax: deductResult ? Boolean(deductResult.unlimited) : undefined,
          message: '팩스 발송이 성공적으로 접수되었습니다.'
        });
      },
      (error) => {
        try {
          if (tempFilePath && fs.existsSync(tempFilePath)) fs.unlinkSync(tempFilePath);
        } catch (e) {}
        console.error('Popbill Fax Error Code:', error.code, 'Message:', error.message);
        return res.status(400).json({
          success: false,
          code: error.code,
          message: error.message || '팝빌 팩스 발송 중 오류가 발생했습니다.'
        });
      }
    );
  } catch (err) {
    try {
      if (tempFilePath && fs.existsSync(tempFilePath)) fs.unlinkSync(tempFilePath);
    } catch (e) {}
    console.error('SendFax Server Error:', err);
    return res.status(500).json({
      success: false,
      message: err.message || 'Internal Server Error'
    });
  }
};
