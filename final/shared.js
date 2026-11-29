/**
 * 위라클 보관함 & 편집 시스템 공통 데이터 및 스토리지 (shared.js)
 * 기존 프로젝트(pdf_cover_studio.html & card.html / card_edit.html)의 실제 템플릿 데이터 완벽 계승
 */

const STORAGE_KEYS = {
  COVERS: 'weracle_a4_cover_library_v2',
  COVERS_STUDIO: 'weracle_simple_cover_vault',
  ACTIVE_COVER: 'weracle_active_cover_id',
  CARDS: 'weracle_card_vault_v2',
  ACTIVE_CARD: 'weracle_active_card_id'
};

/* ==========================================================================
   1. 보장분석 VIP 표지 5대 마스터 테마 (기존 pdf_cover_studio.html 실제 템플릿)
   ========================================================================== */
/* ==========================================================================
   1. 보장분석 VIP 표지 12대 마스터 디자인 (스튜디오 & 표지 보관함 연동)
   ========================================================================== */
const DEFAULT_COVERS = [
  {
    id: 'preset_theme_01',
    isPreset: true,
    themeNum: '01',
    themeName: '디자인 01 (소프트 아치)',
    badgeText: 'CONFIDENTIAL REPORT',
    clientName: '홍길동 고객님',
    title: 'VIP 맞춤형 종합 보장분석 보고서',
    subtitle: '고객님의 든든한 평생 자산과 가족의 안녕을 위한 맞춤형 정밀 솔루션',
    plannerName: '김위라',
    plannerTitle: '수석 컨설턴트',
    agency: '위라클 파이낸셜',
    phone: '010-1234-5678',
    email: 'weracle@example.com',
    date: '2026. 11',
    themeType: 'design_01',
    bgGradient: 'linear-gradient(180deg, #e0f2fe 0%, #f8fafc 100%)',
    mainColor: '#0284c7',
    accentColor: '#38bdf8',
    isLight: true,
    tag: '소프트 아치'
  },
  {
    id: 'preset_theme_02',
    isPreset: true,
    themeNum: '02',
    themeName: '디자인 02 (헤더 블록)',
    badgeText: 'CONFIDENTIAL REPORT',
    clientName: '홍길동 고객님',
    title: 'VIP 맞춤형 종합 보장분석 보고서',
    subtitle: '고객님의 든든한 평생 자산과 가족의 안녕을 위한 맞춤형 정밀 솔루션',
    plannerName: '김위라',
    plannerTitle: '수석 컨설턴트',
    agency: '위라클 파이낸셜',
    phone: '010-1234-5678',
    email: 'weracle@example.com',
    date: '2026. 11',
    themeType: 'design_02',
    bgGradient: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
    mainColor: '#0f172a',
    accentColor: '#38bdf8',
    isLight: false,
    tag: '헤더 블록'
  },
  {
    id: 'preset_theme_03',
    isPreset: true,
    themeNum: '03',
    themeName: '디자인 03 (시그니처 사선)',
    badgeText: 'CONFIDENTIAL REPORT',
    clientName: '홍길동 고객님',
    title: 'VIP 맞춤형 종합 보장분석 보고서',
    subtitle: '고객님의 든든한 평생 자산과 가족의 안녕을 위한 맞춤형 정밀 솔루션',
    plannerName: '김위라',
    plannerTitle: '수석 컨설턴트',
    agency: '위라클 파이낸셜',
    phone: '010-1234-5678',
    email: 'weracle@example.com',
    date: '2026. 11',
    themeType: 'design_03',
    bgGradient: 'linear-gradient(135deg, #113f67 0%, #0f172a 60%, #1e293b 100%)',
    mainColor: '#113f67',
    accentColor: '#0284c7',
    isLight: false,
    tag: '시그니처 사선'
  },
  {
    id: 'preset_theme_04',
    isPreset: true,
    themeNum: '04',
    themeName: '디자인 04 (모던 더블 아치)',
    badgeText: 'CONFIDENTIAL REPORT',
    clientName: '홍길동 고객님',
    title: 'VIP 맞춤형 종합 보장분석 보고서',
    subtitle: '고객님의 든든한 평생 자산과 가족의 안녕을 위한 맞춤형 정밀 솔루션',
    plannerName: '김위라',
    plannerTitle: '수석 컨설턴트',
    agency: '위라클 파이낸셜',
    phone: '010-1234-5678',
    email: 'weracle@example.com',
    date: '2026. 11',
    themeType: 'design_04',
    bgGradient: 'linear-gradient(180deg, #f0f9ff 0%, #ffffff 100%)',
    mainColor: '#0284c7',
    accentColor: '#38bdf8',
    isLight: true,
    tag: '더블 아치'
  },
  {
    id: 'preset_theme_05',
    isPreset: true,
    themeNum: '05',
    themeName: '디자인 05 (스위스 미니멀)',
    badgeText: 'CONFIDENTIAL REPORT',
    clientName: '홍길동 고객님',
    title: 'VIP 맞춤형 종합 보장분석 보고서',
    subtitle: '고객님의 든든한 평생 자산과 가족의 안녕을 위한 맞춤형 정밀 솔루션',
    plannerName: '김위라',
    plannerTitle: '수석 컨설턴트',
    agency: '위라클 파이낸셜',
    phone: '010-1234-5678',
    email: 'weracle@example.com',
    date: '2026. 11',
    themeType: 'design_05',
    bgGradient: 'linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)',
    mainColor: '#0284c7',
    accentColor: '#0f172a',
    isLight: true,
    tag: '스위스 그리드'
  },
  {
    id: 'preset_theme_06',
    isPreset: true,
    themeNum: '06',
    themeName: '디자인 06 (글래스모피즘)',
    badgeText: 'CONFIDENTIAL REPORT',
    clientName: '홍길동 고객님',
    title: 'VIP 맞춤형 종합 보장분석 보고서',
    subtitle: '고객님의 든든한 평생 자산과 가족의 안녕을 위한 맞춤형 정밀 솔루션',
    plannerName: '김위라',
    plannerTitle: '수석 컨설턴트',
    agency: '위라클 파이낸셜',
    phone: '010-1234-5678',
    email: 'weracle@example.com',
    date: '2026. 11',
    themeType: 'design_06',
    bgGradient: 'linear-gradient(135deg, #0b1120 0%, #0369a1 100%)',
    mainColor: '#0284c7',
    accentColor: '#38bdf8',
    isLight: false,
    tag: '글래스모피즘'
  },
  {
    id: 'preset_theme_07',
    isPreset: true,
    themeNum: '07',
    themeName: '디자인 07 (클래식 보증서)',
    badgeText: 'CONFIDENTIAL REPORT',
    clientName: '홍길동 고객님',
    title: 'VIP 맞춤형 종합 보장분석 보고서',
    subtitle: '고객님의 든든한 평생 자산과 가족의 안녕을 위한 맞춤형 정밀 솔루션',
    plannerName: '김위라',
    plannerTitle: '수석 컨설턴트',
    agency: '위라클 파이낸셜',
    phone: '010-1234-5678',
    email: 'weracle@example.com',
    date: '2026. 11',
    themeType: 'design_07',
    bgGradient: 'linear-gradient(180deg, #fdfbf7 0%, #ffffff 100%)',
    mainColor: '#0284c7',
    accentColor: '#cbd5e1',
    isLight: true,
    tag: '보증서 프레임'
  },
  {
    id: 'preset_theme_08',
    isPreset: true,
    themeNum: '08',
    themeName: '디자인 08 (핀테크 슬림)',
    badgeText: 'CONFIDENTIAL REPORT',
    clientName: '홍길동 고객님',
    title: 'VIP 맞춤형 종합 보장분석 보고서',
    subtitle: '고객님의 든든한 평생 자산과 가족의 안녕을 위한 맞춤형 정밀 솔루션',
    plannerName: '김위라',
    plannerTitle: '수석 컨설턴트',
    agency: '위라클 파이낸셜',
    phone: '010-1234-5678',
    email: 'weracle@example.com',
    date: '2026. 11',
    themeType: 'design_08',
    bgGradient: 'linear-gradient(180deg, #f8fafc 0%, #ffffff 100%)',
    mainColor: '#0284c7',
    accentColor: '#f0f9ff',
    isLight: true,
    tag: '핀테크 슬림'
  },
  {
    id: 'preset_theme_09',
    isPreset: true,
    themeNum: '09',
    themeName: '디자인 09 (스칸디 페블)',
    badgeText: 'CONFIDENTIAL REPORT',
    clientName: '홍길동 고객님',
    title: 'VIP 맞춤형 종합 보장분석 보고서',
    subtitle: '고객님의 든든한 평생 자산과 가족의 안녕을 위한 맞춤형 정밀 솔루션',
    plannerName: '김위라',
    plannerTitle: '수석 컨설턴트',
    agency: '위라클 파이낸셜',
    phone: '010-1234-5678',
    email: 'weracle@example.com',
    date: '2026. 11',
    themeType: 'design_09',
    bgGradient: 'linear-gradient(135deg, #e0f2fe 0%, #f8fafc 100%)',
    mainColor: '#0284c7',
    accentColor: '#bae6fd',
    isLight: true,
    tag: '스칸디 페블'
  },
  {
    id: 'preset_theme_10',
    isPreset: true,
    themeNum: '10',
    themeName: '디자인 10 (다크 럭셔리)',
    badgeText: 'CONFIDENTIAL REPORT',
    clientName: '홍길동 고객님',
    title: 'VIP 맞춤형 종합 보장분석 보고서',
    subtitle: '고객님의 든든한 평생 자산과 가족의 안녕을 위한 맞춤형 정밀 솔루션',
    plannerName: '김위라',
    plannerTitle: '수석 컨설턴트',
    agency: '위라클 파이낸셜',
    phone: '010-1234-5678',
    email: 'weracle@example.com',
    date: '2026. 11',
    themeType: 'design_10',
    bgGradient: 'linear-gradient(135deg, #0a0e17 0%, #1e293b 100%)',
    mainColor: '#0a0e17',
    accentColor: '#38bdf8',
    isLight: false,
    tag: '다크 럭셔리'
  },
  {
    id: 'preset_theme_11',
    isPreset: true,
    themeNum: '11',
    themeName: '디자인 11 (보태니컬 실루엣)',
    badgeText: 'CONFIDENTIAL REPORT',
    clientName: '홍길동 고객님',
    title: 'VIP 맞춤형 종합 보장분석 보고서',
    subtitle: '고객님의 든든한 평생 자산과 가족의 안녕을 위한 맞춤형 정밀 솔루션',
    plannerName: '김위라',
    plannerTitle: '수석 컨설턴트',
    agency: '위라클 파이낸셜',
    phone: '010-1234-5678',
    email: 'weracle@example.com',
    date: '2026. 11',
    themeType: 'design_11',
    bgGradient: 'linear-gradient(180deg, #f4f8f6 0%, #ffffff 100%)',
    mainColor: '#0284c7',
    accentColor: '#e0f2fe',
    isLight: true,
    tag: '보태니컬'
  },
  {
    id: 'preset_theme_12',
    isPreset: true,
    themeNum: '12',
    themeName: '디자인 12 (부티크 프레임)',
    badgeText: 'CONFIDENTIAL REPORT',
    clientName: '홍길동 고객님',
    title: 'VIP 맞춤형 종합 보장분석 보고서',
    subtitle: '고객님의 든든한 평생 자산과 가족의 안녕을 위한 맞춤형 정밀 솔루션',
    plannerName: '김위라',
    plannerTitle: '수석 컨설턴트',
    agency: '위라클 파이낸셜',
    phone: '010-1234-5678',
    email: 'weracle@example.com',
    date: '2026. 11',
    themeType: 'design_12',
    bgGradient: 'linear-gradient(180deg, #f8fafc 0%, #ffffff 100%)',
    mainColor: '#0284c7',
    accentColor: '#e2e8f0',
    isLight: true,
    tag: '부티크 프레임'
  }
];

