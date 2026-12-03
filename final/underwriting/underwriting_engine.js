/**
 * 위라클랩(WERACLE LAB) AI 언더라이팅 상용 심사 엔진 (v2.0)
 * - 일반심사(건강체) 4대 알릴의무 무누락 정밀 판정:
 *   1) 최근 3개월: 확정진단·의심소견·치료(외래)·입원·수술(제왕절개 포함)·모든 검사·단독/병행 투약 + 5대 특별약물 별도 강조
 *   2) 최근 1년: 전체 검사(혈액·소변·영상·심전도·초음파·내시경·CT/MRI 등) 기반 추가·재검사 vs 정기·추적관찰 분류
 *   3) 최근 5년: 입원 / 수술(제왕절개 포함) / 동일원인 계속 7일이상 치료 / 동일원인 계속 30일이상 투약 소분류 (깨진 병원명 병합)
 *   4) 최근 5년 11대 중대질병: 10대 중대질병(고혈압·당뇨 포함) + 직장·항문 관련질환(실손의료비 전용 분리)
 * - 직관적 컬러 배지 구분 & 초간결 요약 브리핑 & 병원명 제외 카톡 복사 & A4 PDF 다운로드 연동
 */

function notifyUser(message, alertType = 'info') {
    try {
        if (window.parent && window.parent !== window) {
            window.parent.postMessage({ type: 'SHOW_ALERT', message: String(message), alertType }, '*');
            return;
        }
    } catch (e) {}
    alert(message);
}

// 1. 메인 6대 탭 전환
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
    if (idx !== undefined && tabBtns[idx]) tabBtns[idx].classList.add('active');

    if (paneId === 'tabStandard') filterStandard('all');
    if (paneId === 'tabSimple') filterSimple('all');
    if (paneId === 'tabDental') filterDental('all');
    if (paneId === 'tabAllMedical') filterAllMedical('all');
    if (paneId === 'tabAllDrugs') filterDrugs('all');

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// 날짜 및 문자열 정제 헬퍼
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

function shortYm(dateStr) {
    const d = String(dateStr || '').replace(/[^0-9]/g, '');
    if (d.length < 6) return dateStr || '-';
    return `${d.substring(2, 4)}.${d.substring(4, 6)}`;
}

function formatPeriodDisplay(startStr, endStr, singleLabel = '') {
    if (!endStr || startStr === endStr) {
        return singleLabel ? `${startStr} (${singleLabel})` : startStr;
    }
    return `${startStr} ~ ${endStr}`;
}

function normalizeDateDisplay(dateStr) {
    const dt = parseUwDate(dateStr);
    return dt ? formatLocalDate(dt) : String(dateStr || '-');
}

// KCD 코드 정제 (AJ101 -> J10.1, BK30 -> K30)
function normalizeKcdCode(rawCode) {
    const raw = String(rawCode || '').trim().toUpperCase();
    if (!raw || raw === '$' || raw === '-' || raw === 'NULL') return '-';
    let stripped = raw;
    if (/^[AB][A-Z][0-9]{2}/.test(stripped)) stripped = stripped.substring(1);
    if (/^[A-Z][0-9]{3,}$/.test(stripped)) {
        return stripped.substring(0, 3) + '.' + stripped.substring(3);
    }
    return stripped;
}

// 장황한 공단 상병명을 한눈에 읽히는 실무형 병명으로 다이어트
function conciseDxName(rawName) {
    let nm = String(rawName || '').trim();
    if (!nm || nm === '해당없음' || nm === '$') return '처방조제';
    nm = nm.replace(/^\((양방|한방)\)\s*/, '').trim();
    if (/인플루엔자/.test(nm)) return '독감(인플루엔자)';
    if (/급성 비인두염/.test(nm)) return '급성 비인두염(감기)';
    if (/식도염을 동반한 위-식도역류병/.test(nm)) return '역류성 식도염';
    if (/식도염을 동반하지 않은 위-식도역류병/.test(nm)) return '위-식도역류병';
    if (/치료용으로 사용시 유해작용.*코로나19 백신/.test(nm)) return '코로나19 백신 이상반응';
    if (/순환계통 및 호흡계통의 기타 명시된 증상/.test(nm)) return '순환·호흡계 이상증상';
    if (/출혈 또는 천공이 없는 급성 상세불명 부위의 소화성 궤양/.test(nm)) return '급성 소화성 궤양';
    nm = nm
        .replace(/상세불명 부분의\s*/g, '')
        .replace(/기타 및 상세불명의\s*/g, '')
        .replace(/상세불명의\s*/g, '')
        .trim();
    return nm;
}

// 약품명 군더더기(수출명, 용량, 괄호 부연설명) 제거 -> 깔끔한 핵심 약품명
function conciseMedName(rawMed) {
    let m = String(rawMed || '-').trim();
    m = m.split('_')[0];
    m = m.replace(/\(수출명:[^)]*\)/g, '').replace(/\(군납용[^)]*\)/g, '');
    const mainPart = m.split('(')[0].trim();
    return mainPart || m.trim();
}

// 수술명 군더더기 제거
function conciseSurgName(rawSurg) {
    return String(rawSurg || '')
        .replace(/\[[^\]]*\]/g, '')
        .replace(/-복잡한것|-간단한것|\(기타\)/g, '')
        .trim();
}

// 깨진 글자( 등)가 포함된 병원명 정제 및 동일 병원 판별 키 생성
function cleanHospitalDisplay(name) {
    return String(name || '-').replace(/\uFFFD+/g, '').replace(/\s+/g, ' ').trim();
}

function hospitalMatchKey(name) {
    return String(name || '').replace(/[^가-힣a-zA-Z0-9]/g, '');
}

function isSameHospital(a, b) {
    const ka = hospitalMatchKey(a);
    const kb = hospitalMatchKey(b);
    if (!ka || !kb) return false;
    if (ka === kb) return true;
    // '서울특별보라매병원' <-> '서울특별시보라매병원' 매칭 지원
    if (ka.length >= 4 && kb.length >= 4) {
        const tailA = ka.slice(-4);
        const tailB = kb.slice(-4);
        const headA = ka.slice(0, 3);
        const headB = kb.slice(0, 3);
        if (headA === headB && tailA === tailB) return true;
    }
    return false;
}

function pickCleanerHospitalName(a, b) {
    const hasBrokenA = /\uFFFD/.test(String(a || ''));
    const hasBrokenB = /\uFFFD/.test(String(b || ''));
    if (hasBrokenA && !hasBrokenB) return b;
    if (!hasBrokenA && hasBrokenB) return a;
    return String(a || '').length >= String(b || '').length ? cleanHospitalDisplay(a) : cleanHospitalDisplay(b);
}

function isPharmacyRecord(item) {
    const center = String(item.medicalCenter || '').trim();
    const filled = String(item.prescriptionFilled || '').trim();
    if (filled === '처방조제') return true;
    return /약국$/.test(center) || center.includes('약국');
}

function formatOrgDaysLabel(val) {
    const s = String(val || '').trim();
    const m = s.match(/^(\d+)\((\d+)\)$/);
    if (m) {
        const visit = Number(m[1]);
        const rx = Number(m[2]);
        if (visit > 0 && rx > 0) return `입원 ${visit}일 · 외래 ${rx}회`;
        if (visit > 0) return `입원 ${visit}일`;
        return `외래 ${rx}회`;
    }
    return `${s || 1}회`;
}

// 3개월 추가고지 5대 특별약물 판별 (혈압강하제·신경안정제·수면제·각성제·진통제)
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

// 일반심사 인수 민감 약물 판별
function detectUnderwritingSensitiveDrug(drug) {
    const text = [drug.medicineName, drug.componentName].filter(Boolean).join(' ').toLowerCase();
    if (/플루옥세틴|에스시탈로프람|설트랄린|파록세틴|벤라팍신|둘록세틴|미르타자핀|트라조돈|부프로피온|푸록틴|fluoxetine|escitalopram|sertraline|paroxetine|venlafaxine|duloxetine|mirtazapine|trazodone|bupropion/.test(text)) {
        return '항우울제';
    }
    if (/에티졸람|로라제팜|알프라졸람|디아제팜|클로나제팜|졸피뎀|데파스|아티반|etizolam|lorazepam|alprazolam|diazepam|clonazepam|zolpidem/.test(text)) {
        return '신경안정·수면제';
    }
    if (/프레가발린|가바펜틴|카발린|가바틴|pregabalin|gabapentin/.test(text)) {
        return '신경통약';
    }
    return null;
}

function inferDrugPurpose(medName, compName, rawEfficacy) {
    if (rawEfficacy && rawEfficacy !== '전문의 처방약' && rawEfficacy !== '-') return rawEfficacy;
    const sens = detectUnderwritingSensitiveDrug({ medicineName: medName, componentName: compName });
    if (sens) return sens;
    const special = detectFiveMajorDrug({ medicineName: medName, componentName: compName });
    if (special) return special;
    const t = `${medName || ''} ${compName || ''}`.toLowerCase();
    if (/metformin|glimepiride|empagliflozin|dapagliflozin|sitagliptin|linagliptin|당뇨|메트포르민/.test(t)) return '당뇨약';
    if (/oseltamivir|한미플루|타미플루/.test(t)) return '항바이러스제(독감)';
    if (/amoxicillin|cefaclor|cefuroxime|cefpodoxime|cefradine|cefazolin|cephazedone|clarithromycin|gentamicin|아목시실린|세파|클래리/.test(t)) return '항생제';
    if (/esomeprazole|rabeprazole|lansoprazole|dexlansoprazole|pantoprazole|famotidine|lafutidine|rebamipide|mosapride|almagate|alginate|sulglycotide|넥시움|덱실란트|가스모틴|모사|레바|파모티딘|스토가|글립타이드|모티리톤/.test(t)) return '위장·식도염약';
    if (/montelukast|rupatadine|bepotastine|levocetirizine|chlorpheniramine|levodropropizine|erdosteine|pseudoephedrine|mometasone|루키오|루파핀|베리맥|코푸|시네츄라/.test(t)) return '호흡기·비염약';
    if (/eperisone|에페리손|뮤렉스|에페론|엑소페린/.test(t)) return '근이완제';
    if (/ferrous|훼로바|철분/.test(t)) return '빈혈약(철분)';
    if (/folic|폴산|엽산/.test(t)) return '엽산·조혈제';
    if (/dexamethasone|methylprednisolone|프레나|덱사메타손/.test(t)) return '스테로이드제';
    return '처방약';
}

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

// 수술 해당 여부 판별 (제왕절개 포함)
function isSurgeryDetailRecord(d) {
    const codeNm = String(d.codeName || '').trim();
    if (!codeNm || codeNm === 'null') return false;
    const surgInclude = /수술|성형술|절제술|봉합술|결찰술|제왕절개|적출술|고정술|치환술|이식술|절개술|소작술|내시경하.*절제|창상봉합/;
    const surgExclude = /수술후처치|치료후처치|후처치|단순처치|수술실\s*환자\s*안전관리료|수술팩|소독|세척|치석제거|관리료|진찰료|마취|판독료|부목|SPLINT|BAND|SUTURE|NYLON|ETHILON|VICRYL|POLYSORB|ELECTRODE|PENCILS|FORCEPS|INFUSER|PCA|회복관리료|드레싱/i;
    return surgInclude.test(codeNm) && !surgExclude.test(codeNm);
}

// 검사 해당 여부 판별 (1년 내 모든 검사 및 3개월 내 모든 검사 포착용 - 혈액·소변·X-ray·심전도·초음파·내시경·CT/MRI 전수 포함!)
function isExamDetailRecord(d) {
    const details = String(d.medicalDetails || '').trim();
    const codeNm = String(d.codeName || '').trim();
    if (!codeNm || codeNm === 'null') return false;
    const excludeNoise = /세척·소독료|관리료|진찰료|영상저장및전송|PACS|회송료|선별료|조제|복약지도|의약품|주사|식사|식대|간호료|가산|치료재료|FILTER|NEEDLE|MULTIFIX|ELECTRODE|가소콜|베노카인|쿨프렙/i;
    if (excludeNoise.test(codeNm)) return false;
    if (/검사료|영상진단|방사선|특수장비|CT진단|MRI진단|초음파/.test(details)) return true;
    return /검사|촬영|초음파|내시경|결장경|심전도|전산화단층|자기공명|생검|조직검사|안저|안압|시신경|폐기능|골밀도|유방|엑스선|X-선|매$/i.test(codeNm);
}

