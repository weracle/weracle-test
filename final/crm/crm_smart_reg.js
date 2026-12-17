/**
 * crm_smart_reg.js
 * 위라클 CRM - 스마트 간편 등록 전담 모듈 (독립 분리)
 * 기능:
 * 1. 전화번호 010-XXXX-XXXX 표준 자동 포맷팅 (Item 13)
 * 2. 주민번호 및 전화번호 중복 고객 자동 감지 및 확인 팝업 (Item 12)
 * 3. 스마트 간편 등록 처리 (submitSmartReg 오버라이드)
 */

// 전화번호 포맷팅 함수 (어떤 방식으로 입력하든 010-0000-0000 규격으로 통일, 0 누락 10XXXXXXXX 및 8자리 자동 보정)
window.formatPhone = function(input) {
    if (!input) return "";
    if (input === '폰없음') return '폰없음';
    let clean = String(input).replace(/\D/g, "");
    
    // 엑셀/구글시트에서 앞자리 0이 누락되어 10으로 시작하는 10자리인 경우 010으로 복원
    if (clean.length === 10 && clean.startsWith('10')) {
        clean = '0' + clean;
    } else if (clean.length === 8) {
        clean = '010' + clean;
    }
    
    if (clean.length === 11) {
        return clean.replace(/(\d{3})(\d{4})(\d{4})/, '$1-$2-$3');
    } else if (clean.length === 10) {
        if (clean.startsWith('02')) {
            return clean.replace(/(\d{2})(\d{4})(\d{4})/, '$1-$2-$3');
        } else {
            return clean.replace(/(\d{3})(\d{3})(\d{4})/, '$1-$2-$3');
        }
    } else if (clean.length === 9 && clean.startsWith('02')) {
        return clean.replace(/(\d{2})(\d{3})(\d{4})/, '$1-$2-$3');
    } else if (clean.length > 11) {
        // 11자리 초과시 앞 11자리 기준 포맷
        clean = clean.substring(0, 11);
        return clean.replace(/(\d{3})(\d{4})(\d{4})/, '$1-$2-$3');
    }
    return String(input).trim();
};
window.formatPhoneNumber = window.formatPhone;

// 주민번호 포맷팅 함수 (XXXXXX-XXXXXXX 규격 통일)
window.formatJumin = function(input, mask = false) {
    if (!input) return "";
    let clean = String(input).replace(/\D/g, "");
    if (clean.length === 13) {
        if (mask) return clean.replace(/(\d{6})(\d{1})(\d{6})/, '$1-$2******');
        return clean.replace(/(\d{6})(\d{7})/, '$1-$2');
    }
    if (clean.length === 7) {
        return clean.substring(0, 6) + '-' + clean.substring(6, 7);
    }
    return String(input).trim();
};

// 중복 고객 감지 함수 (주민번호 13자리 완전일치 또는 010 정규화 전화번호 9자리+)
window.findDuplicateCustomer = function(phone, jumin, excludeId) {
    if (!window.globalCustomerData || window.globalCustomerData.length === 0) return null;

    const normPhoneFn = (typeof window.normalizePhoneDigits === 'function')
        ? window.normalizePhoneDigits
        : function(v) {
            if (!v || String(v).trim() === '폰없음') return '';
            let d = String(v).replace(/\D/g, '');
            if (d.length === 10 && d.startsWith('10')) d = '0' + d;
            else if (d.length === 8) d = '010' + d;
            return d;
        };

    const cleanPhone = normPhoneFn(phone);
    const cleanJumin = String(jumin || '').replace(/\D/g, '');
    const skipId = excludeId !== undefined && excludeId !== null ? String(excludeId).trim() : '';

    const hasValidPhone = cleanPhone.length >= 9;
    const hasValidJumin = cleanJumin.length === 13;

    if (!hasValidPhone && !hasValidJumin) return null;

    return window.globalCustomerData.find(c => {
        if (skipId) {
            const cId = String(c['고객번호'] || c['사업자번호'] || c['ID'] || '').trim();
            if (cId === skipId) return false;
        }
        const cPhone = normPhoneFn(c['폰번호'] || c['연락처'] || c['대표자폰번호'] || c['대표자 연락처'] || c['대표자핸드폰'] || '');
        const cJumin = String(c['주민번호'] || '').replace(/\D/g, '');

        if (hasValidPhone && cPhone && cPhone === cleanPhone) return true;
        if (hasValidJumin && cJumin.length === 13 && cJumin === cleanJumin) return true;
        return false;
    }) || null;
};

// 실시간 전화번호 입력 포맷 이벤트 바인딩
document.addEventListener('DOMContentLoaded', function() {
    initPhoneFormatters();
});

