const crypto = require('crypto');
const popbill = require('popbill');

const SUPABASE_URL = (process.env.SUPABASE_URL || 'https://tjohrovsvgnkrlqhjkwt.supabase.co').replace(/\/$/, '');
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_KEY || 'sb_publishable_m2fpA60L66F8uGnynEbmvg_BBepUlmR';

const HYPHEN_BASE_URL = process.env.HYPHEN_BASE_URL || 'https://api.hyphen.im';
const HYPHEN_USER_ID = process.env.HYPHEN_USER_ID || '';
const HYPHEN_HKEY = process.env.HYPHEN_HKEY || '';

const EP_NHIS_TREAT = '/in0002000427';
const EP_HOMETAX_MED = '/in0076001151';
const EP_KCIS_PAYOUT = '/in0017000052';

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

const POPBILL_IS_TEST = process.env.POPBILL_IS_TEST === 'true';
popbill.config({
    LinkID: process.env.POPBILL_LINK_ID || 'WERACLELAB',
    SecretKey: process.env.POPBILL_SECRET_KEY || 'dJeTv/Yfc5xc8xfImnY2ypmt1aVfv/tG4LcPzP1FBec=',
    IsTest: POPBILL_IS_TEST,
    defaultErrorHandler: function (err) {
        console.error('[HiddenClaim Popbill Error]', err);
    }
});

const popbillKakaoSvc = popbill.KakaoService();
const popbillMsgSvc = popbill.MessageService();

const POPBILL_CORP_NUM = process.env.POPBILL_CORP_NUM || '1168180481';
const POPBILL_SENDER = process.env.POPBILL_SENDER || '0318755188';
const POPBILL_HC_TEMPLATE_CODE = (process.env.POPBILL_HC_TEMPLATE_CODE || '026120001493').trim();

const ALLOWED_ORIGINS = [
    'https://weraclelab.com',
    'https://www.weraclelab.com',
    'https://xn--ok0b34c354c.com',
    'https://www.xn--ok0b34c354c.com',
    'http://localhost:3000',
    'http://127.0.0.1:5500'
];