// 세부 검사명을 보기 쉬운 그룹명으로 요약 (예: 혈액검사 18줄 -> 혈액·간·지질검사 외)
function summarizeExamNames(rawNames) {
    const categories = new Set();
    const majorSpecifics = [];

    rawNames.forEach(nm => {
        const clean = nm.replace(/\[[^\]]*\]/g, '').replace(/_.*$/, '').trim();
        if (/내시경|결장경|초음파|전산화단층|CT|MRI|자기공명|생검|FORCEPS|부하심전도|심초음파|안구광학단층|안저|24시간혈압/i.test(nm)) {
            majorSpecifics.push(clean);
        } else if (/혈액|CBC|백혈구|적혈구|혈소판|혈색소|헤마토크리트|빌리루빈|AST|ALT|GTP|알부민|총단백|콜레스테롤|지질|크레아티닌|요소질소|요산|전해질|당검사|헤모글로빈A1C|응고|프로트롬빈|C-반응성|적혈구침강|갑상선|비타민|간염|트로포닌|CK-MB|심장표지자|D-dimer|혈액가스|유산|암모니아|효소|아밀라아제|리파아제|가스트린|펩시노겐|암항원|CA-19|알파피토/i.test(nm)) {
            categories.add('혈액·생화학검사');
        } else if (/요 일반|요침사|소변/.test(nm)) {
            categories.add('소변검사');
        } else if (/심전도/.test(nm)) {
            categories.add('심전도검사');
        } else if (/흉부|늑골|경추|흉추|요천추|복부|주관절|수관절|전박골/.test(nm)) {
            categories.add(`X-ray(${clean.replace(/\[직접\]|\d+매/g, '')})`);
        } else if (/코로나|SARS-CoV|핵산증폭/.test(nm)) {
            categories.add('코로나검사');
        } else {
            categories.add(clean);
        }
    });

    const uniqSpecifics = Array.from(new Set(majorSpecifics));
    const uniqCats = Array.from(categories);
    return {
        isMajor: uniqSpecifics.length > 0,
        summaryText: [...uniqSpecifics, ...uniqCats].slice(0, 4).join(', ')
    };
}

// 동일 원인 '계속하여' 실제 치료/투약 일수 계산
function findContinuousEpisodes(records, getDateFn, getDaysFn, minDays) {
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
        const allowedGap = Math.max(35, Math.min(95, prev.days + 15));
        const gapDays = Math.round((curr.dt - prev.dt) / 86400000);
        if (gapDays <= allowedGap) {
            cur.end = curr.dt;
            cur.totalDays += curr.days;
            cur.visitCount += 1;
            cur.items.push(curr.raw);
        } else {
            episodes.push(cur);
            cur = { start: curr.dt, end: curr.dt, totalDays: curr.days, visitCount: 1, items: [curr.raw] };
        }
    }
    episodes.push(cur);
    return episodes.filter(ep => ep.totalDays >= minDays);
}

// ========================================================
// 서브 탭 필터링 (세분화된 5년 항목 필터 완벽 지원)
// ========================================================
function filterStandard(key, btn) {
    const subPills = document.querySelectorAll('#tabStandard .sub-pill-bar .sub-pill');
    subPills.forEach(p => p.classList.remove('active'));
    if (btn) {
        btn.classList.add('active');
    } else if (subPills[0]) {
        subPills[0].classList.add('active');
    }

    document.querySelectorAll('#stdTable tbody tr').forEach(r => {
        if (key === 'all') {
            r.style.display = '';
            return;
        }
        const isGroupHeader = r.classList.contains('group-header-row');
        const rowGroup = r.getAttribute('data-period-group');
        const rowPeriod = r.getAttribute('data-period');
        r.style.display = isGroupHeader ? (rowGroup === key ? '' : 'none') : (rowPeriod === key ? '' : 'none');
    });
}
const selectStdPeriod = filterStandard;

function filterSimple(key, btn) {
    const subPills = document.querySelectorAll('#tabSimple .sub-pill-bar .sub-pill');
    subPills.forEach(p => p.classList.remove('active'));
    if (btn) btn.classList.add('active');
    else if (subPills[0]) subPills[0].classList.add('active');

    document.querySelectorAll('#simTable tbody tr').forEach(r => {
        if (key === 'all') { r.style.display = ''; return; }
        const isGroupHeader = r.classList.contains('group-header-row');
        const rowGroup = r.getAttribute('data-period-group');
        const cat = r.getAttribute('data-cat');
        r.style.display = isGroupHeader ? (rowGroup === key ? '' : 'none') : (cat === key ? '' : 'none');
    });
}

function filterDental(key, btn) {
    const subPills = document.querySelectorAll('#tabDental .sub-pill-bar .sub-pill');
    subPills.forEach(p => p.classList.remove('active'));
    if (btn) btn.classList.add('active');
    else if (subPills[0]) subPills[0].classList.add('active');

    document.querySelectorAll('#denTable tbody tr').forEach(r => {
        if (key === 'all') { r.style.display = ''; return; }
        const isGroupHeader = r.classList.contains('group-header-row');
        const groupKey = r.getAttribute('data-period-group');
        const rowCat = r.getAttribute('data-cat');
        r.style.display = isGroupHeader ? (groupKey === key ? '' : 'none') : (rowCat === key ? '' : 'none');
    });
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
    } else {
        let shown = 0;
        dataRows.forEach(r => {
            const isWarn = r.getAttribute('data-warn') === '1';
            r.style.display = isWarn ? '' : 'none';
            if (isWarn) shown++;
        });
        if (emptyRow) {
            emptyRow.style.display = shown === 0 ? '' : 'none';
            const td = emptyRow.querySelector('td');
            if (td) td.innerText = '5대 특별약물 또는 30일 이상 투약 내역이 없습니다.';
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
    const secOrgs = document.getElementById('secMedOrgs');
    const boxOrgs = document.getElementById('medOrgs');

    if (key === 'all') {
        if (metricEl) metricEl.innerText = `병·의원 ${basicCount}건`;
        document.querySelectorAll('#medBasic tbody tr, #medDetail tbody tr').forEach(r => { r.style.display = ''; });
        if (secOrgs) secOrgs.style.display = '';
        if (boxOrgs) boxOrgs.style.display = '';
    } else {
        let warnCnt = 0;
        document.querySelectorAll('#medBasic tbody tr, #medDetail tbody tr').forEach(r => {
            const isWarn = r.getAttribute('data-warn') === '1';
            r.style.display = isWarn ? '' : 'none';
            if (isWarn) warnCnt++;
        });
        if (metricEl) metricEl.innerText = `주요확인 ${warnCnt}건`;
        if (secOrgs) secOrgs.style.display = 'none';
        if (boxOrgs) boxOrgs.style.display = 'none';
    }
}

// ========================================================
// 건보공단 간편인증 및 API 통신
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
    return window.NHIS_API_URL || '/api/nhis';
}

async function callUnderwritingApi(payload) {
    const resp = await fetch(getUnderwritingApiUrl(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });
    const text = await resp.text();
    const resData = JSON.parse(text.trim());
    if (!resp.ok) throw new Error(resData.error || resData.message || `HTTP ${resp.status}`);
    return resData;
}

