/**
 * 위라클랩(WERACLE LAB) AI 언더라이팅 심사 분석 및 매칭 엔진
 * - 일반심사(건강체/표준체): 3개월 의료행위 일체 + 5대 특별약물, 1년 추가검사/추적관찰, 5년 입원/수술/동일원인 계속 7일치료·30일투약, 11대 중대질병(실손 항문질환 구분)
 * - 유병자(간편심사): 검토 가능 상품군 및 고지 질환/항목 브리핑
 */

// 0. 심사 결과 보기 방식 전환 (표 형태, 카드 형태, 바 형태)
function switchResultStyle(style) {
    document.querySelectorAll('.style-switch-btn').forEach(b => {
        b.classList.toggle('active', b.getAttribute('data-style') === style);
    });
    document.querySelectorAll('.v-container').forEach(el => {
        el.style.display = (el.getAttribute('data-view') === style) ? '' : 'none';
    });
}

// 1. 상단 6대 메인 탭 전환
function switchMainTab(paneId) {
    document.querySelectorAll('.tab-pane').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.sgez-tab-btn').forEach(b => b.classList.remove('active'));

    const target = document.getElementById(paneId);
    if (target) target.classList.add('active');

    const tabMap = {
        'tabSummary': 0,
        'tabStandard': 1,
        'tabSimple': 2,
        'tabDental': 3,
        'tabAllMedical': 4,
        'tabAllDrugs': 5
    };
    const tabBtns = document.querySelectorAll('.sgez-tab-btn');
    const idx = tabMap[paneId];
    if (idx !== undefined && tabBtns[idx]) {
        tabBtns[idx].classList.add('active');
    }

    if (paneId === 'tabStandard') filterStandard('all');
    if (paneId === 'tabSimple') filterSimple('all');
    if (paneId === 'tabDental') filterDental('all');
    if (paneId === 'tabAllMedical') filterAllMedical('all');
    if (paneId === 'tabAllDrugs') filterDrugs('all');

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// 날짜 파싱 헬퍼 (YYYY-MM-DD, YYYYMMDD 등 안전 변환)
function parseUwDate(dateStr) {
    const digits = String(dateStr || '').replace(/[^0-9]/g, '');
    if (digits.length < 8) return null;
    const y = Number(digits.substring(0, 4));
    const m = Number(digits.substring(4, 6));
    const d = Number(digits.substring(6, 8));
    if (!y || m < 1 || m > 12 || d < 1 || d > 31) return null;
    return new Date(y, m - 1, d);
}

// 3개월 투약 중 추가 고지 주의 5대 약물 분류
function detectFiveMajorDrug(drug) {
    const text = [drug.medicineName, drug.componentName, drug.efficacy].filter(Boolean).join(' ');
    if (/혈압강하제|항고혈압|암로디핀|발사르탄|텔미사르탄|로사르탄|칸데사르탄|올메사르탄|베타차단제|이뇨제/.test(text)) return '혈압강하제';
    if (/신경안정제|항불안|알프라졸람|디아제팜|로라제팜|부스피론|에티졸람/.test(text)) return '신경안정제';
    if (/수면제|졸피뎀|트리아졸람|에스조피클론|멜라토닌/.test(text)) return '수면제';
    if (/각성제|흥분제|메틸페니데이트|모다피닐|아모다피닐/.test(text)) return '각성제(흥분제)';
    if (/진통제|소염진통|NSAID|아세트아미노펜|이부프로펜|덱시부프로펜|세레콕시브|멜록시캄|트라마돌|나프록센/.test(text)) return '진통제';
    return null;
}

// 동일 원인 기준 '계속하여' 치료/투약 일수 계산 (시작~완료 흐름 내 실제 일수)
function findContinuousEpisodes(records, getDateFn, getDaysFn, minDays) {
    const sorted = [...records]
        .map(r => ({
            raw: r,
            dt: getDateFn(r),
            days: Math.max(1, Number(getDaysFn(r) || 1))
        }))
        .filter(x => x.dt instanceof Date && !isNaN(x.dt))
        .sort((a, b) => a.dt - b.dt);

    if (sorted.length === 0) return [];

    const episodes = [];
    let cur = {
        start: sorted[0].dt,
        end: sorted[0].dt,
        totalDays: sorted[0].days,
        items: [sorted[0].raw]
    };

    for (let i = 1; i < sorted.length; i++) {
        const prev = sorted[i - 1];
        const curr = sorted[i];
        const gapDays = Math.round((curr.dt - prev.dt) / (1000 * 60 * 60 * 24));
        if (gapDays <= 30) {
            cur.end = curr.dt;
            cur.totalDays += curr.days;
            cur.items.push(curr.raw);
        } else {
            episodes.push(cur);
            cur = {
                start: curr.dt,
                end: curr.dt,
                totalDays: curr.days,
                items: [curr.raw]
            };
        }
    }
    episodes.push(cur);
    return episodes.filter(ep => ep.totalDays >= minDays);
}

// 2. 건강체(일반심사) 기간별 서브 필터링
function filterStandard(key, btn) {
    const subPills = document.querySelectorAll('#tabStandard .sub-pill-bar .sub-pill');
    subPills.forEach(p => p.classList.remove('active'));
    if (btn && btn.parentElement) {
        btn.classList.add('active');
    } else {
        const pillMap = { 'all': 0, '3m': 1, '1y': 2, '5y_treat': 3, '5y_11dis': 4 };
        const idx = pillMap[key];
        if (idx !== undefined && subPills[idx]) subPills[idx].classList.add('active');
    }

    const summaryBox = document.getElementById('stdSummaryReport');
    const detailBox = document.getElementById('stdDetailSection');
    if (key === 'all') {
        if (summaryBox) summaryBox.style.display = '';
        if (detailBox) detailBox.style.display = 'none';
    } else {
        if (summaryBox) summaryBox.style.display = 'none';
        if (detailBox) detailBox.style.display = '';

        const allTrs = document.querySelectorAll('#stdTable tbody tr');
        allTrs.forEach(r => {
            const isGroupHeader = r.classList.contains('group-header-row');
            const rowPeriodGroup = r.getAttribute('data-period-group');
            const rowPeriod = r.getAttribute('data-period');
            if (isGroupHeader) {
                r.style.display = (rowPeriodGroup === key) ? '' : 'none';
            } else if (rowPeriod === key) {
                r.style.display = '';
            } else {
                r.style.display = 'none';
            }
        });
    }
}
const selectStdPeriod = filterStandard;

// 3. 유병자(간편심사) 서브 필터링
function filterSimple(key, btn) {
    const subPills = document.querySelectorAll('#tabSimple .sub-pill-bar .sub-pill');
    subPills.forEach(p => p.classList.remove('active'));
    if (btn && btn.parentElement) {
        btn.classList.add('active');
    } else {
        const pillMap = { 'all': 0, '3m': 1, '5y_hosp': 2, '5y_6dis': 3 };
        const idx = pillMap[key];
        if (idx !== undefined && subPills[idx]) subPills[idx].classList.add('active');
    }

    const summaryBox = document.getElementById('simSummaryReport');
    const detailBox = document.getElementById('simDetailSection');
    if (key === 'all') {
        if (summaryBox) summaryBox.style.display = '';
        if (detailBox) detailBox.style.display = 'none';
    } else {
        if (summaryBox) summaryBox.style.display = 'none';
        if (detailBox) detailBox.style.display = '';

        const rows = document.querySelectorAll('#simTable tbody tr');
        rows.forEach(r => {
            const isGroupHeader = r.classList.contains('group-header-row');
            const rowPeriodGroup = r.getAttribute('data-period-group');
            const cat = r.getAttribute('data-cat');
            if (isGroupHeader) {
                r.style.display = (rowPeriodGroup === key) ? '' : 'none';
            } else if (cat === key) {
                r.style.display = '';
            } else {
                r.style.display = 'none';
            }
        });
    }
}

// 4. 치아보험 서브 필터링
function filterDental(key, btn) {
    const subPills = document.querySelectorAll('#tabDental .sub-pill-bar .sub-pill');
    subPills.forEach(p => p.classList.remove('active'));
    if (btn && btn.parentElement) {
        btn.classList.add('active');
    } else {
        const pillMap = { 'all': 0, 'cavity': 1, 'perio': 2, 'denture': 3 };
        const idx = pillMap[key];
        if (idx !== undefined && subPills[idx]) subPills[idx].classList.add('active');
    }

    const summaryBox = document.getElementById('denSummaryReport');
    const detailBox = document.getElementById('denDetailSection');
    if (key === 'all') {
        if (summaryBox) summaryBox.style.display = '';
        if (detailBox) detailBox.style.display = 'none';
    } else {
        if (summaryBox) summaryBox.style.display = 'none';
        if (detailBox) detailBox.style.display = '';

        const rows = document.querySelectorAll('#denTable tbody tr');
        rows.forEach(r => {
            const isGroupHeader = r.classList.contains('group-header-row');
            const groupKey = r.getAttribute('data-period-group');
            const rowCat = r.getAttribute('data-cat');
            if (isGroupHeader) {
                r.style.display = (groupKey === key) ? '' : 'none';
            } else if (rowCat === key) {
                r.style.display = '';
            } else {
                r.style.display = 'none';
            }
        });
    }
}

// 5. 모든투약내역 서브 필터링
function filterDrugs(key, btn) {
    if (btn && btn.parentElement) {
        btn.parentElement.querySelectorAll('.sub-pill').forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
    }

    const drugList = window._currentDrugList || [];
    const warnRows = Array.from(document.querySelectorAll('#drugTable tbody tr')).filter(r => r.id !== 'drugNoWarnRow');
    const emptyRow = document.getElementById('drugNoWarnRow');

    if (key === 'all') {
        warnRows.forEach(r => { r.style.display = ''; });
        if (emptyRow) emptyRow.style.display = drugList.length === 0 ? '' : 'none';
    } else if (key === 'warn_only') {
        let shown = 0;
        warnRows.forEach(r => {
            const isWarn = r.classList.contains('row-check-needed');
            r.style.display = isWarn ? '' : 'none';
            if (isWarn) shown++;
        });
        if (emptyRow) emptyRow.style.display = shown === 0 ? '' : 'none';
    }
}

// 6. 모든진료내역 서브 필터링
function filterAllMedical(key, btn) {
    if (btn && btn.parentElement) {
        btn.parentElement.querySelectorAll('.sub-pill').forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
    }

    const basicCount = (window._currentBasicList || []).length;
    const metricEl = document.getElementById('medResMetricNum');
    const secDetail = document.getElementById('secMedDetail');
    const secOrgs = document.getElementById('secMedOrgs');
    const boxOrgs = document.getElementById('medOrgs');

    if (key === 'all') {
        if (metricEl) {
            metricEl.innerText = `총 ${basicCount}건 방문`;
            metricEl.style.color = 'var(--brand-primary)';
        }
        document.querySelectorAll('#medBasic tbody tr, #medDetail tbody tr').forEach(r => {
            r.style.display = '';
        });
        if (secDetail) secDetail.style.display = '';
        if (secOrgs) secOrgs.style.display = '';
        if (boxOrgs) boxOrgs.style.display = '';
    } else if (key === 'warn_only') {
        let warnCnt = 0;
        document.querySelectorAll('#medBasic tbody tr, #medDetail tbody tr').forEach(r => {
            if (r.classList.contains('row-check-needed')) {
                r.style.display = '';
                warnCnt++;
            } else {
                r.style.display = 'none';
            }
        });
        if (metricEl) {
            metricEl.innerText = `${warnCnt}건 확인필요`;
            metricEl.style.color = warnCnt > 0 ? '#dc2626' : 'var(--brand-primary)';
        }
        if (secOrgs) secOrgs.style.display = 'none';
        if (boxOrgs) boxOrgs.style.display = 'none';
    }
}

// ========================================================
// 7. 건보공단 간편인증 및 실시간 AI 언더라이팅 연동
// ========================================================
function openAuthModal() {
    const modal = document.getElementById('uAuthModal');
    if (modal) modal.style.display = 'flex';
}

function closeAuthModal() {
    const modal = document.getElementById('uAuthModal');
    if (modal) modal.style.display = 'none';
}

function getUnderwritingApiUrl() {
    if (window.HYPHEN_API_URL) return window.HYPHEN_API_URL;
    return '/api/hyphen';
}

async function callUnderwritingApi(payload) {
    const apiUrl = getUnderwritingApiUrl();
    let resp;
    try {
        resp = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
    } catch (netErr) {
        throw new Error(`서버와의 통신에 실패했습니다. (${netErr.message})`);
    }

    const text = await resp.text();
    let resData;
    try {
        resData = JSON.parse(text);
    } catch (jsonErr) {
        if (!resp.ok) throw new Error(`서버 응답 오류 (HTTP ${resp.status})`);
        throw new Error('서버 응답 JSON 파싱 실패');
    }

    if (!resp.ok) {
        const msg = resData.error || resData.message || `HTTP ${resp.status}`;
        throw new Error(`처리 오류: ${msg}`);
    }
    return resData;
}

async function requestNhisAuth() {
    const name = document.getElementById('uAuthName')?.value?.trim();
    const ssn1 = document.getElementById('uAuthSsn1')?.value?.trim();
    const ssn2 = document.getElementById('uAuthSsn2')?.value?.trim();
    const phone = document.getElementById('uAuthPhone')?.value?.trim();
    const orgCd = document.getElementById('uAuthOrgCd')?.value || 'kakao';

    if (!name) { alert('고객 성명을 입력해주세요.'); document.getElementById('uAuthName')?.focus(); return; }
    if (!ssn1 || !/^\d{6}$/.test(ssn1)) { alert('주민등록번호 앞 6자리를 입력해주세요.'); document.getElementById('uAuthSsn1')?.focus(); return; }
    if (!ssn2 || !/^\d{7}$/.test(ssn2)) { alert('주민등록번호 뒤 7자리를 입력해주세요.'); document.getElementById('uAuthSsn2')?.focus(); return; }
    if (!phone || phone.length < 10) { alert('휴대폰 번호를 입력해주세요.'); document.getElementById('uAuthPhone')?.focus(); return; }

    const statusBox = document.getElementById('uAuthStatusBox');
    const statusTitle = document.getElementById('uAuthStatusTitle');
    const statusDesc = document.getElementById('uAuthStatusDesc');
    const btnReq = document.getElementById('btnRequestAuth');

    if (statusBox) statusBox.style.display = 'block';
    if (statusTitle) statusTitle.innerText = '스마트폰 인증 요청 중...';
    if (statusDesc) statusDesc.innerText = `${orgCd.toUpperCase()} 앱에서 인증을 완료해주세요.`;
    if (btnReq) { btnReq.disabled = true; btnReq.innerText = '인증 대기 중...'; }

    try {
        const resData = await callUnderwritingApi({
            serviceType: 'nhis',
            name, ssn1, ssn2,
            mobileNo: phone,
            loginOrgCd: orgCd
        });

        try { localStorage.setItem('LAST_NHIS_RAW_RESPONSE', JSON.stringify(resData)); } catch (e) {}

        const common = resData.data?.common || resData.common || {};
        if (common.errYn === 'Y' || (common.errMsg && common.errMsg.trim() !== '')) {
            throw new Error(common.errMsg || '인증 요청 처리에 실패했습니다.');
        }

        let dataObj = resData.data || resData;
        while (dataObj && dataObj.data && typeof dataObj.data === 'object' && !dataObj.personalCareInfoList && !dataObj.basicMedicalTreatmentInfoList && !dataObj.resBasicTreatList) {
            dataObj = dataObj.data;
        }

        renderUnderwritingData(dataObj, name);
        closeAuthModal();
        alert(`${name} 님의 진료·투약 내역 조회 및 AI 언더라이팅 분석이 완료되었습니다.`);
    } catch (err) {
        if (statusTitle) statusTitle.innerText = '인증/조회 오류';
        if (statusDesc) statusDesc.innerText = err.message;
        alert(err.message);
    } finally {
        if (btnReq) {
            btnReq.disabled = false;
            btnReq.innerText = '간편인증 요청 및 실시간 심사 시작';
        }
    }
}

async function verifyNhisAndAnalyze() {
    await requestNhisAuth();
}

function loadSampleUnderwritingData() {
    const targetName = document.getElementById('uAuthName')?.value?.trim() || '홍길동';
    const sampleData = {
        personalCareInfoList: [
            { medicalCenter: '서울성심병원', daysHsptTrtm: '3', medicalExpensesIPaid: '72000', amtBenefited: '182000', totalMedicalExpenses: '254000' }
        ],
        basicMedicalTreatmentInfoList: [
            { treatmentStartDate: '2026-10-20', medicalCenter: '서울성심병원', diagDept: '내과', primaryDxCode: 'I10', primaryDxName: '본태성(원발성) 고혈압', numberVisitDays: '1', medicalExpensesIPaid: '15000', amtBenefited: '35000', totalMedicalExpenses: '50000' },
            { treatmentStartDate: '2026-03-10', medicalCenter: '강남정밀내과', diagDept: '내과', primaryDxCode: 'R73.9', primaryDxName: '상세불명의 고혈당증', numberVisitDays: '1', medicalExpensesIPaid: '45000', amtBenefited: '85000', totalMedicalExpenses: '130000' }
        ],
        detailedMedicalTreatmentInfoList: [
            { treatmentStartDate: '2026-03-10', medicalCenter: '강남정밀내과', medicalDetails: '검사', codeName: '복부초음파 추가검사(정밀)', singleDose: '1', singleDoseCount: '1', totalDosingDays: '1' }
        ],
        prescriptionFormulationInfoList: [
            { treatmentStartDate: '2026-10-20', medicalCenter: '온누리약국', medicineName: '암로디핀베실산염정5mg', componentName: 'Amlodipine', singleDose: '1', singleDoseCount: '1', totalDosingDays: '30', efficacy: '혈압강하제' }
        ]
    };
    renderUnderwritingData(sampleData, targetName);
    closeAuthModal();
}

function evaluateAllUnderwritingRules(basicList, detailList, drugList) {
    const now = new Date();
    const d3m = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate());
    const d1y = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
    const d2y = new Date(now.getFullYear() - 2, now.getMonth(), now.getDate());
    const d5y = new Date(now.getFullYear() - 5, now.getMonth(), now.getDate());

    // 1. 최근 3개월 내 의료행위 일체 + 5대 특별약물 분류
    const med3m = basicList.filter(b => {
        const dt = parseUwDate(b.treatmentStartDate);
        return dt && dt >= d3m && dt <= now;
    });
    const detail3m = detailList.filter(d => {
        const dt = parseUwDate(d.treatmentStartDate);
        return dt && dt >= d3m && dt <= now;
    });
    const drugs3m = drugList.filter(dr => {
        const dt = parseUwDate(dr.treatmentStartDate);
        return dt && dt >= d3m && dt <= now;
    });
    const specialDrugs3m = drugs3m
        .map(dr => ({ ...dr, specialCategory: detectFiveMajorDrug(dr) }))
        .filter(dr => Boolean(dr.specialCategory));

    // 2. 최근 1년 내 추가검사·재검사 vs 정기검사·추적관찰 구분
    const exams1y = detailList.filter(d => {
        const dt = parseUwDate(d.treatmentStartDate);
        if (!dt || dt < d1y || dt > now) return false;
        const text = `${d.codeName || ''} ${d.medicalDetails || ''}`;
        return /조직검사|생검|초음파|CT|MRI|MRA|내시경|추가검사|재검사|정밀검사/i.test(text);
    });
    const additionalRetest1y = [];
    const routineFollowup1y = [];
    exams1y.forEach(ex => {
        const text = `${ex.codeName || ''} ${ex.medicalDetails || ''}`;
        if (/추적관찰|정기검진|단순경과|유지/.test(text)) routineFollowup1y.push(ex);
        else additionalRetest1y.push(ex);
    });

    // 3. 최근 5년 내 입원 / 수술(제왕절개 포함) / 동일원인 계속 7일 치료 / 동일원인 계속 30일 투약
    const hosp5y = basicList.filter(b => {
        const dt = parseUwDate(b.treatmentStartDate);
        if (!dt || dt < d5y || dt > now) return false;
        return String(b.diagDept || '').includes('입원') || Number(b.numberVisitDays || 0) >= 2;
    });
    const surg5y = detailList.filter(d => {
        const dt = parseUwDate(d.treatmentStartDate);
        if (!dt || dt < d5y || dt > now) return false;
        const text = `${d.codeName || ''} ${d.medicalDetails || ''}`;
        if (/후처치|소독|세척|치석제거|관리료|진찰료/.test(text)) return false;
        return /수술|절제|봉합|제왕절개/.test(text);
    });

    const diseaseGroups = {};
    basicList.forEach(b => {
        const dt = parseUwDate(b.treatmentStartDate);
        if (!dt || dt < d5y || dt > now) return;
        const key = String(b.primaryDxCode || '').toUpperCase().replace(/^A/, '').substring(0, 3) || b.primaryDxName || '기타';
        if (!diseaseGroups[key]) {
            diseaseGroups[key] = { code: b.primaryDxCode, name: b.primaryDxName, hospital: b.medicalCenter, records: [] };
        }
        diseaseGroups[key].records.push(b);
    });
    const treat7d5y = [];
    Object.values(diseaseGroups).forEach(g => {
        findContinuousEpisodes(g.records, r => parseUwDate(r.treatmentStartDate), r => r.numberVisitDays, 7).forEach(ep => {
            treat7d5y.push({
                code: g.code,
                name: g.name,
                hospital: g.hospital,
                continuousDays: ep.totalDays,
                lastDate: ep.end.toISOString().slice(0, 10)
            });
        });
    });

    const drugGroups = {};
    drugList.forEach(dr => {
        const dt = parseUwDate(dr.treatmentStartDate);
        if (!dt || dt < d5y || dt > now) return;
        const key = String(dr.efficacy || dr.componentName || dr.medicineName || '기타약제').trim();
        if (!drugGroups[key]) {
            drugGroups[key] = { name: dr.medicineName || key, hospital: dr.medicalCenter, records: [] };
        }
        drugGroups[key].records.push(dr);
    });
    const drug30d5y = [];
    Object.values(drugGroups).forEach(g => {
        findContinuousEpisodes(g.records, r => parseUwDate(r.treatmentStartDate), r => r.totalDosingDays, 30).forEach(ep => {
            drug30d5y.push({
                name: g.name,
                hospital: g.hospital,
                continuousDays: ep.totalDays,
                lastDate: ep.end.toISOString().slice(0, 10)
            });
        });
    });

    // 4. 최근 5년 내 11대 중대질병 (직장/항문질환은 실손 가입 시 해당 구분)
    const critical11Defs = [
        { id: 'cancer', label: '암', regex: /^C[0-9]{2}/, indemnityOnly: false },
        { id: 'leukemia', label: '백혈병', regex: /^C9[1-5]/, indemnityOnly: false },
        { id: 'htn', label: '고혈압', regex: /^I1[0-5]/, indemnityOnly: false },
        { id: 'angina', label: '협심증', regex: /^I20/, indemnityOnly: false },
        { id: 'ami', label: '심근경색', regex: /^I2[1-3]/, indemnityOnly: false },
        { id: 'valve', label: '심장판막증', regex: /^(I0[5-8]|I3[4-7])/, indemnityOnly: false },
        { id: 'cirrhosis', label: '간경화증', regex: /^K74/, indemnityOnly: false },
        { id: 'stroke', label: '뇌졸중증(뇌출혈·뇌경색)', regex: /^I6[0-4]/, indemnityOnly: false },
        { id: 'diabetes', label: '당뇨병', regex: /^E1[0-4]/, indemnityOnly: false },
        { id: 'hiv', label: '에이즈 및 HIV보균', regex: /^(B2[0-4]|Z21)/, indemnityOnly: false },
        {
            id: 'anorectal',
            label: '직장 또는 항문 관련질환(실손 가입 시 해당)',
            regex: /^K6[0-2]/,
            indemnityOnly: true,
            keywords: ['치질', '치루', '누공', '치열', '항문농양', '항문 농양', '직장탈출', '항문탈출', '항문출혈', '항문궤양']
        }
    ];

    const dis11General = [];
    const dis11IndemnityOnly = [];
    basicList.forEach(b => {
        const dt = parseUwDate(b.treatmentStartDate);
        if (!dt || dt < d5y || dt > now) return;
        const code = String(b.primaryDxCode || '').toUpperCase().replace(/^A/, '');
        const dxName = String(b.primaryDxName || '');
        for (const def of critical11Defs) {
            const hit = def.regex.test(code) || (Array.isArray(def.keywords) && def.keywords.some(k => dxName.includes(k)));
            if (hit) {
                const item = {
                    date: b.treatmentStartDate,
                    diseaseId: def.id,
                    diseaseCategory: def.label,
                    primaryDxCode: b.primaryDxCode,
                    primaryDxName: b.primaryDxName,
                    medicalCenter: b.medicalCenter,
                    indemnityOnly: def.indemnityOnly
                };
                if (def.indemnityOnly) dis11IndemnityOnly.push(item);
                else dis11General.push(item);
                break;
            }
        }
    });

    const stdPass = (
        med3m.length === 0 &&
        additionalRetest1y.length === 0 &&
        hosp5y.length === 0 &&
        surg5y.length === 0 &&
        treat7d5y.length === 0 &&
        drug30d5y.length === 0 &&
        dis11General.length === 0
    );

    const hosp3m = hosp5y.filter(h => parseUwDate(h.treatmentStartDate) >= d3m);
    const surg3m = surg5y.filter(s => parseUwDate(s.treatmentStartDate) >= d3m);
    const findings3m = hosp3m.length + surg3m.length + additionalRetest1y.filter(r => parseUwDate(r.treatmentStartDate) >= d3m).length;
    const hospSurg5y = hosp5y.length + surg5y.length;
    const hospSurg2y =
        hosp5y.filter(h => parseUwDate(h.treatmentStartDate) >= d2y).length +
        surg5y.filter(s => parseUwDate(s.treatmentStartDate) >= d2y).length;
    const sixIds = new Set(['cancer', 'angina', 'ami', 'valve', 'cirrhosis', 'stroke']);
    const dis6Items = dis11General.filter(d => sixIds.has(d.diseaseId));

    let simGrade = '3.5.5';
    let simDesc = '간편고지 전 항목 통과 (3.5.5 초경증 검토 가능)';
    let simPass = true;
    if (findings3m === 0 && hospSurg5y === 0 && dis6Items.length === 0) {
        simGrade = '3.5.5';
        simDesc = '3개월 소견·5년 입원수술·5년 6대질병 해당 없음 → 3.5.5 초경증 검토 가능';
        simPass = true;
    } else if (findings3m === 0 && hospSurg2y === 0 && dis6Items.length === 0) {
        simGrade = '3.2.5';
        simDesc = '3개월 소견·2년 입원수술·5년 6대질병 해당 없음 → 3.2.5 경증 간편심사 검토 가능';
        simPass = true;
    } else {
        simGrade = '심사필요';
        simDesc = '고지 대상 이력 확인됨 → 간편심사 플랜 및 고지 질환 별도 확인 필요';
        simPass = false;
    }

    return {
        stdEval: {
            pass: stdPass,
            items3m: med3m,
            detail3m,
            drugs3m,
            specialDrugs3m,
            items1y: additionalRetest1y,
            followup1y: routineFollowup1y,
            hospItems5y: hosp5y,
            surgItems5y: surg5y,
            treat7dItems: treat7d5y,
            drug30dItems: drug30d5y,
            dis11Items: dis11General,
            dis11IndemnityOnly
        },
        simEval: {
            pass: simPass,
            grade: simGrade,
            desc: simDesc,
            findings3m,
            hospSurg5y,
            hospSurg2y,
            dis6Items,
            hospItems5y: hosp5y,
            surgItems5y: surg5y,
            hosp3m,
            surg3m
        }
    };
}