function initPhoneFormatters() {
    const phoneInputs = ['smartRegPhone', 'client_phone', 'modal_phone'];
    phoneInputs.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('input', function(e) {
                // 숫자만 추출 후 임시 포맷
                let num = e.target.value.replace(/\D/g, '');
                if (num.length >= 11) {
                    e.target.value = window.formatPhoneNumber(num);
                }
            });
            el.addEventListener('blur', function(e) {
                e.target.value = window.formatPhoneNumber(e.target.value);
            });
        }
    });
}

// 스마트 등록 처리 오버라이드
window.submitSmartReg = async function() {
    if (window._isSubmittingSmartReg) return;
    const notifyModal = (title, msg) => {
        if (typeof showCustomAlert === 'function') showCustomAlert(title, msg);
        else alert(msg);
    };

    const nameEl = document.getElementById('smartRegName');
    const name = nameEl ? nameEl.value.trim() : '';
    if (!name) {
        notifyModal("입력 누락", "고객명을 입력해주세요.");
        if (nameEl) nameEl.focus();
        return;
    }
    
    let jumin = document.getElementById('smartRegJumin') ? document.getElementById('smartRegJumin').value.trim() : '';
    let phoneRaw = document.getElementById('smartRegPhone') ? document.getElementById('smartRegPhone').value.trim() : '';
    const addr = document.getElementById('smartRegAddr') ? document.getElementById('smartRegAddr').value.trim() : '';
    const job = document.getElementById('smartRegJob') ? document.getElementById('smartRegJob').value.trim() : '';
    const memo = document.getElementById('smartRegMemo') ? document.getElementById('smartRegMemo').value.trim() : '';
    
    // 전화번호 010-XXXX-XXXX 통일 포맷 적용 (0 누락 10XXXXXXXX 및 8자리 자동 보정)
    const phone = window.formatPhone(phoneRaw);
    if (document.getElementById('smartRegPhone')) {
        document.getElementById('smartRegPhone').value = phone;
    }
    
    // 주민번호 하이픈 정규화 (XXXXXX-XXXXXXX)
    jumin = window.formatJumin(jumin);
    if (document.getElementById('smartRegJumin')) {
        document.getElementById('smartRegJumin').value = jumin;
    }
    const cleanJumin = jumin.replace(/\D/g, "");
    
    // Hydrate globalCustomerData from parent/top if embed modal opened before syncData
    if (!Array.isArray(window.globalCustomerData) || window.globalCustomerData.length === 0) {
        try {
            const srcList = (window.top && window.top !== window && Array.isArray(window.top.globalCustomerData) && window.top.globalCustomerData.length > 0)
                ? window.top.globalCustomerData
                : ((window.parent && window.parent !== window && Array.isArray(window.parent.globalCustomerData) && window.parent.globalCustomerData.length > 0)
                    ? window.parent.globalCustomerData : null);
            if (srcList) {
                if (typeof globalCustomerData !== 'undefined') globalCustomerData = [...srcList];
                window.globalCustomerData = (typeof globalCustomerData !== 'undefined') ? globalCustomerData : [...srcList];
            }
        } catch (_) {}
    }

    // 중복 고객 감지 검사 (Item 12)
    const duplicate = window.findDuplicateCustomer(phone, cleanJumin);
    if (duplicate) {
        const exName = duplicate['고객명'] || duplicate['대표자명'] || '기존고객';
        const exPhone = duplicate['폰번호'] || duplicate['연락처'] || '-';
        const exId = duplicate['고객번호'] || duplicate['ID'] || '';
        const exStatus = duplicate['상태'] || duplicate['고객상태'] || '-';
        
        const confirmMsg = `이미 등록된 고객입니다.\n\n` +
            `• 기존 고객명: ${exName}\n` +
            `• 기존 연락처: ${exPhone}\n` +
            `• 고객 상태: ${exStatus} (고객번호: ${exId}번)\n\n` +
            `중복 등록을 방지하기 위해 등록이 차단되었습니다.`;
            
        notifyModal("중복 등록 차단", confirmMsg);
        console.log("[스마트 간편 등록] 중복 감지로 등록 차단됨");
        return;
    }
    
    // 신규 고객 ID 배정
    let newId = document.getElementById('smartRegId') ? document.getElementById('smartRegId').value.trim() : "";
    if (!newId) {
        let maxId = 0;
        if (typeof globalCustomerData !== 'undefined' && globalCustomerData.length > 0) {
            globalCustomerData.forEach(c => {
                const num = parseInt(String(c['고객번호'] || c['ID'] || '').split('-')[0], 10);
                if (!isNaN(num) && num > maxId) maxId = num;
            });
        }
        newId = maxId > 0 ? (maxId + 1).toString() : "1";
    }
    
    const _inDemo = (typeof isDemoMode !== 'undefined' && isDemoMode);
    let spreadsheetId = null;
    const sName = "weraclecrm"; // 일반고객 시트 고정

    // 구글 토큰 및 API 연동 사전 확인 (데모 모드 제외)
    if (!_inDemo) {
        if (typeof ensureValidToken === 'function') {
            const validTok = await ensureValidToken();
            if (!validTok) return;
        }
        if (typeof gapi === 'undefined' || !gapi.client || !gapi.client.sheets) {
            notifyModal("연동 오류", "구글 시트 연동이 준비되지 않았습니다.\n우측 상단의 [연동하기] 상태를 확인해주세요.");
            return;
        }
        spreadsheetId = (typeof window.resolveActiveSpreadsheetId === 'function')
            ? window.resolveActiveSpreadsheetId()
            : (window.spreadsheetId || localStorage.getItem('g_sheet_id'));
        if (!spreadsheetId) {
            notifyModal("연동 오류", "연동된 구글 시트 ID가 없습니다.\n우측 상단의 [연동하기]를 눌러 연동해 주세요.");
            return;
        }
        if ((!window.sheetActualHeadersMap || !window.sheetActualHeadersMap[sName]) && typeof initSheetMetadata === 'function') {
            try { await initSheetMetadata(spreadsheetId); } catch (_) {}
        }
    }
    window._isSubmittingSmartReg = true;
    const submitBtnEl = document.querySelector('#smartRegModal button[onclick*="submitSmartReg"]');
    const origBtnHtml = submitBtnEl ? submitBtnEl.innerHTML : null;
    if (submitBtnEl) {
        submitBtnEl.disabled = true;
        submitBtnEl.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> 저장 중...';
    }
    
    try {
        const headers = (window.sheetActualHeadersMap && window.sheetActualHeadersMap[sName])
            ? window.sheetActualHeadersMap[sName]
            : ((typeof getCrmHeaders === 'function') ? getCrmHeaders(sName) : (window.getCrmHeaders ? window.getCrmHeaders(sName) : []));
        const rowArr = new Array(headers.length).fill("");
        
        const today = new Date();
        const yyyy = today.getFullYear();
        const mm = String(today.getMonth() + 1).padStart(2, '0');
        const dd = String(today.getDate()).padStart(2, '0');
        const todayStr = yyyy + "-" + mm + "-" + dd;
        
        let calculatedAge = '', calculatedGender = '', calculatedSang = '', calculatedBirth = '';
        if (cleanJumin && cleanJumin.length >= 6) {
            const jd = (typeof calculateJuminData === 'function') ? calculateJuminData(cleanJumin) : (window.calculateJuminData ? window.calculateJuminData(cleanJumin) : null);
            if (jd) {
                calculatedAge = jd.age || '';
                calculatedGender = jd.gender || '';
                calculatedBirth = jd.birth || '';
                calculatedSang = jd.sang || '';
            }
        }
        
        const newUid = "UID_" + new Date().getTime() + "_" + Math.floor(Math.random() * 1000);
        
        headers.forEach((h, i) => {
            const head = String(h).trim();
            if (head === "고객번호" || head === "ID") rowArr[i] = newId;
            else if (head === "고객명" || head === "대표자명") rowArr[i] = name;
            else if (head === "주민번호" || head === "사업자번호") rowArr[i] = jumin;
            else if (head === "폰번호" || head === "대표자폰번호" || head === "연락처") rowArr[i] = phone;
            else if (head === "주소" || head === "대표주소") rowArr[i] = addr;
            else if (head === "직업" || head === "대표업태") rowArr[i] = job;
            else if (head === "상세업무" || head === "상세직무") rowArr[i] = "";
            else if (head === "운전여부") rowArr[i] = "비운전";
            else if (head === "차량용도") rowArr[i] = "-";
            else if (head === "반려동물") rowArr[i] = "";
            else if (head === "동물이름") rowArr[i] = "";
            else if (head === "가족사항") rowArr[i] = "";
            else if (head === "코드") rowArr[i] = "";
            else if (head === "터치인사이트") rowArr[i] = "";
            else if (head === "특이사항" || head === "메모") rowArr[i] = memo;
            else if (head === "가입내역") rowArr[i] = "";
            else if (head === "상태") rowArr[i] = "기본가망";
            else if (head === "나이") rowArr[i] = calculatedAge;
            else if (head === "성별") rowArr[i] = calculatedGender;
            else if (head === "생일") rowArr[i] = calculatedBirth;
            else if (head === "상령일") rowArr[i] = calculatedSang;
            else if (head === "등록일") rowArr[i] = todayStr;
            else if (head === "사업여부") rowArr[i] = "N";
            else if (head === "담당자") {
                const savedAgent = localStorage.getItem("googleUserName");
                if (savedAgent) rowArr[i] = savedAgent;
            }
            else if (head === "UID") rowArr[i] = newUid;
        });
        
        let actualAppendedRow = null;
        if (!_inDemo) {
            const endCol = (typeof getCrmEndCol === 'function') ? getCrmEndCol(sName) : (window.getCrmEndCol ? window.getCrmEndCol(sName) : 'AZ');
            const rangeStr = sName + "!A1:" + endCol + "1";
            const safeRowArr = (typeof window.sanitizeSheetCell === 'function') ? rowArr.map(window.sanitizeSheetCell) : rowArr;
            const appendResp = await gapi.client.sheets.spreadsheets.values.append({
                spreadsheetId: spreadsheetId,
                range: rangeStr,
                valueInputOption: 'RAW',
                insertDataOption: 'INSERT_ROWS',
                resource: { values: [safeRowArr] }
            });
            try {
                const uRange = appendResp && appendResp.result && appendResp.result.updates && appendResp.result.updates.updatedRange;
                const mRow = uRange ? String(uRange).match(/![A-Z]+(\d+)/i) : null;
                if (mRow) actualAppendedRow = parseInt(mRow[1], 10);
            } catch(e) {}
        }
        
        if (typeof window.closeSmartRegModal === 'function') window.closeSmartRegModal();
        notifyModal("등록 완료", `고객 [${name}]님이 성공적으로 등록되었습니다.\n(연락처: ${phone || '없음'})`);
        
        // Optimistic UI Update: 대시보드 및 테이블 즉시 반영
        if (typeof globalCustomerData !== 'undefined') {
            const newObj = {};
            headers.forEach((h, i) => { newObj[String(h).trim()] = rowArr[i]; });
            const sameSheetRows = globalCustomerData.filter(c => (c.sheetName || 'weraclecrm') === sName).map(c => c.rowNumber || 0);
            newObj.rowNumber = actualAppendedRow || (sameSheetRows.length > 0 ? Math.max(...sameSheetRows) + 1 : 2);
            newObj.sheetName = "weraclecrm";
            globalCustomerData.push(newObj);
            if (window._masterCustomerData && window._masterCustomerData !== globalCustomerData) {
                window._masterCustomerData.push(newObj);
            }
            
            try { localStorage.setItem(_inDemo ? 'demo_crm_data' : 'weracle_crm_customers_cache', JSON.stringify(globalCustomerData)); } catch (_) {}
            if (typeof updateQuickFilterCounts === 'function') updateQuickFilterCounts();
            if (typeof renderTable === 'function') renderTable();
            if (window.parent && window.parent !== window) {
                window.parent.postMessage({ type: 'syncData', data: globalCustomerData, crmContacts: window.crmContactsData || [] }, '*');
            }
        }
    } catch (e) {
        console.error("Smart reg error:", e);
        let msg = e.message;
        if (!msg && e.result && e.result.error) msg = e.result.error.message;
        
        if (typeof window.isGoogleScopeError === 'function' && window.isGoogleScopeError(e)) {
            if (typeof invalidateCurrentToken === 'function') invalidateCurrentToken();
            if (typeof window.showWeracleGoogleScopeModal === 'function') window.showWeracleGoogleScopeModal({ reason: 'api_403' });
        } else if (msg === "Failed to fetch" || (typeof msg === 'string' && msg.includes("A network error occurred")) || e.status === 401) {
            if (typeof window.notifyGoogleExpiredOnce === 'function') {
                window.notifyGoogleExpiredOnce("구글 계정 연동 세션이 만료되었습니다.\n안전한 데이터 저장을 위해 화면 우측 상단의 [연동하기] 버튼을 눌러 다시 연동해 주세요.");
            } else {
                notifyModal("연동 만료", "구글 계정 연동 세션이 만료되었습니다.\n우측 상단의 [연동하기] 버튼을 눌러 다시 연동해 주세요.");
            }
        } else {
            notifyModal("등록 실패", "등록 중 오류가 발생했습니다.\n" + (msg || "알 수 없는 오류"));
        }
    } finally {
        window._isSubmittingSmartReg = false;
        if (submitBtnEl) {
            submitBtnEl.disabled = false;
            if (origBtnHtml !== null) submitBtnEl.innerHTML = origBtnHtml;
        }
    }
};

console.log("[CRM Modular] crm_smart_reg.js 로드 완료 (중복 감지 & 전화번호 표준화)");