async function requestNhisAuth() {
    const name = document.getElementById('uAuthName')?.value?.trim();
    const ssn1 = document.getElementById('uAuthSsn1')?.value?.trim();
    const ssn2 = document.getElementById('uAuthSsn2')?.value?.trim();
    const phone = document.getElementById('uAuthPhone')?.value?.trim().replace(/[^0-9]/g, '');
    const orgCd = document.getElementById('uAuthOrgCd')?.value || 'kakao';

    if (!name) { notifyUser('고객 성명을 입력해주세요.', 'warning'); return; }
    if (!ssn1 || !/^\d{6}$/.test(ssn1)) { notifyUser('주민등록번호 앞 6자리를 올바르게 입력해주세요.', 'warning'); return; }
    if (!ssn2 || !/^\d{7}$/.test(ssn2)) { notifyUser('주민등록번호 뒤 7자리를 올바르게 입력해주세요.', 'warning'); return; }
    if (!phone || phone.length < 10) { notifyUser('휴대폰 번호를 숫자만 올바르게 입력해주세요.', 'warning'); return; }

    const statusBox = document.getElementById('uAuthStatusBox');
    const statusTitle = document.getElementById('uAuthStatusTitle');
    const statusDesc = document.getElementById('uAuthStatusDesc');
    const btnReq = document.getElementById('btnRequestAuth');

    if (statusBox) statusBox.style.display = 'block';
    if (btnReq) { btnReq.disabled = true; btnReq.innerText = '인증 및 분석 진행 중...'; }

    let sec = 0;
    if (statusTitle) statusTitle.innerText = `스마트폰 ${orgCd.toUpperCase()} 앱에서 즉시 인증을 완료해주세요 (0초)`;
    if (statusDesc) statusDesc.innerText = '인증 완료 시 다른 버튼을 누르지 않아도 최근 5년 병력을 자동으로 불러와 분석합니다.';

    const uiTimer = setInterval(() => {
        sec += 1;
        if (statusTitle) {
            statusTitle.innerText = sec < 15
                ? `스마트폰 ${orgCd.toUpperCase()} 앱에서 즉시 인증을 완료해주세요 (${sec}초)`
                : `최근 5년 진료·검사·입원·수술·투약 통합 분석 중... (${sec}초 경과)`;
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
        if (!resp.ok) throw new Error(`서버 응답 오류 (HTTP ${resp.status})`);

        let resData;
        try {
            resData = JSON.parse(rawText.trim());
        } catch (e) {
            throw new Error(`응답 시간 초과로 연결이 종료되었습니다 (${sec}초). 다시 시도해주세요.`);
        }

        const common = resData.data?.common || resData.common || {};
        if (resData.success === false || common.errYn === 'Y') {
            throw new Error((common.errMsg || '인증이 지연되었거나 조회에 실패했습니다. 잠시 후 다시 시도해주세요.').replace(/<\/?br\s*\/?>/gi, '\n'));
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
        notifyUser(`${name} 님의 AI 언더라이팅 심사 분석이 완료되었습니다.`, 'success');
    } catch (err) {
        if (statusTitle) statusTitle.innerText = '조회 안내';
        if (statusDesc) statusDesc.innerText = err.message;
        notifyUser(err.message, 'error');
    } finally {
        clearInterval(uiTimer);
        if (btnReq) {
            btnReq.disabled = false;
            btnReq.innerText = '간편인증 요청 및 심사 시작';
        }
    }
}

// ========================================================
// 핵심 심사 규칙 정밀 판정 엔진 (일반심사 4대 항목 무누락)
// ========================================================
function evaluateAllUnderwritingRules(hospitalBasicList, detailList, dedupDrugList) {
    const now = new Date();
    const d3m = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate());
    const d1y = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
    const d2y = new Date(now.getFullYear() - 2, now.getMonth(), now.getDate());
    const d3y = new Date(now.getFullYear() - 3, now.getMonth(), now.getDate());
    const d4y = new Date(now.getFullYear() - 4, now.getMonth(), now.getDate());
    const d5y = new Date(now.getFullYear() - 5, now.getMonth(), now.getDate());

    // 날짜별 상병 매칭 맵 (검사·수술·단독투약에 병명 연결용)
    const dateDxLookup = new Map();
    hospitalBasicList.forEach(b => {
        if (!dateDxLookup.has(b.treatmentStartDate)) {
            dateDxLookup.set(b.treatmentStartDate, b);
        }
    });

    // =========================================================================
    // [1] 최근 3개월 이내: 진찰·검사(검진포함)·확정진단·의심소견·치료·입원·수술(제왕절개포함)·투약 전수 + 5대 약물 별도 강조!
    // =========================================================================
    const visits3m = hospitalBasicList.filter(b => {
        const dt = parseUwDate(b.treatmentStartDate);
        return dt && dt >= d3m && dt <= now && !isDentalItem(b);
    });

    const surgeries3m = [];
    const exams3mRaw = [];
    detailList.forEach(d => {
        const dt = parseUwDate(d.treatmentStartDate);
        if (!dt || dt < d3m || dt > now || isDentalItem(d)) return;
        if (isSurgeryDetailRecord(d)) surgeries3m.push(d);
        else if (isExamDetailRecord(d)) exams3mRaw.push(d);
    });

    // 3개월 내 검사를 일자·병원별로 깔끔하게 묶음
    const exams3mMap = new Map();
    exams3mRaw.forEach(ex => {
        const key = `${ex.treatmentStartDate}|${hospitalMatchKey(ex.medicalCenter)}`;
        if (!exams3mMap.has(key)) {
            exams3mMap.set(key, {
                treatmentStartDate: ex.treatmentStartDate,
                medicalCenter: cleanHospitalDisplay(ex.medicalCenter),
                rawNames: []
            });
        }
        exams3mMap.get(key).rawNames.push(ex.codeName);
    });
    const exams3m = Array.from(exams3mMap.values()).map(g => {
        const sum = summarizeExamNames(g.rawNames);
        const dx = dateDxLookup.get(g.treatmentStartDate);
        return {
            treatmentStartDate: g.treatmentStartDate,
            medicalCenter: g.medicalCenter,
            examSummary: sum.summaryText,
            dxLabel: dx ? `${dx.cleanDxName}(${dx.cleanCode})` : ''
        };
    });

    const drugs3m = dedupDrugList.filter(dr => {
        const dt = parseUwDate(dr.treatmentStartDate);
        return dt && dt >= d3m && dt <= now && !isDentalItem(dr);
    });

    const specialDrugs3m = drugs3m
        .map(dr => ({ ...dr, specialCategory: detectFiveMajorDrug(dr) }))
        .filter(dr => Boolean(dr.specialCategory));

    // 3개월 내 진료 에피소드 통합 (확정진단 vs 의심소견, 외래 vs 입원 구분)
    const ep3mMap = new Map();
    visits3m.forEach(v => {
        const isSuspicion = /의심|^R[0-9]/.test(`${v.cleanDxName} ${v.cleanCode}`);
        const isHosp = v.inOutpatient.includes('입원');
        const key = `${v.cleanCode !== '-' ? v.cleanCode : v.cleanDxName}|${isHosp ? '입원' : '외래'}`;
        if (!ep3mMap.has(key)) {
            ep3mMap.set(key, {
                code: v.cleanCode,
                name: v.cleanDxName,
                actType: isHosp ? '3개월내 입원' : (isSuspicion ? '질병의심소견·진찰' : '질병확정·외래치료'),
                isHosp,
                visitDays: Math.max(1, Number(v.numberVisitDays || 1)),
                firstDate: v.treatmentStartDate,
                lastDate: v.treatmentStartDate,
                hospitals: new Set([cleanHospitalDisplay(v.medicalCenter)]),
                maxDrugDays: 0
            });
        } else {
            const ep = ep3mMap.get(key);
            ep.visitDays += Math.max(1, Number(v.numberVisitDays || 1));
            ep.hospitals.add(cleanHospitalDisplay(v.medicalCenter));
            if (v.treatmentStartDate < ep.firstDate) ep.firstDate = v.treatmentStartDate;
            if (v.treatmentStartDate > ep.lastDate) ep.lastDate = v.treatmentStartDate;
        }
    });

    // 3개월 내 단독 투약(진료 행 없이 약국 조제만 있는 건 포함) 누락 방지!
    const standaloneDrugs3m = [];
    drugs3m.forEach(dr => {
        const days = Number(dr.totalDosingDays || 1);
        let linked = false;
        ep3mMap.forEach(ep => {
            if (dr.treatmentStartDate >= ep.firstDate && dr.treatmentStartDate <= ep.lastDate) {
                ep.maxDrugDays = Math.max(ep.maxDrugDays, days);
                linked = true;
            }
        });
        if (!linked && !detectFiveMajorDrug(dr)) {
            standaloneDrugs3m.push(dr);
        }
    });

    const episodes3m = Array.from(ep3mMap.values()).map(ep => ({
        ...ep,
        dateLabel: ep.firstDate === ep.lastDate ? ep.firstDate : `${ep.firstDate} ~ ${ep.lastDate}`,
        hospitalLabel: Array.from(ep.hospitals).join(', ')
    }));

    const hasAny3m = episodes3m.length > 0 || surgeries3m.length > 0 || exams3m.length > 0 || drugs3m.length > 0;

    // =========================================================================
    // [2] 최근 1년 이내: 모든 검사 전수 포착 후 추가·재검사 확인 vs 정기·추적관찰 분류!
    // =========================================================================
    const rawExams1y = detailList.filter(d => {
        const dt = parseUwDate(d.treatmentStartDate);
        if (!dt || dt < d1y || dt > now || isDentalItem(d)) return false;
        return isExamDetailRecord(d);
    });

    const exams1yGroupMap = new Map();
    rawExams1y.forEach(d => {
        const key = `${d.treatmentStartDate}|${hospitalMatchKey(d.medicalCenter)}`;
        if (!exams1yGroupMap.has(key)) {
            exams1yGroupMap.set(key, {
                treatmentStartDate: d.treatmentStartDate,
                medicalCenter: cleanHospitalDisplay(d.medicalCenter),
                rawNames: []
            });
        }
        exams1yGroupMap.get(key).rawNames.push(d.codeName);
    });

    // 동일 상병으로 여러 날 검사를 받았는지 체크하여 재검사 가능성 판별
    const dxExamCount1y = {};
    Array.from(exams1yGroupMap.values()).forEach(g => {
        const dx = dateDxLookup.get(g.treatmentStartDate);
        const dxKey = dx ? dx.cleanCode.split('.')[0] : 'UNKNOWN';
        dxExamCount1y[dxKey] = (dxExamCount1y[dxKey] || 0) + 1;
    });

    const additionalRetest1y = [];
    const routineFollowup1y = [];

    Array.from(exams1yGroupMap.values())
        .sort((a, b) => b.treatmentStartDate.localeCompare(a.treatmentStartDate))
        .forEach(g => {
            const dx = dateDxLookup.get(g.treatmentStartDate);
            const dxCode = dx ? dx.cleanCode : '-';
            const dxName = dx ? dx.cleanDxName : '진찰·검사';
            const dxBase = dxCode.split('.')[0];
            const sum = summarizeExamNames(g.rawNames);
            const isAcuteInfection = /^J0|^J1[0-1]|^J20|^A09/.test(dxCode.replace(/\./g, ''));
            const isSuspicionOrAbnormal = /^R[0-9]|의심|이상소견/.test(`${dxCode} ${dxName}`);
            const isRepeatedDxExam = dxBase !== 'UNKNOWN' && dxExamCount1y[dxBase] >= 2;

            const itemObj = {
                treatmentStartDate: g.treatmentStartDate,
                medicalCenter: g.medicalCenter,
                dxCode,
                dxName,
                examSummary: sum.summaryText,
                isMajor: sum.isMajor
            };

            if (!isAcuteInfection && (sum.isMajor || isSuspicionOrAbnormal || isRepeatedDxExam)) {
                additionalRetest1y.push(itemObj);
            } else {
                routineFollowup1y.push(itemObj);
            }
        });

    // =========================================================================
    // [3] 최근 5년 이내: ①입원 ②수술(제왕절개포함) ③계속 7일치료 ④계속 30일투약 소분류!
    // =========================================================================
    // 3-1) 입원 (깨진 병원명 '서울특별보라매병원' 등도 상병코드+14일 이내 기준으로 완벽 1건 병합!)
    const rawHosp5y = hospitalBasicList.filter(b => {
        const dt = parseUwDate(b.treatmentStartDate);
        if (!dt || dt < d5y || dt > now || isDentalItem(b)) return false;
        return b.inOutpatient.includes('입원') || b.diagDept.includes('입원');
    });

    const sortedHosp = [...rawHosp5y].sort((a, b) => a.treatmentStartDate.localeCompare(b.treatmentStartDate));
    const mergedHosp5y = [];
    sortedHosp.forEach(h => {
        const dt = parseUwDate(h.treatmentStartDate);
        const days = Number(h.numberVisitDays || 0);
        const prev = mergedHosp5y[mergedHosp5y.length - 1];
        if (prev) {
            const prevEndDt = parseUwDate(prev.endDate);
            const gap = Math.round((dt - prevEndDt) / 86400000);
            const sameEpisode = gap <= 14 && (
                isSameHospital(prev.medicalCenter, h.medicalCenter) ||
                (prev.cleanCode !== '-' && prev.cleanCode.split('.')[0] === h.cleanCode.split('.')[0])
            );
            if (sameEpisode) {
                prev.endDate = h.treatmentStartDate;
                prev.medicalCenter = pickCleanerHospitalName(prev.medicalCenter, h.medicalCenter);
                // 포괄수가 퇴원정산 행(numberVisitDays === 0)이 더해져 7일이 8일로 부풀려지는 것 방지!
                prev.totalDays = Math.max(1, prev.totalDays + days);
                return;
            }
        }
        mergedHosp5y.push({
            treatmentStartDate: h.treatmentStartDate,
            endDate: h.treatmentStartDate,
            medicalCenter: cleanHospitalDisplay(h.medicalCenter),
            diagDept: h.diagDept,
            cleanCode: h.cleanCode,
            cleanDxName: h.cleanDxName,
            totalDays: Math.max(1, days)
        });
    });
    mergedHosp5y.sort((a, b) => b.treatmentStartDate.localeCompare(a.treatmentStartDate));

    // 3-2) 수술 (제왕절개 포함, 포괄수가 중복 기재 1건 압축)
    const rawSurg5y = detailList.filter(d => {
        const dt = parseUwDate(d.treatmentStartDate);
        if (!dt || dt < d5y || dt > now || isDentalItem(d)) return false;
        return isSurgeryDetailRecord(d);
    });

    const sortedSurg = [...rawSurg5y].sort((a, b) => a.treatmentStartDate.localeCompare(b.treatmentStartDate));
    const mergedSurg5y = [];
    sortedSurg.forEach(s => {
        const dt = parseUwDate(s.treatmentStartDate);
        const shortSurg = conciseSurgName(s.codeName);
        const prev = mergedSurg5y[mergedSurg5y.length - 1];
        if (prev && isSameHospital(prev.medicalCenter, s.medicalCenter)) {
            const prevDt = parseUwDate(prev.endDate);
            if (Math.round((dt - prevDt) / 86400000) <= 14) {
                prev.endDate = s.treatmentStartDate;
                prev.medicalCenter = pickCleanerHospitalName(prev.medicalCenter, s.medicalCenter);
                prev.surgNames.add(shortSurg);
                return;
            }
        }
        const matchedBasic = hospitalBasicList.find(b =>
            isSameHospital(b.medicalCenter, s.medicalCenter) &&
            Math.abs((parseUwDate(b.treatmentStartDate) - dt) / 86400000) <= 10
        );
        mergedSurg5y.push({
            treatmentStartDate: s.treatmentStartDate,
            endDate: s.treatmentStartDate,
            medicalCenter: cleanHospitalDisplay(s.medicalCenter),
            surgNames: new Set([shortSurg]),
            dxCode: matchedBasic ? matchedBasic.cleanCode : '-',
            dxName: matchedBasic ? matchedBasic.cleanDxName : ''
        });
    });

    const finalSurgList5y = mergedSurg5y
        .map(s => ({
            treatmentStartDate: s.treatmentStartDate,
            medicalCenter: s.medicalCenter,
            codeName: Array.from(s.surgNames).join(' · '),
            dxCode: s.dxCode,
            dxName: s.dxName
        }))
        .sort((a, b) => b.treatmentStartDate.localeCompare(a.treatmentStartDate));

    // 3-3) 동일 원인 계속하여 7일 이상 치료 (실제 치료일수 합산, 깨진 병원명 중복 제거)
    const diseaseGroups = {};
    hospitalBasicList.forEach(b => {
        const dt = parseUwDate(b.treatmentStartDate);
        if (!dt || dt < d5y || dt > now || isDentalItem(b)) return;
        const baseCode = b.cleanCode !== '-' ? b.cleanCode.split('.')[0] : b.cleanDxName;
        if (!baseCode || baseCode === '-') return;
        if (!diseaseGroups[baseCode]) {
            diseaseGroups[baseCode] = { code: b.cleanCode, name: b.cleanDxName, records: [] };
        }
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
            // 깨진 병원명 중복 병합
            const uniqHosp = [];
            ep.items.forEach(it => {
                const cName = cleanHospitalDisplay(it.medicalCenter);
                const idx = uniqHosp.findIndex(u => isSameHospital(u, cName));
                if (idx === -1) uniqHosp.push(cName);
                else uniqHosp[idx] = pickCleanerHospitalName(uniqHosp[idx], cName);
            });
            // 포괄수가 0일 정산행 보정
            let realDays = 0;
            const dateMax = new Map();
            ep.items.forEach(it => {
                const d = Number(it.numberVisitDays || 0);
                const prevD = dateMax.get(it.treatmentStartDate) || 0;
                if (d > prevD) dateMax.set(it.treatmentStartDate, d);
            });
            dateMax.forEach(v => { realDays += v; });
            if (realDays < 7) return;

            treat7d5y.push({
                code: g.code,
                name: g.name,
                hospital: uniqHosp.join(', '),
                continuousDays: realDays,
                startDate: formatLocalDate(ep.start),
                lastDate: formatLocalDate(ep.end)
            });
        });
    });
    treat7d5y.sort((a, b) => b.lastDate.localeCompare(a.lastDate));

    // 3-4) 동일 원인 계속하여 30일 이상 투약 (성분별 계산 + 요약브리핑용 목적별 그룹화)
    const drugGroups = {};
    dedupDrugList.forEach(dr => {
        const dt = parseUwDate(dr.treatmentStartDate);
        if (!dt || dt < d5y || dt > now || isDentalItem(dr)) return;
        const compKey = String(
            dr.componentName && dr.componentName !== '-'
                ? dr.componentName.toLowerCase().replace(/\(.*?\)/g, '').trim()
                : dr.shortMedName
        );
        if (!compKey || /sodium chloride|dextrose|oxygen|simethicone|benoxinate/.test(compKey)) return;

        if (!drugGroups[compKey]) {
            drugGroups[compKey] = {
                name: dr.shortMedName,
                purpose: dr.purpose,
                sensitiveTag: detectUnderwritingSensitiveDrug(dr),
                records: []
            };
        }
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
            const uniqHosp = [];
            ep.items.forEach(it => {
                const h = cleanHospitalDisplay(it.prescribingHospital || it.medicalCenter);
                if (!isPharmacyRecord({ medicalCenter: h }) && !uniqHosp.some(u => isSameHospital(u, h))) {
                    uniqHosp.push(h);
                }
            });
            drug30d5y.push({
                name: g.name,
                purpose: g.purpose,
                sensitiveTag: g.sensitiveTag,
                hospital: uniqHosp.slice(0, 2).join(', ') || cleanHospitalDisplay(ep.items[0]?.medicalCenter),
                continuousDays: ep.totalDays,
                visitCount: ep.visitCount,
                startDate: formatLocalDate(ep.start),
                lastDate: formatLocalDate(ep.end)
            });
        });
    });
    drug30d5y.sort((a, b) => b.lastDate.localeCompare(a.lastDate));

    // 요약 브리핑 & 카톡 복사용 질환/약효군 단위 초간결 압축 (예: 위장·식도염약 최장 119일)
    const purposeGroupMap = new Map();
    drug30d5y.forEach(d => {
        const pKey = d.sensitiveTag || d.purpose;
        const cur = purposeGroupMap.get(pKey);
        if (!cur || d.continuousDays > cur.maxDays) {
            purposeGroupMap.set(pKey, {
                purpose: pKey,
                repDrug: d.name,
                maxDays: d.continuousDays,
                startDate: d.startDate,
                lastDate: d.lastDate,
                isSensitive: Boolean(d.sensitiveTag)
            });
        }
    });
    const groupedDrug30Summary = Array.from(purposeGroupMap.values()).sort((a, b) => b.maxDays - a.maxDays);

    // =========================================================================
    // [4] 최근 5년 이내 11대 중대질병 (고혈압·당뇨 포함 10대 + 실손 직장·항문 분리 + 약물 역추적 보완)
    // =========================================================================
    const critical11Defs = [
        { id: 'leukemia', label: '백혈병', regex: /^C9[1-5]/, indemnityOnly: false },
        { id: 'cancer', label: '암', regex: /^(C[0-9]{2}|D0[0-9])/, indemnityOnly: false },
        { id: 'htn', label: '고혈압', regex: /^I1[0-5]/, indemnityOnly: false, keywords: ['고혈압'] },
        { id: 'angina', label: '협심증', regex: /^I20/, indemnityOnly: false, keywords: ['협심증'] },
        { id: 'ami', label: '심근경색', regex: /^I2[1-3]/, indemnityOnly: false, keywords: ['심근경색'] },
        { id: 'valve', label: '심장판막증', regex: /^(I0[5-8]|I3[4-7])/, indemnityOnly: false, keywords: ['판막'] },
        { id: 'cirrhosis', label: '간경화증', regex: /^K74/, indemnityOnly: false, keywords: ['간경변', '간경화'] },
        { id: 'stroke', label: '뇌졸중증(뇌출혈·뇌경색)', regex: /^I6[0-4]/, indemnityOnly: false, keywords: ['뇌출혈', '뇌경색', '뇌졸중'] },
        { id: 'diabetes', label: '당뇨병', regex: /^E1[0-4]/, indemnityOnly: false, keywords: ['당뇨'] },
        { id: 'hiv', label: '에이즈 및 HIV보균', regex: /^(B2[0-4]|Z21)/, indemnityOnly: false },
        {
            id: 'anorectal',
            label: '직장·항문질환(실손만 해당)',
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
                    medicalCenter: cleanHospitalDisplay(b.medicalCenter),
                    indemnityOnly: def.indemnityOnly
                };
                if (def.indemnityOnly) dis11IndemnityOnly.push(entry);
                else dis11General.push(entry);
                break;
            }
        }
    });

    // 상병코드가 누락되었더라도 5년 내 혈압강하제·당뇨약 처방이 있으면 11대 질병 확인 항목으로 안전 포착
    if (!dis11General.some(d => d.diseaseId === 'htn')) {
        const htnDrug = dedupDrugList.find(dr => {
            const dt = parseUwDate(dr.treatmentStartDate);
            return dt && dt >= d5y && detectFiveMajorDrug(dr) === '혈압강하제';
        });
        if (htnDrug) {
            dis11General.push({
                treatmentStartDate: htnDrug.treatmentStartDate,
                diseaseId: 'htn',
                diseaseCategory: '고혈압(혈압약 확인)',
                primaryDxCode: '약물확인',
                primaryDxName: `${htnDrug.shortMedName} 처방`,
                medicalCenter: cleanHospitalDisplay(htnDrug.medicalCenter),
                indemnityOnly: false
            });
        }
    }

    // [5] 일반심사 숨은 리스크 간결 태그 생성
    const compactRiskBadges = [];
    const sensitiveLongDrugs = groupedDrug30Summary.filter(g => g.isSensitive);
    if (sensitiveLongDrugs.length > 0) {
        compactRiskBadges.push(`인수주의 약물: ${sensitiveLongDrugs.map(s => `${s.purpose} ${s.maxDays}일(${shortYm(s.startDate)})`).join(' · ')}`);
    }
    const erVisits = hospitalBasicList.filter(b => b.diagDept.includes('응급'));
    if (erVisits.length >= 2) {
        compactRiskBadges.push(`5년 내 응급실 내원 ${erVisits.length}회 (${erVisits[0].cleanDxName} 등)`);
    }
    const suspGlaucoma = hospitalBasicList.find(b => /H40/.test(b.cleanCode) || b.cleanDxName.includes('녹내장'));
    if (suspGlaucoma) {
        compactRiskBadges.push(`과거 의심소견: ${suspGlaucoma.cleanDxName}(${shortYm(suspGlaucoma.treatmentStartDate)})`);
    }

    const stdPass = (
        !hasAny3m &&
        additionalRetest1y.length === 0 &&
        mergedHosp5y.length === 0 &&
        finalSurgList5y.length === 0 &&
        treat7d5y.length === 0 &&
        drug30d5y.length === 0 &&
        dis11General.length === 0
    );

    // =========================================================================
    // [6] 유병자(간편심사) 최적 플랜 매칭 (3.5.5 ~ 3.0.5)
    // =========================================================================
    const hosp3m = mergedHosp5y.filter(h => parseUwDate(h.treatmentStartDate) >= d3m);
    const retest3m = additionalRetest1y.filter(r => parseUwDate(r.treatmentStartDate) >= d3m && r.isMajor);
    const findings3m = hosp3m.length + surgeries3m.length + retest3m.length;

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

    let simGrade = '3.5.5 가능';
    let simReasonShort = '3개월 소견 · 5년 입원/수술 · 6대질병 모두 해당 없음';
    let simPass = true;

    if (findings3m > 0) {
        simGrade = '3개월 경과 확인';
        simReasonShort = '최근 3개월 내 입원·수술·정밀재검 이력 존재 (치료종결 후 3개월 경과 확인)';
        simPass = false;
    } else if (dis6Items.length > 0) {
        simGrade = '유병자 고지심사';
        simReasonShort = `5년 내 6대 중대질병(${dis6Items.map(d => d.diseaseCategory).join(', ')}) 이력 존재`;
        simPass = false;
    } else if (!hs5y) {
        simGrade = '3.5.5 무고지 통과';
        simPass = true;
    } else if (!hs4y) {
        simGrade = '3.4.5 / 3.3.5 통과';
        simReasonShort = '마지막 입원·수술 만 4년 경과 → 입원·수술·30일투약 모두 무고지 통과';
        simPass = true;
    } else if (!hs3y) {
        simGrade = '3.3.5 / 3.2.5 통과';
        simReasonShort = '최근 3년 내 입원·수술 없음 → 입원·수술·30일투약 모두 무고지 통과';
        simPass = true;
    } else if (!hs2y) {
        simGrade = '3.2.5 무고지 통과';
        simReasonShort = '최근 2년 내 입원·수술 없음 → 무고지 통과';
        simPass = true;
    } else if (!hs1y) {
        simGrade = '3.1.5 무고지 통과';
        simReasonShort = '최근 1년 내 입원·수술 없음 → 3.1.5 플랜 무고지 통과';
        simPass = true;
    } else {
        simGrade = '3.0.5 / 고지심사';
        simReasonShort = '최근 1년 내 입원·수술 존재 → 3.0.5 플랜 또는 고지심사 권장';
        simPass = false;
    }

    const headlineVerdict = stdPass
        ? '건강체(표준체) 무고지 청약 가능'
        : (simPass && (mergedHosp5y.length > 0 || finalSurgList5y.length > 0 || sensitiveLongDrugs.length > 0 || drug30d5y.length >= 2))
            ? `[${simGrade}] 간편심사 청약 유리 (과거 입원·수술·장기투약 무고지)`
            : `건강체 고지심사 vs [${simGrade}] 비교 추천`;

    // =========================================================================
    // [7] 카톡 붙여넣기용 초간결 고지문 생성 (병원명 완전 제외!)
    // =========================================================================
    const buildCleanKakaoTexts = (custName) => {
        const stdLines = [`[${custName}님 일반심사 고지 요약]`];

        // 1. 3개월
        if (!hasAny3m) {
            stdLines.push('■ 3개월 내 진료/투약 : 없음');
        } else {
            stdLines.push('■ 3개월 내 진료/검사/투약');
            episodes3m.forEach(ep => {
                stdLines.push(`- ${shortYm(ep.lastDate)} ${ep.name}(${ep.code}) : ${ep.isHosp ? '입원' : '통원'} ${ep.visitDays}일${ep.maxDrugDays ? ` · 약 ${ep.maxDrugDays}일` : ''} (완치)`);
            });
            surgeries3m.forEach(s => {
                stdLines.push(`- ${shortYm(s.treatmentStartDate)} 수술 : ${conciseSurgName(s.codeName)}`);
            });
            if (specialDrugs3m.length > 0) {
                const uniqSp = Array.from(new Set(specialDrugs3m.map(d => d.specialCategory)));
                stdLines.push(`  ※ 5대 약물 포함 : ${uniqSp.join(', ')}`);
            }
        }

        // 2. 1년 검사
        if (additionalRetest1y.length === 0) {
            stdLines.push('■ 1년 내 추가/재검사 : 없음');
        } else {
            stdLines.push('■ 1년 내 검사 확인');
            additionalRetest1y.forEach(ex => {
                stdLines.push(`- ${shortYm(ex.treatmentStartDate)} ${ex.dxName}(${ex.dxCode}) : ${ex.examSummary}`);
            });
        }

        // 3. 5년 입원/수술
        if (mergedHosp5y.length === 0 && finalSurgList5y.length === 0) {
            stdLines.push('■ 5년 내 입원/수술 : 없음');
        } else {
            stdLines.push('■ 5년 내 입원/수술');
            mergedHosp5y.forEach(h => {
                const matchS = finalSurgList5y.find(s => Math.abs((parseUwDate(s.treatmentStartDate) - parseUwDate(h.treatmentStartDate)) / 86400000) <= 14);
                stdLines.push(`- ${shortYm(h.treatmentStartDate)} ${h.cleanDxName}(${h.cleanCode}) : 입원 ${h.totalDays}일${matchS ? ` · 수술(${matchS.codeName})` : ''}`);
            });
            finalSurgList5y.forEach(s => {
                const already = mergedHosp5y.some(h => Math.abs((parseUwDate(s.treatmentStartDate) - parseUwDate(h.treatmentStartDate)) / 86400000) <= 14);
                if (!already) {
                    stdLines.push(`- ${shortYm(s.treatmentStartDate)} ${s.dxName || '수술'}${s.dxCode !== '-' ? `(${s.dxCode})` : ''} : 수술(${s.codeName})`);
                }
            });
        }

        // 4. 5년 7일치료 / 30일투약
        if (treat7d5y.length > 0) {
            stdLines.push('■ 5년 내 7일 이상 치료');
            treat7d5y.forEach(t => {
                stdLines.push(`- ${shortYm(t.startDate)} ${t.name}(${t.code}) : 총 ${t.continuousDays}일`);
            });
        }
        if (groupedDrug30Summary.length > 0) {
            stdLines.push('■ 5년 내 30일 이상 투약');
            groupedDrug30Summary.forEach(g => {
                stdLines.push(`- ${shortYm(g.startDate)}~${shortYm(g.lastDate)} ${g.purpose} : 총 ${g.maxDays}일`);
            });
        }
        if (treat7d5y.length === 0 && groupedDrug30Summary.length === 0) {
            stdLines.push('■ 5년 내 7일치료/30일투약 : 없음');
        }

        // 5. 11대 질병
        if (dis11General.length === 0 && dis11IndemnityOnly.length === 0) {
            stdLines.push('■ 5년 내 11대 중대질병 : 없음');
        } else {
            stdLines.push('■ 5년 내 11대 중대질병');
            dis11General.forEach(d => stdLines.push(`- [${d.diseaseCategory}] ${shortYm(d.treatmentStartDate)} ${d.primaryDxName}(${d.primaryDxCode})`));
            dis11IndemnityOnly.forEach(d => stdLines.push(`- [실손만 해당] ${shortYm(d.treatmentStartDate)} ${d.primaryDxName}(${d.primaryDxCode})`));
        }

        // 간편심사 초간결 카톡 요약 (병원명 제외)
        const lastHospDates = [...mergedHosp5y.map(h => h.treatmentStartDate), ...finalSurgList5y.map(s => s.treatmentStartDate)].sort().reverse();
        const simLines = [
            `[${custName}님 간편심사 추천 : ${simGrade}]`,
            `• 3개월 내 입원·수술·재검소견 : ${findings3m === 0 ? '없음' : `${findings3m}건 확인필요`}${episodes3m.length > 0 && findings3m === 0 ? ` (${shortYm(episodes3m[0].lastDate)} 단순 통원은 고지 제외)` : ''}`,
            `• 5년 내 입원·수술 : ${lastHospDates.length === 0 ? '없음' : `마지막 ${shortYm(lastHospDates[0])} 경과`}`,
            `• 5년 내 6대 중대질병 : ${dis6Items.length === 0 ? '없음' : dis6Items.map(d => d.diseaseCategory).join(', ')}`,
            `▶ 결론 : ${simReasonShort}`
        ];

        return {
            stdText: stdLines.join('\n'),
            simText: simLines.join('\n')
        };
    };

    // 치아보험 3대 항목
    const dentureItems = [];
    const cavityItems = [];
    const perioItems = [];

    hospitalBasicList.forEach(b => {
        const dt = parseUwDate(b.treatmentStartDate);
        const plainCode = b.cleanCode.replace(/\./g, '');
        if (b.cleanDxName.includes('틀니') || b.cleanDxName.includes('의치')) dentureItems.push(b);
        if (dt && dt >= d1y && (plainCode.startsWith('K02') || b.cleanDxName.includes('우식') || b.cleanDxName.includes('충치'))) cavityItems.push(b);
    });

    detailList.forEach(d => {
        const dt = parseUwDate(d.treatmentStartDate);
        if (!dt || dt < d5y) return;
        const combo = `${d.codeName || ''} ${d.medicalDetails || ''}`;
        if (!/후처치/.test(combo) && /치주소파술|치은박리|구강내소염수술|치은절제|(치주.*수술)|(치주.*발치)/.test(combo)) {
            perioItems.push(d);
        }
    });

    return {
        headlineVerdict,
        compactRiskBadges,
        groupedDrug30Summary,
        buildCleanKakaoTexts,
        stdEval: {
            pass: stdPass,
            hasAny3m,
            episodes3m,
            surgeries3m,
            exams3m,
            drugs3m,
            standaloneDrugs3m,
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
            desc: simReasonShort,
            findings3m,
            hospSurg5y: mergedHosp5y.length + finalSurgList5y.length,
            dis6Items,
            hospItems5y: mergedHosp5y,
            surgItems5y: finalSurgList5y,
            hosp3m,
            surg3m: surgeries3m,
            retest3m
        },
        denEval: { dentureItems, cavityItems, perioItems }
    };
}

