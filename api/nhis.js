const https = require('https');
const crypto = require('crypto');
const popbill = require('popbill');

// 팝빌 연동 설정
const POPBILL_IS_TEST = process.env.POPBILL_IS_TEST === 'true';
popbill.config({
    LinkID: process.env.POPBILL_LINK_ID || 'WERACLELAB',
    SecretKey: process.env.POPBILL_SECRET_KEY || 'dJeTv/Yfc5xc8xfImnY2ypmt1aVfv/tG4LcPzP1FBec=',
    IsTest: POPBILL_IS_TEST,
    defaultErrorHandler: function (err) {
        console.error('[Popbill Default Error]', err);
    }
});

const popbillKakaoSvc = popbill.KakaoService();
const popbillMsgSvc = popbill.MessageService();

const POPBILL_CORP_NUM = process.env.POPBILL_CORP_NUM || '1168180481';
const POPBILL_SENDER = process.env.POPBILL_SENDER || '0318755188';
const POPBILL_UW_TEMPLATE_CODE = (process.env.POPBILL_UW_TEMPLATE_CODE || '026120000449').trim();

// 복사 시 마크다운 링크 변환 깨짐을 원천 차단하기 위한 기본 URL 상수
const DEFAULT_UW_AUTH_URL = ['https:', '', 'weraclelab.com', 'underwriting', 'auth.html'].join('/');
const DEFAULT_SB_URL = ['https:', '', 'tjohrovsvgnkrlqhjkwt.supabase.co'].join('/');

function formatPhoneHyphen(numStr) {
    const d = String(numStr || '').replace(/[^0-9]/g, '');
    if (d.length === 11) return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
    if (d.length === 10) {
        return d.startsWith('02')
            ? d.slice(0, 2) + '-' + d.slice(2, 6) + '-' + d.slice(6)
            : d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
    }
    return numStr || '031-875-5188';
}

function buildUwAuthMessage({ customerName, plannerDisplay, plannerContact, authUrl }) {
    return [
        '[위라클] 보험 가입 사전심사 간편인증 안내',
        '안녕하세요 ' + customerName + '님,',
        '요청하신 보험 가입 가능 여부 및 알릴의무 사전점검을 위해 본인인증 링크를 안내해 드립니다.',
        '',
        '■ 요청 담당자: ' + plannerDisplay,
        '■ 본인인증 링크:',
        authUrl,
        '',
        '위 보안 링크에 접속하여 간편인증을 완료해 주시면 담당자에게 분석 리포트가 안전하게 전달됩니다.',
        '(입력하시는 본인확인 정보는 조회 직후 즉시 폐기되며, 분석 데이터는 7일 후 자동 파기됩니다.)',
        '',
        '※ 문의: ' + plannerDisplay + ' (' + plannerContact + ')'
    ].join('\n');
}

function sendPopbillLms(receiverPhone, receiverName, subject, content) {
    return new Promise((resolve) => {
        try {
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
                (err) => resolve({ success: false, error: '[팝빌 문자 오류 ' + (err && err.code) + '] ' + (err && err.message) })
            );
        } catch (e) {
            resolve({ success: false, error: e.message || 'LMS 발송 예외' });
        }
    });
}

function sendPopbillUwInvite({ receiverPhone, customerName, plannerName, plannerCompany, plannerPhone, authUrl }) {
    return new Promise(async (resolve) => {
        try {
            const cleanRcv = String(receiverPhone || '').replace(/[^0-9]/g, '');
            if (!cleanRcv || cleanRcv.length < 10) {
                return resolve({ success: false, error: '고객 휴대폰 번호를 정확히 입력해 주세요.' });
            }

            const pNameOnly = String(plannerName || '담당 설계사').trim();
            const plannerDisplay = [
                String(plannerCompany || '').trim(),
                pNameOnly.endsWith('설계사') ? pNameOnly : (pNameOnly + ' 설계사')
            ].filter(Boolean).join(' ');

            const cleanPlannerTel = String(plannerPhone || '').replace(/[^0-9]/g, '');
            const plannerContact = cleanPlannerTel.length >= 9
                ? formatPhoneHyphen(cleanPlannerTel)
                : formatPhoneHyphen(POPBILL_SENDER);

            const content = buildUwAuthMessage({
                customerName,
                plannerDisplay,
                plannerContact,
                authUrl
            });
            const subject = '[위라클] 보험 가입 사전심사 간편인증 안내';

            if (POPBILL_UW_TEMPLATE_CODE) {
                const tryAlim = (altType) => {
                    try {
                        popbillKakaoSvc.sendATS_one(
                            POPBILL_CORP_NUM,
                            POPBILL_UW_TEMPLATE_CODE,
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
                                if (altType === 'C' && [-30000007, -30000008, -30000006, -15001014].includes(code)) {
                                    return tryAlim('');
                                }
                                console.warn('[UW Alimtalk Fallback -> LMS]', code, err && err.message);
                                const lmsRes = await sendPopbillLms(cleanRcv, customerName, subject, content);
                                resolve(Object.assign({}, lmsRes, { content }));
                            }
                        );
                    } catch (e) {
                        sendPopbillLms(cleanRcv, customerName, subject, content).then((lmsRes) => {
                            resolve(Object.assign({}, lmsRes, { content }));
                        });
                    }
                };
                return tryAlim('C');
            }

            const lmsRes = await sendPopbillLms(cleanRcv, customerName, subject, content);
            return resolve(Object.assign({}, lmsRes, { content }));
        } catch (outerErr) {
            return resolve({ success: false, error: outerErr.message || '초대 발송 처리 중 오류' });
        }
    });
}

// 하이픈(HYPHEN) 인증 설정
const HYPHEN_USER_ID = process.env.HYPHEN_USER_ID || 'iart48';
const HYPHEN_HKEY = process.env.HYPHEN_HKEY || 'a56d73c4a99761d7';
const HYPHEN_EKEY = process.env.HYPHEN_EKEY || 'e33f3fa938aa545b';

const EP_HOMETAX = '/in0076001151';
const EP_NHIS = '/in0165001213';
const EP_KCIS_PAYOUT = '/in0017000052';

const SUPABASE_URL = (process.env.SUPABASE_URL || DEFAULT_SB_URL).replace(/\/$/, '');
const SUPABASE_KEY =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.SUPABASE_KEY ||
    'sb_publishable_m2fpA60L66F8uGnynEbmvg_BBepUlmR';
const UW_TABLE = 'underwriting_requests';
const EXC_TABLE = 'uw_exception_diseases';

// 불필요한 8초마다 DELETE 호출 방지 (서버 인스턴스당 10분에 1회만 자동 파기)
let _lastPurgeAt = 0;
const PURGE_INTERVAL_MS = 10 * 60 * 1000;

// 코드 없는 보험사(삼성화재·삼성생명·동양생명 등 ~1,608건) 메모리 캐시 (10분 TTL)
let _noCodeExcCache = null;
let _noCodeExcCacheAt = 0;
const NOCODE_CACHE_TTL_MS = 10 * 60 * 1000;