function setCors(req, res) {
    const origin = req.headers?.origin || '';
    if (ALLOWED_ORIGINS.includes(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
    } else {
        res.setHeader('Access-Control-Allow-Origin', '*');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

function generateShortToken() {
    return 'hc_' + crypto.randomBytes(6).toString('hex');
}

function maskPhone(phone) {
    const d = String(phone || '').replace(/[^0-9]/g, '');
    if (d.length === 11) return `${d.slice(0, 3)}-****-${d.slice(7)}`;
    if (d.length === 10) return `${d.slice(0, 3)}-***-${d.slice(6)}`;
    return d ? '****' : '';
}

function formatPhoneHyphen(numStr) {
    const d = String(numStr || '').replace(/[^0-9]/g, '');
    if (d.length === 11) return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
    if (d.length === 10) {
        return d.startsWith('02')
            ? `${d.slice(0, 2)}-${d.slice(2, 6)}-${d.slice(6)}`
            : `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
    }
    return numStr || '031-875-5188';
}

function extractBirthInfo(rrn) {
    const clean = String(rrn || '').replace(/[^0-9]/g, '');
    if (clean.length < 7) return '';
    const yy = clean.slice(0, 2);
    const genderDigit = clean.slice(6, 7);
    const century = ['1', '2', '5', '6'].includes(genderDigit) ? '19' : '20';
    const genderLabel = ['1', '3', '5', '7'].includes(genderDigit) ? '남' : '여';
    return `${century}${yy}년생 (${genderLabel})`;
}

function formatDateHyphen(raw) {
    const d = String(raw || '').replace(/[^0-9]/g, '');
    if (d.length === 8) return `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`;
    if (d.length === 6) return `${d.slice(0, 4)}-${d.slice(4, 6)}-01`;
    return String(raw || '').slice(0, 10);
}

function calcRemainingDays(dateStr) {
    const clean = formatDateHyphen(dateStr);
    if (!clean || clean.length < 10) return 999;
    const treatDate = new Date(`${clean}T00:00:00`);
    if (Number.isNaN(treatDate.getTime())) return 999;
    const expireDate = new Date(treatDate);
    expireDate.setFullYear(expireDate.getFullYear() + 3);
    const diffMs = expireDate.getTime() - Date.now();
    return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

function getLast3YearsDates() {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const endDate = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
    const startDt = new Date(now.getFullYear() - 3, now.getMonth(), now.getDate());
    const startDate = `${startDt.getFullYear()}${pad(startDt.getMonth() + 1)}${pad(startDt.getDate())}`;
    const currentYear = now.getFullYear();
    const hometaxYears = [String(currentYear - 1), String(currentYear - 2), String(currentYear - 3)];
    return { startDate, endDate, hometaxYears, currentYear };
}

async function sbRequest(method, query = '', body = null) {
    const url = `${SUPABASE_URL}/rest/v1/hidden_claim_requests${query}`;
    const opts = {
        method,
        headers: {
            'apikey': SUPABASE_KEY,
            'Authorization': `Bearer ${SUPABASE_KEY}`,
            'Content-Type': 'application/json',
            'Prefer': method === 'POST' ? 'return=representation' : 'return=minimal'
        }
    };
    if (body !== null) opts.body = JSON.stringify(body);
    const resp = await fetch(url, opts);
    const text = await resp.text();
    if (!resp.ok) {
        throw new Error(`Supabase(${method}) 오류 [${resp.status}]: ${text}`);
    }
    if (!text) return null;
    try {
        return JSON.parse(text);
    } catch {
        return text;
    }
}

async function purgeExpiredRecords() {
    try {
        const nowIso = new Date().toISOString();
        await sbRequest('DELETE', `?expires_at=lt.${encodeURIComponent(nowIso)}`);
    } catch (err) {
        console.warn('[HC Purge Warning]', err.message);
    }
}

function buildHcInviteMessage({ customerName, plannerDisplay, plannerContact, authUrl }) {
    return [
        `[위라클] 숨은보험금 찾기 간편인증 안내`,
        `안녕하세요 ${customerName}님,`,
        `요청하신 최근 3년 내 미청구 실손의료비 및 정액 특약(수술·입원·진단비 등) 점검을 위해 본인인증 링크를 안내해 드립니다.`,
        `■ 요청 담당자: ${plannerDisplay}`,
        `■ 본인인증 링크:`,
        `${authUrl}`,
        `위 보안 링크에 접속하여 간편인증을 완료해 주시면 미청구 의심 내역을 정리하여 담당자에게 안전하게 전달됩니다.`,
        `(입력하시는 주민등록번호 및 비밀번호는 조회 직후 즉시 폐기되며, 분석 결과는 7일 후 자동 파기됩니다.)`,
        `※ 문의: ${plannerDisplay} (${plannerContact})`
    ].join('\n');
}

function sendPopbillLms(receiverPhone, receiverName, subject, content) {
    return new Promise((resolve) => {
        const cleanRcv = String(receiverPhone || '').replace(/[^0-9]/g, '');
        if (!cleanRcv || cleanRcv.length < 10) {
            return resolve({ success: false, error: '유효하지 않은 수신자 휴대폰 번호입니다.' });
        }
        popbillMsgSvc.sendLMS_one(
            POPBILL_CORP_NUM,
            POPBILL_SENDER,
            cleanRcv,
            receiverName || '고객',
            subject,
            content,
            '',
            false,
            '',
            '',
            (receiptNum) => resolve({ success: true, channel: 'LMS', receiptNum }),
            (err) => resolve({ success: false, error: `[팝빌 문자 오류 ${err.code}] ${err.message}` })
        );
    });
}

function isValidKoreanMobile(phone) {
    const d = String(phone || '').replace(/[^0-9]/g, '');
    return /^01[016789]\d{7,8}$/.test(d);
}

function sendPopbillHcInvite({ receiverPhone, customerName, plannerName, plannerCompany, plannerPhone, authUrl }) {
    return new Promise(async (resolve) => {
        const cleanRcv = String(receiverPhone || '').replace(/[^0-9]/g, '');
        if (!isValidKoreanMobile(cleanRcv)) {
            return resolve({ success: false, error: '유효한 휴대폰 번호(010 등 10~11자리)를 입력해 주세요. (주민번호·오타 불가)' });
        }

        const pNameOnly = String(plannerName || '담당 설계사').trim();
        const plannerDisplay = [
            String(plannerCompany || '').trim(),
            pNameOnly.endsWith('설계사') ? pNameOnly : `${pNameOnly} 설계사`
        ].filter(Boolean).join(' ');

        const cleanPlannerTel = String(plannerPhone || '').replace(/[^0-9]/g, '');
        const plannerContact = cleanPlannerTel.length >= 9
            ? formatPhoneHyphen(cleanPlannerTel)
            : formatPhoneHyphen(POPBILL_SENDER);

        const content = buildHcInviteMessage({
            customerName,
            plannerDisplay,
            plannerContact,
            authUrl
        });
        const subject = '[위라클] 숨은보험금 찾기 간편인증 안내';

        if (POPBILL_HC_TEMPLATE_CODE) {
            const tryAlim = (altType) => {
                try {
                    popbillKakaoSvc.sendATS_one(
                        POPBILL_CORP_NUM,
                        POPBILL_HC_TEMPLATE_CODE,
                        POPBILL_SENDER,
                        content,
                        content,
                        altType,
                        '',
                        cleanRcv,
                        customerName || '고객',
                        (receiptNum) => resolve({ success: true, channel: 'ALIMTALK', receiptNum, content }),
                        async (err) => {
                            const code = err && err.code;
                            if (altType === 'C') {
                                return tryAlim('');
                            }
                            const alimErr = `[알림톡 오류 ${code}] ${err && err.message ? err.message : ''}`.trim();
                            console.warn('[HC Alimtalk Fallback -> LMS]', code, err && err.message);
                            const lmsRes = await sendPopbillLms(cleanRcv, customerName, subject, content);
                            resolve({
                                ...lmsRes,
                                error: lmsRes.success ? undefined : `${alimErr} / ${lmsRes.error || ''}`,
                                alimtalkError: alimErr,
                                content
                            });
                        }
                    );
                } catch (syncErr) {
                    sendPopbillLms(cleanRcv, customerName, subject, content).then((lmsRes) => {
                        resolve({ ...lmsRes, alimtalkError: syncErr.message, content });
                    });
                }
            };
            return tryAlim('C');
        }

        const lmsRes = await sendPopbillLms(cleanRcv, customerName, subject, content);
        return resolve({ ...lmsRes, content });
    });
}

async function callHyphen(endpoint, payload) {
    if (!HYPHEN_USER_ID || !HYPHEN_HKEY) {
        throw new Error('서버에 HYPHEN_USER_ID 또는 HYPHEN_HKEY 환경변수가 설정되지 않았습니다.');
    }
    const resp = await fetch(`${HYPHEN_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'user-id': HYPHEN_USER_ID,
            'Hkey': HYPHEN_HKEY
        },
        body: JSON.stringify(payload)
    });
    const text = await resp.text();
    console.log('[HYPHEN RESP]', endpoint, text.slice(0, 1500));
    try {
        return JSON.parse(text);
    } catch {
        if (/Web firewall security policies|Detect client IP/i.test(text)) {
            const ipMatch = text.match(/x-forward-for\s*:\s*([0-9a-fA-F.:]+)/i);
            const detectedIp = ipMatch ? ipMatch[1] : '';
            throw new Error('하이픈 웹방화벽(WAF)에 의해 서버 IP' + (detectedIp ? ' (' + detectedIp + ')' : '') + ' 요청이 차단되었습니다. 서버 한국 리전(icn1) 또는 허용 IP 설정을 확인해 주세요.');
        }
        throw new Error(`하이픈 응답 JSON 파싱 실패 [${resp.status}]: ${text.slice(0, 200)}`);
    }
}

function findDeepKey(obj, targetKeys, depth = 0, maxDepth = 6) {
    if (!obj || typeof obj !== 'object' || depth > maxDepth) return null;
    const targets = targetKeys.map(k => k.toLowerCase());
    for (const key of Object.keys(obj)) {
        if (targets.includes(key.toLowerCase()) && obj[key] !== null && obj[key] !== undefined) {
            return obj[key];
        }
    }
    for (const key of Object.keys(obj)) {
        const val = obj[key];
        if (val && typeof val === 'object') {
            const found = findDeepKey(val, targetKeys, depth + 1, maxDepth);
            if (found) return found;
        }
    }
    return null;
}

function findAllDeep(obj, targetKeys, depth = 0, maxDepth = 6, results = []) {
    if (!obj || typeof obj !== 'object' || depth > maxDepth) return results;
    const targets = targetKeys.map(k => k.toLowerCase());
    for (const key of Object.keys(obj)) {
        if (targets.includes(key.toLowerCase()) && obj[key] !== null && obj[key] !== undefined) {
            results.push(obj[key]);
        }
        if (obj[key] && typeof obj[key] === 'object') {
            findAllDeep(obj[key], targetKeys, depth + 1, maxDepth, results);
        }
    }
    return results;
}

function detectInstitutionType(name) {
    if (!name) return '의원';
    if (name.includes('약국')) return '약국';
    if (name.includes('대학교병원') || name.includes('의료원') || name.includes('아산병원') || name.includes('삼성서울') || name.includes('세브란스') || name.includes('서울대병원')) {
        return '상급종합병원';
    }
    if (name.includes('종합병원') || name.includes('병원') || name.includes('한방병원')) {
        return '병원';
    }
    return '의원';
}

function scanFixedBenefitCandidates(item) {
    const candidates = [];
    const code = String(item.diseaseCode || '').toUpperCase();
    const dName = String(item.diseaseName || '');
    const tType = String(item.treatmentType || '');
    const instName = String(item.institutionName || '');
    const combined = `${code} ${dName} ${tType} ${instName}`;

    if (tType.includes('입원')) candidates.push('입원일당(질병/상해 입원 1일~)');
    if (/수술|절제|봉합|적출|파쇄|관절경|내시경하|제왕절개|백내장|녹내장|치핵|용종|폴립|용종절제/.test(combined)) {
        candidates.push('수술비 특약(1~5종·질병/상해·N대수술)');
    }
    if (/창상|열상|자상|봉합/.test(combined)) candidates.push('상해 창상봉합술 특약');
    if (/^S\d{2}|^T0[0-7]|골절|탈구|파절/.test(code) || /골절|탈구|파절/.test(dName)) {
        candidates.push('골절 진단·수술비 특약');
    }
    if (/^T2[0-9]|^T3[0-2]|화상/.test(code) || /화상/.test(dName)) candidates.push('화상 진단·수술비 특약');
    if (/깁스|부목|캐스트|석고/.test(combined)) candidates.push('깁스치료비 특약');
    if (/응급/.test(combined)) candidates.push('응급실 내원진료비 특약');

    return Array.from(new Set(candidates));
}

function mergeClaimDatasets({
    clientName,
    nhisRawList = [],
    hometaxRawList = [],
    kcisRaw = null,
    kcisTried = false,
    kcisError = '',
    ntsTried = false,
    ntsError = ''
}) {
    const toArr = (v) => (!v ? [] : Array.isArray(v) ? v : [v]);
    const itemMap = new Map();
    let totalClaimedPayoutFromNTS = 0;
    const claimReceipts = [];
    const insurancePremiums = [];
    let nhisMatched = false;
    let ntsMatched = false;

    const cleanClientName = String(clientName || '').trim();
    const checkIsSelf = (targetName) => {
        const t = String(targetName || '').trim();
        if (!t || !cleanClientName || t === '본인') return true;
        return t === cleanClientName;
    };

    const makeKey = (date, instName, tType, idxFallback = 0) => {
        const d = formatDateHyphen(date) || `unknown-date-${idxFallback}`;
        const inst = String(instName || '의료기관').trim().replace(/\s+/g, '');
        const tp = String(tType || '').includes('입원') ? '입원' : '외래';
        return `${d}|${inst}|${tp}|${idxFallback}`;
    };

    const buildVisitDetail = ({ instName, instType, tType, dosageDay, presCnt, pAmt, gAmt }) => {
        const deptMatch = String(instName || '').match(/(내과|정형외과|소아청소년과|소아과|이비인후과|치과|피부과|성형외과|안과|산부인과|비뇨의학과|비뇨기과|신경외과|재활의학과|가정의학과|외과|한의원|한방병원|대학병원|성모병원|을지대학교병원|종합병원)/);
        const dept = deptMatch ? deptMatch[1] : '';
        const parts = [];
        if (dept) parts.push(dept);
        if (tType) parts.push(tType);
        if (Number(dosageDay || 0) > 1) parts.push(`${Number(dosageDay)}일분`);
        if (Number(presCnt || 0) > 0 && instType !== '약국') parts.push(`처방 ${Number(presCnt)}회`);

        let actionHint = '소액 통원·약제';
        if (String(tType).includes('입원')) actionHint = '입원 · 실손/입원일당 유력';
        else if (instType === '약국') actionHint = pAmt >= 8000 ? '약제 공제초과 · 영수증 확인' : '소액 약제(8천원 미만)';
        else if (pAmt >= 30000) actionHint = '고액 통원 · 세부내역서 필수';
        else if (pAmt >= 10000) actionHint = '공제초과 · 실손 청구 후보';
        else if (gAmt >= 30000 && pAmt < 10000) actionHint = '급여비중 높음 · 비급여 유무 확인';

        return {
            visitSummary: parts.join(' · ') || tType || '일반진료',
            actionHint
        };
    };

    nhisRawList.forEach((raw) => {
        if (!raw) return;
        const rootList = toArr(raw?.data?.list || findDeepKey(raw, ['list']));
        const subRows = [];
        rootList.forEach((entry) => {
            if (!entry || typeof entry !== 'object') return;
            if (Array.isArray(entry.sublist) && entry.sublist.length > 0) {
                entry.sublist.forEach((sub) => {
                    subRows.push({
                        ...sub,
                        _examinee: entry.examinee || cleanClientName
                    });
                });
            } else if (entry.pharmNm || entry.orgNm || entry.medicalCenter || entry.diagSdate || entry.treatmentStartDate) {
                subRows.push({
                    ...entry,
                    _examinee: entry.examinee || cleanClientName
                });
            }
        });

        const basicTreat = toArr(findDeepKey(raw, ['basicMedicalTreatmentInfoList']));
        const careList = toArr(findDeepKey(raw, ['personalCareInfoList']));
        const rows = subRows.length > 0 ? subRows : (basicTreat.length > 0 ? basicTreat : careList);
        if (rows.length > 0) nhisMatched = true;

        rows.forEach((row, idx) => {
            const instName = row.pharmNm || row.medicalCenter || row.orgNm || '의료기관';
            const instType = detectInstitutionType(instName);
            const dateStr = formatDateHyphen(row.diagSdate || row.treatmentStartDate || row.trtmDt || '');
            const tType = row.diagType || row.inOutpatient || (instType === '약국' ? '처방조제' : '통원');
            const pAmt = Number(String(row.pChargeAmt ?? row.medicalExpensesIPaid ?? row.amt ?? 0).replace(/[^0-9]/g, ''));
            const gAmt = Number(String(row.gvChargeAmt ?? 0).replace(/[^0-9]/g, ''));
            const nhisAmt = pAmt > 0 ? pAmt : gAmt;
            const dosageDay = Number(String(row.dosageDay || 0).replace(/[^0-9]/g, ''));
            const presCnt = Number(String(row.presCnt || 0).replace(/[^0-9]/g, ''));
            const admDay = Number(String(row.admDay || 0).replace(/[^0-9]/g, ''));
            const dxCode = String(row.primaryDxCode || '').trim();
            const dxName = String(row.primaryDxName || '').trim();
            const pName = String(row._examinee || cleanClientName).trim();

            const detail = buildVisitDetail({
                instName,
                instType,
                tType,
                dosageDay,
                presCnt,
                pAmt: nhisAmt,
                gAmt
            });

            const key = makeKey(dateStr, instName, tType, idx);
            const baseObj = {
                id: `HC-${idx + 1}`,
                date: dateStr,
                institutionName: instName,
                institutionType: instType,
                businessNumber: row.hospitalNo || '',
                treatmentType: tType,
                visitSummary: detail.visitSummary,
                actionHint: detail.actionHint,
                dosageDay,
                presCnt,
                admDay,
                govChargeAmount: gAmt,
                patientName: pName,
                isSelf: checkIsSelf(pName),
                diseaseCode: dxCode,
                diseaseName: dxName,
                nhisAmount: nhisAmt,
                hometaxAmount: 0,
                amount: nhisAmt,
                source: 'NHIS',
                remainingDays: calcRemainingDays(dateStr),
                benefitCandidates: []
            };

            if (tType.includes('입원')) baseObj.treatmentType = '입원';
            baseObj.benefitCandidates = scanFixedBenefitCandidates(baseObj);
            itemMap.set(key, baseObj);
        });
    });

    hometaxRawList.forEach((raw, rIdx) => {
        if (!raw) return;
        const defaultYear = String(findDeepKey(raw, ['attrYr', 'bizYear', 'year']) || '');

        const g3Nodes = findAllDeep(raw, ['G0003', 'g0003', 'B101Y', 'B101Y_MedicalExpenses', 'medicalExpenses', 'info']);
        g3Nodes.forEach((g3Block, gIdx) => {
            if (!g3Block || typeof g3Block !== 'object') return;
            const yr = String(g3Block?.attrYr || defaultYear || '');
            const personList = toArr(g3Block?.outB6001 || g3Block?.list || g3Block?.manList || g3Block?.resList || (Array.isArray(g3Block) ? g3Block : [g3Block]));

            personList.forEach((person) => {
                if (!person || typeof person !== 'object') return;
                const pName = String(person.txprNm || person.patientName || cleanClientName || '').trim();
                const isSelf = checkIsSelf(pName);

                totalClaimedPayoutFromNTS += Number(String(person.anulAmt2 || person.claimedAmt || 0).replace(/[^0-9]/g, ''));

                toArr(person.list2 || person.payoutList).forEach((payout, pIdx) => {
                    claimReceipts.push({
                        id: `NTS-PAY-${yr}-${rIdx}-${gIdx}-${pIdx}`,
                        companyName: payout.isnOrgnNm || payout.companyName || '보험회사',
                        businessNumber: payout.isnOrgnDscmNo || '',
                        amount: Number(String(payout.anulSumAmt || payout.amt || payout.amount || 0).replace(/[^0-9]/g, '')),
                        year: yr
                    });
                });

                const orgList = toArr(person.list || person.orgList || person.medList || (person.isnOrgnNm ? [person] : []));
                orgList.forEach((org, oIdx) => {
                    const instName = org.isnOrgnNm || org.orgNm || org.institutionName || '의료기관';
                    const instType = detectInstitutionType(instName);
                    const bizNo = org.isnOrgnDscmNo || org.bizNo || '';

                    let mList = toArr(org.mlist || org.mList || org.detailList);
                    if (mList.length === 0) {
                        const orgAmt = Number(String(org.anulSumAmt || org.amt || org.amount || org.sumAmt || org.totAmt || org.useAmt || 0).replace(/[^0-9]/g, ''));
                        if (orgAmt > 0) {
                            ntsMatched = true;
                            mList = [{ date: org.date || org.treatmentDate || org.trtmDt || `${yr || '2025'}-06-01`, amt: orgAmt }];
                        }
                    }

                    mList.forEach((mItem, mIdx) => {
                        const dateStr = formatDateHyphen(mItem.date || mItem.treatmentDate || mItem.trtmDt || `${yr || '2025'}-06-01`);
                        const amt = Number(String(mItem.amt || mItem.amount || mItem.useAmt || mItem.anulSumAmt || org.anulSumAmt || 0).replace(/[^0-9]/g, ''));
                        if (amt <= 0) return;

                        ntsMatched = true;
                        const tType = instType === '약국' ? '처방조제' : '통원';
                        const detail = buildVisitDetail({ instName, instType, tType, dosageDay: 0, presCnt: 0, pAmt: amt, gAmt: 0 });
                        const key = makeKey(dateStr, instName, tType, `htx_${rIdx}_${gIdx}_${oIdx}_${mIdx}`);
                        const newObj = {
                            id: `HTX-${rIdx}-${gIdx}-${oIdx}-${mIdx}`,
                            date: dateStr,
                            institutionName: instName,
                            institutionType: instType,
                            businessNumber: bizNo,
                            treatmentType: tType,
                            visitSummary: detail.visitSummary,
                            actionHint: detail.actionHint,
                            dosageDay: 0,
                            presCnt: 0,
                            admDay: 0,
                            govChargeAmount: 0,
                            patientName: pName || cleanClientName,
                            isSelf,
                            diseaseCode: '',
                            diseaseName: '',
                            nhisAmount: 0,
                            hometaxAmount: amt,
                            amount: amt,
                            source: 'HOMETAX',
                            remainingDays: calcRemainingDays(dateStr),
                            benefitCandidates: []
                        };
                        newObj.benefitCandidates = scanFixedBenefitCandidates(newObj);
                        itemMap.set(key, newObj);
                    });
                });
            });
        });

        const g1Nodes = findAllDeep(raw, ['G0001', 'g0001', 'A102Y', 'A102Y_InsurancePremiums', 'insurancePremiums']);
        g1Nodes.forEach((g1Block, gIdx) => {
            const personList = toArr(g1Block?.outB6001 || g1Block?.list || g1Block?.manList || (Array.isArray(g1Block) ? g1Block : [g1Block]));
            personList.forEach((person) => {
                if (!person) return;
                toArr(person.list || person.orgList || (person.isnOrgnNm ? [person] : [])).forEach((insu, idx) => {
                    insurancePremiums.push({
                        id: `INS-${rIdx}-${gIdx}-${idx}`,
                        company: insu.isnOrgnNm || insu.companyName || '보험회사',
                        policyNumber: insu.scrtNo || insu.policyNumber || '',
                        name: insu.inscPrdNm || insu.name || '보장성보험',
                        annualAmount: Number(String(insu.anulSumAmt || insu.annualAmount || 0).replace(/[^0-9]/g, '')),
                        startDate: insu.ctrStrtDt || '',
                        endDate: insu.ctrEndDt || ''
                    });
                });
            });
        });
    });

    const kcisPayouts = [];
    let kcisTotalPayout = 0;
    let kcisRecent3YrPayout = 0;
    let kcisMatched = false;

    const isWithin3Years = (dateStr) => {
        const rem = calcRemainingDays(dateStr);
        return rem >= 0 && rem <= 1100;
    };

    if (kcisRaw) {
        const root = kcisRaw.data?.data || kcisRaw.data || kcisRaw;
        const pList = toArr(root.list);
        if (pList.length > 0) kcisMatched = true;

        pList.forEach((item, idx) => {
            const coNm = item.coNm || '보험회사';
            const goodsNm = item.goodsNm || '실손/정액보험';
            const polNo = item.polNo || '';
            const orgDate = formatDateHyphen(item.orgnAccdOccrDtm || '');
            const dtlList = toArr(item.dtlPmntList);

            if (dtlList.length > 0) {
                dtlList.forEach((dtl, dIdx) => {
                    const amt = Number(String(dtl.pmntAmt || item.pmntAmt || 0).replace(/[^0-9]/g, ''));
                    const payDate = formatDateHyphen(dtl.pmntDt || '');
                    const refDate = orgDate || payDate;
                    const recent3Yr = isWithin3Years(refDate);
                    kcisTotalPayout += amt;
                    if (recent3Yr) kcisRecent3YrPayout += amt;

                    kcisPayouts.push({
                        id: `KCIS-${idx}-${dIdx}`,
                        company: coNm,
                        productName: goodsNm,
                        policyNumber: polNo,
                        accidentDate: orgDate,
                        payoutDate: payDate,
                        isRecent3Yr: recent3Yr,
                        payoutClass: dtl.pmntClass || '보험금지급',
                        payoutReason: dtl.pmntResnNm || '',
                        judgementResult: dtl.pmntJgmnRstNm || '지급',
                        payoutAmount: amt
                    });
                });
            } else {
                const amt = Number(String(item.pmntAmt || 0).replace(/[^0-9]/g, ''));
                const recent3Yr = isWithin3Years(orgDate);
                kcisTotalPayout += amt;
                if (recent3Yr) kcisRecent3YrPayout += amt;

                kcisPayouts.push({
                    id: `KCIS-${idx}`,
                    company: coNm,
                    productName: goodsNm,
                    policyNumber: polNo,
                    accidentDate: orgDate,
                    payoutDate: '',
                    isRecent3Yr: recent3Yr,
                    payoutClass: '보험금지급',
                    payoutReason: '',
                    judgementResult: '지급',
                    payoutAmount: amt
                });
            }
        });
    }

    const medicalExpenses = Array.from(itemMap.values()).map((med) => {
        const matchedPay = kcisPayouts.find(p => p.accidentDate && p.accidentDate === med.date);
        return {
            ...med,
            kcisClaimed: Boolean(matchedPay),
            kcisPayoutAmount: matchedPay ? matchedPay.payoutAmount : 0,
            kcisCompany: matchedPay ? matchedPay.company : ''
        };
    });

    medicalExpenses.sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    const nhisStatus = nhisMatched ? 'matched' : (nhisRawList.length > 0 ? 'empty' : 'error');

    let ntsStatus = 'not_tried';
    if (ntsMatched) {
        ntsStatus = 'matched';
    } else if (ntsError) {
        ntsStatus = 'error';
    } else if (ntsTried || hometaxRawList.length > 0) {
        ntsStatus = 'empty';
    }

    let kcisStatus = 'not_tried';
    let resolvedKcisError = String(kcisError || '').trim();
    if (kcisRaw) {
        const kErrYn = kcisRaw?.common?.errYn || kcisRaw?.errYn;
        const kErrMsg = kcisRaw?.common?.errMsg || kcisRaw?.errMsg || '';
        if (kErrYn === 'Y') {
            kcisStatus = 'error';
            if (!resolvedKcisError) resolvedKcisError = kErrMsg || '신정원 조회 오류';
        } else {
            kcisStatus = kcisMatched ? 'matched' : 'empty';
        }
    } else if (resolvedKcisError) {
        kcisStatus = 'error';
    } else if (kcisTried) {
        kcisStatus = 'error';
    }

    return {
        clientName: cleanClientName,
        nhisMatched,
        ntsMatched,
        kcisMatched,
        nhisStatus,
        ntsStatus,
        kcisStatus,
        ntsError: String(ntsError || '').trim(),
        kcisError: resolvedKcisError,
        medicalExpenses,
        totalClaimedPayoutFromNTS,
        claimReceipts,
        kcisPayouts,
        kcisTotalPayout,
        kcisRecent3YrPayout,
        insurancePremiums
    };
}

async function generateHiddenClaimAiBriefing({ customerName, silsonGeneration, kcisMatched, mergedData }) {
    const allItems = Array.isArray(mergedData?.medicalExpenses) ? mergedData.medicalExpenses : [];
    const selfItems = allItems.filter(i => i.isSelf !== false && Number(i.remainingDays ?? 999) >= 0);
    const familyItems = allItems.filter(i => i.isSelf === false && Number(i.remainingDays ?? 999) >= 0);
    const targetItems = selfItems.length > 0 ? selfItems : allItems.filter(i => Number(i.remainingDays ?? 999) >= 0);

    const urgentItems = targetItems.filter(i => i.remainingDays > 0 && i.remainingDays <= 120);
    const benefitItems = targetItems.filter(i => Array.isArray(i.benefitCandidates) && i.benefitCandidates.length > 0);
    const highAmtItems = [...targetItems].sort((a, b) => Number(b.amount || 0) - Number(a.amount || 0)).slice(0, 6);

    const compactPayload = {
        customerName,
        silsonGeneration,
        ntsMatched: Boolean(mergedData?.ntsMatched),
        ntsStatus: mergedData?.ntsStatus || 'not_tried',
        kcisMatched: Boolean(kcisMatched),
        kcisStatus: mergedData?.kcisStatus || 'not_tried',
        selfCount: targetItems.length,
        familyCount: familyItems.length,
        urgentCount: urgentItems.length,
        benefitCount: benefitItems.length,
        kcisTotalPayout: Number(mergedData?.kcisTotalPayout || 0),
        kcisRecent3YrPayout: Number(mergedData?.kcisRecent3YrPayout || 0),
        topItems: highAmtItems.map(i => ({
            date: i.date,
            inst: i.institutionName,
            detail: i.visitSummary || i.treatmentType,
            amt: i.amount,
            daysLeft: i.remainingDays
        })),
        benefitItems: benefitItems.slice(0, 5).map(i => ({
            date: i.date,
            inst: i.institutionName,
            candidates: i.benefitCandidates
        }))
    };

    const fallbackResult = {
        headline: `${customerName}님 미청구 실손·특약 핵심 점검`,
        urgentSummary: urgentItems.length > 0
            ? `소멸시효 임박 ${urgentItems.length}건 우선 확인 필요 (세부내역서·영수증 발급)`
            : `고액 통원·처방 내역부터 영수증·세부내역서 확인 권장`,
        benefitHighlights: highAmtItems.slice(0, 3).map(h => `${h.date} ${h.institutionName} (${h.visitSummary || h.treatmentType}) · ${Number(h.amount || 0).toLocaleString()}원`),
        salesCoaching: `고액 진료 건 청구 대행으로 신뢰 확보 후 반복 통원 부위 및 가족(${familyItems.length}건) 청구 점검으로 상담 확장`,
        customerMessage: `안녕하세요 ${customerName}님,\n최근 3년 병원·약국 이용 내역을 점검해 보니 실손의료비 청구 확인이 필요한 주요 내역이 확인되었습니다.\n청구 기한(3년) 전에 영수증·세부내역서로 함께 확인해 드릴까요? 편하신 시간 알려주세요!`
    };

    if (!GEMINI_API_KEY) return fallbackResult;

    const prompt = `당신은 핵심만 간결하게 짚어주는 보험 보상·영업 코치입니다.
아래 데이터를 보고 설계사가 5초 만에 파악할 수 있도록 아주 짧고 직관적인 JSON만 출력하세요. 긴 줄글 금지.
규칙:
1. 제공된 숫자 외 새 금액 계산 금지.
2. ntsStatus가 'empty'면 국세청 조회 완료 기준 등록 내역 없음, 'not_tried' 또는 'error'면 건보공단·신정원 기준 추정치임을 짧게 반영.
3. 각 항목은 한 줄(25~45자 내외)로 핵심만 작성.

[데이터]
${JSON.stringify(compactPayload)}

[JSON 스키마]
{
  "headline": "한 줄 핵심 요약 (25자 이내)",
  "urgentSummary": "우선 확인 안내 1문장 (45자 이내)",
  "benefitHighlights": ["핵심 점검 포인트 3개 (각 40자 이내, 날짜·병원·금액 중심)"],
  "salesCoaching": "설계사 상담 팁 1~2문장 (60자 이내)",
  "customerMessage": "고객 발송용 깔끔한 카톡 안내문 (3~4줄, 과장·단정 금지)"
}`;

    try {
        const resp = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ role: 'user', parts: [{ text: prompt }] }],
                    generationConfig: { temperature: 0.3, responseMimeType: 'application/json' }
                })
            }
        );
        const data = await resp.json();
        const parsed = JSON.parse(data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}');
        return {
            headline: parsed?.headline || fallbackResult.headline,
            urgentSummary: parsed?.urgentSummary || fallbackResult.urgentSummary,
            benefitHighlights: Array.isArray(parsed?.benefitHighlights) && parsed.benefitHighlights.length ? parsed.benefitHighlights : fallbackResult.benefitHighlights,
            salesCoaching: parsed?.salesCoaching || fallbackResult.salesCoaching,
            customerMessage: parsed?.customerMessage || fallbackResult.customerMessage
        };
    } catch {
        return fallbackResult;
    }
}