// ========================================================
// 카톡 복사용 클립보드 함수
// ========================================================
function copyUwText(mode) {
    const text = mode === 'simple' ? (window._copyTextSimple || '') : (window._copyTextStandard || '');
    if (!text) {
        notifyUser('먼저 고객 간편인증 조회를 완료해주세요.', 'warning');
        return;
    }
    navigator.clipboard.writeText(text).then(() => {
        notifyUser(`${mode === 'simple' ? '간편플랜 요약' : '일반심사 고지문'}(병원명 제외)이 복사되었습니다. 카톡에 바로 붙여넣으세요!`, 'success');
    });
}

// ========================================================
// 상단 4카드 아래에 들어가는 직관적 요약 브리핑 보드 (줄글 배제 · 칩 중심)
// ========================================================
function renderExecutiveActionBoard(fullEval, aiData = null) {
    const board = document.getElementById('uwExecutiveBoard');
    if (!board) return;

    const { stdEval, simEval, headlineVerdict, compactRiskBadges, groupedDrug30Summary } = fullEval;
    const finalTitle = aiData?.finalHeadline || headlineVerdict;
    const finalWhy = aiData?.whyThisTrack || simEval.desc;

    const makePassChip = (txt = '해당 없음 (통과)') => `<span class="exec-chip" style="background:#ecfdf5; border-color:#a7f3d0; color:#047857; font-weight:700;">✓ ${txt}</span>`;

    // 카드 1: 최근 3개월 & 1년 검사 요약 (병원명 없이 깔끔하게!)
    const chips3m1y = [];
    stdEval.episodes3m.forEach(ep => {
        chips3m1y.push(`<span class="exec-chip"><span class="uw-badge b-Visit3m">3개월</span> ${shortYm(ep.lastDate)} ${ep.name}(${ep.code}) · ${ep.isHosp ? '입원' : '통원'} ${ep.visitDays}일${ep.maxDrugDays ? `·약${ep.maxDrugDays}일` : ''}</span>`);
    });
    if (stdEval.specialDrugs3m.length > 0) {
        const spNames = Array.from(new Set(stdEval.specialDrugs3m.map(d => d.specialCategory))).join('·');
        chips3m1y.push(`<span class="exec-chip"><span class="uw-badge b-special">5대약물</span> ${spNames} 포함</span>`);
    }
    stdEval.items1y.forEach(ex => {
        chips3m1y.push(`<span class="exec-chip"><span class="uw-badge b-treat7">1년검사</span> ${shortYm(ex.treatmentStartDate)} ${ex.dxName} (${ex.examSummary})</span>`);
    });
    if (chips3m1y.length === 0) chips3m1y.push(makePassChip('최근 3개월 진료 및 1년 추가검사 없음'));

    // 카드 2: 최근 5년 입원 · 수술 (병원명 제외, 컬러 배지 분리!)
    const chipsHospSurg = [];
    stdEval.hospItems5y.forEach(h => {
        chipsHospSurg.push(`<span class="exec-chip"><span class="uw-badge b-hosp">입원 ${h.totalDays}일</span> ${shortYm(h.treatmentStartDate)} ${h.cleanDxName}(${h.cleanCode})</span>`);
    });
    stdEval.surgItems5y.forEach(s => {
        chipsHospSurg.push(`<span class="exec-chip"><span class="uw-badge b-surg">수술</span> ${shortYm(s.treatmentStartDate)} ${s.codeName}</span>`);
    });
    if (chipsHospSurg.length === 0) chipsHospSurg.push(makePassChip('5년 내 입원 · 수술 없음'));

    // 카드 3: 최근 5년 계속 7일 치료 · 계속 30일 투약 (질환/약효군 단위 초간결 압축!)
    const chipsLong = [];
    stdEval.treat7dItems.forEach(t => {
        chipsLong.push(`<span class="exec-chip"><span class="uw-badge b-treat7">7일치료</span> ${shortYm(t.startDate)} ${t.name}(${t.code}) <b>${t.continuousDays}일</b></span>`);
    });
    groupedDrug30Summary.forEach(g => {
        const badgeCls = g.isSensitive ? 'b-special' : 'b-drug30';
        chipsLong.push(`<span class="exec-chip"><span class="uw-badge ${badgeCls}">30일투약</span> ${g.purpose} <b>${g.maxDays}일</b> (${shortYm(g.startDate)})</span>`);
    });
    if (chipsLong.length === 0) chipsLong.push(makePassChip('7일 이상 치료 · 30일 이상 투약 없음'));

    // 카드 4: 최근 5년 11대 중대질병 & 간편심사 가이드
    const chips11Dis = [];
    stdEval.dis11Items.forEach(d => {
        chips11Dis.push(`<span class="exec-chip"><span class="uw-badge b-hosp">${d.diseaseCategory}</span> ${shortYm(d.treatmentStartDate)} ${d.primaryDxName}(${d.primaryDxCode})</span>`);
    });
    stdEval.dis11IndemnityOnly.forEach(d => {
        chips11Dis.push(`<span class="exec-chip"><span class="uw-badge b-indem">실손만</span> ${shortYm(d.treatmentStartDate)} ${d.primaryDxName}(${d.primaryDxCode})</span>`);
    });
    if (chips11Dis.length === 0) chips11Dis.push(makePassChip('11대 중대질병(암·뇌·심·고혈압·당뇨 등) 없음'));

    board.innerHTML = `
        <div class="exec-board-card">
            <div class="exec-head">
                <div>
                    <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                        <span class="uw-badge b-special">AI 심사 전략 브리핑</span>
                        <span class="point-tag tag-pass" style="font-size:12px;">추천 트랙: ${simEval.pass && !stdEval.pass ? simEval.grade : (stdEval.pass ? '건강체(표준체)' : simEval.grade)}</span>
                    </div>
                    <div class="exec-verdict-line">${finalTitle}</div>
                    <div class="exec-reason-line">${finalWhy}</div>
                </div>
                <div class="no-print" style="display:flex; gap:8px; flex-wrap:wrap;">
                    <button type="button" class="btn-sgez" onclick="copyUwText('standard')">
                        <i class="fa-regular fa-copy"></i> 일반심사 고지문 복사
                    </button>
                    <button type="button" class="btn-sgez btn-navy" onclick="copyUwText('simple')">
                        <i class="fa-solid fa-bolt" style="color:#00e6f6;"></i> 추천 간편플랜 요약 복사
                    </button>
                </div>
            </div>

            ${compactRiskBadges.length > 0 ? `
                <div class="exec-risk-strip">
                    <strong style="color:#b45309;">⚠️ 일반심사 참고 포인트:</strong>
                    ${compactRiskBadges.map(b => `<span style="background:#ffffff; border:1px solid #fcd34d; padding:2px 9px; border-radius:999px; font-weight:700;">${b}</span>`).join('')}
                </div>
            ` : ''}

            <div class="exec-grid-checklist">
                <div class="exec-check-item">
                    <div class="exec-check-top">
                        <span class="exec-check-title">1. 최근 3개월 진료·투약 & 1년 검사</span>
                        <span class="point-tag ${(stdEval.hasAny3m || stdEval.items1y.length > 0) ? 'tag-warn' : 'tag-pass'}">${(stdEval.hasAny3m || stdEval.items1y.length > 0) ? '고지 확인' : '해당 없음'}</span>
                    </div>
                    <div class="exec-chip-list">${chips3m1y.join('')}</div>
                </div>

                <div class="exec-check-item">
                    <div class="exec-check-top">
                        <span class="exec-check-title">2. 최근 5년 입원 · 수술 (제왕절개 포함)</span>
                        <span class="point-tag ${(stdEval.hospItems5y.length + stdEval.surgItems5y.length) > 0 ? 'tag-warn' : 'tag-pass'}">${(stdEval.hospItems5y.length + stdEval.surgItems5y.length) > 0 ? `총 ${stdEval.hospItems5y.length + stdEval.surgItems5y.length}건` : '해당 없음'}</span>
                    </div>
                    <div class="exec-chip-list">${chipsHospSurg.join('')}</div>
                </div>

                <div class="exec-check-item">
                    <div class="exec-check-top">
                        <span class="exec-check-title">3. 최근 5년 계속 7일치료 · 30일투약</span>
                        <span class="point-tag ${(stdEval.treat7dItems.length + groupedDrug30Summary.length) > 0 ? 'tag-warn' : 'tag-pass'}">${(stdEval.treat7dItems.length + groupedDrug30Summary.length) > 0 ? '일반심사만 고지' : '해당 없음'}</span>
                    </div>
                    <div class="exec-chip-list">${chipsLong.join('')}</div>
                </div>

                <div class="exec-check-item">
                    <div class="exec-check-top">
                        <span class="exec-check-title">4. 최근 5년 11대 중대질병 (고혈압·당뇨·실손항문)</span>
                        <span class="point-tag ${stdEval.dis11Items.length > 0 ? 'tag-warn' : 'tag-pass'}">${stdEval.dis11Items.length > 0 ? '고지 필수' : '해당 없음'}</span>
                    </div>
                    <div class="exec-chip-list">${chips11Dis.join('')}</div>
                </div>
            </div>
        </div>
    `;
}

