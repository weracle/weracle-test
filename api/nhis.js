const https = require('https');
const crypto = require('crypto');
const popbill = require('popbill');

// 팝빌 연동 설정 (기존 보험금 청구 팩스 설정과 100% 동일 규격)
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

function buildUwAuthMessage({ customerName, plannerDisplay, plannerContact, authUrl }) {
    return [
        `[위라클] 보험 가입 사전심사 간편인증 안내`,
        `안녕하세요 ${customerName}님,`,
        `요청하신 보험 가입 가능 여부 및 알릴의무 사전점검을 위해 본인인증 링크를 안내해 드립니다.`,
        ``,
        `■ 요청 담당자: ${plannerDisplay}`,
        `■ 본인인증 링크:`,
        `${authUrl}`,
        ``,
        `위 보안 링크에 접속하여 간편인증을 완료해 주시면 담당자에게 분석 리포트가 안전하게 전달됩니다.`,
        `(입력하시는 본인확인 정보는 조회 직후 즉시 폐기되며, 분석 데이터는 7일 후 자동 파기됩니다.)`,
        ``,
        `※ 문의: ${plannerDisplay} (${plannerContact})`
    ].join('\n');
}

// 팝빌 LMS 장문문자 즉시 발송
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
                (err) => resolve({ success: false, error: `[팝빌 문자 오류 ${err?.code || ''}] ${err?.message || '발송 실패'}` })
            );
        } catch (e) {
            console.error('[sendPopbillLms Catch]', e);
            resolve({ success: false, error: e.message || 'LMS 발송 예외' });
        }
    });
}

// 팝빌 알림톡 우선 발송 -> 실패 시 즉시 LMS 문자로 자동 폴백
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
                pNameOnly.endsWith('설계사') ? pNameOnly : `${pNameOnly} 설계사`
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
                                const code = err?.code;
                                const msg = err?.message || '';
                                if (altType === 'C' && [-30000007, -30000008, -30000006, -15001014].includes(code)) {
                                    return tryAlim('');
                                }
                                console.warn('[UW Alimtalk Fallback -> LMS]', code, msg);
                                const lmsRes = await sendPopbillLms(cleanRcv, customerName, subject, content);
                                resolve({ ...lmsRes, content });
                            }
                        );
                    } catch (alimThrow) {
                        console.error('[UW Alimtalk Sync Throw -> LMS]', alimThrow);
                        sendPopbillLms(cleanRcv, customerName, subject, content).then((lmsRes) => {
                            resolve({ ...lmsRes, content });
                        });
                    }
                };
                return tryAlim('C');
            }

            const lmsRes = await sendPopbillLms(cleanRcv, customerName, subject, content);
            return resolve({ ...lmsRes, content });
        } catch (outerErr) {
            console.error('[sendPopbillUwInvite Outer Catch]', outerErr);
            return resolve({ success: false, error: outerErr.message || '초대 발송 처리 중 오류' });
        }
    });
}

// 하이픈(HYPHEN) 인증 설정
const HYPHEN_USER_ID = process.env.HYPHEN_USER_ID || 'iart48';
const HYPHEN_HKEY = process.env.HYPHEN_HKEY || 'a56d73c4a99761d7';
const HYPHEN_EKEY = process.env.HYPHEN_EKEY || 'e33f3fa938aa545b';

const EP_HOMETAX = '/in0076001151';     // 국세청 연말정산간소화
const EP_NHIS = '/in0165001213';        // 건보공단 진료/투약내역 + 주상병코드
const EP_KCIS_PAYOUT = '/in0017000052'; // 한국신용정보원 실손 지급내역

// Supabase REST 설정 (환경변수 우선, 없으면 프로젝트 기본값 사용)
const SUPABASE_URL = (process.env.SUPABASE_URL || 'https://tjohrovsvgnkrlqhjkwt.supabase.co').replace(/\/$/, '');
const SUPABASE_KEY =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.SUPABASE_KEY ||
    'sb_publishable_m2fpA60L66F8uGnynEbmvg_BBepUlmR';
const UW_TABLE = 'underwriting_requests';

// Supabase 공통 REST 호출 헬퍼
async function sbRequest(method, queryPath, bodyObj = null, preferHeader = 'return=representation') {
    const url = `${SUPABASE_URL}/rest/v1/${UW_TABLE}${queryPath}`;
    const headers = {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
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
        const msg = (parsed && (parsed.message || parsed.error || parsed.details)) || `Supabase 오류 (${resp.status})`;
        throw new Error(msg);
    }
    return parsed;
}

