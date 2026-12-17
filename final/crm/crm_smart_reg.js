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

// 통합 전화번호 정규화 (010 앞자리 0 누락 / 82 국가코드 / 8자리 보정, '폰없음' 제외)
window.normalizePhoneForDupCheck = function(v) {
    if (!v || String(v).trim() === '폰없음') return '';
    let d = String(v).replace(/\D/g, '');
    if (d.startsWith('82') && d.length >= 11) d = '0' + d.substring(2);
    if (d.length === 10 && d.startsWith('10')) d = '0' + d;
    else if (d.length === 8) d = '010' + d;
    return d.length >= 9 ? d : '';
};

// 통합 전화번호 기준 중복 조회 (CRM 계약/가망/법인 고객 + 일반 고객관리 CRM_Contacts 전체 통합 검사)
window.findDuplicateByPhoneAll = function(phone, excludeId, options) {
    const cleanPhone = window.normalizePhoneForDupCheck(phone);
    if (!cleanPhone) return null;

    const opts = options || {};
    const skipId = (excludeId !== undefined && excludeId !== null) ? String(excludeId).trim() : '';

    // 1) CRM 고객 풀 (weraclecrm + corporatecrm)
    let crmList = Array.isArray(window.globalCustomerData) && window.globalCustomerData.length > 0
        ? window.globalCustomerData
        : [];
    if (crmList.length === 0) {
        try {
            if (window.top && window.top !== window && Array.isArray(window.top.globalCustomerData) && window.top.globalCustomerData.length > 0) crmList = window.top.globalCustomerData;
            else if (window.parent && window.parent !== window && Array.isArray(window.parent.globalCustomerData) && window.parent.globalCustomerData.length > 0) crmList = window.parent.globalCustomerData;
        } catch (_) {}
    }

    const crmHit = crmList.find(c => {
        if (!c) return false;
        if (skipId) {
            const cId = String(c['고객번호'] || '').trim();
            const cBiz = String(c['사업자번호'] || '').trim();
            const cUid = String(c['UID'] || '').trim();
            if (cId === skipId || cBiz === skipId || cUid === skipId) return false;
        }
        const cp = window.normalizePhoneForDupCheck(c['폰번호'] || c['연락처'] || c['대표자폰번호'] || c['대표자 연락처'] || c['대표자핸드폰'] || '');
        return cp && cp === cleanPhone;
    });

    if (crmHit) {
        return {
            source: '계약/CRM 고객',
            name: crmHit['고객명'] || crmHit['상호명'] || crmHit['대표자명'] || '기존고객',
            phone: window.formatPhone(crmHit['폰번호'] || crmHit['연락처'] || crmHit['대표자폰번호'] || phone),
            id: crmHit['고객번호'] || crmHit['사업자번호'] || crmHit['ID'] || '',
            status: crmHit['상태'] || crmHit['고객상태'] || '',
            raw: crmHit
        };
    }

    // 2) 일반 고객관리 풀 (CRM_Contacts) — 단, 일반고객관리에서 [계약등록] 버튼으로 prefill된 본인 번호 전환 시에는 중복 팝업 생략
    if (opts.skipContactsIfPrefill) {
        try {
            const sp = new URLSearchParams(window.location.search);
            const pfPhone = window.normalizePhoneForDupCheck(sp.get('prefillPhone') || sp.get('openPhone') || '');
            if (pfPhone && pfPhone === cleanPhone) return null;
        } catch (_) {}
    }

    let contactsList = [];
    try {
        if (window.top && window.top !== window && Array.isArray(window.top.crmContactsData) && window.top.crmContactsData.length > 0) contactsList = window.top.crmContactsData;
        else if (window.parent && window.parent !== window && Array.isArray(window.parent.crmContactsData) && window.parent.crmContactsData.length > 0) contactsList = window.parent.crmContactsData;
        else if (Array.isArray(window.crmContactsData) && window.crmContactsData.length > 0) contactsList = window.crmContactsData;
        else {
            const ls = JSON.parse(localStorage.getItem('weracle_unreg_contacts') || '[]');
            if (Array.isArray(ls)) contactsList = ls;
        }
    } catch (_) {}

    const conHit = contactsList.find(c => {
        if (!c) return false;
        const cp = window.normalizePhoneForDupCheck(c.phone || c['전화번호'] || c['폰번호'] || c['휴대폰'] || c['연락처'] || '');
        return cp && cp === cleanPhone;
    });

    if (conHit) {
        return {
            source: '일반 고객',
            name: conHit.name || conHit['고객명'] || conHit['성함'] || '기존고객',
            phone: window.formatPhone(conHit.phone || conHit['전화번호'] || phone),
            id: '',
            status: conHit.status || conHit['상태'] || '일반고객',
            raw: conHit
        };
    }

    return null;
};