// ========================================================
// Gemini AI 보조 코멘트 연동 (짧고 직관적으로 유지)
// ========================================================
async function requestAiUnderwritingBriefing(payload, fullEval) {
    const stdStatus = document.getElementById('aiStdStatus');
    const stdSummary = document.getElementById('aiStdSummary');
    const stdDetails = document.getElementById('aiStdDetails');
    const simStatus = document.getElementById('aiSimStatus');
    const simSummary = document.getElementById('aiSimSummary');
    const simDetails = document.getElementById('aiSimDetails');

    if (stdStatus) { stdStatus.className = 'point-tag tag-pass'; stdStatus.innerText = 'AI 분석 중...'; }
    if (simStatus) { simStatus.className = 'point-tag tag-pass'; simStatus.innerText = 'AI 매칭 중...'; }

    try {
        const res = await callUnderwritingApi({ action: 'ai_analyze', analysisPayload: payload });
        const ai = res.aiResult || {};

        if (stdStatus) {
            stdStatus.className = payload.standard.pass ? 'point-tag tag-pass' : 'point-tag tag-warn';
            stdStatus.innerText = payload.standard.pass ? '표준체 무고지 가능' : '일반심사 고지대상 있음';
        }
        if (simStatus) {
            simStatus.className = payload.simple.pass ? 'point-tag tag-pass' : 'point-tag tag-warn';
            simStatus.innerText = payload.simple.grade;
        }
        if (stdSummary && ai.standardSummary) stdSummary.innerText = ai.standardSummary;
        if (stdDetails) {
            stdDetails.innerHTML = [
                ai.threeMonthsNote ? `<div>• <b>3개월:</b> ${ai.threeMonthsNote}</div>` : '',
                ai.oneYearNote ? `<div>• <b>1년:</b> ${ai.oneYearNote}</div>` : '',
                ai.fiveYearsNote ? `<div>• <b>5년:</b> ${ai.fiveYearsNote}</div>` : ''
            ].filter(Boolean).join('');
        }
        if (simSummary && ai.simpleSummary) simSummary.innerText = ai.simpleSummary;
        if (simDetails) {
            const plans = Array.isArray(ai.simpleCandidatePlans) && ai.simpleCandidatePlans.length > 0
                ? ai.simpleCandidatePlans.join(' / ')
                : payload.simple.grade;
            simDetails.innerHTML = `<div>• <b>추천 상품군:</b> <span style="color:#059669; font-weight:800;">${plans}</span></div>`;
        }
    } catch (err) {
        if (stdStatus) {
            stdStatus.className = payload.standard.pass ? 'point-tag tag-pass' : 'point-tag tag-warn';
            stdStatus.innerText = payload.standard.pass ? '표준체 가능' : '고지항목 확인';
        }
        if (simStatus) simStatus.innerText = payload.simple.grade;
    }
}

