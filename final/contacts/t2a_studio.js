/* ===== T2-A SOFT PASTEL MODE SWITCHER + CLASSIFICATION CONTROL STUDIO ===== */
(function () {
  // 터치인사이트 분류 8개 타일 -> 각 타일 클릭 시 안에서 2~5개 세부 항목 바로 선택 -> 터치 전략 24개 자동 매칭
  const TAXONOMY_8 = [
    {
      id: 'cat2', num: 1, name: '결혼 · 신혼', short: '결혼·신혼', icon: '💍', color: '#ec4899',
      groups: [
        { title: '결혼 · 신혼', tags: ['결혼예정', '신혼'] }
      ]
    },
    {
      id: 'cat2_preg', num: 2, name: '임신 · 출산', short: '임신·출산', icon: '🤰', color: '#f43f5e',
      groups: [
        { title: '임신 · 출산', tags: ['임신 · 출산'] }
      ]
    },
    {
      id: 'cat2_child', num: 3, name: '육아 · 자녀 · 간병', short: '육아·간병', icon: '👨‍👩‍👧', color: '#db2777',
      groups: [
        { title: '육아 · 자녀 · 간병', tags: ['육아 · 자녀', '부모님 간병'] }
      ]
    },
    {
      id: 'cat3', num: 2, name: '사업 · 자산 · 보험', short: '사업·자산', icon: '💼', color: '#d97706',
      groups: [
        { title: '사업 · 자산 · 보험', tags: ['자영업', '법인대표', '부동산 · 내집마련', '연금 · 절세 관심', '점검 · 방치 고객'] }
      ]
    },
    {
      id: 'cat4', num: 3, name: '운전 · 이동', short: '운전·이동', icon: '🚗', color: '#0284c7',
      groups: [
        { title: '운전 · 이동', tags: ['운전 고객', '화물/트럭', '영업용/택시', '고연령 운전', '이륜차'] }
      ]
    },
    {
      id: 'cat5', num: 4, name: '반려 · 일상', short: '반려·일상', icon: '🐾', color: '#059669',
      groups: [
        { title: '반려 · 일상', tags: ['강아지', '고양이', '여행', '맛집 · 카페', '패션 · 뷰티'] }
      ]
    },
    {
      id: 'cat7', num: 5, name: '건강', short: '건강', icon: '🩺', color: '#e11d48',
      groups: [
        { title: '건강', tags: ['건강 · 영양제', '건강이슈 (유병자)', '가족력'] }
      ]
    },
    {
      id: 'cat6', num: 6, name: '구기 · 라켓', short: '구기·라켓', icon: '🎾', color: '#7c3aed',
      groups: [
        { title: '구기 · 라켓', tags: ['축구', '농구', '테니스', '배드민턴'] }
      ]
    },
    {
      id: 'cat8', num: 7, name: '다이어트 · 운동', short: '다이어트·운동', icon: '🏃', color: '#0ea5e9',
      groups: [
        { title: '다이어트 · 운동', tags: ['다이어트', '헬스', '러닝', '수영'] }
      ]
    },
    {
      id: 'cat9', num: 8, name: '골프 · 아웃도어', short: '골프·아웃도어', icon: '⛳', color: '#16a34a',
      groups: [
        { title: '골프 · 아웃도어', tags: ['골프', '등산', '캠핑', '낚시', '스키 · 보드'] }
      ]
    }
  ];

  // 기존 고객 시트에 남아 있을 수 있는 구(legacy) 세부 태그가 '나만의 인사이트'로 섞이지 않도록 보호
  const LEGACY_SYSTEM_TRAIT_SET = new Set([
    '결혼 · 신혼','결혼예정 · 신혼','출산 · 육아 · 자녀','출산 · 자녀','이사 · 내집마련','운동 · 레저','다이어트 · 헬스','등산 · 캠핑','낚시 · 스키 · 레저','구기 · 라켓','헬스 · 러닝','반려인','여행 · 맛집','건강이슈 · 가족력',
    '핵심지인(VIP)','가끔연락','오랜연락없음','얼굴만아는사이','동창(초/중/고/대)','전·현직장','모임/동호회','이웃/학부모','거래처',
    '카톡선호','전화선호','만남선호','읽씹/소극적','마당발(인맥넓음)','모임총무/회장','결정은배우자가','부모님과상의',
    '미혼','기혼','돌싱','맞벌이','외벌이','주부','취준/휴직','무자녀','임신/출산예정','영유아','초등','중·고등','성인/취업','건강하심','편찮으심/간병이슈','부모님부양중','함께거주',
    '자가','전세','월세','부모님집','아파트','빌라/다세대','단독주택','오피스텔','이사예정','신규입주','내집마련','대출있음','저축/예적금관심','연금/노후관심','주식/부동산관심','절세/비과세관심','목돈마련중',
    '직장인(사무)','공무원/교사','프리랜서','아르바이트','식당/고기집','카페/베이커리','술집/포차','배달전문','미용실/네일/피부','편의점/소매점','학원/과외','헬스/필라테스','병원/약국','세무/법무','부동산','차량정비/세차',
    '인테리어/설비','건설/현장직','화물/택시/버스','배달/라이더','영업직(외근)',
    '자가용운전','영업용운전','초보운전','장롱면허/비운전','오토바이(출퇴근/배달)','전동킥보드/자전거','기타반려동물',
    '스키/보드','테니스/배드민턴','러닝/헬스','맛집/카페','해외여행자주','해외출장잦음','해외거주/유학',
    '애주가(자주)','가끔음주','비음주','흡연','비흡연','육아/교육','패션/뷰티','건강관리/영양제',
    '암가족력','심장/뇌혈관가족력','고혈압/당뇨가족력','치매가족력','혈압/당뇨약복용','갑상선','디스크/관절','수술이력있음','병원자주감',
    '건강함/운동맨','치과자주감/치주질환','임플란트고민/예정','치아건강',
    '보험있음','보험없음','모름(확인필요)','실손있음','실손없음','모름','담당설계사있음','관리못받음(방치)','가족이들어줌','다이렉트/홈쇼핑','관심많음','무관심/귀찮음','거부감있음(보험싫어함)'
  ]);

  // Reverse lookup: tag -> { cat, group }
  const TAG_LOOKUP = new Map();
  TAXONOMY_8.forEach(cat => {
    cat.groups.forEach(g => {
      g.tags.forEach(t => TAG_LOOKUP.set(t, { cat, group: g.title }));
    });
  });

  // 고객 유형 (터치 전략과 1:1 통일 — 9개, 세부 태그 자동 매칭)
  const CUSTOMER_TYPE_TABS = [
    { id: 'all', label: '고객 유형 (9)' }
  ];
  const SMART_TRAIT_BUTTONS = [
    { id: 'life_newlywed', tab: 'all', ico: '💍', title: '결혼 · 신혼', sub: '결혼예정 · 신혼', tags: ['결혼 · 신혼', '결혼예정 · 신혼', '결혼예정', '신혼'] },
    { id: 'preg', tab: 'all', ico: '🤰', title: '임신 · 출산', sub: '임신 · 출산예정 · 태아', tags: ['임신 · 출산', '임신/출산예정'] },
    { id: 'child', tab: 'all', ico: '🍼', title: '육아 · 자녀', sub: '영유아 · 초중고 · 육아', tags: ['육아 · 자녀', '출산 · 육아 · 자녀', '출산 · 자녀', '육아/교육', '영유아', '초등', '중·고등'] },
    { id: 'care', tab: 'all', ico: '🩺', title: '부모님 간병', sub: '간병이슈 · 부양중', tags: ['부모님 간병', '편찮으심/간병이슈', '부모님부양중'] },
    { id: 'sole', tab: 'all', ico: '🏪', title: '자영업', sub: '매장 · 요식 · 개인사업', tags: ['자영업', '식당/고기집', '카페/베이커리', '술집/포차', '배달전문', '미용실/네일/피부', '편의점/소매점'] },
    { id: 'corp', tab: 'all', ico: '🏢', title: '법인대표', sub: '법인 사업자', tags: ['법인대표'] },
    { id: 'move', tab: 'all', ico: '🏠', title: '부동산 · 내집마련', sub: '부동산 · 이사 · 자가 · 대출', tags: ['부동산 · 내집마련', '이사 · 내집마련', '부동산', '주식/부동산관심', '이사예정', '신규입주', '내집마련', '자가', '대출있음'] },
    { id: 'asset', tab: 'all', ico: '💰', title: '연금 · 절세 관심', sub: '노후 · 비과세', tags: ['연금 · 절세 관심', '연금/노후관심', '절세/비과세관심'] },
    { id: 'neglect', tab: 'all', ico: '📋', title: '점검 · 방치 고객', sub: '관리방치 · 미확인 · 다이렉트', tags: ['점검 · 방치 고객', '관리못받음(방치)', '보험없음', '모름(확인필요)', '실손없음', '다이렉트/홈쇼핑'] }
  ];

  // 생활 · 관심사 (7) + 취미 · 레저 (8) = 15개 (세부 체크 값 자동 매칭)
  const LIFE_TYPE_TABS = [
    { id: 'life', label: '생활 · 관심사 (7)' },
    { id: 'hobby', label: '취미 · 레저 (8)' }
  ];
  const LIFE_TRAIT_BUTTONS = [
    // 생활 · 관심사 (7)
    { id: 'driver', tab: 'life', ico: '🚗', title: '운전 고객', sub: '일반 · 화물 · 영업용 · 고연령', tags: ['운전 고객', '화물/트럭', '영업용/택시', '고연령 운전', '자가용운전', '영업용운전', '초보운전'] },
    { id: 'bike', tab: 'life', ico: '🛵', title: '이륜차', sub: '오토바이 · 킥보드', tags: ['이륜차', '오토바이(출퇴근/배달)', '전동킥보드/자전거'] },
    { id: 'pet', tab: 'life', ico: '🐾', title: '반려인', sub: '강아지 · 고양이', tags: ['반려인', '강아지', '고양이', '기타반려동물'] },
    { id: 'life_travel', tab: 'life', ico: '✈️', title: '여행 · 맛집', sub: '여행 · 맛집 · 카페', tags: ['여행 · 맛집', '여행', '맛집 · 카페', '맛집/카페', '해외여행자주', '해외출장잦음', '해외거주/유학'] },
    { id: 'life_beauty', tab: 'life', ico: '✨', title: '패션 · 뷰티', sub: '패션 · 뷰티 관심', tags: ['패션 · 뷰티', '패션/뷰티'] },
    { id: 'life_wellness', tab: 'life', ico: '🥗', title: '건강 · 영양제', sub: '일반 건강관리 · 영양제', tags: ['건강 · 영양제', '건강관리/영양제', '건강함/운동맨'] },
    { id: 'life_health', tab: 'life', ico: '💊', title: '건강이슈 · 가족력', sub: '유병자 · 가족력', tags: ['건강이슈 · 가족력', '건강이슈 (유병자)', '가족력', '암가족력', '심장/뇌혈관가족력', '고혈압/당뇨가족력', '치매가족력', '혈압/당뇨약복용', '갑상선', '디스크/관절', '수술이력있음', '병원자주감'] },
    // 취미 · 레저 (8)
    { id: 'hobby_golf', tab: 'hobby', ico: '⛳', title: '골프', sub: '필드 · 스크린 · 골프보험', tags: ['골프'] },
    { id: 'hobby_ball', tab: 'hobby', ico: '🎾', title: '구기 · 라켓', sub: '축구 · 농구 · 테니스 · 배드민턴', tags: ['구기 · 라켓', '축구', '농구', '테니스', '배드민턴', '테니스/배드민턴'] },
    { id: 'hobby_diet', tab: 'hobby', ico: '🥗', title: '다이어트', sub: '식단 · 체중관리', tags: ['다이어트', '다이어트 · 헬스'] },
    { id: 'hobby_fitness', tab: 'hobby', ico: '🏃', title: '헬스 · 러닝', sub: '헬스 · 러닝 · 수영', tags: ['헬스 · 러닝', '헬스', '러닝', '수영', '러닝/헬스', '헬스/필라테스', '다이어트 · 헬스'] },
    { id: 'hobby_hiking', tab: 'hobby', ico: '⛰️', title: '등산', sub: '산행 · 트레킹', tags: ['등산', '등산 · 캠핑'] },
    { id: 'hobby_camp', tab: 'hobby', ico: '⛺', title: '캠핑', sub: '오토캠핑 · 백패킹', tags: ['캠핑', '등산 · 캠핑'] },
    { id: 'hobby_fish', tab: 'hobby', ico: '🎣', title: '낚시', sub: '바다 · 민물 낚시', tags: ['낚시', '낚시 · 스키 · 레저'] },
    { id: 'hobby_ski', tab: 'hobby', ico: '⛷️', title: '스키 · 보드', sub: '겨울 스키 · 스노보드', tags: ['스키 · 보드', '스키/보드', '낚시 · 스키 · 레저'] }
  ];

  const ALL_TYPE_BUTTONS = [...SMART_TRAIT_BUTTONS, ...LIFE_TRAIT_BUTTONS];
  const SMART_TRAIT_ID_SET = new Set(SMART_TRAIT_BUTTONS.map(b => b.id));
  const LIFE_TRAIT_ID_SET = new Set(LIFE_TRAIT_BUTTONS.map(b => b.id));

  window.isT2ASystemTraitTag = function (tag) {
    return TAG_LOOKUP.has(tag) || LEGACY_SYSTEM_TRAIT_SET.has(tag);
  };

  window.getSmartTraitLabel = function (tid) {
    const found = ALL_TYPE_BUTTONS.find(b => b.id === tid);
    return found ? `${found.ico} ${found.title}` : tid;
  };

  function matchesSingleSmartTrait(c, def) {
    const set = new Set(c.insights || []);
    if (def.tags.some(t => set.has(t))) return true;
    // Also reflect CRM weraclecrm fields (운전/이륜차/반려동물/개인사업자/법인) so contract customers are never missed in 일반정보
    if (def.id === 'driver' || def.id === 'bike' || def.id === 'pet' || def.id === 'sole' || def.id === 'corp') {
      const r = typeof findCrmRecordForContact === 'function' ? findCrmRecordForContact(c) : null;
      if (r) {
        if (def.id === 'driver' && (r['운전여부'] === '예' || Boolean(r['차량용도']))) return true;
        if (def.id === 'bike' && (String(r['차량용도'] || '').includes('바이크') || String(r['차량용도'] || '').includes('이륜차'))) return true;
        if (def.id === 'pet' && Boolean(r['반려동물'] || r['동물이름'])) return true;
        if (def.id === 'sole' && r['사업여부'] === '개인사업자') return true;
        if (def.id === 'corp' && (r['사업여부'] === '법인' || r['사업여부'] === '법인대표')) return true;
      }
    }
    return false;
  }

  window.matchesSmartTraits = function (c, smartTraitSet) {
    for (const tid of smartTraitSet) {
      const def = ALL_TYPE_BUTTONS.find(b => b.id === tid);
      if (def && !matchesSingleSmartTrait(c, def)) return false;
    }
    return true;
  };

  window.toggleSmartTrait = function (tid) {
    if (!state.filters.smartTraits) state.filters.smartTraits = new Set();
    if (state.filters.smartTraits.has(tid)) state.filters.smartTraits.delete(tid);
    else state.filters.smartTraits.add(tid);
    state.page = 0;
    renderAll();
  };

  // ===== PROBABILITY ENGINE (연락 확률 / 가입 확률 / 거절 우려 + 자동 공략 등급) =====
  function hasAnyProb(c) {
    return Boolean(c && (c.contactProb || c.signupProb || c.rejectProb));
  }

  function evaluateProbGrade(c) {
    if (!hasAnyProb(c)) {
      return { id: 'unset', grade: 'unset', label: '미체크', short: '미체크', badgeCls: 't2a-b-amber', bg: '#f8fafc', border: '#cbd5e1', color: '#64748b' };
    }
    if (c.rejectProb === '높음') {
      return { id: 'D', grade: 'D', label: '거절 주의', short: '거절주의', badgeCls: 't2a-b-rose', bg: '#fff7ed', border: '#fdba74', color: '#c2410c' };
    }
    if (c.signupProb === '높음') {
      return { id: 'A', grade: 'A', label: '상품 제안 가능', short: '상품제안', badgeCls: 't2a-b-rose', bg: '#fff1f2', border: '#fda4af', color: '#be123c' };
    }
    if (c.contactProb === '높음') {
      return { id: 'B', grade: 'B', label: '보험 상담 가능', short: '보험상담', badgeCls: 't2a-b-mint', bg: '#ecfdf5', border: '#6ee7b7', color: '#047857' };
    }
    return { id: 'C', grade: 'C', label: '관계 쌓기 우선', short: '관계쌓기', badgeCls: 't2a-b-amber', bg: '#fefce8', border: '#fde047', color: '#a16207' };
  }

  function applyProbGradeDirect(c, grade) {
    if (!c) return;
    if (grade === 'A') {
      c.contactProb = '높음'; c.signupProb = '높음'; c.rejectProb = '낮음';
    } else if (grade === 'B') {
      c.contactProb = '높음'; c.signupProb = '보통'; c.rejectProb = '낮음';
    } else if (grade === 'C') {
      c.contactProb = '보통'; c.signupProb = '낮음'; c.rejectProb = '낮음';
    } else if (grade === 'D') {
      c.contactProb = '낮음'; c.signupProb = '낮음'; c.rejectProb = '높음';
    } else {
      c.contactProb = ''; c.signupProb = ''; c.rejectProb = '';
    }
  }

  window.getProbGradeId = function (c) {
    return evaluateProbGrade(c).id;
  };

  window.getProbGradeShort = function (c) {
    return evaluateProbGrade(c).short;
  };

  const PROB_FILTER_LABELS = {
    'grade:A': '상품 제안 가능',
    'grade:B': '보험 상담 가능',
    'grade:C': '관계 쌓기 우선',
    'grade:D': '거절 주의',
    'contact:높음': '연락 확률 높음',
    'signup:높음': '가입 확률 높음',
    'reject:높음': '거절 우려 높음',
    'unset': '영업 온도 미체크'
  };

  window.getProbFilterLabel = function (pf) {
    return PROB_FILTER_LABELS[pf] || pf;
  };

  window.matchesProbFilter = function (c, pf) {
    if (!pf) return true;
    if (pf === 'unset') return !hasAnyProb(c);
    if (pf.startsWith('grade:')) return evaluateProbGrade(c).id === pf.slice(6);
    if (pf === 'contact:높음') return c.contactProb === '높음';
    if (pf === 'signup:높음') return c.signupProb === '높음';
    if (pf === 'reject:높음') return c.rejectProb === '높음';
    return true;
  };

  window.toggleProbFilter = function (pf) {
    state.filters.probFilter = state.filters.probFilter === pf ? '' : pf;
    state.page = 0;
    renderAll();
  };

  window.getContactPipelineStatus = function (c) {
    const r = typeof findCrmRecordForContact === 'function' ? findCrmRecordForContact(c) : null;
    return r ? String(r['상태'] || '').trim() : '';
  };

  window.matchesPipelineFilter = function (c, val) {
    if (!val) return true;
    const st = window.getContactPipelineStatus(c);
    if (val === '계약전전체') return Boolean(st && st !== '체결유지');
    return st === val;
  };

  window.togglePipelineFilter = function (val) {
    state.filters.pipelineStatus = state.filters.pipelineStatus === val ? '' : val;
    state.page = 0;
    renderAll();
  };

  let _t2aSheetSyncTimer = null;
  window._t2aPendingSheetSync = false;
  function flushT2ASheetSync() {
    if (!window._t2aPendingSheetSync) return;
    clearTimeout(_t2aSheetSyncTimer);
    _t2aSheetSyncTimer = null;
    window._t2aPendingSheetSync = false;
    if (typeof persistContacts === 'function') {
      try { persistContacts(true); } catch (_) {}
    }
  }
  window.flushT2ASheetSync = flushT2ASheetSync;
  let _bgRenderTimer = null;
  function scheduleBackgroundRenderAll(skipT2aSync) {
    clearTimeout(_bgRenderTimer);
    _bgRenderTimer = setTimeout(() => {
      _bgRenderTimer = null;
      window._t2aSkipNextStudioSync = Boolean(skipT2aSync);
      try { if (typeof renderAll === "function") renderAll(); } finally { window._t2aSkipNextStudioSync = false; }
    }, 160);
  }

  function persistT2AContacts() {
    if (typeof persistContacts !== 'function') return;
    persistContacts(false);
    window._t2aPendingSheetSync = true;
    clearTimeout(_t2aSheetSyncTimer);
    _t2aSheetSyncTimer = setTimeout(() => {
      flushT2ASheetSync();
    }, 700);
  }

  window.addEventListener('pagehide', flushT2ASheetSync);
  window.addEventListener('beforeunload', flushT2ASheetSync);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushT2ASheetSync();
  });

  const LS_SKIP_HOME = 'weracle_contacts_skip_home';
  const LS_LAST_TAB = 'weracle_contacts_last_tab';

  function getInitialWorkTab() {
    try {
      const urlTab = new URLSearchParams(location.search).get('tab');
      if (urlTab && ['home', 'register', 'contractReg', 'view', 'control'].includes(urlTab)) return urlTab;
      if (localStorage.getItem(LS_SKIP_HOME) === '1') {
        const saved = localStorage.getItem(LS_LAST_TAB);
        if (saved && ['register', 'contractReg', 'view', 'control'].includes(saved)) return saved;
        return 'view';
      }
    } catch (_) {}
    return 'home';
  }

  const t2aState = {
    workTab: getInitialWorkTab(), // 'home' | 'register' | 'view' | 'control'
    viewSubTab: 'general',        // 'general' | 'contract'
    regSubTab: 'basic',           // 'basic' | 'detail' | 'policy'
    profKey: null,
    profTouchTab: 'health',
    profTab: 'detail', // 'detail' | 'insight' | 'policy'
    conMenu: 'all',    // 'all' | 'pipeline' | 'care' | 'company' | 'trait'
    conScope: 'all',   // 'all' | 'post' | 'pre'
    conStatus: '',
    conCare: '',
    conCompTab: '손해보험',
    conInsClass: '',
    conCompany: '',
    conInsQuery: '',
    conTrait: '',
    controlTab: 'home',      // 'home' | 'unset' | 'all' | 'single'
    lookupMenu: 'all',       // 'all' | 'gender' | 'age' | 'prob' | 'traits' | 'life' | 'insight' | 'touch'
    lookupTouchTab: 'health',
    lookupCustomerTab: 'family',
    lookupLifeTab: 'drive',
    coachKey: null,
    coachCatId: 'cat2',
    quickMode: null,         // 'gender' | 'age' | 'prob' | 'analysis' | 'blacklist' | 'cat1'..'cat8' | 'touch' | 'custom'
    quickOnlyUnset: true,
    quickBlacklistTab: 'active',
    quickSelectedTopic: '운전자',
    quickSelectedCustom: '핵심지인(VIP)',
    // All-Customers Inline Batch Assign (A3-4: 3그룹 스위치 + 우측 블랙 + 대형 플러스 버튼)
    abGroup: 'basic',
    abCat: 'gender',
    abSubIdx: 0,
    abTouchTab: 'health',
    abTagAction: 'add',
    abBlTab: 'active',
    abOnlyUnset: false,
    abSearch: '',
    abSelected: new Set()
  };

  function getAnalysisVal(c) {
    if (!c) return '';
    if (c.analysisStatus) return c.analysisStatus;
    const ins = c.insights || [];
    if (ins.includes('보장분석완료')) return '완료';
    if (ins.includes('보장분석예정')) return '예정';
    return '';
  }

  function setAnalysisVal(c, val) {
    if (!c) return;
    c.analysisStatus = (c.analysisStatus === val) ? '' : val;
    c.insights = (c.insights || []).filter(x => x !== '보장분석완료' && x !== '보장분석예정');
    if (c.analysisStatus === '완료') c.insights.push('보장분석완료');
    else if (c.analysisStatus === '예정') c.insights.push('보장분석예정');
  }

  function isUnorganized(c) {
    const hasNonProdInsight = (c.insights || []).some(t => !TOUCH_INSIGHT_SET.has(t));
    return !c.gender || !c.ageGroup || !hasNonProdInsight;
  }

  // ===== CHARACTER SVG BUILDER =====
  function buildCharacterSvg(gender, age) {
    if (!gender || !age) {
      const bg = gender === '여성' ? '#fdf2f8' : (gender === '남성' ? '#eff6ff' : '#f1f5f9');
      const sil = gender === '여성' ? '#f9a8d4' : (gender === '남성' ? '#93c5fd' : '#cbd5e1');
      const silDark = gender === '여성' ? '#ec4899' : (gender === '남성' ? '#0ea5e9' : '#64748b');
      const hairHint = gender === '여성' ? `<path d="M56 76 C52 38, 148 38, 144 76 L150 132 C134 142, 66 142, 50 132 Z" fill="${sil}" opacity="0.58"/>` : '';
      return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
        <circle cx="100" cy="100" r="100" fill="${bg}"/>
        <circle cx="100" cy="100" r="84" fill="none" stroke="${sil}" stroke-width="2" stroke-dasharray="6 6" opacity="0.72"/>
        ${hairHint}
        <path d="M36 200 C42 152, 68 140, 100 140 C132 140, 158 152, 164 200 Z" fill="${sil}" opacity="0.78"/>
        <circle cx="100" cy="86" r="36" fill="${sil}" opacity="0.92"/>
        <circle cx="100" cy="86" r="36" fill="none" stroke="${silDark}" stroke-width="2" opacity="0.22"/>
      </svg>`;
    }
    const normAge = age === '20대 미만' ? '20대' : age;
    const specs = {
      '남성|20대': { bg: '#bae6fd', skin: '#ffe0c4', hair: '#1e293b', shirt: '#0ea5e9', accent: '#ffffff', style: 'hoodie', glasses: false, hs: 'm20' },
      '남성|30대': { bg: '#bfdbfe', skin: '#f8d7b6', hair: '#1e293b', shirt: '#2563eb', accent: '#ffffff', style: 'blazer', glasses: false, hs: 'm30' },
      '남성|40대': { bg: '#c7d2fe', skin: '#f3cfa8', hair: '#1f2937', shirt: '#1e3a8a', accent: '#38bdf8', style: 'suitTie', glasses: 'rect', hs: 'm40' },
      '남성|50대': { bg: '#cbd5e1', skin: '#efc8a0', hair: '#475569', shirt: '#334155', accent: '#f59e0b', style: 'suitTie', glasses: 'rect', hs: 'm50' },
      '남성|60대 이상': { bg: '#dbeafe', skin: '#f0cbb0', hair: '#cbd5e1', shirt: '#0f766e', accent: '#fef3c7', style: 'vest', glasses: 'round', hs: 'm60' },
      '여성|20대': { bg: '#fecdd3', skin: '#ffe7d1', hair: '#4a2c1d', shirt: '#fb7185', accent: '#ffffff', style: 'vneck', glasses: false, hs: 'f20' },
      '여성|30대': { bg: '#fbcfe8', skin: '#ffe2c7', hair: '#3b2416', shirt: '#ec4899', accent: '#fff1f2', style: 'vneck', glasses: false, hs: 'f30' },
      '여성|40대': { bg: '#ddd6fe', skin: '#fbd9bc', hair: '#2e1f17', shirt: '#7c3aed', accent: '#fde68a', style: 'vneck', glasses: false, hs: 'f40' },
      '여성|50대': { bg: '#fed7aa', skin: '#f7d3b4', hair: '#4b3629', shirt: '#c2410c', accent: '#fef08a', style: 'scarf', glasses: 'round', hs: 'f50' },
      '여성|60대 이상': { bg: '#bbf7d0', skin: '#f6d5bc', hair: '#d1d5db', shirt: '#059669', accent: '#ffffff', style: 'pearl', glasses: 'round', hs: 'f60' }
    };
    const s = specs[`${gender}|${normAge}`] || specs['남성|30대'];
    const isF = gender === '여성';
    let hairBack = '';
    if (s.hs === 'f20') hairBack = `<path d="M50 86 C46 34, 154 34, 150 86 L158 164 C138 176, 62 176, 42 164 Z" fill="${s.hair}"/>`;
    else if (s.hs === 'f30') hairBack = `<path d="M52 86 C48 36, 152 36, 148 86 L154 146 C138 156, 62 156, 46 146 Z" fill="${s.hair}"/>`;
    else if (s.hs === 'f40') hairBack = `<path d="M54 88 C52 38, 148 38, 146 88 C148 118, 138 134, 128 134 L72 134 C62 134, 52 118, 54 88 Z" fill="${s.hair}"/>`;
    else if (s.hs === 'f50' || s.hs === 'f60') hairBack = `<circle cx="100" cy="80" r="48" fill="${s.hair}"/><circle cx="58" cy="106" r="17" fill="${s.hair}"/><circle cx="142" cy="106" r="17" fill="${s.hair}"/>`;

    let outfit = `<path d="M32 200 C40 150, 68 140, 100 140 C132 140, 160 150, 168 200 Z" fill="${s.shirt}"/>`;
    if (s.style === 'suitTie') outfit += `<polygon points="82,141 100,184 118,141" fill="#fff"/><polygon points="96,146 104,146 106,184 100,192 94,184" fill="${s.accent}"/>`;
    else if (s.style === 'blazer') outfit += `<polygon points="84,142 100,178 116,142" fill="#fff"/>`;
    else if (s.style === 'hoodie') outfit += `<path d="M78 143 Q100 162 122 143" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`;
    else if (s.style === 'vest') outfit += `<polygon points="82,141 100,172 118,141" fill="${s.accent}"/>`;
    else if (s.style === 'scarf') outfit += `<path d="M72 144 Q100 166 128 144 Q122 172 100 172 Q78 172 72 144 Z" fill="${s.accent}"/>`;
    else if (s.style === 'pearl') outfit += `<path d="M80 142 Q100 166 120 142" fill="#ecfdf5"/><circle cx="88" cy="150" r="3" fill="#fff"/><circle cx="100" cy="155" r="3" fill="#fff"/><circle cx="112" cy="150" r="3" fill="#fff"/>`;
    else outfit += `<path d="M80 142 Q100 164 120 142" fill="#fff" opacity="0.9"/>`;

    const hairTop = isF
      ? `<path d="M56 84 C58 42, 142 42, 144 84 C132 64, 114 58, 96 62 C78 66, 64 72, 56 84 Z" fill="${s.hair}"/>`
      : `<path d="M58 80 C60 42, 140 42, 142 80 C130 60, 112 56, 100 56 C86 56, 68 62, 58 80 Z" fill="${s.hair}"/>`;

    let glassesSvg = '';
    if (s.glasses === 'rect') glassesSvg = `<g stroke="#1e293b" stroke-width="2.8" fill="rgba(255,255,255,0.2)"><rect x="68" y="88" width="24" height="15" rx="5"/><rect x="108" y="88" width="24" height="15" rx="5"/><line x1="92" y1="95" x2="108" y2="95"/></g>`;
    else if (s.glasses === 'round') glassesSvg = `<g stroke="#475569" stroke-width="2.4" fill="rgba(255,255,255,0.22)"><circle cx="80" cy="96" r="11.5"/><circle cx="120" cy="96" r="11.5"/><line x1="91.5" y1="96" x2="108.5" y2="96"/></g>`;

    return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
      <circle cx="100" cy="100" r="100" fill="${s.bg}"/>
      ${hairBack}${outfit}
      <rect x="86" y="124" width="28" height="24" rx="12" fill="${s.skin}"/>
      <circle cx="100" cy="94" r="41" fill="${s.skin}"/>
      <circle cx="74" cy="106" r="6" fill="#fda4af" opacity="0.42"/>
      <circle cx="126" cy="106" r="6" fill="#fda4af" opacity="0.42"/>
      <circle cx="80" cy="96" r="4.3" fill="#0f172a"/><circle cx="120" cy="96" r="4.3" fill="#0f172a"/>
      ${glassesSvg}
      <path d="M87 114 Q100 125 113 114" stroke="${isF ? '#e11d48' : '#9a3412'}" stroke-width="3.2" fill="none" stroke-linecap="round"/>
      ${hairTop}
    </svg>`;
  }

  // ===== MODE SWITCHING (3-PILLAR + SUB-TABS: 조회[일반/계약] · 등록[기본/상세/보험계약] · 분류) =====
  window.getT2AWorkTab = function () {
    return t2aState.workTab;
  };

  window.toggleT2ASkipHome = function (checked) {
    try { localStorage.setItem(LS_SKIP_HOME, checked ? '1' : '0'); } catch (_) {}
    if (typeof showToast === 'function') {
      showToast(checked ? '다음부터 마지막으로 연 탭으로 바로 열립니다.' : '다음부터 첫 화면(3개 메뉴 선택)이 열립니다.');
    }
  };

  window.switchT2AViewSubTab = function (sub) {
    t2aState.viewSubTab = sub;
    window.syncT2AStudioUI();
  };

  window.switchT2ARegSubTab = function (sub) {
    t2aState.regSubTab = sub;
    window.syncT2AStudioUI();
    if (sub === 'basic') setTimeout(() => document.getElementById('regTabName')?.focus(), 50);
    if (sub === 'policy') setTimeout(() => document.getElementById('regPolicySearch')?.focus(), 50);
  };

  window.renderT2APolicyPickList = function () {
    const box = document.getElementById('regPolicyPickList');
    if (!box || typeof state === 'undefined') return;
    const q = (document.getElementById('regPolicySearch')?.value || '').trim().toLowerCase();
    const list = (state.contacts || []).filter(c => {
      if (!q) return true;
      return String(c.name || '').toLowerCase().includes(q) || String(c.phone || '').replace(/[^0-9]/g, '').includes(q.replace(/[^0-9]/g, ''));
    }).slice(0, 40);
    if (!list.length) {
      box.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:30px 10px;color:#94a3b8;font-size:13px;font-weight:700;">일치하는 고객이 없습니다. 오른쪽 위 [신규 고객 계약 바로 등록]을 이용해 보세요.</div>';
      return;
    }
    box.innerHTML = list.map(c => {
      const crm = typeof getContractCustomerInfo === 'function' ? getContractCustomerInfo(c.phone, c.name, c._crmId) : null;
      const isCon = !!(crm && crm.isContract);
      const safeName = escapeHtml(c.name || '').replace(/'/g, "\\'");
      const safePhone = escapeHtml(c.phone || '').replace(/'/g, "\\'");
      const safeGender = escapeHtml(c.gender || '').replace(/'/g, "\\'");
      const safeUid = escapeHtml(c.uid || '').replace(/'/g, "\\'");
      const safeCrmId = escapeHtml((crm && crm.id) || c._crmId || '').replace(/'/g, "\\'");
      const subTxt = [c.ageGroup, c.gender].filter(Boolean).join(' · ') || '성별·연령 미지정';
      return `
        <div class="t2a-pol-row">
          <div style="min-width:0;">
            <div style="display:flex;align-items:center;gap:6px;">
              <b style="font-size:14px;color:#0f172a;">${escapeHtml(c.name)}</b>
              ${isCon ? '<span class="contract-badge" style="margin:0;">계약</span>' : '<span style="font-size:11px;font-weight:800;color:#64748b;background:#f1f5f9;padding:2px 7px;border-radius:99px;">미계약</span>'}
            </div>
            <div style="font-size:12px;font-weight:700;color:#64748b;margin-top:2px;">${escapeHtml(formatPhone(c.phone))} · ${escapeHtml(subTxt)}</div>
          </div>
          <button type="button" class="t2a-pol-btn" onclick="openCrmBridgePopup('${isCon ? 'detail' : 'register'}', {name:'${safeName}',phone:'${safePhone}',gender:'${safeGender}',uid:'${safeUid}',crmId:'${safeCrmId}'})">
            ${isCon ? '계약 추가 · 보기 →' : '보험 계약 등록 →'}
          </button>
        </div>`;
    }).join('');
  };

  function daysUntilMonthDay(mm, dd) {
    if (!mm || !dd) return 999;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let target = new Date(now.getFullYear(), mm - 1, dd);
    if (target < today) target = new Date(now.getFullYear() + 1, mm - 1, dd);
    return Math.round((target - today) / 86400000);
  }
  function extractBirthInfo(r) {
    if (!r) return null;
    const b = String(r['생일'] || r['생년월일'] || '').trim();
    if (b) {
      let m = b.match(/(\d{4})[-./년\s]+(\d{1,2})[-./월\s]+(\d{1,2})/);
      if (m) {
        const y = parseInt(m[1], 10), mm = parseInt(m[2], 10), dd = parseInt(m[3], 10);
        if (mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31) return { y, mm, dd };
      }
      m = b.match(/^(\d{4})(\d{2})(\d{2})$/);
      if (m) {
        const y = parseInt(m[1], 10), mm = parseInt(m[2], 10), dd = parseInt(m[3], 10);
        if (mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31) return { y, mm, dd };
      }
      m = b.match(/(\d{1,2})\s*[-./월]\s*(\d{1,2})/);
      if (m) {
        const mm = parseInt(m[1], 10), dd = parseInt(m[2], 10);
        if (mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31) return { y: null, mm, dd };
      }
    }
    const j = String(r['주민번호'] || r['주민등록번호'] || '').replace(/[^0-9]/g, '');
    if (j.length >= 6) {
      const yy = parseInt(j.slice(0, 2), 10);
      const mm = parseInt(j.slice(2, 4), 10);
      const dd = parseInt(j.slice(4, 6), 10);
      if (mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31) {
        const g = j.charAt(6);
        const y = (g === '3' || g === '4' || g === '7' || g === '8') ? (2000 + yy) : (g ? (1900 + yy) : null);
        return { y, mm, dd };
      }
    }
    return null;
  }
  function extractSangInfo(r) {
    if (!r) return null;
    const s = String(r['상령일'] || '').trim();
    if (s) {
      let m = s.match(/(\d{4})[-./년\s]+(\d{1,2})[-./월\s]+(\d{1,2})/);
      if (m) {
        const mm = parseInt(m[2], 10), dd = parseInt(m[3], 10);
        if (mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31) return { mm, dd };
      }
      m = s.match(/(\d{1,2})\s*월\s*(\d{1,2})/) || s.match(/(\d{1,2})[-./](\d{1,2})/);
      if (m) {
        const mm = parseInt(m[1], 10), dd = parseInt(m[2], 10);
        if (mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31) return { mm, dd };
      }
    }
    const bi = extractBirthInfo(r);
    if (bi) {
      const sMm = ((bi.mm - 1 + 6) % 12) + 1;
      const maxDay = new Date(new Date().getFullYear(), sMm, 0).getDate();
      return { mm: sMm, dd: Math.min(bi.dd, maxDay) };
    }
    return null;
  }
  function isWithin30DaysBirth(r) {
    const bi = extractBirthInfo(r);
    if (!bi) return false;
    return daysUntilMonthDay(bi.mm, bi.dd) <= 30;
  }
  function isWithin30DaysSang(r) {
    const si = extractSangInfo(r);
    if (!si) return false;
    return daysUntilMonthDay(si.mm, si.dd) <= 30;
  }
  function hasSoonExpiry(r) {
    const list = Array.isArray(r['보험가입리스트']) ? r['보험가입리스트'] : [];
    const now = new Date();
    return list.some(ins => {
      if (!ins) return false;
      const ren = String(ins['갱신일자'] || ins['만기일자'] || ins['갱신일'] || ins['만기일'] || ins['expireDate'] || ins['renewalDate'] || '').trim();
      if (!ren) return false;
      const norm = ren.replace(/[.\/]/g, '-');
      const d = new Date(norm);
      if (isNaN(d.getTime())) return false;
      const diff = (d - now) / 86400000;
      return diff >= -7 && diff <= 45;
    });
  }

  window.selectT2AConMenu = function (menuId) {
    t2aState.conMenu = menuId;
    if (menuId.startsWith('care_')) {
      t2aState.conScope = 'all';
      t2aState.conStatus = '';
      t2aState.conCompany = '';
      t2aState.conInsClass = '';
      t2aState.conInsQuery = '';
      t2aState.conCare = menuId.slice(5);
    } else {
      t2aState.conCare = '';
      if (menuId === 'all') {
        t2aState.conStatus = '';
        t2aState.conCompany = '';
        t2aState.conInsClass = '';
        t2aState.conInsQuery = '';
        t2aState.conTrait = '';
      }
    }
    window.renderT2AContractLookup();
  };

  window.conTopInsTypeChange = function (cls) {
    t2aState.conInsClass = cls || '';
    t2aState.conCompany = cls || '';
    window.renderT2AContractLookup();
  };

  window.conTopInsCompChange = function (comp) {
    t2aState.conCompany = comp || t2aState.conInsClass || '';
    window.renderT2AContractLookup();
  };

  window.conTopInsQueryInput = function (val) {
    t2aState.conInsQuery = val || '';
    const inp = document.getElementById('conShelfInsQuery');
    const pos = inp ? inp.selectionStart : null;
    window.renderT2AContractLookup(true);
    const inpAfter = document.getElementById('conShelfInsQuery');
    if (inpAfter && document.activeElement !== inpAfter) {
      inpAfter.focus();
      if (pos !== null) try { inpAfter.setSelectionRange(pos, pos); } catch (_) {}
    }
  };

  window.conTopInsSearch = function () {
    const cls = document.getElementById('conTopInsTypeSel')?.value || '';
    const comp = document.getElementById('conTopInsCompSel')?.value || '';
    const q = document.getElementById('conShelfInsQuery')?.value || '';
    t2aState.conInsClass = cls;
    t2aState.conCompany = comp || cls || '';
    t2aState.conInsQuery = q;
    window.renderT2AContractLookup();
  };

  window.conTopInsClear = function () {
    t2aState.conInsClass = '';
    t2aState.conCompany = '';
    t2aState.conInsQuery = '';
    window.renderT2AContractLookup();
  };

  window.resetT2AConFilters = function () {
    t2aState.conScope = 'all';
    t2aState.conStatus = '';
    t2aState.conCare = '';
    t2aState.conInsClass = '';
    t2aState.conCompany = '';
    t2aState.conInsQuery = '';
    t2aState.conTrait = '';
    window.renderT2AContractLookup();
  };

  window.setT2AConScope = function (sc) {
    t2aState.conScope = sc;
    t2aState.conStatus = '';
    window.renderT2AContractLookup();
  };

  window.toggleT2AConFilter = function (field, val) {
    t2aState[field] = (t2aState[field] === val) ? '' : val;
    if (field === 'conStatus' && t2aState.conStatus) t2aState.conScope = 'all';
    window.renderT2AContractLookup();
  };

  window.setT2AConCompTab = function (tab) {
    t2aState.conCompTab = tab;
    window.renderT2AContractLookup();
  };

  window.renderT2AContractLookup = function (skipShelf) {
    const navEl = document.getElementById('t2aConNav');
    const shelfEl = document.getElementById('t2aConShelf');
    const tbody = document.getElementById('t2aConTableBody');
    const cntLbl = document.getElementById('t2aConCountLabel');
    if (!navEl || !shelfEl || !tbody) return;

    const list = readCrmListSafe();
    const postList = list.filter(r => (r['상태'] || '') === '체결유지');
    const preList = list.filter(r => (r['상태'] || '기본가망') !== '체결유지');
    const bySt = (st) => list.filter(r => (r['상태'] || '기본가망') === st).length;

    // [실제 청구관리 시트 연동 v2] uid-scoped 토큰/시트ID 탐색 + 실패 시 재시도 + 시트 단독 청구건도 100% 표시
    (function ensureT2AClaimRecordsLoaded() {
      const now = Date.now();
      if (window._t2aClaimFetchedOk) return;
      if (window._t2aClaimFetching) return;
      if (window._t2aClaimLastTry && (now - window._t2aClaimLastTry) < 2500) return;
      window._t2aClaimLastTry = now;

      let uid = '';
      try {
        uid = (window.currentUser && window.currentUser.id) || (window.parent && window.parent.currentUser && window.parent.currentUser.id) || '';
      } catch (_) {}

      let token = '';
      try {
        if (window.parent && typeof window.parent.getUnifiedGoogleToken === 'function') {
          token = window.parent.getUnifiedGoogleToken(uid) || '';
        }
      } catch (_) {}
      if (!token) {
        try {
          token = (uid ? localStorage.getItem('g_access_token_' + uid) : '') ||
            localStorage.getItem('g_access_token') ||
            localStorage.getItem('google_access_token') ||
            sessionStorage.getItem('g_access_token') ||
            (window.parent && window.parent.currentProfile && window.parent.currentProfile.google_access_token) ||
            window.gToken || (window.parent && window.parent.gToken) || '';
        } catch (_) {}
      }

      let sheetId = '';
      try {
        sheetId = (window.currentProfile && window.currentProfile.google_sheet_id) ||
          (window.parent && window.parent.currentProfile && window.parent.currentProfile.google_sheet_id) ||
          (uid ? localStorage.getItem('g_sheet_id_' + uid) : '') ||
          localStorage.getItem('g_sheet_id') ||
          localStorage.getItem('user_spreadsheet_id') ||
          sessionStorage.getItem('g_sheet_id') ||
          window.gSheetId || (window.parent && window.parent.gSheetId) || '';
      } catch (_) {}

      if (!token || !sheetId) return;

      window._t2aClaimFetching = true;
      (async function () {
        try {
          const url = 'https://sheets.googleapis.com/v4/spreadsheets/' + sheetId + '/values/' + encodeURIComponent("'청구관리'!A2:M");
          const resp = await fetch(url, { headers: { Authorization: 'Bearer ' + token } });
          if (!resp.ok) {
            console.warn('[T2A Claim] 청구관리 시트 없음/응답:', resp.status);
            if (resp.status === 400 || resp.status === 404) {
              window.weracleClaimRecords = [];
              window._t2aClaimFetchedOk = true;
              try { localStorage.removeItem('weracle_claim_records'); localStorage.removeItem('weracle_claim_sheet_id'); } catch (_) {}
              if (typeof window.renderT2AContractLookup === 'function') window.renderT2AContractLookup();
            }
            return;
          }
          const data = await resp.json();
          const parsed = (data.values || []).map(row => ({
            claimDate: String(row[0] || '').trim(),
            insuredName: String(row[1] || '').trim(),
            insuredRrn: String(row[2] || '').trim(),
            contractorName: String(row[3] || '').trim(),
            contractorRrn: String(row[4] || '').trim(),
            companyName: String(row[5] || '').trim(),
            category: String(row[6] || '').trim(),
            accType: String(row[7] || '').trim(),
            accDate: String(row[8] || '').trim(),
            faxNumber: String(row[9] || '').trim(),
            receiptNum: String(row[10] || '').trim(),
            status: String(row[11] || '').trim(),
            plannerName: String(row[12] || '').trim()
          })).filter(x => x.claimDate || x.insuredName || x.contractorName);

          window.weracleClaimRecords = parsed;
          window._t2aClaimFetchedOk = true;
          try { localStorage.setItem('weracle_claim_records', JSON.stringify(parsed)); localStorage.setItem('weracle_claim_sheet_id', sheetId); } catch (_) {}
          if (typeof window.renderT2AContractLookup === 'function') {
            window.renderT2AContractLookup();
          } else if (typeof renderT2AContractViewPreview === 'function') {
            renderT2AContractViewPreview();
          }
        } catch (err) {
          console.warn('[T2A Claim] 청구관리 조회 오류:', err);
        } finally {
          window._t2aClaimFetching = false;
        }
      })();
    })();

    const claimRecordsPool = (function () {
      if (Array.isArray(window.weracleClaimRecords)) return window.weracleClaimRecords;
      try {
        const curSid = (window.currentProfile && window.currentProfile.google_sheet_id) ||
          (window.parent && window.parent.currentProfile && window.parent.currentProfile.google_sheet_id) ||
          localStorage.getItem('g_sheet_id') || localStorage.getItem('user_spreadsheet_id') || '';
        const savedSid = localStorage.getItem('weracle_claim_sheet_id') || '';
        if (!savedSid || (curSid && savedSid !== curSid)) return [];
        const p = JSON.parse(localStorage.getItem('weracle_claim_records') || '[]');
        if (Array.isArray(p)) return p;
      } catch (_) {}
      return [];
    })();

    const normNm = (v) => String(v || '').replace(/\s+/g, '').trim();
    const normRrn6 = (v) => String(v || '').replace(/[^0-9]/g, '').slice(0, 6);
    const claimByName = new Map();
    const claimByRrn6 = new Map();
    claimRecordsPool.forEach(cr => {
      const n1 = normNm(cr.insuredName);
      const n2 = normNm(cr.contractorName);
      if (n1 && !claimByName.has(n1)) claimByName.set(n1, cr);
      if (n2 && !claimByName.has(n2)) claimByName.set(n2, cr);
      const r1 = normRrn6(cr.insuredRrn);
      const r2 = normRrn6(cr.contractorRrn);
      if (r1.length === 6 && !claimByRrn6.has(r1)) claimByRrn6.set(r1, cr);
      if (r2.length === 6 && !claimByRrn6.has(r2)) claimByRrn6.set(r2, cr);
    });
    const getMatchedClaim = (r) => {
      if (!r) return null;
      const nm = normNm(r['고객명']);
      if (nm && claimByName.has(nm)) return claimByName.get(nm);
      const r6 = normRrn6(r['주민번호'] || r['주민등록번호']);
      if (r6.length === 6 && claimByRrn6.has(r6)) return claimByRrn6.get(r6);
      return null;
    };
    const hasClaimRecord = (r) => {
      if (!r) return false;
      if (r._isClaimOnlyRow) return true;
      if (getMatchedClaim(r)) return true;
      return false;
    };

    // CRM(globalCustomerData)에 없는 '청구관리' 시트 단독 청구 고객도 누락 없이 리스트에 포함
    const crmMatchedClaimKeys = new Set();
    list.forEach(r => {
      const nm = normNm(r['고객명']);
      const r6 = normRrn6(r['주민번호'] || r['주민등록번호']);
      if (nm) crmMatchedClaimKeys.add('n:' + nm);
      if (r6.length === 6) crmMatchedClaimKeys.add('r:' + r6);
    });
    const extraClaimRows = [];
    const seenExtraClaims = new Set();
    claimRecordsPool.forEach((cr, idx) => {
      const dispName = cr.insuredName || cr.contractorName || '';
      const nKey = normNm(dispName);
      const r6 = normRrn6(cr.insuredRrn || cr.contractorRrn);
      if (!nKey && r6.length !== 6) return;
      if ((nKey && crmMatchedClaimKeys.has('n:' + nKey)) || (r6.length === 6 && crmMatchedClaimKeys.has('r:' + r6))) return;
      const dedupKey = nKey || r6;
      if (seenExtraClaims.has(dedupKey)) return;
      seenExtraClaims.add(dedupKey);
      const contactHit = (typeof state !== 'undefined' && Array.isArray(state.contacts))
        ? state.contacts.find(c => normNm(c.name) === nKey)
        : null;
      extraClaimRows.push({
        '고객명': dispName || '청구 고객',
        '폰번호': (contactHit && contactHit.phone) ? contactHit.phone : '',
        '주민번호': cr.insuredRrn || cr.contractorRrn || '',
        '상태': cr.status || '청구접수',
        '청구이력': [cr.claimDate, cr.companyName, cr.category || cr.accType].filter(Boolean).join(' · '),
        '보험가입리스트': cr.companyName ? [{ '보험사명': cr.companyName, '상품명': (cr.category || cr.accType || '보험금 청구') + (cr.claimDate ? ' (' + cr.claimDate.slice(0, 10) + ')' : '') }] : [],
        'UID': (contactHit && contactHit.uid) ? contactHit.uid : ('CLAIM-' + idx),
        _isClaimOnlyRow: true
      });
    });

    const careCounts = {
      birth: list.filter(isWithin30DaysBirth).length,
      sang: list.filter(isWithin30DaysSang).length,
      expiry: list.filter(hasSoonExpiry).length,
      claim: claimRecordsPool.length
    };
    const traitCounts = {
      driver: list.filter(r => r['운전여부'] === '예' || r['차량용도']).length,
      pet: list.filter(r => Boolean(r['반려동물'] || r['동물이름'])).length,
      sole: list.filter(r => r['사업여부'] === '개인사업자').length,
      corp: list.filter(r => r['사업여부'] === '법인' || r['사업여부'] === '법인대표').length
    };

    const hasFilter = Boolean(t2aState.conScope !== 'all' || t2aState.conStatus || t2aState.conCare || t2aState.conCompany || t2aState.conInsQuery || t2aState.conTrait);

    const CON_SVG = {
      all: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>',
      pipeline: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>',
      company: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="9" y1="6" x2="9.01" y2="6"/><line x1="15" y1="6" x2="15.01" y2="6"/><line x1="9" y1="10" x2="9.01" y2="10"/><line x1="15" y1="10" x2="15.01" y2="10"/><line x1="9" y1="14" x2="9.01" y2="14"/><line x1="15" y1="14" x2="15.01" y2="14"/></svg>',
      birth: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8"/><path d="M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1"/><path d="M2 21h20"/><path d="M7 8v3"/><path d="M12 8v3"/><path d="M17 8v3"/></svg>',
      sang: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="m9 16 2 2 4-4"/></svg>',
      expiry: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>',
      claim: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M8 7h8"/><path d="M8 11h8"/><path d="M8 15h5"/></svg>'
    };

    const navItems = [
      { id: 'all', ico: CON_SVG.all, c: '#059669', bg: '#ecfdf5', title: '전체 계약 고객', pill: postList.length + '명', activeFilter: false },
      { id: 'company', ico: CON_SVG.company, c: '#4f46e5', bg: '#eef2ff', title: '보험사별 조회', pill: t2aState.conCompany || (t2aState.conInsQuery ? '검색중' : ''), activeFilter: Boolean(t2aState.conCompany || t2aState.conInsQuery) },
      { id: 'care_birth', ico: CON_SVG.birth, c: '#d97706', bg: '#fffbeb', title: '생일 대상자', pill: careCounts.birth + '명', activeFilter: careCounts.birth > 0 },
      { id: 'care_sang', ico: CON_SVG.sang, c: '#0284c7', bg: '#eff8ff', title: '상령일 대상자', pill: careCounts.sang + '명', activeFilter: careCounts.sang > 0 },
      { id: 'care_expiry', ico: CON_SVG.expiry, c: '#4f46e5', bg: '#eef2ff', title: '만기 · 갱신 대상자', pill: careCounts.expiry + '명', activeFilter: careCounts.expiry > 0 },
      { id: 'care_claim', ico: CON_SVG.claim, c: '#e11d48', bg: '#fff1f2', title: '보험금 청구', pill: careCounts.claim + '명', activeFilter: careCounts.claim > 0 }
    ];

    navEl.innerHTML = `
      <div class="t2a-lnav-hd"><span>계약 조회 메뉴</span></div>
      ${navItems.map(it => `
        <button type="button" class="t2a-lnav-btn ${t2aState.conMenu === it.id ? 'active' : ''}" onclick="selectT2AConMenu('${it.id}')">
          <span class="t2a-lnav-l">
            <span class="t2a-lnav-ico" style="color:${it.c};background:${t2aState.conMenu === it.id ? '#ffffff' : it.bg};">${it.ico}</span>
            <span class="t2a-lnav-t">${it.title}</span>
          </span>
          ${it.pill ? `<span class="t2a-lnav-pill ${it.activeFilter ? 'has-filter' : ''}">${escapeHtml(it.pill)}</span>` : ''}
        </button>
      `).join('')}
      ${hasFilter ? '<button type="button" class="t2a-lnav-reset" onclick="resetT2AConFilters()">↺ 선택 필터 모두 초기화</button>' : ''}
    `;

    // Render Right Shelf matching 일반정보 M5 glossy Ice-Blue chips 1:1
    const menu = t2aState.conMenu || 'all';
    if (!skipShelf) {
    if (menu === 'all') {
      shelfEl.innerHTML = `
        <div class="t2a-shelf-top" style="margin-bottom:0;">
          <div class="t2a-shelf-title">전체 계약 고객</div>
        </div>`;
    } else if (menu === 'pipeline') {
      const stages = [
        { no: '01', st: '기본가망', col: '#38bdf8', muted: false },
        { no: '02', st: '동의완료', col: '#0ea5e9', muted: false },
        { no: '03', st: '보장분석', col: '#6366f1', muted: false },
        { no: '04', st: '설계제안', col: '#8b5cf6', muted: false },
        { no: '05', st: '상담보류', col: '#94a3b8', muted: true }
      ];
      const maxPipe = Math.max(preList.length, 1);
      const isPreOn = t2aState.conScope === 'pre' && !t2aState.conStatus;
      const isPostOn = t2aState.conStatus === '체결유지';
      shelfEl.innerHTML = `
        <div class="t2a-shelf-top">
          <div class="t2a-shelf-title">영업 파이프라인</div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <button type="button" class="d2-pre-pill ${isPreOn ? 'on' : ''}" onclick="setT2AConScope('${isPreOn ? 'all' : 'pre'}')">
              계약 전 전체 <b>${preList.length}</b>명
            </button>
            <button type="button" class="d2-pre-pill ${isPostOn ? 'on' : ''}" style="${isPostOn ? '' : 'border-color:#a7f3d0;background:#ecfdf5;color:#059669;'}" onclick="toggleT2AConFilter('conStatus','체결유지')">
              체결유지 <b>${postList.length}</b>명
            </button>
          </div>
        </div>
        <div class="d2-funnel" style="gap:7px;">
          ${stages.map(item => {
            const cnt = bySt(item.st);
            const pct = cnt > 0 ? Math.max(12, Math.round((cnt / maxPipe) * 100)) : 4;
            const active = t2aState.conStatus === item.st;
            return `<div class="d2-frow ${active ? 'on' : ''}" style="padding:9px 14px;" onclick="toggleT2AConFilter('conStatus','${item.st}')">
              <div class="d2-fl">
                <span class="d2-stepno" style="${item.muted && !active ? 'background:#f1f5f9;color:#64748b;' : ''}">${item.no}</span>
                <span style="${item.muted && !active ? 'color:#64748b;' : ''}">${item.st}</span>
              </div>
              <div class="d2-bar"><i style="width:${pct}%;background:${item.col};"></i></div>
              <span class="d2-fnum" style="${item.muted && !active ? 'color:#64748b;' : ''}">${cnt}명</span>
            </div>`;
          }).join('')}
        </div>`;
    } else if (menu.startsWith('care_')) {
      const careInfoMap = {
        birth: { title: '생일 대상자', sub: '30일 이내 생일 도래 고객' },
        sang: { title: '상령일 대상자', sub: '30일 이내 보험나이 인상 도래 고객' },
        expiry: { title: '만기 · 갱신 대상자', sub: '만기 · 갱신 도래 계약 고객' },
        claim: { title: '보험금 청구', sub: '청구 진행 · 이력 관리 고객' }
      };
      const ci = careInfoMap[menu.slice(5)] || careInfoMap.birth;
      shelfEl.innerHTML = `
        <div class="t2a-shelf-top" style="margin-bottom:0;">
          <div class="t2a-shelf-title">${ci.title}</div>
          <span style="font-size:12px;font-weight:700;color:#64748b;">${ci.sub}</span>
        </div>`;
    } else if (menu === 'company') {
      const cls = t2aState.conInsClass || '';
      const compArr = cls === '생명보험' ? EXACT_LIFE_COMPANIES : (cls === '손해보험' ? EXACT_NONLIFE_COMPANIES : []);
      const curComp = (t2aState.conCompany && t2aState.conCompany !== '생명보험' && t2aState.conCompany !== '손해보험') ? t2aState.conCompany : '';
      const hasInsFilter = Boolean(t2aState.conInsClass || t2aState.conCompany || t2aState.conInsQuery);
      shelfEl.innerHTML = `
        <div class="t2a-shelf-top"><div class="t2a-shelf-title">보험사별 조회</div></div>
        <div class="d2-ins-bar" style="width:100%;background:#f4faff;border:1.5px solid #c5dff7;border-radius:13px;padding:10px 12px;gap:8px;">
          <i class="fa-solid fa-building-shield" style="color:#0284c7;font-size:14px;"></i>
          <select id="conTopInsTypeSel" class="d2-sel" style="height:38px;min-width:120px;" onchange="conTopInsTypeChange(this.value)">
            <option value="" ${cls === '' ? 'selected' : ''}>생명/손해</option>
            <option value="생명보험" ${cls === '생명보험' ? 'selected' : ''}>생명보험</option>
            <option value="손해보험" ${cls === '손해보험' ? 'selected' : ''}>손해보험</option>
          </select>
          <select id="conTopInsCompSel" class="d2-sel" style="height:38px;min-width:155px;" onchange="conTopInsCompChange(this.value)">
            <option value="">보험사 선택</option>
            ${compArr.map(c => `<option value="${escapeHtml(c)}" ${curComp === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
          </select>
          <input type="text" id="conShelfInsQuery" class="d2-sel" style="flex:1;min-width:180px;height:38px;background:#ffffff;cursor:text;" placeholder="보험사명 · 상품명 직접 검색..." value="${escapeHtml(t2aState.conInsQuery || '')}" oninput="conTopInsQueryInput(this.value)" onkeydown="if(event.key==='Enter'){event.preventDefault();conTopInsSearch();}" />
          <button type="button" class="d2-ins-go" style="height:38px;padding:0 16px;" onclick="conTopInsSearch()">
            <i class="fa-solid fa-magnifying-glass" style="font-size:11.5px;"></i>조회
          </button>
          ${hasInsFilter ? '<button type="button" class="t2a-cf-tool" style="height:38px;padding:0 12px;" onclick="conTopInsClear()">초기화</button>' : ''}
        </div>`;
    } else if (menu === 'trait') {
      const traits = [
        { id: 'driver', label: '운전 고객', cnt: traitCounts.driver },
        { id: 'pet', label: '반려인 고객', cnt: traitCounts.pet },
        { id: 'sole', label: '개인사업자 고객', cnt: traitCounts.sole },
        { id: 'corp', label: '법인 고객', cnt: traitCounts.corp }
      ];
      shelfEl.innerHTML = `
        <div class="t2a-shelf-top"><div class="t2a-shelf-title">고객 특성별 조회</div></div>
        <div class="t2a-all-strip" style="grid-template-columns:repeat(4,1fr);">
          ${traits.map(it => `
            <button type="button" class="t2a-stat-card ${it.cnt === 0 ? 'is-zero' : ''} ${t2aState.conTrait === it.id ? 'on' : ''}" onclick="toggleT2AConFilter('conTrait','${it.id}')">
              <span class="t2a-stat-k">${it.label}</span><span class="t2a-m5-cnt">${it.cnt}명</span>
            </button>`).join('')}
        </div>`;
    }
    }

    // Restore or switch table header depending on whether '보험금 청구' dedicated view is active
    const conThead = tbody.closest('table') ? tbody.closest('table').querySelector('thead') : null;
    if (t2aState.conCare === 'claim') {
      if (conThead) {
        conThead.innerHTML = `<tr>
          <th style="width:175px;">청구일시 · 경과일</th>
          <th style="width:190px;">피보험자 · 계약자</th>
          <th style="width:165px;">접수 보험사 · 팩스</th>
          <th>청구유형 · 사고일</th>
          <th style="width:165px;text-align:right;">접수번호 · 상태</th>
        </tr>`;
      }
      const qClaim = (typeof state !== 'undefined' && state.filters && state.filters.search) ? state.filters.search.trim().toLowerCase() : '';
      const todayMid = new Date(); todayMid.setHours(0, 0, 0, 0);

      const parseClaimMs = (str) => {
        const m = String(str || '').match(/(\d{4})[\-\.\/](\d{1,2})[\-\.\/](\d{1,2})/);
        if (!m) return 0;
        return new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10)).getTime();
      };
      const formatElapsedBadge = (dateStr) => {
        const ms = parseClaimMs(dateStr);
        if (!ms) return '';
        const diff = Math.max(0, Math.round((todayMid.getTime() - ms) / 86400000));
        if (diff === 0) return '<span style="display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:900;background:#e0f2fe;color:#0284c7;border:1px solid #bae6fd;">오늘 청구</span>';
        if (diff <= 2) return `<span style="display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:900;background:#eff6ff;color:#2563eb;border:1px solid #bfdbfe;">${diff}일 경과</span>`;
        if (diff <= 7) return `<span style="display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:900;background:#fffbeb;color:#b45309;border:1px solid #fde68a;">${diff}일 경과 · 확인 권장</span>`;
        if (diff <= 14) return `<span style="display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:900;background:#fff1f2;color:#be123c;border:1px solid #fecdd3;">${diff}일 경과</span>`;
        return `<span style="display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:800;background:#f1f5f9;color:#64748b;border:1px solid #e2e8f0;">${diff}일 경과</span>`;
      };

      const sortedClaims = claimRecordsPool
        .slice()
        .sort((a, b) => parseClaimMs(b.claimDate) - parseClaimMs(a.claimDate) || String(b.claimDate || '').localeCompare(String(a.claimDate || '')))
        .filter(cr => {
          if (!qClaim) return true;
          const hay = [cr.insuredName, cr.contractorName, cr.companyName, cr.category, cr.accType, cr.claimDate, cr.receiptNum, cr.status, cr.faxNumber].join(' ').toLowerCase();
          return hay.includes(qClaim);
        });

      if (cntLbl) cntLbl.textContent = `청구 기록 ${sortedClaims.length}건`;
      if (!sortedClaims.length) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:44px;color:#94a3b8;font-size:13.5px;font-weight:700;">청구관리 시트에 표시할 보험금 청구 이력이 없습니다.</td></tr>';
        return;
      }

      const contactByNorm = new Map();
      (state.contacts || []).forEach(c => {
        const nm = normNm(c.name);
        if (nm && !contactByNorm.has(nm)) contactByNorm.set(nm, c);
      });

      tbody.innerHTML = sortedClaims.map(cr => {
        const insName = cr.insuredName || cr.contractorName || '-';
        const conName = (cr.contractorName && normNm(cr.contractorName) !== normNm(insName)) ? cr.contractorName : '';
        const matchedContact = contactByNorm.get(normNm(insName)) || (conName ? contactByNorm.get(normNm(conName)) : null);
        const safeKey = matchedContact ? escapeHtml(matchedContact.key).replace(/'/g, "\\'") : '';
        const phoneStr = matchedContact && matchedContact.phone ? formatPhone(matchedContact.phone) : '';
        const statusTxt = cr.status || '접수완료';
        const isDoneSt = statusTxt.includes('완료') || statusTxt.includes('지급');
        const stStyle = isDoneSt
          ? 'background:#ecfdf5;color:#059669;border-color:#a7f3d0;'
          : 'background:#eff6ff;color:#0284c7;border-color:#bae6fd;';

        return `<tr>
          <td>
            <div style="font-size:13px;font-weight:900;color:#0f172a;">${escapeHtml((cr.claimDate || '-').slice(0, 16))}</div>
            <div style="margin-top:4px;">${formatElapsedBadge(cr.claimDate)}</div>
          </td>
          <td>
            <div class="t2a-cust-top">
              ${safeKey
                ? `<button type="button" class="t2a-name-link" onclick="openT2AProfileView('${safeKey}')">${escapeHtml(insName)}</button>`
                : `<b style="font-size:14px;color:#0f172a;">${escapeHtml(insName)}</b>`}
              ${conName ? `<span style="font-size:11px;font-weight:700;color:#64748b;">(계약자 ${escapeHtml(conName)})</span>` : ''}
            </div>
            ${phoneStr ? `<div class="t2a-cust-phone">${escapeHtml(phoneStr)}</div>` : (cr.insuredRrn ? `<div class="t2a-cust-phone">${escapeHtml(cr.insuredRrn.slice(0, 8))}******</div>` : '')}
          </td>
          <td>
            <div><span class="t2a-con-ins-pill" style="margin:0;">${escapeHtml(cr.companyName || '-')}</span></div>
            ${cr.faxNumber ? `<div style="font-size:11px;font-weight:700;color:#64748b;margin-top:4px;">FAX ${escapeHtml(cr.faxNumber)}</div>` : ''}
          </td>
          <td>
            <div style="font-size:13px;font-weight:800;color:#1e293b;">${escapeHtml([cr.category, cr.accType].filter(Boolean).join(' · ') || '보험금 청구')}</div>
            ${cr.accDate ? `<div style="font-size:11.5px;font-weight:700;color:#64748b;margin-top:3px;">사고/발병일: ${escapeHtml(cr.accDate)}</div>` : ''}
          </td>
          <td style="text-align:right;white-space:nowrap;">
            <div style="display:inline-flex;align-items:center;gap:6px;justify-content:flex-end;">
              <span class="contract-badge" style="margin:0;${stStyle}">${escapeHtml(statusTxt)}</span>
              ${safeKey ? `<button type="button" class="row-detail-btn" onclick="openT2AProfileView('${safeKey}')">상세보기</button>` : ''}
            </div>
            ${cr.receiptNum ? `<div style="font-size:11px;font-weight:700;color:#94a3b8;margin-top:4px;">접수 #${escapeHtml(cr.receiptNum)}</div>` : ''}
          </td>
        </tr>`;
      }).join('');
      return;
    } else if (conThead) {
      conThead.innerHTML = `<tr>
        <th style="width:200px;">고객 · 연락처</th>
        <th style="width:155px;">상태 · 생일</th>
        <th style="width:150px;">직업 · 사업</th>
        <th>보유 보험</th>
        <th style="width:150px;text-align:right;">상세 · 관리</th>
      </tr>`;
    }

    // Filter rows
    const q = (typeof state !== 'undefined' && state.filters && state.filters.search) ? state.filters.search.trim().toLowerCase() : '';
    const insQ = (t2aState.conInsQuery || '').trim().toLowerCase();
    const sourceList = (t2aState.conCare === 'claim') ? list.concat(extraClaimRows) : list;
    const filtered = sourceList.filter(r => {
      if (menu === 'all' && (r['상태'] || '') !== '체결유지') return false;
      if (t2aState.conScope === 'post' && (r['상태'] || '') !== '체결유지') return false;
      if (t2aState.conScope === 'pre' && (r['상태'] || '기본가망') === '체결유지') return false;
      if (t2aState.conStatus && (r['상태'] || '기본가망') !== t2aState.conStatus) return false;
      if (t2aState.conCare === 'birth' && !isWithin30DaysBirth(r)) return false;
      if (t2aState.conCare === 'sang' && !isWithin30DaysSang(r)) return false;
      if (t2aState.conCare === 'expiry' && !hasSoonExpiry(r)) return false;
      if (t2aState.conCare === 'claim' && !hasClaimRecord(r)) return false;
      if (t2aState.conCompany) {
        const insArr = Array.isArray(r['보험가입리스트']) ? r['보험가입리스트'] : [];
        if (!insArr.some(x => x['보험사명'] === t2aState.conCompany || x['차_보험사명'] === t2aState.conCompany || x['보험분류'] === t2aState.conCompany || (t2aState.conCompany === '손해보험' && x['보험종류'] === '자동차보험'))) return false;
      }
      if (insQ) {
        const insArr = Array.isArray(r['보험가입리스트']) ? r['보험가입리스트'] : [];
        const insHay = insArr.map(x => [x['보험사명'], x['차_보험사명'], x['상품명'], x['가입내역'], x['차종'], x['보험종류']].join(' ')).join(' ').toLowerCase();
        if (!insHay.includes(insQ)) return false;
      }
      if (t2aState.conTrait === 'driver' && !(r['운전여부'] === '예' || r['차량용도'])) return false;
      if (t2aState.conTrait === 'pet' && !(r['반려동물'] || r['동물이름'])) return false;
      if (t2aState.conTrait === 'sole' && r['사업여부'] !== '개인사업자') return false;
      if (t2aState.conTrait === 'corp' && !(r['사업여부'] === '법인' || r['사업여부'] === '법인대표')) return false;
      if (q) {
        const hay = [r['고객명'], r['폰번호'], r['직업'], r['상세업무'], r['특이사항'], ...(Array.isArray(r['보험가입리스트']) ? r['보험가입리스트'].map(x => (x['보험사명']||'') + ' ' + (x['상품명']||'')) : [])].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (cntLbl) cntLbl.textContent = `표시 중 ${filtered.length}명`;

    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:48px 16px;color:#94a3b8;font-weight:700;">해당 조건에 맞는 계약 고객이 없습니다.</td></tr>';
      return;
    }

    const _conByUid = new Map();
    const _conByPh = new Map();
    (state.contacts || []).forEach(c => {
      if (c.uid) _conByUid.set(String(c.uid), c);
      const p = normalizePhone(c.phone);
      if (p && !_conByPh.has(p)) _conByPh.set(p, c);
    });
    const conLimit = (q || insQ) ? 120 : (t2aState.conVisibleLimit || 80);
    const shownCon = filtered.slice(0, conLimit);
    const moreConRow = filtered.length > conLimit
      ? `<tr><td colspan="5" style="text-align:center;padding:14px;background:#f8fafc;"><button type="button" class="t2a-ab-clear" style="padding:8px 18px;font-size:12.5px;font-weight:800;" onclick="t2aState.conVisibleLimit=(t2aState.conVisibleLimit||80)+100;renderT2AContractView()">+ 100명 더 보기 (현재 ${shownCon.length} / ${filtered.length}명)</button></td></tr>`
      : '';
    tbody.innerHTML = shownCon.map(r => {
      const insArr = Array.isArray(r['보험가입리스트']) ? r['보험가입리스트'] : [];
      const monthlySum = insArr.reduce((sum, x) => {
        if (x['보험종류'] === '자동차보험') return sum;
        return sum + (parseInt(String(x['보험료'] || '').replace(/[^0-9]/g, ''), 10) || 0);
      }, 0);
      const insHtml = insArr.length
        ? insArr.map(x => {
            const isCar = x['보험종류'] === '자동차보험';
            const comp = isCar ? (x['차_보험사명'] || x['보험사명'] || '') : (x['보험사명'] || '');
            const nm = isCar ? (x['차종'] || '자동차보험') : (x['상품명'] || '장기보험');
            return `<span class="t2a-con-ins-pill ${isCar ? 'car' : ''}">${escapeHtml(comp)} ${escapeHtml(nm)}</span>`;
          }).join('') + (monthlySum > 0 ? `<div><span class="t2a-con-prem">월 합계 ${monthlySum.toLocaleString()}원</span></div>` : '')
        : '<span style="font-size:12px;color:#cbd5e1;">등록된 보험 없음</span>';

      const matched = (r.UID && _conByUid.get(String(r.UID))) || (r['폰번호'] && _conByPh.get(normalizePhone(r['폰번호']))) || null;
      const safeKey = matched ? escapeHtml(matched.key).replace(/'/g, "\\'") : '';
      const crmId = escapeHtml(String(r['고객번호'] || r['사업자번호'] || r.ID || '')).replace(/'/g, "\\'");
      const safeName = escapeHtml(r['고객명'] || '').replace(/'/g, "\\'");
      const safePhone = escapeHtml(r['폰번호'] || '').replace(/'/g, "\\'");
      const safeGender = escapeHtml(r['성별'] || '').replace(/'/g, "\\'");
      const safeUid = escapeHtml(r.UID || '').replace(/'/g, "\\'");
      const status = r['상태'] || '기본가망';
      const isPost = status === '체결유지';
      const _bi = extractBirthInfo(r);
      const _si = extractSangInfo(r);
      const dispBirth = String(r['생일'] || r['생년월일'] || '').trim() || (_bi ? (_bi.y ? `${_bi.y}-${String(_bi.mm).padStart(2,'0')}-${String(_bi.dd).padStart(2,'0')}` : `${String(_bi.mm).padStart(2,'0')}월 ${String(_bi.dd).padStart(2,'0')}일`) : '-');
      const dispSang = String(r['상령일'] || '').trim() || (_si ? `${String(_si.mm).padStart(2,'0')}월 ${String(_si.dd).padStart(2,'0')}일` : '');

      return `<tr>
        <td>
          <div class="t2a-cust-cell">
            <div class="t2a-cust-top">
              ${safeKey
                ? `<button type="button" class="t2a-name-link" onclick="openT2AProfileView('${safeKey}')">${escapeHtml(r['고객명'] || '-')}</button>`
                : `<b style="font-size:14px;color:#0f172a;">${escapeHtml(r['고객명'] || '-')}</b>`}
              ${r['나이'] ? `<span style="font-size:11.5px;font-weight:700;color:#64748b;">${escapeHtml(r['나이'])}세 ${escapeHtml(r['성별'] || '')}</span>` : ''}
            </div>
            <div class="t2a-cust-phone">${escapeHtml(formatPhone(r['폰번호'] || '-'))}</div>
          </div>
        </td>
        <td>
          <div><span class="contract-badge" style="margin:0;${isPost ? '' : 'background:#eff6ff;color:#0284c7;border-color:#bae6fd;'}">${escapeHtml(status)}</span></div>
          <div style="font-size:11.5px;font-weight:700;color:#64748b;margin-top:4px;">${escapeHtml(dispBirth)} ${dispSang ? '<span style="color:#e11d48;">· 상령 ' + escapeHtml(dispSang) + '</span>' : ''}</div>
        </td>
        <td>
          <div style="font-size:12.5px;font-weight:800;color:#1e293b;">${escapeHtml(r['직업'] || '-')}</div>
          <div style="font-size:11.5px;font-weight:600;color:#64748b;margin-top:2px;">${escapeHtml([r['상세업무'], r['사업여부']].filter(Boolean).join(' · ') || '-')}</div>
        </td>
        <td>${insHtml}</td>
        <td style="text-align:right;white-space:nowrap;">
          <div style="display:inline-flex;gap:5px;align-items:center;justify-content:flex-end;">
            ${safeKey ? `<button type="button" class="row-detail-btn" onclick="openT2AProfileView('${safeKey}')">상세보기</button>` : ''}
            <button type="button" class="row-edit-btn" title="보험 계약 추가·수정" onclick="openCrmBridgePopup('${crmId ? 'policy_edit' : 'policy_new'}', {name:'${safeName}',phone:'${safePhone}',gender:'${safeGender}',uid:'${safeUid}',crmId:'${crmId}'})">+ 보험</button>
          </div>
        </td>
      </tr>`;
    }).join('') + moreConRow;
  };

  function renderDesktopContractPreview() {
    window.renderT2AContractLookup();
  }

  window.switchT2AWorkTab = function (tab) {
    if (tab === 'contractReg') { tab = 'register'; t2aState.regSubTab = 'policy'; }
    t2aState.workTab = tab;
    window._t2aActiveWorkTab = tab;
    if (tab === 'view') t2aState.viewSubTab = 'general';
    if (tab === 'control') t2aState.controlTab = 'home';
    if (tab === 'product') t2aState.prodView = 'tiles';
    if (tab === 'register' || tab === 'view' || tab === 'control' || tab === 'product') {
      try { localStorage.setItem(LS_LAST_TAB, tab); } catch (_) {}
    }
    if (typeof state !== 'undefined' && state.mode === 'blacklist') {
      if (typeof switchMode === 'function') switchMode('active');
    }
    window.syncT2AStudioUI();
    if (tab === 'register' && t2aState.regSubTab === 'basic') {
      setTimeout(() => document.getElementById('regTabName')?.focus(), 60);
    }
  };

  window.syncT2AStudioUI = function () {
    window._t2aActiveWorkTab = t2aState.workTab;
    if (t2aState.workTab === "view" && window._t2aViewDirty && typeof renderSidebar === "function" && typeof renderTableArea === "function") {
      window._t2aViewDirty = false;
      try { renderSidebar(); renderSheetDropdown(); renderTableArea(); } catch (_) {}
    }
    const modeBar = document.getElementById('t2aModeBar');
    const landing = document.getElementById('t2aLandingHome');
    const viewSubBar = document.getElementById('t2aViewSubBar');
    const regSubBar = document.getElementById('t2aRegSubBar');
    const conPrev = document.getElementById('t2aContractViewPreview');
    const regHub = document.getElementById('t2aRegisterHub');
    const ctrlHub = document.getElementById('t2aControlHub');
    const prodHub = document.getElementById('t2aProductHub');
    const cBody = document.querySelector('.c-body:not(#t2aContractViewPreview)');
    if (!ctrlHub || !cBody) return;

    const isBl = typeof state !== 'undefined' && state.mode === 'blacklist';
    if (modeBar) modeBar.style.display = 'none';

    if (isBl) {
      if (landing) landing.classList.remove('open');
      if (viewSubBar) viewSubBar.classList.remove('open');
      if (regSubBar) regSubBar.classList.remove('open');
      if (conPrev) conPrev.classList.remove('open');
      if (regHub) regHub.classList.remove('open');
      cBody.style.display = '';
      ctrlHub.style.display = 'none';
      if (prodHub) prodHub.classList.remove('open');
    } else {
      const isHome = t2aState.workTab === 'home';
      const isView = t2aState.workTab === 'view';
      const isReg = t2aState.workTab === 'register';
      const isCtrl = t2aState.workTab === 'control';
      const isProd = t2aState.workTab === 'product';
      const isViewCon = isView && t2aState.viewSubTab === 'contract';

      if (landing) landing.classList.toggle('open', isHome);
      if (viewSubBar) viewSubBar.classList.toggle('open', isView);
      if (regSubBar) regSubBar.classList.toggle('open', isReg);
      if (conPrev) {
        conPrev.classList.toggle('open', isViewCon);
        if (isViewCon) renderDesktopContractPreview();
      }
      if (regHub) regHub.classList.toggle('open', isReg);
      cBody.style.display = (isView && !isViewCon) ? '' : 'none';
      ctrlHub.style.display = isCtrl ? 'flex' : 'none';
      if (prodHub) prodHub.classList.toggle('open', isProd);
      if (isProd && typeof window.renderT2AProductHub === 'function') window.renderT2AProductHub();

      // Sync 고객 조회 sub-tabs (일반정보 | 계약정보 + 계약정보 상단 보험사별 조회 바)
      const vGen = document.getElementById('vSubGenBtn');
      const vCon = document.getElementById('vSubConBtn');
      const topInsBar = document.getElementById('t2aTopInsBar');
      if (vGen) vGen.classList.toggle('on', !isViewCon);
      if (vCon) {
        vCon.classList.toggle('on', isViewCon);
        vCon.classList.toggle('mint', isViewCon);
      }
      if (topInsBar) topInsBar.style.display = isViewCon ? 'flex' : 'none';

      // Sync 고객 등록 sub-tabs (기본정보 | 상세정보 | 보험 계약정보)
      const rSub = t2aState.regSubTab || 'basic';
      const rB = document.getElementById('rSubBasicBtn');
      const rD = document.getElementById('rSubDetailBtn');
      const rP = document.getElementById('rSubPolicyBtn');
      const pB = document.getElementById('regPaneBasic');
      const pD = document.getElementById('regPaneDetail');
      const pP = document.getElementById('regPanePolicy');
      const rHint = document.getElementById('rSubHint');
      if (rB) rB.classList.toggle('on', rSub === 'basic');
      if (rD) rD.classList.toggle('on', rSub === 'detail');
      if (rP) rP.classList.toggle('on', rSub === 'policy');
      if (pB) pB.classList.toggle('open', rSub === 'basic');
      if (pD) pD.classList.toggle('open', rSub === 'detail');
      if (pP) pP.classList.toggle('open', rSub === 'policy');
      if (rHint) {
        rHint.textContent = rSub === 'basic'
          ? '성함, 연락처로 가볍게 고객등록'
          : (rSub === 'detail'
              ? '고객에 다양한 정보를 같이 등록'
              : '보험가입내역 등록 후 다양하게 활용해보세요');
      }
      if (isReg && rSub === 'policy' && typeof window.renderExactPolicyCustomerList === 'function') window.renderExactPolicyCustomerList();
    }

    // Header 3-pillar active sync
    const tView = document.getElementById('tabActiveBtn');
    const tReg = document.getElementById('tabRegBtn');
    const tCtrl = document.getElementById('tabCtrlBtn');
    if (tView) tView.classList.toggle('on', !isBl && t2aState.workTab === 'view');
    if (tReg) tReg.classList.toggle('on', !isBl && t2aState.workTab === 'register');
    if (tCtrl) tCtrl.classList.toggle('on', !isBl && t2aState.workTab === 'control');
    const tProd = document.getElementById('tabProdBtn');
    if (tProd) tProd.classList.toggle('on', !isBl && t2aState.workTab === 'product');

    const contacts = (typeof state !== 'undefined' && Array.isArray(state.contacts)) ? state.contacts : [];
    const total = contacts.length;
    const noGender = contacts.filter(c => !c.gender).length;
    const noAge = contacts.filter(c => !c.ageGroup).length;
    const unorg = contacts.filter(isUnorganized).length;
    const contractCnt = (typeof isContractCustomer === 'function')
      ? contacts.filter(c => isContractCustomer(c.phone, c.name, c._crmId)).length
      : 0;
    const anDone = contacts.filter(c => getAnalysisVal(c) === '완료').length;
    const anPlan = contacts.filter(c => getAnalysisVal(c) === '예정').length;
    const anNone = total - anDone - anPlan;

    // Header & Landing live count badges
    const elTopUnorg = document.getElementById('topUnorgCnt');
    if (elTopUnorg) elTopUnorg.textContent = unorg > 0 ? `미분류 ${unorg}` : '완료';
    const elLandAll = document.getElementById('landAllCntBadge');
    if (elLandAll) elLandAll.textContent = `전체 ${total}명`;
    const elLandCon = document.getElementById('landContractCntBadge');
    if (elLandCon) elLandCon.textContent = `상세정보 ${contractCnt}명`;
    const elVGen = document.getElementById('vSubGenCnt');
    if (elVGen) elVGen.textContent = total;
    const elVCon = document.getElementById('vSubConCnt');
    if (elVCon) elVCon.textContent = contractCnt;
    const prodUnorg = contacts.filter(c => !(c.insights || []).some(t => TOUCH_INSIGHT_SET.has(t))).length;
    const elTopProdUnorg = document.getElementById('topProdUnorgCnt');
    if (elTopProdUnorg) elTopProdUnorg.textContent = prodUnorg > 0 ? `미분류 ${prodUnorg}` : '완료';
    const elLandProdUnorg = document.getElementById('landProdUnorgBadge');
    if (elLandProdUnorg) elLandProdUnorg.textContent = prodUnorg > 0 ? `미분류 ${prodUnorg}명` : '정리 완료';
    const elLandUnorg = document.getElementById('landUnorgCntBadge');
    if (elLandUnorg) elLandUnorg.textContent = unorg > 0 ? `미분류 ${unorg}명` : '정리 완료';
    const chkSkip = document.getElementById('t2aSkipHomeChk');
    if (chkSkip) {
      try { chkSkip.checked = localStorage.getItem(LS_SKIP_HOME) === '1'; } catch (_) {}
    }

    // Legacy hidden mode cards sync (backward-safe)
    const vCard = document.getElementById('t2aModeViewCard');
    const cCard = document.getElementById('t2aModeCtrlCard');
    if (vCard) vCard.classList.toggle('on-view', t2aState.workTab === 'view');
    if (cCard) cCard.classList.toggle('on-ctrl', t2aState.workTab === 'control');
    const elVPill = document.getElementById('t2aViewPill');
    const elCPill = document.getElementById('t2aCtrlPill');
    if (elVPill) elVPill.textContent = t2aState.workTab === 'view' ? '선택됨' : `${total}명`;
    if (elCPill) elCPill.textContent = t2aState.workTab === 'control' ? '선택됨' : `미분류 ${unorg}명`;

    // Control Hub live counts
    const elUnorgDesc = document.getElementById('t2aUnorgDesc');
    if (elUnorgDesc) elUnorgDesc.innerHTML = `미정리 고객 <b>${unorg}명</b>을<br>성별·나이·보장분석·8대 인사이트로<br>5초 만에 정리합니다`;
    const elCoachCta = document.getElementById('t2aCoachCtaBtn');
    if (elCoachCta) elCoachCta.textContent = unorg > 0 ? `정리 시작하기 (${unorg}명) →` : `전체 고객 살펴보기 (${total}명) →`;

    const myGroupCnt = (state.insightsMeta || []).filter(m => !TOUCH_INSIGHT_SET.has(m.name) && !TAG_LOOKUP.has(m.name) && !LEGACY_SYSTEM_TRAIT_SET.has(m.name) && !LEGACY_SYSTEM_TRAIT_SET.has(m.name) && m.name !== '보장분석완료' && m.name !== '보장분석예정').length;
    const noProb = contacts.filter(c => !hasAnyProb(c)).length;

    const setTxt = (id, t) => { const e = document.getElementById(id); if (e) e.textContent = t; };
    setTxt('t2aNoGenderBadge', `미지정 ${noGender}명`);
    setTxt('t2aNoAgeBadge', `미지정 ${noAge}명`);
    setTxt('t2aNoProbBadge', `미지정 ${noProb}명`);
    setTxt('t2aMyGroupSummary', myGroupCnt > 0 ? `내가 직접 만든 자유 그룹 ${myGroupCnt}개` : '직접 만든 그룹 0개 · + 눌러 자유롭게 생성');
    setTxt('t2aMyGroupPill', `${myGroupCnt}개 →`);

    // Render P2-A Left Panel (Dynamic Semi-Circle Gauge + A~D Grade Bar + Top-3 Priority Actions)
    const leftPanel = document.getElementById('t2aP2LeftPanel');
    if (leftPanel) {
      const doneCnt = Math.max(0, total - unorg);
      const pct = total > 0 ? Math.round((doneCnt / total) * 100) : 0;
      const arcLen = Math.PI * 86; // ~270.18 for r=86 semicircle
      const dashOffset = (arcLen * (1 - pct / 100)).toFixed(1);

      const gradeCounts = { A: 0, B: 0, C: 0, D: 0, unset: 0 };
      const aNames = [];
      contacts.forEach(c => {
        const gid = evaluateProbGrade(c).id;
        if (gradeCounts[gid] !== undefined) gradeCounts[gid]++;
        else gradeCounts.unset++;
        if (gid === 'A') aNames.push(c.name || '고객');
      });

      const aPreview = aNames.length === 0
        ? '영업 온도에서 바로 권유할 고객을 골라보세요'
        : (aNames.length <= 2
            ? `${aNames.join(' · ')} 바로 연락 추천`
            : `${aNames.slice(0, 2).join(' · ')} 외 ${aNames.length - 2}명 바로 연락`);

      const barSegs = [
        { k: 'A', v: gradeCounts.A, c: '#2563eb' },
        { k: 'B', v: gradeCounts.B, c: '#0ea5e9' },
        { k: 'C', v: gradeCounts.C, c: '#38bdf8' },
        { k: 'D', v: gradeCounts.D, c: '#93c5fd' },
        { k: 'unset', v: gradeCounts.unset, c: '#cbd5e1' }
      ].filter(s => s.v > 0);

      leftPanel.innerHTML = `
        <div class="t2a-p2-gauge">
          <div class="t2a-p2-gauge-t">DB 정리 완성도</div>
          <div class="t2a-p2-gauge-svg">
            <svg viewBox="0 0 220 120" width="100%" height="100%">
              <defs>
                <linearGradient id="t2aGaugeGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stop-color="#38bdf8"/>
                  <stop offset="55%" stop-color="#0284c7"/>
                  <stop offset="100%" stop-color="#2563eb"/>
                </linearGradient>
              </defs>
              <path d="M 24 104 A 86 86 0 0 1 196 104" fill="none" stroke="#dbeafe" stroke-width="16" stroke-linecap="round"/>
              <path d="M 24 104 A 86 86 0 0 1 196 104" fill="none" stroke="url(#t2aGaugeGrad)" stroke-width="16" stroke-linecap="round"
                stroke-dasharray="${arcLen.toFixed(1)}" stroke-dashoffset="${dashOffset}" style="transition:stroke-dashoffset 0.35s ease;"/>
              <text x="110" y="86" text-anchor="middle" font-size="30" font-weight="900" fill="#0f172a">${pct}%</text>
              <text x="110" y="106" text-anchor="middle" font-size="11.5" font-weight="800" fill="#64748b">전체 ${total}명 중 ${doneCnt}명 완료</text>
            </svg>
          </div>
          <div class="t2a-p2-grade-bar">
            ${barSegs.length
              ? barSegs.map(s => `<div style="flex:${s.v};background:${s.c};"></div>`).join('')
              : `<div style="flex:1;background:#e2e8f0;"></div>`
            }
          </div>
          <div class="t2a-p2-grade-leg">
            <button type="button" class="t2a-p2-gleg-btn" style="color:#e11d48;" onclick="t2aJumpToProbGrade('grade:A')">상품제안 ${gradeCounts.A}</button>
            <button type="button" class="t2a-p2-gleg-btn" style="color:#059669;" onclick="t2aJumpToProbGrade('grade:B')">보험상담 ${gradeCounts.B}</button>
            <button type="button" class="t2a-p2-gleg-btn" style="color:#d97706;" onclick="t2aJumpToProbGrade('grade:C')">관계쌓기 ${gradeCounts.C}</button>
            <button type="button" class="t2a-p2-gleg-btn" style="color:#ea580c;" onclick="t2aJumpToProbGrade('grade:D')">거절주의 ${gradeCounts.D}</button>
            <button type="button" class="t2a-p2-gleg-btn" style="color:#94a3b8;" onclick="t2aJumpToProbGrade('unset')">미체크 ${gradeCounts.unset}</button>
          </div>
        </div>

        <div>
          <div class="t2a-p2-act-hd">
            <span>지금 바로 하면 좋은 정리</span>
          </div>
          <div class="t2a-p2-act-list">
            <button type="button" class="t2a-p2-act hot" id="t2aActGradeA" onclick="t2aJumpToProbGrade('grade:A')">
              <div>
                <div class="t2a-p2-act-t">상품 제안 가능 ${gradeCounts.A}명</div>
                <div class="t2a-p2-act-s">${escapeHtml(aPreview)}</div>
              </div>
              <span class="t2a-p2-act-go">보기 →</span>
            </button>
            <button type="button" class="t2a-p2-act" id="t2aActUnorg" onclick="openT2ACharCoach()">
              <div>
                <div class="t2a-p2-act-t">미분류 고객 ${unorg}명</div>
                <div class="t2a-p2-act-s">${unorg > 0 ? '한 명씩 성향 · 특성 · 영업온도 분류' : '모두 분류 완료! 전체 살펴보기'}</div>
              </div>
              <span class="t2a-p2-act-go">분류 →</span>
            </button>
            <button type="button" class="t2a-p2-act" id="t2aActAnalysis" onclick="openT2AQuickAssign('analysis')">
              <div>
                <div class="t2a-p2-act-t">보장분석 미진행 ${anNone}명</div>
                <div class="t2a-p2-act-s">진행 ${anDone + anPlan}명 · 바로 보장분석 연결</div>
              </div>
              <span class="t2a-p2-act-go">지정 →</span>
            </button>
          </div>
        </div>
      `;
    }

    // Sync Control Hub Landing ('home') vs Sub-modes ('unset' | 'all' | 'single')
    const cTab = t2aState.controlTab || 'home';
    const isHomeTab = cTab === 'home';
    const isUnsetTab = cTab === 'unset';
    const isSingleTab = cTab === 'single';
    const isAllTab = cTab === 'all';
    const blCnt = (state.blacklist || []).length;

    const homeUnsetEl = document.getElementById('t2aHomeUnsetBadge');
    const homeAllEl = document.getElementById('t2aHomeAllBadge');
    if (homeUnsetEl) homeUnsetEl.textContent = unorg > 0 ? `미분류 ${unorg}명` : '분류 완료';
    if (homeAllEl) homeAllEl.textContent = `전체 ${total}명`;

    const unsetCntEl = document.getElementById('t2aCtrlUnsetCnt');
    const allCntEl = document.getElementById('t2aCtrlAllCnt');
    if (unsetCntEl) unsetCntEl.textContent = `${unorg}명`;
    if (allCntEl) allCntEl.textContent = `${total}명`;

    document.querySelectorAll('#t2aControlTabBar .t2a-ctrl-tab').forEach(btn => {
      btn.classList.toggle('on', btn.getAttribute('data-ctab') === cTab);
    });
    const modeHintEl = document.getElementById('t2aCtrlModeHint');
    if (modeHintEl) {
      if (isUnsetTab) modeHintEl.textContent = '미분류된 고객만 바로 골라 빠르게 지정합니다';
      else if (isAllTab) modeHintEl.textContent = '아래 고객을 체크한 뒤 위 지정 버튼으로 한 번에 일괄 등록합니다';
      else modeHintEl.textContent = '좌측 고객을 선택해 4개 탭으로 빠르게 상세 분류합니다';
    }

    const homeHost = document.getElementById('t2aCtrlHome');
    const subHead = document.getElementById('t2aCtrlSubHead');
    const sqGrid = document.getElementById('t2aSquareGrid');
    const allBatchHost = document.getElementById('t2aAllBatchHost');
    const inlineHost = document.getElementById('t2aInlineCoachHost');

    if (homeHost) homeHost.classList.toggle('open', isHomeTab);
    if (subHead) subHead.style.display = isHomeTab ? 'none' : 'flex';
    if (sqGrid) sqGrid.style.display = (isHomeTab || isSingleTab || isAllTab) ? 'none' : '';
    if (allBatchHost) allBatchHost.classList.toggle('open', isAllTab);
    if (inlineHost) inlineHost.classList.toggle('open', isSingleTab);

    if (isSingleTab) {
      if (t2aState.workTab === 'control') {
        const list = state.contacts || [];
        if (list.length && (!t2aState.coachKey || !list.some(c => c.key === t2aState.coachKey))) {
          const firstUnorg = list.find(isUnorganized);
          t2aState.coachKey = (firstUnorg || list[0]).key;
        }
        renderT2ACharCoach(false);
      }
    } else if (isAllTab) {
      if (t2aState.workTab === 'control') {
        renderT2AAllBatch();
      }
    } else if (!isHomeTab && sqGrid) {
      const HUB_SVG = {
        ban: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>`,
        users: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
        cake: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8"/><path d="M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1"/><path d="M2 21h20"/><path d="M7 8v3"/><path d="M12 8v3"/><path d="M17 8v3"/></svg>`,
        target: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>`,
        clip: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 14l2 2 4-4"/></svg>`,
        cat1: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
        cat2: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`,
        cat3: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`,
        cat4: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>`,
        cat2_preg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`,
        cat2_child: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
        cat5: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M14 16H9m10 0h3v-3.15a1 1 0 0 0-.84-.99L16 11l-2.7-3.6a1 1 0 0 0-.8-.4H5.24a2 2 0 0 0-1.8 1.1l-.8 1.63A6 6 0 0 0 2 12.42V16h2"/><circle cx="6.5" cy="16.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/></svg>`,
        cat6: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>`,
        cat7: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>`,
        cat8: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>`,
        cat9: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>`,
        stetho: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1"/><path d="M8 15v1a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6v-4"/><circle cx="20" cy="10" r="2"/></svg>`,
        star: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`
      };

      const catStyles = [
        { color: '#0284c7', bg: '#f1f8ff', bd: '#d8e6f6', lip: '#cbdcf0' },
        { color: '#0d9488', bg: '#effcf9', bd: '#cdeee7', lip: '#b9e8df' },
        { color: '#0369a1', bg: '#f0f7ff', bd: '#d4e4f7', lip: '#c4daf2' },
        { color: '#4f46e5', bg: '#f3f2ff', bd: '#dee0fa', lip: '#d0d3f7' },
        { color: '#0891b2', bg: '#eefbfd', bd: '#cbeff5', lip: '#b6e6ef' },
        { color: '#059669', bg: '#eefcf4', bd: '#cef1dd', lip: '#bae9cf' },
        { color: '#e11d48', bg: '#fff2f4', bd: '#fbdbe1', lip: '#f8c9d1' },
        { color: '#2563eb', bg: '#eff5ff', bd: '#d4e3fc', lip: '#c2d8fb' }
      ];

      const coreTiles = [
        {
          id: 't2aGenderBatchBtn', onclick: "openT2AQuickAssign('gender')",
          icon: HUB_SVG.users, color: '#0284c7', title: '성별 지정', sub: '남성 · 여성',
          badgeId: 't2aNoGenderBadge',
          badgeText: isUnsetTab ? (noGender > 0 ? `미분류 ${noGender}` : '완료 ✓') : `${total - noGender}/${total}명`,
          badgeCls: isUnsetTab ? (noGender > 0 ? 'amber' : 'mint') : 'sky'
        },
        {
          id: 't2aAgeBatchBtn', onclick: "openT2AQuickAssign('age')",
          icon: HUB_SVG.cake, color: '#4f46e5', title: '나이대 지정', sub: '~10대 ~ 60대+',
          badgeId: 't2aNoAgeBadge',
          badgeText: isUnsetTab ? (noAge > 0 ? `미분류 ${noAge}` : '완료 ✓') : `${total - noAge}/${total}명`,
          badgeCls: isUnsetTab ? (noAge > 0 ? 'amber' : 'mint') : 'sky'
        },
        {
          id: 't2aProbBatchBtn', onclick: "openT2AQuickAssign('prob')",
          icon: HUB_SVG.target, color: '#e11d48', title: '영업 온도', sub: '상품제안 ~ 거절주의',
          badgeId: 't2aNoProbBadge',
          badgeText: isUnsetTab ? (noProb > 0 ? `미분류 ${noProb}` : '완료 ✓') : `${total - noProb}/${total}명`,
          badgeCls: isUnsetTab ? (noProb > 0 ? 'amber' : 'mint') : 'sky'
        },
        {
          id: 't2aAnalysisBatchBtn', onclick: "openT2AQuickAssign('analysis')",
          icon: HUB_SVG.clip, color: '#059669', title: '보장분석 여부', sub: '진행 · 미진행',
          badgeId: 't2aNoAnalysisBadge',
          badgeText: isUnsetTab ? (anNone > 0 ? `미진행 ${anNone}` : '완료 ✓') : `진행 ${total - anNone}명`,
          badgeCls: isUnsetTab ? (anNone > 0 ? 'amber' : 'mint') : 'mint'
        },
        {
          id: 't2aBlacklistBatchBtn', onclick: "openT2AQuickAssign('blacklist')",
          icon: HUB_SVG.ban, color: '#dc2626', title: '블랙 처리', sub: '차단 이동 · 복원',
          badgeText: `블랙 ${blCnt}명`, badgeCls: 'rose'
        }
      ];

      const catTiles = TAXONOMY_8.map((cat, i) => {
        const allCatTags = cat.groups.flatMap(g => g.tags);
        const filledCnt = contacts.filter(c => {
          const s = new Set(c.insights || []);
          return allCatTags.some(t => s.has(t));
        }).length;
        const unsetCnt = Math.max(0, total - filledCnt);
        const st = catStyles[i % catStyles.length];
        const subPreview = allCatTags.slice(0, 4).join(' · ') + (allCatTags.length > 4 ? ' 외' : '');
        return {
          dataCat: cat.id,
          onclick: `openT2AQuickAssign('${cat.id}')`,
          icon: HUB_SVG[cat.id] || HUB_SVG.cat1,
          color: st.color,
          title: cat.name.replace(/\s*\([^)]*\)/g, ''),
          sub: subPreview,
          badgeText: isUnsetTab ? (unsetCnt > 0 ? `미분류 ${unsetCnt}` : '완료 ✓') : `${filledCnt}명`,
          badgeCls: isUnsetTab ? (unsetCnt > 0 ? 'amber' : 'mint') : ''
        };
      });

      const noTouchCnt = contacts.filter(c => !(c.insights || []).some(t => TOUCH_INSIGHT_SET.has(t))).length;
      const extraTiles = [
        {
          id: 't2aCustomBatchBtn', onclick: "openT2AQuickAssign('custom')",
          icon: HUB_SVG.star, color: '#e11d48', title: '나만의 인사이트', sub: '직접 만든 그룹',
          badgeId: 't2aMyGroupPill', badgeText: `${myGroupCnt}개`, badgeCls: 'rose'
        }
      ];

      const all15 = [...coreTiles, ...catTiles, ...extraTiles];
      sqGrid.innerHTML = all15.map(t => `
        <button type="button" class="t2a-sq-tile" ${t.id ? `id="${t.id}"` : ''} ${t.dataCat ? `data-catbtn="${t.dataCat}"` : ''} onclick="${t.onclick}">
          <span class="t2a-sq-badge ${t.badgeCls || ''}" ${t.badgeId ? `id="${t.badgeId}"` : ''}>${t.badgeText}</span>
          <div class="t2a-sq-ico" style="color:${t.color};">${t.icon}</div>
          <div class="t2a-sq-t">${t.title}</div>
          <div class="t2a-sq-s">${t.sub}</div>
        </button>
      `).join('');
    }

    renderT2ALookupNav();
    renderT2ALookupShelf();
  };

  window.t2aJumpToProbGrade = function (pf) {
    t2aState.workTab = 'view';
    t2aState.lookupMenu = 'prob';
    if (typeof state !== 'undefined' && state.filters) {
      state.filters.probFilter = pf || '';
      state.page = 0;
    }
    if (typeof window.renderAll === 'function') window.renderAll();
    else window.syncT2AStudioUI();
  };

  window.focusT2AInsightFilter = function (tag) {
    t2aState.workTab = 'view';
    if (TOUCH_INSIGHT_SET.has(tag)) {
      t2aState.lookupMenu = 'touch';
      if (TOUCH_INSIGHT_CATS.life.includes(tag)) t2aState.lookupTouchTab = 'life';
      else if (TOUCH_INSIGHT_CATS.asset.includes(tag)) t2aState.lookupTouchTab = 'asset';
      else if (TOUCH_INSIGHT_CATS.etc && TOUCH_INSIGHT_CATS.etc.includes(tag)) t2aState.lookupTouchTab = 'etc';
      else t2aState.lookupTouchTab = 'health';
    } else {
      t2aState.lookupMenu = 'insight';
    }
  };

  window.openBojangAnalysis = function (key) {
    flushT2ASheetSync();
    const c = (typeof state !== 'undefined' && Array.isArray(state.contacts))
      ? state.contacts.find(x => x.key === key)
      : null;
    const params = new URLSearchParams();
    if (c && c.name) params.set('name', c.name);
    if (c && c.phone) params.set('phone', c.phone);
    if (c && c.uid) params.set('uid', c.uid);
    const qs = params.toString();
    const targetUrl = '../bojang/bojang.html?v=20261219_v2' + (qs ? '&' + qs : '');
    window.open(targetUrl, '_blank');
  };

  // ===== CLEAN 5-MENU LEFT LOOKUP NAV + RIGHT DYNAMIC SELECTOR SHELF =====
  window.selectT2ALookupMenu = function (menu) {
    const prevMenu = t2aState.lookupMenu;
    t2aState.lookupMenu = menu;
    if (typeof resetAllFilters === 'function' && (menu === 'all' || menu !== prevMenu)) {
      resetAllFilters();
      return;
    }
    renderT2ALookupNav();
    renderT2ALookupShelf();
  };

  window.setT2ALookupTouchTab = function (tab) {
    t2aState.lookupTouchTab = tab;
    renderT2ALookupShelf();
  };

  window.setT2ALookupCustomerTab = function (tab) {
    t2aState.lookupCustomerTab = tab;
    renderT2ALookupShelf();
  };

  window.setT2ALookupLifeTab = function (tab) {
    t2aState.lookupLifeTab = tab;
    renderT2ALookupShelf();
  };

  // ===== EXACT CRM DETAIL & POLICY FORM HELPERS (기존 crm_test.html + app.js 100% 동일 스키마) =====
  const EXACT_LIFE_COMPANIES = ["삼성생명","한화생명","교보생명","농협생명","메트라이프","KDB생명","DB생명","흥국생명","동양생명","미래에셋생명","라이나생명","푸폰현대생명","신한라이프","ABL생명","IM라이프","KB라이프","IBK연금보험","처브라이프","카디프생명","하나생명","AIA생명"];
  const EXACT_NONLIFE_COMPANIES = ["삼성화재","메리츠화재","DB손해보험","KB손해보험","현대해상","한화손해보험","롯데손해보험","흥국화재","하나손해보험","NH농협손해보험","라이나손보","AIG손보","MG손해보험"];
  const EXACT_COV_20 = ['운전자','자동차','바이크','펫보험','주택화재','재물보험','연금','종신','정기','진단비','주요치료비&생활비','수술비','간병&입원','치매장기요양','후유장해','치아','질병상해통합치료비','실손의료보험','종합보험','종합간편'];
  // Exact 62 Product Insights unified 1:1 with 상품 전략 & 컨트롤타워 (보장성 22 · 손보전략 13 · 생보전략 13 · 보장성기타 14)
  const EXACT_TOUCH_GROUPS = [
    { id: 'health', label: '보장성 (22)', items: ['종합플랜','3대 진단비','3대 치료&생활비','수술비','간병&입원','여성특화','여성암','자궁·난소 로봇수술','산후조리/출산','남성특화','전립선암','건강체/할인(무사고)','유병자/간편','초간편','암기왕력/재발','비급여/최신치료','중입자 치료','표적항암/리간드','가성비(1~2만원대)','체증/리필형','부모님/효도간병','어린이/자녀(입원·상해)'] },
    { id: 'life', label: '손보전략 (13)', items: ['운전자(일반)','화물/트럭 운전자','영업용/택시 운전자','고연령 운전자','바이크(이륜차)','주택화재(누수·급배수)','재물보험(일반)','식당/카페(화재·배상)','상가/매장','공장/창고','펫보험','골프','태아보험'] },
    { id: 'asset', label: '생보전략 (13)', items: ['종신','단기납/고환급(5·7·10년)','달러종신','달러연금','상속세/현금마련','살아서쓰는 종신(선지급)','메디컬 종신','리턴/페이백 종신','연금(노후)','자녀연금(금수저)','일시납(연금·종신)','정기','법인/경영인정기'] },
    { id: 'etc', label: '보장성기타 (14)', items: ['치매장기요양','레켐비(표적치매약물)','재가급여/복합재가','간병연금','상해(부위별·재해통합)','후유장해(상해·질병)','치아(일반·초간편)','유아/어린이 치아','실손','어무디(어깨·무릎·디스크)','고당대통(고혈압·당뇨·대상포진·통풍)','정신건강(정신과질환)','내시경/용종 수술','기타'] }
  ];

  function getCrmStorageKey() {
    return 'weracle_crm_customers_cache';
  }
  const _t2aCrmIdxCache = {
    rawRef: null,
    rawLen: -1,
    lsSig: null,
    list: [],
    byUid: new Map(),
    byId: new Map(),
    byPhone: new Map()
  };
  function invalidateT2ACrmIdxCache() {
    _t2aCrmIdxCache.rawRef = null;
    _t2aCrmIdxCache.rawLen = -1;
    _t2aCrmIdxCache.lsSig = null;
  }
  window.invalidateT2ACrmIdxCache = invalidateT2ACrmIdxCache;
  function getT2ACrmIdxCache() {
    const root = (typeof getRootWeracleWindow === 'function') ? getRootWeracleWindow() : null;
    const raw = (root && Array.isArray(root.globalCustomerData) && root.globalCustomerData.length > 0) ? root.globalCustomerData : null;
    if (raw) {
      if (_t2aCrmIdxCache.rawRef === raw && _t2aCrmIdxCache.rawLen === raw.length) {
        return _t2aCrmIdxCache;
      }
      _t2aCrmIdxCache.rawRef = raw;
      _t2aCrmIdxCache.rawLen = raw.length;
      _t2aCrmIdxCache.lsSig = null;
      _t2aCrmIdxCache.list = raw;
    } else {
      let rawLs = '';
      try { rawLs = localStorage.getItem(getCrmStorageKey()) || ''; } catch (_) {}
      const sig = rawLs.length + ':' + rawLs.slice(0, 64) + ':' + rawLs.slice(-64);
      if (_t2aCrmIdxCache.rawRef === null && _t2aCrmIdxCache.lsSig === sig) {
        return _t2aCrmIdxCache;
      }
      let arr = [];
      try {
        const parsed = JSON.parse(rawLs || '[]');
        if (Array.isArray(parsed)) arr = parsed;
      } catch (_) {}
      _t2aCrmIdxCache.rawRef = null;
      _t2aCrmIdxCache.rawLen = arr.length;
      _t2aCrmIdxCache.lsSig = sig;
      _t2aCrmIdxCache.list = arr;
    }
    const byUid = new Map();
    const byId = new Map();
    const byPhone = new Map();
    const list = _t2aCrmIdxCache.list;
    for (let i = 0; i < list.length; i++) {
      const r = list[i];
      if (!r) continue;
      if (r.UID) {
        const u = String(r.UID);
        if (!byUid.has(u)) byUid.set(u, r);
      }
      const rid = String(r['고객번호'] || r.ID || '').trim();
      if (rid && !byId.has(rid)) byId.set(rid, r);
      const rph = normalizePhone(r['폰번호'] || r['연락처'] || '');
      if (rph && !byPhone.has(rph)) byPhone.set(rph, r);
    }
    _t2aCrmIdxCache.byUid = byUid;
    _t2aCrmIdxCache.byId = byId;
    _t2aCrmIdxCache.byPhone = byPhone;
    return _t2aCrmIdxCache;
  }
  function readCrmListSafe() {
    return getT2ACrmIdxCache().list;
  }
  function saveCrmListSafe(list) {
    try { localStorage.setItem(getCrmStorageKey(), JSON.stringify(list)); } catch (_) {}
    invalidateT2ACrmIdxCache();
    if (typeof invalidateCrmLookupCache === 'function') invalidateCrmLookupCache();
  }
  function findCrmRecordForContact(c) {
    if (!c) return null;
    const idx = getT2ACrmIdxCache();
    if (c.uid) {
      const hit = idx.byUid.get(String(c.uid));
      if (hit) return hit;
    }
    if (c._crmId) {
      const hit = idx.byId.get(String(c._crmId));
      if (hit) return hit;
    }
    const ph = normalizePhone(c.phone);
    if (ph) {
      const hit = idx.byPhone.get(ph);
      if (hit) return hit;
    }
    return null;
  }

  window.exactAutoHyphenJuminOnly = function (inp) {
    let v = String(inp.value || '').replace(/[^0-9*]/g, '');
    if (v.length > 6) v = v.slice(0, 6) + '-' + v.slice(6, 13);
    inp.value = v;
  };

  window.exactAutoJumin = function (inp) {
    window.exactAutoHyphenJuminOnly(inp);
    const digits = String(inp.value || '').replace(/[^0-9]/g, '');
    if (digits.length < 7) return;
    const yy = parseInt(digits.slice(0, 2), 10);
    const mm = parseInt(digits.slice(2, 4), 10);
    const dd = parseInt(digits.slice(4, 6), 10);
    const g = digits.charAt(6);
    if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return;
    const century = (g === '3' || g === '4' || g === '7' || g === '8') ? 2000 : 1900;
    const fullY = century + yy;
    const now = new Date();
    let age = now.getFullYear() - fullY;
    if (now.getMonth() + 1 < mm || (now.getMonth() + 1 === mm && now.getDate() < dd)) age--;
    const gender = (g === '1' || g === '3' || g === '5' || g === '7') ? '남성' : '여성';
    const birth = `${fullY}-${String(mm).padStart(2,'0')}-${String(dd).padStart(2,'0')}`;
    let sMm = mm + 6;
    if (sMm > 12) sMm -= 12;
    const sang = `${String(sMm).padStart(2,'0')}월 ${String(dd).padStart(2,'0')}일`;
    const setV = (id, v) => { const e = document.getElementById(id); if (e) e.value = v; };
    setV('dtAge', age + '세');
    setV('dtGender', gender);
    setV('dtBirth', birth);
    setV('dtSangryung', sang);
  };

  window.toggleDtNoPhone = function (checked) {
    const bp = document.getElementById('dtPhone');
    if (!bp) return;
    bp.disabled = checked;
    bp.value = checked ? '폰없음' : '';
  };

  window.toggleDtPetArea = function (checked) {
    const box = document.getElementById('dtPetBox');
    if (!box) return;
    box.style.display = checked ? 'flex' : 'none';
    if (checked && document.getElementById('dtPetRows').children.length === 0) {
      window.addExactPetRow();
    }
  };

  window.addExactPetRow = function (prefill) {
    const list = document.getElementById('dtPetRows');
    if (!list) return;
    const row = document.createElement('div');
    row.className = 't2a-pet-row';
    row.style.cssText = 'display:grid;grid-template-columns:80px 1fr 1fr 74px 115px 1fr 1fr 30px;gap:6px;align-items:center;';
    const p = prefill || {};
    row.innerHTML = `
      <select class="t2a-cf-inp" style="height:32px;font-size:12px;padding:0 6px;">
        <option value="강아지" ${p.type==='강아지'?'selected':''}>강아지</option>
        <option value="고양이" ${p.type==='고양이'?'selected':''}>고양이</option>
        <option value="기타" ${p.type==='기타'?'selected':''}>기타</option>
      </select>
      <input type="text" class="t2a-cf-inp" style="height:32px;font-size:12px;" placeholder="품종" value="${escapeHtml(p.breed||'')}" />
      <input type="text" class="t2a-cf-inp" style="height:32px;font-size:12px;" placeholder="이름" value="${escapeHtml(p.name||'')}" />
      <select class="t2a-cf-inp" style="height:32px;font-size:12px;padding:0 4px;">
        <option value="수컷" ${p.sex==='수컷'?'selected':''}>수컷</option>
        <option value="암컷" ${p.sex==='암컷'?'selected':''}>암컷</option>
      </select>
      <input type="text" class="t2a-cf-inp" style="height:32px;font-size:12px;" placeholder="생년월일" value="${escapeHtml(p.birth||'')}" />
      <input type="text" class="t2a-cf-inp" style="height:32px;font-size:12px;" placeholder="모색" value="${escapeHtml(p.color||'')}" />
      <input type="text" class="t2a-cf-inp" style="height:32px;font-size:12px;" placeholder="등록번호" value="${escapeHtml(p.regNo||'')}" />
      <button type="button" onclick="this.parentElement.remove()" style="border:none;background:#fee2e2;color:#e11d48;height:30px;border-radius:7px;font-weight:900;cursor:pointer;">×</button>
    `;
    list.appendChild(row);
  };

  window.openExactSingleDetailForm = function (prefillKey) {
    const wiz = document.getElementById('detailWizardCards');
    const frm = document.getElementById('detailExactFormWrap');
    if (wiz) wiz.style.display = 'none';
    if (frm) frm.style.display = 'flex';
    window.refreshExactDetailCustomerSelect(prefillKey || '');
    if (prefillKey) window.loadCustomerIntoDetailForm(prefillKey);
    else window.resetExactDetailForm();
  };
  window.closeExactSingleDetailForm = function () {
    const wiz = document.getElementById('detailWizardCards');
    const frm = document.getElementById('detailExactFormWrap');
    if (wiz) wiz.style.display = 'flex';
    if (frm) frm.style.display = 'none';
  };

  let exactPolicyPickFilter = 'all';
  window.setExactPolicyPickFilter = function (f) {
    exactPolicyPickFilter = f;
    document.querySelectorAll('#polPickFilterBar button').forEach(b => b.classList.toggle('on', b.dataset.pf === f));
    window.renderExactPolicyCustomerList();
  };

  window.renderExactPolicyCustomerList = function () {
    const box = document.getElementById('regPolicyPickList');
    if (!box || typeof state === 'undefined') return;
    const q = (document.getElementById('regPolicySearch')?.value || '').trim().toLowerCase();
    const qDigits = q.replace(/[^0-9]/g, '');
    const list = (state.contacts || []).filter(c => {
      if (!q) return true;
      const nameHit = String(c.name || '').toLowerCase().includes(q);
      const phoneHit = qDigits ? String(c.phone || '').replace(/[^0-9]/g, '').includes(qDigits) : false;
      return nameHit || phoneHit;
    });
    if (!list.length) {
      box.innerHTML = `<div style="text-align:center;padding:34px 10px;color:#94a3b8;font-size:13px;font-weight:700;">${q ? '일치하는 고객이 없습니다.' : '등록된 고객이 없습니다.'}</div>`;
      return;
    }
    const pLimit = (q ? 120 : (t2aState.policyRegLimit || 80));
    const shownPol = list.slice(0, pLimit);
    const morePolBtn = list.length > pLimit
      ? `<div style="text-align:center;padding:14px 0 4px;"><button type="button" class="t2a-ab-clear" style="padding:8px 18px;font-size:12.5px;font-weight:800;" onclick="t2aState.policyRegLimit=(t2aState.policyRegLimit||80)+100;renderExactPolicyCustomerList()">+ 100명 더 보기 (현재 ${shownPol.length} / ${list.length}명 · 검색창에 이름 입력 시 즉시 표시)</button></div>`
      : '';
    box.innerHTML = shownPol.map(c => {
      const crm = findCrmRecordForContact(c);
      const insCnt = (crm && Array.isArray(crm['보험가입리스트'])) ? crm['보험가입리스트'].length : 0;
      const safeKey = escapeHtml(c.key).replace(/'/g, "\\'");
      return `
        <div class="t2a-pol-row">
          <div style="display:flex;align-items:center;gap:12px;min-width:0;flex-wrap:wrap;">
            <b style="font-size:14.5px;color:#0f172a;">${escapeHtml(c.name)}</b>
            <span style="font-size:13px;font-weight:700;color:#64748b;">${escapeHtml(formatPhone(c.phone))}</span>
            ${insCnt > 0 ? `<span class="contract-badge" style="margin:0;">계약 ${insCnt}건</span>` : ''}
          </div>
          <button type="button" class="t2a-pol-btn" onclick="selectCustomerForExactPolicy('${safeKey}')">보험계약정보 등록</button>
        </div>`;
    }).join('') + morePolBtn;
  };

  window.selectCustomerForExactPolicy = function (key) {
    const c = (state.contacts || []).find(x => x.key === key);
    if (!c) return;
    const crm = findCrmRecordForContact(c);
    const crmId = crm ? String(crm['고객번호'] || crm['사업자번호'] || crm.ID || '') : (c._crmId || '');
    openCrmBridgePopup(crmId ? 'policy_edit' : 'policy_new', {
      name: c.name || '', phone: c.phone || '', gender: c.gender || '',
      uid: c.uid || '', crmId
    });
  };

  window.backToPolicyCustomerPick = function () {
    const stepPick = document.getElementById('polStepPick');
    const stepForm = document.getElementById('polStepForm');
    if (stepPick) stepPick.style.display = 'flex';
    if (stepForm) stepForm.style.display = 'none';
    window.renderExactPolicyCustomerList();
  };

  window.refreshExactDetailCustomerSelect = function (selectedKey) {
    const sel = document.getElementById('dtLoadCustSelect');
    if (!sel || typeof state === 'undefined') return;
    const prev = selectedKey !== undefined ? selectedKey : sel.value;
    sel.innerHTML = '<option value="">+ 신규 고객 직접 입력</option>' +
      (state.contacts || []).map(c => `<option value="${escapeHtml(c.key)}">${escapeHtml(c.name)} (${escapeHtml(formatPhone(c.phone))})</option>`).join('');
    if (prev) sel.value = prev;
  };

  window.resetExactDetailForm = function () {
    ['dtCustId','dtName','dtJumin','dtAge','dtGender','dtBirth','dtSangryung','dtPhone','dtJob','dtJobDetail','dtAddrBase','dtAddrDetail','dtFamily','dtMemo'].forEach(id => {
      const e = document.getElementById(id); if (e) { e.value = ''; e.disabled = false; }
    });
    const st = document.getElementById('dtStatus'); if (st) st.value = '기본가망';
    const bs = document.getElementById('dtBusiness'); if (bs) bs.value = '';
    const np = document.getElementById('dtNoPhone'); if (np) np.checked = false;
    const dr = document.getElementById('dtDrivingCb'); if (dr) dr.checked = false;
    const dro = document.getElementById('dtDrivingOpts'); if (dro) dro.style.display = 'none';
    document.querySelectorAll('input[name="dtCarUsage"]').forEach(cb => cb.checked = false);
    const pc = document.getElementById('dtPetCb'); if (pc) pc.checked = false;
    const pb = document.getElementById('dtPetBox'); if (pb) pb.style.display = 'none';
    const pr = document.getElementById('dtPetRows'); if (pr) pr.innerHTML = '';
    const sel = document.getElementById('dtLoadCustSelect'); if (sel) sel.value = '';
  };

  window.loadCustomerIntoDetailForm = function (key) {
    window.resetExactDetailForm();
    if (!key) return;
    const sel = document.getElementById('dtLoadCustSelect'); if (sel) sel.value = key;
    const c = (state.contacts || []).find(x => x.key === key);
    if (!c) return;
    const crm = findCrmRecordForContact(c) || {};
    const setV = (id, v) => { const e = document.getElementById(id); if (e) e.value = v || ''; };
    setV('dtCustId', crm['고객번호'] || '');
    setV('dtName', crm['고객명'] || c.name || '');
    setV('dtStatus', crm['상태'] || '기본가망');
    setV('dtBusiness', crm['사업여부'] || '');
    setV('dtJumin', crm['주민번호'] || '');
    setV('dtAge', crm['나이'] ? String(crm['나이']).replace(/세$/, '') + '세' : '');
    setV('dtGender', crm['성별'] || c.gender || '');
    setV('dtBirth', crm['생일'] || crm['생년월일'] || '');
    setV('dtSangryung', crm['상령일'] || '');
    setV('dtPhone', formatPhone(crm['폰번호'] || c.phone || ''));
    setV('dtJob', crm['직업'] || '');
    setV('dtJobDetail', crm['상세업무'] || '');
    setV('dtAddrBase', crm['주소'] || '');
    setV('dtFamily', crm['가족사항'] || '');
    setV('dtMemo', crm['특이사항'] || c.memo || '');
    if (crm['운전여부'] === '예') {
      const dr = document.getElementById('dtDrivingCb'); if (dr) dr.checked = true;
      const dro = document.getElementById('dtDrivingOpts'); if (dro) dro.style.display = 'flex';
      const usages = String(crm['차량용도'] || '').split(/[,/]/).map(s => s.trim());
      document.querySelectorAll('input[name="dtCarUsage"]').forEach(cb => { cb.checked = usages.includes(cb.value); });
    }
    if (crm['반려동물']) {
      const pc = document.getElementById('dtPetCb'); if (pc) pc.checked = true;
      const pb = document.getElementById('dtPetBox'); if (pb) pb.style.display = 'flex';
      const parts = String(crm['반려동물']).split('/').map(s => s.trim());
      window.addExactPetRow({ type: parts[0] || '강아지', breed: parts[1] || '', name: parts[2] || '', sex: parts[3] || '수컷' });
    }
  };

  window.saveExactDetailForm = function () {
    const name = (document.getElementById('dtName')?.value || '').trim();
    const noPhone = !!document.getElementById('dtNoPhone')?.checked;
    const rawPhone = (document.getElementById('dtPhone')?.value || '').trim();
    const phone = noPhone ? '폰없음' : formatPhone(rawPhone);
    if (!name) { alert('고객명을 입력해 주세요.'); document.getElementById('dtName')?.focus(); return; }
    if (!noPhone && !phone) { alert('연락처를 입력하거나 폰없음을 체크해 주세요.'); document.getElementById('dtPhone')?.focus(); return; }

    const addr = [document.getElementById('dtAddrBase')?.value.trim(), document.getElementById('dtAddrDetail')?.value.trim()].filter(Boolean).join(' ');
    const carUsages = Array.from(document.querySelectorAll('input[name="dtCarUsage"]:checked')).map(cb => cb.value).join(', ');
    const petRows = Array.from(document.querySelectorAll('#dtPetRows .t2a-pet-row')).map(r => {
      const vals = Array.from(r.querySelectorAll('select, input')).map(el => el.value.trim()).filter(Boolean);
      return vals.join(' / ');
    }).filter(Boolean).join(', ');

    const crmList = readCrmListSafe();
    const selKey = document.getElementById('dtLoadCustSelect')?.value || '';
    let contact = selKey ? (state.contacts || []).find(x => x.key === selKey) : null;
    if (!contact && !noPhone) {
      contact = (state.contacts || []).find(x => normalizePhone(x.phone) === normalizePhone(phone)) || null;
    }
    if (!contact) {
      const uid = typeof generateContactUid === 'function' ? generateContactUid() : ('U' + Date.now());
      contact = {
        key: 'u:' + uid, uid, date: new Date().toLocaleString('ko-KR'),
        name, phone: noPhone ? '' : phone, source: '상세정보 등록', tags: '연락처', status: '관리중',
        gender: document.getElementById('dtGender')?.value || '', ageGroup: '', insights: [],
        memo: document.getElementById('dtMemo')?.value.trim() || ''
      };
      state.contacts.unshift(contact);
    } else {
      contact.name = name;
      if (!noPhone && phone) contact.phone = phone;
      const g = document.getElementById('dtGender')?.value;
      if (g) contact.gender = g;
      const m = document.getElementById('dtMemo')?.value.trim();
      if (m) contact.memo = m;
    }
    const ageNum = parseInt(String(document.getElementById('dtAge')?.value || '').replace(/[^0-9]/g, ''), 10);
    if (!isNaN(ageNum) && ageNum > 0) {
      contact.ageGroup = ageNum < 20 ? '20대 미만' : (ageNum < 30 ? '20대' : (ageNum < 40 ? '30대' : (ageNum < 50 ? '40대' : (ageNum < 60 ? '50대' : '60대 이상'))));
    }

    let existingCrm = findCrmRecordForContact(contact);
    const nextNo = String(crmList.reduce((mx, r) => Math.max(mx, parseInt(r['고객번호'], 10) || 0), 0) + 1);
    const payload = Object.assign({}, existingCrm || {}, {
      '고객번호': (existingCrm && existingCrm['고객번호']) || document.getElementById('dtCustId')?.value || nextNo,
      'UID': contact.uid || '',
      '고객명': name,
      '상태': document.getElementById('dtStatus')?.value || '기본가망',
      '사업여부': document.getElementById('dtBusiness')?.value || '',
      '주민번호': document.getElementById('dtJumin')?.value.trim() || '',
      '나이': isNaN(ageNum) ? '' : String(ageNum),
      '성별': document.getElementById('dtGender')?.value || contact.gender || '',
      '생일': document.getElementById('dtBirth')?.value || '',
      '상령일': document.getElementById('dtSangryung')?.value || '',
      '폰번호': phone,
      '직업': document.getElementById('dtJob')?.value.trim() || '',
      '상세업무': document.getElementById('dtJobDetail')?.value.trim() || '',
      '주소': addr,
      '가족사항': document.getElementById('dtFamily')?.value.trim() || '',
      '운전여부': document.getElementById('dtDrivingCb')?.checked ? '예' : '',
      '차량용도': carUsages,
      '반려동물': document.getElementById('dtPetCb')?.checked ? petRows : '',
      '특이사항': document.getElementById('dtMemo')?.value.trim() || '',
      '보험가입리스트': (existingCrm && Array.isArray(existingCrm['보험가입리스트'])) ? existingCrm['보험가입리스트'] : []
    });
    if (existingCrm) {
      const idx = crmList.indexOf(existingCrm);
      if (idx >= 0) crmList[idx] = payload;
    } else {
      crmList.unshift(payload);
    }
    saveCrmListSafe(crmList);
    persistContacts(true);
    renderAll();
    window.refreshExactDetailCustomerSelect(contact.key);
    if (typeof showToast === 'function') showToast(`'${name}' 님의 상세정보가 저장되었습니다.`);
  };

  // --- Policy (보험 계약정보) Exact Form Helpers ---
  let exactPolicyType = '장기보험';
  window.setExactPolicyType = function (type) {
    exactPolicyType = type;
    document.getElementById('polTypeLongBtn')?.classList.toggle('on', type === '장기보험');
    document.getElementById('polTypeCarBtn')?.classList.toggle('on', type === '자동차보험');
    const lw = document.getElementById('polLongWrap'); if (lw) lw.style.display = type === '장기보험' ? 'block' : 'none';
    const cw = document.getElementById('polCarWrap'); if (cw) cw.style.display = type === '자동차보험' ? 'block' : 'none';
  };
  window.setExactPolicySubTab = function (kind, tab) {
    if (kind === 'long') {
      ['basic','detail','alril'].forEach(t => {
        const cap = t.charAt(0).toUpperCase() + t.slice(1);
        document.getElementById('polLTab' + cap)?.classList.toggle('on', t === tab);
        const p = document.getElementById('polLPane' + cap);
        if (p) p.style.display = t === tab ? 'flex' : 'none';
      });
    } else {
      ['basic','detail'].forEach(t => {
        const cap = t.charAt(0).toUpperCase() + t.slice(1);
        document.getElementById('polCTab' + cap)?.classList.toggle('on', t === tab);
        const p = document.getElementById('polCPane' + cap);
        if (p) p.style.display = t === tab ? 'flex' : 'none';
      });
    }
  };
  window.togglePolDiffInsured = function (kind, checked) {
    if (kind === 'long') {
      const d = document.getElementById('polLDiffBox'); if (d) d.style.display = checked ? 'grid' : 'none';
      const s = document.getElementById('polLSameBox'); if (s) s.style.display = checked ? 'none' : 'block';
    }
  };
  window.updateExactInsCompanies = function (cls) {
    const sel = document.getElementById('polLCompany');
    if (!sel) return;
    const arr = cls === '생명보험' ? EXACT_LIFE_COMPANIES : (cls === '손해보험' ? EXACT_NONLIFE_COMPANIES : []);
    sel.innerHTML = '<option value="">선택</option>' + arr.map(c => `<option value="${c}">${c}</option>`).join('');
  };
  window.toggleExactPayMethod = function (kind, val) {
    if (kind === 'long') {
      document.getElementById('polLCardRow').style.display = val === '카드' ? 'grid' : 'none';
      document.getElementById('polLBankRow').style.display = val === '자동이체' ? 'grid' : 'none';
    } else {
      document.getElementById('polCCardRow').style.display = val === '카드' ? 'grid' : 'none';
      document.getElementById('polCBankRow').style.display = val === '가상계좌' ? 'grid' : 'none';
    }
  };
  window.calcExactCarRenewal = function (startVal) {
    if (!startVal) return;
    const d = new Date(startVal);
    if (isNaN(d.getTime())) return;
    d.setFullYear(d.getFullYear() + 1);
    const r = document.getElementById('polCRenewal');
    if (r) r.value = d.toISOString().slice(0, 10);
  };
  window.addExactAlrilRow = function () {
    const box = document.getElementById('polLAlrilRows');
    if (!box) return;
    const row = document.createElement('div');
    row.className = 't2a-alril-row';
    row.style.cssText = 'border:1px solid #d5e8fa;border-radius:12px;padding:12px 14px;background:#ffffff;display:flex;flex-direction:column;gap:8px;';
    row.innerHTML = `
      <div style="display:grid;grid-template-columns:1.5fr 1fr 1fr 1.2fr 30px;gap:8px;align-items:end;">
        <div class="t2a-cf-fg"><label>병명</label><input type="text" class="t2a-cf-inp al-disease" placeholder="예: 고혈압, 위염" /></div>
        <div class="t2a-cf-fg"><label>시작일</label><input type="date" class="t2a-cf-inp al-start" /></div>
        <div class="t2a-cf-fg"><label>종료일</label><input type="date" class="t2a-cf-inp al-end" /></div>
        <div class="t2a-cf-fg"><label>병원</label><input type="text" class="t2a-cf-inp al-hosp" placeholder="병원명" /></div>
        <button type="button" onclick="this.closest('.t2a-alril-row').remove()" style="height:36px;border:none;background:#fee2e2;color:#e11d48;border-radius:8px;font-weight:900;cursor:pointer;">×</button>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
        <label class="t2a-cf-pillchk"><input type="checkbox" class="al-treat" /><span>치료</span></label>
        <label class="t2a-cf-pillchk"><input type="checkbox" class="al-med" /><span>투약</span></label>
        <label class="t2a-cf-pillchk"><input type="checkbox" class="al-hospit" /><span>입원</span></label>
        <label class="t2a-cf-pillchk"><input type="checkbox" class="al-surg" /><span>수술</span></label>
        <label class="t2a-cf-pillchk"><input type="checkbox" class="al-exam" /><span>정밀검사</span></label>
        <select class="t2a-cf-inp al-recur" style="width:110px;height:32px;font-size:12px;"><option value="">재발 여부</option><option value="없음">재발 없음</option><option value="있음">재발 있음</option></select>
        <select class="t2a-cf-inp al-cure" style="width:110px;height:32px;font-size:12px;"><option value="">완치 여부</option><option value="완치">완치</option><option value="관리중">관리중</option></select>
      </div>
    `;
    box.appendChild(row);
  };
  window.refreshExactPolicyForm = function (selectedKey) {
    const covBox = document.getElementById('polLCovPills');
    if (covBox && covBox.children.length === 0) {
      covBox.innerHTML = EXACT_COV_20.map(opt => `<label class="t2a-cf-pillchk"><input type="checkbox" name="polLCov" value="${opt}" /><span>${opt}</span></label>`).join('');
    }
    if (selectedKey) {
      window.selectCustomerForExactPolicy(selectedKey);
    } else {
      window.backToPolicyCustomerPick();
    }
  };
  window.onExactPolicyTargetChange = function (key) {
    const txt = document.getElementById('polTargetStatusTxt');
    if (!txt) return;
    if (!key) { txt.textContent = ''; return; }
    const c = (state.contacts || []).find(x => x.key === key);
    const crm = findCrmRecordForContact(c);
    const cnt = (crm && Array.isArray(crm['보험가입리스트'])) ? crm['보험가입리스트'].length : 0;
    txt.textContent = cnt > 0 ? `현재 등록된 보험 ${cnt}건 · 저장 시 추가됩니다` : '신규 계약 등록 시 자동으로 [계약 고객]으로 연결됩니다';
  };
  window.resetExactPolicyForm = function () {
    ['polLContractor','polLInsured','polLInsuredBirth','polLBasicInsured','polLProduct','polLDate','polLRenewal','polLPremium','polLCardNo','polLCardValid','polLBankName','polLAccountNo','polCCarNo','polCCarModel','polCStartDate','polCRenewal','polCPremium','polCCardNo','polCCardValid','polCBankName','polCAccountNo'].forEach(id => {
      const e = document.getElementById(id); if (e) e.value = '';
    });
    ['polLClass','polLCompany','polLPayPeriod','polLExpire','polLPayMethod','polLPayDate','polCCarUsage','polCCompany','polCDriver','polCAge','polCPayMethod'].forEach(id => {
      const e = document.getElementById(id); if (e) e.value = '';
    });
    document.querySelectorAll('input[name="polLCov"]').forEach(cb => cb.checked = false);
    const ar = document.getElementById('polLAlrilRows'); if (ar) ar.innerHTML = '';
    window.toggleExactPayMethod('long', '');
    window.toggleExactPayMethod('car', '');
  };
  window.saveExactPolicyForm = function () {
    const key = document.getElementById('polTargetCustSelect')?.value || '';
    if (!key) { alert('먼저 보험 계약을 등록할 대상 고객을 선택해 주세요.'); return; }
    const c = (state.contacts || []).find(x => x.key === key);
    if (!c) return;

    let insObj;
    if (exactPolicyType === '장기보험') {
      const comp = document.getElementById('polLCompany')?.value || '';
      const prod = document.getElementById('polLProduct')?.value.trim() || '';
      if (!comp && !prod) { alert('보험사명 또는 상품명을 입력해 주세요.'); return; }
      const covs = Array.from(document.querySelectorAll('input[name="polLCov"]:checked')).map(cb => cb.value).join(', ');
      const alrils = Array.from(document.querySelectorAll('#polLAlrilRows .t2a-alril-row')).map(r => ({
        '병명': r.querySelector('.al-disease')?.value.trim() || '',
        '시작일': r.querySelector('.al-start')?.value || '',
        '종료일': r.querySelector('.al-end')?.value || '',
        '병원': r.querySelector('.al-hosp')?.value.trim() || '',
        '치료': !!r.querySelector('.al-treat')?.checked,
        '투약': !!r.querySelector('.al-med')?.checked,
        '입원': !!r.querySelector('.al-hospit')?.checked,
        '수술': !!r.querySelector('.al-surg')?.checked,
        '정밀검사': !!r.querySelector('.al-exam')?.checked,
        '재발': r.querySelector('.al-recur')?.value || '',
        '완치': r.querySelector('.al-cure')?.value || ''
      })).filter(x => x['병명']);
      insObj = {
        '보험종류': '장기보험',
        '보험분류': document.getElementById('polLClass')?.value || '',
        '보험사명': comp,
        '상품명': prod,
        '가입내역': covs,
        '체결일': document.getElementById('polLDate')?.value || '',
        '납입기간': document.getElementById('polLPayPeriod')?.value || '',
        '만기일': document.getElementById('polLExpire')?.value || '',
        '갱신일': document.getElementById('polLRenewal')?.value || '',
        '보험료': (document.getElementById('polLPremium')?.value || '').replace(/[^0-9]/g, ''),
        '결제방식': document.getElementById('polLPayMethod')?.value || '',
        '결제일': document.getElementById('polLPayDate')?.value || '',
        '카드번호': document.getElementById('polLCardNo')?.value.trim() || '',
        '유효기간': document.getElementById('polLCardValid')?.value.trim() || '',
        '은행명': document.getElementById('polLBankName')?.value.trim() || '',
        '계좌번호': document.getElementById('polLAccountNo')?.value.trim() || '',
        '계약자': document.getElementById('polLDiffCb')?.checked ? (document.getElementById('polLContractor')?.value.trim() || c.name) : c.name,
        '피보험자': document.getElementById('polLDiffCb')?.checked ? (document.getElementById('polLInsured')?.value.trim() || c.name) : (document.getElementById('polLBasicInsured')?.value.trim() || c.name),
        '피보험자생년월일': document.getElementById('polLInsuredBirth')?.value.trim() || '',
        '알릴의무사항': alrils
      };
    } else {
      const comp = document.getElementById('polCCompany')?.value || '';
      const carNo = document.getElementById('polCCarNo')?.value.trim() || '';
      if (!comp && !carNo) { alert('보험사명 또는 차량번호를 입력해 주세요.'); return; }
      const usage = document.getElementById('polCCarUsage')?.value || '';
      const bikeU = document.querySelector('input[name="polCBikeUsage"]:checked')?.value || '';
      insObj = {
        '보험종류': '자동차보험',
        '차량용도': usage === '이륜차' && bikeU ? `이륜차(${bikeU})` : usage,
        '차_보험사명': comp,
        '다이렉트여부': document.getElementById('polCDirect')?.checked ? '다이렉트' : '',
        '차량번호': carNo,
        '차종': document.getElementById('polCCarModel')?.value.trim() || '',
        '운전자특약': document.getElementById('polCDriver')?.value || '',
        '연령특약': document.getElementById('polCAge')?.value || '',
        '책임개시일': document.getElementById('polCStartDate')?.value || '',
        '갱신일': document.getElementById('polCRenewal')?.value || '',
        '차_보험료': (document.getElementById('polCPremium')?.value || '').replace(/[^0-9]/g, ''),
        '차_결제방식': document.getElementById('polCPayMethod')?.value || '',
        '차_카드번호': document.getElementById('polCCardNo')?.value.trim() || '',
        '차_유효기간': document.getElementById('polCCardValid')?.value.trim() || '',
        '차_은행명': document.getElementById('polCBankName')?.value.trim() || '',
        '차_계좌번호': document.getElementById('polCAccountNo')?.value.trim() || ''
      };
    }

    const crmList = readCrmListSafe();
    let rec = findCrmRecordForContact(c);
    if (!rec) {
      const nextNo = String(crmList.reduce((mx, r) => Math.max(mx, parseInt(r['고객번호'], 10) || 0), 0) + 1);
      rec = {
        '고객번호': nextNo, 'UID': c.uid || '', '고객명': c.name, '상태': '체결유지',
        '성별': c.gender || '', '폰번호': formatPhone(c.phone), '특이사항': c.memo || '',
        '보험가입리스트': []
      };
      crmList.unshift(rec);
    } else {
      rec['상태'] = '체결유지';
    }
    rec['보험가입리스트'] = Array.isArray(rec['보험가입리스트']) ? rec['보험가입리스트'] : [];
    rec['보험가입리스트'].unshift(insObj);
    saveCrmListSafe(crmList);
    renderAll();
    window.resetExactPolicyForm();
    window.selectCustomerForExactPolicy(key);
    if (typeof showToast === 'function') showToast(`'${c.name}' 님의 ${exactPolicyType} 계약이 저장되었습니다.`);
  };

  // ===== 1:1 CUSTOMER PROFILE VIEW MODAL v3 (기존 CRM 실제 필드 100% + 신규 인사이트/분류 3탭 통합) =====
  window.t2aProfSetTab = function (key, tab) {
    t2aState.profTab = tab;
    window.openT2AProfileView(key);
  };

  window.t2aProfSetBasic = function (key, field, val) {
    const c = (state.contacts || []).find(x => x.key === key);
    if (!c) return;
    if (field === 'gender') c.gender = (c.gender === val) ? '' : val;
    else if (field === 'ageGroup') c.ageGroup = (c.ageGroup === val) ? '' : val;
    else if (field === 'analysis') setAnalysisVal(c, val === '진행' ? '완료' : '');
    else if (field === 'grade') {
      const cur = evaluateProbGrade(c).id;
      applyProbGradeDirect(c, cur === val ? '' : val);
    }
    window.openT2AProfileView(key);
    persistT2AContacts();
    scheduleBackgroundRenderAll(false);
  };

  window.t2aProfSaveMemo = function (key) {
    const c = (state.contacts || []).find(x => x.key === key);
    const inp = document.getElementById('t2aProfMemoInp');
    if (!c || !inp) return;
    c.memo = inp.value.trim();
    const crmList = readCrmListSafe();
    const ph = normalizePhone(c.phone);
    const rec = crmList.find(r =>
      (c.uid && r.UID && String(r.UID) === String(c.uid)) ||
      (c._crmId && String(r['고객번호'] || r.ID || '') === String(c._crmId)) ||
      (ph && normalizePhone(r['폰번호'] || r['연락처'] || '') === ph)
    );
    if (rec) {
      rec['특이사항'] = c.memo;
      saveCrmListSafe(crmList);
    }
    persistT2AContacts();
    renderAll();
    if (typeof showToast === 'function') showToast('특이사항(메모)이 저장되었습니다.');
  };

  window.t2aProfToggleTag = function (key, tag, isTouch) {
    const c = (state.contacts || []).find(x => x.key === key);
    if (!c || !tag) return;
    c.insights = Array.isArray(c.insights) ? c.insights : [];
    const idx = c.insights.indexOf(tag);
    if (idx >= 0) c.insights.splice(idx, 1);
    else c.insights.push(tag);
    if (isTouch && typeof markContactTouchEdited === 'function') markContactTouchEdited(c);
    window.openT2AProfileView(key);
    persistT2AContacts();
    scheduleBackgroundRenderAll(false);
  };

  window.t2aProfSetTouchTab = function (key, tabId) {
    t2aState.profTouchTab = tabId;
    window.openT2AProfileView(key);
  };

  window.t2aProfAddCustomInsight = function (key) {
    const c = (state.contacts || []).find(x => x.key === key);
    const inp = document.getElementById('t2aProfNewCustomInp');
    if (!c || !inp) return;
    const name = inp.value.trim();
    if (!name) { inp.focus(); return; }
    state.insightsMeta = Array.isArray(state.insightsMeta) ? state.insightsMeta : [];
    if (!state.insightsMeta.some(m => m.name === name)) {
      state.insightsMeta.push({ name, color: '#0ea5e9' });
      if (typeof saveInsightsMetaLocal === 'function') saveInsightsMetaLocal();
    }
    c.insights = Array.isArray(c.insights) ? c.insights : [];
    if (!c.insights.includes(name)) c.insights.push(name);
    window.openT2AProfileView(key);
    persistT2AContacts();
    scheduleBackgroundRenderAll(false);
    if (typeof showToast === 'function') showToast(`'${name}' 인사이트가 추가되었습니다.`);
  };

  window.t2aProfToggleInsSection = function (key, sec) {
    t2aState.profOpenInsSec = (t2aState.profOpenInsSec === sec) ? '' : sec;
    window.openT2AProfileView(key);
  };
  window.t2aProfSetCustTab = function (key, tabId) {
    t2aState.profCustTab = tabId;
    window.openT2AProfileView(key);
  };
  window.t2aProfSetLifeTab = function (key, tabId) {
    t2aState.profLifeTab = tabId;
    window.openT2AProfileView(key);
  };

  window.t2aGetEnrichedContactsForBridge = function () {
    return (state.contacts || []).map(c => {
      const g = evaluateProbGrade(c);
      return Object.assign({}, c, { probGrade: (g && g.id && g.id !== 'unset') ? g.id : '' });
    });
  };

  window.t2aApplyBridgeInsightSync = function (payload) {
    if (!payload || typeof state === 'undefined') return;
    if (typeof syncContractedIntoGeneralList === 'function') syncContractedIntoGeneralList();
    const ph = normalizePhone(payload.phone || '');
    const nm = String(payload.name || '').trim();
    const uid = String(payload.uid || '').trim();
    const crmId = String(payload.crmId || '').trim();
    let c = (state.contacts || []).find(x =>
      (uid && x.uid && String(x.uid) === uid) ||
      (crmId && x._crmId && String(x._crmId) === crmId) ||
      (ph && normalizePhone(x.phone) === ph) ||
      (nm && String(x.name || '').trim() === nm)
    );
    if (!c) return;
    const preserveAn = (c.insights || []).filter(t => t === '보장분석완료' || t === '보장분석예정');
    const incoming = Array.isArray(payload.insights) ? payload.insights.filter(Boolean) : [];
    c.insights = Array.from(new Set([...preserveAn, ...incoming]));
    if (typeof payload.probGrade === 'string') {
      applyProbGradeDirect(c, payload.probGrade);
    }
    if (typeof markContactTouchEdited === 'function') markContactTouchEdited(c);
    if (Array.isArray(payload.customMeta) && payload.customMeta.length > 0) {
      state.insightsMeta = Array.isArray(state.insightsMeta) ? state.insightsMeta : [];
      let metaAdded = false;
      payload.customMeta.forEach(mName => {
        const clean = String(mName || '').trim();
        if (clean && !state.insightsMeta.some(m => m && m.name === clean)) {
          state.insightsMeta.push({ name: clean, color: '#0ea5e9' });
          metaAdded = true;
        }
      });
      if (metaAdded && typeof saveInsightsMetaLocal === 'function') saveInsightsMetaLocal();
    }
    persistT2AContacts();
    renderAll();
  };

  window.t2aProfJumpEditDetail = function (key, stepNum) {
    const c = (state.contacts || []).find(x => x.key === key);
    if (!c) return;
    const crm = findCrmRecordForContact(c);
    const crmId = crm ? String(crm['고객번호'] || crm['사업자번호'] || crm.ID || '') : (c._crmId || '');
    const st = stepNum || 1;
    let mode;
    if (st === 3) mode = crmId ? 'policy_edit' : 'policy_new';
    else if (st === 2) mode = crmId ? 'edit_insight' : 'insight_new';
    else mode = crmId ? 'edit_detail' : 'register';
    closeT2AProfileView();
    openCrmBridgePopup(mode, {
      name: c.name || '', phone: c.phone || '', gender: c.gender || '',
      uid: c.uid || '', crmId,
      memo: c.memo || '',
      defaultStatus: crmId ? '' : (st === 3 ? '체결유지' : '기본가망')
    });
  };

  window.t2aProfJumpAddPolicy = function (key) {
    const c = (state.contacts || []).find(x => x.key === key);
    if (!c) return;
    const crm = findCrmRecordForContact(c);
    const crmId = crm ? String(crm['고객번호'] || crm['사업자번호'] || crm.ID || '') : (c._crmId || '');
    closeT2AProfileView();
    openCrmBridgePopup(crmId ? 'policy_edit' : 'policy_new', {
      name: c.name || '', phone: c.phone || '', gender: c.gender || '',
      uid: c.uid || '', crmId
    });
  };

  function maskJuminDisplay(raw, showFull) {
    const s = String(raw || '').trim();
    if (!s || s === '-') return '-';
    const d = s.replace(/[^0-9]/g, '');
    if (d.length >= 13) {
      return showFull ? `${d.slice(0, 6)}-${d.slice(6, 13)}` : `${d.slice(0, 6)}-${d.slice(6, 7)}******`;
    }
    if (d.length >= 7) {
      return showFull ? `${d.slice(0, 6)}-${d.slice(6)}` : `${d.slice(0, 6)}-${d.slice(6, 7)}******`;
    }
    return s;
  }

  function copyStringSafe(text, label) {
    if (!text || text === '-') return;
    const done = () => { if (typeof showToast === 'function') showToast(`${label || '내용'}을(를) 복사했습니다.`); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.cssText = 'position:fixed;left:-9999px;';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); } catch (_) {}
        ta.remove();
        done();
      });
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;left:-9999px;';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (_) {}
      ta.remove();
      done();
    }
  }

  window.t2aProfCopyText = function (text, label) {
    copyStringSafe(text, label);
  };

  window.t2aProfToggleJumin = function (key) {
    t2aState.profShowJumin = !t2aState.profShowJumin;
    window.openT2AProfileView(key);
  };

  window.t2aProfOpenCopyMenu = function (ev, btn, key) {
    if (ev) { ev.stopPropagation(); ev.preventDefault(); }
    const menu = document.getElementById('t2aProfCopyMenu');
    if (!menu) return;
    if (menu.style.display === 'flex' && menu._activeKey === key) {
      menu.style.display = 'none';
      menu._activeKey = null;
      return;
    }
    const c = (state.contacts || []).find(x => x.key === key);
    if (!c) return;
    const r = findCrmRecordForContact(c) || {};
    menu._activeKey = key;
    menu._copyPayload = {
      name: c.name || r['고객명'] || '-',
      jumin: r['주민번호'] || r['사업자번호'] || '-',
      phone: formatPhone(r['폰번호'] || c.phone || '-'),
      address: String(r['주소'] || '-').replace(/\n/g, ' '),
      job: r['직업'] || '-'
    };
    menu.innerHTML = `
      <button type="button" onclick="t2aProfExecCopy(false)">
        <b>전체 복사</b>
        <span>주민번호 전체 포함 (13자리)</span>
      </button>
      <button type="button" onclick="t2aProfExecCopy(true)">
        <b>마스킹 복사</b>
        <span>주민번호 뒷자리 마스킹 (******)</span>
      </button>
    `;
    menu.style.display = 'flex';
    const rect = btn.getBoundingClientRect();
    const mw = 235;
    let left = Math.max(10, Math.min(rect.right - mw, window.innerWidth - mw - 10));
    let top = rect.bottom + 6;
    if (top + 120 > window.innerHeight) top = Math.max(10, rect.top - 120);
    menu.style.left = left + 'px';
    menu.style.top = top + 'px';
  };

  window.t2aProfExecCopy = function (masked) {
    const menu = document.getElementById('t2aProfCopyMenu');
    if (!menu || !menu._copyPayload) return;
    const p = menu._copyPayload;
    const juminOut = masked ? maskJuminDisplay(p.jumin, false) : maskJuminDisplay(p.jumin, true);
    const lines = [
      `성함: ${p.name}`,
      `주민번호: ${juminOut}`,
      `연락처: ${p.phone}`,
      `주소: ${p.address}`,
      `직업: ${p.job}`
    ].join('\n');
    menu.style.display = 'none';
    menu._activeKey = null;
    copyStringSafe(lines, masked ? '전달용 고객정보(마스킹)' : '전달용 고객정보(전체)');
  };

  document.addEventListener('click', (ev) => {
    const menu = document.getElementById('t2aProfCopyMenu');
    if (menu && menu.style.display === 'flex' && !menu.contains(ev.target) && ev.target.id !== 't2aProfCopyBtn') {
      menu.style.display = 'none';
      menu._activeKey = null;
    }
  });

  window.t2aProfRunCrmAction = function (key, action) {
    const c = (state.contacts || []).find(x => x.key === key);
    if (!c) return;
    const crm = findCrmRecordForContact(c);
    const crmId = crm ? String(crm['고객번호'] || crm['사업자번호'] || crm.ID || '') : (c._crmId || '');
    if (!crmId) {
      if (typeof showToast === 'function') showToast('먼저 [상세정보 수정]에서 CRM 기본정보를 등록해 주세요.');
      return;
    }
    closeT2AProfileView();
    openCrmBridgePopup('action', {
      name: c.name || '', phone: c.phone || '', gender: c.gender || '',
      uid: c.uid || '', crmId, crmAction: action
    });
  };

  window.t2aProfSwitchToCrmMember = function (crmId) {
    const allCrm = readCrmListSafe();
    const target = allCrm.find(r => String(r['고객번호'] || r['사업자번호'] || r.ID || '').trim() === String(crmId).trim());
    if (!target) return;
    const ph = normalizePhone(target['폰번호'] || target['연락처'] || '');
    const hit = (state.contacts || []).find(c =>
      (target.UID && c.uid && String(c.uid) === String(target.UID)) ||
      (c._crmId && String(c._crmId) === String(crmId)) ||
      (ph && normalizePhone(c.phone) === ph)
    );
    if (hit) {
      t2aState.profShowJumin = false;
      window.openT2AProfileView(hit.key);
    } else {
      closeT2AProfileView();
      openCrmBridgePopup('detail', {
        name: target['고객명'] || '', phone: target['폰번호'] || '', gender: target['성별'] || '',
        uid: target.UID || '', crmId: String(crmId)
      });
    }
  };

  window.t2aProfBlacklist = function (key) {
    const c = (state.contacts || []).find(x => x.key === key);
    if (!c) return;
    if (!confirm(`[${c.name}] 고객을 블랙리스트로 이동할까요?\n(일반 고객 목록에서 제외되며, 블랙리스트 탭에서 언제든 복원할 수 있습니다.)`)) return;
    state.contacts = (state.contacts || []).filter(x => x.key !== key);
    const p = normalizePhone(c.phone);
    const exists = (state.blacklist || []).some(b => p && normalizePhone(b.phone) === p);
    if (!exists) {
      state.blacklist = state.blacklist || [];
      state.blacklist.unshift({
        key: c.key,
        date: new Date().toLocaleString('ko-KR'),
        name: c.name,
        phone: c.phone,
        reason: '상세보기에서 차단',
        status: '차단중'
      });
    }
    if (typeof persistContacts === 'function') persistContacts(true);
    if (typeof persistBlacklist === 'function') persistBlacklist(true);
    closeT2AProfileView();
    renderAll();
    if (typeof showToast === 'function') showToast(`[${c.name}] 고객을 블랙리스트로 이동했습니다.`);
  };

  window.t2aProfDelete = function (key) {
    const c = (state.contacts || []).find(x => x.key === key);
    if (!c) return;
    const crm = findCrmRecordForContact(c);
    const crmId = crm ? String(crm['고객번호'] || crm['사업자번호'] || crm.ID || '').trim() : (c._crmId || '');
    const msg = crmId
      ? `[${c.name}] 고객 정보를 영구 삭제할까요?\n(일반 고객 시트 · 계약 CRM 시트 · 보험관리 시트에서 모두 삭제됩니다.)`
      : `[${c.name}] 고객 정보를 삭제할까요?\n(연락처 시트에서 안전하게 삭제됩니다.)`;
    if (!confirm(msg)) return;
    state.contacts = (state.contacts || []).filter(x => x.key !== key);
    if (typeof persistContacts === 'function') persistContacts(true);
    closeT2AProfileView();
    if (crmId && typeof openCrmBridgePopup === 'function') {
      window._t2aPendingDeleteUid = c.uid || '';
      window._t2aPendingDeletePhone = normalizePhone(c.phone);
      openCrmBridgePopup('action', {
        name: c.name || '', phone: c.phone || '', gender: c.gender || '',
        uid: c.uid || '', crmId, crmAction: 'delete'
      });
    } else {
      renderAll();
      if (typeof window.renderExactPolicyCustomerList === 'function') window.renderExactPolicyCustomerList();
      if (typeof showToast === 'function') showToast(`[${c.name}] 고객이 삭제되었습니다.`);
    }
  };

  window.openT2AProfileView = function (key) {
    const c = (state.contacts || []).find(x => x.key === key);
    if (!c) return;
    const modal = document.getElementById('t2aProfileViewModal');
    const scrollEl = document.getElementById('t2aProfScroll');
    if (!modal || !scrollEl) return;
    if (t2aState.profKey !== key) {
      t2aState.profTab = 'detail';
      t2aState.profShowJumin = false;
      t2aState.profOpenInsSec = '';
    }
    t2aState.profKey = key;

    const safeKey = escapeHtml(key).replace(/'/g, "\\'");
    const crmRec = findCrmRecordForContact(c);
    const insList = (crmRec && Array.isArray(crmRec['보험가입리스트'])) ? crmRec['보험가입리스트'] : [];
    const r = crmRec || {};

    const an = getAnalysisVal(c);
    const isAnDone = an === '완료' || an === '진행' || an === '예정';
    const pGrade = evaluateProbGrade(c);
    const birthTxt = r['생일'] || r['생년월일'] || '-';
    const ageTxt = r['나이'] ? r['나이'] + '세' : (c.ageGroup || '-');
    const phoneTxt = formatPhone(r['폰번호'] || c.phone || '') || '-';
    const statusTxt = r['상태'] || '일반고객';

    // Count insights for tab badges
    const rawTags = (c.insights || []).filter(x => x && x !== '보장분석완료' && x !== '보장분석예정');
    const customerTypeTags = [];
    const lifeTypeTags = [];
    const touchList = [];
    const myGroupList = [];
    rawTags.forEach(t => {
      if (TOUCH_INSIGHT_SET.has(t)) { touchList.push(t); return; }
      const hit = TAG_LOOKUP.get(t);
      if (!hit) { myGroupList.push(t); return; }
      if (['cat5', 'cat6', 'cat7'].includes(hit.cat.id)) lifeTypeTags.push({ tag: t, cat: hit.cat.short });
      else customerTypeTags.push({ tag: t, cat: hit.cat.short });
    });

    const curTab = t2aState.profTab || 'detail';
    let tabBodyHtml = '';

    if (curTab === 'detail') {
      const biDet = extractBirthInfo(r);
      const siDet = extractSangInfo(r);
      const birthTxt = String(r['생일'] || r['생년월일'] || '').trim() || (biDet ? (biDet.y ? `${biDet.y}-${String(biDet.mm).padStart(2,'0')}-${String(biDet.dd).padStart(2,'0')}` : `${String(biDet.mm).padStart(2,'0')}월 ${String(biDet.dd).padStart(2,'0')}일`) : '-');
      const sangTxt = String(r['상령일'] || '').trim() || (siDet ? `${String(siDet.mm).padStart(2,'0')}월 ${String(siDet.dd).padStart(2,'0')}일` : '-');
      const rawJumin = r['주민번호'] || r['사업자번호'] || '';
      const juminShown = maskJuminDisplay(rawJumin, !!t2aState.profShowJumin);
      const safeRawJumin = escapeHtml(rawJumin).replace(/'/g, "\\'");

      // Build linked family members list (identical to existing CRM generateProfileHtml)
      const myId = String(r['고객번호'] || r.ID || '').trim();
      const rootId = myId ? myId.replace(/(-\d+)+$/, '') : '';
      let famHtml = '<div style="color:#94a3b8;font-size:13.5px;font-weight:700;">연동된 가족이 없습니다. (단독 고객)</div>';
      if (rootId) {
        const escRoot = rootId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const famSubRe = new RegExp('^' + escRoot + '-\\d+(?:-\\d+)*$');
        const members = readCrmListSafe().filter(m => {
          const cid = String(m['고객번호'] || m.ID || '').trim();
          return cid === rootId || famSubRe.test(cid);
        });
        if (members.length > 1) {
          famHtml = `<div class="t2a-fam-list">` + members.map(fm => {
            const fmId = String(fm['고객번호'] || fm.ID || '').trim();
            const isCur = fmId === myId;
            const fmName = fm['고객명'] || '이름없음';
            let fmRel = fm['가족사항'] || fm['가족_관계'] || '가족';
            if (fmId === rootId) fmRel = '계약자(본인)';
            else if (fmRel.includes('(')) fmRel = fmRel.split('(')[0];
            const safeFmId = escapeHtml(fmId).replace(/'/g, "\\'");
            return isCur
              ? `<span class="t2a-fam-chip cur">${escapeHtml(fmRel)} - ${escapeHtml(fmName)}</span>`
              : `<button type="button" class="t2a-fam-chip" onclick="t2aProfSwitchToCrmMember('${safeFmId}')">${escapeHtml(fmRel)} - ${escapeHtml(fmName)}</button>`;
          }).join('') + `</div>`;
        }
      }

      const petParts = [r['반려동물'], r['동물이름'], r['동물성별'], r['동물생일'], r['동물모색']]
        .map(x => String(x || '').trim()).filter(x => x && x !== '-');

      tabBodyHtml = `
        <div class="t2a-leg-grid2">
          <!-- Left: 1차 기본 정보 -->
          <div class="t2a-leg-card">
            <div class="t2a-leg-card-hd">
              <h3>1차 기본 정보</h3>
              <button type="button" class="t2a-cf-tool" id="t2aProfCopyBtn" onclick="t2aProfOpenCopyMenu(event, this, '${safeKey}')">전달용 복사 ▾</button>
            </div>
            <div class="t2a-leg-row">
              <span class="k">성별</span>
              <span class="v">${escapeHtml(r['성별'] || c.gender || '-')}</span>
            </div>
            <div class="t2a-leg-row">
              <span class="k">주민번호</span>
              <span class="v t2a-jumin-bar">
                <span>${escapeHtml(juminShown)}</span>
                ${rawJumin ? `<button type="button" class="t2a-mini-ico" onclick="t2aProfToggleJumin('${safeKey}')">${t2aState.profShowJumin ? '숨김' : '보기'}</button><button type="button" class="t2a-mini-ico" onclick="t2aProfCopyText('${safeRawJumin}','주민등록번호')">복사</button>` : ''}
              </span>
            </div>
            <div class="t2a-leg-row">
              <span class="k">생일</span>
              <span class="v">${escapeHtml(birthTxt)}</span>
            </div>
            <div class="t2a-leg-row">
              <span class="k">상령일</span>
              <span class="v">${escapeHtml(sangTxt)}</span>
            </div>
            <div class="t2a-leg-row">
              <span class="k">직업 / 업무</span>
              <span class="v">
                ${escapeHtml(r['직업'] || '-')}
                ${r['상세업무'] ? `<br><span style="font-size:12.5px;color:#94a3b8;font-weight:600;">${escapeHtml(r['상세업무'])}</span>` : ''}
              </span>
            </div>
            <div>
              <span class="k" style="color:#64748b;font-size:14.5px;font-weight:600;">주소</span>
              <div class="t2a-leg-addr">${escapeHtml(r['주소'] || '-')}</div>
            </div>
          </div>

          <!-- Right: 2x2 Sub Cards (연동된 가족 / 반려동물 / 운전·사업여부 / 차량용도) -->
          <div class="t2a-leg-right2x2">
            <div class="t2a-leg-subcard">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                <h4 style="margin:0;">연동된 가족</h4>
                <button type="button" class="t2a-mini-ico" onclick="t2aProfRunCrmAction('${safeKey}','family')">관리</button>
              </div>
              ${famHtml}
            </div>
            <div class="t2a-leg-subcard">
              <h4>반려동물 정보</h4>
              <div class="t2a-leg-subval" style="${petParts.length ? '' : 'color:#94a3b8;'}">${escapeHtml(petParts.length ? petParts.join(' · ') : '등록된 반려동물 없음')}</div>
            </div>
            <div class="t2a-leg-subcard">
              <h4>운전여부</h4>
              <div class="t2a-leg-subval" style="margin-bottom:14px;">${escapeHtml(r['운전여부'] || '-')}</div>
              <h4>사업여부</h4>
              <div class="t2a-leg-subval">${escapeHtml(r['사업여부'] || '-')}</div>
            </div>
            <div class="t2a-leg-subcard">
              <h4>차량용도</h4>
              <div class="t2a-leg-subval">${escapeHtml(r['차량용도'] || '-')}</div>
            </div>
          </div>
        </div>
      `;
    } else if (curTab === 'insight') {
      const tempOpts = [
        { id: 'A', label: '상품 제안 가능', lvl: 4, col: '#e11d48', cls: 'hot' },
        { id: 'B', label: '보험 상담 가능', lvl: 3, col: '#059669', cls: 'mint' },
        { id: 'C', label: '관계 쌓기 우선', lvl: 2, col: '#d97706', cls: 'amber' },
        { id: 'D', label: '거절 주의', lvl: 1, col: '#ea580c', cls: 'warn' }
      ];
      const renderMeter = (lvl, col, active) => [5, 8, 11, 14].map((h, i) => {
        const lit = i < lvl;
        const bg = lit ? (active ? '#ffffff' : col) : (active ? 'rgba(255,255,255,0.32)' : '#cbd5e1');
        return `<span style="display:inline-block;width:3.5px;height:${h}px;border-radius:2px;background:${bg};"></span>`;
      }).join('');
      const custSubGroups = [
        { id: 'family', label: '결혼 · 출산 · 자녀', items: ['결혼예정','신혼','임신 · 출산','육아 · 자녀','부모님 간병'] },
        { id: 'asset', label: '사업 · 자산 · 보험', items: ['자영업','법인대표','부동산 · 내집마련','연금 · 절세 관심','점검 · 방치 고객'] }
      ];
      const lifeSubGroups = [
        { id: 'drive', label: '운전 · 반려 · 일상', items: ['운전 고객','화물/트럭','영업용/택시','고연령 운전','이륜차','강아지','고양이','여행','맛집 · 카페','패션 · 뷰티','건강 · 영양제','건강이슈 (유병자)','가족력'] },
        { id: 'hobby', label: '취미 · 레저', items: ['축구','농구','테니스','배드민턴','다이어트','헬스','러닝','수영','골프','등산','캠핑','낚시','스키 · 보드'] }
      ];
      const openSec = t2aState.profOpenInsSec || '';
      const activeCTab = t2aState.profCustTab || 'family';
      const activeLTab = t2aState.profLifeTab || 'drive';
      const activeTTab = t2aState.profTouchTab || 'health';
      const activeCustItems = (custSubGroups.find(g => g.id === activeCTab) || custSubGroups[0]).items;
      const activeLifeItems = (lifeSubGroups.find(g => g.id === activeLTab) || lifeSubGroups[0]).items;
      const activeTouchItems = (EXACT_TOUCH_GROUPS.find(g => g.id === activeTTab) || EXACT_TOUCH_GROUPS[0]).items;
      const allCustomMeta = (state.insightsMeta || []).filter(m => m && m.name && !TOUCH_INSIGHT_SET.has(m.name) && !window.isT2ASystemTraitTag(m.name) && m.name !== '보장분석완료' && m.name !== '보장분석예정');
      const customNames = Array.from(new Set([...allCustomMeta.map(m => m.name), ...myGroupList]));
      const curInsSet = new Set(c.insights || []);
      const curTempObj = tempOpts.find(x => x.id === pGrade.id);

      tabBodyHtml = `
        <div style="display:flex;flex-direction:column;gap:12px;">
          <div class="t2a-pd-card" style="${openSec === 'temp' ? 'border-color:#38bdf8;' : ''}">
            <div class="t2a-pd-hd">
              <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                <h4>영업 온도</h4>
                ${curTempObj
                  ? `<span class="t2a-temp-pill ${curTempObj.cls}" style="cursor:default;"><span style="display:inline-flex;align-items:flex-end;gap:2px;height:14px;">${renderMeter(curTempObj.lvl, curTempObj.col, false)}</span>${curTempObj.label}</span>`
                  : '<span class="t2a-temp-pill unset" style="cursor:default;">미지정</span>'}
              </div>
              <div style="display:flex;align-items:center;gap:7px;">
                <button type="button" class="t2a-i1-toggle ${openSec === 'temp' ? 'open' : ''}" onclick="t2aProfToggleInsSection('${safeKey}','temp')">${openSec === 'temp' ? '닫기 ▲' : '변경'}</button>
                <button type="button" class="t2a-cf-tool" style="height:28px;font-size:11.5px;" onclick="closeT2AProfileView(); openT2ACharCoach('${safeKey}');">인사이트 분류 →</button>
              </div>
            </div>
            ${openSec === 'temp' ? `<div class="t2a-pd-temp-grid" style="grid-template-columns:repeat(4,1fr);margin-top:4px;">
              ${tempOpts.map(opt => {
                const active = pGrade.id === opt.id;
                return `<button type="button" class="t2a-pd-temp-btn ${active ? 'on' : ''}" onclick="t2aProfSetBasic('${safeKey}','grade','${opt.id}')">
                  <span style="display:inline-flex;align-items:flex-end;gap:2px;height:15px;">${renderMeter(opt.lvl, opt.col, active)}</span>
                  <span>${opt.label}</span>
                </button>`;
              }).join('')}
            </div>` : ''}
          </div>

          <div class="t2a-pd-grid2">
            <div class="t2a-pd-card" style="${openSec === 'cust' ? 'border-color:#38bdf8;' : ''}">
              <div class="t2a-pd-hd">
                <h4>고객 유형 <span style="color:#0284c7;margin-left:4px;">${customerTypeTags.length}</span></h4>
                <button type="button" class="t2a-i1-toggle ${openSec === 'cust' ? 'open' : ''}" onclick="t2aProfToggleInsSection('${safeKey}','cust')">${openSec === 'cust' ? '선택 닫기 ▲' : '+ 선택'}</button>
              </div>
              <div class="t2a-pd-tags">
                ${customerTypeTags.length
                  ? customerTypeTags.map(it => `<span class="t2a-pd-tag" title="${escapeHtml(it.cat)}">${escapeHtml(it.tag)}<button type="button" onclick="t2aProfToggleTag('${safeKey}','${escapeHtml(it.tag).replace(/'/g, "\\'")}',false)">×</button></span>`).join('')
                  : '<span style="font-size:12px;color:#94a3b8;font-weight:700;">선택된 고객 유형 없음</span>'}
              </div>
              ${openSec === 'cust' ? `
                <div class="t2a-pd-subtabs">
                  ${custSubGroups.map(g => `<button type="button" class="t2a-pd-stab ${activeCTab === g.id ? 'on' : ''}" onclick="t2aProfSetCustTab('${safeKey}','${g.id}')">${g.label}</button>`).join('')}
                </div>
                <div class="t2a-pd-picker">
                  ${activeCustItems.map(item => {
                    const has = curInsSet.has(item);
                    return `<button type="button" class="t2a-pd-pchip ${has ? 'on' : ''}" onclick="t2aProfToggleTag('${safeKey}','${escapeHtml(item).replace(/'/g, "\\'")}',false)">${has ? '✓ ' : '+ '}${escapeHtml(item)}</button>`;
                  }).join('')}
                </div>` : ''}
            </div>

            <div class="t2a-pd-card" style="${openSec === 'life' ? 'border-color:#38bdf8;' : ''}">
              <div class="t2a-pd-hd">
                <h4>생활 유형 <span style="color:#0284c7;margin-left:4px;">${lifeTypeTags.length}</span></h4>
                <button type="button" class="t2a-i1-toggle ${openSec === 'life' ? 'open' : ''}" onclick="t2aProfToggleInsSection('${safeKey}','life')">${openSec === 'life' ? '선택 닫기 ▲' : '+ 선택'}</button>
              </div>
              <div class="t2a-pd-tags">
                ${lifeTypeTags.length
                  ? lifeTypeTags.map(it => `<span class="t2a-pd-tag" title="${escapeHtml(it.cat)}">${escapeHtml(it.tag)}<button type="button" onclick="t2aProfToggleTag('${safeKey}','${escapeHtml(it.tag).replace(/'/g, "\\'")}',false)">×</button></span>`).join('')
                  : '<span style="font-size:12px;color:#94a3b8;font-weight:700;">선택된 생활 유형 없음</span>'}
              </div>
              ${openSec === 'life' ? `
                <div class="t2a-pd-subtabs">
                  ${lifeSubGroups.map(g => `<button type="button" class="t2a-pd-stab ${activeLTab === g.id ? 'on' : ''}" onclick="t2aProfSetLifeTab('${safeKey}','${g.id}')">${g.label}</button>`).join('')}
                </div>
                <div class="t2a-pd-picker">
                  ${activeLifeItems.map(item => {
                    const has = curInsSet.has(item);
                    return `<button type="button" class="t2a-pd-pchip ${has ? 'on' : ''}" onclick="t2aProfToggleTag('${safeKey}','${escapeHtml(item).replace(/'/g, "\\'")}',false)">${has ? '✓ ' : '+ '}${escapeHtml(item)}</button>`;
                  }).join('')}
                </div>` : ''}
            </div>
          </div>

          <div class="t2a-pd-grid2">
            <div class="t2a-pd-card" style="${openSec === 'touch' ? 'border-color:#38bdf8;' : ''}">
              <div class="t2a-pd-hd">
                <h4>상품인사이트 <span style="color:#0284c7;margin-left:4px;">${touchList.length}</span></h4>
                <button type="button" class="t2a-i1-toggle ${openSec === 'touch' ? 'open' : ''}" onclick="t2aProfToggleInsSection('${safeKey}','touch')">${openSec === 'touch' ? '선택 닫기 ▲' : '+ 선택'}</button>
              </div>
              <div class="t2a-pd-tags">
                ${touchList.length
                  ? touchList.map(v => `<span class="t2a-pd-tag touch">${escapeHtml(v)}<button type="button" onclick="t2aProfToggleTag('${safeKey}','${escapeHtml(v).replace(/'/g, "\\'")}',true)">×</button></span>`).join('')
                  : '<span style="font-size:12px;color:#94a3b8;font-weight:700;">선택된 상품인사이트 없음</span>'}
              </div>
              ${openSec === 'touch' ? `
                <div class="t2a-pd-subtabs">
                  ${EXACT_TOUCH_GROUPS.map(g => `<button type="button" class="t2a-pd-stab ${activeTTab === g.id ? 'on' : ''}" onclick="t2aProfSetTouchTab('${safeKey}','${g.id}')">${g.label}</button>`).join('')}
                </div>
                <div class="t2a-pd-picker">
                  ${activeTouchItems.map(item => {
                    const has = touchList.includes(item);
                    return `<button type="button" class="t2a-pd-pchip ${has ? 'on' : ''}" onclick="t2aProfToggleTag('${safeKey}','${escapeHtml(item).replace(/'/g, "\\'")}',true)">${has ? '✓ ' : '+ '}${escapeHtml(item)}</button>`;
                  }).join('')}
                </div>` : ''}
            </div>

            <div class="t2a-pd-card" style="${openSec === 'custom' ? 'border-color:#38bdf8;' : ''}">
              <div class="t2a-pd-hd">
                <h4>나만의 인사이트 <span style="color:#e11d48;margin-left:4px;">${myGroupList.length}</span></h4>
                <button type="button" class="t2a-i1-toggle ${openSec === 'custom' ? 'open' : ''}" onclick="t2aProfToggleInsSection('${safeKey}','custom')">${openSec === 'custom' ? '닫기 ▲' : '+ 추가'}</button>
              </div>
              <div class="t2a-pd-tags">
                ${myGroupList.length
                  ? myGroupList.map(v => `<span class="t2a-pd-tag rose">${escapeHtml(v)}<button type="button" onclick="t2aProfToggleTag('${safeKey}','${escapeHtml(v).replace(/'/g, "\\'")}',false)">×</button></span>`).join('')
                  : '<span style="font-size:12px;color:#94a3b8;font-weight:700;">선택된 나만의 인사이트 없음</span>'}
              </div>
              ${openSec === 'custom' ? `
                <div class="t2a-pd-memo-wrap">
                  <input type="text" class="t2a-pd-memo-inp" id="t2aProfNewCustomInp" placeholder="새 나만의 인사이트 입력 (예: 골프모임, 소개고객)..." onkeydown="if(event.key==='Enter'){event.preventDefault();t2aProfAddCustomInsight('${safeKey}');}" />
                  <button type="button" class="t2a-pd-save-btn" onclick="t2aProfAddCustomInsight('${safeKey}')">+ 추가</button>
                </div>
                ${customNames.length ? `<div class="t2a-pd-picker">
                  ${customNames.map(nm => {
                    const has = myGroupList.includes(nm);
                    return `<button type="button" class="t2a-pd-pchip ${has ? 'on-rose' : ''}" onclick="t2aProfToggleTag('${safeKey}','${escapeHtml(nm).replace(/'/g, "\\'")}',false)">${has ? '✓ ' : '+ '}${escapeHtml(nm)}</button>`;
                  }).join('')}
                </div>` : ''}` : ''}
            </div>
          </div>
        </div>
      `;
    } else if (curTab === 'policy') {
      const renderAlrilHtml = (rawAlril) => {
        if (Array.isArray(rawAlril) && rawAlril.length > 0) {
          const rows = rawAlril.map((a, idx) => {
            const flags = [];
            if (a.treatment || a['치료']) flags.push('치료');
            if (a.medication || a['투약']) flags.push('투약');
            if (a.admission || a['입원']) flags.push('입원');
            if (a.surgery || a['수술']) flags.push('수술');
            if (a.biopsy || a['정밀검사']) flags.push('정밀검사');
            const dName = a.disease || a['병명'] || '-';
            const period = [a.startDate || a['시작일'], a.endDate || a['종료일']].filter(Boolean).join('~');
            const hosp = a.hospital || a['병원'] || '';
            const extra = [flags.join(','), (a.relapse || a['재발']) ? '재발:' + (a.relapse || a['재발']) : '', (a.cured || a['완치']) ? '완치:' + (a.cured || a['완치']) : ''].filter(Boolean).join(' · ');
            return `<div><b>[${idx + 1}] ${escapeHtml(dName)}</b>${period ? ' · ' + escapeHtml(period) : ''}${hosp ? ' · ' + escapeHtml(hosp) : ''}${extra ? ' (' + escapeHtml(extra) + ')' : ''}</div>`;
          }).join('');
          return `<div style="margin-top:14px;background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:12px 14px;font-size:13px;color:#78350f;"><div style="font-weight:900;color:#b45309;margin-bottom:5px;">알릴의무 사항 (${rawAlril.length}건)</div>${rows}</div>`;
        }
        const txt = String(rawAlril || '').trim();
        if (txt && txt !== '-') {
          return `<div style="margin-top:14px;background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:12px 14px;font-size:13px;color:#78350f;white-space:pre-line;"><div style="font-weight:900;color:#b45309;margin-bottom:5px;">알릴의무 사항</div>${escapeHtml(txt)}</div>`;
        }
        return '';
      };

      const totalLongPrem = insList.reduce((acc, ins) => {
        if (ins['보험종류'] === '자동차보험') return acc;
        const n = parseInt(String(ins['보험료'] || '').replace(/[^0-9]/g, ''), 10);
        return acc + (isNaN(n) ? 0 : n);
      }, 0);

      const polHtml = insList.length === 0
        ? `<div style="color:#94a3b8;font-size:13.5px;font-weight:700;padding:32px 0;text-align:center;">등록된 보험 가입내역이 없습니다.</div>`
        : insList.map((ins, insIdx) => {
            const isCar = ins['보험종류'] === '자동차보험';
            const comp = isCar ? (ins['차_보험사명'] || ins['보험사명'] || '-') : (ins['보험사명'] || '-');
            const title = isCar ? ((ins['차종'] || '자동차보험') + (ins['차량번호'] ? ' (' + ins['차량번호'] + ')' : '')) : (ins['상품명'] || '장기보험');
            const premRaw = isCar ? (ins['차_보험료'] || ins['보험료']) : ins['보험료'];
            const premTxt = premRaw ? Number(String(premRaw).replace(/[^0-9]/g, '')).toLocaleString() + '원' : '-';
            const payM = isCar ? (ins['차_결제방식'] || ins['결제방식'] || '-') : (ins['결제방식'] || '-');
            const payDetail = payM === '카드'
              ? [isCar ? ins['차_카드번호'] : ins['카드번호'], isCar ? ins['차_유효기간'] : ins['유효기간']].filter(Boolean).join(' / ')
              : [isCar ? ins['차_은행명'] : ins['은행명'], isCar ? ins['차_계좌번호'] : ins['계좌번호']].filter(Boolean).join(' ');
            const badgeStr = isCar ? '자동차보험' : (ins['보험분류'] || '장기보험');
            const covTxt = isCar
              ? [ins['차량용도'], ins['운전자특약'], ins['연령특약']].filter(Boolean).join(' · ') || '-'
              : (ins['가입내역'] || '-');
            const alrilHtml = renderAlrilHtml(ins['알릴의무사항']);

            return `
              <div style="border:1.5px solid #cfe3f8;border-radius:15px;margin-bottom:12px;overflow:hidden;background:#ffffff;box-shadow:0 3px 10px rgba(2,132,199,0.04);">
                <div style="padding:16px 20px;display:flex;justify-content:space-between;align-items:flex-start;gap:14px;cursor:pointer;"
                  onclick="var d=this.nextElementSibling;d.style.display=(d.style.display==='none'?'block':'none');">
                  <div style="flex:1;min-width:0;">
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
                      <span class="t2a-pol-badge ${isCar ? 'car' : ''}">${escapeHtml(badgeStr)}</span>
                      <b style="font-size:15.5px;font-weight:900;color:#0f172a;">${escapeHtml(comp)} · ${escapeHtml(title)}</b>
                    </div>
                    <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;font-size:12.5px;color:#475569;margin-bottom:10px;background:#f7fbff;border:1px solid #e2eefb;border-radius:10px;padding:10px 12px;">
                      <div><span style="color:#64748b;font-size:11.5px;font-weight:700;">계약자/피보험자</span><br><b style="color:#0f172a;font-size:13px;">${escapeHtml(ins['계약자'] || ins['차_계약자'] || c.name)} / ${escapeHtml(ins['피보험자'] || ins['차_피보험자'] || c.name)}</b></div>
                      <div><span style="color:#64748b;font-size:11.5px;font-weight:700;">${isCar ? '책임개시일' : '체결일'}</span><br><b style="color:#0f172a;font-size:13px;">${escapeHtml(isCar ? (ins['책임개시일'] || '-') : (ins['체결일'] || '-'))}</b></div>
                      <div><span style="color:#64748b;font-size:11.5px;font-weight:700;">${isCar ? '갱신일' : '납입/만기'}</span><br><b style="color:${isCar ? '#e11d48' : '#0f172a'};font-size:13px;">${escapeHtml(isCar ? (ins['갱신일'] || '-') : ((ins['납입기간'] || '-') + ' / ' + (ins['만기일'] || '-')))}</b></div>
                      <div><span style="color:#64748b;font-size:11.5px;font-weight:700;">보험료</span><br><b style="color:#0284c7;font-size:13.5px;font-weight:900;">${escapeHtml(premTxt)}${isCar ? '' : ' / 월'}</b></div>
                    </div>
                    <div style="font-size:12.5px;color:#334155;background:#f4f9fe;padding:9px 12px;border-radius:9px;border:1px solid #dcebfa;">
                      <strong style="color:#0369a1;">${isCar ? '차량 · 특약 정보:' : '주요 담보 및 특약:'}</strong> ${escapeHtml(covTxt)}
                    </div>
                  </div>
                  <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
                    <button type="button" class="t2a-i1-toggle" style="color:#0284c7;border-color:#bae6fd;background:#f0f9ff;" onclick="event.stopPropagation(); openMovePolicyModal('${safeKey}', ${insIdx})">고객 이동</button>
                    <button type="button" class="t2a-i1-toggle" onclick="event.stopPropagation(); t2aProfJumpAddPolicy('${safeKey}')">수정</button>
                  </div>
                </div>
                <div style="display:none;padding:14px 20px;background:#f7fbff;border-top:1px solid #dcebfa;font-size:13px;color:#475569;">
                  <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;">
                    <div><b style="color:#0c4a6e;">결제방식:</b> ${escapeHtml(payM)}${ins['결제일'] ? ' (' + escapeHtml(ins['결제일']) + ')' : ''}</div>
                    <div><b style="color:#0c4a6e;">결제정보:</b> ${escapeHtml(payDetail || '-')}</div>
                  </div>
                  ${alrilHtml}
                </div>
              </div>
            `;
          }).join('');

      tabBodyHtml = `
        <div class="t2a-pd-card">
          <div class="t2a-pd-hd">
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <h4>보험 가입내역 <span style="color:#0284c7;margin-left:3px;">${insList.length}</span></h4>
              ${totalLongPrem > 0 ? `<span class="t2a-badge t2a-b-sky">장기 월 합계 ${totalLongPrem.toLocaleString()}원</span>` : ''}
            </div>
            <button type="button" class="t2a-s1-btn primary" style="height:32px;padding:0 13px;font-size:12.5px;" onclick="t2aProfJumpAddPolicy('${safeKey}')">+ 보험 계약 추가</button>
          </div>
          ${polHtml}
        </div>
      `;
    } else {
      // Tab 4: 보장분석
      tabBodyHtml = `
        <div class="t2a-leg-card">
          <div class="t2a-leg-card-hd">
            <h3>보장분석</h3>
            <div style="display:flex;align-items:center;gap:6px;">
              <button type="button" class="t2a-pd-chip ${!isAnDone ? 'on' : ''}" onclick="t2aProfSetBasic('${safeKey}','analysis','미진행')">미진행</button>
              <button type="button" class="t2a-pd-chip ${isAnDone ? 'on' : ''}" onclick="t2aProfSetBasic('${safeKey}','analysis','진행')">진행</button>
            </div>
          </div>
          <div class="t2a-doc-grid">
            <button type="button" class="t2a-doc-btn" onclick="openBojangAnalysis('${safeKey}')">
              <div>
                <b>보장분석 리포트 열기</b>
                <span>고객 보장분석 화면으로 바로 이동</span>
              </div>
              <span style="font-weight:900;color:#0284c7;">↗</span>
            </button>
            <button type="button" class="t2a-doc-btn" onclick="t2aProfRunCrmAction('${safeKey}','pdf')">
              <div>
                <b>PDF 요약 리포트</b>
                <span>고객 기본·가입내역 요약 PDF 생성</span>
              </div>
              <span style="font-weight:900;color:#0284c7;">→</span>
            </button>
          </div>
        </div>
      `;
    }

    const headTempMeta = {
      A: { label: '상품 제안 가능', lvl: 4, col: '#e11d48', cls: 'hot' },
      B: { label: '보험 상담 가능', lvl: 3, col: '#059669', cls: 'mint' },
      C: { label: '관계 쌓기 우선', lvl: 2, col: '#d97706', cls: 'amber' },
      D: { label: '거절 주의', lvl: 1, col: '#ea580c', cls: 'warn' }
    }[pGrade.id];
    const headMeter = (lvl, col) => [4, 7, 10, 13].map((h, i) => `<span style="display:inline-block;width:3px;height:${h}px;border-radius:2px;background:${i < lvl ? col : '#cbd5e1'};"></span>`).join('');
    const headTempBadge = headTempMeta
      ? `<button type="button" class="t2a-temp-pill ${headTempMeta.cls}" title="클릭하여 영업 온도 변경" onclick="t2aState.profOpenInsSec='temp'; t2aProfSetTab('${safeKey}','insight')"><span style="display:inline-flex;align-items:flex-end;gap:2px;height:13px;">${headMeter(headTempMeta.lvl, headTempMeta.col)}</span>${headTempMeta.label}</button>`
      : `<button type="button" class="t2a-temp-pill unset" title="클릭하여 영업 온도 설정" onclick="t2aState.profOpenInsSec='temp'; t2aProfSetTab('${safeKey}','insight')">영업온도 미지정</button>`;

    scrollEl.innerHTML = `
      <div class="t2a-s1-head">
        <div class="t2a-s1-left">
          <div class="t2a-prof-bigav" style="width:62px;height:62px;">${buildCharacterSvg(c.gender || r['성별'], c.ageGroup)}</div>
          <div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <h2 style="margin:0;font-size:24px;font-weight:900;color:#0f172a;letter-spacing:-0.4px;">${escapeHtml(c.name || '고객')}</h2>
              <span style="background:#eff6ff;color:#0284c7;padding:4px 12px;border-radius:999px;font-size:12.5px;font-weight:800;border:1px solid #bae6fd;">${escapeHtml(statusTxt)}</span>
              ${headTempBadge}
            </div>
            <div style="display:flex;gap:14px;color:#64748b;font-size:13.5px;font-weight:700;margin-top:4px;flex-wrap:wrap;">
              <span>${escapeHtml(birthTxt)} (${escapeHtml(ageTxt)})</span>
              <span>${escapeHtml(phoneTxt)}</span>
            </div>
          </div>
        </div>

        <div class="t2a-s1-acts">
          <button type="button" class="t2a-s1-btn" onclick="t2aProfRunCrmAction('${safeKey}','drive')">서류함</button>
          <button type="button" class="t2a-s1-btn" onclick="t2aProfRunCrmAction('${safeKey}','pdf')">PDF</button>
          <button type="button" class="t2a-s1-btn" onclick="t2aProfRunCrmAction('${safeKey}','upload')">서류 업로드</button>
          <button type="button" class="t2a-s1-btn primary" onclick="t2aProfJumpEditDetail('${safeKey}', ${curTab === 'insight' ? 2 : (curTab === 'policy' ? 3 : 1)})">수정</button>
          <span class="t2a-s1-sep"></span>
          <button type="button" class="t2a-s1-btn danger" onclick="t2aProfDelete('${safeKey}')">삭제</button>
          <button type="button" class="t2a-s1-btn muted" onclick="t2aProfBlacklist('${safeKey}')">블랙</button>
        </div>
      </div>

      <div class="t2a-prof-memo-box" style="min-width:0;padding:12px 16px;gap:6px;">
        <div class="t2a-prof-memo-hd" style="font-size:13px;">
          <span>특이사항 메모</span>
          <button type="button" class="t2a-mini-ico" style="background:#fef3c7;border-color:#fcd34d;color:#92400e;" onclick="t2aProfSaveMemo('${safeKey}')">저장</button>
        </div>
        <textarea class="t2a-prof-memo-ta" id="t2aProfMemoInp" style="min-height:40px;font-size:13.5px;" placeholder="등록된 메모가 없습니다.">${escapeHtml(r['특이사항'] || c.memo || '')}</textarea>
      </div>

      <div class="t2a-prof-tabs-pill">
        <button type="button" class="t2a-prof-tab-pill ${curTab === 'detail' ? 'on' : ''}" onclick="t2aProfSetTab('${safeKey}','detail')">기본정보(1차정보)</button>
        <button type="button" class="t2a-prof-tab-pill ${curTab === 'insight' ? 'on' : ''}" onclick="t2aProfSetTab('${safeKey}','insight')">인사이트 <b>${customerTypeTags.length + lifeTypeTags.length + touchList.length + myGroupList.length}</b></button>
        <button type="button" class="t2a-prof-tab-pill ${curTab === 'policy' ? 'on' : ''}" onclick="t2aProfSetTab('${safeKey}','policy')">보험가입내역 <b>${insList.length}</b></button>
        <button type="button" class="t2a-prof-tab-pill ${curTab === 'bojang' ? 'on' : ''}" onclick="t2aProfSetTab('${safeKey}','bojang')">보장분석</button>
      </div>

      ${tabBodyHtml}
    `;

    modal.classList.add('open');
  };

  window.closeT2AProfileView = function () {
    const modal = document.getElementById('t2aProfileViewModal');
    if (modal) modal.classList.remove('open');
    const menu = document.getElementById('t2aProfCopyMenu');
    if (menu) { menu.style.display = 'none'; menu._activeKey = null; }
  };

  function renderT2ALookupNav() {
    const navEl = document.getElementById('t2aLookupNav');
    if (!navEl || typeof state === 'undefined') return;
    const contacts = state.contacts || [];
    const genderSel = state.filters.gender || '';
    const ageSelCnt = state.filters.ages ? state.filters.ages.size : 0;
    const activeInsArr = Array.from(state.filters.insights || []);
    const selTouchCnt = activeInsArr.filter(x => TOUCH_INSIGHT_SET.has(x)).length;
    const smartArr = Array.from(state.filters.smartTraits || []);
    const selSmartCnt = smartArr.filter(x => SMART_TRAIT_ID_SET.has(x)).length;
    const selLifeCnt = smartArr.filter(x => LIFE_TRAIT_ID_SET.has(x)).length;
    const selProb = state.filters.probFilter || '';
    const selPipe = state.filters.pipelineStatus || '';
    const selCustomCnt = activeInsArr.filter(x => !TOUCH_INSIGHT_SET.has(x) && !window.isT2ASystemTraitTag(x) && x !== '보장분석완료' && x !== '보장분석예정').length;
    const hasAnyFilter = Boolean(genderSel || ageSelCnt > 0 || smartArr.length > 0 || selProb || selPipe || activeInsArr.length > 0 || state.filters.contractStatus !== 'all');

    const myGroupCnt = (state.insightsMeta || []).filter(m => !TOUCH_INSIGHT_SET.has(m.name) && !window.isT2ASystemTraitTag(m.name) && m.name !== '보장분석완료' && m.name !== '보장분석예정').length;

    const NAV_SVG = {
      all: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>`,
      gender: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
      age: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8"/><path d="M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1"/><path d="M2 21h20"/><path d="M7 8v3"/><path d="M12 8v3"/><path d="M17 8v3"/></svg>`,
      prob: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>`,
      pipeline: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>`,
      traits: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/></svg>`,
      life: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>`,
      insight: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
      touch: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1"/><path d="M8 15v1a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6v-4"/><circle cx="20" cy="10" r="2"/></svg>`
    };

    const items = [
      { id: 'all', ico: NAV_SVG.all, c: '#2563eb', bg: '#eff6ff', title: '전체 고객 보기', pill: `${contacts.length}명`, activeFilter: false },
      { id: 'gender', ico: NAV_SVG.gender, c: '#0284c7', bg: '#eff8ff', title: '성별', pill: genderSel || '', activeFilter: Boolean(genderSel) },
      { id: 'age', ico: NAV_SVG.age, c: '#4f46e5', bg: '#eef2ff', title: '연령대', pill: ageSelCnt > 0 ? `${ageSelCnt}개 선택` : '', activeFilter: ageSelCnt > 0 },
      { id: 'prob', ico: NAV_SVG.prob, c: '#e11d48', bg: '#fff1f2', title: '영업 온도', pill: selProb ? (PROB_FILTER_LABELS[selProb] || '선택').replace(/\s+/g, '').slice(0, 4) : '', activeFilter: Boolean(selProb) },
      { id: 'pipeline', ico: NAV_SVG.pipeline, c: '#0284c7', bg: '#eff8ff', title: '영업 파이프라인', pill: selPipe === '계약전전체' ? '계약전' : selPipe, activeFilter: Boolean(selPipe) },
      { id: 'traits', ico: NAV_SVG.traits, c: '#0d9488', bg: '#f0fdfa', title: '고객 유형', pill: selSmartCnt > 0 ? `${selSmartCnt}개 선택` : '', activeFilter: selSmartCnt > 0 },
      { id: 'life', ico: NAV_SVG.life, c: '#059669', bg: '#ecfdf5', title: '생활 유형', pill: selLifeCnt > 0 ? `${selLifeCnt}개 선택` : '', activeFilter: selLifeCnt > 0 },
      { id: 'insight', ico: NAV_SVG.insight, c: '#e11d48', bg: '#fff1f2', title: '나만의 인사이트', pill: selCustomCnt > 0 ? `${selCustomCnt}개 선택` : '', activeFilter: selCustomCnt > 0 },
      { id: 'touch', ico: NAV_SVG.touch, c: '#0284c7', bg: '#eff8ff', title: '상품인사이트', pill: selTouchCnt > 0 ? `${selTouchCnt}개 선택` : '', activeFilter: selTouchCnt > 0 }
    ];

    navEl.innerHTML = `
      <div class="t2a-lnav-hd"><span>조회 메뉴</span></div>
      ${items.map(it => `
        <button type="button" class="t2a-lnav-btn ${t2aState.lookupMenu === it.id ? 'active' : ''}" data-lmenu="${it.id}" onclick="selectT2ALookupMenu('${it.id}')">
          <span class="t2a-lnav-l">
            <span class="t2a-lnav-ico" style="color:${it.c};background:${t2aState.lookupMenu === it.id ? '#ffffff' : it.bg};">${it.ico}</span>
            <span class="t2a-lnav-t">${it.title}</span>
          </span>
          ${it.pill ? `<span class="t2a-lnav-pill ${it.activeFilter ? 'has-filter' : ''}">${escapeHtml(it.pill)}</span>` : ''}
        </button>
      `).join('')}
      ${hasAnyFilter ? `<button type="button" class="t2a-lnav-reset" onclick="resetAllFilters()">↺ 선택 필터 모두 초기화</button>` : ''}
    `;
  }

  function renderT2ALookupShelf() {
    const shelf = document.getElementById('t2aLookupShelf');
    if (!shelf || typeof state === 'undefined') return;
    if (state.mode === 'blacklist') {
      shelf.style.display = 'none';
      return;
    }
    shelf.style.display = 'flex';
    const contacts = state.contacts || [];
    const menu = t2aState.lookupMenu;

    // 1) 전체 고객 보기 (M5 슬림 칩)
    if (menu === 'all') {
      const cCnt = contacts.filter(c => isContractCustomer(c.phone, c.name, c._crmId)).length;
      const pCnt = contacts.length - cCnt;
      shelf.innerHTML = `
        <div class="t2a-shelf-top">
          <div class="t2a-shelf-title">전체 고객 보기</div>
        </div>
        <div class="t2a-all-strip cols-3">
          <button type="button" class="t2a-stat-card ${state.filters.contractStatus === 'all' ? 'on' : ''}" onclick="resetAllFilters()">
            <span class="t2a-stat-k">전체 고객</span><span class="t2a-m5-cnt">${contacts.length}명</span>
          </button>
          <button type="button" class="t2a-stat-card ${cCnt === 0 ? 'is-zero' : ''} ${state.filters.contractStatus === 'contract' ? 'on' : ''}" onclick="setContractFilter('contract')">
            <span class="t2a-stat-k">계약 고객</span><span class="t2a-m5-cnt" style="${cCnt > 0 ? 'color:#059669;background:#ecfdf5;' : ''}">${cCnt}명</span>
          </button>
          <button type="button" class="t2a-stat-card ${pCnt === 0 ? 'is-zero' : ''} ${state.filters.contractStatus === 'prospect' ? 'on' : ''}" onclick="setContractFilter('prospect')">
            <span class="t2a-stat-k">미계약 일반고객</span><span class="t2a-m5-cnt">${pCnt}명</span>
          </button>
        </div>
      `;
      return;
    }

    // 2) 성별별 조회 (M5 슬림 칩)
    if (menu === 'gender') {
      const mCnt = contacts.filter(c => c.gender === '남성').length;
      const fCnt = contacts.filter(c => c.gender === '여성').length;
      const uCnt = contacts.filter(c => !c.gender).length;
      const cur = state.filters.gender;
      shelf.innerHTML = `
        <div class="t2a-shelf-top">
          <div class="t2a-shelf-title">성별별 조회</div>
        </div>
        <div class="t2a-all-strip cols-3">
          <button type="button" class="t2a-stat-card ${mCnt === 0 ? 'is-zero' : ''} ${cur === '남성' ? 'on' : ''}" onclick="toggleGender('남성')">
            <span class="t2a-stat-k">남성 고객</span><span class="t2a-m5-cnt">${mCnt}명</span>
          </button>
          <button type="button" class="t2a-stat-card ${fCnt === 0 ? 'is-zero' : ''} ${cur === '여성' ? 'on-f' : ''}" onclick="toggleGender('여성')">
            <span class="t2a-stat-k">여성 고객</span><span class="t2a-m5-cnt" style="${fCnt > 0 ? 'color:#db2777;background:#fdf2f8;' : ''}">${fCnt}명</span>
          </button>
          <button type="button" class="t2a-stat-card ${uCnt === 0 ? 'is-zero' : ''} ${cur === '미지정' ? 'on' : ''}" onclick="toggleGender('미지정')">
            <span class="t2a-stat-k">성별 미지정</span><span class="t2a-m5-cnt" style="${uCnt > 0 ? 'color:#d97706;background:#fffbeb;' : ''}">${uCnt}명</span>
          </button>
        </div>
      `;
      return;
    }

    // 3) 연령대별 조회 (M5 슬림 가로 칩)
    if (menu === 'age') {
      const agesWithUnset = [...AGE_GROUPS, '미지정'];
      const labelMap = { '20대 미만': '~10대', '60대 이상': '60대+', '미지정': '미지정' };
      shelf.innerHTML = `
        <div class="t2a-shelf-top">
          <div class="t2a-shelf-title">연령대별 조회</div>
        </div>
        <div class="t2a-age-cards">
          ${agesWithUnset.map(a => {
            const cnt = a === '미지정' ? contacts.filter(c => !c.ageGroup).length : contacts.filter(c => c.ageGroup === a).length;
            const on = state.filters.ages.has(a);
            const unsetStyle = a === '미지정' && cnt > 0 ? 'color:#d97706;background:#fffbeb;' : '';
            return `<button type="button" class="t2a-acard ${cnt === 0 ? 'is-zero' : ''} ${on ? 'on' : ''}" onclick="toggleAge('${a}')">
              <span class="t2a-acard-lbl">${labelMap[a] || a}</span>
              <span class="t2a-m5-cnt" style="${unsetStyle}">${cnt}명</span>
            </button>`;
          }).join('')}
        </div>
      `;
      return;
    }

    // 3.5) 영업 온도별 조회 (M5 슬림 1줄 4단계 직관 멘트 + 4~1눈금 온도 게이지)
    if (menu === 'prob') {
      const cur = state.filters.probFilter || '';
      const cntOf = (pf) => contacts.filter(c => window.matchesProbFilter(c, pf)).length;
      const meterHeights = [5, 8, 11, 14];
      const renderMeter = (lvl, col) => `<span class="t2a-temp-meter" aria-hidden="true">${meterHeights.map((h, i) => {
        const lit = i < lvl;
        return `<span class="t2a-tm-bar ${lit ? 'on' : 'off'}" style="height:${h}px;${lit ? `background:${col};` : ''}"></span>`;
      }).join('')}</span>`;
      const gradeCards = [
        { pf: 'grade:A', level: 4, name: '상품 제안 가능', sub: '바로 권유 가능한 고객', color: '#e11d48', bg: '#fff1f2' },
        { pf: 'grade:B', level: 3, name: '보험 상담 가능', sub: '편하게 보험 얘기 가능한 고객', color: '#059669', bg: '#ecfdf5' },
        { pf: 'grade:C', level: 2, name: '관계 쌓기 우선', sub: '친밀도 먼저 쌓을 고객', color: '#d97706', bg: '#fefce8' },
        { pf: 'grade:D', level: 1, name: '거절 주의', sub: '제안 보류 · 가벼운 안부 위주', color: '#ea580c', bg: '#fff7ed' }
      ];
      shelf.innerHTML = `
        <div class="t2a-shelf-top">
          <div class="t2a-shelf-title">영업 온도별 조회</div>
        </div>
        <div class="t2a-all-strip">
          ${gradeCards.map(g => {
            const cnt = cntOf(g.pf);
            return `<button type="button" class="t2a-prob-card ${cnt === 0 ? 'is-zero' : ''} ${cur === g.pf ? 'on' : ''}" data-probf="${g.pf}" title="${g.sub}" onclick="toggleProbFilter('${g.pf}')">
              <span class="t2a-pc-title">
                ${renderMeter(g.level, g.color)}
                <span class="t2a-pc-name">${g.name}</span>
              </span>
              <span class="t2a-m5-cnt" style="${cnt > 0 ? `background:${g.bg};color:${g.color};` : ''}">${cnt}명</span>
            </button>`;
          }).join('')}
        </div>
      `;
      return;
    }

    // 3.8) 영업 파이프라인 조회 (기존 D2 세로 퍼널 막대 디자인 — 계약 전 5단계 + 체결유지)
    if (menu === 'pipeline') {
      const cur = state.filters.pipelineStatus || '';
      const stages = [
        { no: '01', st: '기본가망', col: '#38bdf8', muted: false },
        { no: '02', st: '동의완료', col: '#0ea5e9', muted: false },
        { no: '03', st: '보장분석', col: '#6366f1', muted: false },
        { no: '04', st: '설계제안', col: '#8b5cf6', muted: false },
        { no: '05', st: '상담보류', col: '#94a3b8', muted: true }
      ];
      const stCounts = Object.create(null);
      let preCnt = 0;
      for (let i = 0; i < contacts.length; i++) {
        const st = window.getContactPipelineStatus(contacts[i]);
        if (!st) continue;
        stCounts[st] = (stCounts[st] || 0) + 1;
        if (st !== '체결유지') preCnt++;
      }
      const bySt = (st) => stCounts[st] || 0;
      const postCnt = bySt('체결유지');
      const maxPipe = Math.max(preCnt, 1);
      shelf.innerHTML = `
        <div class="t2a-shelf-top">
          <div class="t2a-shelf-title">영업 파이프라인</div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <button type="button" class="d2-pre-pill ${cur === '계약전전체' ? 'on' : ''}" onclick="togglePipelineFilter('계약전전체')">
              계약 전 전체 <b>${preCnt}</b>명
            </button>
            <button type="button" class="d2-pre-pill ${cur === '체결유지' ? 'on' : ''}" style="${cur === '체결유지' ? '' : 'border-color:#a7f3d0;background:#ecfdf5;color:#059669;'}" onclick="togglePipelineFilter('체결유지')">
              체결유지 <b>${postCnt}</b>명
            </button>
          </div>
        </div>
        <div class="d2-funnel" style="gap:7px;">
          ${stages.map(item => {
            const cnt = bySt(item.st);
            const pct = cnt > 0 ? Math.max(12, Math.round((cnt / maxPipe) * 100)) : 4;
            const active = cur === item.st;
            return `<div class="d2-frow ${active ? 'on' : ''}" style="padding:9px 14px;" onclick="togglePipelineFilter('${item.st}')">
              <div class="d2-fl">
                <span class="d2-stepno" style="${item.muted && !active ? 'background:#f1f5f9;color:#64748b;' : ''}">${item.no}</span>
                <span style="${item.muted && !active ? 'color:#64748b;' : ''}">${item.st}</span>
              </div>
              <div class="d2-bar"><i style="width:${pct}%;background:${item.col};"></i></div>
              <span class="d2-fnum" style="${item.muted && !active ? 'color:#64748b;' : ''}">${cnt}명</span>
            </div>`;
          }).join('')}
        </div>
      `;
      return;
    }

    // 4) 고객 유형별 조회 (4개 서브탭 · 1줄 슬림 칩)
    if (menu === 'traits') {
      const activeSet = state.filters.smartTraits || new Set();
      const curTab = t2aState.lookupCustomerTab || 'family';
      const list = SMART_TRAIT_BUTTONS.filter(b => b.tab === curTab);
      const colCls = list.length === 2 ? 'cols-2' : (list.length === 3 ? 'cols-3' : (list.length === 5 ? 'cols-5' : ''));
      shelf.innerHTML = `
        <div class="t2a-shelf-top" style="justify-content:flex-start;gap:14px;">
          <div class="t2a-shelf-title">고객 유형별 조회</div>
          <div class="t2a-shelf-tabs">
            ${CUSTOMER_TYPE_TABS.map(tb => `
              <button type="button" class="t2a-stab ${curTab === tb.id ? 'on' : ''}" onclick="setT2ALookupCustomerTab('${tb.id}')">${tb.label}</button>
            `).join('')}
          </div>
        </div>
        <div class="t2a-smart-grid ${colCls}">
          ${list.map(b => {
            const cnt = contacts.filter(c => matchesSingleSmartTrait(c, b)).length;
            const on = activeSet.has(b.id);
            return `<button type="button" class="t2a-smart-btn ${cnt === 0 ? 'is-zero' : ''} ${on ? 'on' : ''}" data-strait="${b.id}" title="${b.sub}" onclick="toggleSmartTrait('${b.id}')">
              <span class="t2a-smart-t">${b.title}</span>
              <span class="t2a-m5-cnt">${cnt}명</span>
            </button>`;
          }).join('')}
        </div>
      `;
      return;
    }

    // 4.5) 생활 유형별 조회 (3개 서브탭 · 1줄 슬림 칩)
    if (menu === 'life') {
      const activeSet = state.filters.smartTraits || new Set();
      const curTab = t2aState.lookupLifeTab || 'drive';
      const list = LIFE_TRAIT_BUTTONS.filter(b => b.tab === curTab);
      const colCls = list.length === 2 ? 'cols-2' : (list.length === 3 ? 'cols-3' : (list.length === 5 ? 'cols-5' : ''));
      shelf.innerHTML = `
        <div class="t2a-shelf-top" style="justify-content:flex-start;gap:14px;">
          <div class="t2a-shelf-title">생활 유형별 조회</div>
          <div class="t2a-shelf-tabs">
            ${LIFE_TYPE_TABS.map(tb => `
              <button type="button" class="t2a-stab ${curTab === tb.id ? 'on' : ''}" onclick="setT2ALookupLifeTab('${tb.id}')">${tb.label}</button>
            `).join('')}
          </div>
        </div>
        <div class="t2a-smart-grid ${colCls}">
          ${list.map(b => {
            const cnt = contacts.filter(c => matchesSingleSmartTrait(c, b)).length;
            const on = activeSet.has(b.id);
            return `<button type="button" class="t2a-smart-btn ${cnt === 0 ? 'is-zero' : ''} ${on ? 'on' : ''}" data-strait="${b.id}" title="${b.sub}" onclick="toggleSmartTrait('${b.id}')">
              <span class="t2a-smart-t">${b.title}</span>
              <span class="t2a-m5-cnt">${cnt}명</span>
            </button>`;
          }).join('')}
        </div>
      `;
      return;
    }

    // 5) 나만의 인사이트 (목록 비움 기본 + 우측 추가 버튼)
    if (menu === 'insight') {
      const countMap = new Map();
      contacts.forEach(c => (c.insights || []).forEach(n => countMap.set(n, (countMap.get(n) || 0) + 1)));
      const myList = (state.insightsMeta || []).filter(m => !TOUCH_INSIGHT_SET.has(m.name) && !window.isT2ASystemTraitTag(m.name) && m.name !== '보장분석완료' && m.name !== '보장분석예정');
      const cardsHtml = myList.length
        ? `<div class="t2a-my-grid ${myList.length <= 3 ? 'cols-3' : ''}">${myList.map(m => {
            const on = state.filters.insights.has(m.name);
            const cnt = countMap.get(m.name) || 0;
            const safeJs = escapeHtml(m.name).replace(/'/g, "\\'");
            return `<div role="button" tabindex="0" class="t2a-stat-card ${cnt === 0 ? 'is-zero' : ''} ${on ? 'on' : ''}" onclick="toggleInsightFilter('${safeJs}')">
              <span class="t2a-my-l">
                <span class="t2a-my-dot" style="background:${escapeHtml(m.color)}"></span>
                <span class="t2a-stat-k">${escapeHtml(m.name)}</span>
              </span>
              <span style="display:inline-flex;align-items:center;gap:4px;flex-shrink:0;">
                <span class="t2a-m5-cnt">${cnt}명</span>
                <span class="t2a-my-actions">
                  <button type="button" class="t2a-my-ico-btn" title="이름 수정 및 고객 일괄 배정" onclick="event.stopPropagation();openEditInsightModal('${safeJs}')"><i class="fa-solid fa-pen"></i></button>
                  <button type="button" class="t2a-my-ico-btn del" title="인사이트 삭제" onclick="event.stopPropagation();quickDeleteCustomInsight('${safeJs}')"><i class="fa-solid fa-trash"></i></button>
                </span>
              </span>
            </div>`;
          }).join('')}</div>`
        : '';

      shelf.innerHTML = `
        <div class="t2a-shelf-top">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <div class="t2a-shelf-title">나만의 인사이트</div>
            ${myList.length === 0 ? '<span class="t2a-shelf-sub">오른쪽 추가 버튼으로 필요한 그룹만 직접 만들어 관리하세요</span>' : ''}
          </div>
          <button type="button" class="t2a-shelf-add-btn" onclick="openCreateInsightModal()">+ 인사이트 추가</button>
        </div>
        ${cardsHtml}
      `;
      return;
    }

    // 6) 상품인사이트별 조회 (상단 3개 탭 왼쪽 정렬 + M5 슬림 가로 칩)
    if (menu === 'touch') {
      const countMap = new Map();
      contacts.forEach(c => (c.insights || []).forEach(n => countMap.set(n, (countMap.get(n) || 0) + 1)));
      const curTab = t2aState.lookupTouchTab;
      const list = TOUCH_INSIGHT_CATS[curTab] || TOUCH_INSIGHT_CATS.health;
      shelf.innerHTML = `
        <div class="t2a-shelf-top" style="justify-content:flex-start;gap:14px;">
          <div class="t2a-shelf-title">상품인사이트별 조회</div>
          <div class="t2a-shelf-tabs">
            <button type="button" class="t2a-stab ${curTab === 'health' ? 'on' : ''}" onclick="setT2ALookupTouchTab('health')">보장성</button>
          <button type="button" class="t2a-stab ${curTab === 'life' ? 'on' : ''}" onclick="setT2ALookupTouchTab('life')">손보전략</button>
          <button type="button" class="t2a-stab ${curTab === 'asset' ? 'on' : ''}" onclick="setT2ALookupTouchTab('asset')">생보전략</button>
          <button type="button" class="t2a-stab ${curTab === 'etc' ? 'on' : ''}" onclick="setT2ALookupTouchTab('etc')">보장성기타</button>
          </div>
        </div>
        <div class="t2a-touch-grid ${curTab === 'health' ? 'cols-5' : (curTab === 'asset' ? 'cols-3' : '')}">
          ${list.map(t => {
            const on = state.filters.insights.has(t);
            const cnt = countMap.get(t) || 0;
            return `<button type="button" class="t2a-tcard ${cnt === 0 ? 'is-zero' : ''} ${on ? 'on' : ''}" onclick="toggleInsightFilter('${t}')">
              <span class="t2a-tcard-lbl">${t}</span>
              <span class="t2a-m5-cnt">${cnt}명</span>
            </button>`;
          }).join('')}
        </div>
      `;
    }
  }

  // ===== INLINE 1-BY-1 CLASSIFIER: S4 CUSTOMER QUEUE + S3 4-TAB FAST EDITOR =====
  const WIZARD_STEPS = [
    { id: 'tab1', short: '1. 기본 · 영업온도' },
    { id: 'tab2', short: '2. 고객 유형 (9)' },
    { id: 'tab3', short: '3. 생활 · 취미 (15)' },
    { id: 'tab4', short: '4. 보험 · 나만의 · 메모' }
  ];
  let wizardStepIdx = 0;

  function getCoachSortedList() {
    const rawList = state.contacts || [];
    return [...rawList].sort((a, b) => (isUnorganized(a) === isUnorganized(b) ? 0 : (isUnorganized(a) ? -1 : 1)));
  }

  function getCoachContact() {
    const list = getCoachSortedList();
    if (!list.length) return null;
    return list.find(c => c.key === t2aState.coachKey) || list[0];
  }

  function isStepFilled(c, stepId) {
    if (!c) return false;
    const s = new Set(c.insights || []);
    const hasCat = (cid) => {
      const cat = TAXONOMY_8.find(x => x.id === cid);
      return cat ? cat.groups.some(g => g.tags.some(t => s.has(t))) : false;
    };
    if (stepId === 'tab1') return Boolean(c.gender && c.ageGroup && hasAnyProb(c));
    if (stepId === 'tab2') return hasCat('cat2') || hasCat('cat3') || hasCat('cat4');
    if (stepId === 'tab3') return hasCat('cat5') || hasCat('cat6') || hasCat('cat7');
    if (stepId === 'tab4') return hasCat('cat8') || Boolean((c.memo && c.memo.trim()) || (c.insights || []).some(x => TOUCH_INSIGHT_SET.has(x)));
    return false;
  }

  window.t2aCoachSetTempGrade = function (gradeId) {
    const c = getCoachContact();
    if (!c) return;
    const cur = evaluateProbGrade(c).id;
    if (cur === gradeId) {
      c.contactProb = '';
      c.signupProb = '';
      c.rejectProb = '';
    } else if (gradeId === 'A') {
      c.contactProb = '높음'; c.signupProb = '높음'; c.rejectProb = '낮음';
    } else if (gradeId === 'B') {
      c.contactProb = '높음'; c.signupProb = '보통'; c.rejectProb = '낮음';
    } else if (gradeId === 'C') {
      c.contactProb = '보통'; c.signupProb = '보통'; c.rejectProb = '낮음';
    } else if (gradeId === 'D') {
      c.contactProb = '낮음'; c.signupProb = '낮음'; c.rejectProb = '높음';
    }
    renderT2ACharCoach(false);
    persistT2AContacts();
    scheduleBackgroundRenderAll(true);
  };

  function getWizardSpeech(c, stepId) {
    const s = new Set(c.insights || []);
    if (stepId === 'basic') {
      if (c.gender && c.ageGroup) return `짠! ${c.ageGroup} ${c.gender} 캐릭터 완성 ✨<br>다음 스텝으로 넘어가 볼까요?`;
      if (c.gender) return `${c.gender}이시군요! 이제 나이대만 눌러주세요 🎂`;
      if (c.ageGroup) return `${c.ageGroup}이시군요! 남성·여성 중 골라주세요 😊`;
      return `성별과 나이대를 선택하면<br>맞춤 프로필 캐릭터로 바뀌어요!`;
    }
    if (stepId === 'cat1') return s.has('핵심지인(VIP)') ? `핵심지인(VIP)이시네요! 👑<br>소통성향도 같이 체크해 볼까요?` : `어디서 알게 된 사이인지<br>부담 없이 톡톡 골라주세요! 🤝`;
    if (stepId === 'cat2') {
      if (s.has('강아지') || s.has('고양이')) return `귀여운 반려동물이 있군요! 🐾<br>나중에 펫보험 화제로 딱이에요!`;
      if (s.has('임신/출산예정')) return `축하할 출산 소식이 있네요! 🍼`;
      return `결혼·자녀·부모님·반려동물 중<br>아는 내용만 가볍게 눌러주세요!`;
    }
    if (stepId === 'cat3') return s.has('이사예정') || s.has('신규입주') ? `이사·입주 타이밍이시네요! 🏠<br>주택화재 안내하기 좋은 시점이에요` : `주거 형태나 노후·절세 관심사가<br>있으시면 체크해 주세요! 🏠`;
    if (stepId === 'cat4') return s.has('자영업') || s.has('법인대표') ? `사장님이시네요! 💼<br>세부 업종도 같이 눌러두면 좋아요` : `어떤 직업을 갖고 계신지<br>가볍게 골라주세요! 💼`;
    if (stepId === 'cat5') return s.has('오토바이(출퇴근/배달)') ? `이륜차 이용 중이시네요! 🛵<br>운전자/이륜차 특약 체크 포인트!` : `운전이나 해외 이동 여부를<br>알고 계시면 눌러주세요! 🚗`;
    if (stepId === 'cat6') return s.has('골프') ? `골프 좋아하시는군요! ⛳<br>대화 물꼬 트기 너무 좋겠어요!` : `취미나 평소 관심사를 눌러두면<br>다음에 안부 묻기 훨씬 편해져요! ⛳`;
    if (stepId === 'cat7') return s.has('암가족력') || s.has('치매가족력') ? `중요한 가족력 메모 완료! 🩺<br>상담 때 꼭 챙겨드릴게요` : `대화하다 알게 된 건강·치아 이슈가<br>있으면 가볍게 체크해 주세요!`;
    if (stepId === 'cat8') return getAnalysisVal(c) === '완료' ? `보장분석 완료된 핵심 고객! ✅<br>보험 태도도 같이 체크해 두세요` : `보장분석 여부만 체크해 두셔도<br>다음 영업 액션이 딱 정리돼요! 🛡️`;
    if (stepId === 'prob') {
      const g = evaluateProbGrade(c);
      if (g.id === 'A') return `🔥 상품 제안 가능 고객이시네요!<br>바로 권유 가능한 1순위 타겟이에요`;
      if (g.id === 'B') return `🟢 보험 상담 가능 고객!<br>편하게 보험 얘기를 꺼낼 수 있어요`;
      if (g.id === 'C') return `🔵 관계 쌓기 우선 단계!<br>먼저 친밀도를 천천히 쌓아가세요`;
      if (g.id === 'D') return `🟠 거절 주의 고객!<br>제안은 보류하고 가벼운 안부만 유지해요`;
      return `연락·가입·거절을 체크하면<br>4단계 영업 온도가 자동 계산돼요! 🌡️`;
    }
    return `와우! ${c.name} 님 프로필이 멋지게<br>정리됐어요! 저장하고 다음 분으로 갈까요? 🎉`;
  }

  window.switchT2AControlTab = function (tab) {
    t2aState.controlTab = tab;
    if (tab === 'single') {
      const list = state.contacts || [];
      if (list.length && (!t2aState.coachKey || !list.some(c => c.key === t2aState.coachKey))) {
        const firstUnorg = list.find(isUnorganized);
        t2aState.coachKey = (firstUnorg || list[0]).key;
      }
      wizardStepIdx = 0;
    }
    window.syncT2AStudioUI();
  };

  window.t2aCoachSelectCustomer = function (key) {
    if (!key) return;
    t2aState.coachKey = key;
    wizardStepIdx = 0;
    renderT2ACharCoach(true);
  };

  window.openT2ACharCoach = function (specificKey) {
    const list = state.contacts || [];
    if (!list.length) { showToast('등록된 고객이 없습니다.'); return; }
    if (specificKey) {
      t2aState.coachKey = specificKey;
    } else {
      const firstUnorg = list.find(isUnorganized);
      t2aState.coachKey = (firstUnorg || list[0]).key;
    }
    wizardStepIdx = 0;
    t2aState.workTab = 'control';
    t2aState.controlTab = 'single';
    if (typeof state !== 'undefined' && state.mode === 'blacklist' && typeof switchMode === 'function') {
      switchMode('active');
    }
    window.syncT2AStudioUI();
    renderT2ACharCoach(true);
  };

  window.closeT2ACharCoach = function () {
    t2aState.controlTab = 'home';
    renderAll();
  };

  window.stepT2ACoach = function (delta) {
    const list = getCoachSortedList();
    if (!list.length) return;
    const idx = Math.max(0, list.findIndex(c => c.key === t2aState.coachKey));
    const next = (idx + delta + list.length) % list.length;
    t2aState.coachKey = list[next].key;
    wizardStepIdx = 0;
    renderT2ACharCoach(true);
  };

  window.t2aWizardGo = function (idx) {
    wizardStepIdx = Math.max(0, Math.min(WIZARD_STEPS.length - 1, idx));
    renderT2ACharCoach(false);
  };

  window.t2aWizardStep = function (delta) {
    window.t2aWizardGo(wizardStepIdx + delta);
  };

  window.t2aWizardNextOrFinish = function () {
    if (wizardStepIdx < WIZARD_STEPS.length - 1) {
      wizardStepIdx++;
      renderT2ACharCoach(false);
    } else {
      window.t2aCoachSaveNext();
    }
  };

  window.t2aCoachSetBasic = function (field, val) {
    const c = getCoachContact();
    if (!c) return;
    const wasReady = Boolean(c.gender && c.ageGroup);
    if (field === 'gender') c.gender = (c.gender === val) ? '' : val;
    else if (field === 'ageGroup') c.ageGroup = (c.ageGroup === val) ? '' : val;
    else if (field === 'analysis') setAnalysisVal(c, val);
    const nowReady = Boolean(c.gender && c.ageGroup);
    renderT2ACharCoach(field !== 'analysis');
    persistT2AContacts();
    scheduleBackgroundRenderAll(true);
    if (!wasReady && nowReady && wizardStepIdx === 0) {
      showToast(`✨ ${c.ageGroup} ${c.gender} 캐릭터 변신 완료!`);
    }
  };

  window.t2aCoachSetProb = function (field, val) {
    const c = getCoachContact();
    if (!c) return;
    c[field] = (c[field] === val) ? '' : val;
    renderT2ACharCoach(false);
    persistT2AContacts();
    scheduleBackgroundRenderAll(true);
  };

  window.t2aCoachMemo = function (val) {
    const c = getCoachContact();
    if (!c) return;
    c.memo = val;
    persistT2AContacts();
  };

  window.t2aCoachToggleTag = function (tag, groupTitle) {
    const c = getCoachContact();
    if (!c) return;
    let excl = null;
    if (groupTitle && EXCLUSIVE_SUBGROUPS.has(groupTitle)) {
      const hit = TAG_LOOKUP.get(tag);
      if (hit) {
        const grp = hit.cat.groups.find(g => g.title === groupTitle);
        if (grp) excl = grp.tags;
      }
    }
    toggleTagInContact(c, tag, excl);
    if (TOUCH_INSIGHT_SET.has(tag) && typeof markContactTouchEdited === 'function') markContactTouchEdited(c);
    syncInsightMetaFromContacts();
    renderT2ACharCoach(false);
    persistT2AContacts();
    scheduleBackgroundRenderAll(true);
  };

  window.t2aCoachSaveNext = function () {
    const c = getCoachContact();
    if (!c) return;
    syncInsightMetaFromContacts();
    persistT2AContacts();
    showToast(`🎉 ${c.name} 님 프로필 정리가 저장되었습니다!`);
    const nextUnorg = state.contacts.find(x => x.key !== c.key && isUnorganized(x));
    wizardStepIdx = 0;
    if (nextUnorg) {
      t2aState.coachKey = nextUnorg.key;
      renderT2ACharCoach(true);
    } else {
      window.stepT2ACoach(1);
    }
    renderAll();
  };

  function computeCoachAutoTopics(c) {
    const s = new Set(c.insights || []);
    const topics = [];
    const add = (label, touchTag) => { if (!topics.some(x => x.label === label)) topics.push({ label, touchTag }); };
    if (s.has('강아지') || s.has('고양이') || s.has('기타반려동물') || s.has('펫보험')) add('🐾 펫보험', '펫보험');
    if (s.has('임신/출산예정') || s.has('영유아') || s.has('태아보험')) add('🍼 태아보험', '태아보험');
    if (s.has('자가용운전') || s.has('영업용운전') || s.has('초보운전') || s.has('운전자')) add('🚗 운전자', '운전자');
    if (s.has('오토바이(출퇴근/배달)')) add('🛵 바이크', '바이크');
    if (['자영업', '법인대표', '식당/고기집', '카페/베이커리', '미용실/네일/피부'].some(x => s.has(x))) add('🏪 재물보험', '재물보험');
    if (['이사예정', '신규입주', '내집마련', '자가'].some(x => s.has(x))) add('🏠 주택화재', '주택화재');
    if (['편찮으심/간병이슈', '부모님부양중', '치매가족력', '간병', '치매'].some(x => s.has(x))) add('🩺 간병', '간병');
    if (['암가족력', '심장/뇌혈관가족력', '수술이력있음', '진단비'].some(x => s.has(x))) add('❤️ 진단비', '진단비');
    if (s.has('치과자주감/치주질환') || s.has('임플란트고민/예정') || s.has('치아')) add('🦷 치아', '치아');
    if (['연금/노후관심', '절세/비과세관심', '연금'].some(x => s.has(x))) add('💰 연금', '연금');
    if (s.has('골프')) add('⛳ 골프', '골프');
    if (['실손없음', '관리못받음(방치)', '모름(확인필요)', '가족이들어줌'].some(x => s.has(x))) add('📋 실손 점검', '실손');
    return topics;
  }

  function renderT2ACharCoach(animChar) {
    const c = getCoachContact();
    if (!c) return;
    if (wizardStepIdx >= WIZARD_STEPS.length) wizardStepIdx = 0;
    const rawList = state.contacts || [];
    // Sort unclassified customers to the top of S4 queue
    const sortedList = [...rawList].sort((a, b) => (isUnorganized(a) === isUnorganized(b) ? 0 : (isUnorganized(a) ? -1 : 1)));
    const idx = sortedList.findIndex(x => x.key === c.key);
    const ready = !!(c.gender && c.ageGroup);
    const step = WIZARD_STEPS[wizardStepIdx] || WIZARD_STEPS[0];
    const selectedSet = new Set(c.insights || []);
    const unorgCnt = rawList.filter(isUnorganized).length;

    // S4 Left Customer Queue
    const progEl = document.getElementById('t2aCoachProgress');
    if (progEl) progEl.textContent = unorgCnt > 0 ? `미분류 ${unorgCnt}명 · 전체 ${rawList.length}명` : `전체 ${rawList.length}명 완료`;

    const qListEl = document.getElementById('t2aCoachQueueList');
    if (qListEl) {
      const q = (document.getElementById('t2aCoachQueueSearch')?.value || '').trim().toLowerCase();
      const filteredQueue = sortedList.filter(item => !q || [item.name, item.phone, item.memo].join(' ').toLowerCase().includes(q));
      const qLimit = q ? 120 : (t2aState.coachQueueLimit || 80);
      const shownQueue = filteredQueue.slice(0, qLimit);
      if (c && !shownQueue.some(x => x.key === c.key) && filteredQueue.some(x => x.key === c.key)) shownQueue.unshift(c);
      const moreQueueBtn = filteredQueue.length > qLimit
        ? `<button type="button" style="width:100%;margin-top:6px;padding:9px 8px;border:1.5px dashed #cbd5e1;border-radius:10px;background:#f8fafc;color:#334155;font-size:12px;font-weight:800;cursor:pointer;" onclick="t2aCoachShowMoreQueue()">+ 80명 더 보기 (${shownQueue.length}/${filteredQueue.length}명)</button>`
        : '';
      qListEl.innerHTML = shownQueue.length
        ? shownQueue.map(item => {
            const un = isUnorganized(item);
            const sub = (item.gender || item.ageGroup)
              ? [item.gender || '성별 미지정', item.ageGroup || '연령 미지정'].join(' · ')
              : formatPhone(item.phone || '');
            const k = (item.key || '').replace(/'/g, "\\'");
            return `<button type="button" class="t2a-s4-qitem ${item.key === c.key ? 'on' : ''}" onclick="t2aCoachSelectCustomer('${k}')">
              <div style="min-width:0;">
                <span class="t2a-s4-qname">${escapeHtml(item.name || '고객')}</span>
                <span class="t2a-s4-qsub">${escapeHtml(sub)}</span>
              </div>
              <span class="t2a-s4-qbadge ${un ? 'amb' : 'ok'}">${un ? '미분류' : '완료'}</span>
            </button>`;
          }).join('') + moreQueueBtn
        : `<div style="text-align:center;padding:24px 8px;font-size:12px;color:#94a3b8;font-weight:700;">검색 결과 없음</div>`;
    }

    // S3 Top Customer Header + Live Character Avatar + Summary Chips
    const ped = document.getElementById('t2aCoachAvatar');
    if (ped) ped.innerHTML = buildCharacterSvg(c.gender, c.ageGroup);
    const nameEl = document.getElementById('t2aCoachName');
    if (nameEl) nameEl.textContent = `${c.name || '고객'} 님`;
    const phoneEl = document.getElementById('t2aCoachPhone');
    if (phoneEl) phoneEl.textContent = formatPhone(c.phone || '');
    const statusEl = document.getElementById('t2aCoachStatus');
    if (statusEl) {
      statusEl.textContent = ready
        ? `${c.gender} · ${c.ageGroup}`
        : (c.gender ? `${c.gender} · 나이 미지정` : (c.ageGroup ? `${c.ageGroup} · 성별 미지정` : '성별·나이 미지정'));
    }

    const sumChipsEl = document.getElementById('t2aCoachSummaryChips');
    if (sumChipsEl) {
      const pg = evaluateProbGrade(c);
      const an = getAnalysisVal(c);
      const tagCnt = (c.insights || []).filter(x => TAG_LOOKUP.has(x)).length;
      const touchCnt = (c.insights || []).filter(x => TOUCH_INSIGHT_SET.has(x)).length;
      const chips = [];
      if (pg.id !== 'unset') chips.push(`<span class="t2a-s3-chip" style="background:${pg.bg};border-color:${pg.border};color:${pg.color};">${pg.label}</span>`);
      if (an) chips.push(`<span class="t2a-s3-chip" style="background:#ecfdf5;border-color:#a7f3d0;color:#059669;">보장분석 진행</span>`);
      if (tagCnt > 0) chips.push(`<span class="t2a-s3-chip">특성 ${tagCnt}개</span>`);
      if (touchCnt > 0) chips.push(`<span class="t2a-s3-chip">터치 ${touchCnt}개</span>`);
      sumChipsEl.innerHTML = chips.length
        ? chips.join('')
        : `<span style="font-size:11.5px;color:#94a3b8;font-weight:600;">아래 4개 탭에서 아는 정보만 편하게 선택하세요</span>`;
    }

    // S3 4 Big Fast Tabs
    const stepperEl = document.getElementById('t2aWizardStepper');
    if (stepperEl) {
      stepperEl.innerHTML = WIZARD_STEPS.map((st, i) => {
        const filled = isStepFilled(c, st.id);
        return `<button type="button" class="t2a-s3-tab ${i === wizardStepIdx ? 'on' : ''}" data-wstep="${i}" onclick="t2aWizardGo(${i})">${st.short}${filled && i !== wizardStepIdx ? ' ✓' : ''}</button>`;
      }).join('');
    }

    // Helper: render a TAXONOMY_8 category cleanly with ice-blue options
    const renderCatBlock = (catId) => {
      const cat = TAXONOMY_8.find(x => x.id === catId);
      if (!cat) return '';
      return cat.groups.map(g => `
        <div class="t2a-s3-sec">
          <div class="t2a-s3-st">
            <span>${cat.short} · ${g.title}</span>
            <small>${EXCLUSIVE_SUBGROUPS.has(g.title) ? '1개 선택' : '복수 선택'}</small>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:7px;">
            ${g.tags.map(t => `<button type="button" class="t2a-ice-opt sm ${selectedSet.has(t) ? 'on' : ''}" onclick="t2aCoachToggleTag('${t.replace(/'/g, "\\'")}','${g.title.replace(/'/g, "\\'")}')">${t}</button>`).join('')}
          </div>
        </div>
      `).join('');
    };

    const meterHeights = [5, 8, 11, 14];
    const renderMeter = (lvl, col) => `<span class="t2a-temp-meter" aria-hidden="true">${meterHeights.map((h, i) => {
      const lit = i < lvl;
      return `<span class="t2a-tm-bar ${lit ? 'on' : 'off'}" style="height:${h}px;${lit ? `background:${col};` : ''}"></span>`;
    }).join('')}</span>`;

    // Render Active Tab Stage
    const stage = document.getElementById('t2aWizardStage');
    let stageInner = '';

    if (step.id === 'tab1') {
      const pg = evaluateProbGrade(c);
      const an = getAnalysisVal(c);
      const isAnDone = an === '완료' || an === '진행' || an === '예정';
      const ck = (c.key || '').replace(/'/g, "\\'");
      const tempOpts = [
        { id: 'A', lvl: 4, name: '상품 제안 가능', col: '#e11d48' },
        { id: 'B', lvl: 3, name: '보험 상담 가능', col: '#059669' },
        { id: 'C', lvl: 2, name: '관계 쌓기 우선', col: '#d97706' },
        { id: 'D', lvl: 1, name: '거절 주의', col: '#ea580c' }
      ];
      stageInner = `
        <div class="t2a-s3-sec">
          <div class="t2a-s3-st"><span>성별 · 나이대</span><small>선택 시 캐릭터 자동 반영</small></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <button type="button" class="t2a-ice-opt ${c.gender === '남성' ? 'on' : ''}" id="t2aBtnMale" onclick="t2aCoachSetBasic('gender','남성')">남성</button>
            <button type="button" class="t2a-ice-opt ${c.gender === '여성' ? 'on' : ''}" id="t2aBtnFemale" onclick="t2aCoachSetBasic('gender','여성')">여성</button>
          </div>
          <div id="t2aCoachAges" style="display:grid;grid-template-columns:repeat(6,1fr);gap:6px;">
            ${AGE_GROUPS.map(a => {
              const lbl = a === '20대 미만' ? '~10대' : (a === '60대 이상' ? '60대+' : a);
              return `<button type="button" class="t2a-ice-opt sm ${c.ageGroup === a ? 'on' : ''}" data-age="${a}" onclick="t2aCoachSetBasic('ageGroup','${a}')">${lbl}</button>`;
            }).join('')}
          </div>
        </div>

        <div class="t2a-s3-sec">
          <div class="t2a-s3-st"><span>영업 온도</span><small>1클릭 바로 지정</small></div>
          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:7px;">
            ${tempOpts.map(o => `<button type="button" class="t2a-ice-opt sm ${pg.id === o.id ? 'on' : ''}" onclick="t2aCoachSetTempGrade('${o.id}')">${renderMeter(o.lvl, o.col)}<span>${o.name}</span></button>`).join('')}
          </div>
        </div>

        <div class="t2a-s3-sec">
          <div class="t2a-s3-st"><span>보장분석 여부</span><small>바로 보장분석 연결 가능</small></div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
            <button type="button" class="t2a-ice-opt sm ${!isAnDone ? 'on' : ''}" id="t2aAnNone" onclick="t2aCoachSetBasic('analysis','')">미진행</button>
            <button type="button" class="t2a-ice-opt sm ${isAnDone ? 'on' : ''}" id="t2aAnDone" onclick="t2aCoachSetBasic('analysis','완료')">진행</button>
            <button type="button" class="t2a-ice-opt sm" onclick="openBojangAnalysis('${ck}')">보장분석 진행 ↗</button>
          </div>
        </div>

      `;
    } else if (step.id === 'tab2') {
      stageInner = renderCatBlock('cat2') + renderCatBlock('cat3');
    } else if (step.id === 'tab3') {
      stageInner = renderCatBlock('cat4') + renderCatBlock('cat5') + renderCatBlock('cat7') + renderCatBlock('cat6') + renderCatBlock('cat8') + renderCatBlock('cat9');
    } else {
      const autoTopics = computeCoachAutoTopics(c);
      const myGroups = (state.insightsMeta || []).filter(m => !TOUCH_INSIGHT_SET.has(m.name) && !window.isT2ASystemTraitTag(m.name) && m.name !== '보장분석완료' && m.name !== '보장분석예정');
      stageInner = `
        

        ${myGroups.length ? `
          <div class="t2a-s3-sec">
            <div class="t2a-s3-st"><span>나만의 인사이트</span><small>직접 만든 그룹</small></div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;">
              ${myGroups.map(m => `<button type="button" class="t2a-ice-opt sm ${selectedSet.has(m.name) ? 'on' : ''}" onclick="t2aCoachToggleTag('${escapeHtml(m.name).replace(/'/g, "\\'")}')">${escapeHtml(m.name)}</button>`).join('')}
            </div>
          </div>
        ` : ''}

        <div class="t2a-s3-sec">
          <div class="t2a-s3-st"><span>한 줄 메모</span><small>입력 즉시 자동 저장</small></div>
          <input type="text" id="t2aCoachMemoInput" class="inp" style="width:100%;font-size:13px;padding:10px 12px;background:#ffffff;" value="${escapeHtml(c.memo || '')}" placeholder="예: 작년 카페 오픈 · 비갱신형 선호 · 다음주 화요일 통화 예정" oninput="t2aCoachMemo(this.value)" />
        </div>
      `;
    }
    if (stage) stage.innerHTML = stageInner;

    // Footer buttons
    const prevBtn = document.getElementById('t2aWizPrevBtn');
    const nextBtn = document.getElementById('t2aWizNextBtn');
    if (prevBtn) prevBtn.disabled = wizardStepIdx === 0;
    if (nextBtn) {
      nextBtn.textContent = wizardStepIdx === WIZARD_STEPS.length - 1
        ? '완료 · 다음 고객 →'
        : `다음 (${WIZARD_STEPS[wizardStepIdx + 1].short}) →`;
    }
  }
  window.renderT2ACharCoach = renderT2ACharCoach;

  // ===== ALL-CUSTOMERS INLINE BATCH ASSIGN (A3-4: 3그룹 스위치 + 우측 블랙 + 대형 플러스 버튼) =====
  const AB_GROUP_TABS = {
    basic: [
      { id: 'gender', label: '성별' },
      { id: 'age', label: '나이대' },
      { id: 'prob', label: '영업 온도' },
      { id: 'analysis', label: '보장분석' }
    ],
    trait: [
      { id: 'cat2', label: '결혼·자녀' },
      { id: 'cat3', label: '사업·자산' },
      { id: 'cat4', label: '운전·이동' },
      { id: 'cat5', label: '반려·일상' },
      { id: 'cat7', label: '건강' },
      { id: 'cat6', label: '구기·라켓' },
      { id: 'cat8', label: '다이어트·운동' },
      { id: 'cat9', label: '골프·아웃도어' }
    ],
    insight: [
      { id: 'custom', label: '나만의 인사이트' }
    ]
  };

  function getAbVisibleList() {
    const isBl = t2aState.abCat === 'blacklist' && t2aState.abBlTab === 'black';
    const src = isBl ? (state.blacklist || []) : (state.contacts || []);
    const q = (t2aState.abSearch || '').trim().toLowerCase();
    const cat = t2aState.abCat;
    const isCatMode = cat && cat.startsWith('cat');
    const subs = isCatMode ? getCatSubgroups(cat) : [];
    const activeSg = isCatMode ? (subs[t2aState.abSubIdx] || subs[0]) : null;

    return src.filter(c => {
      if (q) {
        const hay = [c.name, c.phone, c.memo, ...(c.insights || [])].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (!isBl && t2aState.abOnlyUnset) {
        const s = new Set(c.insights || []);
        if (cat === 'gender') return !c.gender;
        if (cat === 'age') return !c.ageGroup;
        if (cat === 'prob') return !hasAnyProb(c);
        if (cat === 'analysis') return !getAnalysisVal(c);
        if (cat === 'touch') return !(c.insights || []).some(t => TOUCH_INSIGHT_SET.has(t));
        if (cat === 'custom') return !(c.insights || []).some(t => !TOUCH_INSIGHT_SET.has(t) && !window.isT2ASystemTraitTag(t) && t !== '보장분석완료' && t !== '보장분석예정');
        if (isCatMode && subs.length) {
          const allCatTags = subs.flatMap(sg => sg.tags || []);
          return !allCatTags.some(t => s.has(t));
        }
      }
      return true;
    });
  }

  function ensureAbScaffold() {
    const host = document.getElementById('t2aAllBatchHost');
    if (!host || host.dataset.ready === '1') return;
    host.dataset.ready = '1';
    host.innerHTML = `
      <div class="t2a-ab-panel" id="t2aAbTopPanel">
        <div class="t2a-ab-cats" id="t2aAbCatRibbon"></div>
        <div class="t2a-ab-valbox" id="t2aAbValBox"></div>
      </div>
      <div class="t2a-ab-list-card">
        <div class="t2a-ab-lbar">
          <div class="t2a-ab-lleft">
            <label style="display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:900;color:#0f172a;cursor:pointer;user-select:none;">
              <input type="checkbox" class="t2a-ab-chk" id="t2aAbChkAll" onchange="t2aAbToggleAllVisible(this.checked)" />
              <span>전체 선택</span>
            </label>
            <span class="t2a-ab-selpill empty" id="t2aAbSelPill">선택 0명</span>
            <button type="button" class="t2a-ab-clear sm" id="t2aAbClearSelBtn" style="display:none;" onclick="t2aAbClearSelection()">선택 해제</button>
          </div>
          <div class="t2a-ab-lright">
            <button type="button" class="t2a-ab-unset-btn" id="t2aAbUnsetBtn" onclick="t2aAbToggleOnlyUnset()">미분류만 보기</button>
            <input type="text" class="t2a-ab-search" id="t2aAbSearchInput" placeholder="이름 · 번호 · 메모 검색..." oninput="t2aAbSearch(this.value)" />
          </div>
        </div>
        <div class="t2a-ab-tbl-wrap">
          <table class="t2a-ab-tbl">
            <thead id="t2aAbThead"></thead>
            <tbody id="t2aAbTbody"></tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderT2AAllBatch() {
    ensureAbScaffold();
    const host = document.getElementById('t2aAllBatchHost');
    if (!host) return;

    const cat = t2aState.abCat || 'gender';
    const isBlView = cat === 'blacklist' && t2aState.abBlTab === 'black';
    const pool = isBlView ? (state.blacklist || []) : (state.contacts || []);
    const validKeys = new Set(pool.map(x => x.key));
    for (const k of Array.from(t2aState.abSelected)) {
      if (!validKeys.has(k)) t2aState.abSelected.delete(k);
    }

    const selCnt = t2aState.abSelected.size;
    const isCatMode = cat.startsWith('cat');
    const subs = isCatMode ? getCatSubgroups(cat) : [];
    if (t2aState.abSubIdx >= subs.length) t2aState.abSubIdx = 0;
    const activeSg = isCatMode ? (subs[t2aState.abSubIdx] || subs[0]) : null;

    // 1. Render Row 1: 3-Group Switch (기본 항목 | 고객 특성 | 인사이트) + 1-Line Wide Tabs + Right-Pinned 블랙 처리
    const ribbonEl = document.getElementById('t2aAbCatRibbon');
    if (ribbonEl) {
      const blCnt = (state.blacklist || []).length;
      const activeGroup = t2aState.abGroup || 'basic';
      const isBlActive = cat === 'blacklist';
      const groupTabs = AB_GROUP_TABS[activeGroup] || AB_GROUP_TABS.basic;
      ribbonEl.innerHTML = `
        <div class="t2a-ab-gsw" role="tablist">
          <button type="button" class="t2a-ab-gbtn ${!isBlActive && activeGroup === 'basic' ? 'on' : ''}" data-abgrp="basic" onclick="t2aAbSetGroup('basic')">기본 항목</button>
          <button type="button" class="t2a-ab-gbtn ${!isBlActive && activeGroup === 'trait' ? 'on' : ''}" data-abgrp="trait" onclick="t2aAbSetGroup('trait')">고객 특성</button>
          <button type="button" class="t2a-ab-gbtn ${!isBlActive && activeGroup === 'insight' ? 'on' : ''}" data-abgrp="insight" onclick="t2aAbSetGroup('insight')">인사이트</button>
        </div>
        <div class="t2a-ab-gtabs">
          ${groupTabs.map(c =>
            `<button type="button" class="t2a-ab-cat ${cat === c.id ? 'on' : ''}" data-abcat="${c.id}" onclick="t2aAbSetCat('${c.id}')">${c.label}</button>`
          ).join('')}
        </div>
        <button type="button" class="t2a-ab-bl-pin ${isBlActive ? 'on' : ''}" data-abcat="blacklist" onclick="t2aAbSetCat('blacklist')">블랙 처리${blCnt > 0 ? ` (${blCnt})` : ''}</button>
      `;
    }

    // 2. Render Row 2: Selected Category's Big Tactile Plus/Toggle Action Buttons
    const valBox = document.getElementById('t2aAbValBox');
    if (valBox) {
      const meterHeights = [5, 8, 11, 14];
      const renderMeter = (lvl, col) => `<span class="t2a-temp-meter" aria-hidden="true">${meterHeights.map((h, i) => {
        const lit = i < lvl;
        return `<span class="t2a-tm-bar ${lit ? 'on' : 'off'}" style="height:${h}px;${lit ? `background:${col};` : ''}"></span>`;
      }).join('')}</span>`;

      const selTargets = !isBlView && selCnt > 0
        ? (state.contacts || []).filter(c => t2aState.abSelected.has(c.key))
        : [];
      const allHave = (pred) => selTargets.length > 0 && selTargets.every(pred);

      const mkPlusBtn = (labelHtml, onclickStr, isOn) =>
        `<button type="button" class="t2a-ab-plus ${isOn ? 'on' : ''}" title="${isOn ? '한 번 더 누르면 해제됩니다' : '클릭하여 적용'}" onclick="${onclickStr}">
          <span style="display:inline-flex;align-items:center;gap:6px;min-width:0;overflow:hidden;text-overflow:ellipsis;">${labelHtml}</span>
          <span class="ab-p-ico">${isOn ? '✓' : '+'}</span>
        </button>`;

      const selHint = selCnt > 0
        ? `<span class="t2a-ab-selpill">선택된 ${selCnt}명 · 다시 누르면 해제</span>`
        : `<span class="t2a-ab-selpill empty">아래에서 고객을 체크한 뒤 버튼을 누르세요</span>`;

      let topLeftHtml = '';
      let btnsHtml = '';
      let gridCls = '';

      if (cat === 'gender') {
        topLeftHtml = `<span style="font-size:12.5px;font-weight:900;color:#0c4a6e;">성별 일괄 지정</span>`;
        btnsHtml =
          mkPlusBtn('남성', "t2aAbApply('남성')", allHave(c => c.gender === '남성')) +
          mkPlusBtn('여성', "t2aAbApply('여성')", allHave(c => c.gender === '여성'));
      } else if (cat === 'age') {
        topLeftHtml = `<span style="font-size:12.5px;font-weight:900;color:#0c4a6e;">나이대 일괄 지정</span>`;
        btnsHtml = AGE_GROUPS.map(a => {
          const lbl = a === '20대 미만' ? '~10대' : (a === '60대 이상' ? '60대+' : a);
          return mkPlusBtn(lbl, `t2aAbApply('${a}')`, allHave(c => c.ageGroup === a));
        }).join('');
      } else if (cat === 'prob') {
        gridCls = 'is-prob';
        topLeftHtml = `<span style="font-size:12.5px;font-weight:900;color:#0c4a6e;">영업 온도 1클릭 일괄 지정</span>`;
        const tempOpts = [
          { id: 'A', lvl: 4, name: '상품 제안 가능', col: '#e11d48' },
          { id: 'B', lvl: 3, name: '보험 상담 가능', col: '#059669' },
          { id: 'C', lvl: 2, name: '관계 쌓기 우선', col: '#d97706' },
          { id: 'D', lvl: 1, name: '거절 주의', col: '#ea580c' }
        ];
        btnsHtml = tempOpts.map(o =>
          mkPlusBtn(`${renderMeter(o.lvl, o.col)}<span>${o.name}</span>`, `t2aAbApply('${o.id}')`, allHave(c => evaluateProbGrade(c).id === o.id))
        ).join('');
      } else if (cat === 'analysis') {
        topLeftHtml = `<span style="font-size:12.5px;font-weight:900;color:#0c4a6e;">보장분석 여부 일괄 지정</span>`;
        btnsHtml =
          mkPlusBtn('진행', "t2aAbApply('완료')", allHave(c => Boolean(getAnalysisVal(c)))) +
          mkPlusBtn('미진행', "t2aAbApply('미진행')", allHave(c => !getAnalysisVal(c)));
      } else if (cat === 'blacklist') {
        gridCls = 'is-flex';
        const actCnt = (state.contacts || []).length;
        const blCnt = (state.blacklist || []).length;
        topLeftHtml = `
          <div class="t2a-ab-subtabs">
            <button type="button" class="t2a-ab-subtab ${!isBlView ? 'on' : ''}" onclick="t2aAbSetBlTab('active')">일반 고객 (${actCnt}명)</button>
            <button type="button" class="t2a-ab-subtab ${isBlView ? 'on' : ''}" onclick="t2aAbSetBlTab('black')">블랙리스트 (${blCnt}명)</button>
          </div>`;
        btnsHtml = !isBlView
          ? `<button type="button" class="t2a-ab-danger" onclick="t2aAbApplyBlacklist('move')">선택 고객 블랙리스트 이동</button>`
          : `<button type="button" class="t2a-ab-mint" onclick="t2aAbApplyBlacklist('restore')">선택 고객 일반 고객으로 복원</button>
             <button type="button" class="t2a-ab-danger" onclick="t2aAbApplyBlacklist('delete')">선택 항목 영구 삭제</button>`;
      } else if (isCatMode && activeSg) {
        topLeftHtml = `
          <div class="t2a-ab-subtabs">
            ${subs.map((sg, i) => `<button type="button" class="t2a-ab-subtab ${i === t2aState.abSubIdx ? 'on' : ''}" onclick="t2aAbSetSub(${i})">${sg.title}</button>`).join('')}
          </div>`;
        if (activeSg.isAnalysis) {
          btnsHtml =
            mkPlusBtn('진행', "t2aAbApply('완료')", allHave(c => Boolean(getAnalysisVal(c)))) +
            mkPlusBtn('미진행', "t2aAbApply('미진행')", allHave(c => !getAnalysisVal(c)));
        } else {
          btnsHtml = activeSg.tags.map(t => {
            const safe = t.replace(/'/g, "\\'");
            return mkPlusBtn(escapeHtml(t), `t2aAbApply('${safe}')`, allHave(c => (c.insights || []).includes(t)));
          }).join('');
        }
      } else if (cat === 'touch') {
        const tTab = t2aState.abTouchTab || 'health';
        const tList = TOUCH_INSIGHT_CATS[tTab] || TOUCH_INSIGHT_CATS.health;
        topLeftHtml = `
          <div class="t2a-ab-subtabs">
            <button type="button" class="t2a-ab-subtab ${tTab === 'health' ? 'on' : ''}" onclick="t2aAbSetTouchTab('health')">보장성</button>
          <button type="button" class="t2a-ab-subtab ${tTab === 'life' ? 'on' : ''}" onclick="t2aAbSetTouchTab('life')">손보전략</button>
          <button type="button" class="t2a-ab-subtab ${tTab === 'asset' ? 'on' : ''}" onclick="t2aAbSetTouchTab('asset')">생보전략</button>
          <button type="button" class="t2a-ab-subtab ${tTab === 'etc' ? 'on' : ''}" onclick="t2aAbSetTouchTab('etc')">보장성기타</button>
          </div>`;
        btnsHtml = tList.map(t => mkPlusBtn(t, `t2aAbApply('${t}')`, allHave(c => (c.insights || []).includes(t)))).join('');
      } else if (cat === 'custom') {
        const myGroups = (state.insightsMeta || []).filter(m =>
          !TOUCH_INSIGHT_SET.has(m.name) && !window.isT2ASystemTraitTag(m.name) && m.name !== '보장분석완료' && m.name !== '보장분석예정'
        );
        topLeftHtml = `
          <div class="t2a-ab-subtabs">
            <span style="font-size:12.5px;font-weight:900;color:#0c4a6e;">나만의 인사이트 (직접 만든 그룹)</span>
          </div>`;
        const groupBtns = myGroups.map(m => {
          const safe = m.name.replace(/'/g, "\\'");
          return `<div class="t2a-ab-custom-wrap">${mkPlusBtn(escapeHtml(m.name), `t2aAbApply('${safe}')`, allHave(c => (c.insights || []).includes(m.name)))}<button type="button" class="t2a-my-ico-btn" style="width:32px;height:36px;border-radius:10px;" title="이름 수정 및 고객 일괄 배정" onclick="openEditInsightModal('${safe}')"><i class="fa-solid fa-pen"></i></button><button type="button" class="t2a-my-ico-btn del" style="width:32px;height:36px;border-radius:10px;" title="인사이트 삭제" onclick="quickDeleteCustomInsight('${safe}')"><i class="fa-solid fa-trash"></i></button></div>`;
        }).join('');
        if (!myGroups.length) gridCls = 'is-flex';
        btnsHtml = `
          ${groupBtns}
          <div style="display:inline-flex;align-items:center;gap:6px;grid-column:span 2;min-width:240px;">
            <input type="text" id="t2aAbNewCustomInput" class="t2a-ab-search" style="flex:1;height:45px;padding:0 12px;border-radius:12px;font-size:12.5px;" placeholder="새 그룹 이름 입력 후 추가..." onkeydown="if(event.key==='Enter'){event.preventDefault();t2aAbQuickAddCustom();}" />
            <button type="button" class="t2a-ab-plus" style="width:auto;padding:0 12px 0 14px;" onclick="t2aAbQuickAddCustom()"><span>추가</span><span class="ab-p-ico">+</span></button>
          </div>`;
      }

      valBox.innerHTML = `
        <div class="t2a-ab-vtop">${topLeftHtml}${selHint}</div>
        <div class="t2a-ab-vbtns ${gridCls}">${btnsHtml}</div>
      `;
    }

    // 3. Render List Toolbar State & Table
    const visible = getAbVisibleList();
    const allVisChecked = visible.length > 0 && visible.every(c => t2aState.abSelected.has(c.key));
    const chkAllEl = document.getElementById('t2aAbChkAll');
    if (chkAllEl) chkAllEl.checked = allVisChecked;

    const selPillEl = document.getElementById('t2aAbSelPill');
    if (selPillEl) {
      selPillEl.textContent = `선택 ${selCnt}명`;
      selPillEl.classList.toggle('empty', selCnt === 0);
    }
    const clrBtn = document.getElementById('t2aAbClearSelBtn');
    if (clrBtn) clrBtn.style.display = selCnt > 0 ? '' : 'none';

    const unsetBtn = document.getElementById('t2aAbUnsetBtn');
    if (unsetBtn) {
      unsetBtn.style.display = cat === 'blacklist' ? 'none' : '';
      unsetBtn.classList.toggle('on', Boolean(t2aState.abOnlyUnset));
    }

    const searchInput = document.getElementById('t2aAbSearchInput');
    if (searchInput && document.activeElement !== searchInput) {
      searchInput.value = t2aState.abSearch || '';
    }

    // Dynamic status column header
    let colTitle = '적용 현황 · 메모';
    if (isBlView) colTitle = '차단 일시 · 사유';
    else if (isCatMode && activeSg) colTitle = `${TAXONOMY_8.find(x => x.id === cat)?.short || ''} · ${activeSg.title}`;
    else if (cat === 'touch') colTitle = '상품인사이트';
    else if (cat === 'custom') colTitle = '나만의 인사이트';

    const thead = document.getElementById('t2aAbThead');
    if (thead) {
      thead.innerHTML = isBlView
        ? `<tr>
            <th style="width:40px;"></th>
            <th style="width:200px;">고객명 · 연락처</th>
            <th>${colTitle}</th>
          </tr>`
        : `<tr>
            <th style="width:40px;"></th>
            <th style="width:185px;">고객명 · 연락처</th>
            <th style="width:115px;">성별 · 나이</th>
            <th style="width:110px;">영업 온도</th>
            <th style="width:105px;">보장분석</th>
            <th>${colTitle}</th>
          </tr>`;
    }

    const tbody = document.getElementById('t2aAbTbody');
    if (tbody) {
      if (!visible.length) {
        const emptyMsg = isBlView
          ? '블랙리스트에 등록된 고객이 없습니다.'
          : (t2aState.abOnlyUnset ? '이 항목의 미지정 고객이 없습니다.' : '조건에 맞는 고객이 없습니다.');
        tbody.innerHTML = `<tr><td colspan="${isBlView ? 3 : 6}" style="text-align:center;padding:34px;color:#94a3b8;font-weight:700;">${emptyMsg}</td></tr>`;
      } else {
        const abLimit = (t2aState.abSearch ? 150 : (t2aState.abVisibleLimit || 100));
        const shownAb = visible.slice(0, abLimit);
        const moreAbRow = visible.length > abLimit
          ? `<tr><td colspan="${isBlView ? 3 : 6}" style="text-align:center;padding:14px;background:#f8fafc;">
              <button type="button" class="t2a-ab-clear" style="padding:8px 18px;font-size:12.5px;font-weight:800;margin-right:8px;" onclick="t2aAbShowMore(100)">+ 100명 더 보기 (현재 ${shownAb.length} / ${visible.length}명)</button>
              <button type="button" class="t2a-ab-clear" style="padding:8px 14px;font-size:12px;font-weight:700;color:#64748b;" onclick="t2aAbShowMore(5000)">전체 보기</button>
            </td></tr>`
          : '';
        tbody.innerHTML = shownAb.map(c => {
          const k = (c.key || '').replace(/'/g, "\\'");
          const checked = t2aState.abSelected.has(c.key);
          if (isBlView) {
            return `<tr data-abkey="${escapeHtml(c.key)}" class="${checked ? 'chk' : ''}" onclick="t2aAbToggleRow('${k}')">
              <td><input type="checkbox" class="t2a-ab-chk" ${checked ? 'checked' : ''} onclick="event.stopPropagation();t2aAbToggleRow('${k}')" /></td>
              <td>
                <div style="font-weight:900;color:#0f172a;">${escapeHtml(c.name || '고객')}</div>
                <div style="font-size:11.5px;color:#64748b;font-weight:700;">${escapeHtml(formatPhone(c.phone || ''))}</div>
              </td>
              <td><span class="t2a-ab-muted">${escapeHtml(c.date || '')}${c.reason ? ' · ' + escapeHtml(c.reason) : ''}</span></td>
            </tr>`;
          }

          const gAge = (c.gender || c.ageGroup)
            ? `<span style="font-weight:800;color:#0f172a;">${escapeHtml([c.gender || '미지정', c.ageGroup || '미지정'].join(' · '))}</span>`
            : `<span class="t2a-ab-muted">미지정</span>`;

          const pg = evaluateProbGrade(c);
          const tempHtml = pg.id !== 'unset'
            ? `<span class="t2a-grade-mini g${pg.id}">${pg.short}</span>`
            : `<span class="t2a-ab-muted">미체크</span>`;

          const an = getAnalysisVal(c);
          const isAnDone = an === '완료' || an === '진행' || an === '예정';
          const anHtml = isAnDone
            ? `<span style="display:inline-flex;align-items:center;padding:2px 7px;border-radius:6px;font-size:11px;font-weight:800;background:#ecfdf5;color:#059669;">진행</span>`
            : `<span class="t2a-ab-muted">미진행</span>`;

          // Dynamic right column
          let statusHtml = '';
          const ins = c.insights || [];
          if (isCatMode && activeSg) {
            if (activeSg.isAnalysis) {
              statusHtml = anHtml + ` <button type="button" class="t2a-ab-clear sm" style="margin-left:6px;" onclick="event.stopPropagation();openBojangAnalysis('${k}')">보장분석 진행 ↗</button>`;
            } else {
              const matched = activeSg.tags.filter(t => ins.includes(t));
              statusHtml = matched.length
                ? matched.map(t => `<span class="t2a-ab-tag">${escapeHtml(t)}</span>`).join('')
                : `<span class="t2a-ab-muted">미지정</span>`;
            }
          } else if (cat === 'touch') {
            const matched = ins.filter(t => TOUCH_INSIGHT_SET.has(t));
            statusHtml = matched.length
              ? matched.map(t => `<span class="t2a-ab-tag">${escapeHtml(t)}</span>`).join('')
              : `<span class="t2a-ab-muted">미지정</span>`;
          } else if (cat === 'custom') {
            const matched = ins.filter(t => !TOUCH_INSIGHT_SET.has(t) && !window.isT2ASystemTraitTag(t) && t !== '보장분석완료' && t !== '보장분석예정');
            statusHtml = matched.length
              ? matched.map(t => `<span class="t2a-ab-tag">${escapeHtml(t)}</span>`).join('')
              : `<span class="t2a-ab-muted">미지정</span>`;
          } else if (cat === 'analysis') {
            statusHtml = `<button type="button" class="t2a-ab-clear sm" style="color:#0284c7;border-color:#bae0fb;background:#f0f9ff;" onclick="event.stopPropagation();openBojangAnalysis('${k}')">보장분석 진행 ↗</button>`;
          } else {
            const traitCnt = ins.filter(t => TAG_LOOKUP.has(t)).length;
            const touchCnt = ins.filter(t => TOUCH_INSIGHT_SET.has(t)).length;
            const parts = [];
            if (traitCnt > 0) parts.push(`<span class="t2a-ab-tag">특성 ${traitCnt}</span>`);
            if (touchCnt > 0) parts.push(`<span class="t2a-ab-tag">터치 ${touchCnt}</span>`);
            if (c.memo && c.memo.trim()) parts.push(`<span class="t2a-ab-muted" style="color:#475569;">${escapeHtml(c.memo.trim())}</span>`);
            statusHtml = parts.length ? parts.join(' ') : `<span class="t2a-ab-muted">-</span>`;
          }

          return `<tr data-abkey="${escapeHtml(c.key)}" class="${checked ? 'chk' : ''}" onclick="t2aAbToggleRow('${k}')">
            <td><input type="checkbox" class="t2a-ab-chk" ${checked ? 'checked' : ''} onclick="event.stopPropagation();t2aAbToggleRow('${k}')" /></td>
            <td>
              <button type="button" class="t2a-name-link" style="font-size:13px;" onclick="event.stopPropagation();openT2AProfileView('${k}')">${escapeHtml(c.name || '고객')}</button>
              <div style="font-size:11px;color:#64748b;font-weight:700;">${escapeHtml(formatPhone(c.phone || ''))}</div>
            </td>
            <td>${gAge}</td>
            <td>${tempHtml}</td>
            <td>${anHtml}</td>
            <td>${statusHtml}</td>
          </tr>`;
        }).join('') + moreAbRow;
      }
    }
  }
  window.renderT2AAllBatch = renderT2AAllBatch;

  window.t2aAbSetGroup = function (grp) {
    const tabs = AB_GROUP_TABS[grp] || AB_GROUP_TABS.basic;
    const wasBl = t2aState.abCat === 'blacklist' && t2aState.abBlTab === 'black';
    t2aState.abGroup = grp;
    if (!tabs.some(x => x.id === t2aState.abCat)) {
      t2aState.abCat = tabs[0].id;
    }
    t2aState.abSubIdx = 0;
    t2aState.abTagAction = 'add';
    if (wasBl) t2aState.abSelected.clear();
    renderT2AAllBatch();
  };

  window.t2aAbSetCat = function (cat) {
    const wasBl = t2aState.abCat === 'blacklist' && t2aState.abBlTab === 'black';
    const nextBl = cat === 'blacklist' && t2aState.abBlTab === 'black';
    t2aState.abCat = cat;
    if (cat !== 'blacklist') {
      for (const [g, list] of Object.entries(AB_GROUP_TABS)) {
        if (list.some(x => x.id === cat)) { t2aState.abGroup = g; break; }
      }
    }
    t2aState.abSubIdx = 0;
    t2aState.abTagAction = 'add';
    if (wasBl !== nextBl) t2aState.abSelected.clear();
    renderT2AAllBatch();
  };

  window.t2aAbSetSub = function (idx) {
    t2aState.abSubIdx = idx;
    renderT2AAllBatch();
  };

  window.t2aAbSetTouchTab = function (tab) {
    t2aState.abTouchTab = tab;
    renderT2AAllBatch();
  };

  window.t2aAbSetTagAction = function (act) {
    t2aState.abTagAction = act;
    renderT2AAllBatch();
  };

  window.t2aAbSetBlTab = function (tab) {
    t2aState.abBlTab = tab;
    t2aState.abSelected.clear();
    renderT2AAllBatch();
  };

  window.t2aAbToggleOnlyUnset = function () {
    t2aState.abOnlyUnset = !t2aState.abOnlyUnset;
    renderT2AAllBatch();
  };

  window.t2aCoachShowMoreQueue = function () {
    t2aState.coachQueueLimit = (t2aState.coachQueueLimit || 80) + 80;
    renderT2ACharCoach(false);
  };
  window.t2aAbShowMore = function (delta) {
    t2aState.abVisibleLimit = (t2aState.abVisibleLimit || 100) + (delta || 100);
    renderT2AAllBatch();
  };
  window.t2aAbSearch = function (val) {
    t2aState.abVisibleLimit = 100;
    t2aState.abSearch = val || '';
    renderT2AAllBatch();
  };

  window.t2aAbToggleRow = function (key) {
    if (!key) return;
    const prevCnt = t2aState.abSelected.size;
    const nowChecked = !t2aState.abSelected.has(key);
    if (nowChecked) t2aState.abSelected.add(key);
    else t2aState.abSelected.delete(key);
    const newCnt = t2aState.abSelected.size;
    // Only do full ribbon refresh when selection transitions 0 <-> >0; otherwise O(1) DOM toggle!
    if (prevCnt === 0 || newCnt === 0) {
      renderT2AAllBatch();
      return;
    }
    const tbody = document.getElementById("t2aAbTbody");
    const tr = tbody ? Array.from(tbody.querySelectorAll("tr[data-abkey]")).find(el => el.getAttribute("data-abkey") === key) : null;
    if (tr) {
      tr.classList.toggle("chk", nowChecked);
      const cb = tr.querySelector(".t2a-ab-chk");
      if (cb) cb.checked = nowChecked;
    }
    const selPillEl = document.getElementById("t2aAbSelPill");
    if (selPillEl) { selPillEl.textContent = `선택 ${newCnt}명`; selPillEl.classList.toggle("empty", newCnt === 0); }
    const clrBtn = document.getElementById("t2aAbClearSelBtn");
    if (clrBtn) clrBtn.style.display = newCnt > 0 ? "" : "none";
  };

  window.t2aAbToggleAllVisible = function (checked) {
    const visible = getAbVisibleList();
    visible.forEach(c => {
      if (checked) t2aState.abSelected.add(c.key);
      else t2aState.abSelected.delete(c.key);
    });
    renderT2AAllBatch();
  };

  window.t2aAbClearSelection = function () {
    t2aState.abSelected.clear();
    renderT2AAllBatch();
  };

  window.t2aAbApply = function (val) {
    const keys = Array.from(t2aState.abSelected);
    if (!keys.length) {
      if (typeof showToast === 'function') showToast('먼저 아래 리스트에서 적용할 고객을 체크해 주세요.');
      return;
    }
    const targets = (state.contacts || []).filter(c => t2aState.abSelected.has(c.key));
    if (!targets.length) return;

    const cat = t2aState.abCat;
    let label = val;
    let isRemoving = false;

    const probNames = { A: '상품 제안 가능', B: '보험 상담 가능', C: '관계 쌓기 우선', D: '거절 주의' };

    if (cat === 'gender') {
      isRemoving = targets.every(c => c.gender === val);
      targets.forEach(c => { c.gender = isRemoving ? '' : val; });
    } else if (cat === 'age') {
      isRemoving = targets.every(c => c.ageGroup === val);
      targets.forEach(c => { c.ageGroup = isRemoving ? '' : val; });
    } else if (cat === 'prob') {
      label = probNames[val] || val;
      isRemoving = targets.every(c => evaluateProbGrade(c).id === val);
      targets.forEach(c => {
        if (isRemoving) {
          c.contactProb = ''; c.signupProb = ''; c.rejectProb = '';
        } else if (val === 'A') {
          c.contactProb = '높음'; c.signupProb = '높음'; c.rejectProb = '낮음';
        } else if (val === 'B') {
          c.contactProb = '높음'; c.signupProb = '보통'; c.rejectProb = '낮음';
        } else if (val === 'C') {
          c.contactProb = '보통'; c.signupProb = '보통'; c.rejectProb = '낮음';
        } else if (val === 'D') {
          c.contactProb = '낮음'; c.signupProb = '낮음'; c.rejectProb = '높음';
        }
      });
    } else if (cat === 'analysis') {
      const wantDone = val !== '미진행';
      const nextDone = wantDone ? !targets.every(c => Boolean(getAnalysisVal(c))) : false;
      isRemoving = wantDone && !nextDone;
      label = nextDone ? '보장분석 진행' : '보장분석 미진행';
      targets.forEach(c => {
        c.insights = Array.isArray(c.insights) ? c.insights : [];
        c.analysisStatus = nextDone ? '완료' : '';
        c.insights = c.insights.filter(x => x !== '보장분석완료' && x !== '보장분석예정');
        if (nextDone) c.insights.push('보장분석완료');
      });
    } else if (cat && cat.startsWith('cat')) {
      const subs = getCatSubgroups(cat);
      const sg = subs[t2aState.abSubIdx] || subs[0];
      if (!sg) return;
      if (sg.isAnalysis) {
        const wantDone = val !== '미진행';
        const nextDone = wantDone ? !targets.every(c => Boolean(getAnalysisVal(c))) : false;
        isRemoving = wantDone && !nextDone;
        label = nextDone ? '보장분석 진행' : '보장분석 미진행';
        targets.forEach(c => {
          c.insights = Array.isArray(c.insights) ? c.insights : [];
          c.analysisStatus = nextDone ? '완료' : '';
          c.insights = c.insights.filter(x => x !== '보장분석완료' && x !== '보장분석예정');
          if (nextDone) c.insights.push('보장분석완료');
        });
      } else {
        isRemoving = targets.every(c => (c.insights || []).includes(val));
        const isExcl = EXCLUSIVE_SUBGROUPS.has(sg.title);
        targets.forEach(c => {
          c.insights = Array.isArray(c.insights) ? c.insights : [];
          if (isRemoving) {
            c.insights = c.insights.filter(x => x !== val);
          } else {
            if (isExcl) c.insights = c.insights.filter(x => !sg.tags.includes(x));
            if (!c.insights.includes(val)) c.insights.push(val);
          }
        });
      }
    } else if (cat === 'touch' || cat === 'custom') {
      isRemoving = targets.every(c => (c.insights || []).includes(val));
      targets.forEach(c => {
        c.insights = Array.isArray(c.insights) ? c.insights : [];
        if (isRemoving) c.insights = c.insights.filter(x => x !== val);
        else if (!c.insights.includes(val)) c.insights.push(val);
        if (cat === 'touch' && typeof markContactTouchEdited === 'function') markContactTouchEdited(c);
      });
    }

    if (cat === 'touch' || cat === 'custom' || (cat && cat.startsWith('cat'))) {
      syncInsightMetaFromContacts();
    }
    renderT2AAllBatch();
    persistT2AContacts();
    scheduleBackgroundRenderAll(true);
    if (typeof showToast === 'function') {
      showToast(`${targets.length}명에게 [${label}] ${isRemoving ? '해제' : '적용'} 완료!`);
    }
  };

  window.t2aAbQuickAddCustom = function () {
    const inp = document.getElementById('t2aAbNewCustomInput');
    const name = (inp ? inp.value : '').trim();
    if (!name) {
      if (typeof showToast === 'function') showToast('새 인사이트 이름을 입력해 주세요.');
      return;
    }
    if (TOUCH_INSIGHT_SET.has(name) || window.isT2ASystemTraitTag(name)) {
      if (typeof showToast === 'function') showToast('이미 기본 분류에 포함된 이름입니다. 다른 그룹명을 입력해 주세요.');
      return;
    }
    if (!state.insightsMeta.some(m => m.name === name)) {
      state.insightsMeta.push({ name, color: '#0ea5e9' });
      if (typeof saveInsightsMetaLocal === 'function') saveInsightsMetaLocal();
    }
    if (inp) inp.value = '';
    if (t2aState.abSelected.size > 0) {
      t2aState.abTagAction = 'add';
      window.t2aAbApply(name);
    } else {
      renderAll();
      if (typeof showToast === 'function') showToast(`'${name}' 인사이트 그룹을 추가했습니다.`);
    }
  };

  window.t2aAbApplyBlacklist = function (action) {
    const keys = Array.from(t2aState.abSelected);
    if (!keys.length) {
      if (typeof showToast === 'function') showToast('먼저 아래 리스트에서 고객을 체크해 주세요.');
      return;
    }
    if (action === 'move') {
      let moved = 0;
      keys.forEach(key => {
        const idx = (state.contacts || []).findIndex(x => x.key === key);
        if (idx < 0) return;
        const c = state.contacts[idx];
        state.contacts.splice(idx, 1);
        const p = normalizePhone(c.phone);
        if (!state.blacklist.some(b => p && normalizePhone(b.phone) === p)) {
          state.blacklist.unshift({
            key: c.key, uid: c.uid || '', name: c.name, phone: c.phone,
            date: new Date().toLocaleString('ko-KR'), reason: '전체 고객 컨트롤에서 블랙 처리'
          });
        }
        moved++;
      });
      t2aState.abSelected.clear();
      if (typeof persistContacts === 'function') persistContacts(true);
      if (typeof persistBlacklist === 'function') persistBlacklist(true);
      renderAll();
      if (typeof showToast === 'function') showToast(`${moved}명을 블랙리스트로 이동했습니다.`, 'fa-ban');
    } else if (action === 'restore') {
      let restored = 0;
      keys.forEach(key => {
        const idx = (state.blacklist || []).findIndex(x => x.key === key);
        if (idx < 0) return;
        const b = state.blacklist[idx];
        state.blacklist.splice(idx, 1);
        const p = normalizePhone(b.phone);
        if (!state.contacts.some(c => p && normalizePhone(c.phone) === p)) {
          state.contacts.unshift(normalizeContactRow({
            key: b.key, uid: b.uid || '', date: new Date().toLocaleString('ko-KR'),
            name: b.name, phone: b.phone, source: '블랙리스트 복원', status: '관리중', insights: [], memo: ''
          }));
        }
        restored++;
      });
      t2aState.abSelected.clear();
      if (typeof persistContacts === 'function') persistContacts(true);
      if (typeof persistBlacklist === 'function') persistBlacklist(true);
      renderAll();
      if (typeof showToast === 'function') showToast(`${restored}명을 일반 고객으로 복원했습니다.`, 'fa-rotate-left');
    } else if (action === 'delete') {
      if (!confirm(`선택한 ${keys.length}명을 블랙리스트에서 영구 삭제할까요?`)) return;
      state.blacklist = (state.blacklist || []).filter(b => !t2aState.abSelected.has(b.key));
      t2aState.abSelected.clear();
      if (typeof persistBlacklist === 'function') persistBlacklist(true);
      renderAll();
      if (typeof showToast === 'function') showToast(`${keys.length}개 항목을 영구 삭제했습니다.`, 'fa-trash');
    }
  };

  // ===== MODAL 2: ONE-CLICK BATCH CONTROL DRAWER (성별 / 나이 / 확률 / 8대 분류 전체 132개 / 터치 / 나만의) =====
  // Single-select subgroups (clicking one replaces the other in the same subgroup; clicking again clears)
  const EXCLUSIVE_SUBGROUPS = new Set(['친밀도', '결혼', '소득', '거주형태', '주택종류', '가입여부', '실손여부', '보험태도']);
  let quickTouchCatTab = 'health';
  let quickSubgroupIdx = 0;
  let quickProbTab = 'contactProb';

  function getCatSubgroups(catId) {
    const cat = TAXONOMY_8.find(x => x.id === catId);
    if (!cat) return [];
    if (catId === 'cat8') {
      return [
        { title: '보장분석 여부', isAnalysis: true, tags: ['미진행', '진행'] },
        ...cat.groups
      ];
    }
    return cat.groups;
  }

  const QUICK_UNSET_PAGE_SIZE = 10;
  let quickDraftMap = new Map(); // key -> staged draft value while in quickOnlyUnset mode

  window.openT2AQuickAssign = function (mode) {
    t2aState.quickVisibleLimit = 60;
    t2aState.quickUnsetPage = 0;
    quickDraftMap.clear();
    t2aState.quickMode = mode;
    quickSubgroupIdx = 0;
    if (mode === 'prob') quickProbTab = 'contactProb';
    if (mode === 'blacklist') t2aState.quickBlacklistTab = 'active';
    t2aState.quickOnlyUnset = (t2aState.controlTab === 'unset') && (mode !== 'blacklist');
    const inp = document.getElementById('t2aQuickSearch');
    if (inp) inp.value = '';
    const modal = document.getElementById('t2aQuickModal');
    if (modal) modal.classList.add('open');
    renderT2AQuickModal();
  };

  window.t2aQuickSetBlacklistTab = function (tab) {
    t2aState.quickBlacklistTab = tab;
    renderT2AQuickModal();
  };

  window.t2aQuickBlacklistMove = function (key) {
    const idx = (state.contacts || []).findIndex(x => x.key === key);
    if (idx < 0) return;
    const c = state.contacts[idx];
    if (!confirm(`'${c.name}' 고객을 블랙리스트로 이동할까요?\n(일반 고객관리 및 발송 대상에서 제외됩니다)`)) return;
    state.contacts.splice(idx, 1);
    const p = normalizePhone(c.phone);
    if (!state.blacklist.some(b => p && normalizePhone(b.phone) === p)) {
      state.blacklist.unshift({
        key: c.key,
        uid: c.uid || '',
        date: new Date().toLocaleString('ko-KR'),
        name: c.name,
        phone: c.phone,
        reason: '고객 분류 컨트롤 블랙 처리',
        status: '차단중'
      });
    }
    if (typeof persistContacts === 'function') persistContacts(true);
    if (typeof persistBlacklist === 'function') persistBlacklist(true);
    renderT2AQuickModal();
    renderAll();
    if (typeof showToast === 'function') showToast(`'${c.name}' 고객을 블랙리스트로 이동했습니다.`, 'fa-ban');
  };

  window.t2aQuickBlacklistRestore = function (key) {
    const idx = (state.blacklist || []).findIndex(x => x.key === key);
    if (idx < 0) return;
    const b = state.blacklist[idx];
    state.blacklist.splice(idx, 1);
    const p = normalizePhone(b.phone);
    if (!state.contacts.some(c => p && normalizePhone(c.phone) === p)) {
      state.contacts.unshift(normalizeContactRow({
        key: b.key,
        uid: b.uid || '',
        date: new Date().toLocaleString('ko-KR'),
        name: b.name,
        phone: b.phone,
        source: '블랙리스트 복원',
        status: '관리중',
        insights: [],
        memo: ''
      }));
    }
    if (typeof persistContacts === 'function') persistContacts(true);
    if (typeof persistBlacklist === 'function') persistBlacklist(true);
    renderT2AQuickModal();
    renderAll();
    if (typeof showToast === 'function') showToast(`'${b.name}' 고객을 일반 고객으로 복원했습니다.`, 'fa-rotate-left');
  };

  window.t2aQuickBlacklistDelete = function (key) {
    const idx = (state.blacklist || []).findIndex(x => x.key === key);
    if (idx < 0) return;
    const b = state.blacklist[idx];
    if (!confirm(`'${b.name}' 고객을 블랙리스트에서 영구 삭제할까요?`)) return;
    state.blacklist.splice(idx, 1);
    if (typeof persistBlacklist === 'function') persistBlacklist(true);
    renderT2AQuickModal();
    renderAll();
    if (typeof showToast === 'function') showToast(`'${b.name}' 항목을 블랙리스트에서 삭제했습니다.`, 'fa-trash');
  };

  window.closeT2AQuickAssign = function () {
    if (t2aState.quickOnlyUnset && quickDraftMap.size > 0) {
      if (confirm(`선택한 ${quickDraftMap.size}명이 아직 등록되지 않았습니다.\n지금 등록하고 닫을까요?`)) {
        window.t2aQuickCommitDrafts(true);
        return;
      }
      quickDraftMap.clear();
    }
    const modal = document.getElementById('t2aQuickModal');
    if (modal) modal.classList.remove('open');
    renderAll();
  };

  window.t2aQuickToggleUnset = function (flag) {
    t2aState.quickVisibleLimit = 60;
    t2aState.quickUnsetPage = 0;
    quickDraftMap.clear();
    t2aState.quickOnlyUnset = flag;
    renderT2AQuickModal();
  };

  window.t2aQuickSetUnsetPage = function (pageIdx) {
    t2aState.quickUnsetPage = Math.max(0, pageIdx);
    renderT2AQuickModal();
  };

  window.t2aQuickSetSubgroup = function (idx) {
    t2aState.quickVisibleLimit = 60;
    t2aState.quickUnsetPage = 0;
    quickDraftMap.clear();
    quickSubgroupIdx = idx;
    renderT2AQuickModal();
  };

  window.t2aQuickSetProbTab = function (tab) {
    quickProbTab = tab;
    renderT2AQuickModal();
  };

  window.t2aQuickSetTouchCat = function (cat) {
    quickTouchCatTab = cat;
    quickDraftMap.clear();
    const list = TOUCH_INSIGHT_CATS[cat] || TOUCH_INSIGHT_CATS.health;
    if (!list.includes(t2aState.quickSelectedTopic)) t2aState.quickSelectedTopic = list[0];
    renderT2AQuickModal();
  };

  window.t2aQuickSetTopic = function (val) {
    quickDraftMap.clear();
    if (t2aState.quickMode === 'touch') t2aState.quickSelectedTopic = val;
    else t2aState.quickSelectedCustom = val;
    renderT2AQuickModal();
  };

  function toggleTagInContact(c, tag, exclusiveGroup) {
    c.insights = Array.isArray(c.insights) ? c.insights : [];
    const had = c.insights.includes(tag);
    if (Array.isArray(exclusiveGroup) && exclusiveGroup.length) {
      c.insights = c.insights.filter(x => !exclusiveGroup.includes(x));
    } else {
      c.insights = c.insights.filter(x => x !== tag);
    }
    if (!had) c.insights.push(tag);
  }

  function applyQuickValueToContact(c, mode, val, activeSg) {
    if (mode === 'gender') {
      c.gender = (c.gender === val) ? '' : val;
    } else if (mode === 'age') {
      c.ageGroup = (c.ageGroup === val) ? '' : val;
    } else if (mode === 'prob') {
      const curId = evaluateProbGrade(c).id;
      if (curId === val) {
        c.contactProb = ''; c.signupProb = ''; c.rejectProb = '';
      } else if (val === 'A') {
        c.contactProb = '높음'; c.signupProb = '높음'; c.rejectProb = '낮음';
      } else if (val === 'B') {
        c.contactProb = '높음'; c.signupProb = '보통'; c.rejectProb = '낮음';
      } else if (val === 'C') {
        c.contactProb = '보통'; c.signupProb = '보통'; c.rejectProb = '낮음';
      } else if (val === 'D') {
        c.contactProb = '낮음'; c.signupProb = '낮음'; c.rejectProb = '높음';
      }
    } else if (mode === 'analysis') {
      setAnalysisVal(c, val === '미진행' ? '' : val);
    } else if (mode && mode.startsWith('cat')) {
      if (!activeSg) return;
      if (activeSg.isAnalysis) {
        setAnalysisVal(c, val === '미진행' ? '' : val);
      } else {
        const excl = EXCLUSIVE_SUBGROUPS.has(activeSg.title) ? activeSg.tags : null;
        toggleTagInContact(c, val, excl);
      }
    } else if (mode === 'touch' || mode === 'custom') {
      const tag = mode === 'touch' ? t2aState.quickSelectedTopic : t2aState.quickSelectedCustom;
      if (!tag) return;
      toggleTagInContact(c, tag);
      if (mode === 'touch' && typeof markContactTouchEdited === 'function') markContactTouchEdited(c);
      syncInsightMetaFromContacts();
    }
  }

  window.t2aQuickApply = function (key, val) {
    const c = (state.contacts || []).find(x => x.key === key);
    if (!c) return;
    const mode = t2aState.quickMode;
    const isCatMode = Boolean(mode && mode.startsWith('cat'));
    const subs = isCatMode ? getCatSubgroups(mode) : [];
    const targetSg = isCatMode ? (subs.find(sg => sg.tags && sg.tags.includes(val)) || subs[quickSubgroupIdx] || subs[0] || null) : null;

    // 미분류 고객만 모드: 클릭 시 바로 사라지지 않고 선택 상태만 유지 -> 하단 [등록] 클릭 시 일괄 반영!
    if (t2aState.quickOnlyUnset && mode !== 'blacklist') {
      if (isCatMode && targetSg && !targetSg.isAnalysis) {
        const isExcl = EXCLUSIVE_SUBGROUPS.has(targetSg.title);
        const curSet = quickDraftMap.get(key) instanceof Set ? new Set(quickDraftMap.get(key)) : new Set();
        if (curSet.has(val)) {
          curSet.delete(val);
        } else {
          if (isExcl && Array.isArray(targetSg.tags)) {
            targetSg.tags.forEach(t => curSet.delete(t));
          }
          curSet.add(val);
        }
        if (curSet.size === 0) quickDraftMap.delete(key);
        else quickDraftMap.set(key, curSet);
      } else if (mode === 'touch' || mode === 'custom') {
        const cur = quickDraftMap.get(key);
        if (cur) quickDraftMap.delete(key);
        else quickDraftMap.set(key, true);
      } else {
        const cur = quickDraftMap.get(key);
        if (cur === val) quickDraftMap.delete(key);
        else quickDraftMap.set(key, val);
      }
      renderT2AQuickModal();
      return;
    }

    // 전체 고객 모드: 기존 즉시 수정 유지
    applyQuickValueToContact(c, mode, val, targetSg);
    renderT2AQuickModal();
    persistT2AContacts();
    scheduleBackgroundRenderAll(false);
  };

  window.t2aQuickCommitDrafts = function (closeAfter) {
    if (quickDraftMap.size === 0) {
      if (typeof showToast === 'function') showToast('먼저 등록할 고객의 항목을 선택해 주세요.');
      return;
    }
    const mode = t2aState.quickMode;
    const isCatMode = Boolean(mode && mode.startsWith('cat'));
    const subs = isCatMode ? getCatSubgroups(mode) : [];
    const fallbackSg = subs[quickSubgroupIdx] || subs[0] || null;
    let appliedCount = 0;

    quickDraftMap.forEach((draftVal, key) => {
      const c = (state.contacts || []).find(x => x.key === key);
      if (!c) return;
      if (isCatMode && draftVal instanceof Set) {
        draftVal.forEach(tag => {
          const tagSg = subs.find(sg => sg.tags && sg.tags.includes(tag)) || fallbackSg;
          applyQuickValueToContact(c, mode, tag, tagSg);
        });
        appliedCount++;
      } else if (mode === 'touch' || mode === 'custom') {
        if (draftVal) {
          applyQuickValueToContact(c, mode, 'toggle', fallbackSg);
          appliedCount++;
        }
      } else {
        applyQuickValueToContact(c, mode, draftVal, fallbackSg);
        appliedCount++;
      }
    });

    quickDraftMap.clear();
    window._t2aViewDirty = true;
    if (typeof persistContacts === 'function') persistContacts(true);
    else persistT2AContacts();
    scheduleBackgroundRenderAll(false);

    if (typeof showToast === 'function') {
      showToast(`${appliedCount}명의 미분류 고객이 등록·저장되었습니다.`);
    }
    if (closeAfter) {
      const modal = document.getElementById('t2aQuickModal');
      if (modal) modal.classList.remove('open');
      renderAll();
    } else {
      renderT2AQuickModal();
    }
  };

  window.renderT2AQuickModal = function () {
    const mode = t2aState.quickMode;
    const isCatMode = Boolean(mode && mode.startsWith('cat'));
    const catObj = isCatMode ? TAXONOMY_8.find(x => x.id === mode) : null;
    const subs = isCatMode ? getCatSubgroups(mode) : [];
    if (quickSubgroupIdx >= subs.length) quickSubgroupIdx = 0;
    const activeSg = subs[quickSubgroupIdx] || null;

    let titleTxt = '빠른 지정';
    if (mode === 'gender') titleTxt = '성별 일괄 지정';
    else if (mode === 'age') titleTxt = '나이대 일괄 지정';
    else if (mode === 'prob') titleTxt = '영업 온도 일괄 지정';
    else if (mode === 'analysis') titleTxt = '보장분석 여부 일괄 지정';
    else if (mode === 'blacklist') titleTxt = '블랙 처리 · 블랙리스트 관리';
    else if (catObj) titleTxt = `${catObj.num}. ${catObj.name} 일괄 지정`;
    else if (mode === 'touch') titleTxt = '상품인사이트 일괄 지정';
    else if (mode === 'custom') titleTxt = '나만의 인사이트 일괄 지정';
    document.getElementById('t2aQuickTitle').textContent = titleTxt;
    const quickCardEl = document.querySelector('#t2aQuickModal .t2a-quick-card');
    if (quickCardEl) quickCardEl.classList.toggle('wide-cat', Boolean(isCatMode && subs.length > 1));

    // Top selector bar (blacklist 2-tab, prob 3-tab, cat subgroups, touch 3-tab, custom)
    const topicBar = document.getElementById('t2aQuickTopicBar');
    if (mode === 'blacklist') {
      const blTab = t2aState.quickBlacklistTab || 'active';
      const activeCnt = (state.contacts || []).length;
      const blackCnt = (state.blacklist || []).length;
      topicBar.style.display = 'flex';
      topicBar.innerHTML = `
        <div style="width:100%;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <div class="t2a-shelf-tabs">
            <button type="button" class="t2a-stab ${blTab === 'active' ? 'on' : ''}" onclick="t2aQuickSetBlacklistTab('active')">일반 고객 블랙 처리 (${activeCnt})</button>
            <button type="button" class="t2a-stab ${blTab === 'black' ? 'on' : ''}" onclick="t2aQuickSetBlacklistTab('black')">블랙리스트 관리 (${blackCnt})</button>
          </div>
          <span style="font-size:11.5px;font-weight:700;color:#64748b;">차단 시 발송·일반 리스트에서 자동 제외됩니다</span>
        </div>
      `;
    } else if (mode === 'prob') {
      topicBar.style.display = 'none';
    } else if (isCatMode && catObj) {
      // 서브탭 숨김 해제: 고객 리스트 바로 위 컬럼 헤더 + 고객별 전체 버튼 한 화면 노출
      topicBar.style.display = 'none';
      topicBar.innerHTML = '';
    } else if (mode === 'touch') {
      topicBar.style.display = 'flex';
      const list = TOUCH_INSIGHT_CATS[quickTouchCatTab] || TOUCH_INSIGHT_CATS.health;
      if (!list.includes(t2aState.quickSelectedTopic)) t2aState.quickSelectedTopic = list[0];
      topicBar.innerHTML = `
        <div style="width:100%;display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;flex-wrap:wrap;">
          <div class="t2a-shelf-tabs">
            <button type="button" class="t2a-stab ${quickTouchCatTab === 'health' ? 'on' : ''}" onclick="t2aQuickSetTouchCat('health')">보장성 22</button>
            <button type="button" class="t2a-stab ${quickTouchCatTab === 'life' ? 'on' : ''}" onclick="t2aQuickSetTouchCat('life')">손보전략 13</button>
            <button type="button" class="t2a-stab ${quickTouchCatTab === 'asset' ? 'on' : ''}" onclick="t2aQuickSetTouchCat('asset')">생보전략 13</button>
            <button type="button" class="t2a-stab ${quickTouchCatTab === 'etc' ? 'on' : ''}" onclick="t2aQuickSetTouchCat('etc')">보장성기타 14</button>
          </div>
          <span style="font-size:11.5px;font-weight:800;color:#0369a1;">선택 주제: [${escapeHtml(t2aState.quickSelectedTopic)}]</span>
        </div>
        ${list.map(t => `<button type="button" class="t2a-tp-btn ${t2aState.quickSelectedTopic === t ? 'on' : ''}" onclick="t2aQuickSetTopic('${t}')">${t}</button>`).join('')}
      `;
    } else if (mode === 'custom') {
      topicBar.style.display = 'flex';
      const customNames = (state.insightsMeta || [])
        .map(m => m.name)
        .filter(n => !TOUCH_INSIGHT_SET.has(n) && !window.isT2ASystemTraitTag(n) && n !== '보장분석완료' && n !== '보장분석예정');
      if (customNames.length && !customNames.includes(t2aState.quickSelectedCustom)) t2aState.quickSelectedCustom = customNames[0];
      if (!customNames.length) t2aState.quickSelectedCustom = '';
      topicBar.innerHTML = `
        <div style="width:100%;display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
          <span style="font-size:12px;font-weight:800;color:#475569;">직접 만든 나만의 그룹만 표시됩니다</span>
          <button type="button" class="sb-add" onclick="closeT2AQuickAssign();openCreateInsightModal();"><i class="fa-solid fa-plus"></i>새 그룹 만들기</button>
        </div>
        ${customNames.length
          ? customNames.map(t => `<button type="button" class="t2a-tp-btn ${t2aState.quickSelectedCustom === t ? 'on' : ''}" onclick="t2aQuickSetTopic('${t.replace(/'/g, "\\'")}')">${escapeHtml(t)}</button>`).join('')
          : `<span style="font-size:12px;color:#94a3b8;font-weight:700;">아직 만든 나만의 그룹이 없습니다 (0개). 오른쪽 [+ 새 그룹 만들기]를 눌러 자유롭게 만들어 보세요!</span>`
        }
      `;
    } else {
      topicBar.style.display = 'none';
    }

    const isBlacklistMode = mode === 'blacklist';
    const showUnsetToggle = !isBlacklistMode;
    document.getElementById('t2aFilterUnsetBtn').style.display = showUnsetToggle ? '' : 'none';
    document.getElementById('t2aFilterAllBtn').style.display = showUnsetToggle ? '' : 'none';
    document.getElementById('t2aFilterUnsetBtn').classList.toggle('on', t2aState.quickOnlyUnset);
    document.getElementById('t2aFilterAllBtn').classList.toggle('on', !t2aState.quickOnlyUnset);

    const q = (document.getElementById('t2aQuickSearch')?.value || '').trim().toLowerCase();
    const body = document.getElementById('t2aQuickList');
    const footer = document.getElementById('t2aQuickFooter');

    if (isBlacklistMode) {
      if (footer) {
        footer.innerHTML = `<button type="button" class="t2a-cta-btn" style="width:auto;padding:9px 22px;font-size:13px;margin-left:auto;" onclick="closeT2AQuickAssign()">완료 (조회 화면에 바로 반영)</button>`;
      }
      const blTab = t2aState.quickBlacklistTab || 'active';
      const src = blTab === 'black' ? (state.blacklist || []) : (state.contacts || []);
      const filtered = src.filter(c => !q || [c.name, c.phone, c.memo, c.reason].join(' ').toLowerCase().includes(q));
      if (!filtered.length) {
        body.innerHTML = `<div style="text-align:center;padding:38px;color:#64748b;font-size:13px;font-weight:700;">${blTab === 'black' ? '블랙리스트에 등록된 고객이 없습니다.' : '표시할 일반 고객이 없습니다.'}</div>`;
        return;
      }
      const blLimit = q ? 100 : (t2aState.quickVisibleLimit || 60);
      const shownBl = filtered.slice(0, blLimit);
      const moreBlBtn = filtered.length > blLimit
        ? `<div style="text-align:center;padding:14px 0 4px;"><button type="button" class="t2a-ab-clear" style="padding:8px 18px;font-size:12.5px;font-weight:800;" onclick="t2aState.quickVisibleLimit=(t2aState.quickVisibleLimit||60)+60;renderT2AQuickModal()">+ 60명 더 보기 (현재 ${shownBl.length} / ${filtered.length}명)</button></div>`
        : '';
      body.innerHTML = shownBl.map(c => {
        const k = (c.key || '').replace(/'/g, "\\'");
        const sub = blTab === 'black'
          ? `차단일 ${escapeHtml(c.date || '-')} · ${escapeHtml(c.reason || '차단중')}`
          : ((c.gender || c.ageGroup) ? [c.gender || '성별 미지정', c.ageGroup || '연령 미지정'].join(' · ') : '성별 · 연령 미지정');
        const acts = blTab === 'black'
          ? `<button type="button" class="t2a-q-pill on-sky" onclick="t2aQuickBlacklistRestore('${k}')">관리 복원</button>
             <button type="button" class="t2a-q-pill" style="border-color:#fecaca;color:#dc2626;background:#fff5f5;" onclick="t2aQuickBlacklistDelete('${k}')">영구 삭제</button>`
          : `<button type="button" class="t2a-q-pill" style="border-color:#fecaca;color:#dc2626;background:#fff5f5;" onclick="t2aQuickBlacklistMove('${k}')">블랙 처리</button>`;
        return `<div class="t2a-q-row">
          <div style="min-width:190px;">
            <div style="font-size:13.5px;font-weight:900;color:#0f172a;">${escapeHtml(c.name)}<span style="font-size:12px;font-weight:700;color:#64748b;margin-left:5px;">${escapeHtml(c.phone)}</span></div>
            <div style="font-size:11.5px;color:#94a3b8;font-weight:700;margin-top:2px;">${sub}</div>
          </div>
          <div class="t2a-q-acts" style="flex:1;justify-content:flex-end;">${acts}</div>
        </div>`;
      }).join('') + moreBlBtn;
      return;
    }

    const list = (state.contacts || []).filter(c => {
      if (q && ![c.name, c.phone, c.memo].join(' ').toLowerCase().includes(q)) return false;
      if (t2aState.quickOnlyUnset && showUnsetToggle) {
        const s = new Set(c.insights || []);
        if (mode === 'gender') return !c.gender;
        if (mode === 'age') return !c.ageGroup;
        if (mode === 'prob') return !hasAnyProb(c);
        if (mode === 'analysis') return !getAnalysisVal(c);
        if (mode === 'touch') return !(c.insights || []).some(t => TOUCH_INSIGHT_SET.has(t));
        if (mode === 'custom') return !(c.insights || []).some(t => !TOUCH_INSIGHT_SET.has(t) && !window.isT2ASystemTraitTag(t) && t !== '보장분석완료' && t !== '보장분석예정');
        if (isCatMode && activeSg) {
          if (activeSg.isAnalysis) return !getAnalysisVal(c);
          return !activeSg.tags.some(t => s.has(t));
        }
      }
      return true;
    });

    const isStagedUnset = Boolean(t2aState.quickOnlyUnset && showUnsetToggle);

    if (!list.length) {
      body.innerHTML = `<div style="text-align:center;padding:40px;color:#64748b;font-size:13.5px;font-weight:800;">이 항목의 미지정 고객이 모두 정리되었습니다! (상단 <b>전체 보기</b>를 눌러 수정할 수 있습니다)</div>`;
      if (footer) {
        footer.innerHTML = `<button type="button" class="t2a-cta-btn" style="width:auto;padding:9px 22px;font-size:13px;margin-left:auto;" onclick="closeT2AQuickAssign()">닫기</button>`;
      }
      return;
    }

    let shownList = [];
    let moreMainBtn = '';
    if (isStagedUnset) {
      const totalPages = Math.max(1, Math.ceil(list.length / QUICK_UNSET_PAGE_SIZE));
      if ((t2aState.quickUnsetPage || 0) >= totalPages) t2aState.quickUnsetPage = totalPages - 1;
      const curPage = Math.max(0, t2aState.quickUnsetPage || 0);
      const startIdx = curPage * QUICK_UNSET_PAGE_SIZE;
      shownList = list.slice(startIdx, startIdx + QUICK_UNSET_PAGE_SIZE);

      if (footer) {
        const draftCnt = quickDraftMap.size;
        footer.innerHTML = `
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <button type="button" class="t2a-ab-clear" style="padding:6px 11px;font-size:12px;font-weight:800;${curPage <= 0 ? 'opacity:0.4;pointer-events:none;' : ''}" onclick="t2aQuickSetUnsetPage(${curPage - 1})">‹ 이전 10명</button>
            <span style="font-size:12px;font-weight:800;color:#475569;padding:0 4px;">${curPage + 1} / ${totalPages} 페이지 (총 ${list.length}명)</span>
            <button type="button" class="t2a-ab-clear" style="padding:6px 11px;font-size:12px;font-weight:800;${curPage >= totalPages - 1 ? 'opacity:0.4;pointer-events:none;' : ''}" onclick="t2aQuickSetUnsetPage(${curPage + 1})">다음 10명 ›</button>
          </div>
          <div style="display:flex;align-items:center;gap:8px;margin-left:auto;">
            ${draftCnt > 0 ? `<button type="button" class="t2a-ab-clear" style="padding:8px 12px;font-size:12px;font-weight:800;" onclick="quickDraftMap.clear();renderT2AQuickModal();">선택 초기화</button>` : ''}
            <button type="button" class="t2a-ab-clear" style="padding:8px 14px;font-size:12.5px;font-weight:800;" onclick="closeT2AQuickAssign()">닫기</button>
            <button type="button" class="t2a-cta-btn" id="t2aQuickCommitBtn" style="width:auto;padding:9px 22px;font-size:13px;${draftCnt === 0 ? 'opacity:0.5;' : ''}" onclick="t2aQuickCommitDrafts(false)">${draftCnt > 0 ? `등록 (${draftCnt}명)` : '등록'}</button>
          </div>`;
      }
    } else {
      const qLimit = q ? 100 : (t2aState.quickVisibleLimit || 60);
      shownList = list.slice(0, qLimit);
      moreMainBtn = list.length > qLimit
        ? `<div style="text-align:center;padding:14px 0 4px;"><button type="button" class="t2a-ab-clear" style="padding:8px 18px;font-size:12.5px;font-weight:800;" onclick="t2aState.quickVisibleLimit=(t2aState.quickVisibleLimit||60)+60;renderT2AQuickModal()">+ 60명 더 보기 (현재 ${shownList.length} / ${list.length}명 · 위 검색창에 이름 입력 시 바로 표시)</button></div>`
        : '';
      if (footer) {
        footer.innerHTML = `<button type="button" class="t2a-cta-btn" style="width:auto;padding:9px 22px;font-size:13px;margin-left:auto;" onclick="closeT2AQuickAssign()">완료 (조회 화면에 바로 반영)</button>`;
      }
    }

    if (isCatMode && subs.length) {
      const colWeights = subs.map(sg => {
        const n = (sg.tags || []).length;
        if (n <= 1) return '0.75fr';
        if (n === 2) return '1.05fr';
        if (n === 3) return '1.25fr';
        if (n === 4) return '1.55fr';
        if (n <= 6) return '1.75fr';
        return '2.15fr';
      });
      const colTemplate = subs.length === 1 ? '185px 1fr' : `185px ${colWeights.join(' ')}`;
      const colHeadHtml = `
        <div class="t2a-q-colhead" style="grid-template-columns:${colTemplate};">
          <div class="t2a-q-chcell cust">고객${isStagedUnset ? ' (10명씩)' : ''}</div>
          ${subs.map(sg => `<div class="t2a-q-chcell"><span>${escapeHtml(sg.title)}</span><span class="t2a-q-chbadge">${(sg.tags || []).length}</span></div>`).join('')}
        </div>`;
      const rowsHtml = shownList.map(c => {
        const k = c.key.replace(/'/g, "\\'");
        const insSet = new Set(c.insights || []);
        const hasDraft = isStagedUnset && quickDraftMap.has(c.key);
        const draftVal = hasDraft ? quickDraftMap.get(c.key) : null;
        const effSet = isStagedUnset ? (draftVal instanceof Set ? draftVal : new Set()) : insSet;
        const subTxt = [c.gender || '', c.ageGroup || ''].filter(Boolean).join(' · ') || '기본정보 미지정';
        const cellsHtml = subs.map(sg => {
          const pills = (sg.tags || []).map(t => {
            const on = effSet.has(t);
            return `<button type="button" class="t2a-q-pill ${on ? 'on-sky' : ''}" onclick="t2aQuickApply('${k}','${t.replace(/'/g, "\\'")}')">${escapeHtml(t)}</button>`;
          }).join('');
          return `<div class="t2a-q-grp-cell"><span class="t2a-q-grp-mlabel">${escapeHtml(sg.title)}</span>${pills}</div>`;
        }).join('');
        return `<div class="t2a-q-row is-multi-cat ${hasDraft ? 'has-draft' : ''}" style="grid-template-columns:${colTemplate};">
          <div style="min-width:0;">
            <div style="font-size:13.5px;font-weight:900;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(c.name)}<span style="font-size:11.5px;font-weight:700;color:#64748b;margin-left:5px;">${escapeHtml(c.phone)}</span></div>
            <div style="font-size:11px;color:#94a3b8;font-weight:700;margin-top:2px;">${escapeHtml(subTxt)}</div>
          </div>
          ${cellsHtml}
        </div>`;
      }).join('');
      body.innerHTML = colHeadHtml + rowsHtml + moreMainBtn;
      return;
    }
    body.innerHTML = shownList.map(c => {
      const k = c.key.replace(/'/g, "\\'");
      const insSet = new Set(c.insights || []);
      const hasDraft = isStagedUnset && quickDraftMap.has(c.key);
      const draftVal = hasDraft ? quickDraftMap.get(c.key) : null;
      const pg = mode === 'prob' ? evaluateProbGrade(c) : null;
      let controls = '';

      if (mode === 'gender') {
        const effGender = isStagedUnset ? (draftVal || '') : c.gender;
        controls = `
          <button type="button" class="t2a-q-pill ${effGender === '남성' ? 'on-m' : ''}" onclick="t2aQuickApply('${k}','남성')">남성</button>
          <button type="button" class="t2a-q-pill ${effGender === '여성' ? 'on-f' : ''}" onclick="t2aQuickApply('${k}','여성')">여성</button>`;
      } else if (mode === 'age') {
        const effAge = isStagedUnset ? (draftVal || '') : c.ageGroup;
        controls = AGE_GROUPS.map(a =>
          `<button type="button" class="t2a-q-pill ${effAge === a ? 'on-sky' : ''}" onclick="t2aQuickApply('${k}','${a}')">${a === '20대 미만' ? '~10대' : (a === '60대 이상' ? '60대+' : a)}</button>`
        ).join('');
      } else if (mode === 'prob') {
        const curId = isStagedUnset ? (draftVal || 'unset') : (pg ? pg.id : 'unset');
        const qOpts = [
          { id: 'A', name: '상품 제안 가능', lvl: 4, col: '#e11d48' },
          { id: 'B', name: '보험 상담 가능', lvl: 3, col: '#059669' },
          { id: 'C', name: '관계 쌓기 우선', lvl: 2, col: '#d97706' },
          { id: 'D', name: '거절 주의', lvl: 1, col: '#ea580c' }
        ];
        controls = qOpts.map(o => {
          const bars = [5, 7, 10, 12].map((h, i) => {
            const lit = i < o.lvl;
            return '<span class="t2a-tm-bar ' + (lit ? 'on' : 'off') + '" style="height:' + h + 'px;' + (lit ? 'background:' + (curId === o.id ? '#ffffff' : o.col) + ';' : '') + '"></span>';
          }).join('');
          return `<button type="button" class="t2a-q-pill ${curId === o.id ? 'on-sky' : ''}" style="display:inline-flex;align-items:center;gap:5px;" onclick="t2aQuickApply('${k}','${o.id}')"><span class="t2a-temp-meter" aria-hidden="true">${bars}</span><span>${o.name}</span></button>`;
        }).join('');
      } else if (mode === 'analysis') {
        const an = isStagedUnset ? (draftVal || '') : getAnalysisVal(c);
        const isDone = an === '완료' || an === '진행' || an === '예정';
        const isNone = isStagedUnset ? (draftVal === '미진행') : !isDone;
        controls = `
          <button type="button" class="t2a-q-pill ${isNone ? 'on-gray' : ''}" onclick="t2aQuickApply('${k}','미진행')">미진행</button>
          <button type="button" class="t2a-q-pill ${isDone ? 'on-mint' : ''}" onclick="t2aQuickApply('${k}','완료')">진행</button>
          <button type="button" class="t2a-q-pill on-sky" style="margin-left:4px;font-weight:900;" onclick="openBojangAnalysis('${k}')">보장분석 진행 ↗</button>`;
      } else if (isCatMode && activeSg) {
        if (activeSg.isAnalysis) {
          const an = isStagedUnset ? (draftVal || '') : getAnalysisVal(c);
          const isDone = an === '완료' || an === '진행' || an === '예정';
          const isNone = isStagedUnset ? (draftVal === '미진행') : !isDone;
          controls = `
            <button type="button" class="t2a-q-pill ${isNone ? 'on-gray' : ''}" onclick="t2aQuickApply('${k}','미진행')">미진행</button>
            <button type="button" class="t2a-q-pill ${isDone ? 'on-mint' : ''}" onclick="t2aQuickApply('${k}','완료')">진행</button>
            <button type="button" class="t2a-q-pill on-sky" style="margin-left:4px;font-weight:900;" onclick="openBojangAnalysis('${k}')">보장분석 진행 ↗</button>`;
        } else {
          const effSet = isStagedUnset ? (draftVal instanceof Set ? draftVal : new Set()) : insSet;
          controls = activeSg.tags.map(t => {
            const on = effSet.has(t);
            return `<button type="button" class="t2a-q-pill ${on ? 'on-sky' : ''}" onclick="t2aQuickApply('${k}','${t.replace(/'/g, "\\'")}')">${escapeHtml(t)}</button>`;
          }).join('');
        }
      } else {
        const tag = mode === 'touch' ? t2aState.quickSelectedTopic : t2aState.quickSelectedCustom;
        const has = isStagedUnset ? Boolean(draftVal) : Boolean(tag && insSet.has(tag));
        controls = tag
          ? `<button type="button" class="t2a-q-pill ${has ? 'on-mint' : ''}" onclick="t2aQuickApply('${k}','toggle')">${has ? `✓ ${escapeHtml(tag)} 선택됨` : `+ ${escapeHtml(tag)} 담기`}</button>`
          : `<span style="font-size:11.5px;color:#94a3b8;">위에서 [+ 새 그룹 만들기]로 먼저 그룹을 만들어 주세요</span>`;
      }

      const gradeBadge = !isStagedUnset && pg && pg.grade !== 'unset'
        ? `<span style="display:inline-flex;align-items:center;padding:2px 7px;border-radius:999px;font-size:10.5px;font-weight:900;background:${pg.bg};border:1px solid ${pg.border};color:${pg.color};margin-left:6px;">${pg.short}</span>`
        : '';
      const subLine = (c.gender || c.ageGroup) ? [c.gender || '성별 미지정', c.ageGroup || '연령 미지정'].join(' · ') : '성별 · 연령 미지정';
      const rowStyle = hasDraft ? 'border-color:#38bdf8;background:#f0f9ff;' : '';
      return `<div class="t2a-q-row" style="padding:8px 12px;${rowStyle}">
        <div style="min-width:190px;">
          <div style="font-size:13px;font-weight:900;color:#0f172a;display:flex;align-items:center;flex-wrap:wrap;">${escapeHtml(c.name)}<span style="font-size:11.5px;font-weight:700;color:#64748b;margin-left:5px;">${escapeHtml(c.phone)}</span>${gradeBadge}</div>
          <div style="font-size:11px;color:#94a3b8;font-weight:700;margin-top:1px;">${subLine}</div>
        </div>
        <div class="t2a-q-acts" style="flex:1;justify-content:flex-end;">${controls}</div>
      </div>`;
    }).join('') + moreMainBtn;
  };

  // Keep user-created custom insights intact while filtering out system trait/status tokens
  function sanitizeCustomInsightsMeta() {
    if (typeof state === 'undefined' || !Array.isArray(state.insightsMeta)) return;
    const before = state.insightsMeta.length;
    state.insightsMeta = state.insightsMeta.filter(m =>
      m && m.name && !TOUCH_INSIGHT_SET.has(m.name) && !window.isT2ASystemTraitTag(m.name) &&
      m.name !== '보장분석완료' && m.name !== '보장분석예정' && !String(m.name).startsWith('영업온도:')
    );
    if (state.insightsMeta.length !== before && typeof saveInsightsMetaLocal === 'function') {
      try { saveInsightsMetaLocal(); } catch (_) {}
    }
  }
  sanitizeCustomInsightsMeta();

  // Hook into existing renderAll & switchMode cleanly
  window.addEventListener('DOMContentLoaded', () => {
    sanitizeCustomInsightsMeta();
    if (typeof window.renderAll === 'function' && !window.renderAll._t2aWrapped) {
      const orig = window.renderAll;
      window.renderAll = function () {
        sanitizeCustomInsightsMeta();
        const res = orig.apply(this, arguments);
        if (!window._t2aSkipNextStudioSync) { try { window.syncT2AStudioUI(); } catch (_) {} }
        return res;
      };
      window.renderAll._t2aWrapped = true;
    }
    try {
      if (typeof state !== 'undefined' && state.filters && state.filters.insights && state.filters.insights.size > 0) {
        const firstTag = Array.from(state.filters.insights)[0];
        if (firstTag) window.focusT2AInsightFilter(firstTag);
      }
    } catch (_) {}
    setTimeout(() => {
      try {
        if (typeof window.renderAll === 'function') window.renderAll();
        else window.syncT2AStudioUI();
      } catch (_) {}
    }, 40);
  });

  // =========================================================================
  // FILE-BASED CONTRACT IMPORT (인카 엑셀 등 회사별 확장 지원) & CONTRACT MOVE
  // =========================================================================
  const POLICY_COMPANY_ALIAS_MAP = {
    'DB손보': 'DB손해보험', '동부화재': 'DB손해보험',
    'KB손보': 'KB손해보험', 'LIG손보': 'KB손해보험',
    '한화손보': '한화손해보험',
    '롯데손보': '롯데손해보험',
    '현대해상': '현대해상',
    '삼성화재': '삼성화재',
    '메리츠화재': '메리츠화재',
    '흥국화재': '흥국화재',
    '라이나손보': '라이나손보', '에이스손보': '라이나손보', '처브손보': '라이나손보',
    '하나손보': '하나손해보험',
    'NH농협손보': 'NH농협손해보험', '농협손보': 'NH농협손해보험',
    'AIG손보': 'AIG손보',
    'MG손보': 'MG손해보험',
    '삼성생명': '삼성생명', '한화생명': '한화생명', '교보생명': '교보생명',
    '농협생명': '농협생명', 'NH농협생명': '농협생명',
    '메트라이프': '메트라이프', 'KDB생명': 'KDB생명', 'DB생명': 'DB생명',
    '흥국생명': '흥국생명', '동양생명': '동양생명', '미래에셋생명': '미래에셋생명',
    '라이나생명': '라이나생명', '신한라이프': '신한라이프', 'ABL생명': 'ABL생명',
    'IM라이프': 'IM라이프', 'DGB생명': 'IM라이프', 'KB라이프': 'KB라이프',
    'IBK연금보험': 'IBK연금보험', '처브라이프': '처브라이프', '카디프생명': '카디프생명',
    '하나생명': '하나생명', 'AIA생명': 'AIA생명'
  };

  function normalizeImportCompany(raw) {
    const s = String(raw || '').trim();
    if (!s) return { company: '', cls: '' };
    const mapped = POLICY_COMPANY_ALIAS_MAP[s] || s;
    const isLife = EXACT_LIFE_COMPANIES.includes(mapped) || /생명|라이프|연금|AIA|메트라이프/i.test(mapped);
    const isNonLife = EXACT_NONLIFE_COMPANIES.includes(mapped) || /화재|손보|손해보험|해상/i.test(mapped);
    const cls = isLife ? '생명보험' : (isNonLife ? '손해보험' : '');
    return { company: mapped, cls };
  }

  function mapImportCoverage(groupRaw, productRaw) {
    const g = String(groupRaw || '').trim();
    const p = String(productRaw || '').trim();
    if (/자동차/i.test(g) || /자동차보험/i.test(p)) return { kind: '자동차보험', cov: '자동차' };
    if (/운전자/i.test(g) || /운전자/i.test(p)) return { kind: '장기보험', cov: '운전자' };
    if (/재물|화재/i.test(g)) return { kind: '장기보험', cov: '재물보험' };
    if (/실손/i.test(g) || /실손/i.test(p)) return { kind: '장기보험', cov: '실손의료보험' };
    if (/치아/i.test(g) || /치아/i.test(p)) return { kind: '장기보험', cov: '치아' };
    if (/간병|치매/i.test(g) || /치매/i.test(p)) return { kind: '장기보험', cov: '치매장기요양' };
    if (/연금/i.test(g)) return { kind: '장기보험', cov: '연금' };
    if (/종신/i.test(g)) return { kind: '장기보험', cov: '종신' };
    if (/간편/i.test(p)) return { kind: '장기보험', cov: '종합간편' };
    return { kind: '장기보험', cov: '종합보험' };
  }

  function normalizeImportDate(val) {
    if (val === null || val === undefined || val === '') return '';
    if (typeof val === 'number' && val > 20000 && val < 80000) {
      const utc = Math.round((val - 25569) * 86400 * 1000);
      const d = new Date(utc);
      if (!isNaN(d.getTime())) {
        return d.toISOString().slice(0, 10);
      }
    }
    const s = String(val).trim();
    const m = s.match(/(\d{4})[.\/-](\d{1,2})[.\/-](\d{1,2})/);
    if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
    const m8 = s.match(/^(\d{4})(\d{2})(\d{2})$/);
    if (m8) return `${m8[1]}-${m8[2]}-${m8[3]}`;
    return s;
  }

  function extractPayPeriod(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    const part = s.split('/')[0].trim();
    return part;
  }

  function classifyIncaStatus(raw) {
    const s = String(raw || '').trim();
    if (!s || s === '정상') return 'normal';
    if (s === '유예' || s === '등재') return 'grace';
    return 'cancel';
  }

  function makePolicyDupKey(ins) {
    const comp = String(ins['보험사명'] || ins['차_보험사명'] || '').trim();
    const prod = String(ins['상품명'] || '').trim();
    const start = String(ins['체결일'] || ins['책임개시일'] || '').trim();
    const prem = String(ins['보험료'] || ins['차_보험료'] || '').replace(/[^0-9]/g, '');
    const insured = String(ins['피보험자'] || '').trim();
    return [comp, prod, start, prem, insured].join('|');
  }

  function isPolicyDuplicateForContact(contact, insObj) {
    if (!contact) return false;
    const crm = findCrmRecordForContact(contact);
    if (!crm || !Array.isArray(crm['보험가입리스트'])) return false;
    const targetKey = makePolicyDupKey(insObj);
    return crm['보험가입리스트'].some(existing => makePolicyDupKey(existing) === targetKey);
  }

  const POLICY_PRESET_LABELS = {
    inca: '인카금융서비스'
  };

  const polImportState = {
    preset: '',
    fileName: '',
    rows: [],
    chapter: 1, // 1: 기존 고객 매칭, 2: 미등록 고객 연락처 입력 등록
    viewTab: 'all',
    ch2Phones: {}, // contractorName -> raw/formatted phone string
    ch2DoneNames: {}, // contractorName -> true once registered
    saving: false
  };

  window.openPolicyFileImportModal = function () {
    const m = document.getElementById('t2aPolicyFileModal');
    if (!m) return;
    if (!polImportState.rows || polImportState.rows.length === 0) polImportState.preset = '';
    m.classList.add('open');
    syncPolicyDropzoneUI();
    const dz = document.getElementById('polFileDropzone');
    if (dz && !dz._boundDrag) {
      dz._boundDrag = true;
      dz.addEventListener('dragover', (e) => { e.preventDefault(); if (!polImportState.preset) return; dz.style.background = '#e0f2fe'; dz.style.borderColor = '#0284c7'; });
      dz.addEventListener('dragleave', () => { syncPolicyDropzoneUI(); });
      dz.addEventListener('drop', (e) => {
        e.preventDefault();
        syncPolicyDropzoneUI();
        if (!polImportState.preset) {
          if (typeof showToast === 'function') showToast('먼저 본인 회사(양식)를 선택해 주세요.');
          return;
        }
        const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (f) window.handlePolicyFileSelect(f);
      });
    }
  };

  window.closePolicyFileImportModal = function () {
    if (polImportState.saving) return;
    const m = document.getElementById('t2aPolicyFileModal');
    if (m) m.classList.remove('open');
  };

  function syncPolicyDropzoneUI() {
    const pickStep = document.getElementById('polCompanyPickStep');
    const uploadStep = document.getElementById('polUploadStep');
    const lblEl = document.getElementById('polSelectedCompanyLabel');
    const title = document.getElementById('polFileDropTitle');
    const dz = document.getElementById('polFileDropzone');
    const label = POLICY_PRESET_LABELS[polImportState.preset] || '';

    if (!label) {
      if (pickStep) pickStep.style.display = 'flex';
      if (uploadStep) uploadStep.style.display = 'none';
      const footerMsg = document.getElementById('polFileFooterMsg');
      if (footerMsg) footerMsg.textContent = '소속 회사를 선택하면 엑셀 업로드 화면이 열립니다.';
      const btn = document.getElementById('btnExecutePolicyFileImport');
      if (btn) { btn.disabled = true; btn.style.opacity = '0.5'; btn.textContent = '선택 계약 등록하기'; }
      const swBtn = document.getElementById('btnSwitchPolicyChapter');
      if (swBtn) swBtn.style.display = 'none';
      return;
    }

    if (pickStep) pickStep.style.display = 'none';
    if (uploadStep) uploadStep.style.display = 'flex';
    if (lblEl) lblEl.textContent = label;
    if (dz) {
      dz.style.padding = polImportState.fileName ? '12px 16px' : '26px 16px';
      dz.style.background = '#ffffff';
      dz.style.borderColor = '#60a5fa';
    }
    if (title) {
      title.textContent = polImportState.fileName
        ? `[${label}] 선택된 파일: ${polImportState.fileName} (다른 파일 선택 시 클릭)`
        : `[${label}] 계약 엑셀 파일(.xlsx)을 클릭하거나 끌어다 놓으세요`;
    }
  }

  window.selectPolicyCompany = function (presetKey) {
    polImportState.preset = presetKey || '';
    polImportState.fileName = '';
    polImportState.rows = [];
    polImportState.ch2Phones = {};
    polImportState.ch2DoneNames = {};
    const previewArea = document.getElementById('polFilePreviewArea');
    if (previewArea) previewArea.style.display = 'none';
    const inp = document.getElementById('polFileInput');
    if (inp) inp.value = '';
    syncPolicyDropzoneUI();
    const footerMsg = document.getElementById('polFileFooterMsg');
    if (footerMsg) footerMsg.textContent = '엑셀 파일을 업로드하면 1챕터(기존 고객) · 2챕터(미등록 고객)로 자동 분류됩니다.';
  };

  window.backToPolicyCompanyPick = function () {
    polImportState.preset = '';
    polImportState.fileName = '';
    polImportState.rows = [];
    const previewArea = document.getElementById('polFilePreviewArea');
    if (previewArea) previewArea.style.display = 'none';
    syncPolicyDropzoneUI();
  };

  window.onPolicyDropzoneClick = function () {
    if (!polImportState.preset) return;
    const inp = document.getElementById('polFileInput');
    if (inp) { inp.value = ''; inp.click(); }
  };

  window.onPolicyFilePresetChange = function (val) {
    window.selectPolicyCompany(val);
  };

  window.setPolicyImportChapter = function (ch) {
    polImportState.chapter = ch === 2 ? 2 : 1;
    renderPolicyFilePreview();
  };

  window.togglePolicyImportChapter = function () {
    polImportState.chapter = polImportState.chapter === 1 ? 2 : 1;
    renderPolicyFilePreview();
  };

  function getStatusFilterAllowed() {
    return {
      normal: !!document.getElementById('polStatusNormal')?.checked,
      grace: !!document.getElementById('polStatusGrace')?.checked,
      cancel: !!document.getElementById('polStatusCancel')?.checked
    };
  }

  window.handlePolicyFileSelect = function (file) {
    if (!file) return;
    if (typeof XLSX === 'undefined') {
      alert('엑셀 분석 라이브러리가 아직 로드되지 않았습니다. 잠시 후 다시 시도해 주세요.');
      return;
    }
    polImportState.fileName = file.name || '';
    polImportState.ch2Phones = {};
    polImportState.ch2DoneNames = {};
    syncPolicyDropzoneUI();

    const reader = new FileReader();
    reader.onload = function (ev) {
      try {
        const data = new Uint8Array(ev.target.result);
        const wb = XLSX.read(data, { type: 'array' });
        const wsName = wb.SheetNames[0];
        const ws = wb.Sheets[wsName];
        const aoa = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
        parsePolicyRowsFromAoa(aoa);
      } catch (err) {
        console.error('Policy file parse error:', err);
        alert('엑셀 파일을 읽는 중 오류가 발생했습니다: ' + (err.message || err));
      }
    };
    reader.readAsArrayBuffer(file);
  };

  function parsePolicyRowsFromAoa(aoa) {
    if (!Array.isArray(aoa) || aoa.length < 2) {
      alert('엑셀 파일에 데이터가 없습니다.');
      return;
    }
    const headerRow = aoa[0].map(v => String(v || '').trim());
    const findCol = (names, fallbackIdx) => {
      for (const n of names) {
        const idx = headerRow.findIndex(h => h === n || h.includes(n));
        if (idx >= 0) return idx;
      }
      return fallbackIdx;
    };

    const idxComp = findCol(['원수사', '보험사'], 3);
    const idxGroup = findCol(['상품군', '보종'], 4);
    const idxProd = findCol(['보험상품', '상품명'], 5);
    const idxContractor = findCol(['계약자'], 6);
    const idxInsured = findCol(['주피명', '피보험자'], 7);
    const idxStart = findCol(['보험시작', '체결일', '계약일'], 9);
    const idxEnd = findCol(['보험종기', '만기일'], 10);
    const idxPayTerm = findCol(['납기/만기', '납입기간'], 14);
    const idxPrem = findCol(['영수금액', '보험료'], 15);
    const idxStatus = findCol(['상태', '계약상태'], 19);

    const contacts = (typeof state !== 'undefined' && Array.isArray(state.contacts)) ? state.contacts : [];
    const byName = new Map();
    contacts.forEach(c => {
      const nm = String(c.name || '').trim();
      if (!nm) return;
      if (!byName.has(nm)) byName.set(nm, []);
      byName.get(nm).push(c);
    });

    const parsed = [];
    const seenInFile = new Set();

    for (let i = 1; i < aoa.length; i++) {
      const r = aoa[i];
      if (!Array.isArray(r)) continue;
      const contractor = String(r[idxContractor] || '').trim();
      const rawComp = String(r[idxComp] || '').trim();
      const product = String(r[idxProd] || '').trim();
      if (!contractor && !rawComp && !product) continue;
      if (!contractor || contractor === '합계' || contractor === '총계') continue;

      const insured = String(r[idxInsured] || '').trim() || contractor;
      const { company, cls } = normalizeImportCompany(rawComp);
      const { kind, cov } = mapImportCoverage(r[idxGroup], product);
      const startDate = normalizeImportDate(r[idxStart]);
      const expireDate = normalizeImportDate(r[idxEnd]);
      const payPeriod = extractPayPeriod(r[idxPayTerm]);
      const premNum = String(r[idxPrem] || '').replace(/[^0-9]/g, '');
      const statusRaw = String(r[idxStatus] || '정상').trim() || '정상';
      const statusCat = classifyIncaStatus(statusRaw);

      const insObj = kind === '자동차보험'
        ? {
            '보험종류': '자동차보험',
            '차_보험사명': company,
            '보험사명': company,
            '상품명': product || '자동차보험',
            '계약자': contractor,
            '피보험자': insured,
            '책임개시일': startDate,
            '체결일': startDate,
            '갱신일': expireDate,
            '만기일': expireDate,
            '차_보험료': premNum,
            '보험료': premNum
          }
        : {
            '보험종류': '장기보험',
            '보험분류': cls,
            '보험사명': company,
            '상품명': product,
            '가입내역': cov,
            '체결일': startDate,
            '납입기간': payPeriod,
            '만기일': expireDate,
            '갱신일': '',
            '보험료': premNum,
            '결제방식': '',
            '결제일': '',
            '계약자': contractor,
            '피보험자': insured,
            '피보험자생년월일': '',
            '알릴의무사항': []
          };

      const candidates = byName.get(contractor) || [];
      let matchType = 'unmatched';
      let selectedContactKey = '';
      if (candidates.length === 1) {
        matchType = 'matched';
        selectedContactKey = candidates[0].key;
      } else if (candidates.length > 1) {
        matchType = 'ambiguous';
      }

      const dupKey = (selectedContactKey || contractor) + '||' + makePolicyDupKey(insObj);
      const isDupInDb = selectedContactKey ? isPolicyDuplicateForContact(candidates[0], insObj) : false;
      const isDupInFile = seenInFile.has(dupKey);
      if (selectedContactKey) seenInFile.add(dupKey);
      const isDup = isDupInDb || isDupInFile;

      parsed.push({
        idx: parsed.length,
        contractor,
        insured,
        statusRaw,
        statusCat,
        insObj,
        candidates,
        matchType: isDup ? 'duplicate' : matchType,
        isDuplicate: isDup,
        selectedContactKey,
        checked: (matchType === 'matched' && !isDup && statusCat === 'normal')
      });
    }

    polImportState.rows = parsed;
    polImportState.viewTab = 'all';
    // 기존 고객 매칭 건이 1건이라도 있으면 1챕터, 없으면 바로 2챕터로 안내
    const hasCh1 = parsed.some(r => r.statusCat === 'normal' && r.matchType !== 'unmatched');
    polImportState.chapter = hasCh1 ? 1 : 2;
    const previewArea = document.getElementById('polFilePreviewArea');
    if (previewArea) previewArea.style.display = 'flex';
    renderPolicyFilePreview();
  }

  window.onPolicyStatusFilterChange = function () {
    const allowed = getStatusFilterAllowed();
    polImportState.rows.forEach(row => {
      const okStatus = !!allowed[row.statusCat];
      if (!okStatus) {
        row.checked = false;
      } else if (row.selectedContactKey && !row.isDuplicate && row.matchType === 'matched') {
        row.checked = true;
      }
    });
    renderPolicyFilePreview();
  };

  window.setPolicyFileViewTab = function (tab) {
    polImportState.viewTab = tab;
    renderPolicyFilePreview();
  };

  function getCh1StatusRows() {
    const allowed = getStatusFilterAllowed();
    return polImportState.rows.filter(r => allowed[r.statusCat] && r.matchType !== 'unmatched');
  }

  function getCh1FilteredRows() {
    const rows = getCh1StatusRows();
    if (polImportState.viewTab === 'matched') return rows.filter(r => r.matchType === 'matched' && !r.isDuplicate);
    if (polImportState.viewTab === 'ambiguous') return rows.filter(r => r.matchType === 'ambiguous');
    if (polImportState.viewTab === 'duplicate') return rows.filter(r => r.isDuplicate);
    return rows;
  }

  function getCh2GroupedList() {
    const allowed = getStatusFilterAllowed();
    const map = new Map();
    polImportState.rows.forEach(r => {
      if (!allowed[r.statusCat]) return;
      if (r.matchType !== 'unmatched' && !polImportState.ch2DoneNames[r.contractor]) return;
      if (!map.has(r.contractor)) {
        map.set(r.contractor, { contractor: r.contractor, rows: [], totalPrem: 0 });
      }
      const g = map.get(r.contractor);
      g.rows.push(r);
      const p = parseInt(String(r.insObj['보험료'] || '').replace(/[^0-9]/g, ''), 10);
      if (!isNaN(p)) g.totalPrem += p;
    });
    return Array.from(map.values());
  }

  window.togglePolicyImportRow = function (idx, checked) {
    const row = polImportState.rows[idx];
    if (!row) return;
    if (checked && !row.selectedContactKey) {
      alert('먼저 연결할 고객을 선택해 주세요.');
      renderPolicyFilePreview();
      return;
    }
    row.checked = !!checked;
    updatePolicyImportFooter();
  };

  window.toggleAllPolicyImportRows = function (checked) {
    const list = getCh1FilteredRows();
    list.forEach(r => {
      if (checked) {
        if (r.selectedContactKey && !r.isDuplicate) r.checked = true;
      } else {
        r.checked = false;
      }
    });
    renderPolicyFilePreview();
  };

  window.onPolicyRowContactChange = function (idx, contactKey) {
    const row = polImportState.rows[idx];
    if (!row) return;
    row.selectedContactKey = contactKey || '';
    const c = (state.contacts || []).find(x => x.key === contactKey);
    row.isDuplicate = c ? isPolicyDuplicateForContact(c, row.insObj) : false;
    if (c && !row.isDuplicate) {
      row.matchType = 'matched';
      row.checked = true;
    } else if (row.isDuplicate) {
      row.matchType = 'duplicate';
      row.checked = false;
    } else {
      row.matchType = row.candidates.length > 1 ? 'ambiguous' : 'unmatched';
      row.checked = false;
    }
    renderPolicyFilePreview();
  };

  window.onCh2PhoneInput = function (contractorEnc, inp) {
    const name = decodeURIComponent(contractorEnc);
    const digits = String(inp.value || '').replace(/[^0-9]/g, '').slice(0, 11);
    let formatted = digits;
    if (digits.length > 7) formatted = digits.slice(0, 3) + '-' + digits.slice(3, 7) + '-' + digits.slice(7);
    else if (digits.length > 3) formatted = digits.slice(0, 3) + '-' + digits.slice(3);
    if (inp.value !== formatted) inp.value = formatted;
    polImportState.ch2Phones[name] = formatted;
    updateCh2RowStatusBadge(name);
    updatePolicyImportFooter();
  };

  function findExistingContactByPhone(phoneStr) {
    const d = normalizePhone(phoneStr);
    if (!d || d.length < 9) return null;
    return (state.contacts || []).find(c => normalizePhone(c.phone) === d) || null;
  }

  function buildCh2StatusHtml(group) {
    if (polImportState.ch2DoneNames[group.contractor]) {
      return '<span style="padding:3px 8px;border-radius:7px;background:#ecfdf5;color:#059669;font-size:11px;font-weight:800;">✓ 등록 완료</span>';
    }
    const rawPh = polImportState.ch2Phones[group.contractor] || '';
    const d = normalizePhone(rawPh);
    if (!d) {
      return '<span style="padding:3px 8px;border-radius:7px;background:#f1f5f9;color:#64748b;font-size:11px;font-weight:700;">미입력 (자동 패스)</span>';
    }
    if (d.length < 9) {
      return '<span style="padding:3px 8px;border-radius:7px;background:#fef2f2;color:#dc2626;font-size:11px;font-weight:700;">번호를 끝까지 입력</span>';
    }
    const exist = findExistingContactByPhone(rawPh);
    if (exist) {
      return `<span style="padding:3px 8px;border-radius:7px;background:#eff6ff;color:#0284c7;font-size:11px;font-weight:800;">기존 고객(${escapeHtml(exist.name)}) 연결</span>`;
    }
    return `<span style="padding:3px 8px;border-radius:7px;background:#ecfdf5;color:#059669;font-size:11px;font-weight:800;">신규고객 + 계약 ${group.rows.length}건</span>`;
  }

  function updateCh2RowStatusBadge(contractorName) {
    const groups = getCh2GroupedList();
    const g = groups.find(x => x.contractor === contractorName);
    if (!g) return;
    const cell = document.querySelector(`[data-ch2-status="${CSS.escape(contractorName)}"]`);
    if (cell) cell.innerHTML = buildCh2StatusHtml(g);
    const tr = cell ? cell.closest('tr') : null;
    if (tr) {
      const d = normalizePhone(polImportState.ch2Phones[contractorName] || '');
      tr.style.background = (d && d.length >= 9) ? '#f0fdf4' : '#ffffff';
    }
  }

  function updatePolicyImportFooter() {
    const btn = document.getElementById('btnExecutePolicyFileImport');
    const switchBtn = document.getElementById('btnSwitchPolicyChapter');
    const msg = document.getElementById('polFileFooterMsg');
    const ch2Groups = getCh2GroupedList();
    const ch2Pending = ch2Groups.filter(g => !polImportState.ch2DoneNames[g.contractor]);

    if (polImportState.chapter === 1) {
      const selected = getCh1StatusRows().filter(r => r.checked && r.selectedContactKey);
      const uniqCust = new Set(selected.map(r => r.selectedContactKey)).size;
      if (btn) {
        btn.disabled = selected.length === 0 || polImportState.saving;
        btn.style.opacity = btn.disabled ? '0.5' : '1';
        btn.textContent = selected.length > 0 ? `1챕터 계약 ${selected.length}건 등록하기 (${uniqCust}명)` : '1챕터 선택 계약 등록하기';
      }
      if (switchBtn) {
        switchBtn.style.display = ch2Pending.length > 0 ? 'inline-flex' : 'none';
        switchBtn.textContent = `2챕터 미등록 고객 (${ch2Pending.length}명) →`;
      }
      if (msg && !polImportState.saving) {
        msg.innerHTML = selected.length > 0
          ? `<b style="color:#0284c7;">[1챕터] 기존 고객 ${uniqCust}명 · 총 ${selected.length}건</b> 등록 준비됨`
          : '[1챕터] 등록할 계약을 체크하거나 동명이인 고객을 선택해 주세요.';
      }
    } else {
      const readyGroups = ch2Pending.filter(g => normalizePhone(polImportState.ch2Phones[g.contractor] || '').length >= 9);
      const readyPolicies = readyGroups.reduce((acc, g) => acc + g.rows.length, 0);
      const passCnt = ch2Pending.length - readyGroups.length;
      if (btn) {
        btn.disabled = readyGroups.length === 0 || polImportState.saving;
        btn.style.opacity = btn.disabled ? '0.5' : '1';
        btn.textContent = readyGroups.length > 0 ? `2챕터 ${readyGroups.length}명 신규등록 + 계약 ${readyPolicies}건` : '연락처 입력 고객 등록하기';
      }
      if (switchBtn) {
        switchBtn.style.display = 'inline-flex';
        switchBtn.textContent = '← 1챕터 기존 고객 보기';
      }
      if (msg && !polImportState.saving) {
        msg.innerHTML = readyGroups.length > 0
          ? `<b style="color:#059669;">[2챕터] 연락처 입력 ${readyGroups.length}명 (계약 ${readyPolicies}건)</b> 등록 예정 · 나머지 ${passCnt}명 패스`
          : `[2챕터] 연락처를 입력한 고객만 등록됩니다 (미입력 ${ch2Pending.length}명은 자동 패스).`;
      }
    }
  }

  function renderPolicyFilePreview() {
    const ch1All = getCh1StatusRows();
    const ch1Matched = ch1All.filter(r => r.matchType === 'matched' && !r.isDuplicate).length;
    const ch1Ambig = ch1All.filter(r => r.matchType === 'ambiguous').length;
    const ch1Dup = ch1All.filter(r => r.isDuplicate).length;
    const ch2Groups = getCh2GroupedList();
    const ch2Pending = ch2Groups.filter(g => !polImportState.ch2DoneNames[g.contractor]);
    const ch2PolicyCnt = ch2Pending.reduce((acc, g) => acc + g.rows.length, 0);

    // 2-Chapter Switcher Bar
    const chBar = document.getElementById('polChapterBar');
    if (chBar) {
      const is1 = polImportState.chapter === 1;
      chBar.innerHTML = `
        <button type="button" data-pol-chapter="1" onclick="setPolicyImportChapter(1)" style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 15px;border-radius:13px;border:2px solid ${is1 ? '#0284c7' : '#e2e8f0'};background:${is1 ? '#f0f9ff' : '#ffffff'};cursor:pointer;text-align:left;transition:all .15s;">
          <div>
            <div style="font-size:11px;font-weight:800;color:${is1 ? '#0284c7' : '#64748b'};">CHAPTER 1</div>
            <div style="font-size:14px;font-weight:900;color:#0f172a;margin-top:1px;">기존 고객 매칭 · 계약 등록</div>
          </div>
          <div style="text-align:right;">
            <span style="display:inline-block;padding:4px 9px;border-radius:8px;background:${is1 ? '#0284c7' : '#f1f5f9'};color:${is1 ? '#ffffff' : '#334155'};font-size:12px;font-weight:900;">${ch1All.length}건</span>
            ${ch1Ambig > 0 ? `<div style="font-size:10.5px;color:#d97706;font-weight:800;margin-top:2px;">동명이인 ${ch1Ambig}건 확인</div>` : ''}
          </div>
        </button>
        <button type="button" data-pol-chapter="2" onclick="setPolicyImportChapter(2)" style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 15px;border-radius:13px;border:2px solid ${!is1 ? '#059669' : '#e2e8f0'};background:${!is1 ? '#ecfdf5' : '#ffffff'};cursor:pointer;text-align:left;transition:all .15s;">
          <div>
            <div style="font-size:11px;font-weight:800;color:${!is1 ? '#059669' : '#64748b'};">CHAPTER 2</div>
            <div style="font-size:14px;font-weight:900;color:#0f172a;margin-top:1px;">미등록 고객 연락처 입력 · 동시 등록</div>
          </div>
          <div style="text-align:right;">
            <span style="display:inline-block;padding:4px 9px;border-radius:8px;background:${!is1 ? '#059669' : '#f1f5f9'};color:${!is1 ? '#ffffff' : '#334155'};font-size:12px;font-weight:900;">${ch2Pending.length}명 (${ch2PolicyCnt}건)</span>
            <div style="font-size:10.5px;color:#64748b;font-weight:700;margin-top:2px;">모르는 분은 패스 가능</div>
          </div>
        </button>
      `;
    }

    const ch1Wrap = document.getElementById('polChapter1Wrap');
    const ch2Wrap = document.getElementById('polChapter2Wrap');
    const tabBar = document.getElementById('polFileTabBar');

    if (polImportState.chapter === 1) {
      if (ch1Wrap) ch1Wrap.style.display = 'block';
      if (ch2Wrap) ch2Wrap.style.display = 'none';
      if (tabBar) {
        const tabs = [
          { id: 'all', label: `전체 (${ch1All.length})` },
          { id: 'matched', label: `등록가능 (${ch1Matched})` },
          { id: 'ambiguous', label: `동명이인 (${ch1Ambig})` },
          { id: 'duplicate', label: `중복 (${ch1Dup})` }
        ];
        tabBar.innerHTML = tabs.map(t => {
          const on = polImportState.viewTab === t.id;
          return `<button type="button" onclick="setPolicyFileViewTab('${t.id}')" style="padding:4px 10px;border-radius:8px;border:1px solid ${on ? '#0284c7' : '#cbd5e1'};background:${on ? '#0284c7' : '#ffffff'};color:${on ? '#ffffff' : '#475569'};font-size:11.5px;font-weight:800;cursor:pointer;">${t.label}</button>`;
        }).join('');
      }
      renderCh1Table();
    } else {
      if (ch1Wrap) ch1Wrap.style.display = 'none';
      if (ch2Wrap) ch2Wrap.style.display = 'flex';
      if (tabBar) {
        const enteredCnt = ch2Pending.filter(g => normalizePhone(polImportState.ch2Phones[g.contractor] || '').length >= 9).length;
        tabBar.innerHTML = `<span style="font-size:12px;font-weight:800;color:#059669;">연락처 입력됨: ${enteredCnt}명 / ${ch2Pending.length}명</span>`;
      }
      renderCh2Table(ch2Groups);
    }

    updatePolicyImportFooter();
  }

  function renderCh1Table() {
    const rows = getCh1FilteredRows();
    const tbody = document.getElementById('polFilePreviewTbody');
    if (!tbody) return;
    if (rows.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" style="padding:28px;text-align:center;color:#94a3b8;font-weight:700;">기존 고객과 매칭된 계약이 없습니다. 오른쪽 <b>2챕터(미등록 고객)</b>에서 연락처를 입력해 등록할 수 있습니다.</td></tr>';
      return;
    }
    const allContacts = (state.contacts || []);
    tbody.innerHTML = rows.map(r => {
      const ins = r.insObj;
      const premTxt = ins['보험료'] ? Number(ins['보험료']).toLocaleString() + '원' : '-';
      const statusBadge = r.statusCat === 'normal'
        ? '<span style="padding:2px 6px;border-radius:6px;background:#ecfdf5;color:#059669;font-size:11px;font-weight:800;">정상</span>'
        : (r.statusCat === 'grace'
          ? `<span style="padding:2px 6px;border-radius:6px;background:#fffbeb;color:#d97706;font-size:11px;font-weight:800;">${escapeHtml(r.statusRaw)}</span>`
          : `<span style="padding:2px 6px;border-radius:6px;background:#fef2f2;color:#dc2626;font-size:11px;font-weight:800;">${escapeHtml(r.statusRaw)}</span>`);

      const curCust = allContacts.find(x => x.key === r.selectedContactKey);
      let matchCell = '';
      if (r.isDuplicate && curCust) {
        matchCell = `
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <b style="color:#0f172a;">${escapeHtml(r.contractor)}</b>
            <span style="padding:2px 6px;border-radius:6px;background:#eff6ff;color:#2563eb;font-size:10.5px;font-weight:800;">이미 등록됨</span>
            <span style="font-size:11px;color:#64748b;">${escapeHtml(formatPhone(curCust.phone))}</span>
          </div>`;
      } else if (r.candidates.length > 1) {
        const opts = r.candidates.map(c => `<option value="${escapeHtml(c.key)}" ${r.selectedContactKey === c.key ? 'selected' : ''}>${escapeHtml(c.name)} · ${escapeHtml(formatPhone(c.phone))}${c.ageGroup ? ' · ' + escapeHtml(c.ageGroup) : ''}</option>`).join('');
        matchCell = `
          <div style="display:flex;flex-direction:column;gap:4px;">
            <div style="display:flex;align-items:center;gap:5px;">
              <b style="color:#b45309;">${escapeHtml(r.contractor)}</b>
              <span style="padding:1px 6px;border-radius:5px;background:#fef3c7;color:#b45309;font-size:10.5px;font-weight:800;">동명이인 ${r.candidates.length}명</span>
            </div>
            <select onchange="onPolicyRowContactChange(${r.idx}, this.value)" style="padding:4px 6px;border-radius:7px;border:1.5px solid #f59e0b;background:#fffbeb;font-size:11.5px;font-weight:700;color:#0f172a;">
              <option value="">-- 정확한 고객 선택 --</option>
              ${opts}
            </select>
          </div>`;
      } else if (curCust) {
        matchCell = `
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <b style="color:#059669;">${escapeHtml(curCust.name)}</b>
            <span style="font-size:11.5px;color:#475569;font-weight:700;">${escapeHtml(formatPhone(curCust.phone))}</span>
            ${curCust.ageGroup ? `<span style="font-size:10.5px;color:#64748b;">(${escapeHtml(curCust.ageGroup)})</span>` : ''}
          </div>`;
      }

      const rowBg = r.checked ? '#f0fdf4' : (r.matchType === 'ambiguous' ? '#fffdf5' : '#ffffff');
      return `
        <tr style="border-top:1px solid #f1f5f9;background:${rowBg};">
          <td style="padding:9px 8px;text-align:center;">
            <input type="checkbox" ${r.checked ? 'checked' : ''} ${(!r.selectedContactKey || r.isDuplicate) ? 'disabled' : ''} onchange="togglePolicyImportRow(${r.idx}, this.checked)" />
          </td>
          <td style="padding:9px 8px;">${statusBadge}</td>
          <td style="padding:9px 8px;">${matchCell}</td>
          <td style="padding:9px 8px;font-weight:700;color:${r.insured !== r.contractor ? '#0284c7' : '#334155'};">${escapeHtml(r.insured)}</td>
          <td style="padding:9px 8px;">
            <div style="font-weight:800;color:#0f172a;">${escapeHtml(ins['보험사명'] || '-')} <span style="font-size:10.5px;font-weight:700;color:#64748b;">[${escapeHtml(ins['가입내역'] || ins['보험종류'])}]</span></div>
            <div style="font-size:11.5px;color:#475569;margin-top:1px;">${escapeHtml(ins['상품명'] || '-')}</div>
          </td>
          <td style="padding:9px 8px;font-size:11.5px;color:#475569;line-height:1.45;">
            <div>체결: <b style="color:#0f172a;">${escapeHtml(ins['체결일'] || '-')}</b></div>
            <div>만기: ${escapeHtml(ins['만기일'] || '-')} ${ins['납입기간'] ? '(' + escapeHtml(ins['납입기간']) + ')' : ''}</div>
          </td>
          <td style="padding:9px 8px;text-align:right;font-weight:900;color:#0284c7;">${escapeHtml(premTxt)}</td>
        </tr>`;
    }).join('');

    const chkAll = document.getElementById('polFileCheckAll');
    if (chkAll) {
      const selectable = rows.filter(r => r.selectedContactKey && !r.isDuplicate);
      chkAll.checked = selectable.length > 0 && selectable.every(r => r.checked);
    }
  }

  function renderCh2Table(groups) {
    const tbody = document.getElementById('polCh2Tbody');
    if (!tbody) return;
    const q = String(document.getElementById('polCh2Search')?.value || '').trim().toLowerCase();
    const filtered = groups.filter(g => !q || g.contractor.toLowerCase().includes(q));
    if (filtered.length === 0) {
      tbody.innerHTML = '<tr><td colspan="4" style="padding:28px;text-align:center;color:#94a3b8;font-weight:700;">미등록 고객이 없습니다.</td></tr>';
      return;
    }
    tbody.innerHTML = filtered.map(g => {
      const done = !!polImportState.ch2DoneNames[g.contractor];
      const phoneVal = polImportState.ch2Phones[g.contractor] || '';
      const validPh = normalizePhone(phoneVal).length >= 9;
      const encName = encodeURIComponent(g.contractor);
      const summaryLines = g.rows.slice(0, 3).map(r => {
        const ins = r.insObj;
        const pTxt = ins['보험료'] ? Number(ins['보험료']).toLocaleString() + '원' : '';
        const diffIns = r.insured !== r.contractor ? ` (피보험자: ${escapeHtml(r.insured)})` : '';
        return `<div style="font-size:11.5px;color:#334155;line-height:1.45;">• <b>${escapeHtml(ins['보험사명'])}</b> ${escapeHtml(ins['상품명'])}${diffIns} <span style="color:#64748b;">${escapeHtml(ins['체결일'] || '')} ${pTxt}</span></div>`;
      }).join('') + (g.rows.length > 3 ? `<div style="font-size:11px;color:#0284c7;font-weight:700;">외 ${g.rows.length - 3}건 더 있음</div>` : '');

      return `
        <tr style="border-top:1px solid #f1f5f9;background:${done ? '#f8fafc' : (validPh ? '#f0fdf4' : '#ffffff')};">
          <td style="padding:10px;">
            <div style="font-size:13.5px;font-weight:900;color:#0f172a;">${escapeHtml(g.contractor)}</div>
            <div style="font-size:11px;color:#64748b;font-weight:700;margin-top:2px;">계약 ${g.rows.length}건 · 월 ${g.totalPrem.toLocaleString()}원</div>
          </td>
          <td style="padding:10px;">${summaryLines}</td>
          <td style="padding:10px;">
            <input type="tel" data-ch2-phone="${escapeHtml(g.contractor)}" value="${escapeHtml(phoneVal)}" ${done ? 'disabled' : ''} placeholder="010-0000-0000 (모르면 패스)" oninput="onCh2PhoneInput('${encName}', this)" style="width:100%;padding:8px 10px;border-radius:9px;border:1.5px solid ${validPh ? '#10b981' : '#cbd5e1'};background:${done ? '#f1f5f9' : '#ffffff'};font-size:12.5px;font-weight:700;color:#0f172a;outline:none;" />
          </td>
          <td style="padding:10px;" data-ch2-status="${escapeHtml(g.contractor)}">${buildCh2StatusHtml(g)}</td>
        </tr>`;
    }).join('');
  }

  function dispatchBatchPoliciesSync(updatedCustomers) {
    try {
      const targetWin = (window.parent && window.parent !== window) ? window.parent : null;
      if (targetWin && Array.isArray(updatedCustomers) && updatedCustomers.length > 0) {
        targetWin.postMessage({ type: 'SYNC_POLICIES_BATCH', updatedCustomers }, '*');
      }
    } catch (e) { console.warn('SYNC_POLICIES_BATCH postMessage failed:', e); }
  }

  window.executeActivePolicyChapter = function () {
    if (polImportState.chapter === 1) window.executePolicyFileImport();
    else window.executeCh2NewCustomersImport();
  };

  window.executePolicyFileImport = function () {
    if (polImportState.saving) return;
    const selected = getCh1StatusRows().filter(r => r.checked && r.selectedContactKey);
    if (selected.length === 0) return;

    polImportState.saving = true;
    const btn = document.getElementById('btnExecutePolicyFileImport');
    const msg = document.getElementById('polFileFooterMsg');
    if (btn) { btn.disabled = true; btn.style.opacity = '0.5'; btn.textContent = '저장 중...'; }
    if (msg) msg.innerHTML = '<b style="color:#0284c7;">1챕터 계약 정보를 저장하고 구글 시트와 동기화하는 중입니다...</b>';

    try {
      const crmList = readCrmListSafe();
      const touchedRecords = new Map();
      let addedCount = 0;

      selected.forEach(row => {
        const c = (state.contacts || []).find(x => x.key === row.selectedContactKey);
        if (!c) return;
        const phC = normalizePhone(c.phone);
        let rec = crmList.find(r =>
          (c.uid && r.UID && String(r.UID) === String(c.uid)) ||
          (c._crmId && String(r['고객번호'] || r.ID || '') === String(c._crmId)) ||
          (phC && normalizePhone(r['폰번호'] || r['연락처'] || '') === phC)
        );
        if (!rec) {
          const nextNo = String(crmList.reduce((mx, r) => Math.max(mx, parseInt(r['고객번호'], 10) || 0), 0) + 1);
          rec = {
            '고객번호': nextNo,
            'UID': c.uid || (typeof generateContactUid === 'function' ? generateContactUid() : ('UID_' + Date.now() + '_' + Math.floor(Math.random() * 10000))),
            '고객명': c.name,
            '상태': '체결유지',
            '성별': c.gender || '',
            '폰번호': formatPhone(c.phone),
            '특이사항': c.memo || '',
            '보험가입리스트': []
          };
          if (!c.uid) c.uid = rec['UID'];
          c._crmId = nextNo;
          crmList.unshift(rec);
        } else {
          rec['상태'] = '체결유지';
          if (!rec['UID'] && c.uid) rec['UID'] = c.uid;
        }
        rec['보험가입리스트'] = Array.isArray(rec['보험가입리스트']) ? rec['보험가입리스트'] : [];
        const insCopy = Object.assign({}, row.insObj, {
          '고객번호': rec['고객번호'] || '',
          '고객명': rec['고객명'] || c.name,
          'UID': rec['UID'] ? `${rec['UID']}_${rec['UID']}` : ''
        });
        if (!rec['보험가입리스트'].some(ex => makePolicyDupKey(ex) === makePolicyDupKey(insCopy))) {
          rec['보험가입리스트'].unshift(insCopy);
          addedCount++;
          row.isDuplicate = true;
          row.matchType = 'duplicate';
          row.checked = false;
        }
        touchedRecords.set(rec['UID'] || rec['고객번호'] || c.key, rec);
      });

      saveCrmListSafe(crmList);
      dispatchBatchPoliciesSync(Array.from(touchedRecords.values()));
      if (typeof renderAll === 'function') renderAll();
      if (typeof window.renderExactPolicyCustomerList === 'function') window.renderExactPolicyCustomerList();
      polImportState.saving = false;
      renderPolicyFilePreview();
      if (msg) msg.innerHTML = `<b style="color:#059669;">1챕터 완료! ${touchedRecords.size}명 고객에 총 ${addedCount}건의 계약이 등록되었습니다.</b>`;
      if (typeof showToast === 'function') showToast(`1챕터 완료: ${touchedRecords.size}명 · ${addedCount}건 등록`);
    } catch (err) {
      console.error('executePolicyFileImport error:', err);
      polImportState.saving = false;
      alert('계약 등록 중 오류가 발생했습니다: ' + (err.message || err));
      updatePolicyImportFooter();
    }
  };

  window.executeCh2NewCustomersImport = function () {
    if (polImportState.saving) return;
    const ch2Pending = getCh2GroupedList().filter(g => !polImportState.ch2DoneNames[g.contractor]);
    const readyGroups = ch2Pending.filter(g => normalizePhone(polImportState.ch2Phones[g.contractor] || '').length >= 9);
    if (readyGroups.length === 0) return;

    polImportState.saving = true;
    const btn = document.getElementById('btnExecutePolicyFileImport');
    const msg = document.getElementById('polFileFooterMsg');
    if (btn) { btn.disabled = true; btn.style.opacity = '0.5'; btn.textContent = '등록 중...'; }
    if (msg) msg.innerHTML = '<b style="color:#059669;">2챕터 신규고객과 계약을 함께 저장하는 중입니다...</b>';

    try {
      const crmList = readCrmListSafe();
      const touchedRecords = new Map();
      let newCustCount = 0;
      let addedPolicies = 0;

      readyGroups.forEach(group => {
        const phoneFormatted = formatPhone(polImportState.ch2Phones[group.contractor]);
        let contact = findExistingContactByPhone(phoneFormatted);
        if (!contact) {
          const newUid = typeof generateContactUid === 'function'
            ? generateContactUid()
            : ('UID_' + Date.now() + '_' + Math.floor(Math.random() * 100000));
          contact = {
            key: 'u:' + newUid,
            uid: newUid,
            date: new Date().toLocaleString('ko-KR'),
            name: group.contractor,
            phone: phoneFormatted,
            source: '파일 계약등록',
            tags: '연락처',
            status: '관리중',
            gender: '',
            ageGroup: '',
            insights: [],
            memo: ''
          };
          state.contacts.unshift(contact);
          newCustCount++;
        }

        const phC = normalizePhone(contact.phone);
        let rec = crmList.find(r =>
          (contact.uid && r.UID && String(r.UID) === String(contact.uid)) ||
          (contact._crmId && String(r['고객번호'] || r.ID || '') === String(contact._crmId)) ||
          (phC && normalizePhone(r['폰번호'] || r['연락처'] || '') === phC)
        );
        if (!rec) {
          const nextNo = String(crmList.reduce((mx, r) => Math.max(mx, parseInt(r['고객번호'], 10) || 0), 0) + 1);
          rec = {
            '고객번호': nextNo,
            'UID': contact.uid || ('UID_' + Date.now() + '_' + Math.floor(Math.random() * 10000)),
            '고객명': contact.name,
            '상태': '체결유지',
            '성별': contact.gender || '',
            '폰번호': formatPhone(contact.phone),
            '특이사항': contact.memo || '',
            '보험가입리스트': []
          };
          if (!contact.uid) contact.uid = rec['UID'];
          contact._crmId = nextNo;
          crmList.unshift(rec);
        } else {
          rec['상태'] = '체결유지';
          if (!rec['UID'] && contact.uid) rec['UID'] = contact.uid;
        }

        rec['보험가입리스트'] = Array.isArray(rec['보험가입리스트']) ? rec['보험가입리스트'] : [];
        group.rows.forEach(row => {
          const insCopy = Object.assign({}, row.insObj, {
            '고객번호': rec['고객번호'] || '',
            '고객명': rec['고객명'] || contact.name,
            'UID': rec['UID'] ? `${rec['UID']}_${rec['UID']}` : ''
          });
          if (!rec['보험가입리스트'].some(ex => makePolicyDupKey(ex) === makePolicyDupKey(insCopy))) {
            rec['보험가입리스트'].unshift(insCopy);
            addedPolicies++;
          }
          row.selectedContactKey = contact.key;
          row.isDuplicate = true;
          row.matchType = 'duplicate';
          row.checked = false;
        });

        polImportState.ch2DoneNames[group.contractor] = true;
        touchedRecords.set(rec['UID'] || rec['고객번호'] || contact.key, rec);
      });

      if (typeof persistContacts === 'function') persistContacts(true);
      saveCrmListSafe(crmList);
      dispatchBatchPoliciesSync(Array.from(touchedRecords.values()));
      if (typeof renderAll === 'function') renderAll();
      if (typeof window.renderExactPolicyCustomerList === 'function') window.renderExactPolicyCustomerList();
      polImportState.saving = false;
      renderPolicyFilePreview();
      if (msg) msg.innerHTML = `<b style="color:#059669;">2챕터 완료! 신규고객 ${newCustCount}명 · 계약 ${addedPolicies}건이 등록되었습니다.</b>`;
      if (typeof showToast === 'function') showToast(`2챕터 완료: 신규고객 ${newCustCount}명 · 계약 ${addedPolicies}건 등록`);
    } catch (err) {
      console.error('executeCh2NewCustomersImport error:', err);
      polImportState.saving = false;
      alert('신규고객/계약 등록 중 오류가 발생했습니다: ' + (err.message || err));
      updatePolicyImportFooter();
    }
  };

  // --- Move Policy to Another Customer (동명이인 오매칭 사후 수정) ---
  const movePolicyState = { fromKey: '', insIdx: -1, targetKey: '' };

  window.openMovePolicyModal = function (fromKey, insIdx) {
    const c = (state.contacts || []).find(x => x.key === fromKey);
    if (!c) return;
    const crm = findCrmRecordForContact(c);
    const insList = (crm && Array.isArray(crm['보험가입리스트'])) ? crm['보험가입리스트'] : [];
    const ins = insList[insIdx];
    if (!ins) { alert('이동할 계약 정보를 찾을 수 없습니다.'); return; }

    movePolicyState.fromKey = fromKey;
    movePolicyState.insIdx = insIdx;
    movePolicyState.targetKey = '';

    const isCar = ins['보험종류'] === '자동차보험';
    const comp = isCar ? (ins['차_보험사명'] || ins['보험사명'] || '-') : (ins['보험사명'] || '-');
    const title = isCar ? ((ins['차종'] || '자동차보험') + (ins['차량번호'] ? ' (' + ins['차량번호'] + ')' : '')) : (ins['상품명'] || '장기보험');
    const premRaw = isCar ? (ins['차_보험료'] || ins['보험료']) : ins['보험료'];
    const premTxt = premRaw ? Number(String(premRaw).replace(/[^0-9]/g, '')).toLocaleString() + '원' : '-';

    const sumBox = document.getElementById('movePolicySummaryBox');
    if (sumBox) {
      sumBox.innerHTML = `
        <div style="font-weight:900;color:#0f172a;font-size:13.5px;margin-bottom:4px;">${escapeHtml(comp)} · ${escapeHtml(title)}</div>
        <div>현재 고객: <b style="color:#0284c7;">${escapeHtml(c.name)}</b> (${escapeHtml(formatPhone(c.phone))}) · 체결일: ${escapeHtml(ins['체결일'] || ins['책임개시일'] || '-')} · 보험료: ${escapeHtml(premTxt)}</div>
      `;
    }
    const searchInp = document.getElementById('movePolicyTargetSearch');
    if (searchInp) searchInp.value = c.name || '';
    const confirmBtn = document.getElementById('btnConfirmMovePolicy');
    if (confirmBtn) { confirmBtn.disabled = true; confirmBtn.style.opacity = '0.5'; }

    const m = document.getElementById('t2aMovePolicyModal');
    if (m) m.classList.add('open');
    window.renderMovePolicyTargetList();
  };

  window.closeMovePolicyModal = function () {
    const m = document.getElementById('t2aMovePolicyModal');
    if (m) m.classList.remove('open');
  };

  window.selectMovePolicyTarget = function (targetKey) {
    movePolicyState.targetKey = targetKey;
    const confirmBtn = document.getElementById('btnConfirmMovePolicy');
    if (confirmBtn) { confirmBtn.disabled = !targetKey; confirmBtn.style.opacity = targetKey ? '1' : '0.5'; }
    window.renderMovePolicyTargetList();
  };

  window.renderMovePolicyTargetList = function () {
    const box = document.getElementById('movePolicyTargetList');
    if (!box) return;
    const q = String(document.getElementById('movePolicyTargetSearch')?.value || '').trim().toLowerCase();
    const list = (state.contacts || []).filter(c => {
      if (c.key === movePolicyState.fromKey) return false;
      if (!q) return true;
      return String(c.name || '').toLowerCase().includes(q) || String(c.phone || '').replace(/[^0-9]/g, '').includes(q.replace(/[^0-9]/g, '') || q);
    }).slice(0, 40);

    if (list.length === 0) {
      box.innerHTML = '<div style="padding:20px;text-align:center;color:#94a3b8;font-size:12.5px;font-weight:700;">검색된 다른 고객이 없습니다.</div>';
      return;
    }

    box.innerHTML = list.map(c => {
      const crm = findCrmRecordForContact(c);
      const cnt = (crm && Array.isArray(crm['보험가입리스트'])) ? crm['보험가입리스트'].length : 0;
      const selected = movePolicyState.targetKey === c.key;
      const safeK = escapeHtml(c.key).replace(/'/g, "\\'");
      return `
        <button type="button" data-move-target="${escapeHtml(c.key)}" onclick="selectMovePolicyTarget('${safeK}')" style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:10px;border:1.5px solid ${selected ? '#0284c7' : '#e2e8f0'};background:${selected ? '#f0f9ff' : '#ffffff'};cursor:pointer;text-align:left;">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <b style="font-size:13.5px;color:#0f172a;">${escapeHtml(c.name)}</b>
            <span style="font-size:12px;color:#475569;font-weight:700;">${escapeHtml(formatPhone(c.phone))}</span>
            ${c.ageGroup ? `<span style="font-size:11px;color:#64748b;">${escapeHtml(c.ageGroup)}</span>` : ''}
          </div>
          <span style="font-size:11px;font-weight:800;color:${selected ? '#0284c7' : '#64748b'};">${selected ? '✓ 선택됨' : (cnt > 0 ? `계약 ${cnt}건` : '미계약')}</span>
        </button>`;
    }).join('');
  };

  window.confirmMovePolicy = function () {
    const { fromKey, insIdx, targetKey } = movePolicyState;
    if (!fromKey || !targetKey || insIdx < 0) return;
    const fromC = (state.contacts || []).find(x => x.key === fromKey);
    const toC = (state.contacts || []).find(x => x.key === targetKey);
    if (!fromC || !toC) return;

    const crmList = readCrmListSafe();
    const phFrom = normalizePhone(fromC.phone);
    const fromRec = crmList.find(r =>
      (fromC.uid && r.UID && String(r.UID) === String(fromC.uid)) ||
      (fromC._crmId && String(r['고객번호'] || r.ID || '') === String(fromC._crmId)) ||
      (phFrom && normalizePhone(r['폰번호'] || r['연락처'] || '') === phFrom)
    );
    if (!fromRec || !Array.isArray(fromRec['보험가입리스트']) || !fromRec['보험가입리스트'][insIdx]) {
      alert('이동할 계약을 찾을 수 없습니다.');
      return;
    }

    const [movedIns] = fromRec['보험가입리스트'].splice(insIdx, 1);
    if (fromRec['보험가입리스트'].length === 0 && fromRec['상태'] === '체결유지') {
      fromRec['상태'] = '기본가망';
    }

    const phTo = normalizePhone(toC.phone);
    let toRec = crmList.find(r =>
      (toC.uid && r.UID && String(r.UID) === String(toC.uid)) ||
      (toC._crmId && String(r['고객번호'] || r.ID || '') === String(toC._crmId)) ||
      (phTo && normalizePhone(r['폰번호'] || r['연락처'] || '') === phTo)
    );
    if (!toRec) {
      const nextNo = String(crmList.reduce((mx, r) => Math.max(mx, parseInt(r['고객번호'], 10) || 0), 0) + 1);
      toRec = {
        '고객번호': nextNo,
        'UID': toC.uid || ('UID_' + Date.now() + '_' + Math.floor(Math.random() * 10000)),
        '고객명': toC.name,
        '상태': '체결유지',
        '성별': toC.gender || '',
        '폰번호': formatPhone(toC.phone),
        '특이사항': toC.memo || '',
        '보험가입리스트': []
      };
      if (!toC.uid) toC.uid = toRec['UID'];
      toC._crmId = nextNo;
      crmList.unshift(toRec);
    } else {
      toRec['상태'] = '체결유지';
      if (!toRec['UID'] && toC.uid) toRec['UID'] = toC.uid;
    }

    if (!movedIns['계약자'] || movedIns['계약자'] === fromC.name) movedIns['계약자'] = toC.name;
    if (!movedIns['피보험자'] || movedIns['피보험자'] === fromC.name) movedIns['피보험자'] = toC.name;
    movedIns['고객번호'] = toRec['고객번호'] || '';
    movedIns['고객명'] = toRec['고객명'] || toC.name;
    movedIns['UID'] = toRec['UID'] ? `${toRec['UID']}_${toRec['UID']}` : '';

    toRec['보험가입리스트'] = Array.isArray(toRec['보험가입리스트']) ? toRec['보험가입리스트'] : [];
    toRec['보험가입리스트'].unshift(movedIns);

    saveCrmListSafe(crmList);
    dispatchBatchPoliciesSync([fromRec, toRec]);
    window.closeMovePolicyModal();
    if (typeof renderAll === 'function') renderAll();
    if (typeof window.openT2AProfileView === 'function') window.openT2AProfileView(fromKey);
    if (typeof showToast === 'function') showToast(`계약이 '${toC.name}' 님으로 이동되었습니다.`);
  };


  // =========================================================================
  // DEDICATED TAB: 상품인사이트 분류 (아이콘 타일 4개 -> 클릭 시 바로클릭 지정)
  // =========================================================================
  const PROD_HUB_CATS = [
    {
      id: 'health', label: '보장성', color: '#0284c7',
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg>`,
      groups: [
        { title: '핵심보장', items: ['종합플랜','3대 진단비','3대 치료&생활비','수술비','간병&입원'] },
        { title: '성별·연령', items: ['여성특화','여성암','자궁·난소 로봇수술','산후조리/출산','남성특화','전립선암','부모님/효도간병','어린이/자녀(입원·상해)'] },
        { title: '건강·병력', items: ['건강체/할인(무사고)','유병자/간편','초간편','암기왕력/재발'] },
        { title: '치료·특징', items: ['비급여/최신치료','중입자 치료','표적항암/리간드','가성비(1~2만원대)','체증/리필형'] }
      ],
      items: ['종합플랜','3대 진단비','3대 치료&생활비','수술비','간병&입원','여성특화','여성암','자궁·난소 로봇수술','산후조리/출산','남성특화','전립선암','건강체/할인(무사고)','유병자/간편','초간편','암기왕력/재발','비급여/최신치료','중입자 치료','표적항암/리간드','가성비(1~2만원대)','체증/리필형','부모님/효도간병','어린이/자녀(입원·상해)']
    },
    {
      id: 'life', label: '손보전략', color: '#059669',
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M14 16H9m10 0h3v-3.15a1 1 0 0 0-.84-.99L16 11l-2.7-3.6a1 1 0 0 0-.8-.4H5.24a2 2 0 0 0-1.8 1.1l-.8 1.63A6 6 0 0 0 2 12.42V16h2"/><circle cx="6.5" cy="16.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/></svg>`,
      groups: [
        { title: '운전·이동', items: ['운전자(일반)','화물/트럭 운전자','영업용/택시 운전자','고연령 운전자','바이크(이륜차)'] },
        { title: '화재·재물', items: ['주택화재(누수·급배수)','재물보험(일반)','식당/카페(화재·배상)','상가/매장','공장/창고'] },
        { title: '생활·특화', items: ['펫보험','골프','태아보험'] }
      ],
      items: ['운전자(일반)','화물/트럭 운전자','영업용/택시 운전자','고연령 운전자','바이크(이륜차)','주택화재(누수·급배수)','재물보험(일반)','식당/카페(화재·배상)','상가/매장','공장/창고','펫보험','골프','태아보험']
    },
    {
      id: 'asset', label: '생보전략', color: '#7c3aed',
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v10"/><path d="M15 9.5c0-1.1-1.3-2-3-2s-3 .9-3 2 1.3 2 3 2 3 .9 3 2-1.3 2-3 2-3-.9-3-2"/></svg>`,
      groups: [
        { title: '종신', items: ['종신','단기납/고환급(5·7·10년)','달러종신','상속세/현금마련','살아서쓰는 종신(선지급)','메디컬 종신','리턴/페이백 종신'] },
        { title: '연금', items: ['연금(노후)','달러연금','자녀연금(금수저)','일시납(연금·종신)'] },
        { title: '정기', items: ['정기','법인/경영인정기'] }
      ],
      items: ['종신','단기납/고환급(5·7·10년)','달러종신','달러연금','상속세/현금마련','살아서쓰는 종신(선지급)','메디컬 종신','리턴/페이백 종신','연금(노후)','자녀연금(금수저)','일시납(연금·종신)','정기','법인/경영인정기']
    },
    {
      id: 'etc', label: '보장성기타', color: '#d97706',
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M17.5 14v7M14 17.5h7"/></svg>`,
      groups: [
        { title: '치매·요양', items: ['치매장기요양','레켐비(표적치매약물)','재가급여/복합재가','간병연금'] },
        { title: '상해·관절', items: ['상해(부위별·재해통합)','후유장해(상해·질병)','어무디(어깨·무릎·디스크)'] },
        { title: '질환·기타', items: ['치아(일반·초간편)','유아/어린이 치아','실손','고당대통(고혈압·당뇨·대상포진·통풍)','정신건강(정신과질환)','내시경/용종 수술','기타'] }
      ],
      items: ['치매장기요양','레켐비(표적치매약물)','재가급여/복합재가','간병연금','상해(부위별·재해통합)','후유장해(상해·질병)','치아(일반·초간편)','유아/어린이 치아','실손','어무디(어깨·무릎·디스크)','고당대통(고혈압·당뇨·대상포진·통풍)','정신건강(정신과질환)','내시경/용종 수술','기타']
    }
  ];
  const prodDraftMap = new Map(); // key -> Set<tag>
  t2aState.prodView = t2aState.prodView || 'tiles'; // 'tiles' | 'assign'
  t2aState.prodCat = t2aState.prodCat || 'health';
  if (typeof t2aState.prodOnlyUnset !== 'boolean') t2aState.prodOnlyUnset = true;
  t2aState.prodPage = t2aState.prodPage || 0;
  t2aState.prodLimit = t2aState.prodLimit || 60;
  t2aState.prodSearch = t2aState.prodSearch || '';

  window.t2aProdOpenCat = function (catId) {
    t2aState.prodCat = catId;
    t2aState.prodView = 'assign';
    t2aState.prodPage = 0;
    t2aState.prodLimit = 60;
    renderT2AProductHub();
  };

  window.t2aProdBackToTiles = function () {
    t2aState.prodView = 'tiles';
    renderT2AProductHub();
  };

  window.t2aProdSetCat = function (catId) {
    t2aState.prodCat = catId;
    t2aState.prodPage = 0;
    t2aState.prodLimit = 60;
    renderT2AProductHub();
  };

  window.t2aProdSetOnlyUnset = function (flag) {
    t2aState.prodOnlyUnset = Boolean(flag);
    t2aState.prodPage = 0;
    t2aState.prodLimit = 60;
    prodDraftMap.clear();
    renderT2AProductHub();
  };

  window.t2aProdSetPage = function (p) {
    t2aState.prodPage = Math.max(0, p);
    renderT2AProductHub();
  };

  window.t2aProdSetSearch = function (val) {
    t2aState.prodSearch = String(val || '');
    t2aState.prodPage = 0;
    renderT2AProductHub(true);
  };

  window.t2aProdClearDrafts = function () {
    prodDraftMap.clear();
    renderT2AProductHub();
  };

  window.t2aProdToggleTag = function (key, tag) {
    const c = (state.contacts || []).find(x => x.key === key);
    if (!c) return;
    if (t2aState.prodOnlyUnset) {
      const cur = prodDraftMap.get(key) instanceof Set ? new Set(prodDraftMap.get(key)) : new Set();
      if (cur.has(tag)) cur.delete(tag);
      else cur.add(tag);
      if (cur.size === 0) prodDraftMap.delete(key);
      else prodDraftMap.set(key, cur);
      renderT2AProductHub();
      return;
    }
    toggleTagInContact(c, tag);
    window._t2aViewDirty = true;
    if (typeof markContactTouchEdited === 'function') markContactTouchEdited(c);
    syncInsightMetaFromContacts();
    renderT2AProductHub();
    persistT2AContacts();
    scheduleBackgroundRenderAll(false);
  };

  window.t2aProdCommitDrafts = function () {
    if (prodDraftMap.size === 0) {
      if (typeof showToast === 'function') showToast('먼저 등록할 고객의 상품인사이트를 선택해 주세요.');
      return;
    }
    let cnt = 0;
    prodDraftMap.forEach((tagSet, key) => {
      const c = (state.contacts || []).find(x => x.key === key);
      if (!c || !(tagSet instanceof Set) || tagSet.size === 0) return;
      c.insights = Array.isArray(c.insights) ? c.insights : [];
      tagSet.forEach(t => { if (!c.insights.includes(t)) c.insights.push(t); });
      if (typeof markContactTouchEdited === 'function') markContactTouchEdited(c);
      cnt++;
    });
    prodDraftMap.clear();
    window._t2aViewDirty = true;
    syncInsightMetaFromContacts();
    if (typeof persistContacts === 'function') persistContacts(true);
    else persistT2AContacts();
    scheduleBackgroundRenderAll(false);
    if (typeof showToast === 'function') showToast(`${cnt}명의 상품인사이트가 등록·저장되었습니다.`);
    renderT2AProductHub();
    window.syncT2AStudioUI();
  };

  window.renderT2AProductHub = function (listOnly) {
    const host = document.getElementById('t2aProductHub');
    if (!host) return;
    const contacts = (typeof state !== 'undefined' && Array.isArray(state.contacts)) ? state.contacts : [];
    const isUnset = Boolean(t2aState.prodOnlyUnset);
    const allUnsetCnt = contacts.filter(c => !(c.insights || []).some(t => TOUCH_INSIGHT_SET.has(t))).length;

    // 1) 초기 아이콘 타일 선택 화면 (터치인사이트 분류와 동일한 타일 UX)
    if ((t2aState.prodView || 'tiles') === 'tiles') {
      const tilesHtml = PROD_HUB_CATS.map(g => {
        const filledCnt = contacts.filter(c => (c.insights || []).some(t => g.items.includes(t))).length;
        const unsetCnt = Math.max(0, contacts.length - filledCnt);
        const badgeText = isUnset ? (unsetCnt > 0 ? `미분류 ${unsetCnt}` : '완료 ✓') : `지정 ${filledCnt}명`;
        const badgeCls = isUnset ? (unsetCnt > 0 ? 'amber' : 'mint') : 'sky';
        return `
          <button type="button" class="t2a-sq-tile" style="min-height:142px; justify-content:center;" onclick="t2aProdOpenCat('${g.id}')">
            <span class="t2a-sq-badge ${badgeCls}">${badgeText}</span>
            <div class="t2a-sq-ico" style="color:${g.color};">${g.icon}</div>
            <div class="t2a-sq-t" style="font-size:15.5px;">${g.label}</div>
            <div class="t2a-sq-s" style="color:#64748b; font-weight:700;">세부 ${g.items.length}개 항목 →</div>
          </button>`;
      }).join('');

      host.innerHTML = `
        <div class="t2a-ph-card">
          <div class="t2a-ph-head">
            <div>
              <div class="t2a-ph-title">상품인사이트 분류 <span class="t2a-q-chbadge">상품 전략 62종 1:1 연동</span></div>
              <div class="t2a-ph-sub">분류할 상품 대분류 아이콘을 선택하면 고객별로 바로 클릭해 지정할 수 있습니다</div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="t2a-ab-cat ${isUnset ? 'on' : ''}" onclick="t2aProdSetOnlyUnset(true)">미분류 고객만 (${allUnsetCnt}명)</button>
              <button type="button" class="t2a-ab-cat ${!isUnset ? 'on' : ''}" onclick="t2aProdSetOnlyUnset(false)">전체 고객 (${contacts.length}명)</button>
            </div>
          </div>
          <div class="t2a-ph-tile-grid">${tilesHtml}</div>
        </div>`;
      return;
    }

    // 2) 대분류 진입 후 고객별 바로클릭 지정 화면
    const activeCat = PROD_HUB_CATS.find(g => g.id === t2aState.prodCat) || PROD_HUB_CATS[0];
    const q = (t2aState.prodSearch || '').trim().toLowerCase();
    const filtered = contacts.filter(c => {
      if (q && ![c.name, c.phone, c.memo].join(' ').toLowerCase().includes(q)) return false;
      if (isUnset) {
        return !(c.insights || []).some(t => TOUCH_INSIGHT_SET.has(t));
      }
      return true;
    });

    let shown = [];
    let footHtml = '';
    if (isUnset) {
      const pageSize = 10;
      const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
      if (t2aState.prodPage >= totalPages) t2aState.prodPage = totalPages - 1;
      const curPage = Math.max(0, t2aState.prodPage);
      shown = filtered.slice(curPage * pageSize, curPage * pageSize + pageSize);
      const draftCnt = prodDraftMap.size;
      footHtml = `
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <button type="button" class="t2a-ab-clear" style="padding:6px 11px;font-size:12px;font-weight:800;${curPage <= 0 ? 'opacity:0.4;pointer-events:none;' : ''}" onclick="t2aProdSetPage(${curPage - 1})">‹ 이전 10명</button>
          <span style="font-size:12px;font-weight:800;color:#475569;padding:0 4px;">${curPage + 1} / ${totalPages} 페이지 (미분류 ${filtered.length}명)</span>
          <button type="button" class="t2a-ab-clear" style="padding:6px 11px;font-size:12px;font-weight:800;${curPage >= totalPages - 1 ? 'opacity:0.4;pointer-events:none;' : ''}" onclick="t2aProdSetPage(${curPage + 1})">다음 10명 ›</button>
        </div>
        <div style="display:flex;align-items:center;gap:8px;margin-left:auto;">
          ${draftCnt > 0 ? `<button type="button" class="t2a-ab-clear" style="padding:8px 12px;font-size:12px;font-weight:800;" onclick="t2aProdClearDrafts()">선택 초기화</button>` : ''}
          <button type="button" class="t2a-cta-btn" id="t2aProdCommitBtn" style="width:auto;padding:9px 22px;font-size:13px;${draftCnt === 0 ? 'opacity:0.5;' : ''}" onclick="t2aProdCommitDrafts()">${draftCnt > 0 ? `등록 (${draftCnt}명)` : '등록'}</button>
        </div>`;
    } else {
      const lim = q ? 100 : (t2aState.prodLimit || 60);
      shown = filtered.slice(0, lim);
      footHtml = filtered.length > lim
        ? `<button type="button" class="t2a-ab-clear" style="padding:8px 18px;font-size:12.5px;font-weight:800;margin:0 auto;" onclick="t2aState.prodLimit=(t2aState.prodLimit||60)+60;renderT2AProductHub();">+ 60명 더 보기 (현재 ${shown.length} / ${filtered.length}명)</button>`
        : `<span style="font-size:12px;font-weight:700;color:#64748b;">전체 보기 모드에서는 버튼 클릭 시 즉시 저장됩니다 (총 ${filtered.length}명)</span>`;
    }

    const catTabsHtml = PROD_HUB_CATS.map(g => {
      const on = g.id === activeCat.id;
      return `<button type="button" class="t2a-ph-cat ${on ? 'on' : ''}" onclick="t2aProdSetCat('${g.id}')">${g.label} <b>${g.items.length}</b></button>`;
    }).join('');

    const rowsHtml = shown.length === 0
      ? `<div style="text-align:center;padding:42px 16px;color:#64748b;font-size:13.5px;font-weight:800;">${isUnset ? '상품인사이트 미분류 고객이 모두 정리되었습니다! (상단 <b>전체 고객</b>에서 수정할 수 있습니다)' : '검색 결과가 없습니다.'}</div>`
      : shown.map(c => {
          const k = c.key.replace(/'/g, "\\'");
          const insSet = new Set(c.insights || []);
          const draftSet = isUnset && prodDraftMap.get(c.key) instanceof Set ? prodDraftMap.get(c.key) : null;
          const hasDraft = Boolean(draftSet && draftSet.size > 0);
          const effSet = isUnset ? (draftSet || new Set()) : insSet;
          const otherProdTags = (isUnset ? Array.from(effSet) : (c.insights || [])).filter(t => TOUCH_INSIGHT_SET.has(t) && !activeCat.items.includes(t));
          const subTxt = [c.gender || '', c.ageGroup || ''].filter(Boolean).join(' · ') || '기본정보 미지정';
          const grpRowsHtml = (activeCat.groups || [{ title: activeCat.label, items: activeCat.items }]).map((grp, gIdx) => {
            const gPills = grp.items.map(t => {
              const on = effSet.has(t);
              return `<button type="button" class="t2a-q-pill ${on ? 'on-sky' : ''}" onclick="t2aProdToggleTag('${k}','${t.replace(/'/g, "\\'")}')">${escapeHtml(t)}</button>`;
            }).join('');
            return `<div style="display:grid;grid-template-columns:72px 1fr;gap:8px;align-items:start;${gIdx > 0 ? 'padding-top:6px;border-top:1px dashed #e2e8f0;' : ''}">
              <span style="font-size:11px;font-weight:850;color:#64748b;background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:3px 6px;text-align:center;line-height:1.3;margin-top:1px;white-space:nowrap;">${escapeHtml(grp.title)}</span>
              <div style="display:flex;flex-wrap:wrap;gap:5px;">${gPills}</div>
            </div>`;
          }).join('');
          return `<div class="t2a-ph-row ${hasDraft ? 'has-draft' : ''}" style="align-items:start;">
            <div style="min-width:0;padding-top:2px;">
              <div style="font-size:13.5px;font-weight:900;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(c.name)}<span style="font-size:11.5px;font-weight:700;color:#64748b;margin-left:5px;">${escapeHtml(c.phone)}</span></div>
              <div style="font-size:11px;color:#94a3b8;font-weight:700;margin-top:2px;">${escapeHtml(subTxt)}</div>
              ${otherProdTags.length ? `<div class="t2a-ph-other">${otherProdTags.slice(0, 4).map(t => `<span class="t2a-ph-otag">${escapeHtml(t)}</span>`).join('')}</div>` : ''}
            </div>
            <div style="display:flex;flex-direction:column;gap:6px;min-width:0;">${grpRowsHtml}</div>
          </div>`;
        }).join('');

    const listInnerHtml = `
      <div class="t2a-ph-colhead">
        <div class="t2a-q-chcell cust">고객${isUnset ? ' (10명씩)' : ''}</div>
        <div class="t2a-q-chcell"><span>${activeCat.label} 상품인사이트</span><span class="t2a-q-chbadge">${activeCat.items.length}개</span></div>
      </div>
      ${rowsHtml}`;
    if (listOnly) {
      const listEl = document.getElementById('t2aProdListWrap');
      const footEl = document.getElementById('t2aProdFootWrap');
      if (listEl && footEl) {
        listEl.innerHTML = listInnerHtml;
        footEl.innerHTML = footHtml;
        return;
      }
    }
    host.innerHTML = `
      <div class="t2a-ph-card">
        <div class="t2a-ph-head">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <button type="button" class="t2a-ctrl-back" onclick="t2aProdBackToTiles()">← 대분류 선택</button>
            <div>
              <div class="t2a-ph-title">${activeCat.label} 상품인사이트 분류</div>
              <div class="t2a-ph-sub">각 고객 줄에서 제안할 상품을 바로 클릭하세요 (복수 선택 가능)</div>
            </div>
          </div>
          <div class="t2a-ph-cats">${catTabsHtml}</div>
        </div>
        <div class="t2a-ph-toolbar">
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="t2a-ab-cat ${isUnset ? 'on' : ''}" onclick="t2aProdSetOnlyUnset(true)">미분류만 보기 (${allUnsetCnt}명)</button>
            <button type="button" class="t2a-ab-cat ${!isUnset ? 'on' : ''}" onclick="t2aProdSetOnlyUnset(false)">전체 고객 (${contacts.length}명)</button>
          </div>
          <input type="text" id="t2aProdSearchInp" class="inp" style="max-width:250px;font-size:12.5px;padding:6px 11px;" value="${escapeHtml(t2aState.prodSearch || '')}" placeholder="이름 · 번호 검색..." oninput="t2aProdSetSearch(this.value)" />
        </div>
        <div class="t2a-ph-list" id="t2aProdListWrap">${listInnerHtml}</div>
        <div class="t2a-ph-foot" id="t2aProdFootWrap">${footHtml}</div>
      </div>
    `;
  };
})();