// 7일 만료 경과 데이터 자동 영구 파기 (호출될 때마다 만료 건 즉시 삭제)
async function purgeExpiredRecords() {
    try {
        const nowIso = encodeURIComponent(new Date().toISOString());
        await sbRequest('DELETE', `?expires_at=lt.${nowIso}`, null, 'return=minimal');
    } catch (e) {
        console.warn('[UW Purge Warning]', e.message);
    }
}

function generateShortToken() {
    return crypto.randomBytes(12).toString('hex');
}

function callHyphen(endpoint, payloadObj, timeoutMs = 240000) {
    return new Promise((resolve) => {
        const started = Date.now();
        const payloadStr = JSON.stringify(payloadObj);
        const options = {
            hostname: 'api.hyphen.im',
            port: 443,
            path: endpoint,
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'user-id': HYPHEN_USER_ID,
                'Hkey': HYPHEN_HKEY,
                'hyphen-gustation': HYPHEN_EKEY,
                'Content-Length': Buffer.byteLength(payloadStr)
            }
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
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    const parsed = JSON.parse(data);
                    finish({
                        statusCode: res.statusCode,
                        success: res.statusCode >= 200 && res.statusCode < 300,
                        data: parsed
                    });
                } catch (e) {
                    const is504 = res.statusCode === 504 || String(data).includes('504');
                    finish({
                        statusCode: res.statusCode || 502,
                        success: false,
                        raw: String(data || '').substring(0, 300),
                        error: is504
                            ? `하이픈 서버 응답 시간 초과 (${Math.round((Date.now() - started) / 1000)}초 소요)`
                            : `하이픈 응답 파싱 실패 (HTTP ${res.statusCode})`
                    });
                }
            });
        });

        const timer = setTimeout(() => {
            try { req.destroy(); } catch (e) {}
            finish({
                statusCode: 408,
                success: false,
                error: `건보공단 조회 대기 시간 초과 (${Math.round(timeoutMs / 1000)}초)`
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
    return `${yyyy}${mm}${dd}`;
}

function maskPhone(phoneStr) {
    const p = String(phoneStr || '').replace(/[^0-9]/g, '');
    if (p.length === 11) return `${p.slice(0, 3)}-****-${p.slice(7)}`;
    if (p.length === 10) return `${p.slice(0, 3)}-***-${p.slice(6)}`;
    return p ? `${p.slice(0, 3)}-****` : '';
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
                dxMap.set(`${dt}|${hosp}`, { code, name });
                if (!dxMap.has(dt)) dxMap.set(dt, { code, name });
            }
        }

        for (const item of basics) {
            const hasCode = item.primaryDxCode || item.resDiseaseCode || item.diseaseCode || item.sickCd;
            if (!hasCode) {
                const dt = String(item.treatmentStartDate || item.resTreatStartDate || '').replace(/[^0-9]/g, '');
                const hosp = String(item.medicalCenter || item.resHospitalName || '').trim();
                const matched = dxMap.get(`${dt}|${hosp}`) || dxMap.get(dt);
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

    const endpoint =
        'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' +
        encodeURIComponent(apiKey);

    const prompt = `
당신은 대한민국 보험 설계사(GA)의 실전 청약 전략을 책임지는 수석 언더라이팅 AI입니다.
제공된 '사건 단위 통합 분석 데이터'에 있는 사실만을 바탕으로 어떤 플랜으로 청약해야 하는지, 왜 그렇게 해야 하는지 명쾌하고 간결하게 결론 내려주세요.
데이터에 없는 사실을 절대 추측하거나 지어내지 마세요.

반드시 아래 JSON 스키마로만 응답하세요:
{
  "finalHeadline": "한 줄 최종 결론",
  "recommendedTrack": "추천 트랙명",
  "whyThisTrack": "핵심 실무 근거 2문장",
  "hiddenRisks": [],
  "standardSummary": "일반심사(건강체) 진행 시 핵심 판단 요약 1~2문장",
  "threeMonthsNote": "최근 3개월 고지 요약",
  "oneYearNote": "최근 1년 추가검사·재검사 요약",
  "fiveYearsNote": "최근 5년 입원·수술·7일치료·30일투약·11대질병 핵심 요약",
  "simpleCandidatePlans": ["가능 간편플랜 1", "간편플랜 2"],
  "simpleDisclosureDiseases": ["추천 간편플랜 청약 시 실제 고지 항목"],
  "simpleSummary": "유병자 간편심사 전략 브리핑 1~2문장"
}

사건 단위 통합 분석 데이터:
${JSON.stringify(analysisPayload, null, 2)}
`;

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
        throw new Error(`Gemini API 호출 실패 (${response.status}): ${errText}`);
    }

    const resultJson = await response.json();
    let rawText = resultJson?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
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
        try {
            reqBody = JSON.parse(reqBody);
        } catch (e) {
            return res.status(400).json({ success: false, error: '잘못된 JSON 요청입니다.' });
        }
    }
    const action = reqBody.action || '';

    // =========================================================================
    // [1] AI 브리핑 생성 액션 (완료된 리포트 열람 시 DB에 캐싱 저장 지원)
    // =========================================================================
    if (action === 'ai_analyze') {
        try {
            const aiResult = await runGeminiUnderwriting(reqBody.analysisPayload || {});
            if (reqBody.requestId) {
                sbRequest('PATCH', `?id=eq.${encodeURIComponent(reqBody.requestId)}`, { ai_result: aiResult }, 'return=minimal').catch(() => {});
            }
            return res.status(200).json({ success: true, aiResult });
        } catch (aiErr) {
            return res.status(500).json({ success: false, error: aiErr.message });
        }
    }

    // =========================================================================
    // [2] 심사 요청 건 생성 + 팝빌 알림톡/LMS 즉시 실발송 지원!
    // =========================================================================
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
                    const pResp = await fetch(`${SUPABASE_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(plannerId)}&select=phone,name,company&limit=1`, {
                        headers: { 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${SUPABASE_KEY}` }
                    });
                    const pRows = await pResp.json();
                    if (Array.isArray(pRows) && pRows[0]?.phone) {
                        plannerPhone = pRows[0].phone;
                    }
                } catch (e) {}
            }

            const token = generateShortToken();
            const now = new Date();
            const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();

            const insertPayload = {
                token,
                planner_id: plannerId,
                planner_name: plannerName,
                planner_company: plannerCompany,
                planner_phone: plannerPhone,
                customer_name: customerName,
                customer_phone: customerPhoneMasked,
                status: reqType === 'direct' ? 'analyzing' : 'pending_auth',
                summary_meta: rawCustomerPhone ? { rawPhone: rawCustomerPhone } : {},
                expires_at: expiresAt
            };

            const created = await sbRequest('POST', '', insertPayload);
            const row = Array.isArray(created) ? created[0] : created;

            let sendResult = null;
            if (sendNow && rawCustomerPhone) {
                const originUrl = String(reqBody.authBaseUrl || '[https://weraclelab.com/underwriting/auth.html').split](https://weraclelab.com/underwriting/auth.html').split)('?')[0];
                const authUrl = `${originUrl}?t=${encodeURIComponent(token)}`;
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
            console.error('[uw_create_request Error]', err);
            return res.status(500).json({ success: false, error: err.message || '요청 생성 중 오류가 발생했습니다.' });
        }
    }

    // =========================================================================
    // [2-2] 현황 리스트에서 기존 대기 고객에게 알림톡/문자 1초 재발송
    // =========================================================================
    if (action === 'uw_resend_invite') {
        try {
            const reqId = String(reqBody.requestId || '').trim();
            const overridePhone = String(reqBody.customerPhone || '').replace(/[^0-9]/g, '');
            if (!reqId) return res.status(400).json({ success: false, error: '요청 ID가 없습니다.' });

            const rows = await sbRequest('GET', `?id=eq.${encodeURIComponent(reqId)}&select=*&limit=1`);
            const item = Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
            if (!item) return res.status(404).json({ success: false, error: '내역을 찾을 수 없습니다.' });

            const targetPhone = overridePhone || (item.summary_meta && item.summary_meta.rawPhone) || '';
            if (!targetPhone || targetPhone.length < 10) {
                return res.status(400).json({ success: false, needPhone: true, error: '저장된 휴대폰 번호가 없습니다. 번호를 입력해 발송해주세요.' });
            }

            const originUrl = String(reqBody.authBaseUrl || '[https://weraclelab.com/underwriting/auth.html').split](https://weraclelab.com/underwriting/auth.html').split)('?')[0];
            const authUrl = `${originUrl}?t=${encodeURIComponent(item.token)}`;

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
            console.error('[uw_resend_invite Error]', err);
            return res.status(500).json({ success: false, error: err.message || '재발송 중 오류가 발생했습니다.' });
        }
    }

    // =========================================================================
    // [3] 설계사별 심사 진행 현황 리스트 조회 (7일 이내 유효 건만 반환, 무거운 원본 JSON 제외)
    // =========================================================================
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
                `?planner_id=eq.${encodeURIComponent(plannerId)}&expires_at=gt.${nowIso}&select=${selectCols}&order=created_at.desc&limit=50`
            );
            return res.status(200).json({ success: true, list: Array.isArray(rows) ? rows : [] });
        } catch (err) {
            return res.status(500).json({ success: false, error: err.message });
        }
    }

    // =========================================================================
    // [4] 특정 완료 건 리포트 상세 데이터 불러오기 (0.1초 즉시 열람)
    // =========================================================================
    if (action === 'uw_get_detail') {
        try {
            const reqId = String(reqBody.requestId || '').trim();
            if (!reqId) return res.status(400).json({ success: false, error: '요청 ID가 없습니다.' });
            const rows = await sbRequest('GET', `?id=eq.${encodeURIComponent(reqId)}&select=*&limit=1`);
            const item = Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
            if (!item) return res.status(404).json({ success: false, error: '보관 기간(7일)이 만료되었거나 삭제된 리포트입니다.' });
            return res.status(200).json({ success: true, item });
        } catch (err) {
            return res.status(500).json({ success: false, error: err.message });
        }
    }

    // =========================================================================
    // [5] 심사 건 즉시 수동 파기 (개인정보 즉시 삭제)
    // =========================================================================
    if (action === 'uw_delete_request') {
        try {
            const reqId = String(reqBody.requestId || '').trim();
            if (!reqId) return res.status(400).json({ success: false, error: '삭제할 ID가 없습니다.' });
            await sbRequest('DELETE', `?id=eq.${encodeURIComponent(reqId)}`, null, 'return=minimal');
            return res.status(200).json({ success: true });
        } catch (err) {
            return res.status(500).json({ success: false, error: err.message });
        }
    }

    // =========================================================================
    // [6] 고객 전용 모바일 링크 접속 시 토큰 유효성 및 담당 설계사 정보 조회
    // =========================================================================
    if (action === 'uw_get_public_token') {
        try {
            await purgeExpiredRecords();
            const token = String(reqBody.token || '').trim();
            if (!token) return res.status(400).json({ success: false, error: '유효하지 않은 링크입니다.' });

            const selectCols = 'id,token,planner_name,planner_company,planner_phone,customer_name,status,expires_at';
            const rows = await sbRequest('GET', `?token=eq.${encodeURIComponent(token)}&select=${selectCols}&limit=1`);
            const info = Array.isArray(rows) && rows.length > 0 ? rows[0] : null;

            if (!info) {
                return res.status(404).json({ success: false, error: '만료되었거나 존재하지 않는 심사 요청 링크입니다.' });
            }
            if (new Date(info.expires_at) < new Date()) {
                return res.status(410).json({ success: false, error: '유효기간(7일)이 만료된 링크입니다. 담당 설계사님께 새 링크를 요청해주세요.' });
            }
            return res.status(200).json({ success: true, info });
        } catch (err) {
            return res.status(500).json({ success: false, error: err.message });
        }
    }

    // =========================================================================
    // [7] 건보공단 / 홈택스 / 신정원 본 조회 (백그라운드 DB 자동 저장 통합!)
    // =========================================================================
    try {
        const body = reqBody;
        const {
            serviceType = 'hometax',
            name,
            mobileNo,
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
        const cleanPhone = mobileNo ? String(mobileNo).replace(/[^0-9]/g, '') : '';
        const cleanSsn1 = ssn1 ? String(ssn1).replace(/[^0-9]/g, '').substring(0, 6) : '';
        const cleanSsn2 = ssn2 ? String(ssn2).replace(/[^0-9]/g, '').substring(0, 7) : '';
        const fullSsn = cleanSsn1 + cleanSsn2;
        const targetOrg = String(loginOrgCd || 'kakao').toLowerCase();

        // [건보공단 최근 5년 전체 진료·투약 + 주상병코드 조회 및 Supabase 비동기 저장]
        if (serviceType === 'nhis') {
            const dbFilter = requestId
                ? `?id=eq.${encodeURIComponent(requestId)}`
                : (token ? `?token=eq.${encodeURIComponent(token)}` : '');

            if (dbFilter) {
                const genderDigit = cleanSsn2 ? cleanSsn2.charAt(0) : '';
                const genderLabel = (genderDigit === '1' || genderDigit === '3' || genderDigit === '5')
                    ? '남'
                    : ((genderDigit === '2' || genderDigit === '4' || genderDigit === '6') ? '여' : '');
                const birthSummary = cleanSsn1 ? `${cleanSsn1}${genderLabel ? ` (${genderLabel})` : ''}` : '';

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
                diseaseItemYn: 'Y'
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

            const common = nhisRes?.data?.common || {};
            const isHyphenErr = !nhisRes.success || common.errYn === 'Y';

            if (isHyphenErr) {
                const errMsg = (common.errMsg || nhisRes.error || `건보공단 조회 실패 (HTTP ${nhisRes.statusCode})`).replace(/<\/?br\s*\/?>/gi, ' ');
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
                range: `${nhisPayload.sdate}~${nhisPayload.edate}`,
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

        // [한국신용정보원 & 국세청 홈택스 처리 (기존 로직 100% 보존)]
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