function isHometaxSignPendingError(errMsg) {
    const msg = String(errMsg || '').trim();
    if (!msg) return false;
    const fatalPattern = /만료|시간\s*초과|유효하지|세션\s*종료|취소|거절|존재하지|EXPIRE|TIMEOUT|CANCEL|INVALID/i;
    if (fatalPattern.test(msg)) return false;
    const pendingPattern = /미완료|서명|인증.*완료|승인.*완료|진행\s*중|대기|확인.*후|완료.*후|간편인증|본인인증|STEP|SIGN|NOT.*COMPLET|WAIT/i;
    return pendingPattern.test(msg);
}

async function runHometaxComplete(reqRow, options = {}) {
    if (reqRow.status === 'completed' && reqRow.merged_data) {
        return { pending: false, row: reqRow };
    }

    const forceWithoutHometax = Boolean(options.forceWithoutHometax);
    const sess = reqRow.step_session || {};
    const years = Array.isArray(sess.hometaxYears) && sess.hometaxYears.length > 0
        ? sess.hometaxYears
        : getLast3YearsDates().hometaxYears;

    const loginOrgCd = sess.loginOrgCd || 'kakao';
    const hometaxRawList = [];
    const ntsYearErrors = [];

    const extractCookie = (respObj) => {
        const d = respObj?.data || respObj || {};
        return d.cookieData || d.cookie || respObj?.cookieData || respObj?.cookie || '';
    };

    const extractStepData = (respObj) => {
        const d = respObj?.data || respObj || {};
        return d.stepData || respObj?.stepData || '';
    };

    const normalizeStepDataForSign = (rawStepData) => {
        if (!rawStepData) return '';
        const str = String(rawStepData).trim();
        if (!str) return '';
        try {
            const decoded = decodeURIComponent(str);
            return decoded || str;
        } catch {
            return str;
        }
    };

    const hasMedicalPayload = (respObj) => {
        if (!respObj || typeof respObj !== 'object') return false;
        const g3 = findAllDeep(respObj, ['G0003', 'g0003', 'B101Y', 'B101Y_MedicalExpenses', 'medicalExpenses', 'info']);
        return g3.some(node => node && (
            (Array.isArray(node) && node.length > 0) ||
            (typeof node === 'object' && Object.keys(node).length > 0)
        ));
    };

    let savedCookie = extractCookie(sess.hometaxInit);
    const rawInitStepData = sess.hometaxStepData || extractStepData(sess.hometaxInit) || '';
    let currentStepData = normalizeStepDataForSign(rawInitStepData);
    let ntsTried = !forceWithoutHometax;

    const queryAdditionalYear = async (yr, cookieVal) => {
        try {
            const yrResp = await callHyphen(EP_HOMETAX_MED, {
                loginMethod: 'EASY',
                loginOrgCd,
                resNm: sess.customerName || reqRow.customer_name,
                resNo: sess.resNo || '',
                mobileNo: sess.phoneNo || '',
                ...(cookieVal ? { showCookie: 'Y', cookieData: cookieVal, cookie: cookieVal } : {}),
                attrYr: yr,
                mateKndCd: 'G0003'
            });
            const nextCookie = extractCookie(yrResp) || cookieVal;
            if (!yrResp) return;
            const yErrYn = yrResp?.common?.errYn || yrResp?.errYn;
            const yErrMsg = yrResp?.common?.errMsg || yrResp?.errMsg || '';
            if (yErrYn === 'Y') {
                ntsYearErrors.push(`${yr}년: ${yErrMsg || '조회 오류'}`);
                return;
            }
            hometaxRawList.push(yrResp);
            if (!hasMedicalPayload(yrResp) && nextCookie) {
                try {
                    const fallbackResp = await callHyphen(EP_HOMETAX_MED, {
                        loginMethod: 'EASY',
                        loginOrgCd,
                        resNm: sess.customerName || reqRow.customer_name,
                        resNo: sess.resNo || '',
                        mobileNo: sess.phoneNo || '',
                        showCookie: 'Y',
                        cookieData: nextCookie,
                        cookie: nextCookie,
                        attrYr: yr
                    });
                    const fbErrYn = fallbackResp?.common?.errYn || fallbackResp?.errYn;
                    if (fallbackResp && fbErrYn !== 'Y') {
                        hometaxRawList.push(fallbackResp);
                    }
                } catch (fbErr) {
                    console.warn(`[HC Hometax Fallback ${yr} Warning]`, fbErr.message);
                }
            }
        } catch (yrErr) {
            ntsYearErrors.push(`${yr}년: ${yrErr.message}`);
            console.warn(`[HC Hometax Year ${yr} Warning]`, yrErr.message);
        }
    };

    if (!forceWithoutHometax) {
        if (!currentStepData && !savedCookie) {
            ntsYearErrors.push('홈택스 인증 세션이 만료되어 건보공단 내역 기준으로 분석했습니다.');
        } else if (years.length > 0) {
            const firstYr = years[0];
            let firstSucceeded = false;
            try {
                const yr0Resp = await callHyphen(EP_HOMETAX_MED, {
                    loginMethod: 'EASY',
                    loginOrgCd,
                    resNm: sess.customerName || reqRow.customer_name,
                    resNo: sess.resNo || '',
                    mobileNo: sess.phoneNo || '',
                    ...(currentStepData ? { stepMode: 'Y', step: 'sign', stepData: currentStepData } : {}),
                    showCookie: 'Y',
                    ...(savedCookie ? { cookieData: savedCookie, cookie: savedCookie } : {}),
                    attrYr: firstYr,
                    mateKndCd: 'G0003'
                });
                savedCookie = extractCookie(yr0Resp) || savedCookie;
                const y0ErrYn = yr0Resp?.common?.errYn || yr0Resp?.errYn;
                const y0ErrMsg = yr0Resp?.common?.errMsg || yr0Resp?.errMsg || '';

                if (y0ErrYn === 'Y') {
                    if (isHometaxSignPendingError(y0ErrMsg)) {
                        return {
                            pending: true,
                            message: y0ErrMsg || '아직 인증 앱에서 2차(홈택스) 서명이 완료되지 않았습니다.'
                        };
                    }
                    ntsYearErrors.push(`${firstYr}년: ${y0ErrMsg || '조회 오류'}`);
                } else if (yr0Resp) {
                    firstSucceeded = true;
                    hometaxRawList.push(yr0Resp);
                    if (!hasMedicalPayload(yr0Resp) && savedCookie) {
                        try {
                            const fallbackResp = await callHyphen(EP_HOMETAX_MED, {
                                loginMethod: 'EASY',
                                loginOrgCd,
                                resNm: sess.customerName || reqRow.customer_name,
                                resNo: sess.resNo || '',
                                mobileNo: sess.phoneNo || '',
                                showCookie: 'Y',
                                cookieData: savedCookie,
                                cookie: savedCookie,
                                attrYr: firstYr
                            });
                            savedCookie = extractCookie(fallbackResp) || savedCookie;
                            const fbErrYn = fallbackResp?.common?.errYn || fallbackResp?.errYn;
                            if (fallbackResp && fbErrYn !== 'Y') {
                                hometaxRawList.push(fallbackResp);
                            }
                        } catch (fbErr) {
                            console.warn(`[HC Hometax Fallback ${firstYr} Warning]`, fbErr.message);
                        }
                    }
                }
            } catch (yr0Err) {
                ntsYearErrors.push(`${firstYr}년: ${yr0Err.message}`);
                console.warn(`[HC Hometax Year ${firstYr} Warning]`, yr0Err.message);
            }

            if (firstSucceeded && savedCookie && years.length > 1) {
                await Promise.all(years.slice(1).map((yr) => queryAdditionalYear(yr, savedCookie)));
            }
        }
    } else {
        ntsYearErrors.push('홈택스 2차 서명 생략(건보공단 내역 우선 분석)');
    }

    const clientName = sess.customerName || reqRow.customer_name;
    const merged = mergeClaimDatasets({
        clientName,
        nhisRawList: sess.nhisRawList || [],
        hometaxRawList,
        kcisRaw: sess.kcisRaw || null,
        kcisTried: Boolean(sess.kcisTried),
        kcisError: sess.kcisError || '',
        ntsTried,
        ntsError: hometaxRawList.length === 0 && ntsYearErrors.length > 0 ? ntsYearErrors[0] : ''
    });

    const aiResult = await generateHiddenClaimAiBriefing({
        customerName: clientName,
        silsonGeneration: reqRow.silson_generation || 3,
        kcisMatched: merged.kcisMatched,
        mergedData: merged
    });

    const urgentCount = merged.medicalExpenses.filter(i => i.remainingDays > 0 && i.remainingDays <= 120).length;
    const benefitCount = merged.medicalExpenses.filter(i => (i.benefitCandidates || []).length > 0).length;
    const totalExpense = merged.medicalExpenses.reduce((s, i) => s + Number(i.amount || 0), 0);

    const updated = {
        ...reqRow,
        status: 'completed',
        error_msg: null,
        completed_at: new Date().toISOString(),
        nhis_matched: merged.nhisMatched,
        nts_matched: merged.ntsMatched,
        kcis_matched: merged.kcisMatched,
        step_session: {},
        summary_meta: {
            ...(reqRow.summary_meta || {}),
            totalRecords: merged.medicalExpenses.length,
            totalExpense,
            urgentCount,
            benefitCount,
            nhisStatus: merged.nhisStatus,
            ntsStatus: merged.ntsStatus,
            kcisStatus: merged.kcisStatus,
            ntsError: merged.ntsError || '',
            kcisError: merged.kcisError || ''
        },
        merged_data: merged,
        ai_result: aiResult
    };

    await sbRequest('PATCH', `?id=eq.${encodeURIComponent(reqRow.id)}`, updated);
    return { pending: false, row: updated };
}