const DEFAULT_CARDS = [
  {
    id: 'preset_card_01',
    isPreset: true,
    themeName: '위라클 공식 시그니처 블루',
    name: '김위라',
    officialTitle: '지사장 / 수석 컨설턴트',
    company: '위라클 파이낸셜',
    team: 'VIP 프라이빗센터',
    phone: '010-1234-5678',
    email: 'weracle.planner@gmail.com',
    slogan: '고객님의 든든한 내일을 위해, 오늘부터 빈틈없는 보장을 설계합니다.',
    avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80',
    tags: ['보험분석 전문가', '보장 리모델링 컨설턴트', '3대질병케어', 'VIP자산관리'],
    bgGradient: 'linear-gradient(145deg, #0284c7 0%, #0369a1 50%, #0f172a 100%)',
    themeKey: 'signature_blue',
    accentColor: '#38bdf8',
    hoursText: '상담 가능 시간: 09:00 ~ 24:00 (연중무휴)',
    isLight: false,
    tag: '공식 시그니처'
  },
  {
    id: 'preset_card_02',
    isPreset: true,
    themeName: '럭셔리 오렌지 에디션 (실물 이미지 명함형)',
    name: '김위라',
    officialTitle: '지사장',
    company: '위라클 파이낸셜',
    team: 'HAMPICK 프라이빗센터',
    phone: '010-1234-5678',
    email: 'weracle.planner@gmail.com',
    slogan: '정직과 신뢰를 바탕으로 한 분 한 분의 소중한 삶을 정성껏 디자인합니다.',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
    tags: ['지사장', 'VIP자산관리', '상속증여전문', '기업CEO컨설팅'],
    bgGradient: 'linear-gradient(145deg, #ea580c 0%, #c2410c 50%, #7c2d12 100%)',
    themeKey: 'luxury_orange',
    accentColor: '#fb923c',
    hoursText: '상담 가능 시간: 09:00 ~ 24:00 (연중무휴)',
    isLight: false,
    tag: '럭셔리 오렌지'
  },
  {
    id: 'preset_card_03',
    isPreset: true,
    themeName: '프레스티지 다크 글래스 (VIP / CEO)',
    name: '김위라',
    officialTitle: 'VIP 총괄 본부장',
    company: '위라클 파이낸셜',
    team: '헤리티지 웰스센터',
    phone: '010-1234-5678',
    email: 'weracle.planner@gmail.com',
    slogan: '생애 전 주기에 걸친 리스크 헷지와 가문 자산 케어를 전담 동행합니다.',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
    tags: ['가업승계', '은퇴간병자산', '패밀리닥터플랜', '절세포트폴리오'],
    bgGradient: 'linear-gradient(145deg, #0f172a 0%, #1e1b4b 60%, #030712 100%)',
    themeKey: 'prestige_dark',
    accentColor: '#818cf8',
    hoursText: '상담 가능 시간: 09:00 ~ 24:00 (연중무휴)',
    isLight: false,
    tag: '다크 글래스'
  },
  {
    id: 'preset_card_04',
    isPreset: true,
    themeName: '클린 미니멀 화이트 (스마트 영타겟)',
    name: '김위라',
    officialTitle: '스마트 재무설계 수석',
    company: '위라클 파이낸셜',
    team: 'MZ 스마트플래닝팀',
    phone: '010-1234-5678',
    email: 'weracle.planner@gmail.com',
    slogan: '복잡한 금융과 보험, 가장 투명하고 객관적인 데이터로 풀어드립니다.',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
    tags: ['보험료다이어트', '사회초년생재테크', '실손점검', '보장분석'],
    bgGradient: 'linear-gradient(145deg, #ffffff 0%, #f1f5f9 100%)',
    themeKey: 'minimal_white',
    accentColor: '#2563eb',
    hoursText: '상담 가능 시간: 09:00 ~ 24:00 (연중무휴)',
    isLight: true,
    tag: '미니멀 화이트'
  }
];

