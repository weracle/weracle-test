/**
- 위라클랩(WERACLE LAB) AI 언더라이팅 실전 심사·통합 엔진 (고도화 완성본)
- 1. 파편 데이터 사건 단위 병합:
-    - inOutpatient:'입원' 정확 감지 및 동일 에피소드 입원·수술 1건 통합 (포괄수가 중복 제거)
-    - 병원 방문 vs 약국 조제 분리로 통원일수 2배 뻥튀기 원천 차단
-    - 동일일자 병원 원외처방 + 약국 조제 중복 약제 자동 통합
-    - 심평원 상병코드 A/B 접두어 자동 정제 (예: AJ101 -> J10.1)
- 2. 실전 청약 전략 보드:
-    - 표준체 vs 간편심사(3.5.5 / 3.4.5 / 3.3.5 / 3.2.5 / 3.1.5) 연도별 정밀 매칭
-    - 일반심사 숨은 리스크(정신건강/신경안정제, 응급실/심장·영상 정밀검사, 장기투약) 자동 경고
-    - 청약서 질문별 O/X 요약표 및 원클릭 [고지문구 복사] 지원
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

// 0. 심사 결과 보기 방식 전환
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

// 날짜 파싱 및 포맷 헬퍼
function parseUwDate(dateStr) {
    const digits = String(dateStr || '').replace(/[^0-9]/g, '');
    if (digits.length < 8) return null;
    const y = Number(digits.substring(0, 4));
    const m = Number(digits.substring(4, 6));
    const d = Number(digits.substring(6, 8));
    if (!y || m < 1 || m > 12 || d < 1 || d > 31) return null;
    return new Date(y, m - 1, d);
}

function formatLocalDate(dt) {
    if (!(dt instanceof Date) || isNaN(dt)) return '-';
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function normalizeDateDisplay(dateStr) {
    const dt = parseUwDate(dateStr);
    return dt ? formatLocalDate(dt) : String(dateStr || '-');
}

// 심평원 상병코드 정제 (AJ101 -> J10.1, AS519 -> S51.9, '$' -> '-')
function normalizeKcdCode(rawCode) {
    const raw = String(rawCode || '').trim().toUpperCase();
    if (!raw || raw === '$' || raw === '-' || raw === 'NULL') return '-';
    let stripped = raw;
    if (/^[AB][A-Z][0-9]{2}/.test(stripped)) {
        stripped = stripped.substring(1);
    }
    if (/^[A-Z][0-9]{3,}$/.test(stripped)) {
        return stripped.substring(0, 3) + '.' + stripped.substring(3);
    }
    return stripped;
}

function normalizeDxName(rawName) {
    const nm = String(rawName || '').trim();
    if (!nm || nm === '해당없음' || nm === '$') return '약국 조제 / 상병미기재';
    return nm.replace(/^\((양방|한방)\)\s*/, '').trim();
}

// 약국 행 여부 판별 (병원 실제 통원일수 왜곡 방지 핵심)
function isPharmacyRecord(item) {
    const center = String(item.medicalCenter || '').trim();
    const filled = String(item.prescriptionFilled || '').trim();
    if (filled === '처방조제') return true;
    return /약국$/.test(center) || center.includes('약국');
}

// 의료기관 방문 요약 '7(25)' -> '내원 7일 (처방포함 25일)' 가독성 변환
function formatOrgDaysLabel(val) {
    const s = String(val || '').trim();
    const m = s.match(/^(\d+)\((\d+)\)$/);
    if (m) {
        const visit = Number(m[1]);
        const rx = Number(m[2]);
        if (visit > 0 && rx > 0) return `입원/내원 ${visit}일 (외래/처방 ${rx}회)`;
        if (visit > 0) return `입원 ${visit}일`;
        return `외래/조제 ${rx}회`;
    }
    return `${s || 1}회`;
}

// 3개월 투약 중 추가 고지 대상 5대 특별약물 판별 (한글 + 영문 성분명 완벽 대응)
function detectFiveMajorDrug(drug) {
    const text = [drug.medicineName, drug.componentName, drug.efficacy].filter(Boolean).join(' ').toLowerCase();
    if (/혈압강하제|항고혈압|혈압약|암로디핀|발사르탄|텔미사르탄|로사르탄|칸데사르탄|올메사르탄|피마사르탄|네비볼롤|카르베딜롤|아테놀롤|니페디핀|딜티아젬|amlodipine|valsartan|telmisartan|losartan|candesartan|olmesartan|fimasartan|nebivolol|carvedilol|atenolol|nifedipine|diltiazem/.test(text)) {
        return '혈압강하제';
    }
    if (/신경안정제|항불안|알프라졸람|디아제팜|로라제팜|클로나제팜|부스피론|에티졸람|토피소팜|alprazolam|diazepam|lorazepam|clonazepam|buspirone|etizolam|tofisopam/.test(text)) {
        return '신경안정제';
    }
    if (/수면제|수면유도|졸피뎀|트리아졸람|에스조피클론|독세핀|쿠에티아핀|멜라토닌|zolpidem|triazolam|eszopiclone|doxepin|quetiapine/.test(text)) {
        return '수면제';
    }
    if (/각성제|흥분제|메틸페니데이트|모다피닐|아모다피닐|아토목세틴|암페타민|methylphenidate|modafinil|armodafinil|atomoxetine|amphetamine/.test(text)) {
        return '각성제(흥분제)';
    }
    if (/진통제|해열진통|소염진통|nsaid|아세트아미노펜|이부프로펜|덱시부프로펜|록소프로펜|나프록센|세레콕시브|멜록시캄|아세클로페낙|트라마돌|펠루비프로펜|잘토프로펜|케토롤락|울트라셋|파라마셋|타세놀|이알펜|펜잘|부루펜|세토펜|시너젯|엔시트라|펜타닐|acetaminophen|ibuprofen|dexibuprofen|loxoprofen|naproxen|celecoxib|meloxicam|aceclofenac|tramadol|pelubiprofen|zaltoprofen|ketorolac|fentanyl/.test(text)) {
        return '진통제';
    }
    return null;
}

// 일반심사 시 인수 거절/서류 보완 주의가 필요한 정신건강·신경계 주의약물 감지
function detectUnderwritingSensitiveDrug(drug) {
    const text = [drug.medicineName, drug.componentName].filter(Boolean).join(' ').toLowerCase();
    if (/플루옥세틴|에스시탈로프람|설트랄린|파록세틴|벤라팍신|둘록세틴|미르타자핀|트라조돈|부프로피온|푸록틴|fluoxetine|escitalopram|sertraline|paroxetine|venlafaxine|duloxetine|mirtazapine|trazodone|bupropion/.test(text)) {
        return '항우울/정신건강계 약물';
    }
    if (/에티졸람|로라제팜|알프라졸람|디아제팜|클로나제팜|졸피뎀|데파스|아티반|etizolam|lorazepam|alprazolam|diazepam|clonazepam|zolpidem/.test(text)) {
        return '신경안정/수면계 약물';
    }
    if (/프레가발린|가바펜틴|카발린|가바틴|pregabalin|gabapentin/.test(text)) {
        return '신경병증성 통증약물';
    }
    return null;
}

// 약물 효능 한글 자동 추론 (원본에 efficacy가 비어 있을 때 설계사 가독성 향상)
function inferDrugPurpose(medName, compName, rawEfficacy) {
    if (rawEfficacy && rawEfficacy !== '전문의 처방약' && rawEfficacy !== '-') return rawEfficacy;
    const special = detectFiveMajorDrug({ medicineName: medName, componentName: compName });
    if (special) return special;
    const sens = detectUnderwritingSensitiveDrug({ medicineName: medName, componentName: compName });
    if (sens) return sens;
    const t = `${medName || ''} ${compName || ''}`.toLowerCase();
    if (/oseltamivir|한미플루|타미플루/.test(t)) return '항바이러스제(독감)';
    if (/amoxicillin|cefaclor|cefuroxime|cefpodoxime|cefradine|cefazolin|cephazedone|clarithromycin|gentamicin|아목시실린|세파|클래리|항생/.test(t)) return '항생제';
    if (/esomeprazole|rabeprazole|lansoprazole|dexlansoprazole|pantoprazole|famotidine|lafutidine|rebamipide|mosapride|almagate|alginate|넥시움|덱실란트|가스모틴|모사|레바|파모티딘|스토가|글립타이드|위장/.test(t)) return '위장관·역류성식도염약';
    if (/montelukast|rupatadine|bepotastine|levocetirizine|chlorpheniramine|levodropropizine|erdosteine|pseudoephedrine|루키오|루파핀|베리맥|코푸|시네츄라|호흡기|비염/.test(t)) return '호흡기·알레르기약';
    if (/eperisone|에페리손|뮤렉스|에페론|엑소페린/.test(t)) return '근이완제';
    if (/ferrous|훼로바|철분/.test(t)) return '빈혈치료제(철분)';
    if (/folic|폴산|엽산/.test(t)) return '엽산·조혈제';
    if (/dexamethasone|methylprednisolone|프레나|덱사메타손/.test(t)) return '부신피질호르몬(스테로이드)';
    return '전문의 처방약';
}

// 치과 진료/처치 판별
function isDentalItem(item) {
    const dept = String(item.diagDept || '').toUpperCase();
    const center = String(item.medicalCenter || '').toUpperCase();
    const code = String(item.cleanCode || item.primaryDxCode || '').toUpperCase().replace(/\./g, '');
    const name = String(item.codeName || item.cleanDxName || item.primaryDxName || item.medicineName || '').toUpperCase();
    const detail = String(item.medicalDetails || '').toUpperCase();

    if (dept.includes('치과') || center.includes('치과')) return true;
    if (/^K0[0-8]/.test(code)) return true;
    const kws = ['치아', '치주', '치은', '발치', '근관', '신경치료', '레진', '인레이', '크라운', '임플란트', '치석제거', '스케일링', '발수', '우식', '틀니', '의치', '치조'];
    return kws.some(kw => name.includes(kw) || detail.includes(kw));
}

// 동일 원인 기준 '계속하여' 치료/투약 일수 계산 (동일일자 중복 합산 방지 포함)
function findContinuousEpisodes(records, getDateFn, getDaysFn, minDays) {
    // 같은 날짜에 여러 줄이 찍혀 있어도 하루 최대 일수만 인정 (중복 뻥튀기 원천 차단)
    const byDateMap = new Map();
    records.forEach(r => {
        const dt = getDateFn(r);
        if (!(dt instanceof Date) || isNaN(dt)) return;
        const dKey = formatLocalDate(dt);
        const days = Math.max(0, Number(getDaysFn(r) || 0));
        if (!byDateMap.has(dKey) || byDateMap.get(dKey).days < days) {
            byDateMap.set(dKey, { raw: r, dt, days: Math.max(1, days) });
        }
    });

    const sorted = Array.from(byDateMap.values()).sort((a, b) => a.dt - b.dt);
    if (sorted.length === 0) return [];

    const episodes = [];
    let cur = {
        start: sorted[0].dt,
        end: sorted[0].dt,
        totalDays: sorted[0].days,
        visitCount: 1,
        items: [sorted[0].raw]
    };

    for (let i = 1; i < sorted.length; i++) {
        const prev = sorted[i - 1];
        const curr = sorted[i];
        // 이전 처방/치료 일수를 감안해 흐름이 이어지면(45일 이내 재방문) 연속 치료 에피소드로 묶음
        const allowedGap = Math.max(35, Math.min(95, prev.days + 15));
        const gapDays = Math.round((curr.dt - prev.dt) / (1000 * 60 * 60 * 24));
        if (gapDays <= allowedGap) {
            cur.end = curr.dt;
            cur.totalDays += curr.days;
            cur.visitCount += 1;
            cur.items.push(curr.raw);
        } else {
            episodes.push(cur);
            cur = {
                start: curr.dt,
                end: curr.dt,
                totalDays: curr.days,
                visitCount: 1,
                items: [curr.raw]
            };
        }
    }
    episodes.push(cur);
    return episodes.filter(ep => ep.totalDays >= minDays);
}

