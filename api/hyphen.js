const https = require('https');

// 하이픈(HYPHEN) 인증 시크릿 키 설정 (서버 측 안전 보관)
const HYPHEN_USER_ID = process.env.HYPHEN_USER_ID || 'iart48';
const HYPHEN_HKEY = process.env.HYPHEN_HKEY || 'a56d73c4a99761d7';
const HYPHEN_EKEY = process.env.HYPHEN_EKEY || 'e33f3fa938aa545b';

// 엔드포인트: 국세청 홈택스(숨은보험금) & 건보공단(언더라이팅) & 한국신용정보원(기지급실손)
const EP_HOMETAX = '/in0076001151';     // 국세청 연말정산간소화 (G0001 보장성보험, G0003 의료비, anulAmt2 기수령액)
const EP_NHIS = '/in0165001213';        // 건보공단 진료/투약내역 (언더라이팅 질병심사 및 병원비 본인부담금)
const EP_KCIS_PAYOUT = '/in0017000052'; // 한국신용정보원 내보험다보여 실손형 보장 지급내역

function callHyphen(endpoint, payloadObj) {
    return new Promise((resolve) => {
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

        const req = https.request(options, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    const parsed = JSON.parse(data);
                    resolve({
                        statusCode: res.statusCode,
                        success: res.statusCode >= 200 && res.statusCode < 300,
                        data: parsed
                    });
                } catch (e) {
                    resolve({
                        statusCode: res.statusCode,
                        success: false,
                        raw: data,
                        error: '응답 데이터 JSON 파싱 실패'
                    });
                }
            });
        });

        req.on('error', (err) => {
            resolve({
                statusCode: 500,
                success: false,
                error: err.message
            });
        });

        req.write(payloadStr);
        req.end();
    });
}

// 생년월일 8자리(YYYYMMDD) 계산 헬퍼
function getBirthYear8(ssn1, ssn2) {
    const cleanSsn1 = String(ssn1 || '').replace(/[^0-9]/g, '');
    const cleanSsn2 = String(ssn2 || '').replace(/[^0-9]/g, '');
    if (cleanSsn1.length === 8) return cleanSsn1;
    if (cleanSsn1.length !== 6) return cleanSsn1;

    const firstChar = cleanSsn2.charAt(0);
    let prefix = '19';
    if (firstChar === '3' || firstChar === '4' || firstChar === '7' || firstChar === '8') {
        prefix = '20';
    } else if (firstChar === '9' || firstChar === '0') {
        prefix = '18';
    }
    return prefix + cleanSsn1;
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
  - '계속하여'는 같은 원인으로 치료 시작~완료 흐름 내 실제 치료·투약 일수 기준입니다.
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

    try {
        return JSON.parse(rawText);
    } catch (parseErr) {
        throw new Error('AI 응답 JSON 파싱 실패: ' + parseErr.message);
    }
}