function initVaultStorage() {
  if (!localStorage.getItem(STORAGE_KEYS.COVERS)) {
    localStorage.setItem(STORAGE_KEYS.COVERS, JSON.stringify(DEFAULT_COVERS));
  }
  if (!localStorage.getItem(STORAGE_KEYS.ACTIVE_COVER)) {
    localStorage.setItem(STORAGE_KEYS.ACTIVE_COVER, 'preset_theme_01');
  }

  if (!localStorage.getItem(STORAGE_KEYS.CARDS)) {
    localStorage.setItem(STORAGE_KEYS.CARDS, JSON.stringify(DEFAULT_CARDS));
  }
  if (!localStorage.getItem(STORAGE_KEYS.ACTIVE_CARD)) {
    localStorage.setItem(STORAGE_KEYS.ACTIVE_CARD, 'preset_card_01');
  }
}

function getCoverVault() {
  initVaultStorage();
  try {
    const list = JSON.parse(localStorage.getItem(STORAGE_KEYS.COVERS));
    return (list && list.length > 0) ? list : DEFAULT_COVERS;
  } catch (e) {
    return DEFAULT_COVERS;
  }
}

function saveCoverVault(items) {
  localStorage.setItem(STORAGE_KEYS.COVERS, JSON.stringify(items));
}

