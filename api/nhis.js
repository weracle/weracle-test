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
설계사가 데이터를 보고 혼란스러워하지 않도록, 제공된 '사건 단위 통합 분석 데이터'에 있는 사실만을 바탕으로 **어떤 플랜으로 청약해야 하는지, 왜 그렇게 해야 하는지, 청약서에 무엇을 적어야 하는지** 아주 명쾌하고 간결하게 결론 내려주세요.
데이터에 없는 사실을 절대 추측하거나 지어내지 마세요.

[핵심 판단 지침]
1. 장황한 나열 금지: 파편화된 병원 방문을 읊지 말고, '질환/사건 단위(언제, 무슨 병명/코드로, 며칠 입원·수술·통원·투약했는지)'로 핵심만 딱 짚으세요.
2. 추천 트랙 결정:
   - 일반심사(표준체)가 깔끔하게 가능한지, 아니면 서류보완·부담보·거절 위험(예: 항우울제·신경안정제 장기투약, 흉통 응급실·심초음파·내시경 조직검사, 다수 근골격/소화기 30일 이상 투약 등) 때문에 간편심사(3.5.5 / 3.4.5 / 3.3.5 / 3.2.5 / 3.1.5)로 우회하는 것이 유리한지 명확히 비교해 결론 내리세요.
   - 특히 최근 입원·수술의 경과 연수를 정확히 반영해 무고지 통과가 가능한 간편플랜(예: 4년 전 입원·수술이면 3.3.5 또는 3.4.5 무고지 통과 가능)을 콕 집어 추천하세요.
3. 청약서 복사용 고지문구(copyReadyText):
   - 설계사가 보험사 청약서 고지란에 그대로 복사·붙여넣기 할 수 있도록 날짜, 진단명(코드), 병원명, 치료내용(입원 N일/수술명/통원 N회/투약 N일), 완치여부 확인 포인트를 한눈에 정리하세요.

반드시 아래 JSON 스키마로만 응답하세요:
{
  "finalHeadline": "한 줄 최종 결론 (예: '일반심사 시 약물·검사 보완 주의 → 3.3.5 / 3.4.5 간편심사 무고지 청약 강력 추천')",
  "recommendedTrack": "추천 트랙명 (예: '3.3.5 간편심사' 또는 '건강체(표준체)')",
  "whyThisTrack": "이 트랙을 추천하는 핵심 실무 근거 2~3문장 (입원·수술 경과기간 및 일반심사 대비 유불리 명확 비교)",
  "hiddenRisks": [
    "일반심사 진행 시 주의해야 할 숨은 지뢰 1 (정신과/신경계 약물, 응급실/정밀검사, 장기투약 등 없으면 빈 배열)"
  ],
  "standardSummary": "일반심사(건강체) 진행 시 핵심 판단 요약 2문장",
  "threeMonthsNote": "최근 3개월 고지 요약 (사건 단위로 간결하게, 5대 특별약물 여부 포함)",
  "oneYearNote": "최근 1년 추가검사·재검사 요약 (1년 경과 검사 제외 안내 포함)",
  "fiveYearsNote": "최근 5년 입원·수술·7일치료·30일투약·11대질병(실손 항문질환 구분) 핵심 요약",
  "simpleCandidatePlans": ["무고지 또는 유리고지 가능 간편플랜 1", "간편플랜 2"],
  "simpleDisclosureDiseases": ["추천 간편플랜 청약 시 실제 고지해야 할 항목 (없으면 '해당 플랜 기준 고지할 입원·수술·중대질병 없음')"],
  "simpleSummary": "유병자 간편심사 전략 브리핑 2문장",
  "copyReadyStandard": "일반심사(건강체) 청약서 입력용 고지 요약 텍스트 (줄바꿈 \\n 활용)",
  "copyReadySimple": "추천 간편심사 청약서 입력용 고지 요약 텍스트 (줄바꿈 \\n 활용)"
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

        // [건보공단 최근 5년 전체 진료·투약 + 주상병코드 조회]
        if (serviceType === 'nhis') {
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
                hyphenPayload.stepMode = 'step',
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

module.exports = handler;
