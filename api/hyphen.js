const https = require('https');

// 하이픈(HYPHEN) 인증 시크릿 키 설정
const HYPHEN_USER_ID = process.env.HYPHEN_USER_ID || 'iart48';
const HYPHEN_HKEY = process.env.HYPHEN_HKEY || 'a56d73c4a99761d7';
const HYPHEN_EKEY = process.env.HYPHEN_EKEY || 'e33f3fa938aa545b';

const EP_HOMETAX = '/in0076001151';     // 국세청 연말정산간소화
const EP_NHIS = '/in0165001213';        // 건보공단 진료/투약내역 + 주상병코드
const EP_KCIS_PAYOUT = '/in0017000052'; // 한국신용정보원 실손 지급내역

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

// 별도 상병 배열이 내려올 경우 기본진료내역에 주상병코드·상병명 누락 없이 교차 매핑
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
당신은 대한민국 보험 설계사 업무를 지원하는 언더라이팅(계약전 알릴의무) 분석 AI입니다.
제공된 '1차 분석 데이터'에 있는 사실만 바탕으로 아래 JSON 스키마로만 응답하세요. 데이터에 없는 사실을 추측하거나 만들어내지 마세요.

[일반심사(건강체/표준체) 기준]
1. 최근 3개월 이내: 진찰·검사(건강검진 포함)를 통한 1) 질병확정진단 2) 질병의심소견 3) 치료 4) 입원 5) 수술(제왕절개 포함) 6) 투약 기록 일체.
  - 투약 중 혈압강하제, 신경안정제, 수면제, 각성제(흥분제), 진통제는 '특별고지주의약물'로 별도 강조·분류하세요.
2. 최근 1년 이내: 추가검사 및 재검사 내역.
  - 이상 소견 확인 후 정밀 진단을 위한 추가·재검사를 우선 분류하고, 병증 치료 없이 유지되는 정기검사·단순 추적관찰은 별도로 구분 안내하세요.
3. 최근 5년 이내: 1) 입원 2) 수술(제왕절개 포함) 3) 동일 원인으로 계속하여 7일 이상 치료 4) 동일 원인으로 계속하여 30일 이상 투약.
4. 최근 5년 이내 11대 중대질병: 암, 백혈병, 고혈압, 협심증, 심근경색, 심장판막증, 간경화증, 뇌졸중증(뇌출혈·뇌경색), 당뇨병, 에이즈 및 HIV보균, 직장 또는 항문 관련질환(치질, 치루/누공, 치열, 항문농양, 직장·항문 탈출, 항문출혈, 항문궤양).
  - 직장 또는 항문 관련질환은 '실손의료비 가입 시 해당'임을 명확히 구분해 안내하세요.

[유병자(간편심사) 기준]
- 간편고지 관점에서 검토 가능한 상품군과 청약 시 고지해야 할 질환·항목을 알기 쉽게 정리하세요.

응답 JSON 스키마:
{
  "standardSummary": "건강체(일반심사) 핵심 요약 2~3문장",
  "threeMonthsNote": "3개월 의료행위 및 5대 약물(혈압강하제·신경안정제·수면제·각성제·진통제) 고지 포인트",
  "oneYearNote": "1년 추가검사·재검사 vs 정기검사·추적관찰 구분 안내",
  "fiveYearsNote": "5년 입원·수술·동일원인 7일치료·30일투약 및 11대질병(실손 항문질환 포함) 안내",
  "simpleCandidatePlans": ["검토 가능 상품군 1", "검토 가능 상품군 2"],
  "simpleDisclosureDiseases": ["고지할 질환/항목 1", "고지할 질환/항목 2"],
  "simpleSummary": "유병자 간편심사 상담 브리핑 요약"
}

1차 분석 데이터:
${JSON.stringify(analysisPayload, null, 2)}
`;

    const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
                responseMimeType: 'application/json',
                temperature: 0.2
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

    const reqBody = req.body || {};
    if (reqBody.action === 'ai_analyze') {
        try {
            const aiResult = await runGeminiUnderwriting(reqBody.analysisPayload || {});
            return res.status(200).json({ success: true, aiResult });
        } catch (aiErr) {
            return res.status(500).json({ success: false, error: aiErr.message });
        }
    }

    try {
        const body = req.body || {};
        const { serviceType = 'hometax', name, mobileNo, ssn1, ssn2, step, stepData, cookieData, cookie, attrYr, loginOrgCd } = body;
        const isStep2 = step === '2' || step === 'sign';
        const isQuery = step === 'query' || step === 'data';

        const cleanName = String(name || '').trim();
        const cleanPhone = mobileNo ? String(mobileNo).replace(/[^0-9]/g, '') : '';
        const cleanSsn1 = ssn1 ? String(ssn1).replace(/[^0-9]/g, '').substring(0, 6) : '';
        const cleanSsn2 = ssn2 ? String(ssn2).replace(/[^0-9]/g, '').substring(0, 7) : '';
        const fullSsn = cleanSsn1 + cleanSsn2;
        const targetOrg = String(loginOrgCd || 'kakao').toLowerCase();

        // =========================================================================
        // [건보공단 최근 5년 전체 진료·투약 + 주상병코드 조회 (스트리밍 Keep-Alive 적용)]
        // - sensitiveCondYn 제외: 심평원 2차 추가인증 팝업 무한대기(504 원인) 원천 차단
        // - 5초 단위 공백 스트리밍: 대용량 병력 수집 중 게이트웨이 504 끊김 원천 차단
        // =========================================================================
        if (serviceType === 'nhis') {
            const today = new Date();
            // 공단 만 5년 경계 오류 방지를 위해 (5년 전 + 2일) ~ 오늘까지 5년 전수 설정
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

            // 즉시 200 헤더 전송 후 5초마다 공백(' ') 전송 -> 게이트웨이/프록시 504 원천 방지
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Cache-Control', 'no-cache, no-transform');
            res.setHeader('X-Accel-Buffering', 'no');
            if (typeof res.flushHeaders === 'function') res.flushHeaders();
            res.write(' ');

            const keepAliveTimer = setInterval(() => {
                try { res.write(' '); } catch (e) {}
            }, 5000);

            console.log(`[NHIS 5Y Stream] Range: ${nhisPayload.sdate}~${nhisPayload.edate}, Org: ${targetOrg}`);
            let nhisRes;
            try {
                nhisRes = await callHyphen(EP_NHIS, nhisPayload, 240000);
            } finally {
                clearInterval(keepAliveTimer);
            }

            if (!nhisRes.success) {
                return res.end(JSON.stringify({
                    success: false,
                    data: {
                        common: {
                            errYn: 'Y',
                            errMsg: nhisRes.error || `건보공단 조회 실패 (HTTP ${nhisRes.statusCode})`
                        }
                    }
                }));
            }

            const common = nhisRes.data?.common || {};
            if (!common.errYn || common.errYn === 'N') {
                if (!nhisRes.data.data || typeof nhisRes.data.data !== 'object') {
                    nhisRes.data.data = {};
                }
                enrichNhisDiseaseCodes(nhisRes.data.data);
                nhisRes.data.data._collectionMeta = {
                    range: `${nhisPayload.sdate}~${nhisPayload.edate}`,
                    elapsedMs: nhisRes.elapsedMs
                };
            }

            return res.end(JSON.stringify(nhisRes));
        }

        // [한국신용정보원 & 국세청 홈택스 처리]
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

        let result = await callHyphen(endpoint, hyphenPayload, 120000);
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

handler.maxDuration = 300;
handler.config = { maxDuration: 300 };
module.exports = handler;