function getActiveCover() {
  initVaultStorage();
  const id = localStorage.getItem(STORAGE_KEYS.ACTIVE_COVER) || 'preset_theme_01';
  const vault = getCoverVault();
  return vault.find(c => c.id === id) || vault[0] || DEFAULT_COVERS[0];
}

function setActiveCover(id) {
  localStorage.setItem(STORAGE_KEYS.ACTIVE_COVER, id);
}

function getCardVault() {
  initVaultStorage();
  try {
    const list = JSON.parse(localStorage.getItem(STORAGE_KEYS.CARDS));
    return (list && list.length > 0) ? list : DEFAULT_CARDS;
  } catch (e) {
    return DEFAULT_CARDS;
  }
}

/**
 * 스튜디오 형식(item.state)과 기존 명함 데이터 간의 정규화 어댑터
 */
function normalizeCardData(item) {
  if (!item) return null;
  const st = item.state || {};
  return {
    id: item.id || ('card_' + Date.now()),
    title: item.title || (st.officialTitle ? `${st.name || ''} (${st.officialTitle})` : `${st.name || '디지털'} 명함`),
    name: item.name || st.name || '',
    job: item.job || st.officialTitle || st.job || '',
    comp: item.comp || st.company || st.comp || '',
    slogan: item.slogan || st.quote || st.slogan || '',
    phone: item.phone || st.phone || '',
    email: item.email || st.email || '',
    avatar: item.avatar || st.avatar || st.photoSrc || '',
    tags: item.tags || (Array.isArray(st.tags) ? st.tags.join(', ') : (st.tags || '')),
    cardDesignId: item.cardDesignId || st.cardDesignId || 'design_1',
    stickers: item.stickers || st.stickers || [],
    photoPosX: item.photoPosX !== undefined ? item.photoPosX : (st.photoPosX !== undefined ? st.photoPosX : 50),
    photoPosY: item.photoPosY !== undefined ? item.photoPosY : (st.photoPosY !== undefined ? st.photoPosY : 50),
    photoZoom: item.photoZoom !== undefined ? item.photoZoom : (st.photoZoom !== undefined ? st.photoZoom : 100),
    logoPosX: item.logoPosX !== undefined ? item.logoPosX : (st.logoPosX !== undefined ? st.logoPosX : 50),
    logoPosY: item.logoPosY !== undefined ? item.logoPosY : (st.logoPosY !== undefined ? st.logoPosY : 50),
    logoSize: item.logoSize !== undefined ? item.logoSize : (st.logoSize !== undefined ? st.logoSize : 100),
    updatedAt: item.savedAt || item.updatedAt || new Date().toLocaleDateString('ko-KR'),
    state: st
  };
}

