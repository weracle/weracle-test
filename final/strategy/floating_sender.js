/* ==========================================================================
 * 위라클 리스트 전송 — 아이스블루 글래스 플로팅 프로그램 & 영업전략 가이드 런처
 * (Design 03: Apple Glassmorphism x Ice Blue, SUIT/Pretendard)
 * ========================================================================== */
(function () {
  if (window.WeracleListSender) return;

  const BRIDGE_HTTP_URL = 'http://127.0.0.1:48291/api/bridge_content';
  const GUIDE_INTRO_URL = 'strategy/macro_intro.html?v=20261209_fast1';
  const PAGE_SIZE = 100;

  const state = {
    visible: false,
    drawerOpen: false,
    guideOpen: false,
    currentUrl: '',
    currentSource: '',
    mode: 'content', // 'content' | 'upload'
    editorOpen: false,
    uploadCollapsed: false,
    activeTab: 'crm', // 'recommended' | 'crm' | 'contacts'
    searchQuery: '',
    contactInsightFilter: '',
    contactGenderFilter: '',
    contactAgeFilter: '',
    pageIndex: 0,
    menuTitle: '',
    hasTargetingRules: false,
    lists: {
      recommended: [],
      crm: [],
      contacts: []
    },
    selectedMap: new Map(), // key -> { key, name, phone, badge }
    content: {
      title: '',
      company: '위라클',
      script: '',
      images: [],
      fallbackImageUrl: '',
      useLogo: true,
      sourceLabel: ''
    },
    upload: {
      images: [], // array of dataURLs (max 5)
      script: ''
    },
    sending: false
  };

  function normalizePhone(phone) {
    if (!phone) return '';
    let digits = String(phone).replace(/[^0-9]/g, '');
    if (digits.startsWith('82') && digits.length >= 11) digits = '0' + digits.substring(2);
    if (digits.startsWith('10') && digits.length === 10) digits = '0' + digits;
    return digits;
  }

  function formatPhone(phone) {
    const d = normalizePhone(phone);
    if (d.length === 11) return d.replace(/(\d{3})(\d{4})(\d{4})/, '$1-$2-$3');
    if (d.length === 10) return d.replace(/(\d{3})(\d{3,4})(\d{4})/, '$1-$2-$3');
    return phone || '';
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function makeCustomerKey(c) {
    const p = normalizePhone(c.phone || '');
    const n = String(c.originalName || c.name || '').trim();
    return p ? ('p:' + p) : ('n:' + n);
  }

  function extractName(obj) {
    if (!obj || typeof obj !== 'object') return '';
    return String(
      obj.originalName || obj.name || obj['고객명'] || obj['성함'] || obj['이름'] ||
      obj['계약자'] || obj['피보험자'] || ''
    ).trim();
  }

  function extractPhone(obj) {
    if (!obj || typeof obj !== 'object') return '';
    return String(
      obj.phone || obj['폰번호'] || obj['전화번호'] || obj['휴대폰'] || obj['연락처'] ||
      obj['핸드폰'] || obj['휴대전화'] || ''
    ).trim();
  }

  function getBlacklistSet() {
    const set = new Set();
    try {
      const raw = JSON.parse(localStorage.getItem('weracle_blacklist') || '[]');
      if (Array.isArray(raw)) {
        raw.forEach(item => {
          const p = normalizePhone(typeof item === 'object' && item ? item.phone : item);
          if (p) set.add(p);
        });
      }
    } catch (_) {}
    return set;
  }

  function loadFallbackListsFromParent() {
    const blSet = getBlacklistSet();

    // 1) CRM 고객
    let rawCrm = [];
    if (Array.isArray(window.globalCustomerData) && window.globalCustomerData.length > 0) {
      rawCrm = window.globalCustomerData;
    } else {
      try {
        const c1 = JSON.parse(localStorage.getItem('demo_crm_data') || '[]');
        const c2 = JSON.parse(localStorage.getItem('weracle_crm_customers_cache') || '[]');
        rawCrm = (Array.isArray(c1) && c1.length > 0) ? c1 : (Array.isArray(c2) ? c2 : []);
      } catch (_) {}
    }

    const crmSeen = new Set();
    const crmNormalized = [];
    rawCrm.forEach(item => {
      const name = extractName(item);
      const phone = normalizePhone(extractPhone(item));
      if (!name && !phone) return;
      if (phone && blSet.has(phone)) return;
      const key = phone ? ('p:' + phone) : ('n:' + name);
      if (crmSeen.has(key)) return;
      crmSeen.add(key);
      crmNormalized.push({
        key,
        name: name || 'CRM 고객',
        originalName: name || 'CRM 고객',
        phone,
        badge: item['상태'] || 'CRM',
        badgeBg: '#ffffff',
        badgeCol: '#0284c7'
      });
    });

    // 2) 연락처 고객 (crmContactsData + weracle_unreg_contacts)
    const rawContacts = [];
    if (Array.isArray(window.crmContactsData)) rawContacts.push(...window.crmContactsData);
    try {
      const unreg = JSON.parse(localStorage.getItem('weracle_unreg_contacts') || '[]');
      if (Array.isArray(unreg)) rawContacts.push(...unreg);
    } catch (_) {}

    const contactSeen = new Set();
    const contactsNormalized = [];
    rawContacts.forEach(item => {
      const name = extractName(item);
      const phone = normalizePhone(extractPhone(item));
      if (!name && !phone) return;
      if (phone && blSet.has(phone)) return;
      const key = phone ? ('p:' + phone) : ('n:' + name);
      if (contactSeen.has(key)) return;
      contactSeen.add(key);
      const rawIns = item.insights !== undefined ? item.insights : (item['인사이트'] || item['그룹'] || item.groups || '');
      const insightsArr = Array.isArray(rawIns)
        ? rawIns.map(s => String(s || '').trim()).filter(Boolean)
        : String(rawIns || '').split(/[,/|]/).map(s => s.trim()).filter(Boolean);
      const genderVal = String(item.gender || item['성별'] || '').trim();
      const ageVal = String(item.ageGroup || item['연령대'] || item['나이대'] || '').trim();
      contactsNormalized.push({
        key,
        name: name || '연락처 고객',
        originalName: name || '연락처 고객',
        phone,
        gender: genderVal,
        ageGroup: ageVal,
        insights: insightsArr,
        badge: insightsArr.length > 0 ? insightsArr.join(', ') : (item.tag || item.tags || item['태그'] || '연락처'),
        badgeBg: '#ffffff',
        badgeCol: '#0369a1'
      });
    });

    state.lists.crm = crmNormalized;
    state.lists.contacts = contactsNormalized;
  }

  function normalizeIncomingList(arr, defaultBadge) {
    if (!Array.isArray(arr)) return [];
    const blSet = getBlacklistSet();
    const seen = new Set();
    const out = [];
    arr.forEach(item => {
      const name = extractName(item);
      const phone = normalizePhone(extractPhone(item));
      if (!name && !phone) return;
      if (phone && blSet.has(phone)) return;
      const key = phone ? ('p:' + phone) : ('n:' + name);
      if (seen.has(key)) return;
      seen.add(key);
      const tb = item.targetBadge && typeof item.targetBadge === 'object' ? item.targetBadge : null;
      out.push({
        key,
        name: name || '고객',
        originalName: item.originalName || name || '고객',
        phone,
        badge: (tb && tb.text) ? tb.text : (item.badge || defaultBadge || ''),
        badgeBg: (tb && tb.bg) ? tb.bg : '#ffffff',
        badgeCol: (tb && tb.color) ? tb.color : '#0284c7'
      });
    });
    return out;
  }

  function injectFontsAndStyles() {
    if (!document.querySelector('link[data-wls-suit]')) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://cdn.jsdelivr.net/gh/sun-typeface/SUIT@2/fonts/static/woff2/SUIT.css';
      link.setAttribute('data-wls-suit', '1');
      document.head.appendChild(link);
    }

    if (document.getElementById('wls-styles')) return;
    const style = document.createElement('style');
    style.id = 'wls-styles';
    style.textContent = `
      /* ===== Bottom-Right Floating Circular Program Orb (Design 01: Ice-Blue Glossy) ===== */
      #wls-fab-dock {
        position: fixed;
        right: 26px;
        bottom: 22px;
        z-index: 9500;
        display: none;
        align-items: center;
        gap: 10px;
        font-family: "SUIT", "Pretendard", -apple-system, BlinkMacSystemFont, sans-serif;
      }
      #wls-fab-dock.wls-visible {
        display: flex;
      }
      .wls-fab-wrap {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .wls-fab {
        width: 64px;
        height: 64px;
        padding: 0;
        border-radius: 50%;
        font-family: "SUIT", "Pretendard", sans-serif;
        cursor: pointer;
        position: relative;
        display: inline-flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 2px;
        transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.22s ease;
        user-select: none;
        white-space: nowrap;
        outline: none;
      }
      .wls-fab:hover {
        transform: translateY(-3px) scale(1.04);
      }
      .wls-fab:active {
        transform: translateY(0) scale(0.96);
      }
      .wls-fab-program {
        background: linear-gradient(145deg, #38bdf8 0%, #0284c7 52%, #1d4ed8 100%);
        color: #ffffff;
        border: none;
        overflow: hidden;
        box-shadow:
          0 14px 28px rgba(2, 132, 199, 0.38),
          0 4px 10px rgba(29, 78, 216, 0.22),
          inset 0 2px 3px rgba(255, 255, 255, 0.45);
      }
      .wls-fab-program:hover {
        box-shadow:
          0 18px 34px rgba(2, 132, 199, 0.48),
          0 6px 14px rgba(29, 78, 216, 0.28),
          inset 0 2px 3px rgba(255, 255, 255, 0.55);
      }
      .wls-fab-shine {
        position: absolute;
        top: 3px;
        left: 10px;
        right: 10px;
        height: 24px;
        border-radius: 50%;
        background: linear-gradient(180deg, rgba(255, 255, 255, 0.42) 0%, rgba(255, 255, 255, 0) 100%);
        pointer-events: none;
      }
      .wls-fab-ico {
        display: flex;
        align-items: center;
        justify-content: center;
        transform: translate(-1px, 1px);
        position: relative;
        z-index: 1;
      }
      .wls-fab-lbl {
        font-size: 10px;
        font-weight: 800;
        letter-spacing: -0.3px;
        line-height: 1.1;
        color: #ffffff;
        opacity: 0.96;
        margin-top: 1px;
        position: relative;
        z-index: 1;
      }
      .wls-fab-badge {
        box-sizing: border-box;
        position: absolute;
        top: -3px;
        right: -3px;
        min-width: 24px;
        height: 24px;
        padding: 0 5px;
        border-radius: 999px;
        background: #0f172a;
        color: #ffffff;
        border: 2.5px solid #ffffff;
        font-size: 11px;
        font-weight: 900;
        line-height: 1;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4px 10px rgba(15, 23, 42, 0.24);
        pointer-events: none;
        z-index: 5;
      }

      /* ===== Floating Ice Blue Glass Window (Design 03) ===== */
      #wls-window {
        position: fixed;
        right: 26px;
        bottom: 98px;
        width: 416px;
        max-width: calc(100vw - 28px);
        height: min(710px, calc(100vh - 122px));
        background: rgba(255, 255, 255, 0.94);
        backdrop-filter: blur(20px);
        -webkit-backdrop-filter: blur(20px);
        border: 1.5px solid rgba(148, 163, 184, 0.45);
        border-radius: 26px;
        box-shadow: 0 26px 60px rgba(15, 23, 42, 0.24), 0 4px 16px rgba(15, 23, 42, 0.08);
        display: flex;
        flex-direction: column;
        overflow: hidden;
        z-index: 9600;
        font-family: "SUIT", "Pretendard", -apple-system, BlinkMacSystemFont, sans-serif;
        color: #0f172a;
        opacity: 0;
        transform: translateY(18px) scale(0.96);
        pointer-events: none;
        visibility: hidden;
        transition: opacity 0.24s ease, transform 0.26s cubic-bezier(0.22, 1, 0.36, 1), visibility 0.24s ease;
      }
      #wls-window.wls-open {
        opacity: 1;
        transform: translateY(0) scale(1);
        pointer-events: auto;
        visibility: visible;
      }

      .wls-header {
        background: linear-gradient(135deg, rgba(224, 242, 254, 0.96) 0%, rgba(241, 245, 249, 0.96) 100%);
        border-bottom: 1px solid rgba(186, 230, 253, 0.95);
        padding: 15px 17px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-shrink: 0;
      }
      .wls-title {
        font-size: 16px;
        font-weight: 900;
        color: #0f172a;
        letter-spacing: -0.35px;
        line-height: 1.2;
      }
      .wls-status {
        margin-top: 3px;
        font-size: 11.5px;
        font-weight: 700;
        color: #0369a1;
        display: flex;
        align-items: center;
        gap: 5px;
      }
      .wls-status-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #10b981;
        box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.2);
        display: inline-block;
      }
      .wls-header-actions {
        display: flex;
        align-items: center;
        gap: 7px;
        flex-shrink: 0;
      }
      .wls-mode-pill {
        height: 30px;
        padding: 0 11px;
        border-radius: 9px;
        background: rgba(255, 255, 255, 0.9);
        border: 1px solid #bae6fd;
        color: #0284c7;
        font-size: 11.5px;
        font-weight: 800;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 4px;
        transition: all 0.16s ease;
        font-family: inherit;
      }
      .wls-mode-pill:hover {
        background: #ffffff;
        border-color: #38bdf8;
      }
      .wls-mode-pill.active {
        background: #0284c7;
        border-color: #0284c7;
        color: #ffffff;
      }
      .wls-close-btn {
        width: 30px;
        height: 30px;
        border-radius: 9px;
        background: rgba(255, 255, 255, 0.88);
        border: 1px solid rgba(203, 213, 225, 0.7);
        color: #334155;
        font-size: 13px;
        font-weight: 900;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.16s ease;
      }
      .wls-close-btn:hover {
        background: #ffffff;
        color: #0f172a;
      }

      /* ===== Content Strip & Upload Panel ===== */
      .wls-strip-wrap {
        background: rgba(240, 249, 255, 0.76);
        border-bottom: 1px solid #e0f2fe;
        flex-shrink: 0;
      }
      .wls-content-strip {
        padding: 11px 15px;
        display: flex;
        align-items: center;
        gap: 11px;
      }
      .wls-thumb {
        width: 44px;
        height: 44px;
        border-radius: 11px;
        background: linear-gradient(135deg, #38bdf8, #0284c7);
        color: #ffffff;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 18px;
        font-weight: 800;
        flex-shrink: 0;
        overflow: hidden;
        border: 1px solid rgba(14, 165, 233, 0.2);
      }
      .wls-thumb img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }
      .wls-strip-info {
        flex: 1;
        min-width: 0;
      }
      .wls-strip-label {
        font-size: 11px;
        font-weight: 800;
        color: #0284c7;
      }
      .wls-strip-title {
        font-size: 12.5px;
        font-weight: 800;
        color: #0f172a;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        margin-top: 1px;
      }
      .wls-strip-btns {
        display: flex;
        align-items: center;
        gap: 5px;
        flex-shrink: 0;
      }
      .wls-mini-btn {
        font-size: 11px;
        font-weight: 800;
        color: #0284c7;
        background: rgba(255, 255, 255, 0.92);
        border: 1px solid #dbeafe;
        padding: 5px 9px;
        border-radius: 7px;
        cursor: pointer;
        font-family: inherit;
        transition: all 0.15s;
      }
      .wls-mini-btn:hover {
        background: #ffffff;
        border-color: #38bdf8;
      }
      .wls-mini-btn.subtle {
        color: #64748b;
        border-color: #e2e8f0;
      }

      .wls-inline-editor {
        padding: 0 15px 12px;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      #wls-window textarea.wls-textarea {
        width: 100% !important;
        min-height: 76px !important;
        max-height: 130px !important;
        padding: 10px 12px !important;
        border-radius: 11px !important;
        border: 1px solid #bae6fd !important;
        background: rgba(255, 255, 255, 0.96) !important;
        font-family: inherit !important;
        font-size: 12.5px !important;
        line-height: 1.55 !important;
        color: #0f172a !important;
        resize: vertical !important;
        outline: none !important;
        box-sizing: border-box !important;
      }
      #wls-window textarea.wls-textarea:focus {
        border-color: #0284c7 !important;
        background: #ffffff !important;
        box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.14) !important;
      }

      /* Direct PC File Upload Mode */
      .wls-upload-box {
        padding: 12px 15px;
        display: flex;
        flex-direction: column;
        gap: 9px;
      }
      .wls-upload-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
      }
      .wls-upload-head-title {
        font-size: 12.5px;
        font-weight: 900;
        color: #0369a1;
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .wls-dropzone {
        border: 1.5px dashed #7dd3fc;
        background: rgba(255, 255, 255, 0.85);
        border-radius: 13px;
        padding: 12px 14px;
        text-align: center;
        cursor: pointer;
        transition: all 0.18s ease;
      }
      .wls-dropzone:hover, .wls-dropzone.dragover {
        background: #ffffff;
        border-color: #0284c7;
        box-shadow: 0 4px 14px rgba(14, 165, 233, 0.12);
      }
      .wls-dropzone-main {
        font-size: 12.5px;
        font-weight: 800;
        color: #0f172a;
      }
      .wls-dropzone-sub {
        font-size: 11px;
        font-weight: 600;
        color: #64748b;
        margin-top: 2px;
      }
      .wls-upload-thumbs {
        display: flex;
        gap: 7px;
        flex-wrap: wrap;
      }
      .wls-up-thumb {
        position: relative;
        width: 56px;
        height: 56px;
        border-radius: 10px;
        overflow: hidden;
        border: 1.5px solid #bae6fd;
        background: #ffffff;
      }
      .wls-up-thumb img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }
      .wls-up-del {
        position: absolute;
        top: 2px;
        right: 2px;
        width: 18px;
        height: 18px;
        border-radius: 50%;
        border: none;
        background: rgba(15, 23, 42, 0.72);
        color: #ffffff;
        font-size: 10px;
        font-weight: 900;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        line-height: 1;
      }

      /* ===== Tabs & Search & Pagination ===== */
      .wls-tabs {
        padding: 11px 15px 8px;
        display: flex;
        gap: 6px;
        flex-shrink: 0;
      }
      .wls-tab {
        flex: 1;
        text-align: center;
        padding: 8px 4px;
        border-radius: 9px;
        background: rgba(241, 245, 249, 0.92);
        color: #475569;
        font-size: 12px;
        font-weight: 700;
        border: none;
        cursor: pointer;
        transition: all 0.16s ease;
        font-family: inherit;
        white-space: nowrap;
      }
      .wls-tab:hover:not(.active) {
        background: #e0f2fe;
        color: #0369a1;
      }
      .wls-tab.active {
        background: #0284c7;
        color: #ffffff;
        font-weight: 800;
        box-shadow: 0 4px 10px rgba(2, 132, 199, 0.24);
      }

      .wls-search-row {
        padding: 0 15px 8px;
        display: flex;
        flex-direction: column;
        gap: 6px;
        flex-shrink: 0;
      }
      #wls-window .wls-search-box {
        height: 36px !important;
        min-height: 36px !important;
        max-height: 36px !important;
        border-radius: 10px !important;
        border: 1px solid #dbeafe !important;
        background: rgba(248, 250, 252, 0.96) !important;
        padding: 0 10px !important;
        display: flex !important;
        align-items: center !important;
        gap: 8px !important;
        overflow: hidden !important;
        box-sizing: border-box !important;
      }
      #wls-window .wls-search-box:focus-within {
        border-color: #38bdf8 !important;
        background: #ffffff !important;
        box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.12) !important;
      }
      #wls-window input#wls-search-input[type="text"],
      #wls-window input#wls-search-input[type="text"]:focus {
        flex: 1 1 auto !important;
        min-width: 0 !important;
        width: 100% !important;
        height: 32px !important;
        min-height: 32px !important;
        max-height: 32px !important;
        line-height: 32px !important;
        padding: 0 2px !important;
        margin: 0 !important;
        border: none !important;
        border-radius: 0 !important;
        box-shadow: none !important;
        background: transparent !important;
        outline: none !important;
        font-size: 12.5px !important;
        font-weight: 600 !important;
        color: #0f172a !important;
        font-family: inherit !important;
        box-sizing: border-box !important;
      }
      .wls-search-input::placeholder {
        color: #94a3b8;
      }
      .wls-ctrl-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        font-size: 11.5px;
        color: #475569;
        flex-wrap: wrap;
      }
      .wls-check-all-btn {
        background: none;
        border: none;
        color: #0284c7;
        font-size: 11.5px;
        font-weight: 800;
        cursor: pointer;
        padding: 2px 5px;
        border-radius: 6px;
        font-family: inherit;
      }
      .wls-check-all-btn:hover {
        background: #e0f2fe;
      }
      .wls-group-pills {
        display: flex;
        gap: 4px;
        overflow-x: auto;
        padding-bottom: 2px;
      }
      .wls-group-pill {
        border: 1px solid #dbeafe;
        background: #f8fafc;
        color: #475569;
        font-size: 11px;
        font-weight: 700;
        padding: 2px 8px;
        border-radius: 99px;
        cursor: pointer;
        white-space: nowrap;
        font-family: inherit;
      }
      .wls-group-pill.active {
        background: #0284c7;
        border-color: #0284c7;
        color: #ffffff;
      }

      /* ===== Customer Rows ===== */
      .wls-list-body {
        flex: 1;
        overflow-y: auto;
        padding: 2px 15px 12px;
        display: flex;
        flex-direction: column;
        gap: 7px;
      }
      .wls-list-body::-webkit-scrollbar {
        width: 6px;
      }
      .wls-list-body::-webkit-scrollbar-thumb {
        background: rgba(148, 163, 184, 0.45);
        border-radius: 99px;
      }
      .wls-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 9px 11px;
        border-radius: 12px;
        background: rgba(255, 255, 255, 0.88);
        border: 1.2px solid #e2e8f0;
        cursor: pointer;
        transition: all 0.14s ease;
        user-select: none;
      }
      .wls-row:hover {
        border-color: #93c5fd;
        background: #ffffff;
      }
      .wls-row.checked {
        background: rgba(224, 242, 254, 0.68);
        border-color: #38bdf8;
      }
      .wls-row-left {
        display: flex;
        align-items: center;
        gap: 9px;
        min-width: 0;
        flex: 1;
      }
      .wls-chk {
        width: 18px;
        height: 18px;
        border-radius: 5px;
        border: 1.5px solid #94a3b8;
        background: transparent;
        color: #ffffff;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 11px;
        font-weight: 900;
        flex-shrink: 0;
        transition: all 0.14s ease;
      }
      .wls-row.checked .wls-chk {
        background: #0284c7;
        border-color: #0284c7;
      }
      .wls-row-name {
        font-size: 13px;
        font-weight: 800;
        color: #0f172a;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .wls-row-phone {
        font-size: 11px;
        font-weight: 600;
        color: #64748b;
        margin-left: 4px;
      }
      .wls-row-badge {
        font-size: 10.5px;
        font-weight: 800;
        padding: 3px 8px;
        border-radius: 99px;
        background: #ffffff;
        color: #0284c7;
        border: 1px solid rgba(186, 230, 253, 0.8);
        flex-shrink: 0;
        white-space: nowrap;
      }
      .wls-empty {
        text-align: center;
        padding: 40px 16px;
        color: #94a3b8;
        font-size: 13px;
        font-weight: 700;
      }

      /* ===== Footer & CTA ===== */
      .wls-footer {
        padding: 13px 15px 14px;
        border-top: 1px solid #e2e8f0;
        background: rgba(248, 250, 252, 0.96);
        display: flex;
        flex-direction: column;
        gap: 9px;
        flex-shrink: 0;
      }
      .wls-foot-meta {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 12px;
        font-weight: 700;
        color: #475569;
      }
      .wls-foot-meta b {
        color: #0284c7;
        font-weight: 900;
      }
      .wls-cta-btn {
        height: 46px;
        border-radius: 13px;
        border: none;
        background: linear-gradient(135deg, #0ea5e9 0%, #2563eb 100%);
        color: #ffffff;
        font-size: 14.5px;
        font-weight: 900;
        letter-spacing: -0.25px;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        cursor: pointer;
        box-shadow: 0 10px 24px rgba(14, 165, 233, 0.34);
        transition: transform 0.16s ease, box-shadow 0.16s ease, opacity 0.16s ease;
        font-family: "SUIT", "Pretendard", sans-serif;
      }
      .wls-cta-btn:hover:not(:disabled) {
        transform: translateY(-1px);
        box-shadow: 0 12px 28px rgba(14, 165, 233, 0.44);
      }
      .wls-cta-btn:disabled {
        opacity: 0.65;
        cursor: not-allowed;
      }
      .wls-toast {
        padding: 9px 12px;
        border-radius: 10px;
        font-size: 12px;
        font-weight: 800;
        line-height: 1.45;
        display: none;
      }
      .wls-toast.show {
        display: block;
      }
      .wls-toast.success {
        background: #ecfdf5;
        color: #047857;
        border: 1px solid #a7f3d0;
      }
      .wls-toast.warn {
        background: #fff1f2;
        color: #be123c;
        border: 1px solid #fecdd3;
      }

      /* ===== Guide Modal (영업전략 첫 화면 macro_intro.html 그대로 표시) ===== */
      #wls-guide-modal {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.58);
        z-index: 9800;
        display: none;
        align-items: center;
        justify-content: center;
        padding: 20px;
        box-sizing: border-box;
        font-family: "SUIT", "Pretendard", sans-serif;
      }
      #wls-guide-modal.wls-open {
        display: flex;
      }
      .wls-guide-dialog {
        width: min(1320px, 95vw);
        height: min(860px, 90vh);
        background: #ffffff;
        border-radius: 24px;
        border: 1.5px solid rgba(186, 230, 253, 0.85);
        box-shadow: 0 30px 70px rgba(15, 23, 42, 0.34);
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }
      .wls-guide-bar {
        height: 52px;
        padding: 0 18px 0 22px;
        background: linear-gradient(135deg, rgba(224, 242, 254, 0.96) 0%, rgba(241, 245, 249, 0.96) 100%);
        border-bottom: 1px solid #bae6fd;
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-shrink: 0;
      }
      .wls-guide-bar-title {
        font-size: 15px;
        font-weight: 900;
        color: #0f172a;
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .wls-guide-iframe {
        flex: 1;
        width: 100%;
        border: none;
        background: #ffffff;
      }

      @media (max-width: 768px) {
        #wls-fab-dock {
          right: 16px;
          bottom: 18px;
          gap: 8px;
        }
        .wls-fab {
          width: 58px;
          height: 58px;
          padding: 0;
        }
        .wls-fab-ico svg {
          width: 21px;
          height: 21px;
        }
        .wls-fab-lbl {
          font-size: 9.5px;
        }
        #wls-window {
          right: 12px;
          bottom: 86px;
          width: calc(100vw - 24px);
          height: min(640px, calc(100vh - 106px));
          border-radius: 22px;
        }
        #wls-guide-modal {
          padding: 10px;
        }
        .wls-guide-dialog {
          width: 100%;
          height: 92vh;
          border-radius: 18px;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function createDom() {
    if (document.getElementById('wls-fab-dock')) return;

    // 1. Circular Ice-Blue Glossy Program Orb (Design 01)
    const dock = document.createElement('div');
    dock.id = 'wls-fab-dock';
    dock.innerHTML = `
      <div class="wls-fab-wrap">
        <button type="button" class="wls-fab wls-fab-program" id="wls-btn-program" title="위라클 리스트 전송 프로그램 열기">
          <span class="wls-fab-shine"></span>
          <span class="wls-fab-ico">
            <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13"/><path d="M22 2L15 22L11 13L2 9L22 2Z"/></svg>
          </span>
          <span class="wls-fab-lbl">프로그램</span>
        </button>
        <span class="wls-fab-badge" id="wls-fab-count" style="display:none;">0</span>
      </div>
    `;
    document.body.appendChild(dock);

    // 2. Ice Blue Floating Window
    const win = document.createElement('aside');
    win.id = 'wls-window';
    win.setAttribute('aria-label', '위라클 리스트 전송');
    win.innerHTML = `
      <div class="wls-header">
        <div>
          <div class="wls-title">위라클 리스트 전송</div>
          <div class="wls-status">
            <span class="wls-status-dot"></span>
            <span id="wls-status-text">전송 프로그램 연결 준비됨</span>
          </div>
        </div>
        <div class="wls-header-actions">
          <button type="button" class="wls-close-btn" id="wls-close-btn" title="닫기">✕</button>
        </div>
      </div>

      <div class="wls-strip-wrap" id="wls-strip-wrap"></div>

      <div class="wls-tabs" id="wls-tabs"></div>

      <div class="wls-search-row">
        <div class="wls-search-box">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input type="text" class="wls-search-input" id="wls-search-input" placeholder="이름 · 전화번호 검색...">
        </div>
        <div class="wls-group-pills" id="wls-group-pills" style="display:none;"></div>
        <div class="wls-ctrl-bar" id="wls-ctrl-bar"></div>
      </div>

      <div class="wls-list-body" id="wls-list-body"></div>

      <div class="wls-footer">
        <div class="wls-toast" id="wls-toast"></div>
        <div class="wls-foot-meta" id="wls-foot-meta"></div>
        <button type="button" class="wls-cta-btn" id="wls-send-cta">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
          <span id="wls-send-cta-label">리스트 프로그램으로 전송</span>
        </button>
      </div>
      <input type="file" id="wls-file-input" accept="image/*" multiple style="display:none;">
    `;
    document.body.appendChild(win);

    // 3. Guide Modal (macro_intro.html)
    const guideModal = document.createElement('div');
    guideModal.id = 'wls-guide-modal';
    guideModal.innerHTML = `
      <div class="wls-guide-dialog">
        <div class="wls-guide-bar">
          <div class="wls-guide-bar-title">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#0284c7" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
            <span>위라클 영업전략 가이드</span>
          </div>
          <button type="button" class="wls-close-btn" id="wls-guide-close" title="닫기">✕</button>
        </div>
        <iframe id="wls-guide-iframe" class="wls-guide-iframe" src="about:blank"></iframe>
      </div>
    `;
    document.body.appendChild(guideModal);

    bindStaticEvents();
  }

  function showToast(msg, type) {
    const el = document.getElementById('wls-toast');
    if (!el) return;
    el.className = 'wls-toast show ' + (type === 'warn' ? 'warn' : 'success');
    el.innerHTML = msg;
    clearTimeout(el._timer);
    el._timer = setTimeout(() => {
      el.classList.remove('show');
    }, 4200);
  }

  function getActiveRawList() {
    if (state.activeTab === 'recommended' && state.hasTargetingRules) {
      return state.lists.recommended || [];
    }
    if (state.activeTab === 'contacts') {
      return state.lists.contacts || [];
    }
    return state.lists.crm || [];
  }

  function getFilteredList() {
    let raw = getActiveRawList();
    if (state.activeTab === 'contacts') {
      if (state.contactInsightFilter) {
        raw = raw.filter(c => Array.isArray(c.insights) && c.insights.includes(state.contactInsightFilter));
      }
      if (state.contactGenderFilter) {
        raw = raw.filter(c => c.gender === state.contactGenderFilter);
      }
      if (state.contactAgeFilter) {
        raw = raw.filter(c => c.ageGroup === state.contactAgeFilter);
      }
    }
    const q = state.searchQuery.trim().toLowerCase();
    if (!q) return raw;
    const qDigits = q.replace(/[^0-9]/g, '');
    return raw.filter(c => {
      const nameHit = (c.name || '').toLowerCase().includes(q);
      const phoneHit = qDigits ? normalizePhone(c.phone).includes(qDigits) : (c.phone || '').includes(q);
      const badgeHit = (c.badge || '').toLowerCase().includes(q);
      return nameHit || phoneHit || badgeHit;
    });
  }

  function renderStrip() {
    const wrap = document.getElementById('wls-strip-wrap');
    const toggleBtn = document.getElementById('wls-toggle-upload-btn');
    if (!wrap) return;

    if (toggleBtn) {
      if (state.mode === 'upload') {
        toggleBtn.classList.add('active');
        toggleBtn.textContent = '파일 업로드 중';
      } else {
        toggleBtn.classList.remove('active');
        toggleBtn.textContent = '+ 파일 업로드';
      }
    }

    if (state.mode === 'upload') {
      const imgCount = state.upload.images.length;
      const hasText = state.upload.script.trim().length > 0;
      if (state.uploadCollapsed) {
        const firstThumb = imgCount > 0 ? `<img src="${state.upload.images[0]}" alt="첨부">` : '📁';
        wrap.innerHTML = `
          <div class="wls-content-strip">
            <div class="wls-thumb">${firstThumb}</div>
            <div class="wls-strip-info">
              <div class="wls-strip-label">내 PC 파일 직접 업로드</div>
              <div class="wls-strip-title">${imgCount > 0 ? ('이미지 ' + imgCount + '장') : '이미지 없음'}${hasText ? ' · 맞춤 화법 작성됨' : ''}</div>
            </div>
            <div class="wls-strip-btns">
              <button type="button" class="wls-mini-btn" id="wls-expand-upload">펼치기</button>
            </div>
          </div>
        `;
        const expBtn = document.getElementById('wls-expand-upload');
        if (expBtn) expBtn.onclick = () => { state.uploadCollapsed = false; renderStrip(); };
        return;
      }

      const thumbsHtml = state.upload.images.map((src, idx) => `
        <div class="wls-up-thumb">
          <img src="${src}" alt="첨부 ${idx + 1}">
          <button type="button" class="wls-up-del" data-up-del="${idx}" title="삭제">✕</button>
        </div>
      `).join('');

      wrap.innerHTML = `
        <div class="wls-upload-box">
          <div class="wls-upload-head">
            <div class="wls-upload-head-title">📁 내 PC 파일 직접 업로드 (${imgCount}/5)</div>
            <div style="display:flex; gap:5px;">
              ${state.content.title ? '<button type="button" class="wls-mini-btn subtle" id="wls-back-content">담긴 콘텐츠</button>' : ''}
              <button type="button" class="wls-mini-btn subtle" id="wls-collapse-upload">접기 ▲</button>
            </div>
          </div>
          <div class="wls-dropzone" id="wls-dropzone">
            <div class="wls-dropzone-main">클릭하거나 이미지를 드래그하여 첨부 (최대 5장)</div>
            <div class="wls-dropzone-sub">JPG · PNG · WEBP 지원 (다중 선택 가능)</div>
          </div>
          ${imgCount > 0 ? `<div class="wls-upload-thumbs">${thumbsHtml}</div>` : ''}
          <textarea class="wls-textarea" id="wls-upload-script" placeholder="고객에게 전달할 맞춤 화법을 직접 입력해 주세요.">${escapeHtml(state.upload.script)}</textarea>
        </div>
      `;

      const dz = document.getElementById('wls-dropzone');
      const fileInput = document.getElementById('wls-file-input');
      if (dz && fileInput) {
        dz.onclick = () => fileInput.click();
        dz.ondragover = (e) => { e.preventDefault(); dz.classList.add('dragover'); };
        dz.ondragleave = () => dz.classList.remove('dragover');
        dz.ondrop = (e) => {
          e.preventDefault();
          dz.classList.remove('dragover');
          if (e.dataTransfer && e.dataTransfer.files) handleFiles(e.dataTransfer.files);
        };
      }
      wrap.querySelectorAll('[data-up-del]').forEach(btn => {
        btn.onclick = (e) => {
          e.stopPropagation();
          const idx = parseInt(btn.getAttribute('data-up-del'), 10);
          state.upload.images.splice(idx, 1);
          renderStrip();
          renderFooter();
        };
      });
      const ta = document.getElementById('wls-upload-script');
      if (ta) {
        ta.oninput = (e) => {
          state.upload.script = e.target.value;
          renderFooter();
        };
      }
      const colBtn = document.getElementById('wls-collapse-upload');
      if (colBtn) colBtn.onclick = () => { state.uploadCollapsed = true; renderStrip(); };
      const backBtn = document.getElementById('wls-back-content');
      if (backBtn) backBtn.onclick = () => { state.mode = 'content'; renderStrip(); renderFooter(); };
      return;
    }

    // Content Mode
    const hasContent = Boolean(state.content.title || state.content.script || (state.content.images && state.content.images.length > 0));
    if (!hasContent) {
      wrap.innerHTML = `
        <div class="wls-content-strip">
          <div class="wls-thumb">📤</div>
          <div class="wls-strip-info">
            <div class="wls-strip-label">전송할 콘텐츠를 선택하세요</div>
            <div class="wls-strip-title">콘텐츠 [리스트 전송] 클릭 또는 PC 파일 직접 업로드</div>
          </div>
          <div class="wls-strip-btns">
            <button type="button" class="wls-mini-btn" id="wls-quick-upload">직접 업로드</button>
          </div>
        </div>
      `;
      const qBtn = document.getElementById('wls-quick-upload');
      if (qBtn) qBtn.onclick = () => openUploadMode();
      return;
    }

    const firstImg = state.content.images && state.content.images[0];
    const thumbHtml = firstImg ? `<img src="${escapeHtml(firstImg)}" alt="콘텐츠">` : '📄';
    const subLabel = state.content.sourceLabel || (state.content.useLogo ? '담긴 콘텐츠 · 로고 자동합성' : '담긴 콘텐츠');
    const extraCount = (state.content.images && state.content.images.length > 1) ? ` (${state.content.images.length}장)` : '';

    wrap.innerHTML = `
      <div class="wls-content-strip">
        <div class="wls-thumb">${thumbHtml}</div>
        <div class="wls-strip-info">
          <div class="wls-strip-label">${escapeHtml(subLabel)}${extraCount}</div>
          <div class="wls-strip-title">${escapeHtml(state.content.title || '선택된 콘텐츠')}</div>
        </div>
        <div class="wls-strip-btns">
          <button type="button" class="wls-mini-btn" id="wls-edit-content">${state.editorOpen ? '완료' : '편집'}</button>
        </div>
      </div>
      ${state.editorOpen ? `
        <div class="wls-inline-editor">
          <textarea class="wls-textarea" id="wls-content-script" placeholder="발송할 멘트를 수정할 수 있습니다.">${escapeHtml(state.content.script)}</textarea>
        </div>
      ` : ''}
    `;

    const editBtn = document.getElementById('wls-edit-content');
    if (editBtn) {
      editBtn.onclick = () => {
        state.editorOpen = !state.editorOpen;
        renderStrip();
      };
    }
    const cta = document.getElementById('wls-content-script');
    if (cta) {
      cta.oninput = (e) => {
        state.content.script = e.target.value;
        renderFooter();
      };
    }
  }

  function renderTabs() {
    const el = document.getElementById('wls-tabs');
    if (!el) return;

    const tabs = [];
    if (state.hasTargetingRules) {
      tabs.push({ id: 'recommended', label: `추천 타겟 (${state.lists.recommended.length})` });
    }
    tabs.push({ id: 'crm', label: `CRM 고객 (${state.lists.crm.length})` });
    tabs.push({ id: 'contacts', label: `연락처 (${state.lists.contacts.length})` });

    if (!tabs.some(t => t.id === state.activeTab)) {
      state.activeTab = tabs[0].id;
    }

    el.innerHTML = tabs.map(t => `
      <button type="button" class="wls-tab ${state.activeTab === t.id ? 'active' : ''}" data-wls-tab="${t.id}">
        ${t.label}
      </button>
    `).join('');

    el.querySelectorAll('[data-wls-tab]').forEach(btn => {
      btn.onclick = () => {
        state.activeTab = btn.getAttribute('data-wls-tab');
        state.pageIndex = 0;
        renderTabs();
        renderList();
      };
    });
  }

  function renderList() {
    const body = document.getElementById('wls-list-body');
    const ctrlBar = document.getElementById('wls-ctrl-bar');
    const pillsEl = document.getElementById('wls-group-pills');
    if (!body || !ctrlBar) return;

    const filtered = getFilteredList();
    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    if (state.pageIndex >= totalPages) state.pageIndex = 0;

    const start = state.pageIndex * PAGE_SIZE;
    const pageItems = filtered.slice(start, start + PAGE_SIZE);

    // Group pagination pills if > 100
    if (pillsEl) {
      if (totalPages > 1) {
        pillsEl.style.display = 'flex';
        let pHtml = '';
        for (let i = 0; i < totalPages; i++) {
          const from = i * PAGE_SIZE + 1;
          const to = Math.min(filtered.length, (i + 1) * PAGE_SIZE);
          pHtml += `<button type="button" class="wls-group-pill ${i === state.pageIndex ? 'active' : ''}" data-wls-page="${i}">${from}~${to}</button>`;
        }
        pillsEl.innerHTML = pHtml;
        pillsEl.querySelectorAll('[data-wls-page]').forEach(b => {
          b.onclick = () => {
            state.pageIndex = parseInt(b.getAttribute('data-wls-page'), 10);
            renderList();
          };
        });
      } else {
        pillsEl.style.display = 'none';
        pillsEl.innerHTML = '';
      }
    }

    const allPageChecked = pageItems.length > 0 && pageItems.every(c => state.selectedMap.has(c.key));
    const allFilteredChecked = filtered.length > 0 && filtered.every(c => state.selectedMap.has(c.key));

    let contactFilterHtml = '';
    if (state.activeTab === 'contacts') {
      const insSet = new Set();
      (state.lists.contacts || []).forEach(c => (c.insights || []).forEach(n => insSet.add(n)));
      const insList = Array.from(insSet);
      contactFilterHtml = `
        <div style="width:100%; display:flex; gap:5px; flex-wrap:wrap; margin-bottom:6px;">
          <select id="wls-contact-ins-flt" style="flex:1; min-width:110px; height:28px; border-radius:7px; border:1px solid #bae6fd; background:#f0f9ff; color:#0369a1; font-size:11.5px; font-weight:800; padding:0 7px;">
            <option value="">나만의 인사이트 전체</option>
            ${insList.map(n => `<option value="${escapeHtml(n)}" ${state.contactInsightFilter === n ? 'selected' : ''}>${escapeHtml(n)}</option>`).join('')}
          </select>
          <select id="wls-contact-gen-flt" style="height:28px; border-radius:7px; border:1px solid #cbd5e1; background:#fff; color:#334155; font-size:11px; font-weight:700; padding:0 6px;">
            <option value="">성별</option>
            <option value="남성" ${state.contactGenderFilter === '남성' ? 'selected' : ''}>남성</option>
            <option value="여성" ${state.contactGenderFilter === '여성' ? 'selected' : ''}>여성</option>
          </select>
          <select id="wls-contact-age-flt" style="height:28px; border-radius:7px; border:1px solid #cbd5e1; background:#fff; color:#334155; font-size:11px; font-weight:700; padding:0 6px;">
            <option value="">연령대</option>
            ${['20대 미만','20대','30대','40대','50대','60대 이상'].map(a => `<option value="${a}" ${state.contactAgeFilter === a ? 'selected' : ''}>${a}</option>`).join('')}
          </select>
        </div>`;
    }
    ctrlBar.style.flexWrap = 'wrap';
    ctrlBar.innerHTML = `
      ${contactFilterHtml}
      <div style="display:flex; align-items:center; gap:6px;">
        <button type="button" class="wls-check-all-btn" id="wls-toggle-page-all">
          ${allPageChecked ? '✓ 현재목록 해제' : '현재목록 전체선택'} (${pageItems.length}명)
        </button>
        ${totalPages > 1 ? `
          <button type="button" class="wls-check-all-btn" id="wls-toggle-entire-all" style="background:#f0f9ff; border:1px solid #bae6fd;">
            ${allFilteredChecked ? '전체 해제' : `전체 ${filtered.length}명 선택`}
          </button>
        ` : ''}
      </div>
      ${state.selectedMap.size > 0 ? `<button type="button" class="wls-check-all-btn" id="wls-clear-sel" style="color:#64748b;">선택 초기화</button>` : ''}
    `;
    const insFltEl = document.getElementById('wls-contact-ins-flt');
    if (insFltEl) insFltEl.onchange = () => { state.contactInsightFilter = insFltEl.value; state.pageIndex = 0; renderList(); };
    const genFltEl = document.getElementById('wls-contact-gen-flt');
    if (genFltEl) genFltEl.onchange = () => { state.contactGenderFilter = genFltEl.value; state.pageIndex = 0; renderList(); };
    const ageFltEl = document.getElementById('wls-contact-age-flt');
    if (ageFltEl) ageFltEl.onchange = () => { state.contactAgeFilter = ageFltEl.value; state.pageIndex = 0; renderList(); };

    const pageBtn = document.getElementById('wls-toggle-page-all');
    if (pageBtn) {
      pageBtn.onclick = () => {
        if (allPageChecked) {
          pageItems.forEach(c => state.selectedMap.delete(c.key));
        } else {
          pageItems.forEach(c => state.selectedMap.set(c.key, c));
        }
        renderList();
        renderFooter();
      };
    }
    const entireBtn = document.getElementById('wls-toggle-entire-all');
    if (entireBtn) {
      entireBtn.onclick = () => {
        if (allFilteredChecked) {
          filtered.forEach(c => state.selectedMap.delete(c.key));
        } else {
          filtered.forEach(c => state.selectedMap.set(c.key, c));
        }
        renderList();
        renderFooter();
      };
    }
    const clearBtn = document.getElementById('wls-clear-sel');
    if (clearBtn) {
      clearBtn.onclick = () => {
        state.selectedMap.clear();
        renderList();
        renderFooter();
      };
    }

    if (pageItems.length === 0) {
      body.innerHTML = `<div class="wls-empty">표시할 고객 리스트가 없습니다.</div>`;
      renderFooter();
      return;
    }

    body.innerHTML = pageItems.map(c => {
      const checked = state.selectedMap.has(c.key);
      const dispPhone = formatPhone(c.phone);
      const badgeHtml = c.badge
        ? `<span class="wls-row-badge" style="background:${escapeHtml(c.badgeBg || '#ffffff')}; color:${escapeHtml(c.badgeCol || '#0284c7')};">${escapeHtml(c.badge)}</span>`
        : '';
      return `
        <div class="wls-row ${checked ? 'checked' : ''}" data-wls-key="${escapeHtml(c.key)}">
          <div class="wls-row-left">
            <div class="wls-chk">${checked ? '✓' : ''}</div>
            <div class="wls-row-name">${escapeHtml(c.name)}<span class="wls-row-phone">${escapeHtml(dispPhone)}</span></div>
          </div>
          ${badgeHtml}
        </div>
      `;
    }).join('');

    const itemByKey = new Map(pageItems.map(c => [c.key, c]));
    body.querySelectorAll('.wls-row').forEach(row => {
      row.onclick = () => {
        const key = row.getAttribute('data-wls-key');
        const c = itemByKey.get(key);
        if (!c) return;
        if (state.selectedMap.has(key)) {
          state.selectedMap.delete(key);
        } else {
          state.selectedMap.set(key, c);
        }
        renderList();
        renderFooter();
      };
    });

    renderFooter();
  }

  function renderFooter() {
    const meta = document.getElementById('wls-foot-meta');
    const ctaLabel = document.getElementById('wls-send-cta-label');
    const fabBadge = document.getElementById('wls-fab-count');
    const selCount = state.selectedMap.size;

    let contentInfo = '콘텐츠 미선택';
    if (state.mode === 'upload') {
      const nImg = state.upload.images.length;
      const hasTxt = state.upload.script.trim().length > 0;
      if (nImg > 0 && hasTxt) contentInfo = `이미지 ${nImg}장 + 화법`;
      else if (nImg > 0) contentInfo = `이미지 ${nImg}장 첨부`;
      else if (hasTxt) contentInfo = '맞춤 화법 1건';
      else contentInfo = '파일/화법 입력 대기';
    } else {
      const hasC = Boolean(state.content.title || state.content.script || (state.content.images && state.content.images.length > 0));
      if (hasC) {
        const nImg = (state.content.images || []).length;
        contentInfo = nImg > 1 ? `콘텐츠 이미지 ${nImg}장 포함` : '콘텐츠 1건 포함';
      }
    }

    if (meta) {
      meta.innerHTML = `<span>선택된 전송 리스트: <b>${selCount.toLocaleString()}명</b></span><span>${escapeHtml(contentInfo)}</span>`;
    }
    if (ctaLabel) {
      ctaLabel.textContent = selCount > 0
        ? `리스트 프로그램으로 전송 (${selCount.toLocaleString()}명)`
        : '리스트 프로그램으로 전송';
    }
    if (fabBadge) {
      if (selCount > 0) {
        fabBadge.style.display = 'inline-flex';
        fabBadge.textContent = `${selCount.toLocaleString()}`;
      } else {
        fabBadge.style.display = 'none';
      }
    }
  }

  function handleFiles(fileList) {
    const incoming = Array.from(fileList || []).filter(f => f.type && f.type.startsWith('image/'));
    if (incoming.length === 0) return;

    const remain = 5 - state.upload.images.length;
    if (remain <= 0) {
      showToast('이미지는 최대 5장까지 첨부할 수 있습니다.', 'warn');
      return;
    }
    const slice = incoming.slice(0, remain);
    if (incoming.length > remain) {
      showToast(`최대 5장까지만 첨부되어 ${remain}장만 추가되었습니다.`, 'warn');
    }

    let loaded = 0;
    slice.forEach(file => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (ev.target && ev.target.result) {
          state.upload.images.push(ev.target.result);
        }
        loaded++;
        if (loaded === slice.length) {
          renderStrip();
          renderFooter();
        }
      };
      reader.readAsDataURL(file);
    });
  }

  async function sendToListProgram() {
    if (state.sending) return;
    const selectedCustomers = Array.from(state.selectedMap.values()).map(c => {
      const safeName = String(c.originalName || c.name || '고객')
        .replace(/[^\uAC00-\uD7A3a-zA-Z0-9\s()]/g, '')
        .trim() || '고객';
      return { name: safeName, phone: normalizePhone(c.phone) || c.phone || '' };
    });

    if (selectedCustomers.length === 0) {
      showToast('전송할 고객을 리스트에서 1명 이상 선택해 주세요.', 'warn');
      return;
    }

    let title = '';
    let company = '위라클';
    let script = '';
    let images = [];
    let fallbackImageUrl = '';

    if (state.mode === 'upload') {
      title = '내 PC 직접 업로드 콘텐츠';
      script = state.upload.script || '';
      images = state.upload.images.slice();
      if (!script.trim() && images.length === 0) {
        showToast('전송할 이미지 파일 또는 맞춤 화법을 입력해 주세요.', 'warn');
        return;
      }
    } else {
      title = state.content.title || '위라클 추천 콘텐츠';
      company = state.content.company || '위라클';
      script = state.content.script || '';
      images = (state.content.images || []).filter(Boolean);
      fallbackImageUrl = state.content.fallbackImageUrl || '';
      if (!script.trim() && images.length === 0) {
        showToast('전송할 콘텐츠가 없습니다. 카드의 [리스트 전송]을 누르거나 PC 파일을 업로드해 주세요.', 'warn');
        return;
      }
    }

    const payload = {
      title,
      company,
      script,
      imageUrl: images.length > 0 ? images[0] : '',
      allImages: images,
      customers: selectedCustomers,
      targets: selectedCustomers,
      sentFrom: state.mode === 'upload' ? 'web_floating_upload' : 'web_floating_drawer'
    };

    state.sending = true;
    const ctaBtn = document.getElementById('wls-send-cta');
    const ctaLabel = document.getElementById('wls-send-cta-label');
    if (ctaBtn) ctaBtn.disabled = true;
    if (ctaLabel) ctaLabel.textContent = '전송 프로그램으로 연결 중...';

    let sent = false;
    try {
      const res = await fetch(BRIDGE_HTTP_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) sent = true;
    } catch (_) {}

    if (!sent) {
      try {
        const safePayload = { ...payload };
        if (safePayload.imageUrl && safePayload.imageUrl.startsWith('data:image')) {
          if (fallbackImageUrl && fallbackImageUrl.startsWith('http')) {
            safePayload.imageUrl = fallbackImageUrl;
            safePayload.allImages = [fallbackImageUrl];
          } else {
            safePayload.imageUrl = '';
            safePayload.allImages = [];
          }
        }
        const uri = 'weracle://bridge?data=' + encodeURIComponent(JSON.stringify(safePayload));
        const ifr = document.createElement('iframe');
        ifr.style.display = 'none';
        ifr.src = uri;
        document.body.appendChild(ifr);
        setTimeout(() => ifr.remove(), 2500);
        sent = true;
      } catch (_) {}
    }

    state.sending = false;
    if (ctaBtn) ctaBtn.disabled = false;
    renderFooter();

    showToast(`✓ <b>${selectedCustomers.length.toLocaleString()}명</b>과 콘텐츠가 리스트 전송 프로그램으로 전달되었습니다!`, 'success');
  }

  function notifyDrawerState() {
    try {
      const mf = document.getElementById('mainFrame');
      if (mf && mf.contentWindow) {
        mf.contentWindow.postMessage({
          type: 'WERACLE_SENDER_STATE',
          open: Boolean(state.drawerOpen),
          width: 416
        }, '*');
      }
    } catch (_) {}
  }

  function openDrawer() {
    if (state.lists.crm.length === 0 && state.lists.contacts.length === 0) {
      loadFallbackListsFromParent();
    }
    state.drawerOpen = true;
    const win = document.getElementById('wls-window');
    if (win) win.classList.add('wls-open');
    renderStrip();
    renderTabs();
    renderList();
    notifyDrawerState();
  }

  function closeDrawer() {
    state.drawerOpen = false;
    const win = document.getElementById('wls-window');
    if (win) win.classList.remove('wls-open');
    notifyDrawerState();
  }

  function toggleDrawer() {
    if (state.drawerOpen) closeDrawer();
    else openDrawer();
  }

  function openUploadMode() {
    state.mode = 'upload';
    state.uploadCollapsed = false;
    openDrawer();
  }

  function loadContentAndOpen(payload) {
    if (!payload) return;
    state.mode = 'content';
    state.editorOpen = false;
    state.content = {
      title: payload.title || '선택된 콘텐츠',
      company: payload.company || '위라클',
      script: payload.script || '',
      images: Array.isArray(payload.images) ? payload.images.filter(Boolean) : (payload.imageUrl ? [payload.imageUrl] : []),
      fallbackImageUrl: payload.fallbackImageUrl || '',
      useLogo: payload.useLogo !== false,
      sourceLabel: payload.sourceLabel || (payload.source === 'strategy' ? '전략 플랜 콘텐츠' : (payload.useLogo !== false ? '타겟 관리 · 로고 자동합성' : '타겟 관리 콘텐츠'))
    };
    openDrawer();
  }

  function syncListFromChild(msg) {
    if (!msg) return;
    state.currentSource = msg.source || state.currentSource;
    state.menuTitle = msg.menuTitle || '';
    state.hasTargetingRules = Boolean(msg.hasTargetingRules);

    if (Array.isArray(msg.crmList)) {
      state.lists.crm = normalizeIncomingList(msg.crmList, 'CRM');
    }
    if (Array.isArray(msg.contactsList)) {
      state.lists.contacts = normalizeIncomingList(msg.contactsList, '연락처');
    }
    if (Array.isArray(msg.recommendedList)) {
      state.lists.recommended = normalizeIncomingList(msg.recommendedList, state.menuTitle || '추천타겟');
    } else {
      state.lists.recommended = [];
    }

    // If menu has recommended targets, switch to recommended tab & pre-check up to first 100 recommended targets if user hasn't picked custom ones yet
    if (state.hasTargetingRules) {
      state.activeTab = 'recommended';
      if (msg.resetSelection) {
        state.selectedMap.clear();
        state.lists.recommended.slice(0, PAGE_SIZE).forEach(c => state.selectedMap.set(c.key, c));
      }
    } else {
      if (state.activeTab === 'recommended') state.activeTab = 'crm';
    }
    state.pageIndex = 0;

    if (state.drawerOpen) {
      renderTabs();
      renderList();
    } else {
      renderFooter();
    }
  }

  function openGuideModal() {
    // 이미 영업전략 첫 화면(macro_intro.html)을 보고 있다면 해당 화면의 4단계 가이드 모달을 바로 열어줌
    const cleanUrl = String(state.currentUrl || '').toLowerCase();
    if (cleanUrl.includes('macro_intro.html')) {
      try {
        const mf = document.getElementById('mainFrame');
        if (mf && mf.contentWindow && typeof mf.contentWindow.openGuide === 'function') {
          mf.contentWindow.openGuide();
          return;
        }
      } catch (_) {}
    }

    const modal = document.getElementById('wls-guide-modal');
    const ifr = document.getElementById('wls-guide-iframe');
    if (!modal || !ifr) return;
    closeDrawer();
    if (!ifr.getAttribute('src') || ifr.getAttribute('src') === 'about:blank') {
      ifr.src = GUIDE_INTRO_URL;
    }
    state.guideOpen = true;
    modal.classList.add('wls-open');
  }

  function closeGuideModal() {
    const modal = document.getElementById('wls-guide-modal');
    if (!modal) return;
    state.guideOpen = false;
    modal.classList.remove('wls-open');
  }

  function isStrategyTargetUrl(url) {
    const u = String(url || '').toLowerCase();
    return (
      u.includes('target/target.html') ||
      u.includes('strategy/strategy_plan.html') ||
      u.includes('strategy/macro_intro.html')
    );
  }

  function setPageContext(url) {
    state.currentUrl = String(url || '');
    const show = isStrategyTargetUrl(state.currentUrl);
    state.visible = show;

    const dock = document.getElementById('wls-fab-dock');
    if (dock) {
      if (show) dock.classList.add('wls-visible');
      else dock.classList.remove('wls-visible');
    }

    if (!show) {
      closeDrawer();
      closeGuideModal();
    } else {
      // Switching away from target.html clears stale TargetEngine recommendation tab
      if (!state.currentUrl.toLowerCase().includes('target/target.html')) {
        state.hasTargetingRules = false;
        state.lists.recommended = [];
        if (state.activeTab === 'recommended') state.activeTab = 'crm';
      }
      loadFallbackListsFromParent();
      renderFooter();
    }
  }

  function refreshFromParent() {
    loadFallbackListsFromParent();
    if (state.drawerOpen) {
      renderTabs();
      renderList();
    } else {
      renderFooter();
    }
  }

  function bindStaticEvents() {
    const btnGuide = document.getElementById('wls-btn-guide');
    const btnProg = document.getElementById('wls-btn-program');
    const btnClose = document.getElementById('wls-close-btn');
    const btnToggleUp = document.getElementById('wls-toggle-upload-btn');
    const searchInput = document.getElementById('wls-search-input');
    const sendCta = document.getElementById('wls-send-cta');
    const fileInput = document.getElementById('wls-file-input');
    const guideModal = document.getElementById('wls-guide-modal');
    const guideClose = document.getElementById('wls-guide-close');

    if (btnGuide) btnGuide.onclick = () => openGuideModal();
    if (btnProg) btnProg.onclick = () => toggleDrawer();
    if (btnClose) btnClose.onclick = () => closeDrawer();
    if (btnToggleUp) {
      btnToggleUp.onclick = () => {
        if (state.mode === 'upload') {
          state.mode = 'content';
          renderStrip();
          renderFooter();
        } else {
          openUploadMode();
        }
      };
    }
    if (searchInput) {
      searchInput.oninput = (e) => {
        state.searchQuery = e.target.value || '';
        state.pageIndex = 0;
        renderList();
      };
    }
    if (sendCta) sendCta.onclick = () => sendToListProgram();
    if (fileInput) {
      fileInput.onchange = (e) => {
        if (e.target && e.target.files) {
          handleFiles(e.target.files);
          e.target.value = '';
        }
      };
    }
    if (guideClose) guideClose.onclick = () => closeGuideModal();
    if (guideModal) {
      guideModal.addEventListener('click', (e) => {
        if (e.target === guideModal) closeGuideModal();
      });
    }
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (state.guideOpen) closeGuideModal();
        else if (state.drawerOpen) closeDrawer();
      }
    });

    // Listen to child iframe messages
    window.addEventListener('message', (event) => {
      const data = event && event.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'WERACLE_SENDER_OPEN_UPLOAD') {
        openUploadMode();
      } else if (data.type === 'WERACLE_SENDER_OPEN') {
        openDrawer();
      } else if (data.type === 'WERACLE_SENDER_LOAD_CONTENT') {
        loadContentAndOpen(data.payload || {});
      } else if (data.type === 'WERACLE_SENDER_SYNC_LIST') {
        syncListFromChild(data);
      } else if (data.type === 'WERACLE_SENDER_OPEN_GUIDE') {
        openGuideModal();
      } else if (data.type === 'WERACLE_SENDER_QUERY_STATE') {
        notifyDrawerState();
      }
    });
  }

  function init() {
    injectFontsAndStyles();
    createDom();
    loadFallbackListsFromParent();
    // Detect current mainFrame src if already loaded
    const mf = document.getElementById('mainFrame');
    if (mf && mf.getAttribute('src')) {
      setPageContext(mf.getAttribute('src'));
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.WeracleListSender = {
    setPageContext,
    openDrawer,
    closeDrawer,
    toggleDrawer,
    openUploadMode,
    loadContentAndOpen,
    syncListFromChild,
    openGuideModal,
    closeGuideModal,
    refreshFromParent
  };
})();