async function sbTableRequest(tableName, method, queryPath, bodyObj = null, preferHeader = 'return=representation') {
    const url = SUPABASE_URL + '/rest/v1/' + tableName + queryPath;
    const headers = {
        'apikey': SUPABASE_KEY,
        'Authorization': 'Bearer ' + SUPABASE_KEY,
        'Content-Type': 'application/json',
        'Prefer': preferHeader
    };
    const opts = { method, headers };
    if (bodyObj !== null) opts.body = JSON.stringify(bodyObj);

    const resp = await fetch(url, opts);
    const txt = await resp.text();
    let parsed = null;
    try { parsed = txt ? JSON.parse(txt) : null; } catch (e) { parsed = txt; }
    if (!resp.ok) {
        const msg = (parsed && (parsed.message || parsed.error || parsed.details)) || ('Supabase 오류 (' + resp.status + ')');
        const err = new Error(msg);
        err.status = resp.status;
        throw err;
    }
    return parsed;
}

async function sbRequest(method, queryPath, bodyObj = null, preferHeader = 'return=representation') {
    return sbTableRequest(UW_TABLE, method, queryPath, bodyObj, preferHeader);
}

async function purgeExpiredRecords(force = false) {
    const nowMs = Date.now();
    if (!force && nowMs - _lastPurgeAt < PURGE_INTERVAL_MS) return;
    _lastPurgeAt = nowMs;
    try {
        const nowIso = encodeURIComponent(new Date(nowMs).toISOString());
        await sbRequest('DELETE', '?expires_at=lt.' + nowIso, null, 'return=minimal');
    } catch (e) {
        console.warn('[UW Purge Warning]', e.message);
    }
}

function generateShortToken() {
    return crypto.randomBytes(12).toString('hex');
}

// ============================================================================
// 유병자 예외질환 매칭 헬퍼 (KCD 정확·상위3자리 매칭 + 코드없는 보험사 질환명 매칭)
// ============================================================================
const EXC_SELECT_COLS = 'insurer,insurer_type,code_clean,code_prefix3,disease_name,disease_norm,min_elapsed,treat_period,surgery_cond,product_group,is_silson_only,note,has_restriction,source_date';

const DISEASE_SYNONYM_GROUPS = [
    ['복막염', '범복막염', '국소복막염', '골반복막염'],
    ['충수염', '맹장염', '급성충수염'],
    ['치핵', '치질', '내치핵', '외치핵'],
    ['치루', '항문누공'],
    ['치열', '항문열구'],
    ['역류성식도염', '위식도역류병', '위식도역류질환'],
    ['추간판장애', '추간판탈출증', '디스크', '허리디스크', '목디스크'],
    ['요로결석', '신장결석', '요관결석', '신결석'],
    ['담석증', '담낭결석', '담석'],
    ['급성장염', '위장염', '장염', '감염성위장염'],
    ['위염', '급성위염', '만성위염', '미란성위염', '표재성위염'],
    ['위궤양', '십이지장궤양', '소화성궤양'],
    ['대장용종', '결장용종', '대장폴립', '결장의양성신생물'],
    ['위용종', '위폴립', '위의양성신생물'],
    ['갑상선결절', '갑상샘결절', '갑상선양성신생물'],
    ['자궁근종', '자궁평활근종'],
    ['난소낭종', '난소물혹'],
    ['유방섬유선종', '유방양성신생물', '유방결절'],
    ['백내장', '노년백내장'],
    ['중이염', '급성중이염', '삼출성중이염'],
    ['축농증', '부비동염', '급성부비동염', '만성부비동염'],
    ['편도염', '급성편도염', '편도선염'],
    ['비염', '알레르기비염', '혈관운동성비염'],
    ['폐렴', '기관지폐렴'],
    ['기관지염', '급성기관지염'],
    ['천식', '기관지천식'],
    ['방광염', '급성방광염'],
    ['신우신염', '급성신우신염'],
    ['대상포진', '헤르페스'],
    ['두드러기', '알레르기두드러기'],
    ['관절염', '퇴행성관절염', '골관절염', '관절증'],
    ['오십견', '유착성관절낭염', '회전근개'],
    ['염좌', '삠', '긴장'],
    ['골절', '폐쇄성골절'],
    ['탈장', '서혜부탈장', '배꼽탈장'],
    ['고혈압', '본태성고혈압'],
    ['당뇨병', '제2형당뇨병', '인슐린비의존당뇨병'],
    ['고지혈증', '이상지질혈증', '고콜레스테롤혈증'],
    ['지방간', '비알코올성지방간'],
    ['우울증', '우울에피소드'],
    ['공황장애', '불안장애'],
    ['불면증', '수면장애']
];

const GENERIC_DISEASE_STOPWORDS = new Set([
    '기타', '상세불명', '질환', '질병', '증상', '소견', '이상', '수술', '검사', '처치',
    '염증', '장애', '신생물', '양성신생물', '감염', '상병미기재', '상병확인', '원외처방조제'
]);

function normalizeDiseaseForMatch(raw) {
    return String(raw || '')
        .toLowerCase()
        .replace(/\([^)]*\)/g, ' ')
        .replace(/상세불명의|기타 및 상세불명의|상세불명 부위의|달리 분류되지 않은/g, '')
        .replace(/[^가-힣a-z0-9]/g, '')
        .trim();
}

function buildDiseaseSearchTokens(rawName) {
    const tokens = new Set();
    const full = normalizeDiseaseForMatch(rawName);
    if (full.length >= 2 && !GENERIC_DISEASE_STOPWORDS.has(full)) {
        tokens.add(full);
    }
    const stripped = full.replace(/^(급성|만성|단순|상세불명|기타|일차성|이차성|원발성|속발성|재발성)/, '');
    if (stripped.length >= 2 && !GENERIC_DISEASE_STOPWORDS.has(stripped)) {
        tokens.add(stripped);
    }
    for (const grp of DISEASE_SYNONYM_GROUPS) {
        if (grp.some(term => full.includes(term) || term === full)) {
            grp.forEach(term => tokens.add(term));
        }
    }
    return Array.from(tokens);
}

function parseMinRequiredDays(minElapsed, hasHospOrSurg = true) {
    const raw = String(minElapsed || '').trim();
    if (!raw || /^(즉시|즉시인수|무관|치료종결\s*시\s*즉시|치료종결후)$/.test(raw)) return 0;

    // 조건부 문구 예: "입원,수술:3개월 그외: 즉시" / "90일내통원:즉시 입원수술시:1개월"
    let target = raw;
    if (/입원|수술/.test(raw) && /그외|통원/.test(raw)) {
        if (hasHospOrSurg) {
            const m = raw.match(/(?:입원|수술)[^:]*:\s*([^\s/]+)/);
            if (m) target = m[1];
        } else {
            const m = raw.match(/(?:그외|통원)[^:]*:\s*([^\s/]+)/);
            if (m) target = m[1];
        }
    }

    const candidates = [];
    if (/즉시|무관/.test(target) && !/불가/.test(target)) candidates.push(0);
    const matches = target.matchAll(/(\d+)\s*(년|개월|달|주|일)/g);
    for (const m of matches) {
        const n = Number(m[1] || 0);
        const unit = m[2];
        if (unit === '년') candidates.push(n * 365);
        else if (unit === '개월' || unit === '달') candidates.push(n * 30);
        else if (unit === '주') candidates.push(n * 7);
        else candidates.push(n);
    }
    if (candidates.length === 0) return 0;
    return Math.min(...candidates);
}

