/* ===== T2-A SOFT PASTEL MODE SWITCHER + CLASSIFICATION CONTROL STUDIO ===== */
(function () {
  const TAXONOMY_8 = [
    {
      id: 'cat1', num: 1, name: '관계 · 성향', short: '관계·성향', icon: '🤝', color: '#0284c7',
      groups: [
        { title: '친밀도', tags: ['핵심지인(VIP)', '가끔연락', '오랜연락없음', '얼굴만아는사이'] },
        { title: '인연', tags: ['동창(초/중/고/대)', '전·현직장', '모임/동호회', '이웃/학부모', '거래처'] },
        { title: '소통성향', tags: ['카톡선호', '전화선호', '만남선호', '읽씹/소극적'] },
        { title: '영향력', tags: ['마당발(인맥넓음)', '모임총무/회장', '결정은배우자가', '부모님과상의'] }
      ]
    },
    {
      id: 'cat2', num: 2, name: '가족 · 라이프', short: '가족·라이프', icon: '👨‍👩‍👧', color: '#ec4899',
      groups: [
        { title: '결혼', tags: ['미혼', '결혼예정', '신혼', '기혼', '돌싱'] },
        { title: '소득', tags: ['맞벌이', '외벌이', '주부', '취준/휴직'] },
        { title: '자녀', tags: ['무자녀', '임신/출산예정', '영유아', '초등', '중·고등', '성인/취업'] },
        { title: '부모님', tags: ['건강하심', '편찮으심/간병이슈', '부모님부양중', '함께거주'] },
        { title: '반려동물', tags: ['강아지', '고양이', '기타반려동물'] }
      ]
    },
    {
      id: 'cat3', num: 3, name: '주거 · 자산관심', short: '주거·자산', icon: '🏠', color: '#d97706',
      groups: [
        { title: '거주형태', tags: ['자가', '전세', '월세', '부모님집'] },
        { title: '주택종류', tags: ['아파트', '빌라/다세대', '단독주택', '오피스텔'] },
        { title: '최근이슈', tags: ['이사예정', '신규입주', '내집마련', '대출있음'] },
        { title: '재테크·노후', tags: ['저축/예적금관심', '연금/노후관심', '주식/부동산관심', '절세/비과세관심', '목돈마련중'] }
      ]
    },
    {
      id: 'cat4', num: 4, name: '직업 · 사업 (상세)', short: '직업·사업', icon: '💼', color: '#7c3aed',
      groups: [
        { title: '근무형태', tags: ['직장인(사무)', '공무원/교사', '프리랜서', '아르바이트', '자영업', '법인대표'] },
        { title: '요식·매장', tags: ['식당/고기집', '카페/베이커리', '술집/포차', '배달전문', '미용실/네일/피부', '편의점/소매점'] },
        { title: '서비스·전문', tags: ['학원/과외', '헬스/필라테스', '병원/약국', '세무/법무', '부동산', '차량정비/세차'] },
        { title: '현장·이동', tags: ['인테리어/설비', '건설/현장직', '화물/택시/버스', '배달/라이더', '영업직(외근)'] }
      ]
    },
    {
      id: 'cat5', num: 5, name: '운전 · 이동', short: '운전·이동', icon: '🚗', color: '#0ea5e9',
      groups: [
        { title: '운전여부', tags: ['자가용운전', '영업용운전', '초보운전', '장롱면허/비운전'] },
        { title: '이륜차', tags: ['오토바이(출퇴근/배달)', '전동킥보드/자전거'] },
        { title: '해외', tags: ['해외여행자주', '해외출장잦음', '해외거주/유학'] }
      ]
    },
    {
      id: 'cat6', num: 6, name: '취미 · 일상습관', short: '취미·습관', icon: '⛳', color: '#059669',
      groups: [
        { title: '운동/레저', tags: ['골프', '등산', '캠핑', '낚시', '스키/보드', '테니스/배드민턴', '러닝/헬스', '수영'] },
        { title: '음주/흡연', tags: ['애주가(자주)', '가끔음주', '비음주', '흡연', '비흡연'] },
        { title: '관심사', tags: ['맛집/카페', '여행', '육아/교육', '패션/뷰티', '건강관리/영양제'] }
      ]
    },
    {
      id: 'cat7', num: 7, name: '건강 · 가족력', short: '건강·가족력', icon: '🩺', color: '#e11d48',
      groups: [
        { title: '가족력', tags: ['암가족력', '심장/뇌혈관가족력', '고혈압/당뇨가족력', '치매가족력'] },
        { title: '알고있는 건강이슈', tags: ['혈압/당뇨약복용', '갑상선', '디스크/관절', '수술이력있음', '병원자주감', '건강함/운동맨'] },
        { title: '치아', tags: ['치과자주감/치주질환', '임플란트고민/예정', '치아건강'] }
      ]
    },
    {
      id: 'cat8', num: 8, name: '보험 상태 (단순)', short: '보험 상태', icon: '🛡️', color: '#4f46e5',
      groups: [
        { title: '가입여부', tags: ['보험있음', '보험없음', '모름(확인필요)'] },
        { title: '실손여부', tags: ['실손있음', '실손없음', '모름'] },
        { title: '관리상태', tags: ['담당설계사있음', '관리못받음(방치)', '가족이들어줌', '다이렉트/홈쇼핑'] },
        { title: '보험태도', tags: ['관심많음', '무관심/귀찮음', '거부감있음(보험싫어함)'] }
      ]
    }
  ];

  // Reverse lookup: tag -> { cat, group }
  const TAG_LOOKUP = new Map();
  TAXONOMY_8.forEach(cat => {
    cat.groups.forEach(g => {
      g.tags.forEach(t => TAG_LOOKUP.set(t, { cat, group: g.title }));
    });
  });

  // 고객 유형 (배경 · 조건 · 관계 — 4개 서브탭 · 총 15개)
  const CUSTOMER_TYPE_TABS = [
    { id: 'family', label: '가족 · 가구' },
    { id: 'job', label: '직업 · 사업' },
    { id: 'asset', label: '자산 · 보험' },
    { id: 'relation', label: '인맥 · 관계' }
  ];
  const SMART_TRAIT_BUTTONS = [
    // 가족 · 가구 (4)
    { id: 'life_newlywed', tab: 'family', ico: '💍', title: '결혼예정 · 신혼', sub: '결혼 준비 · 신혼부부', tags: ['결혼예정', '신혼'] },
    { id: 'child', tab: 'family', ico: '🍼', title: '출산 · 자녀', sub: '임신 · 영유아 · 학령기', tags: ['임신/출산예정', '영유아', '초등', '중·고등'] },
    { id: 'life_income', tab: 'family', ico: '💼', title: '맞벌이 · 외벌이', sub: '가구 소득 형태', tags: ['맞벌이', '외벌이'] },
    { id: 'care', tab: 'family', ico: '🩺', title: '부모님 간병', sub: '간병이슈 · 부양중', tags: ['편찮으심/간병이슈', '부모님부양중'] },
    // 직업 · 사업 (5)
    { id: 'life_office', tab: 'job', ico: '🏢', title: '직장인 · 공무원', sub: '사무직 · 공무원 · 교사', tags: ['직장인(사무)', '공무원/교사'] },
    { id: 'life_pro', tab: 'job', ico: '🧑‍💻', title: '프리랜서 · 전문직', sub: '전문 · 서비스 · 프리', tags: ['프리랜서', '학원/과외', '헬스/필라테스', '병원/약국', '세무/법무', '부동산'] },
    { id: 'life_field', tab: 'job', ico: '🛠️', title: '현장 · 외근직', sub: '건설 · 설비 · 운송 · 외근', tags: ['인테리어/설비', '건설/현장직', '화물/택시/버스', '배달/라이더', '영업직(외근)'] },
    { id: 'sole', tab: 'job', ico: '🏪', title: '자영업', sub: '매장 · 요식 · 개인사업', tags: ['자영업', '식당/고기집', '카페/베이커리', '술집/포차', '배달전문', '미용실/네일/피부', '편의점/소매점'] },
    { id: 'corp', tab: 'job', ico: '🏢', title: '법인대표', sub: '법인 사업자', tags: ['법인대표'] },
    // 자산 · 보험 (4)
    { id: 'move', tab: 'asset', ico: '🏠', title: '이사 · 내집마련', sub: '이사예정 · 신규입주', tags: ['이사예정', '신규입주', '내집마련'] },
    { id: 'life_home', tab: 'asset', ico: '🏡', title: '자가 · 대출 보유', sub: '자가 거주 · 대출 있음', tags: ['자가', '대출있음'] },
    { id: 'asset', tab: 'asset', ico: '💰', title: '연금 · 절세 관심', sub: '노후 · 비과세', tags: ['연금/노후관심', '절세/비과세관심'] },
    { id: 'neglect', tab: 'asset', ico: '📋', title: '점검 · 방치 고객', sub: '관리방치 · 미확인 · 다이렉트', tags: ['관리못받음(방치)', '보험없음', '모름(확인필요)', '실손없음', '다이렉트/홈쇼핑'] },
    // 인맥 · 관계 (2)
    { id: 'vip', tab: 'relation', ico: '👑', title: 'VIP · 마당발', sub: '핵심지인 · 모임총무', tags: ['핵심지인(VIP)', '마당발(인맥넓음)', '모임총무/회장'] },
    { id: 'life_bond', tab: 'relation', ico: '🤝', title: '동창 · 직장 · 모임', sub: '인연별 모아보기', tags: ['동창(초/중/고/대)', '전·현직장', '모임/동호회', '이웃/학부모', '거래처'] }
  ];

  // 생활 유형 (일상 · 취미 · 건강습관 — 3개 서브탭 · 총 9개)
  const LIFE_TYPE_TABS = [
    { id: 'drive', label: '운전 · 반려' },
    { id: 'hobby', label: '취미 · 일상' },
    { id: 'health', label: '건강 · 습관' }
  ];
  const LIFE_TRAIT_BUTTONS = [
    // 운전 · 반려 (3)
    { id: 'driver', tab: 'drive', ico: '🚗', title: '운전 고객', sub: '자가용 · 영업용 · 초보', tags: ['자가용운전', '영업용운전', '초보운전'] },
    { id: 'bike', tab: 'drive', ico: '🛵', title: '이륜차', sub: '오토바이 · 킥보드', tags: ['오토바이(출퇴근/배달)', '전동킥보드/자전거'] },
    { id: 'pet', tab: 'drive', ico: '🐾', title: '반려인', sub: '강아지 · 고양이', tags: ['강아지', '고양이', '기타반려동물'] },
    // 취미 · 일상 (3)
    { id: 'life_sports', tab: 'hobby', ico: '⛳', title: '운동 · 레저', sub: '골프 · 등산 · 캠핑 · 헬스', tags: ['골프', '등산', '캠핑', '낚시', '스키/보드', '테니스/배드민턴', '러닝/헬스', '수영'] },
    { id: 'life_hobby', tab: 'hobby', ico: '☕', title: '맛집 · 여행 · 건강', sub: '일상 관심사 · 영양제', tags: ['맛집/카페', '여행', '육아/교육', '패션/뷰티', '건강관리/영양제'] },
    { id: 'life_overseas', tab: 'hobby', ico: '✈️', title: '해외여행 · 출장', sub: '여행 · 출장 · 유학', tags: ['해외여행자주', '해외출장잦음', '해외거주/유학'] },
    // 건강 · 습관 (3)
    { id: 'famhist', tab: 'health', ico: '❤️', title: '가족력 보유', sub: '암 · 뇌심 · 당뇨 · 치매', tags: ['암가족력', '심장/뇌혈관가족력', '고혈압/당뇨가족력', '치매가족력'] },
    { id: 'life_health', tab: 'health', ico: '💊', title: '건강이슈 보유', sub: '약복용 · 디스크 · 수술이력', tags: ['혈압/당뇨약복용', '갑상선', '디스크/관절', '수술이력있음', '병원자주감'] },
    { id: 'life_habit', tab: 'health', ico: '🍷', title: '애주가 · 흡연', sub: '음주 · 흡연 습관', tags: ['애주가(자주)', '흡연'] }
  ];

  const ALL_TYPE_BUTTONS = [...SMART_TRAIT_BUTTONS, ...LIFE_TRAIT_BUTTONS];
  const SMART_TRAIT_ID_SET = new Set(SMART_TRAIT_BUTTONS.map(b => b.id));
  const LIFE_TRAIT_ID_SET = new Set(LIFE_TRAIT_BUTTONS.map(b => b.id));

  window.isT2ASystemTraitTag = function (tag) {
    return TAG_LOOKUP.has(tag);
  };

  window.getSmartTraitLabel = function (tid) {
    const found = ALL_TYPE_BUTTONS.find(b => b.id === tid);
    return found ? `${found.ico} ${found.title}` : tid;
  };

  function matchesSingleSmartTrait(c, def) {
    const set = new Set(c.insights || []);
    return def.tags.some(t => set.has(t));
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

  const t2aState = {
    workTab: 'view',         // 'view' | 'control'
    controlTab: 'home',      // 'home' | 'unset' | 'all' | 'single'
    lookupMenu: 'all',       // 'all' | 'gender' | 'age' | 'prob' | 'traits' | 'life' | 'insight' | 'touch'
    lookupTouchTab: 'health',
    lookupCustomerTab: 'family',
    lookupLifeTab: 'drive',
    coachKey: null,
    coachCatId: 'cat1',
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
    return !c.gender || !c.ageGroup || !(c.insights && c.insights.length > 0);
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

  // ===== MODE SWITCHING (T2-A VIEW <-> CONTROL) =====
  window.switchT2AWorkTab = function (tab) {
    t2aState.workTab = tab;
    if (tab === 'control') t2aState.controlTab = 'home';
    if (typeof state !== 'undefined' && state.mode === 'blacklist') {
      if (typeof switchMode === 'function') switchMode('active');
    }
    window.syncT2AStudioUI();
  };

  window.syncT2AStudioUI = function () {
    const modeBar = document.getElementById('t2aModeBar');
    const ctrlHub = document.getElementById('t2aControlHub');
    const cBody = document.querySelector('.c-body');
    if (!modeBar || !ctrlHub || !cBody) return;

    const isBl = typeof state !== 'undefined' && state.mode === 'blacklist';
    modeBar.style.display = isBl ? 'none' : 'grid';

    if (isBl || t2aState.workTab === 'view') {
      cBody.style.display = '';
      ctrlHub.style.display = 'none';
    } else {
      cBody.style.display = 'none';
      ctrlHub.style.display = 'flex';
    }

    const contacts = (typeof state !== 'undefined' && Array.isArray(state.contacts)) ? state.contacts : [];
    const total = contacts.length;
    const noGender = contacts.filter(c => !c.gender).length;
    const noAge = contacts.filter(c => !c.ageGroup).length;
    const unorg = contacts.filter(isUnorganized).length;
    const anDone = contacts.filter(c => getAnalysisVal(c) === '완료').length;
    const anPlan = contacts.filter(c => getAnalysisVal(c) === '예정').length;
    const anNone = total - anDone - anPlan;

    // Mode cards active states (T2-A Pastel Sky & Pastel Mint)
    const vCard = document.getElementById('t2aModeViewCard');
    const cCard = document.getElementById('t2aModeCtrlCard');
    vCard.classList.toggle('on-view', t2aState.workTab === 'view');
    cCard.classList.toggle('on-ctrl', t2aState.workTab === 'control');

    document.getElementById('t2aViewPill').textContent = t2aState.workTab === 'view' ? '선택됨' : `${total}명`;
    document.getElementById('t2aCtrlPill').textContent = t2aState.workTab === 'control' ? '선택됨' : `미분류 ${unorg}명`;

    // Control Hub live counts
    const elUnorgDesc = document.getElementById('t2aUnorgDesc');
    if (elUnorgDesc) elUnorgDesc.innerHTML = `미정리 고객 <b>${unorg}명</b>을<br>성별·나이·보장분석·8대 인사이트로<br>5초 만에 정리합니다`;
    const elCoachCta = document.getElementById('t2aCoachCtaBtn');
    if (elCoachCta) elCoachCta.textContent = unorg > 0 ? `정리 시작하기 (${unorg}명) →` : `전체 고객 살펴보기 (${total}명) →`;

    const myGroupCnt = (state.insightsMeta || []).filter(m => !TOUCH_INSIGHT_SET.has(m.name) && !TAG_LOOKUP.has(m.name) && m.name !== '보장분석완료' && m.name !== '보장분석예정').length;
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
            <span>⚡ 지금 바로 하면 좋은 정리</span>
            <span style="color:#0284c7;font-size:11px;">클릭 시 이동</span>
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
                <div class="t2a-p2-act-t">📋 보장분석 미진행 ${anNone}명</div>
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
        cat5: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M14 16H9m10 0h3v-3.15a1 1 0 0 0-.84-.99L16 11l-2.7-3.6a1 1 0 0 0-.8-.4H5.24a2 2 0 0 0-1.8 1.1l-.8 1.63A6 6 0 0 0 2 12.42V16h2"/><circle cx="6.5" cy="16.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/></svg>`,
        cat6: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>`,
        cat7: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>`,
        cat8: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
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
        const subPreview = cat.groups.slice(0, 2).map(g => g.title).join(' · ');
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
          id: 't2aTouchBatchBtn', onclick: "openT2AQuickAssign('touch')",
          icon: HUB_SVG.stetho, color: '#0284c7', title: '터치인사이트', sub: '건강 · 라이프 · 자산',
          badgeText: isUnsetTab ? (noTouchCnt > 0 ? `미분류 ${noTouchCnt}` : '완료 ✓') : '27개',
          badgeCls: isUnsetTab ? (noTouchCnt > 0 ? 'amber' : 'mint') : 'sky'
        },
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
    const targetUrl = 'bojang/bojang.html?v=20261219_v2' + (qs ? '&' + qs : '');
    try {
      if (window.parent && window.parent !== window && typeof window.parent.loadSubPage === 'function') {
        window.parent.loadSubPage('고객관리', '보장리포트', targetUrl);
        return;
      }
    } catch (_) {}
    window.open('../' + targetUrl, '_blank');
  };

  // ===== CLEAN 5-MENU LEFT LOOKUP NAV + RIGHT DYNAMIC SELECTOR SHELF =====
  window.selectT2ALookupMenu = function (menu) {
    t2aState.lookupMenu = menu;
    if (menu === 'all' && typeof resetAllFilters === 'function') {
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

  // ===== 👤 1:1 CUSTOMER PROFILE VIEW MODAL (해당 고객 선택 시에만 8대 특성 전체 깔끔 표시) =====
  window.openT2AProfileView = function (key) {
    const c = (state.contacts || []).find(x => x.key === key);
    if (!c) return;
    const modal = document.getElementById('t2aProfileViewModal');
    if (!modal) return;

    document.getElementById('t2aProfAv').innerHTML = buildCharacterSvg(c.gender, c.ageGroup);
    document.getElementById('t2aProfName').textContent = `${c.name} 님`;
    document.getElementById('t2aProfPhone').textContent = formatPhone(c.phone);
    document.getElementById('t2aProfMemo').textContent = c.memo ? c.memo : '등록된 메모 없음';

    const an = getAnalysisVal(c);
    const isAnDone = an === '완료' || an === '진행' || an === '예정';
    const badges = [];
    if (c.gender && c.ageGroup) badges.push(`<span class="t2a-badge t2a-b-sky">${escapeHtml(c.ageGroup)} ${escapeHtml(c.gender)}</span>`);
    else badges.push(`<span class="t2a-badge t2a-b-amber">성별·연령 미지정</span>`);
    if (isAnDone) badges.push(`<span class="t2a-badge t2a-b-mint">보장분석 진행</span>`);
    else badges.push(`<span class="t2a-badge" style="background:#f1f5f9;color:#64748b;">보장분석 미진행</span>`);
    const pGrade = evaluateProbGrade(c);
    if (pGrade.id !== 'unset') badges.push(`<span class="t2a-badge ${pGrade.badgeCls}">${pGrade.label}</span>`);
    document.getElementById('t2aProfBadges').innerHTML = badges.join('');

    const bojangBtn = document.getElementById('t2aProfBojangBtn');
    if (bojangBtn) bojangBtn.onclick = () => { openBojangAnalysis(c.key); };
    const editBtn = document.getElementById('t2aProfEditBtn');
    if (editBtn) editBtn.onclick = () => { closeT2AProfileView(); openT2ACharCoach(c.key); };

    const rawTags = (c.insights || []).filter(x => x !== '보장분석완료' && x !== '보장분석예정');
    const byCat = new Map();
    const touchList = [];
    const myGroupList = [];

    rawTags.forEach(t => {
      if (TOUCH_INSIGHT_SET.has(t)) {
        touchList.push(t);
        return;
      }
      const hit = TAG_LOOKUP.get(t);
      if (!hit) {
        myGroupList.push(t);
        return;
      }
      if (!byCat.has(hit.cat.id)) byCat.set(hit.cat.id, new Map());
      const subMap = byCat.get(hit.cat.id);
      if (!subMap.has(hit.group)) subMap.set(hit.group, []);
      subMap.get(hit.group).push(t);
    });

    const catCardsHtml = TAXONOMY_8.map(cat => {
      const subMap = byCat.get(cat.id);
      if (!subMap || subMap.size === 0) return '';
      const cleanName = cat.name.replace(/\s*\([^)]*\)/g, '');
      return `
        <div class="t2a-prof-item">
          <div class="t2a-prof-k" style="color:#0f172a;font-size:12px;">${cat.num}. ${cleanName}</div>
          <div class="t2a-prof-vals">
            ${Array.from(subMap.entries()).map(([grp, vals]) =>
              vals.map(v => `<span class="t2a-pv-chip" title="${escapeHtml(grp)}">${escapeHtml(v)}</span>`).join('')
            ).join('')}
          </div>
        </div>`;
    }).filter(Boolean).join('');

    const totalTraitCnt = rawTags.filter(t => !TOUCH_INSIGHT_SET.has(t) && TAG_LOOKUP.has(t)).length;
    const autoTopics = computeCoachAutoTopics(c);
    document.getElementById('t2aProfBody').innerHTML = `
      <div style="display:grid;grid-template-columns:1.15fr 1fr;gap:12px;">
        <div class="t2a-prof-sec">
          <div class="t2a-prof-sec-hd"><span>영업 온도</span><small>${pGrade.label}</small></div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;background:#fafdff;border:1px dashed #bfd9f5;border-radius:10px;padding:12px 14px;flex:1;">
            <div style="display:flex;align-items:center;gap:10px;">
              <span class="t2a-temp-meter" aria-hidden="true">${[6, 10, 14, 18].map((h, idx) => {
                const lvlMap = { A: 4, B: 3, C: 2, D: 1 };
                const colMap = { A: '#e11d48', B: '#059669', C: '#d97706', D: '#ea580c' };
                const lit = idx < (lvlMap[pGrade.id] || 0);
                return '<span class="t2a-tm-bar ' + (lit ? 'on' : 'off') + '" style="width:5px;height:' + h + 'px;' + (lit ? 'background:' + colMap[pGrade.id] + ';' : '') + '"></span>';
              }).join('')}</span>
              <span style="font-size:15px;font-weight:900;color:${pGrade.color};">${pGrade.label}</span>
            </div>
            <span style="font-size:11.5px;font-weight:700;color:#64748b;">${pGrade.id === 'A' ? '바로 제안 가능' : (pGrade.id === 'B' ? '편하게 상담 가능' : (pGrade.id === 'C' ? '친밀도 쌓기 단계' : (pGrade.id === 'D' ? '안부 유지 권장' : '미분류')))}</span>
          </div>
        </div>
        <div class="t2a-prof-sec">
          <div class="t2a-prof-sec-hd"><span>한 줄 메모</span><small>고객 기록</small></div>
          <div style="font-size:12.5px;font-weight:700;color:#334155;line-height:1.55;background:#fafdff;border:1px dashed #bfd9f5;border-radius:10px;padding:10px 12px;flex:1;">
            ${c.memo ? escapeHtml(c.memo) : '<span style="color:#94a3b8;">등록된 메모가 없습니다. 개인별 분류 수정에서 메모를 남겨보세요.</span>'}
          </div>
        </div>
      </div>

      <div class="t2a-prof-sec">
        <div class="t2a-prof-sec-hd"><span>8대 고객 특성 요약</span><small>${totalTraitCnt}개 태그</small></div>
        ${catCardsHtml ? `<div class="t2a-prof-rows">${catCardsHtml}</div>` : `<div style="font-size:12.5px;color:#94a3b8;font-weight:700;padding:12px 2px;">아직 등록된 특성·상태가 없습니다. 오른쪽 위 <b>[개인별 분류 수정]</b>에서 빠르게 채워보세요!</div>`}
      </div>

      <div class="t2a-prof-sec">
        <div class="t2a-prof-sec-hd"><span>연결된 터치인사이트 · 나만의 그룹</span><small>터치 ${touchList.length} · 내 그룹 ${myGroupList.length}</small></div>
        <div class="t2a-prof-rows">
          <div class="t2a-prof-item">
            <div class="t2a-prof-k">연결된 터치인사이트</div>
            <div class="t2a-prof-vals">${touchList.length ? touchList.map(v => `<span class="t2a-pv-chip" style="background:#e0f2fe;border-color:#93c5fd;color:#0369a1;border-radius:999px;">${escapeHtml(v)}</span>`).join('') : '<span style="font-size:11.5px;color:#94a3b8;">없음</span>'}</div>
          </div>
          <div class="t2a-prof-item">
            <div class="t2a-prof-k">나만의 인사이트 그룹</div>
            <div class="t2a-prof-vals">${myGroupList.length ? myGroupList.map(v => `<span class="t2a-pv-chip" style="background:#fff1f2;border-color:#fda4af;color:#be123c;border-radius:999px;">${escapeHtml(v)}</span>`).join('') : '<span style="font-size:11.5px;color:#94a3b8;">없음</span>'}</div>
          </div>
        </div>
        ${autoTopics.length ? `<div style="margin-top:4px;background:#f0f7ff;border:1px dashed #93c5fd;border-radius:11px;padding:9px 12px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
          <span style="font-size:11.5px;font-weight:900;color:#1d4ed8;">✨ 자동 매칭 추천 화제</span>
          <div>${autoTopics.map(t => `<span class="t2a-auto-pill">${t.label || t}</span>`).join('')}</div>
        </div>` : ''}
      </div>
    `;

    modal.classList.add('open');
  };

  window.closeT2AProfileView = function () {
    const modal = document.getElementById('t2aProfileViewModal');
    if (modal) modal.classList.remove('open');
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
    const selCustomCnt = activeInsArr.filter(x => !TOUCH_INSIGHT_SET.has(x) && !TAG_LOOKUP.has(x) && x !== '보장분석완료' && x !== '보장분석예정').length;
    const hasAnyFilter = Boolean(genderSel || ageSelCnt > 0 || smartArr.length > 0 || selProb || activeInsArr.length > 0 || state.filters.contractStatus !== 'all');

    const myGroupCnt = (state.insightsMeta || []).filter(m => !TOUCH_INSIGHT_SET.has(m.name) && !TAG_LOOKUP.has(m.name) && m.name !== '보장분석완료' && m.name !== '보장분석예정').length;

    const NAV_SVG = {
      all: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>`,
      gender: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
      age: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8"/><path d="M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1"/><path d="M2 21h20"/><path d="M7 8v3"/><path d="M12 8v3"/><path d="M17 8v3"/></svg>`,
      prob: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>`,
      traits: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/></svg>`,
      life: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>`,
      insight: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
      touch: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1"/><path d="M8 15v1a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6v-4"/><circle cx="20" cy="10" r="2"/></svg>`
    };

    const items = [
      { id: 'all', ico: NAV_SVG.all, c: '#2563eb', bg: '#eff6ff', title: '전체 고객 보기', sub: '전체 · 계약 · 보장분석', pill: `${contacts.length}명`, activeFilter: false },
      { id: 'gender', ico: NAV_SVG.gender, c: '#0284c7', bg: '#eff8ff', title: '성별', sub: '남성 · 여성 · 미지정', pill: genderSel || '선택', activeFilter: Boolean(genderSel) },
      { id: 'age', ico: NAV_SVG.age, c: '#4f46e5', bg: '#eef2ff', title: '연령대', sub: '~10대 ~ 60대+', pill: ageSelCnt > 0 ? `${ageSelCnt}개 선택` : '6구간', activeFilter: ageSelCnt > 0 },
      { id: 'prob', ico: NAV_SVG.prob, c: '#e11d48', bg: '#fff1f2', title: '영업 온도', sub: '상품제안 ~ 거절주의', pill: selProb ? (PROB_FILTER_LABELS[selProb] || '선택').replace(/\s+/g, '').slice(0, 4) : '4단계', activeFilter: Boolean(selProb) },
      { id: 'traits', ico: NAV_SVG.traits, c: '#0d9488', bg: '#f0fdfa', title: '고객 유형', sub: '반려인·자영업·법인·운전', pill: selSmartCnt > 0 ? `${selSmartCnt}개 선택` : `${SMART_TRAIT_BUTTONS.length}개`, activeFilter: selSmartCnt > 0 },
      { id: 'life', ico: NAV_SVG.life, c: '#059669', bg: '#ecfdf5', title: '생활 유형', sub: '결혼·직업·취미·해외·인연', pill: selLifeCnt > 0 ? `${selLifeCnt}개 선택` : `${LIFE_TRAIT_BUTTONS.length}개`, activeFilter: selLifeCnt > 0 },
      { id: 'insight', ico: NAV_SVG.insight, c: '#e11d48', bg: '#fff1f2', title: '나만의 인사이트', sub: '내가 직접 만든 그룹', pill: selCustomCnt > 0 ? `${selCustomCnt}개 선택` : `${myGroupCnt}개`, activeFilter: selCustomCnt > 0 },
      { id: 'touch', ico: NAV_SVG.touch, c: '#0284c7', bg: '#eff8ff', title: '터치인사이트', sub: '건강 · 라이프 · 자산', pill: selTouchCnt > 0 ? `${selTouchCnt}개 선택` : '27개', activeFilter: selTouchCnt > 0 }
    ];

    navEl.innerHTML = `
      <div class="t2a-lnav-hd"><span>조회 메뉴</span><span>클릭 시 오른쪽 표시</span></div>
      ${items.map(it => `
        <button type="button" class="t2a-lnav-btn ${t2aState.lookupMenu === it.id ? 'active' : ''}" data-lmenu="${it.id}" onclick="selectT2ALookupMenu('${it.id}')">
          <span class="t2a-lnav-l">
            <span class="t2a-lnav-ico" style="color:${it.c};background:${t2aState.lookupMenu === it.id ? '#ffffff' : it.bg};">${it.ico}</span>
            <span class="t2a-lnav-t">${it.title}</span>
          </span>
          <span class="t2a-lnav-pill ${it.activeFilter ? 'has-filter' : ''}">${escapeHtml(it.pill)}</span>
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
          <span class="t2a-shelf-sub">고객 이름을 클릭하면 1:1 상세 프로필을 바로 확인할 수 있습니다</span>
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
          <span class="t2a-shelf-sub">원하는 성별을 선택하면 아래 고객 목록이 바로 필터링됩니다</span>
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
          <span class="t2a-shelf-sub">원하는 연령대를 하나 또는 여러 개 선택해 모아볼 수 있습니다</span>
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
          <span class="t2a-shelf-sub">4단계 영업 온도로 고객을 바로 모아볼 수 있습니다</span>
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
      const myList = (state.insightsMeta || []).filter(m => !TOUCH_INSIGHT_SET.has(m.name) && !TAG_LOOKUP.has(m.name) && m.name !== '보장분석완료' && m.name !== '보장분석예정');
      const cardsHtml = myList.length
        ? `<div class="t2a-my-grid ${myList.length <= 3 ? 'cols-3' : ''}">${myList.map(m => {
            const on = state.filters.insights.has(m.name);
            const cnt = countMap.get(m.name) || 0;
            return `<button type="button" class="t2a-stat-card ${cnt === 0 ? 'is-zero' : ''} ${on ? 'on' : ''}" onclick="toggleInsightFilter('${escapeHtml(m.name).replace(/'/g, "\\'")}')">
              <span class="t2a-my-l">
                <span class="t2a-my-dot" style="background:${escapeHtml(m.color)}"></span>
                <span class="t2a-stat-k">${escapeHtml(m.name)}</span>
              </span>
              <span class="t2a-m5-cnt">${cnt}명</span>
            </button>`;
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

    // 6) 터치인사이트별 조회 (상단 3개 탭 왼쪽 정렬 + M5 슬림 가로 칩)
    if (menu === 'touch') {
      const countMap = new Map();
      contacts.forEach(c => (c.insights || []).forEach(n => countMap.set(n, (countMap.get(n) || 0) + 1)));
      const curTab = t2aState.lookupTouchTab;
      const list = TOUCH_INSIGHT_CATS[curTab] || TOUCH_INSIGHT_CATS.health;
      shelf.innerHTML = `
        <div class="t2a-shelf-top" style="justify-content:flex-start;gap:14px;">
          <div class="t2a-shelf-title">터치인사이트별 조회</div>
          <div class="t2a-shelf-tabs">
            <button type="button" class="t2a-stab ${curTab === 'health' ? 'on' : ''}" onclick="setT2ALookupTouchTab('health')">건강의료</button>
            <button type="button" class="t2a-stab ${curTab === 'life' ? 'on' : ''}" onclick="setT2ALookupTouchTab('life')">라이프</button>
            <button type="button" class="t2a-stab ${curTab === 'asset' ? 'on' : ''}" onclick="setT2ALookupTouchTab('asset')">노후자산</button>
          </div>
        </div>
        <div class="t2a-touch-grid ${curTab === 'life' ? 'cols-6' : ''}">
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
    { id: 'tab2', short: '2. 가족 · 직업 · 자산' },
    { id: 'tab3', short: '3. 운전 · 취미 · 건강' },
    { id: 'tab4', short: '4. 보험 · 터치 · 메모' }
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
    persistT2AContacts();
    renderT2ACharCoach(false);
    renderAll();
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
    persistT2AContacts();
    renderT2ACharCoach(field !== 'analysis');
    renderAll();
    if (!wasReady && nowReady && wizardStepIdx === 0) {
      showToast(`✨ ${c.ageGroup} ${c.gender} 캐릭터 변신 완료!`);
    }
  };

  window.t2aCoachSetProb = function (field, val) {
    const c = getCoachContact();
    if (!c) return;
    c[field] = (c[field] === val) ? '' : val;
    persistT2AContacts();
    renderT2ACharCoach(false);
    renderAll();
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
    persistT2AContacts();
    renderT2ACharCoach(false);
    renderAll();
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
      qListEl.innerHTML = filteredQueue.length
        ? filteredQueue.map(item => {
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
          }).join('')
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

        ${renderCatBlock('cat1')}
      `;
    } else if (step.id === 'tab2') {
      stageInner = renderCatBlock('cat2') + renderCatBlock('cat4') + renderCatBlock('cat3');
    } else if (step.id === 'tab3') {
      stageInner = renderCatBlock('cat5') + renderCatBlock('cat6') + renderCatBlock('cat7');
    } else {
      const autoTopics = computeCoachAutoTopics(c);
      const myGroups = (state.insightsMeta || []).filter(m => !TOUCH_INSIGHT_SET.has(m.name) && !TAG_LOOKUP.has(m.name) && m.name !== '보장분석완료' && m.name !== '보장분석예정');
      stageInner = `
        ${renderCatBlock('cat8')}

        ${autoTopics.length ? `
          <div class="t2a-s3-sec" style="background:#f0f9ff;border-color:#bae0fb;">
            <div class="t2a-s3-st"><span>추천 터치인사이트 (자동 매칭)</span><small>클릭해서 바로 연결</small></div>
            <div style="display:flex;flex-wrap:wrap;gap:7px;">
              ${autoTopics.map(t => {
                const has = selectedSet.has(t.touchTag);
                return `<button type="button" class="t2a-ice-opt sm ${has ? 'on' : ''}" onclick="t2aCoachToggleTag('${t.touchTag}')">${t.touchTag}${has ? ' ✓' : ''}</button>`;
              }).join('')}
            </div>
          </div>
        ` : ''}

        <div class="t2a-s3-sec">
          <div class="t2a-s3-st"><span>터치인사이트 전체</span><small>복수 선택</small></div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            ${ALL_TOUCH_INSIGHTS.map(t => `<button type="button" class="t2a-ice-opt sm ${selectedSet.has(t) ? 'on' : ''}" onclick="t2aCoachToggleTag('${t}')">${t}</button>`).join('')}
          </div>
        </div>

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
      { id: 'cat1', label: '관계' },
      { id: 'cat2', label: '가족·라이프' },
      { id: 'cat3', label: '주거' },
      { id: 'cat4', label: '직업' },
      { id: 'cat5', label: '운전' },
      { id: 'cat6', label: '취미' },
      { id: 'cat7', label: '건강' },
      { id: 'cat8', label: '보험' }
    ],
    insight: [
      { id: 'touch', label: '터치인사이트' },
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
        if (cat === 'custom') return !(c.insights || []).some(t => !TOUCH_INSIGHT_SET.has(t) && !TAG_LOOKUP.has(t) && t !== '보장분석완료' && t !== '보장분석예정');
        if (isCatMode && activeSg) {
          if (activeSg.isAnalysis) return !getAnalysisVal(c);
          return !activeSg.tags.some(t => s.has(t));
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
            <button type="button" class="t2a-ab-subtab ${tTab === 'health' ? 'on' : ''}" onclick="t2aAbSetTouchTab('health')">건강의료</button>
            <button type="button" class="t2a-ab-subtab ${tTab === 'life' ? 'on' : ''}" onclick="t2aAbSetTouchTab('life')">라이프</button>
            <button type="button" class="t2a-ab-subtab ${tTab === 'asset' ? 'on' : ''}" onclick="t2aAbSetTouchTab('asset')">노후자산</button>
          </div>`;
        btnsHtml = tList.map(t => mkPlusBtn(t, `t2aAbApply('${t}')`, allHave(c => (c.insights || []).includes(t)))).join('');
      } else if (cat === 'custom') {
        const myGroups = (state.insightsMeta || []).filter(m =>
          !TOUCH_INSIGHT_SET.has(m.name) && !TAG_LOOKUP.has(m.name) && m.name !== '보장분석완료' && m.name !== '보장분석예정'
        );
        topLeftHtml = `
          <div class="t2a-ab-subtabs">
            <span style="font-size:12.5px;font-weight:900;color:#0c4a6e;">나만의 인사이트 (직접 만든 그룹)</span>
          </div>`;
        const groupBtns = myGroups.map(m => {
          const safe = m.name.replace(/'/g, "\\'");
          return mkPlusBtn(escapeHtml(m.name), `t2aAbApply('${safe}')`, allHave(c => (c.insights || []).includes(m.name)));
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
    else if (cat === 'touch') colTitle = '터치인사이트';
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
        tbody.innerHTML = visible.map(c => {
          const k = (c.key || '').replace(/'/g, "\\'");
          const checked = t2aState.abSelected.has(c.key);
          if (isBlView) {
            return `<tr class="${checked ? 'chk' : ''}" onclick="t2aAbToggleRow('${k}')">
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
            const matched = ins.filter(t => !TOUCH_INSIGHT_SET.has(t) && !TAG_LOOKUP.has(t) && t !== '보장분석완료' && t !== '보장분석예정');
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

          return `<tr class="${checked ? 'chk' : ''}" onclick="t2aAbToggleRow('${k}')">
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
        }).join('');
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

  window.t2aAbSearch = function (val) {
    t2aState.abSearch = val || '';
    renderT2AAllBatch();
  };

  window.t2aAbToggleRow = function (key) {
    if (!key) return;
    if (t2aState.abSelected.has(key)) t2aState.abSelected.delete(key);
    else t2aState.abSelected.add(key);
    renderT2AAllBatch();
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
    persistT2AContacts();
    renderAll();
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
    if (TOUCH_INSIGHT_SET.has(name) || TAG_LOOKUP.has(name)) {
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

  window.openT2AQuickAssign = function (mode) {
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
    const modal = document.getElementById('t2aQuickModal');
    if (modal) modal.classList.remove('open');
    renderAll();
  };

  window.t2aQuickToggleUnset = function (flag) {
    t2aState.quickOnlyUnset = flag;
    renderT2AQuickModal();
  };

  window.t2aQuickSetSubgroup = function (idx) {
    quickSubgroupIdx = idx;
    renderT2AQuickModal();
  };

  window.t2aQuickSetProbTab = function (tab) {
    quickProbTab = tab;
    renderT2AQuickModal();
  };

  window.t2aQuickSetTouchCat = function (cat) {
    quickTouchCatTab = cat;
    const list = TOUCH_INSIGHT_CATS[cat] || TOUCH_INSIGHT_CATS.health;
    if (!list.includes(t2aState.quickSelectedTopic)) t2aState.quickSelectedTopic = list[0];
    renderT2AQuickModal();
  };

  window.t2aQuickSetTopic = function (val) {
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

  window.t2aQuickApply = function (key, val) {
    const c = (state.contacts || []).find(x => x.key === key);
    if (!c) return;
    const mode = t2aState.quickMode;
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
      const subs = getCatSubgroups(mode);
      const sg = subs[quickSubgroupIdx] || subs[0];
      if (!sg) return;
      if (sg.isAnalysis) {
        setAnalysisVal(c, val === '미진행' ? '' : val);
      } else {
        const excl = EXCLUSIVE_SUBGROUPS.has(sg.title) ? sg.tags : null;
        toggleTagInContact(c, val, excl);
      }
    } else if (mode === 'touch' || mode === 'custom') {
      const tag = mode === 'touch' ? t2aState.quickSelectedTopic : t2aState.quickSelectedCustom;
      if (!tag) return;
      toggleTagInContact(c, tag);
      if (mode === 'touch' && typeof markContactTouchEdited === 'function') markContactTouchEdited(c);
      syncInsightMetaFromContacts();
    }
    persistT2AContacts();
    renderT2AQuickModal();
    renderAll();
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
    else if (mode === 'touch') titleTxt = '터치인사이트 일괄 지정';
    else if (mode === 'custom') titleTxt = '나만의 인사이트 일괄 지정';
    document.getElementById('t2aQuickTitle').textContent = titleTxt;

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
      topicBar.style.display = 'flex';
      topicBar.innerHTML = `
        <div style="width:100%;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <div class="t2a-shelf-tabs">
            ${subs.map((sg, i) => `<button type="button" class="t2a-stab ${i === quickSubgroupIdx ? 'on' : ''}" onclick="t2aQuickSetSubgroup(${i})">${escapeHtml(sg.title)} (${sg.tags.length})</button>`).join('')}
          </div>
          <span style="font-size:11.5px;font-weight:800;color:#64748b;">${activeSg && EXCLUSIVE_SUBGROUPS.has(activeSg.title) ? '1개 선택' : '복수 선택 가능'}</span>
        </div>
      `;
    } else if (mode === 'touch') {
      topicBar.style.display = 'flex';
      const list = TOUCH_INSIGHT_CATS[quickTouchCatTab] || TOUCH_INSIGHT_CATS.health;
      if (!list.includes(t2aState.quickSelectedTopic)) t2aState.quickSelectedTopic = list[0];
      topicBar.innerHTML = `
        <div style="width:100%;display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;flex-wrap:wrap;">
          <div class="t2a-shelf-tabs">
            <button type="button" class="t2a-stab ${quickTouchCatTab === 'health' ? 'on' : ''}" onclick="t2aQuickSetTouchCat('health')">건강의료 14</button>
            <button type="button" class="t2a-stab ${quickTouchCatTab === 'life' ? 'on' : ''}" onclick="t2aQuickSetTouchCat('life')">라이프 6</button>
            <button type="button" class="t2a-stab ${quickTouchCatTab === 'asset' ? 'on' : ''}" onclick="t2aQuickSetTouchCat('asset')">노후자산 7</button>
          </div>
          <span style="font-size:11.5px;font-weight:800;color:#0369a1;">선택 주제: [${escapeHtml(t2aState.quickSelectedTopic)}]</span>
        </div>
        ${list.map(t => `<button type="button" class="t2a-tp-btn ${t2aState.quickSelectedTopic === t ? 'on' : ''}" onclick="t2aQuickSetTopic('${t}')">${t}</button>`).join('')}
      `;
    } else if (mode === 'custom') {
      topicBar.style.display = 'flex';
      const customNames = (state.insightsMeta || [])
        .map(m => m.name)
        .filter(n => !TOUCH_INSIGHT_SET.has(n) && !TAG_LOOKUP.has(n) && n !== '보장분석완료' && n !== '보장분석예정');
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

    if (isBlacklistMode) {
      const blTab = t2aState.quickBlacklistTab || 'active';
      const src = blTab === 'black' ? (state.blacklist || []) : (state.contacts || []);
      const filtered = src.filter(c => !q || [c.name, c.phone, c.memo, c.reason].join(' ').toLowerCase().includes(q));
      if (!filtered.length) {
        body.innerHTML = `<div style="text-align:center;padding:38px;color:#64748b;font-size:13px;font-weight:700;">${blTab === 'black' ? '블랙리스트에 등록된 고객이 없습니다.' : '표시할 일반 고객이 없습니다.'}</div>`;
        return;
      }
      body.innerHTML = filtered.map(c => {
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
      }).join('');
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
        if (mode === 'custom') return !(c.insights || []).some(t => !TOUCH_INSIGHT_SET.has(t) && !TAG_LOOKUP.has(t) && t !== '보장분석완료' && t !== '보장분석예정');
        if (isCatMode && activeSg) {
          if (activeSg.isAnalysis) return !getAnalysisVal(c);
          return !activeSg.tags.some(t => s.has(t));
        }
      }
      return true;
    });

    if (!list.length) {
      body.innerHTML = `<div style="text-align:center;padding:40px;color:#64748b;font-size:13.5px;font-weight:800;">이 항목의 미지정 고객이 모두 정리되었습니다! (상단 <b>전체 보기</b>를 눌러 수정할 수 있습니다)</div>`;
      return;
    }

    body.innerHTML = list.map(c => {
      const k = c.key.replace(/'/g, "\\'");
      const insSet = new Set(c.insights || []);
      const pg = mode === 'prob' ? evaluateProbGrade(c) : null;
      let controls = '';
      if (mode === 'gender') {
        controls = `
          <button type="button" class="t2a-q-pill ${c.gender === '남성' ? 'on-m' : ''}" onclick="t2aQuickApply('${k}','남성')">남성</button>
          <button type="button" class="t2a-q-pill ${c.gender === '여성' ? 'on-f' : ''}" onclick="t2aQuickApply('${k}','여성')">여성</button>`;
      } else if (mode === 'age') {
        controls = AGE_GROUPS.map(a =>
          `<button type="button" class="t2a-q-pill ${c.ageGroup === a ? 'on-sky' : ''}" onclick="t2aQuickApply('${k}','${a}')">${a === '20대 미만' ? '~10대' : (a === '60대 이상' ? '60대+' : a)}</button>`
        ).join('');
      } else if (mode === 'prob') {
        const curId = pg ? pg.id : 'unset';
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
        const an = getAnalysisVal(c);
        const isDone = an === '완료' || an === '진행' || an === '예정';
        controls = `
          <button type="button" class="t2a-q-pill ${!isDone ? 'on-gray' : ''}" onclick="t2aQuickApply('${k}','미진행')">미진행</button>
          <button type="button" class="t2a-q-pill ${isDone ? 'on-mint' : ''}" onclick="t2aQuickApply('${k}','완료')">진행</button>
          <button type="button" class="t2a-q-pill on-sky" style="margin-left:4px;font-weight:900;" onclick="openBojangAnalysis('${k}')">보장분석 진행 ↗</button>`;
      } else if (isCatMode && activeSg) {
        if (activeSg.isAnalysis) {
          const an = getAnalysisVal(c);
          const isDone = an === '완료' || an === '진행' || an === '예정';
          controls = `
            <button type="button" class="t2a-q-pill ${!isDone ? 'on-gray' : ''}" onclick="t2aQuickApply('${k}','미진행')">미진행</button>
            <button type="button" class="t2a-q-pill ${isDone ? 'on-mint' : ''}" onclick="t2aQuickApply('${k}','완료')">진행</button>
            <button type="button" class="t2a-q-pill on-sky" style="margin-left:4px;font-weight:900;" onclick="openBojangAnalysis('${k}')">보장분석 진행 ↗</button>`;
        } else {
          controls = activeSg.tags.map(t => {
            const on = insSet.has(t);
            return `<button type="button" class="t2a-q-pill ${on ? 'on-sky' : ''}" onclick="t2aQuickApply('${k}','${t.replace(/'/g, "\\'")}')">${escapeHtml(t)}</button>`;
          }).join('');
        }
      } else {
        const tag = mode === 'touch' ? t2aState.quickSelectedTopic : t2aState.quickSelectedCustom;
        const has = tag && insSet.has(tag);
        controls = tag
          ? `<button type="button" class="t2a-q-pill ${has ? 'on-mint' : ''}" onclick="t2aQuickApply('${k}','toggle')">${has ? `✓ ${escapeHtml(tag)} 담김` : `+ ${escapeHtml(tag)} 담기`}</button>`
          : `<span style="font-size:11.5px;color:#94a3b8;">위에서 [+ 새 그룹 만들기]로 먼저 그룹을 만들어 주세요</span>`;
      }
      const gradeBadge = pg && pg.grade !== 'unset'
        ? `<span style="display:inline-flex;align-items:center;padding:2px 7px;border-radius:999px;font-size:10.5px;font-weight:900;background:${pg.bg};border:1px solid ${pg.border};color:${pg.color};margin-left:6px;">${pg.short}</span>`
        : '';
      const subLine = mode === 'prob'
        ? ((c.gender || c.ageGroup) ? [c.gender || '성별 미지정', c.ageGroup || '연령 미지정'].join(' · ') : '성별 · 연령 미지정')
        : (c.gender || c.ageGroup) ? [c.gender || '성별 미지정', c.ageGroup || '연령 미지정'].join(' · ') : '성별 · 연령 미지정';
      return `<div class="t2a-q-row">
        <div style="min-width:190px;">
          <div style="font-size:13.5px;font-weight:900;color:#0f172a;display:flex;align-items:center;flex-wrap:wrap;">${escapeHtml(c.name)}<span style="font-size:12px;font-weight:700;color:#64748b;margin-left:5px;">${escapeHtml(c.phone)}</span>${gradeBadge}</div>
          <div style="font-size:11.5px;color:#94a3b8;font-weight:700;margin-top:2px;">${subLine}</div>
        </div>
        <div class="t2a-q-acts" style="flex:1;justify-content:flex-end;">${controls}</div>
      </div>`;
    }).join('');
  };

  // Keep user-created custom insights intact while filtering out system trait/status tokens
  function sanitizeCustomInsightsMeta() {
    if (typeof state === 'undefined' || !Array.isArray(state.insightsMeta)) return;
    const before = state.insightsMeta.length;
    state.insightsMeta = state.insightsMeta.filter(m =>
      m && m.name && !TOUCH_INSIGHT_SET.has(m.name) && !TAG_LOOKUP.has(m.name) &&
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
        try { window.syncT2AStudioUI(); } catch (_) {}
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
})();