module.exports = async (req, res) => {
    // CORS 헤더 설정
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'POST 메서드만 지원합니다.' });
    }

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
        const { serviceType = 'hometax', action, name, mobileNo, ssn1, ssn2, step, stepData, cookieData, cookie, attrYr, loginOrgCd } = body;
        const isStep2 = step === '2' || step === 'sign';
        const isQuery = step === 'query' || step === 'data';

        const cleanPhone = mobileNo ? String(mobileNo).replace(/[^0-9]/g, '') : '';
        const cleanSsn1 = ssn1 ? String(ssn1).replace(/[^0-9]/g, '') : '';
        const cleanSsn2 = ssn2 ? String(ssn2 || '').replace(/[^0-9]/g, '') : '';
        const birth8 = getBirthYear8(cleanSsn1, cleanSsn2);
        const fullSsn = cleanSsn1 + cleanSsn2;
        const selectedOrgCd = loginOrgCd || 'kakao';

        let endpoint = EP_HOMETAX;
        let hyphenPayload = {};

        if (serviceType === 'kcis_payout') {
            // [한국신용정보원 내보험다보여 실손형 보장 지급내역 엔드포인트 /in0017000052]
            endpoint = EP_KCIS_PAYOUT;
            hyphenPayload = {
                userId: String(body.userId || '').trim(),
                userPw: String(body.userPw || '').trim()
            };
        } else if (serviceType === 'nhis') {
            // [건보공단 진료내역 엔드포인트 /in0165001213]
            // 하이픈 건보공단 규격: step에 인증사업자명(kakao, pass, toss, naver) 지정 + stepMode:'step'으로 1/2단계 분리
            endpoint = EP_NHIS;
            const today = new Date();
            const yyyy = today.getFullYear();
            const mm = String(today.getMonth() + 1).padStart(2, '0');
            const dd = String(today.getDate()).padStart(2, '0');
            const targetOrg = String(loginOrgCd || 'kakao').toLowerCase();

            if (!isStep2) {
                // [1단계: 간편인증 발송 요청]
                // step에 targetOrg('kakao' 등)를 넣고 stepMode:'step'을 함께 전달하여 504 대기 없이 즉시 stepData 수신
                hyphenPayload = {
                    loginMethod: 'EASY',
                    loginOrgCd: targetOrg,
                    resLoginOrgCd: targetOrg,
                    certOrg: targetOrg,
                    stepMode: 'step',
                    step: targetOrg,
                    name: name,
                    resNm: name,
                    mobileNo: cleanPhone,
                    ssn1: cleanSsn1.substring(0, 6),
                    ssn2: cleanSsn2,
                    resNo: fullSsn,
                    sdate: `${yyyy - 5}${mm}${dd}`,
                    edate: `${yyyy}${mm}${dd}`,
                    diseaseItemYn: 'Y',
                    sensitiveCondYn: 'Y',
                    showCookie: 'Y'
                };
            } else {
                // [2단계: 스마트폰 인증 완료 후 진료·투약 데이터 수신]
                const effectiveCookie = cookie || cookieData || body.cookie || body.cookieData || '';
                const effectiveStep = stepData || body.stepData || '';

                hyphenPayload = {
                    loginMethod: 'EASY',
                    loginOrgCd: targetOrg,
                    resLoginOrgCd: targetOrg,
                    certOrg: targetOrg,
                    stepMode: 'step',
                    step: 'sign',
                    stepData: effectiveStep,
                    cookie: effectiveCookie,
                    cookieData: effectiveCookie,
                    name: name,
                    resNm: name,
                    mobileNo: cleanPhone,
                    ssn1: cleanSsn1.substring(0, 6),
                    ssn2: cleanSsn2,
                    resNo: fullSsn,
                    sdate: `${yyyy - 5}${mm}${dd}`,
                    edate: `${yyyy}${mm}${dd}`,
                    diseaseItemYn: 'Y',
                    sensitiveCondYn: 'Y',
                    showCookie: 'Y'
                };
            }
        } else {
            // [국세청 홈택스 연말정산간소화 엔드포인트 /in0076001151]
            endpoint = EP_HOMETAX;

            // 국세청 귀속연도 설정 (국세청 공시 최신 완료 귀속년도 2024년 기준)
            const targetYear = (attrYr && String(attrYr).length === 4) ? String(attrYr) : '2024';

            hyphenPayload = {
                loginMethod: 'EASY',
                loginOrgCd: selectedOrgCd,
                resNm: name,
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
                hyphenPayload.attrYr = targetYear;
                hyphenPayload.resNo = fullSsn;
            } else if (isQuery) {
                const effectiveCookie = cookie || cookieData || body.cookie || body.cookieData || '';
                hyphenPayload.stepMode = 'step';
                hyphenPayload.step = 'query';
                hyphenPayload.cookie = effectiveCookie;
                hyphenPayload.cookieData = effectiveCookie;
                hyphenPayload.attrYr = targetYear;
                hyphenPayload.resNo = fullSsn;
            } else {
                hyphenPayload.stepMode = 'step';
                hyphenPayload.step = 'init';
                hyphenPayload.attrYr = targetYear;
                hyphenPayload.resNo = fullSsn;
            }
        }

        console.log(`[Hyphen Call] Service: ${serviceType}, Endpoint: ${endpoint}, Step: ${hyphenPayload.step || 'query'}, Name: ${name}`);
        if (isStep2) {
            console.log(`[Hyphen Call] Step2 Data Check - StepData: ${!!hyphenPayload.stepData}, Cookie length: ${(hyphenPayload.cookie || '').length}`);
        }

        let result = await callHyphen(endpoint, hyphenPayload);

        // [건보공단 2단계 예외 자동 폴백]
        // 만약 2단계에서 step:'sign' 대신 step:targetOrg + stepData 조합을 요구하여 LOGIN-004가 반환되면 즉시 재호출
        if (serviceType === 'nhis' && isStep2) {
            const errMsg = result?.data?.common?.errMsg || '';
            if (errMsg.includes('LOGIN-004')) {
                console.log('[Hyphen Call] NHIS Step2 fallback: retrying with step = targetOrg + stepData');
                hyphenPayload.step = String(loginOrgCd || 'kakao').toLowerCase();
                result = await callHyphen(endpoint, hyphenPayload);
            }
        }

        // [국세청 홈택스 2단계 서명 완료 후 데이터 처리 및 3개년(2024, 2023, 2022) 통합 수집]
        if (serviceType === 'hometax' && isStep2 && result.success) {
            const resData = result.data?.data || {};
            const authCookie = resData.cookie || hyphenPayload.cookie || '';
            const isCommonOk = !result.data?.common?.errYn || result.data?.common?.errYn === 'N';

            if (!resData.info && !resData.G0003 && authCookie && isCommonOk) {
                console.log('[Hyphen Call] Step 2 sign completed. Querying 2024 Hometax records with session cookie...');
                const queryPayload = {
                    loginMethod: 'EASY',
                    loginOrgCd: selectedOrgCd,
                    resNm: name,
                    resNo: fullSsn,
                    mobileNo: cleanPhone,
                    showCookie: 'Y',
                    mateKndCd: 'G0001,G0003',
                    attrYr: '2024',
                    nmemberLoginYn: 'Y',
                    stepMode: 'step',
                    step: 'query',
                    cookie: authCookie,
                    cookieData: authCookie
                };

                try {
                    const queryResult = await callHyphen(endpoint, queryPayload);
                    if (queryResult.data?.data?.info || queryResult.data?.data?.G0003 || queryResult.data?.G0003) {
                        result = queryResult;
                    }
                } catch (e) {
                    console.error('[Hyphen Call] 2024 Query error:', e.message);
                }
            }

            if (authCookie && isCommonOk && result.data?.data) {
                console.log('[Hyphen Call] Fetching 2023 and 2022 Hometax records to merge 3-year data...');
                const fetchYears = ['2023', '2022'];
                for (const yr of fetchYears) {
                    try {
                        const queryYr = {
                            loginMethod: 'EASY',
                            loginOrgCd: selectedOrgCd,
                            resNm: name,
                            resNo: fullSsn,
                            mobileNo: cleanPhone,
                            showCookie: 'Y',
                            mateKndCd: 'G0001,G0003',
                            attrYr: yr,
                            nmemberLoginYn: 'Y',
                            stepMode: 'step',
                            step: 'query',
                            cookie: authCookie,
                            cookieData: authCookie
                        };
                        const resYr = await Promise.race([
                            callHyphen(endpoint, queryYr),
                            new Promise((_, reject) => setTimeout(() => reject(new Error(`${yr} Timeout`)), 3500))
                        ]);

                        if (resYr?.data?.data) {
                            const dYr = resYr.data.data;
                            if (!result.data.data.yearList) result.data.data.yearList = [];
                            result.data.data.yearList.push(dYr);

                            if (dYr.G0003?.outB6001 && result.data.data.G0003?.outB6001) {
                                result.data.data.G0003.outB6001.push(...dYr.G0003.outB6001);
                            } else if (dYr.G0003?.outB6001 && !result.data.data.G0003) {
                                result.data.data.G0003 = dYr.G0003;
                            }

                            if (dYr.G0001?.outB6001 && result.data.data.G0001?.outB6001) {
                                result.data.data.G0001.outB6001.push(...dYr.G0001.outB6001);
                            } else if (dYr.G0001?.outB6001 && !result.data.data.G0001) {
                                result.data.data.G0001 = dYr.G0001;
                            }
                        }
                    } catch (e) {
                        console.log(`[Hyphen Call] ${yr} query skipped:`, e.message);
                    }
                }
            }
        }

        return res.status(result.statusCode || 200).json(result);
    } catch (err) {
        console.error('[Hyphen API Error]', err);
        return res.status(500).json({ error: '서버 내부 오류: ' + err.message });
    }
};