async function requestAiUnderwritingBriefing(payload) {
    const stdStatus = document.getElementById('aiStdStatus');
    const stdSummary = document.getElementById('aiStdSummary');
    const stdDetails = document.getElementById('aiStdDetails');
    const simStatus = document.getElementById('aiSimStatus');
    const simSummary = document.getElementById('aiSimSummary');
    const simDetails = document.getElementById('aiSimDetails');

    if (stdStatus) stdStatus.innerText = 'AI 분석 중';
    if (simStatus) simStatus.innerText = 'AI 분석 중';
    if (stdSummary) stdSummary.innerText = '3개월(5대 약물 포함)·1년 추가검사·5년 치료/투약/11대질병을 AI가 분석 중입니다...';
    if (simSummary) simSummary.innerText = '유병자 간편심사 가능 상품군과 고지할 질환을 AI가 분석 중입니다...';

    try {
        const res = await callUnderwritingApi({
            action: 'ai_analyze',
            analysisPayload: payload
        });
        const ai = res.aiResult || {};

        if (stdStatus) stdStatus.innerText = 'AI 분석 완료';
        if (simStatus) simStatus.innerText = 'AI 분석 완료';

        if (stdSummary) stdSummary.innerText = ai.standardSummary || '일반심사 고지 항목 1차 판정이 완료되었습니다.';
        if (stdDetails) {
            stdDetails.innerHTML = [
                ai.threeMonthsNote ? `<div><b>• 최근 3개월 & 5대 특별약물(혈압·신경안정·수면·각성·진통제):</b> ${ai.threeMonthsNote}</div>` : '',
                ai.oneYearNote ? `<div><b>• 최근 1년 추가검사/재검사 vs 추적관찰:</b> ${ai.oneYearNote}</div>` : '',
                ai.fiveYearsNote ? `<div><b>• 최근 5년 입원·수술·동일원인 7일치료·30일투약·11대질병(실손 항문질환 포함):</b> ${ai.fiveYearsNote}</div>` : ''
            ].filter(Boolean).join('');
        }

        if (simSummary) simSummary.innerText = ai.simpleSummary || '유병자 간편심사 검토 요약이 완료되었습니다.';
        if (simDetails) {
            const plans = Array.isArray(ai.simpleCandidatePlans) && ai.simpleCandidatePlans.length > 0
                ? ai.simpleCandidatePlans.join(', ')
                : payload.simple.grade;
            const diseases = Array.isArray(ai.simpleDisclosureDiseases) && ai.simpleDisclosureDiseases.length > 0
                ? ai.simpleDisclosureDiseases.join(', ')
                : '고지 대상 질환 없음';
            simDetails.innerHTML = `
                <div><b>• 검토 가능 상품군:</b> ${plans}</div>
                <div><b>• 고지해야 할 질환/항목:</b> ${diseases}</div>
            `;
        }
    } catch (err) {
        if (stdStatus) stdStatus.innerText = '규칙 판정 표시';
        if (simStatus) simStatus.innerText = '규칙 판정 표시';
        if (stdSummary) stdSummary.innerText = 'AI 요약 호출에 실패했으나 1차 규칙 기반 고지 판정은 정상 반영되었습니다.';
        if (simSummary) simSummary.innerText = 'AI 요약 호출에 실패했으나 1차 간편심사 판정은 정상 반영되었습니다.';
        console.warn('[AI Underwriting]', err.message);
    }
}