function summarizeShortProduct(raw) {
    const s = String(raw || '').trim();
    if (!s) return '간편공통';
    if (/①.*②.*③/.test(s)) {
        const nums = Array.from(new Set((s.match(/\d{3,4}/g) || [])));
        if (nums.length >= 2) return nums.slice(0, 3).join('·') + (nums.length > 3 ? ' 등' : '');
    }
    return s.length > 18 ? s.substring(0, 18) + '…' : s;
}

function summarizeShortRestriction(note, minElapsed) {
    const combined = [note, minElapsed].filter(Boolean).join(' ').trim();
    if (!combined) return '';
    const mNo = combined.match(/(?:단,\s*)?(?:불가|가입불가)\s*:\s*([^/*\n]+)/);
    if (mNo) {
        const clean = mNo[1].replace(/담보/g, '').replace(/\s+/g, ' ').trim();
        return (clean.length > 14 ? clean.substring(0, 14) + '…' : clean) + ' 불가';
    }
    const mOnly = combined.match(/단,\s*([^/*\n]+?)\s*한해/);
    if (mOnly) {
        const clean = mOnly[1].replace(/담보/g, '').trim();
        return (clean.length > 14 ? clean.substring(0, 14) + '…' : clean) + '만 가능';
    }
    if (/재발\s*시\s*불가/.test(combined)) return '재발 시 불가';
    if (/원인질환\s*확인/.test(combined)) return '원인질환 확인';
    if (/제한|제외|부담보|불가/.test(combined)) return '일부 담보 제한';
    return '';
}

function elapsedRankScore(minElapsed) {
    const days = parseMinRequiredDays(minElapsed, true);
    if (days <= 0) return 0;
    if (days <= 7) return 1;
    if (days <= 30) return 2;
    if (days <= 90) return 3;
    if (days <= 180) return 4;
    if (days <= 365) return 5;
    if (days <= 1095) return 6;
    return 7;
}

async function loadNoCodeExceptionRows() {
    const nowMs = Date.now();
    if (_noCodeExcCache && (nowMs - _noCodeExcCacheAt < NOCODE_CACHE_TTL_MS)) {
        return _noCodeExcCache;
    }
    const all = [];
    const pageSize = 1000;
    for (let offset = 0; offset < 5000; offset += pageSize) {
        const batch = await sbTableRequest(
            EXC_TABLE,
            'GET',
            '?code_clean=eq.&select=' + EXC_SELECT_COLS + '&order=id.asc&limit=' + pageSize + '&offset=' + offset
        );
        if (!Array.isArray(batch) || batch.length === 0) break;
        all.push(...batch);
        if (batch.length < pageSize) break;
    }
    _noCodeExcCache = all;
    _noCodeExcCacheAt = nowMs;
    return all;
}

async function lookupExceptionDiseases(rawItems) {
    const items = (Array.isArray(rawItems) ? rawItems : []).slice(0, 40).map((it, idx) => {
        const rawCode = String(it && it.code || '').trim().toUpperCase();
        const codeClean = rawCode.replace(/\./g, '').replace(/\s+/g, '');
        const validCode = /^[A-Z]\d{2,}/.test(codeClean) ? codeClean : '';
        const prefix3 = validCode ? validCode.substring(0, 3) : '';
        const elapsedDays = (it && typeof it.elapsedDays === 'number' && !isNaN(it.elapsedDays)) ? it.elapsedDays : null;
        return {
            key: String((it && it.key) || validCode || ('item_' + idx)),
            code: rawCode,
            codeClean: validCode,
            prefix3,
            name: String((it && it.name) || '').trim(),
            nameNorm: normalizeDiseaseForMatch(it && it.name),
            tokens: buildDiseaseSearchTokens(it && it.name),
            elapsedDays,
            hasHospOrSurg: Boolean(it && it.hasHospOrSurg !== false)
        };
    }).filter(it => it.codeClean || it.nameNorm.length >= 2);

    if (items.length === 0) {
        return { available: true, sourceDate: '', results: {}, insurerSummary: [] };
    }

    const codeSet = new Set();
    items.forEach(it => {
        if (it.codeClean) codeSet.add(it.codeClean);
        if (it.prefix3) codeSet.add(it.prefix3);
    });
    const codeArr = Array.from(codeSet);

    let codeRows = [];
    let noCodeRows = [];
    try {
        const promises = [];
        if (codeArr.length > 0) {
            const inClause = encodeURIComponent('(' + codeArr.join(',') + ')');
            promises.push(
                sbTableRequest(
                    EXC_TABLE,
                    'GET',
                    '?code_clean=in.' + inClause + '&select=' + EXC_SELECT_COLS + '&limit=2000'
                )
            );
        } else {
            promises.push(Promise.resolve([]));
        }
        promises.push(loadNoCodeExceptionRows());

        const [resCode, resNoCode] = await Promise.all(promises);
        codeRows = Array.isArray(resCode) ? resCode : [];
        noCodeRows = Array.isArray(resNoCode) ? resNoCode : [];
    } catch (err) {
        console.warn('[UW Exception Lookup Unavailable]', err.message);
        return { available: false, sourceDate: '', results: {}, insurerSummary: [] };
    }

    const byCodeClean = new Map();
    let latestSourceDate = '';
    for (const r of codeRows) {
        if (r.source_date && r.source_date > latestSourceDate) latestSourceDate = r.source_date;
        const c = r.code_clean || '';
        if (!c) continue;
        if (!byCodeClean.has(c)) byCodeClean.set(c, []);
        byCodeClean.get(c).push(r);
    }
    for (const r of noCodeRows) {
        if (r.source_date && r.source_date > latestSourceDate) latestSourceDate = r.source_date;
    }

    const results = {};
    const insurerHitMap = new Map();

    for (const it of items) {
        const perInsurer = new Map();

        if (it.codeClean && byCodeClean.has(it.codeClean)) {
            for (const r of byCodeClean.get(it.codeClean)) {
                const prio = it.codeClean.length > 3 ? 3 : 2;
                const slot = perInsurer.get(r.insurer);
                if (!slot || prio > slot.priority) {
                    perInsurer.set(r.insurer, { priority: prio, rows: [r] });
                } else if (prio === slot.priority) {
                    slot.rows.push(r);
                }
            }
        }

        if (it.prefix3 && it.prefix3 !== it.codeClean && byCodeClean.has(it.prefix3)) {
            for (const r of byCodeClean.get(it.prefix3)) {
                const slot = perInsurer.get(r.insurer);
                if (!slot) {
                    perInsurer.set(r.insurer, { priority: 2, rows: [r] });
                } else if (slot.priority === 2) {
                    slot.rows.push(r);
                }
            }
        }

        if (it.tokens.length > 0 && noCodeRows.length > 0) {
            for (const r of noCodeRows) {
                if (perInsurer.has(r.insurer) && perInsurer.get(r.insurer).priority >= 2) continue;
                const dNorm = r.disease_norm || normalizeDiseaseForMatch(r.disease_name);
                if (!dNorm || dNorm.length < 2 || GENERIC_DISEASE_STOPWORDS.has(dNorm)) continue;

                let matched = false;
                for (const tk of it.tokens) {
                    if (dNorm === tk) { matched = true; break; }
                    if (tk.length >= 3 && dNorm.length >= 3 && (dNorm.includes(tk) || tk.includes(dNorm))) {
                        matched = true;
                        break;
                    }
                }
                if (matched) {
                    const slot = perInsurer.get(r.insurer);
                    if (!slot) perInsurer.set(r.insurer, { priority: 1, rows: [r] });
                    else if (slot.priority === 1) slot.rows.push(r);
                }
            }
        }

        const matchedInsurers = [];
        for (const [insurer, slot] of perInsurer.entries()) {
            const seenRule = new Set();
            const rules = [];
            for (const r of slot.rows) {
                const rk = [r.product_group, r.min_elapsed, r.treat_period, r.surgery_cond, r.note].join('|');
                if (seenRule.has(rk)) continue;
                seenRule.add(rk);
                const reqDays = parseMinRequiredDays(r.min_elapsed, it.hasHospOrSurg);
                const elapsedMet = it.elapsedDays === null ? true : (it.elapsedDays >= reqDays);
                rules.push({
                    code: r.code_clean || '-',
                    diseaseName: r.disease_name,
                    minElapsed: r.min_elapsed || '확인필요',
                    reqDays,
                    elapsedMet,
                    treatPeriod: r.treat_period || '-',
                    surgeryCond: r.surgery_cond || '-',
                    productGroup: r.product_group || '간편공통',
                    shortProduct: summarizeShortProduct(r.product_group),
                    isSilsonOnly: Boolean(r.is_silson_only),
                    note: r.note || '',
                    shortRestriction: r.has_restriction ? summarizeShortRestriction(r.note, r.min_elapsed) : '',
                    hasRestriction: Boolean(r.has_restriction)
                });
            }

            rules.sort((a, b) => {
                if (a.isSilsonOnly !== b.isSilsonOnly) return a.isSilsonOnly ? 1 : -1;
                if (a.elapsedMet !== b.elapsedMet) return a.elapsedMet ? -1 : 1;
                if (a.hasRestriction !== b.hasRestriction) return a.hasRestriction ? 1 : -1;
                return a.reqDays - b.reqDays;
            });

            const firstRow = slot.rows[0];
            const healthRules = rules.filter(x => !x.isSilsonOnly);
            const isSilsonOnlyAll = healthRules.length === 0;
            const metHealthRules = healthRules.filter(x => x.elapsedMet);
            const bestRule = metHealthRules[0] || healthRules[0] || rules[0];

            // 고객 실제 경과기간 기준 4단계 자동 분류: full(전담보 가능) / limited(일부 제한) / waiting(경과 미달) / silson(실손전용)
            let tier = 'silson';
            if (!isSilsonOnlyAll) {
                if (metHealthRules.length === 0) {
                    tier = 'waiting';
                } else if (metHealthRules.some(x => !x.hasRestriction)) {
                    tier = 'full';
                } else {
                    tier = 'limited';
                }
            }

            const shortRestriction = tier === 'limited'
                ? (bestRule.shortRestriction || '일부 담보 제한')
                : '';

            matchedInsurers.push({
                insurer,
                insurerType: firstRow.insurer_type || '손보',
                matchType: slot.priority === 3 ? 'exact' : (slot.priority === 2 ? 'prefix' : 'name'),
                tier,
                isSilsonOnlyAll,
                hasRestriction: tier === 'limited',
                shortRestriction,
                shortProduct: bestRule ? bestRule.shortProduct : '간편공통',
                bestElapsed: bestRule ? bestRule.minElapsed : '-',
                bestElapsedRank: bestRule ? elapsedRankScore(bestRule.minElapsed) : 9,
                rules
            });

            if (tier === 'full' || tier === 'limited') {
                let agg = insurerHitMap.get(insurer);
                if (!agg) {
                    agg = {
                        insurer,
                        insurerType: firstRow.insurer_type || '손보',
                        matchedKeys: new Set(),
                        fullCount: 0,
                        limitedCount: 0
                    };
                    insurerHitMap.set(insurer, agg);
                }
                if (!agg.matchedKeys.has(it.key)) {
                    agg.matchedKeys.add(it.key);
                    if (tier === 'full') agg.fullCount++;
                    else agg.limitedCount++;
                }
            }
        }

        const tierOrder = { full: 0, limited: 1, waiting: 2, silson: 3 };
        matchedInsurers.sort((a, b) => {
            if (tierOrder[a.tier] !== tierOrder[b.tier]) return tierOrder[a.tier] - tierOrder[b.tier];
            if (a.bestElapsedRank !== b.bestElapsedRank) return a.bestElapsedRank - b.bestElapsedRank;
            return a.insurer.localeCompare(b.insurer, 'ko');
        });

        const fullCnt = matchedInsurers.filter(m => m.tier === 'full').length;
        const limitedCnt = matchedInsurers.filter(m => m.tier === 'limited').length;
        const waitingCnt = matchedInsurers.filter(m => m.tier === 'waiting').length;
        const silsonCnt = matchedInsurers.filter(m => m.rules.some(r => r.isSilsonOnly)).length;

        results[it.key] = {
            code: it.code,
            name: it.name,
            totalInsurers: matchedInsurers.length,
            eligibleInsurers: fullCnt + limitedCnt,
            fullCount: fullCnt,
            limitedCount: limitedCnt,
            waitingCount: waitingCnt,
            silsonCount: silsonCnt,
            insurers: matchedInsurers
        };
    }

    const totalQueried = items.length;
    const insurerSummary = Array.from(insurerHitMap.values())
        .map(a => ({
            insurer: a.insurer,
            insurerType: a.insurerType,
            matchedCount: a.matchedKeys.size,
            totalItems: totalQueried,
            fullCount: a.fullCount,
            limitedCount: a.limitedCount,
            allFull: a.fullCount === totalQueried
        }))
        .sort((a, b) => {
            if (b.matchedCount !== a.matchedCount) return b.matchedCount - a.matchedCount;
            if (b.fullCount !== a.fullCount) return b.fullCount - a.fullCount;
            return a.insurer.localeCompare(b.insurer, 'ko');
        });

    return {
        available: true,
        sourceDate: latestSourceDate || '2026-12-04',
        results,
        insurerSummary
    };
}

function callHyphen(endpoint, payloadObj, timeoutMs = 240000) {
    return new Promise((resolve) => {
        const started = Date.now();
        const payloadStr = JSON.stringify(payloadObj);
        const reqHeaders = {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'user-id': HYPHEN_USER_ID,
            'Hkey': HYPHEN_HKEY,
            'Content-Length': Buffer.byteLength(payloadStr)
        };
        if (process.env.HYPHEN_GUSTATION === 'Y') {
            reqHeaders['hyphen-gustation'] = 'Y';
        }
        const options = {
            hostname: 'api.hyphen.im',
            port: 443,
            path: endpoint,
            method: 'POST',
            headers: reqHeaders
        };

        let settled = false;
        const finish = (obj) => {
            if (!settled) {
                settled = true;
                clearTimeout(timer);
                obj.elapsedMs = Date.now() - started;
                resolve(obj);
            }
        };

        const req = https.request(options, (res) => {
            const chunks = [];
            res.on('data', chunk => chunks.push(chunk));
            res.on('end', () => {
                const data = Buffer.concat(chunks).toString('utf8');
                try {
                    const parsed = JSON.parse(data);
                    finish({
                        statusCode: res.statusCode,
                        success: res.statusCode >= 200 && res.statusCode < 300,
                        data: parsed
                    });
                } catch (e) {
                    const is504 = res.statusCode === 504 || data.includes('504');
                    const isWafBlocked = /Web firewall security policies|Detect client IP/i.test(data);
                    const ipMatch = data.match(/x-forward(?:ed)?-for\s*:\s*([0-9a-fA-F.:]+)/i);
                    const detectedIp = ipMatch ? ipMatch[1] : '';
                    finish({
                        statusCode: res.statusCode || 502,
                        success: false,
                        wafBlocked: isWafBlocked,
                        detectedIp: detectedIp || undefined,
                        raw: data.substring(0, 350),
                        error: isWafBlocked
                            ? ('하이픈 웹방화벽(WAF)에 의해 서버 IP' + (detectedIp ? ' (' + detectedIp + ')' : '') + ' 요청이 차단되었습니다. 서버 한국 리전(icn1) 또는 허용 IP 설정을 확인해 주세요.')
                            : (is504
                                ? ('하이픈 서버 응답 시간 초과 (' + Math.round((Date.now() - started) / 1000) + '초 소요)')
                                : ('하이픈 응답 파싱 실패 (HTTP ' + res.statusCode + ')'))
                    });
                }
            });
        });

        const timer = setTimeout(() => {
            try { req.destroy(); } catch (e) {}
            finish({
                statusCode: 408,
                success: false,
                error: '건보공단 조회 대기 시간 초과 (' + Math.round(timeoutMs / 1000) + '초)'
            });
        }, timeoutMs);

        req.on('error', (err) => {
            finish({
                statusCode: 500,
                success: false,
                error: '하이픈 통신 오류: ' + err.message
            });
        });

        req.write(payloadStr);
        req.end();
    });
}

function formatYmd(dt) {
    const yyyy = dt.getFullYear();
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    const dd = String(dt.getDate()).padStart(2, '0');
    return '' + yyyy + mm + dd;
}

function maskPhone(phoneStr) {
    const p = String(phoneStr || '').replace(/[^0-9]/g, '');
    if (p.length === 11) return p.slice(0, 3) + '-****-' + p.slice(7);
    if (p.length === 10) return p.slice(0, 3) + '-***-' + p.slice(6);
    return p ? (p.slice(0, 3) + '-****') : '';
}

function enrichNhisDiseaseCodes(dataObj) {
    if (!dataObj || typeof dataObj !== 'object') return dataObj;

    const basics = dataObj.basicMedicalTreatmentInfoList || dataObj.resBasicTreatList || [];
    const diseaseList =
        dataObj.diseaseItemList ||
        dataObj.diseaseInfoList ||
        dataObj.resDiseaseList ||
        dataObj.hiraDiseaseList ||
        [];

    if (Array.isArray(basics) && Array.isArray(diseaseList) && diseaseList.length > 0) {
        const dxMap = new Map();
        for (const dx of diseaseList) {
            const dt = String(dx.treatmentStartDate || dx.resTreatStartDate || dx.diagDate || '').replace(/[^0-9]/g, '');
            const hosp = String(dx.medicalCenter || dx.resHospitalName || dx.hospitalName || '').trim();
            const code = dx.primaryDxCode || dx.resDiseaseCode || dx.diseaseCode || dx.sickCd || dx.mainSickCd || '';
            const name = dx.primaryDxName || dx.resDiseaseName || dx.diseaseName || dx.sickNm || dx.mainSickNm || '';
            if (dt && (code || name)) {
                dxMap.set(dt + '|' + hosp, { code, name });
                if (!dxMap.has(dt)) dxMap.set(dt, { code, name });
            }
        }

        for (const item of basics) {
            const hasCode = item.primaryDxCode || item.resDiseaseCode || item.diseaseCode || item.sickCd;
            if (!hasCode) {
                const dt = String(item.treatmentStartDate || item.resTreatStartDate || '').replace(/[^0-9]/g, '');
                const hosp = String(item.medicalCenter || item.resHospitalName || '').trim();
                const matched = dxMap.get(dt + '|' + hosp) || dxMap.get(dt);
                if (matched) {
                    item.primaryDxCode = matched.code;
                    item.primaryDxName = matched.name;
                }
            }
        }
    }

    if (!dataObj.basicMedicalTreatmentInfoList && !dataObj.resBasicTreatList) {
        dataObj.basicMedicalTreatmentInfoList = [];
    }

    return dataObj;
}

async function runGeminiUnderwriting(analysisPayload) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        throw new Error('서버 환경변수 GEMINI_API_KEY가 설정되지 않았습니다.');
    }

    const gemHost = ['https:', '', 'generativelanguage.googleapis.com', 'v1beta', 'models', 'gemini-2.5-flash:generateContent'].join('/');
    const endpoint = gemHost + '?key=' + encodeURIComponent(apiKey);

    const prompt = [
        '당신은 대한민국 보험 설계사(GA)의 실전 청약 전략을 책임지는 수석 언더라이팅 AI입니다.',
        "제공된 '사건 단위 통합 분석 데이터'에 있는 사실만을 바탕으로 어떤 플랜으로 청약해야 하는지, 왜 그렇게 해야 하는지 명쾌하고 간결하게 결론 내려주세요.",
        '데이터에 없는 사실을 절대 추측하거나 지어내지 마세요.',
        '',
        '반드시 아래 JSON 스키마로만 응답하세요:',
        '{',
        '  "finalHeadline": "한 줄 최종 결론",',
        '  "recommendedTrack": "추천 트랙명",',
        '  "whyThisTrack": "핵심 실무 근거 2문장",',
        '  "hiddenRisks": [],',
        '  "standardSummary": "일반심사(건강체) 진행 시 핵심 판단 요약 1~2문장",',
        '  "threeMonthsNote": "최근 3개월 고지 요약",',
        '  "oneYearNote": "최근 1년 추가검사·재검사 요약",',
        '  "fiveYearsNote": "최근 5년 입원·수술·7일치료·30일투약·11대질병 핵심 요약",',
        '  "simpleCandidatePlans": ["가능 간편플랜 1", "간편플랜 2"],',
        '  "simpleDisclosureDiseases": ["추천 간편플랜 청약 시 실제 고지 항목"],',
        '  "simpleSummary": "유병자 간편심사 전략 브리핑 1~2문장"',
        '}',
        '',
        '사건 단위 통합 분석 데이터:',
        JSON.stringify(analysisPayload, null, 2)
    ].join('\n');

    const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
                responseMimeType: 'application/json',
                temperature: 0.15
            }
        })
    });

    if (!response.ok) {
        const errText = await response.text();
        throw new Error('Gemini API 호출 실패 (' + response.status + '): ' + errText);
    }

    const resultJson = await response.json();
    let rawText = (resultJson && resultJson.candidates && resultJson.candidates[0] && resultJson.candidates[0].content && resultJson.candidates[0].content.parts && resultJson.candidates[0].content.parts[0] && resultJson.candidates[0].content.parts[0].text) || '{}';
    rawText = rawText.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/i, '').trim();

    return JSON.parse(rawText);
}

const handler = async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

    if (req.method === 'OPTIONS') return res.status(200).end();
    if (req.method !== 'POST') return res.status(405).json({ error: 'POST 메서드만 지원합니다.' });

    let reqBody = req.body || {};
    if (typeof reqBody === 'string') {
        try { reqBody = JSON.parse(reqBody); } catch (e) { reqBody = {}; }
    }
    const action = reqBody.action || '';

    // [0] 유병자 예외질환 보험사 매칭 조회 (Supabase uw_exception_diseases)
    if (action === 'uw_lookup_exceptions') {
        try {
            const lookup = await lookupExceptionDiseases(reqBody.items || []);
            return res.status(200).json(Object.assign({ success: true }, lookup));
        } catch (excErr) {
            return res.status(200).json({
                success: true,
                available: false,
                sourceDate: '',
                results: {},
                insurerSummary: [],
                warning: excErr.message
            });
        }
    }

    // [1] AI 브리핑 생성
    if (action === 'ai_analyze') {
        try {
            const aiResult = await runGeminiUnderwriting(reqBody.analysisPayload || {});
            if (reqBody.requestId) {
                sbRequest('PATCH', '?id=eq.' + encodeURIComponent(reqBody.requestId), { ai_result: aiResult }, 'return=minimal').catch(() => {});
            }
            return res.status(200).json({ success: true, aiResult });
        } catch (aiErr) {
            return res.status(500).json({ success: false, error: aiErr.message });
        }
    }

    // [2] 심사 요청 건 생성 + 팝빌 알림톡/LMS 발송 (설계사 사전입력: 생년월일 앞6자리·인증앱 지원)
    if (action === 'uw_create_request') {
        try {
            await purgeExpiredRecords();
            const plannerId = String(reqBody.plannerId || 'guest').trim();
            const plannerName = String(reqBody.plannerName || '담당 설계사').trim();
            const plannerCompany = String(reqBody.plannerCompany || '').trim();
            let plannerPhone = String(reqBody.plannerPhone || '').trim();
            const customerName = String(reqBody.customerName || '').trim();
            const rawCustomerPhone = String(reqBody.customerPhone || '').replace(/[^0-9]/g, '');
            const customerPhoneMasked = maskPhone(rawCustomerPhone);
            const customerBirth6 = String(reqBody.customerBirth6 || '').replace(/[^0-9]/g, '').substring(0, 6);
            const allowedOrgs = ['kakao', 'pass', 'toss', 'naver'];
            const preferredOrgRaw = String(reqBody.preferredOrg || 'kakao').toLowerCase();
            const preferredOrg = allowedOrgs.includes(preferredOrgRaw) ? preferredOrgRaw : 'kakao';
            const reqType = reqBody.requestType === 'direct' ? 'direct' : 'link';
            const sendNow = Boolean(reqBody.sendNow);

            if (!customerName) {
                return res.status(400).json({ success: false, error: '고객 성명을 입력해주세요.' });
            }
            if (sendNow && rawCustomerPhone.length < 10) {
                return res.status(400).json({ success: false, error: '알림톡/문자를 발송할 고객 휴대폰 번호를 정확히 입력해주세요.' });
            }

            if (!plannerPhone && plannerId && !plannerId.startsWith('planner_')) {
                try {
                    const pResp = await fetch(SUPABASE_URL + '/rest/v1/profiles?id=eq.' + encodeURIComponent(plannerId) + '&select=phone,name,company&limit=1', {
                        headers: { 'apikey': SUPABASE_KEY, 'Authorization': 'Bearer ' + SUPABASE_KEY }
                    });
                    const pRows = await pResp.json();
                    if (Array.isArray(pRows) && pRows[0] && pRows[0].phone) {
                        plannerPhone = pRows[0].phone;
                    }
                } catch (e) {}
            }

            const token = generateShortToken();
            const now = new Date();
            const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();

            const summaryMeta = {};
            if (rawCustomerPhone) summaryMeta.rawPhone = rawCustomerPhone;
            if (customerBirth6.length === 6) summaryMeta.birth6 = customerBirth6;
            if (preferredOrg) summaryMeta.preferredOrg = preferredOrg;

            const insertPayload = {
                token,
                planner_id: plannerId,
                planner_name: plannerName,
                planner_company: plannerCompany,
                planner_phone: plannerPhone,
                customer_name: customerName,
                customer_phone: customerPhoneMasked,
                birth_info: customerBirth6.length === 6 ? customerBirth6 : null,
                status: reqType === 'direct' ? 'analyzing' : 'pending_auth',
                summary_meta: summaryMeta,
                expires_at: expiresAt
            };

            const created = await sbRequest('POST', '', insertPayload);
            const row = Array.isArray(created) ? created[0] : created;

            let sendResult = null;
            if (sendNow && rawCustomerPhone) {
                const originUrl = String(reqBody.authBaseUrl || DEFAULT_UW_AUTH_URL).split('?')[0];
                const authUrl = originUrl + '?t=' + encodeURIComponent(token);
                sendResult = await sendPopbillUwInvite({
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

    // [2-2] 재발송 (새 번호 입력 시 DB에도 반영하여 다음 재발송 시 재입력 방지)
    if (action === 'uw_resend_invite') {
        try {
            const reqId = String(reqBody.requestId || '').trim();
            const overridePhone = String(reqBody.customerPhone || '').replace(/[^0-9]/g, '');
            if (!reqId) return res.status(400).json({ success: false, error: '요청 ID가 없습니다.' });

            const rows = await sbRequest('GET', '?id=eq.' + encodeURIComponent(reqId) + '&select=*&limit=1');
            const item = Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
            if (!item) return res.status(404).json({ success: false, error: '내역을 찾을 수 없습니다.' });

            const targetPhone = overridePhone || (item.summary_meta && item.summary_meta.rawPhone) || '';
            if (!targetPhone || targetPhone.length < 10) {
                return res.status(400).json({ success: false, needPhone: true, error: '저장된 휴대폰 번호가 없습니다. 번호를 입력해 발송해주세요.' });
            }

            if (overridePhone && overridePhone.length >= 10) {
                const nextMeta = Object.assign({}, item.summary_meta || {}, { rawPhone: overridePhone });
                sbRequest('PATCH', '?id=eq.' + encodeURIComponent(reqId), {
                    customer_phone: maskPhone(overridePhone),
                    summary_meta: nextMeta
                }, 'return=minimal').catch(() => {});
            }

            const originUrl = String(reqBody.authBaseUrl || DEFAULT_UW_AUTH_URL).split('?')[0];
            const authUrl = originUrl + '?t=' + encodeURIComponent(item.token);

            const sendResult = await sendPopbillUwInvite({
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

    // [3] 현황 리스트 조회
    if (action === 'uw_list_requests') {
        try {
            await purgeExpiredRecords();
            const plannerId = String(reqBody.plannerId || '').trim();
            if (!plannerId) {
                return res.status(200).json({ success: true, list: [] });
            }
            const nowIso = encodeURIComponent(new Date().toISOString());
            const selectCols = 'id,token,planner_id,planner_name,customer_name,customer_phone,birth_info,status,error_msg,summary_meta,created_at,completed_at,expires_at';
            const rows = await sbRequest(
                'GET',
                '?planner_id=eq.' + encodeURIComponent(plannerId) + '&expires_at=gt.' + nowIso + '&select=' + selectCols + '&order=created_at.desc&limit=50'
            );
            return res.status(200).json({ success: true, list: Array.isArray(rows) ? rows : [] });
        } catch (err) {
            return res.status(500).json({ success: false, error: err.message });
        }
    }

    // [4] 상세 데이터 불러오기
    if (action === 'uw_get_detail') {
        try {
            const reqId = String(reqBody.requestId || '').trim();
            if (!reqId) return res.status(400).json({ success: false, error: '요청 ID가 없습니다.' });
            const rows = await sbRequest('GET', '?id=eq.' + encodeURIComponent(reqId) + '&select=*&limit=1');
            const item = Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
            if (!item) return res.status(404).json({ success: false, error: '보관 기간(7일)이 만료되었거나 삭제된 리포트입니다.' });
            return res.status(200).json({ success: true, item });
        } catch (err) {
            return res.status(500).json({ success: false, error: err.message });
        }
    }

    // [5] 수동 파기
    if (action === 'uw_delete_request') {
        try {
            const reqId = String(reqBody.requestId || '').trim();
            if (!reqId) return res.status(400).json({ success: false, error: '삭제할 ID가 없습니다.' });
            await sbRequest('DELETE', '?id=eq.' + encodeURIComponent(reqId), null, 'return=minimal');
            return res.status(200).json({ success: true });
        } catch (err) {
            return res.status(500).json({ success: false, error: err.message });
        }
    }

    // [6] 공개 토큰 조회 (사전입력 메타 정보 안전 전달 — 원본 전화번호 미노출)
    if (action === 'uw_get_public_token') {
        try {
            await purgeExpiredRecords();
            const token = String(reqBody.token || '').trim();
            if (!token) return res.status(400).json({ success: false, error: '유효하지 않은 링크입니다.' });

            const selectCols = 'id,token,planner_name,planner_company,planner_phone,customer_name,customer_phone,birth_info,summary_meta,status,expires_at';
            const rows = await sbRequest('GET', '?token=eq.' + encodeURIComponent(token) + '&select=' + selectCols + '&limit=1');
            const rawInfo = Array.isArray(rows) && rows.length > 0 ? rows[0] : null;

            if (!rawInfo) {
                return res.status(404).json({ success: false, error: '만료되었거나 존재하지 않는 심사 요청 링크입니다.' });
            }
            if (new Date(rawInfo.expires_at) < new Date()) {
                return res.status(410).json({ success: false, error: '유효기간(7일)이 만료된 링크입니다. 담당 설계사님께 새 링크를 요청해주세요.' });
            }

            const meta = rawInfo.summary_meta || {};
            const info = {
                id: rawInfo.id,
                token: rawInfo.token,
                planner_name: rawInfo.planner_name,
                planner_company: rawInfo.planner_company,
                planner_phone: rawInfo.planner_phone,
                customer_name: rawInfo.customer_name,
                customer_phone_masked: rawInfo.customer_phone || '',
                has_saved_phone: Boolean(meta.rawPhone && String(meta.rawPhone).replace(/[^0-9]/g, '').length >= 10),
                prefill_birth6: meta.birth6 || (rawInfo.birth_info ? String(rawInfo.birth_info).replace(/[^0-9]/g, '').substring(0, 6) : ''),
                prefill_org: meta.preferredOrg || 'kakao',
                status: rawInfo.status,
                expires_at: rawInfo.expires_at
            };
            return res.status(200).json({ success: true, info });
        } catch (err) {
            return res.status(500).json({ success: false, error: err.message });
        }
    }

    // [7] 건보공단(심평원) / 홈택스 / 신정원 본 조회 (원본 Keep-Alive 스트리밍 100% 보존)
    try {
        const body = reqBody;
        const {
            serviceType = 'hometax',
            name,
            mobileNo,
            useSavedPhone,
            ssn1,
            ssn2,
            step,
            stepData,
            cookieData,
            cookie,
            attrYr,
            loginOrgCd,
            requestId,
            token
        } = body;
        const isStep2 = step === '2' || step === 'sign';
        const isQuery = step === 'query' || step === 'data';

        const cleanName = String(name || '').trim();
        let cleanPhone = mobileNo ? String(mobileNo).replace(/[^0-9]/g, '') : '';
        const cleanSsn1 = ssn1 ? String(ssn1).replace(/[^0-9]/g, '').substring(0, 6) : '';
        const cleanSsn2 = ssn2 ? String(ssn2).replace(/[^0-9]/g, '').substring(0, 7) : '';
        const fullSsn = cleanSsn1 + cleanSsn2;
        const targetOrg = String(loginOrgCd || 'kakao').toLowerCase();

        if (serviceType === 'nhis') {
            const dbFilter = requestId
                ? ('?id=eq.' + encodeURIComponent(requestId))
                : (token ? ('?token=eq.' + encodeURIComponent(token)) : '');

            // 고객 링크 사전입력(useSavedPhone) 시 서버에 저장된 휴대폰 번호 안전 조회
            if ((!cleanPhone || cleanPhone.length < 10) && useSavedPhone && dbFilter) {
                try {
                    const savedRows = await sbRequest('GET', dbFilter + '&select=summary_meta&limit=1');
                    const savedPhone = savedRows && savedRows[0] && savedRows[0].summary_meta && savedRows[0].summary_meta.rawPhone;
                    if (savedPhone) {
                        cleanPhone = String(savedPhone).replace(/[^0-9]/g, '');
                    }
                } catch (e) {}
            }

            if (!cleanPhone || cleanPhone.length < 10) {
                return res.status(400).json({
                    success: false,
                    error: '휴대폰 번호가 확인되지 않았습니다. [정보 수정]을 눌러 휴대폰 번호를 직접 입력해 주세요.'
                });
            }

            if (dbFilter) {
                const genderDigit = cleanSsn2 ? cleanSsn2.charAt(0) : '';
                const genderLabel = (genderDigit === '1' || genderDigit === '3' || genderDigit === '5')
                    ? '남'
                    : ((genderDigit === '2' || genderDigit === '4' || genderDigit === '6') ? '여' : '');
                const birthSummary = cleanSsn1 ? (cleanSsn1 + (genderLabel ? (' (' + genderLabel + ')') : '')) : '';

                await sbRequest('PATCH', dbFilter, {
                    customer_name: cleanName,
                    customer_phone: maskPhone(cleanPhone),
                    birth_info: birthSummary,
                    status: 'analyzing',
                    error_msg: null
                }, 'return=minimal').catch(() => {});
            }

            const today = new Date();
            const start5yDt = new Date(today.getFullYear() - 5, today.getMonth(), today.getDate() + 2);

            const nhisPayload = {
                loginMethod: 'EASY',
                step: targetOrg,
                name: cleanName,
                mobileNo: cleanPhone,
                ssn1: cleanSsn1,
                ssn2: cleanSsn2,
                sdate: formatYmd(start5yDt),
                edate: formatYmd(today),
                diseaseItemYn: 'Y',
                sensitiveCondYn: 'Y'
            };

            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Cache-Control', 'no-cache, no-transform');
            res.setHeader('X-Accel-Buffering', 'no');
            if (typeof res.flushHeaders === 'function') res.flushHeaders();
            res.write(' ');

            const keepAliveTimer = setInterval(() => {
                try { res.write(' '); } catch (e) {}
            }, 5000);

            let nhisRes;
            try {
                nhisRes = await callHyphen(EP_NHIS, nhisPayload, 240000);
            } finally {
                clearInterval(keepAliveTimer);
            }

            const common = (nhisRes && nhisRes.data && nhisRes.data.common) || {};
            const isHyphenErr = !nhisRes.success || common.errYn === 'Y';

            if (isHyphenErr) {
                const errMsg = String(common.errMsg || nhisRes.error || ('건보공단 조회 실패 (HTTP ' + nhisRes.statusCode + ')')).replace(/<\/?br\s*\/?>/gi, ' ');
                if (dbFilter) {
                    await sbRequest('PATCH', dbFilter, {
                        status: 'failed',
                        error_msg: errMsg.substring(0, 250)
                    }, 'return=minimal').catch(() => {});
                }
                return res.end(JSON.stringify({
                    success: false,
                    data: { common: { errYn: 'Y', errMsg } }
                }));
            }

            if (!nhisRes.data.data || typeof nhisRes.data.data !== 'object') {
                nhisRes.data.data = {};
            }
            enrichNhisDiseaseCodes(nhisRes.data.data);

            const basicArr = nhisRes.data.data.basicMedicalTreatmentInfoList || nhisRes.data.data.resBasicTreatList || [];
            const drugArr = nhisRes.data.data.prescriptionFormulationInfoList || nhisRes.data.data.resPrescribeDrugList || [];

            const partialDrugWarning = basicArr.length >= 5 && drugArr.length === 0;
            nhisRes.data.data._collectionMeta = {
                range: nhisPayload.sdate + '~' + nhisPayload.edate,
                elapsedMs: nhisRes.elapsedMs,
                partialDrugWarning
            };

            if (dbFilter) {
                const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
                await sbRequest('PATCH', dbFilter, {
                    status: 'completed',
                    nhis_data: nhisRes.data.data,
                    summary_meta: {
                        visitCount: basicArr.length,
                        drugCount: drugArr.length,
                        partialDrugWarning
                    },
                    error_msg: null,
                    completed_at: new Date().toISOString(),
                    expires_at: expiresAt
                }, 'return=minimal').catch((e) => console.error('[UW Save Error]', e.message));
            }

            if (body.clientMode === 'customer_link') {
                return res.end(JSON.stringify({
                    success: true,
                    completed: true,
                    message: '인증 및 병력 전송이 안전하게 완료되었습니다.'
                }));
            }

            return res.end(JSON.stringify(nhisRes));
        }

        let endpoint = EP_HOMETAX;
        let hyphenPayload = {};

        if (serviceType === 'kcis_payout') {
            endpoint = EP_KCIS_PAYOUT;
            hyphenPayload = {
                userId: String(body.userId || '').trim(),
                userPw: String(body.userPw || '').trim()
            };
        } else {
            endpoint = EP_HOMETAX;
            const targetYear = (attrYr && String(attrYr).length === 4) ? String(attrYr) : '2024';

            hyphenPayload = {
                loginMethod: 'EASY',
                loginOrgCd: targetOrg,
                resNm: cleanName,
                resNo: fullSsn,
                mobileNo: cleanPhone,
                showCookie: 'Y',
                mateKndCd: 'G0001,G0003',
                attrYr: targetYear,
                nmemberLoginYn: 'Y',
                uoption: ''
            };

            if (isStep2) {
                const effectiveCookie = cookie || cookieData || body.cookie || body.cookieData || '';
                const effectiveStep = stepData || body.stepData || '';
                hyphenPayload.stepMode = 'step';
                hyphenPayload.step = 'sign';
                hyphenPayload.stepData = effectiveStep;
                hyphenPayload.cookie = effectiveCookie;
                hyphenPayload.cookieData = effectiveCookie;
            } else if (isQuery) {
                const effectiveCookie = cookie || cookieData || body.cookie || body.cookieData || '';
                hyphenPayload.stepMode = 'step';
                hyphenPayload.step = 'query';
                hyphenPayload.cookie = effectiveCookie;
                hyphenPayload.cookieData = effectiveCookie;
            } else {
                hyphenPayload.stepMode = 'step';
                hyphenPayload.step = 'init';
            }
        }

        const result = await callHyphen(endpoint, hyphenPayload, 120000);
        return res.status(result.statusCode || 200).json(result);
    } catch (err) {
        console.error('[Hyphen API Error]', err);
        if (res.headersSent) {
            return res.end(JSON.stringify({
                success: false,
                data: { common: { errYn: 'Y', errMsg: '서버 처리 오류: ' + err.message } }
            }));
        }
        return res.status(500).json({ error: '서버 내부 오류: ' + err.message });
    }
};

module.exports = handler;

