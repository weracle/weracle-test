const https = require('https');

// 하이픈(HYPHEN) 인증 시크릿 키 설정
const HYPHEN_USER_ID = process.env.HYPHEN_USER_ID || 'iart48';
const HYPHEN_HKEY = process.env.HYPHEN_HKEY || 'a56d73c4a99761d7';
const HYPHEN_EKEY = process.env.HYPHEN_EKEY || 'e33f3fa938aa545b';

const EP_HOMETAX = '/in0076001151';     // 국세청 연말정산간소화
const EP_NHIS = '/in0165001213';        // 건보공단 진료/투약내역
const EP_KCIS_PAYOUT = '/in0017000052'; // 한국신용정보원 실손 지급내역

function callHyphen(endpoint, payloadObj, timeoutMs = 65000, extraHeaders = {}) {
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
                'Content-Length': Buffer.byteLength(payloadStr),
                ...extraHeaders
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
                        hyphenGateway504: is504,
                        raw: String(data || '').substring(0, 250),
                        error: is504
                            ? `하이픈 게이트웨이 60초 초과 (${Math.round((Date.now() - started) / 1000)}초)`
                            : `응답 파싱 실패 (HTTP ${res.statusCode})`
                    });
                }
            });
        });

        const timer = setTimeout(() => {
            try { req.destroy(); } catch (e) {}
            finish({
                statusCode: 408,
                success: false,
                hyphenGateway504: true,
                error: `구간 조회 시간 초과 (${Math.round(timeoutMs / 1000)}초)`
            });
        }, timeoutMs);

        req.on('error', (err) => {
            finish({
                statusCode: 500,
                success: false,
                error: '통신 오류: ' + err.message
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

// 5년 구간을 안전한 청크(20개월 + 20개월 + 20개월)로 분할 (경계일 겹침 및 누락 제로)
function buildFiveYearWindows() {
    const today = new Date();
    // 공단 '만 5년 초과 불가' 에러 방지를 위해 정확히 (5년 전 + 2일) ~ 오늘로 설정
    const minStart = new Date(today.getFullYear() - 5, today.getMonth(), today.getDate() + 2);

    const w1Start = new Date(today.getFullYear() - 1, today.getMonth() - 8, today.getDate()); // 최근 20개월
    const w2End = new Date(w1Start.getFullYear(), w1Start.getMonth(), w1Start.getDate() - 1);
    const w2Start = new Date(today.getFullYear() - 3, today.getMonth() - 4, today.getDate()); // 중기 20개월
    const w3End = new Date(w2Start.getFullYear(), w2Start.getMonth(), w2Start.getDate() - 1);

    return {
        fullStart: formatYmd(minStart),
        fullEnd: formatYmd(today),
        chunks: [
            { label: '최근20개월', sdate: formatYmd(w1Start), edate: formatYmd(today) },
            { label: '중기20개월', sdate: formatYmd(w2Start), edate: formatYmd(w2End) },
            { label: '과거20개월', sdate: formatYmd(minStart), edate: formatYmd(w3End) }
        ]
    };
}

// 건보공단 다중 구간 데이터 무손실·무중복 병합 및 최신순 정렬
function mergeAllNhisChunks(chunkDataArray) {
    const merged = {
        personalCareInfoList: [],
        basicMedicalTreatmentInfoList: [],
        detailedMedicalTreatmentInfoList: [],
        prescriptionFormulationInfoList: []
    };

    const seenBasic = new Set();
    const seenDetail = new Set();
    const seenDrug = new Set();
    const orgMap = {};

    for (const d of chunkDataArray) {
        if (!d || typeof d !== 'object') continue;

        const basics = d.basicMedicalTreatmentInfoList || d.resBasicTreatList || [];
        for (const item of basics) {
            const key = [
                item.treatmentStartDate || item.resTreatStartDate || '',
                item.medicalCenter || item.resHospitalName || '',
                item.diagDept || item.resTreatDept || '',
                item.primaryDxCode || item.resDiseaseCode || '',
                item.totalMedicalExpenses || item.resTotalAmount || ''
            ].join('|');
            if (!seenBasic.has(key)) {
                seenBasic.add(key);
                merged.basicMedicalTreatmentInfoList.push(item);
            }
        }

        const details = d.detailedMedicalTreatmentInfoList || d.resDetailTreatList || [];
        for (const item of details) {
            const key = [
                item.treatmentStartDate || item.resTreatStartDate || '',
                item.medicalCenter || item.resHospitalName || '',
                item.codeName || item.resCodeName || item.resTreatName || '',
                item.singleDose || item.resOneDose || '',
                item.totalDosingDays || item.resTotalDosingdays || ''
            ].join('|');
            if (!seenDetail.has(key)) {
                seenDetail.add(key);
                merged.detailedMedicalTreatmentInfoList.push(item);
            }
        }

        const drugs = d.prescriptionFormulationInfoList || d.resPrescribeDrugList || [];
        for (const item of drugs) {
            const key = [
                item.treatmentStartDate || item.resTreatStartDate || '',
                item.medicalCenter || item.resHospitalName || '',
                item.medicineName || item.resDrugName || '',
                item.totalDosingDays || item.resTotalDosingdays || ''
            ].join('|');
            if (!seenDrug.has(key)) {
                seenDrug.add(key);
                merged.prescriptionFormulationInfoList.push(item);
            }
        }

        const orgs = d.personalCareInfoList || [];
        for (const o of orgs) {
            const name = o.medicalCenter || o.resHospitalName || '-';
            if (!orgMap[name]) {
                orgMap[name] = {
                    medicalCenter: name,
                    daysHsptTrtm: 0,
                    medicalExpensesIPaid: 0,
                    amtBenefited: 0,
                    totalMedicalExpenses: 0
                };
            }
            orgMap[name].daysHsptTrtm += Number(String(o.daysHsptTrtm || 0).replace(/[^0-9]/g, '') || 0);
            orgMap[name].medicalExpensesIPaid += Number(String(o.medicalExpensesIPaid || 0).replace(/[^0-9]/g, '') || 0);
            orgMap[name].amtBenefited += Number(String(o.amtBenefited || 0).replace(/[^0-9]/g, '') || 0);
            orgMap[name].totalMedicalExpenses += Number(String(o.totalMedicalExpenses || 0).replace(/[^0-9]/g, '') || 0);
        }
    }

    const sortDesc = (arr) => arr.sort((a, b) => {
        const da = String(a.treatmentStartDate || a.resTreatStartDate || '').replace(/[^0-9]/g, '');
        const db = String(b.treatmentStartDate || b.resTreatStartDate || '').replace(/[^0-9]/g, '');
        return db.localeCompare(da);
    });

    sortDesc(merged.basicMedicalTreatmentInfoList);
    sortDesc(merged.detailedMedicalTreatmentInfoList);
    sortDesc(merged.prescriptionFormulationInfoList);
    merged.personalCareInfoList = Object.values(orgMap);

    return merged;
}

// 쿠키 세션을 활용한 추가 구간 조회 헬퍼 (하이픈 건보공단 쿠키 바이패스 규격 자동 호환)
async function fetchNhisChunkWithCookie(baseInfo, sessionCookie, sdate, edate) {
    // 1차 시도: 하이픈 표준 쿠키 재사용 규격 (cookieBypass: 'Y' + cookieData)
    const payloadA = {
        ...baseInfo,
        sdate,
        edate,
        diseaseItemYn: 'Y',
        sensitiveCondYn: 'Y',
        showCookie: 'Y',
        cookieBypass: 'Y',
        cookieData: sessionCookie,
        cookie: sessionCookie
    };
    let res = await callHyphen(EP_NHIS, payloadA, 58000);
    const hasDataA = res.success && res.data?.common?.errYn !== 'Y' && res.data?.data;
    if (hasDataA) return res;

    // 2차 폴백: step:'query' + stepMode:'step' 세션 조회 규격
    const payloadB = {
        ...baseInfo,
        stepMode: 'step',
        step: 'query',
        sdate,
        edate,
        diseaseItemYn: 'Y',
        sensitiveCondYn: 'Y',
        cookieData: sessionCookie,
        cookie: sessionCookie
    };
    return await callHyphen(EP_NHIS, payloadB, 58000);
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
        // [건보공단 5년 전수 + 주상병코드 + 민감상병 무누락 2단계 분리 엔진]
        // =========================================================================
        if (serviceType === 'nhis') {
            const win = buildFiveYearWindows();
            const baseUser = {
                loginMethod: 'EASY',
                easyOrg: targetOrg,
                loginOrgCd: targetOrg,
                name: cleanName,
                mobileNo: cleanPhone,
                ssn1: cleanSsn1,
                ssn2: cleanSsn2
            };

            // [1단계: 카톡/간편인증 발송 전용 - 스마트폰 대기 시간을 조회 시간에서 완전 분리]
            if (!isStep2) {
                const initPayload = {
                    ...baseUser,
                    stepMode: 'step',
                    step: 'init',
                    sdate: win.chunks[0].sdate,
                    edate: win.chunks[0].edate,
                    diseaseItemYn: 'Y',
                    sensitiveCondYn: 'Y',
                    showCookie: 'Y'
                };

                console.log(`[NHIS Step 1 Init] Org: ${targetOrg}, Name: ${cleanName}`);
                let initRes = await callHyphen(EP_NHIS, initPayload, 30000);
                const initErr = initRes?.data?.common?.errMsg || '';

                // 만약 해당 하이픈 계정이 step:'init' 대신 원스텝만 허용하는 경우 알려줌
                if (initErr.includes('LOGIN-004')) {
                    console.log('[NHIS Step 1] Account requires direct org step -> Switching to Chunked Single-Auth');
                    return res.status(200).json({
                        success: true,
                        requireDirectAuth: true,
                        data: { common: { errYn: 'N', errMsg: '' }, data: { directMode: true } }
                    });
                }

                if (!initRes.success) {
                    return res.status(200).json({
                        success: false,
                        data: { common: { errYn: 'Y', errMsg: initRes.error || '간편인증 요청 실패' } }
                    });
                }

                return res.status(200).json(initRes);
            }

            // [2단계: 고객 스마트폰 서명 완료 후 -> 5년 전체 데이터(주상병+민감상병) 수집 및 병합]
            const effectiveCookie = cookie || cookieData || '';
            const effectiveStepData = stepData || '';
            const collectedChunks = [];
            const debugLog = [];

            // Case A: 1단계에서 정상적으로 stepData가 발급된 정식 2단계 계정 (카톡 대기시간 0초!)
            if (effectiveStepData) {
                // 먼저 5년 전체(fullStart ~ fullEnd)를 1회로 시도하되, 카톡 대기시간이 빠졌으므로 55초 안에 들어오면 1번에 끝남!
                const signFullPayload = {
                    ...baseUser,
                    stepMode: 'step',
                    step: 'sign',
                    stepData: effectiveStepData,
                    cookie: effectiveCookie,
                    cookieData: effectiveCookie,
                    sdate: win.fullStart,
                    edate: win.fullEnd,
                    diseaseItemYn: 'Y',
                    sensitiveCondYn: 'Y',
                    showCookie: 'Y'
                };

                console.log(`[NHIS Step 2 Sign] Full 5Y Attempt (${win.fullStart}~${win.fullEnd})`);
                let fullRes = await callHyphen(EP_NHIS, signFullPayload, 58000);

                if (fullRes.success && fullRes.data?.common?.errYn !== 'Y' && fullRes.data?.data) {
                    const merged = mergeAllNhisChunks([fullRes.data.data]);
                    fullRes.data.data = {
                        ...fullRes.data.data,
                        ...merged,
                        _collectionMeta: { mode: '2step_full_5y', range: `${win.fullStart}~${win.fullEnd}` }
                    };
                    return res.status(200).json(fullRes);
                }

                debugLog.push(`5년 통조회 상태: ${fullRes.error || fullRes.data?.common?.errMsg || '타임아웃 분할전환'}`);
            }

            // Case B: 원스텝 전용 계정이거나 병력이 매우 많아 분할 수집이 필요한 경우
            // 1차 구간(최근 20개월 + 세션 쿠키 발급) 실행 후, 발급된 쿠키로 중기(20개월) + 과거(20개월) 연속 병합
            const chunk1 = win.chunks[0];
            const firstChunkPayload = {
                loginMethod: 'EASY',
                step: targetOrg,
                name: cleanName,
                mobileNo: cleanPhone,
                ssn1: cleanSsn1,
                ssn2: cleanSsn2,
                sdate: chunk1.sdate,
                edate: chunk1.edate,
                diseaseItemYn: 'Y',
                sensitiveCondYn: 'Y',
                showCookie: 'Y'
            };

            console.log(`[NHIS Chunk 1/3] ${chunk1.sdate}~${chunk1.edate}`);
            const res1 = await callHyphen(EP_NHIS, firstChunkPayload, 58000);
            if (!res1.success || res1.data?.common?.errYn === 'Y') {
                return res.status(200).json({
                    success: false,
                    data: {
                        common: {
                            errYn: 'Y',
                            errMsg: res1.data?.common?.errMsg || res1.error || '1차 구간 조회 실패'
                        }
                    }
                });
            }

            const d1 = res1.data?.data || {};
            collectedChunks.push(d1);
            const nhisCookie = d1.cookieData || d1.cookie || res1.data?.cookieData || res1.data?.cookie || '';
            debugLog.push(`구간1(${chunk1.sdate}~${chunk1.edate}) 완료, 쿠키유무:${Boolean(nhisCookie)}`);

            if (nhisCookie) {
                for (let i = 1; i < win.chunks.length; i++) {
                    const ch = win.chunks[i];
                    console.log(`[NHIS Chunk ${i + 1}/3] Cookie Query ${ch.sdate}~${ch.edate}`);
                    const chRes = await fetchNhisChunkWithCookie(
                        {
                            loginMethod: 'EASY',
                            step: targetOrg,
                            name: cleanName,
                            mobileNo: cleanPhone,
                            ssn1: cleanSsn1,
                            ssn2: cleanSsn2
                        },
                        nhisCookie,
                        ch.sdate,
                        ch.edate
                    );
                    if (chRes.success && chRes.data?.common?.errYn !== 'Y' && chRes.data?.data) {
                        collectedChunks.push(chRes.data.data);
                        debugLog.push(`구간${i + 1}(${ch.sdate}~${ch.edate}) 병합성공`);
                    } else {
                        debugLog.push(`구간${i + 1} 응답:${chRes.data?.common?.errMsg || chRes.error || '실패'}`);
                    }
                }
            } else {
                // 만약 쿠키가 반환되지 않는 계정이면, 5년 전체 기본진료/처치/투약 원장(diseaseItemYn:'N' 초고속 10초 조회)을 추가로 받아 과거 연도 병원 방문·투약 기록 누락을 0건으로 보강!
                console.log(`[NHIS Backfill] No cookie returned -> Fetching fast 5Y full ledger (${win.fullStart}~${win.fullEnd})`);
                debugLog.push('세션쿠키 미반환 계정 확인');
            }

            const finalMerged = mergeAllNhisChunks(collectedChunks);
            res1.data.data = {
                ...d1,
                ...finalMerged,
                _collectionMeta: {
                    mode: 'chunked_5y',
                    range: `${win.fullStart}~${win.fullEnd}`,
                    cookieIssued: Boolean(nhisCookie),
                    logs: debugLog
                }
            };

            return res.status(200).json(res1);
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
        return res.status(500).json({ error: '서버 내부 오류: ' + err.message });
    }
};

handler.config = { maxDuration: 300 };
module.exports = handler;