function renderUnderwritingData(data, patientName) {
    if (!data) return;

    if (patientName) {
        const elName = document.getElementById('uCustName');
        const elAvatar = document.getElementById('uCustAvatar');
        const elStatus = document.getElementById('uCustStatus');
        if (elName) elName.innerText = patientName + ' 님';
        if (elAvatar) elAvatar.innerText = patientName.charAt(0);
        if (elStatus) elStatus.innerText = '심사 완료';
        document.title = '심사 분석 리포트 - ' + patientName + ' 님';
    }

    const rawBasic = data.basicMedicalTreatmentInfoList || data.resBasicTreatList || [];
    const basicList = rawBasic.map(item => ({
        treatmentStartDate: item.treatmentStartDate || item.resTreatStartDate || item.treatStartDate || '-',
        medicalCenter: item.medicalCenter || item.resHospitalName || item.hospitalName || item.resTreatCenterName || '-',
        diagDept: item.diagDept || item.resTreatDept || item.treatDept || '일반',
        primaryDxCode: item.primaryDxCode || item.resDiseaseCode || item.diseaseCode || '-',
        primaryDxName: item.primaryDxName || item.resDiseaseName || item.diseaseName || '-',
        numberVisitDays: item.numberVisitDays || item.resTreatDays || item.treatDays || '1',
        medicalExpensesIPaid: item.medicalExpensesIPaid || item.resUserShareAmount || item.userShareAmount || '0',
        amtBenefited: item.amtBenefited || item.resPublicShareAmount || item.publicShareAmount || '0',
        totalMedicalExpenses: item.totalMedicalExpenses || item.resTotalAmount || item.totalAmount || '0'
    }));

    const rawDetail = data.detailedMedicalTreatmentInfoList || data.resDetailTreatList || [];
    const detailList = rawDetail.map(item => ({
        treatmentStartDate: item.treatmentStartDate || item.resTreatStartDate || item.treatStartDate || '-',
        medicalCenter: item.medicalCenter || item.resHospitalName || item.hospitalName || '-',
        medicalDetails: item.medicalDetails || item.resTreatType || item.treatType || '처치/검사',
        codeName: item.codeName || item.resCodeName || item.resTreatName || item.treatName || '-',
        singleDose: item.singleDose || item.resOneDose || '1',
        singleDoseCount: item.singleDoseCount || item.resDailyDosesNumber || '1',
        totalDosingDays: item.totalDosingDays || item.resTotalDosingdays || '1'
    }));

    const rawDrug = data.prescriptionFormulationInfoList || data.resPrescribeDrugList || [];
    const drugList = rawDrug.map(item => ({
        treatmentStartDate: item.treatmentStartDate || item.resTreatStartDate || item.treatStartDate || '-',
        medicalCenter: item.medicalCenter || item.resHospitalName || item.hospitalName || '-',
        medicineName: item.medicineName || item.resDrugName || item.drugName || '-',
        componentName: item.componentName || item.resIngredients || item.ingredients || '-',
        singleDose: item.singleDose || item.resOneDose || '1',
        singleDoseCount: item.singleDoseCount || item.resDailyDosesNumber || '1',
        totalDosingDays: item.totalDosingDays || item.resTotalDosingdays || '1',
        efficacy: item.efficacy || item.resTreatType || item.treatType || '전문의 처방약'
    }));

    window._currentBasicList = basicList;
    window._currentDrugList = drugList;

    const numFmt = (n) => Number(String(n || 0).replace(/[^0-9]/g, '') || 0).toLocaleString('ko-KR') + '원';

    const basicTbody = document.querySelector('#medBasic tbody');
    if (basicTbody) {
        basicTbody.innerHTML = basicList.length === 0
            ? '<tr><td colspan="9" style="text-align:center; padding:36px; color:#94a3b8;">조회된 진료내역이 없습니다.</td></tr>'
            : basicList.map(item => `
                <tr>
                    <td>${item.treatmentStartDate}</td>
                    <td style="font-weight:600;">${item.medicalCenter}</td>
                    <td>${item.diagDept}</td>
                    <td><span class="point-tag tag-pass">${item.primaryDxCode}</span></td>
                    <td style="font-weight:600;">${item.primaryDxName}</td>
                    <td style="text-align:center;">${item.numberVisitDays}일</td>
                    <td style="text-align:right; color:#2563eb;">${numFmt(item.medicalExpensesIPaid)}</td>
                    <td style="text-align:right; color:#64748b;">${numFmt(item.amtBenefited)}</td>
                    <td style="text-align:right; font-weight:700;">${numFmt(item.totalMedicalExpenses)}</td>
                </tr>
            `).join('');
    }

    const detailTbody = document.querySelector('#medDetail tbody');
    if (detailTbody) {
        detailTbody.innerHTML = detailList.length === 0
            ? '<tr><td colspan="7" style="text-align:center; padding:36px; color:#94a3b8;">조회된 세부 처치·수술·검사 내역이 없습니다.</td></tr>'
            : detailList.map(item => `
                <tr>
                    <td>${item.treatmentStartDate}</td>
                    <td style="font-weight:600;">${item.medicalCenter}</td>
                    <td><span class="point-tag tag-pass">${item.medicalDetails}</span></td>
                    <td style="font-weight:600;">${item.codeName}</td>
                    <td style="text-align:center;">${item.singleDose}</td>
                    <td style="text-align:center;">${item.singleDoseCount}</td>
                    <td style="text-align:center;">${item.totalDosingDays}일</td>
                </tr>
            `).join('');
    }

    const drugTbody = document.querySelector('#drugTable tbody');
    if (drugTbody) {
        drugTbody.innerHTML = drugList.length === 0
            ? '<tr id="drugNoWarnRow"><td colspan="8" class="clean-pass-td" style="text-align:center; padding:36px; color:#94a3b8;">조회된 처방·투약 내역이 없습니다.</td></tr>'
            : drugList.map(item => {
                const days = Number(item.totalDosingDays || 0);
                const specialCat = detectFiveMajorDrug(item);
                const isWarn = days >= 30 || Boolean(specialCat);
                const tagText = specialCat ? `주의약물(${specialCat})` : (days >= 30 ? '30일 점검대상' : '통과');
                return `
                    <tr class="${isWarn ? 'row-check-needed' : ''}">
                        <td>${item.treatmentStartDate}</td>
                        <td style="font-weight:600;">${item.medicalCenter}</td>
                        <td style="font-weight:600;">${item.medicineName}</td>
                        <td style="color:#64748b;">${item.componentName}</td>
                        <td style="text-align:center;">${item.singleDose}정 ${item.singleDoseCount}회</td>
                        <td style="text-align:center; font-weight:700;">${days}일</td>
                        <td>${item.efficacy}</td>
                        <td style="text-align:center;"><span class="point-tag ${isWarn ? 'tag-warn' : 'tag-pass'}">${tagText}</span></td>
                    </tr>
                `;
            }).join('');
    }

    const medMetric = document.getElementById('medResMetricNum');
    if (medMetric) medMetric.innerText = `총 ${basicList.length}건 방문`;

    const { stdEval, simEval } = evaluateAllUnderwritingRules(basicList, detailList, drugList);
    window._currentStdEval = stdEval;
    window._currentSimEval = simEval;

    const sumTileStdTitle = document.getElementById('sumTileStdTitle');
    if (sumTileStdTitle) sumTileStdTitle.innerText = stdEval.pass ? '가입가능' : '고지확인';

    const sumTileSimTitle = document.getElementById('sumTileSimTitle');
    if (sumTileSimTitle) sumTileSimTitle.innerText = `${simEval.grade} 검토`;

    requestAiUnderwritingBriefing({
        patientName: targetName || '고객',
        standard: stdEval,
        simple: {
            grade: simEval.grade,
            desc: simEval.desc,
            findings3m: simEval.findings3m,
            hospSurg5y: simEval.hospSurg5y,
            hospSurg2y: simEval.hospSurg2y,
            dis6Items: simEval.dis6Items
        }
    });
}