// 2~6. 서브 탭 필터링 함수들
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
            r.style.display = isGroupHeader ? ((rowPeriodGroup === key) ? '' : 'none') : ((rowPeriod === key) ? '' : 'none');
        });
    }
}
const selectStdPeriod = filterStandard;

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
            r.style.display = isGroupHeader ? ((rowPeriodGroup === key) ? '' : 'none') : ((cat === key) ? '' : 'none');
        });
    }
}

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
            r.style.display = isGroupHeader ? ((groupKey === key) ? '' : 'none') : ((rowCat === key) ? '' : 'none');
        });
    }
}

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
            if (td) td.innerText = '주의약물 또는 30일 이상 고지 대상 투약 내역이 없습니다.';
        }
    }
}

function filterAllMedical(key, btn) {
    if (btn && btn.parentElement) {
        btn.parentElement.querySelectorAll('.sub-pill').forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
    }

    const basicCount = (window._currentHospitalVisitList || []).length;
    const metricEl = document.getElementById('medResMetricNum');
    const secDetail = document.getElementById('secMedDetail');
    const secOrgs = document.getElementById('secMedOrgs');
    const boxOrgs = document.getElementById('medOrgs');

    if (key === 'all') {
        if (metricEl) {
            metricEl.innerText = `실제 병·의원 ${basicCount}건`;
            metricEl.style.color = 'var(--brand-primary)';
        }
        document.querySelectorAll('#medBasic tbody tr, #medDetail tbody tr').forEach(r => { r.style.display = ''; });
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
            metricEl.innerText = `${warnCnt}건 주요확인`;
            metricEl.style.color = warnCnt > 0 ? '#dc2626' : 'var(--brand-primary)';
        }
        if (secOrgs) secOrgs.style.display = 'none';
        if (boxOrgs) boxOrgs.style.display = 'none';
    }
}

// ========================================================
// 7. 건보공단 간편인증 및 /api/nhis 통신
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
    if (window.NHIS_API_URL) return window.NHIS_API_URL;
    return '/api/nhis';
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
        resData = JSON.parse(text.trim());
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

    if (btnVer) btnVer.style.display = 'none';
    if (statusBox) statusBox.style.display = 'block';
    if (btnReq) { btnReq.disabled = true; btnReq.innerText = '인증 및 5년 조회 중...'; }

    let sec = 0;
    if (statusTitle) statusTitle.innerText = `스마트폰 ${orgCd.toUpperCase()} 앱에서 인증 서명을 완료해주세요! (0초)`;
    if (statusDesc) {
        statusDesc.innerText = '서명을 완료하시면 최근 5년 전체 진료·투약·주상병코드를 사건 단위로 통합 분석합니다.';
    }

    const uiTimer = setInterval(() => {
        sec += 1;
        if (statusTitle) {
            statusTitle.innerText = sec < 15
                ? `스마트폰 ${orgCd.toUpperCase()} 앱에서 인증 서명을 완료해주세요! (${sec}초)`
                : `최근 5년 전체 병력 수집 및 사건별 통합 분석 중... (${sec}초 경과)`;
        }
    }, 1000);

    try {
        const resp = await fetch(getUnderwritingApiUrl(), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                serviceType: 'nhis',
                name,
                ssn1,
                ssn2,
                mobileNo: phone,
                loginOrgCd: orgCd
            })
        });

        const rawText = await resp.text();
        if (!resp.ok) {
            throw new Error(`서버 응답 오류 (HTTP ${resp.status})`);
        }

        let resData;
        try {
            resData = JSON.parse(rawText.trim());
        } catch (parseErr) {
            throw new Error(`데이터 수신 중 연결이 종료되었습니다 (${sec}초 경과). 다시 시도해주세요.`);
        }

        try {
            localStorage.setItem('LAST_NHIS_RAW_RESPONSE', JSON.stringify(resData));
            localStorage.setItem('LAST_NHIS_PATIENT_NAME', name);
        } catch (e) {}

        const common = resData.data?.common || resData.common || {};
        if (resData.success === false || common.errYn === 'Y') {
            throw new Error((common.errMsg || '인증이 완료되지 않았거나 데이터 조회에 실패했습니다.').replace(/<\/?br\s*\/?>/gi, '\n'));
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

        renderUnderwritingData(dataObj, name);
        closeAuthModal();
        notifyUser(`${name} 님의 5년 병력 통합 및 AI 청약 전략 분석이 완료되었습니다.`, 'success');
    } catch (err) {
        if (statusTitle) statusTitle.innerText = '조회 오류';
        if (statusDesc) statusDesc.innerText = err.message;
        notifyUser(err.message, 'error');
    } finally {
        clearInterval(uiTimer);
        if (btnReq) {
            btnReq.disabled = false;
            btnReq.innerText = '1단계: 간편인증 요청';
        }
    }
}

async function verifyNhisAndAnalyze() {
    return requestNhisAuth();
}

// 직전 조회 데이터(localStorage) 재인증 없이 즉시 다시 분석·렌더링하는 편의 함수
function reloadLastNhisData() {
    const raw = localStorage.getItem('LAST_NHIS_RAW_RESPONSE');
    if (!raw) {
        notifyUser('저장된 최근 조회 데이터가 없습니다. 먼저 간편인증 조회를 실행해주세요.', 'warning');
        return;
    }
    try {
        const parsed = JSON.parse(raw);
        let dataObj = parsed.data || parsed;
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
        const savedName = localStorage.getItem('LAST_NHIS_PATIENT_NAME') || '최근조회 고객';
        renderUnderwritingData(dataObj, savedName);
        closeAuthModal();
        notifyUser('직전에 조회된 실제 공단 원본 데이터를 사건 단위로 재분석했습니다.', 'success');
    } catch (e) {
        notifyUser('저장된 데이터 로드 중 오류가 발생했습니다: ' + e.message, 'error');
    }
}

// 시연용 샘플 데이터
function loadSampleUnderwritingData() {
    const patientName = document.getElementById('uAuthName')?.value?.trim() || '홍길동';
    const today = new Date();
    const fmt = (offsetMonths, day = 12) => {
        const d = new Date(today.getFullYear(), today.getMonth() - offsetMonths, day);
        return formatLocalDate(d);
    };

    const sampleData = {
        personalCareInfoList: [
            { medicalCenter: '서울성심내과의원', daysHsptTrtm: '0(3)', medicalExpensesIPaid: '46000', amtBenefited: '108000', totalMedicalExpenses: '154000' },
            { medicalCenter: '강남정밀검진센터', daysHsptTrtm: '0(1)', medicalExpensesIPaid: '65000', amtBenefited: '120000', totalMedicalExpenses: '185000' },
            { medicalCenter: '연세항외과의원', daysHsptTrtm: '0(2)', medicalExpensesIPaid: '32000', amtBenefited: '74000', totalMedicalExpenses: '106000' }
        ],
        basicMedicalTreatmentInfoList: [
            {
                treatmentStartDate: fmt(1, 18),
                medicalCenter: '서울성심내과의원',
                diagDept: '내과',
                inOutpatient: '외래',
                primaryDxCode: 'AI10',
                primaryDxName: '(양방)본태성(원발성) 고혈압',
                numberVisitDays: '1',
                medicalExpensesIPaid: '15200',
                amtBenefited: '35400',
                totalMedicalExpenses: '50600'
            },
            {
                treatmentStartDate: fmt(7, 10),
                medicalCenter: '강남정밀검진센터',
                diagDept: '영상의학과',
                inOutpatient: '외래',
                primaryDxCode: 'AR932',
                primaryDxName: '(양방)간 및 담도의 이상소견',
                numberVisitDays: '1',
                medicalExpensesIPaid: '65000',
                amtBenefited: '120000',
                totalMedicalExpenses: '185000'
            },
            {
                treatmentStartDate: fmt(26, 5),
                medicalCenter: '연세항외과의원',
                diagDept: '외과',
                inOutpatient: '외래',
                primaryDxCode: 'AK602',
                primaryDxName: '(양방)상세불명의 항문열구(치열)',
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
                prescriptionFilled: '처방조제',
                medicineName: '암로디핀베실산염정5mg',
                componentName: 'Amlodipine Besylate',
                singleDose: '1',
                singleDoseCount: '1',
                totalDosingDays: '30',
                efficacy: '혈압강하제'
            }
        ]
    };

    renderUnderwritingData(sampleData, patientName);
    closeAuthModal();
    notifyUser(`시연용 샘플 데이터(${patientName} 님)가 로드되었습니다.`, 'info');
}