// ========================================================
// 전체 화면 렌더링 (컬러 배지 + 4대 알릴의무 완벽 분류)
// ========================================================
function renderUnderwritingData(data, patientName) {
    if (!data) return;

    const cleanName = patientName || '고객';
    window._currentPatientName = cleanName;

    const elName = document.getElementById('uCustName');
    const elAvatar = document.getElementById('uCustAvatar');
    const elStatus = document.getElementById('uCustStatus');
    if (elName) elName.innerText = cleanName + ' 님';
    if (elAvatar) elAvatar.innerText = cleanName.charAt(0);
    if (elStatus) elStatus.innerText = 'AI 언더라이팅 완료';
    document.title = `AI 언더라이팅 리포트 - ${cleanName} 님`;

    // 1. 기본 진료내역 정규화 및 약국 행 분리
    const rawBasic = data.basicMedicalTreatmentInfoList || data.resBasicTreatList || [];
    const allNormalizedBasic = rawBasic.map(item => {
        const rawCode = item.primaryDxCode || item.resDiseaseCode || item.diseaseCode || '-';
        const rawDxName = item.primaryDxName || item.resDiseaseName || item.diseaseName || '-';
        return {
            treatmentStartDate: normalizeDateDisplay(item.treatmentStartDate || item.resTreatStartDate || item.treatStartDate),
            medicalCenter: String(item.medicalCenter || item.resHospitalName || item.hospitalName || '-').trim(),
            diagDept: String(item.diagDept || item.resTreatDept || item.treatDept || '일반').trim(),
            inOutpatient: String(item.inOutpatient || item.resInOutpatient || (String(item.diagDept || '').includes('입원') ? '입원' : '외래')).trim(),
            cleanCode: normalizeKcdCode(rawCode),
            cleanDxName: conciseDxName(rawDxName),
            numberVisitDays: String(item.numberVisitDays ?? item.resTreatDays ?? '1').trim(),
            medicalExpensesIPaid: item.medicalExpensesIPaid || item.resUserShareAmount || '0',
            amtBenefited: item.amtBenefited || item.resPublicShareAmount || '0',
            totalMedicalExpenses: item.totalMedicalExpenses || item.resTotalAmount || '0'
        };
    });

    const hospMap = new Map();
    allNormalizedBasic.filter(b => !isPharmacyRecord(b)).forEach(b => {
        const key = `${b.treatmentStartDate}|${hospitalMatchKey(b.medicalCenter)}|${b.cleanCode}|${b.inOutpatient}`;
        if (!hospMap.has(key)) {
            hospMap.set(key, { ...b, medicalCenter: cleanHospitalDisplay(b.medicalCenter) });
        } else {
            const prev = hospMap.get(key);
            prev.medicalCenter = pickCleanerHospitalName(prev.medicalCenter, b.medicalCenter);
            prev.numberVisitDays = String(Number(prev.numberVisitDays || 0) + Number(b.numberVisitDays || 0));
        }
    });
    const hospitalBasicList = Array.from(hospMap.values()).sort((a, b) => b.treatmentStartDate.localeCompare(a.treatmentStartDate));

    // 2. 세부내역 정규화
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

        const uKey = `${dt}|${hospitalMatchKey(center)}|${codeName}`;
        if (seenDetailSet.has(uKey)) return;
        seenDetailSet.add(uKey);

        detailList.push({
            treatmentStartDate: dt,
            medicalCenter: cleanHospitalDisplay(center),
            medicalDetails: details,
            codeName,
            singleDose: item.singleDose || item.resOneDose || '1',
            singleDoseCount: item.singleDoseCount || item.resDailyDosesNumber || '1',
            totalDosingDays: item.totalDosingDays || item.resTotalDosingdays || '1'
        });
    });

    // 3. 투약 내역 중복 제거 (동일일자 병원처방 + 약국조제 1건 통합)
    const rawDrug = data.prescriptionFormulationInfoList || data.resPrescribeDrugList || [];
    const dateHospitalMap = new Map();
    hospitalBasicList.forEach(h => {
        if (!dateHospitalMap.has(h.treatmentStartDate)) dateHospitalMap.set(h.treatmentStartDate, h.medicalCenter);
    });

    const dedupDrugMap = new Map();
    rawDrug.forEach(item => {
        const dt = normalizeDateDisplay(item.treatmentStartDate || item.resTreatStartDate);
        const center = String(item.medicalCenter || item.resHospitalName || '-').trim();
        const medName = String(item.medicineName || item.resDrugName || '-').trim();
        const shortMed = conciseMedName(medName);
        const compName = String(item.componentName || item.resIngredients || '-').trim();
        const days = Number(item.totalDosingDays || item.resTotalDosingdays || 1);
        const filled = String(item.prescriptionFilled || '').trim();

        const normComp = (compName && compName !== '-') ? compName.toLowerCase().split('(')[0].trim() : shortMed;
        const dKey = `${dt}|${normComp}`;
        const purpose = inferDrugPurpose(medName, compName, item.efficacy || item.resTreatType);
        const matchedHosp = !isPharmacyRecord({ medicalCenter: center, prescriptionFilled: filled })
            ? cleanHospitalDisplay(center)
            : (dateHospitalMap.get(dt) || cleanHospitalDisplay(center));

        const existing = dedupDrugMap.get(dKey);
        if (!existing || days > Number(existing.totalDosingDays) || (filled === '처방조제' && days >= Number(existing.totalDosingDays))) {
            dedupDrugMap.set(dKey, {
                treatmentStartDate: dt,
                medicalCenter: matchedHosp,
                prescribingHospital: matchedHosp,
                medicineName: medName,
                shortMedName: shortMed,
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
    const orgs = (data.personalCareInfoList || []).filter(o => !isPharmacyRecord(o));

    window._currentHospitalVisitList = hospitalBasicList;
    window._currentDrugList = drugList;

    // 4. 정밀 규칙 판정 실행
    const fullEval = evaluateAllUnderwritingRules(hospitalBasicList, detailList, drugList);
    const { stdEval, simEval, denEval } = fullEval;
    const cleanKakao = fullEval.buildCleanKakaoTexts(cleanName);
    window._copyTextStandard = cleanKakao.stdText;
    window._copyTextSimple = cleanKakao.simText;
    window._lastFullEval = fullEval;

    // 5. [TAB 1 상단] 4개 요약 카드 수치 업데이트
    const setElText = (id, txt, color) => {
        const el = document.getElementById(id);
        if (el) {
            el.innerText = txt;
            if (color) el.style.color = color;
        }
    };
    setElText('sumTileStdTitle', stdEval.pass ? '표준체 가능' : '고지항목 확인', stdEval.pass ? '#1d4ed8' : '#dc2626');
    setElText('sumFact3m', stdEval.hasAny3m ? `${stdEval.episodes3m.length + stdEval.surgeries3m.length}건 확인` : '해당 없음', stdEval.hasAny3m ? '#dc2626' : '#059669');
    const cnt5yAll = stdEval.hospItems5y.length + stdEval.surgItems5y.length + stdEval.treat7dItems.length + fullEval.groupedDrug30Summary.length;
    setElText('sumFact5y', cnt5yAll > 0 ? `총 ${cnt5yAll}건` : '해당 없음', cnt5yAll > 0 ? '#dc2626' : '#059669');

    setElText('sumTileSimTitle', simEval.grade, simEval.pass ? '#059669' : '#dc2626');
    setElText('sumFactSimHosp', simEval.hospSurg5y > 0 ? `${simEval.hospSurg5y}건 (경과반영)` : '없음');
    setElText('sumFactSim6Dis', simEval.dis6Items.length > 0 ? `${simEval.dis6Items.length}건` : '없음', simEval.dis6Items.length > 0 ? '#dc2626' : '#059669');

    setElText('sumTileMedCount', `병·의원 ${hospitalBasicList.length}건`, '#113f67');
    setElText('sumFact1yExam', (stdEval.items1y.length + stdEval.followup1y.length) > 0 ? `${stdEval.items1y.length + stdEval.followup1y.length}회` : '없음');
    setElText('sumFactAnorectal', stdEval.dis11IndemnityOnly.length > 0 ? `${stdEval.dis11IndemnityOnly.length}건(실손)` : '없음');

    setElText('sumTileDrugCount', `처방약 ${drugList.length}건`, '#113f67');
    setElText('sumFact5MajorDrug', stdEval.specialDrugs3m.length > 0 ? `${stdEval.specialDrugs3m.length}건 강조` : '없음', stdEval.specialDrugs3m.length > 0 ? '#dc2626' : '#059669');
    setElText('sumFact30dDrug', fullEval.groupedDrug30Summary.length > 0 ? `${fullEval.groupedDrug30Summary.length}개 질환군` : '없음');

    // 6. [TAB 1 하단] 직관적 요약 브리핑 보드 렌더링
    renderExecutiveActionBoard(fullEval, null);

    // 7. [TAB 2 건강체(일반심사)] 상단 요약 박스 + 항목별 컬러 구분 테이블 렌더링
    setElText(
        'aiStdSummary',
        stdEval.pass
            ? '최근 3개월·1년·5년·11대 중대질병 알릴의무 해당사항이 전혀 없어 표준체 무고지 청약이 가능합니다.'
            : `고지 점검 항목 — 3개월(${stdEval.episodes3m.length + stdEval.surgeries3m.length}건) · 1년검사(${stdEval.items1y.length}건) · 5년입원(${stdEval.hospItems5y.length}건) · 5년수술(${stdEval.surgItems5y.length}건) · 7일치료(${stdEval.treat7dItems.length}건) · 30일투약(${stdEval.drug30dItems.length}건) · 11대질병(${stdEval.dis11Items.length}건)`
    );

    const stdTableTbody = document.getElementById('stdTableTbody');
    if (stdTableTbody) {
        let html = '';

        // [1] 최근 3개월 이내 (확정진단·의심소견·외래·입원·수술·검사·투약 일체 + 5대 약물 강조)
        html += `<tr class="group-header-row" data-period-group="3m"><td colspan="6">1. [최근 3개월 이내] 진찰 · 검사(검진포함) · 확정진단 · 의심소견 · 치료 · 입원 · 수술(제왕절개포함) · 투약 및 ★5대 특별약물</td></tr>`;
        if (!stdEval.hasAny3m) {
            html += `<tr data-period="3m"><td colspan="6" class="clean-pass-td">최근 3개월 이내 의료행위 및 투약 기록이 없습니다. (통과)</td></tr>`;
        } else {
            // 3개월 내 입원·외래·의심소견
            stdEval.episodes3m.forEach(ep => {
                const badgeCls = ep.isHosp ? 'b-hosp' : 'b-Visit3m';
                const rowCls = ep.isHosp ? 'row-hosp' : '';
                html += `
                    <tr data-period="3m" class="${rowCls}">
                        <td style="font-weight:700;">${ep.dateLabel}</td>
                        <td style="font-weight:700;">${ep.code} (${ep.name})</td>
                        <td><span class="uw-badge ${badgeCls}">${ep.actType}</span></td>
                        <td style="text-align:center; font-weight:700;">${ep.visitDays}일${ep.maxDrugDays ? `<div style="font-size:11px; color:#64748b;">(약 ${ep.maxDrugDays}일)</div>` : ''}</td>
                        <td>${ep.hospitalLabel}</td>
                        <td style="text-align:center;"><span class="point-tag tag-warn">3개월 고지</span></td>
                    </tr>
                `;
            });
            // 3개월 내 수술(제왕절개 포함)
            stdEval.surgeries3m.forEach(s => {
                html += `
                    <tr data-period="3m" class="row-surg">
                        <td style="font-weight:700;">${s.treatmentStartDate}</td>
                        <td style="font-weight:700;">${conciseSurgName(s.codeName)}</td>
                        <td><span class="uw-badge b-surg">3개월내 수술</span></td>
                        <td style="text-align:center; font-weight:700;">1회</td>
                        <td>${s.medicalCenter}</td>
                        <td style="text-align:center;"><span class="point-tag tag-warn">고지필수</span></td>
                    </tr>
                `;
            });
            // 3개월 내 검사
            stdEval.exams3m.forEach(ex => {
                html += `
                    <tr data-period="3m" class="row-treat7">
                        <td style="font-weight:700;">${ex.treatmentStartDate}</td>
                        <td style="font-weight:600;">${ex.examSummary}${ex.dxLabel ? ` <span style="color:#64748b; font-size:12px;">(${ex.dxLabel})</span>` : ''}</td>
                        <td><span class="uw-badge b-treat7">3개월내 검사</span></td>
                        <td style="text-align:center;">1회</td>
                        <td>${ex.medicalCenter}</td>
                        <td style="text-align:center;"><span class="point-tag tag-warn">3개월 고지</span></td>
                    </tr>
                `;
            });
            // ★ 3개월 내 5대 추가고지 약물 별도 분류 강조
            stdEval.specialDrugs3m.forEach(dr => {
                html += `
                    <tr data-period="3m" class="row-special">
                        <td style="font-weight:700;">${dr.treatmentStartDate}</td>
                        <td style="font-weight:700;">${dr.shortMedName} <span style="color:#64748b; font-weight:500;">(${dr.componentName.split('(')[0]})</span></td>
                        <td><span class="uw-badge b-special">★ 5대약물: ${dr.specialCategory}</span></td>
                        <td style="text-align:center; font-weight:700;">${dr.totalDosingDays}일분</td>
                        <td>${dr.medicalCenter}</td>
                        <td style="text-align:center;"><span class="uw-badge b-special">추가고지 강조</span></td>
                    </tr>
                `;
            });
            // 단독 일반투약 누락 방지 표시
            stdEval.standaloneDrugs3m.forEach(dr => {
                html += `
                    <tr data-period="3m" class="row-drug30">
                        <td>${dr.treatmentStartDate}</td>
                        <td style="font-weight:600;">${dr.shortMedName} (${dr.purpose})</td>
                        <td><span class="uw-badge b-drug30">3개월내 단독투약</span></td>
                        <td style="text-align:center;">${dr.totalDosingDays}일분</td>
                        <td>${dr.medicalCenter}</td>
                        <td style="text-align:center;"><span class="point-tag tag-warn">3개월 고지</span></td>
                    </tr>
                `;
            });
        }

        // [2] 최근 1년 이내 검사 (전체 검사 포착 -> 추가·재검사 확인 vs 정기·일반검사 구분)
        html += `<tr class="group-header-row" data-period-group="1y"><td colspan="6">2. [최근 1년 이내] 검사 내역 전수 분류 (이상소견 추가·재검사 고지 vs 정기검사·단순검사 제외 구분)</td></tr>`;
        if (stdEval.items1y.length === 0 && stdEval.followup1y.length === 0) {
            html += `<tr data-period="1y"><td colspan="6" class="clean-pass-td">최근 1년 이내 시행된 검사 내역이 없습니다. (통과)</td></tr>`;
        } else {
            stdEval.items1y.forEach(ex => {
                html += `
                    <tr data-period="1y" class="row-treat7">
                        <td style="font-weight:700;">${ex.treatmentStartDate}</td>
                        <td style="font-weight:700;">${ex.examSummary} <span style="color:#64748b; font-weight:500;">— ${ex.dxCode} (${ex.dxName})</span></td>
                        <td><span class="uw-badge b-treat7">추가·재검사 확인</span></td>
                        <td style="text-align:center;">1회</td>
                        <td>${ex.medicalCenter}</td>
                        <td style="text-align:center;"><span class="point-tag tag-warn">재검여부 확인</span></td>
                    </tr>
                `;
            });
            stdEval.followup1y.forEach(ex => {
                html += `
                    <tr data-period="1y">
                        <td>${ex.treatmentStartDate}</td>
                        <td>${ex.examSummary} <span style="color:#64748b;">— ${ex.dxCode} (${ex.dxName})</span></td>
                        <td><span class="uw-badge b-muted">일반/정기·추적검사</span></td>
                        <td style="text-align:center;">1회</td>
                        <td>${ex.medicalCenter}</td>
                        <td style="text-align:center;"><span class="uw-badge b-muted">정기검진 제외</span></td>
                    </tr>
                `;
            });
        }

        // [3-1] 최근 5년 입원 (레드 배지)
        html += `<tr class="group-header-row" data-period-group="5y_hosp"><td colspan="6">3-1. [최근 5년 이내] 입원 이력</td></tr>`;
        if (stdEval.hospItems5y.length === 0) {
            html += `<tr data-period="5y_hosp"><td colspan="6" class="clean-pass-td">최근 5년 이내 입원 이력이 없습니다. (통과)</td></tr>`;
        } else {
            stdEval.hospItems5y.forEach(h => {
                html += `
                    <tr data-period="5y_hosp" class="row-hosp">
                        <td style="font-weight:700;">${h.treatmentStartDate}</td>
                        <td style="font-weight:700;">${h.cleanCode} (${h.cleanDxName})</td>
                        <td><span class="uw-badge b-hosp">5년내 입원 (${h.diagDept})</span></td>
                        <td style="text-align:center; font-weight:800; color:#dc2626;">입원 ${h.totalDays}일</td>
                        <td>${h.medicalCenter}</td>
                        <td style="text-align:center;"><span class="uw-badge b-hosp">고지필수</span></td>
                    </tr>
                `;
            });
        }

        // [3-2] 최근 5년 수술 (제왕절개 포함 - 퍼플 배지)
        html += `<tr class="group-header-row" data-period-group="5y_surg"><td colspan="6">3-2. [최근 5년 이내] 수술 이력 (제왕절개 포함)</td></tr>`;
        if (stdEval.surgItems5y.length === 0) {
            html += `<tr data-period="5y_surg"><td colspan="6" class="clean-pass-td">최근 5년 이내 수술(제왕절개 포함) 이력이 없습니다. (통과)</td></tr>`;
        } else {
            stdEval.surgItems5y.forEach(s => {
                html += `
                    <tr data-period="5y_surg" class="row-surg">
                        <td style="font-weight:700;">${s.treatmentStartDate}</td>
                        <td style="font-weight:700;">${s.codeName}${s.dxName ? `<div style="font-size:11.5px; color:#64748b; font-weight:500;">관련진단: ${s.dxCode} (${s.dxName})</div>` : ''}</td>
                        <td><span class="uw-badge b-surg">5년내 수술</span></td>
                        <td style="text-align:center; font-weight:700; color:#7c3aed;">수술 1건</td>
                        <td>${s.medicalCenter}</td>
                        <td style="text-align:center;"><span class="uw-badge b-surg">고지필수</span></td>
                    </tr>
                `;
            });
        }

        // [3-3] 최근 5년 동일원인 계속하여 7일 이상 치료 (앰버 배지)
        html += `<tr class="group-header-row" data-period-group="5y_treat7"><td colspan="6">3-3. [최근 5년 이내] 동일 원인으로 계속하여 7일 이상 치료 (실제 치료일수 합계)</td></tr>`;
        if (stdEval.treat7dItems.length === 0) {
            html += `<tr data-period="5y_treat7"><td colspan="6" class="clean-pass-td">최근 5년 이내 동일 원인 계속 7일 이상 치료 이력이 없습니다. (통과)</td></tr>`;
        } else {
            stdEval.treat7dItems.forEach(t => {
                html += `
                    <tr data-period="5y_treat7" class="row-treat7">
                        <td style="font-weight:700;">${formatPeriodDisplay(t.startDate, t.lastDate)}</td>
                        <td style="font-weight:700;">${t.code} (${t.name})</td>
                        <td><span class="uw-badge b-treat7">계속 7일이상 치료</span></td>
                        <td style="text-align:center; font-weight:800; color:#d97706;">총 ${t.continuousDays}일</td>
                        <td>${t.hospital}</td>
                        <td style="text-align:center;"><span class="uw-badge b-treat7">고지필수</span></td>
                    </tr>
                `;
            });
        }

        // [3-4] 최근 5년 동일원인 계속하여 30일 이상 투약 (블루 / 네이비 배지 + 단일처방 날짜 깔끔 표기)
        html += `<tr class="group-header-row" data-period-group="5y_drug30"><td colspan="6">3-4. [최근 5년 이내] 동일 원인으로 계속하여 30일 이상 투약 (실제 처방일수 합계)</td></tr>`;
        if (stdEval.drug30dItems.length === 0) {
            html += `<tr data-period="5y_drug30"><td colspan="6" class="clean-pass-td">최근 5년 이내 계속 30일 이상 투약 이력이 없습니다. (통과)</td></tr>`;
        } else {
            stdEval.drug30dItems.forEach(dr => {
                const isSens = Boolean(dr.sensitiveTag);
                const rowCls = isSens ? 'row-special' : 'row-drug30';
                const badgeCls = isSens ? 'b-special' : 'b-drug30';
                const periodTxt = formatPeriodDisplay(dr.startDate, dr.lastDate, `1회 ${dr.continuousDays}일분`);
                html += `
                    <tr data-period="5y_drug30" class="${rowCls}">
                        <td style="font-weight:700;">${periodTxt}</td>
                        <td style="font-weight:700;">${dr.name} <span style="color:#64748b; font-weight:600;">(${dr.purpose})</span></td>
                        <td><span class="uw-badge ${badgeCls}">${isSens ? `★ 주의(${dr.sensitiveTag})` : '계속 30일이상 투약'}</span></td>
                        <td style="text-align:center; font-weight:800; color:${isSens ? '#113f67' : '#2563eb'};">총 ${dr.continuousDays}일</td>
                        <td>${dr.hospital}</td>
                        <td style="text-align:center;"><span class="uw-badge ${badgeCls}">고지필수</span></td>
                    </tr>
                `;
            });
        }

        // [4] 최근 5년 11대 중대질병 (고혈압·당뇨 포함 10대 레드 vs 실손 직장·항문 청록 분리)
        html += `<tr class="group-header-row" data-period-group="5y_11dis"><td colspan="6">4. [최근 5년 이내] 11대 중대질병 (암·백혈병·고혈압·협심증·심근경색·심장판막증·간경화·뇌졸중·당뇨·HIV + ※실손 직장·항문질환)</td></tr>`;
        if (stdEval.dis11Items.length === 0 && stdEval.dis11IndemnityOnly.length === 0) {
            html += `<tr data-period="5y_11dis"><td colspan="6" class="clean-pass-td">최근 5년 이내 11대 중대질병 및 직장·항문 관련질환 이력이 없습니다. (통과)</td></tr>`;
        } else {
            stdEval.dis11Items.forEach(d => {
                html += `
                    <tr data-period="5y_11dis" class="row-hosp">
                        <td style="font-weight:700;">${d.treatmentStartDate}</td>
                        <td style="font-weight:700;">[${d.diseaseCategory}] ${d.primaryDxCode} (${d.primaryDxName})</td>
                        <td><span class="uw-badge b-hosp">11대 중대질병</span></td>
                        <td style="text-align:center;">-</td>
                        <td>${d.medicalCenter}</td>
                        <td style="text-align:center;"><span class="uw-badge b-hosp">고지필수</span></td>
                    </tr>
                `;
            });
            stdEval.dis11IndemnityOnly.forEach(d => {
                html += `
                    <tr data-period="5y_11dis" class="row-indem">
                        <td style="font-weight:700;">${d.treatmentStartDate}</td>
                        <td style="font-weight:700;">${d.primaryDxCode} (${d.primaryDxName})</td>
                        <td><span class="uw-badge b-indem">직장·항문질환 (실손전용)</span></td>
                        <td style="text-align:center;">-</td>
                        <td>${d.medicalCenter}</td>
                        <td style="text-align:center;"><span class="uw-badge b-indem">실손만 고지</span></td>
                    </tr>
                `;
            });
        }

        stdTableTbody.innerHTML = html;
    }

    // 8. [TAB 3 유병자(간편심사)] 렌더링
    setElText('aiSimSummary', `${simEval.grade} — ${simEval.desc}`);
    const simTableTbody = document.getElementById('simTableTbody');
    if (simTableTbody) {
        const calcYearsAgo = (dStr) => {
            const dt = parseUwDate(dStr);
            if (!dt) return '';
            return `약 ${((new Date() - dt) / (86400000 * 365.25)).toFixed(1)}년 경과`;
        };

        let sHtml = `<tr class="group-header-row" data-period-group="3m"><td colspan="6">1. 최근 3개월 이내 입원 · 수술 · 추가검사(재검사) 필요 소견 (※ 단순 통원·투약은 간편심사 무고지)</td></tr>`;
        if (simEval.findings3m === 0) {
            sHtml += `<tr data-cat="3m"><td colspan="6" class="clean-pass-td">최근 3개월 이내 입원·수술·정밀재검 소견이 없습니다. (통과)</td></tr>`;
        } else {
            [...simEval.hosp3m, ...simEval.surg3m, ...simEval.retest3m].forEach(it => {
                sHtml += `
                    <tr data-cat="3m" class="row-treat7">
                        <td style="font-weight:700;">${it.treatmentStartDate}</td>
                        <td style="font-weight:700;">${it.examSummary || conciseSurgName(it.codeName) || `${it.cleanCode} (${it.cleanDxName})`}</td>
                        <td><span class="uw-badge b-treat7">3개월 소견·수술·입원</span></td>
                        <td style="text-align:center;">확인필요</td>
                        <td>${it.medicalCenter}</td>
                        <td style="text-align:center;"><span class="point-tag tag-warn">경과 확인</span></td>
                    </tr>
                `;
            });
        }

        sHtml += `<tr class="group-header-row" data-period-group="5y_hosp"><td colspan="6">2. 최근 5년 이내 입원 · 수술 경과기간 점검 (3.5.5 ~ 3.1.5 선택 기준)</td></tr>`;
        if (simEval.hospSurg5y === 0) {
            sHtml += `<tr data-cat="5y_hosp"><td colspan="6" class="clean-pass-td">최근 5년 이내 입원 및 수술 이력이 없습니다. (3.5.5 무고지 가능)</td></tr>`;
        } else {
            simEval.hospItems5y.forEach(h => {
                sHtml += `
                    <tr data-cat="5y_hosp" class="row-hosp">
                        <td style="font-weight:700;">${h.treatmentStartDate}<div style="font-size:11px; color:#059669;">(${calcYearsAgo(h.treatmentStartDate)})</div></td>
                        <td style="font-weight:700;">${h.cleanCode} (${h.cleanDxName})</td>
                        <td><span class="uw-badge b-hosp">입원</span></td>
                        <td style="text-align:center; font-weight:700;">${h.totalDays}일</td>
                        <td>${h.medicalCenter}</td>
                        <td style="text-align:center;"><span class="point-tag tag-pass">${simEval.grade}</span></td>
                    </tr>
                `;
            });
            simEval.surgItems5y.forEach(s => {
                sHtml += `
                    <tr data-cat="5y_hosp" class="row-surg">
                        <td style="font-weight:700;">${s.treatmentStartDate}<div style="font-size:11px; color:#059669;">(${calcYearsAgo(s.treatmentStartDate)})</div></td>
                        <td style="font-weight:700;">${s.codeName}</td>
                        <td><span class="uw-badge b-surg">수술</span></td>
                        <td style="text-align:center;">1건</td>
                        <td>${s.medicalCenter}</td>
                        <td style="text-align:center;"><span class="point-tag tag-pass">${simEval.grade}</span></td>
                    </tr>
                `;
            });
        }

        sHtml += `<tr class="group-header-row" data-period-group="5y_6dis"><td colspan="6">3. 최근 5년 이내 6대 중대질병 (암·백혈병·협심증·심근경색·심장판막증·간경화·뇌졸중 — ※고혈압·당뇨 제외)</td></tr>`;
        if (simEval.dis6Items.length === 0) {
            sHtml += `<tr data-cat="5y_6dis"><td colspan="6" class="clean-pass-td">최근 5년 이내 6대 중대질병 이력이 없습니다. (통과)</td></tr>`;
        } else {
            simEval.dis6Items.forEach(d => {
                sHtml += `
                    <tr data-cat="5y_6dis" class="row-hosp">
                        <td style="font-weight:700;">${d.treatmentStartDate}</td>
                        <td style="font-weight:700;">[${d.diseaseCategory}] ${d.primaryDxCode} (${d.primaryDxName})</td>
                        <td><span class="uw-badge b-hosp">6대 중대질병</span></td>
                        <td style="text-align:center;">-</td>
                        <td>${d.medicalCenter}</td>
                        <td style="text-align:center;"><span class="uw-badge b-hosp">고지필수</span></td>
                    </tr>
                `;
            });
        }
        simTableTbody.innerHTML = sHtml;
    }

    // 9. [TAB 4 치아] 렌더링
    const denTableTbody = document.getElementById('denTableTbody');
    if (denTableTbody) {
        let dHtml = `<tr class="group-header-row" data-period-group="denture"><td colspan="6">1. 틀니(의치) 치료·착용 이력</td></tr>`;
        dHtml += denEval.dentureItems.length === 0
            ? `<tr data-cat="denture"><td colspan="6" class="clean-pass-td">틀니(의치) 기록이 없습니다.</td></tr>`
            : denEval.dentureItems.map(i => `<tr data-cat="denture" class="row-hosp"><td>${i.treatmentStartDate}</td><td>${i.cleanCode} (${i.cleanDxName})</td><td><span class="uw-badge b-hosp">틀니</span></td><td style="text-align:center;">1일</td><td>${i.medicalCenter}</td><td style="text-align:center;"><span class="point-tag tag-warn">고지필요</span></td></tr>`).join('');

        dHtml += `<tr class="group-header-row" data-period-group="cavity"><td colspan="6">2. 최근 1년 이내 충치(치아우식증) 치료</td></tr>`;
        dHtml += denEval.cavityItems.length === 0
            ? `<tr data-cat="cavity"><td colspan="6" class="clean-pass-td">최근 1년 이내 충치 치료 내역이 없습니다.</td></tr>`
            : denEval.cavityItems.map(i => `<tr data-cat="cavity" class="row-treat7"><td>${i.treatmentStartDate}</td><td>${i.cleanCode} (${i.cleanDxName})</td><td><span class="uw-badge b-treat7">1년내 충치</span></td><td style="text-align:center;">${i.numberVisitDays}일</td><td>${i.medicalCenter}</td><td style="text-align:center;"><span class="point-tag tag-warn">고지필요</span></td></tr>`).join('');

        dHtml += `<tr class="group-header-row" data-period-group="perio"><td colspan="6">3. 최근 5년 이내 치주질환 수술·발치</td></tr>`;
        dHtml += denEval.perioItems.length === 0
            ? `<tr data-cat="perio"><td colspan="6" class="clean-pass-td">최근 5년 이내 치주수술 및 발치 내역이 없습니다.</td></tr>`
            : denEval.perioItems.map(i => `<tr data-cat="perio" class="row-surg"><td>${i.treatmentStartDate}</td><td>${i.codeName}</td><td><span class="uw-badge b-surg">치주수술·발치</span></td><td style="text-align:center;">1회</td><td>${i.medicalCenter}</td><td style="text-align:center;"><span class="point-tag tag-warn">고지필요</span></td></tr>`).join('');

        denTableTbody.innerHTML = dHtml;
    }

    // 10. [TAB 5 모든진료내역] & [TAB 6 모든투약내역] 렌더링
    const numFmt = (n) => Number(String(n || 0).replace(/[^0-9]/g, '') || 0).toLocaleString('ko-KR') + '원';
    setElText('medResMetricNum', `병·의원 ${hospitalBasicList.length}건`);

    const basicTbody = document.querySelector('#medBasic tbody');
    if (basicTbody) {
        basicTbody.innerHTML = hospitalBasicList.length === 0
            ? '<tr><td colspan="9" style="text-align:center; padding:32px; color:#94a3b8;">조회된 진료내역이 없습니다.</td></tr>'
            : hospitalBasicList.map(item => {
                const isHosp = item.inOutpatient.includes('입원');
                return `
                    <tr data-warn="${isHosp ? '1' : '0'}" class="${isHosp ? 'row-hosp' : ''}">
                        <td>${item.treatmentStartDate}</td>
                        <td style="font-weight:600;">${item.medicalCenter}</td>
                        <td>${isHosp ? `<span class="uw-badge b-hosp">입원(${item.diagDept})</span>` : item.diagDept}</td>
                        <td><span class="uw-badge ${isHosp ? 'b-hosp' : 'b-muted'}">${item.cleanCode}</span></td>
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
                const isSurg = isSurgeryDetailRecord(item);
                const isEx = !isSurg && isExamDetailRecord(item);
                const badge = isSurg
                    ? `<span class="uw-badge b-surg">수술</span>`
                    : (isEx ? `<span class="uw-badge b-treat7">검사</span>` : `<span class="uw-badge b-muted">처치/투약</span>`);
                return `
                    <tr data-warn="${(isSurg || isEx) ? '1' : '0'}" class="${isSurg ? 'row-surg' : ''}">
                        <td>${item.treatmentStartDate}</td>
                        <td style="font-weight:600;">${item.medicalCenter}</td>
                        <td>${badge}</td>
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
                    <td style="font-weight:600;">${cleanHospitalDisplay(o.medicalCenter)}</td>
                    <td style="text-align:center; font-weight:600;">${formatOrgDaysLabel(o.daysHsptTrtm)}</td>
                    <td style="text-align:right; color:#2563eb; font-weight:600;">${numFmt(o.medicalExpensesIPaid)}</td>
                    <td style="text-align:right; color:#64748b;">${numFmt(o.amtBenefited)}</td>
                    <td style="text-align:right; font-weight:700;">${numFmt(o.totalMedicalExpenses)}</td>
                </tr>
            `).join('');
    }

    const maxDrugDays = drugList.reduce((m, d) => Math.max(m, Number(d.totalDosingDays || 0)), 0);
    setElText('drugResMetricNum', `총 ${drugList.length}건 (1회 최장 ${maxDrugDays}일)`);
    setElText('drugResMetricUnit', `3개월 5대약물 ${stdEval.specialDrugs3m.length}건 · 5년 30일이상 ${stdEval.drug30dItems.length}종`);

    const drugTbody = document.querySelector('#drugTable tbody');
    if (drugTbody) {
        const rowsHtml = drugList.map(item => {
            const days = Number(item.totalDosingDays || 0);
            const specialCat = detectFiveMajorDrug(item);
            const sensCat = detectUnderwritingSensitiveDrug(item);
            const isWarn = days >= 30 || Boolean(specialCat) || Boolean(sensCat);
            let badgeHtml = `<span class="uw-badge b-muted">일반처방</span>`;
            let rowCls = '';
            if (sensCat) { badgeHtml = `<span class="uw-badge b-special">주의(${sensCat})</span>`; rowCls = 'row-special'; }
            else if (specialCat) { badgeHtml = `<span class="uw-badge b-Visit3m">5대약물(${specialCat})</span>`; }
            else if (days >= 30) { badgeHtml = `<span class="uw-badge b-drug30">30일이상</span>`; rowCls = 'row-drug30'; }

            return `
                <tr data-warn="${isWarn ? '1' : '0'}" class="${rowCls}">
                    <td>${item.treatmentStartDate}</td>
                    <td style="font-weight:600;">${item.medicalCenter}</td>
                    <td style="font-weight:700;">${item.shortMedName}</td>
                    <td style="color:#64748b;">${item.componentName.split('(')[0]}</td>
                    <td style="text-align:center;">${item.singleDose}×${item.singleDoseCount}</td>
                    <td style="text-align:center; font-weight:700; ${days >= 30 ? 'color:#2563eb;' : ''}">${days}일</td>
                    <td style="font-weight:600;">${item.purpose}</td>
                    <td style="text-align:center;">${badgeHtml}</td>
                </tr>
            `;
        }).join('');
        drugTbody.innerHTML = rowsHtml + `<tr id="drugNoWarnRow" style="display:${drugList.length === 0 ? '' : 'none'};"><td colspan="8" class="clean-pass-td">조회된 처방·투약 내역이 없습니다.</td></tr>`;
    }

    // 11. 백엔드 AI 코멘트 비동기 호출
    requestAiUnderwritingBriefing({
        patientName: cleanName,
        strategicEngineVerdict: fullEval.headlineVerdict,
        standard: {
            pass: stdEval.pass,
            episodes3m: stdEval.episodes3m,
            specialDrugs3m: stdEval.specialDrugs3m.map(d => ({ name: d.shortMedName, category: d.specialCategory })),
            additionalExams1y: stdEval.items1y,
            hospitalizations5y: stdEval.hospItems5y,
            surgeries5y: stdEval.surgItems5y,
            continuous7DaysTreat5y: stdEval.treat7dItems,
            continuous30DaysDrugs5y: fullEval.groupedDrug30Summary,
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
    }, fullEval);
}

// ========================================================
// 실제 A4 PDF 리포트 파일 다운로드 정식 연동
// ========================================================
async function downloadUnderwritingPdf() {
    if (!window._lastFullEval) {
        notifyUser('먼저 고객 간편인증 조회를 완료한 뒤 PDF를 다운로드해주세요.', 'warning');
        return;
    }

    const btn = document.getElementById('btnDownloadPdf');
    const origText = btn ? btn.innerHTML : '';
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> PDF 생성 중...';
    }

    const custName = window._currentPatientName || '고객';
    const todayStr = formatLocalDate(new Date());
    const sheet = document.getElementById('uwPdfPrintSheet');

    try {
        // 요약 브리핑 + 건강체 핵심 점검표 + 유병자 점검표를 A4 규격에 맞게 조합
        const execHtml = document.getElementById('uwExecutiveBoard')?.innerHTML || '';
        const stdTableHtml = document.getElementById('stdDetailSection')?.innerHTML || '';
        const simTableHtml = document.getElementById('simDetailSection')?.innerHTML || '';

        sheet.style.display = 'block';
        sheet.innerHTML = `
            <div style="border-bottom:3px solid #113f67; padding-bottom:12px; margin-bottom:16px; display:flex; justify-content:space-between; align-items:flex-end;">
                <div>
                    <div style="font-size:11px; font-weight:800; color:#113f67; letter-spacing:0.5px;">WERACLE LAB · AI UNDERWRITING REPORT</div>
                    <h1 style="font-size:20px; font-weight:900; color:#0f172a; margin-top:3px;">${custName} 님 AI 언더라이팅 심사 분석 리포트</h1>
                </div>
                <div style="font-size:11.5px; color:#64748b; text-align:right;">분석 기준일: ${todayStr}</div>
            </div>
            <div style="margin-bottom:20px;">${execHtml}</div>
            <div style="font-size:14px; font-weight:900; color:#113f67; margin:18px 0 8px;">■ 일반심사(건강체) 계약전 알릴의무 정밀 분류표</div>
            <div style="margin-bottom:20px;">${stdTableHtml}</div>
            <div style="font-size:14px; font-weight:900; color:#059669; margin:18px 0 8px;">■ 유병자(간편심사) 경과기간 및 플랜 매칭표</div>
            <div>${simTableHtml}</div>
        `;

        // PDF 내부에서는 복사 버튼 영역 숨김 처리
        sheet.querySelectorAll('.no-print').forEach(el => { el.style.display = 'none'; });

        if (typeof window.html2pdf === 'function') {
            await window.html2pdf()
                .set({
                    margin: [10, 10, 10, 10],
                    filename: `AI언더라이팅_${custName}_${todayStr}.pdf`,
                    image: { type: 'jpeg', quality: 0.98 },
                    html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
                    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
                    pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
                })
                .from(sheet)
                .save();
            notifyUser(`${custName} 님의 PDF 리포트 다운로드가 완료되었습니다.`, 'success');
        } else {
            window.print();
        }
    } catch (e) {
        console.error('[PDF Error]', e);
        window.print();
    } finally {
        sheet.style.display = 'none';
        sheet.innerHTML = '';
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = origText;
        }
    }
}

// 전역 바인딩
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
window.copyUwText = copyUwText;
window.renderUnderwritingData = renderUnderwritingData;
window.downloadUnderwritingPdf = downloadUnderwritingPdf;
