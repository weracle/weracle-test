/**
 * 위라클랩(WERACLE LAB) AI 언더라이팅 심사 분석 및 매칭 엔진 (완성본)
 * - 일반심사(건강체/표준체): 3개월 의료행위 일체 + 5대 특별약물 강조, 1년 추가검사 vs 추적관찰 구분,
 *   5년 입원/수술(제왕절개 포함)/동일원인 계속 7일치료·30일투약, 11대 중대질병(실손 항문질환 구분)
 * - 유병자(간편심사): 3.5.5 / 3.2.5 등 가능 상품군 검토 및 고지 질환 안내
 * - 치아보험: 틀니, 1년 충치, 5년 치주수술·발치 점검
 * - 하이픈 건보공단 1단계(인증요청) ↔ 2단계(인증완료 후 조회) 분리로 HTTP 504 타임아웃 차단
 */

let nhisStepSession = null;

// 위라클 대시보드 커스텀 모달 연동 알림 헬퍼
function notifyUser(message, alertType = 'info') {
    try {
        if (window.parent && window.parent !== window) {
            window.parent.postMessage({ type: 'SHOW_ALERT', message: String(message), alertType }, '*');
            return;
        }
    } catch (e) {}
    alert(message);
}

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

// 날짜 파싱 헬퍼 (YYYY-MM-DD, YYYYMMDD 안전 변환)
function parseUwDate(dateStr) {
    const digits = String(dateStr || '').replace(/[^0-9]/g, '');
    if (digits.length < 8) return null;
    const y = Number(digits.substring(0, 4));
    const m = Number(digits.substring(4, 6));
    const d = Number(digits.substring(6, 8));
    if (!y || m < 1 || m > 12 || d < 1 || d > 31) return null;
    return new Date(y, m - 1, d);
}

// 3개월 투약 중 추가 고지 대상 5대 특별약물 판별
function detectFiveMajorDrug(drug) {
    const text = [drug.medicineName, drug.componentName, drug.efficacy].filter(Boolean).join(' ');
    if (/혈압강하제|항고혈압|혈압약|암로디핀|발사르탄|텔미사르탄|로사르탄|칸데사르탄|올메사르탄|피마사르탄|네비볼롤|카르베딜롤|아테놀롤|니페디핀|딜티아젬/.test(text)) return '혈압강하제';
    if (/신경안정제|항불안|알프라졸람|디아제팜|로라제팜|클로나제팜|부스피론|에티졸람|토피소팜/.test(text)) return '신경안정제';
    if (/수면제|수면유도|졸피뎀|트리아졸람|에스조피클론|독세핀|쿠에티아핀|멜라토닌/.test(text)) return '수면제';
    if (/각성제|흥분제|메틸페니데이트|모다피닐|아모다피닐|아토목세틴|암페타민/.test(text)) return '각성제(흥분제)';
    if (/진통제|해열진통|소염진통|NSAID|아세트아미노펜|이부프로펜|덱시부프로펜|록소프로펜|나프록센|세레콕시브|멜록시캄|아세클로페낙|트라마돌|펠루비프로펜/i.test(text)) return '진통제';
    return null;
}

// 치과 진료/처치 판별 (일반 인보험 고지와 분리하여 치아보험 탭에서 전담 심사)
function isDentalItem(item) {
    const dept = String(item.diagDept || '').toUpperCase();
    const center = String(item.medicalCenter || '').toUpperCase();
    const code = String(item.primaryDxCode || '').toUpperCase().replace(/^A/, '');
    const name = String(item.codeName || item.primaryDxName || item.medicineName || '').toUpperCase();
    const detail = String(item.medicalDetails || '').toUpperCase();

    if (dept.includes('치과') || center.includes('치과')) return true;
    if (/^K0[0-8]/.test(code)) return true;
    const kws = ['치아', '치주', '치은', '발치', '근관', '신경치료', '레진', '인레이', '크라운', '임플란트', '치석제거', '스케일링', '발수', '우식', '틀니', '의치', '치조'];
    return kws.some(kw => name.includes(kw) || detail.includes(kw));
}

// 동일 원인 기준 '계속하여' 치료/투약 일수 계산 (치료 흐름 간격 30일 이내 연속 묶음)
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