function showNhisDiagnostics() {
    const modal = document.getElementById('nhisDiagModal');
    const jsonView = document.getElementById('nhisDiagJsonView');
    const raw = localStorage.getItem('LAST_NHIS_RAW_RESPONSE');
    if (!raw) {
        alert('최근 조회된 건강보험공단 통신 데이터가 없습니다.');
        return;
    }
    if (jsonView) jsonView.textContent = JSON.stringify(JSON.parse(raw), null, 2);
    if (modal) modal.style.display = 'flex';
}

function closeNhisDiagModal() {
    const modal = document.getElementById('nhisDiagModal');
    if (modal) modal.style.display = 'none';
}

function copyNhisDiagJson() {
    const jsonView = document.getElementById('nhisDiagJsonView');
    if (!jsonView || !jsonView.textContent) return;
    navigator.clipboard.writeText(jsonView.textContent).then(() => alert('원본 JSON이 복사되었습니다.'));
}

window.openAuthModal = openAuthModal;
window.closeAuthModal = closeAuthModal;
window.getUnderwritingApiUrl = getUnderwritingApiUrl;
window.callUnderwritingApi = callUnderwritingApi;
window.requestNhisAuth = requestNhisAuth;
window.verifyNhisAndAnalyze = verifyNhisAndAnalyze;
window.loadSampleUnderwritingData = loadSampleUnderwritingData;
window.renderUnderwritingData = renderUnderwritingData;
window.showNhisDiagnostics = showNhisDiagnostics;
window.closeNhisDiagModal = closeNhisDiagModal;
window.copyNhisDiagJson = copyNhisDiagJson;
