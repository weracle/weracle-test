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
    activeTab: 'all', // 'target' | 'all'
    targetPreset: 'contract',
    searchQuery: '',
    customInsightFilter: '',
    touchInsightFilter: '',
    contactGenderFilter: '',
    contactAgeFilter: '',
    customInsightNames: [],
    pageIndex: 0,
    menuTitle: '',
    hasTargetingRules: false,
    lists: {
      recommended: [],
      all: []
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

  const TOUCH_INSIGHT_CATS = {
    '건강 / 의료': ['종합','진단비','주요치료비','수술비','실손','입원','간병','치매','장기요양','어무디','고당대통','치아','후유장해','기타'],
    '라이프': ['자동차','운전자','바이크','골프','펫보험','태아보험'],
    '노후 / 자산': ['연금','재테크','종신','정기','생활비','주택화재','재물보험']
  };
  const TOUCH_INSIGHT_SET = new Set(Object.values(TOUCH_INSIGHT_CATS).flat());
  const WLS_TARGET_PRESETS = [
    { id: 'contract', label: '계약 고객 전체' },
    { id: 'sangryung', label: '상령일 도래 (30일)' },
    { id: 'birthday', label: '생일 도래 (30일)' },
    { id: 'expiry', label: '만기 도래 (30일)' },
    { id: 'driver', label: '운전 고객' },
    { id: 'pet', label: '반려인 고객' },
    { id: 'sole', label: '개인사업자 고객' },
    { id: 'corp', label: '법인 고객' }
  ];

  function normalizeGenderVal(g, jumin) {
    const s = String(g || '').trim().toLowerCase();
    if (s === '남' || s === '남성' || s === '남자' || s === 'm' || s === 'male') return '남성';
    if (s === '여' || s === '여성' || s === '여자' || s === 'f' || s === 'female') return '여성';
    const j = String(jumin || '').replace(/[^0-9]/g, '');
    if (j.length >= 7) {
      if ('1357'.includes(j[6])) return '남성';
      if ('2468'.includes(j[6])) return '여성';
    }
    return '';
  }

  function normalizeAgeGroupVal(ageGroup, ageRaw, jumin) {
    const ag = String(ageGroup || '').trim();
    if (['20대 미만','20대','30대','40대','50대','60대 이상'].includes(ag)) return ag;
    if (ag) {
      if (ag.includes('미만') || ag.includes('10대')) return '20대 미만';
      if (ag.includes('60') || ag.includes('70') || ag.includes('80') || ag.includes('이상')) return '60대 이상';
      const gm = ag.match(/(\d{2})/);
      if (gm) {
        const gn = parseInt(gm[1], 10);
        if (gn < 20) return '20대 미만';
        if (gn < 30) return '20대';
        if (gn < 40) return '30대';
        if (gn < 50) return '40대';
        if (gn < 60) return '50대';
        return '60대 이상';
      }
    }
    let age = parseInt(String(ageRaw || '').replace(/[^0-9]/g, ''), 10);
    if (isNaN(age) || age <= 0) {
      const j = String(jumin || '').replace(/[^0-9]/g, '');
      if (j.length >= 6) {
        const yy = parseInt(j.slice(0, 2), 10);
        const curYY = new Date().getFullYear() % 100;
        const d7 = j.length >= 7 ? j[6] : '';
        const fullY = '3478'.includes(d7) ? (2000 + yy) : ('1256'.includes(d7) ? (1900 + yy) : (yy <= curYY ? 2000 + yy : 1900 + yy));
        age = new Date().getFullYear() - fullY;
      }
    }
    if (isNaN(age) || age <= 0) return '';
    if (age < 20) return '20대 미만';
    if (age < 30) return '20대';
    if (age < 40) return '30대';
    if (age < 50) return '40대';
    if (age < 60) return '50대';
    return '60대 이상';
  }

  function parseInsightsTokens(raw) {
    if (Array.isArray(raw)) return raw.map(s => String(s || '').trim()).filter(Boolean);
    return String(raw || '').split(/[,/|]/).map(s => s.trim()).filter(Boolean);
  }

  function isWithinDaysMM(mmdd, days) {
    const m = String(mmdd || '').match(/(\d{1,2})[\-\.\/](\d{1,2})/);
    if (!m) return false;
    const now = new Date(); now.setHours(0,0,0,0);
    const y = now.getFullYear();
    let d = new Date(y, parseInt(m[1],10) - 1, parseInt(m[2],10));
    if (d < now) d = new Date(y + 1, parseInt(m[1],10) - 1, parseInt(m[2],10));
    const diff = Math.round((d - now) / 86400000);
    return diff >= 0 && diff <= days;
  }

  function isWithinDaysFull(dateStr, days) {
    const m = String(dateStr || '').match(/(\d{4})[\-\.\/](\d{1,2})[\-\.\/](\d{1,2})/);
    if (!m) return false;
    const now = new Date(); now.setHours(0,0,0,0);
    const d = new Date(parseInt(m[1],10), parseInt(m[2],10) - 1, parseInt(m[3],10));
    const diff = Math.round((d - now) / 86400000);
    return diff >= 0 && diff <= days;
  }

  function isContractCrmRow(r) {
    if (!r) return false;
    const st = String(r['상태'] || '').trim();
    if (st === '체결유지' || st === '계약완료' || st === '유지') return true;
    if (Array.isArray(r['보험가입리스트']) && r['보험가입리스트'].length > 0) return true;
    const gh = r['가입내역'];
    if (Array.isArray(gh) && gh.length > 0) return true;
    if (typeof gh === 'string' && gh.trim().startsWith('[') && gh.trim().length > 2) return true;
    return false;
  }

  function matchWlsTargetPreset(cust, presetId) {
    const r = cust.rawCrm;
    if (presetId === 'contract') return !!cust.isContract;
    if (!r) return false;
    if (presetId === 'sangryung') return isWithinDaysMM(r['상령일'], 30);
    if (presetId === 'birthday') return isWithinDaysMM(r['생일'] || r['생년월일'], 30);
    if (presetId === 'expiry') {
      if (isWithinDaysFull(r['만기일'] || r['갱신일'], 30)) return true;
      const insArr = Array.isArray(r['보험가입리스트']) ? r['보험가입리스트'] : [];
      return insArr.some(i => isWithinDaysFull(i['만기일'] || i['갱신일'], 30));
    }
    if (presetId === 'driver') {
      const drv = String(r['운전여부'] || '').trim().toUpperCase();
      const isNon = drv === '비운전' || drv === '아니오' || drv === '안함' || drv === '무' || drv === 'N' || drv === 'NO' || drv === '-';
      const cleanCar = v => { const s = String(v || '').trim(); return (s === '-' || s === '없음' || s === '무' || s === '해당없음') ? '' : s; };
      const car = [r['차량용도'], r['차량용도_개인용'], r['차량용도_업무용'], r['차량용도_영업용']].map(cleanCar).join('');
      if (car.length > 0) return true;
      if (isNon) return false;
      return drv === '예' || drv === '운전' || drv === '유' || drv === 'Y' || drv.includes('운전');
    }
    if (presetId === 'pet') {
      const pet = String(r['반려동물'] || '').trim().toLowerCase();
      const pn = String(r['동물이름'] || '').trim().toLowerCase();
      return (pet.length > 0 && !['없음','무','n','no','-'].includes(pet)) || (pn.length > 0 && !['없음','무','n','no','-'].includes(pn));
    }
    if (presetId === 'sole') {
      const biz = String(r['사업여부'] || '').trim();
      const job = String(r['직업'] || '').trim();
      if (biz.includes('법인')) return false;
      return biz.includes('개인') || biz === 'Y' || biz === '사업자' || job.includes('자영업') || job.includes('개인사업');
    }
    if (presetId === 'corp') {
      const biz = String(r['사업여부'] || '').trim();
      const cn = String(r['법인명'] || r['법인번호'] || '').trim();
      return biz.includes('법인') || cn.length > 0;
    }
    return false;
  }

  function getBlacklistSet() {
    const set = new Set();
    const ingest = (arr) => {
      if (!Array.isArray(arr)) return;
      arr.forEach(item => {
        const p = normalizePhone(typeof item === 'object' && item ? (item.phone || item['전화번호'] || item['폰번호']) : item);
        if (p) set.add(p);
      });
    };
    try {
      if (Array.isArray(window.crmBlacklistData)) ingest(window.crmBlacklistData);
      ingest(JSON.parse(localStorage.getItem('weracle_crm_blacklist_v1') || '[]'));
      ingest(JSON.parse(localStorage.getItem('weracle_blacklist') || '[]'));
    } catch (_) {}
    return set;
  }

  function getTouchEditedKeySet() {
    const set = new Set();
    try {
      const raw = JSON.parse(localStorage.getItem('weracle_touch_edited_keys') || '[]');
      if (Array.isArray(raw)) raw.forEach(k => { if (k) set.add(String(k)); });
    } catch (_) {}
    return set;
  }

  const CONTACTS_SYSTEM_TRAIT_SET = new Set([
    '핵심지인(VIP)','가끔연락','오랜연락없음','얼굴만아는사이','동창(초/중/고/대)','전·현직장','모임/동호회','이웃/학부모','거래처','카톡선호','전화선호','만남선호','읽씹/소극적','마당발(인맥넓음)','모임총무/회장','결정은배우자가','부모님과상의',
    '미혼','결혼예정','신혼','기혼','돌싱','맞벌이','외벌이','주부','취준/휴직','무자녀','임신/출산예정','영유아','초등','중·고등','성인/취업','건강하심','편찮으심/간병이슈','부모님부양중','함께거주','강아지','고양이','기타반려동물',
    '자가','전세','월세','부모님집','아파트','빌라/다세대','단독주택','오피스텔','이사예정','신규입주','내집마련','대출있음','저축/예적금관심','연금/노후관심','주식/부동산관심','절세/비과세관심','목돈마련중',
    '직장인(사무)','공무원/교사','프리랜서','아르바이트','자영업','법인대표','식당/고기집','카페/베이커리','술집/포차','배달전문','미용실/네일/피부','편의점/소매점','학원/과외','헬스/필라테스','병원/약국','세무/법무','부동산','차량정비/세차','인테리어/설비','건설/현장직','화물/택시/버스','배달/라이더','영업직(외근)',
    '자가용운전','영업용운전','초보운전','장롱면허/비운전','오토바이(출퇴근/배달)','전동킥보드/자전거','해외여행자주','해외출장잦음','해외거주/유학',
    '등산','캠핑','낚시','스키/보드','테니스/배드민턴','러닝/헬스','수영','애주가(자주)','가끔음주','비음주','흡연','비흡연','맛집/카페','여행','육아/교육','패션/뷰티','건강관리/영양제',
    '암가족력','심장/뇌혈관가족력','고혈압/당뇨가족력','치매가족력','혈압/당뇨약복용','갑상선','디스크/관절','수술이력있음','병원자주감','건강함/운동맨','치과자주감/치주질환','임플란트고민/예정','치아건강',
    '보험있음','보험없음','모름(확인필요)','실손있음','실손없음','모름','담당설계사있음','관리못받음(방치)','가족이들어줌','다이렉트/홈쇼핑','관심많음','무관심/귀찮음','거부감있음(보험싫어함)',
    '보장분석완료','보장분석예정'
  ]);
  function isContactsSystemMetaToken(t) {
    const s = String(t || '').trim();
    return !s || s.startsWith('영업온도:') || CONTACTS_SYSTEM_TRAIT_SET.has(s);
  }

  function getSavedCustomInsightMetaNames() {
    const out = [];
    const ingestMeta = (lsKey) => {
      try {
        const raw = JSON.parse(localStorage.getItem(lsKey) || '[]');
        if (Array.isArray(raw)) {
          raw.forEach(item => {
            const nm = typeof item === 'string' ? item.trim() : String((item && (item.name || item.label)) || '').trim();
            if (nm && !TOUCH_INSIGHT_SET.has(nm) && !isContactsSystemMetaToken(nm) && !out.includes(nm)) out.push(nm);
          });
        }
      } catch (_) {}
    };
    ingestMeta('weracle_contact_insights_meta');
    ingestMeta('weracle_custom_insights_v1');
    return out;
  }

  let _wlsMetaHydrated = false;
  async function hydrateCustomInsightsMetaFromSupabase() {
    if (_wlsMetaHydrated) return;
    try {
      const sb = window.sb;
      const uid = window.currentUser && window.currentUser.id;
      if (!sb || !uid) return;
      _wlsMetaHydrated = true;
      let changed = false;
      const { data } = await sb.from('partners_settings').select('value').eq('key', 'contacts_insights_meta_' + uid).maybeSingle();
      if (data && data.value) {
        const parsed = typeof data.value === 'string' ? JSON.parse(data.value) : data.value;
        if (Array.isArray(parsed) && parsed.length > 0) {
          const existing = JSON.parse(localStorage.getItem('weracle_contact_insights_meta') || '[]');
          const byName = new Map((Array.isArray(existing) ? existing : []).filter(m => m && m.name).map(m => [String(m.name).trim(), m]));
          parsed.forEach(m => {
            if (!m || !m.name) return;
            const nm = String(m.name).trim();
            if (!byName.has(nm)) { byName.set(nm, { name: nm, color: m.color || '#0284c7' }); changed = true; }
          });
          if (changed) localStorage.setItem('weracle_contact_insights_meta', JSON.stringify(Array.from(byName.values())));
        }
      }
      const { data: edData } = await sb.from('partners_settings').select('value').eq('key', 'contacts_touch_edited_' + uid).maybeSingle();
      if (edData && edData.value) {
        const parsedEd = typeof edData.value === 'string' ? JSON.parse(edData.value) : edData.value;
        if (Array.isArray(parsedEd) && parsedEd.length > 0) {
          const curEd = new Set(JSON.parse(localStorage.getItem('weracle_touch_edited_keys') || '[]'));
          const before = curEd.size;
          parsedEd.forEach(k => { if (k) curEd.add(String(k)); });
          if (curEd.size !== before) {
            localStorage.setItem('weracle_touch_edited_keys', JSON.stringify(Array.from(curEd)));
            changed = true;
          }
        }
      }
      if (changed) refreshFromParent();
    } catch (_) {}
  }

  function loadFallbackListsFromParent() {
    const blSet = getBlacklistSet();
    const editedTouchSet = getTouchEditedKeySet();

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

    let rawContacts = [];
    if (Array.isArray(window.crmContactsData) && window.crmContactsData.length > 0) {
      rawContacts = window.crmContactsData;
    } else {
      try {
        const unreg = JSON.parse(localStorage.getItem('weracle_unreg_contacts') || '[]');
        const lsCon = JSON.parse(localStorage.getItem('weracle_crm_contacts_v1') || '[]');
        rawContacts = (Array.isArray(unreg) && unreg.length > 0) ? unreg : (Array.isArray(lsCon) ? lsCon : []);
      } catch (_) {}
    }

    const byKey = new Map();
    const mergeInto = (entry) => {
      const ex = byKey.get(entry.key);
      if (!ex) { byKey.set(entry.key, entry); return; }
      if (!ex.gender && entry.gender) ex.gender = entry.gender;
      if (!ex.ageGroup && entry.ageGroup) ex.ageGroup = entry.ageGroup;
      if (!ex.rawCrm && entry.rawCrm) ex.rawCrm = entry.rawCrm;
      if (entry.isContract) ex.isContract = true;
      entry.customInsights.forEach(t => { if (!ex.customInsights.includes(t)) ex.customInsights.push(t); });
      entry.touchInsights.forEach(t => { if (!ex.touchInsights.includes(t)) ex.touchInsights.push(t); });
      ex.insights = [...ex.customInsights, ...ex.touchInsights];
      ex.badge = ex.customInsights[0] || ex.touchInsights[0] || (ex.isContract ? '계약고객' : ex.badge);
    };

    rawContacts.forEach(item => {
      if (!item || typeof item !== 'object') return;
      const name = extractName(item);
      const phone = normalizePhone(extractPhone(item));
      if (!name && !phone) return;
      if (phone && blSet.has(phone)) return;
      const key = phone ? ('p:' + phone) : ('n:' + name.toLowerCase());
      const tokens = parseInsightsTokens(item.insights !== undefined ? item.insights : (item['인사이트'] || item['그룹'] || item.groups || ''));
      const touchInsights = tokens.filter(t => TOUCH_INSIGHT_SET.has(t));
      const customInsights = tokens.filter(t => !TOUCH_INSIGHT_SET.has(t) && !isContactsSystemMetaToken(t));
      mergeInto({
        key,
        name: name || '고객',
        originalName: name || '고객',
        phone,
        gender: normalizeGenderVal(item.gender || item['성별'], ''),
        ageGroup: normalizeAgeGroupVal(item.ageGroup || item['연령대'] || item['나이대'], '', ''),
        touchInsights,
        customInsights,
        insights: [...customInsights, ...touchInsights],
        isContract: false,
        rawCrm: null,
        badge: customInsights[0] || touchInsights[0] || '일반고객',
        badgeBg: '#ffffff',
        badgeCol: '#0369a1'
      });
    });

    rawCrm.forEach(item => {
      if (!item || typeof item !== 'object') return;
      const name = extractName(item);
      const rawPh = extractPhone(item);
      const phone = String(rawPh).trim() === '폰없음' ? '' : normalizePhone(rawPh);
      if (!name && !phone) return;
      if (phone && blSet.has(phone)) return;
      const key = phone ? ('p:' + phone) : ('n:' + name.toLowerCase());
      const legacyTokens = editedTouchSet.has(key) ? [] : parseInsightsTokens(item['터치인사이트'] || '');
      const touchInsights = legacyTokens.filter(t => TOUCH_INSIGHT_SET.has(t));
      const customInsights = legacyTokens.filter(t => !TOUCH_INSIGHT_SET.has(t));
      const isContract = isContractCrmRow(item);
      mergeInto({
        key,
        name: name || '고객',
        originalName: name || '고객',
        phone,
        gender: normalizeGenderVal(item['성별'] || item.gender, item['주민번호']),
        ageGroup: normalizeAgeGroupVal(item['연령대'] || item.ageGroup, item['나이'], item['주민번호']),
        touchInsights,
        customInsights,
        insights: [...customInsights, ...touchInsights],
        isContract,
        rawCrm: item,
        badge: customInsights[0] || touchInsights[0] || (isContract ? '계약고객' : (item['상태'] || '일반고객')),
        badgeBg: '#ffffff',
        badgeCol: isContract ? '#0284c7' : '#0369a1'
      });
    });

    state.lists.all = Array.from(byKey.values());
    const customSet = new Set(getSavedCustomInsightMetaNames());
    state.lists.all.forEach(c => (c.customInsights || []).forEach(n => customSet.add(n)));
    state.customInsightNames = Array.from(customSet);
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

  function getTargetList() {
    if (state.hasTargetingRules) {
      return state.lists.recommended || [];
    }
    return (state.lists.all || []).filter(c => matchWlsTargetPreset(c, state.targetPreset || 'contract'));
  }

  function getActiveRawList() {
    if (state.activeTab === 'target') {
      return getTargetList();
    }
    return state.lists.all || [];
  }

  function getFilteredList() {
    let raw = getActiveRawList();
    if (state.activeTab === 'all') {
      if (state.customInsightFilter) {
        raw = raw.filter(c => Array.isArray(c.customInsights) && c.customInsights.includes(state.customInsightFilter));
      }
      if (state.touchInsightFilter) {
        raw = raw.filter(c => Array.isArray(c.touchInsights) && c.touchInsights.includes(state.touchInsightFilter));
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
      const insHit = (c.insights || []).some(t => t.toLowerCase().includes(q));
      return nameHit || phoneHit || badgeHit || insHit;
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

    const targetCnt = getTargetList().length;
    const allCnt = (state.lists.all || []).length;
    const tabs = [
      { id: 'target', label: `타겟 고객 (${targetCnt})` },
      { id: 'all', label: `전체 고객 (${allCnt})` }
    ];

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
    const allList = state.lists.all || [];
    if (state.activeTab === 'target' && state.hasTargetingRules) {
      const mTitle = state.menuTitle ? escapeHtml(state.menuTitle) : '현재 탭';
      contactFilterHtml = `
        <div id="wls-target-rule-banner" style="width:100%; display:flex; align-items:center; justify-content:space-between; gap:6px; margin-bottom:6px; padding:6px 10px; border-radius:8px; background:#f0f9ff; border:1px solid #bae6fd; color:#0369a1; font-size:11px; font-weight:800;">
          <span>🎯 자동 추천 타겟 적용 중 · ${mTitle}</span>
          <span style="color:#0284c7; font-size:10.5px;">${(state.lists.recommended || []).length}명</span>
        </div>`;
    } else if (state.activeTab === 'target' && !state.hasTargetingRules) {
      contactFilterHtml = `
        <div style="width:100%; display:flex; gap:5px; margin-bottom:6px;">
          <select id="wls-target-preset" style="flex:1; height:29px; border-radius:7px; border:1px solid #bae6fd; background:#f0f9ff; color:#0369a1; font-size:11.5px; font-weight:800; padding:0 8px;">
            ${WLS_TARGET_PRESETS.map(p => {
              const cnt = allList.filter(c => matchWlsTargetPreset(c, p.id)).length;
              return `<option value="${p.id}" ${state.targetPreset === p.id ? 'selected' : ''}>${p.label} (${cnt}명)</option>`;
            }).join('')}
          </select>
        </div>`;
    } else if (state.activeTab === 'all') {
      const customCounts = {};
      const touchCounts = {};
      allList.forEach(c => {
        (c.customInsights || []).forEach(n => { customCounts[n] = (customCounts[n] || 0) + 1; });
        (c.touchInsights || []).forEach(n => { touchCounts[n] = (touchCounts[n] || 0) + 1; });
      });
      const customNames = state.customInsightNames || [];
      const hasAnyFlt = Boolean(state.customInsightFilter || state.touchInsightFilter || state.contactGenderFilter || state.contactAgeFilter);
      const touchOptGroups = Object.entries(TOUCH_INSIGHT_CATS).map(([grp, tags]) =>
        `<optgroup label="${grp}">${tags.map(t => `<option value="${escapeHtml(t)}" ${state.touchInsightFilter === t ? 'selected' : ''}>${escapeHtml(t)}${touchCounts[t] ? ' (' + touchCounts[t] + '명)' : ''}</option>`).join('')}</optgroup>`
      ).join('');
      contactFilterHtml = `
        <div style="width:100%; display:flex; flex-direction:column; gap:5px; margin-bottom:6px;">
          <div style="display:flex; gap:5px;">
            <select id="wls-custom-ins-flt" style="flex:1; min-width:0; height:28px; border-radius:7px; border:1px solid #c7d2fe; background:#eef2ff; color:#4338ca; font-size:11px; font-weight:800; padding:0 6px;">
              <option value="">나만의 인사이트 (${customNames.length})</option>
              ${customNames.map(n => `<option value="${escapeHtml(n)}" ${state.customInsightFilter === n ? 'selected' : ''}>${escapeHtml(n)} (${customCounts[n] || 0}명)</option>`).join('')}
            </select>
            <select id="wls-touch-ins-flt" style="flex:1; min-width:0; height:28px; border-radius:7px; border:1px solid #bae6fd; background:#f0f9ff; color:#0369a1; font-size:11px; font-weight:800; padding:0 6px;">
              <option value="">터치인사이트 전체</option>
              ${touchOptGroups}
            </select>
          </div>
          <div style="display:flex; gap:5px;">
            <select id="wls-contact-gen-flt" style="flex:1; height:27px; border-radius:7px; border:1px solid #cbd5e1; background:#fff; color:#334155; font-size:11px; font-weight:700; padding:0 6px;">
              <option value="">성별 전체</option>
              <option value="남성" ${state.contactGenderFilter === '남성' ? 'selected' : ''}>남성</option>
              <option value="여성" ${state.contactGenderFilter === '여성' ? 'selected' : ''}>여성</option>
            </select>
            <select id="wls-contact-age-flt" style="flex:1; height:27px; border-radius:7px; border:1px solid #cbd5e1; background:#fff; color:#334155; font-size:11px; font-weight:700; padding:0 6px;">
              <option value="">연령대 전체</option>
              ${['20대 미만','20대','30대','40대','50대','60대 이상'].map(a => `<option value="${a}" ${state.contactAgeFilter === a ? 'selected' : ''}>${a}</option>`).join('')}
            </select>
            ${hasAnyFlt ? '<button type="button" id="wls-reset-flt" style="height:27px; padding:0 8px; border-radius:7px; border:1px solid #cbd5e1; background:#f8fafc; color:#475569; font-size:10.5px; font-weight:800; cursor:pointer; white-space:nowrap;">초기화</button>' : ''}
          </div>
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
    const tpEl = document.getElementById('wls-target-preset');
    if (tpEl) tpEl.onchange = () => { state.targetPreset = tpEl.value; state.pageIndex = 0; renderTabs(); renderList(); };
    const cInsEl = document.getElementById('wls-custom-ins-flt');
    if (cInsEl) cInsEl.onchange = () => { state.customInsightFilter = cInsEl.value; state.pageIndex = 0; renderList(); };
    const tInsEl = document.getElementById('wls-touch-ins-flt');
    if (tInsEl) tInsEl.onchange = () => { state.touchInsightFilter = tInsEl.value; state.pageIndex = 0; renderList(); };
    const genFltEl = document.getElementById('wls-contact-gen-flt');
    if (genFltEl) genFltEl.onchange = () => { state.contactGenderFilter = genFltEl.value; state.pageIndex = 0; renderList(); };
    const ageFltEl = document.getElementById('wls-contact-age-flt');
    if (ageFltEl) ageFltEl.onchange = () => { state.contactAgeFilter = ageFltEl.value; state.pageIndex = 0; renderList(); };
    const rstEl = document.getElementById('wls-reset-flt');
    if (rstEl) rstEl.onclick = () => { state.customInsightFilter = ''; state.touchInsightFilter = ''; state.contactGenderFilter = ''; state.contactAgeFilter = ''; state.pageIndex = 0; renderList(); };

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
    loadFallbackListsFromParent();
    hydrateCustomInsightsMetaFromSupabase();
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

    // Always refresh unified all-customers pool from parent (preserving custom/touch insights, gender, ageGroup!)
    loadFallbackListsFromParent();
    if (Array.isArray(msg.recommendedList)) {
      state.lists.recommended = normalizeIncomingList(msg.recommendedList, state.menuTitle || '추천타겟');
    } else {
      state.lists.recommended = [];
    }

    if (state.hasTargetingRules) {
      state.activeTab = 'target';
      if (msg.resetSelection) {
        state.selectedMap.clear();
        state.lists.recommended.slice(0, PAGE_SIZE).forEach(c => state.selectedMap.set(c.key, c));
      }
    } else {
      if (msg.resetSelection) {
        state.selectedMap.clear();
      }
      if (state.activeTab !== 'target' && state.activeTab !== 'all') {
        state.activeTab = 'all';
      }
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
        state.activeTab = 'all';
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