// ========================================================
// 8. 사건 단위 데이터 병합 및 알릴의무 정밀 판정 엔진
// ========================================================
function evaluateAllUnderwritingRules(hospitalBasicList, detailList, dedupDrugList) {
    const now = new Date();
    const d3m = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate());
    const d1y = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
    const d2y = new Date(now.getFullYear() - 2, now.getMonth(), now.getDate());
    const d3y = new Date(now.getFullYear() - 3, now.getMonth(), now.getDate());
    const d4y = new Date(now.getFullYear() - 4, now.getMonth(), now.getDate());
    const d5y = new Date(now.getFullYear() - 5, now.getMonth(), now.getDate());

    // [1] 최근 3개월 이내 사건 단위 병합 (병원 통원 + 처방일수 + 5대 약물 통합)
    const raw3mVisits = hospitalBasicList.filter(b => {
        const dt = parseUwDate(b.treatmentStartDate);
        return dt && dt >= d3m && dt <= now && !isDentalItem(b);
    });
    const raw3mDrugs = dedupDrugList.filter(dr => {
        const dt = parseUwDate(dr.treatmentStartDate);
        return dt && dt >= d3m && dt <= now && !isDentalItem(dr);
    });
    const specialDrugs3m = raw3mDrugs
        .map(dr => ({ ...dr, specialCategory: detectFiveMajorDrug(dr) }))
        .filter(dr => Boolean(dr.specialCategory));

    // 3개월 방문을 질환(코드 앞 3자리) 또는 날짜 단위로 깔끔하게 묶기
    const episodes3mMap = new Map();
    raw3mVisits.forEach(v => {
        const key = `${v.cleanCode !== '-' ? v.cleanCode : v.cleanDxName}`;
        if (!episodes3mMap.has(key)) {
            episodes3mMap.set(key, {
                code: v.cleanCode,
                name: v.cleanDxName,
                hospitals: new Set([v.medicalCenter]),
                inOutpatient: v.inOutpatient,
                visitDays: Number(v.numberVisitDays || 1),
                firstDate: v.treatmentStartDate,
                lastDate: v.treatmentStartDate,
                maxDrugDays: 0,
                specialDrugs: new Set()
            });
        } else {
            const ep = episodes3mMap.get(key);
            ep.hospitals.add(v.medicalCenter);
            ep.visitDays += Number(v.numberVisitDays || 1);
            if (v.treatmentStartDate < ep.firstDate) ep.firstDate = v.treatmentStartDate;
            if (v.treatmentStartDate > ep.lastDate) ep.lastDate = v.treatmentStartDate;
        }
    });

    raw3mDrugs.forEach(dr => {
        const days = Number(dr.totalDosingDays || 0);
        const sp = detectFiveMajorDrug(dr);
        // 같은 날짜 방문 에피소드에 처방일수 연결
        let matched = false;
        episodes3mMap.forEach(ep => {
            if (dr.treatmentStartDate >= ep.firstDate && dr.treatmentStartDate <= ep.lastDate) {
                ep.maxDrugDays = Math.max(ep.maxDrugDays, days);
                if (sp) ep.specialDrugs.add(`${sp}(${dr.medicineName.split('_')[0]})`);
                matched = true;
            }
        });
        if (!matched && episodes3mMap.size > 0) {
            const firstEp = episodes3mMap.values().next().value;
            firstEp.maxDrugDays = Math.max(firstEp.maxDrugDays, days);
            if (sp) firstEp.specialDrugs.add(`${sp}(${dr.medicineName.split('_')[0]})`);
        }
    });

    const mergedEpisodes3m = Array.from(episodes3mMap.values()).map(ep => ({
        ...ep,
        dateLabel: ep.firstDate === ep.lastDate ? ep.firstDate : `${ep.firstDate} ~ ${ep.lastDate}`,
        hospitalLabel: Array.from(ep.hospitals).join(', '),
        specialDrugLabel: Array.from(ep.specialDrugs).join(', ')
    }));

    // [2] 정밀검사 내역 추출 (1년 이내 고지대상 vs 1~5년 전 참고용 분리 & 동일일자·동일병원 병합)
    const examRegex = /조직검사|생검|FORCEPS|세침흡인|천자|초음파|내시경|결장경|전산화단층|자기공명|부하심전도|심초음파|추가검사|재검사|정밀검사|(^|[^a-zA-Z])(CT|MRI|MRA|PET)([^a-zA-Z]|$)/i;
    const examExcludeRegex = /세척·소독료|관리료|진찰료|영상저장및전송|PACS|회송료|선별료|안압측정|굴절및조절|세극등/i;

    const mergeExamsByDay = (list) => {
        const map = new Map();
        list.forEach(d => {
            const key = `${d.treatmentStartDate}|${d.medicalCenter}`;
            const cleanExamName = String(d.codeName || '').replace(/_.*$/, '').trim();
            if (!map.has(key)) {
                map.set(key, {
                    treatmentStartDate: d.treatmentStartDate,
                    medicalCenter: d.medicalCenter,
                    examNames: new Set([cleanExamName]),
                    medicalDetails: d.medicalDetails
                });
            } else {
                map.get(key).examNames.add(cleanExamName);
            }
        });
        return Array.from(map.values()).map(x => ({
            treatmentStartDate: x.treatmentStartDate,
            medicalCenter: x.medicalCenter,
            codeName: Array.from(x.examNames).join(', '),
            medicalDetails: x.medicalDetails,
            totalDosingDays: 1
        }));
    };

    const rawExams1y = detailList.filter(d => {
        const dt = parseUwDate(d.treatmentStartDate);
        if (!dt || dt < d1y || dt > now || isDentalItem(d) || isPharmacyRecord(d)) return false;
        const text = `${d.codeName || ''} ${d.medicalDetails || ''}`;
        return examRegex.test(text) && !examExcludeRegex.test(text);
    });
    const mergedExams1y = mergeExamsByDay(rawExams1y);
    const additionalRetest1y = [];
    const routineFollowup1y = [];
    mergedExams1y.forEach(ex => {
        if (/추적관찰|정기검사|정기검진|단순경과/.test(ex.codeName)) routineFollowup1y.push(ex);
        else additionalRetest1y.push(ex);
    });

    // 1년은 지났지만 5년 이내에 시행된 주요 정밀검사 (내시경 생검, CT, 심초음파 등 - 일반심사 참고용)
    const rawPastMajorExams = detailList.filter(d => {
        const dt = parseUwDate(d.treatmentStartDate);
        if (!dt || dt < d5y || dt >= d1y || isDentalItem(d) || isPharmacyRecord(d)) return false;
        const text = `${d.codeName || ''} ${d.medicalDetails || ''}`;
        return examRegex.test(text) && !examExcludeRegex.test(text);
    });
    const pastMajorExams5y = mergeExamsByDay(rawPastMajorExams);

    // [3] 최근 5년 이내 입원 (inOutpatient === '입원' 정확 반영 + 포괄수가 분리청구 1건 병합!)
    const rawHosp5y = hospitalBasicList.filter(b => {
        const dt = parseUwDate(b.treatmentStartDate);
        if (!dt || dt < d5y || dt > now || isDentalItem(b)) return false;
        return String(b.inOutpatient || '').includes('입원') || String(b.diagDept || '').includes('입원');
    });

    // 같은 병원 14일 이내 연속 입원 행(예: 06-30 입원 7일 + 07-06 포괄수가 입원 0일)을 1건으로 병합
    const sortedHosp = [...rawHosp5y].sort((a, b) => a.treatmentStartDate.localeCompare(b.treatmentStartDate));
    const mergedHosp5y = [];
    sortedHosp.forEach(h => {
        const dt = parseUwDate(h.treatmentStartDate);
        const days = Number(h.numberVisitDays || 0);
        const prev = mergedHosp5y[mergedHosp5y.length - 1];
        if (prev && prev.medicalCenter === h.medicalCenter) {
            const prevEndDt = parseUwDate(prev.endDate);
            const gap = Math.round((dt - prevEndDt) / (1000 * 60 * 60 * 24));
            if (gap <= 14) {
                prev.endDate = h.treatmentStartDate;
                prev.totalDays = Math.max(1, prev.totalDays + days);
                return;
            }
        }
        mergedHosp5y.push({
            treatmentStartDate: h.treatmentStartDate,
            endDate: h.treatmentStartDate,
            medicalCenter: h.medicalCenter,
            diagDept: h.diagDept,
            cleanCode: h.cleanCode,
            cleanDxName: h.cleanDxName,
            totalDays: Math.max(1, days)
        });
    });

    // [4] 최근 5년 이내 수술 (수술재료/관리료 제외 + 포괄수가 중복 기재 1건 압축!)
    const surgIncludeRegex = /수술|성형술|절제술|봉합술|결찰술|제왕절개|적출술|고정술|치환술|이식술|절개술|소작술|내시경하.*절제/;
    const surgExcludeRegex = /수술후처치|치료후처치|후처치|단순처치|수술실\s*환자\s*안전관리료|수술팩|소독|세척|치석제거|관리료|진찰료|마취|판독료|부목|SPLINT|BAND|SUTURE|NYLON|ETHILON|VICRYL|POLYSORB|ELECTRODE|PENCILS|FORCEPS|INFUSER|PCA|회복관리료|드레싱/i;

    const rawSurg5y = detailList.filter(d => {
        const dt = parseUwDate(d.treatmentStartDate);
        if (!dt || dt < d5y || dt > now || isDentalItem(d) || isPharmacyRecord(d)) return false;
        const codeNm = String(d.codeName || '').trim();
        if (!codeNm || codeNm === 'null') return false;
        if (surgExcludeRegex.test(codeNm)) return false;
        return surgIncludeRegex.test(codeNm);
    });

    // 같은 병원 14일 이내 입원·수술 에피소드의 중복 수술명을 1건의 사건으로 압축
    const sortedSurg = [...rawSurg5y].sort((a, b) => a.treatmentStartDate.localeCompare(b.treatmentStartDate));
    const mergedSurg5y = [];
    sortedSurg.forEach(s => {
        const dt = parseUwDate(s.treatmentStartDate);
        const cleanSurgName = String(s.codeName || '').trim();
        const prev = mergedSurg5y[mergedSurg5y.length - 1];
        if (prev && prev.medicalCenter === s.medicalCenter) {
            const prevDt = parseUwDate(prev.endDate);
            const gap = Math.round((dt - prevDt) / (1000 * 60 * 60 * 24));
            if (gap <= 14) {
                prev.endDate = s.treatmentStartDate;
                prev.surgNames.add(cleanSurgName);
                return;
            }
        }
        // 해당 날짜의 상병명 매칭
        const matchedBasic = hospitalBasicList.find(b =>
            b.medicalCenter === s.medicalCenter &&
            Math.abs((parseUwDate(b.treatmentStartDate) - dt) / (1000 * 60 * 60 * 24)) <= 10
        );
        mergedSurg5y.push({
            treatmentStartDate: s.treatmentStartDate,
            endDate: s.treatmentStartDate,
            medicalCenter: s.medicalCenter,
            surgNames: new Set([cleanSurgName]),
            dxInfo: matchedBasic ? `${matchedBasic.cleanCode} (${matchedBasic.cleanDxName})` : ''
        });
    });

    const finalSurgList5y = mergedSurg5y.map(s => ({
        treatmentStartDate: s.treatmentStartDate,
        medicalCenter: s.medicalCenter,
        codeName: Array.from(s.surgNames).join(' · '),
        dxInfo: s.dxInfo
    }));

    // [5] 동일 원인 계속 7일 이상 치료 (약국 행 완전 배제! 순수 병·의원 입원/통원만 정확 합산)
    const diseaseGroups = {};
    hospitalBasicList.forEach(b => {
        const dt = parseUwDate(b.treatmentStartDate);
        if (!dt || dt < d5y || dt > now || isDentalItem(b)) return;
        const baseCode = b.cleanCode !== '-' ? b.cleanCode.split('.')[0] : b.cleanDxName;
        if (!baseCode || baseCode === '-') return;
        if (!diseaseGroups[baseCode]) {
            diseaseGroups[baseCode] = {
                code: b.cleanCode,
                name: b.cleanDxName,
                hospitals: new Set(),
                records: []
            };
        }
        diseaseGroups[baseCode].hospitals.add(b.medicalCenter);
        diseaseGroups[baseCode].records.push(b);
    });

    const treat7d5y = [];
    Object.values(diseaseGroups).forEach(g => {
        findContinuousEpisodes(
            g.records,
            r => parseUwDate(r.treatmentStartDate),
            r => Math.max(0, Number(r.numberVisitDays || 0)),
            7
        ).forEach(ep => {
            const epHospitals = Array.from(new Set(ep.items.map(i => i.medicalCenter))).join(', ');
            treat7d5y.push({
                code: g.code,
                name: g.name,
                hospital: epHospitals || Array.from(g.hospitals).join(', '),
                continuousDays: ep.totalDays,
                startDate: formatLocalDate(ep.start),
                lastDate: formatLocalDate(ep.end)
            });
        });
    });
    treat7d5y.sort((a, b) => b.lastDate.localeCompare(a.lastDate));

    // [6] 동일 원인 계속 30일 이상 투약 (동일일자 병원처방+약국조제 중복 완벽 제거 후 성분별 합산!)
    // 입원 중 주사/수액(1일짜리)은 제외하고 실제 투약일수 합산
    const drugGroups = {};
    dedupDrugList.forEach(dr => {
        const dt = parseUwDate(dr.treatmentStartDate);
        if (!dt || dt < d5y || dt > now || isDentalItem(dr)) return;
        const compKey = String(
            dr.componentName && dr.componentName !== '-'
                ? dr.componentName.toLowerCase().replace(/\(.*?\)/g, '').trim()
                : dr.medicineName.split('_')[0]
        );
        if (!compKey || /sodium chloride|dextrose|oxygen|simethicone|benoxinate/.test(compKey)) return;

        if (!drugGroups[compKey]) {
            drugGroups[compKey] = {
                name: dr.medicineName.split('_')[0],
                componentName: dr.componentName,
                purpose: dr.purpose,
                sensitiveTag: detectUnderwritingSensitiveDrug(dr),
                hospitals: new Set(),
                records: []
            };
        }
        if (!isPharmacyRecord(dr)) drugGroups[compKey].hospitals.add(dr.medicalCenter);
        drugGroups[compKey].records.push(dr);
    });

    const drug30d5y = [];
    Object.values(drugGroups).forEach(g => {
        findContinuousEpisodes(
            g.records,
            r => parseUwDate(r.treatmentStartDate),
            r => Number(r.totalDosingDays || 1),
            30
        ).forEach(ep => {
            // 같은 치료 에피소드의 대표 병원명 매칭
            const epCenters = Array.from(new Set(ep.items.map(i => i.prescribingHospital || i.medicalCenter)));
            drug30d5y.push({
                name: g.name,
                purpose: g.purpose,
                sensitiveTag: g.sensitiveTag,
                hospital: epCenters.slice(0, 2).join(', '),
                continuousDays: ep.totalDays,
                startDate: formatLocalDate(ep.start),
                lastDate: formatLocalDate(ep.end)
            });
        });
    });

    // 같은 기간·같은 목적 약물(예: 위장약 3종 동시 처방)이 너무 많으면 가독성 있게 최신순 정렬
    drug30d5y.sort((a, b) => b.lastDate.localeCompare(a.lastDate));

    // [7] 최근 5년 이내 11대 중대질병 (직장·항문 관련질환은 실손의료비만 분리)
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
    const seen11 = new Set();
    hospitalBasicList.forEach(b => {
        const dt = parseUwDate(b.treatmentStartDate);
        if (!dt || dt < d5y || dt > now) return;
        const plainCode = b.cleanCode.replace(/\./g, '');
        const dxName = b.cleanDxName;
        for (const def of critical11Defs) {
            const hit = def.regex.test(plainCode) || (Array.isArray(def.keywords) && def.keywords.some(k => dxName.includes(k)));
            if (hit) {
                const uniq = `${def.id}|${b.cleanCode}`;
                if (seen11.has(uniq)) break;
                seen11.add(uniq);
                const entry = {
                    treatmentStartDate: b.treatmentStartDate,
                    diseaseId: def.id,
                    diseaseCategory: def.label,
                    primaryDxCode: b.cleanCode,
                    primaryDxName: dxName,
                    medicalCenter: b.medicalCenter,
                    indemnityOnly: def.indemnityOnly
                };
                if (def.indemnityOnly) dis11IndemnityOnly.push(entry);
                else dis11General.push(entry);
                break;
            }
        }
    });

    // [8] 일반심사(표준체) 시 주의해야 할 숨은 지뢰(인수거절/서류보완 유발 요인) 자동 진단
    const hiddenWarnings = [];
    const sensitiveLongDrugs = drug30d5y.filter(d => Boolean(d.sensitiveTag));
    if (sensitiveLongDrugs.length > 0) {
        const desc = sensitiveLongDrugs.map(d => `${d.name}(${d.sensitiveTag}, 총 ${d.continuousDays}일 / ${d.startDate}~${d.lastDate})`).join(', ');
        hiddenWarnings.push(`[약물 인수주의] 5년 내 30일 이상 투약 중 심사 민감 약물 포함: ${desc} → 일반심사 고지 시 인수거절 또는 정신과·신경계 부담보/보완 가능성 높음`);
    }
    const erVisits = hospitalBasicList.filter(b => String(b.diagDept || '').includes('응급'));
    if (erVisits.length >= 2) {
        hiddenWarnings.push(`[응급실·정밀검사 이력] 5년 내 응급의학과 내원 ${erVisits.length}회(${erVisits[0].cleanDxName} 등) 확인 → 30일 투약·입원 고지와 맞물릴 경우 일반심사에서 정밀검사 결과지 요구 가능성 있음`);
    }
    const suspGlaucoma = hospitalBasicList.find(b => /H40/.test(b.cleanCode) || b.cleanDxName.includes('녹내장'));
    if (suspGlaucoma) {
        hiddenWarnings.push(`[안과 의심소견 참고] ${suspGlaucoma.treatmentStartDate} ${suspGlaucoma.medicalCenter} '${suspGlaucoma.cleanDxName}(${suspGlaucoma.cleanCode})' 기록 존재`);
    }

    const stdPass = (
        mergedEpisodes3m.length === 0 &&
        additionalRetest1y.length === 0 &&
        mergedHosp5y.length === 0 &&
        finalSurgList5y.length === 0 &&
        treat7d5y.length === 0 &&
        drug30d5y.length === 0 &&
        dis11General.length === 0
    );

    // [9] 유병자(간편심사) 연도별 최적 플랜 정밀 매칭 (3.5.5 -> 3.4.5 -> 3.3.5 -> 3.2.5 -> 3.1.5)
    const hosp3m = mergedHosp5y.filter(h => parseUwDate(h.treatmentStartDate) >= d3m);
    const surg3m = finalSurgList5y.filter(s => parseUwDate(s.treatmentStartDate) >= d3m);
    const retest3m = additionalRetest1y.filter(r => parseUwDate(r.treatmentStartDate) >= d3m);
    const findings3m = hosp3m.length + surg3m.length + retest3m.length;

    const hasHospSurgIn = (sinceDate) =>
        mergedHosp5y.some(h => parseUwDate(h.endDate || h.treatmentStartDate) >= sinceDate) ||
        finalSurgList5y.some(s => parseUwDate(s.treatmentStartDate) >= sinceDate);

    const hs5y = hasHospSurgIn(d5y);
    const hs4y = hasHospSurgIn(d4y);
    const hs3y = hasHospSurgIn(d3y);
    const hs2y = hasHospSurgIn(d2y);
    const hs1y = hasHospSurgIn(d1y);

    const sixIds = new Set(['cancer', 'leukemia', 'angina', 'ami', 'valve', 'cirrhosis', 'stroke']);
    const dis6Items = dis11General.filter(d => sixIds.has(d.diseaseId));

    let simGrade = '3.5.5 무고지 가능';
    let simDesc = '최근 3개월 의사소견 · 5년 입원/수술 · 5년 6대질병 모두 해당 없음 → 보험료가 가장 저렴한 3.5.5 초경증 간편플랜 통과 가능!';
    let simPass = true;

    if (findings3m > 0) {
        simGrade = '3개월 경과 후 진행 권장';
        simDesc = '최근 3개월 이내 입원·수술·추가검사 소견이 존재합니다. 치료 종결 후 3개월 경과 시점에 청약하거나 유병자 개별심사를 권장합니다.';
        simPass = false;
    } else if (dis6Items.length > 0) {
        simGrade = '3.1.5 / 유병자 고지심사';
        simDesc = `최근 5년 내 6대 중대질병(${dis6Items.map(d => d.diseaseCategory).join(', ')}) 이력이 있어 해당 질환 고지 또는 완치 경과기간 플랜 검토가 필요합니다.`;
        simPass = false;
    } else if (!hs5y) {
        simGrade = '3.5.5 무고지 통과';
        simPass = true;
    } else if (!hs4y) {
        simGrade = '3.4.5 / 3.3.5 무고지 통과';
        simDesc = '입원·수술 이력이 만 4년을 경과했습니다! → [3.4.5] 또는 [3.3.5] 간편플랜 선택 시 과거 입원·수술·30일투약 모두 무고지(No)로 깔끔하게 통과됩니다.';
        simPass = true;
    } else if (!hs3y) {
        simGrade = '3.3.5 / 3.2.5 무고지 통과';
        simDesc = '최근 3년 이내 입원·수술 없음 충족! → [3.3.5] 또는 [3.2.5] 간편플랜 선택 시 입원·수술 무고지 통과 가능합니다.';
        simPass = true;
    } else if (!hs2y) {
        simGrade = '3.2.5 무고지 통과';
        simDesc = '최근 2년 이내 입원·수술 없음 충족! → [3.2.5] 간편플랜 선택 시 입원·수술 무고지 통과 가능합니다.';
        simPass = true;
    } else if (!hs1y) {
        simGrade = '3.1.5 무고지 통과';
        simDesc = '최근 1년 이내 입원·수술 없음 충족! → [3.1.5] 초간편 플랜으로 무고지 통과 가능합니다.';
        simPass = true;
    } else {
        simGrade = '3.0.5 초간편 / 고지심사';
        simDesc = '최근 1년 이내 입원·수술 이력이 존재하여 3.0.5 플랜 또는 입원·수술 고지 후 심사를 권장합니다.';
        simPass = false;
    }

    // 전략적 최종 추천 트랙 결정 (일반심사 vs 간편심사 유불리 비교)
    let strategicRecommendation = '';
    if (stdPass) {
        strategicRecommendation = '건강체(표준체) 1순위 청약 가능 (모든 고지항목 통과)';
    } else if (simPass && (mergedHosp5y.length > 0 || finalSurgList5y.length > 0 || sensitiveLongDrugs.length > 0 || drug30d5y.length >= 3)) {
        strategicRecommendation = `일반심사보다 [${simGrade.replace(' 무고지 통과', '')}] 간편심사 청약 유리! (입원·수술·장기투약 무고지 통과)`;
    } else {
        strategicRecommendation = `건강체 고지 청약(부담보 감안) vs [${simGrade.replace(' 무고지 통과', '')}] 보험료·인수조건 비교 추천`;
    }

    // [10] 청약서 복사용 텍스트 자동 생성
    const stdCopyLines = [];
    if (mergedEpisodes3m.length > 0) {
        mergedEpisodes3m.forEach(ep => {
            stdCopyLines.push(`[3개월내 진료/투약] ${ep.dateLabel} | ${ep.name}(${ep.code}) | ${ep.hospitalLabel} | ${ep.inOutpatient} ${ep.visitDays}일, 처방 ${ep.maxDrugDays}일${ep.specialDrugLabel ? ` (주의약물: ${ep.specialDrugLabel})` : ''} (완치)`);
        });
    }
    additionalRetest1y.forEach(ex => {
        stdCopyLines.push(`[1년내 추가/정밀검사] ${ex.treatmentStartDate} | ${ex.codeName} | ${ex.medicalCenter}`);
    });
    mergedHosp5y.forEach(h => {
        const matchSurg = finalSurgList5y.find(s => s.medicalCenter === h.medicalCenter && Math.abs((parseUwDate(s.treatmentStartDate) - parseUwDate(h.treatmentStartDate)) / 86400000) <= 14);
        stdCopyLines.push(`[5년내 입원${matchSurg ? '·수술' : ''}] ${h.treatmentStartDate} | ${h.cleanDxName}(${h.cleanCode}) | ${h.medicalCenter} | 입원 ${h.totalDays}일${matchSurg ? ` / 수술: ${matchSurg.codeName}` : ''} (치료종결)`);
    });
    finalSurgList5y.forEach(s => {
        const alreadyInHosp = mergedHosp5y.some(h => h.medicalCenter === s.medicalCenter && Math.abs((parseUwDate(s.treatmentStartDate) - parseUwDate(h.treatmentStartDate)) / 86400000) <= 14);
        if (!alreadyInHosp) {
            stdCopyLines.push(`[5년내 수술] ${s.treatmentStartDate} | ${s.codeName} ${s.dxInfo} | ${s.medicalCenter}`);
        }
    });
    treat7d5y.forEach(t => {
        stdCopyLines.push(`[5년내 7일이상 치료] ${t.startDate}~${t.lastDate} | ${t.name}(${t.code}) | ${t.hospital} | 총 ${t.continuousDays}일`);
    });
    drug30d5y.forEach(dr => {
        stdCopyLines.push(`[5년내 30일이상 투약] ${dr.startDate}~${dr.lastDate} | ${dr.name}(${dr.purpose}) | ${dr.hospital} | 총 ${dr.continuousDays}일`);
    });
    dis11General.forEach(d => {
        stdCopyLines.push(`[5년내 11대질병] ${d.treatmentStartDate} | ${d.diseaseCategory} - ${d.primaryDxName}(${d.primaryDxCode}) | ${d.medicalCenter}`);
    });
    if (stdCopyLines.length === 0) stdCopyLines.push('일반심사(건강체) 계약전 알릴의무 해당사항 없음 (전체 아니오)');

    const simCopyLines = [];
    if (findings3m === 0 && simPass) {
        simCopyLines.push(`[추천: ${simGrade}] 3개월 내 입원·수술·추가검사 소견 없음 / 해당 경과기간 내 입원·수술·6대질병 해당사항 없음 → 전 항목 '아니오(무고지)' 청약 가능`);
        if (mergedEpisodes3m.length > 0) {
            simCopyLines.push(`※ 참고: 최근 3개월 내 단순 외래(${mergedEpisodes3m.map(e => `${e.name}`).join(', ')})는 입원·수술·추가검사 소견이 아니므로 간편심사 고지 제외 대상 (단, 의사 추가검사 소견 유무만 고객 확인)`);
        }
    } else {
        if (findings3m > 0) simCopyLines.push(`[3개월내 소견 확인] 입원/수술/재검 ${findings3m}건 확인 필요`);
        dis6Items.forEach(d => simCopyLines.push(`[5년내 6대질병] ${d.treatmentStartDate} ${d.primaryDxName}(${d.primaryDxCode})`));
    }

    // [11] 치아보험 3대 항목 판정
    const dentureItems = [];
    const cavityItems = [];
    const perioItems = [];

    hospitalBasicList.forEach(b => {
        const dt = parseUwDate(b.treatmentStartDate);
        const plainCode = b.cleanCode.replace(/\./g, '');
        const dxName = b.cleanDxName;
        if (dxName.includes('틀니') || dxName.includes('의치')) dentureItems.push(b);
        if (dt && dt >= d1y && (plainCode.startsWith('K02') || dxName.includes('우식') || dxName.includes('충치'))) cavityItems.push(b);
    });

    detailList.forEach(d => {
        const dt = parseUwDate(d.treatmentStartDate);
        if (!dt || dt < d5y) return;
        const combo = `${d.codeName || ''} ${d.medicalDetails || ''}`;
        if (/후처치/.test(combo)) return;
        if (/치주소파술|치은박리|구강내소염수술|치은절제|(치주.*수술)|(치주.*발치)/.test(combo)) perioItems.push(d);
    });

    return {
        strategicRecommendation,
        hiddenWarnings,
        pastMajorExams5y,
        copyTextStandard: stdCopyLines.join('\n'),
        copyTextSimple: simCopyLines.join('\n'),
        stdEval: {
            pass: stdPass,
            episodes3m: mergedEpisodes3m,
            items3m: raw3mVisits,
            drugs3m: raw3mDrugs,
            specialDrugs3m,
            items1y: additionalRetest1y,
            followup1y: routineFollowup1y,
            hospItems5y: mergedHosp5y,
            surgItems5y: finalSurgList5y,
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
            hospSurg5y: mergedHosp5y.length + finalSurgList5y.length,
            hospSurg2y: hs2y ? 1 : 0,
            dis6Items,
            hospItems5y: mergedHosp5y,
            surgItems5y: finalSurgList5y,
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
// 9. 실전 청약 전략 보드 렌더링 및 원클릭 복사
// ========================================================
function copyUwText(mode) {
    const text = mode === 'simple' ? (window._copyTextSimple || '') : (window._copyTextStandard || '');
    if (!text) {
        notifyUser('복사할 고지 요약 문구가 없습니다.', 'warning');
        return;
    }
    navigator.clipboard.writeText(text).then(() => {
        notifyUser(`${mode === 'simple' ? '간편심사' : '일반심사'} 청약 고지 요약문이 클립보드에 복사되었습니다!`, 'success');
    });
}

function renderExecutiveActionBoard(fullEval, aiData = null) {
    const tabSummary = document.getElementById('tabSummary');
    if (!tabSummary) return;

    let board = document.getElementById('uwExecutiveBoard');
    if (!board) {
        board = document.createElement('div');
        board.id = 'uwExecutiveBoard';
        board.style.marginBottom = '20px';
        tabSummary.insertBefore(board, tabSummary.firstChild);
    }

    const { stdEval, simEval, strategicRecommendation, hiddenWarnings } = fullEval;
    const headline = aiData?.finalHeadline || strategicRecommendation;
    const trackBadge = aiData?.recommendedTrack || (stdEval.pass ? '건강체(표준체) 추천' : simEval.grade);
    const whyText = aiData?.whyThisTrack || simEval.desc;
    const risks = (Array.isArray(aiData?.hiddenRisks) && aiData.hiddenRisks.length > 0)
        ? aiData.hiddenRisks
        : hiddenWarnings;

    if (aiData?.copyReadyStandard) window._copyTextStandard = aiData.copyReadyStandard;
    if (aiData?.copyReadySimple) window._copyTextSimple = aiData.copyReadySimple;

    // 질문지별 O/X 한눈에 보기 행 구성
    const row3m = stdEval.episodes3m.length === 0
        ? `<span style="color:#059669; font-weight:700;">아니오 (해당 없음)</span>`
        : stdEval.episodes3m.map(e => `<b>${e.dateLabel}</b> ${e.name}(${e.code}) · ${e.hospitalLabel} (${e.inOutpatient} ${e.visitDays}일, 약 ${e.maxDrugDays}일${e.specialDrugLabel ? ` / <span style="color:#dc2626;">${e.specialDrugLabel}</span>` : ''})`).join('<br>');

    const row1y = stdEval.items1y.length === 0
        ? `<span style="color:#059669; font-weight:700;">아니오 (최근 1년 내 추가·재검사 없음)</span>`
        : stdEval.items1y.map(x => `<b>${x.treatmentStartDate}</b> ${x.codeName} (${x.medicalCenter})`).join('<br>');

    const hospSurgCombined = [];
    stdEval.hospItems5y.forEach(h => {
        const matchS = stdEval.surgItems5y.find(s => s.medicalCenter === h.medicalCenter && Math.abs((parseUwDate(s.treatmentStartDate) - parseUwDate(h.treatmentStartDate)) / 86400000) <= 14);
        hospSurgCombined.push(`<b>${h.treatmentStartDate}</b> ${h.cleanDxName}(${h.cleanCode}) · ${h.medicalCenter} — <span style="color:#dc2626; font-weight:700;">입원 ${h.totalDays}일${matchS ? ` + 수술(${matchS.codeName})` : ''}</span>`);
    });
    stdEval.surgItems5y.forEach(s => {
        const already = stdEval.hospItems5y.some(h => h.medicalCenter === s.medicalCenter && Math.abs((parseUwDate(s.treatmentStartDate) - parseUwDate(h.treatmentStartDate)) / 86400000) <= 14);
        if (!already) hospSurgCombined.push(`<b>${s.treatmentStartDate}</b> 수술(${s.codeName}) · ${s.medicalCenter}`);
    });
    const row5yHospSurg = hospSurgCombined.length === 0
        ? `<span style="color:#059669; font-weight:700;">아니오 (5년 내 입원·수술 없음)</span>`
        : hospSurgCombined.join('<br>') + (simEval.pass && hospSurgCombined.length > 0 ? `<div style="margin-top:4px; color:#059669; font-size:12px; font-weight:700;">💡 단, [${simEval.grade}] 선택 시 경과기간 충족으로 고지 제외(무고지 통과)!</div>` : '');

    const row5yLong = (stdEval.treat7dItems.length === 0 && stdEval.drug30dItems.length === 0)
        ? `<span style="color:#059669; font-weight:700;">아니오 (해당 없음)</span>`
        : [
            stdEval.treat7dItems.length > 0
                ? `<div><b>• 7일이상 치료(${stdEval.treat7dItems.length}건):</b> ${stdEval.treat7dItems.map(t => `${t.name}(${t.code}, ${t.continuousDays}일)`).join(', ')}</div>`
                : '',
            stdEval.drug30dItems.length > 0
                ? `<div><b>• 30일이상 투약(${stdEval.drug30dItems.length}종):</b> ${stdEval.drug30dItems.slice(0, 6).map(d => `${d.name}(${d.purpose} ${d.continuousDays}일)`).join(', ')}${stdEval.drug30dItems.length > 6 ? ` 외 ${stdEval.drug30dItems.length - 6}종` : ''}</div>`
                : '',
            `<div style="margin-top:4px; color:#059669; font-size:12px; font-weight:700;">💡 간편심사(3.N.5) 청약 시에는 '7일 통원·30일 투약' 질문 자체가 없어 전량 무고지!</div>`
        ].filter(Boolean).join('');

    const row11Dis = (stdEval.dis11Items.length === 0 && stdEval.dis11IndemnityOnly.length === 0)
        ? `<span style="color:#059669; font-weight:700;">아니오 (암·뇌·심·고혈압·당뇨·간경화 등 해당 없음)</span>`
        : [
            ...stdEval.dis11Items.map(d => `<span style="color:#dc2626; font-weight:700;">[${d.diseaseCategory}]</span> ${d.treatmentStartDate} ${d.primaryDxName}(${d.primaryDxCode})`),
            ...stdEval.dis11IndemnityOnly.map(d => `<span style="color:#d97706; font-weight:700;">[실손만 고지]</span> ${d.treatmentStartDate} ${d.primaryDxName}(${d.primaryDxCode})`)
        ].join('<br>');

    board.innerHTML = `
        <div style="background:#ffffff; border:2px solid #113f67; border-radius:16px; padding:22px 24px; box-shadow:0 8px 24px rgba(17,63,103,0.08);">
            <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:12px; padding-bottom:14px; border-bottom:1px solid #e2e8f0;">
                <div>
                    <div style="display:inline-flex; align-items:center; gap:8px; margin-bottom:6px;">
                        <span style="background:#113f67; color:#00e6f6; font-size:12px; font-weight:800; padding:4px 10px; border-radius:999px;">AI 최종 청약 결론</span>
                        <span style="background:#ecfdf5; color:#047857; border:1px solid #a7f3d0; font-size:12px; font-weight:800; padding:4px 10px; border-radius:999px;">추천: ${trackBadge}</span>
                    </div>
                    <div style="font-size:18px; font-weight:800; color:#0f172a; line-height:1.4;">${headline}</div>
                </div>
                <div style="display:flex; gap:8px; flex-wrap:wrap;">
                    <button type="button" onclick="reloadLastNhisData()" style="background:#f8fafc; color:#334155; border:1px solid #cbd5e1; padding:8px 12px; border-radius:8px; font-size:12px; font-weight:700; cursor:pointer;">최근 조회 다시분석</button>
                    <button type="button" onclick="copyUwText('standard')" style="background:#eff6ff; color:#1d4ed8; border:1px solid #bfdbfe; padding:8px 13px; border-radius:8px; font-size:12px; font-weight:800; cursor:pointer;">일반심사 고지문 복사</button>
                    <button type="button" onclick="copyUwText('simple')" style="background:#113f67; color:#ffffff; border:none; padding:8px 14px; border-radius:8px; font-size:12px; font-weight:800; cursor:pointer;">추천 간편플랜 요약 복사</button>
                </div>
            </div>

            <div style="margin-top:14px; background:#f8fafc; border-radius:10px; padding:13px 16px; font-size:13.5px; color:#334155; line-height:1.6;">
                <b style="color:#113f67;">• 핵심 판단 근거:</b> ${whyText}
            </div>

            ${risks.length > 0 ? `
                <div style="margin-top:12px; background:#fef2f2; border:1px solid #fecaca; border-radius:10px; padding:12px 16px; font-size:13px; color:#991b1b; line-height:1.6;">
                    <div style="font-weight:800; margin-bottom:4px;">⚠️ 일반심사(건강체) 청약 시 꼭 체크할 숨은 리스크</div>
                    ${risks.map(r => `<div>• ${r}</div>`).join('')}
                </div>
            ` : ''}

            <div style="margin-top:16px;">
                <div style="font-size:13.5px; font-weight:800; color:#1e293b; margin-bottom:8px;">📋 청약서 알릴의무 항목별 사건 통합 요약 (중복 제거 완료)</div>
                <div style="overflow-x:auto;">
                    <table style="width:100%; border-collapse:collapse; font-size:13px;">
                        <thead>
                            <tr style="background:#f1f5f9; color:#334155; text-align:left;">
                                <th style="padding:9px 12px; border:1px solid #e2e8f0; width:210px;">청약서 질문 항목</th>
                                <th style="padding:9px 12px; border:1px solid #e2e8f0; width:90px; text-align:center;">일반심사</th>
                                <th style="padding:9px 12px; border:1px solid #e2e8f0;">사건별 통합 내역 및 실무 가이드</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td style="padding:10px 12px; border:1px solid #e2e8f0; font-weight:700;">1. 최근 3개월 이내<br><span style="font-size:11px; color:#64748b; font-weight:500;">진찰·검사·투약·5대약물</span></td>
                                <td style="padding:10px 12px; border:1px solid #e2e8f0; text-align:center; font-weight:800; color:${stdEval.episodes3m.length > 0 ? '#dc2626' : '#059669'};">${stdEval.episodes3m.length > 0 ? '예 (고지)' : '아니오'}</td>
                                <td style="padding:10px 12px; border:1px solid #e2e8f0; line-height:1.55;">${row3m}</td>
                            </tr>
                            <tr>
                                <td style="padding:10px 12px; border:1px solid #e2e8f0; font-weight:700;">2. 최근 1년 이내<br><span style="font-size:11px; color:#64748b; font-weight:500;">추가검사·재검사</span></td>
                                <td style="padding:10px 12px; border:1px solid #e2e8f0; text-align:center; font-weight:800; color:${stdEval.items1y.length > 0 ? '#dc2626' : '#059669'};">${stdEval.items1y.length > 0 ? '예 (고지)' : '아니오'}</td>
                                <td style="padding:10px 12px; border:1px solid #e2e8f0; line-height:1.55;">${row1y}</td>
                            </tr>
                            <tr>
                                <td style="padding:10px 12px; border:1px solid #e2e8f0; font-weight:700;">3. 최근 5년 이내<br><span style="font-size:11px; color:#64748b; font-weight:500;">입원 · 수술(제왕절개 포함)</span></td>
                                <td style="padding:10px 12px; border:1px solid #e2e8f0; text-align:center; font-weight:800; color:${hospSurgCombined.length > 0 ? '#dc2626' : '#059669'};">${hospSurgCombined.length > 0 ? '예 (고지)' : '아니오'}</td>
                                <td style="padding:10px 12px; border:1px solid #e2e8f0; line-height:1.55;">${row5yHospSurg}</td>
                            </tr>
                            <tr>
                                <td style="padding:10px 12px; border:1px solid #e2e8f0; font-weight:700;">4. 최근 5년 이내<br><span style="font-size:11px; color:#64748b; font-weight:500;">계속 7일치료 · 30일투약</span></td>
                                <td style="padding:10px 12px; border:1px solid #e2e8f0; text-align:center; font-weight:800; color:${(stdEval.treat7dItems.length + stdEval.drug30dItems.length) > 0 ? '#dc2626' : '#059669'};">${(stdEval.treat7dItems.length + stdEval.drug30dItems.length) > 0 ? '예 (고지)' : '아니오'}</td>
                                <td style="padding:10px 12px; border:1px solid #e2e8f0; line-height:1.55;">${row5yLong}</td>
                            </tr>
                            <tr>
                                <td style="padding:10px 12px; border:1px solid #e2e8f0; font-weight:700;">5. 최근 5년 이내<br><span style="font-size:11px; color:#64748b; font-weight:500;">11대 중대질병 (실손 항문포함)</span></td>
                                <td style="padding:10px 12px; border:1px solid #e2e8f0; text-align:center; font-weight:800; color:${stdEval.dis11Items.length > 0 ? '#dc2626' : '#059669'};">${stdEval.dis11Items.length > 0 ? '예 (고지)' : '아니오'}</td>
                                <td style="padding:10px 12px; border:1px solid #e2e8f0; line-height:1.55;">${row11Dis}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
}

// ========================================================
// 10. 백엔드 Gemini AI 언더라이팅 전략 브리핑 호출
// ========================================================
async function requestAiUnderwritingBriefing(payload, fullEval) {
    const stdStatus = document.getElementById('aiStdStatus');
    const stdSummary = document.getElementById('aiStdSummary');
    const stdDetails = document.getElementById('aiStdDetails');
    const simStatus = document.getElementById('aiSimStatus');
    const simSummary = document.getElementById('aiSimSummary');
    const simDetails = document.getElementById('aiSimDetails');

    if (stdStatus) { stdStatus.className = 'point-tag tag-pass'; stdStatus.innerText = 'AI 전략 수립 중...'; }
    if (simStatus) { simStatus.className = 'point-tag tag-pass'; simStatus.innerText = 'AI 플랜 매칭 중...'; }

    try {
        const res = await callUnderwritingApi({
            action: 'ai_analyze',
            analysisPayload: payload
        });
        const ai = res.aiResult || {};

        // 상단 실전 청약 전략 보드에 AI 결론 반영
        renderExecutiveActionBoard(fullEval, ai);

        if (stdStatus) {
            stdStatus.className = payload.standard.pass ? 'point-tag tag-pass' : 'point-tag tag-warn';
            stdStatus.innerText = payload.standard.pass ? 'AI 판정: 표준체 가능' : 'AI 판정: 고지·보완 주의';
        }
        if (simStatus) {
            simStatus.className = payload.simple.pass ? 'point-tag tag-pass' : 'point-tag tag-warn';
            stdStatus && (simStatus.innerText = `AI 추천: ${ai.recommendedTrack || payload.simple.grade}`);
        }

        if (stdSummary) stdSummary.innerText = ai.standardSummary || '일반심사(건강체) 알릴의무 항목 점검이 완료되었습니다.';
        if (stdDetails) {
            stdDetails.innerHTML = [
                ai.threeMonthsNote ? `<div style="margin-bottom:4px;"><b>• [최근 3개월]:</b> ${ai.threeMonthsNote}</div>` : '',
                ai.oneYearNote ? `<div style="margin-bottom:4px;"><b>• [최근 1년]:</b> ${ai.oneYearNote}</div>` : '',
                ai.fiveYearsNote ? `<div><b>• [최근 5년]:</b> ${ai.fiveYearsNote}</div>` : ''
            ].filter(Boolean).join('');
        }

        if (simSummary) simSummary.innerText = ai.simpleSummary || payload.simple.desc;
        if (simDetails) {
            const plans = Array.isArray(ai.simpleCandidatePlans) && ai.simpleCandidatePlans.length > 0
                ? ai.simpleCandidatePlans.join(' / ')
                : payload.simple.grade;
            const diseases = Array.isArray(ai.simpleDisclosureDiseases) && ai.simpleDisclosureDiseases.length > 0
                ? ai.simpleDisclosureDiseases.join(', ')
                : '해당 추천 플랜 기준 별도 고지 대상 없음';
            simDetails.innerHTML = `
                <div style="margin-bottom:4px;"><b>• 최적 가입 가능 플랜:</b> <span style="color:#059669; font-weight:800;">${plans}</span></div>
                <div><b>• 청약 시 고지사항:</b> <span style="color:#dc2626; font-weight:700;">${diseases}</span></div>
            `;
        }
    } catch (err) {
        if (stdStatus) stdStatus.innerText = '규칙 엔진 판정 완료';
        if (simStatus) simStatus.innerText = payload.simple.grade;
        console.warn('[AI Underwriting Fallback]', err.message);
    }
}

// ========================================================
// 11. 전체 화면 테이블·요약 카드 통합 렌더링
// ========================================================
function renderUnderwritingData(data, patientName) {
    if (!data) return;

    const cleanName = patientName || '고객';
    const elName = document.getElementById('uCustName');
    const elAvatar = document.getElementById('uCustAvatar');
    const elStatus = document.getElementById('uCustStatus');
    if (elName) elName.innerText = cleanName + ' 님';
    if (elAvatar) elAvatar.innerText = cleanName.charAt(0);
    if (elStatus) elStatus.innerText = 'AI 병력 통합 완료';
    document.title = 'AI 언더라이팅 리포트 - ' + cleanName + ' 님';

    // [전처리 1] 기본진료내역 정규화 + 약국 방문 행 분리 (실제 병원 방문만 추출)
    const rawBasic = data.basicMedicalTreatmentInfoList || data.resBasicTreatList || [];
    const allNormalizedBasic = rawBasic.map(item => {
        const rawCode = item.primaryDxCode || item.resDiseaseCode || item.diseaseCode || '-';
        const rawDxName = item.primaryDxName || item.resDiseaseName || item.diseaseName || '-';
        return {
            treatmentStartDate: normalizeDateDisplay(item.treatmentStartDate || item.resTreatStartDate || item.treatStartDate),
            medicalCenter: String(item.medicalCenter || item.resHospitalName || item.hospitalName || '-').trim(),
            diagDept: String(item.diagDept || item.resTreatDept || item.treatDept || '일반').trim(),
            inOutpatient: String(item.inOutpatient || item.resInOutpatient || (String(item.diagDept || '').includes('입원') ? '입원' : '외래')).trim(),
            rawDxCode: rawCode,
            cleanCode: normalizeKcdCode(rawCode),
            cleanDxName: normalizeDxName(rawDxName),
            numberVisitDays: String(item.numberVisitDays ?? item.resTreatDays ?? '1').trim(),
            medicalExpensesIPaid: item.medicalExpensesIPaid || item.resUserShareAmount || '0',
            amtBenefited: item.amtBenefited || item.resPublicShareAmount || '0',
            totalMedicalExpenses: item.totalMedicalExpenses || item.resTotalAmount || '0'
        };
    });

    // 약국 조제 행을 제외한 순수 병·의원 진료 내역 (같은 날 같은 병원 같은 상병 분리청구는 방문일수 합산 병합)
    const hospMap = new Map();
    allNormalizedBasic.filter(b => !isPharmacyRecord(b)).forEach(b => {
        const key = `${b.treatmentStartDate}|${b.medicalCenter}|${b.cleanCode}|${b.inOutpatient}`;
        if (!hospMap.has(key)) {
            hospMap.set(key, { ...b });
        } else {
            const prev = hospMap.get(key);
            prev.numberVisitDays = String(Number(prev.numberVisitDays || 0) + Number(b.numberVisitDays || 0));
        }
    });
    const hospitalBasicList = Array.from(hospMap.values()).sort((a, b) => b.treatmentStartDate.localeCompare(a.treatmentStartDate));

    // [전처리 2] 세부처치·검사·수술 내역 정규화 (무의미한 조제기본료·의약품관리료·식대 중복 노이즈 제거)
    const rawDetail = data.detailedMedicalTreatmentInfoList || data.resDetailTreatList || [];
    const noiseDetailRegex = /약국관리료|조제기본료|복약지도료|의약품관리료|의료질평가지원금|기본식사|일반식가산|식대-직영가산|안전관리료|감염예방·관리료|야간간호료|신속대응시스템|^null$/i;
    const seenDetailSet = new Set();
    const detailList = [];

    rawDetail.forEach(item => {
        const dt = normalizeDateDisplay(item.treatmentStartDate || item.resTreatStartDate);
        const center = String(item.medicalCenter || item.resHospitalName || '-').trim();
        const details = String(item.medicalDetails || item.resTreatType || '처치/검사').trim();
        const codeName = String(item.codeName || item.resCodeName || item.resTreatName || '-').trim();
        if (isPharmacyRecord({ medicalCenter: center }) || noiseDetailRegex.test(codeName)) return;

        const uKey = `${dt}|${center}|${codeName}`;
        if (seenDetailSet.has(uKey)) return;
        seenDetailSet.add(uKey);

        detailList.push({
            treatmentStartDate: dt,
            medicalCenter: center,
            medicalDetails: details,
            codeName,
            singleDose: item.singleDose || item.resOneDose || '1',
            singleDoseCount: item.singleDoseCount || item.resDailyDosesNumber || '1',
            totalDosingDays: item.totalDosingDays || item.resTotalDosingdays || '1'
        });
    });

    // [전처리 3] 처방·투약 내역 중복 제거 (같은 날 '병원 외래처방' + '약국 처방조제' 2줄 중복을 1줄로 통합!)
    const rawDrug = data.prescriptionFormulationInfoList || data.resPrescribeDrugList || [];
    const dateHospitalMap = new Map();
    hospitalBasicList.forEach(h => {
        if (!dateHospitalMap.has(h.treatmentStartDate)) {
            dateHospitalMap.set(h.treatmentStartDate, `${h.medicalCenter} (${h.cleanDxName})`);
        }
    });

    const dedupDrugMap = new Map();
    rawDrug.forEach(item => {
        const dt = normalizeDateDisplay(item.treatmentStartDate || item.resTreatStartDate);
        const center = String(item.medicalCenter || item.resHospitalName || '-').trim();
        const medName = String(item.medicineName || item.resDrugName || '-').trim();
        const compName = String(item.componentName || item.resIngredients || '-').trim();
        const days = Number(item.totalDosingDays || item.resTotalDosingdays || 1);
        const filled = String(item.prescriptionFilled || '').trim();

        // 동일 일자 + 동일 주성분(또는 약품명 앞단어) 기준으로 1건 통합 (투약일수가 더 큰 실제 조제 우선)
        const normComp = (compName && compName !== '-') ? compName.toLowerCase().split('(')[0].trim() : medName.split('(')[0].trim();
        const dKey = `${dt}|${normComp}`;
        const purpose = inferDrugPurpose(medName, compName, item.efficacy || item.resTreatType);
        const matchedHosp = !isPharmacyRecord({ medicalCenter: center, prescriptionFilled: filled })
            ? center
            : (dateHospitalMap.get(dt) || center);

        const existing = dedupDrugMap.get(dKey);
        if (!existing || days > Number(existing.totalDosingDays) || (filled === '처방조제' && days >= Number(existing.totalDosingDays))) {
            dedupDrugMap.set(dKey, {
                treatmentStartDate: dt,
                medicalCenter: matchedHosp,
                rawCenter: center,
                prescribingHospital: matchedHosp.split(' (')[0],
                medicineName: medName,
                componentName: compName,
                singleDose: item.singleDose || item.resOneDose || '1',
                singleDoseCount: item.singleDoseCount || item.resDailyDosesNumber || '1',
                totalDosingDays: String(days),
                purpose,
                efficacy: purpose
            });
        }
    });

    const drugList = Array.from(dedupDrugMap.values()).sort((a, b) => b.treatmentStartDate.localeCompare(a.treatmentStartDate));

    // 의료기관 방문 요약 (약국 제외한 병·의원 우선 정렬)
    const rawOrgs = data.personalCareInfoList || [];
    const orgs = rawOrgs.filter(o => !isPharmacyRecord(o));

    window._currentBasicList = hospitalBasicList;
    window._currentHospitalVisitList = hospitalBasicList;
    window._currentDrugList = drugList;

    // [핵심 평가 실행]
    const fullEval = evaluateAllUnderwritingRules(hospitalBasicList, detailList, drugList);
    const { stdEval, simEval, denEval } = fullEval;
    window._currentStdEval = stdEval;
    window._currentSimEval = simEval;
    window._copyTextStandard = fullEval.copyTextStandard;
    window._copyTextSimple = fullEval.copyTextSimple;

    // 0) 최상단 실전 청약 전략 보드 즉시 렌더링 (AI 응답 전 0.01초 만에 먼저 표시!)
    renderExecutiveActionBoard(fullEval, null);

    const numFmt = (n) => Number(String(n || 0).replace(/[^0-9]/g, '') || 0).toLocaleString('ko-KR') + '원';

    // 1) TAB 1 요약브리핑 타일 4개 갱신
    const sumTileStdTitle = document.getElementById('sumTileStdTitle');
    if (sumTileStdTitle) {
        sumTileStdTitle.innerText = stdEval.pass ? '표준체 가능' : '고지·보완 확인';
        sumTileStdTitle.style.color = stdEval.pass ? '#1d4ed8' : '#dc2626';
    }
    const sumTileSimTitle = document.getElementById('sumTileSimTitle');
    if (sumTileSimTitle) {
        sumTileSimTitle.innerText = simEval.grade;
        sumTileSimTitle.style.color = simEval.pass ? '#059669' : '#dc2626';
    }
    const sumTileMedCount = document.getElementById('sumTileMedCount');
    if (sumTileMedCount) sumTileMedCount.innerText = `병·의원 ${hospitalBasicList.length}건 (입원 ${stdEval.hospItems5y.length}건)`;
    const sumTileDrugCount = document.getElementById('sumTileDrugCount');
    if (sumTileDrugCount) sumTileDrugCount.innerText = `처방약 ${drugList.length}건 (중복제거)`;

    // 2) TAB 5 모든진료내역 (약국 노이즈 제거된 깔끔한 병·의원 내역)
    const medMetric = document.getElementById('medResMetricNum');
    if (medMetric) medMetric.innerText = `실제 병·의원 ${hospitalBasicList.length}건`;

    const warnDatesSet = new Set([
        ...stdEval.items3m.map(i => i.treatmentStartDate),
        ...stdEval.hospItems5y.map(i => i.treatmentStartDate),
        ...stdEval.dis11Items.map(i => i.treatmentStartDate),
        ...stdEval.dis11IndemnityOnly.map(i => i.treatmentStartDate)
    ]);

    const basicTbody = document.querySelector('#medBasic tbody');
    if (basicTbody) {
        basicTbody.innerHTML = hospitalBasicList.length === 0
            ? '<tr><td colspan="9" style="text-align:center; padding:32px; color:#94a3b8;">조회된 병·의원 진료내역이 없습니다.</td></tr>'
            : hospitalBasicList.map(item => {
                const isHosp = item.inOutpatient.includes('입원');
                const isWarn = isHosp || warnDatesSet.has(item.treatmentStartDate);
                return `
                    <tr class="${isWarn ? 'row-check-needed' : ''}">
                        <td>${item.treatmentStartDate}</td>
                        <td style="font-weight:600;">${item.medicalCenter}</td>
                        <td>${isHosp ? `<span class="point-tag tag-warn">입원(${item.diagDept})</span>` : item.diagDept}</td>
                        <td><span class="point-tag ${isWarn ? 'tag-warn' : 'tag-pass'}">${item.cleanCode}</span></td>
                        <td style="font-weight:600;">${item.cleanDxName}</td>
                        <td style="text-align:center; font-weight:${isHosp ? '800' : '400'};">${item.numberVisitDays}일</td>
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
            ? '<tr><td colspan="7" style="text-align:center; padding:32px; color:#94a3b8;">주요 처치·수술·검사 내역이 없습니다.</td></tr>'
            : detailList.map(item => {
                const isSurgOrExam = /수술|성형술|봉합술|결찰술|내시경|초음파|전산화단층|CT|MRI|생검|부하심전도/i.test(item.codeName);
                return `
                    <tr class="${isSurgOrExam ? 'row-check-needed' : ''}">
                        <td>${item.treatmentStartDate}</td>
                        <td style="font-weight:600;">${item.medicalCenter}</td>
                        <td><span class="point-tag ${isSurgOrExam ? 'tag-warn' : 'tag-pass'}">${item.medicalDetails}</span></td>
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
                    <td style="text-align:center; font-weight:600;">${formatOrgDaysLabel(o.daysHsptTrtm)}</td>
                    <td style="text-align:right; color:#2563eb; font-weight:600;">${numFmt(o.medicalExpensesIPaid)}</td>
                    <td style="text-align:right; color:#64748b;">${numFmt(o.amtBenefited)}</td>
                    <td style="text-align:right; font-weight:700;">${numFmt(o.totalMedicalExpenses)}</td>
                </tr>
            `).join('');
    }

    // 3) TAB 6 모든투약내역 (병원+약국 중복 통합본)
    const maxDrugDays = drugList.reduce((m, d) => Math.max(m, Number(d.totalDosingDays || 0)), 0);
    const drugMetric = document.getElementById('drugResMetricNum');
    if (drugMetric) drugMetric.innerText = `최장 1회 ${maxDrugDays}일 (총 ${drugList.length}건)`;
    const drugUnit = document.getElementById('drugResMetricUnit');
    if (drugUnit) {
        drugUnit.innerText = `3개월 5대 주의약물 ${stdEval.specialDrugs3m.length}건 · 5년 누적 30일이상 ${stdEval.drug30dItems.length}종 (병원·약국 중복 제거됨)`;
    }

    const drugTbody = document.querySelector('#drugTable tbody');
    if (drugTbody) {
        const rowsHtml = drugList.map(item => {
            const days = Number(item.totalDosingDays || 0);
            const specialCat = detectFiveMajorDrug(item);
            const sensCat = detectUnderwritingSensitiveDrug(item);
            const isWarn = days >= 30 || Boolean(specialCat) || Boolean(sensCat);
            const tagLabel = sensCat
                ? `인수주의(${sensCat})`
                : (specialCat ? `5대약물(${specialCat})` : (days >= 30 ? '30일이상' : '일반처방'));
            return `
                <tr class="${isWarn ? 'row-check-needed' : ''}">
                    <td>${item.treatmentStartDate}</td>
                    <td style="font-weight:600;">${item.medicalCenter}</td>
                    <td style="font-weight:600;">${item.medicineName.split('_')[0]}</td>
                    <td style="color:#64748b;">${item.componentName}</td>
                    <td style="text-align:center;">${item.singleDose}회 × ${item.singleDoseCount}</td>
                    <td style="text-align:center; font-weight:700; ${days >= 30 ? 'color:#dc2626;' : ''}">${days}일</td>
                    <td style="font-weight:600;">${item.purpose}</td>
                    <td style="text-align:center;"><span class="point-tag ${isWarn ? 'tag-warn' : 'tag-pass'}">${tagLabel}</span></td>
                </tr>
            `;
        }).join('');
        drugTbody.innerHTML = rowsHtml + `<tr id="drugNoWarnRow" style="display:${drugList.length === 0 ? '' : 'none'};"><td colspan="8" class="clean-pass-td" style="text-align:center; padding:32px; color:#94a3b8;">조회된 처방·투약 내역이 없습니다.</td></tr>`;
    }

    // 4) TAB 2 건강체(일반심사) 사건 통합 점검표
    const stdTableTbody = document.getElementById('stdTableTbody');
    if (stdTableTbody) {
        let html = '';

        // [1. 최근 3개월] 사건 단위로 압축 표시
        html += `<tr class="group-header-row" data-period-group="3m"><td colspan="6" style="background:#eff6ff; font-weight:800;">1. [최근 3개월 이내] 질환·사건별 통합 진료 및 5대 특별약물 점검</td></tr>`;
        if (stdEval.episodes3m.length === 0 && stdEval.drugs3m.length === 0) {
            html += `<tr data-period="3m"><td colspan="6" class="clean-pass-td">최근 3개월 이내 진료·검사·투약 기록이 전혀 없습니다. (통과)</td></tr>`;
        } else {
            stdEval.episodes3m.forEach(ep => {
                html += `
                    <tr data-period="3m" class="row-check-needed">
                        <td style="font-weight:700; color:#dc2626;">${ep.dateLabel}</td>
                        <td style="font-weight:700;">${ep.code} (${ep.name})${ep.specialDrugLabel ? `<div style="color:#991b1b; font-size:12px; margin-top:2px;">★ 5대 주의약물 포함: ${ep.specialDrugLabel}</div>` : ''}</td>
                        <td>${ep.inOutpatient} ${ep.visitDays}일 / 투약 ${ep.maxDrugDays}일</td>
                        <td style="text-align:center; font-weight:700;">${ep.visitDays}일</td>
                        <td>${ep.hospitalLabel}</td>
                        <td style="text-align:center;"><span class="point-tag tag-warn">3개월 고지</span></td>
                    </tr>
                `;
            });
        }

        // [2. 최근 1년] 추가검사·재검사
        html += `<tr class="group-header-row" data-period-group="1y"><td colspan="6" style="background:#eff6ff; font-weight:800;">2. [최근 1년 이내] 추가검사·재검사 내역 (※ 1년 경과 정밀검사는 자동 제외)</td></tr>`;
        if (stdEval.items1y.length === 0 && stdEval.followup1y.length === 0) {
            const pastNote = fullEval.pastMajorExams5y.length > 0
                ? ` <span style="color:#64748b; font-size:12px;">(참고: ${fullEval.pastMajorExams5y.slice(0, 3).map(e => `${e.treatmentStartDate} ${e.codeName.split(',')[0]}`).join(', ')} 등은 1년 경과로 1년 고지 대상 아님)</span>`
                : '';
            html += `<tr data-period="1y"><td colspan="6" class="clean-pass-td">최근 1년 이내 추가검사·재검사 내역이 없습니다. (통과)${pastNote}</td></tr>`;
        } else {
            stdEval.items1y.forEach(ex => {
                html += `
                    <tr data-period="1y" class="row-check-needed">
                        <td style="font-weight:700; color:#dc2626;">${ex.treatmentStartDate}</td>
                        <td style="font-weight:600;">${ex.codeName}</td>
                        <td><span class="point-tag tag-warn">1년내 정밀/추가검사</span></td>
                        <td style="text-align:center;">1일</td>
                        <td>${ex.medicalCenter}</td>
                        <td style="text-align:center;"><span class="point-tag tag-warn">소견확인</span></td>
                    </tr>
                `;
            });
        }

        // [3. 최근 5년] 입원 · 수술 · 계속 7일치료 · 계속 30일투약 (중복 제거된 사건 요약)
        html += `<tr class="group-header-row" data-period-group="5y_treat"><td colspan="6" style="background:#eff6ff; font-weight:800;">3. [최근 5년 이내] 입원 · 수술 · 동일원인 계속 7일이상 치료 · 계속 30일이상 투약 (사건별 통합)</td></tr>`;
        const total5yCnt = stdEval.hospItems5y.length + stdEval.surgItems5y.length + stdEval.treat7dItems.length + stdEval.drug30dItems.length;
        if (total5yCnt === 0) {
            html += `<tr data-period="5y_treat"><td colspan="6" class="clean-pass-td">최근 5년 이내 입원, 수술, 계속 7일이상 치료, 계속 30일이상 투약 이력이 없습니다. (통과)</td></tr>`;
        } else {
            stdEval.hospItems5y.forEach(h => {
                html += `
                    <tr data-period="5y_treat" class="row-check-needed">
                        <td style="font-weight:700; color:#dc2626;">${h.treatmentStartDate}</td>
                        <td style="font-weight:700;">${h.cleanCode} (${h.cleanDxName})</td>
                        <td><span class="point-tag tag-warn">5년내 입원 (${h.diagDept})</span></td>
                        <td style="text-align:center; font-weight:800; color:#dc2626;">입원 ${h.totalDays}일</td>
                        <td>${h.medicalCenter}</td>
                        <td style="text-align:center;"><span class="point-tag tag-warn">고지필수</span></td>
                    </tr>
                `;
            });
            stdEval.surgItems5y.forEach(s => {
                html += `
                    <tr data-period="5y_treat" class="row-check-needed">
                        <td style="font-weight:700; color:#dc2626;">${s.treatmentStartDate}</td>
                        <td style="font-weight:700;">${s.codeName}${s.dxInfo ? `<div style="font-size:12px; color:#64748b;">관련상병: ${s.dxInfo}</div>` : ''}</td>
                        <td><span class="point-tag tag-warn">5년내 수술 (통합)</span></td>
                        <td style="text-align:center;">수술 1건</td>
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
                        <td style="text-align:center; font-weight:700; color:#dc2626;">총 ${t.continuousDays}일</td>
                        <td>${t.hospital}</td>
                        <td style="text-align:center;"><span class="point-tag tag-warn">고지필수</span></td>
                    </tr>
                `;
            });
            stdEval.drug30dItems.forEach(dr => {
                html += `
                    <tr data-period="5y_treat" class="row-check-needed">
                        <td style="font-weight:700; color:#dc2626;">${dr.startDate} ~ ${dr.lastDate}</td>
                        <td style="font-weight:600;">${dr.name} <span style="color:#64748b;">(${dr.purpose})</span>${dr.sensitiveTag ? ` <span class="point-tag tag-warn">${dr.sensitiveTag}</span>` : ''}</td>
                        <td><span class="point-tag tag-warn">동일성분 계속 30일이상 투약</span></td>
                        <td style="text-align:center; font-weight:700; color:#dc2626;">총 ${dr.continuousDays}일</td>
                        <td>${dr.hospital}</td>
                        <td style="text-align:center;"><span class="point-tag tag-warn">고지필수</span></td>
                    </tr>
                `;
            });
        }

        // [4. 최근 5년 11대 중대질병]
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
    }

    // 5) TAB 3 유병자(간편심사) 상세 점검표
    const simTableTbody = document.getElementById('simTableTbody');
    if (simTableTbody) {
        const calcYearsAgo = (dStr) => {
            const dt = parseUwDate(dStr);
            if (!dt) return '';
            const yrs = ((new Date() - dt) / (1000 * 60 * 60 * 24 * 365.25)).toFixed(1);
            return `약 ${yrs}년 경과`;
        };

        let sHtml = '';
        sHtml += `<tr class="group-header-row" data-period-group="3m"><td colspan="6" style="background:#ecfdf5; font-weight:800;">1. 최근 3개월 이내 입원 · 수술 · 추가검사(재검사) 필요 소견 (※ 단순 외래·투약은 간편심사 무고지!)</td></tr>`;
        if (simEval.findings3m === 0) {
            sHtml += `<tr data-cat="3m"><td colspan="6" class="clean-pass-td">최근 3개월 이내 입원·수술·추가검사 필요 소견이 없습니다. (통과)</td></tr>`;
        } else {
            [...simEval.hosp3m, ...simEval.surg3m, ...simEval.retest3m].forEach(it => {
                sHtml += `
                    <tr data-cat="3m" class="row-check-needed">
                        <td style="font-weight:700; color:#dc2626;">${it.treatmentStartDate}</td>
                        <td style="font-weight:600;">${it.codeName || `${it.cleanCode} (${it.cleanDxName})`}</td>
                        <td>3개월 내 입원/수술/재검소견</td>
                        <td style="text-align:center;">확인필요</td>
                        <td>${it.medicalCenter}</td>
                        <td style="text-align:center;"><span class="point-tag tag-warn">고지확인</span></td>
                    </tr>
                `;
            });
        }

        sHtml += `<tr class="group-header-row" data-period-group="5y_hosp"><td colspan="6" style="background:#ecfdf5; font-weight:800;">2. 최근 N년 이내 입원 및 수술 경과기간 분석 (3.5.5 ~ 3.1.5 선택 기준)</td></tr>`;
        if (simEval.hospSurg5y === 0) {
            sHtml += `<tr data-cat="5y_hosp"><td colspan="6" class="clean-pass-td">최근 5년 이내 입원 및 수술 이력이 전혀 없습니다. (3.5.5 가능)</td></tr>`;
        } else {
            simEval.hospItems5y.forEach(h => {
                sHtml += `
                    <tr data-cat="5y_hosp" class="row-check-needed">
                        <td style="font-weight:700; color:#dc2626;">${h.treatmentStartDate}<div style="font-size:11px; color:#059669;">(${calcYearsAgo(h.treatmentStartDate)})</div></td>
                        <td style="font-weight:700;">${h.cleanCode} (${h.cleanDxName})</td>
                        <td>입원 (${h.diagDept})</td>
                        <td style="text-align:center; font-weight:700;">${h.totalDays}일</td>
                        <td>${h.medicalCenter}</td>
                        <td style="text-align:center;"><span class="point-tag tag-pass">${simEval.grade}</span></td>
                    </tr>
                `;
            });
            simEval.surgItems5y.forEach(s => {
                sHtml += `
                    <tr data-cat="5y_hosp" class="row-check-needed">
                        <td style="font-weight:700; color:#dc2626;">${s.treatmentStartDate}<div style="font-size:11px; color:#059669;">(${calcYearsAgo(s.treatmentStartDate)})</div></td>
                        <td style="font-weight:700;">${s.codeName}</td>
                        <td>수술 (통합)</td>
                        <td style="text-align:center;">1건</td>
                        <td>${s.medicalCenter}</td>
                        <td style="text-align:center;"><span class="point-tag tag-pass">${simEval.grade}</span></td>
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
    }

    // 6) TAB 4 치아보험 상세 점검표
    const denTableTbody = document.getElementById('denTableTbody');
    if (denTableTbody) {
        let dHtml = '';
        dHtml += `<tr class="group-header-row" data-period-group="denture"><td colspan="6" style="background:#f8fafc; font-weight:800;">1. 틀니(의치) 치료·착용 이력</td></tr>`;
        dHtml += denEval.dentureItems.length === 0
            ? `<tr data-cat="denture"><td colspan="6" class="clean-pass-td">틀니(의치) 기록이 없습니다. (0건)</td></tr>`
            : denEval.dentureItems.map(i => `<tr data-cat="denture" class="row-check-needed"><td>${i.treatmentStartDate}</td><td>${i.cleanCode} (${i.cleanDxName})</td><td>틀니 점검</td><td>1일</td><td>${i.medicalCenter}</td><td><span class="point-tag tag-warn">고지필요</span></td></tr>`).join('');

        dHtml += `<tr class="group-header-row" data-period-group="cavity"><td colspan="6" style="background:#f8fafc; font-weight:800;">2. 최근 1년 이내 충치(치아우식증) 치료</td></tr>`;
        dHtml += denEval.cavityItems.length === 0
            ? `<tr data-cat="cavity"><td colspan="6" class="clean-pass-td">최근 1년 이내 충치 치료 내역이 없습니다. (0건)</td></tr>`
            : denEval.cavityItems.map(i => `<tr data-cat="cavity" class="row-check-needed"><td>${i.treatmentStartDate}</td><td>${i.cleanCode} (${i.cleanDxName})</td><td>1년내 충치치료</td><td>${i.numberVisitDays}일</td><td>${i.medicalCenter}</td><td><span class="point-tag tag-warn">고지필요</span></td></tr>`).join('');

        dHtml += `<tr class="group-header-row" data-period-group="perio"><td colspan="6" style="background:#f8fafc; font-weight:800;">3. 최근 5년 이내 치주질환 수술·발치</td></tr>`;
        dHtml += denEval.perioItems.length === 0
            ? `<tr data-cat="perio"><td colspan="6" class="clean-pass-td">최근 5년 이내 치주수술 및 발치 내역이 없습니다. (0건)</td></tr>`
            : denEval.perioItems.map(i => `<tr data-cat="perio" class="row-check-needed"><td>${i.treatmentStartDate}</td><td>${i.codeName}</td><td>5년내 치주수술/발치</td><td>1일</td><td>${i.medicalCenter}</td><td><span class="point-tag tag-warn">고지필요</span></td></tr>`).join('');

        denTableTbody.innerHTML = dHtml;
    }

    // 7) Gemini AI에 전달할 '사건 중심 압축 페이로드' 구성 후 호출
    const compactAiPayload = {
        patientName: cleanName,
        strategicEngineVerdict: fullEval.strategicRecommendation,
        hiddenUnderwritingWarnings: fullEval.hiddenWarnings,
        pastMajorExamsOver1YearAgo: fullEval.pastMajorExams5y.slice(0, 8),
        standard: {
            pass: stdEval.pass,
            episodes3m: stdEval.episodes3m,
            additionalExams1y: stdEval.items1y,
            hospitalizations5y: stdEval.hospItems5y,
            surgeries5y: stdEval.surgItems5y,
            continuous7DaysTreat5y: stdEval.treat7dItems,
            continuous30DaysDrugs5y: stdEval.drug30dItems,
            critical11Diseases5y: stdEval.dis11Items,
            anorectalIndemnityOnly5y: stdEval.dis11IndemnityOnly
        },
        simple: {
            pass: simEval.pass,
            grade: simEval.grade,
            desc: simEval.desc,
            findings3m: simEval.findings3m,
            dis6Items: simEval.dis6Items
        }
    };

    requestAiUnderwritingBriefing(compactAiPayload, fullEval);
}

// ========================================================
// 12. 원본 JSON 진단 모달
// ========================================================
function showNhisDiagnostics() {
    const modal = document.getElementById('nhisDiagModal');
    const jsonView = document.getElementById('nhisDiagJsonView');
    const raw = localStorage.getItem('LAST_NHIS_RAW_RESPONSE');
    if (!raw) {
        notifyUser('최근 조회된 통신 데이터가 없습니다.', 'info');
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

// 페이지 로드 시 직전 조회 데이터가 있으면 콘솔/재분석 바로 지원
document.addEventListener('DOMContentLoaded', () => {
    if (localStorage.getItem('LAST_NHIS_RAW_RESPONSE')) {
        reloadLastNhisData();
    }
});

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
window.reloadLastNhisData = reloadLastNhisData;
window.copyUwText = copyUwText;
window.loadSampleUnderwritingData = loadSampleUnderwritingData;
window.renderUnderwritingData = renderUnderwritingData;
window.showNhisDiagnostics = showNhisDiagnostics;
window.closeNhisDiagModal = closeNhisDiagModal;
window.copyNhisDiagJson = copyNhisDiagJson;