// 통일된 전화번호 중복 확인 팝업 ([예] / [아니오] 선택)
window.showPhoneDuplicateConfirm = function(dupInfoOrList) {
    return new Promise((resolve) => {
        const list = Array.isArray(dupInfoOrList) ? dupInfoOrList.filter(Boolean) : (dupInfoOrList ? [dupInfoOrList] : []);
        if (list.length === 0) { resolve(true); return; }

        const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        let detailHtml = '';
        if (list.length === 1) {
            const d = list[0];
            const metaParts = [d.source, d.id ? ('No.' + d.id) : '', d.status].filter(Boolean).join(' · ');
            detailHtml =
                '<div style="background:#f0f9ff;border:1px solid #bae6fd;border-radius:12px;padding:12px 14px;margin:12px 0;text-align:left;">' +
                '<div style="font-size:13.5px;font-weight:800;color:#0f172a;">' + esc(d.name) + ' <span style="color:#0284c7;font-weight:700;">(' + esc(d.phone) + ')</span></div>' +
                (metaParts ? '<div style="font-size:11.5px;color:#64748b;margin-top:3px;font-weight:600;">' + esc(metaParts) + '</div>' : '') +
                '</div>';
        } else {
            const previewItems = list.slice(0, 4).map(d =>
                '<div style="display:flex;justify-content:space-between;gap:8px;font-size:12.5px;padding:3px 0;border-bottom:1px dashed #e0f2fe;">' +
                '<span style="font-weight:800;color:#0f172a;">' + esc(d.name) + '</span>' +
                '<span style="color:#0284c7;font-weight:700;">' + esc(d.phone) + '</span>' +
                '</div>'
            ).join('');
            const moreText = list.length > 4 ? '<div style="font-size:11.5px;color:#64748b;margin-top:5px;text-align:right;font-weight:700;">외 ' + (list.length - 4) + '건</div>' : '';
            detailHtml =
                '<div style="background:#f0f9ff;border:1px solid #bae6fd;border-radius:12px;padding:10px 14px;margin:12px 0;text-align:left;">' +
                '<div style="font-size:12px;font-weight:800;color:#0369a1;margin-bottom:6px;">중복 번호 총 ' + list.length + '건</div>' +
                previewItems + moreText + '</div>';
        }

        const existing = document.getElementById('weraclePhoneDupConfirmModal');
        if (existing) existing.remove();

        const overlay = document.createElement('div');
        overlay.id = 'weraclePhoneDupConfirmModal';
        overlay.style.cssText = 'position:fixed;inset:0;z-index:999999;background:rgba(15,23,42,0.52);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px;';
        overlay.innerHTML =
            '<div style="width:100%;max-width:400px;background:#ffffff;border-radius:20px;box-shadow:0 24px 60px rgba(15,23,42,0.28);border:1px solid #e0f2fe;overflow:hidden;font-family:Pretendard,-apple-system,sans-serif;">' +
              '<div style="padding:22px 22px 16px;text-align:center;">' +
                '<div style="width:46px;height:46px;border-radius:14px;background:#fef3c7;color:#d97706;display:inline-flex;align-items:center;justify-content:center;font-size:21px;margin-bottom:12px;">⚠️</div>' +
                '<div style="font-size:16.5px;font-weight:900;color:#0f172a;letter-spacing:-0.3px;">중복 번호 확인</div>' +
                '<div style="font-size:13.5px;color:#334155;font-weight:700;line-height:1.55;margin-top:8px;">기존에 등록된 고객인데<br>새로 등록하시겠습니까?</div>' +
                detailHtml +
              '</div>' +
              '<div style="display:flex;gap:8px;padding:0 20px 20px;">' +
                '<button type="button" id="wDupNoBtn" style="flex:1;height:42px;border-radius:11px;border:1.5px solid #cbd5e1;background:#ffffff;color:#475569;font-size:13.5px;font-weight:800;cursor:pointer;">아니오</button>' +
                '<button type="button" id="wDupYesBtn" style="flex:1;height:42px;border-radius:11px;border:none;background:linear-gradient(135deg,#0ea5e9,#0284c7);color:#ffffff;font-size:13.5px;font-weight:800;cursor:pointer;box-shadow:0 4px 12px rgba(2,132,199,0.28);">예, 새로 등록</button>' +
              '</div>' +
            '</div>';

        const cleanup = (ans) => {
            overlay.remove();
            resolve(ans);
        };
        overlay.querySelector('#wDupNoBtn').onclick = () => cleanup(false);
        overlay.querySelector('#wDupYesBtn').onclick = () => cleanup(true);
        overlay.addEventListener('click', (e) => { if (e.target === overlay) cleanup(false); });
        document.body.appendChild(overlay);
    });
};

// 중복 고객 감지 함수 (전화번호 정규화 기준 — CRM + 일반고객 통합 호환)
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

    // 통일된 전화번호 기준 중복 확인 ([예 / 아니오] 선택 가능)
    const phoneDup = window.findDuplicateByPhoneAll(phone);
    if (phoneDup) {
        const proceed = await window.showPhoneDuplicateConfirm(phoneDup);
        if (!proceed) {
            console.log("[스마트 간편 등록] 중복 번호 확인에서 [아니오] 선택으로 취소됨");
            return;
        }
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