function formatLocalDate(dt) {
    if (!(dt instanceof Date) || isNaN(dt)) return '-';
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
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
        if (detailBox) detailBox.style.display = '';
        document.querySelectorAll('#stdTable tbody tr').forEach(r => { r.style.display = ''; });
    } else {
        if (summaryBox) summaryBox.style.display = 'none';
        if (detailBox) detailBox.style.display = '';

        document.querySelectorAll('#stdTable tbody tr').forEach(r => {
            const isGroupHeader = r.classList.contains('group-header-row');
            const rowPeriodGroup = r.getAttribute('data-period-group');
            const rowPeriod = r.getAttribute('data-period');
            if (isGroupHeader) {
                r.style.display = (rowPeriodGroup === key) ? '' : 'none';
            } else {
                r.style.display = (rowPeriod === key) ? '' : 'none';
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
        if (detailBox) detailBox.style.display = '';
        document.querySelectorAll('#simTable tbody tr').forEach(r => { r.style.display = ''; });
    } else {
        if (summaryBox) summaryBox.style.display = 'none';
        if (detailBox) detailBox.style.display = '';

        document.querySelectorAll('#simTable tbody tr').forEach(r => {
            const isGroupHeader = r.classList.contains('group-header-row');
            const rowPeriodGroup = r.getAttribute('data-period-group');
            const cat = r.getAttribute('data-cat');
            if (isGroupHeader) {
                r.style.display = (rowPeriodGroup === key) ? '' : 'none';
            } else {
                r.style.display = (cat === key) ? '' : 'none';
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
        if (detailBox) detailBox.style.display = '';
        document.querySelectorAll('#denTable tbody tr').forEach(r => { r.style.display = ''; });
    } else {
        if (summaryBox) summaryBox.style.display = 'none';
        if (detailBox) detailBox.style.display = '';

        document.querySelectorAll('#denTable tbody tr').forEach(r => {
            const isGroupHeader = r.classList.contains('group-header-row');
            const groupKey = r.getAttribute('data-period-group');
            const rowCat = r.getAttribute('data-cat');
            if (isGroupHeader) {
                r.style.display = (groupKey === key) ? '' : 'none';
            } else {
                r.style.display = (rowCat === key) ? '' : 'none';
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
    const dataRows = Array.from(document.querySelectorAll('#drugTable tbody tr')).filter(r => r.id !== 'drugNoWarnRow');
    const emptyRow = document.getElementById('drugNoWarnRow');

    if (key === 'all') {
        dataRows.forEach(r => { r.style.display = ''; });
        if (emptyRow) emptyRow.style.display = drugList.length === 0 ? '' : 'none';
    } else if (key === 'warn_only') {
        let shown = 0;
        dataRows.forEach(r => {
            const isWarn = r.classList.contains('row-check-needed');
            r.style.display = isWarn ? '' : 'none';
            if (isWarn) shown++;
        });
        if (emptyRow) {
            emptyRow.style.display = shown === 0 ? '' : 'none';
            const td = emptyRow.querySelector('td');
            if (td) td.innerText = '5대 특별주의약물 또는 30일 이상 고지 대상 투약 내역이 없습니다.';
        }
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
// 7. 건보공단 간편인증 (1단계 요청 ↔ 2단계 인증완료 조회) 및 API 통신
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
        throw new Error('서버 응답 데이터를 파싱할 수 없습니다.');
    }

    if (!resp.ok) {
        const msg = resData.error || resData.message || `HTTP ${resp.status}`;
        throw new Error(`처리 오류: ${msg}`);
    }
    return resData;
}

// [1단계] 스마트폰 간편인증 발송 요청
async function requestNhisAuth() {
    const name = document.getElementById('uAuthName')?.value?.trim();
    const ssn1 = document.getElementById('uAuthSsn1')?.value?.trim();
    const ssn2 = document.getElementById('uAuthSsn2')?.value?.trim();
    const phone = document.getElementById('uAuthPhone')?.value?.trim().replace(/[^0-9]/g, '');
    const orgCd = document.getElementById('uAuthOrgCd')?.value || 'kakao';

    if (!name) { notifyUser('고객 성명을 입력해주세요.', 'warning'); document.getElementById('uAuthName')?.focus(); return; }
    if (!ssn1 || !/^\d{6}$/.test(ssn1)) { notifyUser('주민등록번호 앞 6자리를 올바르게 입력해주세요.', 'warning'); document.getElementById('uAuthSsn1')?.focus(); return; }
    if (!ssn2 || !/^\d{7}$/.test(ssn2)) { notifyUser('주민등록번호 뒤 7자리를 올바르게 입력해주세요.', 'warning'); document.getElementById('uAuthSsn2')?.focus(); return; }
    if (!phone || phone.length < 10) { notifyUser('휴대폰 번호를 숫자만 올바르게 입력해주세요.', 'warning'); document.getElementById('uAuthPhone')?.focus(); return; }

    const statusBox = document.getElementById('uAuthStatusBox');
    const statusTitle = document.getElementById('uAuthStatusTitle');
    const statusDesc = document.getElementById('uAuthStatusDesc');
    const btnReq = document.getElementById('btnRequestAuth');
    const btnVer = document.getElementById('btnVerifyAuth');

    if (statusBox) statusBox.style.display = 'block';
    if (statusTitle) statusTitle.innerText = '1단계: 스마트폰 간편인증 발송 중...';
    if (statusDesc) statusDesc.innerText = `${orgCd.toUpperCase()} 앱으로 인증 요청을 전송하고 있습니다. 잠시만 기다려주세요.`;
    if (btnReq) { btnReq.disabled = true; btnReq.innerText = '인증 요청 중...'; }

    try {
        const resData = await callUnderwritingApi({
            serviceType: 'nhis',
            step: 'init',
            name,
            ssn1,
            ssn2,
            mobileNo: phone,
            loginOrgCd: orgCd
        });

        try { localStorage.setItem('LAST_NHIS_RAW_RESPONSE', JSON.stringify(resData)); } catch (e) {}

        const common = resData.data?.common || resData.common || {};
        if (common.errYn === 'Y' || (common.errMsg && common.errMsg.trim() !== '')) {
            throw new Error(common.errMsg || '간편인증 요청 발송에 실패했습니다.');
        }

        let inner = resData.data?.data || resData.data || {};
        nhisStepSession = {
            name,
            ssn1,
            ssn2,
            mobileNo: phone,
            loginOrgCd: orgCd,
            stepData: inner.stepData || resData.data?.stepData || '',
            cookie: inner.cookie || inner.cookieData || resData.data?.cookie || ''
        };

        // 만약 1단계 응답에 진료데이터가 바로 포함된 경우 즉시 분석 및 모달 종료
        const hasImmediateData = Boolean(
            inner.basicMedicalTreatmentInfoList ||
            inner.resBasicTreatList ||
            inner.personalCareInfoList ||
            inner.prescriptionFormulationInfoList ||
            inner.resPrescribeDrugList
        );
        if (hasImmediateData) {
            renderUnderwritingData(inner, name);
            closeAuthModal();
            notifyUser(`${name} 님의 진료·투약 내역 조회 및 AI 언더라이팅 분석이 완료되었습니다.`, 'success');
            return;
        }

        if (statusTitle) statusTitle.innerText = '스마트폰에서 인증 서명을 완료해주세요!';
        if (statusDesc) {
            statusDesc.innerText = `${orgCd.toUpperCase()} 앱에서 인증 완료를 누르신 뒤, 아래 파란색 [2단계: 인증완료 후 조회] 버튼을 클릭해주세요.`;
        }
        if (btnVer) btnVer.style.display = 'inline-flex';
    } catch (err) {
        if (statusTitle) statusTitle.innerText = '1단계 인증 요청 오류';
        if (statusDesc) statusDesc.innerText = err.message;
        notifyUser(err.message, 'error');
    } finally {
        if (btnReq) {
            btnReq.disabled = false;
            btnReq.innerText = '1단계: 간편인증 요청';
        }
    }
}

// [2단계] 스마트폰 인증 완료 후 진료·투약 데이터 수신 및 AI 언더라이팅 실행
async function verifyNhisAndAnalyze() {
    if (!nhisStepSession) {
        notifyUser('먼저 [1단계: 간편인증 요청] 버튼을 눌러 스마트폰 인증을 발송해주세요.', 'warning');
        return;
    }

    const statusTitle = document.getElementById('uAuthStatusTitle');
    const statusDesc = document.getElementById('uAuthStatusDesc');
    const btnVer = document.getElementById('btnVerifyAuth');

    if (statusTitle) statusTitle.innerText = '2단계: 건보공단 5년 진료·투약 데이터 수신 중...';
    if (statusDesc) statusDesc.innerText = '데이터를 불러와 3개월·1년·5년·11대질병 및 유병자 AI 심사를 진행하고 있습니다.';
    if (btnVer) { btnVer.disabled = true; btnVer.innerText = '데이터 조회 중...'; }

    try {
        const resData = await callUnderwritingApi({
            serviceType: 'nhis',
            step: 'sign',
            name: nhisStepSession.name,
            ssn1: nhisStepSession.ssn1,
            ssn2: nhisStepSession.ssn2,
            mobileNo: nhisStepSession.mobileNo,
            loginOrgCd: nhisStepSession.loginOrgCd,
            stepData: nhisStepSession.stepData,
            cookie: nhisStepSession.cookie,
            cookieData: nhisStepSession.cookie
        });

        try { localStorage.setItem('LAST_NHIS_RAW_RESPONSE', JSON.stringify(resData)); } catch (e) {}

        const common = resData.data?.common || resData.common || {};
        if (common.errYn === 'Y' || (common.errMsg && common.errMsg.trim() !== '')) {
            throw new Error(common.errMsg || '스마트폰 인증이 아직 완료되지 않았거나 데이터 조회에 실패했습니다.');
        }

        let dataObj = resData.data || resData;
        while (
            dataObj &&
            dataObj.data &&
            typeof dataObj.data === 'object' &&
            !dataObj.personalCareInfoList &&
            !dataObj.basicMedicalTreatmentInfoList &&
            !dataObj.resBasicTreatList
        ) {
            dataObj = dataObj.data;
        }

        renderUnderwritingData(dataObj, nhisStepSession.name);
        closeAuthModal();
        notifyUser(`${nhisStepSession.name} 님의 최근 5년 진료·투약 조회 및 AI 언더라이팅 분석이 완료되었습니다.`, 'success');
    } catch (err) {
        if (statusTitle) statusTitle.innerText = '2단계 조회 오류';
        if (statusDesc) statusDesc.innerText = err.message;
        notifyUser(err.message, 'error');
    } finally {
        if (btnVer) {
            btnVer.disabled = false;
            btnVer.innerText = '2단계: 인증완료 후 조회';
        }
    }
}

// 시연 및 즉시 점검용 샘플 데이터 로드 (3개월 혈압약·진통제, 1년 추가검사, 5년 항문질환 실손 예시 포함)
function loadSampleUnderwritingData() {
    const patientName = document.getElementById('uAuthName')?.value?.trim() || '홍길동';
    const today = new Date();
    const fmt = (offsetMonths, day = 12) => {
        const d = new Date(today.getFullYear(), today.getMonth() - offsetMonths, day);
        return formatLocalDate(d);
    };

    const sampleData = {
        personalCareInfoList: [
            { medicalCenter: '서울성심내과의원', daysHsptTrtm: '3', medicalExpensesIPaid: '46000', amtBenefited: '108000', totalMedicalExpenses: '154000' },
            { medicalCenter: '강남정밀검진센터', daysHsptTrtm: '1', medicalExpensesIPaid: '65000', amtBenefited: '120000', totalMedicalExpenses: '185000' },
            { medicalCenter: '연세항외과의원', daysHsptTrtm: '2', medicalExpensesIPaid: '32000', amtBenefited: '74000', totalMedicalExpenses: '106000' }
        ],
        basicMedicalTreatmentInfoList: [
            {
                treatmentStartDate: fmt(1, 18),
                medicalCenter: '서울성심내과의원',
                diagDept: '내과',
                primaryDxCode: 'I10',
                primaryDxName: '본태성(원발성) 고혈압',
                numberVisitDays: '1',
                medicalExpensesIPaid: '15200',
                amtBenefited: '35400',
                totalMedicalExpenses: '50600'
            },
            {
                treatmentStartDate: fmt(7, 10),
                medicalCenter: '강남정밀검진센터',
                diagDept: '영상의학과',
                primaryDxCode: 'R93.2',
                primaryDxName: '간 및 담도의 이상소견',
                numberVisitDays: '1',
                medicalExpensesIPaid: '65000',
                amtBenefited: '120000',
                totalMedicalExpenses: '185000'
            },
            {
                treatmentStartDate: fmt(26, 5),
                medicalCenter: '연세항외과의원',
                diagDept: '외과',
                primaryDxCode: 'K60.2',
                primaryDxName: '상세불명의 항문열구(치열)',
                numberVisitDays: '2',
                medicalExpensesIPaid: '32000',
                amtBenefited: '74000',
                totalMedicalExpenses: '106000'
            }
        ],
        detailedMedicalTreatmentInfoList: [
            {
                treatmentStartDate: fmt(7, 10),
                medicalCenter: '강남정밀검진센터',
                medicalDetails: '검사',
                codeName: '상복부초음파 정밀 추가검사',
                singleDose: '1',
                singleDoseCount: '1',
                totalDosingDays: '1'
            }
        ],
        prescriptionFormulationInfoList: [
            {
                treatmentStartDate: fmt(1, 18),
                medicalCenter: '온누리약국',
                medicineName: '암로디핀베실산염정5mg',
                componentName: 'Amlodipine Besylate',
                singleDose: '1',
                singleDoseCount: '1',
                totalDosingDays: '30',
                efficacy: '혈압강하제'
            },
            {
                treatmentStartDate: fmt(2, 3),
                medicalCenter: '온누리약국',
                medicineName: '세레콕시브캡슐200mg',
                componentName: 'Celecoxib',
                singleDose: '1',
                singleDoseCount: '1',
                totalDosingDays: '7',
                efficacy: '해열·진통·소염제(진통제)'
            }
        ]
    };

    try { localStorage.setItem('LAST_NHIS_RAW_RESPONSE', JSON.stringify({ statusCode: 200, sample: true, data: sampleData })); } catch (e) {}
    renderUnderwritingData(sampleData, patientName);
    closeAuthModal();
    notifyUser(`시연용 샘플 데이터(${patientName} 님)가 로드되어 AI 언더라이팅 분석을 시작합니다.`, 'info');
}

// ========================================================
// 8. 알릴의무 1차 규칙 판정 엔진 (건강체 / 유병자 / 치아)
// ========================================================
function evaluateAllUnderwritingRules(basicList, detailList, drugList) {
    const now = new Date();
    const d3m = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate());
    const d1y = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
    const d2y = new Date(now.getFullYear() - 2, now.getMonth(), now.getDate());
    const d5y = new Date(now.getFullYear() - 5, now.getMonth(), now.getDate());

    // 1) 최근 3개월 이내: 진찰·검사(건강검진 포함) 의료행위 일체 + 5대 특별약물 강조 분류
    const med3m = basicList.filter(b => {
        const dt = parseUwDate(b.treatmentStartDate);
        return dt && dt >= d3m && dt <= now && !isDentalItem(b);
    });
    const detail3m = detailList.filter(d => {
        const dt = parseUwDate(d.treatmentStartDate);
        return dt && dt >= d3m && dt <= now && !isDentalItem(d);
    });
    const drugs3m = drugList.filter(dr => {
        const dt = parseUwDate(dr.treatmentStartDate);
        return dt && dt >= d3m && dt <= now && !isDentalItem(dr);
    });
    const specialDrugs3m = drugs3m
        .map(dr => ({ ...dr, specialCategory: detectFiveMajorDrug(dr) }))
        .filter(dr => Boolean(dr.specialCategory));

    // 2) 최근 1년 이내: 추가검사·재검사 vs 정기검사·단순 추적관찰 분리
    const exams1y = detailList.filter(d => {
        const dt = parseUwDate(d.treatmentStartDate);
        if (!dt || dt < d1y || dt > now || isDentalItem(d)) return false;
        const text = `${d.codeName || ''} ${d.medicalDetails || ''}`;
        return /조직검사|생검|세침흡인|천자|초음파|내시경|전산화단층|자기공명|추가검사|재검사|정밀검사|(^|[^a-zA-Z])(CT|MRI|MRA|PET)([^a-zA-Z]|$)/i.test(text);
    });
    const additionalRetest1y = [];
    const routineFollowup1y = [];
    exams1y.forEach(ex => {
        const text = `${ex.codeName || ''} ${ex.medicalDetails || ''}`;
        if (/추적관찰|정기검사|정기검진|단순경과|유지/.test(text)) routineFollowup1y.push(ex);
        else additionalRetest1y.push(ex);
    });

    // 3) 최근 5년 이내: 입원 / 수술(제왕절개 포함) / 동일원인 계속 7일 이상 치료 / 동일원인 계속 30일 이상 투약
    const hosp5y = basicList.filter(b => {
        const dt = parseUwDate(b.treatmentStartDate);
        if (!dt || dt < d5y || dt > now || isDentalItem(b)) return false;
        return String(b.diagDept || '').includes('입원');
    });

    const surg5y = detailList.filter(d => {
        const dt = parseUwDate(d.treatmentStartDate);
        if (!dt || dt < d5y || dt > now || isDentalItem(d)) return false;
        const text = `${d.codeName || ''} ${d.medicalDetails || ''}`;
        if (/수술후처치|치료후처치|후처치|소독|세척|치석제거|관리료|진찰료|마취료|판독료/.test(text)) return false;
        return /수술|절제|봉합|제왕절개|적출|성형술|결찰/.test(text);
    });

    // 동일 원인 계속하여 7일 이상 치료
    const diseaseGroups = {};
    basicList.forEach(b => {
        const dt = parseUwDate(b.treatmentStartDate);
        if (!dt || dt < d5y || dt > now || isDentalItem(b)) return;
        const rawCode = String(b.primaryDxCode || '').toUpperCase().replace(/^A/, '').trim();
        const prefix = (rawCode && rawCode !== '-') ? rawCode.substring(0, 3) : (b.primaryDxName || '');
        if (!prefix || prefix === '-') return;
        if (!diseaseGroups[prefix]) {
            diseaseGroups[prefix] = { code: b.primaryDxCode, name: b.primaryDxName, hospital: b.medicalCenter, records: [] };
        }
        diseaseGroups[prefix].records.push(b);
    });

    const treat7d5y = [];
    Object.values(diseaseGroups).forEach(g => {
        findContinuousEpisodes(g.records, r => parseUwDate(r.treatmentStartDate), r => r.numberVisitDays, 7).forEach(ep => {
            treat7d5y.push({
                code: g.code,
                name: g.name,
                hospital: g.hospital,
                continuousDays: ep.totalDays,
                startDate: formatLocalDate(ep.start),
                lastDate: formatLocalDate(ep.end)
            });
        });
    });

    // 동일 원인 계속하여 30일 이상 투약 (동일일자 동일약제 중복 제거 후 연속 합산)
    const dedupDrugMap = {};
    drugList.forEach(dr => {
        const dt = parseUwDate(dr.treatmentStartDate);
        if (!dt || dt < d5y || dt > now || isDentalItem(dr)) return;
        const dKey = `${dr.treatmentStartDate}_${dr.componentName || dr.medicineName}`;
        const curDays = Number(dr.totalDosingDays || 1);
        if (!dedupDrugMap[dKey] || Number(dedupDrugMap[dKey].totalDosingDays || 0) < curDays) {
            dedupDrugMap[dKey] = dr;
        }
    });

    const drugGroups = {};
    Object.values(dedupDrugMap).forEach(dr => {
        const key = String(dr.componentName !== '-' ? dr.componentName : (dr.medicineName || dr.efficacy || '')).trim();
        if (!key || key === '-') return;
        if (!drugGroups[key]) {
            drugGroups[key] = { name: dr.medicineName || key, efficacy: dr.efficacy, hospital: dr.medicalCenter, records: [] };
        }
        drugGroups[key].records.push(dr);
    });

    const drug30d5y = [];
    Object.values(drugGroups).forEach(g => {
        findContinuousEpisodes(g.records, r => parseUwDate(r.treatmentStartDate), r => r.totalDosingDays, 30).forEach(ep => {
            drug30d5y.push({
                name: g.name,
                efficacy: g.efficacy,
                hospital: g.hospital,
                continuousDays: ep.totalDays,
                startDate: formatLocalDate(ep.start),
                lastDate: formatLocalDate(ep.end)
            });
        });
    });

    // 4) 최근 5년 이내 11대 중대질병 (직장·항문 관련질환은 실손의료비 가입 시에만 해당 분리)
    const critical11Defs = [
        { id: 'leukemia', label: '백혈병', regex: /^C9[1-5]/, indemnityOnly: false },
        { id: 'cancer', label: '암', regex: /^(C[0-9]{2}|D0[0-9])/, indemnityOnly: false },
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
            label: '직장·항문 관련질환(실손의료비 가입 시 해당)',
            regex: /^K6[0-2]/,
            indemnityOnly: true,
            keywords: ['치질', '치핵', '치루', '누공', '치열', '항문농양', '항문 농양', '직장탈출', '항문탈출', '항문출혈', '항문궤양']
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
                const entry = {
                    treatmentStartDate: b.treatmentStartDate,
                    diseaseId: def.id,
                    diseaseCategory: def.label,
                    primaryDxCode: b.primaryDxCode,
                    primaryDxName: b.primaryDxName,
                    medicalCenter: b.medicalCenter,
                    indemnityOnly: def.indemnityOnly
                };
                if (def.indemnityOnly) dis11IndemnityOnly.push(entry);
                else dis11General.push(entry);
                break;
            }
        }
    });

    const stdPass = (
        med3m.length === 0 &&
        detail3m.length === 0 &&
        drugs3m.length === 0 &&
        additionalRetest1y.length === 0 &&
        hosp5y.length === 0 &&
        surg5y.length === 0 &&
        treat7d5y.length === 0 &&
        drug30d5y.length === 0 &&
        dis11General.length === 0
    );

    // 5) 유병자(간편심사) 상품군 매칭 및 고지 질병 추출
    const hosp3m = hosp5y.filter(h => parseUwDate(h.treatmentStartDate) >= d3m);
    const surg3m = surg5y.filter(s => parseUwDate(s.treatmentStartDate) >= d3m);
    const retest3m = additionalRetest1y.filter(r => parseUwDate(r.treatmentStartDate) >= d3m);
    const findings3m = hosp3m.length + surg3m.length + retest3m.length;

    const hospSurg5y = hosp5y.length + surg5y.length;
    const hospSurg2y =
        hosp5y.filter(h => parseUwDate(h.treatmentStartDate) >= d2y).length +
        surg5y.filter(s => parseUwDate(s.treatmentStartDate) >= d2y).length;

    const sixIds = new Set(['cancer', 'leukemia', 'angina', 'ami', 'valve', 'cirrhosis', 'stroke']);
    const dis6Items = dis11General.filter(d => sixIds.has(d.diseaseId));

    let simGrade = '3.5.5 가능';
    let simDesc = '3개월 의사소견·5년 입원수술·5년 6대질병 해당 없음 → 최저가 3.5.5 초경증 간편플랜 우선 검토';
    let simPass = true;

    if (findings3m === 0 && hospSurg5y === 0 && dis6Items.length === 0) {
        simGrade = '3.5.5 가능';
        simPass = true;
    } else if (findings3m === 0 && hospSurg2y === 0 && dis6Items.length === 0) {
        simGrade = '3.2.5 가능';
        simDesc = '최근 2년 입원·수술 없음 충족 → 3.2.5 / 3.3.5 간편심사 플랜 검토 가능';
        simPass = true;
    } else if (findings3m === 0) {
        simGrade = '3.1.5 / 3.0.5 검토';
        simDesc = '최근 입원·수술 또는 중대질환 이력 존재 → 3.1.5 / 3.0.5 초간편 플랜 또는 고지 후 심사 권장';
        simPass = false;
    } else {
        simGrade = '3개월 경과/심사필요';
        simDesc = '최근 3개월 내 입원·수술·추가검사 소견 존재 → 치료 종결 및 3개월 경과 여부 확인 필요';
        simPass = false;
    }

    // 6) 치아보험 3대 항목 판정
    const dentureItems = [];
    const cavityItems = [];
    const perioItems = [];

    basicList.forEach(b => {
        const dt = parseUwDate(b.treatmentStartDate);
        const code = String(b.primaryDxCode || '').toUpperCase().replace(/^A/, '');
        const dxName = String(b.primaryDxName || '');
        if (dxName.includes('틀니') || dxName.includes('의치')) {
            dentureItems.push(b);
        }
        if (dt && dt >= d1y && (code.startsWith('K02') || dxName.includes('우식') || dxName.includes('충치'))) {
            cavityItems.push(b);
        }
    });

    detailList.forEach(d => {
        const dt = parseUwDate(d.treatmentStartDate);
        if (!dt || dt < d5y) return;
        const combo = `${d.codeName || ''} ${d.medicalDetails || ''}`;
        if (/후처치/.test(combo)) return;
        if (/치주소파술|치은박리|구강내소염수술|치은절제|(치주.*수술)|(치주.*발치)/.test(combo)) {
            perioItems.push(d);
        }
    });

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
            surg3m,
            retest3m
        },
        denEval: {
            dentureItems,
            cavityItems,
            perioItems
        }
    };
}

// ========================================================
// 9. 백엔드 Gemini AI 언더라이팅 브리핑 호출
// ========================================================
async function requestAiUnderwritingBriefing(payload) {
    const stdStatus = document.getElementById('aiStdStatus');
    const stdSummary = document.getElementById('aiStdSummary');
    const stdDetails = document.getElementById('aiStdDetails');
    const simStatus = document.getElementById('aiSimStatus');
    const simSummary = document.getElementById('aiSimSummary');
    const simDetails = document.getElementById('aiSimDetails');

    if (stdStatus) { stdStatus.className = 'point-tag tag-pass'; stdStatus.innerText = 'AI 분석 중...'; }
    if (simStatus) { simStatus.className = 'point-tag tag-pass'; simStatus.innerText = 'AI 분석 중...'; }
    if (stdSummary) stdSummary.innerText = '3개월(5대 주의약물 포함)·1년 추가검사·5년 계속치료/투약·11대질병(실손 항문질환 구분)을 AI가 정밀 분석 중입니다...';
    if (simSummary) simSummary.innerText = '유병자 간편고지 가입 가능 상품군과 고지 대상 질환을 AI가 매칭 중입니다...';

    try {
        const res = await callUnderwritingApi({
            action: 'ai_analyze',
            analysisPayload: payload
        });
        const ai = res.aiResult || {};

        if (stdStatus) {
            stdStatus.className = payload.standard.pass ? 'point-tag tag-pass' : 'point-tag tag-warn';
            stdStatus.innerText = payload.standard.pass ? 'AI 판정: 표준체 가능' : 'AI 판정: 고지 필요';
        }
        if (simStatus) {
            simStatus.className = payload.simple.pass ? 'point-tag tag-pass' : 'point-tag tag-warn';
            simStatus.innerText = `AI 추천: ${payload.simple.grade}`;
        }

        if (stdSummary) stdSummary.innerText = ai.standardSummary || '일반심사(건강체) 알릴의무 항목 점검이 완료되었습니다.';
        if (stdDetails) {
            stdDetails.innerHTML = [
                ai.threeMonthsNote ? `<div style="margin-bottom:4px;"><b>• [최근 3개월 & 5대 특별약물]:</b> ${ai.threeMonthsNote}</div>` : '',
                ai.oneYearNote ? `<div style="margin-bottom:4px;"><b>• [최근 1년 추가검사 vs 추적관찰]:</b> ${ai.oneYearNote}</div>` : '',
                ai.fiveYearsNote ? `<div><b>• [최근 5년 입원·수술·7일치료·30일투약·11대질병(실손 항문질환 구분)]:</b> ${ai.fiveYearsNote}</div>` : ''
            ].filter(Boolean).join('');
        }

        if (simSummary) simSummary.innerText = ai.simpleSummary || payload.simple.desc;
        if (simDetails) {
            const plans = Array.isArray(ai.simpleCandidatePlans) && ai.simpleCandidatePlans.length > 0
                ? ai.simpleCandidatePlans.join(' / ')
                : payload.simple.grade;
            const diseases = Array.isArray(ai.simpleDisclosureDiseases) && ai.simpleDisclosureDiseases.length > 0
                ? ai.simpleDisclosureDiseases.join(', ')
                : '별도 고지 대상 중대질병·입원·수술 없음';
            simDetails.innerHTML = `
                <div style="margin-bottom:4px;"><b>• 가입 검토 가능 상품군:</b> <span style="color:#059669; font-weight:800;">${plans}</span></div>
                <div><b>• 청약 시 고지할 질병/이력:</b> <span style="color:#dc2626; font-weight:700;">${diseases}</span></div>
            `;
        }
    } catch (err) {
        if (stdStatus) stdStatus.innerText = '1차 규칙 판정 완료';
        if (simStatus) simStatus.innerText = payload.simple.grade;
        if (stdSummary) {
            stdSummary.innerText = payload.standard.pass
                ? '최근 3개월·1년·5년·11대 중대질병 고지 해당 내역이 없어 건강체(표준체) 가입 검토가 가능합니다.'
                : '하단 상세 점검표에서 빨간색 [고지필요 / 확인필요] 항목을 확인해 청약 시 고지해 주세요.';
        }
        if (simSummary) stdSummary.innerText = payload.simple.desc;
        console.warn('[AI Underwriting Fallback]', err.message);
    }
}

// ========================================================
// 10. 전체 화면 테이블·요약 카드 통합 렌더링
// ========================================================
function renderUnderwritingData(data, patientName) {
    if (!data) return;

    const cleanName = patientName || '고객';
    const elName = document.getElementById('uCustName');
    const elAvatar = document.getElementById('uCustAvatar');
    const elStatus = document.getElementById('uCustStatus');
    if (elName) elName.innerText = cleanName + ' 님';
    if (elAvatar) elAvatar.innerText = cleanName.charAt(0);
    if (elStatus) elStatus.innerText = 'AI 병력 심사 완료';
    document.title = 'AI 언더라이팅 리포트 - ' + cleanName + ' 님';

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

    let orgs = data.personalCareInfoList || [];
    if (orgs.length === 0 && basicList.length > 0) {
        const orgMap = {};
        basicList.forEach(b => {
            const hName = b.medicalCenter;
            if (!orgMap[hName]) {
                orgMap[hName] = { medicalCenter: hName, daysHsptTrtm: 0, medicalExpensesIPaid: 0, amtBenefited: 0, totalMedicalExpenses: 0 };
            }
            orgMap[hName].daysHsptTrtm += Number(b.numberVisitDays || 1);
            orgMap[hName].medicalExpensesIPaid += Number(String(b.medicalExpensesIPaid).replace(/[^0-9]/g, '') || 0);
            orgMap[hName].amtBenefited += Number(String(b.amtBenefited).replace(/[^0-9]/g, '') || 0);
            orgMap[hName].totalMedicalExpenses += Number(String(b.totalMedicalExpenses).replace(/[^0-9]/g, '') || 0);
        });
        orgs = Object.values(orgMap);
    }

    window._currentBasicList = basicList;
    window._currentDrugList = drugList;

    const { stdEval, simEval, denEval } = evaluateAllUnderwritingRules(basicList, detailList, drugList);
    window._currentStdEval = stdEval;
    window._currentSimEval = simEval;

    const numFmt = (n) => Number(String(n || 0).replace(/[^0-9]/g, '') || 0).toLocaleString('ko-KR') + '원';

    // 1) TAB 1 요약브리핑 카드 4개 갱신
    const sumTileStdTitle = document.getElementById('sumTileStdTitle');
    if (sumTileStdTitle) {
        sumTileStdTitle.innerText = stdEval.pass ? '표준체 가능' : '고지 확인필요';
        sumTileStdTitle.style.color = stdEval.pass ? '#1d4ed8' : '#dc2626';
    }
    const sumTileSimTitle = document.getElementById('sumTileSimTitle');
    if (sumTileSimTitle) {
        sumTileSimTitle.innerText = simEval.grade;
        sumTileSimTitle.style.color = simEval.pass ? '#059669' : '#dc2626';
    }
    const sumTileMedCount = document.getElementById('sumTileMedCount');
    if (sumTileMedCount) sumTileMedCount.innerText = `총 ${basicList.length}건 방문`;
    const sumTileDrugCount = document.getElementById('sumTileDrugCount');
    if (sumTileDrugCount) sumTileDrugCount.innerText = `총 ${drugList.length}종 처방`;

    // 2) TAB 5 모든진료내역 + 의료기관 요약 렌더링
    const medMetric = document.getElementById('medResMetricNum');
    if (medMetric) medMetric.innerText = `총 ${basicList.length}건 방문`;

    const warnDatesSet = new Set([
        ...stdEval.items3m.map(i => i.treatmentStartDate),
        ...stdEval.hospItems5y.map(i => i.treatmentStartDate),
        ...stdEval.dis11Items.map(i => i.treatmentStartDate),
        ...stdEval.dis11IndemnityOnly.map(i => i.treatmentStartDate)
    ]);

    const basicTbody = document.querySelector('#medBasic tbody');
    if (basicTbody) {
        basicTbody.innerHTML = basicList.length === 0
            ? '<tr><td colspan="9" style="text-align:center; padding:32px; color:#94a3b8;">조회된 진료내역이 없습니다.</td></tr>'
            : basicList.map(item => {
                const isWarn = warnDatesSet.has(item.treatmentStartDate);
                return `
                    <tr class="${isWarn ? 'row-check-needed' : ''}">
                        <td>${item.treatmentStartDate}</td>
                        <td style="font-weight:600;">${item.medicalCenter}</td>
                        <td>${item.diagDept}</td>
                        <td><span class="point-tag ${isWarn ? 'tag-warn' : 'tag-pass'}">${item.primaryDxCode}</span></td>
                        <td style="font-weight:600;">${item.primaryDxName}</td>
                        <td style="text-align:center;">${item.numberVisitDays}일</td>
                        <td style="text-align:right; color:#2563eb;">${numFmt(item.medicalExpensesIPaid)}</td>
                        <td style="text-align:right; color:#64748b;">${numFmt(item.amtBenefited)}</td>
                        <td style="text-align:right; font-weight:700;">${numFmt(item.totalMedicalExpenses)}</td>
                    </tr>
                `;
            }).join('');
    }

    const detailTbody = document.querySelector('#medDetail tbody');
    if (detailTbody) {
        detailTbody.innerHTML = detailList.length === 0
            ? '<tr><td colspan="7" style="text-align:center; padding:32px; color:#94a3b8;">조회된 세부 처치·수술·검사 내역이 없습니다.</td></tr>'
            : detailList.map(item => {
                const isWarn = stdEval.items1y.includes(item) || stdEval.surgItems5y.includes(item);
                return `
                    <tr class="${isWarn ? 'row-check-needed' : ''}">
                        <td>${item.treatmentStartDate}</td>
                        <td style="font-weight:600;">${item.medicalCenter}</td>
                        <td><span class="point-tag ${isWarn ? 'tag-warn' : 'tag-pass'}">${item.medicalDetails}</span></td>
                        <td style="font-weight:600;">${item.codeName}</td>
                        <td style="text-align:center;">${item.singleDose}</td>
                        <td style="text-align:center;">${item.singleDoseCount}</td>
                        <td style="text-align:center;">${item.totalDosingDays}일</td>
                    </tr>
                `;
            }).join('');
    }

    const orgsTbody = document.querySelector('#medOrgs tbody');
    if (orgsTbody) {
        orgsTbody.innerHTML = orgs.length === 0
            ? '<tr><td colspan="5" style="text-align:center; padding:32px; color:#94a3b8;">조회된 의료기관 내역이 없습니다.</td></tr>'
            : orgs.map(o => `
                <tr>
                    <td style="font-weight:600;">${o.medicalCenter || '-'}</td>
                    <td style="text-align:center;">${o.daysHsptTrtm || 1}회</td>
                    <td style="text-align:right; color:#2563eb; font-weight:600;">${numFmt(o.medicalExpensesIPaid)}</td>
                    <td style="text-align:right; color:#64748b;">${numFmt(o.amtBenefited)}</td>
                    <td style="text-align:right; font-weight:700;">${numFmt(o.totalMedicalExpenses)}</td>
                </tr>
            `).join('');
    }

    // 3) TAB 6 모든투약내역 렌더링 (5대 특별약물 및 30일 이상 강조)
    const maxDrugDays = drugList.reduce((m, d) => Math.max(m, Number(d.totalDosingDays || 0)), 0);
    const drugMetric = document.getElementById('drugResMetricNum');
    if (drugMetric) drugMetric.innerText = `최장 ${maxDrugDays}일 (${drugList.length}종)`;
    const drugUnit = document.getElementById('drugResMetricUnit');
    if (drugUnit) {
        drugUnit.innerText = `3개월 5대 주의약물 ${stdEval.specialDrugs3m.length}건 · 5년 계속 30일투약 ${stdEval.drug30dItems.length}건`;
    }

    const drugTbody = document.querySelector('#drugTable tbody');
    if (drugTbody) {
        const rowsHtml = drugList.map(item => {
            const days = Number(item.totalDosingDays || 0);
            const specialCat = detectFiveMajorDrug(item);
            const isWarn = days >= 30 || Boolean(specialCat);
            const tagLabel = specialCat
                ? `5대주의(${specialCat})`
                : (days >= 30 ? '30일이상 투약' : '일반투약');
            return `
                <tr class="${isWarn ? 'row-check-needed' : ''}">
                    <td>${item.treatmentStartDate}</td>
                    <td style="font-weight:600;">${item.medicalCenter}</td>
                    <td style="font-weight:600;">${item.medicineName}</td>
                    <td style="color:#64748b;">${item.componentName}</td>
                    <td style="text-align:center;">${item.singleDose}정 ${item.singleDoseCount}회</td>
                    <td style="text-align:center; font-weight:700; ${days >= 30 ? 'color:#dc2626;' : ''}">${days}일</td>
                    <td>${item.efficacy}</td>
                    <td style="text-align:center;"><span class="point-tag ${isWarn ? 'tag-warn' : 'tag-pass'}">${tagLabel}</span></td>
                </tr>
            `;
        }).join('');
        drugTbody.innerHTML = rowsHtml + `<tr id="drugNoWarnRow" style="display:${drugList.length === 0 ? '' : 'none'};"><td colspan="8" class="clean-pass-td" style="text-align:center; padding:32px; color:#94a3b8;">조회된 처방·투약 내역이 없습니다.</td></tr>`;
    }

    // 4) TAB 2 건강체(일반심사) 상세 점검표 (#stdTableTbody)
    const stdTableTbody = document.getElementById('stdTableTbody');
    if (stdTableTbody) {
        let html = '';

        // [1. 최근 3개월] 진료·검사·수술·투약 + 5대 약물 별도 강조
        html += `<tr class="group-header-row" data-period-group="3m"><td colspan="6" style="background:#eff6ff; font-weight:800;">1. [최근 3개월 이내] 진찰·검사(건강검진 포함)·입원·수술(제왕절개 포함)·투약 및 5대 주의약물</td></tr>`;
        if (stdEval.items3m.length === 0 && stdEval.detail3m.length === 0 && stdEval.drugs3m.length === 0) {
            html += `<tr data-period="3m"><td colspan="6" class="clean-pass-td">최근 3개월 이내 진료·검사·투약 기록이 전혀 없습니다. (통과)</td></tr>`;
        } else {
            stdEval.specialDrugs3m.forEach(dr => {
                html += `
                    <tr data-period="3m" class="row-check-needed">
                        <td style="font-weight:700; color:#dc2626;">${dr.treatmentStartDate}</td>
                        <td style="font-weight:700; color:#991b1b;">[5대 특별약물: ${dr.specialCategory}] ${dr.medicineName}</td>
                        <td><span class="point-tag tag-warn">추가고지 약물</span></td>
                        <td style="text-align:center; font-weight:700;">${dr.totalDosingDays}일</td>
                        <td>${dr.medicalCenter}</td>
                        <td style="text-align:center;"><span class="point-tag tag-warn">강조고지</span></td>
                    </tr>
                `;
            });
            stdEval.items3m.forEach(b => {
                html += `
                    <tr data-period="3m" class="row-check-needed">
                        <td style="font-weight:700; color:#dc2626;">${b.treatmentStartDate}</td>
                        <td style="font-weight:600;">${b.primaryDxCode} (${b.primaryDxName})</td>
                        <td>3개월내 진료(${b.diagDept})</td>
                        <td style="text-align:center;">${b.numberVisitDays}일</td>
                        <td>${b.medicalCenter}</td>
                        <td style="text-align:center;"><span class="point-tag tag-warn">고지필요</span></td>
                    </tr>
                `;
            });
            stdEval.drugs3m.filter(d => !detectFiveMajorDrug(d)).forEach(dr => {
                html += `
                    <tr data-period="3m" class="row-check-needed">
                        <td>${dr.treatmentStartDate}</td>
                        <td>${dr.medicineName} (${dr.efficacy})</td>
                        <td>3개월내 일반투약</td>
                        <td style="text-align:center;">${dr.totalDosingDays}일</td>
                        <td>${dr.medicalCenter}</td>
                        <td style="text-align:center;"><span class="point-tag tag-warn">고지대상</span></td>
                    </tr>
                `;
            });
        }

        // [2. 최근 1년] 추가검사·재검사 vs 정기검사·추적관찰
        html += `<tr class="group-header-row" data-period-group="1y"><td colspan="6" style="background:#eff6ff; font-weight:800;">2. [최근 1년 이내] 추가검사·재검사 내역 (단순 정기검사·추적관찰 제외 구분)</td></tr>`;
        if (stdEval.items1y.length === 0 && stdEval.followup1y.length === 0) {
            html += `<tr data-period="1y"><td colspan="6" class="clean-pass-td">최근 1년 이내 추가검사·재검사 내역이 없습니다. (통과)</td></tr>`;
        } else {
            stdEval.items1y.forEach(ex => {
                html += `
                    <tr data-period="1y" class="row-check-needed">
                        <td style="font-weight:700; color:#dc2626;">${ex.treatmentStartDate}</td>
                        <td style="font-weight:600;">${ex.codeName}</td>
                        <td><span class="point-tag tag-warn">추가/재검사 확인</span></td>
                        <td style="text-align:center;">${ex.totalDosingDays}일</td>
                        <td>${ex.medicalCenter}</td>
                        <td style="text-align:center;"><span class="point-tag tag-warn">이상소견 확인</span></td>
                    </tr>
                `;
            });
            stdEval.followup1y.forEach(ex => {
                html += `
                    <tr data-period="1y">
                        <td>${ex.treatmentStartDate}</td>
                        <td>${ex.codeName}</td>
                        <td><span class="point-tag tag-pass">정기검사/추적관찰</span></td>
                        <td style="text-align:center;">${ex.totalDosingDays}일</td>
                        <td>${ex.medicalCenter}</td>
                        <td style="text-align:center;"><span class="point-tag tag-pass">고지제외 참고</span></td>
                    </tr>
                `;
            });
        }

        // [3. 최근 5년] 입원 / 수술(제왕절개 포함) / 계속하여 7일이상 치료 / 계속하여 30일이상 투약
        html += `<tr class="group-header-row" data-period-group="5y_treat"><td colspan="6" style="background:#eff6ff; font-weight:800;">3. [최근 5년 이내] 입원 · 수술(제왕절개 포함) · 동일원인 계속 7일이상 치료 · 계속 30일이상 투약</td></tr>`;
        const total5yCnt = stdEval.hospItems5y.length + stdEval.surgItems5y.length + stdEval.treat7dItems.length + stdEval.drug30dItems.length;
        if (total5yCnt === 0) {
            html += `<tr data-period="5y_treat"><td colspan="6" class="clean-pass-td">최근 5년 이내 입원, 수술, 계속 7일이상 치료, 계속 30일이상 투약 이력이 없습니다. (통과)</td></tr>`;
        } else {
            stdEval.hospItems5y.forEach(h => {
                html += `
                    <tr data-period="5y_treat" class="row-check-needed">
                        <td style="font-weight:700; color:#dc2626;">${h.treatmentStartDate}</td>
                        <td style="font-weight:600;">${h.primaryDxCode} (${h.primaryDxName})</td>
                        <td><span class="point-tag tag-warn">5년내 입원</span></td>
                        <td style="text-align:center;">${h.numberVisitDays}일</td>
                        <td>${h.medicalCenter}</td>
                        <td style="text-align:center;"><span class="point-tag tag-warn">고지필수</span></td>
                    </tr>
                `;
            });
            stdEval.surgItems5y.forEach(s => {
                html += `
                    <tr data-period="5y_treat" class="row-check-needed">
                        <td style="font-weight:700; color:#dc2626;">${s.treatmentStartDate}</td>
                        <td style="font-weight:600;">${s.codeName}</td>
                        <td><span class="point-tag tag-warn">5년내 수술(제왕절개포함)</span></td>
                        <td style="text-align:center;">1일</td>
                        <td>${s.medicalCenter}</td>
                        <td style="text-align:center;"><span class="point-tag tag-warn">고지필수</span></td>
                    </tr>
                `;
            });
            stdEval.treat7dItems.forEach(t => {
                html += `
                    <tr data-period="5y_treat" class="row-check-needed">
                        <td style="font-weight:700; color:#dc2626;">${t.startDate} ~ ${t.lastDate}</td>
                        <td style="font-weight:600;">${t.code} (${t.name})</td>
                        <td><span class="point-tag tag-warn">동일원인 계속 7일이상 치료</span></td>
                        <td style="text-align:center; font-weight:700; color:#dc2626;">${t.continuousDays}일</td>
                        <td>${t.hospital}</td>
                        <td style="text-align:center;"><span class="point-tag tag-warn">고지필수</span></td>
                    </tr>
                `;
            });
            stdEval.drug30dItems.forEach(dr => {
                html += `
                    <tr data-period="5y_treat" class="row-check-needed">
                        <td style="font-weight:700; color:#dc2626;">${dr.startDate} ~ ${dr.lastDate}</td>
                        <td style="font-weight:600;">${dr.name} (${dr.efficacy || '처방약'})</td>
                        <td><span class="point-tag tag-warn">동일원인 계속 30일이상 투약</span></td>
                        <td style="text-align:center; font-weight:700; color:#dc2626;">${dr.continuousDays}일</td>
                        <td>${dr.hospital}</td>
                        <td style="text-align:center;"><span class="point-tag tag-warn">고지필수</span></td>
                    </tr>
                `;
            });
        }

        // [4. 최근 5년 11대 중대질병] + 직장/항문질환 실손 전용 구분
        html += `<tr class="group-header-row" data-period-group="5y_11dis"><td colspan="6" style="background:#eff6ff; font-weight:800;">4. [최근 5년 이내] 11대 중대질병 (※ 직장·항문 관련질환은 실손의료비 가입 시에만 해당)</td></tr>`;
        if (stdEval.dis11Items.length === 0 && stdEval.dis11IndemnityOnly.length === 0) {
            html += `<tr data-period="5y_11dis"><td colspan="6" class="clean-pass-td">최근 5년 이내 11대 중대질병 및 직장·항문 관련질환 이력이 없습니다. (통과)</td></tr>`;
        } else {
            stdEval.dis11Items.forEach(d => {
                html += `
                    <tr data-period="5y_11dis" class="row-check-needed">
                        <td style="font-weight:700; color:#dc2626;">${d.treatmentStartDate}</td>
                        <td style="font-weight:700;">[${d.diseaseCategory}] ${d.primaryDxCode} (${d.primaryDxName})</td>
                        <td><span class="point-tag tag-warn">11대 중대질병</span></td>
                        <td style="text-align:center;">-</td>
                        <td>${d.medicalCenter}</td>
                        <td style="text-align:center;"><span class="point-tag tag-warn">고지필수</span></td>
                    </tr>
                `;
            });
            stdEval.dis11IndemnityOnly.forEach(d => {
                html += `
                    <tr data-period="5y_11dis" class="row-check-needed">
                        <td style="font-weight:700; color:#d97706;">${d.treatmentStartDate}</td>
                        <td style="font-weight:700;">[직장·항문질환] ${d.primaryDxCode} (${d.primaryDxName})</td>
                        <td><span class="point-tag tag-pass">실손의료비 가입 시 해당</span></td>
                        <td style="text-align:center;">-</td>
                        <td>${d.medicalCenter}</td>
                        <td style="text-align:center;"><span class="point-tag tag-warn">실손만 고지</span></td>
                    </tr>
                `;
            });
        }

        stdTableTbody.innerHTML = html;
        const stdDetailBox = document.getElementById('stdDetailSection');
        if (stdDetailBox) stdDetailBox.style.display = '';
    }

    // 5) TAB 3 유병자(간편심사) 상세 점검표 (#simTableTbody)
    const simTableTbody = document.getElementById('simTableTbody');
    if (simTableTbody) {
        let sHtml = '';
        sHtml += `<tr class="group-header-row" data-period-group="3m"><td colspan="6" style="background:#ecfdf5; font-weight:800;">1. 최근 3개월 이내 입원·수술·추가검사(재검사) 필요 소견</td></tr>`;
        if (simEval.findings3m === 0) {
            sHtml += `<tr data-cat="3m"><td colspan="6" class="clean-pass-td">최근 3개월 이내 입원·수술·추가검사 소견이 없습니다. (통과)</td></tr>`;
        } else {
            [...simEval.hosp3m, ...simEval.surg3m, ...simEval.retest3m].forEach(it => {
                sHtml += `
                    <tr data-cat="3m" class="row-check-needed">
                        <td style="font-weight:700; color:#dc2626;">${it.treatmentStartDate}</td>
                        <td style="font-weight:600;">${it.codeName || `${it.primaryDxCode} (${it.primaryDxName})`}</td>
                        <td>3개월 내 입원/수술/재검소견</td>
                        <td style="text-align:center;">1일</td>
                        <td>${it.medicalCenter}</td>
                        <td style="text-align:center;"><span class="point-tag tag-warn">고지확인</span></td>
                    </tr>
                `;
            });
        }

        sHtml += `<tr class="group-header-row" data-period-group="5y_hosp"><td colspan="6" style="background:#ecfdf5; font-weight:800;">2. 최근 2년 / 5년 이내 질병·상해 입원 및 수술 이력 (플랜 선택 기준)</td></tr>`;
        if (simEval.hospSurg5y === 0) {
            sHtml += `<tr data-cat="5y_hosp"><td colspan="6" class="clean-pass-td">최근 5년 이내 입원 및 수술 이력이 없습니다. (3.5.5 가능)</td></tr>`;
        } else {
            simEval.hospItems5y.forEach(h => {
                sHtml += `
                    <tr data-cat="5y_hosp" class="row-check-needed">
                        <td style="font-weight:700; color:#dc2626;">${h.treatmentStartDate}</td>
                        <td style="font-weight:600;">${h.primaryDxCode} (${h.primaryDxName})</td>
                        <td>입원 이력</td>
                        <td style="text-align:center;">${h.numberVisitDays}일</td>
                        <td>${h.medicalCenter}</td>
                        <td style="text-align:center;"><span class="point-tag tag-warn">경과기간 확인</span></td>
                    </tr>
                `;
            });
            simEval.surgItems5y.forEach(s => {
                sHtml += `
                    <tr data-cat="5y_hosp" class="row-check-needed">
                        <td style="font-weight:700; color:#dc2626;">${s.treatmentStartDate}</td>
                        <td style="font-weight:600;">${s.codeName}</td>
                        <td>수술 이력</td>
                        <td style="text-align:center;">1일</td>
                        <td>${s.medicalCenter}</td>
                        <td style="text-align:center;"><span class="point-tag tag-warn">경과기간 확인</span></td>
                    </tr>
                `;
            });
        }

        sHtml += `<tr class="group-header-row" data-period-group="5y_6dis"><td colspan="6" style="background:#ecfdf5; font-weight:800;">3. 최근 5년 이내 6대 중대질병 (암·협심증·심근경색·심장판막증·간경화·뇌졸중)</td></tr>`;
        if (simEval.dis6Items.length === 0) {
            sHtml += `<tr data-cat="5y_6dis"><td colspan="6" class="clean-pass-td">최근 5년 이내 6대 중대질병 진단·입원·수술 이력이 없습니다. (통과)</td></tr>`;
        } else {
            simEval.dis6Items.forEach(d => {
                sHtml += `
                    <tr data-cat="5y_6dis" class="row-check-needed">
                        <td style="font-weight:700; color:#dc2626;">${d.treatmentStartDate}</td>
                        <td style="font-weight:700;">[${d.diseaseCategory}] ${d.primaryDxCode} (${d.primaryDxName})</td>
                        <td>6대 중대질병</td>
                        <td style="text-align:center;">-</td>
                        <td>${d.medicalCenter}</td>
                        <td style="text-align:center;"><span class="point-tag tag-warn">고지필수</span></td>
                    </tr>
                `;
            });
        }

        simTableTbody.innerHTML = sHtml;
        const simDetailBox = document.getElementById('simDetailSection');
        if (simDetailBox) simDetailBox.style.display = '';
    }

    // 6) TAB 4 치아보험 상세 점검표 (#denTableTbody)
    const denTableTbody = document.getElementById('denTableTbody');
    if (denTableTbody) {
        let dHtml = '';
        dHtml += `<tr class="group-header-row" data-period-group="denture"><td colspan="6" style="background:#f8fafc; font-weight:800;">1. 틀니(의치) 치료·착용 이력</td></tr>`;
        dHtml += denEval.dentureItems.length === 0
            ? `<tr data-cat="denture"><td colspan="6" class="clean-pass-td">틀니(의치) 기록이 없습니다. (0건)</td></tr>`
            : denEval.dentureItems.map(i => `<tr data-cat="denture" class="row-check-needed"><td>${i.treatmentStartDate}</td><td>${i.primaryDxCode} (${i.primaryDxName})</td><td>틀니 점검</td><td>1일</td><td>${i.medicalCenter}</td><td><span class="point-tag tag-warn">고지필요</span></td></tr>`).join('');

        dHtml += `<tr class="group-header-row" data-period-group="cavity"><td colspan="6" style="background:#f8fafc; font-weight:800;">2. 최근 1년 이내 충치(치아우식증) 치료</td></tr>`;
        dHtml += denEval.cavityItems.length === 0
            ? `<tr data-cat="cavity"><td colspan="6" class="clean-pass-td">최근 1년 이내 충치 치료 내역이 없습니다. (0건)</td></tr>`
            : denEval.cavityItems.map(i => `<tr data-cat="cavity" class="row-check-needed"><td>${i.treatmentStartDate}</td><td>${i.primaryDxCode} (${i.primaryDxName})</td><td>1년내 충치치료</td><td>${i.numberVisitDays}일</td><td>${i.medicalCenter}</td><td><span class="point-tag tag-warn">고지필요</span></td></tr>`).join('');

        dHtml += `<tr class="group-header-row" data-period-group="perio"><td colspan="6" style="background:#f8fafc; font-weight:800;">3. 최근 5년 이내 치주질환 수술·발치</td></tr>`;
        dHtml += denEval.perioItems.length === 0
            ? `<tr data-cat="perio"><td colspan="6" class="clean-pass-td">최근 5년 이내 치주수술 및 발치 내역이 없습니다. (0건)</td></tr>`
            : denEval.perioItems.map(i => `<tr data-cat="perio" class="row-check-needed"><td>${i.treatmentStartDate}</td><td>${i.codeName}</td><td>5년내 치주수술/발치</td><td>1일</td><td>${i.medicalCenter}</td><td><span class="point-tag tag-warn">고지필요</span></td></tr>`).join('');

        denTableTbody.innerHTML = dHtml;
        const denDetailBox = document.getElementById('denDetailSection');
        if (denDetailBox) denDetailBox.style.display = '';
    }

    // 7) 백엔드 Gemini AI 정밀 브리핑 비동기 호출
    requestAiUnderwritingBriefing({
        patientName: cleanName,
        standard: stdEval,
        simple: {
            pass: simEval.pass,
            grade: simEval.grade,
            desc: simEval.desc,
            findings3m: simEval.findings3m,
            hospSurg5y: simEval.hospSurg5y,
            hospSurg2y: simEval.hospSurg2y,
            dis6Items: simEval.dis6Items
        }
    });
}

// ========================================================
// 11. 원본 JSON 진단 모달
// ========================================================
function showNhisDiagnostics() {
    const modal = document.getElementById('nhisDiagModal');
    const jsonView = document.getElementById('nhisDiagJsonView');
    const raw = localStorage.getItem('LAST_NHIS_RAW_RESPONSE');
    if (!raw) {
        notifyUser('최근 조회된 통신 데이터가 없습니다. 먼저 [샘플 데이터 테스트] 또는 [간편인증 심사 시작]을 실행해주세요.', 'info');
        return;
    }
    try {
        if (jsonView) jsonView.textContent = JSON.stringify(JSON.parse(raw), null, 2);
    } catch (e) {
        if (jsonView) jsonView.textContent = raw;
    }
    if (modal) modal.style.display = 'flex';
}

function closeNhisDiagModal() {
    const modal = document.getElementById('nhisDiagModal');
    if (modal) modal.style.display = 'none';
}

function copyNhisDiagJson() {
    const jsonView = document.getElementById('nhisDiagJsonView');
    if (!jsonView || !jsonView.textContent) return;
    navigator.clipboard.writeText(jsonView.textContent).then(() => {
        notifyUser('수신된 원본 JSON 전문이 클립보드에 복사되었습니다.', 'success');
    });
}

// 전역 바인딩
window.switchResultStyle = switchResultStyle;
window.switchMainTab = switchMainTab;
window.filterStandard = filterStandard;
window.selectStdPeriod = selectStdPeriod;
window.filterSimple = filterSimple;
window.filterDental = filterDental;
window.filterDrugs = filterDrugs;
window.filterAllMedical = filterAllMedical;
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
