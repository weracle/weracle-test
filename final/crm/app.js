// ============================================================== 
// 0. 상태 정규화 함수 (6단계 4글자 표준 규격화)
// ==============================================================
window.normalizeCustomerStatus = window.normalizeCustomerStatus || function(st) {
    if (!st) return "기본가망";
    st = String(st).trim();
    if (st === "기본가망") return "기본가망";
    if (st === "동의완료") return "동의완료";
    if (st === "보장분석") return "보장분석";
    if (st === "설계제안") return "설계제안";
    if (st === "상담보류") return "상담보류";
    if (st === "체결유지") return "체결유지";

    // Detailed keywords
    if (st.includes("보류")) return "상담보류";
    if (st.includes("동의") || st.includes("인증") || st.includes("등록")) return "동의완료";
    if (st.includes("분석") || st.includes("증권") || st.includes("진단")) return "보장분석";
    if (st.includes("제안") || st.includes("유력") || st.includes("설계") || st.includes("상담")) return "설계제안";
    if (st.includes("체결") || st.includes("계약") || st.includes("유지") || st.includes("케어") || st.includes("VIP")) return "체결유지";
    if (st.includes("관심")) return "동의완료";
    if (st.includes("잠재") || st.includes("가망") || st.includes("신규") || st.includes("기본") || st.includes("접수")) return "기본가망";

    return "기본가망";
};
// 계약 고객 판정 함수: 보험 가입내역 1건 이상 등록되어 있거나 상태가 체결유지인 고객
window.isContractCustomer = function(c) {
    if (!c) return false;
    const normSt = (typeof window.normalizeCustomerStatus === 'function')
        ? window.normalizeCustomerStatus(c['상태'] || c['고객상태'])
        : '';
    if (normSt === '체결유지') return true;

    try {
        let gArr = (typeof getGlobalInsuranceList === 'function')
            ? getGlobalInsuranceList(c, true)
            : (Array.isArray(c['보험가입리스트']) ? c['보험가입리스트'] : (Array.isArray(c['가입내역']) ? c['가입내역'] : []));
        if (Array.isArray(gArr) && gArr.length > 0) {
            const hasValidIns = gArr.some(function(i) {
                if (!i) return false;
                const comp = String(i['보험사명'] || i['차_보험사명'] || i['차_보험사'] || i['보험사'] || i['company'] || '').trim();
                const prod = String(i['상품명'] || i['차_상품명'] || i['product'] || '').trim();
                return comp !== '' || prod !== '';
            });
            if (hasValidIns) return true;
        }
    } catch(e) {}

    const rawGain = String(c['가입내역'] || '').trim();
    if (rawGain && rawGain !== '-' && rawGain !== '[]' && rawGain !== '없음' && rawGain !== '{}' && rawGain.length > 2) {
        return true;
    }
    const rawIns = String(c['보험사'] || c['보험사명'] || '').trim();
    if (rawIns && rawIns !== '-' && rawIns !== '없음' && rawIns.length > 1) {
        return true;
    }

    return false;
};

const GOOGLE_CLIENT_ID = "281609603311-j6ie378elv518odovep2rjemeaffb40b.apps.googleusercontent.com"; 
const GOOGLE_API_KEY = "AIzaSyD9XOJBgaaUh6XVAx_az6Ka0IlUUsc2pSw"; // Replace with real if needed
const SPREADSHEET_ID = "15UcwX8QpXbA-aL1n2qJ9z5dO2y94hQo-7YJ7H1mYwDk"; 
const isHeadless = new URLSearchParams(window.location.search).get('mode') === 'headless';

(function() {
    const style = document.createElement("style");
    style.innerHTML = `
        #crmTable td.ins-pool-cell {
            vertical-align: top !important;
        }
    `;
    document.head.appendChild(style);
})();

function calcRenewalDate(el, targetArg) {
    if (typeof targetArg === "string" && targetArg.startsWith("renewal-")) {
        // Auto Insurance
        const startVal = el.value;
        const target = document.getElementById(targetArg);
        if (target && startVal) {
            const date = new Date(startVal);
            if (!isNaN(date)) {
                date.setFullYear(date.getFullYear() + 1);
                target.value = date.toISOString().split("T")[0];
            }
        }
    } else {
        // Long Term Insurance
        const val = el.value;
        const insCount = targetArg;
        const target = document.getElementById("renewal-date-" + insCount);
        // Find 체결일
        let startDateInput = el.closest(".input-field").parentElement.parentElement.querySelector("input[name='체결일']");
        if (!startDateInput) startDateInput = el.closest(".print-section") ? el.closest(".print-section").querySelector("input[name='체결일']") : null;
        if (!startDateInput) startDateInput = document.getElementById("ins-date-" + insCount);
        const startVal = startDateInput ? startDateInput.value : "";
        if (!target || !startVal) return;
        
        const date = new Date(startVal);
        if (isNaN(date)) return;

        if (val.includes("년만기")) {
            const years = parseInt(val.replace(/[^0-9]/g, ""));
            if (!isNaN(years)) {
                date.setFullYear(date.getFullYear() + years);
                target.value = date.toISOString().split("T")[0];
            }
        } else if (val.includes("세만기")) {
            const age = parseInt(val.replace(/[^0-9]/g, ""));
            let juminInput = el.closest(".print-section") ? el.closest(".print-section").querySelector("input[name='피보험자생년월일']") : null;
            if (!juminInput) juminInput = document.querySelector("input[name='피보험자생년월일']");
            let jumin = juminInput ? juminInput.value : "";
            if (!jumin) {
                const mainJumin = document.querySelector("input[name='주민번호']");
                jumin = mainJumin ? mainJumin.value : "";
            }
            if (jumin && jumin.length >= 6) {
                let yearPrefix = (parseInt(jumin.substring(0, 2)) < 30) ? 2000 : 1900;
                // Basic heuristic: if first digit of second part is 3,4 it's 2000s
                if (jumin.includes("-") && (jumin.split("-")[1].startsWith("3") || jumin.split("-")[1].startsWith("4"))) yearPrefix = 2000;
                let birthYear = yearPrefix + parseInt(jumin.substring(0, 2));
                let targetYear = birthYear + age;
                date.setFullYear(targetYear);
                target.value = date.toISOString().split("T")[0];
            }
        }
    }
}
function cleanTouchInsight(str) {
    if (!str || str === "-") return "-";
    let cleaned = String(str).replace(/["\\']/g, '');
    let arr = cleaned.split(',').map(s => s.trim()).filter(s => s);
    let finalStr = [...new Set(arr)].join(', ');
    return finalStr.replace(/\/$/, ""); // Keep the trailing slash cleanup just in case
}
function getGlobalInsuranceList(client, includeInsured = false) {
    let list = [];
    let globalInsArray = [];
    try {
        if (Array.isArray(client['가입내역'])) globalInsArray = client['가입내역'];
        else if (typeof client['가입내역'] === 'string') globalInsArray = JSON.parse(client['가입내역'] || '[]');
        else if (Array.isArray(client["보험가입리스트"])) globalInsArray = client["보험가입리스트"];
        if (!globalInsArray || globalInsArray.length === 0) { if (Array.isArray(client["보험가입리스트"])) globalInsArray = client["보험가입리스트"]; }
        if (!Array.isArray(globalInsArray)) globalInsArray = [];
    } catch (e) {}

    let maxLen = Math.max(10, globalInsArray.length);
    for (let i = 1; i <= maxLen; i++) {
        let slotData = globalInsArray[i - 1] || {};
        let d = {};
        try {
            let p = client['보험' + i + '_가입내역'];
            if (typeof p === 'object' && p !== null) d = p;
            else if (typeof p === 'string') {
                if (p.trim().startsWith('{') || p.trim().startsWith('[')) {
                    let parsed = JSON.parse(p);
                    if (typeof parsed === 'object' && parsed !== null) d = parsed;
                } else {
                    d['가입내역'] = p.replace(/^"|"$/g, '');
                }
            }
        } catch (e) {}
        d = { ...slotData, ...d };

        if (client['보험' + i + '_사명'] || client['보험' + i + '_상품명'] || client['차_보험사'] || client['차_상품명'] || d['보험사명'] || d['상품명'] || d['차_보험사명'] || d['차_상품명'] || d['company'] || d['product']) {
            const rawC = String(d['계약자'] || d['차_계약자'] || client['보험' + i + '_계약자'] || client['계약자'] || '').trim();
            const rawI = String(d['피보험자'] || d['차_피보험자'] || d['기본피보험자'] || d['차_기본피보험자'] || client['보험' + i + '_피보험자'] || client['피보험자'] || '').trim();
            
            const extractPureNameLocal = (str) => {
                if (!str) return "";
                let s = String(str).replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, '');
                const suffixes = ["본인", "배우자", "자녀", "부", "모", "동생", "형제", "자매", "형님", "대표", "대표자"];
                for (let suf of suffixes) {
                    if (s.endsWith(suf) && s !== suf) {
                        s = s.slice(0, -suf.length);
                        break;
                    }
                }
                return s;
            };

            const myCustName = extractPureNameLocal(client['고객명'] || client['이름'] || client['대표자명'] || '');
            const cleanC = extractPureNameLocal(rawC);
            const cleanI = extractPureNameLocal(rawI);

            // If contractor or insured is specified, ensure client is either contractor or insured
            if ((cleanC || cleanI) && myCustName) {
                if (cleanC !== myCustName && cleanI !== myCustName) {
                    continue; // Skip: client is neither contractor nor insured!
                }
            }
            let pVal = '자동이체';
            if (client['보험' + i + '_결제방식'] === '신용카드' || client['보험' + i + '_결제방식'] === '카드' || d['결제방식'] === '신용카드' || d['결제방식'] === '카드') pVal = '카드';
            
            let rawCov = client['보험' + i + '_가입내역'] || '';
            let parsedCov = typeof rawCov === 'string' ? rawCov.replace(/^"|"$/g, '') : rawCov;
            
            let finalObj = {
                ...d,
                피보험자: d['피보험자'] || d['차_피보험자'] || d['기본피보험자'] || d['차_기본피보험자'] || client['보험' + i + '_피보험자'] || client['피보험자'] || '',
                계약자: d['계약자'] || d['차_계약자'] || client['보험' + i + '_계약자'] || client['계약자'] || '',
                company: d['보험사명'] || d['차_보험사명'] || d['company'] || client['보험' + i + '_사명'] || client['차_보험사'] || '',
                product: d['상품명'] || d['차_상품명'] || d['product'] || client['보험' + i + '_상품명'] || '',
                details: d,
                date: d['체결일'] || d['책임개시일'] || d['date'] || client['보험' + i + '_체결일'] || '',
                premium: d['보험료'] || d['차_보험료'] || d['premium'] || client['보험' + i + '_보험료'] || '',
                payDate: d['결제일'] || d['차_결제일'] || d['payDate'] || client['보험' + i + '_결제일'] || '',
                payPeriod: d['납입기간'] || d['payPeriod'] || client['보험' + i + '_납입기간'] || '',
                expireDate: d['만기일'] || d['expireDate'] || client['보험' + i + '_만기일'] || '',
                renewalDate: d['갱신일'] || d['renewalDate'] || client['보험' + i + '_갱신일'] || '',
                payment: pVal,
                paymentInfo: d['결제정보'] || d['차_결제정보'] || client['보험' + i + '_결제정보'] || '',
                보험사명: d['보험사명'] || d['차_보험사명'] || d['company'] || client['보험' + i + '_사명'] || client['차_보험사'] || '',
                상품명: d['상품명'] || d['차_상품명'] || d['product'] || client['보험' + i + '_상품명'] || '',
                가입내역: parsedCov || d['가입내역'] || '',
                _가입내역: d,
                체결일: d['체결일'] || d['책임개시일'] || d['date'] || client['보험' + i + '_체결일'] || '',
                보험료: d['보험료'] || d['차_보험료'] || d['premium'] || client['보험' + i + '_보험료'] || '',
                결제일: d['결제일'] || d['차_결제일'] || d['payDate'] || client['보험' + i + '_결제일'] || '',
                납입기간: d['납입기간'] || d['payPeriod'] || client['보험' + i + '_납입기간'] || '',
                만기일: d['만기일'] || d['expireDate'] || client['보험' + i + '_만기일'] || '',
                갱신일: d['갱신일'] || d['renewalDate'] || client['보험' + i + '_갱신일'] || '',
                결제방식: pVal,
                결제정보: d['결제정보'] || d['차_결제정보'] || client['보험' + i + '_결제정보'] || ''
            };
            list.push(finalObj);
        }
    }

    // [PERF FIX 2026-11-25] High-Performance Cross-Customer Insured Index Cache (Zero O(N^2) Lag)
    const extractPureName = (str) => {
        if (!str) return "";
        let s = String(str).replace(/\s*\(.*?\)/g, '');
        s = s.replace(/\s+/g, '');
        const suffixes = ["본인", "배우자", "자녀", "부", "모", "동생", "형제", "자매", "형님", "대표", "대표자"];
        for (let suf of suffixes) {
            if (s.endsWith(suf) && s !== suf) {
                s = s.slice(0, -suf.length);
                break;
            }
        }
        return s;
    };

    function getInsuredIndexMap() {
        if (window._insuredIndexCache && window._insuredIndexDataRef === globalCustomerData && window._insuredIndexLength === (globalCustomerData ? globalCustomerData.length : 0)) {
            return window._insuredIndexCache;
        }
        const indexMap = {};
        if (typeof globalCustomerData !== 'undefined' && Array.isArray(globalCustomerData)) {
            for (let f = 0; f < globalCustomerData.length; f++) {
                const fm = globalCustomerData[f];
                if (!fm) continue;
                const fmId = String(fm['고객번호'] || fm['ID'] || '').trim();
                const fmName = String(fm['고객명'] || fm['이름'] || fm['대표자명'] || '').trim();
                
                let fmInsArray = [];
                try {
                    if (Array.isArray(fm['가입내역'])) fmInsArray = fm['가입내역'];
                    else if (typeof fm['가입내역'] === 'string') fmInsArray = JSON.parse(fm['가입내역'] || '[]');
                } catch(e){}
                if (!fmInsArray || fmInsArray.length === 0) {
                    if (Array.isArray(fm['보험가입리스트'])) fmInsArray = fm['보험가입리스트'];
                }
                if (!Array.isArray(fmInsArray)) fmInsArray = [];
                
                const fmMaxLen = Math.max(10, fmInsArray.length);
                for (let i = 1; i <= fmMaxLen; i++) {
                    const slotData = fmInsArray[i - 1] || {};
                    let d = {};
                    try {
                        const p = fm['보험' + i + '_가입내역'];
                        if (typeof p === 'object' && p !== null) d = p;
                        else if (typeof p === 'string' && (p.trim().startsWith('{') || p.trim().startsWith('['))) {
                            d = JSON.parse(p);
                        } else if (typeof p === 'string') {
                            d['가입내역'] = p.replace(/^"|"$/g, '');
                        }
                    } catch(e){}
                    d = { ...slotData, ...d };
                    
                    if (fm['보험' + i + '_사명'] || fm['보험' + i + '_상품명'] || fm['차_보험사'] || fm['차_상품명'] || d['보험사명'] || d['상품명'] || d['차_보험사명'] || d['차_상품명'] || d['company'] || d['product']) {
                        const fmContractor = String(d['계약자'] || d['차_계약자'] || '').trim();
                        const fmInsured = String(d['피보험자'] || d['차_피보험자'] || d['기본피보험자'] || d['차_기본피보험자'] || d['insured'] || d['insuredName'] || '').trim();
                        
                        let fmContractorDisplay = fmContractor;
                        if (fmContractor === "본인" || fmContractor === "") fmContractorDisplay = fmName || "본인";
                        
                        const cleanFmInsured = extractPureName(fmInsured);
                        const cleanFmContractor = extractPureName(fmContractorDisplay);
                        
                        let pVal = '자동이체';
                        if (fm['보험' + i + '_결제방식'] === '신용카드' || fm['보험' + i + '_결제방식'] === '카드' || d['결제방식'] === '신용카드' || d['결제방식'] === '카드') pVal = '카드';
                        const rawCov = fm['보험' + i + '_가입내역'] || '';
                        const parsedCov = typeof rawCov === 'string' ? rawCov.replace(/^"|"$/g, '') : rawCov;
                        
                        const itemObj = {
                            ...d,
                            피보험자: fmInsured,
                            contractorId: fmId,
                            contractorName: fmContractorDisplay,
                            sourceCustomerId: fmId,
                            sourceCustomerName: fmName,
                            계약자: fmContractorDisplay,
                            company: fm['보험' + i + '_사명'] || fm['차_보험사'] || d['보험사명'] || d['차_보험사명'] || d['company'] || '',
                            product: fm['보험' + i + '_상품명'] || fm['차_상품명'] || d['상품명'] || d['차_상품명'] || d['product'] || '',
                            details: d,
                            date: fm['보험' + i + '_체결일'] || d['체결일'] || '',
                            premium: fm['보험' + i + '_보험료'] || d['보험료'] || '',
                            payDate: fm['보험' + i + '_결제일'] || d['결제일'] || '',
                            payPeriod: fm['보험' + i + '_납입기간'] || d['납입기간'] || '',
                            expireDate: fm['보험' + i + '_만기일'] || d['만기일'] || '',
                            renewalDate: fm['보험' + i + '_갱신일'] || d['갱신일'] || '',
                            payment: pVal,
                            paymentInfo: fm['보험' + i + '_결제정보'] || d['결제정보'] || '',
                            보험사명: fm['보험' + i + '_사명'] || fm['차_보험사'] || d['보험사명'] || d['차_보험사명'] || d['company'] || '',
                            상품명: fm['보험' + i + '_상품명'] || fm['차_상품명'] || d['상품명'] || d['차_상품명'] || d['product'] || '',
                            가입내역: parsedCov || d['가입내역'] || '',
                            _가입내역: d,
                            체결일: fm['보험' + i + '_체결일'] || d['체결일'] || '',
                            보험료: fm['보험' + i + '_보험료'] || d['보험료'] || '',
                            결제일: fm['보험' + i + '_결제일'] || d['결제일'] || '',
                            납입기간: fm['보험' + i + '_납입기간'] || d['납입기간'] || '',
                            만기일: fm['보험' + i + '_만기일'] || d['만기일'] || '',
                            갱신일: fm['보험' + i + '_갱신일'] || d['갱신일'] || '',
                            결제방식: pVal,
                            결제정보: fm['보험' + i + '_결제정보'] || d['결제정보'] || ''
                        };
                        
                        if (cleanFmInsured) {
                            if (!indexMap[cleanFmInsured]) indexMap[cleanFmInsured] = [];
                            indexMap[cleanFmInsured].push(itemObj);
                        }
                        if (cleanFmContractor && cleanFmContractor !== cleanFmInsured) {
                            if (!indexMap[cleanFmContractor]) indexMap[cleanFmContractor] = [];
                            indexMap[cleanFmContractor].push(itemObj);
                        }
                    }
                }
            }
        }
        window._insuredIndexCache = indexMap;
        window._insuredIndexDataRef = globalCustomerData;
        window._insuredIndexLength = globalCustomerData ? globalCustomerData.length : 0;
        return indexMap;
    }
    window.invalidateInsuredIndex = function() {
        window._insuredIndexCache = null;
        window._insuredIndexDataRef = null;
        window._insuredIndexLength = 0;
    };

    if (includeInsured) {
        try {
            if (typeof globalCustomerData !== 'undefined' && Array.isArray(globalCustomerData)) {
                const myName = String(client['이름'] || client['고객명'] || client['대표자명'] || '').trim();
                const myIdStr = String(client['고객번호'] || client['ID'] || '');
                const myRootId = myIdStr.split('-')[0];
                
                if (myName) {
                    const cleanMyName = extractPureName(myName);
                    const indexMap = getInsuredIndexMap();
                    const candidates = indexMap[cleanMyName] || [];
                    
                    for (let c = 0; c < candidates.length; c++) {
                        const item = candidates[c];
                        if (item.sourceCustomerId !== myIdStr) {
                            const isExt = myRootId ? (item.contractorId.split('-')[0] !== myRootId) : true;
                            const finalObj = {
                                ...item,
                                isExternalContractor: isExt
                            };
                            const isDup = list.some(ex => ex.company === finalObj.company && ex.product === finalObj.product && ex.보험료 === finalObj.보험료 && ex.피보험자 === finalObj.피보험자);
                            if (!isDup) list.push(finalObj);
                        }
                    }
                }
            }
        } catch(err) {
            console.error("Error finding family insured data:", err);
        }
    }

    return list;
}
function calculateJuminData(juminStr) {
    let val = juminStr.replace(/[^0-9]/g, "");
    if (val.length < 7) return null;
    
    const birthPart = val.substring(0, 6);
    const genderDigit = val.charAt(6);
    
    let century = "19";
    if (["3","4","7","8"].includes(genderDigit)) century = "20";
    else if (["0","9"].includes(genderDigit)) century = "18";
    
    const year = parseInt(century + birthPart.substring(0, 2));
    const month = parseInt(birthPart.substring(2, 4));
    const day = parseInt(birthPart.substring(4, 6));
    
    const today = new Date();
    const birthDate = new Date(year, month - 1, day);
    
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }
    
    const isMale = ["1","3","5","9"].includes(genderDigit);
    
    let sangMonth = month + 6;
    let sangYear = year;
    if (sangMonth > 12) {
        sangMonth -= 12;
        sangYear++;
    }
    
    return { 
        age: age, 
        gender: isMale ? "남" : "여", 
        birth: String(month).padStart(2, "0") + "-" + String(day).padStart(2, "0"), 
        sang: String(sangMonth).padStart(2, "0") + "-" + String(day).padStart(2, "0") 
    };
}
/**
* WERACLE CRM - Google Sheets & Client Logic Core
* Supported by Antigravity (Google DeepMind)
*/
// ==========================================
// 1. 설정 및 전역 변수
// ==========================================
//  구글 클라우드 콘솔에서 발급받은 정보를 아래에 입력하세요.
 // 예: "123456789-abc.apps.googleusercontent.com"
    // 예: "AIzaSy..."
// Google Sheets API 설정
const DISCOVERY_DOC = "https://sheets.googleapis.com/$discovery/rest?version=v4";
const SCOPES = "https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/calendar.events";
// --- Unified Google Token Helpers (Zombie Token & Auto-Popup Prevention) ---
function getCurrentTokenUid() {
  return (window.currentUser && window.currentUser.id)
    || (window.currentProfile && window.currentProfile.id)
    || (function() { try { return localStorage.getItem("g_token_owner_uid") || ""; } catch(e) { return ""; } })();
}
function isStoredGoogleTokenExpired() {
  try {
    const savedTime = parseInt(localStorage.getItem("g_token_time") || "0", 10);
    return (savedTime > 0 && Date.now() > savedTime + 3540000);
  } catch(e) { return false; }
}
function saveAllStoredGoogleTokens(token, uid, tokenTime) {
  if (!token || token === "undefined" || token === "null") return;
  memoryAccessToken = token;
  const resolvedUid = uid || getCurrentTokenUid();
  try {
    localStorage.setItem("g_access_token", token);
    localStorage.setItem("google_access_token", token);
    if (resolvedUid) {
      localStorage.setItem("g_access_token_" + resolvedUid, token);
      localStorage.setItem("g_token_owner_uid", resolvedUid);
    }
    if (tokenTime) {
      localStorage.setItem("g_token_time", String(tokenTime));
    } else if (!localStorage.getItem("g_token_time")) {
      localStorage.setItem("g_token_time", Date.now().toString());
    }
  } catch(e) {}
  if (window.currentProfile) {
    window.currentProfile.google_access_token = token;
  }
}
function clearAllStoredGoogleTokens(notifyParent = true) {
  memoryAccessToken = "";
  const resolvedUid = getCurrentTokenUid();
  try {
    const ownerUid = localStorage.getItem("g_token_owner_uid");
    localStorage.removeItem("g_access_token");
    localStorage.removeItem("google_access_token");
    localStorage.removeItem("g_token_time");
    if (resolvedUid) localStorage.removeItem("g_access_token_" + resolvedUid);
    if (ownerUid && ownerUid !== resolvedUid) localStorage.removeItem("g_access_token_" + ownerUid);
  } catch(e) {}
  if (window.currentProfile) {
    window.currentProfile.google_access_token = null;
  }
  if (typeof gapi !== 'undefined' && gapi.client) {
    try { gapi.client.setToken(null); } catch(e) {}
  }
  if (notifyParent && window.parent && window.parent !== window) {
    try { window.parent.postMessage({ type: 'CRM_TOKEN_EXPIRED' }, '*'); } catch(e) {}
  }
}
// --- Google Token Listener from Parent (index_test.html) ---
window.addEventListener('message', function(event) {
if (event.data && event.data.type === 'GOOGLE_TOKEN') {
const token = event.data.token;
if (!token || token === 'undefined' || token === 'null') return;
const isSameActiveToken = (token === memoryAccessToken && typeof gapi !== 'undefined' && gapi.client && gapi.client.sheets && !isStoredGoogleTokenExpired());
const incomingTime = event.data.tokenTime || Date.now();
saveAllStoredGoogleTokens(token, getCurrentTokenUid(), incomingTime);
if (typeof gapi !== 'undefined' && gapi.client) {
gapi.client.setToken({ access_token: token });
}
try { sessionStorage.removeItem("last_google_auth_alert"); } catch(e) {}
if (window.WeracleSheetSync && typeof window.WeracleSheetSync.onTokenRefreshed === 'function') {
  window.WeracleSheetSync.onTokenRefreshed();
}
if (typeof updateAgentHeaderUI === 'function') {
  try { updateAgentHeaderUI(); } catch(e) {}
}
if (isSameActiveToken) return;
if (typeof gapi === 'undefined' || !gapi.client || !gapi.client.sheets) { loadGoogleLibraries(); } else { loadCRMData(); }
}
});
// -----------------------------------------------------------
let tokenClient;
let gapiInited = false;
let gisInited = false;
let isDemoMode = false; try { localStorage.removeItem('demo_crm_data'); } catch(e) {}
// 로컬 캐시 데이터
let globalCustomerData = [];
let globalTargetData = [];
let filteredCustomerData = [];
let currentInsights = [];
let currentStep = 1;
let isEditMode = false; window.isEditMode = false;
let editTargetId = null; // 수정 중인 고객의 고유번호
let insCount = 0;
let confirmActionCallback = null;
let spreadsheetId = ""; // 연동된 구글 시트 ID
let agentPhone = "";    // 로그인한 설계사의 휴대폰 번호
let sheetName = "weraclecrm"; // 동적 활성 시트 이름 (weraclecrm으로 통일)
let sheetIdVal = 0;      // 동적 활성 시트의 고유 ID (delete용)
let googleLoadRetryCount = 0;
let isSilentAuthAttempted = false;
let memoryAccessToken = ""; //  메모리 기반 토큰 캐시 (브라우저 Tracking Prevention으로 localStorage 차단 시 대비용)
let lastTokenValidationTime = 0;
const TOKEN_VALIDATION_CACHE_MS = 30000; // 30초 캐시
// ==========================================
// 2. 초기화 및 라이브러리 로드
// ==========================================
// Supabase에 구글 인증정보 및 시트 ID 동기화 백업
async function syncCredentialsToSupabase(accessToken, sheetId) {
if (!window.sb || !window.currentUser) {
console.log("Supabase not logged in. Skipping DB token sync.");
return;
}

const updateData = {};
if (accessToken) updateData.google_access_token = accessToken;
if (sheetId) updateData.google_sheet_id = sheetId;

if (Object.keys(updateData).length === 0) return;

try {
const { error } = await window.sb
.from('profiles')
.update(updateData)
.eq('id', window.currentUser.id);

if (error) throw error;
console.log(" Successfully backed up Google credentials to Supabase profiles!");
} catch (err) {
console.error(" Failed to back up Google credentials to Supabase:", err);
}
}
// ==========================================
// 1.5. 화면 표시 제어 헬퍼 함수
// ==========================================
function toggleScreen(showMain) {
const phoneScreen = document.getElementById("phone-login-screen");
const mainScreen = document.getElementById("crm-main-screen");

// 대표님 요청으로 전체화면 로그인 창 기능 제거, 무조건 메인 화면을 보여줌
if (phoneScreen) phoneScreen.style.display = "none";
if (mainScreen) mainScreen.style.display = "block";
}
function showLoginRequiredMessage() {
const targetDiv = document.getElementById("session-sync-status") || document.getElementById("portal-sync-status-wrap");
if (targetDiv) {
// 모바일/PC/아이프레임 여부와 상관없이 무조건 PC 홈페이지와 완전히 동일한 프리미엄 로그인 카드 렌더링
targetDiv.innerHTML = `
         <div style="text-align: center; margin-bottom: 28px;">
             <span style="font-family:'Outfit'; font-size: 28px; font-weight:900; color:#113f67; letter-spacing:-1.2px;">WERACLE <span style="color:#1e5c94;">LAB</span></span>
             <p style="color:#64748b; font-size: 14px; margin-top: 6px; font-weight: 500; letter-spacing: -0.3px;">스마트한 영업인을 위한 커리어 플랫폼</p>
         </div>
         <div style="display:flex; flex-direction:column; gap:12px; text-align: left; width: 100%; max-width: 300px; margin: 0 auto;">
             <div>
                 <input type="email" id="userEmailInput" style="width:100%; height:42px; background:#f8fafc; border:1px solid rgba(17, 63, 103, 0.08); border-radius:6px; padding:0 12px; font-size:14px; color:#2c3a4b; box-sizing: border-box;" placeholder="이메일을 입력해 주세요" />
             </div>
             <div>
                 <input type="password" id="userPasswordInput" style="width:100%; height:42px; background:#f8fafc; border:1px solid rgba(17, 63, 103, 0.08); border-radius:6px; padding:0 12px; font-size:14px; color:#2c3a4b; box-sizing: border-box;" placeholder="비밀번호를 입력해 주세요" />
             </div>
             <button onclick="loginWithSupabaseEmail()" style="background: linear-gradient(135deg, #113f67, #1e5c94); color: white; height:42px; border-radius:6px; font-weight:800; font-size:14px; border:none; cursor:pointer; width:100%; margin-top:4px; box-shadow: 0 4px 12px rgba(17, 63, 103, 0.1);">이메일로 시작하기</button>
             
             <div style="display:flex; align-items:center; text-align:center; color:#8b95a1; font-size:13px; margin:20px 0;">
                 <div style="flex:1; border-bottom:1px solid #e1e2e3;"></div>
                 <span style="padding:0 16px; font-weight: 500;">또는</span>
                 <div style="flex:1; border-bottom:1px solid #e1e2e3;"></div>
             </div>

             <button onclick="loginWithKakao()" style="width:100%; height:42px; border-radius:6px; border:1px solid rgba(0, 0, 0, 0.03); font-size:13.5px; font-weight:600; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:10px; background-color:#FEE500; color:#191919; box-sizing: border-box;">
                 <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" style="margin-right:2px;"><path d="M12 3c-5.523 0-10 3.73-10 8.33 0 2.973 1.867 5.58 4.67 7.02l-1.18 4.33c-.114.417.368.747.72.508l5.12-3.48c.22.015.443.022.67.022 5.523 0 10-3.73 10-8.33S17.523 3 12 3z"/></svg>
                 카카오톡으로 시작하기
             </button>
         </div>
     `;
}
}
function triggerParentLogin() {
    if (typeof tokenClient !== 'undefined' && tokenClient) {
        tokenClient.requestAccessToken();
    } else {
        const isIframe = (window.parent && window.parent !== window);
        if (isIframe) {
            window.parent.postMessage({ type: "REQUEST_GOOGLE_LOGIN" }, "*");
        }
    }
}
function showNoPermissionMessage() {
const targetDiv = document.getElementById("session-sync-status") || document.getElementById("portal-sync-status-wrap");
if (targetDiv) {
targetDiv.innerHTML = `
         <span style="font-size: 48px; display: block; margin-bottom: 15px;"></span>
         <p class="login-subtitle" style="font-weight: 700; color: #e11d48; font-size: 15px; line-height: 1.6; word-break: keep-all; margin: 0 0 10px 0;">
             이용 권한이 없습니다.
         </p>
         <p style="font-size: 13px; color: #64748b; line-height: 1.5; margin: 0 0 15px 0; word-break: keep-all;">
             고객관리(CRM) 프로그램은 [우수설계사(VIP)] 등급 이상만 이용하실 수 있습니다.<br>등급 신청 및 변경은 관리자에게 문의해 주세요.
         </p>
     `;
}
}
document.addEventListener("DOMContentLoaded", () => {
// 로딩 폴백 화면 숨기기
const fallback = document.getElementById("loading-fallback");
if (fallback) fallback.style.display = "none";

// 부모 창(iframe) 여부에 따른 로그인 UI 제어
const isIframe = (window.parent && window.parent !== window);

const tabsWrap = document.getElementById("portal-login-tabs-wrap");
const phoneForm = document.getElementById("login-form-phone");
const emailForm = document.getElementById("login-form-email");
const socialWrap = document.getElementById("portal-social-login-wrap");
const syncWrap = document.getElementById("portal-sync-status-wrap");

if (isIframe) {
if (tabsWrap) tabsWrap.style.display = "none";
if (phoneForm) phoneForm.classList.remove("active"); setTimeout(() => { if(phoneForm) phoneForm.style.display = "none"; if(emailForm) emailForm.style.display = "none"; }, 300);
if (emailForm) emailForm.classList.remove("active"); setTimeout(() => { if(phoneForm) phoneForm.style.display = "none"; if(emailForm) emailForm.style.display = "none"; }, 300);
if (socialWrap) socialWrap.style.display = "none";
if (syncWrap) syncWrap.style.display = "block";
} else {
if (tabsWrap) tabsWrap.style.display = "flex";
if (phoneForm) phoneForm.style.display = "block";
if (emailForm) emailForm.classList.remove("active"); setTimeout(() => { if(phoneForm) phoneForm.style.display = "none"; if(emailForm) emailForm.style.display = "none"; }, 300);
if (socialWrap) socialWrap.style.display = "block";
if (syncWrap) syncWrap.style.display = "none";
}

// 드롭다운 클릭 대응 (모바일/터치/PC 공통)
const dropdownBtns = document.querySelectorAll(".outline-dropdown-btn");
dropdownBtns.forEach(btn => {
btn.addEventListener("click", (e) => {
e.stopPropagation();
const parent = btn.closest(".header-dropdown");
const isShown = parent.classList.contains("show");

// 모든 드롭다운 닫기
document.querySelectorAll(".header-dropdown").forEach(el => {
el.classList.remove("show");
});

if (!isShown) {
parent.classList.add("show");
}
});
});
document.addEventListener("click", () => {
document.querySelectorAll(".header-dropdown").forEach(el => {
el.classList.remove("show");
});
});

// Demo Mode 판별
const isApiKeyInvalid = !GOOGLE_API_KEY || !GOOGLE_API_KEY.startsWith("AIzaSy");
const isClientIdInvalid = !GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_ID.endsWith(".apps.googleusercontent.com");

if (isApiKeyInvalid || isClientIdInvalid || GOOGLE_CLIENT_ID.includes("YOUR") || GOOGLE_API_KEY.includes("YOUR") || GOOGLE_CLIENT_ID === "" || GOOGLE_API_KEY === "") {
isDemoMode = false; // Forced false for Supabase OAuth
console.warn(" API Key/Client ID가 올바르지 않거나 누락되었습니다. 데모 모드(localStorage 기반)로 작동합니다.");
// showDemoBanner()
}
// 1. 부모 창(아임웹)으로부터 Supabase 세션 수신을 위한 postMessage 리스너
window.addEventListener("message", async (e) => {
if (e.data && e.data.type === 'DASHBOARD_READY') {
if (typeof renderTable === 'function' && window.globalCustomerData) {
renderTable();
}
}
if (e.data && e.data.type === 'SAVE_TARGET') {

const payload = e.data.data;
const currentMonthStr = payload['기준월'];

if (typeof gapi !== 'undefined' && gapi.client && spreadsheetId) {
try {
const targetSheetName = "월별_실적_목표";
const resp = await gapi.client.sheets.spreadsheets.values.get({ spreadsheetId: spreadsheetId, range: `${targetSheetName}!A:E` });
const rows = resp.result.values || [];
let rowIndex = -1;
for (let i = 1; i < rows.length; i++) {
if (rows[i][0] === currentMonthStr) {
rowIndex = i + 1;
break;
}
}

const rowData = [
currentMonthStr,
payload['손보_목표'],
payload['생보_목표'],
payload['이번달_다짐']
];

if (rowIndex !== -1) {
await gapi.client.sheets.spreadsheets.values.update({
spreadsheetId: spreadsheetId,
range: `${targetSheetName}!A${rowIndex}:D${rowIndex}`,
valueInputOption: "RAW",
resource: { values: [rowData] }
});
} else {
const nLife = window.currentMetrics ? window.currentMetrics.nonLifePremium : 0;
const cLife = window.currentMetrics ? window.currentMetrics.lifePremium : 0;
const tClients = window.currentMetrics ? window.currentMetrics.totalClientsCurrent : 0;
const fullRowData = [...rowData, nLife, cLife, tClients];
await gapi.client.sheets.spreadsheets.values.append({
spreadsheetId: spreadsheetId,
range: `${targetSheetName}!A:G`,
valueInputOption: "RAW",
resource: { values: [fullRowData] }
});
}
console.log('Target saved to Google Sheets successfully.');
lastLoadCRMDataTime = 0; // Reset debounce
loadCRMData(); // Reload data
} catch (error) {
console.error("Failed to save target to Google Sheets:", error);
}
}
}

if (e.data && e.data.type === "SB_SESSION_SYNC") {
console.log(" Supabase Session synced via postMessage Bridge!");
const { user, profile } = e.data;
if (user && profile) {
// 등급 권한 체크: 임시 해제 (모든 사용자 허용)
const isAuthorized = true; // (profile.user_grade === 'VIP' || profile.user_grade === 'manager');
if (!isAuthorized) {
window.currentUser = user;
window.currentProfile = profile;
toggleScreen(false);
showNoPermissionMessage();
return;
}

window.currentUser = user;
window.currentProfile = profile;

// 휴대폰 번호 매핑 및 자동 세션 우회
agentPhone = profile.phone || user.phone || "";
try { localStorage.setItem("crm_agent_phone", agentPhone); } catch(e) {}

// [계정별 구글 토큰 완전 격리] 다른 계정이 사용하던 브라우저 공용 토큰 교차 오염 차단
const syncUid = (profile && profile.id) || (user && user.id) || "";
const prevTokOwner = (function() { try { return localStorage.getItem("g_token_owner_uid"); } catch(e) { return null; } })();
if (syncUid && prevTokOwner && prevTokOwner !== syncUid) {
    console.warn("[Sheet Isolation] 계정 전환 감지(" + prevTokOwner + " -> " + syncUid + "): 이전 계정 구글 토큰/시트 캐시 즉시 파기");
    memoryAccessToken = "";
    spreadsheetId = "";
    ["g_access_token", "google_access_token", "g_token_time", "g_sheet_id", "user_spreadsheet_id", "g_agent_name", "g_agent_email", "weracle_crm_customers_cache", "weracle_crm_insurance_cache", "weracle_crm_cached_data", "demo_crm_data"].forEach(k => {
        try { localStorage.removeItem(k); } catch(e) {}
    });
}
if (syncUid) try { localStorage.setItem("g_token_owner_uid", syncUid); } catch(e) {}

if (isStoredGoogleTokenExpired()) {
    clearAllStoredGoogleTokens(false);
}
const scopedToken = syncUid ? (function() { try { return localStorage.getItem("g_access_token_" + syncUid); } catch(e) { return null; } })() : null;
const sharedToken = (!prevTokOwner || prevTokOwner === syncUid) ? (function() { try { return localStorage.getItem("g_access_token"); } catch(e) { return null; } })() : null;
const cleanTok = (v) => (v && v !== "undefined" && v !== "null") ? v : null;

const resolvedToken = cleanTok(scopedToken) || cleanTok(sharedToken) || cleanTok(profile && profile.google_access_token);
if (resolvedToken) {
    saveAllStoredGoogleTokens(resolvedToken, syncUid, parseInt(localStorage.getItem("g_token_time") || "0", 10) || undefined);
} else {
    memoryAccessToken = "";
}
if (profile && profile.google_sheet_id) {
    const uId = profile.id || (window.currentUser && window.currentUser.id);
    if (uId) try { localStorage.setItem("g_sheet_id_" + uId, profile.google_sheet_id); } catch(e) {}
    try { localStorage.setItem("g_sheet_id", profile.google_sheet_id); } catch(e) {}
    spreadsheetId = profile.google_sheet_id;
    console.log("Sync: Google Sheet ID loaded from Supabase profile.");
} else {
    // [계정 오염 차단] 현재 계정에 시트가 없을 때는 절대로 로컬스토리지의 타 계정 시트 ID를 DB로 역동기화하지 않음
    spreadsheetId = "";
    console.log("Sync: No sheet ID found for current user profile. Waiting for user's own sheet link.");
}

// 화면 전환 및 로드
toggleScreen(true);

if (!isDemoMode) {
    if (!isHeadless && isIframe) {
        showLoading(true);
        window.parent.postMessage({ type: 'requestSyncData' }, '*');
        window.googleLibTimeout = setTimeout(() => {
            if (typeof loadGoogleLibraries === "function") loadGoogleLibraries();
        }, 1500);
    } else {
        loadGoogleLibraries();
    }
} else {
    loadCRMData();
}
} else {
// 세션이 유효하지 않은 경우 (로그아웃 등)
window.currentUser = null;
window.currentProfile = null;
toggleScreen(false);
showLoginRequiredMessage();
        globalCustomerData = [];
        renderTable();
}
}
});
// 2. 단독(Standalone) 구동 시 Supabase 세션 자동 로드 및 로컬 복구
setTimeout(async () => {
// 만약 postMessage로 이미 로드되었다면 중복 로드 방지
if (window.currentUser) return;

const isIframe = (window.parent && window.parent !== window);


// URL 쿼리 파라미터에서 agent_phone 또는 phone 확인하여 자동 로그인 처리
const urlParams = new URLSearchParams(window.location.search);
const paramPhone = urlParams.get("agent_phone") || urlParams.get("phone");
if (paramPhone) {
agentPhone = paramPhone.trim();
try { localStorage.setItem("crm_agent_phone", agentPhone); } catch(e) {}
toggleScreen(false);
if (!isDemoMode) {
loadGoogleLibraries();
} else {
loadCRMData();
}
return;
}

if (window.sb) {
try {
const { data: { session } } = await window.sb.auth.getSession();
if (session && session.user) {
await updateSessionState(session);
if (window.currentProfile) {
console.log(" Standalone Supabase Session Initialized!");
const profile = window.currentProfile;

// 등급 권한 체크: 임시 해제 (모든 사용자 허용)
const isAuthorized = true; // (profile.user_grade === 'VIP' || profile.user_grade === 'manager');
if (!isAuthorized) {
toggleScreen(false);
showNoPermissionMessage();
return;
}

agentPhone = profile.phone || session.user.phone || "";
try { localStorage.setItem("crm_agent_phone", agentPhone); } catch(e) {}

// [계정별 구글 토큰 완전 격리] 단독 실행 시에도 타 계정 공용 캐시 오염 차단
const stUid = (profile && profile.id) || (session && session.user && session.user.id) || "";
const stPrevOwner = (function() { try { return localStorage.getItem("g_token_owner_uid"); } catch(e) { return null; } })();
if (stUid && stPrevOwner && stPrevOwner !== stUid) {
    memoryAccessToken = "";
    spreadsheetId = "";
    ["g_access_token", "google_access_token", "g_token_time", "g_sheet_id", "user_spreadsheet_id", "g_agent_name", "g_agent_email", "weracle_crm_customers_cache", "weracle_crm_insurance_cache", "weracle_crm_cached_data", "demo_crm_data"].forEach(k => {
        try { localStorage.removeItem(k); } catch(e) {}
    });
}
if (stUid) try { localStorage.setItem("g_token_owner_uid", stUid); } catch(e) {}

if (isStoredGoogleTokenExpired()) {
    clearAllStoredGoogleTokens(false);
}
const stScopedTok = stUid ? (function() { try { return localStorage.getItem("g_access_token_" + stUid); } catch(e) { return null; } })() : null;
const stSharedTok = (!stPrevOwner || stPrevOwner === stUid) ? (function() { try { return localStorage.getItem("g_access_token"); } catch(e) { return null; } })() : null;
const stClean = (v) => (v && v !== "undefined" && v !== "null") ? v : null;
const stResolved = stClean(stScopedTok) || stClean(stSharedTok) || stClean(profile && profile.google_access_token);
if (stResolved) {
    saveAllStoredGoogleTokens(stResolved, stUid, parseInt(localStorage.getItem("g_token_time") || "0", 10) || undefined);
} else {
    memoryAccessToken = "";
}
if (profile && profile.google_sheet_id) {
    const uId = profile.id || (window.currentUser && window.currentUser.id);
    if (uId) try { localStorage.setItem("g_sheet_id_" + uId, profile.google_sheet_id); } catch(e) {}
    try { localStorage.setItem("g_sheet_id", profile.google_sheet_id); } catch(e) {}
    spreadsheetId = profile.google_sheet_id;
} else {
    // [계정 오염 차단] 타 계정 캐시 DB 오염 방지
    spreadsheetId = "";
}

// 구글 연동 여부 체크하여 강제 전환
// 항상 로그인 대문 화면을 띄워서 명시적 로그인을 유도
toggleScreen(false);

if (!isDemoMode) {
loadGoogleLibraries();
} else {
loadCRMData();
}
return; // 아래의 일반 로컬스토리지 복구 로직 패스
}
}
} catch (authErr) {
console.warn("Supabase auth check failed, falling back to local storage:", authErr);
}
}

// 아이프레임 내부가 아닐 때만 기존 로컬 스토리지 기반 자동 로그인 유지
if (!isIframe) {
const savedPhone = (function() { try { return localStorage.getItem("crm_agent_phone"); } catch(e) { return null; } })();
if (savedPhone) {
agentPhone = savedPhone;
const localSheetId = (function() { try { return localStorage.getItem("g_sheet_id"); } catch(e) { return null; } })();
// 항상 로그인 대문 화면을 띄워서 명시적 로그인을 유도
toggleScreen(false);

if (!isDemoMode) {
loadGoogleLibraries();
} else {
loadCRMData();
}
return;
}
}

// 세션 동기화 실패 시 처리 (로그인 안내 화면 노출)
toggleScreen(false);
showLoginRequiredMessage();
        globalCustomerData = [];
        renderTable();
// 부모 창에 세션 동기화 요청 (로딩 타이밍 대비 역방향 요청)
if (isIframe) {
window.parent.postMessage({ type: "CRM_REQUEST_SESSION" }, "*");
console.log(" Requested session from parent window...");
}
}, 2000);
});
// 데모 모드 알림 배너 표시
function showDemoBanner(isApiKeyInvalid, isClientIdInvalid) {
const banner = document.createElement("div");
banner.style.cssText = "background: #f59e0b; color: white; text-align: center; padding: 10px; font-weight: 700; font-size: 14px; position: fixed; top: 0; left: 0; width: 100%; z-index: 10000; box-shadow: 0 2px 10px rgba(0,0,0,0.1);";

let message = " 데모 모드로 실행 중입니다 (로컬 웹스토리지 저장).";
if (isApiKeyInvalid && GOOGLE_API_KEY && GOOGLE_API_KEY.startsWith("GOCSPX")) {
message += " (오류: API Key 자리에 OAuth Client Secret(GOCSPX-...)이 오기입되었습니다. 구글 클라우드에서 AIzaSy로 시작하는 API 키를 발급받아 대입하세요.)";
} else {
message += " 구글 시트 실시간 연동을 위해선 app.js 상단에 Client ID와 API Key를 입력해 주세요.";
}

banner.innerHTML = message;
document.body.prepend(banner);
document.body.style.paddingTop = "40px";
}
// 구글 API 및 GIS SDK 동적 로드
function loadGoogleLibraries() {
if (typeof gapi === "undefined" || typeof google === "undefined") {
if (googleLoadRetryCount < 10) {
googleLoadRetryCount++;
console.warn(`Google libraries (gapi/google) not loaded yet. Retrying (${googleLoadRetryCount}/10)...`);
setTimeout(loadGoogleLibraries, 500);
} else {
console.error("Google libraries failed to load after 5 seconds. Adblocker or network issue suspected.");
showLoading(false);
const body = document.getElementById("crmBody") || document.getElementById("listTableBody");
if (body) {
body.innerHTML = `
                 <tr>
                     <td colspan="5" style="text-align:center; padding: 60px 0; color:var(--text-muted);">
                         <span style="font-size: 28px; display: block; margin-bottom: 15px;"></span>
                         <strong style="color: var(--primary); font-size: 15.5px;">구글 라이브러리를 로드할 수 없습니다.</strong><br>
                         <p style="margin: 6px 0 16px 0; font-size: 13.5px; line-height: 1.5;">광고 차단 프로그램(AdBlock)이 활성화되어 있거나 네트워크 연결이 원활하지 않을 수 있습니다.<br>광고 차단기를 비활성화한 후 다시 시도해 주세요.</p>
                     </td>
                 </tr>
             `;
}
}
return;
}

gapi.load("client", async () => {
try {
await gapi.client.init({
apiKey: GOOGLE_API_KEY,
discoveryDocs: [DISCOVERY_DOC],
});
if (window.WeracleSheetSync) { window.WeracleSheetSync.attachToGapi(gapi); }
gapiInited = true;
checkAuthInited();
} catch (err) {
console.error("GAPI init error:", err);
}
});
try {
 
     tokenClient = google.accounts.oauth2.initTokenClient({
         client_id: GOOGLE_CLIENT_ID,
         scope: SCOPES,
         callback: (resp) => {
             if (resp.error !== undefined) {
                 console.warn("Google token client callback error:", resp.error);
                 showExpiredAuthUI(resp.error_description || resp.error);
                 return;
             }
             handleTokenResponse(resp);
         },
     });
     
gisInited = true;
checkAuthInited();
} catch (err) {
console.error("GIS init error:", err);
}
}
/**
* 구글 Sheets API를 호출하기 전에 유효한 OAuth2 토큰이 설정되어 있는지 확인하고 보장합니다.
* 토큰이 없거나 만료된 경우 무효화하고 구글 로그인 창을 띄웁니다.
* @returns {Promise<string|null>} 유효한 access_token 또는 null
*/
// [중복 알림 방지 & 문구 통일] 구글 연동 만료 알림 1회 노출 싱글톤 가드
function notifyGoogleExpiredOnce(customMsg) {
    if (typeof window === "undefined" || window.isHeadless) return;
    const now = Date.now();
    let lastAlert = 0;
    try {
        lastAlert = parseInt(sessionStorage.getItem("last_google_auth_alert") || "0", 10);
    } catch(e) {}
    // 5분 쿨다운: 비동기 함수 동시 감지 시 중복 팝업 100% 차단
    if (now - lastAlert < 300000) {
        console.log("[Google Auth] 중복 연동 알림 차단됨 (5분 쿨다운 활성)");
        return;
    }
    try {
        sessionStorage.setItem("last_google_auth_alert", now.toString());
    } catch(e) {}

    const unifiedMsg = customMsg || "구글 계정 연동 세션이 만료되었습니다.\n안전한 데이터 저장을 위해 화면 우측 상단의 [연동하기] 버튼을 눌러 다시 연동해 주세요.";
    if (typeof showCustomAlert === "function") {
        showCustomAlert("구글 연동 안내", unifiedMsg.replace(/\n/g, "<br>"));
    } else if (typeof alert === "function") {
        alert(unifiedMsg);
    }
}
window.notifyGoogleExpiredOnce = notifyGoogleExpiredOnce;

async function ensureValidToken() {
    if (isDemoMode) return "demo_token";
    let token = memoryAccessToken || (function() { try { return localStorage.getItem("g_access_token"); } catch(e) { return null; } })();
    
    const savedTime = parseInt(localStorage.getItem("g_token_time") || "0", 10);
    if (savedTime > 0 && Date.now() > savedTime + 3540000) { // 59 minutes just to be safe
        invalidateCurrentToken();
        if (typeof window !== "undefined" && !window.isHeadless) {
            notifyGoogleExpiredOnce();
        }
        return null;
    }
    if (!token) {
        invalidateCurrentToken();
        if (!isHeadless) {
            notifyGoogleExpiredOnce();
        } else if (window.parent) {
            window.parent.postMessage({ type: 'workerAuthFailed' }, '*');
        }
        return null;
    }
    if (typeof gapi !== 'undefined' && gapi.client) {
        gapi.client.setToken({ access_token: token });
    }
    return token;
}
async function checkAuthInited() {
if (gapiInited && gisInited) {
console.log("Google Libraries Successfully Initialized.");
if (isStoredGoogleTokenExpired()) {
  clearAllStoredGoogleTokens(true);
}
const _authUid = (window.currentUser && window.currentUser.id) || (window.currentProfile && window.currentProfile.id) || "";
const _tokOwner = (function() { try { return localStorage.getItem("g_token_owner_uid"); } catch(e) { return null; } })();
const savedToken = memoryAccessToken
  || (_authUid ? (function() { try { return localStorage.getItem("g_access_token_" + _authUid); } catch(e) { return null; } })() : null)
  || ((!_authUid || !_tokOwner || _tokOwner === _authUid) ? (function() { try { return localStorage.getItem("g_access_token"); } catch(e) { return null; } })() : null);
const savedSheetId = spreadsheetId
  || (window.currentProfile && window.currentProfile.google_sheet_id)
  || (_authUid ? (function() { try { return localStorage.getItem("g_sheet_id_" + _authUid); } catch(e) { return null; } })() : null)
  || (!_authUid ? (function() { try { return localStorage.getItem("g_sheet_id"); } catch(e) { return null; } })() : null);
if (savedToken) {
memoryAccessToken = savedToken;
gapi.client.setToken({ access_token: savedToken });
spreadsheetId = savedSheetId || "";

// 토큰 유효성 검사 후 데이터 로딩 진행
const token = await ensureValidToken();
if (token) {
    if (isHeadless) {
        loadCRMData(); // workerFrame always fetches
    } else if (!(window.parent && window.parent !== window)) {
        loadCRMData(); // Standalone always fetches
    } else {
        console.log("Skipping loadCRMData in mainFrame to prevent 429 API rate limits. Waiting for workerFrame's syncData event.");
    }
}
} else {
updateAgentHeaderUI();
showExpiredAuthUI("구글 연동 정보가 없습니다.");
}
}
}
// ==========================================
// 3. 설계사 로그인 및 구글 연동 처리
// ==========================================
// 원래 소스의 phone 로그인 트리거 구현
function lookupMasterKey() {
const phoneInput = document.getElementById("userPhoneInput");
const val = phoneInput ? phoneInput.value.trim() : "";
if (!val) {
alert("휴대폰 번호를 입력해주세요.");
return;
}

agentPhone = val;
localStorage.setItem("crm_agent_phone", agentPhone);

toggleScreen(true);
if (!isDemoMode) {
loadGoogleLibraries();
} else {
loadCRMData();
}
}
// 구글 연동 팝업 명시적 호출
let forceConsentOnNextAuth = false; // 토큰 무효화 후에만 강제 재동의
function handleAuthClick() {
if (isDemoMode) {
localStorage.setItem("demo_auth", "true");
loadCRMData();
return;
}
isSilentAuthAttempted = false;

    if (!memoryAccessToken || (typeof gapi !== 'undefined' && gapi.client && gapi.client.getToken() === null)) {
        if (!isSilentAuthAttempted && typeof tokenClient !== 'undefined' && tokenClient) {
            console.log("Requesting Google Auth with explicit account selection...");
            isSilentAuthAttempted = true;
            const userEmail = (window.currentUser && window.currentUser.email) || (window.currentProfile && window.currentProfile.email) || "";
            const authReq = { prompt: 'select_account' };
            if (userEmail && userEmail.includes('@')) authReq.login_hint = userEmail;
            tokenClient.requestAccessToken(authReq);
        } else {
            showExpiredAuthUI();
        }
    } else {
loadCRMData();
}
}
function showExpiredAuthUI(errorMessage = "") {
clearAllStoredGoogleTokens(true);
updateAgentHeaderUI();
showLoading(false);
    
    // 대표님 요청으로 자동 팝업 괴롭힘 제거 (우측 상단 배너 버튼 클릭 유도)
}

async function handleTokenResponse(tokenResponse) {
if (tokenResponse && tokenResponse.access_token) {
    try { sessionStorage.removeItem("last_google_auth_alert"); } catch(e) {}
isSilentAuthAttempted = false;
console.log(' Token received. Scope:', tokenResponse.scope || 'N/A');

const _tUid = (window.currentUser && window.currentUser.id) || (window.currentProfile && window.currentProfile.id) || "";
saveAllStoredGoogleTokens(tokenResponse.access_token, _tUid, Date.now());

//  GAPI 클라이언트에 토큰 설정
if (typeof gapi !== 'undefined' && gapi.client) {
gapi.client.setToken({ access_token: tokenResponse.access_token });
console.log(" GAPI client token successfully set in handleTokenResponse.");
}

await syncCredentialsToSupabase(tokenResponse.access_token, null);
await loadAgentProfile(tokenResponse.access_token);
if (window.WeracleSheetSync) { window.WeracleSheetSync.onTokenRefreshed(); }

// 부모 창으로 업데이트된 토큰/프로필 정보 전송
const isIframe = (window.parent && window.parent !== window);

if (isIframe) {
window.parent.postMessage({
type: 'CRM_TOKEN_UPDATED',
google_access_token: tokenResponse.access_token,
google_sheet_id: spreadsheetId
}, '*');
}

await loadCRMData();
}
}
async function loadAgentProfile(accessToken) {
try {
const resp = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
headers: { Authorization: `Bearer ${accessToken}` }
});
const profile = await resp.json();
if (profile && profile.name) {
localStorage.setItem("g_agent_name", profile.name);
}
if (profile && profile.email) {
try { localStorage.setItem("g_agent_email", profile.email); } catch(e) {}
}
} catch (err) {
console.warn("Failed to fetch Google profile info:", err);
}
}
// 설계사 정보 영역 UI 동적 업데이트 (구글 연동 여부에 따라 분기)

// [시트 격리/재연동] 다른 계정과 꼬인 시트를 즉시 분리하고 현재 구글 계정 전용 시트로 신규 생성/연동
window.relinkUserOwnGoogleSheet = async function() {
    if (!confirm("현재 연결된 구글 시트를 분리하고, 현재 로그인된 구글 계정에 [새 전용 시트]를 생성하여 연동하시겠습니까?\n\n(※ 다른 사람의 시트와 연동이 꼬였을 때 완벽하게 내 전용 시트로 분리됩니다.)")) return;
    try {
        if (typeof showLoading === 'function') showLoading(true);
        const currentUserId = (window.currentUser && window.currentUser.id) || (window.currentProfile && window.currentProfile.id) || (window.parent && window.parent.currentUser && window.parent.currentUser.id);
        
        // 1. 기존 시트 ID 메모리 및 로컬 캐시 즉시 초기화
        spreadsheetId = "";
        try { localStorage.removeItem("g_sheet_id"); } catch(e) {}
        try { localStorage.removeItem("user_spreadsheet_id"); } catch(e) {}
        if (currentUserId) {
            try { localStorage.removeItem("g_sheet_id_" + currentUserId); } catch(e) {}
        }

        // 2. Supabase DB에서 google_sheet_id 초기화
        const activeSb = window.sb || (window.parent && window.parent.sb);
        if (activeSb && currentUserId) {
            await activeSb.from('profiles').update({ google_sheet_id: null }).eq('id', currentUserId);
        }

        // 3. 현재 로그인된 구글 계정으로 전용 시트 검색 또는 신규 생성
        spreadsheetId = await findOrCreateClientSheet();
        if (currentUserId) try { localStorage.setItem("g_sheet_id_" + currentUserId, spreadsheetId); } catch(e) {}
        try { localStorage.setItem("g_sheet_id", spreadsheetId); } catch(e) {}

        await syncCredentialsToSupabase(null, spreadsheetId);
        await initSheetMetadata(spreadsheetId);
        await loadCRMData();

        // 4. 부모 창으로 업데이트된 시트 ID 전송
        if (window.parent && window.parent !== window) {
            window.parent.postMessage({ type: 'CRM_TOKEN_UPDATED', google_sheet_id: spreadsheetId }, '*');
        }

        alert("본인 구글 계정에 전용 시트가 정상적으로 연결되었습니다!\n이제 고객 데이터가 다른 계정과 절대 섞이지 않습니다.");
    } catch(err) {
        console.error("시트 재연동 실패:", err);
        alert("시트 재연동 중 오류가 발생했습니다: " + (err.message || err));
    } finally {
        if (typeof showLoading === 'function') showLoading(false);
        if (typeof updateAgentHeaderUI === 'function') updateAgentHeaderUI();
    }
};

function updateAgentHeaderUI(errorMessage = "") {
    let bannerContainer = document.getElementById("google-auth-banner-container");
    if (!bannerContainer) {
        bannerContainer = document.createElement("div");
        bannerContainer.id = "google-auth-banner-container";
        bannerContainer.style.position = "fixed";
        bannerContainer.style.top = "16px";
        bannerContainer.style.right = "20px";
        bannerContainer.style.zIndex = "999999";
        document.body.appendChild(bannerContainer);
    }
    
    const _t = (typeof memoryAccessToken !== "undefined" && memoryAccessToken) ? memoryAccessToken : (function(){ try { return localStorage.getItem("g_access_token"); } catch(e){ return null; } })();
    const hasGoogleAuth = !!_t;
    
    if (hasGoogleAuth) {
        bannerContainer.innerHTML = `
            <div style="display: flex; align-items: center; justify-content: flex-end; gap: 8px; background: white; padding: 6px 14px; border-radius: 12px; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05);">
                <div style="display: flex; align-items: center; gap: 6px;">
                    <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="G" width="14" height="14">
                    <span style="font-size: 12.5px; color: #10b981; font-weight: 800;">연동됨</span>
                </div>
            </div>
        `;
    } else {
        bannerContainer.innerHTML = `
            <div style="display: flex; align-items: center; justify-content: flex-end; gap: 8px; background: #fff1f2; padding: 6px 14px; border-radius: 12px; border: 1px solid #fecdd3; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05);">
                <div style="display: flex; align-items: center; gap: 6px;">
                    <span style="font-size: 13.5px; margin-bottom: 2px;"></span>
                    <span style="font-size: 12.5px; color: #e11d48; font-weight: 800;">연동 안됨</span>
                </div>
                <button onclick="triggerParentLogin()" style="background: #e11d48; border: none; font-size: 11.5px; color: white; cursor: pointer; padding: 4px 10px; border-radius: 6px; font-weight: 600; margin-left: 4px;">
                    연동하기
                </button>
            </div>
        `;
    }
    
    if (errorMessage) {
        const errDiv = document.createElement("div");
        errDiv.style.marginTop = "4px";
        errDiv.style.fontSize = "11px";
        errDiv.style.color = "#e11d48";
        errDiv.style.textAlign = "right";
        errDiv.textContent = errorMessage;
        bannerContainer.appendChild(errDiv);
    }
}

// ==========================================
// 4. 구글 시트 연동 (조회/생성/저장/삭제)
// ==========================================
// 4-0. 구글 시트 폰번호/주민번호 열 자동 TEXT(일반 텍스트) 서식 설정 헬퍼
// ==========================================
let formattedSheetTabsSet = new Set();
async function formatSheetColumnsAsText(spreadsheetId, sheetName, headers) {
    if (!window.gapi || !window.gapi.client || !window.gapi.client.sheets) return;
    if (!headers || headers.length === 0) return;
    const cacheKey = `${spreadsheetId}_${sheetName}`;
    if (formattedSheetTabsSet.has(cacheKey)) return;
    try {
        const metaResp = await gapi.client.sheets.spreadsheets.get({ spreadsheetId: spreadsheetId });
        const sheetObj = (metaResp.result.sheets || []).find(s => s.properties.title === sheetName);
        if (!sheetObj) return;
        const sheetId = sheetObj.properties.sheetId;

        const targetColumnNames = [
            "폰번호", "대표자폰번호", "대표자핸드폰", "대표핸드폰", "사업자전화번호", "사업장전화번호", "회사전화번호", "전화번호",
            "주민번호", "대표자주민번호",
            "고객번호", "ID", "사업자번호", "법인번호"
        ];

        const requests = [];
        headers.forEach((h, colIdx) => {
            const head = String(h).trim();
            if (targetColumnNames.includes(head)) {
                requests.push({
                    repeatCell: {
                        range: {
                            sheetId: sheetId,
                            startRowIndex: 1, // 1행(헤더) 제외, 2행부터 전체 데이터 행 적용
                            startColumnIndex: colIdx,
                            endColumnIndex: colIdx + 1
                        },
                        cell: {
                            userEnteredFormat: {
                                numberFormat: {
                                    type: "TEXT"
                                }
                            }
                        },
                        fields: "userEnteredFormat.numberFormat"
                    }
                });
            }
        });

        if (requests.length > 0) {
            await gapi.client.sheets.spreadsheets.batchUpdate({
                spreadsheetId: spreadsheetId,
                resource: { requests: requests }
            });
            formattedSheetTabsSet.add(cacheKey);
            console.log(` [${sheetName}] 폰번호/주민번호/고객번호 열 ${requests.length}개 일반 텍스트(TEXT) 서식 자동 지정 완료`);
        }
    } catch(err) {
        console.warn(`자동 텍스트 서식 설정 중 건너뜀 (${sheetName}):`, err);
    }
}

// 첫 번째 시트의 실제 이름과 ID를 동적으로 로드하여 세팅하는 함수 (기존 시트의 이름은 강제로 바꾸지 않고 보존합니다)
async function initSheetMetadata(id) {
try {
const response = await gapi.client.sheets.spreadsheets.get({
spreadsheetId: id
});
const sheets = response.result.sheets;
if (sheets && sheets.length > 0) {
let targetSheet = sheets[0];

const findSheet = (enName, koName) => sheets.find(s => s.properties.title === enName || s.properties.title === koName);
const genSheet = findSheet("weraclecrm", "일반고객");
window.resolvedGeneralSheetName = "weraclecrm";
const corpSheet = findSheet("corporatecrm", "사업자고객");
window.resolvedCorporateSheetName = "corporatecrm";

if (window.targetSheetName) {
let targetEn = window.targetSheetName;
if (targetEn === "일반고객") targetEn = "weraclecrm";
if (targetEn === "사업자고객") targetEn = "corporatecrm";

let foundSheet = null;
if (targetEn === "weraclecrm") foundSheet = genSheet;
else if (targetEn === "corporatecrm") foundSheet = corpSheet;
else foundSheet = sheets.find(s => s.properties.title === window.targetSheetName);

if (foundSheet) {
targetSheet = foundSheet;
window.targetSheetName = foundSheet.properties.title;
try {
    const checkResp = await gapi.client.sheets.spreadsheets.values.get({ spreadsheetId: spreadsheetId, range: `${window.targetSheetName}!A1:B1` });
    if (!checkResp.result.values || checkResp.result.values.length === 0 || !checkResp.result.values[0][0]) {
        console.log('Target sheet exists but missing headers, adding them now.');
        const headers = getCrmHeaders(window.targetSheetName);
        const endColStr = getCrmEndCol(window.targetSheetName);
        await gapi.client.sheets.spreadsheets.values.update({
            spreadsheetId: id,
            range: `${window.targetSheetName}!A1:${endColStr}1`,
            valueInputOption: "USER_ENTERED",
            resource: { values: [headers] }
        });
    }
} catch(e) { console.warn("Failed to check or add missing headers", e); }
} else {
console.log(`Creating new sheet tab: ${window.targetSheetName}`);
const addSheetResp = await gapi.client.sheets.spreadsheets.batchUpdate({
spreadsheetId: id,
resource: {
requests: [{
addSheet: {
properties: { title: window.targetSheetName }
}
}]
}
});

targetSheet = addSheetResp.result.replies[0].addSheet;

// Format the header row for the new sheet (using standard CRM headers for now, but B2B fields will be mapped if needed)
const headers = getCrmHeaders(window.targetSheetName);
    const endColStr = getCrmEndCol(window.targetSheetName);
    await gapi.client.sheets.spreadsheets.values.update({
    spreadsheetId: id,
    range: `${window.targetSheetName}!A1:${endColStr}1`,
    valueInputOption: "USER_ENTERED",
    resource: { values: [headers] }
    });
}
}

// 대상 시트 탭들의 폰번호/주민번호 열을 자동으로 '일반 텍스트(TEXT)'로 서식 지정
try {
    if (window.targetSheetName) {
        const h = getCrmHeaders(window.targetSheetName);
        formatSheetColumnsAsText(id, window.targetSheetName, h);
    }
    if (corpSheet) {
        const ch = getCrmHeaders(corpSheet.properties.title);
        formatSheetColumnsAsText(id, corpSheet.properties.title, ch);
    }
    if (genSheet) {
        const gh = getCrmHeaders(genSheet.properties.title);
        formatSheetColumnsAsText(id, genSheet.properties.title, gh);
    }
} catch(e) {}

// Check and auto-recover '보험관리' headers if the tab exists but is completely empty
const insSheetCheck = sheets.find(s => s.properties.title === "보험관리");
if (insSheetCheck) {
    try {
        const insCheckResp = await gapi.client.sheets.spreadsheets.values.get({ spreadsheetId: id, range: `보험관리!A1:B1` });
        if (!insCheckResp.result.values || insCheckResp.result.values.length === 0 || !insCheckResp.result.values[0][0]) {
            console.log('보험관리 sheet exists but missing headers, recovering them now.');
            const insHeadersToRecover = getInsuranceHeaders();
            await gapi.client.sheets.spreadsheets.values.update({
                spreadsheetId: id,
                range: `보험관리!A1`,
                valueInputOption: "USER_ENTERED",
                resource: { values: [insHeadersToRecover] }
            });
        }
    } catch(e) { console.warn('Failed to check/add 보험관리 headers', e); }
}

// Check and create '월별_실적_목표' if not exists
const targetSheetName2 = "월별_실적_목표";
const foundTargetSheet = sheets.find(s => s.properties.title === targetSheetName2);
if (foundTargetSheet) {
try {
const checkResp = await gapi.client.sheets.spreadsheets.values.get({ spreadsheetId: spreadsheetId, range: `${targetSheetName2}!A1:G1` });
if (!checkResp.result.values || checkResp.result.values.length === 0 || checkResp.result.values[0][0] !== '기준월') {
console.log('Target sheet missing headers, adding them now.');
const targetHeaders = ['기준월', '손보_목표', '생보_목표', '이번달_다짐', '손보_현재실적', '생보_현재실적', '관리고객_총수'];
await gapi.client.sheets.spreadsheets.values.update({
spreadsheetId: id,
range: `${targetSheetName2}!A1:G1`,
valueInputOption: 'USER_ENTERED',
resource: { values: [targetHeaders] }
});
}
} catch(e) { console.warn('Failed to check/add headers', e); }
}
if (!foundTargetSheet) {
console.log(`Creating new sheet tab: ${targetSheetName2}`);
try {
await gapi.client.sheets.spreadsheets.batchUpdate({
spreadsheetId: id,
resource: {
requests: [{ addSheet: { properties: { title: targetSheetName2 } } }]
}
});

const targetHeaders = ["기준월", "손보_목표", "생보_목표", "이번달_다짐", "손보_현재실적", "생보_현재실적", "관리고객_총수"];
const now = new Date();
const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2, '0')}`;

await gapi.client.sheets.spreadsheets.values.update({
spreadsheetId: id,
range: `${targetSheetName2}!A1:G2`,
valueInputOption: "USER_ENTERED",
resource: { values: [
targetHeaders,
[currentMonthStr, 1000000, 1000000, "이번 달도 화이팅!", 0, 0, 0]
] }
});
console.log("New target sheet formatted with headers.");
} catch (targetErr) {
console.error("Failed to create target sheet:", targetErr);
alert(" '월별_실적_목표' 탭을 생성하는 데 실패했습니다. 시트 권한을 확인하거나 수동으로 생성해주세요.\n에러: " + (targetErr.message || (targetErr.result && targetErr.result.error && targetErr.result.error.message) || "알 수 없는 오류"));
}
}



sheetName = targetSheet.properties.title;
sheetIdVal = targetSheet.properties.sheetId;
console.log(`?뱤 Active Sheet Name: ${sheetName}, Sheet ID: ${sheetIdVal}`);
}
} catch (e) {
console.warn("Failed to get spreadsheet metadata, falling back to defaults", e);
sheetName = window.targetSheetName || "weraclecrm";
sheetIdVal = 0;
}
}
let isLoadingCRMData = false;
let lastLoadCRMDataTime = 0;
async function loadCRMData() { if (isLoadingCRMData) { console.log('loadCRMData already in progress, skipping.'); return; } const now = Date.now(); if (now - lastLoadCRMDataTime < 5000) { console.log('loadCRMData called too soon, skipping.'); return; } isLoadingCRMData = true; lastLoadCRMDataTime = now; const isInitialLoad = !window.globalCustomerData || window.globalCustomerData.length === 0; try { await _doLoadCRMData(!isInitialLoad); } finally { isLoadingCRMData = false; } } async function _doLoadCRMData(silent = false) { let retryCount = 0; while ((typeof gapi === 'undefined' || !gapi.client || !gapi.client.sheets) && retryCount < 10) { await new Promise(r => setTimeout(r, 500)); retryCount++; } // showLoading removed
try {
if (isDemoMode) {
const localData = localStorage.getItem("demo_crm_data");
if (localData) {
globalCustomerData = JSON.parse(localData);
} else {
globalCustomerData = getInitialMockData();
localStorage.setItem("demo_crm_data", JSON.stringify(globalCustomerData));
}
window.targetSheetName = "weraclecrm"; //  강제로 일반고객 모드로 초기화
updateAgentHeaderUI();
initYearFilterOptions();
initClientDatalist();
updateQuickFilterCounts();
renderTable();
return;
}

// 구글 토큰 유효성 사전 검증
const token = await ensureValidToken();
if (!token) { window.isSubmittingCrm = false; return; }
// 0. 시트ID 복원 시도 (localStorage → Supabase profile 순서 - 다중 사용자 개별 연동 보장)
  // 0. [다중 사용자 개별 연동 보장] 1순위는 무조건 현재 로그인한 사용자 DB 프로필!
  const currentUserId = (window.currentUser && window.currentUser.id) || (window.currentProfile && window.currentProfile.id) || (window.parent && window.parent.currentUser && window.parent.currentUser.id);
  if (window.currentProfile && window.currentProfile.google_sheet_id) {
      spreadsheetId = window.currentProfile.google_sheet_id;
      if (currentUserId) try { localStorage.setItem("g_sheet_id_" + currentUserId, spreadsheetId); } catch(e) {}
      try { localStorage.setItem("g_sheet_id", spreadsheetId); } catch(e) {}
      console.log(" 시트ID 로그인 사용자 Supabase 프로필에서 복원:", spreadsheetId);
  } else if (!spreadsheetId && currentUserId) {
      // 2순위: 현재 유저 ID로 격리된 캐시만 참조 (타 계정 캐시 절대 참조 금지)
      const userCachedSheetId = (function() { try { return localStorage.getItem('g_sheet_id_' + currentUserId); } catch(e) { return null; } })();
      if (userCachedSheetId) {
          spreadsheetId = userCachedSheetId;
          console.log(" 시트ID 사용자별 로컬캐시에서 복원:", spreadsheetId);
      }
  }

  // 0.25. [수동 1회 재연동 파라미터] URL에 ?relink_sheet=1 이 있으면 기존 잘못된 시트 ID(예: 워라클_통합)를 1회 초기화하고 '위라클_고객관리'로 재연결
  try {
      const _topSearch = (window.top && window.top.location && window.top.location.search) || window.location.search || "";
      const _topParams = new URLSearchParams(_topSearch);
      if (_topParams.get('relink_sheet') === '1' && !sessionStorage.getItem('weracle_relink_sheet_done')) {
          sessionStorage.setItem('weracle_relink_sheet_done', '1');
          spreadsheetId = null;
          localStorage.removeItem("g_sheet_id");
          localStorage.removeItem("user_spreadsheet_id");
          if (currentUserId) localStorage.removeItem("g_sheet_id_" + currentUserId);
          if (window.currentProfile) window.currentProfile.google_sheet_id = null;
          const _sb = window.sb || (window.parent && window.parent.sb);
          if (_sb && currentUserId) {
              await _sb.from('profiles').update({ google_sheet_id: null }).eq('id', currentUserId);
          }
          try {
              const _cleanUrl = window.top.location.pathname + window.top.location.hash;
              window.top.history.replaceState(null, '', _cleanUrl);
          } catch(e) {}
          console.log("[Sheet Guard] ?relink_sheet=1 요청으로 기존 시트 ID 초기화 완료 → '위라클_고객관리' 재탐색 진행");
      }
  } catch(e) {}

  // 0.3. [IndexedDB 초고속 복원] 캐시 스냅샷이 있으면 0.05초 만에 즉시 화면 표시 + 미반영 대기열 선행 플러시
  let __idbSnap = null;
  let __driveModifiedTime = "";
  let __usedFastCache = false;
  if (spreadsheetId && window.WeracleSheetSync) {
      try {
          __idbSnap = await window.WeracleSheetSync.loadSnapshot(currentUserId, spreadsheetId);
          if (__idbSnap && __idbSnap.sheetActualHeadersMap && typeof __idbSnap.sheetActualHeadersMap === 'object') {
              window.sheetActualHeadersMap = Object.assign({}, window.sheetActualHeadersMap || {}, __idbSnap.sheetActualHeadersMap);
          }
          if (__idbSnap && Array.isArray(__idbSnap.globalCustomerData) && __idbSnap.globalCustomerData.length > 0 && (!globalCustomerData || globalCustomerData.length === 0)) {
              globalCustomerData = __idbSnap.globalCustomerData;
              if (Array.isArray(__idbSnap.crmContactsData)) window.crmContactsData = __idbSnap.crmContactsData;
              if (Array.isArray(__idbSnap.globalTargetData)) globalTargetData = __idbSnap.globalTargetData;
              updateAgentHeaderUI();
              initYearFilterOptions();
              initClientDatalist();
              updateQuickFilterCounts();
              renderTable();
              showLoading(false);
              console.log("[SheetSync] IndexedDB 스냅샷 0.05초 즉시 렌더링 완료 (" + globalCustomerData.length + "명)");
          }
          // F5 강제새로고침 등으로 미반영 수정건이 남아있으면 시트 읽기 전 먼저 구글 시트에 반영
          const pend = await window.WeracleSheetSync.getPendingCount(currentUserId);
          if (pend > 0) {
              console.log("[SheetSync] 미반영 대기열 " + pend + "건 선행 전송 중...");
              await window.WeracleSheetSync.flushQueue();
          }
      } catch (snapErr) { console.warn("[SheetSync] 스냅샷 복원 참고:", snapErr); }
  }

  // 0.5. 검증: 시트가 유효한지 (휴지통/삭제/타인 소유 공유시트 여부 + modifiedTime 변경 감지)
  if (spreadsheetId) {
      try {
          // 시트가 휴지통에 있거나 타인 소유(공유받은 시트)이면 즉시 분리 후 본인 시트로 재연결
          const dResp = await fetch("https://www.googleapis.com/drive/v3/files/" + spreadsheetId + "?fields=trashed,ownedByMe,modifiedTime", {
              headers: { Authorization: "Bearer " + token }
          });
          if (dResp.status === 401) {
              throw { status: 401, message: "401 Unauthorized on Drive verify" };
          }
          if (dResp.ok) {
              const dJson = await dResp.json();
              if (dJson.trashed) throw { _resetSheet: true, message: "Trashed sheet" };
              if (dJson.ownedByMe === false) throw { _resetSheet: true, message: "Shared sheet owned by another user" };
              __driveModifiedTime = dJson.modifiedTime || "";
          } else if (dResp.status === 404 || dResp.status === 403) {
              // drive.file 스코프 또는 일시 오류로 Drive API가 404/403을 반환해도 Sheets API로 실제 접근 가능하면 기존 시트 유지!
              try {
                  await gapi.client.sheets.spreadsheets.get({ spreadsheetId: spreadsheetId, fields: 'spreadsheetId' });
                  console.log("[Sheet Guard] Drive API " + dResp.status + "였으나 Sheets API 접근 정상 → 기존 시트 보존:", spreadsheetId);
              } catch (sheetCheckErr) {
                  const scStatus = sheetCheckErr && (sheetCheckErr.status || (sheetCheckErr.result && sheetCheckErr.result.error && sheetCheckErr.result.error.code));
                  if (scStatus === 401) throw { status: 401, message: "401 Unauthorized on Sheets verify" };
                  if (scStatus === 404 || scStatus === 403) {
                      throw { _resetSheet: true, message: "Sheet inaccessible on both Drive and Sheets: " + scStatus };
                  }
                  // 네트워크/429/5xx 일시 오류는 기존 시트 ID를 절대 버리지 않고 상위로 전달
                  throw sheetCheckErr;
              }
          } else if (dResp.status === 429 || dResp.status >= 500) {
              // 일시적 서버/할당량 오류 시 기존 시트를 버리고 새 시트를 만들지 않음
              console.warn("[Sheet Guard] Drive API 일시 오류(" + dResp.status + ") → 기존 시트 ID 유지");
          }
          if (!__driveModifiedTime) {
              await gapi.client.sheets.spreadsheets.get({ spreadsheetId: spreadsheetId, fields: 'spreadsheetId' });
          }
      } catch (verifyErr) {
          const vStatus = verifyErr && (verifyErr.status || (verifyErr.result && verifyErr.result.error && verifyErr.result.error.code));
          if (vStatus === 401) throw verifyErr;
          if (verifyErr && verifyErr._resetSheet) {
              console.warn(" [Sheet Isolation] 저장된 시트가 휴지통/삭제/타인 소유입니다. 본인 전용 시트로 재탐색합니다.", verifyErr.message);
              spreadsheetId = null;
              __idbSnap = null;
              try { localStorage.removeItem("g_sheet_id"); } catch(e) {}
              if (currentUserId) try { localStorage.removeItem("g_sheet_id_" + currentUserId); } catch(e) {}
              if (window.currentProfile) window.currentProfile.google_sheet_id = null;
          } else {
              console.warn(" [Sheet Guard] 일시 오류로 시트 검증 보류 (중복 시트 생성 방지):", verifyErr);
          }
      }
  }

  // 1. 시트ID가 여전히 없으면 드라이브에서 본인 소유('me' in owners) 시트만 탐색/생성
if (!spreadsheetId) {
spreadsheetId = await findOrCreateClientSheet();
if (currentUserId) try { localStorage.setItem("g_sheet_id_" + currentUserId, spreadsheetId); } catch(e) {}
try { localStorage.setItem("g_sheet_id", spreadsheetId); } catch(e) {}
if (window.currentProfile) window.currentProfile.google_sheet_id = spreadsheetId;
await syncCredentialsToSupabase(null, spreadsheetId);

// 부모 창으로 업데이트된 시트 ID 전송
const isIframe = (window.parent && window.parent !== window);

if (isIframe) {
window.parent.postMessage({
type: 'CRM_TOKEN_UPDATED',
google_access_token: memoryAccessToken || (function() { try { return localStorage.getItem("g_access_token"); } catch(e) { return null; } })(),
google_sheet_id: spreadsheetId
}, '*');
}
}
// [Smart Cache Hit] 구글 시트 modifiedTime이 캐시와 100% 동일하면 4개 시트 중복 다운로드 생략!
const currentMonthStr = new Date().toISOString().substring(0, 7);
let allClients = [];
const __hasSavedHeaders = Boolean(__idbSnap && __idbSnap.sheetActualHeadersMap && Array.isArray(__idbSnap.sheetActualHeadersMap.weraclecrm) && __idbSnap.sheetActualHeadersMap.weraclecrm.length > 0);
if (__idbSnap && __hasSavedHeaders && __driveModifiedTime && __idbSnap.modifiedTime === __driveModifiedTime && Array.isArray(__idbSnap.globalCustomerData) && __idbSnap.globalCustomerData.length > 0 && !window.__forceFullSheetReload) {
    __usedFastCache = true;
    window.sheetActualHeadersMap = Object.assign({}, window.sheetActualHeadersMap || {}, __idbSnap.sheetActualHeadersMap);
    allClients = __idbSnap.globalCustomerData;
    globalCustomerData = allClients;
    if (Array.isArray(__idbSnap.crmContactsData)) window.crmContactsData = __idbSnap.crmContactsData;
    if (Array.isArray(__idbSnap.globalTargetData)) globalTargetData = __idbSnap.globalTargetData;
    console.log("[SheetSync] 구글 시트 변경 없음(modifiedTime 일치 + 실제 헤더 보존) → 초고속 캐시 유지 (" + allClients.length + "명)");
} else {
// 동적으로 첫 번째 시트의 메타데이터(이름, ID) 초기화
await initSheetMetadata(spreadsheetId);

// 2. 시트 데이터 파싱
// AGGRESSIVE TAB CREATION CHECK



globalTargetData = await fetchMonthlyTargetsFromSheet();

// 3. 대시보드 메트릭스 통합 계산 (일반+사업자 모두 병합)
try {
const general = await fetchClientsFromSheet("weraclecrm");
          try { window.crmContactsData = await fetchClientsFromSheet("CRM_Contacts"); } catch(e) { console.error("CRM_Contacts fetch error:", e); window.crmContactsData = []; }
const corp = await fetchClientsFromSheet("corporatecrm");
try {
    const insRows = await fetchClientsFromSheet("보험관리");
    try {
        localStorage.setItem("weracle_crm_insurance_cache", JSON.stringify(insRows));
    } catch(e) {}

    const insMapByCid = {}, insMapByName = {}, insMapByRrn = {};
    insRows.forEach(r => {
        const cid = String(r["고객번호"] || "").trim();
        const name = String(r["고객명"] || r["피보험자"] || r["계약자"] || "").trim();
        const rrn = String(r["주민번호"] || "").replace(/[^0-9]/g, "");
        if (cid) { (insMapByCid[cid] = insMapByCid[cid] || []).push(r); }
        if (name) { (insMapByName[name] = insMapByName[name] || []).push(r); }
        if (rrn && rrn.length >= 6) { (insMapByRrn[rrn] = insMapByRrn[rrn] || []).push(r); }
    });

    const attachIns = (c) => {
        const cid = String(c["고객번호"] || "").trim();
        const myUid = String(c["UID"] || "").trim();
        const myName = String(c["고객명"] || c["이름"] || c["대표자명"] || "").replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, '');
        const myRrn = String(c["주민번호"] || "").replace(/[^0-9]/g, "");

        const matchedList = [];
        const seenKeys = new Set();

        insRows.forEach((ins, rowIdx) => {
            const insUid = String(ins["UID"] || ins["uid"] || "").trim();
            const insCid = String(ins["고객번호"] || "").trim();
            const insContractor = String(ins["계약자"] || ins["차_계약자"] || "").replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, '');
            const insInsured = String(ins["피보험자"] || ins["차_피보험자"] || "").replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, '');
            const insOwner = String(ins["고객명"] || "").replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, '');
            const insRrn = String(ins["주민번호"] || "").replace(/[^0-9]/g, "");

            let isMatch = false;

            // Check if contractor or insured is specified
            const hasContractor = Boolean(insContractor && insContractor !== "-" && insContractor !== "미등록");
            const hasInsured = Boolean(insInsured && insInsured !== "-" && insInsured !== "미등록");

            // Customer is contractor ONLY if their name matches insContractor
            const isContractor = hasContractor && (myName === insContractor);
            // Customer is insured ONLY if their name matches insInsured
            const isInsured = hasInsured && (myName === insInsured);

            const isUidMatch = Boolean(myUid && insUid && (insUid === myUid || insUid.startsWith(myUid + "_") || insUid.includes("_" + myUid)));

            if (hasContractor || hasInsured) {
                isMatch = (isContractor || isInsured || isUidMatch);
            } else if (!hasContractor && !hasInsured) {
                // Fallback for legacy rows without contractor/insured
                if (isUidMatch) isMatch = true;
                else if (cid && insCid && cid === insCid) isMatch = true;
                else if (myName && insOwner && myName === insOwner) isMatch = true;
                else if (myRrn && myRrn.length >= 7 && insRrn && insRrn.length >= 7 && myRrn === insRrn) isMatch = true;
            }

            if (isMatch) {
                const uniqueKey = insUid ? (insUid + "_" + (ins["상품명"] || rowIdx)) : (insCid + "_" + rowIdx);
                if (!seenKeys.has(uniqueKey)) {
                    seenKeys.add(uniqueKey);
                    matchedList.push(ins);
                }
            }
        });

        c["보험가입리스트"] = matchedList;
        c["가입내역"] = matchedList.length > 0 ? JSON.stringify(matchedList) : "";
        for (const ins of matchedList) {
            const b = ins["은행명"] || ins["차_은행명"] || "";
            const a = ins["계좌번호"] || ins["차_계좌번호"] || "";
            if (b && !c["은행명"]) c["은행명"] = b;
            if (a && !c["계좌번호"]) c["계좌번호"] = a;
            if (c["은행명"] && c["계좌번호"]) break;
        }
    };
    general.forEach(attachIns);
    corp.forEach(attachIns);
} catch(e) { console.warn("보험관리 패치 실패", e); }
allClients = [...general, ...corp];
globalCustomerData = allClients;
try {
    localStorage.setItem("weracle_crm_customers_cache", JSON.stringify(globalCustomerData)); if (window.currentUser) { try { localStorage.setItem("weracle_cache_user_id", window.currentUser.id); } catch(e){} }
    localStorage.setItem("demo_crm_data", JSON.stringify(globalCustomerData));
} catch(e) {}
if (window.WeracleSheetSync && spreadsheetId) {
    window.WeracleSheetSync.saveSnapshot(currentUserId, spreadsheetId, {
        modifiedTime: __driveModifiedTime,
        globalCustomerData: globalCustomerData,
        crmContactsData: window.crmContactsData || [],
        globalTargetData: globalTargetData || [],
        sheetActualHeadersMap: window.sheetActualHeadersMap || {}
    }).catch(() => {});
}
} catch(e) {
console.warn("Failed to fetch all clients for metrics", e);
allClients = globalCustomerData; // fallback
}
} // end smart cache skip

let nonLifePremium = 0;
let lifePremium = 0;
let achievedCountThisMonth = 0;
let prospectCount = 0;
let contractedCount = 0;

const isSameMonth = (dStr, tStr) => {
if(!dStr) return false;
try {
let d = dStr.replace(/\./g, '-').replace(/\s/g, '');
if(d.endsWith('-')) d = d.slice(0, -1);
const p = new Date(d);
if(!isNaN(p.getTime())) {
const y = p.getFullYear();
const m = String(p.getMonth() + 1).padStart(2, '0');
return `${y}-${m}` === tStr;
}
} catch(e) {}
return dStr.startsWith(tStr);
};

allClients.forEach(client => {
const regDate = client["등록일"] || client["등록일시"] || "";
if (isSameMonth(regDate, currentMonthStr)) {
achievedCountThisMonth++;
}

const status = client["상태"] || "";
if (status.includes("잠재") || status.includes("가망") || status.includes("관심")) {
prospectCount++;
} else if (status.includes("계약") || status.includes("체결") || status.includes("케어")) {
contractedCount++;
}

let insList = typeof getGlobalInsuranceList === 'function' ? getGlobalInsuranceList(client, true) : [];

insList.forEach(ins => {
const insDate = ins.체결일 || regDate; // fallback to regDate if missing
if (isSameMonth(insDate, currentMonthStr)) {
const prem = parseInt(String(ins.보험료 || "0").replace(/[^0-9]/g, ''), 10) || 0;
if (ins.보험분류 === "생명보험") lifePremium += prem;
else if (ins.보험분류 === "손해보험") nonLifePremium += prem;
}
});
});

const totalClientsCurrent = allClients.length;
const totalClientsLast = Math.max(0, totalClientsCurrent - achievedCountThisMonth);

window.currentMetrics = {
nonLifePremium,
lifePremium,
totalClientsCurrent,
totalClientsLast,
achievedCountThisMonth,
prospectCount,
contractedCount
};

// --- 이번 달 실적 자동 백그라운드 저장 로직 ---
if (typeof gapi !== 'undefined' && gapi.client && spreadsheetId && globalTargetData) {
const currentMonthRow = globalTargetData.find(t => t['기준월'] === currentMonthStr);
if (currentMonthRow) {
if (currentMonthRow['손보_현재실적'] !== nonLifePremium || 
currentMonthRow['생보_현재실적'] !== lifePremium || 
currentMonthRow['관리고객_총수'] !== totalClientsCurrent) {

const rowIndex = globalTargetData.indexOf(currentMonthRow) + 2;
gapi.client.sheets.spreadsheets.values.update({
spreadsheetId: spreadsheetId,
range: `월별_실적_목표!E${rowIndex}:G${rowIndex}`,
valueInputOption: "RAW",
resource: { values: [[nonLifePremium, lifePremium, totalClientsCurrent]] }
}).then(() => console.log("Background synced actuals to sheet"))
.catch(e => console.warn("Failed to sync actuals to sheet", e));

currentMonthRow['손보_현재실적'] = nonLifePremium;
currentMonthRow['생보_현재실적'] = lifePremium;
currentMonthRow['관리고객_총수'] = totalClientsCurrent;
}
} else {
const newRow = [
currentMonthStr, 1000000, 1000000, "이번 달도 화이팅!", 
nonLifePremium, lifePremium, totalClientsCurrent
];

gapi.client.sheets.spreadsheets.values.append({
spreadsheetId: spreadsheetId,
range: `월별_실적_목표!A:G`,
valueInputOption: "RAW",
resource: { values: [newRow] }
}).then(() => {
console.log("Auto-created new target row for current month.");
globalTargetData.push({
'기준월': currentMonthStr,
'손보_목표': 1000000,
'생보_목표': 1000000,
'이번달_다짐': "이번 달도 화이팅!",
'손보_현재실적': nonLifePremium,
'생보_현재실적': lifePremium,
'관리고객_총수': totalClientsCurrent
});
renderTable();
}).catch(e => console.warn("Failed to create new target row", e));
}
}
// UI 헤더 정보 업데이트
updateAgentHeaderUI();
initYearFilterOptions();
initClientDatalist();
updateQuickFilterCounts();
renderTable();
try {
    localStorage.setItem('weracle_crm_cached_data', JSON.stringify(globalCustomerData));
} catch(e) {}
if (window.parent && window.parent !== window) {
    try {
        window.parent.globalCustomerData = globalCustomerData;
        window.parent.postMessage({ type: 'CRM_DATA_SYNC', data: globalCustomerData }, '*');
    } catch(e) {}
}
} catch (err) {
console.error("CRM Data load error:", err);
if (err.status === 401 || (err.result && err.result.error && err.result.error.code === 401)) {
    console.warn("401 Unauthorized detected. Clearing expired token without auto-popup.");
    invalidateCurrentToken();
    showExpiredAuthUI(err.message || "401 Unauthorized");
    if (isHeadless) {
        if (window.parent && window.parent !== window) {
            window.parent.postMessage({ type: 'workerAuthFailed' }, '*');
        }
    } else {
        notifyGoogleExpiredOnce();
    }
} else if (err.status === 404 || (err.result && err.result.error && err.result.error.code === 404)) {
// 시트ID가 유효하지 않은 경우 (삭제된 시트 등) → 캐시 클리어 후 재검색
console.warn(" 시트가 존재하지 않습니다. 재검색합니다...");
spreadsheetId = "";
try { localStorage.removeItem("g_sheet_id"); } catch(e) {}
try {
spreadsheetId = await findOrCreateClientSheet();
try { localStorage.setItem("g_sheet_id", spreadsheetId); } catch(e) {}
await syncCredentialsToSupabase(null, spreadsheetId);
await initSheetMetadata(spreadsheetId);
// AGGRESSIVE TAB CREATION CHECK



globalTargetData = await fetchMonthlyTargetsFromSheet();

// 3. 대시보드 메트릭스 통합 계산 (일반+사업자 모두 병합)
const currentMonthStr = new Date().toISOString().substring(0, 7);
let allClients = [];
try {
const general = await fetchClientsFromSheet("weraclecrm");
          try { window.crmContactsData = await fetchClientsFromSheet("CRM_Contacts"); } catch(e) { console.error("CRM_Contacts fetch error:", e); window.crmContactsData = []; }
const corp = await fetchClientsFromSheet("corporatecrm");
try {
    const insRows = await fetchClientsFromSheet("보험관리");
    try {
        localStorage.setItem("weracle_crm_insurance_cache", JSON.stringify(insRows));
    } catch(e) {}

    const insMapByCid = {}, insMapByName = {}, insMapByRrn = {};
    insRows.forEach(r => {
        const cid = String(r["고객번호"] || "").trim();
        const name = String(r["고객명"] || r["피보험자"] || r["계약자"] || "").trim();
        const rrn = String(r["주민번호"] || "").replace(/[^0-9]/g, "");
        if (cid) { (insMapByCid[cid] = insMapByCid[cid] || []).push(r); }
        if (name) { (insMapByName[name] = insMapByName[name] || []).push(r); }
        if (rrn && rrn.length >= 6) { (insMapByRrn[rrn] = insMapByRrn[rrn] || []).push(r); }
    });

    const attachIns = (c) => {
        const cid = String(c["고객번호"] || "").trim();
        const myUid = String(c["UID"] || "").trim();
        const myName = String(c["고객명"] || c["이름"] || c["대표자명"] || "").replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, '');
        const myRrn = String(c["주민번호"] || "").replace(/[^0-9]/g, "");

        const matchedList = [];
        const seenKeys = new Set();

        insRows.forEach((ins, rowIdx) => {
            const insUid = String(ins["UID"] || ins["uid"] || "").trim();
            const insCid = String(ins["고객번호"] || "").trim();
            const insContractor = String(ins["계약자"] || ins["차_계약자"] || "").replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, '');
            const insInsured = String(ins["피보험자"] || ins["차_피보험자"] || "").replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, '');
            const insOwner = String(ins["고객명"] || "").replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, '');
            const insRrn = String(ins["주민번호"] || "").replace(/[^0-9]/g, "");

            let isMatch = false;

            // Check if contractor or insured is specified
            const hasContractor = Boolean(insContractor && insContractor !== "-" && insContractor !== "미등록");
            const hasInsured = Boolean(insInsured && insInsured !== "-" && insInsured !== "미등록");

            // Customer is contractor ONLY if their name matches insContractor
            const isContractor = hasContractor && (myName === insContractor);
            // Customer is insured ONLY if their name matches insInsured
            const isInsured = hasInsured && (myName === insInsured);

            const isUidMatch = Boolean(myUid && insUid && (insUid === myUid || insUid.startsWith(myUid + "_") || insUid.includes("_" + myUid)));

            if (hasContractor || hasInsured) {
                isMatch = (isContractor || isInsured || isUidMatch);
            } else if (!hasContractor && !hasInsured) {
                // Fallback for legacy rows without contractor/insured
                if (isUidMatch) isMatch = true;
                else if (cid && insCid && cid === insCid) isMatch = true;
                else if (myName && insOwner && myName === insOwner) isMatch = true;
                else if (myRrn && myRrn.length >= 7 && insRrn && insRrn.length >= 7 && myRrn === insRrn) isMatch = true;
            }

            if (isMatch) {
                const uniqueKey = insUid ? (insUid + "_" + (ins["상품명"] || rowIdx)) : (insCid + "_" + rowIdx);
                if (!seenKeys.has(uniqueKey)) {
                    seenKeys.add(uniqueKey);
                    matchedList.push(ins);
                }
            }
        });

        c["보험가입리스트"] = matchedList;
        c["가입내역"] = matchedList.length > 0 ? JSON.stringify(matchedList) : "";
        for (const ins of matchedList) {
            const b = ins["은행명"] || ins["차_은행명"] || "";
            const a = ins["계좌번호"] || ins["차_계좌번호"] || "";
            if (b && !c["은행명"]) c["은행명"] = b;
            if (a && !c["계좌번호"]) c["계좌번호"] = a;
            if (c["은행명"] && c["계좌번호"]) break;
        }
    };
    general.forEach(attachIns);
    corp.forEach(attachIns);
} catch(e) { console.warn("보험관리 패치 실패", e); }
allClients = [...general, ...corp];
globalCustomerData = allClients;
} catch(e) {
console.warn("Failed to fetch all clients for metrics", e);
allClients = globalCustomerData; // fallback
}

let nonLifePremium = 0;
let lifePremium = 0;
let achievedCountThisMonth = 0;
let prospectCount = 0;
let contractedCount = 0;

const isSameMonthLocal = (dStr, tStr) => {
if(!dStr) return false;
try {
let d = dStr.replace(/\./g, '-').replace(/\s/g, '');
if(d.endsWith('-')) d = d.slice(0, -1);
const p = new Date(d);
if(!isNaN(p.getTime())) {
const y = p.getFullYear();
const m = String(p.getMonth() + 1).padStart(2, '0');
return `${y}-${m}` === tStr;
}
} catch(e) {}
return dStr.startsWith(tStr);
};

allClients.forEach(client => {
const regDate = client["등록일"] || client["등록일시"] || "";
if (isSameMonthLocal(regDate, currentMonthStr)) {
achievedCountThisMonth++;
}

const status = client["상태"] || "";
if (status.includes("잠재") || status.includes("가망") || status.includes("관심")) {
prospectCount++;
} else if (status.includes("계약") || status.includes("체결") || status.includes("케어")) {
contractedCount++;
}

let insList = typeof getGlobalInsuranceList === 'function' ? getGlobalInsuranceList(client, true) : [];

insList.forEach(ins => {
const insDate = ins.체결일 || regDate; // fallback to regDate if missing
if (insDate.startsWith(currentMonthStr)) {
const prem = parseInt(String(ins.보험료 || "0").replace(/[^0-9]/g, ''), 10) || 0;
if (ins.보험분류 === "생명보험") lifePremium += prem;
else if (ins.보험분류 === "손해보험") nonLifePremium += prem;
}
});
});

const totalClientsCurrent = allClients.length;
const totalClientsLast = Math.max(0, totalClientsCurrent - achievedCountThisMonth);

window.currentMetrics = {
nonLifePremium,
lifePremium,
totalClientsCurrent,
totalClientsLast,
achievedCountThisMonth,
prospectCount,
contractedCount
};

window.targetSheetName = "weraclecrm"; //  강제로 일반고객 모드로 초기화

updateAgentHeaderUI();
updateQuickFilterCounts();
renderTable();
} catch (retryErr) {
console.error("시트 재검색 실패:", retryErr);
const body = document.getElementById("crmBody") || document.getElementById("listTableBody");
if (body) {
body.innerHTML = `<tr><td colspan="5" style="text-align:center; padding: 60px 0; color:#ef4444; font-weight:700;"> 시트를 찾을 수 없습니다: ${retryErr.message || 'Unknown error'}</td></tr>`;
}
updateAgentHeaderUI(); // 에러 발생 시에도 헤더 UI 업데이트 보장
}
} else {
const body = document.getElementById("crmBody") || document.getElementById("listTableBody");
if (body) {
body.innerHTML = `
                 <tr>
                     <td colspan="5" style="text-align:center; padding: 60px 0; color:#ef4444;">
                         <span style="font-size: 28px; display: block; margin-bottom: 15px;">?</span>
                         <strong style="color: var(--primary); font-size: 15.5px;">데이터를 가져오는 중 오류가 발생했습니다.</strong><br>
                         <p style="margin: 6px 0 16px 0; font-size: 13px; line-height: 1.5; color: var(--text-muted);">
                             선택하신 구글 계정이 해당 구글 시트에 접근할 권한이 없거나 네트워크 오류일 수 있습니다.<br>
                             (오류 내용: ${err.message || (err.result && err.result.error ? err.result.error.message : 'Unknown error')})
                         </p>
                         <p style="font-size: 12px; color: #b91c1c;">※ 권한 문제가 지속될 경우, 우측 상단의 [연동 해제] 버튼을 눌러 다시 로그인해주세요.</p>
                     </td>
                 </tr>
             `;
}
updateAgentHeaderUI(); // 권한 없음 등 에러 시에도 헤더 연동 해제 버튼 렌더링 보장
}
} finally {
if (!silent) showLoading(false); if (typeof window.hideCrmInitialLoading === "function") window.hideCrmInitialLoading();
if(window.parent && window.parent !== window) {
    window.parent.postMessage({ type: 'syncData', data: globalCustomerData || [], crmContacts: window.crmContactsData || [] }, '*');
}
}
}

function getInsuranceHeaders() {
    return [
        "고객번호", "고객명", "주민번호",
        "계약자", "피보험자",
        "보험종류", "보험분류", "보험사명", "상품명", "가입내역",
        "차종", "차량번호", "차량용도", "운전자특약", "연령특약", "다이렉트여부",
        "체결일", "만기일", "갱신일", "보험료", "결제일", "납입기간",
        "결제방식", "카드번호", "유효기간", "은행명", "계좌번호",
        "알릴의무사항", "UID"
];
}

function getCrmHeaders(sheetType) {
    if (sheetType === "보험관리") {
        return getInsuranceHeaders();
    }
    if (sheetType === "corporatecrm" || sheetType === "사업자고객") {
        return [
            "고객번호", "상호명", "사업자번호", "업종코드", "상태", "대표자명", "주민번호", "나이", "성별", "생일", "상령일", 
            "폰번호", "상세업무", "주소", "운전여부", "차량용도", "반려동물", "동물이름", "동물생일", "동물모색", "동물성별", 
            "가족사항", "코드", "터치인사이트", "특이사항", "가입내역", "등록일", "사업여부", "UID"
        ];
    }
    // 일반고객 기본 헤더 (총 27개 컬럼 - 펫 5종 그룹화 및 UID 마지막)
    return [
        "고객번호", "고객명", "상태", "주민번호", "나이", "성별", "생일", "상령일", "폰번호", "직업", "상세업무", "주소", 
        "운전여부", "차량용도", "반려동물", "동물이름", "동물생일", "동물모색", "동물성별",
        "가족사항", "코드", "터치인사이트", "특이사항", "가입내역", "등록일", "사업여부", "UID"
    ];
}

function getCrmEndCol(sheetType) {
    if (sheetType === "보험관리") return "AZ";
    if (sheetType === "corporatecrm" || sheetType === "사업자고객") return "AZ";
    return "AZ";
}

// 구글 드라이브 내 전용 시트 검색 및 생성 (중복 생성 원천 차단 락 + Drive 검색 실패 시 생성 금지)
async function findOrCreateClientSheet() {
const token = memoryAccessToken || (function() { try { return localStorage.getItem("g_access_token"); } catch(e) { return null; } })();
if (!token) {
    throw { status: 401, message: "No Google access token for sheet lookup" };
}

const lockUid = (window.currentUser && window.currentUser.id) || (window.currentProfile && window.currentProfile.id) || (function() { try { return localStorage.getItem("g_token_owner_uid") || "anon"; } catch(e) { return "anon"; } })();
const lockKey = "weracle_sheet_create_lock_" + lockUid;
const myLockToken = Date.now() + "_" + Math.random().toString(36).slice(2, 8);

const readExistingCachedSheetId = () => {
    try {
        if (window.currentProfile && window.currentProfile.google_sheet_id) return window.currentProfile.google_sheet_id;
        if (lockUid && lockUid !== "anon") {
            const scoped = localStorage.getItem("g_sheet_id_" + lockUid);
            if (scoped) return scoped;
        }
    } catch(e) {}
    return null;
};

// 다른 프레임(workerFrame ↔ mainFrame)이 시트를 검색/생성 중이면 완료될 때까지 대기 후 재사용
try {
    const rawLock = localStorage.getItem(lockKey);
    if (rawLock) {
        const parsedLock = JSON.parse(rawLock);
        if (parsedLock && parsedLock.ts && (Date.now() - parsedLock.ts < 25000)) {
            console.log("[Sheet Guard] 다른 프레임에서 시트 탐색/생성 진행 중 → 대기 후 기존 시트 재사용");
            for (let waitIdx = 0; waitIdx < 20; waitIdx++) {
                await new Promise(r => setTimeout(r, 400));
                const sharedId = readExistingCachedSheetId();
                if (sharedId) {
                    console.log("[Sheet Guard] 다른 프레임이 확정한 시트 ID 재사용:", sharedId);
                    return sharedId;
                }
                const curLockRaw = localStorage.getItem(lockKey);
                if (!curLockRaw) break;
            }
        }
    }
    localStorage.setItem(lockKey, JSON.stringify({ token: myLockToken, ts: Date.now() }));
} catch(e) {}

try {
// 0단계: Supabase profiles에 이미 확정된 시트 ID가 있는지 최종 재확인 (프레임 간 경쟁 조건 차단)
if (window.sb && lockUid && lockUid !== "anon") {
    try {
        const { data: profCheck } = await window.sb.from('profiles').select('google_sheet_id').eq('id', lockUid).maybeSingle();
        if (profCheck && profCheck.google_sheet_id) {
            try {
                await gapi.client.sheets.spreadsheets.get({ spreadsheetId: profCheck.google_sheet_id, fields: 'spreadsheetId' });
                console.log("[Sheet Guard] DB에 이미 연동된 유효 시트 재확인 → 중복 생성 차단:", profCheck.google_sheet_id);
                return profCheck.google_sheet_id;
            } catch(e) {}
        }
    } catch(e) {}
}

// 1단계: Drive API로 본인 소유 '위라클_고객관리' 전용 시트만 정확히 검색 (워라클_통합 등 타 파일 오연결 원천 차단)
let driveSearchConfirmedEmpty = false;
try {
const qStr = encodeURIComponent("name = '위라클_고객관리' and mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false and 'me' in owners");
const listUrl = "https://www.googleapis.com/drive/v3/files?q=" + qStr + "&fields=files(id,name,createdTime,modifiedTime,ownedByMe)&orderBy=modifiedTime desc";
console.log(" [Sheet Isolation] 본인 소유('me' in owners) '위라클_고객관리' 시트만 검색 중...");
const resp = await fetch(listUrl, {
headers: { Authorization: `Bearer ${token}` }
});

if (resp.status === 401) {
    throw { status: 401, message: "401 Unauthorized on Drive search" };
}
if (!resp.ok) {
    const errText = await resp.text().catch(() => "");
    console.warn(`[Sheet Guard] Drive 검색 API 실패(status ${resp.status}) → 중복 시트 생성 방지를 위해 중단합니다:`, errText.slice(0, 200));
    throw { status: resp.status, message: "Drive search failed (" + resp.status + "). Aborting auto-create to prevent duplicates." };
}

const result = await resp.json();
const ownedFiles = (result.files || []).filter(f => f.ownedByMe !== false);
if (ownedFiles.length > 0) {
    console.log(` 본인 소유 후보 시트 ${ownedFiles.length}개 발견:`, ownedFiles.map(f => f.name + '(' + f.id + ')'));
    
    // 본인 소유 시트 중 데이터가 있는 원본 시트를 우선 선택 (타인 공유 시트 100% 제외)
    let selectedFile = ownedFiles[0];
    for (const f of ownedFiles) {
        try {
            const check = await gapi.client.sheets.spreadsheets.values.get({
                spreadsheetId: f.id,
                range: "weraclecrm!A2:B2"
            });
            if (check.result && check.result.values && check.result.values.length > 0) {
                console.log(" 고객 데이터가 들어있는 원본 시트 우선 채택:", f.name, f.id);
                selectedFile = f;
                break;
            }
        } catch(e) {}
    }
    const existingId = selectedFile.id;
    console.log(" 최종 연동 시트 확정:", existingId, selectedFile.name);
    try {
        const sheetMeta = await gapi.client.sheets.spreadsheets.get({ spreadsheetId: existingId, fields: 'sheets.properties.title' });
        const existingTabs = (sheetMeta.result.sheets || []).map(s => s.properties.title);
        const genSheetName = "weraclecrm";
        const corpSheetName = "corporatecrm";
        const requiredTabs = [genSheetName, corpSheetName, "schedule", "dashboard_stats", "보험관리"];
        const missingTabs = requiredTabs.filter(t => !existingTabs.includes(t) && !existingTabs.includes("일반고객") && !existingTabs.includes("법인고객") && !existingTabs.includes("CRM_Contacts"));
          
          if (missingTabs.length > 0) {
              console.log(" 누락된 탭 추가 생성 중...", missingTabs);
              const requests = missingTabs.map(t => ({ addSheet: { properties: { title: t } } }));
              const batchResp = await gapi.client.sheets.spreadsheets.batchUpdate({
                  spreadsheetId: existingId,
                  resource: { requests }
              });
              
              if(batchResp.status !== 200) throw new Error("Batch update failed");

              for (const sName of missingTabs) {
                  const headers = sName === "보험관리" ? getInsuranceHeaders() : getCrmHeaders(sName);
                  await gapi.client.sheets.spreadsheets.values.update({
                      spreadsheetId: existingId,
                      range: sName + "!A1",
                      valueInputOption: "USER_ENTERED",
                      resource: { values: [headers] }
                  });
              }
              console.log(" 누락된 탭 및 헤더 생성 완료.");
          }

    } catch (e) {
        console.warn(" 기존 시트 탭 검증 중 오류:", e);
    }
    return existingId;
}
driveSearchConfirmedEmpty = true;
console.log(" 기존 시트 없음 (Drive 200 확인). 신규 시트를 1회 생성합니다...");
} catch (searchErr) {
console.warn("[Sheet Guard] Drive 검색 오류로 시트 자동 생성 중단 (중복 생성 차단):", searchErr);
throw searchErr;
}

if (!driveSearchConfirmedEmpty) {
    throw new Error("Drive search did not confirm empty; refusing to create duplicate sheet.");
}

// 2단계: Drive 검색이 정상(200 OK)이면서 진짜 0개일 때만 신규 시트 1회 생성
console.log(" '위라클_고객관리' 통합 시트 생성 중...");
const createResp = await gapi.client.sheets.spreadsheets.create({
resource: {
properties: { title: "위라클_고객관리" },
sheets: [
  { properties: { title: "weraclecrm" } },
  { properties: { title: "corporatecrm" } },
  { properties: { title: "schedule" } },
  { properties: { title: "dashboard_stats" } },
  { properties: { title: "보험관리" } }
  ]
}
});
const newSheetId = createResp.result.spreadsheetId;
console.log(" 새 시트 생성 완료:", newSheetId);
try {
    if (lockUid && lockUid !== "anon") localStorage.setItem("g_sheet_id_" + lockUid, newSheetId);
    localStorage.setItem("g_sheet_id", newSheetId);
} catch(e) {}

// 새로 생성된 시트의 첫 번째 탭 이름을 알아와 세팅
await initSheetMetadata(newSheetId);

// 4개 시트 모두에 헤더 초기화
const sheetsToInit = ['weraclecrm', 'corporatecrm', 'schedule', 'dashboard_stats', '보험관리'];
for (const sName of sheetsToInit) {
    const headers = sName === "보험관리" ? getInsuranceHeaders() : getCrmHeaders(sName);
    const range = sName + "!A1";
    await gapi.client.sheets.spreadsheets.values.update({
      spreadsheetId: newSheetId,
      range: range,
      valueInputOption: "USER_ENTERED",
      resource: { values: [headers] }
    });
    await formatSheetColumnsAsText(newSheetId, sName, headers);
  }
console.log(" 모든 탭 헤더 초기화 및 폰번호/주민번호 열 텍스트 서식 지정 완료.");
return newSheetId;
} finally {
    try {
        const cur = JSON.parse(localStorage.getItem(lockKey) || "null");
        if (cur && cur.token === myLockToken) localStorage.removeItem(lockKey);
    } catch(e) {}
}
}
async function fetchMonthlyTargetsFromSheet() {
try {
const resp = await gapi.client.sheets.spreadsheets.values.get({
spreadsheetId: spreadsheetId,
range: `월별_실적_목표!A2:G`,
});
const rows = resp.result.values;
if (!rows || rows.length === 0) return [];
return rows.map(row => {
return {
"기준월": row[0] || "",
"손보_목표": parseInt((row[1] || "0").toString().replace(/[^0-9]/g, ''), 10) || 0,
"생보_목표": parseInt((row[2] || "0").toString().replace(/[^0-9]/g, ''), 10) || 0,
"이번달_다짐": row[3] || (row[4] || ""),
"손보_현재실적": parseInt((row[4] || "0").toString().replace(/[^0-9]/g, ''), 10) || 0,
"생보_현재실적": parseInt((row[5] || "0").toString().replace(/[^0-9]/g, ''), 10) || 0,
"관리고객_총수": parseInt((row[6] || "0").toString().replace(/[^0-9]/g, ''), 10) || 0
};
});
} catch(e) {
console.warn("월별_실적_목표 탭을 불러오지 못했습니다.", e);
return [];
}
}


// 시트 전체 행 데이터 파싱
async function fetchClientsFromSheet(targetSheetParam) {
  let sName = targetSheetParam || window.targetSheetName || sheetName;
  let endCol = getCrmEndCol(sName);
  let resp;
  let rows = [];
  try {
      // First, get ALL sheet names so we can be smart
      let metaResp;
      try {
          metaResp = await gapi.client.sheets.spreadsheets.get({ spreadsheetId: spreadsheetId });
      } catch(e) {
          console.error("Failed to get sheet metadata", e);
          return [];
      }
      const existingTitles = metaResp.result.sheets.map(s => s.properties.title);
      
      // Try to find the BEST sheet that actually contains data!
      let sheetCandidates = [];
      const isCorpTarget = (sName === "corporatecrm" || sName === "법인고객" || sName === "corporatecrm");
      
      if (isCorpTarget) {
          sheetCandidates = [sName, "corporatecrm", "법인고객", "법인", "법인 고객"];
          sheetCandidates = [...new Set(sheetCandidates)].filter(title => existingTitles.includes(title));
      } else {
          sheetCandidates = [sName, "weraclecrm", "일반고객", "고객관리", "일반", "일반 고객", "CRM_Contacts"];
          // 법인 시트들을 제외한 모든 시트들을 폴백으로 추가 (사용자가 임의로 이름을 바꾼 경우 대비)
          const excludeForGen = ["corporatecrm", "법인고객", "법인", "법인 고객", "보험관리", "dashboard_stats", "schedule", "corporatecrm"];
          const otherTitles = existingTitles.filter(t => !excludeForGen.includes(t));
          sheetCandidates = [...sheetCandidates, ...otherTitles];
          sheetCandidates = [...new Set(sheetCandidates)].filter(title => existingTitles.includes(title));
      }
      
      let bestCandidate = null;
      let bestResp = null;
      let bestRows = null;
      
      // HOTFIX: Do not loop over all candidates (causes 429 Too Many Requests). Just pick the first matched one.
      // Smart candidate discovery: match exact, trimmed, whitespace-insensitive, or keyword
      const normTarget = sName.replace(/\s+/g, '').toLowerCase();
      const smartMatched = existingTitles.find(t => t.replace(/\s+/g, '').toLowerCase() === normTarget)
                        || (sName === "보험관리" ? existingTitles.find(t => t.includes("보험") || t.includes("계약")) : null);
      if (smartMatched) {
          bestCandidate = smartMatched;
      } else if (existingTitles.includes(sName)) {
          bestCandidate = sName;
      } else if (sheetCandidates.length > 0) {
          bestCandidate = sheetCandidates[0];
      }

      if (bestCandidate) {
          try {
              // Standard Sheets API v4: full sheet name without cell range retrieves all rows and columns safely
              bestResp = await gapi.client.sheets.spreadsheets.values.get({ spreadsheetId: spreadsheetId, range: `'${bestCandidate}'` });
              bestRows = bestResp.result.values;
          } catch(e) {
              console.warn("Full sheet fetch by name fallback:", e);
              try {
                  const endColStr = getCrmEndCol(bestCandidate);
                  bestResp = await gapi.client.sheets.spreadsheets.values.get({ spreadsheetId: spreadsheetId, range: `'${bestCandidate}'!A1:${endColStr}` });
                  bestRows = bestResp.result.values;
              } catch(e2) {
                  console.error("Failed to fetch sheet values", e2);
              }
          }
      }
      
      if (bestCandidate) {
          resp = bestResp;
          rows = bestRows;
          sName = bestCandidate;
          // window.targetSheetName = sName; // 방어 코드: fetch가 전역 변수를 오염시키지 못하게 차단
          if (targetSheetParam === "weraclecrm" || targetSheetParam === "weraclecrm") {
              window.resolvedGeneralSheetName = "weraclecrm";
          } else if (targetSheetParam === "corporatecrm" || targetSheetParam === "corporatecrm") {
              window.resolvedCorporateSheetName = "corporatecrm";
          }
          console.log(" Auto-discovered valid CRM data in sheet:", sName, "with", bestRows ? bestRows.length : 0, "rows");
      }
      
      if (!rows || rows.length === 0) return [];
let headers = getCrmHeaders(sName);
let dataRows = rows;
const headerJoin = rows.length > 0 ? rows[0].map(h => String(h||"").trim()).join(" ") : "";
if (rows.length > 0 && (headerJoin.includes("고객명") || headerJoin.includes("이름") || headerJoin.includes("고객번호") || headerJoin.includes("상태"))) {
    headers = rows[0].map(h => String(h || '').trim());
    dataRows = rows.slice(1);
}
if (!window.sheetActualHeadersMap) window.sheetActualHeadersMap = {};
window.sheetActualHeadersMap[sName] = [...headers];
return dataRows.map((row, idx) => {
const client = { rowNumber: idx + 2, sheetName: sName };
headers.forEach((header, colIdx) => {
let val = row[colIdx] || "";
if (header === "가입내역" || header.includes("가입내역") || header === "터치인사이트" || header === "알릴의무사항") {
try {
client[header] = val && (val.startsWith("[") || val.startsWith("{")) ? JSON.parse(val) : val;
} catch (e) {
client[header] = (header === "터치인사이트" ? [] : val);
}
} else {
client[header] = val;
}
});
if (client["주민등록번호"] && client["주민등록번호"].length >= 6) {
    if (!client["생일"] || !client["상령일"] || !client["나이"] || !client["성별"]) {
        if (typeof calculateJuminData === 'function') {
            const jd = calculateJuminData(client["주민등록번호"]);
            if (jd) {
                client["나이"] = client["나이"] || jd.age;
                client["성별"] = client["성별"] || jd.gender;
                client["생일"] = client["생일"] || jd.birth;
                client["상령일"] = client["상령일"] || jd.sang;
            }
        }
    }
}
return client;
});
} catch (err) {
console.warn(`Failed to fetch from sheet: ${sName}`, err);
return [];
}
}
// ==========================================

window.findCustomerByNameOrId = function(name, idVal) {
    const clean = (s) => String(s || '').replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, '');
    const pureName = clean(name);
    const pureId = String(idVal || '').trim();
    if (window.familyState && window.familyState.length > 0) {
        let f = window.familyState.find(x => {
            if (pureId && (String(x.id) === pureId || (x.data && String(x.data["고객번호"]) === pureId))) return true;
            return clean(x.data && x.data["고객명"]) === pureName;
        });
        if (f && f.data) return f.data;
    }
    if (window.globalCustomerData && window.globalCustomerData.length > 0) {
        let c = window.globalCustomerData.find(x => {
            if (pureId && (String(x["고객번호"]) === pureId || String(x["UID"]) === pureId)) return true;
            return clean(x["고객명"]) === pureName;
        });
        if (c) return c;
    }
    return null;
};

// 5. CRM 고객 CRUD 핵심 연동 구현
// ==========================================

async function saveClientToServer(clientObj, insRows) {
    window._routedMap = {};
    let routedMap = window._routedMap;
    if (insRows && insRows.length > 0) {
        const extractPureNameParty = (str) => {
            if (!str) return "";
            let s = String(str).replace(/\s*\([^)]*\)/g, '');
            s = s.replace(/\s+/g, '');
            const suffixes = ["본인", "배우자", "자녀", "부", "모", "동생", "형제", "자매", "형님", "대표", "대표자"];
            for (let suf of suffixes) {
                if (s.endsWith(suf) && s !== suf) {
                    s = s.slice(0, -suf.length);
                    break;
                }
            }
            return s;
        };

        const myNameClean = extractPureNameParty(clientObj["고객명"] || clientObj["대표자명"]);
        const myIdClean = String(clientObj["고객번호"] || "").trim();

        // Check if any insurance has a contractor registered in globalCustomerData (different from current client)
        const routedContractorLabels = [];
        (insRows || []).forEach(ins => {
            const cN = extractPureNameParty(ins["계약자"] || ins["차_계약자"]);
            const cI = String(ins["계약자_id"] || ins["차_계약자_id"] || ins.contractorId || "").trim();
            
            if (cI && cI !== myIdClean && cI !== 'outsider' && typeof globalCustomerData !== 'undefined' && Array.isArray(globalCustomerData)) {
                const tIdx = globalCustomerData.findIndex(c => String(c["고객번호"] || c["ID"]).trim() === cI);
                if (tIdx >= 0) {
                    if (!routedMap[tIdx]) routedMap[tIdx] = [];
                    routedMap[tIdx].push(ins);
                    const tName = globalCustomerData[tIdx]["고객명"] || cN;
                    const label = tName + ' (고객번호: ' + cI + ')';
                    if (!routedContractorLabels.includes(label)) routedContractorLabels.push(label);
                    return;
                }
            }
            
            if (cN && cN !== myNameClean && typeof globalCustomerData !== 'undefined' && Array.isArray(globalCustomerData)) {
                const tIdx = globalCustomerData.findIndex(c => extractPureNameParty(c["고객명"] || c["이름"] || c["대표자명"]) === cN);
                if (tIdx >= 0) {
                    const targetCId = String(globalCustomerData[tIdx]["고객번호"] || globalCustomerData[tIdx]["ID"]).trim();
                    if (targetCId !== myIdClean) {
                        ins["계약자_id"] = targetCId;
                        if (!routedMap[tIdx]) routedMap[tIdx] = [];
                        routedMap[tIdx].push(ins);
                        const tName = globalCustomerData[tIdx]["고객명"] || cN;
                        const label = tName + ' (고객번호: ' + targetCId + ')';
                        if (!routedContractorLabels.includes(label)) routedContractorLabels.push(label);
                        return;
                    }
                }
            }
        });

        // Current client's own insurances (exclude those routed to external registered contractors)
        const myInsRows = (insRows || []).filter(ins => {
            for (let tIdx in routedMap) {
                if (routedMap[tIdx].includes(ins)) return false;
            }
            const cN = extractPureNameParty(ins["계약자"] || ins["차_계약자"]);
            const iN = extractPureNameParty(ins["피보험자"] || ins["차_피보험자"]);
            const cI = String(ins["계약자_id"] || ins["차_계약자_id"] || "").trim();
            const iI = String(ins["피보험자_id"] || ins["차_피보험자_id"] || "").trim();
            
            if (!cN && !iN && !cI && !iI) return true;
            return cN === myNameClean || iN === myNameClean || cI === myIdClean || iI === myIdClean || cI === 'outsider';
        });

        clientObj["가입내역"] = myInsRows.length > 0 ? JSON.stringify(myInsRows) : "";
        clientObj["보험가입리스트"] = myInsRows;
        
        // Execute routing to contractor's data and sheet
        for (let tIdx in routedMap) {
            let tClient = globalCustomerData[tIdx];
            let tInsRows = routedMap[tIdx];
            
            let existingIns = [];
            if (typeof tClient["가입내역"] === "string") {
                try { existingIns = JSON.parse(tClient["가입내역"]); } catch(e){}
            } else if (Array.isArray(tClient["가입내역"])) {
                existingIns = [...tClient["가입내역"]];
            }
            
            tInsRows.forEach(newIns => {
                const comp = (newIns['보험사명'] || newIns['차_보험사명'] || newIns['company'] || '').trim();
                const prod = (newIns['상품명'] || newIns['차_상품명'] || newIns['product'] || '').trim();
                const insName = (newIns['피보험자'] || newIns['차_피보험자'] || '').trim();
                
                const exIdx = existingIns.findIndex(ex => {
                    const eComp = (ex['보험사명'] || ex['차_보험사명'] || ex['company'] || '').trim();
                    const eProd = (ex['상품명'] || ex['차_상품명'] || ex['product'] || '').trim();
                    const eInsName = (ex['피보험자'] || ex['차_피보험자'] || '').trim();
                    return eComp === comp && eProd === prod && (!insName || eInsName === insName);
                });
                
                if (exIdx >= 0) {
                    existingIns[exIdx] = { ...existingIns[exIdx], ...newIns };
                } else {
                    existingIns.push(newIns);
                }
            });
            
            tClient["가입내역"] = JSON.stringify(existingIns);
            tClient["보험가입리스트"] = existingIns;
            
            let sName = tClient.sheetName || "weraclecrm";
            let headers = (window.sheetActualHeadersMap && window.sheetActualHeadersMap[sName]) ? window.sheetActualHeadersMap[sName] : ((typeof window.getCrmHeaders === 'function') ? window.getCrmHeaders(sName) : []);
            if (headers.length > 0) {
                let rowData = headers.map(h => tClient[h] !== undefined ? tClient[h] : "");
                let rNum = tClient.rowNumber;
                if (rNum && typeof gapi !== 'undefined' && gapi.client && gapi.client.sheets) {
                    try {
                        await gapi.client.sheets.spreadsheets.values.update({
                            spreadsheetId: (window.spreadsheetId || localStorage.getItem("g_sheet_id")),
                            range: sName + "!A" + rNum,
                            valueInputOption: "USER_ENTERED",
                            resource: { values: [rowData] }
                        });
                    } catch (e) {
                        console.error("Routed save failed", e);
                    }
                }
            }
        }
        
        if (routedContractorLabels.length > 0 && typeof showCustomAlert === 'function') {
            setTimeout(() => {
                showCustomAlert("계약자 데이터 자동 반영", '계약자 [' + routedContractorLabels.join(', ') + '] 고객님의 계약 정보로 안전하게 전송·반영되었습니다.');
            }, 600);
        }
    }
    const actualSheetId = localStorage.getItem('g_sheet_id') || spreadsheetId;
    if (actualSheetId && actualSheetId !== spreadsheetId) spreadsheetId = actualSheetId;
    if (!isDemoMode) {
        const token = await ensureValidToken();
        if (!token) { window.isSubmittingCrm = false;
  return false;
  } 
  }
    showLoading(true);
    try {
        const myCustId = String(clientObj["고객번호"] || clientObj["사업자번호"] || "").trim();
        let curEditMode = Boolean((typeof window.isEditMode !== 'undefined' && window.isEditMode) || (typeof isEditMode !== 'undefined' && isEditMode));
        let curEditId = (window.editTargetId !== undefined && window.editTargetId !== null) ? String(window.editTargetId).trim() : (typeof editTargetId !== 'undefined' && editTargetId ? String(editTargetId).trim() : null);

        // If the submitted customer ID differs from curEditId (e.g. adding family 1-1 while editing 1), NEVER target curEditId!
        if (myCustId && curEditId && myCustId !== curEditId) {
            curEditId = myCustId;
        }

        let targetIdx = -1;
        // Priority 1: Match strictly by the specific customer ID being saved
        if (myCustId) {
            targetIdx = globalCustomerData.findIndex(c => String(c["고객번호"] || c["사업자번호"] || "").trim() === myCustId);
        }
        // Priority 2: Match by UID ONLY if not conflicting with an existing customer
        if (targetIdx === -1 && clientObj["UID"]) {
            targetIdx = globalCustomerData.findIndex(c => c["UID"] && c["UID"] === clientObj["UID"] && (!myCustId || String(c["고객번호"] || c["사업자번호"] || "").trim() === myCustId));
        }

        // If this customer ID does NOT exist in globalCustomerData, it is a brand-new customer (APPEND), NEVER an overwrite!
        if (targetIdx === -1) {
            curEditMode = false;
        }
        const sName = (targetIdx !== -1 && globalCustomerData[targetIdx] && globalCustomerData[targetIdx].sheetName) ? globalCustomerData[targetIdx].sheetName : (window.targetSheetName || "weraclecrm");
        const insSheetName = "보험관리";
        
        // [UID 철통 보장 가드 1] 고객 등록/수정 어떤 경로로 들어오든 UID가 없거나 빈칸이면 즉시 자동 발급/보존
        if (!clientObj["UID"] || !String(clientObj["UID"]).trim()) {
            if (targetIdx !== -1 && globalCustomerData[targetIdx] && globalCustomerData[targetIdx]["UID"]) {
                clientObj["UID"] = globalCustomerData[targetIdx]["UID"];
            } else {
                clientObj["UID"] = "UID_" + new Date().getTime() + "_" + Math.floor(Math.random() * 10000);
            }
        }

        let custHeaders = (window.sheetActualHeadersMap && window.sheetActualHeadersMap[sName]) ? [...window.sheetActualHeadersMap[sName]] : getCrmHeaders(sName);
        // 시트에 새로운 펫 컬럼이 없으면 시트 1행 끝에 자동으로 추가
        const petNewCols = ["동물생일", "동물모색", "동물성별"];
        const missingNewCols = petNewCols.filter(col => !custHeaders.includes(col));
        if (missingNewCols.length > 0 && !isDemoMode && typeof gapi !== 'undefined' && gapi.client && gapi.client.sheets) {
            try {
                const getColLtr = (idx) => {
                    let s = '';
                    while (idx >= 0) { s = String.fromCharCode((idx % 26) + 65) + s; idx = Math.floor(idx / 26) - 1; }
                    return s;
                };
                const startLtr = getColLtr(custHeaders.length);
                const endLtr = getColLtr(custHeaders.length + missingNewCols.length - 1);
                gapi.client.sheets.spreadsheets.values.update({
                    spreadsheetId,
                    range: `'${sName}'!${startLtr}1:${endLtr}1`,
                    valueInputOption: "USER_ENTERED",
                    resource: { values: [missingNewCols] }
                });
                custHeaders.push(...missingNewCols);
                if (window.sheetActualHeadersMap) window.sheetActualHeadersMap[sName] = custHeaders;
            } catch(e) { console.warn("Missing pet header auto-append:", e); }
        }
        let custValues = custHeaders.map(h => {
            if (h === '동물생일' || h === '동물생년월일') return clientObj['동물생일'] || clientObj['동물생년월일'] || '';
            if (h === '동물모색') return clientObj['동물모색'] || '';
            if (h === '동물성별') return clientObj['동물성별'] || '';
            return clientObj[h] !== undefined ? clientObj[h] : '';
        });
        let insHeaders = getInsuranceHeaders();

        if (isDemoMode) {
            if (curEditMode && curEditId) {
                if (targetIdx !== -1) {
                    clientObj.rowNumber = globalCustomerData[targetIdx].rowNumber;
                    globalCustomerData[targetIdx] = clientObj;
                }
            } else {
                clientObj.rowNumber = globalCustomerData.length > 0 ? Math.max(...globalCustomerData.map(c => c.rowNumber)) + 1 : 2;
                globalCustomerData.push(clientObj);
            }
            localStorage.setItem("demo_crm_data", JSON.stringify(globalCustomerData));
            if (!window.isFamilySubmit) { showCustomAlert("저장 완료", "데모 환경에서 정보가 임시 저장되었습니다."); }
            window.isSubmittingCrm = false;
            checkPendingFamilyRegistration();
            if (typeof renderTable === "function") { updateQuickFilterCounts(); renderTable(); }
            return;
        }

        let existingSheets = [];
        try {
            const _cacheHit = window._knownSheetTitlesCache &&
                window._knownSheetTitlesCache.spreadsheetId === spreadsheetId &&
                (Date.now() - window._knownSheetTitlesCache.ts < 120000);
            if (_cacheHit) {
                existingSheets = [...window._knownSheetTitlesCache.titles];
            } else {
                const sheetMeta = await gapi.client.sheets.spreadsheets.get({
                    spreadsheetId,
                    fields: 'sheets.properties.title'
                });
                existingSheets = (sheetMeta.result.sheets || []).map(s => s.properties.title);
                window._knownSheetTitlesCache = { spreadsheetId, titles: [...existingSheets], ts: Date.now() };
            }
            if (!existingSheets.includes(insSheetName)) {
                await gapi.client.sheets.spreadsheets.batchUpdate({
                    spreadsheetId,
                    resource: { requests: [{ addSheet: { properties: { title: insSheetName } } }] }
                });
                await gapi.client.sheets.spreadsheets.values.update({
                    spreadsheetId,
                    range: `'${insSheetName}'!A1`,
                    valueInputOption: "USER_ENTERED",
                    resource: { values: [insHeaders] }
                });
                existingSheets.push(insSheetName);
                window._knownSheetTitlesCache = { spreadsheetId, titles: [...existingSheets], ts: Date.now() };
            }
        } catch (e) { console.warn("시트 동기화 오류:", e); }

        if (curEditMode && targetIdx !== -1) {
            const rNum = (globalCustomerData[targetIdx] && globalCustomerData[targetIdx].rowNumber) ? globalCustomerData[targetIdx].rowNumber : (targetIdx + 2);
            await gapi.client.sheets.spreadsheets.values.update({
                spreadsheetId,
                range: `'${sName}'!A${rNum}`,
                valueInputOption: "USER_ENTERED",
                resource: { values: [custValues] }
            });
            globalCustomerData[targetIdx] = { ...globalCustomerData[targetIdx], ...clientObj, rowNumber: rNum };
            clientObj.rowNumber = rNum;
        } else {
            const appendResp = await gapi.client.sheets.spreadsheets.values.append({
                spreadsheetId,
                range: `'${sName}'!A1`,
                valueInputOption: "USER_ENTERED",
                resource: { values: [custValues] }
            });
            const updatedRange = appendResp.result.updates.updatedRange;
            const match = updatedRange.match(/!A(\d+)/);
            if (match) clientObj.rowNumber = parseInt(match[1], 10);
            globalCustomerData.push(clientObj);
        }

        window.globalCustomerData = globalCustomerData;
        if (window._masterCustomerData) {
            const mIdx = window._masterCustomerData.findIndex(c => String(c["고객번호"] || c["사업자번호"]) === String(clientObj["고객번호"] || clientObj["사업자번호"]));
            if (mIdx !== -1) window._masterCustomerData[mIdx] = clientObj;
            else window._masterCustomerData.push(clientObj);
        } else {
            window._masterCustomerData = [...globalCustomerData];
        }

        try {
            const targetInsTab = (existingSheets && existingSheets.find(t => t.replace(/\s+/g, '').includes("보험관리") || t.replace(/\s+/g, '').includes("보험") || t.replace(/\s+/g, '').includes("계약"))) || insSheetName;
            
            let allInsRows = [];
            if (window.isFamilySubmitInProgress && window.familyInsRowsCache) {
                allInsRows = window.familyInsRowsCache;
            } else {
                const insResp = await gapi.client.sheets.spreadsheets.values.get({ spreadsheetId, range: `'${targetInsTab}'!A2:AC` });
                allInsRows = insResp.result.values || [];
            }
            
            const cleanCustName = (n) => String(n || '').replace(/\s*\([^)]*\)/g, '').trim();

            // 1. Strictly isolate insurance removal: ONLY replace previous rows for this specific customer when editing
            const targetCustId = String(clientObj["고객번호"] || "").trim();
            if (curEditMode && targetCustId) {
                allInsRows = allInsRows.filter(row => {
                    const rowId = String(row[0] || "").trim();
                    if (!rowId) return true;
                    return rowId !== targetCustId;
                });
            }
            
            // 2. Properly route and format each insurance contract based on its actual policyholder (계약자)
            let formattedInsRows = [];
            if (insRows && insRows.length > 0) {
                formattedInsRows = insRows.map(insObj => {
                    const cName = insObj["계약자"] || insObj["차_계약자"] || "";
                    const cId = insObj["계약자_id"] || insObj["차_계약자_id"] || "";
                    const iName = insObj["피보험자"] || insObj["차_피보험자"] || "";
                    const iId = insObj["피보험자_id"] || insObj["차_피보험자_id"] || "";

                    const cClient = ((typeof window.findCustomerByNameOrId === 'function') ? window.findCustomerByNameOrId(cName, cId) : null) || clientObj;
                    const iClient = ((typeof window.findCustomerByNameOrId === 'function') ? window.findCustomerByNameOrId(iName, iId) : null) || cClient;

                    // Calculate accurate composite UID: [계약자UID]_[피보험자UID]
                    const cleanCustName = (n) => String(n || '').replace(/\s*\([^)]*\)/g, '').trim();
                    const cUid = (cClient && cClient["UID"]) || clientObj["UID"] || "";
                    const iUid = (iClient && iClient["UID"]) || (cleanCustName(cName) === cleanCustName(iName) ? cUid : ((cClient && cClient["UID"]) || clientObj["UID"] || ""));
                    const bp = `${cUid}_${iUid}`;

                    let finalUid = "";
                    if (insObj["UID"] && !insObj["UID"].startsWith("UID_1") && insObj["UID"].includes(cUid)) {
                        finalUid = insObj["UID"];
                    } else {
                        finalUid = bp;
                    }
                    insObj["UID"] = finalUid;

                    return insHeaders.map(h => {
                        if (h === "고객번호") return cClient["고객번호"] || clientObj["고객번호"];
                        if (h === "UID") return finalUid;
                        if (h === "고객명" || h === "이름") return cClient["고객명"] || cClient["이름"] || cClient["대표자명"] || clientObj["고객명"] || "";
                        if (h === "주민번호") return cClient["주민번호"] || clientObj["주민번호"] || "";
                        let val = "";
                        if (h === "계약자") val = cName || cClient["고객명"] || "";
                        else if (h === "피보험자") val = iName || iClient["고객명"] || "";
                        else if (h === "보험사명") val = insObj["보험사명"] || insObj["차_보험사명"] || "";
                        else if (h === "상품명") val = insObj["상품명"] || insObj["차_상품명"] || "";
                        else if (h === "결제방식") val = insObj["결제방식"] || insObj["차_결제방식"] || "";
                        else if (h === "체결일") val = insObj["체결일"] || insObj["책임개시일"] || "";
                        else if (h === "결제일") val = insObj["결제일"] || insObj["차_결제일"] || "";
                        else if (h === "결제정보") val = insObj["결제정보"] || insObj["차_결제정보"] || "";
                        else val = insObj[h] !== undefined ? insObj[h] : "";
                        return typeof val === 'object' ? JSON.stringify(val) : val;
                    });
                });
                allInsRows.push(...formattedInsRows);
            }

            // 3. Keep in-memory familyState synchronized without mutating other customers' rows in Google Sheets
            if (window.familyState && window.familyState.length > 0) {
                const targetF = window.familyState.find(f => String(f.data["고객번호"] || f.id).trim() === targetCustId);
                if (targetF) {
                    targetF.data["가입내역"] = clientObj["가입내역"] || "";
                    targetF.data["보험가입리스트"] = insRows || [];
                }
            }

            try {
                localStorage.setItem("weracle_crm_insurance_cache", JSON.stringify(allInsRows));
            } catch(e) {}

            if (window.isFamilySubmitInProgress) { window.familyInsRowsCache = allInsRows; }
            await gapi.client.sheets.spreadsheets.values.clear({ spreadsheetId, range: `'${targetInsTab}'!A2:AC` });
            if (allInsRows.length > 0) {
                await gapi.client.sheets.spreadsheets.values.update({
                    spreadsheetId,
                    range: `'${targetInsTab}'!A2`,
                    valueInputOption: "USER_ENTERED",
                    resource: { values: allInsRows }
                });
            }
        } catch (e) { console.error("보험 탭 저장 실패:", e); }

        // 시트 자동 정렬(sortSheetByColumnA) 및 전체 새로고침(_doLoadCRMData)을 제거하여
        // 저장 시 API 호출량을 13회 -> 2회로 대폭 줄이고 429 에러(모든 데이터 0명 표시)를 원천 차단합니다.
        if(window.parent && window.parent !== window) {
            window.parent.postMessage({ type: 'syncData', data: globalCustomerData, crmContacts: window.crmContactsData || [] }, '*');
        }

        if (!window.isFamilySubmit) { 
            showCustomAlert("저장 완료", "데이터가 엑셀에 깔끔하게 저장되고 정렬되었습니다."); 
            if (typeof closeRegModal === "function") closeRegModal();
        }
        window.isSubmittingCrm = false;
        
        checkPendingFamilyRegistration();
        
        if (typeof renderTable === "function") {
            updateQuickFilterCounts();
            renderTable();
        }
        
        // 프로필 모달이 열려있다면 저장된 최신 정보로 즉시 실시간 갱신
        const pModal = document.getElementById("profileModal");
        if (pModal && (pModal.classList.contains("show") || pModal.style.display === "flex")) {
            const curCId = clientObj['고객번호'] || clientObj['ID'] || clientObj['사업자번호'];
            if (curCId && typeof window.openProfile === 'function') {
                window.openProfile(curCId);
            }
        }
        
        // 저장 후 리스트 창 자동으로 다시 열기 (사용자가 헷갈리지 않게 함)
        if (!window.isFamilySubmit) {
            if (typeof window.openTotalCustomers === "function") {
                window.openTotalCustomers();
            }
        }

        return clientObj;
    } catch (err) {
        console.error("Save Client Error:", err);
        let msg = err.message || err.result?.error?.message || "";
        if (msg === "Failed to fetch" || msg.includes("A network error occurred")) {
            notifyGoogleExpiredOnce("구글 계정 연동 세션이 만료되었습니다.\n안전한 데이터 저장을 위해 화면 우측 상단의 [연동하기] 버튼을 눌러 다시 연동해 주세요.");
        } else {
            showCustomAlert("저장 실패", "오류: " + msg);
        }
        window.isSubmittingCrm = false;
    } finally { if (!window.isFamilySubmit) { showLoading(false); } }
}

async function executeDelete(rowNumber, name) {
if (!isDemoMode) {
const token = await ensureValidToken();
if (!token) { window.isSubmittingCrm = false;
  return false;
  } 
  }
showLoading(true);
try {
if (isDemoMode) {
globalCustomerData = globalCustomerData.filter(c => c.rowNumber !== rowNumber);
globalCustomerData.forEach((c, idx) => {
c.rowNumber = idx + 2;
});
localStorage.setItem("demo_crm_data", JSON.stringify(globalCustomerData));
showCustomAlert(" 삭제 완료", `고객 [${name}] 님의 정보가 안전하게 삭제되었습니다.`);
renderTable();
return;
}
const targetDelClient = (Array.isArray(globalCustomerData) ? globalCustomerData.find(c => c.rowNumber === rowNumber && (!name || (c["고객명"] || c["대표자명"]) === name)) : null)
  || (Array.isArray(globalCustomerData) ? globalCustomerData.find(c => c.rowNumber === rowNumber) : null);
const targetTabTitle = (targetDelClient && targetDelClient.sheetName) || sheetName || "weraclecrm";
let resolvedDelSheetId = sheetIdVal;
try {
    const metaForDel = await gapi.client.sheets.spreadsheets.get({
        spreadsheetId: spreadsheetId,
        fields: 'sheets.properties(sheetId,title)'
    });
    const matchedTab = (metaForDel.result.sheets || []).find(s => s.properties && s.properties.title === targetTabTitle);
    if (matchedTab && typeof matchedTab.properties.sheetId === 'number') {
        resolvedDelSheetId = matchedTab.properties.sheetId;
    }
} catch (metaErr) {
    console.warn("[Delete Guard] sheetId 재확인 실패, 기존 값 사용:", metaErr);
}
const rowIndex = rowNumber - 1;
await gapi.client.sheets.spreadsheets.batchUpdate({
spreadsheetId: spreadsheetId,
resource: {
requests: [
{
deleteDimension: {
range: {
sheetId: resolvedDelSheetId,
dimension: "ROWS",
startIndex: rowIndex,
endIndex: rowIndex + 1
}
}
}
]
}
});
showCustomAlert(" 삭제 완료", `고객 [${name}] 님의 정보가 구글 시트에서 안전하게 영구 삭제되었습니다.`);
await loadCRMData();
} catch (err) {
console.error("Delete Error:", err);
alert("고객 삭제 실패: " + (err.message || err.result?.error?.message));
} finally { if (!window.isFamilySubmit) { showLoading(false); } }
}
async function executeChangeId() {
const oldId = document.getElementById("oldIdInput").value.trim();
const newId = document.getElementById("newIdInput").value.trim();
if (!oldId || !newId) {
showCustomAlert(" 입력 누락", "현재 번호와 변경할 새 번호를 모두 입력해주세요.");
return;
}
const targetClient = globalCustomerData.find(c => c["고객번호"] === oldId);
if (!targetClient) {
showCustomAlert(" 조회 실패", `현재 등록된 고객 번호 [${oldId}] 가 존재하지 않습니다.`);
return;
}
const duplicate = globalCustomerData.find(c => c["고객번호"] === newId);
if (duplicate) {
showCustomAlert(" 번호 중복", `변경하려는 새 번호 [${newId}] 는 이미 등록되어 있습니다.`);
return;
}
if (!isDemoMode) {
const token = await ensureValidToken();
if (!token) { window.isSubmittingCrm = false;
  return false;
  } 
  }
showLoading(true);
try {
if (isDemoMode) {
const client = globalCustomerData.find(c => c["고객번호"] === oldId);
if (client) {
client["고객번호"] = newId;
}
localStorage.setItem("demo_crm_data", JSON.stringify(globalCustomerData));
showCustomAlert(" 변경 완료", `고객번호가 [${oldId}] 에서 [${newId}] 로 일괄 변경되었습니다.`);
document.getElementById("changeIdModal").style.display = "none";
renderTable();
return;
}
const targetIdSheet = targetClient.sheetName || sheetName || "weraclecrm";
await gapi.client.sheets.spreadsheets.values.update({
spreadsheetId: spreadsheetId,
range: `'${targetIdSheet}'!A${targetClient.rowNumber}`,
valueInputOption: "RAW",
resource: { values: [[newId]] }
});
document.getElementById("changeIdModal").style.display = "none";
showCustomAlert(" 변경 완료", `고객번호가 [${oldId}] 에서 [${newId}] 로 일괄 변경되었습니다.`);
await loadCRMData();
} catch (err) {
console.error("ID Change Error:", err);
alert("고객번호 변경 실패: " + (err.message || err.result?.error?.message));
} finally { if (!window.isFamilySubmit) { showLoading(false); } }
}
// ==========================================
// 6. 데이터 필터링 & 화면 렌더링
// ==========================================
let activeFilters = {
search: "",
quick: null,
month: ""
};
window.buildFullAccRow = function(mData) {
    const member = mData.member;
    const mId = mData.mId;
    const isCorp = false;
const safeName = String(mData.mName).replace(/'/g, "\\'");
const safePhone = String(formatPhone(member["폰번호"] || member["대표자폰번호"] || member["대표자핸드폰"] || member["대표핸드폰"]) || "-").replace(/'/g, "\\'");
const safeAddr = String(member["주소"] || member["대표주소"] || "-").replace(/'/g, "\\'");
const safeJob = String(member["직업"] || member["업태"] || "-").replace(/'/g, "\\'");
const safeJumin = String(formatJumin(member["주민번호"] || member["사업자번호"]) || "-").replace(/'/g, "\\'");
    
    let info1Html = "";
    let info2Html = "";
    if (isCorp) {
        info1Html = `<div class="detail-grid">
            <div class="detail-item"><strong>사업자번호 / 설립일</strong><span>${member["사업자번호"] || "-"} / ${member["설립일"] || "-"}</span></div>
            <div class="detail-item"><strong>법인번호 / 법인명</strong><span>${member["법인번호"] || "-"} / ${member["법인명"] || "-"}</span></div>
            <div class="detail-item"><strong>대표업종 / 상태</strong><span>${member["대표업종"] || member["대표업태"] || "-"} / ${member["상태"] || "-"}</span></div>
            <div class="detail-item"><strong>대표자명 / 주민번호</strong><span>${member["대표자명"] || "-"} / ${member["대표자주민번호"] ? renderJuminInteractive(member["대표자주민번호"], 'fam-corp-' + (member["고객번호"] || mId || '0')) : "-"}</span></div>
            <div class="detail-item" style="grid-column: 1 / -1;"><strong>사업장주소(대표주소)</strong><span>${member["사업장주소"] || member["대표주소"] || member["주소"] || "-"}</span></div>
            <div class="detail-item"><strong>폰번호 / 회사전화번호</strong><span>${formatPhone(member["대표자폰번호"] || member["대표자핸드폰"] || member["대표핸드폰"]) || "-"} / ${formatPhone(member["사업자전화번호"] || member["사업장전화번호"] || member["회사전화번호"]) || "-"}</span></div>
            <div class="detail-item" style="grid-column: 1 / -1;"><strong>터치인사이트</strong><span>${cleanTouchInsight(member["터치인사이트"] || "-")}</span></div>
        </div>`;
        info2Html = `<div style="padding:15px; color:#64748b;">법인 고객은 2차 정보가 없습니다.</div>`;
    } else {
        info1Html = `<div class="detail-grid">
            <div class="detail-item"><strong>폰번호 / 상태</strong><span>${formatPhone(member["폰번호"] || "")} / ${member["상태"] || "-"}</span></div>
            <div class="detail-item"><strong>나이/성별/직업(상세)</strong><span>${member["나이"] ? member["나이"] + "세" : "-"} / ${member["성별"] || "-"} / ${member["직업"] || member["업태"] || "-"} (${member["상세업무"] || "-"})</span></div>
            <div class="detail-item"><strong>주민번호</strong><span>${renderJuminInteractive(member["주민번호"] || member["사업자번호"], 'fam-' + (member["고객번호"] || mId || '0'))}</span></div>
            <div class="detail-item"><strong>생일 / 상령일</strong><span>${member["생일"] || "-"} / ${member["상령일"] || "-"}</span></div>
            <div class="detail-item" style="grid-column: 1 / -1;"><strong>상세 주소</strong><span>${member["주소"] || member["대표주소"] || "-"}</span></div>
        </div>`;
        info2Html = `<div class="detail-grid">
            <div class="detail-item"><strong>가족사항</strong><span>${member["가족사항"] || "-"}</span></div>
            <div class="detail-item"><strong>반려동물(종/이름/코드)</strong><span>${member["반려동물"] || "-"} / ${member["동물이름"] || "-"} / ${member["코드"] || "-"}</span></div>
            <div class="detail-item"><strong>운전여부 / 차량용도</strong><span>${member["운전여부"] || "-"} / ${member["차량용도"] || member["차종류"] || "-"}</span></div>
            <div class="detail-item" style="grid-column: 1 / -1;"><strong>터치인사이트</strong><span>${cleanTouchInsight(member["터치인사이트"] || "-")}</span></div>
        </div>`;
    }
    
    let memberMemoHtml = `<div class="detail-grid">
        <div class="detail-item" style="grid-column: 1 / -1;"><strong>특이사항(상담메모)</strong><span>${member["특이사항"] || member["상담메모"] || "-"}</span></div>
    </div>`;
    
    let mInsTableHtml = `<div style="width:100%; overflow-x:auto;"><table style="width:100%; border-collapse:collapse; font-size:12px; text-align:left; border:2px solid #cbd5e1; background:white; min-width:600px;">
        <thead style="background:#f1f5f9;">
            <tr>
                <th style="border:1px solid #cbd5e1; padding:8px; font-weight:700; color:#334155; width:15%;">보험사명</th>
                <th style="border:1px solid #cbd5e1; padding:8px; font-weight:700; color:#334155; width:20%;">상품/차종</th>
                <th style="border:1px solid #cbd5e1; padding:8px; font-weight:700; color:#334155; width:15%;">계약/피보험자</th>
                <th style="border:1px solid #cbd5e1; padding:8px; font-weight:700; color:#334155; width:10%;">보험료</th>
                <th style="border:1px solid #cbd5e1; padding:8px; font-weight:700; color:#334155; width:20%;">체결/납기/만기</th>
                <th style="border:1px solid #cbd5e1; padding:8px; font-weight:700; color:#334155; width:20%;">특약/용도</th>
            </tr>
        </thead>
        <tbody>
    `;
    
    if (mData.insList.length === 0) {
        mInsTableHtml += `<tr><td colspan="6" style="border:1px solid #e2e8f0; padding:15px; text-align:center; color:#94a3b8;">가입내역이 없습니다.</td></tr>`;
    } else {
        mData.insList.forEach(ins => {
            let price = ins["보험료"] || ins["차_보험료"] || ins.premium || "-";
            if (price !== "-" && !isNaN(price.replace(/,/g, ''))) price = Number(price.replace(/,/g, '')).toLocaleString() + "원";
            mInsTableHtml += `
                <tr>
                    <td style="border:1px solid #e2e8f0; padding:8px;">${ins["보험종류"]==='자동차보험' ? '(자동차)<br>'+(ins["차_보험사명"]||ins["보험사명"]||"-") : (ins["보험사명"]||ins.company||"-")}</td>
                    <td style="border:1px solid #e2e8f0; padding:8px;">${ins["상품명"]||ins.product||(ins["차종"]||"-")}</td>
                    <td style="border:1px solid #e2e8f0; padding:8px;">계: ${ins["계약자"]||ins["차_계약자"]||"-"} / 피: ${ins["보험종류"]==='자동차보험' ? (ins["차_피보험자"]||"-") : (ins["피보험자"]||ins.insured||"-")}</td>
                    <td style="border:1px solid #e2e8f0; padding:8px; text-align:right; font-weight:600;">${price}</td>
                    <td style="border:1px solid #e2e8f0; padding:8px; font-size:11px; color:#64748b;">${ins["보험종류"]==='자동차보험' ? (ins["책임개시일"]||ins["체결일"]||"-") : (ins["체결일"]||ins.date||"-")}<br>${ins["납입기간"]||ins.payPeriod||"-"} / ${ins["만기일"]||ins.expireDate||"-"}</td>
                    <td style="border:1px solid #e2e8f0; padding:8px; font-size:11px;">${ins["보험종류"]==='자동차보험' ? (ins["운전자특약"]||"-")+'/'+(ins["연령특약"]||"-") : (ins["가입내역"]||ins.type||"-")}</td>
                </tr>
            `;
        });
    }
    mInsTableHtml += `</tbody></table></div>`;
    
    const accRow = document.createElement("tr");
    accRow.id = `detail-row-${mId}`;
    accRow.className = "accordion-row";
    accRow.style.display = "none";
    accRow.innerHTML = `
        <td colspan="20" style="padding:0; border:none; background:#f8fafc;">
            <div class="accordion-content" style="padding:20px; box-shadow:inset 0 4px 6px -4px rgba(0,0,0,0.1);">
                <div id="cont-${mId}-all" class="acc-pane" style="display:none;">
                                          <div style="margin-bottom:15px; font-size:16px; font-weight:800; color:#1e293b; border-bottom: 2px solid #e2e8f0; padding-bottom: 8px; display:flex; justify-content:space-between; align-items:center;">
                          <span> 전체 정보 상세 (${mData.mName})</span>
                          <button style="background:#10b981; color:white; border:none; font-weight:800; padding:6px 12px; border-radius:6px; cursor:pointer; font-size:12px;" onclick="printCustomerReport('${mId}')">PDF 요약 리포트</button>
                      </div>
                    ${info1Html}
                    ${info2Html}
                    ${memberMemoHtml}
                    ${mInsTableHtml}
                </div>
                <div id="cont-${mId}-info1" class="acc-pane" style="display:none;">
                                          <div style="margin-bottom:15px; font-size:16px; font-weight:800; color:#1e293b; border-bottom: 2px solid #e2e8f0; padding-bottom: 8px; display:flex; justify-content:space-between; align-items:center;">
                          <span> 1차 정보 상세 (${mData.mName})</span>
                          <div style="display:flex; gap:6px;">
                              <button style="background:#f1f5f9; color:#475569; border:1px solid #cbd5e1; font-weight:800; padding:4px 10px; border-radius:6px; cursor:pointer; font-size:12px; display:inline-flex; align-items:center; gap:4px; transition:all 0.15s;" onmouseover="this.style.background='#e2e8f0'" onmouseout="this.style.background='#f1f5f9'" onclick="openCopyCustomerMenu(event, this, '${safeName}', '${safeJumin}', '${safePhone}', '${safeAddr}', '${safeJob}')">전달용 복사 <i class="fa-solid fa-chevron-down" style="font-size:10px; opacity:0.7;"></i></button>
                          </div>
                      </div>
                    ${info1Html}
                </div>
                <div id="cont-${mId}-info2" class="acc-pane" style="display:none;">
                    <div style="margin-bottom:15px; font-size:16px; font-weight:800; color:#1e293b; border-bottom: 2px solid #e2e8f0; padding-bottom: 8px;"> 터치인사이트 (${mData.mName})</div>
                    ${info2Html}
                </div>
                <div id="cont-${mId}-memo" class="acc-pane" style="display:none;">
                    <div style="margin-bottom:15px; font-size:16px; font-weight:800; color:#1e293b; border-bottom: 2px solid #e2e8f0; padding-bottom: 8px;"> 상담 메모 (${mData.mName})</div>
                    ${memberMemoHtml}
                </div>
                <div id="cont-${mId}-gaip" class="acc-pane" style="display:none;">
                    <div style="margin-bottom:15px; font-size:16px; font-weight:800; color:#1e293b; border-bottom: 2px solid #e2e8f0; padding-bottom: 8px; display:flex; justify-content:space-between; align-items:center;">
                        <span> 보험 가입내역 상세 (${mData.mName})</span>
                        <button style="background:#10b981; color:white; border:none; font-weight:800; padding:6px 12px; border-radius:6px; cursor:pointer;" onclick="printCustomerReport('${mId}')">PDF 리포트 다운로드</button>
                    </div>
                    ${mInsTableHtml}
                </div>
            </div>
        </td>
    `;
    return accRow;
};

function renderTable() {

  console.log(' NEW RENDER TABLE IS RUNNING!!! ');
window.globalCustomerData = globalCustomerData;
window.globalTargetData = globalTargetData;
const targetIframe = document.getElementById('targetIframe');
if (targetIframe && targetIframe.contentWindow) {
targetIframe.contentWindow.postMessage({ 
type: 'syncData', 
data: globalCustomerData, 
targetData: globalTargetData,
crmContacts: window.crmContactsData || [],
metrics: window.currentMetrics || null
}, '*');
}
if (window.parent && window.parent !== window) {
window.parent.postMessage({ type: 'syncData', 
data: globalCustomerData, 
targetData: globalTargetData,
crmContacts: window.crmContactsData || [],
metrics: window.currentMetrics || null
}, '*');
}
updateQuickFilterCounts();
const body = document.getElementById("crmBody") || document.getElementById("listTableBody");
    const thead = document.querySelector("#crmTable thead");
    if(thead) thead.style.display = "table-header-group";
body.innerHTML = "";

let filtered = globalCustomerData.filter(client => {
if (activeFilters.search) {
const query = activeFilters.search.toLowerCase();
const isMatch = Object.keys(client).some(key => {
const val = client[key];
if (val === undefined || val === null) return false;
if (typeof val === 'object') {
return JSON.stringify(val).toLowerCase().includes(query);
}
return String(val).toLowerCase().includes(query);
});
if (!isMatch) return false;
}
  // --- New Dashboard Filters ---
  // 1. Pipeline Filter
  if (window.currentPipeline) {
      let cStatus = client['\uC0C1\uD0DC'] || '';
      let pipe = window.currentPipeline;
      let isMatch = false;
      if (pipe === '\uAD00\uC2EC' && cStatus.includes('\uAD00\uC2EC')) isMatch = true;
      else if (pipe === '\uC0C1\uB2F4' && cStatus.includes('\uC0C1\uB2F4')) isMatch = true;
      else if (pipe === '\uACC4\uC57D' && (cStatus.includes('\uACC4\uC57D') || cStatus.includes('\uCCB4\uACB0') || cStatus.includes('\uC720\uC9C0'))) isMatch = true;
      else if (pipe === '\uC9D1\uC911' && (cStatus.includes('\uC9D1\uC911') || cStatus.includes('VIP') || cStatus.includes('\uC990\uACA8\uCC3E\uAE30'))) isMatch = true;
      if (!isMatch) return false;
  }

  // 2. Insight Themes & Quick Insights
  let insightText = ""; 
  if (Array.isArray(client["터치인사이트"])) { insightText = client["터치인사이트"].join(" "); } 
  else if (client["터치인사이트"]) { insightText = String(client["터치인사이트"]); } 
  const note = (insightText + " " + (client["특이사항"] || "")).toLowerCase();
  
  if (window.currentInsightQuick) {
      if (!note.includes(window.currentInsightQuick.toLowerCase())) return false;
  }
  
  const tHealth = document.getElementById("themeHealth");
  const tLife = document.getElementById("themeLife");
  const tAsset = document.getElementById("themeAsset");
  
  if (tHealth && tHealth.value && !note.includes(tHealth.value.toLowerCase())) return false;
  if (tLife && tLife.value && !note.includes(tLife.value.toLowerCase())) return false;
  if (tAsset && tAsset.value && !note.includes(tAsset.value.toLowerCase())) return false;
  // -----------------------------
  
  const paymentSelect = document.getElementById("paymentFilter");
if (paymentSelect && paymentSelect.value) {
    const val = paymentSelect.value;
    let pm = (client["결제방식"] || client["보험1_결제정보"] || client["보험2_결제정보"] || client["보험3_결제정보"] || "").toLowerCase();
    if (client["가입내역"]) {
        let arr = [];
        if (typeof getGlobalInsuranceList === 'function') arr = getGlobalInsuranceList(client, true);
        if (Array.isArray(arr)) {
            arr.forEach(ins => {
                if (ins.결제방식) pm += " " + ins.결제방식.toLowerCase();
                if (ins.차_결제방식) pm += " " + ins.차_결제방식.toLowerCase();
            });
        }
    }
    if (!pm.includes(val.toLowerCase()) && !pm.includes(val === '카드' ? '카드' : '자동이체')) return false;
}
const insCatSelect = document.getElementById("insCategorySelect");
const insCompSelect = document.getElementById("insCompanySelect");
if (insCatSelect && insCatSelect.value && insCompSelect && insCompSelect.value) {
    const comp = insCompSelect.value.toLowerCase();
    let hasMatch = false;
    let arr = [];
    if (typeof getGlobalInsuranceList === 'function') arr = getGlobalInsuranceList(client, true);
    
    if (Array.isArray(arr) && arr.length > 0) {
        arr.forEach(ins => {
            let cName = String(ins.보험사명 || ins.차_보험사명 || ins.차_보험사 || "").toLowerCase();
            let pName = String(ins.상품명 || ins.차_상품명 || "").toLowerCase();
            if (cName === comp || cName.includes(comp) || pName.includes(comp)) hasMatch = true;
        });
    } else {
        if (String(client["가입내역"]||"").toLowerCase().includes(comp)) hasMatch = true;
    }
    
    let basicComp = String(client["보험사명"] || client["보험1_보험사"] || client["보험2_보험사"] || client["보험3_보험사"] || "").toLowerCase();
    if (basicComp === comp || basicComp.includes(comp)) hasMatch = true;
    
    if (!hasMatch) return false;
}
const corpInsTypeSelect = document.getElementById("corpInsTypeSelect");
if (corpInsTypeSelect && corpInsTypeSelect.value) {
    const typeVal = corpInsTypeSelect.value;
    const ins1 = (client["보험1_종류"] || "").toLowerCase();
    const ins2 = (client["보험2_종류"] || "").toLowerCase();
    const ins3 = (client["보험3_종류"] || "").toLowerCase();
    if (!ins1.includes(typeVal.toLowerCase()) && !ins2.includes(typeVal.toLowerCase()) && !ins3.includes(typeVal.toLowerCase())) return false;
}
if (activeFilters.quick) {
const now = new Date();
const currentMonth = String(now.getMonth() + 1).padStart(2, "0");
if (activeFilters.quick === "interest") {
if (client["상태"] !== "관심" && client["고객상태"] !== "관심") return false;
}
else if (activeFilters.quick === "contract") {
if (client["상태"] !== "체결" && client["고객상태"] !== "체결") return false;
}
else if (activeFilters.quick === "birth") {
      const todayD = new Date();
      const currentMD = String(todayD.getMonth() + 1).padStart(2, "0") + String(todayD.getDate()).padStart(2, "0");
      let b = String(client["생일"] || "").replace(/\D/g, '');
      let bMD = "";
      if (b.length >= 8) bMD = b.substring(4, 8);
      else if (b.length >= 6) bMD = b.substring(2, 6);
      else if (b.length >= 4) bMD = b.substring(0, 4);
      if (bMD !== currentMD) return false;
  }
else if (activeFilters.quick === "sang") {
      const todayD = new Date();
      const currentMD = String(todayD.getMonth() + 1).padStart(2, "0") + String(todayD.getDate()).padStart(2, "0");
      let s = String(client["상령일"] || "").replace(/\D/g, '');
      let sMD = "";
      if (s.length >= 8) sMD = s.substring(4, 8);
      else if (s.length >= 6) sMD = s.substring(2, 6);
      else if (s.length >= 4) sMD = s.substring(0, 4);
      if (sMD !== currentMD) return false;
}
else if (activeFilters.quick === "card") {
if (client["결제방식"] !== "카드") return false;
}
else if (activeFilters.quick === 'transfer') {
  if (client['\uACB0\uC81C\uBC29\uC2DD'] !== '\uC790\uB3D9\uC774\uCCB4') return false;
  }
  else if (activeFilters.quick === 'expiry') {
      let isExpiring = false;
      try {
          let gArr = typeof getGlobalInsuranceList === 'function' ? getGlobalInsuranceList(client, true) : [];
          gArr.forEach(i => {
              let ed = i['갱신일자'] || i['만기일자'] || i['갱신일'] || i['만기일'] || '';
              if(ed) {
                  let dStr = String(ed).replace(/\D/g, '');
                  if (dStr.length >= 6) {
                      let y = parseInt(dStr.substring(0,4));
                      let m = dStr.substring(4,6);
                      let cy = new Date().getFullYear();
                      const currentMonthStr = String(new Date().getMonth() + 1).padStart(2, '0');
                      if (y === cy && m === currentMonthStr) isExpiring = true;
                  }
              }
          });
      } catch(e) {}
      if (!isExpiring) return false;
  }
}
if (activeFilters.month) {
if (!client["체결일"] || !client["체결일"].startsWith(activeFilters.month)) return false;
}
return true;
});

// 카드결제 및 자동이체 대상자 선택 시 결제일(일별) 기준으로 오름차순 정렬, 그 외 기본 정렬은 고객번호 오름차순 (1, 1-1, 1-2, 3...)
if (activeFilters.quick === "card" || activeFilters.quick === "transfer") {
filtered.sort((a, b) => {
const getDayNum = (val) => {
if (!val) return 999;
const match = String(val).match(/\d+/);
return match ? parseInt(match[0], 10) : 999;
};
const dayA = getDayNum(a["결제일"]);
const dayB = getDayNum(b["결제일"]);
if (dayA === dayB) {
return String(a["고객명"]).localeCompare(String(b["고객명"]));
}
return dayA - dayB;
});
} else {
filtered.sort((a, b) => {
const parseIdParts = (idStr) => {
    if (!idStr) return [999999];
    return String(idStr).split('-').map(p => {
        const n = parseInt(p, 10);
        return isNaN(n) ? 0 : n;
    });
};
const aParts = parseIdParts(a["고객번호"] || a["ID"]);
const bParts = parseIdParts(b["고객번호"] || b["ID"]);
const maxLen = Math.max(aParts.length, bParts.length);
for (let i = 0; i < maxLen; i++) {
    const valA = aParts[i] !== undefined ? aParts[i] : -1;
    const valB = bParts[i] !== undefined ? bParts[i] : -1;
    if (valA !== valB) return valA - valB;
}
return 0;
});
}

const mc = document.getElementById("memberCount");
if (mc) mc.innerText = filtered.length;
if (filtered.length === 0) {
body.innerHTML = `<tr><td colspan="12" style="text-align:center; padding: 40px 0; color:var(--text-muted);">검색 조건에 맞는 고객이 없습니다. ‍</td></tr>`;
return;
}
const isCorpMode = false;
if (isCorpMode) {
filtered.forEach((client, index) => {
console.log(Object.keys(client));
const custNameVal = client["고객명"] || client["대표자명"] || "";
const safeName = custNameVal.replace(/'/g, "\\'");
const custPhoneVal = formatPhone(client["폰번호"] || client["대표자폰번호"] || client["대표자핸드폰"] || client["전화번호"] || "");
const safePhone = custPhoneVal.replace(/'/g, "\\'");
const safeAddr = (client["주소"] || client["대표주소"] || "").replace(/'/g, "\\'");
const safeJob = (client["직업"] || client["업태"] || "").replace(/'/g, "\\'");

const rowId = client["사업자번호"] || client["고객번호"] || "unknown"; const isFamily = false;
const rowClass = isFamily ? "main-row family-member-row" : "main-row";
const mainRow = document.createElement("tr");
mainRow.className = rowClass;
mainRow.id = `row-${rowId}`;
mainRow.onclick = (e) => {
if (e.target.tagName === "BUTTON" || e.target.closest("button") || e.target.tagName === "A") return;
// toggleAcc(rowId, 'info1');
};

const statusVal = client["상태"] || "-";
const statusStyle = statusVal.includes('관심') ? 'background: #ffe4e6; color: #e11d48; border-color: #fecdd3;' : '';

// Determine tags
let tagsHtml = "";
let insightsArray = [];
if (Array.isArray(client["터치인사이트"])) {
insightsArray = client["터치인사이트"];
} else if (typeof client["터치인사이트"] === "string") {
const rawInsight = client["터치인사이트"].trim();
if (rawInsight !== "") {
if (rawInsight.startsWith("[") && rawInsight.endsWith("]")) {
try {
insightsArray = JSON.parse(rawInsight);
} catch (e) {
insightsArray = rawInsight.split(",").map(t => t.trim()).filter(Boolean);
}
} else {
insightsArray = rawInsight.split(",").map(t => t.trim()).filter(Boolean);
}
}
}

    if (Array.isArray(insightsArray) && insightsArray.length > 0) {
        tagsHtml = insightsArray.map(tag => {
            let cleanTag = tag;
            if (tag.startsWith("ins:")) cleanTag = tag.substring(4);
            
            if (tag.startsWith("health:")) {
                cleanTag = tag.substring(7);
                return `<span class="insight-tag" style="background:#f0fdf4; color:#16a34a; border:1px solid #bbf7d0; font-size:10px; padding:2px 6px; border-radius:4px; margin-right:4px; display:inline-block; margin-bottom:2px;">#${cleanTag}</span>`;
            } else {
                return `<span class="insight-tag" style="background:#e0f2fe; color:#0284c7; border:1px solid #bae6fd; font-size:10px; padding:2px 6px; border-radius:4px; margin-right:4px; display:inline-block; margin-bottom:2px;">#${cleanTag}</span>`;
            }
        }).join("");
    }

let insList = getGlobalInsuranceList(client, true);

// insSummary and insListHtml
let insSummary = "";
let insListHtml = "";
if (insList.length > 0) {
insSummary = insList.map(ins => `<div><strong>${ins.보험종류 === '자동차보험' ? '(자동차)' : (ins.보험사명 || ins.company || "-")}</strong> <span style="font-size:11.5px; color:var(--text-muted);">${ins.보험종류 === '자동차보험' ? (ins.보험사명 || "") + " " + (ins.차종 || "") : (ins.상품명 || ins.product || "-")}</span></div>`).join("");
insListHtml = insList.map(ins => {
let comp = ins.보험종류 === '자동차보험' ? (ins.보험사명 || "") + " " + (ins.차종 || "") : (ins.보험사명 || ins.company || "");
let prod = ins.보험종류 === '자동차보험' ? (ins.차량번호 || "") : (ins.상품명 || ins.product || "");
const combined = (comp + " " + prod).trim();
return combined ? `
                 <div style="font-size:12px; color:#4e5968; margin-top:4px; display:flex; align-items:center; justify-content:center; gap:6px; text-align:center; line-height:1.4;">
                     <span style="font-size:10px; color:#cbd5e0; margin-top:2px;">■</span>
                     <span style="white-space:normal; word-break:keep-all;">${combined}</span>
                 </div>
             ` : "";
}).join("");
} else {
insSummary = `<span style="color:var(--text-muted); font-size:12px;">가입내역 없음</span>`;
insListHtml = `<span style="color:var(--text-muted); font-size:12px;">가입내역 없음</span>`;
}

    const insSummaryHtml = insList.length > 0 ? insList.map(ins => {
        let price = ins.보험료 || ins.premium || "-";
        if (price !== "-" && !isNaN(price.replace(/,/g, ''))) {
            price = Number(price.replace(/,/g, '')).toLocaleString() + "원";
        }
        const extraInfo = [];
        if (ins.납입기간 || ins.payPeriod) extraInfo.push(ins.납입기간 || ins.payPeriod);
        if (ins.만기일 || ins.expireDate) extraInfo.push(ins.만기일 || ins.expireDate);
        if (ins.갱신일 || ins.renewalDate) extraInfo.push(ins.갱신일 || ins.renewalDate);
        if (ins.보험종류 === '자동차보험' && ins.차량번호) extraInfo.push(ins.차량번호);
        const extraStr = extraInfo.length > 0 ? `<div style="font-size:10.5px; color:#64748b; font-weight:500; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:2px;" title="${extraInfo.join(' / ')}">${extraInfo.join(' / ')}</div>` : '';
        const cov = ins.보험종류 === '자동차보험' ? ((ins.운전자특약 || "미지정") + " / " + (ins.연령특약 || "연령미지정")) : (ins.가입내역 || ins.type || "");
        const covStr = cov ? `<div style="font-size:11.5px; color:#475569; font-weight:500; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-bottom:2px; max-width:150px;" title="${cov}">${cov}</div>` : '';
        
        let insuredBadge = "";
        const profileOwner = String(client["이름"] || client["대표자명"] || client["고객명"] || "").trim();
        const insContractor = String(ins.계약자 || ins.차_계약자 || "").trim();
        const insInsured = String(ins.피보험자 || ins.차_피보험자 || ins.insuredName || ins.insured || "").trim();
        
        if (insContractor && insContractor !== profileOwner && insContractor !== "무명고객") {
            insuredBadge = `<span style="color:#16a34a; font-size:11px; font-weight:bold;">계약자: ${insContractor}</span>`;
        } else if (insInsured && insInsured !== profileOwner && insInsured !== "무명고객") {
            insuredBadge = `<span style="color:#16a34a; font-size:11px; font-weight:bold;">피보험자: ${insInsured}</span>`;
        }
        
        return `<div style="padding:6px 0; height:75px; box-sizing:border-box; border-bottom:1px dashed #e2e8f0; color:#0f172a; font-weight:600; display:flex; flex-direction:column; justify-content:center; align-items:flex-end; width:100%;">
            ${covStr}
            <div style="display:flex; justify-content:${insuredBadge ? 'space-between' : 'flex-end'}; width:100%; align-items:center;">
                ${insuredBadge}
                <div>${price}</div>
            </div>
            ${extraStr}
        </div>`;
    }).join("") : "-";

    
const isCorp = false;
    const rs = insList.length > 0 ? insList.length : 1;
    let ins0 = insList.length > 0 ? insList[0] : null;
    
    const getPersonalGeneralTds = (ins, client, profileOwner) => {
        let c = ins.보험사명 || ins.company || "-";
        let p = ins.상품명 || ins.product || "-";
        let pay = (ins.결제방식 || ins.paymentMethod || ins.payment || "-").replace("자동이체", "자동<br>이체").replace("신용카드", "신용<br>카드").replace("계좌이체", "계좌<br>이체").replace("카드결제", "카드<br>결제");
        let price = ins.보험료 || ins.premium || "-";
        if (price !== "-" && !isNaN(price.replace(/,/g, ''))) price = Number(price.replace(/,/g, '')).toLocaleString() + "원";
        const extraInfo = [];
        if (ins.납입기간 || ins.payPeriod) extraInfo.push(ins.납입기간 || ins.payPeriod);
        if (ins.만기일 || ins.expireDate) extraInfo.push(ins.만기일 || ins.expireDate);
        if (ins.갱신일 || ins.renewalDate) extraInfo.push(ins.갱신일 || ins.renewalDate);
        const extraStr = extraInfo.length > 0 ? `<div style="font-size:10.5px; color:#64748b; font-weight:500; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:2px;" title="${extraInfo.join(' / ')}">${extraInfo.join(' / ')}</div>` : '';
        const cov = ins.가입내역 || ins.type || "";
        const covStr = cov ? `<div style="font-size:11.5px; color:#475569; font-weight:500; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-bottom:2px; max-width:150px;" title="${cov}">${cov}</div>` : '';
        let insuredBadge = "";
        const insContractor = String(ins.계약자 || "").trim();
        const insInsured = String(ins.피보험자 || ins.insuredName || ins.insured || "").trim();
        if (insContractor && insContractor !== profileOwner && insContractor !== "무명고객") insuredBadge = `<span style="color:#16a34a; font-size:11px; font-weight:bold;">계약자: ${insContractor}</span>`;
        else if (insInsured && insInsured !== profileOwner && insInsured !== "무명고객") insuredBadge = `<span style="color:#16a34a; font-size:11px; font-weight:bold;">피보험자: ${insInsured}</span>`;
        const summaryHtml = `
            <div style="padding:6px 0; box-sizing:border-box; color:#0f172a; font-weight:600; display:flex; flex-direction:column; justify-content:center; align-items:flex-end; width:100%;">
                ${covStr}
                <div style="display:flex; justify-content:${insuredBadge ? 'space-between' : 'flex-end'}; width:100%; align-items:center;">
                    ${insuredBadge}
                    <div>${price}</div>
                </div>
                ${extraStr}
            </div>
        `;
        return `
            <td style="padding: 12px 8px; font-size: 12px; font-weight: 600; color: #475569; text-align: center; border-bottom: 1px solid #f1f5f9; line-height:1.6; background:#fff;">${c}</td>
            <td style="padding: 12px 8px; font-size: 12px; font-weight: 600; color: #475569; text-align: left; border-bottom: 1px solid #f1f5f9; line-height:1.6; max-width: 150px; white-space:normal; word-break:keep-all; background:#fff;">${p}</td>
            <td style="padding: 12px 8px; font-size: 12px; font-weight: 600; color: #475569; text-align: center; border-bottom: 1px solid #f1f5f9; line-height:1.6; background:#fff;">${pay}</td>
            <td style="padding: 12px 8px; text-align: right; border-bottom: 1px solid #f1f5f9; line-height:1.6; background:#fff;">${summaryHtml}</td>
        `;
    };

    const getPersonalCarTds = (ins, client, profileOwner) => {
        let c = `(자동차)<br>${ins.보험사명 || ins.차_보험사명 || "-"}${ins.다이렉트여부 === '다이렉트' ? '<br>다이렉트' : ''}`;
        let p = `차종: ` + (ins.차종 || "-") + (ins.차량번호 ? ` (${ins.차량번호})` : "");
        let pay = (ins.결제방식 || ins.paymentMethod || ins.payment || "-").replace("자동이체", "자동<br>이체").replace("신용카드", "신용<br>카드").replace("계좌이체", "계좌<br>이체").replace("카드결제", "카드<br>결제");
        let price = ins.보험료 || ins.premium || "-";
        if (price !== "-" && !isNaN(price.replace(/,/g, ''))) price = Number(price.replace(/,/g, '')).toLocaleString() + "원";
        const extraInfo = [];
        if (ins.납입기간 || ins.payPeriod) extraInfo.push(ins.납입기간 || ins.payPeriod);
        if (ins.만기일 || ins.expireDate) extraInfo.push(ins.만기일 || ins.expireDate);
        if (ins.갱신일 || ins.renewalDate) extraInfo.push(ins.갱신일 || ins.renewalDate);
        if (ins.차량번호) extraInfo.push(ins.차량번호);
        const extraStr = extraInfo.length > 0 ? `<div style="font-size:10.5px; color:#64748b; font-weight:500; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:2px;" title="${extraInfo.join(' / ')}">${extraInfo.join(' / ')}</div>` : '';
        const cov = (ins.운전자특약 || "미지정") + " / " + (ins.연령특약 || "연령미지정");
        const covStr = cov ? `<div style="font-size:11.5px; color:#475569; font-weight:500; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-bottom:2px; max-width:150px;" title="${cov}">${cov}</div>` : '';
        let insuredBadge = "";
        const insContractor = String(ins.차_계약자 || ins.계약자 || "").trim();
        const insInsured = String(ins.차_피보험자 || ins.피보험자 || "").trim();
        if (insContractor && insContractor !== profileOwner && insContractor !== "무명고객") insuredBadge = `<span style="color:#16a34a; font-size:11px; font-weight:bold;">계약자: ${insContractor}</span>`;
        else if (insInsured && insInsured !== profileOwner && insInsured !== "무명고객") insuredBadge = `<span style="color:#16a34a; font-size:11px; font-weight:bold;">피보험자: ${insInsured}</span>`;
        const summaryHtml = `
            <div style="padding:6px 0; box-sizing:border-box; color:#0f172a; font-weight:600; display:flex; flex-direction:column; justify-content:center; align-items:flex-end; width:100%;">
                ${covStr}
                <div style="display:flex; justify-content:${insuredBadge ? 'space-between' : 'flex-end'}; width:100%; align-items:center;">
                    ${insuredBadge}
                    <div>${price}</div>
                </div>
                ${extraStr}
            </div>
        `;
        return `
            <td style="padding: 12px 8px; font-size: 12px; font-weight: 600; color: #475569; text-align: center; border-bottom: 1px solid #f1f5f9; line-height:1.6; background:#fff;">${c}</td>
            <td style="padding: 12px 8px; font-size: 12px; font-weight: 600; color: #475569; text-align: left; border-bottom: 1px solid #f1f5f9; line-height:1.6; max-width: 150px; white-space:normal; word-break:keep-all; background:#fff;">${p}</td>
            <td style="padding: 12px 8px; font-size: 12px; font-weight: 600; color: #475569; text-align: center; border-bottom: 1px solid #f1f5f9; line-height:1.6; background:#fff;">${pay}</td>
            <td style="padding: 12px 8px; text-align: right; border-bottom: 1px solid #f1f5f9; line-height:1.6; background:#fff;">${summaryHtml}</td>
        `;
    };

    const getCorporateGeneralTds = getPersonalGeneralTds; // TODO: Custom Corporate Fields
    const getCorporateCarTds = getPersonalCarTds; // TODO: Custom Corporate Fields

    const getInsTds = (ins) => {
        if (!ins) {
            return `
                <td style="padding: 12px 8px; font-size: 12px; font-weight: 600; color: #475569; text-align: center; border-bottom: 1px solid #f1f5f9; line-height:1.6; background:#fff;">-</td>
                <td style="padding: 12px 8px; font-size: 12px; font-weight: 600; color: #475569; text-align: left; border-bottom: 1px solid #f1f5f9; line-height:1.6; max-width: 150px; background:#fff;">-</td>
                <td style="padding: 12px 8px; font-size: 12px; font-weight: 600; color: #475569; text-align: center; border-bottom: 1px solid #f1f5f9; line-height:1.6; background:#fff;">-</td>
                <td style="padding: 12px 8px; text-align: right; border-bottom: 1px solid #f1f5f9; line-height:1.6; background:#fff;">-</td>
            `;
        }
        const profileOwner = String(client["이름"] || client["대표자명"] || client["고객명"] || "").trim();
        const isCorp = false;
        
        if (isCorp) {
            if (ins.보험종류 === '자동차보험') return getCorporateCarTds(ins, client, profileOwner);
            else return getCorporateGeneralTds(ins, client, profileOwner);
        } else {
            if (ins.보험종류 === '자동차보험') return getPersonalCarTds(ins, client, profileOwner);
            else return getPersonalGeneralTds(ins, client, profileOwner);
        }
    };

    mainRow.innerHTML = `
        <td rowspan="${rs}" style="padding: 12px 8px; border-bottom: 1px solid #f1f5f9; background:#fff;">
            <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px;">
                <span style="font-size: 11px; font-weight: 600; color: #94a3b8;">${rowId}</span>
                <button class="detail-btn" style="padding: 2px 6px; font-size: 10px; min-width: 36px; border-color:#3b82f6; color:#3b82f6; margin-top: 0; transform: scale(0.9);" onclick="renderProfileModal('${rowId}'); event.stopPropagation();">프로필</button><button class="edit-btn" style="padding: 2px 6px; font-size: 10px; min-width: 36px; border-color:#10b981; color:#10b981; margin-top: 0; transform: scale(0.9); margin-left: 2px;" onclick="openEditMode('${rowId}', 'edit'); event.stopPropagation();">수정</button>
            </div>
        </td>
        <td rowspan="${rs}" style="padding: 12px 8px; font-size: 13px; font-weight: 700; color: #1e293b; text-align: center; border-bottom: 1px solid #f1f5f9; background:#fff;">
            ${custNameVal || "-"}
        </td>
        <td rowspan="${rs}" style="padding: 12px 8px; font-size: 12px; font-weight: 600; color: #475569; text-align: center; border-bottom: 1px solid #f1f5f9; background:#fff;">${client["생일"] || client["대표자생일"] || (client["대표자 주민번호"] ? client["대표자 주민번호"].substring(0, 6) : "-")}</td>
        <td rowspan="${rs}" style="padding: 12px 8px; font-size: 12px; font-weight: 600; color: #475569; text-align: center; border-bottom: 1px solid #f1f5f9; word-break: keep-all; line-height: 1.4; background:#fff;">${client["상령일"] || client["상령월"] || client["상호명(법인명)"] || client["법인명"] || client["사업자명"] || "-"}</td>
        <td rowspan="${rs}" style="padding: 12px 8px; text-align: center; border-bottom: 1px solid #f1f5f9; background:#fff;">
            ${statusVal !== "-" ? `<span style="font-size: 11px; font-weight: 700; padding: 3px 8px; border-radius: 12px; ${statusStyle ? statusStyle : 'background:#f8fafc; color:#64748b; border: 1px solid #e2e8f0;'}">${statusVal}</span>` : "-"}
        </td>
        <td rowspan="${rs}" style="padding: 12px 8px; font-size: 12px; font-weight: 600; color: #475569; text-align: center; border-bottom: 1px solid #f1f5f9; background:#fff;">${custPhoneVal || "-"}</td>
        <td rowspan="${rs}" style="padding: 12px 8px; text-align: left; border-bottom: 1px solid #f1f5f9; background:#fff;">
            <div style="display:flex; flex-wrap:wrap; gap:4px;">${tagsHtml}</div>
        </td>
        ${getInsTds(ins0)}
        <td rowspan="${rs}" style="padding: 12px 8px; text-align: center; border-bottom: 1px solid #f1f5f9; background:#fff;">
            <div class="btn-group-horizontal">
                <button class="detail-btn detail-all-btn" onclick="toggleAcc('${rowId}','all'); event.stopPropagation();">전체보기 </button>
                <button class="detail-btn detail-info1-btn" onclick="toggleAcc('${rowId}','info1'); event.stopPropagation();">1차정보</button>
                ${isCorp ? '' : `<button class="detail-btn detail-info2-btn" onclick="toggleAcc('${rowId}','info2'); event.stopPropagation();">터치인사이트</button>`}
                <button class="detail-btn detail-ins-btn" onclick="toggleAcc('${rowId}','gaip'); event.stopPropagation();">가입내역 (${insList.length})</button>
                <button class="detail-btn detail-memo-btn" onclick="toggleAcc('${rowId}','teugi'); event.stopPropagation();">상담메모</button>
                <button class="detail-btn detail-file-btn" onclick="openDriveFolder('${rowId}', '${safeName}'); event.stopPropagation();">서류함 </button>
            </div>
        </td>
    `;
        const subRows = [];
    if (insList.length > 1) {
        for (let i = 1; i < insList.length; i++) {
            let subTr = document.createElement("tr");
            subTr.style.background = "#fff";
            subTr.innerHTML = getInsTds(insList[i]);
            subRows.push(subTr);
        }
    }

// Render insDetailCards inside accordion
let insC = "";
insList.forEach((ins, idx) => {
let payMethod = ins.결제방식 || ins.차_결제방식 || ins.paymentMethod || ins.payment || "-";
let payInfo = ins.결제정보 || ins.차_결제정보 || ins.payInfo || "";
if (!payInfo && payMethod) {
if (payMethod === "카드" && (ins.카드번호 || ins.차_카드번호)) {
payInfo = `${ins.카드번호 || ins.차_카드번호 || ""} / ${ins.유효기간 || ins.차_유효기간 || ""}`;
} else if ((payMethod === "자동이체" || payMethod === "가상계좌") && (ins.은행명 || ins.차_은행명)) {
payInfo = `${ins.은행명 || ins.차_은행명 || ""} / ${ins.계좌번호 || ins.차_계좌번호 || ""}`;
}
}

// Render alril details
let alrilHtml = "";
let alrilRows = ins.알릴의무사항 || ins.alril || [];
if (typeof alrilRows === "string") {
alrilHtml = (alrilRows || "-").split('\n').filter(line => line.trim()).map(line => `<div style="font-size:12px; margin-bottom:4px;">${line}</div>`).join('');
} else if (Array.isArray(alrilRows) && alrilRows.length > 0) {
alrilHtml = `
                 <div class="alril-table-wrapper" style="overflow-x: auto; margin-top: 10px;">
                     <table class="alril-table" style="width: 100%; border-collapse: collapse; font-size: 11px; text-align: left;">
                         <thead>
                             <tr>
                                 <th>병명</th>
                                 <th style="width: 150px;">치료기간</th>
                                 <th>치료병원</th>
                                 <th>치료내용</th>
                                 <th style="width: 50px; text-align: center;">재발</th>
                                 <th style="width: 50px; text-align: center;">완치</th>
                             </tr>
                         </thead>
                         <tbody>
                             ${alrilRows.map(row => {
                                 let checks = [];
                                 if (row.treatment) checks.push("치료");
                                 if (row.medication) checks.push("투약");
                                 if (row.admission) checks.push("입원");
                                 if (row.surgery) checks.push("수술");
                                 if (row.biopsy) checks.push("정밀");
                                 return `
                                     <tr>
                                         <td>${row.disease || "-"}</td>
                                         <td>${row.startDate || "-"} ~ ${row.endDate || "-"}</td>
                                         <td>${row.hospital || "-"}</td>
                                         <td>${checks.join(", ") || "-"}</td>
                                         <td style="text-align: center;">${row.relapse || "-"}</td>
                                         <td style="text-align: center;">${row.cured || "-"}</td>
                                     </tr>
                                 `;
                             }).join("")}
                         </tbody>
                     </table>
                 </div>
             `;
} else {
alrilHtml = `<span style="color:var(--text-muted); font-size:12px;">알릴의무사항 기록이 없습니다.</span>`;
}

insC += `
             <div class="ins-card">
                 <div class="ins-header">
                     <span> 보험 #${idx + 1}: ${ins.보험종류 === '자동차보험' ? '(자동차) ' + (ins.차_보험사명 || ins.보험사명 || "-") + ' / ' + (ins.차종 || "-") : (ins.보험사명 || ins.company || "-") + ' / ' + (ins.상품명 || ins.product || "-")}</span>
                 </div>
                 <div class="detail-grid">
                     <div class="detail-item"><strong>${ins.보험종류 === '자동차보험' ? '운전자/연령 특약' : '특약/용도'}</strong><span>${ins.보험종류 === '자동차보험' ? (ins.운전자특약 || "-") + ' / ' + (ins.연령특약 || "-") : (ins.가입내역 || ins.type || "-")} ${ins.이륜차용도 ? '<br><span style="color:#4f46e5;font-size:12px;font-weight:bold">(' + ins.이륜차용도 + ')</span>' : ''}</span></div>
                     <div class="detail-item"><strong>고객명(계약자)</strong><span>${ins.계약자 || ins.차_계약자 || client["이름"] || client["대표자명"] || client["고객명"] || "-"}</span></div>
                     <div class="detail-item"><strong>피보험자(생년월일)</strong><span>${ins.보험종류 === '자동차보험' ? (ins.차_피보험자 || "-") : (ins.피보험자 || ins.insuredName || ins.insured || "-")} ${(ins.피보험자생년월일 || ins.차_피보험자생년월일) ? '<br><small>(' + (ins.피보험자생년월일 || ins.차_피보험자생년월일) + ')</small>' : ''}</span></div>
                     <div class="detail-item"><strong>보험료(다이렉트)</strong><span>${ins.보험료 || ins.차_보험료 || ins.premium ? Number(String(ins.보험료 || ins.차_보험료 || ins.premium).replace(/,/g, '')).toLocaleString() + " 원" : "-"} ${ins.다이렉트여부 === '다이렉트' || ins.다이렉트여부 === 'on' || ins.차_다이렉트여부 === '다이렉트' || ins.차_다이렉트여부 === 'on' ? '<br><span style="color:#e11d48;font-size:11px;font-weight:bold">[다이렉트]</span>' : ''}</span></div>
                     <div class="detail-item"><strong>체결일${ins.보험종류 === '자동차보험' ? '(책임개시일)' : ''}</strong><span>${ins.보험종류 === '자동차보험' ? (ins.책임개시일 || ins.체결일 || "-") : (ins.체결일 || ins.date || "-")}</span></div>
                     <div class="detail-item"><strong>납기/만기/갱신일</strong><span>${ins.납입기간 || ins.payPeriod || "-"} / ${ins.만기일 || ins.expireDate || "-"} / ${ins.갱신일 || ins.renewalDate || "-"} ${ins.보험종류 === '자동차보험' && ins.차량번호 ? '<br><strong>차량번호:</strong> ' + ins.차량번호 : ""}</span></div>
                     <div class="detail-item"><strong>결제정보</strong><span>${payMethod}${payInfo && payInfo !== "-" ? "<br><span style='font-size:11px;color:#64748b;font-weight:normal;'>" + payInfo + "</span>" : ""}</span></div>
                     <div class="detail-item" style="grid-column: 1 / -1; display:${ins.보험종류 === '자동차보험' ? 'none' : 'block'};">
                         <strong> 알릴의무사항 상세</strong>
                         <div class="text-content-box" style="background:transparent; border:none; padding:0; margin-top:8px;">${alrilHtml}</div>
                     </div>
                 </div>
             </div>
         `;
});

const accordionRow = document.createElement("tr");
accordionRow.className = "accordion-row";
accordionRow.id = `detail-row-${rowId}`;
accordionRow.className = 'accordion-row';
accordionRow.style.display = "none";



let info1Html = "";
let info2Html = "";

if (isCorp) {
info1Html = `
             <div class="detail-grid">
                 <div class="detail-item"><strong>사업자번호 / 설립일</strong><span>${client["사업자번호"] || "-"} / ${client["설립일"] || "-"}</span></div>
                 <div class="detail-item"><strong>법인번호 / 법인명</strong><span>${client["법인번호"] || "-"} / ${client["법인명"] || "-"}</span></div>
                 <div class="detail-item"><strong>대표업종 / 상태</strong><span>${client["대표업종"] || client["대표업태"] || "-"} / ${client["상태"] || "-"}</span></div>
                 <div class="detail-item"><strong>대표자명 / 주민번호</strong><span>${client["대표자명"] || "-"} / ${client["대표자주민번호"] ? renderJuminInteractive(client["대표자주민번호"], 'corp-' + rowId) : "-"}</span></div>
                 <div class="detail-item" style="grid-column: 1 / -1;"><strong>사업장주소(대표주소)</strong><span>${client["사업장주소"] || client["대표주소"] || client["주소"] || "-"}</span></div>
                 <div class="detail-item"><strong>폰번호 / 회사전화번호</strong><span>${formatPhone(client["대표자폰번호"] || client["대표자핸드폰"] || client["대표핸드폰"]) || "-"} / ${formatPhone(client["사업자전화번호"] || client["사업장전화번호"] || client["회사전화번호"]) || "-"}</span></div>
                 <div class="detail-item" style="grid-column: 1 / -1;"><strong>터치인사이트</strong><span><div style="display:flex; flex-wrap:wrap; gap:4px; margin-top:2px;">${tagsHtml || "-"}</div></span></div>
             </div>
         `;
info2Html = ``;
} else {
info1Html = `
             <div class="detail-grid">
                 <div class="detail-item"><strong>폰번호 / 상태</strong><span>${formatPhone(client["폰번호"] || "")} / ${client["상태"] || "-"}</span></div>
                 <div class="detail-item"><strong>나이/성별/직업(상세)</strong><span>${client["나이"] ? client["나이"] + "세" : "-"} / ${client["성별"] || "-"} / ${client["직업"] || client["업태"] || "-"} (${client["상세업무"] || "-"})</span></div>
                 <div class="detail-item"><strong>주민번호</strong><span>${renderJuminInteractive(client["주민번호"] || client["사업자번호"], 'row-' + rowId)}</span></div>
                 <div class="detail-item"><strong>생일 / 상령일</strong><span>${client["생일"] || "-"} / ${client["상령일"] || "-"}</span></div>
                 <div class="detail-item" style="grid-column: 1 / -1;"><strong>상세 주소</strong><span>${client["주소"] || client["대표주소"] || "-"}</span></div>
             </div>
         `;
info2Html = `
             <div class="detail-grid">
                 <div class="detail-item"><strong>가족사항</strong><span>${client["가족사항"] || "-"}</span></div>
                 <div class="detail-item"><strong>반려동물(종/이름/코드)</strong><span>${client["반려동물"] || "-"} / ${client["동물이름"] || "-"} / ${client["코드"] || "-"}</span></div>
                 <div class="detail-item"><strong>운전여부 / 차량용도</strong><span>${client["운전여부"] || "-"} / ${client["차량용도"] || client["차종류"] || "-"}</span></div>
                 <div class="detail-item" style="grid-column: 1 / -1;"><strong>터치인사이트</strong><span><div style="display:flex; flex-wrap:wrap; gap:4px; margin-top:2px;">${tagsHtml || "-"}</div></span></div>
             </div>
         `;
}

accordionRow.innerHTML = `
         <td colspan="20">
             <div class="accordion-content">
                 <!-- 고객 전체 정보 Pane -->
                 <div id="cont-${rowId}-all" class="acc-pane" style="display:none;">
                     <div class="ins-card-header" style="margin-bottom:15px; padding-bottom:10px; display:flex; justify-content:space-between; align-items:center; border-bottom: 1px solid var(--border);">
                         <h5>고객 전체 정보</h5>
                         <div style="display:flex; gap:10px;">
                             <button class="detail-btn" style="background:#10b981; color:white; border:none; font-weight:800; padding:6px 12px; margin:0;" onclick="printCustomerReport('${rowId}')">PDF 다운로드</button>
                         </div>
                     </div>
                     
                     <div style="display: flex; flex-direction: column; gap: 20px;">
                         <div><h6 style="margin: 0 0 8px 0; color: var(--primary); font-size: 14px; font-weight: 800;"> 1차 기본 정보</h6>${info1Html}</div>${!isCorp ? `<div><h6 style="margin: 0 0 8px 0; color: var(--primary); font-size: 14px; font-weight: 800;"> 터치인사이트</h6>${info2Html}</div>` : ""}
                         
                         <div>
                             <h6 style="margin: 0 0 8px 0; color: var(--primary); font-size: 14px; font-weight: 800;"> 보험 가입내역</h6>
                             ${insC ? insC : `<span style="color:var(--text-muted); font-size:12px;">가입내역이 비어 있습니다.</span>`}
                         </div>
                         
                         <div>
                             <h6 style="margin: 0 0 8px 0; color: var(--primary); font-size: 14px; font-weight: 800;"> 상담 메모 요약</h6>
                             <div class="text-content-box" style="font-size: 14px; line-height: 1.6; white-space: pre-wrap; padding: 15px; background: #f8fafc; border-radius: 8px; border: 1px solid #dde2e8;">${client["특이사항"] ? client["특이사항"] : "<span style='color:var(--text-muted);'>상담 기록이 비어 있습니다.</span>"}</div>
                         </div>
                     </div>
                 </div>
                 
                 <!-- 고객 1차 정보 Pane -->
                 <div id="cont-${rowId}-info1" class="acc-pane" style="display:none;">
                     <div class="ins-card-header" style="margin-bottom:10px; padding-bottom:10px; display:flex; justify-content:flex-start; align-items:center; gap:10px;">
                         <h5>고객 1차 정보</h5>
                         <div style="display:flex; gap:6px;">
                             <button class="detail-btn" style="background:#f1f5f9; color:var(--primary); border:1px solid #dde2e8; font-weight:800; padding:4px 10px; margin:0; display:inline-flex; align-items:center; gap:4px;" onclick="openCopyCustomerMenu(event, this, '${safeName}', '${client["주민번호"] || client["사업자번호"] || "-"}', '${safePhone}', '${safeAddr}', '${safeJob}')">전달용 복사 <i class="fa-solid fa-chevron-down" style="font-size:10px; opacity:0.7;"></i></button>
                         </div>
                     </div>
                     ${info1Html}
                 </div>
                 
                 <!-- 고객 2차 정보 Pane -->
                 ${isCorp ? "" : `
                 <div id="cont-${rowId}-info2" class="acc-pane" style="display:none;">
                     <div class="ins-card-header" style="margin-bottom:10px; padding-bottom:10px;">
                         <h5>터치인사이트</h5>
                     </div>
                     ${info2Html}
                 </div>
                 `}
                 
                 <!-- 가입내역 Pane -->
                 <div id="cont-${rowId}-gaip" class="acc-pane" style="display:none;">
                     <div class="ins-card-header" style="margin-bottom:10px; padding-bottom:10px;">
                         <h5>보험 가입내역</h5>
                     </div>
                     ${insC ? insC : `<span style="color:var(--text-muted); font-size:12px;">가입내역이 비어 있습니다.</span>`}
                 </div>
                 
                 <!-- 상담메모 Pane -->
                 <div id="cont-${rowId}-teugi" class="acc-pane" style="display:none;">
                     <div class="ins-card-header" style="margin-bottom:10px; padding-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                         <h5>상담 메모 요약</h5>
                         <button type="button" class="del-ins-btn" style="background:#fee2e2; color:#e11d48; border:1px solid #fecdd3; padding:6px 12px; border-radius:6px; font-weight:800; cursor:pointer;" onclick="deleteCustomerMemo('${rowId}')">메모 삭제</button>
                     </div>
                     <div class="text-content-box" style="font-size: 14px; line-height: 1.6; white-space: pre-wrap; padding: 15px; background: #f8fafc; border-radius: 8px; border: 1px solid #dde2e8;">${client["특이사항"] ? client["특이사항"] : "<span style='color:var(--text-muted);'>상담 기록이 비어 있습니다.</span>"}</div>
                 </div>
             </div>
         </td>
     `;
body.appendChild(mainRow);
    if (typeof subRows !== 'undefined') subRows.forEach(r => body.appendChild(r));
    body.appendChild(accordionRow);
});

} else {
const displayedRoots = new Set();
filtered.forEach((filteredClient, index) => {
    const idStr = String(filteredClient["고객번호"] || filteredClient["사업자번호"] || "").trim();
    if (!idStr) return;
    const isFamilySub = /-\d+(?:-\d+)*$/.test(idStr);
    const rootId = isFamilySub ? idStr.replace(/(-\d+)+$/, '') : idStr;
    if (displayedRoots.has(rootId)) return;
        displayedRoots.add(rootId);
    
        const familyBarColors = ["#3b82f6", "#10b981", "#8b5cf6", "#f59e0b", "#ec4899", "#14b8a6", "#64748b"];
    const familyBarColor = familyBarColors[(displayedRoots.size - 1) % familyBarColors.length];
    const familyBgColor = "#fff"; // Revert background to white
    
    const escRoot = rootId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const famSubRegex = new RegExp('^' + escRoot + '-\\d+(?:-\\d+)*$');
    const household = globalCustomerData.filter(c => {
        const cid = String(c["고객번호"] || c["사업자번호"] || "").trim();
        return cid === rootId || famSubRegex.test(cid);
    });
    
    household.sort((a,b) => {
        const aId = String(a["고객번호"]||a["사업자번호"]||"").trim();
        const bId = String(b["고객번호"]||b["사업자번호"]||"").trim();
        if (aId === rootId) return -1;
        if (bId === rootId) return 1;
        return aId.localeCompare(bId);
    });
    
    const rootClient = household[0];
    const rowId = rootClient["고객번호"] || rootClient["사업자번호"];
    const isCorp = window.targetSheetName === 'corporatecrm' || !!rootClient["법인명"] || !!rootClient["사업자번호"];
    
    let totalFamilyRows = 0;
        const membersData = [];
    
    household.forEach(member => {
        let insList = getGlobalInsuranceList(member, true);
        membersData.push({
            member: member,
            mId: String(member["고객번호"] || member["사업자번호"] || "-").trim(),
            mName: String(member["이름"] || member["고객명"] || member["대표자명"] || "-").trim(),
            isRoot: String(member["고객번호"] || member["사업자번호"] || "").indexOf('-') === -1,
            insList: insList
        });
    });
    
    // Collect all insurances and group by insuredName
    let allInsurances = [];
      const rootNameGlobal = membersData.find(m => m.isRoot)?.mName || "본인";
      membersData.forEach(mData => {
          mData.insList.forEach(ins => {
              let isAuto = ins.구분 === '자동차';
              let insInsured = String(ins.피보험자 || ins.차_피보험자 || ins.insuredName || ins.insured || "-").trim();
              if (insInsured === "본인" || insInsured === "-" || insInsured === "" || insInsured.includes("본인") || insInsured.includes("미정")) insInsured = mData.mName;
              let insContractor = String(ins.계약자 || ins.차_계약자 || "-").trim();
              if (insContractor === "본인" || insContractor === "-" || insContractor === "" || insContractor.includes("본인") || insContractor.includes("미정")) insContractor = mData.mName;
              allInsurances.push({
                  ins: ins,
                  insuredName: insInsured,
                  contractor: insContractor,
                comp: isAuto ? ((ins.보험사 || ins.차_보험사 || "-") + (ins.다이렉트여부 === '다이렉트' ? ' (다이렉트)' : '')) : (ins.보험사 || ins.company || "-"),
                prod: isAuto ? (`차량: ` + (ins.차량명 || "-") + (ins.차량번호 ? ` (${ins.차량번호})` : "")) : (ins.상품명 || ins.product || "-"),
                price: ins.보험료 || ins.premium || "-",
                isAuto: isAuto
            });
        });
    });
    
    // Deduplicate allInsurances
    const uniqueIns = new Map();
    allInsurances.forEach(item => {
        const key = JSON.stringify(item.ins);
        if (!uniqueIns.has(key)) uniqueIns.set(key, item);
    });
    allInsurances = Array.from(uniqueIns.values());

      /* Removed mergedInsHtml generation here */

    const rootMId = membersData[0].mId;
      const generatedRows = [];
    membersData.forEach((mData, mIndex) => {
        const { member, mId, mName, isRoot } = mData;
        mData.rootMId = rootMId;
        
        let isLastRowOfFamily = (mIndex === membersData.length - 1);
                let rowBorderBottom = isLastRowOfFamily ? "1px solid #cbd5e1 !important" : "1px solid #f8fafc !important";
        let rowBorderTop = "none !important";
        let rowBorderLeft = "none !important";
        
        const birth = member["생일"] || member["대표자생일"] || (member["대표자 주민번호"] ? member["대표자 주민번호"].substring(0, 6) : "-");
        const sang = member["상령일"] || member["상령월"] || member["상호명(법인명)"] || member["법인명"] || member["업체명"] || "-";
        const phone = formatPhone(member["폰번호"] || member["대표자폰번호"] || member["대표자핸드폰"] || member["전화번호"] || "-");
        
        const statusVal = member["상태"] || (isRoot ? "-" : "");
        let statusHtml = "";
        if (statusVal) {
            let bg = "#f1f5f9", text = "#475569", border = "#e2e8f0";
            if (statusVal.includes('체결')) {
                bg = "#fee2e2"; text = "#b91c1c"; border = "#fecaca"; // 체결 (Light Red)
            } else if (statusVal.includes('관심')) {
                bg = "#dcfce7"; text = "#15803d"; border = "#bbf7d0"; // 관심 (Light Green)
            }
            statusHtml = `<span style="font-size:11.5px; font-weight:800; color:${text}; background:${bg}; border:1px solid ${border}; padding:3px 10px; border-radius:6px; box-shadow:0 1px 2px rgba(0,0,0,0.05);">${statusVal}</span>`;
        }
        
        let tagsHtml = "";
        let insightsArray = [];
        if (Array.isArray(member["터치인사이트"])) {
            insightsArray = member["터치인사이트"];
        } else if (typeof member["터치인사이트"] === 'string') {
            const rawInsight = member["터치인사이트"].trim();
            if (rawInsight !== "") {
                if (rawInsight.startsWith("[") && rawInsight.endsWith("]")) {
                    try {
                        insightsArray = JSON.parse(rawInsight);
                    } catch (e) {
                        insightsArray = rawInsight.split(',').map(s => s.trim()).filter(s => s);
                    }
                } else {
                    insightsArray = rawInsight.split(',').map(s => s.trim()).filter(s => s);
                }
            }
        }
        if (insightsArray.length > 0) {
            tagsHtml = insightsArray.map(tag => {
                let cleanTag = tag;
                if (tag.startsWith("ins:")) cleanTag = tag.substring(4);
                
                if (tag.startsWith("health:")) {
                    cleanTag = tag.substring(7);
                    return `<span class="insight-tag" style="background:#f0fdf4; color:#16a34a; border:1px solid #bbf7d0; font-size:11px; font-weight:700; padding:3px 8px; border-radius:6px; margin:2px; display:inline-block; box-shadow:0 1px 1px rgba(0,0,0,0.05);">#${cleanTag}</span>`;
                } else {
                    return `<span class="insight-tag" style="background:#e0f2fe; color:#0284c7; border:1px solid #bae6fd; font-size:11px; font-weight:700; padding:3px 8px; border-radius:6px; margin:2px; display:inline-block; box-shadow:0 1px 1px rgba(0,0,0,0.05);">#${cleanTag}</span>`;
                }
            }).join('');
        }
        
        const nameColor = isRoot ? "#1e293b" : "#475569";
        // Build Relationship String
        let relStr = "";
        if (isRoot) {
            let relArr = membersData.map(m => {
                if (m.isRoot) return m.mName;
                let relText = m.member["관계"] || "가족";
                return `${m.mName}(${relText})`;
            });
            relStr = `<span style="font-size:12px; font-weight:700; color:#64748b; margin-left:8px;">[${relArr.join(` · `)}]</span>`;
        } else {
            let rootM = membersData.find(m => m.isRoot);
            if (rootM) {
                let relText = member["관계"] || "가족";
                relStr = `<span style="font-size:12px; font-weight:700; color:#64748b; margin-left:8px;">[${rootM.mName}님의 ${relText}]</span>`;
            }
        }
        let idBadgeHtml = `<div style="display:flex; align-items:center;"><span style="font-size:10.5px; font-weight:800; color:white; background:#3b82f6; padding:4px 8px; border-radius:4px; box-shadow:0 1px 2px rgba(0,0,0,0.1); display:flex; align-items:center; justify-content:center; text-align:center; min-width: 50px;"><i class="fa fa-id-card-o" style="margin-right:4px;"></i>${mId}</span>${relStr}</div>`;
        
        const tr = document.createElement("tr");
        tr.className = isRoot ? "main-row" : "sub-row";
        tr.id = `row-${mId}`;
        tr.setAttribute("data-id", mId);
      tr.setAttribute("data-root-id", rootMId);
        tr.style.background = "#f0f9ff";
        tr.style.transition = "background 0.2s";
        // Row click removed by user request
        
        const safeName = String(mName || "-").replace(/'/g, "\\\\'");
        const safeJumin = String(formatJumin(member["주민번호"] || member["사업자번호"]) || "-").replace(/'/g, "\\\\'");
        const safePhone = String(phone || "-").replace(/'/g, "\\\\'");
        const safeAddr = String(member["주소"] || member["대표주소"] || "-").replace(/'/g, "\\\\'");
        const safeJob = String(member["직업"] || member["업태"] || "-").replace(/'/g, "\\\\'");

        let trHtml = `
            <td style="background:#ffffff !important; padding: 10px 12px !important; border-bottom: ${rowBorder}; text-align: center; vertical-align: middle;">${member['고객번호'] || '-'}</td>
            <td style="background:#ffffff !important; padding: 10px 12px !important; border-bottom: ${rowBorder}; vertical-align: middle;">${safeName}</td>
            <td style="background:#ffffff !important; padding: 10px 12px !important; border-bottom: ${rowBorder}; text-align: center; vertical-align: middle;"><span class="status-badge status-${(member['상태'] || '').includes('체결') ? 'active' : 'pending'}">${member['상태'] || '-'}</span></td>
            <td style="background:#ffffff !important; padding: 10px 12px !important; border-bottom: ${rowBorder}; vertical-align: middle;">${safeJumin}</td>
            <td style="background:#ffffff !important; padding: 10px 12px !important; border-bottom: ${rowBorder}; text-align: center; vertical-align: middle;">${member['나이'] || '-'}</td>
            <td style="background:#ffffff !important; padding: 10px 12px !important; border-bottom: ${rowBorder}; text-align: center; vertical-align: middle;">${member['성별'] || '-'}</td>
            <td style="background:#ffffff !important; padding: 10px 12px !important; border-bottom: ${rowBorder}; text-align: center; vertical-align: middle;">${safePhone}</td>
            <td style="background:#ffffff !important; padding: 10px 12px !important; border-bottom: ${rowBorder}; vertical-align: middle;">${safeJob}</td>
            <td style="background:#ffffff !important; padding: 10px 12px !important; border-bottom: ${rowBorder}; vertical-align: middle;">${member['상세업무'] || '-'}</td>
            <td style="background:#ffffff !important; padding: 10px 12px !important; border-bottom: ${rowBorder}; vertical-align: middle;">${safeAddr}</td>
            <td style="background:#ffffff !important; padding: 10px 12px !important; border-bottom: ${rowBorder}; text-align: center; vertical-align: middle;">
                <button class="action-btn btn-view" onclick="openProfile('${mId}')" style="padding: 6px 12px; font-size:13px;">상세보기</button>
            </td>
        `;
        tr.innerHTML = trHtml;
        generatedRows.push(tr);
          generatedRows.push(window.buildFullAccRow(mData));
    });

    
    
      
      generatedRows.forEach(r => body.appendChild(r));
        const spacerRow = document.createElement("tr");
      spacerRow.innerHTML = `<td colspan="3" style="padding:0; border:none; background:#fff;"><div style="width:100%; height:4px; background:#e2e8f0;"></div></td>`;
      body.appendChild(spacerRow);
});

}
}
function toggleAccordion(custId) {
const detailRow = document.getElementById(`detail-row-${custId}`);
const mainRow = document.getElementById(`row-${custId}`);
const detailBtn = mainRow.querySelector(".detail-btn");
if (detailRow.style.display === "table-row") {
detailRow.style.display = "none";
detailBtn.classList.remove("active");
} else {
detailRow.style.display = "table-row";
detailBtn.classList.add("active");
}
}
function filterCrmTable() {
activeFilters.search = document.getElementById("crmSearchInput").value;
renderTable();
}
window.handleInsCategoryChange = function() {
const cat = document.getElementById("insCategorySelect").value;
const compSelect = document.getElementById("insCompanySelect");
if (!compSelect) return;
compSelect.innerHTML = '<option value="">회사명</option>';
if (cat === "life") {
const lifeComps = ["한화생명","교보생명","농협생명","메트라이프","KDB생명","DB생명","흥국생명","동양생명","미래에셋생명","라이나생명","푸폰현대생명","신한라이프","ABL생명","IM라이프","KB라이프","IBK연금보험","처브라이프","카디프생명","하나생명","AIA생명"];
lifeComps.forEach(c => compSelect.innerHTML += `<option value="${c}">${c}</option>`);
} else if (cat === "nonlife") {
const nonlifeComps = ["삼성화재","메리츠화재","DB손해보험","KB손해보험","현대해상","한화손해보험","롯데손해보험","흥국화재","하나손해보험","NH농협손해보험","라이나손보","AIG손보","MG손해보험"];
nonlifeComps.forEach(c => compSelect.innerHTML += `<option value="${c}">${c}</option>`);
}
filterCrmTable();
};
window.handleInsCompanyChange = function() {
filterCrmTable();
};
function applyQuickFilter(filterType, element) {
const isActive = element.classList.contains("active");
document.querySelectorAll("button[id^='btn-']").forEach(btn => {
btn.classList.remove("active");


});
if (isActive) {
activeFilters.quick = null;
} else {
activeFilters.quick = filterType;
element.classList.add("active");


}
renderTable();
}
window.filterBirthdayThisMonth = function(btn) { applyQuickFilter('birth', btn); };
window.filterAgeUpNextMonth = function(btn) { applyQuickFilter('sang', btn); };
function updateQuickFilterCounts() {
if (!Array.isArray(globalCustomerData)) return;

const now = new Date();
const currentMonth = String(now.getMonth() + 1).padStart(2, "0");

let countInterest = 0;
let countContract = 0;
let countBirth = 0;
let countSang = 0;
let countCard = 0;
let countTransfer = 0;

globalCustomerData.forEach(client => {
if (client["상태"] === "관심" || client["고객상태"] === "관심") countInterest++;
if (client["상태"] === "체결" || client["고객상태"] === "체결") countContract++;
if (client["생일"] && String(client["생일"]).startsWith(currentMonth)) countBirth++;
if (client["상령일"] && String(client["상령일"]).startsWith(currentMonth)) countSang++;
if (client["결제방식"] === "카드") countCard++;
if (client["결제방식"] === "자동이체") countTransfer++;
});

const elAll = document.getElementById("qf-count-all");
if (elAll) elAll.innerText = globalCustomerData.length;

const elInterest = document.getElementById("qf-count-interest");
const elContract = document.getElementById("qf-count-contract");
const elBirth = document.getElementById("qf-count-birth");
const elSang = document.getElementById("qf-count-sang");
const elCard = document.getElementById("qf-count-card");
const elTransfer = document.getElementById("qf-count-transfer");

if (elInterest) elInterest.innerText = countInterest;
if (elContract) elContract.innerText = countContract;
if (elBirth) elBirth.innerText = countBirth;
if (elSang) elSang.innerText = countSang;
if (elCard) elCard.innerText = countCard;
if (elTransfer) elTransfer.innerText = countTransfer;
}
function populateYearFilter() {
const yEl = document.getElementById("yearSearchFilter");
if (!yEl) return;
const currentYear = new Date().getFullYear();
for (let y = currentYear + 1; y >= 2020; y--) {
const opt = document.createElement("option");
opt.value = y;
opt.textContent = y + "년";
yEl.appendChild(opt);
}
}
document.addEventListener("DOMContentLoaded", () => {
populateYearFilter();
});

function filterByMonth() {
const yVal = document.getElementById("yearSearchFilter").value;
const mEl = document.getElementById("monthSearchFilter");

if (!yVal) {
mEl.value = "";
mEl.disabled = true;
mEl.style.opacity = "0.6";
mEl.style.cursor = "not-allowed";
activeFilters.month = "";
} else {
mEl.disabled = false;
mEl.style.opacity = "1";
mEl.style.cursor = "pointer";
const mVal = mEl.value;
if (mVal) {
activeFilters.month = `${yVal}-${mVal}`;
} else {
activeFilters.month = `${yVal}-`;
}
}
renderTable();
}
function initYearFilterOptions() {
const yearSelect = document.getElementById("yearSearchFilter");
if (!yearSelect) return;

const currentYear = new Date().getFullYear();
const yearsSet = new Set();

// Scan all years from globalCustomerData
if (Array.isArray(globalCustomerData)) {
globalCustomerData.forEach(client => {
const dateVal = client["체결일"];
if (dateVal && typeof dateVal === "string") {
const match = dateVal.match(/^(\d{4})/);
if (match) {
const year = parseInt(match[1], 10);
// Only include if it is less than or equal to currentYear
if (year <= currentYear) {
yearsSet.add(year);
}
}
}
});
}

// Add default range: current year down to current year - 20
for (let y = currentYear; y >= currentYear - 20; y--) {
yearsSet.add(y);
}

const sortedYears = Array.from(yearsSet).sort((a, b) => b - a);
const prevSelected = yearSelect.value;

yearSelect.innerHTML = '<option value="">년도선택</option>';
sortedYears.forEach(year => {
const option = document.createElement("option");
option.value = String(year);
option.textContent = `${year}년`;
yearSelect.appendChild(option);
});

if (prevSelected && sortedYears.includes(parseInt(prevSelected, 10))) {
yearSelect.value = prevSelected;
} else {
yearSelect.value = "";
const mEl = document.getElementById("monthSearchFilter");
if (mEl) {
mEl.value = "";
mEl.disabled = true;
mEl.style.opacity = "0.6";
mEl.style.cursor = "not-allowed";
}
}
}
function resetMonthFilter() {
const yEl = document.getElementById("yearSearchFilter");
const mEl = document.getElementById("monthSearchFilter");
if (yEl) yEl.value = "";
if (mEl) {
mEl.value = "";
mEl.disabled = true;
mEl.style.opacity = "0.6";
mEl.style.cursor = "not-allowed";
}
activeFilters.month = "";
renderTable();
}
// ==========================================
// 7. 등록 및 수정 모달 및 멀티스텝 핸들러
function removeDynamicSaveButtons() {
    document.querySelectorAll('.dynamic-edit-save-btn').forEach(el => el.remove());
}
function injectDynamicSaveButtons() {
    // Disabled: We already have a static save/cancel button at the bottom of the form in crm_test.html
    // This prevents having 2 duplicate save buttons and fixes the scroll clipping issue.
}
function openRegModal(mode, specificId) {
      const modal = document.getElementById("regModal");
      const form = document.getElementById("crmRegForm");
    const wiz = document.getElementById("regSetupWizard"); if(wiz) wiz.style.display = "none";
    if(form) form.style.display = "flex";
    const mw = document.querySelector(".sian-main-wrapper"); if(mw) mw.style.display = "flex";
      const wizard = document.getElementById("regSetupWizard");
      if(!modal) return;
      
      // 시안 8-5 통합 폼을 위한 초기화
      form.reset();
      
      const modalHeader = document.getElementById("regModalHeader");
      const modalTitle = document.getElementById("regModalTitle");
      if (mode === 'new') {
    let maxId = 0;
    globalCustomerData.forEach(c => {
        let idVal = c["고객번호"] || c["사업자번호"];
        if(idVal) {
            let numStr = String(idVal).split('-')[0].replace(/\D/g, '');
            if(numStr) {
                let n = parseInt(numStr, 10);
                if(n > maxId) maxId = n;
            }
        }
    });
    setTimeout(() => {
        const idInput = document.getElementById("base-cust-id");
        if(idInput) {
            idInput.value = String(maxId + 1);
            idInput.readOnly = true;
        }
        const familyBtn = document.getElementById("familyToggleBtn");
        if(familyBtn) { familyBtn.style.display = "none"; }
        const delBtn = document.getElementById("deleteCrmBtn");
        if(delBtn) delBtn.style.display = "none";
    }, 100);
          if (modalTitle) modalTitle.innerHTML = '<i class="fa-solid fa-user-plus" style="color:#2563eb;"></i> 신규 고객 등록';
          if (modalHeader) {
              modalHeader.style.background = '#eff6ff';
              modalHeader.style.borderBottom = '1px solid #bfdbfe';
          }
      } else {
          if (modalTitle) modalTitle.innerHTML = '<i class="fa-solid fa-pen-to-square" style="color:#64748b;"></i> 고객 정보 조회/수정';
          if (modalHeader) {
              modalHeader.style.background = '#ffffff';
              modalHeader.style.borderBottom = '1px solid #e2e8f0';
          }
      }
      
      

    
    const insArea = document.getElementById("insurance-area");
    if (insArea) insArea.innerHTML = "";
    window.insCount = 0;
    window.currentInsights = [];
    window.familyState = null;
    document.querySelectorAll('.insight-btn').forEach(b => b.classList.remove('active'));
    const tiHidden = document.getElementById('touch-insights-hidden');
    if(tiHidden) tiHidden.value = '';
    
    // 알릴의무 초기화
    const setVal = (name, val) => {
        const el = form.querySelector("[name='" + name + "']");
        if (el) el.value = val;
    };
    setVal('alril_3m', '아니오'); setVal('alril_3m_detail', '');
    setVal('alril_1y', '아니오'); setVal('alril_1y_detail', '');
    setVal('alril_5y', '아니오'); setVal('alril_5y_detail', '');
    setVal('alril_disease', '아니오'); setVal('alril_disease_detail', '');

    if (mode === 'family') {
        openCustomPrompt("family", "고객가족 등록", "가족으로 묶을 기준 고객의 고유번호를 입력해주세요.");
        return;
    } else if (mode === 'edit') {
        if(specificId) {
            openEditMode(specificId, 'detail');
        } else {
            openCustomPrompt("edit", "고객정보 조회/수정", "조회/수정할 고객의 고유번호를 입력해주세요.");
        }
        return;
    } else if (mode === 'delete') {
        openCustomPrompt("delete", "고객정보 삭제", "삭제할 고객의 고유번호를 입력해주세요.");
        return;
    }
    
    // 신규 모드
    window.currentFormMode = 'new';
      if (typeof removeDynamicSaveButtons === 'function') removeDynamicSaveButtons();
      document.body.classList.add('mode-new');
    window.isEditMode = false;
    window.activeFamilyId = null;
    if (typeof window.restorePetRows === 'function') window.restorePetRows(null);
    
    let nextId = 1;
    if (globalCustomerData && globalCustomerData.length > 0) {
        const ids = globalCustomerData.map(c => { 
            const rawVal = c["고객번호"] || c["번호"] || c["연번"] || c["고유번호"] || c["고객 번호"] || c["ID"] || c["No"] || c["id"] || ""; const val = String(rawVal).split('-')[0].replace(/[^0-9]/g, ""); 
            return parseInt(val); 
        }).filter(id => !isNaN(id));
        if (ids.length > 0) nextId = Math.max(...ids) + 1;
    }
    const baseCustIdEl = document.getElementById("base-cust-id");
    if (baseCustIdEl) {
        baseCustIdEl.value = nextId;
        baseCustIdEl.readOnly = true;
        baseCustIdEl.style.backgroundColor = "#e2e8f0";
        baseCustIdEl.style.cursor = "not-allowed";
        baseCustIdEl.title = "신규 등록 시 고객번호는 자동으로 순차 배정됩니다.";
    }
    
          if (typeof addInsuranceFields === 'function') {
          addInsuranceFields(null);
      }
      
      // 강제로 1번 탭(기본 인적사항) 선택
      if (typeof window.switchCategoryTab === 'function') window.switchCategoryTab(1);
      
      // 가족 탭 초기화 및 재렌더링
      if (typeof initFamilyTabs === 'function') {
          initFamilyTabs(nextId, '신규 고객');
      }
      if (typeof window.renderActionButtons === 'function') {
          window.renderActionButtons();
      }
              if (typeof window.toggleReadonlyState === 'function') {
            window.toggleReadonlyState();
        }
        
        if (mode === 'new' && wizard && form) {
            const modalContent = document.querySelector("#regModal .modal-content");
            if (modalContent) {
                modalContent.style.height = "auto";
                modalContent.style.maxHeight = "94vh";
                modalContent.style.margin = "0 auto";
            }
            wizard.style.display = 'flex';
            wizard.style.justifyContent = 'flex-start';
            wizard.style.paddingTop = '10px';
            wizard.style.minHeight = 'auto';
            form.style.display = 'none';
            const mw = document.querySelector('.sian-main-wrapper'); if(mw) mw.style.display = 'none';
            if (typeof window.setWizardMode === 'function') {
                window.setWizardMode('single');
                document.getElementById('wizard-main-name').value = '';
                document.getElementById('wizard-family-list').innerHTML = `
                    <div class="wizard-row" style="display: flex; gap: 10px; align-items: center; margin-bottom: 12px;" id="wrow-1">
                        <select class="w-rel" onchange="handleWizardRelChange(this)" style="padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 14px; flex: 0.5; outline: none;">
                            <option value="">관계 선택</option>
                            <option value="배우자">배우자</option>
                            <option value="자녀">자녀</option>
                            <option value="부모">부모 (부/모)</option>
                            <option value="조부모">조부모 (조부/조모)</option>
                            <option value="형제/자매">형제/자매</option>
                            <option value="손자녀">손자녀 (손자/손녀)</option>
                            <option value="며느리/사위">며느리/사위</option>
                            <option value="친척">친척</option>
                            <option value="직원">직원</option>
                            <option value="기타">기타 (직접입력)</option>
                        </select>
                        <input type="text" class="w-rel-custom" placeholder="직접입력" style="display:none; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 14px; flex: 0.5; outline: none;">
                        <input type="text" class="w-name" placeholder="성함 입력" style="padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 14px; flex: 1; outline: none;">
                        <button type="button" onclick="document.getElementById('wrow-1').remove()" style="background: transparent; color: #ef4444; border: 1px solid #ef4444; padding: 9px 12px; border-radius: 6px; font-size: 13px; cursor: pointer; font-weight: bold;"><i class="fa-solid fa-minus"></i> 삭제</button>
                    </div>
                `;
                window.wizardRowCount = 1;
            }
        } else if (wizard && form) {
            const modalContent = document.querySelector("#regModal .modal-content");
            if (modalContent) {
                modalContent.style.height = "94vh";
                modalContent.style.margin = "0 auto";
            }
            wizard.style.display = 'none';
            form.style.display = 'flex';
        }
        
        modal.style.display = 'flex'; setTimeout(() => modal.classList.add('active'), 10);
  
  }
  function checkPendingFamilyRegistration() {
    if (window.pendingFamilyQueues && window.pendingFamilyQueues.length > 0) {
        const task = window.pendingFamilyQueues.shift();
        const baseId = task.baseId;
        setTimeout(() => {
            showCustomAlertCallback("[" + (task.insData['피보험자'] || task.insData['차_피보험자'] || '가족') + "]님을 관리고객(가족)으로 등록 진행하겠습니다.", () => {
                loadCustomerForFamily(task);
            });
        }, 500);
    }
}

function loadCustomerForFamily(task) {
    const baseIdInput = (typeof task === "object") ? task.baseId : task;
    const targetRows = globalCustomerData.filter(item => {
        const id = (item['고객번호'] || '').toString().trim();
        return id === baseIdInput || id.startsWith(baseIdInput + '-');
    });
    if (targetRows.length === 0) {
        showCustomAlert(" 오류", "입력하신 번호에 해당하는 기준 고객 정보가 없습니다.");
        return;
    }

    let maxSub = Math.max(0, ...targetRows
        .filter(r => (r['고객번호']||'').toString().startsWith(baseIdInput + '-'))
        .map(r => parseInt((r['고객번호']||'').toString().substring(baseIdInput.length + 1).split('-')[0], 10) || 0)
    );

    isEditMode = false; window.isEditMode = false;
    editTargetId = null;
    
    const modal = document.getElementById("regModal");
    const form = document.getElementById("crmRegForm");
    const wiz = document.getElementById("regSetupWizard"); if(wiz) wiz.style.display = "none";
    if(form) form.style.display = "flex";
    const mw = document.querySelector(".sian-main-wrapper"); if(mw) mw.style.display = "flex";
    form.reset();
    
    document.getElementById("base-cust-id").value = baseIdInput + "-" + (maxSub + 1);
    
    const baseRow = targetRows[0];
    
    const fieldsToCopy = ['주소', '상세주소', '직업', '가족사항', '반려동물', '동물이름'];
    fieldsToCopy.forEach(f => {
        const input = form.querySelector("[name='" + f + "']");
        if (input) input.value = baseRow[f] || "";
    });
    if (typeof window.restorePetRows === 'function') window.restorePetRows(baseRow);

        if (typeof task === "object" && task.insData) {
        const nameInput = form.querySelector('input[name="고객명"]');
        if (nameInput) nameInput.value = task.insData["피보험자"] || task.insData["차_피보험자"] || task.insData["이름"] || "";
        
        const juminInput = form.querySelector('input[name="주민번호"]');
        if (juminInput) {
            juminInput.value = task.insData["피보험자주민번호"] || task.insData["피보험자_주민번호"] || task.insData["차_피보험자주민번호"] || "";
            if (typeof parseJumin === "function") parseJumin(juminInput, "base-sangryung");
        }
    }

    document.getElementById("insurance-area").innerHTML = "";
    insCount = 0;
    
    showStep(1);
    
      modal.style.display = "flex"; setTimeout(() => modal.classList.add("active"), 10);

    
    if (task.insDataList && task.insDataList.length > 0) {
        task.insDataList.forEach((ins, idx) => {
            addInsuranceFields(ins);
            setTimeout(() => {
                const entries = document.querySelectorAll('.insurance-entry');
                if (entries.length > 0) {
                    const entry = entries[entries.length - 1];
                    const diffCb = entry.querySelector('.diff-cb');
                    if (diffCb) {
                        diffCb.checked = true;
                        if (typeof toggleInsuredFields === "function") toggleInsuredFields(diffCb, true);
                        const contractorInput = entry.querySelector('input[name="계약자"], input[name="차_계약자"]');
                        if (contractorInput && task.originalName) contractorInput.value = task.originalName;
                        const insuredInput = entry.querySelector('input[name="피보험자"], input[name="차_피보험자"]');
                        if (insuredInput) {
                            insuredInput.value = ins["피보험자"] || ins["차_피보험자"] || "";
                        }
                    }
                }
            }, 300);
        });
    }
}function openEditMode(custId, initialMode = 'edit') {
    window.wizardMode = 'edit';
    window.isEditMode = true;
    window.disableInitFamilyTabs = false;
    let liveData = (window.globalCustomerData && window.globalCustomerData.length > 0)
        ? window.globalCustomerData
        : ((typeof globalCustomerData !== 'undefined' && globalCustomerData.length > 0) ? globalCustomerData : (window._masterCustomerData || []));
    if (!liveData || liveData.length <= 1) {
        try {
            const cached = localStorage.getItem("weracle_crm_customers_cache") || localStorage.getItem("demo_crm_data");
            if (cached) {
                const parsed = JSON.parse(cached);
                if (Array.isArray(parsed) && parsed.length > (liveData ? liveData.length : 0)) {
                    liveData = parsed;
                    window.globalCustomerData = parsed;
                    globalCustomerData = parsed;
                }
            }
        } catch(e) {}
    }
    if (liveData && liveData.length > 0) {
        window._masterCustomerData = liveData;
    }
    const client = (liveData && liveData.find(c => String(c["고객번호"] || c["사업자번호"]) === String(custId)))
                || (window._masterCustomerData && window._masterCustomerData.find(c => String(c["고객번호"] || c["사업자번호"]) === String(custId)));
    if (!client) {
        showCustomAlert("오류", "고객 정보를 찾을 수 없습니다.");
        return;
    }
    isEditMode = true; 
    window.isEditMode = true;
    setTimeout(() => {
        const familyBtn = document.getElementById("familyToggleBtn");
        if(familyBtn) { 
            familyBtn.style.display = "inline-block"; 
            const curId = document.getElementById("base-cust-id").value;
            if(curId.includes("-")) familyBtn.innerText = "가족에서 분리(독립)";
            else familyBtn.innerText = "가족으로 묶기";
        }
        const delBtn = document.getElementById("deleteCrmBtn");
        if(delBtn) delBtn.style.display = "inline-block";
    }, 100);
    if (typeof injectDynamicSaveButtons === 'function') injectDynamicSaveButtons();
    document.body.classList.remove('mode-new');
    editTargetId = String(custId);
    window.editTargetId = String(custId);
    window.isEditMode = true;
    isEditMode = true;
    if (typeof initFamilyTabs === 'function') initFamilyTabs(custId, client["고객명"] || "본인");
    const modal = document.getElementById("regModal");
    const form = document.getElementById("crmRegForm");
    const wiz = document.getElementById("regSetupWizard"); if(wiz) wiz.style.display = "none";
    if(form) form.style.display = "flex";
    const mw = document.querySelector(".sian-main-wrapper"); if(mw) mw.style.display = "flex";
    form.reset(); 
    const noPhoneCb = document.getElementById("no-phone-cb"); 
    if (noPhoneCb) { 
        noPhoneCb.checked = false; 
        const bp = document.getElementById("base-phone"); 
        if (bp) { bp.disabled = false; bp.required = true; } 
    }
    const insArea = document.getElementById("insurance-area");
    if (insArea) insArea.innerHTML = "";
    insCount = 0;

    // 안전한 폼 바인딩 헬퍼
    const setFormVal = (name, val) => {
        const el = form.querySelector(`[name='${name}']`);
        if (el) el.value = val || "";
    };

    const baseCustIdEl = document.getElementById("base-cust-id");
    if (baseCustIdEl) {
        baseCustIdEl.value = client["고객번호"] || client["사업자번호"] || "";
        baseCustIdEl.readOnly = false;
        baseCustIdEl.style.backgroundColor = "#ffffff";
        baseCustIdEl.style.cursor = "text";
        baseCustIdEl.title = "가족으로 편입하려면 기준 고객의 번호 뒤에 '-번호'를 붙여주세요. (예: 1-1)";
    }

    // 1. 기본 고객 정보 매핑
    setFormVal("고객명", client["고객명"] || client["대표자명"] || "");
    
    // 상태 매핑 (select 옵션과 완벽 호환)
    const statusSel = form.querySelector('[name="상태"]');
    if (statusSel) {
        const normSt = (typeof window.normalizeCustomerStatus === "function")
            ? window.normalizeCustomerStatus(client["상태"] || client["고객상태"])
            : "기본가망";
        statusSel.value = normSt;
    }

    setFormVal("주민번호", formatJumin(client["주민번호"] || ""));
    setFormVal("나이", client["나이"] || "");
    setFormVal("성별", client["성별"] || "");
    setFormVal("직업", client["직업"] || "");
    setFormVal("상세업무", client["상세업무"] || "");
    setFormVal("폰번호", formatPhone(client["폰번호"] || ""));
    setFormVal("생일", client["생일"] || "");
    setFormVal("상령일", client["상령일"] || client["상령월"] || "");
    setFormVal("주소", client["주소"] || "");
    if (document.getElementById("base-address")) document.getElementById("base-address").value = client["주소"] || client["대표주소"] || "";
    if (document.getElementById("detail-address")) document.getElementById("detail-address").value = "";
    
    setFormVal("특이사항", client["특이사항"] || client["상담메모"] || "");
    setFormVal("가족사항", client["가족사항"] || "");
    setFormVal("반려동물", client["반려동물"] || "");
    setFormVal("동물이름", client["동물이름"] || "");
    setFormVal("코드", client["코드"] || "");
    setFormVal("사업여부", client["사업여부"] || "N");

    // 2. 운전여부 및 차량용도 체크박스 완벽 복원
    const isDriving = (client["운전여부"] === "예" || client["운전여부"] === "운전" || client["운전여부"] === "유");
    const driveCb = document.getElementById("is-driving-cb");
    if (driveCb) {
        driveCb.checked = isDriving;
        const driveFields = document.getElementById("driving-fields");
        if (driveFields) {
            driveFields.style.display = isDriving ? "flex" : "none";
            driveFields.style.opacity = isDriving ? "1" : "0";
        }
    }
    const rawCar = String(client["차량용도"] || client["차종류"] || "");
    const cbPersonal = form.querySelector('[name="차량용도_개인용"]');
    const cbBusiness = form.querySelector('[name="차량용도_업무용"]');
    const cbCommercial = form.querySelector('[name="차량용도_영업용"]');
    const cbBike = form.querySelector('[name="차량용도_바이크"]');
    if (cbPersonal) cbPersonal.checked = (rawCar.includes("개인") || rawCar.includes("출퇴근"));
    if (cbBusiness) cbBusiness.checked = rawCar.includes("업무");
    if (cbCommercial) cbCommercial.checked = rawCar.includes("영업");
    if (cbBike) cbBike.checked = rawCar.includes("바이크");

    // 반려동물 체크박스 및 다중 행 완벽 복원
    if (typeof window.restorePetRows === 'function') {
        window.restorePetRows(client);
    }
    if (window.familyState && window.activeFamilyId && typeof window.getPetRowsData === 'function') {
        const curTarget = window.familyState.find(f => f.id === window.activeFamilyId);
        if (curTarget) {
            curTarget.petData = window.getPetRowsData();
            if (typeof window.getPetSerializedData === 'function') {
                const petSer = window.getPetSerializedData();
                if (!curTarget.data) curTarget.data = {};
                curTarget.data['반려동물'] = petSer.species;
                curTarget.data['동물이름'] = petSer.names;
                curTarget.data['코드'] = petSer.codes;
                curTarget.data['동물생일'] = petSer.births;
                curTarget.data['동물모색'] = petSer.colors;
                curTarget.data['동물성별'] = petSer.genders;
            }
        }
    }

    // 3. 터치인사이트 다중 태그 체크박스 완벽 복원 (배열, 쉼표, 슬래시, JSON 모두 지원)
    let rawInsight = client["터치인사이트"];
    let insights = [];
    if (Array.isArray(rawInsight)) {
        insights = rawInsight.map(s => String(s).trim());
    } else if (rawInsight) {
        let clean = String(rawInsight).replace(/[\[\]"']/g, '');
        insights = clean.split(/[,/]/).map(s => s.trim()).filter(Boolean);
    }
    document.querySelectorAll('.insight-pill input[type="checkbox"]').forEach(cb => {
        cb.checked = insights.some(item => item === cb.value || item.includes(cb.value) || cb.value.includes(item));
    });
    const hiddenInsight = document.getElementById("form-insight-data");
    if (hiddenInsight) {
        const checkedPills = Array.from(document.querySelectorAll('.insight-pill input[type="checkbox"]:checked')).map(el => el.value);
        hiddenInsight.value = checkedPills.join(", ");
    }

    // 4. 가입내역 텍스트에리어 복원
    const gainVal = typeof client["가입내역"] === "string" ? client["가입내역"] : (Array.isArray(client["가입내역"]) ? JSON.stringify(client["가입내역"]) : "");
    setFormVal("가입내역", gainVal);

    // 5. 다중 보험 내역 카드 복원 로직
    let list = getGlobalInsuranceList(client, true);
    if ((!list || list.length === 0) && Array.isArray(client["보험가입리스트"]) && client["보험가입리스트"].length > 0) {
        list = getGlobalInsuranceList({ ...client, "가입내역": client["보험가입리스트"] }, true);
    }
    let legacyAlril = null;
    if (client["알릴의무사항"]) {
        try {
            legacyAlril = typeof client["알릴의무사항"] === 'string' ? JSON.parse(client["알릴의무사항"]) : client["알릴의무사항"];
        } catch (e) {}
    }
    if (legacyAlril && list.length > 0 && (!list[0].알릴의무사항 || list[0].알릴의무사항.length === 0)) {
        const converted = [];
        if (legacyAlril.m3 === "예" || legacyAlril.m3_detail) {
            converted.push({ "병명": legacyAlril.m3_detail || "3개월 알릴의무", "시작일": "", "종료일": "", "병원": "", "치료": true, "재발": "X", "완치": "O" });
        }
        if (legacyAlril.y1 === "예" || legacyAlril.y1_detail) {
            converted.push({ "병명": legacyAlril.y1_detail || "1년 알릴의무", "시작일": "", "종료일": "", "병원": "", "치료": true, "재발": "X", "완치": "O" });
        }
        if (legacyAlril.y5 === "예" || legacyAlril.y5_detail) {
            converted.push({ "병명": legacyAlril.y5_detail || "5년 알릴의무", "시작일": "", "종료일": "", "병원": "", "치료": true, "재발": "X", "완치": "O" });
        }
        if (legacyAlril.disease === "예" || legacyAlril.disease_detail) {
            converted.push({ "병명": legacyAlril.disease_detail || "5대질병 알릴의무", "시작일": "", "종료일": "", "병원": "", "치료": true, "재발": "X", "완치": "O" });
        }
        if (converted.length > 0) {
            list[0].알릴의무사항 = converted;
        }
    }

    // 동적으로 보험 입력 카드 생성 (계약자 본인 보험만 편집 폼으로 생성)
    list.forEach(item => {
        if (typeof window.isClientContractorOfInsurance === 'function') {
            if (window.isClientContractorOfInsurance(item, client)) {
                addInsuranceFields(item);
            }
        } else {
            addInsuranceFields(item);
        }
    });

    // 피보험자로 가입된 가족 계약은 조회용 미러링 카드로 추가
    if (typeof window.appendMirroredInsurances === 'function') {
        const curTab = (window.familyState && window.familyState.find(f => f.id === String(custId))) || { id: String(custId), label: client["고객명"] || "본인", data: client };
        if (curTab) {
            window.appendMirroredInsurances(curTab);
        }
    }

    currentStep = 1;
    showStep(1);
    window.currentFormMode = initialMode;
    if(typeof toggleReadonlyState === 'function') toggleReadonlyState();

    modal.style.display = "flex"; 
    setTimeout(() => modal.classList.add("active"), 10);
}
function closeRegModal() { const m = document.getElementById("regModal"); if(m) m.classList.remove("active"); setTimeout(() => { if(m) m.style.display = "none"; }, 300); }
function showStep(step) {
document.querySelectorAll(".step-content").forEach(el => el.classList.remove("active"));
document.querySelectorAll(".step-item").forEach(el => el.classList.remove("active"));

document.getElementById(`step-${step}`).classList.add("active");

for (let i = 1; i <= step; i++) {
const item = document.getElementById(`indicator-${i}`);
if (item) item.classList.add("active");
}
const progressLine = document.querySelector(".progress-line");
if (progressLine) {
progressLine.style.width = `${(step - 1) * 50}%`;
}
}
function nextStep(step) { if (step === 1) { const phone = document.getElementById("base-phone").value.trim(); const noPhoneCb = document.getElementById("no-phone-cb"); if (!phone && (!noPhoneCb || !noPhoneCb.checked)) {
showCustomAlert(" 입력 누락", "폰번호는 필수 입력 사항입니다.");
return;
}
}
currentStep = step + 1;
showStep(currentStep);
}
function prevStep(step) {
currentStep = step - 1;
showStep(currentStep);
}
// ==========================================
// 8. 보험 및 2차 정보 가입 동적 컴포넌트
// ==========================================
function removeInsuranceFields(id) {
    const card = document.getElementById("ins-card-" + id);
    if (card) card.remove();
    
    // 재정렬 로직
    const cards = document.querySelectorAll('.insurance-entry');
    cards.forEach((entry, index) => {
        const titleEl = entry.querySelector('h5');
        if (titleEl) {
            titleEl.innerHTML = '보험 정보 #' + (index + 1);
        }
    });

    if (typeof updateAddButtonsVisibility === 'function') updateAddButtonsVisibility();
}
async function submitCrmData(event) {
  if (event && typeof event.preventDefault === 'function') event.preventDefault();
  if (window.isSubmittingCrm) return false;
  window.isSubmittingCrm = true;

  const submittingCustId = (document.getElementById("base-cust-id") ? document.getElementById("base-cust-id").value.trim() : "") || (formData.get("고객번호") || formData.get("사업자번호") || "");

  // Match existing client strictly by the actual ID in the form (so family member 1-1 never grabs root 1's data)
  const existingClient = (Array.isArray(globalCustomerData) && submittingCustId)
      ? globalCustomerData.find(c => String(c["고객번호"] || c["사업자번호"] || "").trim() === String(submittingCustId).trim()) 
      : null;

  const currentCustomerUid = (existingClient && existingClient["UID"]) 
      ? existingClient["UID"] 
      : ("UID_" + new Date().getTime() + "_" + Math.floor(Math.random() * 10000));

  const form = document.getElementById("crmRegForm");
    const wiz = document.getElementById("regSetupWizard"); if(wiz) wiz.style.display = "none";
    if(form) form.style.display = "flex";
    const mw = document.querySelector(".sian-main-wrapper"); if(mw) mw.style.display = "flex";
    const juminInput = form.querySelector('[name="주민번호"]');
    const juminStr = juminInput ? juminInput.value.replace(/-/g, "") : "";
    const ageField = form.querySelector('[name="나이"]');
    const genderField = form.querySelector('[name="성별"]');
    const birthField = form.querySelector('[name="생일"]');
    const sangField = form.querySelector('[name="상령일"]');
    if (juminStr && juminStr.length >= 6) {
        const jd = calculateJuminData(juminStr);
        if (jd) {
            if (ageField && !ageField.value) ageField.value = jd.age;
            if (genderField && !genderField.value) genderField.value = jd.gender;
            if (birthField && !birthField.value) birthField.value = jd.birth;
            if (sangField && !sangField.value) sangField.value = jd.sang;
        }
    }
        const disabledInputs = form.querySelectorAll(':disabled');
    disabledInputs.forEach(el => el.disabled = false);
    const formData = new FormData(form);
    disabledInputs.forEach(el => el.disabled = true);

const requiredFields = form.querySelectorAll('input[required]');
  const isSubFamily = window.isFamilySubmit && document.getElementById("base-cust-id").value.includes("-");
  if (!isSubFamily) {
      for (let el of requiredFields) { 
          if (!el.value.trim()) { 
              showCustomAlert(" 입력 누락", "필수 입력 항목을 확인해주세요.");
              currentStep = el.closest('#step-2') ? 2 : 1;
              showStep(currentStep);
              setTimeout(() => el.focus(), 100);
              window.isSubmittingCrm = false;
              return false;
          } 
      }
  }

if (true) {
    const rawPhone = formData.get("폰번호") || formData.get("대표자폰번호") || "";
    const rawJumin = formData.get("주민번호") || formData.get("대표자 생일") || "";
    const inputPhone = rawPhone.replace(/[^0-9]/g, '');
    const inputJumin = rawJumin.replace(/[^0-9]/g, '');
    
    const checkPhone = inputPhone.length > 5;
    const checkJumin = inputJumin.length > 5;

    if (checkPhone || checkJumin) {
        const dup = globalCustomerData.find(c => {
            const currentId = document.getElementById("base-cust-id").value.trim();
            const isSelf = window.isEditMode && window.editTargetId && (c["고객번호"] === window.editTargetId || c["사업자번호"] === window.editTargetId);
            
            // 1. 타인이 이미 사용 중인 ID(고객번호)를 입력한 경우 즉시 차단
            if (!isSelf && ((c["고객번호"] && c["고객번호"] === currentId) || (c["사업자번호"] && c["사업자번호"] === currentId))) return true;
            
            // 2. 본인의 원본 데이터는 폰번호/주민번호 중복 검사에서 제외 (가족 편입을 위해 ID를 바꿨더라도 본인 데이터이므로 통과)
            if (isSelf) return false;

            const cPhone = (c["폰번호"] || c["대표자폰번호"] || c["대표자핸드폰"] || "").replace(/[^0-9]/g, '');
            const cJumin = (c["주민번호"] || c["대표자 생일"] || "").replace(/[^0-9]/g, '');
            if (checkPhone && cPhone === inputPhone) return true;
            if (checkJumin && cJumin === inputJumin) return true;
            return false;
        });
        
        if (dup) {
            window.isSubmittingCrm = false;
            const dupId = dup["고객번호"] || dup["사업자번호"] || "번호없음";
            const dupName = dup["고객명"] || dup["상호명(법인명)"] || dup["대표자명"] || "이름없음";
            showCustomAlert(" 등록 차단", "이미 등록된 고객입니다.\n(고객번호: " + dupId + " / 이름: " + dupName + ")");
            return;
        }
    }
}
const carTypes = [];
if (formData.get("차량용도_개인용")) carTypes.push("개인용");
if (formData.get("차량용도_업무용")) carTypes.push("업무용");
    if (formData.get("차량용도_영업용")) carTypes.push("영업용");
    if (formData.get("차량용도_바이크")) carTypes.push("바이크");

const insList = [];
let abortSubmit = false; 
const insEntries = form.querySelectorAll('.insurance-entry:not(.mirrored-entry)');

insEntries.forEach((entry, idx) => {
if(abortSubmit) return; 
const insData = {};

// Gather standard input fields in the card
const activeTypeSel = entry.querySelector('input[name="보험종류"]');
const activeType = activeTypeSel ? activeTypeSel.value : '장기보험';
const activePanel = activeType === '자동차보험' ? entry.querySelector('[id^="ins-car-"]') : entry.querySelector('[id^="ins-longterm-"]');

entry.querySelectorAll('input, select, textarea').forEach(el => { 
    const inLongterm = el.closest('[id^="ins-longterm-"]');
    const inCar = el.closest('[id^="ins-car-"]');
    if (inLongterm && activeType !== '장기보험') return;
    if (inCar && activeType !== '자동차보험') return;
    
    if (!el.closest('.alril-section') && el.name && !el.classList.contains('diff-cb')) {
    if (el.type === 'checkbox') {
        if (el.checked) {
            if (insData[el.name]) {
                insData[el.name] = insData[el.name] + ", " + el.value.trim();
            } else {
                insData[el.name] = el.value.trim();
            }
        }
    } else if (el.type === 'radio') {
        if (el.checked) insData[el.name] = el.value.trim();
    } else {
        insData[el.name] = el.value.trim(); 
    }
}
    });
    insData['보험종류'] = activeType;

// Determine insured person and policyholder
const diffCb = activePanel ? activePanel.querySelector('.diff-cb') : entry.querySelector('.diff-cb');
insData['differentInsured'] = diffCb ? diffCb.checked : false;

// 1. Sync from Smart Insured Group if present
const cSmartGroup = activePanel ? activePanel.querySelector('.smart-ins-group[data-target$="계약자"]') : null;
if (cSmartGroup) {
    const cActivePill = cSmartGroup.querySelector('.ins-pill-btn.active');
    const cRealInput = cSmartGroup.querySelector('.real-input');
    const cIdInput = cSmartGroup.querySelector('.real-id-input');
    if (cActivePill && !cActivePill.classList.contains('outsider-btn')) {
        const cPillName = cActivePill.dataset.name || cActivePill.innerText.trim();
        if (activeType === '자동차보험') {
            insData['차_계약자'] = cPillName;
            insData['차_계약자_id'] = cActivePill.dataset.id || '';
        } else {
            insData['계약자'] = cPillName;
            insData['계약자_id'] = cActivePill.dataset.id || '';
        }
        if (cRealInput) cRealInput.value = cPillName;
    } else if (cRealInput && cRealInput.value.trim()) {
        const cVal = cRealInput.value.trim();
        if (activeType === '자동차보험') {
            insData['차_계약자'] = cVal;
            insData['차_계약자_id'] = cIdInput ? cIdInput.value : 'outsider';
        } else {
            insData['계약자'] = cVal;
            insData['계약자_id'] = cIdInput ? cIdInput.value : 'outsider';
        }
    }
}

const iSmartGroup = activePanel ? activePanel.querySelector('.smart-ins-group[data-target$="피보험자"]') : null;
if (iSmartGroup) {
    const iActivePill = iSmartGroup.querySelector('.ins-pill-btn.active');
    const iRealInput = iSmartGroup.querySelector('.real-input');
    const iIdInput = iSmartGroup.querySelector('.real-id-input');
    if (iActivePill && !iActivePill.classList.contains('outsider-btn')) {
        const iPillName = iActivePill.dataset.name || iActivePill.innerText.trim();
        if (activeType === '자동차보험') {
            insData['차_피보험자'] = iPillName;
            insData['차_피보험자_id'] = iActivePill.dataset.id || '';
        } else {
            insData['피보험자'] = iPillName;
            insData['피보험자_id'] = iActivePill.dataset.id || '';
        }
        if (iRealInput) iRealInput.value = iPillName;
    } else if (iRealInput && iRealInput.value.trim()) {
        const iVal = iRealInput.value.trim();
        if (activeType === '자동차보험') {
            insData['차_피보험자'] = iVal;
            insData['차_피보험자_id'] = iIdInput ? iIdInput.value : 'outsider';
        } else {
            insData['피보험자'] = iVal;
            insData['피보험자_id'] = iIdInput ? iIdInput.value : 'outsider';
        }
    }
}

// 2. Direct input panel sync
const contractorInput = activePanel ? (activeType === '자동차보험' ? activePanel.querySelector('input[name="차_계약자"]') : activePanel.querySelector('input[name="계약자"]')) : null;
const insNameInput = activePanel ? (activeType === '자동차보험' ? activePanel.querySelector('input[name="차_피보험자"]') : activePanel.querySelector('input[name="피보험자"]')) : null;
const basicInsNameInput = activePanel ? (activeType === '자동차보험' ? activePanel.querySelector('input[name="차_기본피보험자"]') : activePanel.querySelector('input[name="기본피보험자"]')) : null;

if (contractorInput && contractorInput.value.trim()) {
    insData['계약자'] = contractorInput.value.trim();
    insData['차_계약자'] = contractorInput.value.trim();
}
if (insNameInput && insNameInput.value.trim()) {
    insData['피보험자'] = insNameInput.value.trim();
    insData['차_피보험자'] = insNameInput.value.trim();
} else if (basicInsNameInput && basicInsNameInput.value.trim()) {
    insData['피보험자'] = basicInsNameInput.value.trim();
    insData['차_피보험자'] = basicInsNameInput.value.trim();
}

// 3. Fallbacks ONLY if completely empty
const curCustName = formData.get("고객명") || (existingClient ? existingClient["고객명"] : "무명고객");
if (activeType === '자동차보험') {
    if (!insData['차_계약자']) insData['차_계약자'] = curCustName;
    if (!insData['차_피보험자']) insData['차_피보험자'] = insData['차_계약자'] || curCustName;
} else {
    if (!insData['계약자']) insData['계약자'] = curCustName;
    if (!insData['피보험자']) insData['피보험자'] = insData['계약자'] || curCustName;
}

// Payment details
const payMethodInput = activeType === '자동차보험' ? activePanel.querySelector('[name="차_결제방식"]') : activePanel.querySelector('[name="결제방식"]');
const payMethod = payMethodInput ? payMethodInput.value : "";
if (activeType === '자동차보험') {
    insData['차_결제방식'] = payMethod;
    const cardNo = activePanel.querySelector('[name="차_카드번호"]').value.trim();
    const cardValid = activePanel.querySelector('[name="차_유효기간"]').value.trim();
    const bankName = activePanel.querySelector('[name="차_은행명"]').value.trim();
    const accountNo = activePanel.querySelector('[name="차_계좌번호"]').value.trim();
    
    insData['차_결제정보'] = payMethod === '카드' ? `${cardNo} / ${cardValid}` : (payMethod === '자동이체' || payMethod === '가상계좌' ? `${bankName} / ${accountNo}` : '');
    insData['차_카드번호'] = cardNo;
    insData['차_유효기간'] = cardValid;
    insData['차_은행명'] = bankName;
    insData['차_계좌번호'] = accountNo;
    
    // Also map to standard for saveCrmData mapping
    // Map other critical fields to standard names to prevent any possible omissions
      if (insData['차_보험료']) insData['보험료'] = insData['차_보험료'];
      if (insData['차_결제일']) insData['결제일'] = insData['차_결제일'];
      if (insData['갱신일']) insData['만기일'] = insData['갱신일'];
      if (insData['차_계약자']) insData['계약자'] = insData['차_계약자'];
      if (insData['차_피보험자']) insData['피보험자'] = insData['차_피보험자'];
      if (insData['차_보험사명']) insData['보험사명'] = insData['차_보험사명'];
      
      // Also map to standard for saveCrmData mapping
      insData['결제방식'] = payMethod;
      insData['결제정보'] = insData['차_결제정보'];
    insData['카드번호'] = cardNo;
    insData['유효기간'] = cardValid;
    insData['은행명'] = bankName;
    insData['계좌번호'] = accountNo;
} else {
    insData['결제방식'] = payMethod;
    const cardNo = activePanel.querySelector('[name="카드번호"]').value.trim();
    const cardValid = activePanel.querySelector('[name="유효기간"]').value.trim();
    const bankName = activePanel.querySelector('[name="은행명"]').value.trim();
    const accountNo = activePanel.querySelector('[name="계좌번호"]').value.trim();
    
    insData['결제정보'] = payMethod === '카드' ? `${cardNo} / ${cardValid}` : (payMethod === '자동이체' ? `${bankName} / ${accountNo}` : '');
    insData['카드번호'] = cardNo;
    insData['유효기간'] = cardValid;
    insData['은행명'] = bankName;
    insData['계좌번호'] = accountNo;
}

const directCb = activePanel ? activePanel.querySelector('input[name="다이렉트여부"]') : entry.querySelector('input[name="다이렉트여부"]');
if (directCb) {
    insData["다이렉트여부"] = directCb.checked ? "다이렉트" : "";
}
// Gather alril table rows
const alrilRows = [];
const targetAlrilTbody = activePanel ? activePanel.querySelector('.alril-tbody') : entry.querySelector('.alril-tbody');
if (targetAlrilTbody) {
    targetAlrilTbody.querySelectorAll('.alril-card').forEach((r, rowIdx) => {
        const dName = r.querySelector('[name="알릴_병명"]').value.trim();
        const hasAnyValue = dName || r.querySelector('[name="알릴_치료"]').checked || r.querySelector('[name="알릴_투약"]').checked || r.querySelector('[name="알릴_입원"]').checked || r.querySelector('[name="알릴_수술"]').checked || r.querySelector('[name="알릴_정밀검사"]').checked || r.querySelector('[name="알릴_시작일"]').value.trim() || r.querySelector('[name="알릴_병원"]').value.trim();
        if(!hasAnyValue) return; 

        alrilRows.push({
            "병명": dName,
            "시작일": r.querySelector('[name="알릴_시작일"]').value.trim(),
            "종료일": r.querySelector('[name="알릴_종료일"]').value.trim(),
            "병원": r.querySelector('[name="알릴_병원"]').value.trim(),
            "치료": r.querySelector('[name="알릴_치료"]').checked,
            "투약": r.querySelector('[name="알릴_투약"]').checked,
            "입원": r.querySelector('[name="알릴_입원"]').checked,
            "수술": r.querySelector('[name="알릴_수술"]').checked,
            "정밀검사": r.querySelector('[name="알릴_정밀검사"]').checked,
            "재발": r.querySelector('[name="알릴_재발"]').value,
            "완치": r.querySelector('[name="알릴_완치"]').value
        });
    });
}
insData['알릴의무사항'] = alrilRows;

// Calculate composite UID for insurance ([계약자UID]_[피보험자UID])
const cleanCustName = (n) => String(n || '').replace(/\s*\([^)]*\)/g, '').trim();
let curContractor = (activeType === '자동차보험' ? insData['차_계약자'] : insData['계약자']) || formData.get("고객명") || "";
let curInsured = (activeType === '자동차보험' ? insData['차_피보험자'] : insData['피보험자']) || formData.get("고객명") || "";
let myCustName = cleanCustName(formData.get("고객명") || (existingClient ? existingClient["고객명"] : ""));
let myCustUid = currentCustomerUid;

const findUidByNameOrId = (name, idVal) => {
    let pure = cleanCustName(name);
    if (!pure && !idVal) return "";
    if (pure === myCustName && myCustUid) return myCustUid;
    
    if (window.familyState && window.familyState.length > 0) {
        const f = window.familyState.find(x => {
            if (idVal && (x.id === idVal || (x.data && x.data["고객번호"] === idVal))) return true;
            return cleanCustName(x.data && x.data["고객명"]) === pure;
        });
        if (f && f.data && f.data["UID"]) return f.data["UID"];
    }
    
    if (window.globalCustomerData && window.globalCustomerData.length > 0) {
        const c = window.globalCustomerData.find(x => {
            if (idVal && (String(x["고객번호"]) === String(idVal) || String(x["UID"]) === String(idVal))) return true;
            return cleanCustName(x["고객명"]) === pure;
        });
        if (c && c["UID"]) return c["UID"];
    }
    return "";
};

let cUid = findUidByNameOrId(curContractor, insData['계약자_id'] || insData['차_계약자_id']) || (cleanCustName(curContractor) === myCustName ? myCustUid : ("UID_" + (cleanCustName(curContractor) || "계약자")));
let iUid = findUidByNameOrId(curInsured, insData['피보험자_id'] || insData['차_피보험자_id']) || (cleanCustName(curInsured) === myCustName ? myCustUid : ("UID_" + (cleanCustName(curInsured) || "피보험자")));

// Form base composite UID: [계약자UID]_[피보험자UID]
let basePairUid = `${cUid}_${iUid}`;
insData['_basePairUid'] = basePairUid;
insData['UID'] = basePairUid;

insList.push(insData);

if (entry.dataset.queueFamily === "true") {
    if (!window.pendingFamilyQueues) window.pendingFamilyQueues = [];
    const jumin = insData['피보험자주민번호'] || insData['피보험자생년월일'];
    let existingTask = window.pendingFamilyQueues.find(q => q.insData['피보험자주민번호'] === jumin && jumin);
    if (!existingTask) {
        existingTask = window.pendingFamilyQueues.find(q => q.insData['피보험자'] === insData['피보험자'] && !jumin);
    }
    
    if (existingTask) {
        if (!existingTask.insDataList) existingTask.insDataList = [existingTask.insData];
        existingTask.insDataList.push(insData);
    } else {
        window.pendingFamilyQueues.push({
            insData: insData,
            insDataList: [insData],
            baseId: document.getElementById("base-cust-id").value,
            originalName: document.querySelector('input[name="고객명"]').value.trim()
        });
    }
}
});

// Apply _1, _2 numbering if multiple policies share the same [contractorUid]_[insuredUid]
const modalPairCounts = {};
insList.forEach(item => {
    const p = item._basePairUid || item['UID'];
    modalPairCounts[p] = (modalPairCounts[p] || 0) + 1;
});
const modalPairIndex = {};
insList.forEach(item => {
    const p = item._basePairUid || item['UID'];
    if (modalPairCounts[p] > 1) {
        modalPairIndex[p] = (modalPairIndex[p] || 0) + 1;
        item['UID'] = `${p}_${modalPairIndex[p]}`;
    } else {
        item['UID'] = p;
    }
    delete item._basePairUid;
});

if (abortSubmit) {
window.isSubmittingCrm = false;
return;
}

// 시트 대표 보험 정보 호환용 (첫 번째 보험 상품 추출)
const firstIns = insList[0] || {};
// existingClient already hoisted to top of submitCrmData

// Format first insurance alril details as readable string for backward compatibility
let firstInsAlrilText = " ";
if (firstIns.알릴의무사항 && firstIns.알릴의무사항.length > 0) {
    firstInsAlrilText = "";
    firstIns.알릴의무사항.forEach((row, rowIdx) => {
    const checks = [];
    if (row.treatment || row["치료"]) checks.push("치료");
    if (row.medication || row["투약"]) checks.push("투약");
    if (row.admission || row["입원"]) checks.push("입원");
    if (row.surgery || row["수술"]) checks.push("수술");
    if (row.biopsy || row["정밀검사"]) checks.push("정밀검사");
    
    const dName = row.disease || row["병명"] || "";
    const sDate = row.startDate || row["시작일"] || "";
    const eDate = row.endDate || row["종료일"] || "";
    const hosp = row.hospital || row["병원"] || "";
    const rel = row.relapse || row["재발"] || "";
    const cur = row.cured || row["완치"] || "";
    
    firstInsAlrilText += `[${rowIdx+1}] 병명:${dName} | 기간:${sDate}~${eDate} | 병원:${hosp} | 내용:${checks.join(',')} | 재발:${rel} | 완치:${cur}\n`;
  });
}

const baseAddr = formData.get("기본주소") || "";
const detailAddr = formData.get("상세주소입력") || "";
const fullAddress = baseAddr ? (baseAddr + (detailAddr ? " " + detailAddr : "")) : (formData.get("주소") || "");

const isDriveChecked = (form.querySelector('#is-driving-cb') && form.querySelector('#is-driving-cb').checked);
const carTypesSelected = [];
if (form.querySelector('[name="차량용도_개인용"]')?.checked) carTypesSelected.push("개인용");
if (form.querySelector('[name="차량용도_업무용"]')?.checked) carTypesSelected.push("업무용");
if (form.querySelector('[name="차량용도_영업용"]')?.checked) carTypesSelected.push("영업용");
if (form.querySelector('[name="차량용도_바이크"]')?.checked) carTypesSelected.push("바이크");

const checkedPillVals = Array.from(document.querySelectorAll('.insight-pill input[type="checkbox"]:checked')).map(el => el.value);
const touchInsightVal = (checkedPillVals.length > 0)
    ? checkedPillVals.join(", ")
    : (formData.get("터치인사이트") || (existingClient ? (existingClient["터치인사이트"] || "") : ""));

let normalizedStatus = (typeof window.normalizeCustomerStatus === "function")
    ? window.normalizeCustomerStatus(formData.get("상태") || (existingClient ? existingClient["상태"] : "기본가망"))
    : (formData.get("상태") || "기본가망");

let finalGainHistory = "";
if (insList && insList.length > 0 && (insList[0].보험사명 || insList[0].차_보험사명 || insList[0].상품명 || insList.length > 1)) {
    finalGainHistory = JSON.stringify(insList);
} else {
    finalGainHistory = formData.get("가입내역") || (existingClient ? (existingClient["가입내역"] || "") : "");
}

// 반려동물 다중 입력 데이터 직렬화
const petCb = document.getElementById("has-pet-cb");
const isPetChecked = (petCb && petCb.checked);
let finalPetSpecies = "";
let finalPetNames = "";
let finalPetCodes = "";
let finalPetBirths = "";
let finalPetColors = "";
let finalPetGenders = "";

if (isPetChecked) {
    const petRows = document.querySelectorAll("#pet-rows-list .pet-row-item");
    const sArr = [];
    const nArr = [];
    const cArr = [];
    const bArr = [];
    const colArr = [];
    const gArr = [];
    petRows.forEach(row => {
        const typeEl = row.querySelector(".pet-type-select");
        const breedEl = row.querySelector(".pet-breed-input");
        const nameEl = row.querySelector(".pet-name-input");
        const genderEl = row.querySelector(".pet-gender-select");
        const birthEl = row.querySelector(".pet-birth-input");
        const colorEl = row.querySelector(".pet-color-input");
        const codeEl = row.querySelector(".pet-code-input");

        const typeVal = typeEl ? typeEl.value.trim() : "강아지";
        const breedVal = breedEl ? breedEl.value.trim() : "";
        const nameVal = nameEl ? nameEl.value.trim() : "";
        const genderVal = genderEl ? genderEl.value.trim() : "";
        const birthVal = birthEl ? birthEl.value.trim() : "";
        const colorVal = colorEl ? colorEl.value.trim() : "";
        const codeVal = codeEl ? codeEl.value.trim() : "";

        if (breedVal || nameVal || codeVal || birthVal || colorVal || genderVal) {
            const fullSp = breedVal ? `${typeVal}(${breedVal})` : typeVal;
            sArr.push(fullSp || "-");
            nArr.push(nameVal || "-");
            cArr.push(codeVal || "-");
            bArr.push(birthVal || "-");
            colArr.push(colorVal || "-");
            gArr.push(genderVal || "-");
        }
    });
    if (sArr.length > 0) {
        finalPetSpecies = sArr.join(", ");
        finalPetNames = nArr.join(", ");
        finalPetCodes = cArr.join(", ");
        finalPetBirths = bArr.join(", ");
        finalPetColors = colArr.join(", ");
        finalPetGenders = gArr.join(", ");
    } else {
        finalPetSpecies = "유";
        finalPetNames = "-";
        finalPetCodes = "-";
        finalPetBirths = "-";
        finalPetColors = "-";
        finalPetGenders = "-";
    }
} else {
    finalPetSpecies = "";
    finalPetNames = "";
    finalPetCodes = "";
    finalPetBirths = "";
    finalPetColors = "";
    finalPetGenders = "";
}

const clientObj = {
    "고객번호": document.getElementById("base-cust-id").value,
    "고객명": formData.get("고객명") || (existingClient ? existingClient["고객명"] : "무명고객"),
    "상태": normalizedStatus,
    "주민번호": formatJumin(formData.get("주민번호") || (existingClient ? existingClient["주민번호"] : "")),
    "나이": formData.get("나이") || (existingClient ? existingClient["나이"] : ""),
    "성별": formData.get("성별") || (existingClient ? existingClient["성별"] : ""),
    "생일": formData.get("생일") || (existingClient ? existingClient["생일"] : ""),
    "상령일": formData.get("상령일") || (existingClient ? existingClient["상령일"] : ""),
    "폰번호": formatPhone(formData.get("폰번호") || (existingClient ? existingClient["폰번호"] : "")),
    "직업": formData.get("직업") || (existingClient ? existingClient["직업"] : ""),
    "상세업무": formData.get("상세업무") || (existingClient ? existingClient["상세업무"] : ""),
    "주소": fullAddress || (existingClient ? existingClient["주소"] : ""),
    "운전여부": isDriveChecked ? "운전" : "비운전",
    "차량용도": carTypesSelected.length > 0 ? carTypesSelected.join(", ") : (isDriveChecked && existingClient ? (existingClient["차량용도"] || "-") : "-"),
    "반려동물": finalPetSpecies,
    "동물이름": finalPetNames,
    "가족사항": formData.get("가족사항") || (existingClient ? existingClient["가족사항"] : ""),
    "코드": finalPetCodes,
    "동물생일": finalPetBirths,
    "동물모색": finalPetColors,
    "동물성별": finalPetGenders,
    "터치인사이트": touchInsightVal,
    "특이사항": formData.get("특이사항") || (existingClient ? existingClient["특이사항"] : ""),
    "가입내역": finalGainHistory,
    "등록일": (existingClient && existingClient["등록일"]) ? existingClient["등록일"] : new Date().toISOString().substring(0, 10),
    "사업여부": formData.get("사업여부") || (existingClient ? existingClient["사업여부"] : "N"),
    "UID": currentCustomerUid,

    // 대표 보험 정보 컬럼 호환
    "피보험자": firstIns.피보험자 || firstIns.차_피보험자 || (existingClient ? existingClient["피보험자"] : ""),
    "계약자": firstIns.계약자 || firstIns.차_계약자 || (existingClient ? existingClient["계약자"] : ""),
    "보험사명": firstIns.보험사명 || firstIns.차_보험사명 || firstIns.company || "",
    "상품명": (firstIns.보험종류 === "자동차보험" ? (firstIns.차종 || firstIns.차량번호 || "자동차보험") : (firstIns.상품명 || firstIns.product || "")),
    "체결일": firstIns.체결일 || firstIns.책임개시일 || firstIns.갱신일자 || firstIns.date || "",
    "보험료": firstIns.보험료 || firstIns.차_보험료 || firstIns.premium || "",
    "결제일": firstIns.결제일 || firstIns.payDate || (existingClient ? existingClient["결제일"] : ""),
    "납입기간": firstIns.납입기간 || firstIns.payPeriod || (existingClient ? existingClient["납입기간"] : ""),
    "갱신일": firstIns.갱신일 || firstIns.갱신일자 || firstIns.expireDate || (existingClient ? existingClient["갱신일"] : ""),
    "결제방식": firstIns.결제방식 || firstIns.차_결제방식 || (firstIns.payment === "카드" || firstIns.payment === "신용카드" ? "카드" : "자동이체"),
    "결제정보": firstIns.결제정보 || firstIns.차_결제정보 || (existingClient ? existingClient["결제정보"] : ""),
    "알릴의무사항": firstInsAlrilText
};
return await saveClientToServer(clientObj, typeof insList !== 'undefined' ? insList : []);
}
window.submitCrmData = submitCrmData;
// ==========================================
// 9. 타 서비스(보험금 청구 등) 연동 지원
// ==========================================
function openClaimWithData(custId) {
const client = globalCustomerData.find(c => c["고객번호"] === String(custId));
if (!client) return;
let insComp = "";
let insName = "";
if (Array.isArray(client["가입내역"]) && client["가입내역"].length > 0) {
insComp = client["가입내역"][0].company || "";
insName = client["가입내역"][0].product || "";
} else {
insComp = client["보험사명"] || "";
insName = client["상품명"] || "";
}
const params = new URLSearchParams({
client_name: client["고객명"],
client_phone: client["폰번호"],
client_jumin: client["주민번호"],
insurance_company: insComp,
insurance_name: insName
});
const targetUrl = `claim.html?${params.toString()}`;

if (window.parent && window.parent !== window) {
window.parent.location.href = `/claim?${params.toString()}`;
} else {
window.open(targetUrl, "_blank");
}
}
// ==========================================
// 10. 유틸리티 헬퍼 (주민번호 해독, 오토하이픈 등)
// ==========================================
function formatPhone(val) {
    if (val === '폰없음') return '폰없음';
    if(!val) return "";
    val = val.toString().replace(/[^0-9]/g, '');
    if(val.length === 10 && val.startsWith('10')) val = '0' + val;
    if(val.length === 8) val = '010' + val;
    if(val.length === 11) return val.replace(/(\d{3})(\d{4})(\d{4})/, '$1-$2-$3');
    if(val.length === 10) {
        if(val.startsWith('02')) return val.replace(/(\d{2})(\d{4})(\d{4})/, '$1-$2-$3');
        return val.replace(/(\d{3})(\d{3})(\d{4})/, '$1-$2-$3');
    }
    if(val.length === 9 && val.startsWith('02')) return val.replace(/(\d{2})(\d{3})(\d{4})/, '$1-$2-$3');
    if(val.length > 11) {
        val = val.substring(0, 11);
        return val.replace(/(\d{3})(\d{4})(\d{4})/, '$1-$2-$3');
    }
    return val;
}
window.formatPhone = formatPhone;
window.formatPhoneNumber = formatPhone;

function formatJumin(val, mask = false) {
    if(!val) return "";
    val = val.toString().replace(/[^0-9]/g, '');
    if(val.length === 13) {
        if(mask) return val.replace(/(\d{6})(\d{1})(\d{6})/, '$1-$2******');
        return val.replace(/(\d{6})(\d{7})/, '$1-$2');
    }
    if(val.length === 7) return val.substring(0, 6) + '-' + val.substring(6, 7);
    return val;
}
window.formatJumin = formatJumin;
window.copyJumin = function(val, mask = false) {
    if(!val) return;
    let text = formatJumin(val, mask) || val;
    copyT(text);
};

// ==========================================

// ==========================================
// ==========================================
// [반려동물 다중 등록 & 복원 관리 모듈]
// ==========================================
window.getPetSerializedData = function() {
    const petCb = document.getElementById("has-pet-cb");
    const isPetChecked = (petCb && petCb.checked);
    let finalPetSpecies = "";
    let finalPetNames = "";
    let finalPetCodes = "";
    let finalPetBirths = "";
    let finalPetColors = "";
    let finalPetGenders = "";

    if (isPetChecked) {
        const petRows = document.querySelectorAll("#pet-rows-list .pet-row-item");
        const sArr = [];
        const nArr = [];
        const cArr = [];
        const bArr = [];
        const colArr = [];
        const gArr = [];
        petRows.forEach(row => {
            const typeEl = row.querySelector(".pet-type-select");
            const breedEl = row.querySelector(".pet-breed-input");
            const nameEl = row.querySelector(".pet-name-input");
            const genderEl = row.querySelector(".pet-gender-select");
            const birthEl = row.querySelector(".pet-birth-input");
            const colorEl = row.querySelector(".pet-color-input");
            const codeEl = row.querySelector(".pet-code-input");

            const typeVal = typeEl ? typeEl.value.trim() : "강아지";
            const breedVal = breedEl ? breedEl.value.trim() : "";
            const nameVal = nameEl ? nameEl.value.trim() : "";
            const genderVal = genderEl ? genderEl.value.trim() : "";
            const birthVal = birthEl ? birthEl.value.trim() : "";
            const colorVal = colorEl ? colorEl.value.trim() : "";
            const codeVal = codeEl ? codeEl.value.trim() : "";

            if (breedVal || nameVal || codeVal || birthVal || colorVal || genderVal) {
                const fullSp = breedVal ? `${typeVal}(${breedVal})` : typeVal;
                sArr.push(fullSp || "-");
                nArr.push(nameVal || "-");
                cArr.push(codeVal || "-");
                bArr.push(birthVal || "-");
                colArr.push(colorVal || "-");
                gArr.push(genderVal || "-");
            }
        });
        if (sArr.length > 0) {
            finalPetSpecies = sArr.join(", ");
            finalPetNames = nArr.join(", ");
            finalPetCodes = cArr.join(", ");
            finalPetBirths = bArr.join(", ");
            finalPetColors = colArr.join(", ");
            finalPetGenders = gArr.join(", ");
        } else {
            finalPetSpecies = "유";
            finalPetNames = "-";
            finalPetCodes = "-";
            finalPetBirths = "-";
            finalPetColors = "-";
            finalPetGenders = "-";
        }
    }
    return {
        species: finalPetSpecies,
        names: finalPetNames,
        codes: finalPetCodes,
        births: finalPetBirths,
        colors: finalPetColors,
        genders: finalPetGenders
    };
};

window.getPetRowsData = function() {
    const petCb = document.getElementById("has-pet-cb");
    const isChecked = !!(petCb && petCb.checked);
    const petRows = document.querySelectorAll("#pet-rows-list .pet-row-item");
    const rows = [];
    petRows.forEach(row => {
        const typeEl = row.querySelector(".pet-type-select");
        const breedEl = row.querySelector(".pet-breed-input");
        const nameEl = row.querySelector(".pet-name-input");
        const genderEl = row.querySelector(".pet-gender-select");
        const birthEl = row.querySelector(".pet-birth-input");
        const colorEl = row.querySelector(".pet-color-input");
        const codeEl = row.querySelector(".pet-code-input");
        rows.push({
            type: typeEl ? typeEl.value : "강아지",
            breed: breedEl ? breedEl.value : "",
            name: nameEl ? nameEl.value : "",
            gender: genderEl ? genderEl.value : "",
            birth: birthEl ? birthEl.value : "",
            color: colorEl ? colorEl.value : "",
            code: codeEl ? codeEl.value : ""
        });
    });
    return { isChecked, rows };
};

window.restorePetRowsFromData = function(petData) {
    const petCb = document.getElementById("has-pet-cb");
    const list = document.getElementById("pet-rows-list");
    if (!petData) {
        if (petCb) {
            petCb.checked = false;
            window.handlePetToggle(false);
        }
        if (list) list.innerHTML = "";
        return;
    }
    const isChecked = !!petData.isChecked;
    if (petCb) {
        petCb.checked = isChecked;
        window.handlePetToggle(isChecked);
    }
    if (list) {
        list.innerHTML = "";
        if (isChecked && Array.isArray(petData.rows) && petData.rows.length > 0) {
            petData.rows.forEach(p => window.addPetRow(p));
        } else if (isChecked) {
            window.addPetRow();
        }
    }
};

// ==========================================
window.parsePetData = function(speciesRaw, namesRaw, codesRaw, birthsRaw, colorsRaw, gendersRaw) {
    if (!speciesRaw && !namesRaw && !codesRaw && !birthsRaw && !colorsRaw && !gendersRaw) return [];
    const splitMulti = (str) => {
        if (!str && str !== 0) return [];
        const s = String(str).trim();
        if (s.includes(',')) {
            return s.split(',').map(item => item.trim());
        }
        if (s.includes('/')) {
            return s.split('/').map(item => item.trim());
        }
        return [s];
    };
    const sList = splitMulti(speciesRaw);
    const nList = splitMulti(namesRaw);
    const cList = splitMulti(codesRaw);
    const bList = splitMulti(birthsRaw);
    const colList = splitMulti(colorsRaw);
    const gList = splitMulti(gendersRaw);
    const count = Math.max(sList.length, nList.length, cList.length, bList.length, colList.length, gList.length);
    const pets = [];
    for (let i = 0; i < count; i++) {
        const s = sList[i] || '';
        const n = nList[i] === '-' ? '' : (nList[i] || '');
        const c = cList[i] === '-' ? '' : (cList[i] || '');
        const b = bList[i] === '-' ? '' : (bList[i] || '');
        const col = colList[i] === '-' ? '' : (colList[i] || '');
        const g = gList[i] === '-' ? '' : (gList[i] || '');
        let type = '강아지';
        let breed = s;
        const m = s.match(/^(강아지|고양이|기타)\s*(?:\((.*)\))?$/);
        if (m) {
            type = m[1];
            breed = m[2] || '';
        } else if (s.includes('고양이') || s.includes('묘')) {
            type = '고양이';
            breed = s.replace(/고양이|묘|\(|\)/g, '').trim();
        } else if (s.includes('강아지') || s.includes('견')) {
            type = '강아지';
            breed = s.replace(/강아지|견|\(|\)/g, '').trim();
        } else if (s === '유' || s === '있음') {
            type = '강아지';
            breed = '';
        }
        if (type || breed || n || c || b || col || g) {
            pets.push({ type, breed, name: n, code: c, birth: b, color: col, gender: g });
        }
    }
    return pets;
};

window.handlePetToggle = function(checked) {
    const f = document.getElementById('pet-fields');
    const label = document.getElementById('has-pet-label');
    if (!f) return;
    if (checked) {
        f.style.display = 'flex';
        setTimeout(() => f.style.opacity = '1', 10);
        if (label) {
            label.innerText = '반려동물 등록 (여러 마리 가능)';
            label.style.color = '#2563eb';
        }
        const list = document.getElementById('pet-rows-list');
        if (list && list.children.length === 0) {
            window.addPetRow();
        }
    } else {
        f.style.opacity = '0';
        setTimeout(() => f.style.display = 'none', 200);
        if (label) {
            label.innerText = '반려동물 없음';
            label.style.color = '#64748b';
        }
    }
};

window.addPetRow = function(data) {
    const list = document.getElementById('pet-rows-list');
    if (!list) return;
    const pet = data || { type: '강아지', breed: '', name: '', code: '', birth: '', color: '', gender: '' };
    const row = document.createElement('div');
    row.className = 'pet-row-item';
    row.style.cssText = 'display:flex; flex-direction:column; gap:6px; padding:10px 12px; background:#ffffff; border:1px solid #e2e8f0; border-radius:8px; box-shadow:0 1px 3px rgba(0,0,0,0.03); margin-bottom:4px;';
    
    row.innerHTML = `
        <!-- 1행: 구분, 품종, 이름, 성별, 삭제 -->
        <div style="display:flex; gap:8px; align-items:center; width:100%;">
            <select class="form-input pet-type-select" style="flex:0 0 100px; padding:7px 8px; font-weight:600; font-size:12.5px; border-radius:6px; background:#f8fafc;">
                <option value="강아지" ${pet.type === '강아지' ? 'selected' : ''}>🐶 강아지</option>
                <option value="고양이" ${pet.type === '고양이' ? 'selected' : ''}>🐱 고양이</option>
                <option value="기타" ${pet.type === '기타' ? 'selected' : ''}>🐾 기타</option>
            </select>
            <input type="text" class="form-input pet-breed-input" value="${(pet.breed || '').replace(/"/g, '&quot;')}" placeholder="품종 (예: 말티즈, 포메, 코숏)" style="flex:1.2; padding:7px 10px; font-size:12.5px; border-radius:6px; background:#fff;">
            <input type="text" class="form-input pet-name-input" value="${(pet.name || '').replace(/"/g, '&quot;')}" placeholder="이름 (예: 뽀삐)" style="flex:1; padding:7px 10px; font-size:12.5px; border-radius:6px; background:#fff;">
            <select class="form-input pet-gender-select" style="flex:0 0 115px; padding:7px 8px; font-size:12px; border-radius:6px; background:#f8fafc;">
                <option value="" ${!pet.gender ? 'selected' : ''}>성별 선택</option>
                <option value="남아" ${(pet.gender === '남아' || pet.gender === '남' || pet.gender === '수컷') ? 'selected' : ''}>남아 ♂</option>
                <option value="여아" ${(pet.gender === '여아' || pet.gender === '여' || pet.gender === '암컷') ? 'selected' : ''}>여아 ♀</option>
                <option value="중성화(남)" ${(pet.gender === '중성화(남)' || pet.gender === '중성화남') ? 'selected' : ''}>중성화(남)</option>
                <option value="중성화(여)" ${(pet.gender === '중성화(여)' || pet.gender === '중성화여') ? 'selected' : ''}>중성화(여)</option>
            </select>
            <button type="button" onclick="window.removePetRow(this)" title="삭제" style="flex:0 0 38px; height:34px; border:1px solid #fee2e2; background:#fef2f2; color:#ef4444; border-radius:6px; cursor:pointer; font-size:12px; display:inline-flex; align-items:center; justify-content:center; transition:0.15s;" onmouseover="this.style.background='#fee2e2'" onmouseout="this.style.background='#fef2f2'">
                <i class="fa-solid fa-trash-can"></i>
            </button>
        </div>
        <!-- 2행: 생년월일, 모색, 등록번호 -->
        <div style="display:flex; gap:8px; align-items:center; width:100%;">
            <div style="flex:1; display:flex; align-items:center; gap:6px;">
                <span style="font-size:11.5px; color:#64748b; font-weight:600; white-space:nowrap;"><i class="fa-regular fa-calendar"></i> 생년월일:</span>
                <div style="position:relative; flex:1; display:flex; align-items:center;">
    <input type="text" class="form-input pet-birth-input" maxlength="10" placeholder="YYYY-MM-DD" value="${(pet.birth || '').replace(/"/g, '&quot;')}" oninput="autoHyphenDate(this)" style="width:100%; box-sizing:border-box; padding:6px 26px 6px 8px; font-size:12px; border-radius:6px; background:#fff; border:1px solid #cbd5e1;">
    <input type="date" tabindex="-1" style="position:absolute; right:4px; width:20px; height:20px; opacity:0; cursor:pointer; z-index:2;" onchange="const txt = this.previousElementSibling; txt.value = this.value; txt.dispatchEvent(new Event('input'));">
    <i class="fa-regular fa-calendar" style="position:absolute; right:6px; color:#64748b; font-size:12px; pointer-events:none; z-index:1;"></i>
</div>
            </div>
            <div style="flex:1; display:flex; align-items:center; gap:6px;">
                <span style="font-size:11.5px; color:#64748b; font-weight:600; white-space:nowrap;"><i class="fa-solid fa-palette"></i> 모색:</span>
                <input type="text" class="form-input pet-color-input" value="${(pet.color || '').replace(/"/g, '&quot;')}" placeholder="예: 갈색, 화이트, 치즈" style="flex:1; padding:6px 8px; font-size:12px; border-radius:6px; background:#fff;">
            </div>
            <div style="flex:1.2; display:flex; align-items:center; gap:6px;">
                <span style="font-size:11.5px; color:#64748b; font-weight:600; white-space:nowrap;"><i class="fa-solid fa-id-card"></i> 등록번호:</span>
                <input type="text" class="form-input pet-code-input" value="${(pet.code || '').replace(/"/g, '&quot;')}" placeholder="선택 (410...)" style="flex:1; padding:6px 8px; font-size:12px; border-radius:6px; background:#fff;">
            </div>
        </div>
    `;
    list.appendChild(row);
};

window.removePetRow = function(btn) {
    const row = btn.closest('.pet-row-item');
    if (!row) return;
    const list = document.getElementById('pet-rows-list');
    row.remove();
    if (list && list.children.length === 0) {
        window.addPetRow();
    }
};

window.restorePetRows = function(client) {
    const petCb = document.getElementById('has-pet-cb');
    const list = document.getElementById('pet-rows-list');
    if (list) list.innerHTML = '';
    
    if (!client) {
        if (petCb) {
            petCb.checked = false;
            window.handlePetToggle(false);
        }
        return;
    }
    
    const sRaw = client['반려동물'] || '';
    const nRaw = client['동물이름'] || '';
    const cRaw = client['코드'] || '';
    const bRaw = client['동물생일'] || client['동물생년월일'] || '';
    const colRaw = client['동물모색'] || '';
    const gRaw = client['동물성별'] || '';
    
    const pets = window.parsePetData(sRaw, nRaw, cRaw, bRaw, colRaw, gRaw);
    const hasAny = (pets.length > 0) || (sRaw && sRaw !== '무' && sRaw !== '없음' && sRaw !== '-' && sRaw !== 'x');
    
    if (petCb) {
        petCb.checked = hasAny;
        window.handlePetToggle(hasAny);
    }
    
    if (hasAny && list) {
        list.innerHTML = '';
        if (pets.length > 0) {
            pets.forEach(p => window.addPetRow(p));
        } else {
            window.addPetRow();
        }
    }
};



window.renderPetProfileHtml = function(client) {
    if (!client) return '<span style="color:#94a3b8; font-weight:500;">-</span>';
    const sRaw = client['반려동물'] || '';
    const nRaw = client['동물이름'] || '';
    const cRaw = client['코드'] || '';
    const bRaw = client['동물생일'] || client['동물생년월일'] || '';
    const colRaw = client['동물모색'] || '';
    const gRaw = client['동물성별'] || '';
    const pets = window.parsePetData(sRaw, nRaw, cRaw, bRaw, colRaw, gRaw);
    if (!pets || pets.length === 0) {
        if (sRaw && sRaw !== '-' && sRaw !== '무' && sRaw !== '없음') {
            return '<span style="color:#1e293b; font-weight:600;">' + sRaw + (nRaw ? ' (' + nRaw + ')' : '') + (cRaw ? ' / 코드: ' + cRaw : '') + '</span>';
        }
        return '<span style="color:#94a3b8; font-weight:500;">등록된 반려동물 없음</span>';
    }
    return pets.map(p => {
        const icon = p.type === '고양이' ? 'fa-cat' : (p.type === '기타' ? 'fa-paw' : 'fa-dog');
        const breedStr = p.breed ? '(' + p.breed + ')' : '';
        const nameStr = p.name ? '<strong>' + p.name + '</strong>' : '<span style="color:#94a3b8;">이름 미입력</span>';
        const genderBadge = p.gender ? `<span style="font-size:11px; padding:2px 7px; border-radius:12px; background:#eff6ff; color:#2563eb; font-weight:700; border:1px solid #bfdbfe; margin-left:4px;">${p.gender}</span>` : '';
        const birthStr = p.birth ? `<span style="font-size:12px; color:#64748b; margin-left:6px;"><i class="fa-regular fa-calendar" style="font-size:10px; margin-right:3px;"></i>${p.birth}</span>` : '';
        const colorStr = p.color ? `<span style="font-size:12px; color:#64748b; margin-left:6px;"><i class="fa-solid fa-palette" style="font-size:10px; margin-right:3px;"></i>${p.color}</span>` : '';
        const codeStr = (p.code && p.code !== '-') ? '<span style="font-size:12px; color:#64748b; margin-left:6px; font-weight:normal;">[등록: ' + p.code + ']</span>' : '';
        return '<div style="display:flex; align-items:center; flex-wrap:wrap; gap:4px; padding:6px 0; border-bottom:1px dashed #f1f5f9; font-size:13.5px; color:#1e293b;">' +
            '<i class="fa-solid ' + icon + '" style="color:#3b82f6; width:16px;"></i>' +
            '<span>[' + p.type + '] ' + breedStr + ' ' + nameStr + '</span>' +
            genderBadge + birthStr + colorStr + codeStr +
        '</div>';
    }).join('');
};

// [보안 & 편의] 주민번호 대화형 UI 렌더러 (기본 뒷자리 마스킹, 보기/숨기기 토글, 전체/앞부분 선택 복사)
// ==========================================
function renderJuminInteractive(rawVal, uniqueId) {
    if (!rawVal || rawVal === '-' || String(rawVal).trim() === '') {
        return '<span style="color:#94a3b8;">-</span>';
    }
    const clean = String(rawVal).trim();
    const digits = clean.replace(/[^0-9]/g, '');
    
    // 기본은 뒷자리 마스킹
    let masked = clean;
    let full = clean;
    let front = clean;

    if (digits.length === 13) {
        masked = digits.substring(0, 6) + '-' + digits[6] + '******';
        full = digits.substring(0, 6) + '-' + digits.substring(6);
        front = digits.substring(0, 6);
    } else if (digits.length >= 7) {
        masked = digits.substring(0, 6) + '-' + digits[6] + '*'.repeat(Math.max(1, digits.length - 7));
        full = digits.substring(0, 6) + '-' + digits.substring(6);
        front = digits.substring(0, 6);
    } else if (digits.length === 6) {
        masked = digits;
        full = digits;
        front = digits;
    }

    const safeFull = full.replace(/'/g, "\\'");
    const safeFront = front.replace(/'/g, "\\'");
    const uid = uniqueId || ('jm-' + Math.random().toString(36).substring(2, 9));
    const hasHidden = (digits.length >= 7);

    return `
    <span class="jumin-interactive-wrap" id="jumin-wrap-${uid}" style="display:inline-flex; align-items:center; gap:6px; position:relative; vertical-align:middle;">
        <span id="jumin-val-${uid}" 
              data-masked="${masked}" 
              data-full="${full}" 
              data-shown="false" 
              style="font-family:'Pretendard', monospace; font-size:13.5px; font-weight:700; color:#1e293b; letter-spacing:0.3px;">
            ${masked}
        </span>
        
        ${hasHidden ? `
        <button type="button" 
                class="btn-jumin-toggle" 
                id="jumin-btn-toggle-${uid}" 
                onclick="window.toggleJuminView('${uid}', event)" 
                title="주민번호 뒷자리 보기/숨기기"
                style="background:#f8fafc; color:#475569; border:1px solid #cbd5e1; padding:3px 8px; border-radius:6px; font-size:11px; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:4px; line-height:1; transition:all 0.15s;" 
                onmouseover="this.style.filter='brightness(0.92)'" onmouseout="this.style.filter='none'">
            <i class="fa-regular fa-eye" id="jumin-eye-${uid}" style="font-size:10.5px;"></i>
            <span id="jumin-toggle-label-${uid}">보기</span>
        </button>
        ` : ''}

        <div style="position:relative; display:inline-block;">
            <button type="button" 
                    class="btn-jumin-copy-trigger" 
                    id="jumin-copy-btn-${uid}" 
                    onclick="window.toggleJuminCopyMenu('${uid}', event)" 
                    title="주민번호 복사 옵션"
                    style="background:#f1f5f9; color:#4f46e5; border:1px solid #c7d2fe; padding:3px 8px; border-radius:6px; font-size:11px; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:4px; line-height:1; transition:all 0.15s;" 
                    onmouseover="this.style.filter='brightness(0.92)'" onmouseout="this.style.filter='none'">
                <i class="fa-regular fa-clone" style="font-size:10.5px;"></i>
                <span>복사</span>
                <i class="fa-solid fa-chevron-down" style="font-size:8px; margin-left:1px; opacity:0.8;"></i>
            </button>

            <div id="jumin-menu-${uid}" 
                 class="jumin-copy-menu" 
                 style="display:none; position:absolute; top:calc(100% + 4px); left:0; z-index:99999; background:#ffffff; border:1px solid #e2e8f0; border-radius:8px; box-shadow:0 10px 25px -5px rgba(15,23,42,0.18), 0 4px 10px -2px rgba(15,23,42,0.08); min-width:145px; padding:4px; text-align:left;">
                <button type="button" 
                        onclick="window.execJuminCopy('${safeFull}', '전체 주민번호', '${uid}', event)" 
                        style="width:100%; display:flex; align-items:center; justify-content:space-between; padding:7px 10px; border:none; background:transparent; font-size:11.5px; font-weight:700; color:#1e293b; border-radius:5px; cursor:pointer; transition:background 0.15s;" 
                        onmouseover="this.style.background='#f1f5f9'" onmouseout="this.style.background='transparent'">
                    <span>전체 복사 (13자리)</span>
                    <i class="fa-solid fa-clone" style="font-size:9.5px; color:#4f46e5;"></i>
                </button>
                <button type="button" 
                        onclick="window.execJuminCopy('${safeFront}', '앞 6자리', '${uid}', event)" 
                        style="width:100%; display:flex; align-items:center; justify-content:space-between; padding:7px 10px; border:none; background:transparent; font-size:11.5px; font-weight:700; color:#475569; border-radius:5px; cursor:pointer; transition:background 0.15s;" 
                        onmouseover="this.style.background='#f1f5f9'" onmouseout="this.style.background='transparent'">
                    <span>앞부분 복사 (6자리)</span>
                    <i class="fa-solid fa-scissors" style="font-size:9.5px; color:#64748b;"></i>
                </button>
            </div>
        </div>
    </span>`;
}
window.renderJuminInteractive = renderJuminInteractive;

window.toggleJuminView = function(uid, ev) {
    if (ev) ev.stopPropagation();
    const valEl = document.getElementById('jumin-val-' + uid);
    const labelEl = document.getElementById('jumin-toggle-label-' + uid);
    const eyeEl = document.getElementById('jumin-eye-' + uid);
    const btnEl = document.getElementById('jumin-btn-toggle-' + uid);
    if (!valEl) return;

    const isShown = valEl.getAttribute('data-shown') === 'true';
    if (isShown) {
        valEl.innerText = valEl.getAttribute('data-masked');
        valEl.setAttribute('data-shown', 'false');
        if (labelEl) labelEl.innerText = '보기';
        if (eyeEl) { eyeEl.className = 'fa-regular fa-eye'; }
        if (btnEl) {
            btnEl.style.background = '#f8fafc';
            btnEl.style.color = '#475569';
            btnEl.style.borderColor = '#cbd5e1';
        }
    } else {
        valEl.innerText = valEl.getAttribute('data-full');
        valEl.setAttribute('data-shown', 'true');
        if (labelEl) labelEl.innerText = '숨기기';
        if (eyeEl) { eyeEl.className = 'fa-regular fa-eye-slash'; }
        if (btnEl) {
            btnEl.style.background = '#eff6ff';
            btnEl.style.color = '#2563eb';
            btnEl.style.borderColor = '#bfdbfe';
        }
    }
};

window.toggleJuminCopyMenu = function(uid, ev) {
    if (ev) ev.stopPropagation();
    const targetMenu = document.getElementById('jumin-menu-' + uid);
    const isAlreadyOpen = targetMenu && (targetMenu.style.display === 'block');

    document.querySelectorAll('.jumin-copy-menu').forEach(m => {
        m.style.display = 'none';
    });

    if (targetMenu && !isAlreadyOpen) {
        targetMenu.style.display = 'block';
    }
};

window.execJuminCopy = function(text, label, uid, ev) {
    if (ev) ev.stopPropagation();
    if (!text || text === '-') {
        if (typeof showCustomAlert === 'function') {
            showCustomAlert("복사 실패", "복사할 번호가 없습니다.");
        } else {
            alert("복사할 번호가 없습니다.");
        }
        return;
    }
    copyT(text);

    const targetMenu = document.getElementById('jumin-menu-' + uid);
    if (targetMenu) targetMenu.style.display = 'none';
};

if (!window._juminMenuListenerAttached) {
    document.addEventListener('click', function(e) {
        if (!e.target.closest('.jumin-interactive-wrap')) {
            document.querySelectorAll('.jumin-copy-menu').forEach(m => {
                m.style.display = 'none';
            });
        }
    });
    window._juminMenuListenerAttached = true;
}

function formatBizNum(val) {
    if(!val) return "";
    val = val.toString().replace(/[^0-9]/g, '');
    if(val.length === 10) return val.replace(/(\d{3})(\d{2})(\d{5})/, '$1-$2-$3');
    return val;
}
window.autoHyphenPhone = function(el) { el.value = formatPhone(el.value); };
window.autoHyphenJumin = function(el) { 
    let cursor = el.selectionStart;
    let oldVal = el.value;
    let newVal = formatJumin(oldVal);
    if (oldVal !== newVal) {
        el.value = newVal;
        let adj = newVal.length - oldVal.length;
        el.setSelectionRange(cursor + adj, cursor + adj);
    }
};
window.autoHyphenBizNum = function(el) { el.value = formatBizNum(el.value); };
// ==========================================
function parseJumin(target, outputId) {
let val = target.value.replace(/[^0-9]/g, '');

if (val.length >= 7) {
const birthPart = val.substring(0, 6);
const genderDigit = val.charAt(6);
let century = "19";
if (genderDigit === "3" || genderDigit === "4" || genderDigit === "7" || genderDigit === "8") {
century = "20";
} else if (genderDigit === "0" || genderDigit === "9") {
century = "18";
}
const year = century + birthPart.substring(0, 2);
const month = birthPart.substring(2, 4);
const day = birthPart.substring(4, 6);
const now = new Date();
const currentYear = now.getFullYear();
const age = currentYear - parseInt(year) + 1;
document.querySelector("[name='나이']").value = age;
const isMale = (genderDigit === "1" || genderDigit === "3" || genderDigit === "5" || genderDigit === "9");
document.querySelector("[name='성별']").value = isMale ? "남" : "여";
document.querySelector("[name='생일']").value = `${month}-${day}`;
let birthMonth = parseInt(month);
let sangMonth = birthMonth + 6;
if (sangMonth > 12) {
sangMonth -= 12;
}
const sangMonthStr = String(sangMonth).padStart(2, "0");
document.getElementById(outputId).value = `${sangMonthStr}-${day}`;
}
}
function autoHyphen(target) {
let val = target.value.replace(/[^0-9]/g, '');
if(val.length < 4) target.value = val;
else if(val.length < 8) target.value = val.substring(0,3) + '-' + val.substring(3);
else target.value = val.substring(0,3) + '-' + val.substring(3,7) + '-' + val.substring(7,11);
}
function autoHyphenMonth(target) {
let val = target.value.replace(/[^0-9]/g, '');
if(val.length < 5) target.value = val;
else target.value = val.substring(0,4) + '-' + val.substring(4,6);
}
function autoHyphenDate(target) {
    if (!target) return;
    let cursor = target.selectionStart;
    let oldVal = target.value;
    let val = oldVal.replace(/[^0-9]/g, '');
    if (val.length > 8) val = val.substring(0, 8);
    let newVal = val;
    if (val.length < 5) {
        newVal = val;
    } else if (val.length < 7) {
        newVal = val.substring(0, 4) + '-' + val.substring(4);
    } else {
        newVal = val.substring(0, 4) + '-' + val.substring(4, 6) + '-' + val.substring(6, 8);
    }
    if (oldVal !== newVal) {
        target.value = newVal;
        if (cursor !== null && cursor !== undefined) {
            let adj = newVal.length - oldVal.length;
            target.setSelectionRange(cursor + adj, cursor + adj);
        }
    }
}
window.autoHyphenDate = autoHyphenDate;
function updateAddButtonsVisibility() {
    let anyChecked = false;
    const entries = document.querySelectorAll('.insurance-entry');
    entries.forEach(entry => {
        const activeTypeSel = entry.querySelector('input[name="보험종류"]');
        const activeType = activeTypeSel ? activeTypeSel.value : '장기보험';
        const activePanel = activeType === '자동차보험' ? entry.querySelector('[id^="ins-car-"]') : entry.querySelector('[id^="ins-longterm-"]');
        const cb = activePanel ? activePanel.querySelector('.diff-cb') : entry.querySelector('.diff-cb');
        
        const specialBtns = entry.querySelector('.special-add-buttons');
        if (cb && cb.checked) {
            anyChecked = true;
            if (specialBtns) specialBtns.style.display = 'flex';
        } else {
            if (specialBtns) specialBtns.style.display = 'none';
        }
    });
    const defaultBtn = document.getElementById('default-add-button');
    if (defaultBtn) defaultBtn.style.display = anyChecked ? 'none' : 'block';
}
function toggleInsuredFields(cb, skipPrompt = false) {
    const box = cb.closest('.insured-person-card');
    box.querySelector('.insured-extra-panel').style.display = cb.checked ? 'block' : 'none';
    box.querySelector('.insured-basic-panel').style.display = cb.checked ? 'none' : 'block';
    
    if (cb.checked) {
        const contractorInput = box.querySelector('input[name="계약자"], input[name="차_계약자"]');
        const insuredInput = box.querySelector('input[name="피보험자"], input[name="차_피보험자"]');
        const customerNameInput = document.querySelector('input[name="고객명"]');
        if (contractorInput && customerNameInput && (!contractorInput.value || contractorInput.dataset.autoSynced === "true")) {
              contractorInput.value = customerNameInput.value.trim();
              contractorInput.dataset.autoSynced = "true";
          }
        if (insuredInput && customerNameInput && insuredInput.value === customerNameInput.value.trim()) {
            insuredInput.value = "";
        }
    }
    
    const entry = cb.closest('.insurance-entry');
    if (cb.checked) {
        if (!skipPrompt) { showCustomConfirm("피보험자를 새로운 관리고객(가족)으로 등록하시겠습니까?\n\n(※ 계약자 등록 이후 피보험자 등록폼이 뜹니다.)", () => { if (entry) entry.dataset.queueFamily = "true"; }, () => { if (entry) entry.dataset.queueFamily = "false"; }); } else { if (entry) entry.dataset.queueFamily = "false"; } } else {
        if (entry) entry.dataset.queueFamily = "false";
    }
    if (typeof updateAddButtonsVisibility === 'function') updateAddButtonsVisibility();
}
function togglePayFields(selectElem) {
    const entry = selectElem.closest(".insurance-entry") || selectElem.parentElement.parentElement.parentElement;
    const cardFields = entry.querySelector(".pay-card-fields");
    const bankFields = entry.querySelector(".pay-bank-fields");
    
    if (cardFields) cardFields.style.display = selectElem.value === "카드" ? "flex" : "none";
    if (bankFields) bankFields.style.display = (selectElem.value === "자동이체" || selectElem.value === "계좌이체" || selectElem.value === "가상계좌") ? "flex" : "none";
}
window.toggleCarPayFields = function(selectElem, insCount) {
    const cardFields = document.getElementById("car-pay-card-" + insCount);
    const bankFields = document.getElementById("car-pay-bank-" + insCount);
    if (cardFields) cardFields.style.display = selectElem.value === "카드" ? "flex" : "none";
    if (bankFields) bankFields.style.display = (selectElem.value === "자동이체" || selectElem.value === "계좌이체" || selectElem.value === "가상계좌") ? "flex" : "none";
};

window.updateCompanyList = function(selectEl, targetId) {
    const val = selectEl.value;
    const target = document.getElementById(targetId);
    if (!target) return;
    target.innerHTML = "<option value=\"\">선택</option>";
    let arr = [];
    if (val === "생명보험") arr = ["삼성생명","한화생명","교보생명","농협생명","메트라이프","KDB생명","DB생명","흥국생명","동양생명","미래에셋생명","라이나생명","푸폰현대생명","신한라이프","ABL생명","IM라이프","KB라이프","IBK연금보험","처브라이프","카디프생명","하나생명","AIA생명"];
    else if (val === "손해보험") arr = ["삼성화재","메리츠화재","DB손해보험","KB손해보험","현대해상","한화손해보험","롯데손해보험","흥국화재","하나손해보험","NH농협손해보험","라이나손보","AIG손보","MG손해보험"];
    arr.forEach(c => {
        target.innerHTML += "<option value=\"" + c + "\">" + c + "</option>";
    });
};

function addAlrilRow(btn) {
    const tbody = btn.closest('.alril-section').querySelector('.alril-tbody');
    const tr = document.createElement('div');
    tr.className = "alril-card";
    tr.style.cssText = "border: 1px solid #e2e8f0; border-radius: 8px; padding: 15px; background: #fff; position: relative;";
    tr.innerHTML = `
        <button type="button" onclick="this.closest('.alril-card').remove()" style="position: absolute; right: 8px; top: 8px; background: #fee2e2; color: #ef4444; border: none; border-radius: 4px; font-size: 11px; padding: 4px 8px; font-weight: 700; cursor: pointer;">삭제</button>
        <div style="display: flex; flex-direction: column; gap: 12px; margin-top: 8px;">
            <div class="input-field" style="margin:0;">
                <label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">병명</label>
                <input type="text" name="알릴_병명" style="padding:8px; font-size:13px; width:100%; box-sizing:border-box; border:1px solid #cbd5e1; border-radius:4px;" placeholder="예: 고혈압">
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                <div class="input-field" style="margin:0;">
                    <label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">치료 시작일</label>
                    <div style="position:relative; width:100%; display:flex; align-items:center;">
    <input type="text" name="알릴_시작일" maxlength="10" placeholder="YYYY-MM-DD" oninput="autoHyphenDate(this)" style="padding:8px 32px 8px 8px; font-size:13px; width:100%; box-sizing:border-box; border:1px solid #cbd5e1; border-radius:4px;">
    <input type="date" tabindex="-1" style="position:absolute; right:4px; width:24px; height:24px; opacity:0; cursor:pointer; z-index:2;" onchange="const txt = this.previousElementSibling; txt.value = this.value; txt.dispatchEvent(new Event('input'));">
    <i class="fa-regular fa-calendar" style="position:absolute; right:8px; color:#64748b; font-size:14px; pointer-events:none; z-index:1;"></i>
</div>
                </div>
                <div class="input-field" style="margin:0;">
                    <label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">치료 종료일</label>
                    <div style="position:relative; width:100%; display:flex; align-items:center;">
    <input type="text" name="알릴_종료일" maxlength="10" placeholder="YYYY-MM-DD" oninput="autoHyphenDate(this)" style="padding:8px 32px 8px 8px; font-size:13px; width:100%; box-sizing:border-box; border:1px solid #cbd5e1; border-radius:4px;">
    <input type="date" tabindex="-1" style="position:absolute; right:4px; width:24px; height:24px; opacity:0; cursor:pointer; z-index:2;" onchange="const txt = this.previousElementSibling; txt.value = this.value; txt.dispatchEvent(new Event('input'));">
    <i class="fa-regular fa-calendar" style="position:absolute; right:8px; color:#64748b; font-size:14px; pointer-events:none; z-index:1;"></i>
</div>
                </div>
            </div>
            <div class="input-field" style="margin:0;">
                <label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">치료 병원</label>
                <input type="text" name="알릴_병원" style="padding:8px; font-size:13px; width:100%; box-sizing:border-box; border:1px solid #cbd5e1; border-radius:4px;" placeholder="병원명 입력">
            </div>
            <div>
                <label style="font-size:12px; margin-bottom:8px; font-weight:700; display:block;">치료 내용</label>
                <div style="display: flex; gap: 15px; flex-wrap: wrap;">
                    <label style="display:flex; align-items:center; gap:4px; font-size:12px; cursor:pointer;"><input type="checkbox" name="알릴_치료">치료</label>
                    <label style="display:flex; align-items:center; gap:4px; font-size:12px; cursor:pointer;"><input type="checkbox" name="알릴_투약">투약</label>
                    <label style="display:flex; align-items:center; gap:4px; font-size:12px; cursor:pointer;"><input type="checkbox" name="알릴_입원">입원</label>
                    <label style="display:flex; align-items:center; gap:4px; font-size:12px; cursor:pointer;"><input type="checkbox" name="알릴_수술">수술</label>
                    <label style="display:flex; align-items:center; gap:4px; font-size:12px; cursor:pointer;"><input type="checkbox" name="알릴_정밀검사">정밀검사</label>
                </div>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                <div class="input-field" style="margin:0;">
                    <label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">재발 경험</label>
                    <select name="알릴_재발" style="padding:8px; font-size:13px; width:100%; border:1px solid #cbd5e1; border-radius:4px;">
                        <option value=""></option><option value="O">있음(O)</option><option value="X">없음(X)</option>
                    </select>
                </div>
                <div class="input-field" style="margin:0;">
                    <label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">완치 여부</label>
                    <select name="알릴_완치" style="padding:8px; font-size:13px; width:100%; border:1px solid #cbd5e1; border-radius:4px;">
                        <option value=""></option><option value="O">완치(O)</option><option value="X">미완치(X)</option>
                    </select>
                </div>
            </div>
        </div>
    `;
    tbody.appendChild(tr);
}

function removeLastAlrilRow(btn) {
    const tbody = btn.closest('.alril-section').querySelector('.alril-tbody');
    if (tbody.children.length > 0) {
        tbody.lastElementChild.remove();
    }
}

function setInsuranceColumnState(isCollapsed) {
    // TH widths remain completely FIXED to prevent the table from shifting horizontally.
    
    const insContents = document.querySelectorAll('.ins-pool-content');
    insContents.forEach(el => {
        el.style.display = isCollapsed ? 'none' : 'flex';
    });
    
    const collapsedLabels = document.querySelectorAll('.ins-pool-collapsed-label');
    collapsedLabels.forEach(el => {
        el.style.display = isCollapsed ? 'block' : 'none';
    });
}

function checkAnyAccordionOpen() {
    const accs = document.querySelectorAll('.accordion-row');
    for(let i=0; i<accs.length; i++) {
        if(accs[i].style.display !== 'none' && accs[i].style.display !== '') return true;
    }
    return false;
}

function toggleAcc(id, type) {
  const row = document.getElementById(`detail-row-${id}`);
  const main = document.getElementById(`row-${id}`);
  const panes = row.querySelectorAll('.acc-pane');
  const btns = main.querySelectorAll('.detail-btn');
  const target = document.getElementById(`cont-${id}-${type}`);
  
  if (row.style.display !== 'none' && row.style.display !== '' && target.style.display === 'block') { 
      row.style.display = 'none'; 
      btns.forEach(b => b.classList.remove('active')); 
      if (main) main.classList.remove('active-row');
      row.classList.remove('active-row');
  } else { 
      row.style.display = window.innerWidth <= 768 ? 'block' : 'table-row'; 
      panes.forEach(p => p.style.display = 'none'); 
      target.style.display = 'block'; 
      btns.forEach(b => b.classList.remove('active'));
      if (main) main.classList.add('active-row');
      row.classList.add('active-row');
  
  const info1Btn = main.querySelector('.detail-info1-btn');
const info2Btn = main.querySelector('.detail-info2-btn');
const insBtn = main.querySelector('.detail-ins-btn');
const memoBtn = main.querySelector('.detail-memo-btn');
const allBtn = main.querySelector('.detail-all-btn');

if(type === 'info1' && info1Btn) info1Btn.classList.add('active');
else if(type === 'info2' && info2Btn) info2Btn.classList.add('active');
else if(type === 'gaip' && insBtn) insBtn.classList.add('active'); 
else if(type === 'teugi' && memoBtn) memoBtn.classList.add('active'); 
else if(type === 'all' && allBtn) allBtn.classList.add('active');
}
}
function printCustomerReport(rowId) {
const client = globalCustomerData.find(c => String(c["고객번호"]) === String(rowId));
if (!client) {
showCustomAlert(" 오류", "고객 정보를 찾을 수 없습니다.");
return;
}

const getVal = (col) => client[col] || "-";
const jRaw = getVal('주민번호');
let jMask = jRaw;

let insList = getGlobalInsuranceList(client, true);

let insRowsHtml = '';
insList.forEach((ins, idx) => {
let payMethod = ins.결제방식 || ins.차_결제방식 || ins.paymentMethod || ins.payment || "-";
let payInfo = ins.결제정보 || ins.차_결제정보 || ins.payInfo || "";
if (!payInfo && payMethod) {
if (payMethod === "카드" && (ins.카드번호 || ins.차_카드번호)) {
payInfo = `${ins.카드번호 || ins.차_카드번호 || ""} / ${ins.유효기간 || ins.차_유효기간 || ""}`;
} else if ((payMethod === "자동이체" || payMethod === "가상계좌") && (ins.은행명 || ins.차_은행명)) {
payInfo = `${ins.은행명 || ins.차_은행명 || ""} / ${ins.계좌번호 || ins.차_계좌번호 || ""}`;
}
}

let alrilHtml = "";
let alrilRows = ins.알릴의무사항 || ins.alril || [];
if (typeof alrilRows === "string") {
alrilHtml = `<div style="white-space: pre-line; color: #4e5968; font-size:12px;">${alrilRows}</div>`;
} else if (Array.isArray(alrilRows) && alrilRows.length > 0) {
alrilHtml = `
             <table class="print-table" style="margin-top: 5px; font-size: 11px;">
                 <thead>
                     <tr>
                         <th>병명</th>
                         <th>치료기간</th>
                         <th>치료병원</th>
                         <th>치료내용</th>
                         <th style="width: 40px; text-align: center;">재발</th>
                         <th style="width: 40px; text-align: center;">완치</th>
                     </tr>
                 </thead>
                 <tbody>
                     ${alrilRows.map(row => {
                         let checks = [];
                         if (row.treatment) checks.push("치료");
                         if (row.medication) checks.push("투약");
                         if (row.admission) checks.push("입원");
                         if (row.surgery) checks.push("수술");
                         if (row.biopsy) checks.push("정밀");
                         return `
                             <tr>
                                 <td>${row.disease || "-"}</td>
                                 <td>${row.startDate || "-"} ~ ${row.endDate || "-"}</td>
                                 <td>${row.hospital || "-"}</td>
                                 <td>${checks.join(", ") || "-"}</td>
                                 <td style="text-align: center;">${row.relapse || "-"}</td>
                                 <td style="text-align: center;">${row.cured || "-"}</td>
                             </tr>
                         `;
                     }).join("")}
                 </tbody>
             </table>
         `;
} else {
alrilHtml = `<span style="color:#666; font-size:12px;">기록 없음</span>`;
}

insRowsHtml += `
         <div class="print-section" style="margin-top: 15px; border-top: 1px dashed #ccc; padding-top: 15px;">
             <h4 style="margin: 0 0 10px 0; color: #113f67;"> 가입 보험 #${idx + 1}: ${ins.보험사명 || ins.company || ""} / ${ins.상품명 || ins.product || ""}</h4>
             <table class="print-table">
                 <tr>
                     <th width="15%">보장내용</th>
                     <td width="35%">${ins.가입내역 || ins.type || "-"}</td>
                     <th width="15%">피보험자</th>
                     <td width="35%">${ins.피보험자 || ins.insuredName || ins.insured || "-"}</td>
                 </tr>
                 <tr>
                     <th>납기/만기</th>
                     <td>${ins.납입기간 || ins.payPeriod || "-"} / ${ins.갱신일 || ins.expireDate || "-"}</td>
                     <th>보험료</th>
                     <td>${ins.보험료 || ins.premium ? Number(ins.보험료 || ins.premium).toLocaleString() + " 원" : "-"}</td>
                 </tr>
                 <tr>
                     <th>결제정보</th>
                     <td>${payMethod} ${payInfo ? `/ ${payInfo}` : ""}</td>
                     <th>체결일/결제일</th>
                     <td>${ins.체결일 || ins.date || "-"} ${(() => { let isC = ins["보험종류"] === "자동차보험" || ins["보험종류"] === "자동차" || ins["보험분류"] === "자동차" || ins["보험분류"] === "이륜차"; return isC ? "" : " / " + (ins.결제일 || ins.payDate || "-"); })()}</td>
                 </tr>
                 <tr>
                     <th>알릴의무사항</th>
                     <td colspan="3">${alrilHtml}</td>
                 </tr>
             </table>
         </div>
     `;
});

const agentName = sessionStorage.getItem('W_AGENT_NAME') || '';
const printWindow = window.open('', '_blank', 'width=850,height=900');

const htmlContent = `
 <!DOCTYPE html>
 <html>
 <head>
     <meta charset="UTF-8">
     <title>고객 정보 보고서 - ${getVal('고객명')}</title>
     <style>
         body { font-family: 'Malgun Gothic', 'Apple SD Gothic Neo', sans-serif; color: #333; line-height: 1.5; padding: 20px; }
         .print-header { text-align: center; margin-bottom: 25px; border-bottom: 2px solid #113f67; padding-bottom: 15px; }
         .print-header h1 { margin: 0; color: #113f67; font-size: 26px; }
         .print-header p { margin: 5px 0 0 0; color: #666; font-size: 13px; }
         .print-table { width: 100%; border-collapse: collapse; margin-bottom: 15px; }
         .print-table th, .print-table td { border: 1px solid #ccc; padding: 6px 10px; text-align: left; font-size: 12px; }
         .print-table th { background-color: #f2f5f8; font-weight: bold; color: #113f67; }
         .section-title { font-size: 15px; font-weight: bold; color: #113f67; margin: 20px 0 8px 0; border-left: 4px solid #113f67; padding-left: 8px; }
         .memo-box { border: 1px solid #ccc; background-color: #fafafa; padding: 12px; font-size: 12px; white-space: pre-wrap; min-height: 60px; }
         @media print {
             body { padding: 0; }
             .no-print { display: none; }
         }
     </style>
 </head>
 <body>
     <div class="print-header">
         <h1>고객 정보 종합 보고서</h1>
         <p>WERACLE CRM | 담당 설계사: ${agentName} | 출력일시: ${new Date().toLocaleString()}</p>
     </div>

     <div class="no-print" style="text-align: right; margin-bottom: 20px;">
         <button onclick="window.print();" style="background:#113f67; color:#fff; border:none; padding:8px 16px; font-size:13px; font-weight:bold; cursor:pointer; border-radius:4px;">프린트 실행</button>
         <button onclick="window.close();" style="background:#f1f5f9; color:#333; border:1px solid #ccc; padding:8px 16px; font-size:13px; font-weight:bold; cursor:pointer; border-radius:4px; margin-left:10px;">창 닫기</button>
     </div>

     <div class="section-title"> 1차 기본 정보</div>
     <table class="print-table">
         <tr>
             <th width="15%">고객번호</th>
             <td width="35%"><strong>${getVal('고객번호')}번</strong></td>
             <th width="15%">고객명</th>
             <td width="35%">${getVal('고객명')} (${getVal('상태')})</td>
         </tr>
         <tr>
             <th>폰번호</th>
             <td>${formatPhone(getVal('폰번호'))}</td>
             <th>주민번호</th>
             <td>${jMask}</td>
         </tr>
         <tr>
             <th>나이/성별</th>
             <td>${client["나이"] ? client["나이"] + "세" : "-"} / ${getVal('성별')}</td>
             <th>직업(상세업무)</th>
             <td>${getVal('직업')} ${getVal('상세업무') !== '-' ? '(' + getVal('상세업무') + ')' : ''}</td>
         </tr>
         <tr>
             <th>생일/상령일</th>
             <td>${getVal('생일')} / ${getVal('상령일')}</td>
             <th>사업여부</th>
             <td>${getVal('사업여부') === 'Y' || getVal('사업여부') === 'on' || getVal('사업여부') === '사업자' ? '사업자' : (getVal('사업여부') || '비사업자(개인)')}</td>
         </tr>
         <tr>
             <th>상세주소</th>
             <td colspan="3">${getVal('주소')}</td>
         </tr>
     </table>

     <div class="section-title"> 터치인사이트</div>
     <table class="print-table">
         <tr>
             <th width="15%">가족사항</th>
             <td width="35%">${getVal('가족사항')}</td>
             <th width="15%">운전여부</th>
             <td width="35%">${getVal('운전여부')} / ${getVal('차량용도') || getVal('차종류')}</td>
         </tr>
         <tr>
             <th>반려동물</th>
             <td>${getVal('반려동물')} ${getVal('동물이름') && getVal('동물이름') !== '-' ? '(' + getVal('동물이름') + ')' : ''}</td>
             <th>동물등록번호</th>
             <td>${getVal('코드')}</td>
         </tr>
         <tr>
             <th>터치인사이트</th>
             <td colspan="3">${getVal('터치인사이트')}</td>
         </tr>
     </table>

     <div class="section-title"> 보험 계약 및 알릴의무 내역 (${insList.length}건)</div>
     ${insRowsHtml}

     <div class="section-title"> 상담 특이사항 / 메모</div>
     <div class="memo-box">${getVal('특이사항') || '기록된 내용이 없습니다.'}</div>

     <script>
         window.onload = function() {
    alert(' 캐시가 정상적으로 지워졌습니다! 이제 버튼들을 눌러보세요.');
             setTimeout(function() {
                 window.print();
             }, 300);
         }
     <\/script>
 </body>
 </html>
 `;

printWindow.document.write(htmlContent);
printWindow.document.close();
}
function fallbackCopyTextToClipboard(text) {
var textArea = document.createElement("textarea");
textArea.value = text;
textArea.style.top = "0";
textArea.style.left = "0";
textArea.style.position = "fixed";
document.body.appendChild(textArea);
textArea.focus();
textArea.select();
try {
document.execCommand('copy');
showCustomAlert("복사 완료", "클립보드에 복사되었습니다.");
} catch (err) {
console.error('Fallback: Oops, unable to copy', err);
}
document.body.removeChild(textArea);
}
function copyCustomerInfo(btn, name, jumin, phone, address, job, mask = false) {
    const formattedJumin = formatJumin(jumin, mask) || jumin;
    const text = `고객명: ${name}\n주민번호: ${formattedJumin}\n연락처: ${phone}\n주소: ${address}\n직업: ${job}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => {
            showCustomAlert("복사 완료", mask ? "전달용 정보(마스킹)가 복사되었습니다." : "전달용 정보가 복사되었습니다.");
        }).catch(() => {
            fallbackCopyTextToClipboard(text);
        });
    } else {
        fallbackCopyTextToClipboard(text);
    }
}

// [신규] 전달용 복사 미니 팝오버 메뉴 열기 (전체 / 마스킹 선택)
function openCopyCustomerMenu(e, btn, name, jumin, phone, address, job) {
    if (e) {
        e.stopPropagation();
        e.preventDefault();
    }
    let menu = document.getElementById("crmCopyCustomerMenu");
    if (!menu) {
        menu = document.createElement("div");
        menu.id = "crmCopyCustomerMenu";
        menu.style.cssText = "position:fixed; z-index:999999; background:#ffffff; border:1px solid #cbd5e1; border-radius:12px; box-shadow:0 10px 25px -5px rgba(15,23,42,0.18), 0 8px 10px -6px rgba(15,23,42,0.1); padding:6px; min-width:230px; display:none; flex-direction:column; gap:2px; font-family:inherit;";
        document.body.appendChild(menu);

        document.addEventListener("click", function(ev) {
            const m = document.getElementById("crmCopyCustomerMenu");
            if (m && m.style.display !== "none" && !m.contains(ev.target)) {
                m.style.display = "none";
                m._activeBtn = null;
            }
        });
        window.addEventListener("resize", function() {
            const m = document.getElementById("crmCopyCustomerMenu");
            if (m) { m.style.display = "none"; m._activeBtn = null; }
        });
        window.addEventListener("scroll", function() {
            const m = document.getElementById("crmCopyCustomerMenu");
            if (m) { m.style.display = "none"; m._activeBtn = null; }
        }, true);
    }

    if (menu.style.display === "flex" && menu._activeBtn === btn) {
        menu.style.display = "none";
        menu._activeBtn = null;
        return;
    }
    menu._activeBtn = btn;
    menu._copyData = { btn, name, jumin, phone, address, job };

    menu.innerHTML = `
        <button type="button" onclick="executeCustomerCopy(false)" style="display:flex; align-items:center; gap:10px; padding:9px 12px; border-radius:8px; border:none; background:transparent; cursor:pointer; width:100%; text-align:left; transition:background 0.15s;" onmouseover="this.style.background='#f1f5f9'" onmouseout="this.style.background='transparent'">
            <div style="width:30px; height:30px; border-radius:8px; background:#eff6ff; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                <i class="fa-solid fa-id-card" style="color:#2563eb; font-size:14px;"></i>
            </div>
            <div style="display:flex; flex-direction:column; line-height:1.35;">
                <span style="font-weight:700; font-size:13px; color:#1e293b;">전체 복사</span>
                <span style="font-size:11px; color:#64748b;">주민번호 전체 포함 (13자리)</span>
            </div>
        </button>
        <div style="height:1px; background:#f1f5f9; margin:2px 4px;"></div>
        <button type="button" onclick="executeCustomerCopy(true)" style="display:flex; align-items:center; gap:10px; padding:9px 12px; border-radius:8px; border:none; background:transparent; cursor:pointer; width:100%; text-align:left; transition:background 0.15s;" onmouseover="this.style.background='#f8fafc'" onmouseout="this.style.background='transparent'">
            <div style="width:30px; height:30px; border-radius:8px; background:#ecfdf5; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                <i class="fa-solid fa-user-shield" style="color:#059669; font-size:14px;"></i>
            </div>
            <div style="display:flex; flex-direction:column; line-height:1.35;">
                <span style="font-weight:700; font-size:13px; color:#1e293b;">마스킹 복사</span>
                <span style="font-size:11px; color:#64748b;">주민번호 뒷자리 마스킹 (******)</span>
            </div>
        </button>
    `;

    menu.style.display = "flex";
    const rect = btn.getBoundingClientRect();
    const menuWidth = 230;
    let left = rect.right - menuWidth;
    if (left < 10) left = rect.left;
    if (left + menuWidth > window.innerWidth - 10) {
        left = window.innerWidth - menuWidth - 10;
    }
    let top = rect.bottom + 6;
    if (top + 130 > window.innerHeight) {
        top = Math.max(10, rect.top - 130 - 6);
    }
    menu.style.left = Math.round(left) + "px";
    menu.style.top = Math.round(top) + "px";
}

function executeCustomerCopy(mask) {
    const menu = document.getElementById("crmCopyCustomerMenu");
    if (!menu || !menu._copyData) return;
    const { btn, name, jumin, phone, address, job } = menu._copyData;
    copyCustomerInfo(btn, name, jumin, phone, address, job, mask);
    menu.style.display = "none";
    menu._activeBtn = null;
}
window.openCopyCustomerMenu = openCopyCustomerMenu;
window.executeCustomerCopy = executeCustomerCopy;
function copyT(t) { 
if (navigator.clipboard && navigator.clipboard.writeText) {
navigator.clipboard.writeText(t).then(() => {
showCustomAlert("복사 완료", "클립보드에 복사되었습니다.");
}).catch(() => {
fallbackCopyTextToClipboard(t);
});
} else {
fallbackCopyTextToClipboard(t);
}
}
// ==========================================
// 11. 모달 팝업 및 알림 헬퍼 구현
// ==========================================
function showLoading(visible, title, desc) {
    const loader = document.getElementById("crm-loader");
    if (loader) loader.style.display = "none";
}
window.showLoading = showLoading;
function openCustomPrompt(mode, title, desc) {
const modal = document.getElementById("customPromptModal");
modal.setAttribute("data-mode", mode);
document.getElementById("promptTitle").innerText = title;
document.getElementById("promptDesc").innerText = desc;
document.getElementById("promptCustIdInput").value = "";

const searchInput = document.getElementById("promptSearchNameInput");
if (searchInput) searchInput.value = "";
const searchResult = document.getElementById("promptSearchResult");
if (searchResult) {
searchResult.innerHTML = "";
searchResult.style.display = "none";
}


      modal.style.display = "flex"; setTimeout(() => modal.classList.add("active"), 10);

}
function closeCustomPrompt() {
document.getElementById("customPromptModal").style.display = "none";
}
function openChangeIdModal() {
document.getElementById("oldIdInput").value = "";
document.getElementById("newIdInput").value = "";
document.getElementById("changeIdModal").style.display = "flex";
}
function openClaimModal() {
showCustomAlert(" 정보", "보험금 청구 기능은 준비 중입니다.");
}
function submitCustomPrompt() {
const modal = document.getElementById("customPromptModal");
const mode = modal.getAttribute("data-mode");
const custId = document.getElementById("promptCustIdInput").value.trim();
if (!custId) {
showCustomAlert(" 경고", "고객 번호를 입력해 주세요.");
return;
}
const client = globalCustomerData.find(c => String(c["고객번호"]) === String(custId));
if (!client) {
showCustomAlert(" 조회 실패", `입력한 고객 번호 [${custId}] 에 해당하는 고객이 없습니다.`);
return;
}
closeCustomPrompt();
if (mode === "edit") {
openEditMode(custId);
} else if (mode === "family") {
loadCustomerForFamily(custId);
} else if (mode === "delete") {
confirmDeleteClient(custId, client["고객명"], client.rowNumber);
}
}
async function deleteCustomerMemo(rowId) {
if (!confirm("정말 이 상담 메모를 삭제하시겠습니까?")) return;

if (!isDemoMode) {
const token = await ensureValidToken();
if (!token) { window.isSubmittingCrm = false;
  return false;
  } 
  }

showLoading(true);
try {
const client = globalCustomerData.find(c => String(c["고객번호"]) === String(rowId));
if (!client) {
throw new Error("고객 정보를 찾을 수 없습니다.");
}

client["특이사항"] = "";

if (isDemoMode) {
const targetIdx = globalCustomerData.findIndex(c => String(c["고객번호"]) === String(rowId));
if (targetIdx !== -1) {
globalCustomerData[targetIdx]["특이사항"] = "";
}
localStorage.setItem("demo_crm_data", JSON.stringify(globalCustomerData));
showCustomAlert(" 메모 삭제", "상담 메모가 삭제되었습니다.");
renderTable();
} else {
if (!client.rowNumber) {
throw new Error("고객의 행 번호를 찾을 수 없습니다.");
}
const memoSheet = client.sheetName || sheetName || "weraclecrm";
const memoHeaders = (window.sheetActualHeadersMap && window.sheetActualHeadersMap[memoSheet])
  ? window.sheetActualHeadersMap[memoSheet]
  : getCrmHeaders(memoSheet);
let memoColIdx = memoHeaders.indexOf("특이사항");
if (memoColIdx === -1) memoColIdx = memoHeaders.indexOf("메모");
if (memoColIdx === -1) throw new Error("시트에서 '특이사항' 열을 찾을 수 없습니다.");
let memoColLtr = "";
for (let tmp = memoColIdx; tmp >= 0; tmp = Math.floor(tmp / 26) - 1) {
  memoColLtr = String.fromCharCode((tmp % 26) + 65) + memoColLtr;
}
const rangeStr = `'${memoSheet}'!${memoColLtr}${client.rowNumber}`;
await gapi.client.sheets.spreadsheets.values.update({
spreadsheetId: spreadsheetId,
range: rangeStr,
valueInputOption: "RAW",
resource: { values: [[""]] }
});
showCustomAlert(" 메모 삭제", "상담 메모가 삭제되었습니다.");
await loadCRMData();
}
} catch (err) {
console.error("Memo delete error:", err);
showCustomAlert(" 오류", "메모 삭제 중 오류가 발생했습니다: " + err.message);
} finally { if (!window.isFamilySubmit) { showLoading(false); } }
}
function initClientDatalist() {
let datalist = document.getElementById("client-id-list");
if (!datalist) {
datalist = document.createElement("datalist");
datalist.id = "client-id-list";
document.body.appendChild(datalist);
}

if (!Array.isArray(globalCustomerData)) {
datalist.innerHTML = "";
return;
}

let html = "";
globalCustomerData.forEach(client => {
const id = client["고객번호"];
const name = client["고객명"] || "";
const phone = client["폰번호"] || "";
if (id) {
html += `<option value="${id}">${name} (${phone})</option>`;
}
});
datalist.innerHTML = html;
}
function searchClientIdByName(query, resultContainerId) {
const container = document.getElementById(resultContainerId);
if (!container) return;

if (!query || query.trim() === "") {
container.innerHTML = "";
container.style.display = "none";
return;
}

const results = globalCustomerData.filter(client => {
const name = client["고객명"] || "";
return name.toLowerCase().includes(query.toLowerCase().trim());
});

if (results.length === 0) {
container.innerHTML = "<div style='padding:6px; text-align:center;'>검색 결과가 없습니다.</div>";
container.style.display = "block";
return;
}

let html = "<div style='display:flex; flex-direction:column; gap:4px; max-height: 150px;'>";
results.forEach(client => {
const id = client["고객번호"];
const name = client["고객명"] || "";
const phone = client["폰번호"] || "";
const targetInputId = resultContainerId === "promptSearchResult" ? "promptCustIdInput" : "uploadClientId";

html += `
         <div style="padding: 6px 10px; cursor: pointer; background: #f1f5f9; border-radius: 4px; display: flex; justify-content: space-between; align-items: center; transition: background 0.2s;" 
              onmouseover="this.style.background='#e2e8f0'" 
              onmouseout="this.style.background='#f1f5f9'"
              onclick="selectSearchClient('${targetInputId}', '${id}', '${resultContainerId}')">
             <span style="font-weight: 700; color: var(--primary);">${name}</span>
             <span style="font-size: 11px; color: #64748b;">번호: <strong style="color:#4f46e5; font-size:12px;">${id}</strong> (${phone})</span>
         </div>
     `;
});
html += "</div>";

container.innerHTML = html;
container.style.display = "block";
}

function selectSearchClient(targetInputId, id, resultContainerId) {
const input = document.getElementById(targetInputId);
if (input) {
input.value = id;
if (targetInputId === "uploadClientId" && typeof lookupClientForUpload === "function") {
lookupClientForUpload();
}
}

const searchInputId = targetInputId === "promptCustIdInput" ? "promptSearchNameInput" : "uploadSearchNameInput";
const searchInput = document.getElementById(searchInputId);
if (searchInput) searchInput.value = "";

const container = document.getElementById(resultContainerId);
if (container) {
container.innerHTML = "";
container.style.display = "none";
}
}
function confirmDeleteClient(custId, name, rowNumber) {
const modal = document.getElementById("customConfirmModal");
document.getElementById("confirmMessage").innerText = `정말 [${name}] (고객번호: ${custId}) 고객의 모든 정보를 시트에서 완전히 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.`;

const okBtn = document.getElementById("confirmOkBtn");
okBtn.onclick = () => {
closeConfirmModal();
executeDelete(rowNumber, name);
};

      modal.style.display = "flex"; setTimeout(() => modal.classList.add("active"), 10);

}
function closeConfirmModal() {
document.getElementById("customConfirmModal").style.display = "none";
}
function showCustomAlert(title, message) {
const modal = document.getElementById("customAlertModal");
document.getElementById("alertTitle").innerText = title;
document.getElementById("alertMessage").innerHTML = message;

      modal.style.display = "flex"; setTimeout(() => modal.classList.add("active"), 10);

}
function closeCustomAlert() {
document.getElementById("customAlertModal").style.display = "none";
}
// ==========================================
// 12. 고객 인사이트 태그 핸들러
// ==========================================
function openInsightModal() {
document.getElementById("insightModal").style.display = "flex";
document.getElementById("insightInsInput").value = "";
document.getElementById("insightHealthInput").value = "";
}
function closeInsightModal() {
document.getElementById("insightModal").style.display = "none";
}
function addInsightTag(inputId) {
const input = document.getElementById(inputId);
let tag = input.value.trim();
if (!tag) return;

if (tag.startsWith("#")) {
tag = tag.substring(1).trim();
}
if (!tag) return;

const category = inputId === "insightInsInput" ? "ins" : "health";
const prefixedTag = `${category}:${tag}`;

if (currentInsights.includes(prefixedTag)) {
alert("이미 등록된 관심 태그입니다.");
return;
}
currentInsights.push(prefixedTag);
input.value = "";
}
function removeInsightTag(tag) {
currentInsights = currentInsights.filter(t => t !== tag);
}
function renderInsightTags() {
const container = document.getElementById("insightTagContainer");
container.innerHTML = "";

if (currentInsights.length === 0) {
container.innerHTML = `<span style="color:var(--text-muted); font-size:12px; padding: 10px 0;">등록된 관심 인사이트 해시태그가 없습니다.</span>`;
return;
}
currentInsights.forEach(tag => {
const span = document.createElement("span");
span.className = "insight-tag";
span.style.cursor = "pointer";

let displayTag = tag;
if (tag.startsWith("ins:")) {
displayTag = tag.substring(4);
span.style.background = "#e0f2fe";
span.style.color = "#0284c7";
span.style.borderColor = "#bae6fd";
} else if (tag.startsWith("health:")) {
displayTag = tag.substring(7);
span.style.background = "#f0fdf4";
span.style.color = "#16a34a";
span.style.borderColor = "#bbf7d0";
}

span.innerHTML = `#${displayTag} <span style="font-size:10px; margin-left:4px;">?</span>`;
span.onclick = () => removeInsightTag(tag);
container.appendChild(span);
});
}
function handleTagInput(e, inputId, category) {
const input = document.getElementById(inputId);
let value = input.value;

// If user typed space
if (value.includes(" ")) {
const parts = value.split(" ");
let remaining = [];
let addedAny = false;

parts.forEach((part, idx) => {
// If it's the last part and doesn't end with space, keep it in input for editing
if (idx === parts.length - 1 && value[value.length - 1] !== " ") {
remaining.push(part);
return;
}

let tag = part.trim();
if (tag.startsWith("#") && tag.length > 1) {
tag = tag.substring(1).trim();
if (tag) {
const prefixedTag = `${category}:${tag}`;
if (!currentInsights.includes(prefixedTag)) {
currentInsights.push(prefixedTag);
addedAny = true;
}
}
} else if (tag) {
remaining.push(part);
}
});

input.value = remaining.join(" ");
if (addedAny) {
}
}
}
function handleTagKeydown(e, inputId, category) {
const input = document.getElementById(inputId);
const value = input.value.trim();

if (e.key === "Enter") {
e.preventDefault(); // Prevent default modal or form submit
if (value) {
let tag = value;
if (tag.startsWith("#")) {
tag = tag.substring(1);
}
tag = tag.trim();
if (tag) {
const prefixedTag = `${category}:${tag}`;
if (!currentInsights.includes(prefixedTag)) {
currentInsights.push(prefixedTag);
} else {
alert("이미 등록된 관심 태그입니다.");
}
}
input.value = "";
}
} else if (e.key === "Backspace" && input.value === "") {
// Remove the last tag of this category
const categoryTags = currentInsights.filter(t => t.startsWith(`${category}:`));
if (categoryTags.length > 0) {
const lastTag = categoryTags[categoryTags.length - 1];
currentInsights = currentInsights.filter(t => t !== lastTag);
}
}
}
// ==========================================
// 13. 서류 업로드 모달 핸들러
// ==========================================
function openUploadModal() {
const idInput = document.getElementById("uploadClientId");
idInput.value = "";
idInput.readOnly = false;
idInput.style.background = "";

const nameInput = document.getElementById("uploadName");
nameInput.value = "";
nameInput.readOnly = false;
nameInput.style.background = "";

const resultDiv = document.getElementById("uploadClientCheckResult");
if (resultDiv) resultDiv.innerHTML = "";
document.getElementById("uploadFile").value = "";

const searchInput = document.getElementById("uploadSearchNameInput");
if (searchInput) searchInput.value = "";
const searchResult = document.getElementById("uploadSearchResult");
if (searchResult) {
searchResult.innerHTML = "";
searchResult.style.display = "none";
}

// 고객번호 찾기 영역 보이기 (일반 업로드)
const searchContainer = document.getElementById("uploadSearchContainer");
if (searchContainer) searchContainer.style.display = "block";

document.getElementById("uploadModal").style.display = "flex";
}
function openUploadModalForClient(custId, name) {
openUploadModal();

// 특정 고객 업로드 버튼으로 들어왔을 때 검색 숨김 및 읽기전용화
const searchContainer = document.getElementById("uploadSearchContainer");
if (searchContainer) searchContainer.style.display = "none";

const idInput = document.getElementById("uploadClientId");
idInput.value = custId;
idInput.readOnly = true;
idInput.style.background = "#f1f5f9";

const nameInput = document.getElementById("uploadName");
nameInput.value = name;
nameInput.readOnly = true;
nameInput.style.background = "#f1f5f9";

lookupClientForUpload();
}
function openUploadModalFromReg() {
const custId = document.getElementById("base-cust-id").value;
const name = document.querySelector("[name='고객명']").value;

if (!name.trim()) {
    alert("고객명을 먼저 입력하신 후 서류 업로드를 진행해주세요.");
    return;
}

openUploadModal();

const searchContainer = document.getElementById("uploadSearchContainer");
if (searchContainer) searchContainer.style.display = "none";

const idInput = document.getElementById("uploadClientId");
idInput.value = custId;
idInput.readOnly = true;
idInput.style.background = "#f1f5f9";

const nameInput = document.getElementById("uploadName");
nameInput.value = name;
nameInput.readOnly = true;
nameInput.style.background = "#f1f5f9";

const resultDiv = document.getElementById("uploadClientCheckResult");
if (resultDiv) {
    resultDiv.innerHTML = `<span style="color:#10b981; font-weight:800;"> 등록 화면의 고객 정보를 가져왔습니다.</span>`;
}
}
function closeUploadModal() {
document.getElementById("uploadModal").style.display = "none";
}
function lookupClientForUpload() {
const custId = document.getElementById("uploadClientId").value.trim();
const nameInput = document.getElementById("uploadName");
const resultDiv = document.getElementById("uploadClientCheckResult");

if (!resultDiv) return;

if (!custId) {
nameInput.value = "";
nameInput.readOnly = false;
nameInput.style.background = "";
resultDiv.innerHTML = "";
return;
}

const client = globalCustomerData.find(c => String(c["고객번호"]).trim() === String(custId));
if (client) {
nameInput.value = client["고객명"] || "";
nameInput.readOnly = true;
nameInput.style.background = "#f1f5f9";
resultDiv.innerHTML = `<span style="color:#10b981; font-weight:800;"> ${client["고객명"]} 고객 정보가 확인되었습니다.</span>`;
} else {
nameInput.value = "";
nameInput.readOnly = false;
nameInput.style.background = "";
resultDiv.innerHTML = `<span style="color:#f59e0b; font-weight:800;"> 미등록 고객번호입니다. 이름을 직접 입력하세요.</span>`;
}
}
async function executeUpload() {
if (window.isUploading) return;
window.isUploading = true;
const custId = document.getElementById("uploadClientId").value.trim();
const name = document.getElementById("uploadName").value.trim();
const files = document.getElementById("uploadFile").files;
if (!custId || !name) {
showCustomAlert(" 입력 누락", "고객번호와 고객명을 입력해주세요.");
window.isUploading = false;
return;
}
if (files.length === 0) {
showCustomAlert(" 파일 누락", "전송할 파일을 1개 이상 선택해주세요.");
window.isUploading = false;
return;
}
showLoading(true);
try {
if (isDemoMode) {
setTimeout(() => {
showLoading(false);
closeUploadModal();
showCustomAlert(" 업로드 완료 (데모)", `데모 모드: 실제 구글 드라이브 업로드는 생략됩니다.`);
}, 1200);
return;
}

// 토큰 유효성 사전 검증
const token = await ensureDriveToken();
if (!token) { window.isSubmittingCrm = false; return; } // 재인증 팝업이 뜬 상태

// 1. '보험서류' 폴더 조회 또는 생성
const rootFolderId = await getOrCreateFolder("보험서류", null, token);

// 2. 그 하위에 '{고객번호}_{고객명}' 폴더 조회 또는 생성
const clientFolderName = `${custId}_${name}`;
const clientFolderId = await getOrCreateFolder(clientFolderName, rootFolderId, token);

// 3. 다중 파일 업로드 루프
for (let i = 0; i < files.length; i++) {
const file = files[i];
const metadata = {
name: file.name,
parents: [clientFolderId]
};

const boundary = '314159265358979323846';
const delimiter = `\r\n--${boundary}\r\n`;
const closeDelimiter = `\r\n--${boundary}--`;

const reader = new FileReader();
const uploadPromise = new Promise((resolve, reject) => {
reader.onload = async function(e) {
const contentType = file.type || 'application/octet-stream';
const base64Data = e.target.result.split(',')[1];
const multipartRequestBody =
delimiter +
'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
JSON.stringify(metadata) +
delimiter +
'Content-Type: ' + contentType + '\r\n' +
'Content-Transfer-Encoding: base64\r\n\r\n' +
base64Data +
closeDelimiter;

try {
const uploadResp = await fetch(
'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',
{
method: 'POST',
headers: {
Authorization: `Bearer ${token}`,
'Content-Type': `multipart/related; boundary=${boundary}`
},
body: multipartRequestBody
}
);
if (uploadResp.ok) {
console.log(` 파일 [${file.name}] 업로드 성공`);
resolve(await uploadResp.json());
} else {
const errText = await uploadResp.text();
console.error(` 파일 업로드 실패 [${file.name}] status=${uploadResp.status}`, errText);
if (uploadResp.status === 401 || uploadResp.status === 403) {
reject(new Error(`AUTH_ERROR:${uploadResp.status}:${errText}`));
} else {
reject(new Error(`Upload status ${uploadResp.status}: ${errText}`));
}
}
} catch (err) {
reject(err);
}
};
reader.onerror = (err) => reject(err);
reader.readAsDataURL(file);
});

await uploadPromise;
}

showCustomAlert(" 업로드 완료", `고객 [${name}] 님의 서류 ${files.length}개가 구글 드라이브 '보험서류 > ${clientFolderName}' 폴더에 정상 업로드되었습니다.`);
closeUploadModal();
} catch (err) {
console.error("File upload error:", err);
if (err.message && err.message.startsWith('AUTH_ERROR:')) {
// 권한 에러 → Drive API 활성화 필요 안내
showCustomAlert(" 드라이브 권한 오류", 
"구글 드라이브 업로드 권한이 없습니다.<br><br>" +
"<strong>해결 방법:</strong><br>" +
"① <a href='https://console.cloud.google.com/apis/library/drive.googleapis.com' target='_blank' style='color:#3b82f6;text-decoration:underline;'>Google Cloud Console</a>에서 <strong>Drive API</strong>를 활성화하세요.<br>" +
"② 상단 '구글 시트 연동하기' 버튼으로 재로그인하세요.<br>" +
"③ 다시 업로드해 주세요."
);
invalidateCurrentToken();
} else {
showCustomAlert(" 업로드 실패", `구글 드라이브 업로드 중 오류가 발생했습니다.<br><br><small style='color:#94a3b8;word-break:break-all;'>${err.message || err}</small>`);
}
} finally { window.isUploading = false; if (!window.isFamilySubmit) { showLoading(false); } }
}
// ==========================================
// 14. 데모 모드 초기 목업 데이터 (최초 1회 실행)
// ==========================================
function getInitialMockData() { return []; }
async function ensureDriveToken() {
let token = memoryAccessToken || (function() { try { return localStorage.getItem("g_access_token"); } catch(e) { return null; } })();

if (!token) {
// 토큰 없음 → 구글 연동 안내
if (typeof gapi !== 'undefined' && gapi.client && tokenClient) {
showCustomAlert(" 구글 연동 필요", 
"서류함 기능을 사용하려면 구글 연동이 필요합니다.<br>" +
"잠시 후 구글 로그인 창이 열립니다."
);
setTimeout(() => handleAuthClick(), 1500);
showLoading(false);
return null;
}
showCustomAlert(" 로그인 필요", "구글 시트를 먼저 연동해주세요.");
showLoading(false);
return null;
}

// 토큰 만료만 간단히 체크 (scope는 검증하지 않음 - 실제 API 호출로 판단)
try {
const infoResp = await fetch(`https://www.googleapis.com/oauth2/v3/tokeninfo?access_token=${encodeURIComponent(token)}`);
if (!infoResp.ok) {
console.warn(" Token expired, status:", infoResp.status);
invalidateCurrentToken();
showCustomAlert(" 인증 만료", 
"구글 인증이 만료되었습니다.<br>" +
"상단의 <strong>'구글 시트 연동하기'</strong> 버튼을 클릭해주세요."
);
showLoading(false);
return null;
}
const info = await infoResp.json();
console.log("? Token valid. Scope:", info.scope);
if (typeof gapi !== 'undefined' && gapi.client) {
gapi.client.setToken({ access_token: token });
}
return token;
} catch (e) {
console.error("Token check network error:", e);
if (typeof gapi !== 'undefined' && gapi.client) {
gapi.client.setToken({ access_token: token });
}
return token; // 네트워크 오류시에도 일단 시도
}
}

/**
* 현재 토큰을 무효화하여 다음 인증 시 새 scope로 재동의를 유도합니다.
* 주의: spreadsheetId는 보존하여 기존 시트 연동이 끊기지 않도록 합니다.
*/
function invalidateCurrentToken() {
clearAllStoredGoogleTokens(true);
forceConsentOnNextAuth = true;
// UI 업데이트하여 '구글 시트 연동하기' 버튼 표시
try { updateAgentHeaderUI(); } catch(e) {}
console.log(" Token invalidated. 다음 인증 시 drive scope 포함 재동의 예정.");

// Supabase에 저장된 만료된 토큰도 지워줍니다.
if (window.sb && window.currentUser) {
window.sb.from('profiles')
.update({ google_access_token: null })
.eq('id', window.currentUser.id)
.then(() => console.log(" Cleared expired google_access_token in Supabase."))
.catch(e => console.warn("Failed to clear expired token in Supabase:", e));
}
}

async function getOrCreateFolder(folderName, parentId = null, token = null) {
if (!token) {
token = memoryAccessToken || (function() { try { return localStorage.getItem("g_access_token"); } catch(e) { return null; } })();
}
if (!token) {
throw new Error('AUTH_ERROR:NO_TOKEN:구글 로그인이 필요합니다.');
}

let query = `name='${folderName}' and mimeType='application/vnd.google-apps.folder' and trashed=false`;
if (parentId) {
query += ` and '${parentId}' in parents`;
}

// 1. 기존 폴더 탐색
const searchUrl = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id,name)`;
console.log(` 폴더 검색: "${folderName}" (parent: ${parentId || 'root'})`);
const searchResp = await fetch(searchUrl, {
headers: { Authorization: `Bearer ${token}` }
});
if (!searchResp.ok) {
const errBody = await searchResp.text();
console.error(`? 폴더 검색 실패 [${folderName}] status=${searchResp.status}`, errBody);
if (searchResp.status === 401 || searchResp.status === 403) {
throw new Error(`AUTH_ERROR:${searchResp.status}:${errBody}`);
}
throw new Error(`Folder search failed: status ${searchResp.status} - ${errBody}`);
}
const searchResult = await searchResp.json();
if (searchResult.files && searchResult.files.length > 0) {
console.log(`? 폴더 발견: "${folderName}" → ${searchResult.files[0].id}`);
return searchResult.files[0].id;
}

// 2. 존재하지 않는 경우 폴더 생성
console.log(` 폴더 생성: "${folderName}"`);
const metadata = {
name: folderName,
mimeType: "application/vnd.google-apps.folder"
};
if (parentId) {
metadata.parents = [parentId];
}

const createResp = await fetch('https://www.googleapis.com/drive/v3/files?fields=id', {
method: 'POST',
headers: {
Authorization: `Bearer ${token}`,
'Content-Type': 'application/json'
},
body: JSON.stringify(metadata)
});
if (!createResp.ok) {
const errBody = await createResp.text();
console.error(`? 폴더 생성 실패 [${folderName}] status=${createResp.status}`, errBody);
if (createResp.status === 401 || createResp.status === 403) {
throw new Error(`AUTH_ERROR:${createResp.status}:${errBody}`);
}
throw new Error(`Folder creation failed: status ${createResp.status} - ${errBody}`);
}
const createResult = await createResp.json();
console.log(`? 폴더 생성 완료: "${folderName}" → ${createResult.id}`);
return createResult.id;
}
async function openDriveFolder(custId, name) {
if (isDemoMode) {
window.open("https://drive.google.com/", "_blank");
return;
}

showLoading(true);
try {
// 토큰 유효성 사전 검증
const token = await ensureDriveToken();
if (!token) { window.isSubmittingCrm = false; return; }

// 1. '보험서류' 폴더 확보
const rootFolderId = await getOrCreateFolder("보험서류", null, token);

// 2. 그 하위에 '{고객번호}_{고객명}' 폴더 확보
const clientFolderName = `${custId}_${name}`;
const clientFolderId = await getOrCreateFolder(clientFolderName, rootFolderId, token);

// 3. 고객 폴더 새 창 열기
window.open(`https://drive.google.com/drive/folders/${clientFolderId}`, "_blank");
} catch (e) {
console.error("Google Drive folder operation failed", e);
if (e.message && e.message.startsWith('AUTH_ERROR:')) {
showCustomAlert(" 드라이브 권한 오류", 
"구글 드라이브 접근 권한이 없습니다.<br><br>" +
"<strong>해결 방법:</strong><br>" +
"① <a href='https://console.cloud.google.com/apis/library/drive.googleapis.com' target='_blank' style='color:#3b82f6;text-decoration:underline;'>Google Cloud Console</a>에서 <strong>Drive API</strong>를 활성화하세요.<br>" +
"② 상단 '구글 시트 연동하기' 버튼으로 재로그인하세요.<br>" +
"③ 다시 시도해 주세요."
);
invalidateCurrentToken();
} else {
showCustomAlert(" 드라이브 오류", `구글 드라이브 폴더 조회/생성에 실패했습니다.<br><br><small style='color:#94a3b8;word-break:break-all;'>${e.message || e}</small>`);
}
} finally { if (!window.isFamilySubmit) { showLoading(false); } }
}

// ==========================================
// PWA Installation Handler
// ==========================================
let deferredPrompt;
window.addEventListener('beforeinstallprompt', (e) => {
// Prevent Chrome 67 and earlier from automatically showing the prompt
e.preventDefault();
// Stash the event so it can be triggered later.
deferredPrompt = e;
// Update UI to show the install button
const installBtn = document.getElementById('pwaInstallBtn');
if (installBtn) {
installBtn.style.display = 'inline-block';
}
});

// Add click listener to the install button
document.addEventListener('DOMContentLoaded', () => {
const installBtn = document.getElementById('pwaInstallBtn');
if (installBtn) {
installBtn.addEventListener('click', async () => {
if (!deferredPrompt) return;
// Show the install prompt
deferredPrompt.prompt();
// Wait for the user to respond to the prompt
const { outcome } = await deferredPrompt.userChoice;
console.log(`User response to the install prompt: ${outcome}`);
// We've used the prompt, and can't use it again, discard it
deferredPrompt = null;
// Hide the install button
installBtn.style.display = 'none';
});
}
});

window.addEventListener('appinstalled', (evt) => {
console.log('CRM App was successfully installed.');
const installBtn = document.getElementById('pwaInstallBtn');
if (installBtn) {
installBtn.style.display = 'none';
}
});

// ==========================================
// 로그인 화면 연동 (전화번호/이메일/소셜 로그인 지원)
// ==========================================
function switchLoginTab(tab) {
const tabPhone = document.getElementById("tab-phone");
const tabEmail = document.getElementById("tab-email");
const formPhone = document.getElementById("login-form-phone");
const formEmail = document.getElementById("login-form-email");

if (tab === 'phone') {
if (tabPhone) tabPhone.classList.add("active");
if (tabEmail) tabEmail.classList.remove("active");
if (formPhone) formPhone.style.display = "block";
if (formEmail) formEmail.style.display = "none";
} else {
if (tabEmail) tabEmail.classList.add("active");
if (tabPhone) tabPhone.classList.remove("active");
if (formEmail) formEmail.style.display = "block";
if (formPhone) formPhone.style.display = "none";
}
}

async function loginWithSupabaseEmail() {
const emailInput = document.getElementById("userEmailInput");
const passwordInput = document.getElementById("userPasswordInput");
const email = emailInput ? emailInput.value.trim() : "";
const password = passwordInput ? passwordInput.value : "";

if (!email || !password) {
alert("이메일과 비밀번호를 입력해주세요.");
return;
}

showLoading(true);
try {
const { data, error } = await window.sb.auth.signInWithPassword({
email: email,
password: password
});
if (error) throw error;

console.log(" Supabase Email Sign-in successful:", data);
await updateSessionState(data.session);
toggleScreen(true);
if (!isDemoMode) {
loadGoogleLibraries();
} else {
loadCRMData();
}
} catch (err) {
console.error("Supabase Email sign-in failed:", err);
alert("로그인 실패: " + err.message);
} finally { if (!window.isFamilySubmit) { showLoading(false); } }
}

function loginWithKakao() {
window.sb.auth.signInWithOAuth({
provider: 'kakao',
options: {
redirectTo: window.location.origin + window.location.pathname
}
});
}












// --- Task 7, 8: Google Sheet Setup Function ---
window.setupGoogleSheetTab = async function(sheetType) {
if (!window.gapi || !window.gapi.client || !window.gapi.client.sheets) {
if(typeof openCustomAlert === 'function') openCustomAlert('구글 연동이 끊어졌습니다. 안전을 위해 우측 상단 메뉴에서 로그아웃 후 다시 로그인해 주세요.');
else alert('구글 연동이 끊어졌습니다. 안전을 위해 우측 상단 메뉴에서 로그아웃 후 다시 로그인해 주세요.');
return;
}
const tokenStr = (window.memoryAccessToken || localStorage.getItem('g_access_token'));
if (!tokenStr) {
if(typeof openCustomAlert === 'function') openCustomAlert('구글 연동이 끊어졌습니다. 안전을 위해 우측 상단 메뉴에서 로그아웃 후 다시 로그인해 주세요.');
else alert('구글 연동이 끊어졌습니다. 안전을 위해 우측 상단 메뉴에서 로그아웃 후 다시 로그인해 주세요.');
return;
}
const spreadsheetId = (window.spreadsheetId || localStorage.getItem('g_sheet_id'));
if (!spreadsheetId) {
if(typeof openCustomAlert === 'function') openCustomAlert('연동된 구글 시트 ID가 없습니다. 연동을 다시 확인해주세요.');
else alert('연동된 구글 시트 ID가 없습니다. 연동을 다시 확인해주세요.');
return;
}
try {
const response = await gapi.client.sheets.spreadsheets.get({ spreadsheetId: spreadsheetId });
const sheets = response.result.sheets;
const foundSheet = sheets.find(s => s.properties.title === sheetType);

if (foundSheet) {
if(typeof openCustomAlert === 'function') openCustomAlert('세팅이 되있습니다.');
else alert('세팅이 되있습니다.');
return;
}

await gapi.client.sheets.spreadsheets.batchUpdate({
spreadsheetId: spreadsheetId,
resource: { requests: [{ addSheet: { properties: { title: sheetType } } }] }
});

const headers = getCrmHeaders(sheetType);
const endCol = getCrmEndCol(sheetType);
const rangeStr = `${sheetType}!A1:${endCol}1`;

if(headers.length > 0) {
await gapi.client.sheets.spreadsheets.values.update({
spreadsheetId: spreadsheetId,
range: rangeStr,
valueInputOption: 'USER_ENTERED',
resource: { values: [headers] }
});
if(typeof openCustomAlert === 'function') openCustomAlert(sheetType + ' 탭 세팅이 완료되었습니다.');
else alert(sheetType + ' 탭 세팅이 완료되었습니다.');
}
} catch (e) {
console.error(e);
if(typeof openCustomAlert === 'function') openCustomAlert('오류가 발생했습니다: ' + e.message);
else alert('오류가 발생했습니다: ' + e.message);
}
};

window.manualSync = async function() {
    const icon = document.getElementById('icon-realtime-sync');
    if (icon) icon.classList.add('fa-spin');
    if (typeof showLoading === 'function') showLoading(true);
    try {
        if (typeof lastLoadCRMDataTime !== 'undefined') lastLoadCRMDataTime = 0;
        if (typeof isLoadingCRMData !== 'undefined') isLoadingCRMData = false;
        await loadCRMData();
        if (typeof updateAgentHeaderUI === 'function') updateAgentHeaderUI();
        if (typeof updateQuickFilterCounts === 'function') updateQuickFilterCounts();
        if (typeof renderTable === 'function') renderTable();
        
        // 부모 창(대시보드/메인)에도 최신 동기화 데이터 즉시 전송
        if (window.parent && window.parent !== window) {
            window.parent.postMessage({ type: 'syncData', data: globalCustomerData, crmContacts: window.crmContactsData || [] }, '*');
        }

        // 프로필 창이 열려있는 상태라면 최신 데이터로 실시간 리렌더링
        const pModal = document.getElementById("profileModal");
        if (pModal && (pModal.classList.contains("show") || pModal.style.display === "flex")) {
            const curPId = pModal.getAttribute("data-client-id");
            if (curPId && typeof window.openProfile === 'function') {
                window.openProfile(curPId);
            }
        }

        if (typeof showCustomAlert === 'function') {
            showCustomAlert('동기화 완료', '구글 시트의 최신 고객 정보를 성공적으로 불러왔습니다.');
        } else {
            alert('구글 시트의 최신 고객 정보를 성공적으로 불러왔습니다.');
        }
    } catch (e) {
        alert('동기화 실패: ' + e.message);
    } finally { 
        if (icon) icon.classList.remove('fa-spin');
        if (!window.isFamilySubmit && typeof showLoading === 'function') { showLoading(false); } 
    }
};



// ==========================================
// [OVERRIDE] 보험상품 등록 필드 (장기보험/자동차보험 분기 적용)
// ==========================================
function addInsuranceFields(data = null, mode = 'new') {
try {
if (!data && (mode === 'copyPerson' || mode === 'copyProduct' || mode === 'sameProd')) {
    const entries = document.querySelectorAll('.insurance-entry');
    if (entries.length > 0) {
        const lastEntry = entries[entries.length - 1];
        let lastData = {};
        const activeTypeSel = lastEntry.querySelector('input[name="보험종류"]');
        const activeType = activeTypeSel ? activeTypeSel.value : '장기보험';
        lastEntry.querySelectorAll('input, select').forEach(el => {
            if (!el.name) return;
            const inLongterm = el.closest('[id^="ins-longterm-"]');
            const inCar = el.closest('[id^="ins-car-"]');
            if (inLongterm && activeType !== '장기보험') return;
            if (inCar && activeType !== '자동차보험') return;
            lastData[el.name] = el.value;
        });
        const diffCb = lastEntry.querySelector('.diff-cb');
        lastData.differentInsured = diffCb ? diffCb.checked : false;
        const alrilRows = [];
        lastEntry.querySelectorAll('.alril-tbody .alril-card').forEach(tr => {
            const diseaseInput = tr.querySelector('input[name="알릴_병명"]');
            if (diseaseInput && diseaseInput.value.trim() !== "") {
                alrilRows.push({
                    "병명": diseaseInput.value.trim(),
                    "시작일": tr.querySelector('input[name="알릴_시작일"]') ? tr.querySelector('input[name="알릴_시작일"]').value : "",
                    "종료일": tr.querySelector('input[name="알릴_종료일"]') ? tr.querySelector('input[name="알릴_종료일"]').value : "",
                    "병원": tr.querySelector('input[name="알릴_병원"]') ? tr.querySelector('input[name="알릴_병원"]').value : "",
                    "치료": tr.querySelector('input[name="알릴_치료"]') ? tr.querySelector('input[name="알릴_치료"]').checked : false,
                    "투약": tr.querySelector('input[name="알릴_투약"]') ? tr.querySelector('input[name="알릴_투약"]').checked : false,
                    "입원": tr.querySelector('input[name="알릴_입원"]') ? tr.querySelector('input[name="알릴_입원"]').checked : false,
                    "수술": tr.querySelector('input[name="알릴_수술"]') ? tr.querySelector('input[name="알릴_수술"]').checked : false,
                    "정밀검사": tr.querySelector('input[name="알릴_정밀검사"]') ? tr.querySelector('input[name="알릴_정밀검사"]').checked : false,
                    "재발": tr.querySelector('select[name="알릴_재발"]') ? tr.querySelector('select[name="알릴_재발"]').value : "",
                    "완치": tr.querySelector('select[name="알릴_완치"]') ? tr.querySelector('select[name="알릴_완치"]').value : ""
                });
            }
        });
        if (alrilRows.length > 0) { lastData['알릴의무사항'] = alrilRows; }
        
        if (mode === 'copyPerson') {
            lastData['보험분류'] = "";
            lastData['보험사명'] = "";
            lastData['상품명'] = "";
            lastData['가입내역'] = "";
            lastData['증권번호'] = "";
            lastData['보험료'] = "";
            lastData['결제방식'] = "";
            lastData['결제일'] = "";
            lastData['카드번호'] = "";
            lastData['유효기간'] = "";
            lastData['할부개월수'] = "";
            lastData['은행명'] = "";
            lastData['계좌번호'] = "";
            lastData['예금주'] = "";
            lastData['이체일'] = "";
            lastData['체결일'] = "";
            lastData['납입기간'] = "";
            lastData['만기일'] = "";
            lastData['갱신일'] = "";
            lastData['차_보험사명'] = "";
            lastData['차_보험사'] = "";
            lastData['차_상품명'] = "";
            lastData['차_증권번호'] = "";
            lastData['차_보험료'] = "";
            lastData['차_차량번호'] = "";
            lastData['차_결제방식'] = "";
            lastData['차_카드번호'] = "";
            lastData['차_할부개월수'] = "";
            lastData['차_은행명'] = "";
            lastData['차_계좌번호'] = "";
        } else if (mode === 'copyProduct' || mode === 'sameProd') {
            lastData['피보험자'] = "";
            lastData['피보험자생년월일'] = "";
            lastData['피보험자주민번호'] = "";
            lastData['기본피보험자'] = "";
            lastData['계약자'] = "";
        }
        data = lastData;
    }
}
if (data) {
    const isAutoEdit = data.isAuto === true || data.isAuto === 'true' || data['보험종류'] === '자동차보험' || String(data['보험종류'] || '').includes('자동차') || String(data['보험분류'] || '').includes('자동차') || String(data['보험분류'] || '').includes('이륜차');
    if (isAutoEdit) {
        data['보험종류'] = '자동차보험';
    } else if (!data['보험종류']) {
        data['보험종류'] = '장기보험';
    }
}
insCount++;
const area = document.getElementById("insurance-area");
const div = document.createElement("div");
div.className = "form-section-card insurance-entry";
div.id = `ins-card-${insCount}`;

// Determine differentInsured checked state and values
const isDiff = !!(data && (data.differentInsured || (data.피보험자 && data.계약자 && data.피보험자 !== data.계약자) || (data.차_피보험자 && data.차_계약자 && data.차_피보험자 !== data.차_계약자)));
const diffChecked = isDiff ? "checked" : "";
const extraDisplay = isDiff ? "block" : "none";
const basicDisplay = isDiff ? "none" : "block";
const insuredVal = data ? (data.피보험자 || "") : "";
const basicInsuredVal = data ? (data.기본피보험자 || "") : "";
const contractorVal = data ? (data.계약자 || "") : "";

const companyVal = data ? (data.보험사명 || data.company || "") : "";
const productVal = data ? (data.상품명 || data.product || "") : "";
const typeVal = data ? (data.가입내역 || data.type || "") : "";
const dateVal = data ? (data.체결일 || data.date || "") : "";
const premiumVal = data ? (data.보험료 || data.premium || "") : "";
const payDateVal = data ? (data.결제일 || data.payDate || "") : "";
const payPeriodVal = data ? (data.납입기간 || data.payPeriod || "") : "";
const expireDateVal = data ? (data.만기일 || data.expireDate || "") : "";
const renewalDateVal = data ? (data['갱신일'] || data.renewalDate || "") : "";
const paymentMethodVal = data ? (data.결제방식 || data.paymentMethod || data.payment || "") : "";

// Payment details
let cardNoVal = "";
let cardValidVal = "";
let bankNameVal = "";
let accountNoVal = "";
if (data) {
cardNoVal = data.카드번호 || "";
cardValidVal = data.유효기간 || "";
bankNameVal = data.은행명 || "";
accountNoVal = data.계좌번호 || "";
// If paymentInfo was stored as string "Card / Valid" or "Bank / Acc", parse it
const payInfo = data.결제정보 || "";
if (payInfo && payInfo.includes("/")) {
const parts = payInfo.split("/").map(p => p.trim());
if (paymentMethodVal === "카드") {
cardNoVal = cardNoVal || parts[0];
cardValidVal = cardValidVal || parts[1];
} else if (paymentMethodVal === "자동이체") {
bankNameVal = bankNameVal || parts[0];
accountNoVal = accountNoVal || parts[1];
}
}
}

const cardDisplay = paymentMethodVal === "카드" ? "flex" : "none";
const bankDisplay = paymentMethodVal === "자동이체" ? "flex" : "none";

div.innerHTML = `
        <div class="ins-card-header" style="margin-bottom: 15px; padding-bottom: 10px; border-bottom: 2px solid #e2e8f0; display:flex; justify-content:space-between; align-items:center;">
            <div style="display:flex; align-items:center; gap:10px; flex-shrink:0;">
                <span class="shield-icon" style="font-size:18px;"></span>
                <h5 style="margin:0; font-size:16px; color:#1e293b; white-space:nowrap;">보험 정보 #${insCount}</h5>
                
                <div class="modern-ins-toggle" style="display:inline-flex; background:#f2f4f6; border-radius:4px; padding:4px; margin-left:8px;">
                    <button type="button" onclick="setModernInsType(this, ${insCount}, '장기보험')" style="border:none; border-radius:3px; padding:4px 14px; font-size:12px; font-weight:800; cursor:pointer; transition:all 0.2s; ${data && (data.보험종류 === '자동차보험' || data.보험종류 === '자동차' || data.보험분류 === '자동차' || data.보험분류 === '이륜차') ? 'background:transparent; color:#8b95a1;' : 'background:#ffffff; color:#3b82f6; box-shadow:0 1px 3px rgba(0,0,0,0.1);'}">장기보험</button>
                    <button type="button" onclick="setModernInsType(this, ${insCount}, '자동차보험')" style="border:none; border-radius:3px; padding:4px 14px; font-size:12px; font-weight:800; cursor:pointer; transition:all 0.2s; ${data && (data.보험종류 === '자동차보험' || data.보험종류 === '자동차' || data.보험분류 === '자동차' || data.보험분류 === '이륜차') ? 'background:#ffffff; color:#3b82f6; box-shadow:0 1px 3px rgba(0,0,0,0.1);' : 'background:transparent; color:#8b95a1;'}">자동차보험</button>
                </div>
                <input type="hidden" name="보험종류" id="ins-type-input-${insCount}" value="${data && (data.보험종류 === '자동차보험' || data.보험종류 === '자동차' || data.보험분류 === '자동차' || data.보험분류 === '이륜차') ? '자동차보험' : '장기보험'}">
            </div>
            <button type="button" class="del-ins-btn" onclick="removeInsuranceFields(${insCount})" style="padding:6px 12px; font-size:12px; background:#fee2e2; color:#ef4444; border:none; border-radius:4px; font-weight:700; cursor:pointer; white-space:nowrap;">삭제</button>
        </div>

        <div id="ins-longterm-${insCount}" style="display:${data && (data.보험종류 === '자동차보험' || data.보험종류 === '자동차' || data.보험분류 === '자동차' || data.보험분류 === '이륜차') ? 'none' : 'block'};">
            <div style="display:flex; gap:0; border-bottom: 2px solid #3b82f6; margin-bottom: 15px; margin-top: 5px;">
                <button type="button" class="ins-tab-btn active" onclick="switchInsTab(this, 'basic')" style="padding: 10px 20px; font-size: 13px; font-weight: 700; background: #3b82f6; color: white; border: 1px solid #3b82f6; border-bottom: none; border-radius: 4px 4px 0 0; cursor: pointer;">기본 정보</button>
                <button type="button" class="ins-tab-btn" onclick="switchInsTab(this, 'detail')" style="padding: 10px 20px; font-size: 13px; font-weight: 700; background: #f8fafc; color: #475569; border: 1px solid #cbd5e1; border-bottom: none; border-radius: 4px 4px 0 0; cursor: pointer; margin-left: 2px;">계약 및 납부 상세</button>
                <button type="button" class="ins-tab-btn" onclick="switchInsTab(this, 'alril')" style="padding: 10px 20px; font-size: 13px; font-weight: 700; background: #f8fafc; color: #475569; border: 1px solid #cbd5e1; border-bottom: none; border-radius: 4px 4px 0 0; cursor: pointer; margin-left: 2px;">알릴의무</button>
            </div>

            <div class="ins-tab-content basic-content" style="display:block;">
                
                <div class="insured-person-card" style="margin-bottom: 15px; padding-bottom: 15px; border-bottom: 1px dashed #cbd5e1;">
                    <label class="insured-toggle" style="display:flex; align-items:center; gap:8px; cursor:pointer;">
                        <input type="checkbox" class="diff-cb" onchange="toggleInsuredFields(this)" ${diffChecked}>
                        <span class="label-text" style="font-size:13px; font-weight:800; color:#475569;">계약자와 피보험자가 다릅니다.</span>
                    </label>
                    <div class="insured-extra-panel" style="display:${extraDisplay}; margin-top:10px;">
                        <div style="display:flex; gap:10px;">
                            <div class="input-field single" style="flex:1; margin:0;"><label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">계약자 성함</label><input type="text" name="계약자" value="${contractorVal}" placeholder="고객명과 다를경우" style="padding:8px; font-size:13px; width:100%; box-sizing:border-box; border:1px solid #cbd5e1; border-radius:4px;"></div>
                            <div class="input-field single" style="flex:1; margin:0;"><label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">피보험자 성함</label><input type="text" name="피보험자" value="${insuredVal}" placeholder="고객명과 다를경우" style="padding:8px; font-size:13px; width:100%; box-sizing:border-box; border:1px solid #cbd5e1; border-radius:4px;"></div>
                        </div>
                        <div class="input-field single full-width" style="margin-top: 10px;"><label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">피보험자 생년월일/주민번호</label><input type="text" name="피보험자생년월일" value="${data && data.피보험자생년월일 ? data.피보험자생년월일 : ''}" oninput="autoHyphenJumin(this)" maxlength="14" placeholder="예: 880101-1234567" style="padding:8px; font-size:13px; width:100%; box-sizing:border-box; border:1px solid #cbd5e1; border-radius:4px;"></div>
                    </div>
                    <div class="insured-basic-panel" style="display:${basicDisplay}; margin-top:10px;">
                        <div class="input-field single" style="margin:0; width:200px;"><label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">피보험자 성함</label><input type="text" name="기본피보험자" value="${basicInsuredVal}" placeholder="계약자와 동일시 생략" style="padding:8px; font-size:13px; width:100%; box-sizing:border-box; border:1px solid #cbd5e1; border-radius:4px;"></div>
                    </div>
                </div>

                <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; align-items: end; margin-bottom: 10px;">
                    <div class="input-field" style="margin:0;"><label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">생/손보 분류</label>
                        <select name="보험분류" onchange="if(typeof updateCompanyList==='function') updateCompanyList(this, 'general-company-'+${insCount});" style="width:100%; padding:8px; border-radius:4px; border:1px solid #cbd5e1; font-size:13px;">
                            <option value="" ${(!data || !data.보험분류) ? "selected" : ""}>선택</option>
                            <option value="생명보험" ${(data && data.보험분류 === "생명보험") ? "selected" : ""}>생명보험</option>
                            <option value="손해보험" ${(data && data.보험분류 === "손해보험") ? "selected" : ""}>손해보험</option>
                        </select>
                    </div>
                    <div class="input-field" style="margin:0;"><label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">보험사명</label>
                        <select name="보험사명" id="general-company-${insCount}" style="width:100%; padding:8px; border-radius:4px; border:1px solid #cbd5e1; font-size:13px;">
                            <option value="">선택</option>
                            ${companyVal ? '<option value="' + companyVal + '" selected>' + companyVal + '</option>' : ''}
                        </select>
                    </div>
                    <div class="input-field" style="grid-column: span 2; margin:0;"><label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">상품명</label><input type="text" name="상품명" value="${productVal}" placeholder="전체 상품명" style="padding:8px; font-size:13px; width:100%; box-sizing:border-box; border:1px solid #cbd5e1; border-radius:4px;"></div>
                </div>
                <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; align-items: end;">
                    <div class="input-field" style="grid-column: span 4; margin:0;"><label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">가입내역(특약)</label>
<div class="insurance-pill-container" style="display:flex; flex-wrap:wrap; gap:6px; margin-top:5px;">
    ${['운전자','자동차','바이크','펫보험','주택화재','재물보험','연금','종신','정기','진단비','주요치료비&생활비','수술비','간병&입원','치매장기요양','후유장해','치아','질병상해통합치료비','실손의료보험','종합보험','종합간편'].map(opt => {
        const isChecked = typeVal.includes(opt);
        const bg = isChecked ? '#eff6ff' : '#f1f5f9';
        const bd = isChecked ? '#3b82f6' : '#e2e8f0';
        const col = isChecked ? '#1d4ed8' : '#475569';
        return `<label style="display:flex; align-items:center; gap:4px; font-size:13px; font-weight:700; background:${bg}; padding:6px 12px; border-radius:20px; cursor:pointer; border:1px solid ${bd}; color:${col}; transition:0.2s;"><input type="checkbox" name="가입내역" value="${opt}" ${isChecked ? 'checked' : ''} style="display:none;" onchange="this.parentElement.style.background=this.checked?'#eff6ff':'#f1f5f9'; this.parentElement.style.borderColor=this.checked?'#3b82f6':'#e2e8f0'; this.parentElement.style.color=this.checked?'#1d4ed8':'#475569';"> ${opt}</label>`;
    }).join('')}
</div></div>
                    <div class="input-field" style="grid-column: span 4; margin-top:10px;">
                        <label style="font-size:12px; font-weight: 800; color: var(--primary); margin-bottom:4px; display:block;"> 서류 업로드</label>
                        <button type="button" onclick="openUploadModalFromReg()" style="background: #e2e8f0; color: #1e293b; padding: 8px 12px; border: none; border-radius: 4px; font-size: 13px; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 8px;">
                             파일 선택 및 업로드
                        </button>
                    </div>
                </div>
            </div>

            <div class="ins-tab-content detail-content" style="display:none;">
                <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; align-items: end; margin-bottom:15px;">
                    <div class="input-field" style="margin:0;"><label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">체결일</label><div style="position:relative; width:100%; display:flex; align-items:center;">
    <input type="text" name="체결일" maxlength="10" placeholder="YYYY-MM-DD" value="${dateVal}" oninput="autoHyphenDate(this); if(window.calcRenewalDate) calcRenewalDate(this, ${insCount});" onchange="if(window.calcRenewalDate) calcRenewalDate(this, ${insCount});" style="padding:8px 32px 8px 8px; font-size:13px; width:100%; box-sizing:border-box; border:1px solid #cbd5e1; border-radius:4px;">
    <input type="date" tabindex="-1" style="position:absolute; right:4px; width:24px; height:24px; opacity:0; cursor:pointer; z-index:2;" onchange="const txt = this.previousElementSibling; txt.value = this.value; txt.dispatchEvent(new Event('input')); txt.dispatchEvent(new Event('change'));">
    <i class="fa-regular fa-calendar" style="position:absolute; right:8px; color:#64748b; font-size:14px; pointer-events:none; z-index:1;"></i>
</div></div>
                    <div class="input-field" style="margin:0;"><label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">납입기간</label>
                        <select name="납입기간" style="width:100%; padding:8px; border-radius:4px; border:1px solid #cbd5e1; font-size:13px;">
                            <option value="">선택</option>
                            ${['1년납','3년납','5년납','7년납','10년납','15년납','20년납','25년납','30년납'].map(d => '<option value="' + d + '" ' + (payPeriodVal === d ? "selected" : "") + '>' + d + '</option>').join('')}
                        </select>
                    </div>
                    <div class="input-field" style="margin:0;"><label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">만기일</label>
                        <select name="만기일" onchange="if(window.calcRenewalDate) calcRenewalDate(this, ${insCount});" style="width:100%; padding:8px; border-radius:4px; border:1px solid #cbd5e1; font-size:13px;">
                            <option value="">선택</option>
                            ${['1년만기','3년만기','5년만기','7년만기','10년만기','15년만기','20년만기','25년만기','30년만기','80세만기','90세만기','100세만기'].map(d => '<option value="' + d + '" ' + (expireDateVal === d ? "selected" : "") + '>' + d + '</option>').join('')}
                        </select>
                    </div>
                    <div class="input-field" style="margin:0;"><label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">갱신일</label><div style="position:relative; width:100%; display:flex; align-items:center;">
    <input type="text" name="갱신일" maxlength="10" placeholder="YYYY-MM-DD" id="renewal-date-${insCount}" value="${renewalDateVal}" oninput="autoHyphenDate(this)" style="padding:8px 32px 8px 8px; font-size:13px; width:100%; box-sizing:border-box; border:1px solid #cbd5e1; border-radius:4px;">
    <input type="date" tabindex="-1" style="position:absolute; right:4px; width:24px; height:24px; opacity:0; cursor:pointer; z-index:2;" onchange="const txt = this.previousElementSibling; txt.value = this.value; txt.dispatchEvent(new Event('input')); txt.dispatchEvent(new Event('change'));">
    <i class="fa-regular fa-calendar" style="position:absolute; right:8px; color:#64748b; font-size:14px; pointer-events:none; z-index:1;"></i>
</div></div>
                </div>

                <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 15px; margin-top: 5px;">
                    <h6 style="margin: 0 0 12px 0; font-size: 14px; font-weight: 800; color: #1e293b;"> 결제 정보</h6>
                    <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; align-items: end;">
                        <div class="input-field" style="margin:0;"><label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">보험료(월)</label><input type="text" name="보험료" value="${premiumVal}" placeholder="숫자만" style="padding:8px; font-size:13px; width:100%; box-sizing:border-box; border:1px solid #cbd5e1; border-radius:4px;"></div>
                        <div class="input-field" style="margin:0;"><label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">결제방식</label>
                            <select name="결제방식" class="pay-method-select" onchange="togglePayFields(this)" style="width:100%; padding:8px; border-radius:4px; border:1px solid #cbd5e1; font-size:13px;">
                                <option value="">선택</option>
                                <option value="카드" ${paymentMethodVal === "카드" ? "selected" : ""}>카드</option>
                                <option value="자동이체" ${paymentMethodVal === "자동이체" ? "selected" : ""}>자동이체</option>
                            </select>
                        </div>
                        <div class="input-field" style="margin:0;"><label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">결제일</label>
                            <select name="결제일" style="width:100%; padding:8px; border-radius:4px; border:1px solid #cbd5e1; font-size:13px;">
                                <option value="">선택</option>
                                ${['5일','10일','15일','20일','25일'].map(d => '<option value="' + d + '" ' + (payDateVal === d ? "selected" : "") + '>' + d + '</option>').join('')}
                            </select>
                        </div>
                    </div>

                    <div class="input-field dynamic-pay-container" style="margin:10px 0 0 0;">
                        <div class="pay-card-fields" style="display:${cardDisplay}; gap:10px;">
                            <div style="flex:2;"><label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">카드번호</label><input type="text" name="카드번호" value="${cardNoVal}" oninput="formatCardNum(this)" maxlength="19" style="padding:8px; font-size:13px; width:100%; box-sizing:border-box; border:1px solid #cbd5e1; border-radius:4px;"></div>
                            <div style="flex:1;"><label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">유효기간</label><input type="text" name="유효기간" value="${cardValidVal}" placeholder="MM/YY" maxlength="5" style="padding:8px; font-size:13px; width:100%; box-sizing:border-box; border:1px solid #cbd5e1; border-radius:4px;"></div>
                        </div>
                        <div class="pay-bank-fields" style="display:${bankDisplay}; gap:10px;">
                            <div style="flex:1;"><label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">은행명</label><input type="text" name="은행명" value="${bankNameVal}" style="padding:8px; font-size:13px; width:100%; box-sizing:border-box; border:1px solid #cbd5e1; border-radius:4px;"></div>
                            <div style="flex:2;"><label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">계좌번호</label><input type="text" name="계좌번호" value="${accountNoVal}" style="padding:8px; font-size:13px; width:100%; box-sizing:border-box; border:1px solid #cbd5e1; border-radius:4px;"></div>
                        </div>
                    </div>
                </div>
            </div>

            <div class="ins-tab-content alril-content" style="display:none;">
                <div class="alril-section">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
                        <span style="font-size: 14px; font-weight: 800; color: #1e293b;"> 알릴의무사항 입력</span>
                        <div style="display:flex; gap: 6px;">
                            <button type="button" class="alril-btn" onclick="addAlrilRow(this)" style="display:block; background: #3b82f6; color: white; border: none; padding:6px 16px; border-radius: 4px; font-size: 12px; cursor: pointer; font-weight: 700; box-shadow: 0 1px 2px rgba(0,0,0,0.05);">+ 행 추가</button>
                        </div>
                    </div>
                    <div class="alril-tbody" style="display: flex; flex-direction: column; gap: 10px;">
                    </div>
                </div>
            </div>
        </div>

        <div id="ins-car-${insCount}" style="display:${data && (data.보험종류 === '자동차보험' || data.보험종류 === '자동차' || data.보험분류 === '자동차' || data.보험분류 === '이륜차') ? 'block' : 'none'};">
            
            <div style="display:flex; gap:0; border-bottom: 2px solid #3b82f6; margin-bottom: 15px; margin-top: 5px;">
                <button type="button" class="ins-tab-btn active" onclick="switchInsTab(this, 'basic')" style="padding: 10px 20px; font-size: 13px; font-weight: 700; background: #3b82f6; color: white; border: 1px solid #3b82f6; border-bottom: none; border-radius: 4px 4px 0 0; cursor: pointer;">기본 정보</button>
                <button type="button" class="ins-tab-btn" onclick="switchInsTab(this, 'detail')" style="padding: 10px 20px; font-size: 13px; font-weight: 700; background: #f8fafc; color: #475569; border: 1px solid #cbd5e1; border-bottom: none; border-radius: 4px 4px 0 0; cursor: pointer; margin-left: 2px;">계약 및 납부 상세</button>
            </div>

            <div class="ins-tab-content basic-content" style="display:block;">
                
                <div class="insured-person-card" style="margin-bottom: 15px; padding-bottom: 15px; border-bottom: 1px dashed #cbd5e1;">
                    <label class="insured-toggle" style="display:flex; align-items:center; gap:8px; cursor:pointer;">
                        <input type="checkbox" class="diff-cb" onchange="toggleInsuredFields(this)" ${diffChecked}>
                        <span class="label-text" style="font-size:13px; font-weight:800; color:#475569;">계약자와 피보험자가 다릅니다.</span>
                    </label>
                    <div class="insured-extra-panel" style="display:${extraDisplay}; margin-top:10px;">
                        <div style="display:flex; gap:10px;">
                            <div class="input-field single" style="flex:1; margin:0;"><label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">계약자 성함</label><input type="text" name="차_계약자" value="${contractorVal}" placeholder="고객명과 다를경우" style="padding:8px; font-size:13px; width:100%; box-sizing:border-box; border:1px solid #cbd5e1; border-radius:4px;"></div>
                            <div class="input-field single" style="flex:1; margin:0;"><label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">피보험자 성함</label><input type="text" name="차_피보험자" value="${insuredVal}" placeholder="고객명과 다를경우" style="padding:8px; font-size:13px; width:100%; box-sizing:border-box; border:1px solid #cbd5e1; border-radius:4px;"></div>
                        </div>
                        <div class="input-field single full-width" style="margin-top: 10px;"><label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">피보험자 생년월일/주민번호</label><input type="text" name="차_피보험자생년월일" value="${data && data.차_피보험자생년월일 ? data.차_피보험자생년월일 : ''}" oninput="autoHyphenJumin(this)" maxlength="14" placeholder="예: 880101-1234567" style="padding:8px; font-size:13px; width:100%; box-sizing:border-box; border:1px solid #cbd5e1; border-radius:4px;"></div>
                    </div>
                    <div class="insured-basic-panel" style="display:${basicDisplay}; margin-top:10px;">
                        <div class="input-field single" style="margin:0; width:200px;"><label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">피보험자 성함</label><input type="text" name="차_기본피보험자" value="${basicInsuredVal}" placeholder="계약자와 동일시 생략" style="padding:8px; font-size:13px; width:100%; box-sizing:border-box; border:1px solid #cbd5e1; border-radius:4px;"></div>
                    </div>
                </div>

                <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; align-items: end; margin-bottom: 10px;">
                    <div class="input-field" style="margin:0;"><label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">차량용도</label>
                        <select name="차량용도" style="width:100%; padding:8px; border-radius:4px; border:1px solid #cbd5e1; font-size:13px;" onchange="if(window.handleCarUsageChange) window.handleCarUsageChange(this, ${insCount})">
                            <option value="">선택</option>
                            <option value="개인용" ${data && data.차량용도 === "개인용" ? "selected" : ""}>개인용</option>
                            <option value="업무용" ${data && data.차량용도 === "업무용" ? "selected" : ""}>업무용</option>
                            <option value="영업용" ${data && data.차량용도 === "영업용" ? "selected" : ""}>영업용</option>
                            <option value="이륜차" ${data && data.차량용도 === "이륜차" ? "selected" : ""}>이륜차</option>
                        </select>
                    </div>
                    <div class="input-field" style="margin:0;">
                          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                              <label style="font-size:12px; font-weight:700;">보험사명</label>
                              <label id="direct-wrapper-${insCount}" style="display:${data && data.차량용도 === '이륜차' ? 'none' : 'flex'}; align-items:center; gap:4px; font-size:11px; cursor:pointer;">
                                  <input type="checkbox" name="다이렉트여부" value="다이렉트" ${data && (data.차_다이렉트여부 === '다이렉트' || data.차_다이렉트여부 === 'on' || data.다이렉트여부 === '다이렉트' || data.다이렉트여부 === 'on') ? 'checked' : ''}> 다이렉트
                              </label>
                          </div>
                          <select name="차_보험사명" style="width:100%; padding:8px; border-radius:4px; border:1px solid #cbd5e1; font-size:13px;">
                            <option value="">선택</option>
                            <option value="삼성화재" ${data && (data.차_보험사명 === "삼성화재" || data.보험사명 === "삼성화재") ? "selected" : ""}>삼성화재</option>
                            <option value="현대해상" ${data && (data.차_보험사명 === "현대해상" || data.보험사명 === "현대해상") ? "selected" : ""}>현대해상</option>
                            <option value="DB손해보험" ${data && (data.차_보험사명 === "DB손해보험" || data.보험사명 === "DB손해보험") ? "selected" : ""}>DB손해보험</option>
                            <option value="KB손해보험" ${data && (data.차_보험사명 === "KB손해보험" || data.보험사명 === "KB손해보험") ? "selected" : ""}>KB손해보험</option>
                            <option value="메리츠화재" ${data && (data.차_보험사명 === "메리츠화재" || data.보험사명 === "메리츠화재") ? "selected" : ""}>메리츠화재</option>
                        </select>
                    </div>
                    <div class="input-field" style="margin:0;"><label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">차량번호</label><input type="text" name="차량번호" value="${data && data.차량번호 ? data.차량번호 : ''}" style="padding:8px; font-size:13px; width:100%; box-sizing:border-box; border:1px solid #cbd5e1; border-radius:4px;"></div>
                    <div class="input-field" style="margin:0;"><label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">차종</label><input type="text" name="차종" value="${data && data.차종 ? data.차종 : ''}" style="padding:8px; font-size:13px; width:100%; box-sizing:border-box; border:1px solid #cbd5e1; border-radius:4px;"></div>
                </div>
                  <div id="bike-usage-wrapper-${insCount}" style="display:${data && data.차량용도 === '이륜차' ? 'block' : 'none'}; margin-bottom: 10px;">
                      <div class="input-field single full-width" style="margin:0;">
                          <label style="font-size:12px; margin-bottom:6px; font-weight:700; display:block;">이륜차 용도</label>
                          <div style="display:flex; gap:15px; font-size:13px; align-items:center; padding: 8px; border: 1px solid #cbd5e1; border-radius: 4px; background: #f8fafc;">
                              <label style="display:flex; align-items:center; gap:4px; cursor:pointer;"><input type="checkbox" name="이륜차용도" value="유상운송 배달용" onclick="if(window.checkOnlyOneBikeUsage) window.checkOnlyOneBikeUsage(this, ${insCount})" ${data && data.이륜차용도 === '유상운송 배달용' ? 'checked' : ''}> 유상운송 배달용</label>
                              <label style="display:flex; align-items:center; gap:4px; cursor:pointer;"><input type="checkbox" name="이륜차용도" value="비유상운송 배달용" onclick="if(window.checkOnlyOneBikeUsage) window.checkOnlyOneBikeUsage(this, ${insCount})" ${data && data.이륜차용도 === '비유상운송 배달용' ? 'checked' : ''}> 비유상운송 배달용</label>
                              <label style="display:flex; align-items:center; gap:4px; cursor:pointer;"><input type="checkbox" name="이륜차용도" value="출퇴근용" onclick="if(window.checkOnlyOneBikeUsage) window.checkOnlyOneBikeUsage(this, ${insCount})" ${data && data.이륜차용도 === '출퇴근용' ? 'checked' : ''}> 출퇴근용</label>
                          </div>
                      </div>
                  </div>
                <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; align-items: start;">
                      <div class="input-field" style="margin:0;">
    <label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">운전자특약</label>
    ${(() => {
        const savedVal = data && data.운전자특약 ? data.운전자특약 : "";
        const match = savedVal.match(/^(.*?)(?:\s*\[(.*?)\])?$/);
        const selVal = match ? match[1].trim() : "";
        const memoVal = match && match[2] ? match[2].trim() : "";
        const needsMemo = ['기명피보험자 및 지정 1인 한정', '가족 및 형제·자매 한정', '가족 및 지정 1인 한정', '누구나 운전 (기본 / 제한 없음)'].includes(selVal);
        return `
            <input type="hidden" name="운전자특약" id="driver-hidden-${insCount}" value="${savedVal}">
            <select name="운전자특약_선택" onchange="window.handleDriverMemo(this, ${insCount})" style="width:100%; padding:8px; border-radius:4px; border:1px solid #cbd5e1; font-size:13px;">
                <option value="">선택</option>
                <option value="본인(기명피보험자) 1인 한정" ${selVal === "본인(기명피보험자) 1인 한정" ? "selected" : ""}>본인(기명피보험자) 1인 한정</option>
                <option value="기명피보험자 및 지정 1인 한정" ${selVal === "기명피보험자 및 지정 1인 한정" ? "selected" : ""}>기명피보험자 및 지정 1인 한정</option>
                <option value="부부 한정" ${selVal === "부부 한정" ? "selected" : ""}>부부 한정</option>
                <option value="가족 한정" ${selVal === "가족 한정" ? "selected" : ""}>가족 한정</option>
                <option value="가족 및 형제·자매 한정" ${selVal === "가족 및 형제·자매 한정" ? "selected" : ""}>가족 및 형제·자매 한정</option>
                <option value="가족 및 지정 1인 한정" ${selVal === "가족 및 지정 1인 한정" ? "selected" : ""}>가족 및 지정 1인 한정</option>
                <option value="누구나 운전 (기본 / 제한 없음)" ${selVal === "누구나 운전 (기본 / 제한 없음)" ? "selected" : ""}>누구나 운전 (기본 / 제한 없음)</option>
            </select>
            <textarea id="driver-memo-${insCount}" placeholder="등록 고객 외 고객정보 입력 (이름, 주민/연락처 등)" oninput="window.updateDriverHidden(${insCount})" style="margin-top:8px; width:100%; padding:8px; border-radius:4px; border:1px solid #cbd5e1; font-size:12px; resize:vertical; min-height:50px; display:${needsMemo ? 'block' : 'none'};">${memoVal}</textarea>
        `;
    })()}
</div>
                    <div class="input-field" style="margin:0;"><label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">연령특약</label>
                        <select name="연령특약" style="width:100%; padding:8px; border-radius:4px; border:1px solid #cbd5e1; font-size:13px;">
                              <option value="">선택</option>
                              <option value="전연령" ${data && data.연령특약 === "전연령" ? "selected" : ""}>전연령</option>
                              <option value="만21세이상" ${data && data.연령특약 === "만21세이상" ? "selected" : ""}>만21세이상</option>
                              <option value="만22세이상" ${data && data.연령특약 === "만22세이상" ? "selected" : ""}>만22세이상</option>
                              <option value="만24세이상" ${data && data.연령특약 === "만24세이상" ? "selected" : ""}>만24세이상</option>
                              <option value="만26세이상" ${data && data.연령특약 === "만26세이상" ? "selected" : ""}>만26세이상</option>
                              <option value="만28세이상" ${data && data.연령특약 === "만28세이상" ? "selected" : ""}>만28세이상</option>
                              <option value="만30세이상" ${data && data.연령특약 === "만30세이상" ? "selected" : ""}>만30세이상</option>
                              <option value="만35세이상" ${data && data.연령특약 === "만35세이상" ? "selected" : ""}>만35세이상</option>
                              <option value="만43세이상" ${data && data.연령특약 === "만43세이상" ? "selected" : ""}>만43세이상</option>
                              <option value="만48세이상" ${data && data.연령특약 === "만48세이상" ? "selected" : ""}>만48세이상</option>
                          </select>
                    </div>
                </div>
            </div>

            <div class="ins-tab-content detail-content" style="display:none;">
                <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; align-items: end; margin-bottom:15px;">
                    <div class="input-field" style="margin:0;"><label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">책임개시일</label><div style="position:relative; width:100%; display:flex; align-items:center;">
    <input type="text" name="책임개시일" maxlength="10" placeholder="YYYY-MM-DD" value="${data && data.책임개시일 ? data.책임개시일 : (data && data.체결일 ? data.체결일 : '')}" oninput="autoHyphenDate(this); calcRenewalDate(this, 'renewal-${insCount}')" onchange="calcRenewalDate(this, 'renewal-${insCount}')" style="padding:8px 32px 8px 8px; font-size:13px; width:100%; box-sizing:border-box; border:1px solid #cbd5e1; border-radius:4px;">
    <input type="date" tabindex="-1" style="position:absolute; right:4px; width:24px; height:24px; opacity:0; cursor:pointer; z-index:2;" onchange="const txt = this.previousElementSibling; txt.value = this.value; txt.dispatchEvent(new Event('input')); txt.dispatchEvent(new Event('change'));">
    <i class="fa-regular fa-calendar" style="position:absolute; right:8px; color:#64748b; font-size:14px; pointer-events:none; z-index:1;"></i>
</div></div>
                    <div class="input-field" style="margin:0;"><label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">갱신일</label><input type="text" name="갱신일" maxlength="10" placeholder="YYYY-MM-DD" id="renewal-${insCount}" value="${data && data.갱신일 ? data.갱신일 : ''}" readonly style="padding:8px; font-size:13px; background:#f8fafc; color:#64748b; width:100%; box-sizing:border-box; border:1px solid #cbd5e1; border-radius:4px;"></div>
                </div>

                <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 15px; margin-top: 5px; margin-bottom: 15px;">
                    <h6 style="margin: 0 0 12px 0; font-size: 14px; font-weight: 800; color: #1e293b;"> 결제 정보</h6>
                    <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; align-items: end;">
                          <div class="input-field" style="margin:0;"><label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">보험료</label><input type="text" name="차_보험료" value="${data && data.차_보험료 ? data.차_보험료 : (data && data.보험료 ? data.보험료 : '')}" style="padding:8px; font-size:13px; width:100%; box-sizing:border-box; border:1px solid #cbd5e1; border-radius:4px;"></div>
                          <div class="input-field" style="margin:0;"><label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">결제방식</label>
                              <select name="차_결제방식" class="pay-method-select" onchange="toggleCarPayFields(this, ${insCount})" style="width:100%; padding:8px; border-radius:4px; border:1px solid #cbd5e1; font-size:13px;">
                                  <option value="">선택</option>
                                  <option value="카드" ${data && data.차_결제방식 === "카드" ? "selected" : ""}>카드</option>
                                  <option value="가상계좌" ${data && data.차_결제방식 === "가상계좌" ? "selected" : ""}>가상계좌</option>
                              </select>
                          </div>
                      </div>
                    
                    <div class="input-field dynamic-pay-container" style="margin:10px 0 0 0;">
                        <div class="pay-card-fields" id="car-pay-card-${insCount}" style="display:${data && data.차_결제방식 === '카드' ? 'flex' : 'none'}; gap:10px;">
                            <div style="flex:2;"><label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">카드번호</label><input type="text" name="차_카드번호" value="${data && data.차_카드번호 ? data.차_카드번호 : ''}" oninput="autoHyphenCard(this)" maxlength="19" style="padding:8px; font-size:13px; width:100%; box-sizing:border-box; border:1px solid #cbd5e1; border-radius:4px;"></div>
                            <div style="flex:1;"><label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">유효기간</label><input type="text" name="차_유효기간" value="${data && data.차_유효기간 ? data.차_유효기간 : ''}" oninput="autoFormatCardValid(this)" placeholder="YY.MM" maxlength="5" style="padding:8px; font-size:13px; width:100%; box-sizing:border-box; border:1px solid #cbd5e1; border-radius:4px;"></div>
                        </div>
                        <div class="pay-bank-fields" id="car-pay-bank-${insCount}" style="display:${data && data.차_결제방식 === '가상계좌' ? 'flex' : 'none'}; gap:10px;">
                            <div style="flex:1;"><label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">은행명</label><input type="text" name="차_은행명" value="${data && data.차_은행명 ? data.차_은행명 : ''}" style="padding:8px; font-size:13px; width:100%; box-sizing:border-box; border:1px solid #cbd5e1; border-radius:4px;"></div>
                            <div style="flex:2;"><label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">계좌번호</label><input type="text" name="차_계좌번호" value="${data && data.차_계좌번호 ? data.차_계좌번호 : ''}" style="padding:8px; font-size:13px; width:100%; box-sizing:border-box; border:1px solid #cbd5e1; border-radius:4px;"></div>
                        </div>
                    </div>
                </div>
                
                <div class="input-field" style="margin-top:10px;">
                    <label style="font-size:12px; font-weight: 800; color: var(--primary); margin-bottom:4px; display:block;"> 서류 업로드</label>
                    <button type="button" onclick="openUploadModalFromReg()" style="background: #e2e8f0; color: #1e293b; padding: 8px 12px; border: none; border-radius: 4px; font-size: 13px; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 8px;">
                         파일 선택 및 업로드
                    </button>
                </div>
            </div>
        </div>

`;
area.appendChild(div);
    const cards = document.querySelectorAll('.insurance-entry');
    cards.forEach((entry, index) => {
        const titleEl = entry.querySelector('h5');
        if (titleEl) {
            titleEl.innerHTML = '보험 정보 #' + (index + 1);
        }
    });

// Add alril rows
    const tbody = div.querySelector(".alril-tbody");
    if (data && Array.isArray(data.알릴의무사항) && data.알릴의무사항.length > 0) {
        data.알릴의무사항.forEach(row => {
            const tr = document.createElement("div");
            tr.className = "alril-card";
            tr.style.cssText = "border: 1px solid #e2e8f0; border-radius: 8px; padding: 15px; background: #fff; position: relative;";
            
            let diseaseVal = row.disease || row["병명"] || "";
              let startDateVal = row.startDate || row["시작일"] || "";
              let endDateVal = row.endDate || row["종료일"] || "";
              let hospitalVal = row.hospital || row["병원"] || "";
              let treatChecked = (row.treatment || row["치료"]) ? "checked" : "";
              let medChecked = (row.medication || row["투약"]) ? "checked" : "";
              let admChecked = (row.admission || row["입원"]) ? "checked" : "";
              let surgChecked = (row.surgery || row["수술"]) ? "checked" : "";
              let biopsyChecked = (row.biopsy || row["정밀검사"]) ? "checked" : "";
              let recur = row.recurrence || row.relapse || row["재발"] || "";
              let recurCheckedO = recur === "O" ? "selected" : "";
              let recurCheckedX = recur === "X" ? "selected" : "";
              let curedVal = row.cured || row["완치"] || "";
              let curedCheckedO = curedVal === "O" ? "selected" : "";
              let curedCheckedX = curedVal === "X" ? "selected" : "";
            
            tr.innerHTML = `
        <button type="button" onclick="this.closest('.alril-card').remove()" style="position: absolute; right: 8px; top: 8px; background: #fee2e2; color: #ef4444; border: none; border-radius: 4px; font-size: 11px; padding: 4px 8px; font-weight: 700; cursor: pointer;">삭제</button>
        <div style="display: flex; flex-direction: column; gap: 12px; margin-top: 8px;">
            <div class="input-field" style="margin:0;">
                <label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">병명</label>
                <input type="text" name="알릴_병명" value="${diseaseVal}" style="padding:8px; font-size:13px; width:100%; box-sizing:border-box; border:1px solid #cbd5e1; border-radius:4px;" placeholder="예: 고혈압">
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                <div class="input-field" style="margin:0;">
                    <label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">치료 시작일</label>
                    <div style="position:relative; width:100%; display:flex; align-items:center;">
    <input type="text" name="알릴_시작일" maxlength="10" placeholder="YYYY-MM-DD" value="${startDateVal}" oninput="autoHyphenDate(this)" style="padding:8px 32px 8px 8px; font-size:13px; width:100%; box-sizing:border-box; border:1px solid #cbd5e1; border-radius:4px;">
    <input type="date" tabindex="-1" style="position:absolute; right:4px; width:24px; height:24px; opacity:0; cursor:pointer; z-index:2;" onchange="const txt = this.previousElementSibling; txt.value = this.value; txt.dispatchEvent(new Event('input'));">
    <i class="fa-regular fa-calendar" style="position:absolute; right:8px; color:#64748b; font-size:14px; pointer-events:none; z-index:1;"></i>
</div>
                </div>
                <div class="input-field" style="margin:0;">
                    <label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">치료 종료일</label>
                    <div style="position:relative; width:100%; display:flex; align-items:center;">
    <input type="text" name="알릴_종료일" maxlength="10" placeholder="YYYY-MM-DD" value="${endDateVal}" oninput="autoHyphenDate(this)" style="padding:8px 32px 8px 8px; font-size:13px; width:100%; box-sizing:border-box; border:1px solid #cbd5e1; border-radius:4px;">
    <input type="date" tabindex="-1" style="position:absolute; right:4px; width:24px; height:24px; opacity:0; cursor:pointer; z-index:2;" onchange="const txt = this.previousElementSibling; txt.value = this.value; txt.dispatchEvent(new Event('input'));">
    <i class="fa-regular fa-calendar" style="position:absolute; right:8px; color:#64748b; font-size:14px; pointer-events:none; z-index:1;"></i>
</div>
                </div>
            </div>
            <div class="input-field" style="margin:0;">
                <label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">치료 병원</label>
                <input type="text" name="알릴_병원" value="${hospitalVal}" style="padding:8px; font-size:13px; width:100%; box-sizing:border-box; border:1px solid #cbd5e1; border-radius:4px;" placeholder="병원명 입력">
            </div>
            <div>
                <label style="font-size:12px; margin-bottom:8px; font-weight:700; display:block;">치료 내용</label>
                <div style="display: flex; gap: 15px; flex-wrap: wrap;">
                    <label style="display:flex; align-items:center; gap:4px; font-size:12px; cursor:pointer;"><input type="checkbox" name="알릴_치료" ${treatChecked}>치료</label>
                    <label style="display:flex; align-items:center; gap:4px; font-size:12px; cursor:pointer;"><input type="checkbox" name="알릴_투약" ${medChecked}>투약</label>
                    <label style="display:flex; align-items:center; gap:4px; font-size:12px; cursor:pointer;"><input type="checkbox" name="알릴_입원" ${admChecked}>입원</label>
                    <label style="display:flex; align-items:center; gap:4px; font-size:12px; cursor:pointer;"><input type="checkbox" name="알릴_수술" ${surgChecked}>수술</label>
                    <label style="display:flex; align-items:center; gap:4px; font-size:12px; cursor:pointer;"><input type="checkbox" name="알릴_정밀검사" ${biopsyChecked}>정밀검사</label>
                </div>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                <div class="input-field" style="margin:0;">
                    <label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">재발 경험</label>
                    <select name="알릴_재발" style="padding:8px; font-size:13px; width:100%; border:1px solid #cbd5e1; border-radius:4px;">
                        <option value=""></option><option value="O" ${recurCheckedO}>있음(O)</option><option value="X" ${recurCheckedX}>없음(X)</option>
                    </select>
                </div>
                <div class="input-field" style="margin:0;">
                    <label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">완치 여부</label>
                    <select name="알릴_완치" style="padding:8px; font-size:13px; width:100%; border:1px solid #cbd5e1; border-radius:4px;">
                        <option value=""></option><option value="O" ${curedCheckedO}>완치(O)</option><option value="X" ${curedCheckedX}>미완치(X)</option>
                    </select>
                </div>
            </div>
        </div>
`;
            tbody.appendChild(tr);
        });
    } else {
        const tr = document.createElement("div");
        tr.className = "alril-card";
        tr.style.cssText = "border: 1px solid #e2e8f0; border-radius: 8px; padding: 15px; background: #fff; position: relative;";
        tr.innerHTML = `
        <button type="button" onclick="this.closest('.alril-card').remove()" style="position: absolute; right: 8px; top: 8px; background: #fee2e2; color: #ef4444; border: none; border-radius: 4px; font-size: 11px; padding: 4px 8px; font-weight: 700; cursor: pointer;">삭제</button>
        <div style="display: flex; flex-direction: column; gap: 12px; margin-top: 8px;">
            <div class="input-field" style="margin:0;">
                <label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">병명</label>
                <input type="text" name="알릴_병명" value="" style="padding:8px; font-size:13px; width:100%; box-sizing:border-box; border:1px solid #cbd5e1; border-radius:4px;" placeholder="예: 고혈압">
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                <div class="input-field" style="margin:0;">
                    <label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">치료 시작일</label>
                    <div style="position:relative; width:100%; display:flex; align-items:center;">
    <input type="text" name="알릴_시작일" maxlength="10" placeholder="YYYY-MM-DD" value="" oninput="autoHyphenDate(this)" style="padding:8px 32px 8px 8px; font-size:13px; width:100%; box-sizing:border-box; border:1px solid #cbd5e1; border-radius:4px;">
    <input type="date" tabindex="-1" style="position:absolute; right:4px; width:24px; height:24px; opacity:0; cursor:pointer; z-index:2;" onchange="const txt = this.previousElementSibling; txt.value = this.value; txt.dispatchEvent(new Event('input'));">
    <i class="fa-regular fa-calendar" style="position:absolute; right:8px; color:#64748b; font-size:14px; pointer-events:none; z-index:1;"></i>
</div>
                </div>
                <div class="input-field" style="margin:0;">
                    <label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">치료 종료일</label>
                    <div style="position:relative; width:100%; display:flex; align-items:center;">
    <input type="text" name="알릴_종료일" maxlength="10" placeholder="YYYY-MM-DD" value="" oninput="autoHyphenDate(this)" style="padding:8px 32px 8px 8px; font-size:13px; width:100%; box-sizing:border-box; border:1px solid #cbd5e1; border-radius:4px;">
    <input type="date" tabindex="-1" style="position:absolute; right:4px; width:24px; height:24px; opacity:0; cursor:pointer; z-index:2;" onchange="const txt = this.previousElementSibling; txt.value = this.value; txt.dispatchEvent(new Event('input'));">
    <i class="fa-regular fa-calendar" style="position:absolute; right:8px; color:#64748b; font-size:14px; pointer-events:none; z-index:1;"></i>
</div>
                </div>
            </div>
            <div class="input-field" style="margin:0;">
                <label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">치료 병원</label>
                <input type="text" name="알릴_병원" value="" style="padding:8px; font-size:13px; width:100%; box-sizing:border-box; border:1px solid #cbd5e1; border-radius:4px;" placeholder="병원명 입력">
            </div>
            <div>
                <label style="font-size:12px; margin-bottom:8px; font-weight:700; display:block;">치료 내용</label>
                <div style="display: flex; gap: 15px; flex-wrap: wrap;">
                    <label style="display:flex; align-items:center; gap:4px; font-size:12px; cursor:pointer;"><input type="checkbox" name="알릴_치료">치료</label>
                    <label style="display:flex; align-items:center; gap:4px; font-size:12px; cursor:pointer;"><input type="checkbox" name="알릴_투약">투약</label>
                    <label style="display:flex; align-items:center; gap:4px; font-size:12px; cursor:pointer;"><input type="checkbox" name="알릴_입원">입원</label>
                    <label style="display:flex; align-items:center; gap:4px; font-size:12px; cursor:pointer;"><input type="checkbox" name="알릴_수술">수술</label>
                    <label style="display:flex; align-items:center; gap:4px; font-size:12px; cursor:pointer;"><input type="checkbox" name="알릴_정밀검사">정밀검사</label>
                </div>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                <div class="input-field" style="margin:0;">
                    <label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">재발 경험</label>
                    <select name="알릴_재발" style="padding:8px; font-size:13px; width:100%; border:1px solid #cbd5e1; border-radius:4px;">
                        <option value=""></option><option value="O">있음(O)</option><option value="X">없음(X)</option>
                    </select>
                </div>
                <div class="input-field" style="margin:0;">
                    <label style="font-size:12px; margin-bottom:4px; font-weight:700; display:block;">완치 여부</label>
                    <select name="알릴_완치" style="padding:8px; font-size:13px; width:100%; border:1px solid #cbd5e1; border-radius:4px;">
                        <option value=""></option><option value="O">완치(O)</option><option value="X">미완치(X)</option>
                    </select>
                </div>
            </div>
        </div>
`;
        tbody.appendChild(tr);
    }

    setTimeout(() => {
        const typeSelect = document.querySelector(`#ins-card-${insCount} select[name="보험분류"]`);
        if (typeSelect && typeSelect.value) {
            if (window.handleGeneralLifeNonLifeChange) {
                window.handleGeneralLifeNonLifeChange(typeSelect, insCount, companyVal);
            }
        }
    }, 10);

} catch (e) {
console.error("addInsuranceFields error:", e);
alert("보험 상품 추가 중 오류 발생: " + e.message);
}
}

// ===== CRM_TEST Insurance UI Toggle Helpers =====


function togglePhone(cb) {
    const input = document.getElementById('base-phone');
    if (cb.checked) {
        input.value = '폰 없음';
        input.readOnly = true;
        input.style.background = '#f1f5f9';
    } else {
        input.value = '';
        input.readOnly = false;
        input.style.background = '#ffffff';
    }
}
function toggleAddress(cb) {
    const input = document.getElementById('base-address');
    if (cb.checked) {
        input.value = '';
        input.focus();
    }
}
function formatCardNum(target) {
    let val = target.value.replace(/[^0-9]/g, '');
    let res = '';
    for(let i=0; i<val.length; i++) {
        if(i>0 && i%4===0) res += '-';
        res += val[i];
    }
    target.value = res;
}
function formatExpiry(target) {
    let val = target.value.replace(/[^0-9]/g, '');
    if(val.length >= 3) {
        target.value = val.substring(0,2) + '/' + val.substring(2,4);
    } else {
        target.value = val;
    }
}
function showCustomConfirm(message, onConfirm, onCancel) {
    const overlay = document.createElement('div');
    overlay.style.position = 'fixed';
    overlay.style.top = '0'; overlay.style.left = '0'; overlay.style.width = '100%'; overlay.style.height = '100%';
    overlay.style.backgroundColor = 'rgba(0,0,0,0.5)';
    overlay.style.display = 'flex'; overlay.style.alignItems = 'center'; overlay.style.justifyContent = 'center';
    overlay.style.zIndex = '99999';
    
    const box = document.createElement('div');
    box.style.background = '#fff';
    box.style.padding = '24px';
    box.style.borderRadius = '12px';
    box.style.boxShadow = '0 10px 25px rgba(0,0,0,0.2)';
    box.style.maxWidth = '360px';
    box.style.width = '90%';
    box.style.textAlign = 'center';
    
    const text = document.createElement('div');
    text.style.fontSize = '16px';
    text.style.color = '#1e293b';
    text.style.marginBottom = '20px';
    text.style.lineHeight = '1.5';
    text.innerHTML = message.replace(/\n/g, '<br>');
    
    const btnContainer = document.createElement('div');
    btnContainer.style.display = 'flex';
    btnContainer.style.gap = '10px';
    btnContainer.style.justifyContent = 'center';
    
    const btnCancel = document.createElement('button');
    btnCancel.innerText = '아니오';
    btnCancel.style.padding = '10px 20px';
    btnCancel.style.border = '1px solid #cbd5e1';
    btnCancel.style.background = '#f8fafc';
    btnCancel.style.borderRadius = '6px';
    btnCancel.style.cursor = 'pointer';
    btnCancel.style.flex = '1';
    btnCancel.onclick = () => { document.body.removeChild(overlay); if(onCancel) onCancel(); };
    
    const btnConfirm = document.createElement('button');
    btnConfirm.innerText = '네';
    btnConfirm.style.padding = '10px 20px';
    btnConfirm.style.border = 'none';
    btnConfirm.style.background = 'var(--primary)';
    btnConfirm.style.color = '#fff';
    btnConfirm.style.borderRadius = '6px';
    btnConfirm.style.cursor = 'pointer';
    btnConfirm.style.flex = '1';
    btnConfirm.onclick = () => { document.body.removeChild(overlay); if(onConfirm) onConfirm(); };
    
    btnContainer.appendChild(btnCancel);
    btnContainer.appendChild(btnConfirm);
    box.appendChild(text);
    box.appendChild(btnContainer);
    overlay.appendChild(box);
    document.body.appendChild(overlay);
}
function showCustomAlertCallback(message, onConfirm) {
    const overlay = document.createElement('div');
    overlay.style.position = 'fixed';
    overlay.style.top = '0'; overlay.style.left = '0'; overlay.style.width = '100%'; overlay.style.height = '100%';
    overlay.style.backgroundColor = 'rgba(0,0,0,0.5)';
    overlay.style.display = 'flex'; overlay.style.alignItems = 'center'; overlay.style.justifyContent = 'center';
    overlay.style.zIndex = '99999';
    
    const box = document.createElement('div');
    box.style.background = '#fff';
    box.style.padding = '24px';
    box.style.borderRadius = '12px';
    box.style.boxShadow = '0 10px 25px rgba(0,0,0,0.2)';
    box.style.maxWidth = '360px';
    box.style.width = '90%';
    box.style.textAlign = 'center';
    
    const text = document.createElement('div');
    text.style.fontSize = '16px';
    text.style.color = '#1e293b';
    text.style.marginBottom = '20px';
    text.style.lineHeight = '1.5';
    text.innerHTML = message.replace(/\n/g, '<br>');
    
    const btnConfirm = document.createElement('button');
    btnConfirm.innerText = '확인';
    btnConfirm.style.padding = '10px 30px';
    btnConfirm.style.border = 'none';
    btnConfirm.style.background = 'var(--primary)';
    btnConfirm.style.color = '#fff';
    btnConfirm.style.borderRadius = '6px';
    btnConfirm.style.cursor = 'pointer';
    btnConfirm.onclick = () => { document.body.removeChild(overlay); if(onConfirm) onConfirm(); };
    
    box.appendChild(text);
    box.appendChild(btnConfirm);
    overlay.appendChild(box);
    document.body.appendChild(overlay);
}

window.updateSangryungFromBirth = function(el) {
    const val = el.value.replace(/[^0-9-]/g, '');
    const parts = val.split('-');
    if (parts.length >= 2) {
        let month = parseInt(parts[0], 10);
        let day = parts[1].substring(0,2);
        if (!isNaN(month)) {
            let sangMonth = month + 6;
            if (sangMonth > 12) sangMonth -= 12;
            const sangMonthStr = String(sangMonth).padStart(2, "0");
            const sangInput = document.getElementById('base-sangryung');
            if (sangInput) {
                sangInput.value = sangMonthStr + "-" + day;
            }
        }
    }
};

















// Safely inject +피보험자추가(동일상품) button
function injectSameProdBtn() {
    const btns = document.querySelectorAll('button');
    btns.forEach(btn => {
        if (btn.innerText && btn.innerText.trim() === "+ 상품추가") {
            if (btn.nextElementSibling && btn.nextElementSibling.innerText && btn.nextElementSibling.innerText.includes("동일상품")) return;
            const newBtn = document.createElement("button");
            newBtn.type = "button";
            newBtn.className = btn.className;
            newBtn.innerText = "+ 피보험자추가(동일상품)";
            newBtn.style.cssText = btn.style.cssText;
            newBtn.style.marginLeft = "8px";
            newBtn.style.background = "#3b82f6";
            newBtn.style.color = "#fff";
            newBtn.style.border = "none";
            newBtn.style.padding = "6px 12px";
            newBtn.style.borderRadius = "4px";
            newBtn.style.cursor = "pointer";
            newBtn.style.fontSize = "13px";
            newBtn.onclick = () => {
                if (typeof addInsuranceFields === 'function') {
                    addInsuranceFields(null, 'sameProd');
                }
            };
            btn.parentNode.insertBefore(newBtn, btn.nextSibling);
        }
    });
}
document.addEventListener("DOMContentLoaded", injectSameProdBtn);
const sameProdObserver = new MutationObserver((mutations) => {
    for (let mut of mutations) {
        if (mut.addedNodes.length > 0) {
            let shouldInject = false;
            for (let node of mut.addedNodes) {
                if (node.nodeType === 1 && (node.tagName === 'BUTTON' || node.querySelector('button'))) {
                    shouldInject = true;
                    break;
                }
            }
            if (shouldInject) injectSameProdBtn();
        }
    }
});
sameProdObserver.observe(document.body, { childList: true, subtree: true });
window.checkDuplicate = function(inputEl, type) {
    if (typeof window.isEditMode !== 'undefined' && window.isEditMode) return;
    if (!inputEl.value) return;
    const val = inputEl.value.replace(/[^0-9]/g, '');
    if (val.length < 6) return;

    const dup = globalCustomerData.find(c => {
        if (type === 'phone') {
            const cPhone = (c["폰번호"] || c["대표자폰번호"] || c["대표자핸드폰"] || "").replace(/[^0-9]/g, '');
            return cPhone === val;
        } else if (type === 'jumin') {
            const cJumin = (c["주민번호"] || c["대표자 생일"] || "").replace(/[^0-9]/g, '');
            return cJumin === val;
        }
        return false;
    });

    if (dup) {
        const dupId = dup["고객번호"] || dup["사업자번호"] || "번호없음";
        const dupName = dup["고객명"] || dup["상호명(법인명)"] || dup["대표자명"] || "이름없음";
        showCustomAlert(" 중복 알림", "이미 등록된 고객입니다.\n(고객번호: " + dupId + " / 이름: " + dupName + ")");
        inputEl.value = "";
    }
};

// --- Added for Card format ---
function autoHyphenCard(target) {
    let cursor = target.selectionStart;
    let oldVal = target.value;
    let val = oldVal.replace(/[^0-9]/g, '');
    let newVal = val;
    if (val.length < 5) newVal = val;
    else if (val.length < 9) newVal = val.substring(0, 4) + '-' + val.substring(4);
    else if (val.length < 13) newVal = val.substring(0, 4) + '-' + val.substring(4, 8) + '-' + val.substring(8);
    else newVal = val.substring(0, 4) + '-' + val.substring(4, 8) + '-' + val.substring(8, 12) + '-' + val.substring(12, 16);
    
    if (oldVal !== newVal) {
        target.value = newVal;
        let adj = newVal.length - oldVal.length;
        target.setSelectionRange(cursor + adj, cursor + adj);
    }
}
function autoFormatCardValid(target) {
    let cursor = target.selectionStart;
    let oldVal = target.value;
    let val = oldVal.replace(/[^0-9]/g, '');
    let newVal = val;
    if (val.length >= 3) newVal = val.substring(0,2) + '.' + val.substring(2,4);
    
    if (oldVal !== newVal) {
        target.value = newVal;
        let adj = newVal.length - oldVal.length;
        target.setSelectionRange(cursor + adj, cursor + adj);
    }
}
function autoHyphenExpiry(target) {
    let val = target.value.replace(/[^0-9]/g, '');
    if (val.length < 3) target.value = val;
    else target.value = val.substring(0, 2) + '/' + val.substring(2, 4);
}
window.copyInsuranceFromEntry = function(targetInsCount, mode) {
    const entry = document.getElementById("ins-card-" + targetInsCount);
    if (!entry) return;
    
    let lastData = {};
    const activeTypeSel = entry.querySelector('input[name="보험종류"]');
    const activeType = activeTypeSel ? activeTypeSel.value : '장기보험';
    entry.querySelectorAll('input, select, textarea').forEach(el => {
        if (!el.name) return;
        const inLongterm = el.closest('[id^="ins-longterm-"]');
        const inCar = el.closest('[id^="ins-car-"]');
        if (inLongterm && activeType !== '장기보험') return;
        if (inCar && activeType !== '자동차보험') return;
        if (el.type === 'checkbox') {
            if (el.checked) {
                if (lastData[el.name]) lastData[el.name] = lastData[el.name] + ", " + el.value;
                else lastData[el.name] = el.value;
            }
        } else if (el.type === 'radio') {
            if (el.checked) lastData[el.name] = el.value;
        } else {
            lastData[el.name] = el.value;
        }
    });
    const diffCb = entry.querySelector('.diff-cb');
    lastData.differentInsured = diffCb ? diffCb.checked : false;
    
    const alrilRows = [];
    entry.querySelectorAll('.alril-tbody .alril-card').forEach(tr => {
        const diseaseInput = tr.querySelector('input[name="알릴_병명"]');
        if (diseaseInput && diseaseInput.value.trim() !== "") {
            alrilRows.push({
                "병명": diseaseInput.value.trim(),
                "시작일": tr.querySelector('input[name="알릴_시작일"]') ? tr.querySelector('input[name="알릴_시작일"]').value : "",
                "종료일": tr.querySelector('input[name="알릴_종료일"]') ? tr.querySelector('input[name="알릴_종료일"]').value : "",
                "병원": tr.querySelector('input[name="알릴_병원"]') ? tr.querySelector('input[name="알릴_병원"]').value : "",
                "치료": tr.querySelector('input[name="알릴_치료"]') ? tr.querySelector('input[name="알릴_치료"]').checked : false,
                "투약": tr.querySelector('input[name="알릴_투약"]') ? tr.querySelector('input[name="알릴_투약"]').checked : false,
                "입원": tr.querySelector('input[name="알릴_입원"]') ? tr.querySelector('input[name="알릴_입원"]').checked : false,
                "수술": tr.querySelector('input[name="알릴_수술"]') ? tr.querySelector('input[name="알릴_수술"]').checked : false,
                "정밀검사": tr.querySelector('input[name="알릴_정밀검사"]') ? tr.querySelector('input[name="알릴_정밀검사"]').checked : false,
                "재발": tr.querySelector('select[name="알릴_재발"]') ? tr.querySelector('select[name="알릴_재발"]').value : "",
                "완치": tr.querySelector('select[name="알릴_완치"]') ? tr.querySelector('select[name="알릴_완치"]').value : ""
            });
        }
    });
    if (alrilRows.length > 0) { lastData['알릴의무사항'] = alrilRows; }
    
    if (mode === 'copyPerson') {
        lastData['보험분류'] = "";
        lastData['보험사명'] = "";
        lastData['상품명'] = "";
        lastData['가입내역'] = "";
        lastData['증권번호'] = "";
        lastData['보험료'] = "";
        lastData['결제방식'] = "";
        lastData['결제일'] = "";
        lastData['카드번호'] = "";
        lastData['유효기간'] = "";
        lastData['은행명'] = "";
        lastData['계좌번호'] = "";
        lastData['예금주'] = "";
        lastData['이체일'] = "";
        lastData['체결일'] = "";
        lastData['납입기간'] = "";
        lastData['만기일'] = "";
        lastData['갱신일'] = "";
        lastData['차_보험사명'] = "";
        lastData['차_보험사'] = "";
        lastData['차_상품명'] = "";
        lastData['차_증권번호'] = "";
        lastData['차_보험료'] = "";
        lastData['차_결제방식'] = "";
        lastData['차_카드번호'] = "";
        lastData['차_은행명'] = "";
        lastData['차_계좌번호'] = "";
        lastData['차종'] = "";
        lastData['차량번호'] = "";
        lastData['차량용도'] = "";
        lastData['책임개시일'] = "";
        lastData['차_유효기간'] = "";
        lastData['운전자특약'] = "";
        lastData['연령특약'] = "";
        lastData['다이렉트여부'] = "";
    } else if (mode === 'copyProduct') {
        lastData['피보험자'] = "";
        lastData['피보험자생년월일'] = "";
        lastData['피보험자주민번호'] = "";
        lastData['기본피보험자'] = "";
        lastData['차_피보험자'] = "";
        lastData['차_피보험자생년월일'] = "";
        lastData['차_기본피보험자'] = "";
    }
    
    addInsuranceFields(lastData, mode);
};
function toggleInCellAcc(mId, section) {
    const paneIds = ['info1', 'info2', 'memo'];
    paneIds.forEach(p => {
        const el = document.getElementById(`incell-${mId}-${p}`);
        if (el) {
            if (p === section) {
                el.style.display = el.style.display === 'none' ? 'block' : 'none';
            } else {
                el.style.display = 'none';
            }
        }
    });
}
window.toggleInCellAcc = toggleInCellAcc;


































// --- New Dashboard JS Logic ---
window.currentPipeline = '';
window.currentInsightQuick = '';

window.setPipelineFilter = function(val, btn) {
    document.querySelectorAll('.db-pipeline-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    window.currentPipeline = val;
    if(typeof filterCrmTable === 'function') filterCrmTable();
};

window.toggleInsightQuick = function(val, btn) {
    const isActive = btn.classList.contains('active');
    // Remove active from all quick buttons except birth/sang
    document.querySelectorAll('.db-sq-btn').forEach(b => {
        if(b.id !== 'btn-birth' && b.id !== 'btn-sang') {
            b.classList.remove('active');
            b.style.background = '';
            b.style.color = '';
            b.style.borderColor = '';
        }
    });
    
    if (isActive) {
        window.currentInsightQuick = '';
    } else {
        btn.classList.add('active');
        btn.classList.add('active'); // CSS handles active state
        
        
        window.currentInsightQuick = val;
    }
    if(typeof filterCrmTable === 'function') filterCrmTable();
};

window.resetAllFilters = function() {
    window.currentPipeline = '';
    window.currentInsightQuick = '';
    activeFilters.search = '';
    activeFilters.quick = null;
    
    document.querySelectorAll('.db-filter-select').forEach(s => s.value = '');
    document.querySelectorAll('.db-pipeline-btn').forEach(b => b.classList.remove('active'));
    const pAll = document.getElementById('pipe-all'); if(pAll) pAll.classList.add('active');
    
    document.querySelectorAll('.db-sq-btn').forEach(b => {
        b.classList.remove('active');
        b.style.background = '';
        b.style.color = '';
        b.style.borderColor = '';
    });
    
    if(typeof filterCrmTable === 'function') filterCrmTable();
};

window.setPipelineDropdown = function(val) {
    window.currentPipeline = val;
    if(typeof filterCrmTable === 'function') filterCrmTable();
};



window.setPipelineBtn = function(val, btn) {
    document.querySelectorAll('.db-pipe-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    window.currentPipeline = val;
    if(typeof filterCrmTable === 'function') filterCrmTable();
};




















window.switchInsTab = function(btn, tabName) {
    const wrapper = btn.closest('div[id^="ins-longterm-"], div[id^="ins-car-"]');
    if (!wrapper) return;
    
    // Update tabs
    const tabs = wrapper.querySelectorAll('.ins-tab-btn');
    tabs.forEach(t => {
        t.classList.remove('active');
        t.style.background = '#e2e8f0';
        t.style.color = '#475569';
    });
    btn.classList.add('active');
    btn.style.background = '#3b82f6';
    btn.style.color = 'white';
    
    // Update content
    wrapper.querySelectorAll('.ins-tab-content').forEach(c => {
        c.style.display = 'none';
    });
    const targetContent = wrapper.querySelector('.' + tabName + '-content');
    if (targetContent) {
        targetContent.style.display = 'block';
    }
};

window.setModernInsType = function(btn, insCount, type) {
    const wrapper = btn.closest('.modern-ins-toggle');
    wrapper.querySelectorAll('button').forEach(b => {
        b.style.background = 'transparent';
        b.style.color = '#8b95a1';
        b.style.boxShadow = 'none';
    });
    btn.style.background = 'white';
    btn.style.color = '#3b82f6';
    btn.style.boxShadow = '0 1px 3px rgba(0,0,0,0.1)';
    
    const input = document.getElementById('ins-type-input-' + insCount);
    if (input) input.value = type;
    
        const longtermDiv = document.getElementById('ins-longterm-' + insCount);
    const carDiv = document.getElementById('ins-car-' + insCount);
    
    if (type === '장기보험') {
        if (longtermDiv) longtermDiv.style.display = 'block';
        if (carDiv) carDiv.style.display = 'none';
    } else {
        if (longtermDiv) longtermDiv.style.display = 'none';
        if (carDiv) carDiv.style.display = 'block';
    }
};

window.openDynamicList = function(type, param) {
    if (typeof window.resetAllFilters === 'function') {
        window.resetAllFilters();
    } else {
        window.currentPipeline = '';
        window.currentInsightQuick = '';
        if(typeof activeFilters !== 'undefined') {
            activeFilters.search = '';
            activeFilters.quick = null;
        }
    }
    
    let title = '\uC804\uCCB4 \uACE0\uAC1D \uB9AC\uC2A4\uD2B8';
    if (type === 'pipeline') {
        window.currentPipeline = param;
        title = param + ' \uACE0\uAC1D \uB9AC\uC2A4\uD2B8';
    } else if (type === 'birthday') {
        activeFilters.quick = 'birth';
        title = '\uD83C\uDF82 \uB2F9\uC6D4 \uC0DD\uC77C \uACE0\uAC1D';
    } else if (type === 'sangryung') {
        activeFilters.quick = 'sang';
        title = '\uD83D\uDEE1\uFE0F \uC0C1\uB839\uC77C \uB3C4\uB798 \uACE0\uAC1D (1\uAC1C\uC6D4 \uB0B4)';
    } else if (type === 'expiry') {
        activeFilters.quick = 'expiry';
        title = '\uD83D\uDCCB \uBCF4\uD5D8 \uB9CC\uAE30 \uB3C4\uB798 \uACE0\uAC1D (1\uAC1C\uC6D4 \uB0B4)';
    } else if (type === 'insight') {
        window.currentInsightQuick = param;
        title = '#' + param + ' \uD130\uCE58\uC778\uC0AC\uC774\uD2B8 \uACE0\uAC1D';
    }
    
    if (typeof renderTable === 'function') renderTable();
    
    if (typeof openMasterModal === 'function') {
        openMasterModal();
    } else {
        const masterModal = document.getElementById('masterModal');
        if (masterModal) masterModal.classList.add('active');
    }
    
    const mTitle = document.querySelector('#masterModal .modal-title');
    if (mTitle) {
        const memCountEl = document.getElementById('memberCount');
        const count = memCountEl ? memCountEl.innerText : '0';
        mTitle.innerHTML = '<i class="fa-solid fa-users" style="color:var(--primary);"></i> ' + title + ' <span id="memberCount" style="font-size:16px; margin-left:10px; color:#64748b;">' + count + '</span>';
    }
};

window.updateDashboardStats = function() {
    if (!window.globalCustomerData || window.globalCustomerData.length === 0) return;
    
    let cntPot = 0, cntInt = 0, cntInf = 0, cntCon = 0;
    const now = new Date();
    const currentMonth = String(now.getMonth() + 1).padStart(2, '0');
    let cntBirth = 0, cntSangryung = 0;
    
    window.globalCustomerData.forEach(client => {
        const cStatus = client['상태'] || client['\uC0C1\uD0DC'] || '';
        if (cStatus.includes('잠재') || cStatus.includes('가망') || cStatus.includes('신규')) cntPot++;
        else if (cStatus.includes('관심') || cStatus.includes('\uAD00\uC2EC')) cntInt++;
        else if (cStatus.includes('유력') || cStatus.includes('상담') || cStatus.includes('설계') || cStatus.includes('\uC0C1\uB2F4')) cntInf++;
        else if (cStatus.includes('계약') || cStatus.includes('체결') || cStatus.includes('케어') || cStatus.includes('유지') || cStatus.includes('집중') || cStatus.includes('VIP')) cntCon++;
        
        const birth = String(client['\uC0DD\uC77C'] || '');
        if (birth.includes('-' + currentMonth + '-') || birth.substring(2,4) === currentMonth || birth.substring(4,6) === currentMonth || birth.startsWith(currentMonth)) cntBirth++;
        
        const sang = String(client['\uC0C1\uB839\uC77C'] || '');
        if (sang.includes('-' + currentMonth + '-') || sang.substring(2,4) === currentMonth || sang.substring(4,6) === currentMonth || sang.startsWith(currentMonth)) cntSangryung++;
    });
    
    const pCards = document.querySelectorAll('.pipeline-card .pipe-count');
    if (pCards.length >= 4) {
        pCards[0].innerText = cntPot;
        pCards[1].innerText = cntInt;
        pCards[2].innerText = cntInf;
        pCards[3].innerText = cntCon;
    }
    
    const birthBtn = document.querySelector('div[onclick="openDynamicList(\'birthday\')"]');
    if (birthBtn) {
        const countSpan = birthBtn.querySelector('.badge');
        if (countSpan) countSpan.innerText = cntBirth + '\uBA85';
    }
    
    const sangBtn = document.querySelector('div[onclick="openDynamicList(\'sangryung\')"]');
    if (sangBtn) {
        const countSpan = sangBtn.querySelector('.badge');
        if (countSpan) countSpan.innerText = cntSangryung + '\uBA85';
    }
};

const oldReload = window.reloadGlobalData;
if (typeof oldReload === 'function' && !window.dashboardHooked) {
    window.dashboardHooked = true;
    window.reloadGlobalData = async function() {
        await oldReload();
        window.updateDashboardStats();
    };
}
window.renderProfileModal = function(mId) {
    if (!window.globalCustomerData) return;
    const client = globalCustomerData.find(c => (c['\uACE0\uAC1D\uBC88\uD638'] || c['\uC0AC\uC5C5\uC790\uBC88\uD638']) === String(mId));
    if (!client) return;

    const idStr = String(mId);
    const isFamilySub = /-\d+(?:-\d+)*$/.test(idStr);
    const rootId = isFamilySub ? idStr.replace(/(-\d+)+$/, '') : idStr;
    const escRoot = rootId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const famSubRegex = new RegExp('^' + escRoot + '-\\d+(?:-\\d+)*$');
    const household = window.globalCustomerData.filter(c => {
        const cid = String(c['\uACE0\uAC1D\uBC88\uD638'] || c['\uC0AC\uC5C5\uC790\uBC88\uD638'] || '').trim();
        return cid === rootId || famSubRegex.test(cid);
    }).sort((a,b) => {
        const aId = String(a['\uACE0\uAC1D\uBC88\uD638']||a['\uC0AC\uC5C5\uC790\uBC88\uD638']||'').trim();
        const bId = String(b['\uACE0\uAC1D\uBC88\uD638']||b['\uC0AC\uC5C5\uC790\uBC88\uD638']||'').trim();
        if (aId === rootId) return -1;
        if (bId === rootId) return 1;
        return aId.localeCompare(bId);
    });

    const navEl = document.getElementById('pfFamilyNav');
    if (navEl) {
        if (household.length <= 1) {
            navEl.style.display = 'none';
            navEl.innerHTML = '';
        } else {
            navEl.style.display = 'flex';
            let navHtml = '<div style="color: #64748b; font-size: 13px; font-weight: 800; margin-right: 12px;"><i class="fa-solid fa-people-roof" style="margin-right:6px;"></i>\uAC00\uC871 \uD504\uB85C\uD544</div>';
            household.forEach((fam) => {
                const famId = String(fam['\uACE0\uAC1D\uBC88\uD638'] || fam['\uC0AC\uC5C5\uC790\uBC88\uD638']);
                const famName = fam['\uACE0\uAC1D\uBA85'] || fam['\uB300\uD45C\uC790\uBA85'] || '\uC774\uB984\uC5C6\uC74C';
                const isRoot = (famId === rootId);
                const relation = isRoot ? '\uBCF8\uC778' : (fam['\uAC00\uC871\uAD00\uACC4'] || '\uAC00\uC871');
                const label = isRoot ? '\uBCF8\uC778 (' + famName + ')' : relation + ' (' + famName + ')';
                
                const isActive = (famId === idStr);
                if (isActive) {
                    navHtml += '<button class="family-tab active" style="background:var(--primary); color:white; border:none; padding:10px 20px; border-radius:8px; font-weight:700; cursor:default; font-size: 14px; box-shadow: 0 2px 4px rgba(59,130,246,0.2);">' +
                        (isRoot ? '<i class="fa-solid fa-star" style="color:#fcd34d; margin-right:6px;"></i> ' : '') + label +
                    '</button>';
                } else {
                    navHtml += '<button class="family-tab" style="background:white; color:#475569; border:1px solid #cbd5e1; padding:10px 20px; border-radius:8px; font-weight:700; cursor:pointer; font-size: 14px; transition: 0.2s; box-shadow: 0 1px 2px rgba(0,0,0,0.02);" ' +
                        'onmouseover="this.style.background=\'#f1f5f9\'" onmouseout="this.style.background=\'white\'" ' +
                        'onclick="renderProfileModal(\'' + famId + '\')">' +
                        (isRoot ? '<i class="fa-solid fa-star" style="color:#fcd34d; margin-right:6px;"></i> ' : '') + label +
                    '</button>';
                }
            });
            navEl.innerHTML = navHtml;
        }
    }

    const name = client['\uACE0\uAC1D\uBA85'] || client['\uB300\uD45C\uC790\uBA85'] || '\uC774\uB984\uC5C6\uC74C';
    const status = client['\uC0C1\uD0DC'] || '-';
    const isVip = status.includes('VIP');
    document.getElementById('pfAvatar').innerText = name.charAt(0);
    
    let nameHtml = name;
    if (isVip) nameHtml += ' <span class="pill vip" style="background: #dbeafe; color: #1d4ed8; padding: 4px 10px; border-radius: 20px; font-size: 12px; font-weight: 800;">VIP</span>';
    document.getElementById('pfName').innerHTML = nameHtml;

    const age = client['\uB098\uC774'] ? '(' + client['\uB098\uC774'] + '\uC138)' : '';
    const birth = client['\uC0DD\uC77C'] || '-';
    const gender = client['\uC131\uBCC4'] || '-';
    const genderIcon = gender.includes('\uC5EC') ? 'fa-venus' : (gender.includes('\uB0A8') ? 'fa-mars' : 'fa-user');
    let phone = client['\uD3F0\uBC88\uD638'] || '-';
    if (typeof window.formatPhone === 'function' && phone !== '-') {
        phone = window.formatPhone(phone);
    }
    
    document.getElementById('pfMeta').innerHTML = 
        '<span><i class="fa-solid fa-cake-candles"></i> ' + birth + ' ' + age + '</span>' +
        '<span><i class="fa-solid ' + genderIcon + '"></i> ' + gender + '</span>' +
        '<span><i class="fa-solid fa-phone"></i> ' + phone + '</span>';

    document.getElementById('pfSummary').innerHTML = 
        '<div class="summary-item" style="display: flex; flex-direction: column; gap: 6px;">' +
            '<span class="summary-label" style="font-size: 13px; color: #94a3b8; font-weight: 700;">\uC9C1\uC5C5</span>' +
            '<span class="summary-value" style="font-size: 15px; font-weight: 800; color: #1e293b;">' + (client['\uC9C1\uC5C5'] || '-') + '</span>' +
        '</div>' +
        '<div class="summary-item" style="display: flex; flex-direction: column; gap: 6px;">' +
            '<span class="summary-label" style="font-size: 13px; color: #94a3b8; font-weight: 700;">\uAC70\uC8FC\uC9C0</span>' +
            '<span class="summary-value" style="font-size: 15px; font-weight: 800; color: #1e293b;">' + (client['\uC8FC\uC18C'] || '-') + '</span>' +
        '</div>' +
        '<div class="summary-item" style="display: flex; flex-direction: column; gap: 6px;">' +
            '<span class="summary-label" style="font-size: 13px; color: #94a3b8; font-weight: 700;">\uAC00\uC871\uAD00\uACC4</span>' +
            '<span class="summary-value" style="font-size: 15px; font-weight: 800; color: #1e293b;">' + (household.length > 1 ? household.length + '\uBA85 \uB4F1\uB85D\uB428' : '\uBCF8\uC778') + '</span>' +
        '</div>' +
        '<div class="summary-item" style="display: flex; flex-direction: column; gap: 6px;">' +
            '<span class="summary-label" style="font-size: 13px; color: #94a3b8; font-weight: 700;">\uC0C1\uD0DC</span>' +
            '<span class="summary-value" style="font-size: 15px; font-weight: 800; color: #1e293b;">' + status + '</span>' +
        '</div>';

    document.getElementById('pfEditBtn').setAttribute('onclick', 'closeProfile(); if(typeof openEditMode === \'function\') openEditMode(\'' + idStr + '\', \'edit\');');

    let insightHtml = '';
    if (Array.isArray(client['\uD130\uCE58\uC778\uC0AC\uC774\uD2B8'])) {
        client['\uD130\uCE58\uC778\uC0AC\uC774\uD2B8'].forEach(tag => {
            const t = tag.trim();
            if (t) insightHtml += '<span style="background: #f0fdf4; color: #16a34a; border: 1px solid #bbf7d0; padding: 6px 12px; border-radius: 8px; font-size: 13px; font-weight: 700;">#' + t + '</span>';
        });
    } else if (typeof client['\uD130\uCE58\uC778\uC0AC\uC774\uD2B8'] === 'string' && client['\uD130\uCE58\uC778\uC0AC\uC774\uD2B8']) {
        const raw = client['\uD130\uCE58\uC778\uC0AC\uC774\uD2B8'].trim();
        if (raw.startsWith('[') && raw.endsWith(']')) {
            try {
                const arr = JSON.parse(raw);
                arr.forEach(t => {
                    insightHtml += '<span style="background: #f0fdf4; color: #16a34a; border: 1px solid #bbf7d0; padding: 6px 12px; border-radius: 8px; font-size: 13px; font-weight: 700;">#' + t + '</span>';
                });
            } catch(e) {}
        } else {
            insightHtml += '<span style="background: #f0fdf4; color: #16a34a; border: 1px solid #bbf7d0; padding: 6px 12px; border-radius: 8px; font-size: 13px; font-weight: 700;">#' + raw + '</span>';
        }
    }
    if (!insightHtml) insightHtml = '<span style="color:#94a3b8; font-size:13px;">\uB4F1\uB85D\uB41C \uC778\uC0AC\uC774\uD2B8\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4.</span>';
    document.getElementById('pfTouchList').innerHTML = insightHtml;

    document.getElementById('pfMemo').innerText = client['\uD2B9\uC774\uC0AC\uD56D'] || '\uB4F1\uB85D\uB41C \uC8FC\uC694 \uBA54\uBAA8\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4.';

    let insHtml = '<h3 style="margin-top: 0; font-size: 18px; font-weight: 800; display: flex; align-items: center; gap: 10px;"><i class="fa-solid fa-file-contract" style="color:var(--primary);"></i> \uAC00\uC785\uB41C \uBCF4\uD5D8 \uBAA9\uB85D</h3>';
    const insList = client['\uBCF4\uD5D8\uAC00\uC785\uB9AC\uC2A4\uD2B8'] || [];
    if (insList.length === 0) {
        insHtml += '<div style="margin-top:16px; padding:20px; text-align:center; color:#94a3b8; border:1px dashed #cbd5e1; border-radius:12px;">\uB4F1\uB85D\uB41C \uBCF4\uD5D8 \uB0B4\uC5ED\uC774 \uC5C6\uC2B5\uB2C8\uB2E4.</div>';
    } else {
        insList.forEach(ins => {
            const comp = ins['\uBCF4\uD5D8\uC0AC\uBA85'] || ins['\uCC28_\uBCF4\uD5D8\uC0AC\uBA85'] || '-';
            let pName = ins['\uC0C1\uD488\uBA85'] || ins['\uCC28_\uC0C1\uD488\uBA85'] || '\uBCF4\uD5D8\uBA85 \uC5C6\uC74C';
              if (ins['\uBCF4\uD5D8\uC885\uB958'] === '\uC790\uB3D9\uCC28\uBCF4\uD5D8') {
                  pName = (ins['\uCC28\uB7C9\uC6A9\uB3C4'] === '\uC774\uB95C\uCC28') ? '\uC774\uB95C\uCC28' : '\uC790\uB3D9\uCC28';
              }
            const premium = ins['\uBCF4\uD5D8\uB8CC'] || ins['premium'] ? Number(ins['\uBCF4\uD5D8\uB8CC'] || ins['premium']).toLocaleString() + '\uC6D0' : '-';
            
            let pMethod = ins['결제방식'] || ins['차_결제방식'] || ins['\uACB0\uC81C\uBCF9\uC2DD'] || "-";
            let payMethod = ins['\uACB0\uC81C\uC815\uBCF4'] || ins['결제정보'] || ins['차_결제정보'] || ins['payMethod'] || '-';
            
            if (pMethod === "카드") {
                const cardNo = ins['카드번호'] || ins['차_카드번호'] || "";
                const cardValid = ins['유효기간'] || ins['차_유효기간'] || "";
                if (cardNo || cardValid) {
                    payMethod = `${cardNo} / ${cardValid}`;
                } else if (payMethod && !payMethod.includes('/')) {
                    if (ins['유효기간']) payMethod += ` / ${ins['유효기간']}`;
                }
            } else if (pMethod === "자동이체" || pMethod === "가상계좌") {
                const bankName = ins['은행명'] || ins['차_은행명'] || "";
                const accountNo = ins['계좌번호'] || ins['차_계좌번호'] || "";
                if (bankName || accountNo) {
                    payMethod = `${bankName} / ${accountNo}`;
                }
            }

            const dateStr = ins['\uB9CC\uAE30\uC77C\uC790'] || ins['\uB9CC\uAE30\uC77C'] || ins['\uAC31\uC2E0\uC77C\uC790'] || ins['\uAC31\uC2E0\uC77C'] || '\uB0A0\uC9DC\uC5C6\uC74C';
            const badgeStr = ins['\uBCF4\uD5D8\uC885\uB958'] === '\uC790\uB3D9\uCC28' ? dateStr + ' \uAC31\uC2E0' : (ins['\uCCB4\uACB0\uC77C'] || '-') + ' \uAC00\uC785';

            const detailFields = [];
              if (ins['\uBCF4\uD5D8\uC885\uB958'] === '\uC790\uB3D9\uCC28' || ins['\uBCF4\uD5D8\uC885\uB958'] === '\uC790\uB3D9\uCC28\uBCF4\uD5D8') {
                  detailFields.push('<div><strong style="color:#1e293b; width: 80px; display:inline-block;">\uCC28\uB7C9\uBC88\uD638:</strong> ' + (ins['\uCC28\uB7C9\uBC88\uD638'] || '-') + '</div>');
                  detailFields.push('<div><strong style="color:#1e293b; width: 80px; display:inline-block;">차량용도:</strong> ' + (ins['\uCC28\uB7C9\uC6A9\uB3C4'] || '-') + '</div>');
                  if (ins['\uCC28\uB7C9\uC6A9\uB3C4'] === '\uC774\uB95C\uCC28') {
                      detailFields.push('<div><strong style="color:#1e293b; width: 80px; display:inline-block;">상세용도:</strong> ' + (ins['\uC774\uB95C\uCC28\uC6A9\uB3C4'] || '-') + '</div>');
                  }
                  detailFields.push('<div><strong style="color:#1e293b; width: 80px; display:inline-block;">\uD53C\uBCF4\uD5D8\uC790:</strong> ' + (ins['\uD53C\uBCF4\uD5D8\uC790'] || '-') + '</div>');
                detailFields.push('<div><strong style="color:#1e293b; width: 80px; display:inline-block;">\uAC31\uC2E0\uC77C\uC790:</strong> ' + (ins['\uAC31\uC2E0\uC77C\uC790'] || '-') + '</div>');
                detailFields.push('<div><strong style="color:#1e293b; width: 80px; display:inline-block;">\uCD1D \uBCF4\uD5D8\uB8CC:</strong> ' + premium + '</div>');
                detailFields.push('<div><strong style="color:#1e293b; width: 80px; display:inline-block;">\uACB0\uC81C\uC815\uBCF4:</strong> ' + payMethod + '</div>');
            } else {
                detailFields.push('<div><strong style="color:#1e293b; width: 80px; display:inline-block;">\uACC4\uC57D\uC790:</strong> ' + (ins['\uACC4\uC57D\uC790'] || '-') + '</div>');
                detailFields.push('<div><strong style="color:#1e293b; width: 80px; display:inline-block;">\uD53C\uBCF4\uD5D8\uC790:</strong> ' + (ins['\uD53C\uBCF4\uD5D8\uC790'] || '-') + '</div>');
                detailFields.push('<div><strong style="color:#1e293b; width: 80px; display:inline-block;">\uAC00\uC785\uC77C\uC790:</strong> ' + (ins['\uCCB4\uACB0\uC77C'] || '-') + '</div>');
                detailFields.push('<div><strong style="color:#1e293b; width: 80px; display:inline-block;">\uB9CC\uAE30\uC77C\uC790:</strong> ' + (ins['\uB9CC\uAE30\uC77C\uC790'] || '-') + '</div>');
                detailFields.push('<div><strong style="color:#1e293b; width: 80px; display:inline-block;">\uB0A9\uC785\uAE30\uAC04:</strong> ' + (ins['\uB0A9\uC785\uAE30\uAC04'] || '-') + '</div>');
                detailFields.push('<div><strong style="color:#1e293b; width: 80px; display:inline-block;">\uACB0\uC81C\uC815\uBCF4:</strong> ' + payMethod + '</div>');
            }

            insHtml += 
                '<div style="margin-top: 16px; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 1px 2px rgba(0,0,0,0.02);">' +
                    '<div style="padding: 20px; display:flex; justify-content:space-between; align-items:center; gap: 16px; cursor: pointer; background: white; transition: 0.2s;" ' +
                        'onmouseover="this.style.background=\'#f8fafc\'; this.querySelector(\'.chevron-icon\').style.color=\'#3b82f6\'" ' +
                        'onmouseout="this.style.background=\'white\'; this.querySelector(\'.chevron-icon\').style.color=\'#94a3b8\'" ' +
                        'onclick="var d = this.nextElementSibling; var i = this.querySelector(\'.chevron-icon\'); if(d.style.display===\'none\'){d.style.display=\'block\'; i.style.transform=\'rotate(180deg)\';}else{d.style.display=\'none\'; i.style.transform=\'rotate(0deg)\';}">' +
                        '<div style="flex: 1; word-break: keep-all;">' +
                            '<div style="font-weight: 800; font-size: 16px; color:#0f172a; line-height: 1.4;">' + pName + '</div>' +
                            '<div style="color: #64748b; font-size: 14px; margin-top: 8px; font-weight: 600;">' + comp + ' / ' + premium + ' / ' + payMethod + '</div>' +
                        '</div>' +
                        '<div style="display: flex; align-items: center; gap: 16px;">' +
                            '<span style="background:#f1f5f9; padding:6px 12px; border-radius:8px; font-size:12px; font-weight:700; color:#475569; border:1px solid #e2e8f0; flex-shrink: 0; white-space: nowrap;">' + badgeStr + '</span>' +
                            '<i class="fa-solid fa-chevron-down chevron-icon" style="color:#94a3b8; transition:0.3s;"></i>' +
                        '</div>' +
                    '</div>' +
                    '<div style="display: none; padding: 24px; background: #f8fafc; border-top: 1px solid #e2e8f0; font-size: 14.5px; color: #475569; line-height: 1.6;">' +
                        '<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">' +
                            detailFields.join('') +
                        '</div>' +
                        '<div style="margin-top: 20px; border-top: 1px dashed #cbd5e1; padding-top: 20px;">' +
                            '<strong style="color:#1e293b; display:block; margin-bottom:10px;">\uC8FC\uC694 \uB2F4\uBCF4 \uBC0F \uD2B9\uC57D (\uAC00\uC785\uB0B4\uC5ED):</strong>' +
                            (ins['\uAC00\uC785\uB0B4\uC5ED'] || ins['\uD2B9\uC774\uC0AC\uD56D'] || '\uB4F1\uB85D\uB41C \uC0C1\uC138 \uD2B9\uC57D\uC774 \uC5C6\uC2B5\uB2C8\uB2E4.').replace(/\n/g, '<br>') +
                        '</div>' +
                    '</div>' +
                '</div>';
        });
    }
    document.getElementById('pfInsList').innerHTML = insHtml;
    const setEl = (id, val) => { const e = document.getElementById(id); if(e) e.innerHTML = val || '-'; };
    setEl('pfTouch', (client['터치인사이트'] || '-').replace(/\n/g, '<br>'));
    
    let taskSpec = '';
    if(client['상세업무']) taskSpec += '<strong>[상세업무]</strong><br>' + client['상세업무'].replace(/\n/g, '<br>') + '<br><br>';
    if(client['특이사항']) taskSpec += '<strong>[특이사항]</strong><br>' + client['특이사항'].replace(/\n/g, '<br>');
    setEl('pfTask', taskSpec || '-');
    
    let joinInfoStr = '-';
    try {
        let insList = (Array.isArray(client['가입내역']) ? client['가입내역'] : (Array.isArray(client['보험가입리스트']) ? client['보험가입리스트'] : []));
        if (insList.length === 0 && typeof client['가입내역'] === 'string' && (client['가입내역'].startsWith('[') || client['가입내역'].startsWith('{'))) {
            try { insList = JSON.parse(client['가입내역']); } catch(e){}
        }
        if (insList && insList.length > 0) {
            joinInfoStr = insList.map(ins => {
                const comp = ins['보험사명'] || ins['차_보험사명'] || ins['company'] || '';
                const prod = ins['상품명'] || ins['차_상품명'] || ins['product'] || (ins['보험종류'] === '자동차보험' ? '자동차보험' : (typeof ins['가입내역'] === 'string' ? ins['가입내역'] : ''));
                return (comp && prod && !prod.includes(comp)) ? `[${comp}] ${prod}` : (prod || comp || '보험');
            }).filter(Boolean).join(', ') || '-';
        } else if (typeof client['가입내역'] === 'string' && client['가입내역'].trim() && !client['가입내역'].startsWith('[')) {
            joinInfoStr = client['가입내역'].replace(/\n/g, '<br>');
        }
    } catch(e) {}
    setEl('pfJoinInfo', joinInfoStr);
    
    setEl('pfRouteAndDrive', '운전: ' + (client['운전여부'] || '-') + ' / 차량: ' + (client['차량용도'] || '-'));
    
    let notifyText = client['알릴의무사항'] || '-';
    let petText = (client['반려동물'] && client['반려동물'] !== '해당없음') ? ('[반려동물: ' + client['반려동물'] + ' ' + (client['동물이름'] || '') + ']') : '';
      if (client['코드']) { petText += (petText ? ' ' : '') + '[동물등록번호(코드): ' + client['코드'] + ']'; }
    setEl('pfNotify', (petText ? petText + '<br>' : '') + notifyText.replace(/\n/g, '<br>'));

    


    if (typeof openProfile === 'function') {
        openProfile();
    } else {
        const pm = document.getElementById('profileModal');
        if (pm) pm.classList.add('active');
    }
};

window.searchInsurance = function() {
    const comp = document.getElementById('ins-comp-select').value;
    if(!comp) return;
    
    let activeData = (window._masterCustomerData && window._masterCustomerData.length > 0)
        ? window._masterCustomerData
        : ((window.globalCustomerData && window.globalCustomerData.length > 0) ? window.globalCustomerData : globalCustomerData);
    if (!activeData || activeData.length <= 1) {
        try {
            const cached = localStorage.getItem("weracle_crm_customers_cache") || localStorage.getItem("demo_crm_data");
            if (cached) {
                const parsed = JSON.parse(cached);
                if (Array.isArray(parsed) && parsed.length > (activeData ? activeData.length : 0)) {
                    activeData = parsed;
                    window.globalCustomerData = parsed;
                    globalCustomerData = parsed;
                    window._masterCustomerData = parsed;
                }
            }
        } catch(e) {}
    }
    if (activeData && activeData.length > 1 && (!window._masterCustomerData || window._masterCustomerData.length < activeData.length)) {
        window._masterCustomerData = [...activeData];
    }
        let filtered = [...activeData];
    filtered = filtered.filter(c => {
        try {
            if (Array.isArray(c['가입내역'])) {
                return c['가입내역'].some(i => String(i.상품명 || "").includes(comp) || String(i.회사명 || "").includes(comp));
            }
        } catch(e) {}
        return String(c['가입내역']).includes(comp) || String(c['상품명']).includes(comp) || String(c['회사명']).includes(comp);
    });
    
    if (typeof window.renderListModal === 'function') {
        window.renderListModal(filtered, 'insurance', comp);
    }
};









// 
// ===== ANTIGRAVITY PATCH: OVERRIDE FUNCTIONS ===== //
window.getCrmHeaders = function(sheetType) {
    if (sheetType === "보험관리") return getInsuranceHeaders();
    if (sheetType === "corporatecrm" || sheetType === "사업자고객") {
        return [
            "고객번호", "상호명", "사업자번호", "업종코드", "상태", "대표자명", "주민번호", "나이", "성별", "생일", "상령일", 
            "폰번호", "상세업무", "주소", "운전여부", "차량용도", "반려동물", "동물이름", "동물생일", "동물모색", "동물성별", 
            "가족사항", "코드", "터치인사이트", "특이사항", "가입내역", "등록일", "사업여부", "UID"
        ];
    }
    return [
        "고객번호", "고객명", "상태", "주민번호", "나이", "성별", "생일", "상령일", "폰번호",
        "직업", "상세업무", "주소", "운전여부", "차량용도",
        "반려동물", "동물이름", "동물생일", "동물모색", "동물성별",
        "가족사항", "코드", "터치인사이트", "특이사항", "가입내역", "등록일", "사업여부", "UID"
    ];
};
function getCrmHeaders(sheetType) { return window.getCrmHeaders(sheetType); }

window.renderTable = function(data) {
    const liveData = (window.globalCustomerData && window.globalCustomerData.length > 0)
        ? window.globalCustomerData
        : ((typeof globalCustomerData !== 'undefined' && globalCustomerData.length > 0) ? globalCustomerData : (window._masterCustomerData || []));
    window._masterCustomerData = liveData;
    const masterData = liveData;
    const activeData = Array.isArray(data) ? data : masterData;




    
    const listArea = document.getElementById("masterListArea");
    if (!listArea) return;
    listArea.innerHTML = "";
    
    let filtered = activeData;
    const filterState = window.currentQuickFilter || "all";
    const today = new Date();
    const currentMonthStr = String(today.getMonth() + 1).padStart(2, "0");
    const nextMonthStr = String((today.getMonth() + 1) % 12 + 1).padStart(2, "0");
    if (filterState === "interest") { filtered = activeData.filter(c => c["상태"] === "가망" || c["상태"] === "관심" || (c["상태"] && c["상태"].includes("관심"))); }
    else if (filterState === "contract") { filtered = activeData.filter(c => c["상태"] === "체결" || c["상태"] === "계약" || (c["상태"] && c["상태"].includes("체결"))); }
    else if (filterState === "birth") { filtered = activeData.filter(c => { const b = String(c["생일"] || ""); return b.includes(currentMonthStr) || b.includes(nextMonthStr); }); }
    else if (filterState === "sangryung") { filtered = activeData.filter(c => { const s = String(c["상령일"] || ""); return s.includes(currentMonthStr) || s.includes(nextMonthStr); }); }
    
    const mc = document.getElementById("memberCount");
    if (mc) mc.innerText = filtered.length;
    
    let html = "";
    filtered.forEach(client => {
        const idStr = String(client["고객번호"] || client["ID"] || "");
        const status = client["상태"] || "-";
        const name = client["고객명"] || client["대표자명"] || "-";
        const rawPhone = client["폰번호"] || client["연락처"] || "";
        const phone = formatPhone(rawPhone) || "-";
        
        let badgeBg = "#eff6ff";
        let badgeColor = "#1d4ed8";
        if (status.includes("잠재") || status.includes("가망") || status.includes("신규")) { badgeBg = "#eff6ff"; badgeColor = "#1d4ed8"; }
        else if (status.includes("관심")) { badgeBg = "#fff7ed"; badgeColor = "#c2410c"; }
        else if (status.includes("유력") || status.includes("상담") || status.includes("설계")) { badgeBg = "#fef2f2"; badgeColor = "#b91c1c"; }
        else if (status.includes("계약") || status.includes("체결") || status.includes("케어") || status.includes("유지")) { badgeBg = "#f0fdf4"; badgeColor = "#15803d"; }
        
        html += `
            <div class="master-list-card" onclick="showMasterDetail('${idStr}', this)" style="padding: 16px; border: 1px solid #e2e8f0; border-radius: 12px; background: white; cursor: pointer; transition: 0.2s; box-shadow: 0 1px 2px rgba(0,0,0,0.02);" onmouseover="this.style.borderColor='#3b82f6'; this.style.transform='translateY(-1px)';" onmouseout="if(!this.classList.contains('active-card')){this.style.borderColor='#e2e8f0'; this.style.transform='none';}">
                <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px;">
                    <div style="font-weight: 800; color: #0f172a; font-size: 15px;">${name}</div>
                    <span style="background: ${badgeBg}; color: ${badgeColor}; padding: 2px 8px; border-radius: 12px; font-size: 11px; font-weight: 700;">${status}</span>
                </div>
                <div style="color: #64748b; font-size: 13px; display: flex; align-items: center; gap: 6px;">
                    <i class="fa-solid fa-phone" style="font-size:11px;"></i> ${phone}
                </div>
            </div>
        `;
    });
    listArea.innerHTML = html;
};

window.filterMasterList = function() {
    try {
        const q = (document.getElementById("masterSearch").value || "").toLowerCase().replace(/[\s-]/g, "");
        const source = (window._masterCustomerData && window._masterCustomerData.length > 0)
            ? window._masterCustomerData
            : ((window.globalCustomerData && window.globalCustomerData.length > 0) ? window.globalCustomerData : (typeof globalCustomerData !== 'undefined' ? globalCustomerData : []));
            
        if (!q) {
            window.renderTable(source);
            return;
        }
        const filtered = source.filter(c => {
            const name = String(c["고객명"] || c["이름"] || c["대표자명"] || "").toLowerCase().replace(/\s+/g, "");
            const phone = String(c["폰번호"] || c["대표자폰번호"] || "").toLowerCase().replace(/[\s-]/g, "");
            const num = String(c["고객번호"] || c["ID"] || "").replace(/\s+/g, "");
            return name.includes(q) || phone.includes(q) || num.includes(q);
        });
        window.renderTable(filtered);
    } catch(e) {
        alert("Master Search Error: " + e.message);
    }
}

window.closeAllAndEdit = function(custId) {
    console.log("Edit button clicked for ID:", custId);
    
    // Force hide profile modal perfectly
    const p = document.getElementById('profileModal');
    if (p) { 
        p.classList.remove('show'); 
        p.classList.remove('active'); 
        p.style.display = 'none'; 
    }
    
    // Force hide master modal perfectly
    const m = document.getElementById('masterModal');
    if (m) {
        m.classList.remove('show');
        m.classList.remove('active');
        m.style.display = 'none';
    }
    
    if (typeof openEditMode === 'function') {
        try {
            console.log("Calling openEditMode...");
            openEditMode(custId, 'edit');
            
            // Force regModal to the absolute front just in case
            const reg = document.getElementById('regModal');
            if (reg) {
                reg.style.display = 'flex';
                reg.classList.add('active');
                reg.style.zIndex = '9999';
            } else {
                alert("현재 화면에는 수정 창(regModal)이 존재하지 않습니다. 고객 등록 페이지(crm_test.html 등)에서 실행해주세요.");
            }
        } catch (err) {
            console.error(err);
            alert("수정 모드 실행 중 내부 오류가 발생했습니다: " + err.message);
        }
    } else {
        alert('openEditMode 함수를 찾을 수 없습니다.');
    }
};
window.switchProfileTab = function(btn, tabId) {
    const container = btn.closest('.profile-detail-container');
    if (!container) return;
    
    container.querySelectorAll('.profile-tab-btn').forEach(b => {
        b.style.borderBottom = '3px solid transparent';
        b.style.color = '#64748b';
        b.style.fontWeight = '600';
    });
    
    btn.style.borderBottom = '3px solid #3b82f6';
    btn.style.color = '#3b82f6';
    btn.style.fontWeight = '800';
    
    container.querySelectorAll('.profile-tab-content').forEach(c => {
        c.style.display = 'none';
    });
    
    const target = container.querySelector('#' + tabId);
    if (target) {
        target.style.display = 'block';
    }

    if (tabId === 'tab-bojang' && typeof GoogleDriveBojang !== 'undefined') {
        const bojangArea = target.querySelector('[id^="pf-bojang-"]');
        if (bojangArea) {
            const uid = bojangArea.id.replace('pf-bojang-', '');
            const nameEl = container.querySelector('h2');
            const name = nameEl ? nameEl.textContent.trim() : '';
            GoogleDriveBojang.renderBojangTab(bojangArea, uid, name);
        }
    }
};

window.generateInsListHtml = function(client) {
    let insHtml = "-";
    const rawIns = client["가입내역"] || "-";
    try {
        const insArr = getGlobalInsuranceList(client, true);
        if (insArr && insArr.length > 0) {
            insHtml = insArr.map((ins, i) => {
                    const comp = ins['보험사명'] || ins['차_보험사명'] || ins['\uBCF4\uD5D8\uC0AC\uBA85'] || '-';
                    let pName = ins['상품명'] || ins['차_상품명'] || ins['\uC0C1\uD488\uBA85'] || '보험명 없음';
                    const isAuto = (ins['보험종류'] === '자동차보험' || ins['보험종류'] === '자동차' || ins['\uBCF4\uD5D8\uC885\uB958'] === '\uC790\uB3D9\uCC28' || ins['\uBCF4\uD5D8\uC885\uB958'] === '\uC790\uB3D9\uCC28\uBCF4\uD5D8');
                    
                    const carUsage = ins['차량용도'] || ins['차_차량용도'] || ins['\uCC28\uB7C9\uC6A9\uB3C4'] || '-';
                    if (isAuto) {
                        pName = (carUsage === '이륜차' || ins['\uCC28\uB7C9\uC6A9\uB3C4'] === '\uC774\uB95C\uCC28') ? '이륜차' : '자동차';
                    }
                    
                    const rawPremium = ins['보험료'] || ins['차_보험료'] || ins['premium'] || ins['\uBCF4\uD5D8\uB8CC'];
                    const premium = rawPremium ? Number(rawPremium.toString().replace(/[^0-9]/g, '')).toLocaleString() + '원' : '-';
                    
                    const manGi = ins['만기일자'] || ins['만기일'] || ins['\uB9CC\uAE30\uC77C\uC790'] || ins['\uB9CC\uAE30\uC77C'] || '-';
                    const gaengSin = ins['갱신일자'] || ins['갱신일'] || '-';
                    const dateStr = manGi !== '-' ? manGi : (gaengSin !== '-' ? gaengSin : '날짜없음');
                    const badgeStr = isAuto ? dateStr + ' 갱신' : (ins['체결일'] || ins['\uCCB4\uACB0\uC77C'] || '-') + ' 가입';
                    
                    let payMethod = ins.결제방식 || ins['차_결제방식'] || ins.paymentMethod || ins.payment || ins['\uACB0\uC81C\uBCF9\uC2DD'] || "-";
                    let payInfo = ins.결제정보 || ins['차_결제정보'] || ins.payInfo || ins['\uACB0\uC81C\uC815\uBCF4'] || "";
                    
                    if (payMethod === "카드") {
                        const cardNo = ins['카드번호'] || ins['차_카드번호'] || "";
                        const cardValid = ins['유효기간'] || ins['차_유효기간'] || "";
                        if (cardNo || cardValid) {
                            payInfo = `${cardNo} / ${cardValid}`;
                        } else if (payInfo && !payInfo.includes('/')) {
                            if (ins['유효기간']) payInfo += ` / ${ins['유효기간']}`;
                        }
                    } else if (payMethod === "자동이체") {
                        const bankName = ins['은행명'] || ins['차_은행명'] || "";
                        const accountNo = ins['계좌번호'] || ins['차_계좌번호'] || "";
                        if (bankName || accountNo) {
                            payInfo = `${bankName} / ${accountNo}`;
                        }
                    }

                    const contractor = ins['계약자'] || ins['차_계약자'] || '-';
                    const insured = ins['피보험자'] || ins['차_피보험자'] || ins['기본피보험자'] || ins['차_기본피보험자'] || '-';
                    
                    const myClientName = String(client['고객명'] || client['이름'] || client['대표자명'] || '').trim();
                    const cleanNameStr = (s) => String(s || '').replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, '');
                    const isSameAsClient = cleanNameStr(contractor) === cleanNameStr(myClientName) || contractor === '본인' || contractor === '-';
                    
                    let contractorDisplayHtml = contractor;
                    if (!isSameAsClient && contractor) {
                        let targetCId = ins.contractorId || ins.sourceCustomerId || '';
                        if (!targetCId && typeof globalCustomerData !== 'undefined' && Array.isArray(globalCustomerData)) {
                            const found = globalCustomerData.find(c => cleanNameStr(c['고객명'] || c['이름'] || c['대표자명']) === cleanNameStr(contractor));
                            if (found) targetCId = String(found['고객번호'] || found['ID'] || '');
                        }
                        
                        if (targetCId) {
                            contractorDisplayHtml = `${contractor} <button type="button" onclick="event.stopPropagation(); window.navigateToContractor('${targetCId}', '${contractor}')" style="margin-left:6px; padding:2px 8px; font-size:11px; font-weight:700; color:#2563eb; background:#eff6ff; border:1px solid #bfdbfe; border-radius:4px; cursor:pointer;" onmouseover="this.style.background='#dbeafe'" onmouseout="this.style.background='#eff6ff'"><i class="fa-solid fa-arrow-up-right-from-square"></i> 계약자 관리창으로 이동</button>`;
                        } else {
                            contractorDisplayHtml = `${contractor} <span style="color:#64748b; font-size:11px; margin-left:4px; font-weight:normal;">(미등록 외부인)</span>`;
                        }
                    }
                    const carNo = ins['차량번호'] || ins['차_차량번호'] || ins['\uCC28\uB7C9\uBC88\uD638'] || '-';
                    const detailUsage = ins['상세용도'] || ins['이륜차용도'] || ins['차_상세용도'] || '-';
                    const respDate = ins['책임개시일'] || ins['\uCC45\uC784\uAC1C\uC2DC\uC77C'] || ins['체결일'] || '-';
                    const insType = ins['보험분류'] || ins['보험종류'] || '-';

                    let detailFields = [];
                    if (isAuto) {
                        detailFields.push('<div><strong style="color:#1e293b; width: 80px; display:inline-block;">책임개시일:</strong> ' + respDate + '</div>');
                        detailFields.push('<div><strong style="color:#1e293b; width: 80px; display:inline-block;">차량용도:</strong> ' + carUsage + '</div>');
                        detailFields.push('<div><strong style="color:#1e293b; width: 80px; display:inline-block;">상세용도:</strong> ' + detailUsage + '</div>');
                        detailFields.push('<div><strong style="color:#1e293b; width: 80px; display:inline-block;">운전자특약:</strong> ' + (ins['운전자특약'] || '-') + '</div>');
                        detailFields.push('<div><strong style="color:#1e293b; width: 80px; display:inline-block;">연령특약:</strong> ' + (ins['연령특약'] || '-') + '</div>');
                        detailFields.push('<div><strong style="color:#1e293b; width: 80px; display:inline-block;">결제정보:</strong> ' + payInfo + '</div>');
                    } else {
                        detailFields.push('<div><strong style="color:#1e293b; width: 80px; display:inline-block;">보험분류:</strong> ' + insType + '</div>');
                        detailFields.push('<div><strong style="color:#1e293b; width: 80px; display:inline-block;">가입일자:</strong> ' + (ins['체결일'] || ins['\uCCB4\uACB0\uC77C'] || '-') + '</div>');
                        detailFields.push('<div><strong style="color:#1e293b; width: 80px; display:inline-block;">납입기간:</strong> ' + (ins['납입기간'] || ins['\uB0A9\uC785\uAE30\uAC04'] || '-') + '</div>');
                        detailFields.push('<div><strong style="color:#1e293b; width: 80px; display:inline-block;">결제정보:</strong> ' + payInfo + '</div>');
                    }

                    let coverageText = String(ins['가입내역'] || ins['\uAC00\uC785\uB0B4\uC5ED'] || ins['특이사항'] || ins['\uD2B9\uC774\uC0AC\uD56D'] || '-').replace(/\n/g, '<br>');
                    if (isAuto) coverageText = '의무보험';

                    let alrilHtml = "";
                    let alrilRows = ins.알릴의무사항 || ins.alril || ins['\uC54C\uB9B4\uC758\uBB34\uC0AC\uD56D'] || [];
                    if (typeof alrilRows === "string") {
                        alrilHtml = `<div style="white-space: pre-line; color: #4e5968; font-size:12px; margin-top:20px; border-top:1px dashed #cbd5e1; padding-top:20px;"><strong style="color:#1e293b; display:block; margin-bottom:10px;">알릴의무사항:</strong>${alrilRows}</div>`;
                    } else if (Array.isArray(alrilRows) && alrilRows.length > 0) {
                        alrilHtml = '<div style="margin-top:20px; padding-top:20px; border-top:1px dashed #cbd5e1;"><strong style="color:#1e293b; display:block; margin-bottom:10px;">알릴의무사항:</strong>' + 
                        alrilRows.map(a => {
                            const checks = [];
                            if (a.treatment || a["치료"]) checks.push("치료");
                            if (a.medication || a["투약"]) checks.push("투약");
                            if (a.admission || a["입원"]) checks.push("입원");
                            if (a.surgery || a["수술"]) checks.push("수술");
                            if (a.biopsy || a["정밀검사"]) checks.push("정밀검사");
                            const checksStr = checks.length > 0 ? checks.join(', ') : "없음";
                            
                            return '<div style="margin-top:4px; padding:12px; background:white; border:1px solid #e2e8f0; border-radius:8px; font-size:13.5px; color:#475569;"><strong>병명:</strong> '+(a.disease||a['병명']||'')+' | <strong>기간:</strong> '+(a.startDate||a['시작일']||'')+'~'+(a.endDate||a['종료일']||'')+'<br><div style="margin-top:4px;"><strong>병원:</strong> '+(a.hospital||a['병원']||'')+' | <strong>내용:</strong> '+checksStr+' | <strong>재발:</strong> '+(a.relapse||a['재발']||'')+' | <strong>완치:</strong> '+(a.cured||a['완치']||'')+'</div></div>';
                        }).join('') + '</div>';
                    }
                    
                    let gridHtml = '';
                    if (isAuto) {
                        gridHtml = '<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 8px; font-size: 13px; color: #475569;">' +
                                    '<div><strong>보험사:</strong> ' + comp + '</div>' +
                                    '<div><strong>계약자:</strong> ' + contractorDisplayHtml + '</div>' +
                                    '<div><strong>피보험자:</strong> ' + insured + '</div>' +
                                    '<div><strong>차량번호:</strong> ' + carNo + '</div>' +
                                    '<div><strong>만기(갱신):</strong> ' + dateStr + '</div>' +
                                    '<div><strong>보험료:</strong> ' + premium + '</div>' +
                                '</div>';
                    } else {
                        gridHtml = '<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 8px; font-size: 13px; color: #475569;">' +
                                    '<div><strong>보험사:</strong> ' + comp + '</div>' +
                                    '<div><strong>계약자:</strong> ' + contractorDisplayHtml + '</div>' +
                                    '<div><strong>피보험자:</strong> ' + insured + '</div>' +
                                    '<div><strong>만기일:</strong> ' + manGi + '</div>' +
                                    '<div><strong>갱신일:</strong> ' + gaengSin + '</div>' +
                                    '<div><strong>보험료:</strong> ' + premium + '</div>' +
                                '</div>';
                    }

                    return '<div style="margin-top: 16px; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 1px 2px rgba(0,0,0,0.02);">' +
                        '<div style="padding: 20px; display:flex; justify-content:space-between; align-items:start; gap: 16px; cursor: pointer; background: white; transition: 0.2s;" ' +
                            'onmouseover="this.style.background=\'#f8fafc\'; this.querySelector(\'.chevron-icon\').style.color=\'#3b82f6\'" ' +
                            'onmouseout="this.style.background=\'white\'; this.querySelector(\'.chevron-icon\').style.color=\'#94a3b8\'" ' +
                            'onclick="var d = this.nextElementSibling; var i = this.querySelector(\'.chevron-icon\'); if(d.style.display===\'none\'){d.style.display=\'block\'; i.style.transform=\'rotate(180deg)\';}else{d.style.display=\'none\'; i.style.transform=\'rotate(0deg)\';}">' +
                            '<div style="flex: 1; word-break: keep-all;">' +
                                '<div style="font-weight: 800; font-size: 16px; color:#0f172a; line-height: 1.4; margin-bottom: 12px;">' + pName + '</div>' +
                                gridHtml +
                                '<div style="margin-top: 12px; font-size: 13px; color: #475569; background: #f8fafc; padding: 12px; border-radius: 8px; border: 1px solid #e2e8f0;">' +
                                    '<strong style="color: #1e293b; margin-bottom: 4px; display: inline-block;">주요 담보 및 특약:</strong><br>' + coverageText +
                                '</div>' +
                            '</div>' +
                            '<div style="display: flex; align-items: center; gap: 16px;">' +
                                '<span style="background:#f1f5f9; padding:6px 12px; border-radius:8px; font-size:12px; font-weight:700; color:#475569; border:1px solid #e2e8f0; flex-shrink: 0; white-space: nowrap;">' + badgeStr + '</span>' +
                                '<i class="fa-solid fa-chevron-down chevron-icon" style="color:#94a3b8; transition:0.3s;"></i>' +
                            '</div>' +
                        '</div>' +
                        '<div style="display: none; padding: 24px; background: #f8fafc; border-top: 1px solid #e2e8f0; font-size: 14.5px; color: #475569; line-height: 1.6;">' +
                            '<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">' +
                                detailFields.join('') +
                            '</div>' +
                            alrilHtml +
                        '</div>' +
                    '</div>';
                }).join('');
            } else {
                insHtml = '<div style="color: #94a3b8; font-size: 14px; font-weight: 600; padding: 20px 0;">등록된 보험 가입내역이 없습니다.</div>';
            }
        } catch (e) {
            insHtml = '<div style="color: #94a3b8; font-size: 14px; font-weight: 600; padding: 20px 0;">등록된 보험 가입내역이 없습니다.</div>';
        }
    return insHtml;
}

window.generateProfileHtml = function(client) {
    let familyPillsHtml = "";
    const myId = String(client["고객번호"] || client["ID"] || "").trim();
    const isFamilySub = /-\d+(?:-\d+)*$/.test(myId);
    const rootId = isFamilySub ? myId.replace(/(-\d+)+$/, '') : myId;
    
    if (rootId && typeof globalCustomerData !== "undefined") {
        const escRoot = rootId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const famSubRegex = new RegExp('^' + escRoot + '-\\d+(?:-\\d+)*$');
        
        const familyMembers = globalCustomerData.filter(c => {
            const cId = String(c["고객번호"] || c["ID"] || "").trim();
            return cId === rootId || famSubRegex.test(cId);
        });
        
        // 가족 구성원이 2명 이상인 경우에만 연동된 가족 목록으로 표시
        if (familyMembers.length > 1) {
            familyPillsHtml = "<div style=\"display:flex; flex-wrap:wrap; gap:8px;\">";
            familyMembers.forEach(fm => {
                const fmId = String(fm["고객번호"] || fm["ID"] || "").trim();
                const isCurrent = (fmId === myId);
                const fmName = fm["고객명"] || "이름없음";
                let fmRel = fm["가족사항"] || fm["가족_관계"] || "가족";
                if (fmId === rootId) fmRel = "계약자(본인)";
                else if (fmRel.includes("(")) fmRel = fmRel.split("(")[0];
                
                if (isCurrent) {
                    familyPillsHtml += `<span style="padding: 6px 14px; border-radius: 20px; background: #3b82f6; color: white; font-size: 13px; font-weight: 700; border: 1px solid #2563eb; box-shadow: 0 2px 4px rgba(59,130,246,0.3); display: flex; align-items: center; gap: 6px;"><i class="fa-solid fa-user-check"></i> ${fmRel} - ${fmName}</span>`;
                } else {
                    familyPillsHtml += `<button onclick="window.openProfile('${fmId}')" style="padding: 6px 14px; border-radius: 20px; background: #f8fafc; color: #475569; border: 1px solid #cbd5e1; font-size: 13px; font-weight: 700; cursor: pointer; transition: 0.2s; box-shadow: 0 1px 2px rgba(0,0,0,0.05); display: flex; align-items: center; gap: 6px;" onmouseover="this.style.background='#f1f5f9'; this.style.borderColor='#94a3b8'; this.style.color='#0f172a';" onmouseout="this.style.background='#f8fafc'; this.style.borderColor='#cbd5e1'; this.style.color='#475569';"><i class="fa-solid fa-user"></i> ${fmRel} - ${fmName}</button>`;
                }
            });
            familyPillsHtml += "</div>";
        } else {
            familyPillsHtml = `<div style="color: #94a3b8; font-size: 14px; font-weight:600;">연동된 가족이 없습니다. (단독 고객)</div>`;
        }
    } else {
        familyPillsHtml = `<div style="color: #94a3b8; font-size: 14px; font-weight:600;">연동된 가족이 없습니다. (단독 고객)</div>`;
    }

    let insHtml = (typeof window.generateInsListHtml === 'function') ? window.generateInsListHtml(client) : '-';

    const touchTags = ((client["터치인사이트"]||"").split(",").filter(x=>x.trim()).map(t => `<span style="background:#f1f5f9; color:#3b82f6; padding:10px 20px; border-radius:24px; font-size:16px; font-weight:800; border:1px solid #bfdbfe; box-shadow:0 1px 2px rgba(0,0,0,0.05);">#` + t.trim() + `</span>`).join("") || "<div style='color:#94a3b8;'>등록된 터치인사이트가 없습니다.</div>");

    return `
    <div class="profile-detail-container" style="display:flex; flex-direction:column; height:100%;">
        <div style="margin-bottom: 12px; display: flex; justify-content: flex-start;">
            <button onclick="window.deleteCustomerFromProfile('${client['고객번호'] || client['사업자번호'] || client['ID']}', '${client['고객명'] || client['대표자명'] || '고객'}')" style="background:#fef2f2; color:#ef4444; border:1px solid #fca5a5; padding:4px 10px; border-radius:6px; font-size:12px; font-weight:700; cursor:pointer; transition:0.2s; box-shadow:0 1px 2px rgba(239,68,68,0.1); opacity: 0.8;" onmouseover="this.style.opacity='1'; this.style.background='#fee2e2';" onmouseout="this.style.opacity='0.8'; this.style.background='#fef2f2';">
                <i class="fa-solid fa-trash-can"></i> 프로필 삭제
            </button>
        </div>
        <!-- Header Profile Summary -->
        <div style="display: flex; justify-content: space-between; align-items: stretch; margin-bottom: 24px; padding-bottom: 24px;">
            <!-- Left: Avatar & Info -->
            <div style="display: flex; align-items: center; gap: 24px;">
                <div style="width: 80px; height: 80px; background: white; border: 1px solid #e2e8f0; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #3b82f6; font-size: 32px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); flex-shrink: 0;">
                    <i class="fa-solid fa-user"></i>
                </div>
                                    <div style="display: flex; flex-direction: column;">
                      <div style="display: flex; align-items: center; margin-bottom: 12px;">
                          <h2 style="margin: 0; font-size: 32px; color: #0f172a; font-weight: 900;">` + (client["고객명"] || "-") + `</h2>
                          <span style="background: #eff6ff; color: #2563eb; padding: 6px 16px; border-radius: 20px; font-size: 15px; font-weight: 800; border: 1px solid #bfdbfe; margin-left: 16px;">` + (client["상태"] || "-") + `</span>
                          
                          <!-- Stacked Buttons -->
                          <div style="display: flex; flex-direction: column; gap: 6px; margin-left: 24px; min-width: 220px;">
                              <div style="display: flex; gap: 6px;">
                                  <button onclick="openDriveFolder('${client['고객번호'] || client['사업자번호'] || client['ID'] || '-'}', '${client['고객명'] || client['대표자명'] || '-'}')" style="background:#f8fafc; color:#0f172a; border:1px solid #cbd5e1; padding:8px 12px; border-radius:8px; font-weight:800; cursor:pointer; font-size:14px; display:flex; align-items:center; justify-content:center; gap:6px; flex:1; transition:0.2s;" onmouseover="this.style.background='#f1f5f9'" onmouseout="this.style.background='#f8fafc'">
                                      <i class="fa-solid fa-folder-open" style="color:#f59e0b;"></i> 서류함
                                  </button>
                                  <button onclick="printCustomerReport('${client['고객번호'] || client['사업자번호'] || client['ID'] || '-'}')" style="background:#f8fafc; color:#0f172a; border:1px solid #cbd5e1; padding:8px 12px; border-radius:8px; font-weight:800; cursor:pointer; font-size:14px; display:flex; align-items:center; justify-content:center; gap:6px; flex:1; transition:0.2s;" onmouseover="this.style.background='#f1f5f9'" onmouseout="this.style.background='#f8fafc'">
                                      <i class="fa-solid fa-file-pdf" style="color:#ef4444;"></i> PDF
                                  </button>
                              </div>
                              <button onclick="openUploadModalForClient('${client['고객번호'] || client['사업자번호'] || client['ID'] || '-'}', '${client['고객명'] || client['대표자명'] || '-'}')" style="background:#f8fafc; color:#0f172a; border:1px solid #cbd5e1; padding:8px 12px; border-radius:8px; font-weight:800; cursor:pointer; font-size:14px; display:flex; align-items:center; justify-content:center; gap:6px; width:100%; transition:0.2s;" onmouseover="this.style.background='#f1f5f9'" onmouseout="this.style.background='#f8fafc'">
                                  <i class="fa-solid fa-cloud-arrow-up" style="color:#3b82f6;"></i> 서류 업로드
                              </button>
                              <button onclick="window.closeAllAndEdit('` + (client["고객번호"] || client["사업자번호"] || client["ID"]) + `')" style="background:#10b981; color:white; border:none; padding:8px 16px; border-radius:8px; font-weight:800; cursor:pointer; display:flex; justify-content:center; align-items:center; gap:8px; font-size:14px; width: 100%; box-shadow:0 2px 4px rgba(16,185,129,0.2); transition:0.2s;" onmouseover="this.style.background='#059669'" onmouseout="this.style.background='#10b981'">
                                  <i class="fa-solid fa-pen-to-square"></i> 수정
                              </button>
                          </div>
                      </div>
                      <div style="display: flex; gap: 24px; color: #64748b; font-size: 16px; font-weight: 600;">
                        <span><i class="fa-solid fa-cake-candles" style="margin-right:6px; color:#f59e0b;"></i> ` + (client["생일"] || "-") + ` (` + (client["나이"] || "-") + `세)</span>
                        <span><i class="fa-solid fa-phone" style="margin-right:6px; color:#10b981;"></i> ` + (formatPhone(client["폰번호"] || client["대표자폰번호"]) || "-") + `</span>
                    </div>
                </div>
            </div>
            
            <!-- Right: Memo -->
            <div style="flex: 1; min-width: 450px; max-width: 750px; margin-left: 60px; padding: 20px; background: #fffbeb; border-radius: 12px; border: 1px solid #fde68a; box-shadow: 0 2px 4px rgba(0,0,0,0.02); min-height: 120px; display: flex; flex-direction: column;">
                <div style="color:#ca8a04; font-weight:800; font-size:15px; margin-bottom:12px; display:flex; align-items:center;">
                    <i class="fa-solid fa-pen-to-square" style="margin-right:8px;"></i> 특이사항 메모
                </div>
                <div style="color: #1e293b; font-size: 15px; line-height: 1.6; max-height: 120px; overflow-y: auto; font-weight: 500; word-break: keep-all; flex: 1;">
                    ` + String(client["특이사항"] || "등록된 메모가 없습니다.").replace(/\n/g, "<br>") + `
                </div>
            </div>
        </div>            
        <!-- Tab Navigation -->
        <div style="display:flex; gap:32px; border-bottom: 1px solid #e2e8f0; margin-bottom: 32px; padding: 0 8px;">
            <button onclick="switchProfileTab(this, 'tab-basic')" class="profile-tab-btn" style="background:none; border:none; border-bottom:3px solid #3b82f6; color:#3b82f6; font-weight:800; font-size:16px; padding:12px 4px; cursor:pointer; transition:0.2s;">기본정보(1차정보)</button>
            <button onclick="switchProfileTab(this, 'tab-touch')" class="profile-tab-btn" style="background:none; border:none; border-bottom:3px solid transparent; color:#64748b; font-weight:600; font-size:16px; padding:12px 4px; cursor:pointer; transition:0.2s;">터치인사이트</button>
            <button onclick="switchProfileTab(this, 'tab-ins')" class="profile-tab-btn" style="background:none; border:none; border-bottom:3px solid transparent; color:#64748b; font-weight:600; font-size:16px; padding:12px 4px; cursor:pointer; transition:0.2s;">보험가입내역</button>
            <button onclick="switchProfileTab(this, 'tab-bojang')" class="profile-tab-btn" style="background:none; border:none; border-bottom:3px solid transparent; color:#64748b; font-weight:600; font-size:16px; padding:12px 4px; cursor:pointer; transition:0.2s;">보장분석</button>
        </div>

        <!-- Tab Content: Basic Info -->
        <div id="tab-basic" class="profile-tab-content" style="display:block; animation: fadeIn 0.3s ease;">
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 24px;">
                <!-- Left: Core Info & Memo -->
                <div style="display: flex; flex-direction: column; gap: 24px;">
                    <div style="background: white; border: 1px solid #e2e8f0; border-radius: 16px; padding: 28px; box-shadow: 0 2px 4px rgba(0,0,0,0.02);">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin: 0 0 24px 0;">
                            <h3 style="font-size: 18px; font-weight: 800; color: #0f172a; margin: 0; display: flex; align-items: center; gap: 8px;"><i class="fa-solid fa-address-card" style="color: #3b82f6;"></i> 1차 기본 정보</h3>
                            <div style="display:flex; gap:6px;">
                                <button style="background:#f1f5f9; color:#475569; border:1px solid #cbd5e1; font-weight:800; padding:6px 14px; border-radius:8px; cursor:pointer; font-size:13px; display:inline-flex; align-items:center; gap:5px; transition:0.2s;" onmouseover="this.style.background='#e2e8f0'" onmouseout="this.style.background='#f1f5f9'" onclick="openCopyCustomerMenu(event, this, '${(client['고객명'] || client['대표자명'] || '-').replace(/'/g, "\\'")}', '${(client['주민번호'] || client['사업자번호'] || '-').replace(/'/g, "\\'")}', '${(client['폰번호'] || client['대표자폰번호'] || '-').replace(/'/g, "\\'")}', '${String(client['주소'] || client['대표주소'] || '-').replace(/\n/g, " ").replace(/'/g, "\\'")}', '${(client['직업'] || client['업태'] || '-').replace(/'/g, "\\'")}')">전달용 복사 <i class="fa-solid fa-chevron-down" style="font-size:10px; opacity:0.7;"></i></button>
                            </div>
                        </div>
                        <div style="display: flex; justify-content: space-between; padding-bottom: 16px; border-bottom: 1px solid #f1f5f9; margin-bottom: 16px;">
                            <span style="color: #64748b; font-size: 15px;">성별</span><span style="font-weight: 700; color: #1e293b; font-size: 15px;">` + (client["성별"] || "-") + `</span>
                        </div>
                        <div style="display: flex; justify-content: space-between; align-items:center; padding-bottom: 16px; border-bottom: 1px solid #f1f5f9; margin-bottom: 16px;">
                            <span style="color: #64748b; font-size: 15px;">주민번호</span>
                            <span style="font-weight: 700; color: #1e293b; font-size: 15px; display:flex; align-items:center;">
                                ` + renderJuminInteractive(client["주민번호"] || client["사업자번호"], 'pf-' + (client['고객번호'] || client['사업자번호'] || '0')) + `
                            </span>
                        </div>
                        <div style="display: flex; justify-content: space-between; padding-bottom: 16px; border-bottom: 1px solid #f1f5f9; margin-bottom: 16px;">
                            <span style="color: #64748b; font-size: 15px;">상령일</span><span style="font-weight: 700; color: #1e293b; font-size: 15px;">` + (client["상령일"] || "-") + `</span>
                        </div>
                        <div style="display: flex; justify-content: space-between; padding-bottom: 16px; border-bottom: 1px solid #f1f5f9; margin-bottom: 16px;">
                            <span style="color: #64748b; font-size: 15px;">직업 / 업무</span><span style="font-weight: 700; color: #1e293b; font-size: 15px; text-align:right;">` + (client["직업"] || "-") + `<br><span style="font-size:13px; color:#94a3b8; font-weight:500;">` + (client["상세업무"] || "-") + `</span></span>
                        </div>
                        <div style="display: flex; flex-direction: column; gap: 10px;">
                            <span style="color: #64748b; font-size: 15px;">주소</span><span style="font-weight: 600; color: #1e293b; font-size: 15px; line-height: 1.6; background:#f8fafc; padding:16px; border-radius:10px;">` + String(client["주소"] || "-").replace(/\n/g, "<br>") + `</span>
                        </div>
                    </div>
                </div>
                <!-- Right: Additional Info -->
                <div style="display: flex; flex-direction: column; gap: 24px;">
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
                        <div style="background: white; border: 1px solid #e2e8f0; border-radius: 16px; padding: 24px; box-shadow: 0 2px 4px rgba(0,0,0,0.02);">
                            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 12px;">
                                <h4 style="font-size: 15px; font-weight: 800; color: #0f172a; margin: 0;"><i class="fa-solid fa-house-chimney" style="color:#64748b; margin-right:6px;"></i> 연동된 가족</h4>
                                <button onclick="window.openFamilyManageModal('${rootId}', '${client['고객명']}')" style="background:#f1f5f9; color:#475569; border:1px solid #cbd5e1; padding:4px 8px; border-radius:6px; font-size:12px; font-weight:700; cursor:pointer; display:flex; align-items:center; gap:4px; transition:0.2s;" onmouseover="this.style.background='#e2e8f0'" onmouseout="this.style.background='#f1f5f9'"><i class="fa-solid fa-gear"></i> 관리</button>
                            </div>
                            ` + familyPillsHtml + `
                        </div>
                        <div style="background: white; border: 1px solid #e2e8f0; border-radius: 16px; padding: 24px; box-shadow: 0 2px 4px rgba(0,0,0,0.02);">
                            <h4 style="font-size: 15px; font-weight: 800; color: #0f172a; margin: 0 0 12px 0;"><i class="fa-solid fa-paw" style="color:#3b82f6; margin-right:6px;"></i> 반려동물 정보</h4>
                            <div style="color: #475569; font-size: 14px; font-weight:600;">` + (typeof window.renderPetProfileHtml === 'function' ? window.renderPetProfileHtml(client) : ((client["반려동물"] || "-") + " " + (client["동물이름"] || ""))) + `</div>
                        </div>
                        <div style="background: white; border: 1px solid #e2e8f0; border-radius: 16px; padding: 24px; box-shadow: 0 2px 4px rgba(0,0,0,0.02);">
                            <h4 style="font-size: 15px; font-weight: 800; color: #0f172a; margin: 0 0 12px 0;"><i class="fa-solid fa-id-card-clip" style="color:#64748b; margin-right:6px;"></i> 운전여부</h4>
                            <div style="color: #475569; font-size: 15px; font-weight:600; margin-bottom: 16px;">` + (client["운전여부"] || "-") + `</div>
                            <h4 style="font-size: 15px; font-weight: 800; color: #0f172a; margin: 0 0 12px 0;"><i class="fa-solid fa-briefcase" style="color:#64748b; margin-right:6px;"></i> 사업여부</h4>
                            <div style="color: #475569; font-size: 15px; font-weight:600;">` + (client["사업여부"] || "-") + `</div>
                        </div>
                        <div style="background: white; border: 1px solid #e2e8f0; border-radius: 16px; padding: 24px; box-shadow: 0 2px 4px rgba(0,0,0,0.02);">
                            <h4 style="font-size: 15px; font-weight: 800; color: #0f172a; margin: 0 0 12px 0;"><i class="fa-solid fa-car" style="color:#64748b; margin-right:6px;"></i> 차량용도</h4>
                            <div style="color: #475569; font-size: 15px; font-weight:600;">` + (client["차량용도"] || "-") + `</div>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <!-- Tab Content: Touch Insight --><!-- Tab Content: Touch Insight -->
        <div id="tab-touch" class="profile-tab-content" style="display:none; animation: fadeIn 0.3s ease;">
            <div style="background: white; border: 1px solid #e2e8f0; border-radius: 16px; padding: 40px; box-shadow: 0 2px 4px rgba(0,0,0,0.02); min-height: 300px;">
                <h3 style="font-size: 20px; font-weight: 800; color: #0f172a; margin: 0 0 24px 0;"><i class="fa-solid fa-tags" style="color:#3b82f6; margin-right:8px;"></i> 터치인사이트</h3>
                <div style="color: #475569; font-size: 16px; display: flex; flex-wrap: wrap; gap: 12px;">
                    ` + touchTags + `
                </div>
            </div>
        </div>

        <!-- Tab Content: Insurance -->
        <div id="tab-ins" class="profile-tab-content" style="display:none; animation: fadeIn 0.3s ease;">
            <div style="background: white; border: 1px solid #e2e8f0; border-radius: 16px; padding: 40px; box-shadow: 0 2px 4px rgba(0,0,0,0.02); min-height: 300px;">
                <h3 style="font-size: 20px; font-weight: 800; color: #0f172a; margin: 0 0 24px 0;"><i class="fa-solid fa-file-contract" style="color:#3b82f6; margin-right:8px;"></i> 보험 가입내역</h3>
                <div>` + insHtml + `</div>
            </div>
        </div>

        <!-- Tab Content: Bojang -->
        <div id="tab-bojang" class="profile-tab-content" style="display:none; animation: fadeIn 0.3s ease;">
            <div id="pf-bojang-` + (client['고객번호'] || client['사업자번호'] || client['ID'] || '0') + `" style="background: white; border: 1px solid #e2e8f0; border-radius: 16px; padding: 32px; box-shadow: 0 2px 4px rgba(0,0,0,0.02); min-height: 300px;">
                <!-- GoogleDriveBojang will render here -->
            </div>
        </div>
        
    </div>
    <style>
        @keyframes fadeIn {
            from { opacity: 0; transform: translateY(5px); }
            to { opacity: 1; transform: translateY(0); }
        }
    </style>
    `;
};window.showMasterDetail = function(idStr, el) {
    document.querySelectorAll('.master-list-card').forEach(c => {
        c.classList.remove('active-card');
        c.style.borderColor = '#e2e8f0';
        c.style.boxShadow = '0 1px 2px rgba(0,0,0,0.02)';
        c.style.background = 'white';
    });
    if(el) {
        el.classList.add('active-card');
        el.style.borderColor = '#3b82f6';
        el.style.boxShadow = '0 4px 6px -1px rgba(59, 130, 246, 0.1)';
        el.style.background = '#eff6ff';
    }
    const allData = (window._masterCustomerData && window._masterCustomerData.length > 0) ? window._masterCustomerData : ((window.globalCustomerData && window.globalCustomerData.length > 0) ? window.globalCustomerData : globalCustomerData);
    const client = (allData || []).find(c => String(c["고객번호"] || c["ID"]) === String(idStr));
    if(!client) return;
    const detailArea = document.getElementById("masterDetailArea");
    if(detailArea) detailArea.innerHTML = window.generateProfileHtml(client);
};




window.navigateToContractor = function(contractorId, contractorName) {
    if (!contractorId) {
        if (typeof showCustomAlert === 'function') {
            showCustomAlert("알림", "계약자의 고객 식별 정보를 찾을 수 없습니다.");
        } else {
            alert("계약자의 고객 식별 정보를 찾을 수 없습니다.");
        }
        return;
    }
    
    const targetId = String(contractorId).trim();
    const cName = contractorName || targetId;
    
    if (typeof window.closeProfile === 'function') window.closeProfile();
    else if (typeof closeProfile === 'function') closeProfile();
    
    if (typeof window.closeRegModal === 'function') window.closeRegModal();
    else if (typeof closeRegModal === 'function') closeRegModal();
    
    setTimeout(() => {
        if (typeof openEditMode === 'function') {
            openEditMode(targetId, 'detail');
            setTimeout(() => {
                if (typeof showStep === 'function') showStep(3);
                if (typeof switchCategoryTab === 'function') switchCategoryTab(3);
                if (typeof showCustomAlert === 'function') {
                    showCustomAlert("계약자 관리창 이동 완료", `계약자 [${cName}] 고객님의 보험가입내역 화면으로 이동했습니다.\n여기서 해당 계약의 수정 및 관리를 진행하실 수 있습니다.`);
                }
            }, 200);
        } else {
            alert("고객 관리 모듈(openEditMode)을 찾을 수 없습니다.");
        }
    }, 200);
};

  window.openProfile = function(idStr) {
    const modal = document.getElementById("profileModal");
    if (!idStr) {
        if (modal) {
            modal.style.zIndex = "100005";
            modal.style.display = "flex";
            setTimeout(() => modal.classList.add("show"), 10);
        }
        return;
    }
    
    const allData = (window._masterCustomerData && window._masterCustomerData.length > 0) ? window._masterCustomerData : ((window.globalCustomerData && window.globalCustomerData.length > 0) ? window.globalCustomerData : (typeof globalCustomerData !== 'undefined' ? globalCustomerData : []));
    const targetStr = String(idStr).trim();
    const client = (allData || []).find(c => 
        String(c["고객번호"] || '').trim() === targetStr ||
        String(c["ID"] || '').trim() === targetStr ||
        String(c["UID"] || '').trim() === targetStr ||
        String(c["id"] || '').trim() === targetStr ||
        String(c["고객명"] || c["대표자명"] || '').trim() === targetStr
    );
    if (!client) {
        alert("고객 정보를 찾을 수 없습니다.");
        return;
    }
    
    const profileContent = document.getElementById("profileModalContent");
    if(profileContent && typeof window.generateProfileHtml === 'function') {
        profileContent.innerHTML = window.generateProfileHtml(client);
    }
    
    if (modal) {
        modal.setAttribute("data-client-id", targetStr);
        modal.style.zIndex = "100005";
        modal.style.display = "flex";
        setTimeout(() => modal.classList.add("show"), 10);
    }
};

window.closeProfile = function() {
    const modal = document.getElementById("profileModal");
    if (modal) {
        modal.classList.remove("show");
        setTimeout(() => { modal.style.display = "none"; }, 200);
    }
};
function closeProfile() { return window.closeProfile(); }
    function renderTable(d) { return window.renderTable(d); }


function openProfile(id) { return window.openProfile(id); }

window.updateQuickFilterCounts = function() {
    const rawData = (window.globalCustomerData && Array.isArray(window.globalCustomerData) && window.globalCustomerData.length > 0)
        ? window.globalCustomerData
        : ((typeof globalCustomerData !== "undefined" && Array.isArray(globalCustomerData)) ? globalCustomerData : []);

    if (!rawData || !Array.isArray(rawData)) return;

    let cntGamang = 0;
    let cntDongi = 0;
    let cntBojang = 0;
    let cntJean = 0;
    let cntBoryu = 0;
    let cntChegyul = 0;

    let birth = 0;
    let sangryung = 0;
    let expiry = 0;
    let claim = 0;

    rawData.forEach(c => {
        const norm = (typeof window.normalizeCustomerStatus === "function")
            ? window.normalizeCustomerStatus(c["상태"] || c["고객상태"])
            : "기본가망";

        if (norm === "기본가망") cntGamang++;
        else if (norm === "동의완료") cntDongi++;
        else if (norm === "보장분석") cntBojang++;
        else if (norm === "설계제안") cntJean++;
        else if (norm === "상담보류") cntBoryu++;

        // 체결유지 (계약 고객 케어): 보험 등록 여부 OR 상태가 체결유지
        const isContract = (typeof window.isContractCustomer === "function")
            ? window.isContractCustomer(c)
            : (norm === "체결유지");
        if (isContract) cntChegyul++;

        if (typeof window.isBirthCustomer === "function" && window.isBirthCustomer(c)) birth++;
        if (typeof window.isSangryungCustomer === "function" && window.isSangryungCustomer(c)) sangryung++;
        if (typeof window.isExpiringCustomer === "function" && window.isExpiringCustomer(c)) expiry++;
        if (typeof window.isClaimCustomer === "function" && window.isClaimCustomer(c)) claim++;
    });

    const preTotal = cntGamang + cntDongi + cntBojang + cntJean + cntBoryu;
    const postTotal = cntChegyul;
    const total = rawData.length;

    const setTxt = (sel, val) => {
        document.querySelectorAll(sel).forEach(el => el.innerText = val);
    };

    setTxt("#qf-count-total, #qf-count-all", total + "명");
    setTxt(".m-sync-total", total);

    setTxt("#pipe-count-pre-total, .m-sync-pre-total", preTotal);
    setTxt("#pipe-count-gamang, .m-sync-gamang, #pipe-count-potential, .m-sync-potential", cntGamang);
    setTxt("#pipe-count-dongi, .m-sync-dongi", cntDongi);
    setTxt("#pipe-count-bojang, .m-sync-bojang, #pipe-count-interest, #qf-count-interest, #qf-interest, .m-sync-interest", cntBojang);
    setTxt("#pipe-count-jean, .m-sync-jean, #pipe-count-influential, #pipe-count-consult, #qf-count-consult, .m-sync-influential, .m-sync-consult", cntJean);
    setTxt("#pipe-count-boryu, .m-sync-boryu", cntBoryu);

    setTxt("#pipe-count-post-total, #pipe-count-chegyul, #pipe-count-contract, #pipe-count-care, #qf-contract, #qf-count-contract, #qf-count-care, .m-sync-post-total, .m-sync-chegyul, .m-sync-contract, .m-sync-care", postTotal);

    setTxt("#mini-badge-birth", birth + "명");
    setTxt("#mini-badge-sangryung", sangryung + "명");
    setTxt("#mini-badge-expiry", expiry + "명");
    setTxt("#mini-badge-claim", claim + "명");

    setTxt(".m-sync-birth", birth);
    setTxt(".m-sync-sang", sangryung);
    setTxt(".m-sync-expiry", expiry);
    setTxt(".m-sync-claim", claim);

    const ind = document.getElementById("crm-initial-loading-indicator");
    if (ind) ind.style.display = "none";
};
function updateQuickFilterCounts() { return window.updateQuickFilterCounts(); }

// ===== ANTIGRAVITY FILTER LISTENER =====
window.addEventListener('message', function(e) {
    if (e.data && e.data.type === 'APPLY_FILTER') {
        console.log('Received APPLY_FILTER:', e.data);
        const fType = e.data.filterType;
        const fVal = e.data.value;
        
        const activeFilters = document.querySelectorAll('.filter-btn, .status-filter-btn');
        activeFilters.forEach(b => b.classList.remove('active'));
        window.currentQuickFilter = '';
        
        let activeData = (window._masterCustomerData && window._masterCustomerData.length > 0)
        ? window._masterCustomerData
        : ((window.globalCustomerData && window.globalCustomerData.length > 0) ? window.globalCustomerData : globalCustomerData);
    if (!activeData || activeData.length <= 1) {
        try {
            const cached = localStorage.getItem("weracle_crm_customers_cache") || localStorage.getItem("demo_crm_data");
            if (cached) {
                const parsed = JSON.parse(cached);
                if (Array.isArray(parsed) && parsed.length > (activeData ? activeData.length : 0)) {
                    activeData = parsed;
                    window.globalCustomerData = parsed;
                    globalCustomerData = parsed;
                    window._masterCustomerData = parsed;
                }
            }
        } catch(e) {}
    }
    if (activeData && activeData.length > 1 && (!window._masterCustomerData || window._masterCustomerData.length < activeData.length)) {
        window._masterCustomerData = [...activeData];
    }
        let filtered = [...activeData];
        
                if (fType === 'status') {
            filtered = filtered.filter(c => {
                const s = String(c['상태'] || c['고객상태'] || "");
                if (fVal.includes('관심')) return s.includes('관심') || s.includes('가망');
                if (fVal.includes('상담') || fVal.includes('설계')) return s.includes('상담') || s.includes('설계');
                if (fVal.includes('계약') || fVal.includes('체결') || fVal.includes('유지')) return s.includes('계약') || s.includes('체결') || s.includes('유지');
                if (fVal.includes('케어') || fVal.includes('집중')) return s.includes('케어') || s.includes('집중') || s.includes('VIP');
                return s.includes(fVal);
            });
        } 
        else if (fType === 'insight') {
            filtered = filtered.filter(c => String(c['터치인사이트']).includes(fVal));
        }
        else if (fType === 'birth') {
            if (fVal === 'today') {
                const today = new Date();
                const currentMD = String(today.getMonth() + 1).padStart(2, '0') + String(today.getDate()).padStart(2, '0');
                filtered = filtered.filter(c => {
                    let birthSource = String(c['생일'] || c['생년월일'] || c['주민번호'] || "");
                    let bMD = "";
                    if (birthSource.includes('-')) {
                        let p1 = birthSource.split('-')[0];
                        if (p1.length === 6) bMD = p1.substring(2,6);
                        else if (p1.length === 4 && birthSource.split('-').length === 3) bMD = birthSource.split('-')[1] + birthSource.split('-')[2];
                    }
                    if (!bMD) {
                        let b = birthSource.replace(/\D/g, '');
                        if (b.length >= 8) bMD = b.substring(4, 8);
                        else if (b.length >= 6) bMD = b.substring(2, 6);
                        else if (b.length >= 4) bMD = b.substring(0, 4);
                    }
                    return bMD === currentMD;
                });
            } else {
                filtered = filtered.filter(c => String(c['생일']).includes(fVal));
            }
        }
        else if (fType === 'sang') {
            if (fVal === 'today' || fVal === 'thisMonth') {
                const today = new Date();
                today.setHours(0,0,0,0);
                filtered = filtered.filter(c => {
                    let birthSource = String(c['생일'] || c['생년월일'] || c['주민번호'] || "");
                    let bMD = "";
                    if (birthSource.includes('-')) {
                        let p1 = birthSource.split('-')[0];
                        if (p1.length === 6) bMD = p1.substring(2,6);
                        else if (p1.length === 4 && birthSource.split('-').length === 3) bMD = birthSource.split('-')[1] + birthSource.split('-')[2];
                    }
                    if (!bMD) {
                        let b = birthSource.replace(/\D/g, '');
                        if (b.length >= 8) bMD = b.substring(4, 8);
                        else if (b.length >= 6) bMD = b.substring(2, 6);
                        else if (b.length >= 4) bMD = b.substring(0, 4);
                    }
                    
                    let sMD = "";
                    let s = String(c['상령일'] || "").replace(/\D/g, '');
                    if (s.length >= 8) sMD = s.substring(4, 8);
                    else if (s.length >= 6) sMD = s.substring(2, 6);
                    else if (s.length >= 4) sMD = s.substring(0, 4);
                    
                    if (!sMD && bMD && bMD.length === 4) {
                        let m = parseInt(bMD.substring(0,2));
                        let d = bMD.substring(2,4);
                        m = m + 6;
                        if (m > 12) m -= 12;
                        sMD = String(m).padStart(2, '0') + d;
                    }
                    
                    if (!sMD || sMD.length !== 4) return false;
                    let sm = parseInt(sMD.substring(0, 2), 10) - 1;
                    let sd = parseInt(sMD.substring(2, 4), 10);
                    let sDate = new Date(today.getFullYear(), sm, sd);
                    
                    if (sDate < today) {
                        sDate.setFullYear(today.getFullYear() + 1);
                    }
                    
                    const diffDays = Math.floor((sDate - today) / (1000 * 60 * 60 * 24));
                    return diffDays >= 0 && diffDays <= 30;
                });
            } else {
                filtered = filtered.filter(c => String(c['상령일']).includes(fVal));
            }
        }
        else if (fType === 'expiry') {
            if (typeof window.isExpiringCustomer === 'function') {
                filtered = filtered.filter(window.isExpiringCustomer);
            } else {
                const today = new Date();
                const curYear = today.getFullYear();
                const curMonth = today.getMonth();
                const curDate = today.getDate();
                filtered = filtered.filter(c => {
                    let hasExp = false;
                    try {
                        let gArr = typeof getGlobalInsuranceList === 'function' ? getGlobalInsuranceList(c, true) : [];
                        gArr.forEach(i => {
                            let ed = i['갱신일자'] || i['만기일자'] || i['갱신일'] || i['만기일'] || '';
                            if (ed) {
                                let dStr = String(ed).replace(/\D/g, '');
                                if (dStr.length >= 8) {
                                    let y = parseInt(dStr.substring(0,4), 10);
                                    let m = parseInt(dStr.substring(4,6), 10) - 1;
                                    let d = parseInt(dStr.substring(6,8), 10);
                                    if (y === curYear && m === curMonth && d === curDate) hasExp = true;
                                }
                            }
                        });
                    } catch(e){}
                    return hasExp;
                });
            }
        } else if (fType === 'insurance') {
            const lifeComps = ["한화생명","교보생명","농협생명","메트라이프","KDB생명","DB생명","흥국생명","동양생명","미래에셋생명","라이나생명","푸본현대생명","신한라이프","ABL생명","iM라이프","KB라이프","IBK연금보험","처브라이프","카디프생명","하나생명","AIA생명"];
            const nonlifeComps = ["삼성화재","메리츠화재","DB손해보험","KB손해보험","현대해상","한화손해보험","롯데손해보험","흥국화재","하나손해보험","NH농협손해보험","라이나손보","AIG손보","MG손해보험"];

            filtered = filtered.filter(c => {
                let match = false;
                try {
                    let gArr = typeof getGlobalInsuranceList === 'function' ? getGlobalInsuranceList(c, true) : [];
                    gArr.forEach(i => {
                        let comp = String(i['보험사명'] || i['차_보험사명'] || i['차_보험사'] || i['company'] || '').trim();
                        let prod = String(i['상품명'] || i['차_상품명'] || i['product'] || '').trim();
                        if (fVal === '생보 전체보기') {
                            if (lifeComps.some(lc => comp.includes(lc) || lc.includes(comp))) match = true;
                        } else if (fVal === '손보 전체보기') {
                            if (nonlifeComps.some(nc => comp.includes(nc) || nc.includes(comp))) match = true;
                        } else {
                            if (comp === fVal || comp.includes(fVal) || prod.includes(fVal)) {
                                match = true;
                            }
                        }
                    });
                } catch(e) {
                    if (String(c['가입내역']).includes(fVal) || String(c['상품명']).includes(fVal)) match = true;
                }
                return match;
            });
        }
        
        if (typeof window.renderListModal === 'function') {
            window.renderListModal(filtered, fType, fVal);
        }
        
        const searchInput = document.getElementById('searchInput');
        if (searchInput) searchInput.value = '';
    }
});


window.closeModal = function() {
    const listModal = document.getElementById('listModal');
    if (listModal) {
        listModal.classList.remove('active');
        setTimeout(() => listModal.style.display = 'none', 300);
    }
};

window.renderListModal = function(filtered, fType, fVal) {
    const head = document.getElementById("listTableHead");
    const body = document.getElementById("listTableBody");
    const title = document.getElementById("modalTitle");
    if (!head || !body) return;

    let titleStr = "리스트";
    let thHtml = "<tr>";
    
    if (fType === 'status') {
        if (fVal === '계약전전체') {
            titleStr = "신규 영업 파이프라인 (계약 전 전체)";
            filtered = filtered.filter(c => (typeof window.normalizeCustomerStatus === 'function' ? window.normalizeCustomerStatus(c['상태'] || c['고객상태']) : (c['상태'] || '')) !== '체결유지');
        } else if (fVal === '체결유지') {
            titleStr = "계약 고객 케어: 체결유지";
            filtered = filtered.filter(c => (typeof window.isContractCustomer === 'function') ? window.isContractCustomer(c) : ((c['상태'] || '') === '체결유지'));
        } else {
            titleStr = "영업 파이프라인: " + fVal;
            const targetNorm = typeof window.normalizeCustomerStatus === 'function' ? window.normalizeCustomerStatus(fVal) : fVal;
            filtered = filtered.filter(c => (typeof window.normalizeCustomerStatus === 'function' ? window.normalizeCustomerStatus(c['상태'] || c['고객상태']) : (c['상태'] || '')) === targetNorm);
        }
        thHtml += "<th>고객명</th><th>상태</th><th>직업</th><th>폰번호</th><th style='text-align: right;'>상세보기</th>";
    } else if (fType === 'insight') {
        titleStr = "터치인사이트: " + fVal;
        thHtml += "<th>고객명</th><th>상태</th><th>직업</th><th>태그</th><th>폰번호</th><th style='text-align: right;'>상세보기</th>";
    } else if (fType === 'birth' || fType === 'sang') {
        titleStr = fType === 'birth' ? "이번달 생일 고객" : "이번달 상령일 고객";
        thHtml += "<th>고객명</th><th>" + (fType === 'birth' ? '생일' : '상령일') + "</th><th>상태</th><th>폰번호</th><th style='text-align: right;'>상세보기</th>";
    } else if (fType === 'expiry') {
        titleStr = "이번달 만기 예정 고객";
        thHtml += "<th>고객명</th><th>가입내역</th><th>만기일</th><th>폰번호</th><th style='text-align: right;'>상세보기</th>";
    } else if (fType === 'insurance') {
        titleStr = "가입내역: " + fVal;
        thHtml += "<th>고객명</th><th>상품명</th><th>상태</th><th>폰번호</th><th style='text-align: right;'>상세보기</th>";
    } else {
        thHtml += "<th>고객명</th><th>상태</th><th>폰번호</th><th style='text-align: right;'>상세보기</th>";
    }

    thHtml += "</tr>";
    head.innerHTML = thHtml;

    let tbHtml = "";
    if (filtered.length === 0) {
        const colCount = head ? (head.querySelectorAll('th').length || 5) : 5;
        tbHtml = "<tr><td colspan='" + colCount + "' style='text-align:center; padding: 40px; color:#94a3b8;'>해당하는 고객이 없습니다.</td></tr>";
    } else {
        filtered.forEach(r => {
            const name = r["고객명"] || r["대표자명"] || "-";
            const phone = r["폰번호"] || r["대표자 연락처"] || "-";
            const status = r["상태"] || "-";
            const job = r["직업"] || "-";
            const id = r["고객번호"] || r["ID"] || "";
            
            const isContract = (typeof window.isContractCustomer === 'function') && window.isContractCustomer(r);
            const contractBadge = (isContract && fVal !== '체결유지')
                ? '<span style="background:#ecfdf5; color:#059669; border:1px solid #a7f3d0; font-size:11px; padding:1px 6px; border-radius:6px; margin-left:6px; font-weight:800; display:inline-block; vertical-align:middle;">계약보유</span>'
                : '';
            
            tbHtml += "<tr>";
            if (fType === 'status') {
                tbHtml += "<td><div class='user-name' style='font-weight:700;'>" + name + contractBadge + "</div></td>";
                tbHtml += "<td><span class='pill' style='background:#f1f5f9; color:#475569; border:1px solid #cbd5e1;'>" + status + "</span></td>";
                tbHtml += "<td>" + job + "</td>";
                tbHtml += "<td>" + phone + "</td>";
            } else if (fType === 'insight') {
                tbHtml += "<td><div class='user-name' style='font-weight:700;'>" + name + "</div></td>";
                tbHtml += "<td>" + status + "</td>";
                tbHtml += "<td>" + job + "</td>";
                tbHtml += "<td><span class='pill' style='background:#e0e7ff; color:#4338ca; border:1px solid #c7d2fe;'>" + fVal + "</span></td>";
                tbHtml += "<td>" + phone + "</td>";
            } else if (fType === 'birth' || fType === 'sang') {
                const dateVal = r[fType === 'birth' ? '생일' : '상령일'] || "-";
                tbHtml += "<td><div class='user-name' style='font-weight:700;'>" + name + "</div></td>";
                tbHtml += "<td><div style='color:var(--primary); font-weight:700;'>" + dateVal + "</div></td>";
                tbHtml += "<td>" + status + "</td>";
                tbHtml += "<td>" + phone + "</td>";
            } else if (fType === 'expiry') {
                let expiringInsName = "-";
                let expiringDate = "만기예정";
                try {
                    let gArr = typeof getGlobalInsuranceList === 'function' ? getGlobalInsuranceList(r, true) : [];
                    const currentMonthStr = String(new Date().getMonth() + 1).padStart(2, '0');
                    let expItems = gArr.filter(i => {
                        let ed = i['갱신일자'] || i['만기일자'] || i['갱신일'] || i['만기일'] || '';
                        if (!ed) return false;
                        let dStr = String(ed).replace(/\D/g, '');
                        if (dStr.length >= 6) {
                            let y = parseInt(dStr.substring(0,4));
                            let m = dStr.substring(4,6);
                            let cy = new Date().getFullYear();
                            return y === cy && m === currentMonthStr;
                        }
                        return false;
                    });
                    if (expItems.length > 0) {
                        let names = [];
                        let dates = [];
                        expItems.forEach(expItem => {
                            let comp = expItem['보험사명'] || expItem['차_보험사명'] || expItem['차_보험사'] || "-";
                            let isCar = (expItem.isAuto === true || expItem.isAuto === "true" || expItem.isCar === true || expItem['보험분류'] === '자동차' || expItem['보험분류'] === '이륜차');
                            let fallbackProd = (expItem['차량용도'] && String(expItem['차량용도']).includes('이륜차')) ? "이륜차보험" : "자동차보험";
                            let prod = expItem['상품명'] || expItem['차_상품명'] || (isCar ? fallbackProd : "보험명 없음");
                            if (prod === "보험명 없음" && comp !== "-") prod = fallbackProd;
                            
                            let expInsured = expItem['피보험자'] || expItem['차_피보험자'] || expItem['기본피보험자'] || expItem['차_기본피보험자'] || "";
                            if (expInsured && expInsured !== name) {
                                prod += ` <span style="color:#ef4444; font-weight:700;">(피보험자: ${expInsured})</span>`;
                            }
                            names.push(`<span style="font-size:11px; color:#64748b; background:#f1f5f9; padding:2px 6px; border-radius:4px; margin-right:4px;">${comp}</span><br><span style="color:#0f172a;">${prod}</span>`);
                            dates.push(expItem['갱신일자'] || expItem['만기일자'] || expItem['갱신일'] || expItem['만기일'] || "만기예정");
                        });
                        expiringInsName = names.join('<hr style="margin:8px 0; border:0; border-top:1px dashed #cbd5e1;">');
                        expiringDate = dates.join('<hr style="margin:8px 0; border:0; border-top:1px dashed #cbd5e1;">');
                    }
                } catch(e) {}
                tbHtml += "<td><div class='user-name' style='font-weight:700;'>" + name + "</div></td>";
                tbHtml += "<td><div style='color:#475569; font-size:13px; max-width:200px; line-height:1.4;'>" + expiringInsName + "</div></td>";
                tbHtml += "<td><div style='color:var(--badge-red); font-weight:700;'>" + expiringDate + "</div></td>";
                tbHtml += "<td>" + phone + "</td>";
            } else if (fType === 'insurance') {
                let matchedProd = "-";
                try {
                    const lifeComps = ["한화생명","교보생명","농협생명","메트라이프","KDB생명","DB생명","흥국생명","동양생명","미래에셋생명","라이나생명","푸본현대생명","신한라이프","ABL생명","iM라이프","KB라이프","IBK연금보험","처브라이프","카디프생명","하나생명","AIA생명"];
                    const nonlifeComps = ["삼성화재","메리츠화재","DB손해보험","KB손해보험","현대해상","한화손해보험","롯데손해보험","흥국화재","하나손해보험","NH농협손해보험","라이나손보","AIG손보","MG손해보험"];
                    let gArr = typeof getGlobalInsuranceList === 'function' ? getGlobalInsuranceList(r, true) : [];
                    let expItem = gArr.find(i => {
                        let comp = String(i['보험사명'] || i['차_보험사명'] || i['차_보험사'] || i['company'] || '').trim();
                        let prod = String(i['상품명'] || i['차_상품명'] || i['product'] || '').trim();
                        if (fVal === '생보 전체보기') {
                            return lifeComps.some(lc => comp.includes(lc) || lc.includes(comp));
                        } else if (fVal === '손보 전체보기') {
                            return nonlifeComps.some(nc => comp.includes(nc) || nc.includes(comp));
                        }
                        return comp === fVal || comp.includes(fVal) || prod.includes(fVal);
                    });
                    if (expItem) {
                        let comp = expItem['보험사명'] || expItem['차_보험사명'] || expItem['차_보험사'] || expItem.company || "-";
                        let prod = expItem['상품명'] || expItem['차_상품명'] || expItem.product || "상품명 없음";
                        matchedProd = `<span style="font-size:11px; color:#64748b; background:#f1f5f9; padding:2px 6px; border-radius:4px; margin-right:4px;">${comp}</span><br><span style="color:#0f172a;">${prod}</span>`;
                    }
                } catch(e) {}
                tbHtml += "<td><div class='user-name' style='font-weight:700;'>" + name + "</div></td>";
                tbHtml += "<td><div style='color:#475569; font-size:13px; max-width:200px; line-height:1.4;'>" + matchedProd + "</div></td>";
                tbHtml += "<td>" + status + "</td>";
                tbHtml += "<td>" + phone + "</td>";
            } else {
                tbHtml += "<td><div class='user-name' style='font-weight:700;'>" + name + "</div></td>";
                tbHtml += "<td>" + status + "</td>";
                tbHtml += "<td>" + phone + "</td>";
            }
            
            tbHtml += "<td style='text-align: right;'><button class='action-btn' onclick=\"if(typeof closeModal==='function') closeModal(); if(typeof openProfile==='function') openProfile('" + id + "');\" title='상세보기'><i class='fa-solid fa-ellipsis'></i></button></td>";
            tbHtml += "</tr>";
        });
    }
    
    body.innerHTML = tbHtml;
    if (title) title.innerHTML = "<i class='fa-solid fa-list' style='color:var(--primary);'></i> " + titleStr;
    
    // Also render mobile cards if function exists
    if (typeof window.renderMobileCustomerCards === 'function') {
        try { window.renderMobileCustomerCards(filtered, fType, fVal); } catch(e){}
    }
    const listModal = document.getElementById('listModal');
    if (listModal) {
        listModal.style.display = 'flex';
        setTimeout(() => listModal.classList.add('active'), 10);
    }
};





window.toggleAccordion = function(id) {
    const row = document.getElementById('acc-' + id);
    if(row) {
        if(row.style.display === 'none') row.style.display = 'table-row';
        else row.style.display = 'none';
    }
};

async function sortSheetByColumnA(spreadsheetId, sheetTitle) {
    try {
        const sheetMeta = await gapi.client.sheets.spreadsheets.get({ spreadsheetId });
        const sheet = sheetMeta.result.sheets.find(s => s.properties.title === sheetTitle);
        if (!sheet) return;
        const sheetId = sheet.properties.sheetId;

        const requests = [{
            sortRange: {
                range: {
                    sheetId: sheetId,
                    startRowIndex: 1, 
                    startColumnIndex: 0,
                    endColumnIndex: 50
                },
                sortSpecs: [{
                    dimensionIndex: 0, 
                    sortOrder: "ASCENDING"
                }]
            }
        }];

        await gapi.client.sheets.spreadsheets.batchUpdate({
            spreadsheetId: spreadsheetId,
            resource: { requests }
        });
        console.log("Sort completed: " + sheetTitle);
    } catch (e) {
        console.warn("Sort failed for " + sheetTitle + ":", e);
    }
}



window.checkOnlyOneBikeUsage = function(chk, insCount) {
    if (!chk.checked) return;
    const container = document.getElementById("bike-usage-wrapper-" + insCount);
    if (!container) return;
    container.querySelectorAll('input[type="checkbox"]').forEach(c => {
        if (c !== chk) c.checked = false;
    });
};

window.handleCarUsageChange = function(selectElem, insCount) {
    const val = selectElem.value;
    const directWrapper = document.getElementById("direct-wrapper-" + insCount);
    const bikeWrapper = document.getElementById("bike-usage-wrapper-" + insCount);
    
    if (val === "이륜차") {
        if (directWrapper) {
            directWrapper.style.display = "none";
            const directChk = directWrapper.querySelector('input[type="checkbox"]');
            if (directChk) directChk.checked = false;
        }
        if (bikeWrapper) bikeWrapper.style.display = "block";
    } else {
        if (directWrapper) directWrapper.style.display = "flex";
        if (bikeWrapper) {
            bikeWrapper.style.display = "none";
            bikeWrapper.querySelectorAll('input[type="checkbox"]').forEach(c => c.checked = false);
        }
    }
};


// ===== CRM_TEST Family Setup Wizard Helpers =====
window.wizardMode = "single";
window.wizardRowCount = 1;

window.setWizardMode = function(mode) {
    window.wizardMode = mode;
    if (mode === "family") {
        document.getElementById("wizard-step-1").style.display = "none";
        document.getElementById("family-setup-area").style.display = "block";
    } else if (mode === "back") {
        document.getElementById("wizard-step-1").style.display = "block";
        document.getElementById("family-setup-area").style.display = "none";
    } else if (mode === "single") {
        document.getElementById("wizard-step-1").style.display = "block";
        document.getElementById("family-setup-area").style.display = "none";
    }
};

window.handleWizardRelChange = function(selectElem) {
    const customInput = selectElem.nextElementSibling;
    if (selectElem.value === "기타") {
        customInput.style.display = "inline-block";
        selectElem.style.display = "none";
    }
};

window.addWizardFamilyRow = function() {
    window.wizardRowCount++;
    const div = document.createElement("div");
    div.className = "wizard-row";
    div.id = "wrow-" + window.wizardRowCount;
    div.style.cssText = "display: flex; gap: 10px; align-items: center; margin-bottom: 12px;";
    div.innerHTML = `
        <select class="w-rel" onchange="handleWizardRelChange(this)" style="padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 14px; flex: 0.5; outline: none;">
            <option value="">관계 선택</option>
            <option value="배우자">배우자</option>
            <option value="자녀">자녀</option>
            <option value="부모">부모 (부/모)</option>
            <option value="조부모">조부모 (조부/조모)</option>
            <option value="형제/자매">형제/자매</option>
            <option value="손자녀">손자녀 (손자/손녀)</option>
            <option value="며느리/사위">며느리/사위</option>
            <option value="친척">친척</option>
            <option value="직원">직원</option>
            <option value="기타">기타 (직접입력)</option>
        </select>
        <input type="text" class="w-rel-custom" placeholder="직접입력" style="display:none; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 14px; flex: 0.5; outline: none;">
        <input type="text" class="w-name" placeholder="성함 입력" style="padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 14px; flex: 1; outline: none;">
        <button type="button" onclick="document.getElementById('wrow-${window.wizardRowCount}').remove()" style="background: transparent; color: #ef4444; border: 1px solid #ef4444; padding: 9px 12px; border-radius: 6px; font-size: 13px; cursor: pointer; font-weight: bold;"><i class="fa-solid fa-minus"></i> 삭제</button>
    `;
    document.getElementById("wizard-family-list").appendChild(div);
};

window.executeWizardStart = function() {
    window.disableInitFamilyTabs = false;
    document.getElementById("regSetupWizard").style.display = "none";
    document.getElementById("crmRegForm").style.display = "flex";
    const modalContent = document.querySelector("#regModal .modal-content");
    if (modalContent) {
        modalContent.style.height = "94vh";
        modalContent.style.margin = "0 auto";
    }
    
    const rootId = document.getElementById("base-cust-id").value;
    const mainName = document.getElementById("wizard-main-name").value.trim() || '무명고객';
    
          if (typeof window.initFamilyTabs === "function") {
          window.initFamilyTabs(rootId, mainName + ' (본인)');
      } else if (typeof initFamilyTabs === "function") {
          initFamilyTabs(rootId, mainName + ' (본인)');
      } else {
          alert("오류: 탭 초기화 함수(initFamilyTabs)를 찾을 수 없습니다. 브라우저 캐시를 비워주세요.");
      }

    const mw = document.querySelector('.sian-main-wrapper'); 
    if (mw) mw.style.display = 'flex';
    
    // update root tab data in DOM
    const nameInput = document.querySelector("#crmRegForm input[name='고객명']");
    if (nameInput) nameInput.value = mainName;
    
    // update root tab in familyState
    if (window.familyState && window.familyState[0]) {
        window.familyState[0].data["고객명"] = mainName;
    }
    
    if (window.wizardMode === "family") {
        const rows = document.querySelectorAll(".wizard-row");
        rows.forEach((row) => {
            const relSelect = row.querySelector(".w-rel");
            const relCustom = row.querySelector(".w-rel-custom");
            const nameInput = row.querySelector(".w-name");
            
            let rel = relSelect.value;
            if (rel === "기타") rel = relCustom.value.trim();
            const nm = nameInput.value.trim();
            
            if (nm || rel) {
                if (window.familyState) {
                    const displayLabel = nm ? rel + '(' + nm + ')' : rel;
                    const newId = window.familyState[0].id + '-' + window.familyState.length;
                    window.familyState.push({
                        id: newId,
                        label: displayLabel,
                        isRoot: false,
                        data: {
                            "고객번호": newId,
                            "가족사항": rel,
                            "고객명": nm
                        },
                        insHtml: ''
                    });
                }
            }
        });
        
        if (window.familyState && window.familyState.length > 1) {
            const rootMember = window.familyState[0];
            const familyStr = window.familyState
                .filter(f => !f.isRoot)
                .map(f => {
                    const fRel = f.data['가족_관계'] || f.data['가족사항'] || '가족';
                    const fName = f.data['고객명'] || '이름미상';
                    return fRel + '(' + fName + ')';
                })
                .join(', ');
                
            rootMember.data['가족사항'] = familyStr;
            const fsInput = document.querySelector("#crmRegForm input[name='가족사항']");
            if (fsInput) fsInput.value = familyStr;
        }
        if (typeof window.upgradeAllInsurancesToSmartUI === 'function') window.upgradeAllInsurancesToSmartUI();
    }
    
          if (typeof window.renderFamilyTabs === "function") {
          window.renderFamilyTabs();
      } else if (typeof renderFamilyTabs === "function") {
          renderFamilyTabs();
      }
};
window.handleDriverMemo = function(sel, idx) {
    const memo = document.getElementById(`driver-memo-${idx}`);
    const needsMemo = ['기명피보험자 및 지정 1인 한정', '가족 및 형제·자매 한정', '가족 및 지정 1인 한정', '누구나 운전 (기본 / 제한 없음)'].includes(sel.value);
    if (memo) {
        memo.style.display = needsMemo ? 'block' : 'none';
        if (!needsMemo) memo.value = '';
    }
    window.updateDriverHidden(idx);
};
window.updateDriverHidden = function(idx) {
    const sel = document.querySelector(`[onchange="window.handleDriverMemo(this, ${idx})"]`);
    const memo = document.getElementById(`driver-memo-${idx}`);
    const hidden = document.getElementById(`driver-hidden-${idx}`);
    if (sel && hidden) {
        let finalVal = sel.value;
        if (memo && memo.style.display !== 'none' && memo.value.trim()) {
            finalVal += ` [${memo.value.trim()}]`;
        }
        hidden.value = finalVal;
    }
};
document.addEventListener('DOMContentLoaded', () => {
    const nameInput = document.querySelector('input[name="고객명"]');
    if(nameInput) {
        nameInput.addEventListener('input', function() {
            const newName = this.value.trim() || '무명고객';
            if (window.familyState && window.activeFamilyId) {
                let activeTab = window.familyState.find(f => f.id === window.activeFamilyId);
                if (activeTab) {
                    activeTab.data['고객명'] = newName;
                    const rootId = activeTab.id;
                    
                    // Update Pill Texts
                    document.querySelectorAll('.ins-pill-btn[data-id="' + rootId + '"]').forEach(btn => {
                        btn.innerText = newName;
                        btn.setAttribute('data-name', newName);
                        // If this pill is currently active, update the real-input as well
                        if (btn.classList.contains('active')) {
                            const group = btn.closest('.smart-ins-group');
                            if (group) {
                                const realInput = group.querySelector('.real-input');
                                if (realInput) realInput.value = newName;
                            }
                        }
                    });
                }
            }
        });
    }
});
document.body.addEventListener('input', function(e) {
    if (e.target && e.target.name === '고객명') {
        const newName = e.target.value.trim() || '무명고객';
        if (window.familyState && window.activeFamilyId) {
            let activeTab = window.familyState.find(f => f.id === window.activeFamilyId);
            if (activeTab) {
                activeTab.data['고객명'] = newName;
                const rootId = activeTab.id;
                document.querySelectorAll('.ins-pill-btn[data-id="' + rootId + '"]').forEach(btn => {
                    btn.innerText = newName;
                    btn.setAttribute('data-name', newName);
                    if (btn.classList.contains('active')) {
                        const group = btn.closest('.smart-ins-group');
                        if (group) {
                            const realInput = group.querySelector('.real-input');
                            if (realInput) realInput.value = newName;
                        }
                    }
                });
            }
        }
    }
});

window.openTotalCustomers = function() {
    window.targetSheetName = "weraclecrm";
    window.currentQuickFilter = '';
    const searchInput = document.getElementById('masterSearch');
    if (searchInput) searchInput.value = '';
    
    const activeFilters = document.querySelectorAll('.filter-btn, .status-filter-btn, .db-pipeline-btn');
    activeFilters.forEach(b => b.classList.remove('active'));
    
    let activeData = (window._masterCustomerData && window._masterCustomerData.length > 0)
        ? window._masterCustomerData
        : ((window.globalCustomerData && window.globalCustomerData.length > 0) ? window.globalCustomerData : globalCustomerData);
    if (!activeData || activeData.length <= 1) {
        try {
            const cached = localStorage.getItem("weracle_crm_customers_cache") || localStorage.getItem("demo_crm_data");
            if (cached) {
                const parsed = JSON.parse(cached);
                if (Array.isArray(parsed) && parsed.length > (activeData ? activeData.length : 0)) {
                    activeData = parsed;
                    window.globalCustomerData = parsed;
                    globalCustomerData = parsed;
                    window._masterCustomerData = parsed;
                }
            }
        } catch(e) {}
    }
    if (activeData && activeData.length > 1 && (!window._masterCustomerData || window._masterCustomerData.length < activeData.length)) {
        window._masterCustomerData = [...activeData];
    }
    if (typeof window.renderTable === 'function') {
        window.renderTable(activeData);
    }
    
    const masterModal = document.getElementById('masterModal');
    if (masterModal) {
        masterModal.style.display = 'flex';
        setTimeout(() => masterModal.classList.add('active'), 10);
    }
    
    const mTitle = document.querySelector('#masterModal .modal-title');
    if (mTitle) {
        mTitle.innerHTML = '<i class="fa-solid fa-users" style="color:var(--primary);"></i> 전체 고객 마스터 리스트 <span id="memberCount" style="font-size:16px; margin-left:10px; color:#64748b;">' + activeData.length + '</span>';
    }

    if (activeData && activeData.length > 0) {
        const firstClient = activeData[0];
        const firstId = firstClient["고객번호"] || firstClient["ID"];
        setTimeout(() => {
            const firstCard = document.querySelector('.master-list-card');
            if (typeof window.showMasterDetail === 'function' && firstId) {
                window.showMasterDetail(firstId, firstCard);
            }
        }, 80);
    }
};
window.copyMaskedCustomerInfo = function(btn, name, jumin, phone, address, job, mask = false) {
    if (typeof copyCustomerInfo === 'function') {
        copyCustomerInfo(btn, name, jumin, phone, address, job, mask);
        return;
    }
    let maskedJumin = mask ? (formatJumin(jumin, true) || jumin) : (formatJumin(jumin, false) || jumin);
    const text = `고객명: ${name}\n주민번호: ${maskedJumin}\n연락처: ${phone}\n주소: ${address}\n직업: ${job}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => {
            showCustomAlert("복사 완료", mask ? "전달용 1차 정보(마스킹)가 복사되었습니다." : "전달용 1차 정보가 복사되었습니다.");
        }).catch(() => {
            fallbackCopyTextToClipboard(text);
        });
    } else {
        fallbackCopyTextToClipboard(text);
    }
};
// --- 대량 등록 (Bulk Registration) 로직 ---
window.openBulkRegModal = function() {
    const w = document.getElementById('regModal'); if (w) { w.classList.remove('active'); w.style.display = 'none'; }

    ['bulkColName', 'bulkColJumin', 'bulkColPhone', 'bulkColAddr', 'bulkColJob', 'bulkColMemo'].forEach(id => {
        const el = document.getElementById(id);
        if(el) el.value = '';
    });
    const wrapper = document.getElementById('bulkDataInputWrapper');
    if (wrapper) wrapper.style.display = 'block';
    document.getElementById('bulkPreviewArea').style.display = 'none';
    document.getElementById('bulkPreviewBtn').style.display = 'block';
    document.getElementById('bulkSubmitBtn').style.display = 'none';
    document.getElementById('bulkPreviewTableBody').innerHTML = '';
    const bModal = document.getElementById('bulkRegModal');
    if (bModal) {
        bModal.style.display = 'flex';
        bModal.style.alignItems = 'flex-start';
        bModal.style.justifyContent = 'center';
        bModal.style.padding = '32px 16px 60px';
        bModal.style.overflowY = 'auto';
        bModal.scrollTop = 0;
    }
};

let bulkParsedData = [];

window.previewBulkData = function() { try {
    const getLines = (id) => {
        const el = document.getElementById(id);
        if(!el) return [];
        // Do not trim entirely to preserve empty lines at the start/end if they pasted a column with blanks.
        // Actually, let's split by \n first, then trim each line.
        const val = el.value.replace(/\r/g, '');
        if (!val.trim()) return [];
        const lines = val.split('\n').map(line => line.trim());
        // Remove trailing empty lines to prevent Excel's trailing newline from creating a ghost row
        while(lines.length > 0 && lines[lines.length - 1] === '') {
            lines.pop();
        }
        return lines;
    };

    const names = getLines('bulkColName');
    const jumins = getLines('bulkColJumin');
    const phones = getLines('bulkColPhone');
    const addrs = getLines('bulkColAddr');
    const jobs = getLines('bulkColJob');
    const memos = getLines('bulkColMemo');

    if (names.length === 0) {
        alert("최소한 이름 열 데이터는 붙여넣어야 합니다.");
        return;
    }
    
    // Check lengths to prevent shifting. Only compare lengths of columns that have actual data.
    const lengths = [names.length, jumins.length, phones.length, addrs.length, jobs.length, memos.length].filter(l => l > 0);
    const maxLen = Math.max(...lengths);
    const minLen = Math.min(...lengths);
    
    if (lengths.length > 1 && maxLen !== minLen) {
        alert("입력하신 열들의 줄 수(데이터 행 수)가 서로 다릅니다!\n(예: 이름은 " + names.length + "줄인데 다른 데이터는 " + minLen + "줄입니다.)\n데이터가 짝이 안 맞고 밀릴 수 있으므로, 엑셀에서 복사하실 때 줄 수를 똑같이 맞춰주세요.");
        return;
    }

    const rowCount = maxLen;
    let maxId = 0;
    (window.globalCustomerData || []).forEach(c => {
        let idVal = c["고객번호"] || c["사업자번호"] || c["ID"];
        if(idVal) {
            let numStr = String(idVal).split('-')[0].replace(/\D/g, '');
            if(numStr) {
                let n = parseInt(numStr, 10);
                if(!isNaN(n) && n > maxId) maxId = n;
            }
        }
    });

    bulkParsedData = [];

    for (let i = 0; i < rowCount; i++) {
        const name = names[i] || '';
        const jumin = jumins[i] || '';
        const phone = (typeof formatPhone === 'function') ? formatPhone(phones[i] || '') : (phones[i] || '');
        const addr = addrs[i] || '';
        const job = jobs[i] || '';
        const memo = memos[i] || '';

        bulkParsedData.push({
            고객번호: '',
            고객명: name,
            주민번호: jumin,
            폰번호: phone,
            주소: addr,
            직업: job,
            특이사항: memo,
            checked: true
        });
    }

    document.getElementById('bulkPreviewArea').style.display = 'block';
    document.getElementById('bulkDataInputWrapper').style.display = 'none';

    window.renderBulkPreviewTable();

    const dupCount = bulkParsedData.filter(d => d.isDuplicate).length;
    const hasError = bulkParsedData.some(d => !d.고객명);

    if (hasError) {
        alert("이름이 누락된 행이 있습니다. 붉은색으로 표시된 행의 [✕] 삭제 버튼을 누르시거나 다시 붙여넣어 주세요.");
    }
    if (dupCount > 0) {
        alert(`⚠️ 기존 고객 또는 목록 내 중복되는 고객 ${dupCount}건이 감지되었습니다.\n각 행 우측의 [✕] 버튼을 눌러 중복 고객을 삭제하시거나, 상단의 [중복 일괄 삭제] 버튼으로 제거 후 등록하실 수 있습니다.`);
    }

    document.getElementById('bulkSubmitBtn').style.display = 'block';
    document.getElementById('bulkPreviewBtn').style.display = 'none';
} catch(e) { alert("Preview Error: " + e.message + "\n" + e.stack); } };

window.renderBulkPreviewTable = function() {
    let maxId = 0;
    (window.globalCustomerData || []).forEach(c => {
        let idVal = c["고객번호"] || c["사업자번호"] || c["ID"];
        if(idVal) {
            let numStr = String(idVal).split('-')[0].replace(/\D/g, '');
            if(numStr) {
                let n = parseInt(numStr, 10);
                if(!isNaN(n) && n > maxId) maxId = n;
            }
        }
    });

    let currentId = maxId + 1;
    let dupCount = 0;
    let hasError = false;

    // 목록 내 중복 및 기존 고객 중복 재계산
    bulkParsedData.forEach((item, i) => {
        item.고객번호 = currentId.toString();
        currentId++;

        const isNameMissing = !item.고객명;
        if (isNameMissing) hasError = true;

        const cleanP = item.폰번호 ? item.폰번호.replace(/\D/g, '') : '';
        const cleanJ = item.주민번호 ? item.주민번호.replace(/\D/g, '') : '';

        let dupInfo = null;
        if (typeof window.findDuplicateCustomer === 'function') {
            const dup = window.findDuplicateCustomer(cleanP, cleanJ);
            if (dup) {
                const exName = dup['고객명'] || dup['대표자명'] || '기존고객';
                const exId = dup['고객번호'] || dup['ID'] || '';
                dupInfo = `기존고객 [${exName}(No.${exId})]과 중복`;
            }
        } else if (window.globalCustomerData && Array.isArray(window.globalCustomerData)) {
            const hasP = cleanP.length >= 9;
            const hasJ = cleanJ.length >= 13;
            const dup = window.globalCustomerData.find(c => {
                const cp = String(c['폰번호'] || c['연락처'] || c['대표자폰번호'] || '').replace(/\D/g, '');
                const cj = String(c['주민번호'] || c['사업자번호'] || '').replace(/\D/g, '');
                return (hasP && cp === cleanP) || (hasJ && cj === cleanJ);
            });
            if (dup) {
                const exName = dup['고객명'] || dup['대표자명'] || '기존고객';
                const exId = dup['고객번호'] || dup['ID'] || '';
                dupInfo = `기존고객 [${exName}(No.${exId})]과 중복`;
            }
        }

        if (!dupInfo && i > 0) {
            for (let prevIdx = 0; prevIdx < i; prevIdx++) {
                const prev = bulkParsedData[prevIdx];
                const prevP = prev.폰번호 ? prev.폰번호.replace(/\D/g, '') : '';
                const prevJ = prev.주민번호 ? prev.주민번호.replace(/\D/g, '') : '';
                if ((cleanP && cleanP.length >= 9 && cleanP === prevP) || (cleanJ && cleanJ.length >= 13 && cleanJ === prevJ)) {
                    dupInfo = `목록 내 ${prevIdx + 1}행과 중복`;
                    break;
                }
            }
        }

        item.isDuplicate = !!dupInfo;
        item.dupInfo = dupInfo || '';
        if (item.isDuplicate) {
            dupCount++;
            if (item.userChecked === undefined) item.checked = false;
        } else {
            if (item.userChecked === undefined) item.checked = !isNameMissing;
        }
    });

    const okCount = bulkParsedData.filter(d => !d.isDuplicate && d.고객명).length;

    let html = '';
    if (bulkParsedData.length === 0) {
        html = `<tr><td colspan="9" style="text-align:center; padding:36px; color:#94a3b8; font-weight:700;">등록할 고객이 모두 삭제되었습니다. [다시 붙여넣기]를 눌러 새로 입력하세요.</td></tr>`;
    } else {
        bulkParsedData.forEach((data, i) => {
            const isNameMissing = !data.고객명;
            let trClass = '';
            if (isNameMissing) trClass = 'row-error';
            else if (data.isDuplicate) trClass = 'row-duplicate';

            const nameStyle = isNameMissing ? 'color:#ef4444; font-weight:800;' : 'font-weight:700; color:#0f172a;';

            let dupBadge = '';
            if (data.isDuplicate) {
                dupBadge = `<span class="bulk-badge-tag bulk-badge-dup" style="font-size:11px; padding:1px 6px; margin-left:4px;" title="${data.dupInfo}">⚠️ ${data.dupInfo}</span>`;
            }

            const isChecked = data.checked ? 'checked' : '';
            const isDisabled = isNameMissing ? 'disabled' : '';

            const memoDisplay = (data.특이사항 && data.특이사항.trim()) ? data.특이사항 : '<span style="color:#cbd5e1;">-</span>';
            const jobDisplay = (data.직업 && data.직업.trim()) ? data.직업 : '<span style="color:#cbd5e1;">-</span>';
            const addrDisplay = (data.주소 && data.주소.trim()) ? data.주소 : '<span style="color:#cbd5e1;">-</span>';
            const juminDisplay = (data.주민번호 && data.주민번호.trim()) ? data.주민번호 : '<span style="color:#cbd5e1;">-</span>';
            const phoneDisplay = (data.폰번호 && data.폰번호.trim()) ? data.폰번호 : '<span style="color:#cbd5e1;">-</span>';

            html += `<tr class="${trClass}">
                <td style="text-align:center; width:44px;">
                    <input type="checkbox" class="bulk-row-check" data-idx="${i}" ${isChecked} ${isDisabled} onchange="window.handleBulkRowCheckChange(${i}, this.checked)" style="width:16px; height:16px; cursor:pointer;">
                </td>
                <td style="font-weight:800; color:#3b82f6; text-align:center; width:75px;">${data.고객번호}</td>
                <td style="${nameStyle} width:140px;">${data.고객명 || '이름 누락(등록불가)'} ${dupBadge}</td>
                <td style="font-size:12.5px; color:#64748b; width:135px;">${juminDisplay}</td>
                <td style="font-size:12.5px; font-weight:700; color:#0284c7; width:130px;">${phoneDisplay}</td>
                <td style="font-size:12.5px; min-width:180px; max-width:260px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${data.주소 || ''}">${addrDisplay}</td>
                <td style="font-size:12.5px; width:95px;">${jobDisplay}</td>
                <td style="font-size:12.5px; min-width:150px; max-width:240px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${data.특이사항 || ''}">${memoDisplay}</td>
                <td style="text-align:center; width:55px;">
                    <button type="button" onclick="window.deleteBulkRow(${i})" class="bulk-del-row-btn" title="이 고객 삭제">✕</button>
                </td>
            </tr>`;
        });
    }

    const countEl = document.getElementById('bulkCount');
    if (countEl) countEl.innerText = bulkParsedData.length;

    const tbody = document.getElementById('bulkPreviewTableBody');
    if (tbody) tbody.innerHTML = html;

    // 배지 및 중복삭제 버튼 제어
    const okBadgeEl = document.getElementById('bulkOkBadge');
    const okCountEl = document.getElementById('bulkOkCount');
    if (okBadgeEl && okCountEl) {
        okCountEl.innerText = okCount;
        okBadgeEl.style.display = (okCount > 0) ? 'inline-flex' : 'none';
    }

    const dupBadgeEl = document.getElementById('bulkDupBadge');
    const deleteDupBtn = document.getElementById('bulkDeleteDupBtn');
    if (dupBadgeEl) {
        if (dupCount > 0) {
            dupBadgeEl.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> 중복 ${dupCount}건 감지`;
            dupBadgeEl.style.display = 'inline-flex';
        } else {
            dupBadgeEl.style.display = 'none';
        }
    }
    if (deleteDupBtn) {
        deleteDupBtn.style.display = (dupCount > 0) ? 'inline-flex' : 'none';
        deleteDupBtn.innerHTML = `<i class="fa-solid fa-trash-can" style="margin-right:4px;"></i>중복 ${dupCount}건 일괄 삭제`;
    }

    window.updateBulkSubmitCount();
};

window.handleBulkRowCheckChange = function(idx, checked) {
    if (bulkParsedData[idx]) {
        bulkParsedData[idx].checked = checked;
        bulkParsedData[idx].userChecked = true;
    }
    window.updateBulkSubmitCount();
};

window.deleteBulkRow = function(idx) {
    if (idx < 0 || idx >= bulkParsedData.length) return;
    bulkParsedData.splice(idx, 1);
    window.renderBulkPreviewTable();
};

window.deleteBulkDuplicates = function() {
    const dupCount = bulkParsedData.filter(d => d.isDuplicate).length;
    if (dupCount === 0) {
        alert("목록에 중복된 고객이 없습니다.");
        return;
    }
    if (!confirm(`중복으로 감지된 ${dupCount}명의 고객을 목록에서 모두 삭제하시겠습니까?\n삭제 후 나머지 고객만 남게 됩니다.`)) return;
    bulkParsedData = bulkParsedData.filter(d => !d.isDuplicate);
    // 남은 정상 고객들은 모두 체크 상태로
    bulkParsedData.forEach(d => {
        d.checked = !(!d.고객명);
        d.userChecked = true;
    });
    window.renderBulkPreviewTable();
};

window.submitBulkData = async function() {
    const checkedBoxes = Array.from(document.querySelectorAll('.bulk-row-check:checked'));
    if (checkedBoxes.length === 0) {
        alert("등록할 대상 고객이 선택되지 않았습니다. 등록할 고객의 체크박스를 확인해 주세요.");
        return;
    }

    const selectedData = checkedBoxes.map(cb => {
        const idx = parseInt(cb.getAttribute('data-idx'), 10);
        return bulkParsedData[idx];
    }).filter(Boolean);

    if (selectedData.length === 0) return;
    if (!confirm(`선택하신 총 ${selectedData.length}명의 고객을 등록하시겠습니까?`)) return;
    
    document.getElementById('bulkSubmitBtn').innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> 저장 중...';
    document.getElementById('bulkSubmitBtn').disabled = true;

    try {
        const spreadsheetId = (window.spreadsheetId || localStorage.getItem("g_sheet_id"));
        if (!spreadsheetId) throw new Error("구글 시트 ID가 설정되지 않았습니다.");

        const sName = window.targetSheetName || (window.targetSheetName || "weraclecrm");
        const headers = (window.sheetActualHeadersMap && window.sheetActualHeadersMap[sName]) ? window.sheetActualHeadersMap[sName] : getCrmHeaders(sName); // 실제 시트 헤더 우선

        // 최신 고객번호 순번 재계산 (선택된 데이터 순차 부여)
        let maxId = 0;
        (window.globalCustomerData || []).forEach(c => {
            let idVal = c["고객번호"] || c["사업자번호"] || c["ID"];
            if(idVal) {
                let numStr = String(idVal).split('-')[0].replace(/\D/g, '');
                if(numStr) {
                    let n = parseInt(numStr, 10);
                    if(!isNaN(n) && n > maxId) maxId = n;
                }
            }
        });

        let nextNum = maxId + 1;
        selectedData.forEach(d => {
            d.고객번호 = String(nextNum++);
        });

        // selectedData를 2차원 배열(values)로 변환
        const valuesToAppend = selectedData.map(data => {
            const rowArr = new Array(headers.length).fill(""); // 기본적으로 모두 빈 문자열로 초기화
            
            // 등록일자는 오늘 날짜로 세팅
            const today = new Date();
            const yyyy = today.getFullYear();
            const mm = String(today.getMonth() + 1).padStart(2, '0');
            const dd = String(today.getDate()).padStart(2, '0');
            const todayStr = `${yyyy}-${mm}-${dd}`;

            // 나이/성별/상령일은 주민번호로 자동 계산
            let calculatedAge = '', calculatedGender = '', calculatedSang = '', calculatedBirth = '';
            const cleanJumin = data.주민번호.replace(/-/g, "");
            if (cleanJumin && cleanJumin.length >= 6) {
                const jd = typeof calculateJuminData === 'function' ? calculateJuminData(cleanJumin) : null;
                if (jd) {
                    calculatedAge = jd.age || '';
                    calculatedGender = jd.gender || '';
                    calculatedBirth = jd.birth || '';
                    calculatedSang = jd.sang || '';
                }
            }

            // 주민번호 하이픈 규격화 (XXXXXX-XXXXXXX)
            const cleanJuminForFormat = (data.주민번호 || '').replace(/\D/g, '');
            const normalizedJumin = (typeof formatJumin === 'function') 
                ? formatJumin(data.주민번호) 
                : (cleanJuminForFormat.length === 13 ? cleanJuminForFormat.replace(/(\d{6})(\d{7})/, '$1-$2') : data.주민번호);

            // 헤더 인덱스에 맞춰 데이터 꽂아넣기 (24개 표준 컬럼 일관성 보장)
            headers.forEach((h, i) => {
                const head = String(h).trim();
                if (head === "고객번호" || head === "ID") rowArr[i] = data.고객번호;
                else if (head === "고객명" || head === "대표자명") rowArr[i] = data.고객명;
                else if (head === "주민번호" || head === "사업자번호") rowArr[i] = normalizedJumin;
                else if (head === "폰번호" || head === "대표자폰번호") rowArr[i] = data.폰번호;
                else if (head === "주소" || head === "대표주소") rowArr[i] = data.주소;
                else if (head === "직업" || head === "업태") rowArr[i] = data.직업;
                else if (head === "상세업무" || head === "상세직무") rowArr[i] = "";
                else if (head === "운전여부") rowArr[i] = "비운전";
                else if (head === "차량용도") rowArr[i] = "-";
                else if (head === "반려동물") rowArr[i] = "";
                else if (head === "동물이름") rowArr[i] = "";
                else if (head === "가족사항") rowArr[i] = "";
                else if (head === "코드") rowArr[i] = "";
                else if (head === "터치인사이트") rowArr[i] = "";
                else if (head === "특이사항") rowArr[i] = data.특이사항 || "";
                else if (head === "가입내역") rowArr[i] = "";
                else if (head === "등록일") rowArr[i] = todayStr;
                else if (head === "상태") rowArr[i] = "기본가망";
                else if (head === "사업여부") rowArr[i] = "N";
                else if (head === "나이") rowArr[i] = calculatedAge || "";
                else if (head === "성별") rowArr[i] = calculatedGender || "";
                else if (head === "상령일") rowArr[i] = calculatedSang || "";
                else if (head === "생일") rowArr[i] = calculatedBirth || "";
                else if (head === "담당자") {
                    const savedAgent = localStorage.getItem("googleUserName");
                    if (savedAgent) rowArr[i] = savedAgent;
                }
                else if (head === "UID") {
                    rowArr[i] = "UID_" + new Date().getTime() + "_" + Math.floor(Math.random() * 10000) + "_" + (data.고객번호 || i);
                }
            });

            return rowArr;
        });

        // 한 번에 Append (A1 기준 안전 Append로 행 밀림 및 포맷 보호)
        await gapi.client.sheets.spreadsheets.values.append({
            spreadsheetId: spreadsheetId,
            range: `${sName}!A1`,
            valueInputOption: "USER_ENTERED",
            resource: { values: valuesToAppend }
        });

        const skippedCount = bulkParsedData.length - selectedData.length;
        alert(`성공적으로 ${selectedData.length}명의 고객이 등록되었습니다!` + (skippedCount > 0 ? `\n(제외/중복 건수: ${skippedCount}건)` : ''));
        document.getElementById('bulkRegModal').style.display = 'none';
        
        // 데이터 리로드
        if (typeof loadCRMData === 'function') {
            await loadCRMData();
        } else if (typeof loadData === 'function') {
            loadData();
        } else if (typeof window.location.reload === 'function') {
            window.location.reload();
        }

    } catch (error) {
        console.error("Bulk Insert Error:", error);
        
        let errMsg = error.message;
        if (!errMsg && error.result && error.result.error) errMsg = error.result.error.message;
        if (!errMsg) errMsg = JSON.stringify(error);
        alert("일괄 등록 중 오류가 발생했습니다:\n" + errMsg);
    } finally {
        const btn = document.getElementById('bulkSubmitBtn');
        if (btn) {
            btn.innerHTML = '등록 ';
            btn.disabled = false;
        }
    }
};

window.toggleBulkSelectAll = function(checked) {
    bulkParsedData.forEach(d => {
        if (d.고객명) {
            d.checked = checked;
            d.userChecked = true;
        }
    });
    document.querySelectorAll('.bulk-row-check:not(:disabled)').forEach(cb => {
        cb.checked = checked;
    });
    window.updateBulkSubmitCount();
};

window.bulkFilterExcludeDuplicates = function() {
    bulkParsedData.forEach(d => {
        if (d.isDuplicate) {
            d.checked = false;
        } else if (d.고객명) {
            d.checked = true;
        }
        d.userChecked = true;
    });
    document.querySelectorAll('.bulk-row-check:not(:disabled)').forEach(cb => {
        const idx = parseInt(cb.getAttribute('data-idx'), 10);
        const item = bulkParsedData[idx];
        if (item && item.isDuplicate) {
            cb.checked = false;
        } else {
            cb.checked = true;
        }
    });
    window.updateBulkSubmitCount();
};

window.updateBulkSubmitCount = function() {
    const checkedBoxes = document.querySelectorAll('.bulk-row-check:checked');
    const checked = checkedBoxes.length;
    const el = document.getElementById('bulkSelectedCount');
    if (el) el.innerText = checked;
    const btn = document.getElementById('bulkSubmitBtn');
    if (btn) {
        btn.innerHTML = `<i class="fa-solid fa-check" style="margin-right:4px;"></i> 선택 고객 ${checked}명 일괄 등록`;
        btn.disabled = (checked === 0);
        btn.style.opacity = (checked === 0) ? '0.5' : '1';
        btn.style.cursor = (checked === 0) ? 'not-allowed' : 'pointer';
    }
    const allBox = document.getElementById('bulkSelectAll');
    if (allBox) {
        const enabledBoxes = document.querySelectorAll('.bulk-row-check:not(:disabled)');
        allBox.checked = enabledBoxes.length > 0 && checked === enabledBoxes.length;
    }
};

window.bulkToggleSelectAll = function(checked) {
    if (typeof window.toggleBulkSelectAll === 'function') {
        window.toggleBulkSelectAll(checked);
    } else {
        bulkParsedData.forEach(d => {
            if (d.고객명) {
                d.checked = checked;
                d.userChecked = true;
            }
        });
        document.querySelectorAll('.bulk-row-check:not(:disabled)').forEach(cb => {
            cb.checked = checked;
        });
        window.updateBulkSubmitCount();
    }
};

window.closeMasterModal = function() {
    const m = document.getElementById('masterModal');
    if (m) {
        m.classList.remove('active');
        setTimeout(() => m.style.display = 'none', 300);
        const searchInput = document.getElementById('masterSearch');
        if (searchInput) searchInput.value = '';
    }
};

window.syncCustomerNameToTabs = function(newName) {
    const safeName = newName.trim();
    if (!safeName) return;
    document.querySelectorAll('.insurance-entry').forEach(entry => {
        const diffCb = entry.querySelector('.diff-cb');
        if (diffCb && diffCb.checked) {
            const contractorInput = entry.querySelector('input[name="계약자"], input[name="차_계약자"]');
            // Update if empty or matches previous states
            if (contractorInput && (!contractorInput.value || contractorInput.dataset.autoSynced === "true")) {
                contractorInput.value = safeName;
                contractorInput.dataset.autoSynced = "true";
            }
        }
    });
};


// --- 스마트 간편 등록 (Smart Registration) ---
window.openSmartRegModal = function() {
    // 마법사 모달 닫기
    const w = document.getElementById('regModal');
    if (w) { w.classList.remove('active'); w.style.display = 'none'; }
    
    // 스마트 모달 초기화
    const sInput = document.getElementById('smartRegInput');
    if (sInput) sInput.value = '';
    ['smartRegName', 'smartRegJumin', 'smartRegPhone', 'smartRegAddr', 'smartRegJob', 'smartRegMemo'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
    });
    
    let maxId = 0;
    if (typeof globalCustomerData !== 'undefined' && globalCustomerData.length > 0) {
        globalCustomerData.forEach(c => {
            const num = parseInt(c['고객번호'] || c['ID'], 10);
            if (!isNaN(num) && num > maxId) maxId = num;
        });
    }
    const newId = maxId > 0 ? (maxId + 1).toString() : "1";
    if(document.getElementById('smartRegId')) document.getElementById('smartRegId').value = newId;
    
    if(document.getElementById('smartRegChunkContainer')) document.getElementById('smartRegChunkContainer').innerHTML = '<div style="color:#94a3b8; font-size:13px; text-align:center; margin-top:20px;">텍스트를 입력하면 여기에 드래그 가능한 블록이 생성됩니다.</div>';
    if(document.getElementById('smartRegTooltip')) document.getElementById('smartRegTooltip').style.display = 'none';
    
    const modal = document.getElementById('smartRegModal');
    if (modal) {
        modal.style.display = 'flex';
        modal.classList.add('active');
        modal.style.alignItems = 'flex-start';
        modal.style.justifyContent = 'center';
        modal.style.padding = '32px 16px 60px';
        modal.style.overflowY = 'auto';
        modal.scrollTop = 0;

        const content = modal.querySelector('.modal-content') || modal.querySelector('.smart-reg-modal-content');
        if (content) {
            content.style.margin = '0 auto';
            content.style.transform = 'none';
            content.style.top = '0';
        }

        setTimeout(() => {
            if (sInput) {
                try {
                    sInput.focus({ preventScroll: true });
                } catch(e) {
                    sInput.focus();
                }
            }
            if (modal) modal.scrollTop = 0;
        }, 100);
    }
};

window.closeSmartRegModal = function() {
    const modal = document.getElementById('smartRegModal');
    if (modal) {
        modal.style.display = 'none';
        modal.classList.remove('active');
    }
};

window.autoParseSmartReg = function() {
    const txt = document.getElementById('smartRegInput').value;
    const container = document.getElementById('smartRegChunkContainer');
    
    // Auto-fill logic
    const phoneMatch = txt.match(/010[- .]?\d{3,4}[- .]?\d{4}/);
    if (phoneMatch && !document.getElementById('smartRegPhone').value) document.getElementById('smartRegPhone').value = phoneMatch[0];
    
    const juminMatch = txt.match(/\d{2}[01]\d[0-3]\d[- .]?[1-4]\d{6}/);
    if (juminMatch && !document.getElementById('smartRegJumin').value) document.getElementById('smartRegJumin').value = juminMatch[0];
    
    const nameMatch = txt.match(/^[가-힣]{2,4}\b|\b[가-힣]{2,4}(?=\s*(010|\d{6}))/);
    if (nameMatch && !document.getElementById('smartRegName').value) document.getElementById('smartRegName').value = nameMatch[0].trim();
    
    const addrMatch = txt.match(/([가-힣]+(시|도)\s+)?[가-힣]+(구|군)\s+[가-힣]+(동|면|읍|리)\s+[\w~-]+(길|로)?/);
    if (addrMatch && !document.getElementById('smartRegAddr').value) document.getElementById('smartRegAddr').value = addrMatch[0].trim();

    if (!container) return;
    
    if (!txt.trim()) {
        container.innerHTML = '<div style="color:#94a3b8; font-size:13px; text-align:center; margin-top:20px;">텍스트를 입력하면 여기에 드래그 가능한 블록이 생성됩니다.</div>';
        return;
    }

    const lines = txt.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    let html = '';
    
    lines.forEach((line, i) => {
        let isAssigned = false;
        let assignedTo = '';
        
        if (phoneMatch && line.includes(phoneMatch[0])) { isAssigned = true; assignedTo = '전화번호'; }
        else if (juminMatch && line.includes(juminMatch[0])) { isAssigned = true; assignedTo = '주민번호'; }
        else if (nameMatch && line.includes(nameMatch[0].trim())) { isAssigned = true; assignedTo = '고객명'; }
        else if (addrMatch && line.includes(addrMatch[0].trim())) { isAssigned = true; assignedTo = '주소'; }
        
        let bg = isAssigned ? '#f1f5f9' : '#ffffff';
        let border = isAssigned ? '#e2e8f0' : '#3b82f6';
        let icon = isAssigned ? '<i class="fa-solid fa-check" style="color:#10b981; margin-right:6px;"></i>' : '<i class="fa-solid fa-grip-vertical" style="color:#94a3b8; margin-right:8px; cursor:grab;"></i>';
        let badge = isAssigned ? '<span style="font-size:11px; background:#e2e8f0; color:#475569; padding:2px 6px; border-radius:4px; margin-left:8px;">' + assignedTo + '</span>' : '';
        let opacity = isAssigned ? '0.7' : '1';
        
        html += '<div draggable="true" ondragstart="window.startSmartDrag(event, this)" style="display:flex; align-items:center; background:' + bg + '; border:2px solid ' + border + '; border-radius:8px; padding:10px 14px; cursor:grab; opacity:' + opacity + '; transition:all 0.2s;" onmouseover="this.style.boxShadow=\'0 2px 5px rgba(0,0,0,0.1)\'" onmouseout="this.style.boxShadow=\'none\'">' +
                    icon +
                    '<div style="font-size:14px; font-weight:600; color:#334155; flex:1; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">' + line + '</div>' +
                    badge +
                '</div>';
    });
    
    container.innerHTML = html;
};

// --- DnD Smart Registration Logic ---
window.startSmartDrag = function(e, el) {
    const text = el.querySelector('div').innerText;
    e.dataTransfer.setData('text/plain', text);
    e.dataTransfer.effectAllowed = 'copy';
    
    if (!document.getElementById('dnd-smart-style')) {
        const style = document.createElement('style');
        style.id = 'dnd-smart-style';
        style.innerHTML = '.dnd-target-active { outline: 2px dashed #93c5fd !important; background: #f8fafc !important; transition: all 0.2s; } .dnd-drag-over { outline: 2px solid #3b82f6 !important; background: #eff6ff !important; }';
        document.head.appendChild(style);
    }
    
    document.querySelectorAll('#smartRegModal .form-input').forEach(inp => {
        inp.classList.add('dnd-target-active');
    });
};

document.addEventListener('dragend', function(e) {
    document.querySelectorAll('#smartRegModal .form-input').forEach(inp => {
        inp.classList.remove('dnd-target-active');
        inp.classList.remove('dnd-drag-over');
    });
});

document.addEventListener('dragover', function(e) {
    if (e.target.classList && e.target.classList.contains('form-input')) {
        e.preventDefault(); 
        e.dataTransfer.dropEffect = 'copy';
        e.target.classList.add('dnd-drag-over');
    }
});

document.addEventListener('dragleave', function(e) {
    if (e.target.classList && e.target.classList.contains('form-input')) {
        e.target.classList.remove('dnd-drag-over');
    }
});

document.addEventListener('drop', function(e) {
    if (e.target.classList && e.target.classList.contains('form-input')) {
        e.preventDefault();
        const text = e.dataTransfer.getData('text/plain');
        e.target.value = text;
        e.target.classList.remove('dnd-drag-over');
        
        e.target.style.transition = 'all 0.3s';
        e.target.style.background = '#dbeafe';
        e.target.style.borderColor = '#3b82f6';
        setTimeout(() => {
            e.target.style.background = '';
            e.target.style.borderColor = '';
        }, 500);
    }
});

  document.addEventListener('DOMContentLoaded', () => {
    const smartInput = document.getElementById('smartRegInput');
    const tooltip = document.getElementById('smartRegTooltip');
    
    if (smartInput && tooltip) {
        smartInput.addEventListener('mouseup', function(e) {
            const start = this.selectionStart;
            const end = this.selectionEnd;
            if (start !== end) {
                // 텍스트가 선택됨
                window.lastSmartRegSelection = this.value.substring(start, end).trim();
                
                // 툴팁 위치 계산
                const rect = this.getBoundingClientRect();
                // 텍스트 안의 커서 위치를 정확히 알긴 어려우므로 마우스 위치 기준
                tooltip.style.left = e.clientX + 'px';
                tooltip.style.top = (e.clientY - 15) + 'px';
                tooltip.style.display = 'flex';
            } else {
                tooltip.style.display = 'none';
            }
        });
        
        // 입력창 외 클릭 시 툴팁 닫기
        document.addEventListener('mousedown', function(e) {
            if (e.target !== smartInput && !tooltip.contains(e.target)) {
                tooltip.style.display = 'none';
            }
        });
    }
});

window.assignSmartReg = function(fieldId) {
    if (window.lastSmartRegSelection) {
        document.getElementById(fieldId).value = window.lastSmartRegSelection;
        document.getElementById('smartRegTooltip').style.display = 'none';
    }
};

window.submitSmartReg = async function() {
    const name = document.getElementById('smartRegName').value.trim();
    if (!name) {
        alert("고객명을 입력해주세요.");
        return;
    }
    
    const jumin = document.getElementById('smartRegJumin').value.trim();
    const phone = document.getElementById('smartRegPhone').value.trim();
    const addr = document.getElementById('smartRegAddr').value.trim();
    const job = document.getElementById('smartRegJob').value.trim();
    const memo = document.getElementById('smartRegMemo').value.trim();
    
    // Get assigned ID
    let newId = document.getElementById('smartRegId') ? document.getElementById('smartRegId').value : "";
    if(!newId) {
        let maxId = 0;
        if (typeof globalCustomerData !== 'undefined' && globalCustomerData.length > 0) {
            globalCustomerData.forEach(c => {
                const num = parseInt(c['고객번호'] || c['ID'], 10);
                if (!isNaN(num) && num > maxId) maxId = num;
            });
        }
        newId = maxId > 0 ? (maxId + 1).toString() : "1";
    }
    
    // 시트 업로드 (대량등록 로직 차용)
    if (typeof gapi === 'undefined' || !gapi.client || !gapi.client.sheets) {
        alert("Google Sheets API가 초기화되지 않았습니다.");
        return;
    }
    
    const spreadsheetId = (window.spreadsheetId || localStorage.getItem('g_sheet_id')); if(!spreadsheetId) { alert('연동된 구글 시트 ID가 없습니다.'); return; }
    const sName = "weraclecrm"; // 간편등록은 무조건 일반고객(weraclecrm)으로 고정
    
    try {
        const headers = (window.sheetActualHeadersMap && window.sheetActualHeadersMap[sName]) ? window.sheetActualHeadersMap[sName] : ((typeof getCrmHeaders === 'function') ? getCrmHeaders(sName) : window.getCrmHeaders(sName));
        const rowArr = new Array(headers.length).fill("");
        
        const today = new Date();
        const yyyy = today.getFullYear();
        const mm = String(today.getMonth() + 1).padStart(2, '0');
        const dd = String(today.getDate()).padStart(2, '0');
        const todayStr = yyyy + "-" + mm + "-" + dd;
        
        let calculatedAge = '', calculatedGender = '', calculatedSang = '', calculatedBirth = '';
        const cleanJumin = jumin.replace(/-/g, "");
        if (cleanJumin && cleanJumin.length >= 6) {
            const jd = (typeof calculateJuminData === 'function') ? calculateJuminData(cleanJumin) : (window.calculateJuminData ? window.calculateJuminData(cleanJumin) : null);
            if (jd) {
                calculatedAge = jd.age || '';
                calculatedGender = jd.gender || '';
                calculatedBirth = jd.birth || '';
                calculatedSang = jd.sang || '';
            }
        }
        
        const newUid = "UID_" + new Date().getTime() + "_" + Math.floor(Math.random()*1000);
        
        headers.forEach((h, i) => {
            const head = String(h).trim();
            if (head === "고객번호" || head === "ID") rowArr[i] = newId;
            else if (head === "고객명" || head === "대표자명") rowArr[i] = name;
            else if (head === "주민번호" || head === "사업자번호") rowArr[i] = jumin;
            else if (head === "폰번호" || head === "대표자폰번호") rowArr[i] = phone;
            else if (head === "주소" || head === "대표주소") rowArr[i] = addr;
            else if (head === "직업" || head === "대표업태") rowArr[i] = job;
            else if (head === "특이사항" || head === "메모") rowArr[i] = memo;
            else if (head === "상태") rowArr[i] = "기본가망";
            else if (head === "나이") rowArr[i] = calculatedAge;
            else if (head === "성별") rowArr[i] = calculatedGender;
            else if (head === "생일") rowArr[i] = calculatedBirth;
            else if (head === "상령일") rowArr[i] = calculatedSang;
            else if (head === "등록일") rowArr[i] = todayStr;
            else if (head === "UID") rowArr[i] = newUid;
        });
        
        const endCol = (typeof getCrmEndCol === 'function') ? getCrmEndCol(sName) : window.getCrmEndCol(sName);
        const rangeStr = sName + "!A1:" + endCol + "1";
        
        await gapi.client.sheets.spreadsheets.values.append({
            spreadsheetId: spreadsheetId,
            range: rangeStr,
            valueInputOption: 'USER_ENTERED',
            insertDataOption: 'INSERT_ROWS',
            resource: { values: [rowArr] }
        });
        
        alert("성공적으로 간편 등록되었습니다!");
        window.closeSmartRegModal();
        
        // Optimistic Update: 화면 즉시 갱신 및 로딩창 방지 (버벅임 해결)
        if (typeof globalCustomerData !== 'undefined') {
            const newObj = {};
            headers.forEach((h, i) => { newObj[String(h).trim()] = rowArr[i]; });
            newObj.rowNumber = globalCustomerData.length > 0 ? Math.max(...globalCustomerData.map(c => c.rowNumber || 0)) + 1 : 2;
            newObj.sheetName = "weraclecrm";
            globalCustomerData.push(newObj);
            
            if (typeof updateQuickFilterCounts === 'function') updateQuickFilterCounts();
            if (typeof renderTable === 'function') renderTable();
        }
    } catch (e) {
        console.error("Smart reg error:", e);
        let msg = e.message; if(!msg && e.result && e.result.error) msg = e.result.error.message; 
        
        if (msg === "Failed to fetch" || msg.includes("A network error occurred")) {
            notifyGoogleExpiredOnce("구글 계정 연동 세션이 만료되었습니다.\n안전한 데이터 저장을 위해 화면 우측 상단의 [연동하기] 버튼을 눌러 다시 연동해 주세요.");
        } else {
            alert("등록 중 오류가 발생했습니다: " + msg);
        }
        console.error(e);
    }
};






// ==========================================
//  QUICK EDIT MODULE (Sniper Edit)
// ==========================================

window.populateQuickEditDropdowns = function() {
    const nameDrop = document.getElementById("quickEditNameDropdown");
    const numDrop = document.getElementById("quickEditNumDropdown");
    if(!nameDrop || !numDrop) return;
    
    let nameHtml = '<option value=""> 고객명으로 선택하기...</option>';
    let numHtml = '<option value=""> 고객번호로 선택하기...</option>';
    
    if(window.globalCustomerData && window.globalCustomerData.length > 0) {
        window.globalCustomerData.forEach(c => {
            const name = c["고객명"] || c["이름"] || c["대표자명"] || "이름없음";
            const num = c["고객번호"] || c["ID"] || "?";
            nameHtml += `<option value="${num}">${name} (No.${num})</option>`;
            numHtml += `<option value="${num}">No.${num} (${name})</option>`;
        });
    }
    nameDrop.innerHTML = nameHtml;
    numDrop.innerHTML = numHtml;
};;

window.handleQuickEditDropdown = function(type) {
    let selectedNum = "";
    if(type === 'name') {
        selectedNum = document.getElementById("quickEditNameDropdown").value;
        document.getElementById("quickEditNumDropdown").value = "";
    } else {
        selectedNum = document.getElementById("quickEditNumDropdown").value;
        document.getElementById("quickEditNameDropdown").value = "";
    }
    
    if(!selectedNum) return;
    
    document.getElementById("quickEditSearchInput").value = selectedNum;
    window.handleQuickEditSearch();
};

// Quick Edit / Speed Search modal handlers are implemented in crm_speed_center.js.
// Forwarding delegations for backwards compatibility:
if (typeof window.openQuickEditModal !== 'function') {
    window.openQuickEditModal = function() {
        if (typeof window.openSpeedCenterModal === 'function') window.openSpeedCenterModal();
    };
}
if (typeof window.closeQuickEditModal !== 'function') {
    window.closeQuickEditModal = function() {
        const m = document.getElementById('quickEditModal');
        if (m) { m.style.display = 'none'; m.classList.remove('active'); }
    };
}
// --- INJECTED FIXES ---
window.addEventListener('message', function(event) {
    if(event.data && event.data.type === 'FORCE_SHEET_ID') {
        const sid = event.data.sheetId;
        window.spreadsheetId = sid;
        localStorage.setItem("g_sheet_id", sid);
        
        if(window.supabase && window.supabaseClient) {
            window.supabaseClient.auth.getUser().then(({ data }) => {
                if(data && data.user) {
                    window.supabaseClient.from('profiles').update({ g_sheet_id: sid }).eq('id', data.user.id).then(()=>{});
                }
            });
        }
        
        if(typeof window.fetchClientsFromSheet === 'function') {
            window.fetchClientsFromSheet();
        }
    }
});





// --- DASHBOARD INSURANCE SEARCH FUNCTIONS ---
window.updateDashInsCompanies = function() {
    const cat = document.getElementById("dash-ins-type-select").value;
    const compSelect = document.getElementById("dash-ins-comp-select");
    if (!compSelect) return;
    compSelect.innerHTML = '<option value="">회사명 선택</option>';
    if (cat === "생명") {
        compSelect.innerHTML += '<option value="생보 전체보기" style="font-weight:700; color:#2563eb;"> 생보 전체보기</option>';
        const lifeComps = ["한화생명","교보생명","농협생명","메트라이프","KDB생명","DB생명","흥국생명","동양생명","미래에셋생명","라이나생명","푸본현대생명","신한라이프","ABL생명","iM라이프","KB라이프","IBK연금보험","처브라이프","카디프생명","하나생명","AIA생명"];
        lifeComps.forEach(c => compSelect.innerHTML += `<option value="${c}">${c}</option>`);
    } else if (cat === "손해") {
        compSelect.innerHTML += '<option value="손보 전체보기" style="font-weight:700; color:#2563eb;"> 손보 전체보기</option>';
        const nonlifeComps = ["삼성화재","메리츠화재","DB손해보험","KB손해보험","현대해상","한화손해보험","롯데손해보험","흥국화재","하나손해보험","NH농협손해보험","라이나손보","AIG손보","MG손해보험"];
        nonlifeComps.forEach(c => compSelect.innerHTML += `<option value="${c}">${c}</option>`);
    }
};

window.searchDashInsurance = function() {
    const comp = document.getElementById("dash-ins-comp-select").value;
    if(!comp) return alert("회사명을 선택해주세요.");
    window.postMessage({ type: 'APPLY_FILTER', filterType: 'insurance', value: comp }, '*');
    
    // 모달 띄우기
    const listModal = document.getElementById('listModal');
    if (listModal) {
        listModal.style.display = 'flex';
        setTimeout(() => listModal.classList.add('active'), 10);
    }
};






// --- UPLOAD SEARCH FUNCTION ---
window.searchClientForUpload = function() {
    try {
        const q = document.getElementById("uploadSearchNameInput").value.trim().toLowerCase().replace(/[\s-]/g, "");
        const resultDiv = document.getElementById("uploadSearchResult");
        if(!q) {
            resultDiv.style.display = "none";
            return;
        }
        const matches = window.globalCustomerData.filter(c => {
            const name = String(c["고객명"] || c["이름"] || c["대표자명"] || "").toLowerCase().replace(/\s+/g, "");
            const num = String(c["고객번호"] || c["ID"] || "").replace(/\s+/g, "");
            return name.includes(q) || num.includes(q);
        }).slice(0, 10);
        
        if(matches.length === 0) {
            resultDiv.style.display = "block";
            resultDiv.innerHTML = '<div style="padding:8px; font-size:13px; color:#64748b; text-align:center;">일치하는 고객이 없습니다.</div>';
            return;
        }
        
        let html = '';
        matches.forEach(c => {
            const cNum = c["고객번호"] || c["ID"] || "";
            const cName = c["고객명"] || c["이름"] || c["대표자명"] || "";
            const phone = c["폰번호"] || c["대표자폰번호"] || "-";
            html += `<div style="padding:8px 12px; border-bottom:1px solid #f1f5f9; cursor:pointer; transition:0.2s;" onmouseover="this.style.background='#f8fafc'" onmouseout="this.style.background='transparent'" onclick="document.getElementById('uploadClientId').value='${cNum}'; if(typeof window.lookupClientForUpload === 'function') window.lookupClientForUpload(); document.getElementById('uploadSearchNameInput').value=''; document.getElementById('uploadSearchResult').style.display='none';">
                <div style="font-weight:700; color:#0f172a; font-size:14px;">${cName} <span style="font-size:11px; color:#94a3b8; font-weight:500; margin-left:6px;">No.${cNum}</span></div>
                <div style="font-size:12px; color:#64748b; margin-top:2px;">${phone}</div>
            </div>`;
        });
        resultDiv.innerHTML = html;
        resultDiv.style.display = "block";
    } catch(e) {
        alert("Upload Search Error: " + e.message);
    }
}




























window.executeSpeedSearch = function(query) {
    if(!query || !query.trim()) return;
    const cleanQuery = query.toLowerCase().replace(/[\s-]/g, "");
    
    if(!window.globalCustomerData || window.globalCustomerData.length === 0) {
        alert("데이터가 로드되지 않았습니다.");
        return;
    }
    
    const matches = window.globalCustomerData.filter(c => {
        // 1. 기본 고객 정보 검색
        const basicFields = [
            c["고객명"], c["이름"], c["대표자명"], c["법인명"],
            c["고객번호"], c["ID"], c["사업자번호"], c["법인번호"],
            c["주민번호"], c["대표자주민번호"],
            c["폰번호"], c["대표자폰번호"], c["대표자핸드폰"], c["사업자전화번호"], c["전화번호"],
            c["주소"], c["대표주소"], c["사업장주소"], c["거주지"],
            c["직업"], c["상세업무"], c["업태"], c["대표업종"],
            c["특이사항"], c["상담메모"], c["메모"], c["터치인사이트"],
            c["가족사항"], c["반려동물"], c["동물이름"], c["상태"],
            c["생일"], c["상령일"]
        ];
        
        for (let i = 0; i < basicFields.length; i++) {
            const val = basicFields[i];
            if (val && String(val).toLowerCase().replace(/[\s-]/g, "").includes(cleanQuery)) {
                return true;
            }
        }
        
        // 2. 보험가입내역 검색 (보험사명, 상품명, 증권번호, 피보험자/계약자 등)
        const insList = typeof getGlobalInsuranceList === 'function' ? getGlobalInsuranceList(c, true) : (c["보험가입리스트"] || []);
        if (Array.isArray(insList)) {
            for (let j = 0; j < insList.length; j++) {
                const ins = insList[j];
                if (!ins) continue;
                const insFields = [
                    ins["보험사명"], ins["차_보험사명"], ins["보험사"], ins["차_보험사"], ins.company,
                    ins["상품명"], ins["차_상품명"], ins.product, ins["차종"],
                    ins["증권번호"], ins["차_증권번호"],
                    ins["계약자"], ins["피보험자"], ins["차_계약자"], ins["차_피보험자"],
                    ins["가입내역"], ins["운전자특약"], ins["연령특약"], ins["보험종류"]
                ];
                for (let k = 0; k < insFields.length; k++) {
                    const ival = insFields[k];
                    if (ival && String(ival).toLowerCase().replace(/[\s-]/g, "").includes(cleanQuery)) {
                        return true;
                    }
                }
            }
        }
        
        // 3. 가족 구성원 정보 검색
        if (Array.isArray(c.familyMembers)) {
            for (let f = 0; f < c.familyMembers.length; f++) {
                const fm = c.familyMembers[f];
                if (!fm) continue;
                const fmFields = [
                    fm["고객명"], fm["이름"], fm["고객번호"], fm["주민번호"], fm["폰번호"],
                    fm["직업"], fm["상세업무"], fm["가족관계"], fm["관계"]
                ];
                for (let m = 0; m < fmFields.length; m++) {
                    const fval = fmFields[m];
                    if (fval && String(fval).toLowerCase().replace(/[\s-]/g, "").includes(cleanQuery)) {
                        return true;
                    }
                }
            }
        }
        
        return false;
    });
    
    window.renderListModal(matches, 'search', query);
};


window.addEventListener('message', async function(event) {
    if (event.data && (event.data.type === 'SAVE_TARGET_CSV' || event.data.type === 'SAVE_CONTACTS_SHEET')) {
        console.log('Received SAVE_TARGET_CSV/SAVE_CONTACTS_SHEET in app.js', event.data.payload);
        try {
            const targetSpreadsheetId = spreadsheetId || window.spreadsheetId || localStorage.getItem('g_sheet_id');
            if (!window.gapi || !targetSpreadsheetId) {
                console.error('GAPI not ready or spreadsheetId missing');
                return;
            }
            
            const sName = 'CRM_Contacts';
            const meta = await gapi.client.sheets.spreadsheets.get({ spreadsheetId: targetSpreadsheetId });
            let targetSheetObj = (meta.result.sheets || []).find(s => s.properties.title === sName);
            
            const headers = ['등록일시', '고객명', '전화번호', '출처', '태그', '상태'];

            if (!targetSheetObj) {
                console.log('Creating missing sheet: ' + sName);
                const addResp = await gapi.client.sheets.spreadsheets.batchUpdate({
                    spreadsheetId: targetSpreadsheetId,
                    resource: { requests: [{ addSheet: { properties: { title: sName } } }] }
                });
                targetSheetObj = addResp.result.replies[0].addSheet;
            }
            
            // 헤더 보장
            await gapi.client.sheets.spreadsheets.values.update({
                spreadsheetId: targetSpreadsheetId,
                range: sName + '!A1:F1',
                valueInputOption: 'USER_ENTERED',
                resource: { values: [headers] }
            });
            
            //  [핵심] 기존 미등록 연락처 영역 초기화 (활성 관리 풀 동기화)
            await gapi.client.sheets.spreadsheets.values.clear({
                spreadsheetId: targetSpreadsheetId,
                range: sName + '!A2:F'
            });

            if (event.data.payload && Array.isArray(event.data.payload) && event.data.payload.length > 0) {
                const nowStr = new Date().toLocaleString('ko-KR');
                const toInsert = event.data.payload.map(row => [
                    row.date || nowStr,
                    row.name || '미등록 고객',
                    row.phone || '',
                    row.source || '파일 업로드',
                    row.tags || row.tag || '신규 가망고객',
                    row.status || '미등록'
                ]);

                const neededRowCount = toInsert.length + 50;
                const currentGridRowCount = (targetSheetObj && targetSheetObj.properties && targetSheetObj.properties.gridProperties) 
                    ? targetSheetObj.properties.gridProperties.rowCount 
                    : 1000;

                if (neededRowCount > currentGridRowCount) {
                    console.log(`Expanding sheet ${sName} rowCount from ${currentGridRowCount} to ${neededRowCount}`);
                    await gapi.client.sheets.spreadsheets.batchUpdate({
                        spreadsheetId: targetSpreadsheetId,
                        resource: {
                            requests: [{
                                updateSheetProperties: {
                                    properties: {
                                        sheetId: targetSheetObj.properties.sheetId,
                                        gridProperties: { rowCount: neededRowCount }
                                    },
                                    fields: 'gridProperties.rowCount'
                                }
                            }]
                        }
                    });
                }

                console.log(`Writing ${toInsert.length} active contacts to ${sName}!A2`);
                await gapi.client.sheets.spreadsheets.values.update({
                    spreadsheetId: targetSpreadsheetId,
                    range: sName + '!A2',
                    valueInputOption: 'USER_ENTERED',
                    resource: { values: toInsert }
                });
            }
            
            try { window.crmContactsData = await fetchClientsFromSheet('CRM_Contacts'); } catch(e) { console.error('CRM_Contacts fetch error:', e); window.crmContactsData = []; }
            window.parent.postMessage({ type: 'syncData', data: window.globalCustomerData, crmContacts: window.crmContactsData || [], blacklist: window.crmBlacklistData || [] }, '*');
            console.log('CRM_Contacts active pool synced successfully in Google Sheet');
        } catch(e) {
            console.error('Error saving contacts:', e);
        }
    }

    if (event.data && event.data.type === 'UPDATE_CONTACT_STATUS') {
        try {
            const targetSpreadsheetId = spreadsheetId || window.spreadsheetId || localStorage.getItem('g_sheet_id');
            const cleanTargetPhone = String(event.data.phone || '').replace(/[^0-9]/g, '');
            const newStatus = event.data.status || 'CRM편입완료';
            if (window.gapi && gapi.client && gapi.client.sheets && targetSpreadsheetId && cleanTargetPhone) {
                const sName = 'CRM_Contacts';
                const resp = await gapi.client.sheets.spreadsheets.values.get({
                    spreadsheetId: targetSpreadsheetId,
                    range: sName + '!A:F'
                });
                const rows = resp.result.values || [];
                for (let i = 1; i < rows.length; i++) {
                    const rowPhone = String(rows[i][2] || '').replace(/[^0-9]/g, '');
                    if (rowPhone === cleanTargetPhone) {
                        const rowNum = i + 1;
                        await gapi.client.sheets.spreadsheets.values.update({
                            spreadsheetId: targetSpreadsheetId,
                            range: sName + '!F' + rowNum,
                            valueInputOption: 'USER_ENTERED',
                            resource: { values: [[newStatus]] }
                        });
                        console.log('Updated contact ' + cleanTargetPhone + ' status to ' + newStatus + ' at row ' + rowNum);
                        break;
                    }
                }
                try { window.crmContactsData = await fetchClientsFromSheet('CRM_Contacts'); } catch(e) {}
                window.parent.postMessage({ type: 'syncData', data: window.globalCustomerData, crmContacts: window.crmContactsData || [], blacklist: window.crmBlacklistData || [] }, '*');
            }
        } catch(e) {
            console.error('Error updating contact status:', e);
        }
    }

    if (event.data && event.data.type === 'SAVE_BLACKLIST_SHEET') {
        console.log('Received SAVE_BLACKLIST_SHEET in app.js', event.data.payload);
        try {
            const targetSpreadsheetId = spreadsheetId || window.spreadsheetId || localStorage.getItem('g_sheet_id');
            if (!window.gapi || !targetSpreadsheetId) {
                console.error('GAPI not ready or spreadsheetId missing');
                return;
            }
            
            const sName = 'CRM_Blacklist';
            const meta = await gapi.client.sheets.spreadsheets.get({ spreadsheetId: targetSpreadsheetId });
            let targetSheetObj = (meta.result.sheets || []).find(s => s.properties.title === sName);
            
            const headers = ['차단일시', '고객명', '전화번호', '차단사유', '상태'];

            if (!targetSheetObj) {
                console.log('Creating missing sheet: ' + sName);
                const addResp = await gapi.client.sheets.spreadsheets.batchUpdate({
                    spreadsheetId: targetSpreadsheetId,
                    resource: { requests: [{ addSheet: { properties: { title: sName } } }] }
                });
                targetSheetObj = addResp.result.replies[0].addSheet;
            }
            
            // 헤더 보장
            await gapi.client.sheets.spreadsheets.values.update({
                spreadsheetId: targetSpreadsheetId,
                range: sName + '!A1:E1',
                valueInputOption: 'USER_ENTERED',
                resource: { values: [headers] }
            });
            
            //  [핵심] 기존 블랙리스트 영역 초기화 (활성 관리 풀 동기화)
            await gapi.client.sheets.spreadsheets.values.clear({
                spreadsheetId: targetSpreadsheetId,
                range: sName + '!A2:E'
            });

            if (event.data.payload && Array.isArray(event.data.payload) && event.data.payload.length > 0) {
                const nowStr = new Date().toLocaleString('ko-KR');
                const values = event.data.payload.map(row => [
                    row.date || nowStr,
                    row.name || '차단고객',
                    row.phone || '',
                    row.reason || '수신 거부 / 차단',
                    row.status || '차단중'
                ]);

                const neededRowCount = values.length + 50;
                const currentGridRowCount = (targetSheetObj && targetSheetObj.properties && targetSheetObj.properties.gridProperties) 
                    ? targetSheetObj.properties.gridProperties.rowCount 
                    : 1000;

                if (neededRowCount > currentGridRowCount) {
                    await gapi.client.sheets.spreadsheets.batchUpdate({
                        spreadsheetId: targetSpreadsheetId,
                        resource: {
                            requests: [{
                                updateSheetProperties: {
                                    properties: {
                                        sheetId: targetSheetObj.properties.sheetId,
                                        gridProperties: { rowCount: neededRowCount }
                                    },
                                    fields: 'gridProperties.rowCount'
                                }
                            }]
                        }
                    });
                }

                await gapi.client.sheets.spreadsheets.values.update({
                    spreadsheetId: targetSpreadsheetId,
                    range: sName + '!A2',
                    valueInputOption: 'USER_ENTERED',
                    resource: { values: values }
                });
            }
            
            try { window.crmBlacklistData = await fetchClientsFromSheet('CRM_Blacklist'); } catch(e) { console.error('CRM_Blacklist fetch error:', e); window.crmBlacklistData = []; }
            window.parent.postMessage({ type: 'syncData', data: window.globalCustomerData, crmContacts: window.crmContactsData || [], blacklist: window.crmBlacklistData || [] }, '*');
            console.log('CRM_Blacklist active pool synced successfully in Google Sheet');
        } catch(e) {
            console.error('Error saving blacklist:', e);
        }
    }

    if (event.data && event.data.type === 'INIT_TOWER_SHEETS') {
        try {
            const targetSpreadsheetId = spreadsheetId || window.spreadsheetId || localStorage.getItem('g_sheet_id');
            if (window.gapi && gapi.client && gapi.client.sheets && targetSpreadsheetId) {
                const meta = await gapi.client.sheets.spreadsheets.get({ spreadsheetId: targetSpreadsheetId });
                const sheetTitles = (meta.result.sheets || []).map(s => s.properties.title);
                
                if (!sheetTitles.includes('CRM_Contacts')) {
                    await gapi.client.sheets.spreadsheets.batchUpdate({
                        spreadsheetId: targetSpreadsheetId,
                        resource: { requests: [{ addSheet: { properties: { title: 'CRM_Contacts' } } }] }
                    });
                    await gapi.client.sheets.spreadsheets.values.update({
                        spreadsheetId: targetSpreadsheetId,
                        range: 'CRM_Contacts!A1:F1',
                        valueInputOption: 'USER_ENTERED',
                        resource: { values: [['등록일시', '고객명', '전화번호', '출처', '태그', '상태']] }
                    });
                }
                
                if (!sheetTitles.includes('CRM_Blacklist')) {
                    await gapi.client.sheets.spreadsheets.batchUpdate({
                        spreadsheetId: targetSpreadsheetId,
                        resource: { requests: [{ addSheet: { properties: { title: 'CRM_Blacklist' } } }] }
                    });
                    await gapi.client.sheets.spreadsheets.values.update({
                        spreadsheetId: targetSpreadsheetId,
                        range: 'CRM_Blacklist!A1:E1',
                        valueInputOption: 'USER_ENTERED',
                        resource: { values: [['차단일시', '고객명', '전화번호', '차단사유', '상태']] }
                    });
                }
            }
        } catch(e) {
            console.warn('INIT_TOWER_SHEETS error:', e);
        }
    }
});

window.addEventListener('message', async function(e) { 
    if(e.data && e.data.type === 'requestSyncData') { 
        if(window.globalCustomerData) { 
            const targetSpreadsheetId = spreadsheetId || window.spreadsheetId || localStorage.getItem('g_sheet_id');
            if (window.gapi && gapi.client && gapi.client.sheets && targetSpreadsheetId) {
                try {
                    const meta = await gapi.client.sheets.spreadsheets.get({ spreadsheetId: targetSpreadsheetId });
                    const sheetTitles = (meta.result.sheets || []).map(s => s.properties.title);
                    
                    if (!sheetTitles.includes('CRM_Contacts')) {
                        await gapi.client.sheets.spreadsheets.batchUpdate({
                            spreadsheetId: targetSpreadsheetId,
                            resource: { requests: [{ addSheet: { properties: { title: 'CRM_Contacts' } } }] }
                        });
                        await gapi.client.sheets.spreadsheets.values.update({
                            spreadsheetId: targetSpreadsheetId,
                            range: 'CRM_Contacts!A1:F1',
                            valueInputOption: 'USER_ENTERED',
                            resource: { values: [['등록일시', '고객명', '전화번호', '출처', '태그', '상태']] }
                        });
                    }
                    
                    if (!sheetTitles.includes('CRM_Blacklist')) {
                        await gapi.client.sheets.spreadsheets.batchUpdate({
                            spreadsheetId: targetSpreadsheetId,
                            resource: { requests: [{ addSheet: { properties: { title: 'CRM_Blacklist' } } }] }
                        });
                        await gapi.client.sheets.spreadsheets.values.update({
                            spreadsheetId: targetSpreadsheetId,
                            range: 'CRM_Blacklist!A1:E1',
                            valueInputOption: 'USER_ENTERED',
                            resource: { values: [['차단일시', '고객명', '전화번호', '차단사유', '상태']] }
                        });
                    }
                } catch(err) {
                    console.warn('Auto-init sheets on syncData error:', err);
                }
            }

            if (!window.isCrmContactsFetched && (!window.crmContactsData || window.crmContactsData.length === 0)) {
                window.isCrmContactsFetched = true;
                try {
                    window.crmContactsData = await fetchClientsFromSheet('CRM_Contacts');
                } catch(err) {
                    window.crmContactsData = [];
                }
            }
            if (!window.isBlacklistFetched && (!window.crmBlacklistData || window.crmBlacklistData.length === 0)) {
                window.isBlacklistFetched = true;
                try {
                    window.crmBlacklistData = await fetchClientsFromSheet('CRM_Blacklist');
                } catch(err) {
                    window.crmBlacklistData = [];
                }
            }
            window.parent.postMessage({ 
                type: 'syncData', 
                data: window.globalCustomerData, 
                crmContacts: window.crmContactsData || [],
                blacklist: window.crmBlacklistData || []
            }, '*'); 
        } 
    }
    
    if(e.data && e.data.type === 'workerAuthFailed' && !isHeadless) {
        if (window.googleLibTimeout) {
            clearTimeout(window.googleLibTimeout);
            window.googleLibTimeout = null;
        }
        if (typeof loadGoogleLibraries === "function" && !window.gapiInited) {
            loadGoogleLibraries();
        }
    }
    
    //  Receive syncData from parent (which came from workerFrame)
    if(e.data && e.data.type === 'syncData' && !isHeadless) {
        console.log(" Received syncData from workerFrame via parent! Skipping direct fetch.");
        globalCustomerData = e.data.data || [];
        window.globalCustomerData = globalCustomerData;
        if (e.data.targetData) globalTargetData = e.data.targetData;
        if (e.data.crmContacts) window.crmContactsData = e.data.crmContacts;
        
        showLoading(false);
        isLoadingCRMData = false;
        
        if (typeof updateAgentHeaderUI === 'function') updateAgentHeaderUI();
        if (typeof initYearFilterOptions === 'function') initYearFilterOptions();
        if (typeof initClientDatalist === 'function') initClientDatalist();
        if (typeof updateQuickFilterCounts === 'function') updateQuickFilterCounts();
        if (typeof renderTable === 'function') renderTable();
        
        if (window.googleLibTimeout) clearTimeout(window.googleLibTimeout);
        setTimeout(() => {
            if (typeof loadGoogleLibraries === "function" && !window.gapiInited) {
                loadGoogleLibraries();
            }
        }, 500);
    }
});









// ---- NEW PHASE 2 FUNCTIONS ----
window.toggleFamilyStatus = function() {
    const idInput = document.getElementById("base-cust-id");
    const currentId = idInput.value;
    
    if (currentId.includes("-")) {
        if(confirm("이 고객을 가족에서 분리하여 독립적인 새 고객번호를 부여하시겠습니까?")) {
            let maxId = 0;
            globalCustomerData.forEach(c => {
                let idVal = c["고객번호"] || c["사업자번호"];
                if(idVal) {
                    let numStr = String(idVal).split('-')[0].replace(/\D/g, '');
                    if(numStr) {
                        let n = parseInt(numStr, 10);
                        if(n > maxId) maxId = n;
                    }
                }
            });
            idInput.value = String(maxId + 1);
            document.getElementById("familyToggleBtn").innerText = "가족으로 묶기 ";
            showCustomAlert("분리 완료", "새로운 독립 고객번호(" + idInput.value + ")가 부여되었습니다. [저장하기]를 누르면 확정됩니다.");
        }
    } else {
        const rootId = prompt("어떤 고객의 가족으로 묶으시겠습니까?\n묶을 대상의 고객번호(예: 105)를 입력해주세요.");
        if(rootId && rootId.trim() !== "") {
            let rootBase = rootId.trim();
            let maxSub = 0;
            globalCustomerData.forEach(c => {
                let idVal = String(c["고객번호"] || c["사업자번호"]);
                if(idVal.startsWith(rootBase + "-")) {
                    let sub = parseInt(idVal.substring(rootBase.length + 1).split('-')[0], 10);
                    if(sub > maxSub) maxSub = sub;
                }
            });
            idInput.value = rootBase + "-" + (maxSub + 1);
            document.getElementById("familyToggleBtn").innerText = "가족에서 분리(독립) ";
            showCustomAlert("가족 편입 완료", "가족 번호(" + idInput.value + ")가 부여되었습니다. [저장하기]를 누르면 확정됩니다.");
        }
    }
};

window.deleteCustomerData = async function() {
    if(!window.isEditMode || !window.editTargetId) return;
    if(!confirm("이 고객 데이터를 완전히 삭제하시겠습니까?\n삭제 후에는 복구할 수 없습니다.")) return;
    
    showLoading(true);
    try {
        const targetIdx = globalCustomerData.findIndex(c => String(c["고객번호"] || c["사업자번호"]) === window.editTargetId);
        if(targetIdx === -1) throw new Error("데이터를 찾을 수 없습니다.");
        
        const rNum = globalCustomerData[targetIdx].rowNumber;
        const sName = globalCustomerData[targetIdx].sheetName || "weraclecrm";
        
        const spreadsheetId = (window.spreadsheetId || localStorage.getItem("g_sheet_id"));
        const headers = (window.sheetActualHeadersMap && window.sheetActualHeadersMap[sName]) ? window.sheetActualHeadersMap[sName] : getCrmHeaders(sName);
        const emptyRow = new Array(headers.length).fill("");
        
        await gapi.client.sheets.spreadsheets.values.update({
            spreadsheetId,
            range: sName + "!A" + rNum,
            valueInputOption: "USER_ENTERED",
            resource: { values: [emptyRow] }
        });
        
        showCustomAlert("삭제 완료", "데이터가 성공적으로 삭제되었습니다.");
        if(typeof closeRegModal === 'function') closeRegModal();
        await loadCRMData();
    } catch(err) {
        console.error("Delete Error", err);
        alert("삭제 실패: " + err.message);
    } finally {
        showLoading(false);
    }
};














































// ==========================================
// ==========================================
// 15. Modern Visual Family Drag & Drop Controller
// ==========================================
// 15. Modern Visual Family Drag & Drop Controller
// ==========================================
// 15. Modern Visual Family Drag & Drop Controller
// ==========================================
(function() {
    let leftFamily = { rootId: null, name: '', head: null, members: [] };
    let newFamily = { rootId: null, name: '새 가족', head: null, members: [] };
    let rightFamily = null;
    let unlinkedList = [];
    let isNewBoxOpen = false;
    let draggedInfo = null;
    let origSnapshot = null;

    function getMaxDbRootId() {
        let maxId = 0;
        (window.globalCustomerData || []).forEach(c => {
            let idVal = c["고객번호"] || c["사업자번호"] || c["ID"];
            if (idVal) {
                let numStr = String(idVal).split('-')[0].replace(/\D/g, '');
                if (numStr) {
                    let n = parseInt(numStr, 10);
                    if (!isNaN(n) && n > maxId) maxId = n;
                }
            }
        });
        return maxId;
    }

    function refreshAllAllocatedIds() {
        let nextAllocId = getMaxDbRootId() + 1;

        // 1. If newFamily has a head (newly formed family)
        if (newFamily.head) {
            newFamily.rootId = String(nextAllocId++);
            newFamily.head.id = newFamily.rootId;
            newFamily.head.relation = '본인';
            if (newFamily.members) {
                newFamily.members.forEach((m, idx) => {
                    m.id = newFamily.rootId + '-' + (idx + 1);
                    if (m.relation === '본인' || !m.relation) m.relation = '가족';
                });
            }
        } else {
            newFamily.rootId = null;
        }

        // 2. Each person in unlinkedList gets strictly sequential nextAllocId (no gaps)
        unlinkedList.forEach(u => {
            u.id = String(nextAllocId++);
            u.relation = '본인';
        });

        // 3. Recalc left and right families (members: -1, -2, -3...)
        recalc(leftFamily);
        if (rightFamily) recalc(rightFamily);
    }

    function makePersonObj(c, relOverride) {
        if (!c) return null;
        const cId = String(c["고객번호"] || c["ID"] || "").trim();
        const name = String(c["고객명"] || c["이름"] || c["대표자명"] || "고객").trim();
        const phone = String(c["폰번호"] || c["대표자폰번호"] || c["휴대폰"] || "-").trim();
        let gender = c["성별"] || (c["주민번호"] && (c["주민번호"].includes('-2') || c["주민번호"].includes('-4')) ? '여' : '남');
        let age = c["나이"] || c["만나이"] || c["상령일나이"] || "";
        if (age && String(age).includes('세')) age = String(age).replace('세', '');

        let rel = relOverride || c["가족사항"] || c["가족_관계"] || "가족";
        if (rel.includes("(")) rel = rel.split("(")[0].trim();
        if (!cId.includes('-') && (!rel || rel === '가족')) rel = "본인";

        return {
            id: cId,
            origId: cId,
            name: name,
            phone: phone,
            gender: gender,
            age: age,
            relation: rel,
            origRel: rel,
            clientObj: c
        };
    }

    function getFamilyBySide(side) {
        if (side === 'left') return leftFamily;
        if (side === 'new') return newFamily;
        if (side === 'right') return rightFamily;
        return null;
    }

    function extractPerson(family, id) {
        if (!family) return null;
        if (family.head && (family.head.id === id || family.head.origId === id)) {
            const h = family.head;
            family.head = null;
            return h;
        }
        if (family.members) {
            const idx = family.members.findIndex(m => m.id === id || m.origId === id);
            if (idx !== -1) {
                return family.members.splice(idx, 1)[0];
            }
        }
        return null;
    }

    function recalc(family) {
        if (!family) return;
        if (family.head) {
            if (family.rootId) {
                family.head.id = family.rootId;
            }
            family.head.relation = '본인';
        }
        if (family.members) {
            family.members.forEach((m, idx) => {
                if (family.rootId) {
                    m.id = family.rootId + '-' + (idx + 1);
                }
                if (m.relation === '본인' || !m.relation) {
                    m.relation = '가족';
                }
            });
        }
    }

    window.openFamilyManageModal = function(rootId, rootName) {
        rootId = String(rootId || '').trim();
        if (!rootId) {
            alert("가족 대표 고객번호를 찾을 수 없습니다.");
            return;
        }
        const baseRootId = rootId.split('-')[0];
        const allClients = window.globalCustomerData || [];
        const escRoot = baseRootId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const famSubRegex = new RegExp('^' + escRoot + '-\\d+(?:-\\d+)*$');

        let rootClient = allClients.find(c => String(c["고객번호"] || c["ID"] || "").trim() === baseRootId);
        let subClients = allClients.filter(c => famSubRegex.test(String(c["고객번호"] || c["ID"] || "").trim()));

        if (!rootClient && subClients.length > 0) {
            rootClient = subClients.shift();
        }

        const effectiveName = rootName || (rootClient ? (rootClient["고객명"] || rootClient["이름"] || baseRootId) : baseRootId);

        leftFamily = {
            rootId: baseRootId,
            name: effectiveName + ' 가족',
            head: rootClient ? makePersonObj(rootClient, '본인') : null,
            members: subClients.map(c => makePersonObj(c))
        };

        newFamily = { rootId: null, name: '새 가족', head: null, members: [] };
        rightFamily = null;
        unlinkedList = [];
        isNewBoxOpen = false;

        origSnapshot = JSON.parse(JSON.stringify({
            left: {
                rootId: leftFamily.rootId,
                name: leftFamily.name,
                head: leftFamily.head,
                members: leftFamily.members
            }
        }));

        const rootInput = document.getElementById('fm-current-root-id');
        if (rootInput) rootInput.value = baseRootId;

        const titleEl = document.getElementById('fmModalTitle');
        if (titleEl) titleEl.innerText = '[' + effectiveName + '] 가족 관리';

        const searchInput = document.getElementById('targetSearchInput');
        if (searchInput) searchInput.value = '';
        const searchDrop = document.getElementById('searchDropdown');
        if (searchDrop) searchDrop.classList.remove('open');

        window.updateLayoutState();
        refreshAllAllocatedIds();
        window.renderAll();

        const modal = document.getElementById('family-manage-modal');
        if (modal) {
            modal.style.display = 'flex';
            modal.style.zIndex = '200005';
            modal.classList.add('active');
        }
    };

    window.closeFamilyManageModal = function() {
        const modal = document.getElementById('family-manage-modal');
        if (modal) {
            modal.style.display = 'none';
            modal.classList.remove('active');
        }
        const searchDrop = document.getElementById('searchDropdown');
        if (searchDrop) searchDrop.classList.remove('open');
    };

    if (!window._fmEscListenerAttached) {
        window._fmEscListenerAttached = true;
        document.addEventListener('keydown', function(e) {
            if (e.key === 'Escape' || e.key === 'Esc') {
                const modal = document.getElementById('family-manage-modal');
                if (modal && (modal.classList.contains('active') || modal.style.display === 'flex')) {
                    window.closeFamilyManageModal();
                }
            }
        });
    }

    window.openNewHouseBox = function() {
        isNewBoxOpen = true;
        window.updateLayoutState();
    };

    window.closeNewHouseBox = function() {
        if (newFamily.head || (newFamily.members && newFamily.members.length > 0)) {
            if (!confirm("새 가족 구성원에 고객이 있습니다. 분리 보관함으로 이동하고 닫으시겠습니까?")) {
                return;
            }
            if (newFamily.head) {
                const h = newFamily.head;
                h.relation = '본인';
                unlinkedList.push(h);
                newFamily.head = null;
            }
            while (newFamily.members && newFamily.members.length > 0) {
                const m = newFamily.members.shift();
                m.relation = '본인';
                unlinkedList.push(m);
            }
        }
        isNewBoxOpen = false;
        window.updateLayoutState();
        refreshAllAllocatedIds();
        window.renderAll();
    };

    window.updateLayoutState = function() {
        const modalCard = document.getElementById('mainModalCard');
        const bodyLayout = document.getElementById('modalBodyLayout');
        const newBox = document.getElementById('newFamilyBox');
        const btnOpen = document.getElementById('btnOpenNewHouse');

        if (!modalCard || !bodyLayout || !newBox || !btnOpen) return;

        if (isNewBoxOpen) {
            modalCard.classList.remove('is-two-col');
            bodyLayout.className = 'modal-body layout-with-new';
            newBox.style.display = 'flex';
            btnOpen.style.display = 'none';
        } else {
            modalCard.classList.add('is-two-col');
            bodyLayout.className = 'modal-body layout-without-new';
            newBox.style.display = 'none';
            btnOpen.style.display = 'flex';
        }
    };

    window.renderAll = function() {
        window.renderLeft();
        window.renderNewBox();
        window.renderRight();
        window.renderUnlinkedPool();
    };

    window.renderLeft = function() {
        const title = document.getElementById('leftTitle');
        const badge = document.getElementById('leftBadge');
        const headSlot = document.getElementById('leftHeadSlot');
        const membersSlot = document.getElementById('leftMembersSlot');
        if (!title || !badge || !headSlot || !membersSlot) return;

        title.innerText = leftFamily.name || '기존 가족';
        const total = (leftFamily.head ? 1 : 0) + (leftFamily.members ? leftFamily.members.length : 0);
        badge.innerText = total + '인';

        if (leftFamily.head) {
            headSlot.innerHTML = window.renderPersonCard(leftFamily.head, 'left', true);
        } else {
            headSlot.innerHTML = '<span class="placeholder-text">대표자를 드래그하여 배치</span>';
        }

        if (leftFamily.members && leftFamily.members.length > 0) {
            membersSlot.innerHTML = leftFamily.members.map(m => window.renderPersonCard(m, 'left', false)).join('');
        } else {
            membersSlot.innerHTML = '<span class="placeholder-text">가족원을 드래그하여 배치</span>';
        }
    };

    window.renderNewBox = function() {
        const badge = document.getElementById('newBadge');
        const headSlot = document.getElementById('newHeadSlot');
        const membersSlot = document.getElementById('newMembersSlot');
        if (!badge || !headSlot || !membersSlot) return;

        const total = (newFamily.head ? 1 : 0) + (newFamily.members ? newFamily.members.length : 0);
        badge.innerText = total > 0 ? (total + '인') : '신규';

        if (newFamily.head) {
            headSlot.innerHTML = window.renderPersonCard(newFamily.head, 'new', true);
        } else {
            headSlot.innerHTML = '<span class="placeholder-text">대표자를 드래그하여 배치</span>';
        }

        if (newFamily.members && newFamily.members.length > 0) {
            membersSlot.innerHTML = newFamily.members.map(m => window.renderPersonCard(m, 'new', false)).join('');
        } else {
            membersSlot.innerHTML = '<span class="placeholder-text">가족원을 드래그하여 배치</span>';
        }
    };

    window.renderRight = function() {
        const title = document.getElementById('rightTitle');
        const badge = document.getElementById('rightBadge');
        const headSlot = document.getElementById('rightHeadSlot');
        const membersSlot = document.getElementById('rightMembersSlot');
        if (!title || !badge || !headSlot || !membersSlot) return;

        if (!rightFamily) {
            title.innerText = '검색 가족';
            badge.innerText = '미선택';
            headSlot.innerHTML = '<span class="placeholder-text">상단에서 고객을 검색하세요</span>';
            membersSlot.innerHTML = '<span class="placeholder-text">검색 시 가족원이 표시됩니다</span>';
            return;
        }

        title.innerText = rightFamily.name || '검색 가족';
        const total = (rightFamily.head ? 1 : 0) + (rightFamily.members ? rightFamily.members.length : 0);
        badge.innerText = total + '인';

        if (rightFamily.head) {
            headSlot.innerHTML = window.renderPersonCard(rightFamily.head, 'right', true);
        } else {
            headSlot.innerHTML = '<span class="placeholder-text">대표 없음</span>';
        }

        if (rightFamily.members && rightFamily.members.length > 0) {
            membersSlot.innerHTML = rightFamily.members.map(m => window.renderPersonCard(m, 'right', false)).join('');
        } else {
            membersSlot.innerHTML = '<span class="placeholder-text">가족원 없음</span>';
        }
    };

    window.renderUnlinkedPool = function() {
        const countBadge = document.getElementById('unlinkCountBadge');
        const track = document.getElementById('unlinkChipsTrack');
        if (!countBadge || !track) return;

        countBadge.innerText = unlinkedList.length;

        if (unlinkedList.length === 0) {
            track.innerHTML = '<span class="unlink-empty-hint">없음 (카드를 여기로 던지거나 [분리]를 누르세요)</span>';
            return;
        }

        track.innerHTML = unlinkedList.map(p => {
            const isFemale = (p.gender === '여');
            const avClass = isFemale ? 'av-pink' : 'av-blue';

            return `
                <div class="unlink-person-chip" draggable="true"
                     ondragstart="window.dragStart(event, '${p.id}', 'unlinked', false)"
                     ondragend="window.dragEnd(event)">
                    <div class="p-av ${avClass}"><i class="fa-solid fa-user"></i></div>
                    <strong class="chip-name">${p.name}</strong>
                    <span class="chip-new-id">ID: ${p.id}</span>
                    <span style="font-size:9px; color:#64748b;">${p.gender || '-'}, ${p.age ? p.age + '세' : '-'}</span>
                    <button type="button" class="btn-chip-rejoin" onclick="window.rejoinToLeft('${p.id}')">◀ 합류</button>
                </div>
            `;
        }).join('');
    };

    window.renderPersonCard = function(p, side, isHead) {
        const isFemale = (p.gender === '여');
        const avClass = isFemale ? 'av-pink' : 'av-blue';

        return `
            <div class="person-item" draggable="true"
                 ondragstart="window.dragStart(event, '${p.id}', '${side}', ${isHead})"
                 ondragend="window.dragEnd(event)">
                <div class="p-left">
                    <div class="p-av ${avClass}"><i class="fa-solid ${isHead ? 'fa-user-tie' : 'fa-user'}"></i></div>
                    <div style="min-width:0;">
                        <div class="p-name-row">
                            <strong>${p.name}</strong>
                            <span class="p-id-tag">${p.id}</span>
                        </div>
                        <div class="p-sub-text">${p.gender || '-'}, ${p.age ? p.age + '세' : '-'}</div>
                    </div>
                </div>
                <div class="p-right">
                    ${!isHead ? `
                        <button type="button" class="rel-btn" onclick="window.cycleRel('${side}', '${p.id}')">${p.relation || '가족'} ▾</button>
                        <button type="button" class="btn-unlink-mini" onclick="window.doUnlink('${side}', '${p.id}')">분리</button>
                    ` : `<span style="font-size:9px; font-weight:800; color:#16a34a; padding:1px 4px;">대표</span>`}
                </div>
            </div>
        `;
    };

    window.onSearchCustomer = function(val) {
        const dd = document.getElementById('searchDropdown');
        if (!dd) return;
        const q = String(val || '').trim().toLowerCase();
        if (!q) {
            dd.classList.remove('open');
            return;
        }

        const cleanQ = q.replace(/\D/g, '');
        const allClients = window.globalCustomerData || [];

        const activeIds = new Set();
        if (leftFamily.head) activeIds.add(String(leftFamily.head.origId).trim());
        (leftFamily.members || []).forEach(m => activeIds.add(String(m.origId).trim()));
        if (newFamily.head) activeIds.add(String(newFamily.head.origId).trim());
        (newFamily.members || []).forEach(m => activeIds.add(String(m.origId).trim()));
        unlinkedList.forEach(u => activeIds.add(String(u.origId).trim()));

        const matches = allClients.filter(c => {
            const cId = String(c["고객번호"] || c["ID"] || "").trim();
            if (activeIds.has(cId)) return false;

            const name = String(c["고객명"] || c["이름"] || c["대표자명"] || "").trim().toLowerCase();
            const phone = String(c["폰번호"] || c["대표자폰번호"] || c["휴대폰"] || "").replace(/\D/g, '');

            return name.includes(q) || cId.includes(q) || (cleanQ.length >= 2 && phone.includes(cleanQ));
        });

        if (matches.length === 0) {
            dd.innerHTML = '<div style="padding:6px; font-size:10.5px; color:#94a3b8; text-align:center;">결과 없음</div>';
            dd.classList.add('open');
            return;
        }

        const grouped = {};
        matches.forEach(c => {
            const cId = String(c["고객번호"] || c["ID"] || "").trim();
            const baseRoot = cId.split('-')[0];
            if (!grouped[baseRoot]) grouped[baseRoot] = [];
            grouped[baseRoot].push(c);
        });

        let html = '';
        Object.keys(grouped).slice(0, 8).forEach(rootId => {
            const rootClient = allClients.find(c => String(c["고객번호"] || c["ID"] || "").trim() === rootId) || grouped[rootId][0];
            const rootName = rootClient["고객명"] || rootClient["이름"] || rootId;
            const count = allClients.filter(c => {
                const id = String(c["고객번호"] || c["ID"] || "").trim();
                return id === rootId || id.startsWith(rootId + '-');
            }).length;

            const firstMatch = grouped[rootId][0];
            const p = makePersonObj(firstMatch);
            const tag = count === 1 ? '1인' : rootName + ' 가족 (' + count + '인)';

            html += `
                <div class="search-dropdown-item" onclick="window.selectSearchFamily('${rootId}')">
                    <div>
                        <strong style="font-size:11px;">${p.name}</strong> (${p.id})
                        <span style="font-size:9.5px; color:#64748b; margin-left:3px;">${p.gender || '-'}, ${p.age ? p.age + '세' : ''}</span>
                    </div>
                    <span style="font-size:9.5px; font-weight:700; color:#7c3aed;">${tag}</span>
                </div>
            `;
        });

        dd.innerHTML = html;
        dd.classList.add('open');
    };

    window.selectSearchFamily = function(rootId) {
        const dd = document.getElementById('searchDropdown');
        if (dd) dd.classList.remove('open');

        const allClients = window.globalCustomerData || [];
        const escRoot = rootId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const famSubRegex = new RegExp('^' + escRoot + '-\d+(?:-\d+)*$');

        let rootClient = allClients.find(c => String(c["고객번호"] || c["ID"] || "").trim() === rootId);
        let subClients = allClients.filter(c => famSubRegex.test(String(c["고객번호"] || c["ID"] || "").trim()));

        if (!rootClient && subClients.length > 0) {
            rootClient = subClients.shift();
        }

        const rootName = rootClient ? (rootClient["고객명"] || rootClient["이름"] || rootId) : rootId;

        rightFamily = {
            rootId: rootId,
            name: rootName + ' 가족',
            head: rootClient ? makePersonObj(rootClient, '본인') : null,
            members: subClients.map(c => makePersonObj(c))
        };

        const input = document.getElementById('targetSearchInput');
        if (input && rootClient) {
            input.value = rootName + ' (' + rootId + ')';
        }

        refreshAllAllocatedIds();
        window.renderRight();
    };

    window.dragStart = function(e, id, fromSide, isHead) {
        draggedInfo = { id, fromSide, isHead };
        if (e.target && e.target.classList) {
            e.target.classList.add('dragging');
        }
        if (e.dataTransfer) {
            e.dataTransfer.setData('text/plain', id);
            e.dataTransfer.effectAllowed = 'move';
        }
    };

    window.dragEnd = function(e) {
        document.querySelectorAll('.dragging').forEach(el => el.classList.remove('dragging'));
        document.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
    };

    window.dragOverHandler = function(e) {
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
        e.currentTarget.classList.add('drag-over');
    };

    window.dragLeaveHandler = function(e) {
        e.currentTarget.classList.remove('drag-over');
    };

    window.doUnlink = function(side, id) {
        const fam = getFamilyBySide(side);
        if (!fam) return;
        const p = extractPerson(fam, id);
        if (!p) return;

        if (!fam.head && fam.members && fam.members.length > 0) {
            fam.head = fam.members.shift();
            fam.head.relation = '본인';
        }

        p.relation = '본인';
        unlinkedList.push(p);

        refreshAllAllocatedIds();
        window.renderAll();
    };

    window.dropToUnlinkPool = function(e) {
        e.preventDefault();
        e.currentTarget.classList.remove('drag-over');
        if (!draggedInfo) return;
        const { id, fromSide } = draggedInfo;
        draggedInfo = null;

        if (fromSide === 'unlinked') return;

        window.doUnlink(fromSide, id);
    };

    window.rejoinToLeft = function(id) {
        const idx = unlinkedList.findIndex(p => p.id === id || p.origId === id);
        if (idx === -1) return;
        const [p] = unlinkedList.splice(idx, 1);

        if (!leftFamily.head) {
            p.relation = '본인';
            leftFamily.head = p;
        } else {
            p.relation = (p.origRel && p.origRel !== '본인') ? p.origRel : '가족';
            leftFamily.members.push(p);
        }

        refreshAllAllocatedIds();
        window.renderAll();
    };

    window.dropHandler = function(e, toSide, slotType) {
        e.preventDefault();
        e.currentTarget.classList.remove('drag-over');
        if (!draggedInfo) return;

        const { id, fromSide } = draggedInfo;
        draggedInfo = null;

        let p = null;
        if (fromSide === 'unlinked') {
            const idx = unlinkedList.findIndex(x => x.id === id || x.origId === id);
            if (idx !== -1) [p] = unlinkedList.splice(idx, 1);
        } else {
            const fromFam = getFamilyBySide(fromSide);
            if (fromFam) {
                p = extractPerson(fromFam, id);
                if (!fromFam.head && fromFam.members && fromFam.members.length > 0) {
                    fromFam.head = fromFam.members.shift();
                    fromFam.head.relation = '본인';
                }
            }
        }

        if (!p) {
            refreshAllAllocatedIds();
            window.renderAll();
            return;
        }

        const toFam = getFamilyBySide(toSide);
        if (!toFam) {
            refreshAllAllocatedIds();
            window.renderAll();
            return;
        }

        if (slotType === 'head') {
            if (toFam.head) {
                const oldHead = toFam.head;
                oldHead.relation = '배우자';
                toFam.members.unshift(oldHead);
            }
            p.relation = '본인';
            toFam.head = p;
        } else {
            p.relation = (p.relation === '본인' || !p.relation) ? '가족' : p.relation;
            toFam.members.push(p);
        }

        refreshAllAllocatedIds();
        window.renderAll();
    };

    window.cycleRel = function(side, id) {
        const fam = getFamilyBySide(side);
        if (!fam) return;
        const target = (fam.head && (fam.head.id === id || fam.head.origId === id)) ? fam.head : (fam.members || []).find(m => m.id === id || m.origId === id);
        if (!target) return;

        const relList = ['배우자', '자녀', '부모', '형제', '가족'];
        const currIdx = relList.indexOf(target.relation);
        const nextRel = relList[(currIdx + 1) % relList.length];
        target.relation = nextRel;

        if (side === 'left') window.renderLeft();
        else if (side === 'new') window.renderNewBox();
        else if (side === 'right') window.renderRight();
    };

    window.resetAll = function() {
        if (!origSnapshot) return;
        if (!confirm("가족 구성을 초기 상태로 되돌리시겠습니까?")) return;

        window.openFamilyManageModal(origSnapshot.left.rootId);
    };

    window.saveAndApply = async function() {
        // Guaranteed strictly compact re-indexing right before save
        refreshAllAllocatedIds();

        const updates = [];
        function checkPerson(p, targetNewId, targetRel) {
            if (!p) return;
            const oldId = String(p.origId || '').trim();
            const newId = String(targetNewId || '').trim();
            const oldRel = String(p.origRel || '').trim();
            const newRel = String(targetRel || '가족').trim();

            if (oldId !== newId || oldRel !== newRel) {
                updates.push({
                    oldId: oldId,
                    newId: newId,
                    newRelation: newRel,
                    name: p.name,
                    clientObj: p.clientObj
                });
            }
        }

        // Left family
        if (leftFamily.head) {
            checkPerson(leftFamily.head, leftFamily.head.id, '본인');
        }
        (leftFamily.members || []).forEach(m => {
            checkPerson(m, m.id, m.relation);
        });

        // New family
        if (newFamily.head) {
            checkPerson(newFamily.head, newFamily.head.id, '본인');
            (newFamily.members || []).forEach(m => {
                checkPerson(m, m.id, m.relation);
            });
        }

        // Unlinked list
        unlinkedList.forEach(u => {
            checkPerson(u, u.id, '본인');
        });

        // Right family
        if (rightFamily && rightFamily.head) {
            checkPerson(rightFamily.head, rightFamily.head.id, '본인');
            (rightFamily.members || []).forEach(m => {
                checkPerson(m, m.id, m.relation);
            });
        }

        if (updates.length === 0) {
            alert("변경된 가족 구성 내용이 없습니다.");
            return;
        }

        const summaryList = updates.map(u => '• ' + u.name + ': ' + u.oldId + ' ➔ ' + u.newId + ' (' + u.newRelation + ')').join('\n');
        if (!confirm('다음 ' + updates.length + '명의 가족 정보 변경사항을 구글 시트 및 CRM에 반영하시겠습니까?\n\n' + summaryList)) {
            return;
        }

        if (typeof updateMultipleCustomerIdsInSheet === 'function') {
            await updateMultipleCustomerIdsInSheet(updates, '가족 구성 변경 완료');
        } else {
            console.warn('updateMultipleCustomerIdsInSheet function not found');
        }

        window.closeFamilyManageModal();

        if (typeof window.renderTable === 'function') {
            window.renderTable();
        }
        if (typeof window.openProfileModal === 'function' && leftFamily.head) {
            const p = document.getElementById('profileModal');
            if (p && (p.classList.contains('show') || p.style.display === 'flex' || p.style.display === 'block')) {
                window.openProfileModal(leftFamily.head.id);
            }
        }
    };

    // Backward compatibility shortcuts
    window.searchCustomerForFamily = function() {
        const input = document.getElementById('targetSearchInput');
        if (input) window.onSearchCustomer(input.value);
    };
    window.linkCustomerToFamily = async function(targetCustId, targetName) {
        window.openFamilyManageModal(targetCustId, targetName);
    };
    window.unlinkFamilyMember = async function(targetCustId, targetName) {
        window.openFamilyManageModal(targetCustId, targetName);
    };

})();

async function updateMultipleCustomerIdsInSheet(updates, successMsg) {
    if (!updates || updates.length === 0) return;
    showLoading(true, "가족 정보 동기화 중...", "구글 시트에 가족 관계를 실시간 반영하고 있습니다.");
    try {
        const spreadsheetId = (window.spreadsheetId || localStorage.getItem("g_sheet_id"));
        let token = null;
        if (!isDemoMode && typeof ensureValidToken === 'function') {
            try {
                token = await ensureValidToken();
            } catch(e) {
                console.warn("Token check warning:", e);
            }
        }

        const canUpdateSheets = !isDemoMode && token && spreadsheetId && typeof gapi !== 'undefined' && gapi.client && gapi.client.sheets;
        const resultIds = [];

        for (const item of updates) {
            const cleanOldId = String(item.oldId).trim();
            let targetClient = item.clientObj;
            if (!targetClient) {
                const targetIdx = (window.globalCustomerData || []).findIndex(c => String(c["고객번호"] || c["사업자번호"] || c["ID"]).trim() === cleanOldId);
                if (targetIdx !== -1) {
                    targetClient = window.globalCustomerData[targetIdx];
                }
            }
            if (!targetClient) {
                console.warn(`고객번호 [${item.oldId}] 데이터를 찾을 수 없어 건너뜁니다.`);
                continue;
            }
            const rNum = targetClient.rowNumber;
            const sName = targetClient.sheetName || "weraclecrm";

            // 1. 구글 시트 반영
            if (canUpdateSheets && rNum) {
                try {
                    // A열(고객번호) 업데이트
                    await gapi.client.sheets.spreadsheets.values.update({
                        spreadsheetId,
                        range: `${sName}!A${rNum}`,
                        valueInputOption: "USER_ENTERED",
                        resource: { values: [[item.newId]] }
                    });

                    // [UID 철통 가드] UID가 누락된 고객인 경우 UID 자동 발급 및 시트 업데이트
                    const toColLetter = (idx) => {
                        let s = '';
                        while (idx >= 0) {
                            s = String.fromCharCode((idx % 26) + 65) + s;
                            idx = Math.floor(idx / 26) - 1;
                        }
                        return s;
                    };
                    if (!targetClient["UID"]) {
                        targetClient["UID"] = "UID_" + new Date().getTime() + "_" + Math.floor(Math.random() * 10000);
                        const allHeaders = (window.sheetActualHeadersMap && window.sheetActualHeadersMap[sName]) ? window.sheetActualHeadersMap[sName] : getCrmHeaders(sName);
                        const uidColIdx = allHeaders.indexOf("UID");
                        if (uidColIdx !== -1) {
                            const colLetter = toColLetter(uidColIdx);
                            await gapi.client.sheets.spreadsheets.values.update({
                                spreadsheetId,
                                range: `${sName}!${colLetter}${rNum}`,
                                valueInputOption: "USER_ENTERED",
                                resource: { values: [[targetClient["UID"]]] }
                            });
                        }
                    }

                    // 가족관계 업데이트
                    if (item.newRelation) {
                        const headers = (window.sheetActualHeadersMap && window.sheetActualHeadersMap[sName]) ? window.sheetActualHeadersMap[sName] : getCrmHeaders(sName);
                        const famColIdx = headers.indexOf("가족사항");
                        if (famColIdx !== -1) {
                            const colLetter = toColLetter(famColIdx);
                            await gapi.client.sheets.spreadsheets.values.update({
                                spreadsheetId,
                                range: `${sName}!${colLetter}${rNum}`,
                                valueInputOption: "USER_ENTERED",
                                resource: { values: [[item.newRelation]] }
                            });
                        }
                    }
                } catch (sheetErr) {
                    console.warn(`Google Sheet direct update notice for [${item.oldId} -> ${item.newId}]:`, sheetErr);
                }
            }

            // 2. 메모리 즉시 동기화
            targetClient["고객번호"] = item.newId;
            if (targetClient["ID"]) targetClient["ID"] = item.newId;
            if (item.newRelation) targetClient["가족사항"] = item.newRelation;

            if (Array.isArray(targetClient["보험가입리스트"])) {
                targetClient["보험가입리스트"].forEach(ins => {
                    ins["고객번호"] = item.newId;
                });
            }

            resultIds.push(`${targetClient["고객명"] || item.oldId} ➔ ${item.newId}`);
        }

        // 로컬스토리지 저장
        try {
            localStorage.setItem("demo_crm_data", JSON.stringify(window.globalCustomerData));
        } catch(e) {}

        // 3. 보험 시트 백업 동기화가 활성화된 경우 실행
        if (typeof window.forceSyncInsuranceSheet === 'function') {
            try {
                await window.forceSyncInsuranceSheet();
            } catch(e) {}
        }
        
        showCustomAlert("업데이트 완료", `${successMsg}<br><span style="font-size:12px; color:#475569; display:inline-block; margin-top:6px;">${resultIds.join('<br>')}</span>`);
        
        const fmModal = document.getElementById('family-manage-modal');
        if (fmModal) fmModal.style.display = 'none';
        
        const p2 = document.getElementById('profileModal');
        if (p2) { 
            p2.classList.remove('show'); 
            p2.classList.remove('active'); 
            p2.style.display = 'none'; 
        }

        // 전체 화면 뷰 즉시 갱신
        if (typeof renderTable === 'function') renderTable();
        if (typeof updateQuickFilterCounts === 'function') updateQuickFilterCounts();
        if (typeof updateAgentHeaderUI === 'function') updateAgentHeaderUI();

    } catch(err) {
        console.error("ID Update Error", err);
        alert("가족 정보 저장 중 오류 발생: " + err.message);
    } finally {
        showLoading(false);
    }
}

async function updateCustomerIdInSheet(oldId, newId, successMsg, newRelation = "") {
    return await updateMultipleCustomerIdsInSheet([{ oldId, newId, newRelation }], successMsg);
}



window.deleteCustomerFromProfile = async function(custId, custName) {
    if(!confirm(`정말 [${custName}] 고객을 완전히 삭제하시겠습니까?\n이 작업은 되돌릴 수 없으며 보험 데이터도 함께 삭제됩니다.`)) return;
    
    showLoading(true);
    try {
        const targetIdx = globalCustomerData.findIndex(c => String(c["고객번호"] || c["사업자번호"] || c["ID"]) === String(custId));
        if(targetIdx === -1) throw new Error("데이터를 찾을 수 없습니다.");
        
        const rNum = globalCustomerData[targetIdx].rowNumber;
        const sName = globalCustomerData[targetIdx].sheetName || "weraclecrm";
        const spreadsheetId = (window.spreadsheetId || localStorage.getItem("g_sheet_id"));
        const headers = (window.sheetActualHeadersMap && window.sheetActualHeadersMap[sName]) ? window.sheetActualHeadersMap[sName] : getCrmHeaders(sName);
        const emptyRow = new Array(headers.length).fill("");
        
        // 1. Delete from weraclecrm
        await gapi.client.sheets.spreadsheets.values.update({
            spreadsheetId,
            range: sName + "!A" + rNum,
            valueInputOption: "USER_ENTERED",
            resource: { values: [emptyRow] }
        });

        // 2. Clear global customer data locally so the next sync removes their insurance
        globalCustomerData.splice(targetIdx, 1);

        // 3. Trigger a save to force 보험관리 sheet to rebuild without this customer
        if (typeof window.forceSyncInsuranceSheet === 'function') {
            await window.forceSyncInsuranceSheet();
        }
        
        showCustomAlert("삭제 완료", `[${custName}] 고객의 데이터가 삭제되었습니다.`);
        const p1 = document.getElementById('profileModal');
        if (p1) { p1.classList.remove('show'); p1.classList.remove('active'); p1.style.display = 'none'; }
        await loadCRMData();
        
    } catch(err) {
        console.error("Delete Error", err);
        alert("삭제 실패: " + err.message);
    } finally {
        showLoading(false);
    }
};

window.forceSyncInsuranceSheet = async function() {
    // Re-generate the 보험관리 sheet to remove the deleted customer's records safely using standard 29 headers
    const spreadsheetId = (window.spreadsheetId || localStorage.getItem("g_sheet_id"));
    const insSheetName = "보험관리";
    const insHeaders = getInsuranceHeaders();
    
    const allInsRows = [];
    globalCustomerData.forEach(c => {
        let rawIns = c["보험가입내역"] || c["가입내역"] || c["insurance"] || "";
        let insList = [];
        try {
            if (typeof rawIns === "string" && rawIns.trim().startsWith("[")) {
                insList = JSON.parse(rawIns);
            } else if (Array.isArray(rawIns)) {
                insList = rawIns;
            }
        } catch(e) { }
        
        if (Array.isArray(insList) && insList.length > 0) {
            let custIdStr = String(c["고객번호"] || c["사업자번호"] || "");
            let custNameStr = c["고객명"] || c["대표자명"] || "";
            let custJuminStr = c["주민번호"] || c["주민등록번호"] || "";
            let custUidStr = c["UID"] || "";

            let formattedInsRows = insList.map(ins => {
                let isAuto = (ins.isAuto === true || ins.isAuto === "true" || ins.isCar === true || ins['보험종류'] === '자동차보험' || ins['보험분류'] === '자동차');
                return insHeaders.map(h => {
                    if (h === "고객번호") return custIdStr;
                    if (h === "고객명") return custNameStr;
                    if (h === "주민번호") return custJuminStr;
                    if (h === "UID") {
                        let curUid = ins["UID"] || "";
                        if (!curUid || curUid.startsWith("UID_1") || !curUid.includes(custUidStr)) {
                            curUid = `${custUidStr}_${custUidStr}`;
                            ins["UID"] = curUid;
                        }
                        return curUid;
                    }
                    let val = "";
                    if (h === "계약자") val = ins["계약자"] || ins["차_계약자"] || custNameStr;
                    else if (h === "피보험자") val = ins["피보험자"] || ins["차_피보험자"] || custNameStr;
                    else if (h === "보험종류") val = ins["보험종류"] || (isAuto ? "자동차보험" : "장기보험");
                    else if (h === "보험분류") val = ins["보험분류"] || "";
                    else if (h === "보험사명") val = ins["보험사명"] || ins["차_보험사명"] || ins["company"] || "";
                    else if (h === "상품명") val = ins["상품명"] || ins["차_상품명"] || (isAuto ? "자동차보험" : "");
                    else if (h === "가입내역") val = ins["가입내역"] || ins["특이사항"] || "";
                    else if (h === "차종") val = ins["차종"] || "";
                    else if (h === "차량번호") val = ins["차량번호"] || ins["차_차량번호"] || "";
                    else if (h === "차량용도") val = ins["차량용도"] || ins["차_차량용도"] || "";
                    else if (h === "운전자특약") val = ins["운전자특약"] || "";
                    else if (h === "연령특약") val = ins["연령특약"] || "";
                    else if (h === "다이렉트여부") val = ins["다이렉트여부"] || "";
                    else if (h === "체결일") val = ins["체결일"] || ins["책임개시일"] || "";
                    else if (h === "만기일") val = ins["만기일"] || ins["만기일자"] || "";
                    else if (h === "갱신일") val = ins["갱신일"] || ins["갱신일자"] || "";
                    else if (h === "보험료") val = ins["보험료"] || ins["총보험료"] || ins["차_보험료"] || ins["premium"] || "";
                    else if (h === "결제일") val = ins["결제일"] || ins["차_결제일"] || "";
                    else if (h === "납입기간") val = ins["납입기간"] || "";
                    else if (h === "결제방식") val = ins["결제방식"] || ins["차_결제방식"] || "";
                    else if (h === "카드번호") val = ins["카드번호"] || ins["차_카드번호"] || "";
                    else if (h === "유효기간") val = ins["유효기간"] || ins["차_유효기간"] || "";
                    else if (h === "은행명") val = ins["은행명"] || ins["차_은행명"] || "";
                    else if (h === "계좌번호") val = ins["계좌번호"] || ins["차_계좌번호"] || "";
                    else if (h === "알릴의무사항") val = ins["알릴의무사항"] || "";
                    else val = ins[h] !== undefined ? ins[h] : "";
                    return typeof val === 'object' ? JSON.stringify(val) : val;
                });
            });
            allInsRows.push(...formattedInsRows);
        }
    });
    
    await gapi.client.sheets.spreadsheets.values.clear({ spreadsheetId, range: insSheetName + "!A2:AC" });
    if (allInsRows.length > 0) {
        await gapi.client.sheets.spreadsheets.values.update({
            spreadsheetId,
            range: insSheetName + "!A2",
            valueInputOption: "USER_ENTERED",
            resource: { values: allInsRows }
        });
    }
};

// [ANTIGRAVITY FIX] 전역 모달 오버레이 클릭 차단 (배경 클릭 시 꺼짐 및 먹통 방지)
document.addEventListener('click', function(e) {
    if (e.target && e.target.classList && (e.target.classList.contains('modal-overlay') || e.target.classList.contains('vlab-modal-overlay'))) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
    }
}, true);