module.exports = async function handler(req, res) {
    setCors(req, res);
    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    let reqBody = req.body || {};
    if (typeof reqBody === 'string') {
        try { reqBody = JSON.parse(reqBody); } catch { reqBody = {}; }
    }
    const action = String(reqBody.action || req.query?.action || '').trim();

    if (!action) {
        return res.status(400).json({ success: false, error: 'action 파라미터가 필요합니다.' });
    }

    // [1] 현황 목록 조회
    if (action === 'hc_list_requests') {
        try {
            await purgeExpiredRecords();
            const plannerId = String(reqBody.plannerId || req.query?.plannerId || '').trim();
            if (!plannerId) {
                return res.status(400).json({ success: false, error: 'plannerId가 필요합니다.' });
            }
            const rows = await sbRequest(
                'GET',
                `?planner_id=eq.${encodeURIComponent(plannerId)}&select=id,token,planner_id,planner_name,planner_company,planner_phone,customer_name,customer_phone,birth_info,silson_generation,status,kcis_matched,nts_matched,nhis_matched,error_msg,summary_meta,created_at,completed_at,expires_at&order=created_at.desc&limit=100`
            );
            return res.status(200).json({ success: true, requests: Array.isArray(rows) ? rows : [] });
        } catch (err) {
            return res.status(500).json({ success: false, error: err.message });
        }
    }

    // [2] 요청 생성 (링크만 복사 시 sendNow=false → 팝빌 호출 없이 토큰만 생성)
    if (action === 'hc_create_request') {
        try {
            await purgeExpiredRecords();
            const plannerId = String(reqBody.plannerId || 'guest').trim();
            const plannerName = String(reqBody.plannerName || '담당 설계사').trim();
            const plannerCompany = String(reqBody.plannerCompany || '').trim();
            let plannerPhone = String(reqBody.plannerPhone || '').trim();
            const customerName = String(reqBody.customerName || '').trim();
            const rawCustomerPhone = String(reqBody.customerPhone || '').replace(/[^0-9]/g, '');
            const silsonGeneration = Math.min(5, Math.max(1, Number(reqBody.silsonGeneration || 3)));
            const sendNow = Boolean(reqBody.sendNow);

            if (!customerName) {
                return res.status(400).json({ success: false, error: '고객 성명을 입력해 주세요.' });
            }
            if (sendNow && rawCustomerPhone.length < 10) {
                return res.status(400).json({ success: false, error: '알림톡/문자를 발송할 고객 휴대폰 번호를 정확히 입력해 주세요.' });
            }

            if (!plannerPhone && plannerId && !plannerId.startsWith('planner_')) {
                try {
                    const pResp = await fetch(
                        `${SUPABASE_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(plannerId)}&select=phone,name,company&limit=1`,
                        { headers: { 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${SUPABASE_KEY}` } }
                    );
                    const pRows = await pResp.json();
                    if (Array.isArray(pRows) && pRows[0]?.phone) {
                        plannerPhone = pRows[0].phone;
                    }
                } catch {}
            }

            const token = generateShortToken();
            const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

            const insertPayload = {
                token,
                planner_id: plannerId,
                planner_name: plannerName,
                planner_company: plannerCompany,
                planner_phone: plannerPhone,
                customer_name: customerName,
                customer_phone: maskPhone(rawCustomerPhone),
                silson_generation: silsonGeneration,
                status: 'pending_auth',
                summary_meta: rawCustomerPhone ? { rawPhone: rawCustomerPhone } : {},
                expires_at: expiresAt
            };

            const created = await sbRequest('POST', '', insertPayload);
            const row = Array.isArray(created) ? created[0] : created;

            let sendResult = null;
            if (sendNow && rawCustomerPhone) {
                const originUrl = String(reqBody.authBaseUrl || 'https://weraclelab.com/final/hiddenclaim/auth.html').split('?')[0];
                const authUrl = `${originUrl}?t=${encodeURIComponent(token)}`;
                sendResult = await sendPopbillHcInvite({
                    receiverPhone: rawCustomerPhone,
                    customerName,
                    plannerName,
                    plannerCompany,
                    plannerPhone,
                    authUrl
                });
            }

            return res.status(200).json({ success: true, request: row, sendResult });
        } catch (err) {
            return res.status(500).json({ success: false, error: err.message });
        }
    }

    // [2-2] 재발송
    if (action === 'hc_resend_invite') {
        try {
            const reqId = String(reqBody.requestId || '').trim();
            const overridePhone = String(reqBody.customerPhone || '').replace(/[^0-9]/g, '');
            if (!reqId) return res.status(400).json({ success: false, error: '요청 ID가 없습니다.' });

            const rows = await sbRequest('GET', `?id=eq.${encodeURIComponent(reqId)}&select=*&limit=1`);
            const item = Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
            if (!item) return res.status(404).json({ success: false, error: '요청 내역을 찾을 수 없습니다.' });

            const targetPhone = overridePhone || item.summary_meta?.rawPhone || '';
            if (!isValidKoreanMobile(targetPhone)) {
                return res.status(400).json({ success: false, needPhone: true, error: '유효한 휴대폰 번호가 없습니다. (010 번호 입력 필요)' });
            }
            if (overridePhone && isValidKoreanMobile(overridePhone)) {
                try {
                    const nextMeta = Object.assign({}, item.summary_meta || {}, { rawPhone: overridePhone });
                    await sbRequest('PATCH', `?id=eq.${encodeURIComponent(reqId)}`, {
                        customer_phone: maskPhone(overridePhone),
                        summary_meta: nextMeta
                    });
                } catch {}
            }

            const originUrl = String(reqBody.authBaseUrl || 'https://weraclelab.com/final/hiddenclaim/auth.html').split('?')[0];
            const authUrl = `${originUrl}?t=${encodeURIComponent(item.token)}`;

            const sendResult = await sendPopbillHcInvite({
                receiverPhone: targetPhone,
                customerName: item.customer_name,
                plannerName: item.planner_name || reqBody.plannerName,
                plannerCompany: item.planner_company || reqBody.plannerCompany,
                plannerPhone: item.planner_phone || reqBody.plannerPhone,
                authUrl
            });

            if (!sendResult.success) {
                return res.status(400).json({ success: false, error: sendResult.error || '발송에 실패했습니다.' });
            }
            return res.status(200).json({ success: true, sendResult });
        } catch (err) {
            return res.status(500).json({ success: false, error: err.message });
        }
    }

    // [3] 고객 인증 페이지 토큰 조회
    if (action === 'hc_get_request_by_token' || action === 'hc_get_auth_info') {
        try {
            const token = String(reqBody.token || req.query?.token || '').trim();
            if (!token) return res.status(400).json({ success: false, error: '유효하지 않은 접근 링크입니다.' });

            const rows = await sbRequest(
                'GET',
                `?token=eq.${encodeURIComponent(token)}&select=id,token,planner_name,planner_company,planner_phone,customer_name,status,kcis_matched,expires_at&limit=1`
            );
            const item = Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
            if (!item) {
                return res.status(404).json({ success: false, error: '만료되었거나 존재하지 않는 인증 링크입니다.' });
            }
            if (new Date(item.expires_at).getTime() < Date.now()) {
                return res.status(410).json({ success: false, error: '7일 보관 기간이 만료된 링크입니다.' });
            }
            return res.status(200).json({ success: true, request: item, info: item });
        } catch (err) {
            return res.status(500).json({ success: false, error: err.message });
        }
    }

    // [4] 고객 인증 제출
    if (action === 'hc_submit_auth' || action === 'hc_auth_start') {
        try {
            const token = String(reqBody.token || '').trim();
            const customerName = String(reqBody.customerName || '').trim();
            const rrn = String(reqBody.rrn || reqBody.juminNo || '').replace(/[^0-9]/g, '');
            const phoneNo = String(reqBody.phoneNo || '').replace(/[^0-9]/g, '');
            const rawType = String(reqBody.loginType || 'KA').trim().toUpperCase();
            const loginType = rawType === 'KA' ? 'KAKAO' : rawType === 'NA' ? 'NAVER' : rawType === 'PA' ? 'PASS' : rawType;
            const nhisLoginOrgCd = loginType === 'NAVER' ? 'naver' : loginType === 'PASS' ? 'pass' : 'kakao';
            const includeHometax = reqBody.includeHometax !== false;
            const kcisId = String(reqBody.kcisId || '').trim();
            const kcisPw = String(reqBody.kcisPw || '').trim();
            const consentLog = reqBody.consentLog || {
                privacyAgreed: Boolean(reqBody.privacyAgreed),
                sensitiveAgreed: Boolean(reqBody.sensitiveAgreed),
                kcisAgreed: Boolean(reqBody.kcisAgreed)
            };

            if (!token) return res.status(400).json({ success: false, error: '인증 토큰이 누락되었습니다.' });
            if (!customerName || rrn.length < 13 || phoneNo.length < 10) {
                return res.status(400).json({ success: false, error: '성명, 주민등록번호(13자리), 휴대폰 번호를 정확히 입력해 주세요.' });
            }

            const rows = await sbRequest('GET', `?token=eq.${encodeURIComponent(token)}&select=*&limit=1`);
            const reqRow = Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
            if (!reqRow) {
                return res.status(404).json({ success: false, error: '인증 요청을 찾을 수 없습니다.' });
            }

            const birthInfo = extractBirthInfo(rrn);
            const yy = rrn.slice(0, 2);
            const mmdd = rrn.slice(2, 6);
            const genderDigit = rrn.slice(6, 7);
            const century = ['1', '2', '5', '6'].includes(genderDigit) ? '19' : '20';
            const birth8 = `${century}${yy}${mmdd}`;
            const { startDate, endDate, hometaxYears } = getLast3YearsDates();

            await sbRequest('PATCH', `?id=eq.${encodeURIComponent(reqRow.id)}`, {
                customer_name: customerName,
                customer_phone: maskPhone(phoneNo),
                birth_info: birthInfo,
                status: 'analyzing',
                error_msg: null,
                consent_log: {
                    ...consentLog,
                    submittedAt: new Date().toISOString()
                }
            });

            const nhisResp = await callHyphen(EP_NHIS_TREAT, {
                loginMethod: 'EASY',
                loginOrgCd: nhisLoginOrgCd,
                resNm: customerName,
                resNo: birth8,
                mobileNo: phoneNo,
                fromDate: startDate,
                toDate: endDate
            });

            const nhisErrYn = nhisResp?.common?.errYn || nhisResp?.errYn;
            const nhisErrMsg = nhisResp?.common?.errMsg || nhisResp?.errMsg || '';
            if (nhisErrYn === 'Y') {
                throw new Error(`건보공단 간편인증 요청 실패: ${nhisErrMsg || JSON.stringify(nhisResp).slice(0, 150)}`);
            }

            let kcisRaw = null;
            let kcisError = null;
            const kcisTried = Boolean(kcisId && kcisPw);
            if (kcisTried) {
                try {
                    kcisRaw = await callHyphen(EP_KCIS_PAYOUT, {
                        userId: kcisId,
                        userPw: kcisPw
                    });
                } catch (e) {
                    kcisError = e.message;
                }
            }

            if (includeHometax) {
                const loginOrgCd = loginType === 'NAVER' ? 'naver' : loginType === 'PASS' ? 'pass' : 'kakao';
                const hometaxInitData = await callHyphen(EP_HOMETAX_MED, {
                    loginMethod: 'EASY',
                    loginOrgCd,
                    resNm: customerName,
                    resNo: rrn,
                    mobileNo: phoneNo,
                    stepMode: 'Y',
                    step: 'init',
                    showCookie: 'Y',
                    attrYr: hometaxYears[0],
                    mateKndCd: 'G0003'
                });

                const htErrYn = hometaxInitData?.common?.errYn || hometaxInitData?.errYn;
                const htErrMsg = hometaxInitData?.common?.errMsg || hometaxInitData?.errMsg || '';
                if (htErrYn === 'Y') {
                    throw new Error(`홈택스 간편인증 요청 실패: ${htErrMsg || JSON.stringify(hometaxInitData).slice(0, 150)}`);
                }

                const stepData = hometaxInitData?.data?.stepData || hometaxInitData?.stepData || '';

                await sbRequest('PATCH', `?id=eq.${encodeURIComponent(reqRow.id)}`, {
                    status: 'hometax_signing',
                    step_session: {
                        customerName,
                        resNo: rrn,
                        phoneNo,
                        loginType,
                        loginOrgCd,
                        hometaxYears,
                        nhisRawList: [nhisResp],
                        kcisRaw,
                        kcisTried,
                        kcisError,
                        hometaxStepData: stepData,
                        hometaxInit: hometaxInitData
                    }
                });

                return res.status(200).json({
                    success: true,
                    needHometaxSign: true,
                    needHometaxConfirm: true,
                    kcisError,
                    initResult: hometaxInitData,
                    message: '선택하신 인증 앱에서 서명을 완료해 주세요. 서명이 확인되면 자동으로 분석이 마무리됩니다.'
                });
            }

            const merged = mergeClaimDatasets({
                clientName: customerName,
                nhisRawList: [nhisResp],
                hometaxRawList: [],
                kcisRaw,
                kcisTried,
                kcisError: kcisError || '',
                ntsTried: false,
                ntsError: ''
            });

            const aiResult = await generateHiddenClaimAiBriefing({
                customerName,
                silsonGeneration: reqRow.silson_generation || 3,
                kcisMatched: merged.kcisMatched,
                mergedData: merged
            });

            const urgentCount = merged.medicalExpenses.filter(i => i.remainingDays > 0 && i.remainingDays <= 120).length;
            const benefitCount = merged.medicalExpenses.filter(i => (i.benefitCandidates || []).length > 0).length;
            const totalExpense = merged.medicalExpenses.reduce((s, i) => s + Number(i.amount || 0), 0);

            await sbRequest('PATCH', `?id=eq.${encodeURIComponent(reqRow.id)}`, {
                status: 'completed',
                completed_at: new Date().toISOString(),
                nhis_matched: merged.nhisMatched,
                nts_matched: false,
                kcis_matched: merged.kcisMatched,
                step_session: {},
                summary_meta: {
                    ...(reqRow.summary_meta || {}),
                    totalRecords: merged.medicalExpenses.length,
                    totalExpense,
                    urgentCount,
                    benefitCount,
                    nhisStatus: merged.nhisStatus,
                    ntsStatus: merged.ntsStatus,
                    kcisStatus: merged.kcisStatus,
                    kcisError: merged.kcisError || ''
                },
                merged_data: merged,
                ai_result: aiResult
            });

            return res.status(200).json({
                success: true,
                needHometaxSign: false,
                needHometaxConfirm: false,
                kcisError,
                summary: {
                    totalRecords: merged.medicalExpenses.length,
                    totalExpense,
                    urgentCount,
                    benefitCount,
                    kcisMatched: merged.kcisMatched,
                    nhisStatus: merged.nhisStatus,
                    ntsStatus: merged.ntsStatus,
                    kcisStatus: merged.kcisStatus
                }
            });
        } catch (err) {
            const token = String(reqBody.token || '').trim();
            if (token) {
                await sbRequest('PATCH', `?token=eq.${encodeURIComponent(token)}`, {
                    status: 'failed',
                    error_msg: err.message
                }).catch(() => {});
            }
            return res.status(500).json({ success: false, error: err.message });
        }
    }

    // [5] 홈택스 서명 완료 (고객 token 또는 설계사 requestId 모두 지원)
    if (action === 'hc_complete_hometax' || action === 'hc_auth_complete_hometax') {
        let lookupFilter = '';
        let loadedRow = null;
        try {
            const token = String(reqBody.token || '').trim();
            const reqId = String(reqBody.requestId || reqBody.id || '').trim();
            const forceWithoutHometax = Boolean(reqBody.forceWithoutHometax);

            if (!token && !reqId) {
                return res.status(400).json({ success: false, error: '인증 토큰 또는 요청 ID가 누락되었습니다.' });
            }

            lookupFilter = token
                ? `?token=eq.${encodeURIComponent(token)}`
                : `?id=eq.${encodeURIComponent(reqId)}`;

            const rows = await sbRequest('GET', `${lookupFilter}&select=*&limit=1`);
            const reqRow = Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
            loadedRow = reqRow;
            if (!reqRow) return res.status(404).json({ success: false, error: '요청 정보를 찾을 수 없습니다.' });

            const result = await runHometaxComplete(reqRow, { forceWithoutHometax });
            if (result.pending) {
                return res.status(200).json({
                    success: true,
                    pending: true,
                    completed: false,
                    message: result.message
                });
            }

            const completedRow = result.row;
            const merged = completedRow.merged_data;

            return res.status(200).json({
                success: true,
                pending: false,
                completed: true,
                report: completedRow,
                summary: {
                    totalRecords: merged.medicalExpenses.length,
                    totalExpense: completedRow.summary_meta.totalExpense,
                    urgentCount: completedRow.summary_meta.urgentCount,
                    benefitCount: completedRow.summary_meta.benefitCount,
                    ntsMatched: merged.ntsMatched,
                    kcisMatched: merged.kcisMatched,
                    nhisStatus: merged.nhisStatus,
                    ntsStatus: merged.ntsStatus,
                    kcisStatus: merged.kcisStatus
                }
            });
        } catch (err) {
            if (lookupFilter) {
                const hasSavedNhis = Boolean(loadedRow?.step_session?.nhisRawList?.length);
                await sbRequest('PATCH', lookupFilter, {
                    status: hasSavedNhis ? 'hometax_signing' : 'failed',
                    error_msg: err.message
                }).catch(() => {});
            }
            return res.status(500).json({ success: false, error: err.message });
        }
    }

    // [6] 리포트 단건 조회
    if (action === 'hc_get_report') {
        try {
            const id = String(reqBody.requestId || reqBody.id || req.query?.requestId || req.query?.id || '').trim();
            if (!id) return res.status(400).json({ success: false, error: '대상 ID가 필요합니다.' });

            const rows = await sbRequest('GET', `?id=eq.${encodeURIComponent(id)}&select=*&limit=1`);
            const item = Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
            if (!item) return res.status(404).json({ success: false, error: '리포트 데이터를 찾을 수 없습니다.' });

            let aiResult = item.ai_result;
            if (!aiResult && item.merged_data) {
                aiResult = await generateHiddenClaimAiBriefing({
                    customerName: item.customer_name,
                    silsonGeneration: item.silson_generation || 3,
                    kcisMatched: item.kcis_matched,
                    mergedData: item.merged_data
                });
                await sbRequest('PATCH', `?id=eq.${encodeURIComponent(item.id)}`, { ai_result: aiResult }).catch(() => {});
            }

            const fullObj = { ...item, ai_result: aiResult };
            return res.status(200).json({ success: true, report: fullObj, request: fullObj });
        } catch (err) {
            return res.status(500).json({ success: false, error: err.message });
        }
    }

    // [7] 실손 세대 / 기수령 체크 저장
    if (action === 'hc_update_generation' || action === 'hc_toggle_manual_check' || action === 'hc_update_state') {
        try {
            const id = String(reqBody.requestId || reqBody.id || '').trim();
            if (!id) return res.status(400).json({ success: false, error: '대상 ID가 필요합니다.' });

            const patch = {};
            if (reqBody.silsonGeneration !== undefined) {
                patch.silson_generation = Math.min(5, Math.max(1, Number(reqBody.silsonGeneration || 3)));
            }
            if (reqBody.itemId !== undefined && reqBody.checked !== undefined) {
                const rows = await sbRequest('GET', `?id=eq.${encodeURIComponent(id)}&select=manual_checks&limit=1`);
                const curChecks = (Array.isArray(rows) && rows[0]?.manual_checks && typeof rows[0].manual_checks === 'object')
                    ? rows[0].manual_checks
                    : {};
                patch.manual_checks = { ...curChecks, [String(reqBody.itemId)]: Boolean(reqBody.checked) };
            }
            if (reqBody.manualChecks && typeof reqBody.manualChecks === 'object') {
                patch.manual_checks = reqBody.manualChecks;
            }

            await sbRequest('PATCH', `?id=eq.${encodeURIComponent(id)}`, patch);
            return res.status(200).json({ success: true });
        } catch (err) {
            return res.status(500).json({ success: false, error: err.message });
        }
    }

    // [8] 요청 건 삭제
    if (action === 'hc_delete_request') {
        try {
            const id = String(reqBody.requestId || reqBody.id || '').trim();
            if (!id) return res.status(400).json({ success: false, error: '대상 ID가 필요합니다.' });
            await sbRequest('DELETE', `?id=eq.${encodeURIComponent(id)}`);
            return res.status(200).json({ success: true });
        } catch (err) {
            return res.status(500).json({ success: false, error: err.message });
        }
    }

    return res.status(400).json({ success: false, error: `지원하지 않는 action입니다: ${action}` });
};