function saveCardVault(items) {
  localStorage.setItem(STORAGE_KEYS.CARDS, JSON.stringify(items));
}

function getActiveCard() {
  initVaultStorage();
  const id = localStorage.getItem(STORAGE_KEYS.ACTIVE_CARD) || 'preset_card_01';
  const vault = getCardVault();
  return vault.find(c => c.id === id) || vault[0] || DEFAULT_CARDS[0];
}

function setActiveCard(id) {
  localStorage.setItem(STORAGE_KEYS.ACTIVE_CARD, id);
}

function showToast(message, type = 'success') {
  let toastContainer = document.getElementById('weracle-toast-container');
  if (!toastContainer) {
    toastContainer = document.createElement('div');
    toastContainer.id = 'weracle-toast-container';
    toastContainer.style.cssText = `
      position: fixed;
      bottom: 24px;
      right: 24px;
      z-index: 99999;
      display: flex;
      flex-direction: column;
      gap: 10px;
      pointer-events: none;
    `;
    document.body.appendChild(toastContainer);
  }

  const toast = document.createElement('div');
  const bg = type === 'success' ? '#10b981' : (type === 'error' ? '#ef4444' : '#0284c7');
  toast.style.cssText = `
    background: ${bg};
    color: white;
    padding: 12px 22px;
    border-radius: 10px;
    font-size: 14px;
    font-weight: 700;
    box-shadow: 0 10px 25px -5px rgba(0,0,0,0.35);
    display: flex;
    align-items: center;
    gap: 8px;
    opacity: 0;
    transform: translateY(15px);
    transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
    pointer-events: auto;
  `;
  toast.innerHTML = `<span>${message}</span>`;
  toastContainer.appendChild(toast);

  requestAnimationFrame(() => {
    toast.style.opacity = '1';
    toast.style.transform = 'translateY(0)';
  });

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(15px)';
    setTimeout(() => toast.remove(), 250);
  }, 2400);
}

initVaultStorage();
