// Global Brightness Detection Helper for High-Contrast Readability
function isDark(hex) {
  if (!hex || typeof hex !== 'string' || !hex.startsWith('#')) return false;
  let r = 0, g = 0, b = 0;
  if (hex.length === 4) {
    r = parseInt(hex[1] + hex[1], 16);
    g = parseInt(hex[2] + hex[2], 16);
    b = parseInt(hex[3] + hex[3], 16);
  } else if (hex.length >= 7) {
    r = parseInt(hex.slice(1, 3), 16);
    g = parseInt(hex.slice(3, 5), 16);
    b = parseInt(hex.slice(5, 7), 16);
  }
  return (r * 299 + g * 587 + b * 114) / 1000 < 130;
}


function getMiniThumbnailSvg(num) {
  num = parseInt(num, 10);
  let inner = '';
  if (num === 1) {
    inner = `
      <rect width="110" height="150" fill="#f8fafc"/>
      <path d="M-10,-20 Q55,90 120,-20 Z" fill="#bae6fd" opacity="0.6"/>
      <rect x="12" y="18" width="30" height="5" rx="2.5" fill="#0284c7" opacity="0.4"/>
      <rect x="12" y="27" width="45" height="7" rx="2" fill="#0f172a"/>
      <rect x="12" y="37" width="35" height="7" rx="2" fill="#0284c7"/>
      <rect x="12" y="90" width="48" height="32" rx="5" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.5"/>
      <rect x="16" y="96" width="30" height="4" rx="2" fill="#0284c7"/>
      <rect x="16" y="104" width="40" height="3" rx="1.5" fill="#94a3b8"/>
      <path d="M68,150 L75,100 Q78,85 92,80 L98,150 Z" fill="#334155" opacity="0.85"/>
      <circle cx="85" cy="68" r="9" fill="#fbcfe8"/>
      <rect x="0" y="142" width="110" height="8" fill="#0f172a"/>
    `;
  } else if (num === 2) {
    inner = `
      <rect width="110" height="150" fill="#ffffff"/>
      <rect width="110" height="58" fill="#0f172a"/>
      <rect x="10" y="12" width="28" height="4" rx="2" fill="#38bdf8"/>
      <rect x="10" y="20" width="48" height="7" rx="2" fill="#ffffff"/>
      <rect x="10" y="30" width="38" height="7" rx="2" fill="#38bdf8"/>
      <rect x="10" y="85" width="48" height="32" rx="4" fill="#f8fafc" stroke="#e2e8f0" stroke-width="1.5"/>
      <rect x="10" y="85" width="3" height="32" fill="#0284c7"/>
      <rect x="16" y="92" width="32" height="4" rx="2" fill="#0f172a"/>
      <rect x="16" y="100" width="38" height="3" rx="1.5" fill="#94a3b8"/>
      <path d="M68,150 L75,100 Q78,85 92,80 L98,150 Z" fill="#334155" opacity="0.85"/>
      <circle cx="85" cy="68" r="9" fill="#fbcfe8"/>
      <rect x="0" y="142" width="110" height="8" fill="#0f172a"/>
    `;
  } else if (num === 3) {
    inner = `
      <rect width="110" height="150" fill="#ffffff"/>
      <polygon points="0,0 110,0 110,50 0,72" fill="#0f172a"/>
      <polygon points="0,71 110,49 110,53 0,75" fill="#0284c7"/>
      <rect x="10" y="14" width="28" height="4" rx="2" fill="rgba(255,255,255,0.3)"/>
      <rect x="10" y="23" width="46" height="7" rx="2" fill="#ffffff"/>
      <rect x="10" y="33" width="36" height="7" rx="2" fill="#38bdf8"/>
      <rect x="10" y="92" width="48" height="30" rx="4" fill="#f8fafc" stroke="#e2e8f0" stroke-width="1.5"/>
      <rect x="15" y="98" width="30" height="4" rx="2" fill="#0f172a"/>
      <rect x="15" y="106" width="38" height="3" rx="1.5" fill="#94a3b8"/>
      <path d="M68,150 L75,100 Q78,85 92,80 L98,150 Z" fill="#334155" opacity="0.85"/>
      <circle cx="85" cy="68" r="9" fill="#fbcfe8"/>
      <rect x="0" y="142" width="110" height="8" fill="#0f172a"/>
    `;
  } else if (num === 4) {
    inner = `
      <rect width="110" height="150" fill="#ffffff"/>
      <rect x="6" y="6" width="98" height="138" rx="12" fill="none" stroke="#e2e8f0" stroke-width="1.5"/>
      <rect x="9" y="9" width="92" height="132" rx="10" fill="none" stroke="#0284c7" stroke-width="1" opacity="0.5"/>
      <rect x="40" y="18" width="30" height="4" rx="2" fill="#bae6fd"/>
      <rect x="25" y="27" width="60" height="6" rx="2" fill="#0f172a"/>
      <rect x="30" y="36" width="50" height="6" rx="2" fill="#0284c7"/>
      <rect x="14" y="90" width="44" height="30" rx="4" fill="#f8fafc" stroke="#e2e8f0" stroke-width="1"/>
      <rect x="18" y="96" width="28" height="4" rx="2" fill="#0284c7"/>
      <path d="M68,150 L75,100 Q78,85 92,80 L98,150 Z" fill="#334155" opacity="0.85"/>
      <circle cx="85" cy="68" r="9" fill="#fbcfe8"/>
      <rect x="0" y="142" width="110" height="8" fill="#0f172a"/>
    `;
  } else if (num === 5) {
    inner = `
      <rect width="110" height="150" fill="#ffffff"/>
      <rect width="110" height="4" fill="#0284c7"/>
      <line x1="10" y1="20" x2="100" y2="20" stroke="#0f172a" stroke-width="1"/>
      <rect x="10" y="12" width="25" height="4" rx="1" fill="#0284c7"/>
      <rect x="10" y="27" width="52" height="7" rx="1.5" fill="#0f172a"/>
      <rect x="10" y="37" width="42" height="7" rx="1.5" fill="#0284c7"/>
      <rect x="10" y="88" width="46" height="32" rx="2" fill="#f8fafc" stroke="#e2e8f0" stroke-width="1"/>
      <rect x="10" y="88" width="2.5" height="32" fill="#0284c7"/>
      <rect x="16" y="94" width="30" height="4" rx="1" fill="#0f172a"/>
      <path d="M68,150 L75,100 Q78,85 92,80 L98,150 Z" fill="#334155" opacity="0.85"/>
      <circle cx="85" cy="68" r="9" fill="#fbcfe8"/>
      <rect x="0" y="142" width="110" height="8" fill="#0f172a"/>
    `;
  } else if (num === 6) {
    inner = `
      <rect width="110" height="150" fill="#0b1120"/>
      <circle cx="85" cy="30" r="35" fill="#0284c7" opacity="0.35"/>
      <circle cx="20" cy="110" r="30" fill="#38bdf8" opacity="0.25"/>
      <rect x="10" y="16" width="30" height="4" rx="2" fill="#38bdf8" opacity="0.6"/>
      <rect x="10" y="25" width="48" height="7" rx="2" fill="#ffffff"/>
      <rect x="10" y="35" width="38" height="7" rx="2" fill="#38bdf8"/>
      <rect x="10" y="88" width="50" height="34" rx="5" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.2)" stroke-width="1"/>
      <rect x="15" y="94" width="30" height="4" rx="2" fill="#38bdf8"/>
      <path d="M68,150 L75,100 Q78,85 92,80 L98,150 Z" fill="#1e293b"/>
      <circle cx="85" cy="68" r="9" fill="#fbcfe8"/>
      <rect x="0" y="142" width="110" height="8" fill="#091426"/>
    `;
  } else if (num === 7) {
    inner = `
      <rect width="110" height="150" fill="#fdfbf7"/>
      <rect x="6" y="6" width="98" height="138" fill="none" stroke="#0284c7" stroke-width="1.5"/>
      <rect x="9" y="9" width="92" height="132" fill="none" stroke="#cbd5e1" stroke-width="1"/>
      <rect x="35" y="16" width="40" height="3" rx="1.5" fill="#0284c7"/>
      <rect x="25" y="24" width="60" height="6" rx="2" fill="#0f172a"/>
      <rect x="30" y="33" width="50" height="6" rx="2" fill="#0284c7"/>
      <rect x="12" y="90" width="46" height="30" rx="3" fill="#ffffff" stroke="#e2e8f0" stroke-width="1"/>
      <rect x="16" y="96" width="28" height="4" rx="2" fill="#0284c7"/>
      <path d="M68,150 L75,100 Q78,85 92,80 L98,150 Z" fill="#334155" opacity="0.85"/>
      <circle cx="85" cy="68" r="9" fill="#fbcfe8"/>
      <rect x="0" y="142" width="110" height="8" fill="#0f172a"/>
    `;
  } else if (num === 8) {
    inner = `
      <rect width="110" height="150" fill="#ffffff"/>
      <rect x="10" y="16" width="24" height="4" rx="2" fill="#e0f2fe"/>
      <rect x="10" y="25" width="48" height="7" rx="2" fill="#0f172a"/>
      <rect x="10" y="35" width="38" height="7" rx="2" fill="#0284c7"/>
      <rect x="10" y="88" width="48" height="32" rx="4" fill="#f8fafc" stroke="#e2e8f0" stroke-width="1.5"/>
      <rect x="15" y="94" width="30" height="4" rx="2" fill="#0284c7"/>
      <path d="M68,150 L75,100 Q78,85 92,80 L98,150 Z" fill="#334155" opacity="0.85"/>
      <circle cx="85" cy="68" r="9" fill="#fbcfe8"/>
      <rect x="0" y="142" width="110" height="8" fill="#0f172a"/>
    `;
  } else if (num === 9) {
    inner = `
      <rect width="110" height="150" fill="#f8fafc"/>
      <path d="M-15,-10 C35,10 60,70 10,95 C-10,105 -25,50 -15,-10 Z" fill="#bae6fd" opacity="0.5"/>
      <circle cx="95" cy="35" r="25" fill="#e0f2fe" opacity="0.6"/>
      <rect x="12" y="18" width="28" height="4" rx="2" fill="#ffffff" stroke="#cbd5e1" stroke-width="0.8"/>
      <rect x="12" y="27" width="48" height="7" rx="2" fill="#0f172a"/>
      <rect x="12" y="37" width="38" height="7" rx="2" fill="#0284c7"/>
      <rect x="12" y="90" width="46" height="32" rx="5" fill="#ffffff" stroke="#e2e8f0" stroke-width="1"/>
      <rect x="16" y="96" width="30" height="4" rx="2" fill="#0284c7"/>
      <path d="M68,150 L75,100 Q78,85 92,80 L98,150 Z" fill="#334155" opacity="0.85"/>
      <circle cx="85" cy="68" r="9" fill="#fbcfe8"/>
      <rect x="0" y="142" width="110" height="8" fill="#0f172a"/>
    `;
  } else if (num === 10) {
    inner = `
      <rect width="110" height="150" fill="#0a0e17"/>
      <rect x="6" y="6" width="98" height="138" fill="none" stroke="#1e293b" stroke-width="1.2"/>
      <rect x="8" y="8" width="94" height="134" fill="none" stroke="#0284c7" stroke-width="0.8" opacity="0.6"/>
      <rect x="12" y="18" width="26" height="3" rx="1.5" fill="#38bdf8"/>
      <rect x="12" y="26" width="48" height="7" rx="2" fill="#ffffff"/>
      <rect x="12" y="36" width="38" height="7" rx="2" fill="#38bdf8"/>
      <rect x="10" y="90" width="48" height="30" rx="3" fill="#111927" stroke="#1e293b" stroke-width="1"/>
      <rect x="10" y="90" width="2" height="30" fill="#0284c7"/>
      <rect x="15" y="96" width="28" height="4" rx="2" fill="#38bdf8"/>
      <path d="M68,150 L75,100 Q78,85 92,80 L98,150 Z" fill="#1e293b"/>
      <circle cx="85" cy="68" r="9" fill="#fbcfe8"/>
      <rect x="0" y="142" width="110" height="8" fill="#05080e"/>
    `;
  } else if (num === 11) {
    inner = `
      <rect width="110" height="150" fill="#f4f8f6"/>
      <circle cx="95" cy="20" r="35" fill="#0284c7" opacity="0.16"/>
      <rect x="10" y="16" width="26" height="4" rx="2" fill="#e0f2fe"/>
      <rect x="10" y="25" width="48" height="7" rx="2" fill="#0f172a"/>
      <rect x="10" y="35" width="38" height="7" rx="2" fill="#0284c7"/>
      <rect x="10" y="90" width="48" height="32" rx="5" fill="#ffffff" stroke="#e2e8f0" stroke-width="1"/>
      <rect x="15" y="96" width="30" height="4" rx="2" fill="#0284c7"/>
      <path d="M68,150 L75,100 Q78,85 92,80 L98,150 Z" fill="#334155" opacity="0.85"/>
      <circle cx="85" cy="68" r="9" fill="#fbcfe8"/>
      <rect x="0" y="142" width="110" height="8" fill="#0f172a"/>
    `;
  } else {
    inner = `
      <rect width="110" height="150" fill="#ffffff"/>
      <rect x="6" y="6" width="98" height="138" fill="none" stroke="#0284c7" stroke-width="1.5"/>
      <rect x="9" y="9" width="92" height="132" fill="none" stroke="#e2e8f0" stroke-width="1"/>
      <rect x="35" y="16" width="40" height="3" rx="1.5" fill="#0284c7"/>
      <rect x="25" y="24" width="60" height="6" rx="2" fill="#0f172a"/>
      <rect x="30" y="33" width="50" height="6" rx="2" fill="#0284c7"/>
      <rect x="12" y="90" width="46" height="30" rx="3" fill="#f8fafc" stroke="#e2e8f0" stroke-width="1"/>
      <rect x="16" y="96" width="28" height="4" rx="2" fill="#0284c7"/>
      <path d="M68,150 L75,100 Q78,85 92,80 L98,150 Z" fill="#334155" opacity="0.85"/>
      <circle cx="85" cy="68" r="9" fill="#fbcfe8"/>
      <rect x="0" y="142" width="110" height="8" fill="#0f172a"/>
    `;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 150" style="width:100%; height:auto; display:block; border-radius:4px; overflow:hidden;">${inner}</svg>`;
}


// =========================================================================
// WERACLE DESIGN STUDIO (SUPER-SIMPLE CANVA STYLE)
// =========================================================================

// 6 Theme Color Palettes
const COLOR_PALETTES = [
  { name: '소프트 스카이', main: '#38bdf8', accent: '#0284c7' },
  { name: '파우더 핑크', main: '#f472b6', accent: '#fb7185' },
  { name: '세이지 민트', main: '#2dd4bf', accent: '#0d9488' },
  { name: '라벤더 미스트', main: '#a78bfa', accent: '#8b5cf6' },
  { name: '피치 살구', main: '#fb923c', accent: '#ea580c' },
  { name: '버터 크림', main: '#facc15', accent: '#ca8a04' },
  { name: '더스티 로즈', main: '#fb7185', accent: '#e11d48' },
  { name: '소프트 인디고', main: '#818cf8', accent: '#4f46e5' },
  { name: '소프트 오트밀', main: '#a8a29e', accent: '#78716c' },
  { name: '아이스 사이언', main: '#22d3ee', accent: '#0891b2' },
  { name: '올리브 그린', main: '#a3e635', accent: '#65a30d' },
  { name: '위라클 시그니처', main: '#0284c7', accent: '#38bdf8' }
];

const THEME_STYLES = [
  { id: 'signature', name: '시그니처 사선형', desc: '세련된 투톤 사선 배너 & 입체 인물 누끼' },
  { id: 'magazine', name: '매거진 화보형', desc: '전면 화보 배경 & 글래스모피즘 카드' },
  { id: 'clean', name: '심플 모던형', desc: '여백의 미와 신뢰감을 주는 미니멀 레이아웃' }
];

function getCleanSuitSvgUrl() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 700">
    <defs>
      <linearGradient id="suitGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#374151"/><stop offset="55%" stop-color="#1f2937"/><stop offset="100%" stop-color="#111827"/></linearGradient>
      <linearGradient id="skinGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fde2cc"/><stop offset="100%" stop-color="#f3c6a5"/></linearGradient>
      <linearGradient id="tieGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1e3a8a"/><stop offset="100%" stop-color="#0f172a"/></linearGradient>
    </defs>
    <rect width="520" height="700" fill="#e2e8f0"/>
    <path d="M75 700 L95 420 Q105 345 185 322 L260 305 L335 322 Q415 345 425 420 L445 700 Z" fill="url(#suitGrad)"/>
    <polygon points="215,312 305,312 260,475" fill="#ffffff"/>
    <polygon points="248,342 272,342 278,468 260,492 242,468" fill="url(#tieGrad)"/>
    <polygon points="244,325 276,325 268,346 252,346" fill="#172554"/>
    <polygon points="212,312 168,385 248,485 256,455" fill="#27303f"/>
    <polygon points="308,312 352,385 272,485 264,455" fill="#27303f"/>
    <path d="M115 525 Q260 485 395 530 L405 620 Q260 595 110 618 Z" fill="#262f3d" stroke="#111827" stroke-width="3"/>
    <rect x="332" y="516" width="16" height="48" rx="4" fill="#ffffff" transform="rotate(-12 332 516)"/>
    <rect x="228" y="242" width="64" height="82" rx="24" fill="#eab693"/>
    <path d="M214 304 L260 338 L306 304 L296 342 L260 356 L224 342 Z" fill="#f8fafc"/>
    <path d="M192 162 Q192 88 260 88 Q328 88 328 162 L324 218 Q320 278 260 282 Q200 278 196 218 Z" fill="url(#skinGrad)"/>
    <ellipse cx="192" cy="192" rx="12" ry="22" fill="#f1bfa0"/>
    <ellipse cx="328" cy="192" rx="12" ry="22" fill="#f1bfa0"/>
    <path d="M186 172 Q178 102 225 78 Q268 58 314 82 Q344 102 334 172 Q325 130 296 118 Q255 106 214 124 Q195 136 186 172 Z" fill="#1e1b18"/>
    <path d="M216 164 Q232 157 246 163" stroke="#292524" stroke-width="4.5" stroke-linecap="round" fill="none"/>
    <path d="M274 163 Q288 157 304 164" stroke="#292524" stroke-width="4.5" stroke-linecap="round" fill="none"/>
    <ellipse cx="232" cy="180" rx="7" ry="5.5" fill="#1c1917"/>
    <ellipse cx="288" cy="180" rx="7" ry="5.5" fill="#1c1917"/>
  </svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}

// -------------------------------------------------------------------------
// Global State & Default Templates
// -------------------------------------------------------------------------
let currentMode = 'cover';
let currentTool = 'bg'; // 'bg' | 'text' | 'photo' | 'logo' | 'profile' | 'vault'
let currentZoom = 1.0;
let launcherMode = 'cover'; // 'cover' | 'card'
let isPlannerEditUnlocked = false; // 마이페이지 연동 정보 직접 수정 활성화 여부
let isClientEditUnlocked = false;  // 파일 연동 고객명 직접 수정 활성화 여부

// 5 Curated Background Presets (배경에 따라 어울리는 제목과 문구 추천 내용이 자동 연동)
// 12 Curated Background Presets (순수 디자인 구조 12종)
const BACKGROUND_PRESETS = [
  {
    id: 'design_01',
    name: '디자인 01',
    desc: '소프트 아치 프레임 & 포근한 상단 곡선',
    themeStyle: 'design_01',
    mainColor: '#0284c7',
    accentColor: '#38bdf8'
  },
  {
    id: 'design_02',
    name: '디자인 02',
    desc: '헤더 블록 & 모던 테크니컬 그리드',
    themeStyle: 'design_02',
    mainColor: '#0f172a',
    accentColor: '#38bdf8'
  },
  {
    id: 'design_03',
    name: '디자인 03',
    desc: '위라클 시그니처 사선 투톤 밴드',
    themeStyle: 'design_03',
    mainColor: '#113f67',
    accentColor: '#0284c7'
  },
  {
    id: 'design_04',
    name: '디자인 04',
    desc: '모던 더블 아치 대칭 프레임',
    themeStyle: 'design_04',
    mainColor: '#0284c7',
    accentColor: '#38bdf8'
  },
  {
    id: 'design_05',
    name: '디자인 05',
    desc: '스위스 모더니즘 라인 그리드',
    themeStyle: 'design_05',
    mainColor: '#0284c7',
    accentColor: '#0f172a'
  },
  {
    id: 'design_06',
    name: '디자인 06',
    desc: '글래스모피즘 네오테크 아크릴',
    themeStyle: 'design_06',
    mainColor: '#0284c7',
    accentColor: '#38bdf8'
  },
  {
    id: 'design_07',
    name: '디자인 07',
    desc: '클래식 보증서 정밀 더블 보더',
    themeStyle: 'design_07',
    mainColor: '#0284c7',
    accentColor: '#cbd5e1'
  },
  {
    id: 'design_08',
    name: '디자인 08',
    desc: '핀테크 슬림 인포 카드 스택',
    themeStyle: 'design_08',
    mainColor: '#0284c7',
    accentColor: '#f0f9ff'
  },
  {
    id: 'design_09',
    name: '디자인 09',
    desc: '스칸디 페블 조약돌 유기적 곡선',
    themeStyle: 'design_09',
    mainColor: '#0284c7',
    accentColor: '#bae6fd'
  },
  {
    id: 'design_10',
    name: '디자인 10',
    desc: '다크 럭셔리 매트 핀스트라이프',
    themeStyle: 'design_10',
    mainColor: '#0a0e17',
    accentColor: '#38bdf8'
  },
  {
    id: 'design_11',
    name: '디자인 11',
    desc: '보태니컬 내추럴 실루엣 배경',
    themeStyle: 'design_11',
    mainColor: '#0284c7',
    accentColor: '#e0f2fe'
  },
  {
    id: 'design_12',
    name: '디자인 12',
    desc: '부티크 컬렉션 더블 프레임',
    themeStyle: 'design_12',
    mainColor: '#0284c7',
    accentColor: '#e2e8f0'
  }
];

const DEFAULT_COVER_TEMPLATE = {
  themeStyle: 'design_01',
  bgColor: '#ffffff',
  elementColor: '#0284c7',
  accentColor: '#38bdf8',
  mainColor: '#0284c7',

  // 1. 대제목
  headline: '보장분석\n제안서',
  headlineSize: 56,
  headlineColor: '#0f172a',

  // 2. 고객명
  clientName: '고객님',
  clientSub: '고객님의 건강한 삶을 위한',
  clientSize: 13,
  clientColor: '#113f67',

  // 3. 다짐/슬로건
  sloganTitle: '정직과 신뢰의 금융 파트너',
  sloganBody: '고객님의 건강과 자산을 지키는 든든한 평생 파트너.\n좋은 보장으로 고객님 신뢰에 보답하겠습니다.',
  showSloganBox: true,
  sloganSize: 12.5,
  sloganColor: '#ffffff',

  // 3-2. 분석내용 정리 (체크리스트 박스)
  showSummaryBox: true,
  summaryItems: '보험사 출신 손해사정 경력\n후유장해 판정 수십 건 경험\n실손 및 진단비 수령 노하우 보유',
  summarySize: 15,
  summaryCheckColor: '#3b82f6',

  // 4. 설계사 정보
  plannerName: '설계사',
  plannerRole: '수석 컨설턴트',
  plannerPhone: '010-1234-5678',
  plannerOrg: '위라클 파이낸셜',

  // 5. 사진 & 로고
  showPhoto: true,
  photoUrl: getCleanSuitSvgUrl(),
  photoSize: 100, // 40 ~ 220
  photoFlip: false,

  showLogo: true,
  logoUrl: '',
  logoSize: 42,

  // 6. 위치 오프셋 (캔버스 실시간 이동 좌표)
  positions: {
    headline: { x: 0, y: 0 },
    client: { x: 0, y: 0 },
    slogan: { x: 0, y: 0 },
    summary: { x: 0, y: 0 },
    photo: { x: 0, y: 0 },
    logo: { x: 0, y: 0 },
    planner: { x: 0, y: 0 }
  }
};

let coverState = JSON.parse(JSON.stringify(DEFAULT_COVER_TEMPLATE));


// -------------------------------------------------------------------------
// DIGITAL BUSINESS CARD (디지털명함 랜딩페이지) 6대 마스터 디자인 & 상태 모델
// -------------------------------------------------------------------------
const CARD_PRESETS = [
  {
    id: 'card_01',
    name: '디자인 01',
    desc: '클래식 리틀리 (공식 홈페이지 기본형, 대형 프로필 히어로)',
    bgColor: '#f6f5ef',
    elementColor: '#ffffff',
    accentColor: '#f97316'
  },
  {
    id: 'card_02',
    name: '디자인 02',
    desc: '모던 미니멀 서클 아바타 & 센터 얼라인',
    bgColor: '#ffffff',
    elementColor: '#f8fafc',
    accentColor: '#0284c7'
  },
  {
    id: 'card_03',
    name: '디자인 03',
    desc: '다크 럭셔리 VIP 컨설턴트 (글래스모피즘)',
    bgColor: '#0f172a',
    elementColor: '#1e293b',
    accentColor: '#38bdf8'
  },
  {
    id: 'card_04',
    name: '디자인 04',
    desc: '핀테크 가로형 인포 카드 스택',
    bgColor: '#f1f5f9',
    elementColor: '#ffffff',
    accentColor: '#10b981'
  },
  {
    id: 'card_05',
    name: '디자인 05',
    desc: '소프트 파스텔 웜크림 & 라운드 필',
    bgColor: '#fdfbf7',
    elementColor: '#ffffff',
    accentColor: '#fb923c'
  },
  {
    id: 'card_06',
    name: '디자인 06',
    desc: '네오 테크니컬 볼드 & 상태 배지',
    bgColor: '#0a0e17',
    elementColor: '#111827',
    accentColor: '#8b5cf6'
  }
];

const DEFAULT_CARD_TEMPLATE = {
  cardDesignId: 'card_01',
  bgColor: '#f6f5ef',
  elementColor: '#ffffff',
  accentColor: '#f97316',

  // 1. 상단 브랜딩 바
  brandTitle: '디지털 명함',
  brandSub: '내 삶의 든든한',
  brandSparkle: '✨',

  // 2. 프로필 히어로
  name: '설계사',
  officialTitle: '지사장 / 수석 컨설턴트',
  company: '위라클 파이낸셜',
  team: 'VIP 프라이빗센터',
  avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80',
  avatarPosition: 'center 15%',
  avatarHeight: 580,
  photoPosX: 50,
  photoPosY: 15,
  photoZoom: 100,
  showLogo: true,
  logoUrl: '',
  logoSize: 42,
  logoPosX: 86,
  logoPosY: 4,
  stickers: [
    { id: 'st_1', text: '👑 VIP', x: 82, y: 16, font: 'sans', bg: 'linear-gradient(135deg, #facc15, #eab308)', color: '#0f172a', border: '#fef08a' }
  ],
  stickerBgShape: 'diecut',
  stickerBgOpacity: 95,

  // 3. 문구 & 태그
  tags: ['보험분석 전문가', '보장 리모델링 컨설턴트', '3대질병케어', 'VIP자산관리'],
  slogan: '고객님의 든든한 내일을 위해, 오늘부터 빈틈없는 보장을 설계합니다.',

  // 4. 바로가기 6종 버튼 (버튼 이름 & 연결값)
  phoneLabel: '전화',
  phone: '010-1234-5678',
  smsLabel: '문자',
  sms: '010-1234-5678',
  instagramLabel: '인스타',
  instagram: 'https://instagram.com',
  kakaoLabel: '오픈카톡',
  kakao: 'https://open.kakao.com',
  imageCardLabel: '이미지명함',
  website: '',
  websiteLabel: '홈페이지',
  consultUrl: '',

  // 5. 상담 시간 & 예약 안내
  hoursText: '상담 가능 시간: 09:00 ~ 24:00 (연중무휴)',
  noticeDetail: '부재중일 경우 문자나 오픈카카오톡을 남겨주시면 가장 신속히 보장 진단 및 피드백을 전달해 드리겠습니다.',
  consultBtnText: '보험 상담 예약하기'
};

let cardState = JSON.parse(JSON.stringify(DEFAULT_CARD_TEMPLATE));


// -------------------------------------------------------------------------
// Digital Card State Update Functions (Preserve Drawer Scroll)
// -------------------------------------------------------------------------


function handleCardLogoUpload(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    const dataUrl = e.target.result;
    cardState.logoUrl = dataUrl;
    cardState.showLogo = true;
    renderToolDrawer();
    renderCardCanvas();
    showToast('회사 로고가 업로드되어 실시간 반영되었습니다.');
  };
  reader.readAsDataURL(file);
}

function getCardLogoHtml(c, fallbackTop = null, fallbackRight = null) {
  if (!c.showLogo || !c.logoUrl) return '';
  const size = c.logoSize || 36;
  const x = c.logoPosX !== undefined ? c.logoPosX : (fallbackRight !== null ? (100 - fallbackRight) : 86);
  const y = c.logoPosY !== undefined ? c.logoPosY : (fallbackTop !== null ? fallbackTop : 4);
  return `
    <div id="cardLogoOverlay" class="card-logo-overlay" title="마우스로 잡고 원하는 위치로 이동해보세요"
         style="position:absolute; left:${x}%; top:${y}%; transform:translate(-50%, -50%); z-index:25; cursor:grab; touch-action:none; display:flex; align-items:center; justify-content:center; padding:4px;">
      <img src="${c.logoUrl}" draggable="false" style="height:${size}px; max-width:110px; object-fit:contain; filter:drop-shadow(1.5px 0 0 #ffffff) drop-shadow(-1.5px 0 0 #ffffff) drop-shadow(0 1.5px 0 #ffffff) drop-shadow(0 -1.5px 0 #ffffff) drop-shadow(0 0 2px #ffffff) drop-shadow(0 0 5px rgba(255,255,255,0.95)) drop-shadow(0 2px 6px rgba(0,0,0,0.3)); display:block; pointer-events:none;" />
    </div>
  `;
}

function getCardStickersHtml(c) {
  const list = c.stickers || [];
  if (list.length === 0) return '';
  const sShape = c.stickerBgShape || 'diecut';
  const sOpacity = c.stickerBgOpacity !== undefined ? c.stickerBgOpacity : 95;
  const sAlpha = sOpacity / 100;

  return `
    <div id="cardStickersLayer" class="card-stickers-layer" style="position:absolute; inset:0; pointer-events:none; z-index:20;">
      ${list.map((item, idx) => {
        const text = typeof item === 'string' ? item : item.text;
        const x = item.x !== undefined ? item.x : (20 + (idx % 3) * 30);
        const y = item.y !== undefined ? item.y : (20 + Math.floor(idx / 3) * 35);
        const isSingleEmoji = (Array.from(text).length <= 2 && /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u.test(text));
        
        let styleStr = `position:absolute; left:${x}%; top:${y}%; transform:translate(-50%, -50%); cursor:grab; pointer-events:auto; touch-action:none; user-select:none; z-index:22;`;
        
        if (isSingleEmoji && sShape === 'diecut') {
          styleStr += `font-size:32px; line-height:1; filter:drop-shadow(2px 0 0 rgba(255,255,255,${sAlpha})) drop-shadow(-2px 0 0 rgba(255,255,255,${sAlpha})) drop-shadow(0 2px 0 rgba(255,255,255,${sAlpha})) drop-shadow(0 -2px 0 rgba(255,255,255,${sAlpha})) drop-shadow(0 4px 10px rgba(0,0,0,0.35));`;
        } else if (isSingleEmoji) {
          styleStr += `font-size:26px; line-height:1; padding:6px; border-radius:50%; background:rgba(255,255,255,${sAlpha}); border:2.5px solid rgba(255,255,255,0.95); box-shadow:0 6px 16px rgba(0,0,0,0.18); display:inline-flex; align-items:center; justify-content:center;`;
        } else {
          const bg = item.bg || `rgba(255,255,255,${sAlpha})`;
          const color = item.color || '#0f172a';
          const border = item.border || 'rgba(255,255,255,0.95)';
          const font = item.font === 'myeongjo' ? "'Nanum Myeongjo', serif" : item.font === 'black' ? "'Black Han Sans', sans-serif" : item.font === 'gaegu' ? "'Gaegu', cursive" : "'Pretendard', sans-serif";
          styleStr += `padding:5px 12px; border-radius:20px; background:${bg}; color:${color}; border:1.5px solid ${border}; font-size:12px; font-weight:800; font-family:${font}; box-shadow:0 4px 14px rgba(0,0,0,0.18); display:inline-flex; align-items:center; white-space:nowrap;`;
        }

        return `
          <div class="card-sticker-item ${isSingleEmoji ? 'card-sticker-emoji' : 'card-sticker-text'}" 
               data-sticker-idx="${idx}"
               title="마우스로 드래그하여 원하는 위치로 이동해보세요 (${text})"
               style="${styleStr}">
            ${text}
          </div>
        `;
      }).join('')}
    </div>
  `;
}

// -------------------------------------------------------------------------
// Interactive Controls for Photo Pan, Moveable Logo, Stickers
// -------------------------------------------------------------------------
function getCardAvatarTransform(c) {
  const zoom = Math.max(100, Number(c.photoZoom) || 100);
  return `scale(${zoom / 100})`;
}

function getCardAvatarOrigin(c) {
  const px = (c.photoPosX !== undefined && c.photoPosX !== null) ? Number(c.photoPosX) : 50;
  const py = (c.photoPosY !== undefined && c.photoPosY !== null) ? Number(c.photoPosY) : 15;
  return `${px}% ${py}%`;
}

function applyCardAvatarTransformToDOM() {
  const img = document.getElementById('cardAvatarImg');
  if (!img) return;
  const origin = getCardAvatarOrigin(cardState);
  img.style.objectPosition = origin;
  img.style.transformOrigin = origin;
  img.style.transform = getCardAvatarTransform(cardState);
}

function getCardPhotoMetrics() {
  const img = document.getElementById('cardAvatarImg');
  const hero = document.getElementById('cardPhotoHero');
  if (!img || !hero) return null;
  const rect = hero.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  const W = rect.width;
  const H = rect.height;
  const nw = img.naturalWidth || W;
  const nh = img.naturalHeight || H;
  const imgRatio = nw / nh;
  const boxRatio = W / H;
  const isAutoHeight = (cardState.cardDesignId === 'card_02' || cardState.cardDesignId === 'card_05');
  const rw = isAutoHeight ? W : ((imgRatio > boxRatio) ? H * imgRatio : W);
  const rh = isAutoHeight ? H : ((imgRatio < boxRatio) ? W / imgRatio : H);
  const scale = Math.max(100, Number(cardState.photoZoom) || 100) / 100;
  return {
    W, H, rw, rh, scale, isAutoHeight,
    slackX: Math.max(0, rw * scale - W),
    slackY: Math.max(0, rh * scale - H)
  };
}

function ensureCardPhotoSlack(axis) {
  const m = getCardPhotoMetrics();
  if (!m) return;

  let targetZoom = Math.max(100, Number(cardState.photoZoom) || 100);
  const minRatio = 0.50; // 최소 프레임 크기의 50% 이상 이동 여유 보장 (1~6번 모두 동일하게 자유로운 이동)

  if ((axis === 'x' || axis === 'both') && m.slackX < m.W * 0.45) {
    const neededX = Math.ceil(((m.W * (1 + minRatio)) / m.rw) * 100);
    targetZoom = Math.max(targetZoom, Math.min(165, neededX));
  }
  if ((axis === 'y' || axis === 'both') && m.slackY < m.H * 0.45) {
    const neededY = Math.ceil(((m.H * (1 + minRatio)) / m.rh) * 100);
    targetZoom = Math.max(targetZoom, Math.min(165, neededY));
  }

  if (targetZoom > (Number(cardState.photoZoom) || 100)) {
    cardState.photoZoom = targetZoom;
    const lblZ = document.getElementById('lblCardPhotoZoom');
    const rZ = document.getElementById('rangeCardPhotoZoom');
    if (lblZ) lblZ.innerText = targetZoom + '%';
    if (rZ) rZ.value = targetZoom;
  }
}

function updateCardPhotoPos(x, y, axis = null) {
  if (axis) ensureCardPhotoSlack(axis);
  cardState.photoPosX = Math.max(0, Math.min(100, Math.round(Number(x))));
  cardState.photoPosY = Math.max(0, Math.min(100, Math.round(Number(y))));
  const lblX = document.getElementById('lblCardPhotoX');
  const lblY = document.getElementById('lblCardPhotoY');
  if (lblX) lblX.innerText = cardState.photoPosX + '%';
  if (lblY) lblY.innerText = cardState.photoPosY + '%';
  const rangeX = document.getElementById('rangeCardPhotoX');
  const rangeY = document.getElementById('rangeCardPhotoY');
  if (rangeX) rangeX.value = cardState.photoPosX;
  if (rangeY) rangeY.value = cardState.photoPosY;
  applyCardAvatarTransformToDOM();
}

function panCardPhoto(dx, dy) {
  const curX = cardState.photoPosX !== undefined ? cardState.photoPosX : 50;
  const curY = cardState.photoPosY !== undefined ? cardState.photoPosY : 15;
  const axis = (dx !== 0 && dy !== 0) ? 'both' : (dx !== 0 ? 'x' : 'y');
  updateCardPhotoPos(curX + dx, curY + dy, axis);
}

function resetCardPhotoPosition() {
  cardState.photoPosX = 50;
  cardState.photoPosY = 15;
  cardState.photoZoom = 100;
  const lblX = document.getElementById('lblCardPhotoX');
  const lblY = document.getElementById('lblCardPhotoY');
  const lblZ = document.getElementById('lblCardPhotoZoom');
  const rX = document.getElementById('rangeCardPhotoX');
  const rY = document.getElementById('rangeCardPhotoY');
  const rZ = document.getElementById('rangeCardPhotoZoom');
  if (lblX) lblX.innerText = '50%';
  if (lblY) lblY.innerText = '15%';
  if (lblZ) lblZ.innerText = '100%';
  if (rX) rX.value = 50;
  if (rY) rY.value = 15;
  if (rZ) rZ.value = 100;
  applyCardAvatarTransformToDOM();
}

function updateCardPhotoZoom(zoom) {
  cardState.photoZoom = Math.max(100, parseInt(zoom, 10) || 100);
  const lbl = document.getElementById('lblCardPhotoZoom');
  if (lbl) lbl.innerText = cardState.photoZoom + '%';
  applyCardAvatarTransformToDOM();
}

function updateCardLogoPos(x, y) {
  cardState.logoPosX = Math.max(0, Math.min(100, Math.round(Number(x))));
  cardState.logoPosY = Math.max(0, Math.min(100, Math.round(Number(y))));
  const lblX = document.getElementById('lblCardLogoX');
  const lblY = document.getElementById('lblCardLogoY');
  if (lblX) lblX.innerText = cardState.logoPosX + '%';
  if (lblY) lblY.innerText = cardState.logoPosY + '%';
  const logo = document.getElementById('cardLogoOverlay');
  if (logo) {
    logo.style.left = cardState.logoPosX + '%';
    logo.style.top = cardState.logoPosY + '%';
  }
}

function setCardLogoPreset(preset) {
  if (preset === 'top-left') {
    cardState.logoPosX = 16; cardState.logoPosY = 4;
  } else if (preset === 'top-right') {
    cardState.logoPosX = 84; cardState.logoPosY = 4;
  } else if (preset === 'bottom-left') {
    cardState.logoPosX = 16; cardState.logoPosY = 88;
  } else if (preset === 'bottom-right') {
    cardState.logoPosX = 84; cardState.logoPosY = 88;
  } else if (preset === 'top-center') {
    cardState.logoPosX = 50; cardState.logoPosY = 4;
  }
  renderToolDrawer();
  renderCardCanvas();
}

function updateCardLogoSize(size) {
  cardState.logoSize = parseInt(size, 10) || 36;
  const lbl = document.getElementById('lblCardLogoSize');
  if (lbl) lbl.innerText = cardState.logoSize + 'px';
  renderCardCanvas();
}

function addCardSticker(text, bg = null, color = null, border = null, font = 'sans') {
  if (!cardState.stickers) cardState.stickers = [];
  if (cardState.stickers.length >= 8) {
    showToast('스티커는 최대 8개까지 부착할 수 있습니다.');
    return;
  }
  const id = 'st_' + Date.now();
  const idx = cardState.stickers.length;
  const defaultPositions = [
    { x: 80, y: 15 },
    { x: 20, y: 15 },
    { x: 80, y: 75 },
    { x: 20, y: 75 },
    { x: 50, y: 20 },
    { x: 50, y: 80 }
  ];
  const pos = defaultPositions[idx % defaultPositions.length];
  cardState.stickers.push({
    id,
    text,
    x: pos.x,
    y: pos.y,
    font,
    bg,
    color,
    border
  });
  renderToolDrawer();
  renderCardCanvas();
  showToast(`'${text}' 요소가 추가되었습니다. 마우스로 원하는 위치로 이동해보세요!`);
}

function removeCardSticker(index) {
  if (!cardState.stickers) return;
  cardState.stickers.splice(index, 1);
  renderToolDrawer();
  renderCardCanvas();
  showToast('스티커가 삭제되었습니다.');
}

function clearCardStickers() {
  if (!confirm('모든 스티커를 삭제하시겠습니까?')) return;
  cardState.stickers = [];
  renderToolDrawer();
  renderCardCanvas();
  showToast('모든 스티커가 삭제되었습니다.');
}

function setCardStickerPosPreset(index, preset) {
  if (!cardState.stickers || !cardState.stickers[index]) return;
  const st = cardState.stickers[index];
  if (preset === 'top-left') { st.x = 20; st.y = 15; }
  else if (preset === 'top-right') { st.x = 80; st.y = 15; }
  else if (preset === 'bottom-left') { st.x = 20; st.y = 80; }
  else if (preset === 'bottom-right') { st.x = 80; st.y = 80; }
  else if (preset === 'center') { st.x = 50; st.y = 45; }
  renderToolDrawer();
  renderCardCanvas();
}

function updateCardStickerSettings(shape, opacity) {
  if (shape !== undefined) cardState.stickerBgShape = shape;
  if (opacity !== undefined) cardState.stickerBgOpacity = parseInt(opacity, 10);
  renderToolDrawer();
  renderCardCanvas();
}

let curCustomStickerFont = 'sans';
let curCustomStickerBg = 'linear-gradient(135deg, #facc15, #eab308)';
let curCustomStickerColor = '#0f172a';
let curCustomStickerBorder = '#fef08a';

function setCustomStickerFont(font) {
  curCustomStickerFont = font;
  document.querySelectorAll('.btn-font-chip').forEach(b => {
    b.style.borderColor = b.dataset.font === font ? '#0284c7' : '#cbd5e1';
    b.style.background = b.dataset.font === font ? '#e0f2fe' : '#ffffff';
    b.style.color = b.dataset.font === font ? '#0284c7' : '#334155';
  });
}

function setCustomStickerColors(bg, color, border) {
  curCustomStickerBg = bg;
  curCustomStickerColor = color;
  curCustomStickerBorder = border;
  showToast('스티커 색상이 선택되었습니다.');
}

function addCustomStickerFromInput() {
  const input = document.getElementById('inputCustomStickerText');
  const text = input ? input.value.trim() : '';
  if (!text) {
    showToast('스티커 문구를 입력해주세요.');
    return;
  }
  addCardSticker(text, curCustomStickerBg, curCustomStickerColor, curCustomStickerBorder, curCustomStickerFont);
}

function handleCardAvatarUpload(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    const dataUrl = e.target.result;
    cardState.avatarUrl = dataUrl;
    renderToolDrawer();
    renderCardCanvas();
    showToast('프로필 사진이 업로드되어 실시간 반영되었습니다.');
  };
  reader.readAsDataURL(file);
}


function updateCardAvatarHeight(height) {
  const drawerBody = document.querySelector('.drawer-body');
  const savedScroll = drawerBody ? drawerBody.scrollTop : 0;

  cardState.avatarHeight = parseInt(height, 10) || 580;
  renderToolDrawer();
  renderCardCanvas();

  const newDrawerBody = document.querySelector('.drawer-body');
  if (newDrawerBody) newDrawerBody.scrollTop = savedScroll;
}

function updateCardAvatarPosition(pos) {
  const drawerBody = document.querySelector('.drawer-body');
  const savedScroll = drawerBody ? drawerBody.scrollTop : 0;

  cardState.avatarPosition = pos;
  renderToolDrawer();
  renderCardCanvas();

  const newDrawerBody = document.querySelector('.drawer-body');
  if (newDrawerBody) newDrawerBody.scrollTop = savedScroll;
}

function updateCardDesign(designId) {
  const drawerBody = document.querySelector('.drawer-body');
  const savedScroll = drawerBody ? drawerBody.scrollTop : 0;

  cardState.cardDesignId = designId;
  const preset = CARD_PRESETS.find(p => p.id === designId);
  if (preset) {
    cardState.bgColor = preset.bgColor;
    cardState.elementColor = preset.elementColor;
    cardState.accentColor = preset.accentColor;
  }

  renderToolDrawer();
  renderCardCanvas();

  const newDrawerBody = document.querySelector('.drawer-body');
  if (newDrawerBody) newDrawerBody.scrollTop = savedScroll;
}

function updateCardBgColor(color) {
  const drawerBody = document.querySelector('.drawer-body');
  const savedScroll = drawerBody ? drawerBody.scrollTop : 0;

  cardState.bgColor = color;
  renderToolDrawer();
  renderCardCanvas();

  const newDrawerBody = document.querySelector('.drawer-body');
  if (newDrawerBody) newDrawerBody.scrollTop = savedScroll;
}

function updateCardElementColor(color) {
  const drawerBody = document.querySelector('.drawer-body');
  const savedScroll = drawerBody ? drawerBody.scrollTop : 0;

  cardState.elementColor = color;
  renderToolDrawer();
  renderCardCanvas();

  const newDrawerBody = document.querySelector('.drawer-body');
  if (newDrawerBody) newDrawerBody.scrollTop = savedScroll;
}

function updateCardAccentColor(color) {
  const drawerBody = document.querySelector('.drawer-body');
  const savedScroll = drawerBody ? drawerBody.scrollTop : 0;

  cardState.accentColor = color;
  renderToolDrawer();
  renderCardCanvas();

  const newDrawerBody = document.querySelector('.drawer-body');
  if (newDrawerBody) newDrawerBody.scrollTop = savedScroll;
}

function applyCard3ColorPreset(bg, el, ac) {
  const drawerBody = document.querySelector('.drawer-body');
  const savedScroll = drawerBody ? drawerBody.scrollTop : 0;

  cardState.bgColor = bg;
  cardState.elementColor = el;
  cardState.accentColor = ac;
  renderToolDrawer();
  renderCardCanvas();

  const newDrawerBody = document.querySelector('.drawer-body');
  if (newDrawerBody) newDrawerBody.scrollTop = savedScroll;
}

function updateCardField(key, val) {
  cardState[key] = val;
  renderCardCanvas();
}

function updateCardTags(tagsStr) {
  cardState.tags = tagsStr.split(',').map(t => t.trim().replace(/^#/, '')).filter(Boolean);
  renderCardCanvas();
}

function saveCardToVault() {
  try {
    const raw = localStorage.getItem('weracle_card_vault_v2');
    const list = raw ? JSON.parse(raw) : [];
    const item = {
      id: 'card_' + Date.now(),
      savedAt: new Date().toISOString(),
      name: cardState.name || '디지털명함',
      title: cardState.officialTitle || '수석 컨설턴트',
      designId: cardState.cardDesignId,
      state: JSON.parse(JSON.stringify(cardState))
    };
    list.unshift(item);
    if (typeof setActiveCard === 'function') { setActiveCard(item.id); }
    if (typeof saveCardVaultToCloud === 'function') { saveCardVaultToCloud(list); } else { localStorage.setItem('weracle_card_vault_v2', JSON.stringify(list)); }
    showToast('디지털명함이 보관함에 안전하게 저장되었습니다.');
    if (currentTool === 'vault') renderToolDrawer();
  } catch (e) {
    if (e && (e.name === 'QuotaExceededError' || e.code === 22 || e.code === 1014)) {
      alert('브라우저 저장 공간(5MB)이 초과되었습니다. 불필요한 보관함 항목을 정리해 주시거나 사진 크기를 줄여주세요.');
    } else {
      showToast('저장 중 오류가 발생했습니다.');
    }
  }
}

function loadCardFromVault(idx) {
  try {
    const list = (typeof getCardVault === 'function') ? getCardVault() : (JSON.parse(localStorage.getItem('weracle_card_vault_v2') || '[]'));
    if (list[idx]) {
      const item = list[idx];
      cardState = Object.assign({}, DEFAULT_CARD_TEMPLATE, item.state || item);
      if (typeof setActiveCard === 'function') { setActiveCard(item.id); }
      renderToolDrawer();
      renderCardCanvas();
      showToast('보관함에서 명함을 불러왔습니다.');
    }
  } catch (e) {}
}

function deleteCardFromVault(idx) {
  if (!confirm('이 디지털명함을 보관함에서 삭제하시겠습니까?')) return;
  try {
    const list = (typeof getCardVault === 'function') ? getCardVault() : [];
    if (!Array.isArray(list) || idx < 0 || idx >= list.length) return;
    list.splice(idx, 1);
    if (typeof saveCardVault === 'function') {
      saveCardVault(list, true);
    } else {
      localStorage.setItem('weracle_card_vault_v2', JSON.stringify(list));
      localStorage.setItem('weracle_digital_cards', JSON.stringify(list));
      if (typeof saveCardVaultToCloud === 'function') {
        saveCardVaultToCloud(list);
      }
    }
    showToast('선택한 명함이 보관함에서 삭제되었습니다.');
    if (currentTool === 'vault') renderToolDrawer();
  } catch (e) {
    console.error('Delete card error:', e);
  }
}


// -------------------------------------------------------------------------
// Storage Helpers
// -------------------------------------------------------------------------
function getStoredVault() {
  try {
    const raw = localStorage.getItem('weracle_simple_cover_vault');
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function showToast(msg) {
  const toast = document.getElementById('studioToast');
  if (!toast) return;
  const label = document.getElementById('studioToastMsg');
  if (label) label.innerText = msg;
  toast.classList.add('show');
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => toast.classList.remove('show'), 2500);
}

// =========================================================================
// My Page (마이페이지) Auto Sync Engine
// Automatically pulls registered Profile, Logo, and Photo from My Page / localStorage
// =========================================================================
function getMyPageRegisteredData() {
  let prof = {};

  // 1. Check parent window profile if embedded in iframe
  try {
    if (window.parent && window.parent !== window) {
      if (window.parent.currentProfile) Object.assign(prof, window.parent.currentProfile);
      else if (window.parent.currentUser && window.parent.currentUser.user_metadata) {
        Object.assign(prof, window.parent.currentUser.user_metadata);
      }
    }
  } catch(e) {}

  // 2. Check localStorage cached_profile & variants
  const storageKeys = ['cached_profile', 'weracle_current_profile', 'weracle_user_profile'];
  for (const key of storageKeys) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          for (const k in parsed) {
            if (parsed[k] !== undefined && parsed[k] !== null && parsed[k] !== '') {
              if (!prof[k] || prof[k] === '') {
                prof[k] = parsed[k];
              }
            }
          }
        }
      }
    } catch(e) {}
  }

  // 3. Check Supabase auth token in localStorage
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('sb-') && k.endsWith('-auth-token')) {
        const raw = localStorage.getItem(k);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.user && parsed.user.user_metadata) {
            const meta = parsed.user.user_metadata;
            for (const mk in meta) {
              if (meta[mk] && !prof[mk]) prof[mk] = meta[mk];
            }
          }
        }
        break;
      }
    }
  } catch(e) {}

  // 4. Resolve Avatar / Photo
  let avatar = '';
  try {
    const rawAv = localStorage.getItem('weracle_user_avatar');
    if (rawAv && rawAv.length > 20) avatar = rawAv;
    else if (prof.avatar_url && prof.avatar_url.length > 5) avatar = prof.avatar_url;
    else if (prof.photo_url && prof.photo_url.length > 5) avatar = prof.photo_url;
    else if (prof.profile_image && prof.profile_image.length > 5) avatar = prof.profile_image;
  } catch(e) {}

  // 5. Resolve Logo
  let logo = '';
  try {
    const directLogo = localStorage.getItem('weracle_user_logo');
    if (directLogo && directLogo.length > 20) logo = directLogo;
    else if (prof.logo_url && prof.logo_url.length > 5) logo = prof.logo_url;
    else {
      const legacy = localStorage.getItem('weracle_logo');
      if (legacy && legacy.length > 20) logo = legacy;
    }
  } catch(e) {}

  // 6. Resolve Planner Name
  let name = '';
  const nameCandidates = [
    prof.name,
    prof.full_name,
    prof.real_name,
    prof.nickname,
    prof.user_name,
    prof.userName
  ];
  for (let c of nameCandidates) {
    if (c && typeof c === 'string') {
      const tr = c.trim();
      if (tr && tr !== '담당 설계사' && tr !== '담당설계사' && tr !== '위라클 파트너' && tr !== 'null' && tr !== 'undefined') {
        name = tr;
        break;
      }
    }
  }

  // 7. Resolve Role / Position
  const role = (prof.position || prof.officialTitle || prof.official_title || prof.job || '').trim();

  // 8. Resolve Company / Org
  const company = (prof.company || prof.organization || prof.agency || prof.team || '').trim();

  // 9. Resolve Phone
  const phone = (prof.phone || prof.tel || prof.mobile || '').trim();

  // 10. Resolve Slogan
  const slogan = (prof.slogan || '').trim();

  return {
    avatar,
    logo,
    name,
    role,
    company,
    phone,
    slogan
  };
}

function syncFromMyPage(showNotification = false) {
  const data = getMyPageRegisteredData();
  let updatedCount = 0;

  // 1. Planner profile info
  if (data.name) {
    coverState.plannerName = data.name;
    cardState.name = data.name;
    updatedCount++;
  }
  if (data.role) {
    coverState.plannerRole = data.role;
    cardState.officialTitle = data.role;
    updatedCount++;
  }
  if (data.phone) {
    coverState.plannerPhone = data.phone;
    cardState.phone = data.phone;
    updatedCount++;
  }
  if (data.company) {
    coverState.plannerOrg = data.company;
    cardState.company = data.company;
    updatedCount++;
  }

  // 2. Logo
  if (data.logo) {
    coverState.logoUrl = data.logo;
    cardState.logoUrl = data.logo;
    updatedCount++;
  }

  // 3. Photo / Avatar
  if (data.avatar) {
    coverState.photoUrl = data.avatar;
    cardState.avatarUrl = data.avatar;
    updatedCount++;
  }

  if (data.slogan && (!coverState.sloganBody || coverState.sloganBody.includes('고객님의 건강과 자산을 지키는'))) {
    coverState.sloganBody = data.slogan;
    cardState.slogan = data.slogan;
    updatedCount++;
  }

  renderToolDrawer();
  renderCoverCanvas();

  if (showNotification) {
    if (updatedCount > 0) {
      showToast('마이페이지에 등록된 정보(프로필, 로고, 사진)를 성공적으로 연동했습니다.');
    } else {
      showToast('마이페이지에 저장된 추가 등록 정보를 확인했습니다.');
    }
  }

  return updatedCount > 0;
}

function restoreToMyPageAvatar() {
  const data = getMyPageRegisteredData();
  if (data.avatar) {
    coverState.photoUrl = data.avatar;
    renderToolDrawer();
    renderCoverCanvas();
    showToast('마이페이지에 등록된 사진으로 복원되었습니다.');
  } else {
    showToast('마이페이지에 등록된 사진이 없습니다.');
  }
}

function restoreToMyPageLogo() {
  const data = getMyPageRegisteredData();
  if (data.logo) {
    coverState.logoUrl = data.logo;
    renderToolDrawer();
    renderCoverCanvas();
    showToast('마이페이지에 등록된 로고로 복원되었습니다.');
  } else {
    showToast('마이페이지에 등록된 로고가 없습니다.');
  }
}

// -------------------------------------------------------------------------
// Left Tool Rail (6 Simple Core Components: 배경, 텍스트, 사진, 로고, 프로필, 보관함 + 누끼 편집실)
// -------------------------------------------------------------------------
function renderToolNav() {
  const rail = document.getElementById('toolIconRail');
  if (!rail) return;
  if (currentMode === 'cover') {
    rail.innerHTML = `
      <button type="button" class="rail-btn ${currentTool==='bg'?'active':''}" onclick="setStudioTool('bg')" title="배경 & 테마 스타일">
        <i class="fa-solid fa-palette"></i><span>배경</span>
      </button>
      <button type="button" class="rail-btn ${currentTool==='text'?'active':''}" onclick="setStudioTool('text')" title="대제목, 고객명, 슬로건">
        <i class="fa-solid fa-font"></i><span>텍스트</span>
      </button>
      <button type="button" class="rail-btn ${currentTool==='photo'?'active':''}" onclick="setStudioTool('photo')" title="인물 사진">
        <i class="fa-solid fa-camera"></i><span>사진</span>
      </button>
      <button type="button" class="rail-btn" onclick="openCutoutStudioModal()" title="AI 누끼 편집실 (배경 자동 제거)">
        <i class="fa-solid fa-scissors"></i><span style="font-size: 9.5px; letter-spacing: -0.5px;">누끼편집실</span>
      </button>
      <button type="button" class="rail-btn ${currentTool==='logo'?'active':''}" onclick="setStudioTool('logo')" title="상단 로고">
        <i class="fa-solid fa-stamp"></i><span>로고</span>
      </button>
      <button type="button" class="rail-btn ${currentTool==='profile'?'active':''}" onclick="setStudioTool('profile')" title="설계사 프로필">
        <i class="fa-solid fa-user-tie"></i><span>프로필</span>
      </button>
      <button type="button" class="rail-btn ${currentTool==='vault'?'active':''}" onclick="setStudioTool('vault')" title="저장 및 내 보관함">
        <i class="fa-solid fa-box-archive"></i><span>보관함</span>
      </button>
    `;
  } else {
    rail.innerHTML = `
      <button type="button" class="rail-btn ${currentTool==='bg'?'active':''}" onclick="setStudioTool('bg')" title="디자인 템플릿 & 색상">
        <i class="fa-solid fa-palette"></i><span>디자인</span>
      </button>
      <button type="button" class="rail-btn ${currentTool==='profile'?'active':''}" onclick="setStudioTool('profile')" title="설계사 프로필 정보">
        <i class="fa-solid fa-user-tie"></i><span>프로필</span>
      </button>
      <button type="button" class="rail-btn ${currentTool==='text'?'active':''}" onclick="setStudioTool('text')" title="슬로건 & 전문 태그">
        <i class="fa-solid fa-quote-left"></i><span>문구</span>
      </button>
      <button type="button" class="rail-btn ${currentTool==='contact'?'active':''}" onclick="setStudioTool('contact')" title="바로가기 버튼 설정">
        <i class="fa-solid fa-table-cells-large"></i><span>버튼</span>
      </button>
      <button type="button" class="rail-btn ${currentTool==='photo'?'active':''}" onclick="setStudioTool('photo')" title="프로필 사진 (액자틀 & 이동)">
        <i class="fa-solid fa-camera"></i><span>사진</span>
      </button>
      <button type="button" class="rail-btn" onclick="openCutoutStudioModal()" title="AI 누끼 편집실 (배경 자동 제거)">
        <i class="fa-solid fa-scissors"></i><span style="font-size: 9.5px; letter-spacing: -0.5px;">누끼편집실</span>
      </button>
      <button type="button" class="rail-btn ${currentTool==='emoticon'?'active':''}" onclick="setStudioTool('emoticon')" title="이모티콘 & 스티커 요소">
        <i class="fa-solid fa-icons"></i><span>이모티콘</span>
      </button>
      <button type="button" class="rail-btn ${currentTool==='vault'?'active':''}" onclick="setStudioTool('vault')" title="디지털명함 보관함">
        <i class="fa-solid fa-box-archive"></i><span>보관함</span>
      </button>
    `;
  }
}

// -------------------------------------------------------------------------
// AI Cutout Studio Modal Handlers & 1-Click Canvas Apply
// -------------------------------------------------------------------------
function openCutoutStudioModal() {
  let modal = document.getElementById('cutoutStudioModal');
  if (!modal) {
    const div = document.createElement('div');
    div.id = 'cutoutStudioModal';
    div.style.cssText = 'display:none; position:fixed; inset:0; z-index:99999; background:rgba(15,23,42,0.72); backdrop-filter:blur(5px); align-items:center; justify-content:center; padding:24px;';
    div.innerHTML = `
      <div style="background:#ffffff; border-radius:18px; width:100%; max-width:1180px; height:90vh; max-height:860px; display:flex; flex-direction:column; overflow:hidden; box-shadow:0 25px 60px -15px rgba(0,0,0,0.45); border:1px solid #cbd5e1;">
        <div style="height:56px; padding:0 22px; border-bottom:1px solid #e2e8f0; display:flex; align-items:center; justify-content:space-between; background:#ffffff;">
          <div style="display:flex; align-items:center; gap:10px; font-weight:800; font-size:15px; color:#0f172a;">
            <span style="display:flex; align-items:center; justify-content:center; width:30px; height:30px; border-radius:8px; background:#f0f9ff; color:#0284c7; border:1px solid #bae6fd;">
              <i class="fa-solid fa-scissors"></i>
            </span>
            <span>위라클 AI 누끼 편집실</span>
            <span style="font-size:11px; font-weight:700; color:#0284c7; background:#f0f9ff; border:1px solid #bae6fd; padding:3px 9px; border-radius:12px;">배경 자동 제거</span>
          </div>
          <div style="display:flex; align-items:center; gap:10px;">
            <span style="font-size:12px; color:#64748b;">작업 후 [캔버스 디자인에 적용]을 누르면 즉시 반영됩니다</span>
            <button type="button" onclick="closeCutoutStudioModal()" style="border:none; background:#f1f5f9; color:#475569; width:34px; height:34px; border-radius:8px; cursor:pointer; display:flex; align-items:center; justify-content:center; font-size:16px; transition:all 0.15s ease;" title="닫기">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
        </div>
        <div style="flex:1; position:relative; background:#f8fafc;">
          <iframe id="cutoutStudioIframe" src="" style="width:100%; height:100%; border:none;" title="AI 누끼 편집실"></iframe>
        </div>
      </div>
    `;
    document.body.appendChild(div);
    modal = div;
  }
  const iframe = document.getElementById('cutoutStudioIframe');
  if (iframe && (!iframe.src || iframe.src === 'about:blank' || !iframe.src.includes('cutout/'))) {
    iframe.src = 'cutout/profile_studio.html?from=studio';
  }
  modal.style.display = 'flex';
}

function closeCutoutStudioModal() {
  const modal = document.getElementById('cutoutStudioModal');
  if (modal) {
    modal.style.display = 'none';
  }
}

function applyCutoutToStudio(dataUrl) {
  if (!dataUrl) {
    dataUrl = localStorage.getItem('weracle_profile_cutout_latest') || localStorage.getItem('weracle_user_photo');
  }
  if (!dataUrl) {
    showToast('적용할 누끼 이미지를 찾을 수 없습니다.');
    return;
  }

  if (currentMode === 'cover') {
    coverState.photoUrl = dataUrl;
    coverState.showPhoto = true;
    renderCoverCanvas();
  } else {
    cardState.avatarUrl = dataUrl;
    renderCardCanvas();
  }
  renderToolDrawer();
  closeCutoutStudioModal();
  showToast('🎉 누끼 사진이 현재 캔버스에 즉시 반영되었습니다!');
}

function setStudioTool(tool) {
  currentTool = tool;
  renderToolNav();
  renderToolDrawer();
}

// -------------------------------------------------------------------------
// Left Config Drawer (Clean, Segmented, Canva-Simple)
// -------------------------------------------------------------------------
function renderToolDrawer() {
  if (currentMode === 'card') {
    renderCardToolDrawer();
    return;
  }
  const drawer = document.getElementById('toolDrawer');
  const s = coverState;

  
  // 1. 🖼️ 배경 (숫자 + 조그만 미리보기 그리드)
  if (currentTool === 'bg') {
    const prevBody = drawer.querySelector('.drawer-body');
    const savedScrollTop = prevBody ? prevBody.scrollTop : 0;

    drawer.innerHTML = `
      <div class="drawer-header">
        <div class="drawer-title"><i class="fa-solid fa-palette" style="color:#0284c7;"></i> 배경 & 테마</div>
        <span class="drawer-badge">12종 템플릿</span>
      </div>
      <div class="drawer-body">
        <div class="slot-card" id="cardSecBg" style="padding:14px;">
          <div class="form-section-title" style="margin-bottom:12px; display:flex; justify-content:space-between; align-items:center;">
            <span><i class="fa-solid fa-layer-group" style="color:#0284c7;"></i> 배경 템플릿 선택</span>
            <span class="value-badge" style="background:#f0f9ff; color:#0284c7; border:1px solid #bae6fd; font-size:11px; font-weight:800;">클릭 즉시 반영</span>
          </div>

          <!-- 숫자 1~12 + 조그만 미리보기 그리드 -->
          <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:10px;">
            ${BACKGROUND_PRESETS.map((p, idx) => {
              const num = idx + 1;
              const isActive = (s.themeStyle === p.themeStyle);
              return `
                <div class="bg-preset-thumb ${isActive ? 'active' : ''}" onclick="applyBackgroundPreset('${p.id}', event)" style="cursor:pointer; position:relative; border-radius:10px; padding:6px; background:${isActive ? '#f0f9ff' : '#ffffff'}; border:2px solid ${isActive ? '#0284c7' : '#e2e8f0'}; box-shadow:${isActive ? '0 0 0 2px rgba(2,132,199,0.2), 0 4px 10px rgba(2,132,199,0.1)' : '0 1px 4px rgba(15,23,42,0.04)'}; transition:all 0.15s ease;">
                  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:5px; padding:0 3px;">
                    <span style="font-size:13px; font-weight:900; color:${isActive ? '#0284c7' : '#0f172a'};">${num}</span>
                    ${isActive ? '<i class="fa-solid fa-circle-check" style="color:#0284c7; font-size:12px;"></i>' : '<span style="width:5px; height:5px; border-radius:50%; background:#cbd5e1;"></span>'}
                  </div>
                  <div style="border-radius:5px; overflow:hidden; border:1px solid #e2e8f0; line-height:0; background:#f8fafc;">
                    ${getMiniThumbnailSvg(num)}
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          
          <!-- 3단계 구분 색상 선택: 배경색 / 요소들 색상 / 강조들 색상 -->
          <div class="form-section-title" style="margin-top:22px; display:flex; justify-content:space-between; align-items:center;">
            <span><i class="fa-solid fa-palette" style="color:#0284c7;"></i> 2. 색상 설정 (배경 · 요소 · 강조)</span>
            <span class="value-badge" style="background:#f0f9ff; color:#0284c7; border:1px solid #bae6fd; font-size:10px; font-weight:800;">3단계 분리</span>
          </div>

          <!-- (1) 배경색 -->
          <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:10px; padding:12px; margin-bottom:10px; box-shadow:0 1px 3px rgba(0,0,0,0.03);">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
              <div style="font-size:12.5px; font-weight:850; color:#0f172a; display:flex; align-items:center; gap:6px;">
                <span style="display:inline-block; width:13px; height:13px; border-radius:3px; background:${s.bgColor || '#ffffff'}; border:1.5px solid #cbd5e1;"></span>
                <span>1) 배경색</span>
              </div>
              <div style="display:flex; align-items:center; gap:6px;">
                <input type="color" value="${s.bgColor || '#ffffff'}" style="width:26px; height:24px; border:1px solid #cbd5e1; border-radius:4px; cursor:pointer;" onchange="updateBgColor(this.value)" title="직접 색상 선택">
                <span style="font-size:10.5px; font-weight:700; color:#64748b; font-family:monospace;">${s.bgColor || '#ffffff'}</span>
              </div>
            </div>
            <!-- 순수 직관적 색상 칩 (이름 텍스트 제거) -->
            <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
              ${[
                '#ffffff', // 하얀색 기본
                '#0f172a', // 검정색 기본
                '#fdfbf7', // 소프트 크림
                '#f0f9ff', // 스카이 틴트
                '#fdf2f8', // 핑크 틴트
                '#f0fdf4', // 민트 틴트
                '#f5f3ff', // 라벤더 틴트
                '#f1f5f9'  // 쿨 그레이 틴트
              ].map(hex => {
                const isActive = (s.bgColor || '#ffffff').toLowerCase() === hex.toLowerCase();
                const dark = (hex === '#0f172a');
                return `
                  <button type="button" onclick="updateBgColor('${hex}')" title="${hex}" style="cursor:pointer; width:34px; height:34px; border-radius:8px; border:${isActive ? '2.5px solid #0284c7' : '1.5px solid #cbd5e1'}; background:${hex}; box-shadow:${isActive ? '0 0 0 2px rgba(2,132,199,0.35)' : '0 1px 2px rgba(0,0,0,0.05)'}; display:inline-flex; align-items:center; justify-content:center; transition:all 0.15s ease; padding:0;">
                    ${isActive ? `<i class="fa-solid fa-check" style="font-size:12px; color:${dark ? '#ffffff' : '#0284c7'};"></i>` : ''}
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          <!-- (2) 요소들 색상 -->
          <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:10px; padding:12px; margin-bottom:10px; box-shadow:0 1px 3px rgba(0,0,0,0.03);">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
              <div style="font-size:12.5px; font-weight:850; color:#0f172a; display:flex; align-items:center; gap:6px;">
                <span style="display:inline-block; width:13px; height:13px; border-radius:3px; background:${s.elementColor || s.mainColor || '#0284c7'}; border:1px solid rgba(0,0,0,0.1);"></span>
                <span>2) 요소들 색상</span>
              </div>
              <div style="display:flex; align-items:center; gap:6px;">
                <input type="color" value="${s.elementColor || s.mainColor || '#0284c7'}" style="width:26px; height:24px; border:1px solid #cbd5e1; border-radius:4px; cursor:pointer;" onchange="updateElementColor(this.value)" title="직접 색상 선택">
                <span style="font-size:10.5px; font-weight:700; color:#64748b; font-family:monospace;">${s.elementColor || s.mainColor || '#0284c7'}</span>
              </div>
            </div>
            <!-- 순수 직관적 색상 칩 (이름 텍스트 제거) -->
            <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
              ${[
                '#0284c7', // 위라클 블루
                '#1d4ed8', // 로얄 블루
                '#0f172a', // 딥 네이비
                '#38bdf8', // 소프트 스카이
                '#2dd4bf', // 세이지 민트
                '#10b981', // 에메랄드
                '#f472b6', // 파우더 핑크
                '#fb7185', // 더스티 로즈
                '#fb923c', // 피치 살구
                '#facc15', // 버터 옐로우
                '#a78bfa', // 라벤더
                '#94a3b8'  // 슬레이트 샌드
              ].map(hex => {
                const cur = (s.elementColor || s.mainColor || '#0284c7').toLowerCase();
                const isActive = cur === hex.toLowerCase();
                const dark = (hex === '#0f172a' || hex === '#1d4ed8' || hex === '#0284c7');
                return `
                  <button type="button" onclick="updateElementColor('${hex}')" title="${hex}" style="cursor:pointer; width:34px; height:34px; border-radius:8px; border:${isActive ? '2.5px solid #0284c7' : '1.5px solid rgba(0,0,0,0.12)'}; background:${hex}; box-shadow:${isActive ? '0 0 0 2px rgba(2,132,199,0.35)' : '0 1px 2px rgba(0,0,0,0.05)'}; display:inline-flex; align-items:center; justify-content:center; transition:all 0.15s ease; padding:0;">
                    ${isActive ? `<i class="fa-solid fa-check" style="font-size:12px; color:${dark ? '#ffffff' : '#0f172a'};"></i>` : ''}
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          <!-- (3) 강조들 색상 -->
          <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:10px; padding:12px; margin-bottom:14px; box-shadow:0 1px 3px rgba(0,0,0,0.03);">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
              <div style="font-size:12.5px; font-weight:850; color:#0f172a; display:flex; align-items:center; gap:6px;">
                <span style="display:inline-block; width:13px; height:13px; border-radius:3px; background:${s.accentColor || '#38bdf8'}; border:1px solid rgba(0,0,0,0.15);"></span>
                <span>3) 강조들 색상</span>
              </div>
              <div style="display:flex; align-items:center; gap:6px;">
                <input type="color" value="${s.accentColor || '#38bdf8'}" style="width:26px; height:24px; border:1px solid #cbd5e1; border-radius:4px; cursor:pointer;" onchange="updateAccentColor(this.value)" title="직접 색상 선택">
                <span style="font-size:10.5px; font-weight:700; color:#64748b; font-family:monospace;">${s.accentColor || '#38bdf8'}</span>
              </div>
            </div>
            <!-- 순수 직관적 색상 칩 (이름 텍스트 제거) -->
            <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
              ${[
                '#38bdf8', // 스카이 시안
                '#fb7185', // 로즈 핑크
                '#ea580c', // 코랄 오렌지
                '#eab308', // 골드 허니
                '#10b981', // 에메랄드
                '#8b5cf6', // 바이올렛
                '#0284c7', // 위라클 블루
                '#ffffff', // 순백 화이트
                '#f43f5e', // 루비 레드
                '#0f172a'  // 다크 슬레이트
              ].map(hex => {
                const cur = (s.accentColor || '#38bdf8').toLowerCase();
                const isActive = cur === hex.toLowerCase();
                const dark = (hex === '#0f172a' || hex === '#0284c7' || hex === '#8b5cf6' || hex === '#ea580c' || hex === '#f43f5e');
                return `
                  <button type="button" onclick="updateAccentColor('${hex}')" title="${hex}" style="cursor:pointer; width:34px; height:34px; border-radius:8px; border:${isActive ? '2.5px solid #0284c7' : '1.5px solid rgba(0,0,0,0.12)'}; background:${hex}; box-shadow:${isActive ? '0 0 0 2px rgba(2,132,199,0.35)' : '0 1px 2px rgba(0,0,0,0.05)'}; display:inline-flex; align-items:center; justify-content:center; transition:all 0.15s ease; padding:0;">
                    ${isActive ? `<i class="fa-solid fa-check" style="font-size:12px; color:${dark ? '#ffffff' : '#0f172a'};"></i>` : ''}
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          <!-- 원클릭 3색 조화 추천 세트 (이름 없이 직관적인 3색 팔레트 바) -->
          <div class="form-section-title" style="margin-top:16px; margin-bottom:8px; display:flex; justify-content:space-between; align-items:center;">
            <span><i class="fa-solid fa-swatchbook" style="color:#d97706;"></i> 3색 조화 추천 세트</span>
          </div>
          <div style="display:grid; grid-template-columns:repeat(2, 1fr); gap:8px;">
            ${[
              { bg: '#ffffff', el: '#0284c7', ac: '#38bdf8' },
              { bg: '#ffffff', el: '#f472b6', ac: '#fb7185' },
              { bg: '#ffffff', el: '#2dd4bf', ac: '#0d9488' },
              { bg: '#ffffff', el: '#a78bfa', ac: '#8b5cf6' },
              { bg: '#fdfbf7', el: '#fb923c', ac: '#ea580c' },
              { bg: '#fefce8', el: '#facc15', ac: '#ca8a04' },
              { bg: '#0f172a', el: '#0284c7', ac: '#38bdf8' },
              { bg: '#0f172a', el: '#1e293b', ac: '#eab308' }
            ].map(p => {
              const curBg = (s.bgColor || '#ffffff').toLowerCase();
              const curEl = (s.elementColor || s.mainColor || '#0284c7').toLowerCase();
              const curAc = (s.accentColor || '#38bdf8').toLowerCase();
              const isPresetActive = (curBg === p.bg.toLowerCase() && curEl === p.el.toLowerCase() && curAc === p.ac.toLowerCase());
              return `
                <button type="button" onclick="apply3ColorPreset('${p.bg}', '${p.el}', '${p.ac}')" title="배경 ${p.bg} · 요소 ${p.el} · 강조 ${p.ac}" style="cursor:pointer; height:38px; padding:3px; border-radius:8px; border:${isPresetActive ? '2.5px solid #0284c7' : '1px solid #cbd5e1'}; background:#ffffff; box-shadow:${isPresetActive ? '0 0 0 2px rgba(2,132,199,0.3)' : '0 1px 2px rgba(0,0,0,0.04)'}; display:flex; align-items:center; transition:all 0.15s ease;">
                  <div style="flex:1; height:100%; display:flex; border-radius:5px; overflow:hidden; border:1px solid rgba(0,0,0,0.08);">
                    <div style="flex:1.4; background:${p.bg}; border-right:1px solid rgba(0,0,0,0.06);" title="배경색"></div>
                    <div style="flex:1.2; background:${p.el}; border-right:1px solid rgba(0,0,0,0.06);" title="요소색"></div>
                    <div style="flex:0.8; background:${p.ac};" title="강조색"></div>
                  </div>
                  ${isPresetActive ? '<i class="fa-solid fa-check" style="color:#0284c7; font-size:11px; margin:0 4px;"></i>' : ''}
                </button>
              `;
            }).join('')}
          </div>

        </div>
      </div>
      <div class="drawer-footer">
        <button type="button" class="btn-action btn-action-save" style="width:100%; justify-content:center;" onclick="saveDesignToVault()">
          <i class="fa-solid fa-floppy-disk"></i> 현재 표지 보관함에 저장
        </button>
      </div>
    `;

    // RESTORE SCROLL POSITION TO PREVENT JUMPING
    const newBody = drawer.querySelector('.drawer-body');
    if (newBody && savedScrollTop > 0) {
      newBody.scrollTop = savedScrollTop;
    }
  }
  // 2. 텍스트 편집
  else if (currentTool === 'text') {
    drawer.innerHTML = `
      <div class="drawer-header">
        <div class="drawer-title"><i class="fa-solid fa-font" style="color:#0284c7;"></i> 텍스트 간편 편집</div>
        <span class="drawer-badge">문구 설정</span>
      </div>
      <div class="drawer-body">
        <!-- 대제목 -->
        <div class="slot-card" id="cardSecTitle">
          <div class="form-section-title"><i class="fa-solid fa-heading" style="color:#0284c7;"></i> 메인 대제목</div>
          <div class="tool-group">
            <textarea class="tool-textarea" id="inpHeadline" rows="2" oninput="updateCoverField('headline', this.value)">${s.headline}</textarea>
          </div>
          <div class="tool-group">
            <label class="tool-label">
              <span>글자 크기</span>
              <span class="value-badge" id="lblHeadlineSize">${s.headlineSize}px</span>
            </label>
            <input type="range" class="tool-range" min="36" max="72" value="${s.headlineSize}" oninput="updateRange('headlineSize', this.value, 'lblHeadlineSize', 'px')">
          </div>
          <div class="tool-group">
            <label class="tool-label">글자 색상</label>
            <div style="display:flex; gap:8px; align-items:center;">
              <input type="color" value="${s.headlineColor}" style="width:38px; height:34px; padding:0; border:1px solid #cbd5e1; border-radius:6px; background:transparent; cursor:pointer;" onchange="updateCoverField('headlineColor', this.value)">
              <input type="text" class="tool-input" value="${s.headlineColor}" oninput="updateCoverField('headlineColor', this.value)">
            </div>
          </div>
        </div>

        <!-- 고객 성함 및 수식어 -->
        <div class="slot-card" id="cardSecClient">
          <div class="form-section-title" style="display:flex; justify-content:space-between; align-items:center;">
            <span><i class="fa-solid fa-user-tag" style="color:#0284c7;"></i> 고객 성함</span>
            <div style="display:flex; align-items:center; gap:6px;">
              <span class="value-badge" style="background:${isClientEditUnlocked ? '#fffbeb' : '#f0f9ff'}; color:${isClientEditUnlocked ? '#d97706' : '#0284c7'}; border:1px solid ${isClientEditUnlocked ? '#fde68a' : '#bae6fd'}; font-size:10px;">
                <i class="fa-solid ${isClientEditUnlocked ? 'fa-pen' : 'fa-file-circle-check'}"></i> ${isClientEditUnlocked ? '직접 수정 모드' : '파일 연동됨'}
              </span>
              <button type="button" onclick="toggleClientEditLock()" style="background:#f1f5f9; color:${isClientEditUnlocked ? '#d97706' : '#475569'}; border:1px solid #cbd5e1; border-radius:5px; padding:3px 8px; font-size:10.5px; cursor:pointer; font-weight:700;" title="${isClientEditUnlocked ? '파일 연동 잠금으로 전환' : '임의로 직접 수정하기'}">
                <i class="fa-solid ${isClientEditUnlocked ? 'fa-lock' : 'fa-pen'}"></i> ${isClientEditUnlocked ? '잠금' : '직접수정'}
              </button>
            </div>
          </div>

          <p style="font-size:11.5px; color:#64748b; margin:6px 0 14px; line-height:1.5;">
            ${isClientEditUnlocked 
              ? '임의로 고객 성함을 직접 수정할 수 있는 상태입니다.' 
              : '보장분석 파일 업로드 시 자동으로 불러와진 고객 성함입니다. 수식어 문구는 자유롭게 직접 수정하실 수 있습니다.'}
          </p>

          <div class="tool-group">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
              <label class="tool-label" style="margin:0;">고객 성함</label>
              ${!isClientEditUnlocked ? `<span style="font-size:10px; color:#0284c7; font-weight:700;"><i class="fa-solid fa-link" style="font-size:9px;"></i> 파일에서 불러옴</span>` : ''}
            </div>
            <div style="position:relative;">
              <input type="text" class="tool-input" id="inpClientName" value="${s.clientName || ''}" ${!isClientEditUnlocked ? 'readonly' : ''} oninput="updateCoverField('clientName', this.value)" style="${!isClientEditUnlocked ? 'background:#f8fafc; color:#0f172a; border-color:#cbd5e1; cursor:default; font-weight:700; padding-right:32px;' : 'font-weight:700;'}">
              ${!isClientEditUnlocked ? `<i class="fa-solid fa-check" style="position:absolute; right:11px; top:50%; transform:translateY(-50%); color:#0284c7; font-size:11px;" title="파일에서 불러온 고객명"></i>` : ''}
            </div>
          </div>

          <div class="tool-group">
            <label class="tool-label" style="margin-bottom:4px;">수식어 문구 (직접 수정)</label>
            <input type="text" class="tool-input" id="inpClientSub" value="${s.clientSub || ''}" oninput="updateCoverField('clientSub', this.value)" placeholder="예: 고객님의 건강한 삶을 위한">
          </div>

          <div class="tool-group">
            <label class="tool-label">
              <span>글자 크기</span>
              <span class="value-badge" id="lblClientSize">${s.clientSize}px</span>
            </label>
            <input type="range" class="tool-range" min="11" max="22" value="${s.clientSize}" oninput="updateRange('clientSize', this.value, 'lblClientSize', 'px')">
          </div>

          <div class="tool-group">
            <label class="tool-label">글자 색상</label>
            <div style="display:flex; gap:8px; align-items:center;">
              <input type="color" value="${s.clientColor || '#113f67'}" style="width:38px; height:34px; padding:0; border:1px solid #cbd5e1; border-radius:6px; background:transparent; cursor:pointer;" onchange="updateCoverField('clientColor', this.value)">
              <input type="text" class="tool-input" value="${s.clientColor || '#113f67'}" oninput="updateCoverField('clientColor', this.value)">
            </div>
          </div>

          <div style="margin-top:14px; padding-top:12px; border-top:1px solid #e2e8f0; display:flex; flex-direction:column; gap:6px;">
            <label class="btn-action btn-action-ghost" style="width:100%; justify-content:center; cursor:pointer; font-size:12px; color:#0284c7; border-color:#cbd5e1; padding:8px; margin:0;" title="보장분석 파일(PDF)에서 고객명 자동 추출">
              <i class="fa-solid fa-file-arrow-up"></i> 다른 보장분석 파일(PDF)에서 고객명 불러오기
              <input type="file" id="inpClientPdfUpload" accept=".pdf,image/*" style="display:none;" onchange="handleClientFileUpload(this)">
            </label>
            <button type="button" class="btn-action btn-action-ghost" style="width:100%; justify-content:center; font-size:12px;" onclick="resetCanvasElementPosition('client')">
              <i class="fa-solid fa-rotate-left"></i> 기본 위치로 리셋
            </button>
          </div>
        </div>

        <!-- 다짐 / 슬로건 -->
        <div class="slot-card" id="cardSecSlogan">
          <div class="form-section-title"><i class="fa-solid fa-shield-halved" style="color:#f59e0b;"></i> 다짐 & 슬로건 박스</div>
          <div class="tool-group" style="display:flex; justify-content:space-between; align-items:center;">
            <label class="tool-label" style="margin:0;">슬로건 영역 표시</label>
            <input type="checkbox" ${s.showSloganBox ? 'checked' : ''} onchange="updateToggle('showSloganBox', this.checked)">
          </div>
          ${s.showSloganBox ? `
            <div class="tool-group" style="margin-top:10px;">
              <label class="tool-label">소제목 문구</label>
              <input type="text" class="tool-input" id="inpSloganTitle" value="${s.sloganTitle}" oninput="updateCoverField('sloganTitle', this.value)">
            </div>
            <div class="tool-group">
              <label class="tool-label">다짐 본문 내용</label>
              <textarea class="tool-textarea" id="inpSloganBody" rows="2" oninput="updateCoverField('sloganBody', this.value)">${s.sloganBody}</textarea>
            </div>
          ` : ''}
        </div>

        <!-- 분석내용 정리 (체크리스트 박스) -->
        <div class="slot-card" id="cardSecSummary">
          <div class="form-section-title"><i class="fa-solid fa-square-check" style="color:#3b82f6;"></i> 분석내용 정리 박스</div>
          <div class="tool-group" style="display:flex; justify-content:space-between; align-items:center;">
            <label class="tool-label" style="margin:0;">분석내용 정리 표시</label>
            <input type="checkbox" ${s.showSummaryBox ? 'checked' : ''} onchange="updateToggle('showSummaryBox', this.checked)">
          </div>
          ${s.showSummaryBox ? `
            <div class="tool-group" style="margin-top:10px;">
              <label class="tool-label" style="display:flex; justify-content:space-between; align-items:center;">
                <span>정리 항목 (줄바꿈으로 추가)</span>
                <span style="font-size:10.5px; color:#3b82f6; font-weight:750;">체크 아이콘 자동 생성</span>
              </label>
              <textarea class="tool-textarea" id="inpSummaryItems" rows="4" placeholder="한 줄에 하나씩 입력하면 체크 아이콘이 자동으로 붙습니다." oninput="updateCoverField('summaryItems', this.value)">${s.summaryItems || ''}</textarea>
            </div>
            <div class="tool-group">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                <label class="tool-label" style="margin:0;">글자 크기</label>
                <span id="lblSummarySize" style="font-size:11px; font-weight:800; color:#0284c7;">${s.summarySize || 15}px</span>
              </div>
              <input type="range" min="11" max="24" step="0.5" value="${s.summarySize || 15}" oninput="updateCoverField('summarySize', parseFloat(this.value)); var l=document.getElementById('lblSummarySize'); if(l)l.innerText=this.value+'px';" style="width:100%; accent-color:#3b82f6; cursor:pointer;">
            </div>
            <div class="tool-group" style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:0;">
              <label class="tool-label" style="margin:0;">체크 색상</label>
              <div style="display:flex; align-items:center; gap:5px;">
                ${['#3b82f6', '#0284c7', '#10b981', '#f59e0b', '#8b5cf6', '#0f172a'].map(col => `
                  <button type="button" onclick="updateCoverField('summaryCheckColor', '${col}'); renderToolDrawer();" style="width:20px; height:20px; border-radius:5px; background:${col}; border:${(s.summaryCheckColor || '#3b82f6') === col ? '2px solid #0f172a' : '1px solid #cbd5e1'}; cursor:pointer; padding:0;"></button>
                `).join('')}
                <input type="color" value="${s.summaryCheckColor || '#3b82f6'}" onchange="updateCoverField('summaryCheckColor', this.value); renderToolDrawer();" style="width:24px; height:22px; border:1px solid #cbd5e1; border-radius:4px; cursor:pointer; padding:0;">
              </div>
            </div>
          ` : ''}
        </div>
      </div>
      <div class="drawer-footer">
        <button type="button" class="btn-action btn-action-save" style="width:100%; justify-content:center;" onclick="saveDesignToVault()">
          <i class="fa-solid fa-floppy-disk"></i> 현재 표지 보관함에 저장
        </button>
      </div>
    `;
  }
  // 3. 사진
  else if (currentTool === 'photo') {
    const myData = getMyPageRegisteredData();
    const hasMyPageAvatar = !!myData.avatar;
    drawer.innerHTML = `
      <div class="drawer-header">
        <div class="drawer-title"><i class="fa-solid fa-camera" style="color:#0284c7;"></i> 내 사진 (인물)</div>
        <span class="drawer-badge">${hasMyPageAvatar ? '마이페이지 연동' : '사진 설정'}</span>
      </div>
      <div class="drawer-body">
        <div class="slot-card" id="cardSecPhoto">
          <div class="form-section-title" style="display:flex; justify-content:space-between; align-items:center;">
            <span><i class="fa-solid fa-camera" style="color:#0284c7;"></i> 내 사진 (인물)</span>
            ${hasMyPageAvatar ? `
              <span class="value-badge" style="background:#f0f9ff; color:#0284c7; border:1px solid #bae6fd; font-size:10px;">
                <i class="fa-solid fa-cloud-arrow-down"></i> 마이페이지 연동됨
              </span>
            ` : ''}
          </div>
          <div class="tool-group" style="display:flex; justify-content:space-between; align-items:center;">
            <label class="tool-label" style="margin:0;">인물 사진 표시</label>
            <input type="checkbox" ${s.showPhoto ? 'checked' : ''} onchange="updateToggle('showPhoto', this.checked)">
          </div>
          ${s.showPhoto ? `
            <div class="tool-group" style="margin-top:10px;">
              <label class="tool-label">새 사진 파일 업로드</label>
              <label class="btn-action btn-action-ghost" style="width:100%; justify-content:center; cursor:pointer; font-size:12px; margin:0; padding:10px;">
                <i class="fa-solid fa-arrow-up-from-bracket"></i> 사진 파일 선택 (PNG/JPG)
                <input type="file" id="inpPhotoUpload" accept="image/*" style="display:none;" onchange="handlePhotoUpload(this)">
              </label>
              <button type="button" class="btn-action" style="width:100%; justify-content:center; margin-top:8px; background:linear-gradient(135deg, #0284c7, #10b981); color:#fff; font-size:12px; font-weight:800; padding:10px;" onclick="openCutoutStudioModal()">
                <i class="fa-solid fa-scissors"></i> AI 누끼 편집실 열기 (배경 제거)
              </button>
            </div>
            <div class="tool-group">
              <label class="tool-label">
                <span>사진 크기</span>
                <span class="value-badge" id="lblPhotoSize">${s.photoSize}%</span>
              </label>
              <input type="range" class="tool-range" min="40" max="220" value="${s.photoSize}" oninput="updateRange('photoSize', this.value, 'lblPhotoSize', '%')">
            </div>
            <div class="tool-group" style="display:flex; justify-content:space-between; align-items:center;">
              <label class="tool-label" style="margin:0;">좌우 반전</label>
              <input type="checkbox" ${s.photoFlip ? 'checked' : ''} onchange="updateToggle('photoFlip', this.checked)">
            </div>
            <div style="margin-top:12px; display:flex; flex-direction:column; gap:6px;">
              ${hasMyPageAvatar ? `
                <button type="button" class="btn-action btn-action-ghost" style="width:100%; justify-content:center; font-size:12px; color:#38bdf8; border-color:rgba(56,189,248,0.3);" onclick="restoreToMyPageAvatar()">
                  <i class="fa-solid fa-cloud-arrow-down"></i> 마이페이지 등록 사진으로 복원
                </button>
              ` : ''}
              <button type="button" class="btn-action btn-action-ghost" style="width:100%; justify-content:center; font-size:12px;" onclick="resetToSuitCharacter()">
                <i class="fa-solid fa-rotate-left"></i> 기본 정장 캐릭터로 복원
              </button>
            </div>
          ` : ''}
        </div>
      </div>
      <div class="drawer-footer">
        <button type="button" class="btn-action btn-action-save" style="width:100%; justify-content:center;" onclick="saveDesignToVault()">
          <i class="fa-solid fa-floppy-disk"></i> 현재 표지 보관함에 저장
        </button>
      </div>
    `;
  }
  // 4. 로고
  else if (currentTool === 'logo') {
    const myData = getMyPageRegisteredData();
    const hasMyPageLogo = !!myData.logo;
    drawer.innerHTML = `
      <div class="drawer-header">
        <div class="drawer-title"><i class="fa-solid fa-stamp" style="color:#0284c7;"></i> 브랜드 로고</div>
        <span class="drawer-badge">${hasMyPageLogo ? '마이페이지 연동' : '로고 설정'}</span>
      </div>
      <div class="drawer-body">
        <div class="slot-card" id="cardSecLogo">
          <div class="form-section-title" style="display:flex; justify-content:space-between; align-items:center;">
            <span><i class="fa-solid fa-stamp" style="color:#d97706;"></i> 브랜드 로고</span>
            ${hasMyPageLogo ? `
              <span class="value-badge" style="background:#fffbeb; color:#d97706; border:1px solid #fde68a; font-size:10px;">
                <i class="fa-solid fa-cloud-arrow-down"></i> 마이페이지 연동됨
              </span>
            ` : ''}
          </div>
          <div class="tool-group" style="display:flex; justify-content:space-between; align-items:center;">
            <label class="tool-label" style="margin:0;">상단 로고 표시</label>
            <input type="checkbox" ${s.showLogo ? 'checked' : ''} onchange="updateToggle('showLogo', this.checked)">
          </div>
          ${s.showLogo ? `
            <div class="tool-group" style="margin-top:10px;">
              <label class="tool-label">새 로고 파일 등록</label>
              <label class="btn-action btn-action-ghost" style="width:100%; justify-content:center; cursor:pointer; font-size:12px; margin:0; padding:10px;">
                <i class="fa-solid fa-arrow-up-from-bracket"></i> 로고 파일 선택 (PNG/SVG)
                <input type="file" id="inpLogoUpload" accept="image/*" style="display:none;" onchange="handleLogoUpload(this)">
              </label>
            </div>
            <div class="tool-group">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                <label class="tool-label" style="margin:0;">로고 크기</label>
                <span class="value-badge" id="lblLogoSize" style="font-size:12px; font-weight:800; color:#0284c7; background:#e0f2fe; padding:2px 8px; border-radius:6px;">${s.logoSize}px</span>
              </div>
              <input type="range" class="tool-range" min="20" max="250" step="2" value="${s.logoSize}" oninput="updateRange('logoSize', this.value, 'lblLogoSize', 'px')" style="width:100%; accent-color:#0284c7; cursor:pointer;">
              <div style="display:flex; gap:4px; margin-top:8px; justify-content:space-between;">
                <button type="button" class="btn-sm" style="flex:1; padding:4px 0; font-size:10.5px; background:#f1f5f9; color:#475569; border:1px solid #cbd5e1; border-radius:5px; cursor:pointer;" onclick="updateRange('logoSize', 55, 'lblLogoSize', 'px'); const inp=document.querySelector('input[oninput*=\'logoSize\']'); if(inp) inp.value=55;">보통(55)</button>
                <button type="button" class="btn-sm" style="flex:1; padding:4px 0; font-size:10.5px; background:#f1f5f9; color:#475569; border:1px solid #cbd5e1; border-radius:5px; cursor:pointer;" onclick="updateRange('logoSize', 95, 'lblLogoSize', 'px'); const inp=document.querySelector('input[oninput*=\'logoSize\']'); if(inp) inp.value=95;">크게(95)</button>
                <button type="button" class="btn-sm" style="flex:1; padding:4px 0; font-size:10.5px; background:#f1f5f9; color:#475569; border:1px solid #cbd5e1; border-radius:5px; cursor:pointer;" onclick="updateRange('logoSize', 150, 'lblLogoSize', 'px'); const inp=document.querySelector('input[oninput*=\'logoSize\']'); if(inp) inp.value=150;">대형(150)</button>
                <button type="button" class="btn-sm" style="flex:1; padding:4px 0; font-size:10.5px; background:#f1f5f9; color:#475569; border:1px solid #cbd5e1; border-radius:5px; cursor:pointer;" onclick="updateRange('logoSize', 210, 'lblLogoSize', 'px'); const inp=document.querySelector('input[oninput*=\'logoSize\']'); if(inp) inp.value=210;">특대(210)</button>
              </div>
            </div>
            <div style="margin-top:10px; display:flex; flex-direction:column; gap:6px;">
              ${hasMyPageLogo ? `
                <button type="button" class="btn-action btn-action-ghost" style="width:100%; justify-content:center; font-size:12px; color:#eab308; border-color:rgba(234,179,8,0.3);" onclick="restoreToMyPageLogo()">
                  <i class="fa-solid fa-cloud-arrow-down"></i> 마이페이지 등록 로고로 복원
                </button>
              ` : ''}
              ${(s.logoUrl || getRegisteredLogo()) ? `
                <button type="button" class="btn-sm" style="width:100%; padding:9px; background:#dc2626; color:#fff; border:none; border-radius:6px; cursor:pointer; font-size:12px; font-weight:800;" onclick="deleteCustomLogo()">
                  <i class="fa-solid fa-trash"></i> 등록된 로고 삭제 및 기본 배지로 복원
                </button>
              ` : ''}
            </div>
          ` : ''}
        </div>
      </div>
      <div class="drawer-footer">
        <button type="button" class="btn-action btn-action-save" style="width:100%; justify-content:center;" onclick="saveDesignToVault()">
          <i class="fa-solid fa-floppy-disk"></i> 현재 표지 보관함에 저장
        </button>
      </div>
    `;
  }
  // 5. 프로필 (설계사 정보)
  else if (currentTool === 'profile') {
    const myData = getMyPageRegisteredData();
    const posPlanner = getElementPos('planner');
    drawer.innerHTML = `
      <div class="drawer-header">
        <div class="drawer-title"><i class="fa-solid fa-user-tie" style="color:#0284c7;"></i> 설계사 프로필</div>
        <span class="drawer-badge">${isPlannerEditUnlocked ? '직접 수정 중' : '마이페이지 연동'}</span>
      </div>
      <div class="drawer-body">
        <div class="slot-card" id="cardSecPlanner">
          <div class="form-section-title" style="display:flex; justify-content:space-between; align-items:center;">
            <span><i class="fa-solid fa-id-card-clip" style="color:#0284c7;"></i> 설계사 정보</span>
            <div style="display:flex; align-items:center; gap:6px;">
              <span class="value-badge" style="background:${isPlannerEditUnlocked ? '#fffbeb' : '#f0f9ff'}; color:${isPlannerEditUnlocked ? '#d97706' : '#0284c7'}; border:1px solid ${isPlannerEditUnlocked ? '#fde68a' : '#bae6fd'}; font-size:10px;">
                <i class="fa-solid ${isPlannerEditUnlocked ? 'fa-pen' : 'fa-cloud-arrow-down'}"></i> ${isPlannerEditUnlocked ? '직접 수정 모드' : '마이페이지 연동됨'}
              </span>
              <button type="button" onclick="togglePlannerEditLock()" style="background:#f1f5f9; color:${isPlannerEditUnlocked ? '#d97706' : '#475569'}; border:1px solid #cbd5e1; border-radius:6px; padding:4px 9px; font-size:11px; cursor:pointer; font-weight:700;" title="${isPlannerEditUnlocked ? '마이페이지 연동 잠금으로 전환' : '임의로 직접 수정하기'}">
                <i class="fa-solid ${isPlannerEditUnlocked ? 'fa-lock' : 'fa-pen'}"></i> ${isPlannerEditUnlocked ? '잠금' : '직접수정'}
              </button>
            </div>
          </div>

          <p style="font-size:11.5px; color:#64748b; margin:6px 0 14px; line-height:1.5;">
            ${isPlannerEditUnlocked 
              ? '임의로 프로필 문구를 직접 수정할 수 있는 상태입니다.' 
              : '마이페이지에서 불러온 프로필 정보입니다. 표지 하단 정보에 자동 반영되며, 스튜디오에서는 위치 조정이 가능합니다.'}
          </p>

          <!-- 실제 입력폼 형태 (불러와진 상태로 표현) -->
          <div class="tool-group">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
              <label class="tool-label" style="margin:0;">설계사 성함</label>
              ${!isPlannerEditUnlocked ? `<span style="font-size:10px; color:#0284c7; font-weight:700;"><i class="fa-solid fa-link" style="font-size:9px;"></i> 불러옴</span>` : ''}
            </div>
            <div style="position:relative;">
              <input type="text" class="tool-input" id="inpPlannerName" value="${s.plannerName || ''}" ${!isPlannerEditUnlocked ? 'readonly' : ''} oninput="updateCoverField('plannerName', this.value)" style="${!isPlannerEditUnlocked ? 'background:#f8fafc; color:#0f172a; border-color:#cbd5e1; cursor:default; font-weight:700; padding-right:32px;' : 'font-weight:700;'}">
              ${!isPlannerEditUnlocked ? `<i class="fa-solid fa-check" style="position:absolute; right:11px; top:50%; transform:translateY(-50%); color:#0284c7; font-size:11px;" title="마이페이지에서 불러옴"></i>` : ''}
            </div>
          </div>

          <div class="tool-group">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
              <label class="tool-label" style="margin:0;">직책 / 타이틀</label>
              ${!isPlannerEditUnlocked ? `<span style="font-size:10px; color:#0284c7; font-weight:700;"><i class="fa-solid fa-link" style="font-size:9px;"></i> 불러옴</span>` : ''}
            </div>
            <div style="position:relative;">
              <input type="text" class="tool-input" id="inpPlannerRole" value="${s.plannerRole || ''}" ${!isPlannerEditUnlocked ? 'readonly' : ''} oninput="updateCoverField('plannerRole', this.value)" style="${!isPlannerEditUnlocked ? 'background:#f8fafc; color:#0f172a; border-color:#cbd5e1; cursor:default; font-weight:700; padding-right:32px;' : 'font-weight:700;'}">
              ${!isPlannerEditUnlocked ? `<i class="fa-solid fa-check" style="position:absolute; right:11px; top:50%; transform:translateY(-50%); color:#0284c7; font-size:11px;" title="마이페이지에서 불러옴"></i>` : ''}
            </div>
          </div>

          <div class="tool-group">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
              <label class="tool-label" style="margin:0;">연락처</label>
              ${!isPlannerEditUnlocked ? `<span style="font-size:10px; color:#0284c7; font-weight:700;"><i class="fa-solid fa-link" style="font-size:9px;"></i> 불러옴</span>` : ''}
            </div>
            <div style="position:relative;">
              <input type="text" class="tool-input" id="inpPlannerPhone" value="${s.plannerPhone || ''}" ${!isPlannerEditUnlocked ? 'readonly' : ''} oninput="updateCoverField('plannerPhone', this.value)" style="${!isPlannerEditUnlocked ? 'background:#f8fafc; color:#0f172a; border-color:#cbd5e1; cursor:default; font-weight:700; padding-right:32px;' : 'font-weight:700;'}">
              ${!isPlannerEditUnlocked ? `<i class="fa-solid fa-check" style="position:absolute; right:11px; top:50%; transform:translateY(-50%); color:#0284c7; font-size:11px;" title="마이페이지에서 불러옴"></i>` : ''}
            </div>
          </div>

          <div class="tool-group">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
              <label class="tool-label" style="margin:0;">소속 본부 / 회사</label>
              ${!isPlannerEditUnlocked ? `<span style="font-size:10px; color:#0284c7; font-weight:700;"><i class="fa-solid fa-link" style="font-size:9px;"></i> 불러옴</span>` : ''}
            </div>
            <div style="position:relative;">
              <input type="text" class="tool-input" id="inpPlannerOrg" value="${s.plannerOrg || ''}" ${!isPlannerEditUnlocked ? 'readonly' : ''} oninput="updateCoverField('plannerOrg', this.value)" style="${!isPlannerEditUnlocked ? 'background:#f8fafc; color:#0f172a; border-color:#cbd5e1; cursor:default; font-weight:700; padding-right:32px;' : 'font-weight:700;'}">
              ${!isPlannerEditUnlocked ? `<i class="fa-solid fa-check" style="position:absolute; right:11px; top:50%; transform:translateY(-50%); color:#0284c7; font-size:11px;" title="마이페이지에서 불러옴"></i>` : ''}
            </div>
          </div>

          <!-- 위치 이동 조작 -->
          <div class="tool-group" style="margin-top:16px; padding-top:14px; border-top:1px solid #e2e8f0;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
              <label class="tool-label" style="margin:0;">표지 하단 프로필 위치 조정</label>
              <span class="value-badge" id="lblPlannerPosY">${posPlanner.y}px</span>
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px;">
              <button type="button" class="btn-action btn-action-ghost" style="justify-content:center; font-size:12px; padding:8px;" onclick="adjustPlannerPos(-10)">
                <i class="fa-solid fa-arrow-up"></i> 위로 10px
              </button>
              <button type="button" class="btn-action btn-action-ghost" style="justify-content:center; font-size:12px; padding:8px;" onclick="adjustPlannerPos(10)">
                <i class="fa-solid fa-arrow-down"></i> 아래로 10px
              </button>
            </div>
          </div>

          <div style="margin-top:10px; display:flex; flex-direction:column; gap:6px;">
            <button type="button" class="btn-action btn-action-ghost" style="width:100%; justify-content:center; font-size:12px;" onclick="resetCanvasElementPosition('planner')">
              <i class="fa-solid fa-rotate-left"></i> 기본 위치로 리셋
            </button>
            <button type="button" class="btn-action btn-action-ghost" style="width:100%; justify-content:center; font-size:12px; color:#0284c7; border-color:rgba(2,132,199,0.3);" onclick="syncFromMyPage(true)">
              <i class="fa-solid fa-arrows-rotate"></i> 마이페이지 최신 정보 다시 동기화
            </button>
          </div>
        </div>
      </div>
      <div class="drawer-footer">
        <button type="button" class="btn-action btn-action-save" style="width:100%; justify-content:center;" onclick="saveDesignToVault()">
          <i class="fa-solid fa-floppy-disk"></i> 현재 표지 보관함에 저장
        </button>
      </div>
    `;
  }
  // 6. 보관함
  else if (currentTool === 'vault') {
    const list = (typeof getCoverVault === 'function') ? getCoverVault() : getStoredVault();
    drawer.innerHTML = `
      <div class="drawer-header">
        <div class="drawer-title"><i class="fa-solid fa-box-archive" style="color:#0284c7;"></i> 내 보관함</div>
        <span class="drawer-badge">${list.length}개 저장됨</span>
      </div>
      <div class="drawer-body">
        ${list.length === 0 ? `
          <div style="text-align:center; padding:40px 10px; color:#64748b;">
            <i class="fa-solid fa-box-open" style="font-size:36px; margin-bottom:12px; display:block;"></i>
            보관함에 저장된 표지가 없습니다.<br>
            아래 버튼을 눌러 현재 편집본을 저장하세요.
          </div>
        ` : list.map((item, idx) => `
          <div class="vault-item-card">
            <div class="vault-item-title">${item.title || '맞춤 표지'}</div>
            <div class="vault-item-meta">
              <span>${item.clientName || '고객님'}</span>
              <span>|</span>
              <span>${item.date}</span>
            </div>
            <div class="vault-item-actions">
              <button type="button" class="btn-vault-load" onclick="loadDesignFromVault(${idx})">
                <i class="fa-solid fa-arrow-up-right-from-square"></i> 불러오기
              </button>
              <button type="button" class="btn-vault-del" onclick="deleteFromVault(${idx})" title="보관함에서 삭제">
                <i class="fa-solid fa-trash-can"></i> 삭제
              </button>
            </div>
          </div>
        `).join('')}
      </div>
      <div class="drawer-footer">
        <button type="button" class="btn-action btn-action-save" style="width:100%; justify-content:center;" onclick="saveDesignToVault()">
          <i class="fa-solid fa-floppy-disk"></i> 현재 표지 저장하기
        </button>
      </div>
    `;
  }
}

// -------------------------------------------------------------------------
// Fast Actions & Event Handlers
// -------------------------------------------------------------------------
function applyBackgroundPreset(presetId, event) {
  const drawerBody = document.querySelector('.drawer-body');
  const savedScroll = drawerBody ? drawerBody.scrollTop : 0;

  const p = BACKGROUND_PRESETS.find(b => b.id === presetId);
  if (!p) return;
  coverState.themeStyle = p.themeStyle;
  coverState.mainColor = p.mainColor;
  coverState.accentColor = p.accentColor;

  if (p.themeStyle === 'design_06' || p.themeStyle === 'design_10') {
    coverState.headlineColor = '#ffffff';
    coverState.sloganColor = '#f1f5f9';
  } else {
    if (coverState.headlineColor === '#ffffff') {
      coverState.headlineColor = '#0f172a';
    }
  }

  // Re-render tool drawer with preserved scroll
  renderToolDrawer();
  renderCoverCanvas();

  // Restore scroll position so it never scrolls to top
  const newBody = document.querySelector('.drawer-body');
  if (newBody && savedScroll > 0) {
    newBody.scrollTop = savedScroll;
  }
}

function selectThemeStyle(styleId) {
  coverState.themeStyle = styleId;
  renderToolDrawer();
  renderCoverCanvas();
}


function updateBgColor(color) {
  const drawerBody = document.querySelector('.drawer-body');
  const savedScroll = drawerBody ? drawerBody.scrollTop : 0;

  coverState.bgColor = color;
  renderToolDrawer();
  renderCoverCanvas();

  const newBody = document.querySelector('.drawer-body');
  if (newBody && savedScroll > 0) newBody.scrollTop = savedScroll;
}

function updateElementColor(color) {
  const drawerBody = document.querySelector('.drawer-body');
  const savedScroll = drawerBody ? drawerBody.scrollTop : 0;

  coverState.elementColor = color;
  coverState.mainColor = color;
  renderToolDrawer();
  renderCoverCanvas();

  const newBody = document.querySelector('.drawer-body');
  if (newBody && savedScroll > 0) newBody.scrollTop = savedScroll;
}

function updateAccentColor(color) {
  const drawerBody = document.querySelector('.drawer-body');
  const savedScroll = drawerBody ? drawerBody.scrollTop : 0;

  coverState.accentColor = color;
  renderToolDrawer();
  renderCoverCanvas();

  const newBody = document.querySelector('.drawer-body');
  if (newBody && savedScroll > 0) newBody.scrollTop = savedScroll;
}

function apply3ColorPreset(bg, element, accent) {
  const drawerBody = document.querySelector('.drawer-body');
  const savedScroll = drawerBody ? drawerBody.scrollTop : 0;

  coverState.bgColor = bg;
  coverState.elementColor = element;
  coverState.mainColor = element;
  coverState.accentColor = accent;

  renderToolDrawer();
  renderCoverCanvas();

  const newBody = document.querySelector('.drawer-body');
  if (newBody && savedScroll > 0) newBody.scrollTop = savedScroll;
}


function applyPalette(main, accent) {
  const drawerBody = document.querySelector('.drawer-body');
  const savedScroll = drawerBody ? drawerBody.scrollTop : 0;

  coverState.mainColor = main;
  coverState.accentColor = accent;
  renderToolDrawer();
  renderCoverCanvas();

  const newBody = document.querySelector('.drawer-body');
  if (newBody && savedScroll > 0) {
    newBody.scrollTop = savedScroll;
  }
}

function updateCoverField(field, val) {
  coverState[field] = val;
  renderCoverCanvas();
}

function updateRange(field, val, lblId, unit) {
  coverState[field] = parseInt(val, 10);
  const lbl = document.getElementById(lblId);
  if (lbl) lbl.innerText = val + unit;
  renderCoverCanvas();
}

function updateToggle(field, checked) {
  coverState[field] = checked;
  renderToolDrawer();
  renderCoverCanvas();
}

function togglePlannerEditLock() {
  isPlannerEditUnlocked = !isPlannerEditUnlocked;
  renderToolDrawer();
  if (isPlannerEditUnlocked) {
    showToast('프로필 직접 수정 모드가 활성화되었습니다.');
    setTimeout(() => {
      const inp = document.getElementById('inpPlannerName');
      if (inp) inp.focus();
    }, 50);
  } else {
    showToast('마이페이지 연동 잠금 상태로 전환되었습니다.');
  }
}

function toggleClientEditLock() {
  isClientEditUnlocked = !isClientEditUnlocked;
  renderToolDrawer();
  if (isClientEditUnlocked) {
    showToast('고객 성함 직접 수정 모드가 활성화되었습니다.');
    setTimeout(() => {
      const inp = document.getElementById('inpClientName');
      if (inp) inp.focus();
    }, 50);
  } else {
    showToast('파일 연동 잠금 상태로 전환되었습니다.');
  }
}

function handleClientFileUpload(input) {
  if (input.files && input.files[0]) {
    const file = input.files[0];
    let baseName = file.name.replace(/\.[^/.]+$/, "");
    let extractedName = baseName.replace(/(_|\s|-)?(보장분석|제안서|보고서|설계서|리포트|KB|DB|현대|삼성).*/gi, '').trim();
    if (!extractedName) extractedName = baseName.substring(0, 6);
    if (!extractedName.endsWith('고객님')) {
      extractedName += ' 고객님';
    }
    coverState.clientName = extractedName;
    coverState.clientSub = `${extractedName}의 건강한 삶을 위한`;
    try { localStorage.setItem('weracle_uploaded_client', extractedName); } catch (e) {}
    renderToolDrawer();
    renderCoverCanvas();
    showToast(`보장분석 파일('${file.name}')에서 고객명('${extractedName}')을 불러왔습니다.`);
  }
}

function handlePhotoUpload(input) {
  if (input.files && input.files[0]) {
    const reader = new FileReader();
    reader.onload = (e) => {
      coverState.photoUrl = e.target.result;
      renderCoverCanvas();
      showToast('내 사진이 등록되었습니다.');
    };
    reader.readAsDataURL(input.files[0]);
  }
}

function resetToSuitCharacter() {
  coverState.photoUrl = getCleanSuitSvgUrl();
  coverState.photoSize = 100;
  coverState.photoFlip = false;
  renderToolDrawer();
  renderCoverCanvas();
  showToast('기본 정장 캐릭터로 복원되었습니다.');
}

function getRegisteredLogo() {
  const myData = getMyPageRegisteredData();
  if (myData.logo) return myData.logo;
  return '';
}

function handleLogoUpload(input) {
  if (input.files && input.files[0]) {
    const reader = new FileReader();
    reader.onload = (e) => {
      coverState.logoUrl = e.target.result;
      try { localStorage.setItem('weracle_user_logo', e.target.result); } catch(err) {}
      renderToolDrawer();
      renderCoverCanvas();
      showToast('상단 로고가 등록되었습니다.');
    };
    reader.readAsDataURL(input.files[0]);
  }
}

function deleteCustomLogo() {
  coverState.logoUrl = '';
  try {
    localStorage.removeItem('weracle_user_logo');
    localStorage.removeItem('weracle_logo');
  } catch(err) {}
  renderToolDrawer();
  renderCoverCanvas();
  showToast('로고가 초기화되었습니다.');
}

// -------------------------------------------------------------------------
// Interactive Canvas Selection Engine
// -------------------------------------------------------------------------
// =========================================================================
// Canva-Style Direct Canvas Selection, Drag & Resize Engine
// =========================================================================
let selectedElementId = null;
let isDragging = false;
let isResizing = false;
let activeHandleType = 'se';
let dragStartX = 0;
let dragStartY = 0;
let initialElemX = 0;
let initialElemY = 0;

function getElementPos(id) {
  if (!coverState.positions) {
    coverState.positions = {
      headline: { x: 0, y: 0 },
      client: { x: 0, y: 0 },
      slogan: { x: 0, y: 0 },
      photo: { x: 0, y: 0 },
      logo: { x: 0, y: 0 },
      planner: { x: 0, y: 0 }
    };
  }
  if (!coverState.positions[id]) coverState.positions[id] = { x: 0, y: 0 };
  return coverState.positions[id];
}

function adjustPlannerPos(deltaY) {
  const pos = getElementPos('planner');
  pos.y += deltaY;
  renderCoverCanvas();
  const lbl = document.getElementById('lblPlannerPosY');
  if (lbl) lbl.innerText = pos.y + 'px';
  setTimeout(updateSelectionOverlay, 30);
}

function highlightLeftDrawerCard(cardId) {
  if (!cardId) return;
  setTimeout(() => {
    document.querySelectorAll('.slot-card.canvas-linked-highlight').forEach(el => {
      el.classList.remove('canvas-linked-highlight');
      el.style.outline = '';
      el.style.boxShadow = '';
    });
    const card = document.getElementById(cardId);
    if (card) {
      card.classList.add('canvas-linked-highlight');
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      card.style.outline = '2px solid #0284c7';
      card.style.boxShadow = '0 0 0 4px rgba(2, 132, 199, 0.15)';
      clearTimeout(window.__drawerHighlightTimer);
      window.__drawerHighlightTimer = setTimeout(() => {
        card.style.outline = '';
        card.style.boxShadow = '';
        card.classList.remove('canvas-linked-highlight');
      }, 2200);
    }
  }, 40);
}

function selectCanvasElement(elementId, event) {
  if (event) event.stopPropagation();
  selectedElementId = elementId;

  // 캔버스 요소 -> 좌측 패널 탭 및 정확히 연결되는 카드 매핑 (7종 전체 100% 연결)
  const linkMap = {
    headline: { tool: 'text', cardId: 'cardSecTitle' },
    client:   { tool: 'text', cardId: 'cardSecClient' },
    slogan:   { tool: 'text', cardId: 'cardSecSlogan' },
    summary:  { tool: 'text', cardId: 'cardSecSummary' },
    photo:    { tool: 'photo', cardId: 'cardSecPhoto' },
    logo:     { tool: 'logo', cardId: 'cardSecLogo' },
    planner:  { tool: 'profile', cardId: 'cardSecPlanner' }
  };

  const linked = linkMap[elementId];
  if (linked) {
    if (currentTool !== linked.tool) {
      setStudioTool(linked.tool);
    }
    highlightLeftDrawerCard(linked.cardId);
  }

  updateSelectionOverlay();
}

function deselectCanvasElement() {
  selectedElementId = null;
  const overlay = document.getElementById('canvasSelectionOverlay');
  if (overlay) overlay.classList.remove('active');
  document.querySelectorAll('.canvas-movable').forEach(el => el.classList.remove('canvas-active'));
}

function updateSelectionOverlay() {
  const overlay = document.getElementById('canvasSelectionOverlay');
  if (!overlay) return;

  if (!selectedElementId) {
    overlay.classList.remove('active');
    return;
  }

  const targetEl = document.getElementById('canvasEl_' + selectedElementId);
  const canvasCover = document.getElementById('canvasCover');
  if (!targetEl || !canvasCover) {
    overlay.classList.remove('active');
    return;
  }

  // Exact target bounds: for photo and logo, use the image element; for headline, use h1
  let measureEl = targetEl;
  if (selectedElementId === 'photo' || selectedElementId === 'logo') {
    const img = targetEl.querySelector('img');
    if (img) measureEl = img;
  } else if (selectedElementId === 'headline') {
    const h1 = targetEl.querySelector('h1');
    if (h1) measureEl = h1;
  }

  const canvasRect = canvasCover.getBoundingClientRect();
  const targetRect = measureEl.getBoundingClientRect();

  const left = (targetRect.left - canvasRect.left) / currentZoom;
  const top = (targetRect.top - canvasRect.top) / currentZoom;
  const width = targetRect.width / currentZoom;
  const height = targetRect.height / currentZoom;

  overlay.style.left = Math.round(left) + 'px';
  overlay.style.top = Math.round(top) + 'px';
  overlay.style.width = Math.round(width) + 'px';
  overlay.style.height = Math.round(height) + 'px';
  overlay.classList.add('active');

  document.querySelectorAll('.canvas-movable').forEach(el => el.classList.remove('canvas-active'));
  targetEl.classList.add('canvas-active');

  renderFloatingToolbar(selectedElementId, top);
}

function renderFloatingToolbar(elementId, topPos) {
  const tb = document.getElementById('canvasFloatingToolbar');
  if (!tb) return;

  if (topPos < 55) {
    tb.style.top = '10px';
    tb.style.bottom = 'auto';
  } else {
    tb.style.top = '-46px';
    tb.style.bottom = 'auto';
  }

  // 1. Planner profile toolbar (위치 이동 & 리셋)
  if (elementId === 'planner') {
    tb.innerHTML = `
      <span class="quick-tb-badge" style="background:#0f172a; color:#38bdf8; font-weight:800;">
        <i class="fa-solid fa-id-card"></i> 설계사 프로필 (위치 이동)
      </span>
      <button type="button" class="quick-tb-btn" onclick="adjustPlannerPos(-15)" title="위로 이동">
        <i class="fa-solid fa-arrow-up"></i> 위로
      </button>
      <button type="button" class="quick-tb-btn" onclick="adjustPlannerPos(15)" title="아래로 이동">
        <i class="fa-solid fa-arrow-down"></i> 아래로
      </button>
      <button type="button" class="quick-tb-btn" onclick="resetCanvasElementPosition('planner')" title="원래 위치로 리셋">
        <i class="fa-solid fa-rotate-left"></i> 위치리셋
      </button>
      <button type="button" class="quick-tb-btn btn-close" onclick="deselectCanvasElement()" title="선택 완료">
        <i class="fa-solid fa-check"></i>
      </button>
    `;
    return;
  }

  // 2. Client customer toolbar
  if (elementId === 'client') {
    tb.innerHTML = `
      <span class="quick-tb-badge" style="background:#0f172a; color:#10b981; font-weight:800;">
        <i class="fa-solid fa-user-tag"></i> 고객 성함
      </span>
      <button type="button" class="quick-tb-btn" onclick="stepCanvasElementSize(-1)" title="크기 축소">
        <i class="fa-solid fa-minus"></i>
      </button>
      <span class="quick-tb-badge" id="lblFloatingSize">${coverState.clientSize}px</span>
      <button type="button" class="quick-tb-btn" onclick="stepCanvasElementSize(1)" title="크기 확대">
        <i class="fa-solid fa-plus"></i>
      </button>
      <button type="button" class="quick-tb-btn" onclick="enableDirectInlineTextEdit('client')" title="글자 바로 수정">
        <i class="fa-solid fa-pen"></i> 글자수정
      </button>
      <button type="button" class="quick-tb-btn" onclick="resetCanvasElementPosition('client')" title="원래 위치로 리셋">
        <i class="fa-solid fa-rotate-left"></i> 위치리셋
      </button>
      <button type="button" class="quick-tb-btn btn-close" onclick="deselectCanvasElement()" title="선택 완료">
        <i class="fa-solid fa-check"></i>
      </button>
    `;
    return;
  }

  let sizeLabel = '';
  if (elementId === 'headline') sizeLabel = coverState.headlineSize + 'px';
  else if (elementId === 'photo') sizeLabel = coverState.photoSize + '%';
  else if (elementId === 'logo') sizeLabel = coverState.logoSize + 'px';
  else if (elementId === 'slogan') sizeLabel = coverState.sloganSize + 'px';
  else if (elementId === 'summary') sizeLabel = (coverState.summarySize || 15) + 'px';

  const isText = (elementId === 'headline' || elementId === 'slogan');

  tb.innerHTML = `
    <button type="button" class="quick-tb-btn" onclick="stepCanvasElementSize(-1)" title="크기 축소">
      <i class="fa-solid fa-minus"></i>
    </button>
    <span class="quick-tb-badge" id="lblFloatingSize">${sizeLabel}</span>
    <button type="button" class="quick-tb-btn" onclick="stepCanvasElementSize(1)" title="크기 확대">
      <i class="fa-solid fa-plus"></i>
    </button>
    ${isText ? `
      <button type="button" class="quick-tb-btn" onclick="enableDirectInlineTextEdit('${elementId}')" title="글자 바로 수정">
        <i class="fa-solid fa-pen"></i> 글자수정
      </button>
    ` : ''}
    ${elementId === 'summary' ? `
      <button type="button" class="quick-tb-btn" onclick="focusCanvasElement('cardSecSummary', 'inpSummaryItems')" title="좌측 패널에서 항목 수정">
        <i class="fa-solid fa-pen"></i> 내용수정
      </button>
    ` : ''}
    ${elementId === 'photo' ? `
      <button type="button" class="quick-tb-btn" onclick="togglePhotoFlip()" title="좌우 반전">
        <i class="fa-solid fa-arrows-left-right"></i> 반전
      </button>
    ` : ''}
    <button type="button" class="quick-tb-btn" onclick="resetCanvasElementPosition('${elementId}')" title="원래 위치로 리셋">
      <i class="fa-solid fa-rotate-left"></i> 위치리셋
    </button>
    <button type="button" class="quick-tb-btn btn-close" onclick="deselectCanvasElement()" title="선택 완료">
      <i class="fa-solid fa-check"></i>
    </button>
  `;
}

function stepCanvasElementSize(delta) {
  if (!selectedElementId) return;

  if (selectedElementId === 'headline') {
    coverState.headlineSize = Math.max(28, Math.min(84, coverState.headlineSize + delta * 3));
    const lbl = document.getElementById('lblHeadlineSize');
    if (lbl) lbl.innerText = coverState.headlineSize + 'px';
    const inp = document.querySelector('input[oninput*="headlineSize"]');
    if (inp) inp.value = coverState.headlineSize;
  } else if (selectedElementId === 'photo') {
    coverState.photoSize = Math.max(30, Math.min(220, coverState.photoSize + delta * 5));
    const lbl = document.getElementById('lblPhotoSize');
    if (lbl) lbl.innerText = coverState.photoSize + '%';
    const inp = document.querySelector('input[oninput*="photoSize"]');
    if (inp) inp.value = coverState.photoSize;
  } else if (selectedElementId === 'logo') {
    coverState.logoSize = Math.max(20, Math.min(260, coverState.logoSize + delta * 3));
    const lbl = document.getElementById('lblLogoSize');
    if (lbl) lbl.innerText = coverState.logoSize + 'px';
    const inp = document.querySelector('input[oninput*="logoSize"]');
    if (inp) inp.value = coverState.logoSize;
  } else if (selectedElementId === 'client') {
    coverState.clientSize = Math.max(10, Math.min(26, coverState.clientSize + delta));
    const lbl = document.getElementById('lblClientSize');
    if (lbl) lbl.innerText = coverState.clientSize + 'px';
    const inp = document.querySelector('input[oninput*="clientSize"]');
    if (inp) inp.value = coverState.clientSize;
  } else if (selectedElementId === 'slogan') {
    coverState.sloganSize = Math.max(9, Math.min(24, Math.round((coverState.sloganSize + delta * 0.5) * 10) / 10));
    const lbl = document.getElementById('lblSloganSize');
    if (lbl) lbl.innerText = coverState.sloganSize + 'px';
  } else if (selectedElementId === 'summary') {
    coverState.summarySize = Math.max(11, Math.min(24, Math.round(((coverState.summarySize || 15) + delta * 0.5) * 10) / 10));
    const lbl = document.getElementById('lblSummarySize');
    if (lbl) lbl.innerText = coverState.summarySize + 'px';
  }

  renderCoverCanvas();
  setTimeout(updateSelectionOverlay, 30);
}

function togglePhotoFlip() {
  coverState.photoFlip = !coverState.photoFlip;
  renderToolDrawer();
  renderCoverCanvas();
  setTimeout(updateSelectionOverlay, 30);
}

function resetCanvasElementPosition(elementId) {
  const pos = getElementPos(elementId);
  pos.x = 0;
  pos.y = 0;
  renderCoverCanvas();
  setTimeout(updateSelectionOverlay, 30);
  showToast('위치가 기본값으로 복원되었습니다.');
}

function enableDirectInlineTextEdit(elementId) {
  let target = null;
  if (elementId === 'headline') target = document.getElementById('canvasText_headline');
  else if (elementId === 'client') target = document.getElementById('canvasText_client');
  else if (elementId === 'slogan') target = document.getElementById('canvasText_slogan');

  if (!target) return;
  target.contentEditable = 'true';
  target.focus();
  target.style.outline = '2px solid #38bdf8';
  target.style.borderRadius = '4px';

  target.oninput = () => {
    if (elementId === 'headline') {
      coverState.headline = target.innerText;
      const inp = document.getElementById('inpHeadline');
      if (inp) inp.value = target.innerText;
    } else if (elementId === 'client') {
      coverState.clientName = target.innerText;
      const inp = document.getElementById('inpClientName');
      if (inp) inp.value = target.innerText;
    } else if (elementId === 'slogan') {
      coverState.sloganBody = target.innerText;
      const inp = document.getElementById('inpSloganBody');
      if (inp) inp.value = target.innerText;
    }
    updateSelectionOverlay();
  };

  target.onblur = () => {
    target.contentEditable = 'false';
    target.style.outline = '';
    renderCoverCanvas();
    updateSelectionOverlay();
  };
}

function onCanvasMovableMouseDown(e, elementId) {
  if (e.target.isContentEditable) return;
  e.preventDefault();
  e.stopPropagation();

  selectCanvasElement(elementId);

  isDragging = true;
  dragStartX = e.clientX;
  dragStartY = e.clientY;

  const pos = getElementPos(elementId);
  initialElemX = pos.x;
  initialElemY = pos.y;

  const targetEl = document.getElementById('canvasEl_' + elementId);
  if (targetEl) targetEl.classList.add('canvas-dragging');

  window.addEventListener('mousemove', onCanvasDragMouseMove);
  window.addEventListener('mouseup', onCanvasDragMouseUp);
}

function onCanvasDragMouseMove(e) {
  if (isDragging && selectedElementId) {
    const dx = (e.clientX - dragStartX) / currentZoom;
    const dy = (e.clientY - dragStartY) / currentZoom;

    const pos = getElementPos(selectedElementId);
    pos.x = Math.round(initialElemX + dx);
    pos.y = Math.round(initialElemY + dy);

    const targetEl = document.getElementById('canvasEl_' + selectedElementId);
    if (targetEl) {
      targetEl.style.transform = `translate(${pos.x}px, ${pos.y}px)`;
    }
    if (selectedElementId === 'planner') {
      const lbl = document.getElementById('lblPlannerPosY');
      if (lbl) lbl.innerText = pos.y + 'px';
    }
    updateSelectionOverlay();
  } else if (isResizing && selectedElementId) {
    const dx = (e.clientX - dragStartX) / currentZoom;
    const dy = (e.clientY - dragStartY) / currentZoom;
    let delta = 0;

    if (activeHandleType === 'se') {
      delta = (dx + dy) / 2;
    } else if (activeHandleType === 'sw') {
      delta = (-dx + dy) / 2;
    } else if (activeHandleType === 'ne') {
      delta = (dx - dy) / 2;
    } else if (activeHandleType === 'nw') {
      delta = (-dx - dy) / 2;
    }

    if (Math.abs(delta) >= 8) {
      stepCanvasElementSize(delta > 0 ? 1 : -1);
      dragStartX = e.clientX;
      dragStartY = e.clientY;
    }
  }
}

function onCanvasDragMouseUp(e) {
  if (isDragging && selectedElementId) {
    const targetEl = document.getElementById('canvasEl_' + selectedElementId);
    if (targetEl) targetEl.classList.remove('canvas-dragging');
    isDragging = false;
  }
  if (isResizing) {
    isResizing = false;
  }
  window.removeEventListener('mousemove', onCanvasDragMouseMove);
  window.removeEventListener('mouseup', onCanvasDragMouseUp);
}

function initCanvasDirectInteraction() {
  const canvasCover = document.getElementById('canvasCover');
  const canvasStage = document.getElementById('canvasStage');

  if (canvasStage) {
    canvasStage.addEventListener('click', (e) => {
      if (e.target === canvasStage || e.target === canvasCover || e.target.classList.contains('canvas-bg-layer')) {
        deselectCanvasElement();
      }
    });
  }

  document.querySelectorAll('.canvas-corner-handle').forEach(handle => {
    handle.addEventListener('mousedown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      isResizing = true;
      activeHandleType = handle.dataset.handle || 'se';
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      window.addEventListener('mousemove', onCanvasDragMouseMove);
      window.addEventListener('mouseup', onCanvasDragMouseUp);
    });
  });
}

function focusCanvasElement(targetCardId, inputId) {
  if (targetCardId === 'cardSecPhoto') currentTool = 'photo';
  else if (targetCardId === 'cardSecLogo') currentTool = 'logo';
  else if (targetCardId === 'cardSecPlanner') currentTool = 'profile';
  else if (targetCardId === 'cardSecBg') currentTool = 'bg';
  else currentTool = 'text';

  renderToolNav();
  renderToolDrawer();

  setTimeout(() => {
    const card = document.getElementById(targetCardId);
    if (card) {
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    const inp = document.getElementById(inputId);
    if (inp) {
      inp.focus();
      inp.style.outline = '3px solid #38bdf8';
      inp.style.outlineOffset = '2px';
      setTimeout(() => { inp.style.outline = ''; inp.style.outlineOffset = ''; }, 1400);
    }
  }, 60);
}

// -------------------------------------------------------------------------
// Right Canvas Rendering (Clean, Standard, Beautiful Cover)
// -------------------------------------------------------------------------
function renderCoverCanvas() {
  const canvas = document.getElementById('canvasCover');
  if (!canvas) return;
  const s = coverState;

  // 3-Tier Colors
  const bg = s.bgColor || '#ffffff';
  const element = s.elementColor || s.mainColor || '#0284c7';
  const accent = s.accentColor || '#38bdf8';
  const main = element; // backward compatibility

  // Background Brightness Detection for High-Contrast Text Legibility
  function isDark(hex) {
    if (!hex || typeof hex !== 'string' || !hex.startsWith('#')) return false;
    let r = 0, g = 0, b = 0;
    if (hex.length === 4) {
      r = parseInt(hex[1] + hex[1], 16);
      g = parseInt(hex[2] + hex[2], 16);
      b = parseInt(hex[3] + hex[3], 16);
    } else if (hex.length >= 7) {
      r = parseInt(hex.slice(1, 3), 16);
      g = parseInt(hex.slice(3, 5), 16);
      b = parseInt(hex.slice(5, 7), 16);
    }
    return (r * 299 + g * 587 + b * 114) / 1000 < 130;
  }
  const isDarkBg = isDark(bg);
  const textMainColor = isDarkBg ? '#ffffff' : '#0f172a';
  const textSubColor = isDarkBg ? '#cbd5e1' : '#64748b';
  const cardBg = isDarkBg ? 'rgba(255,255,255,0.08)' : '#ffffff';
  const cardBorder = isDarkBg ? 'rgba(255,255,255,0.18)' : '#e2e8f0';

  const posLogo = getElementPos('logo');
  const posPhoto = getElementPos('photo');
  const posHeadline = getElementPos('headline');
  const posClient = getElementPos('client');
  const posSlogan = getElementPos('slogan');
  const posSummary = getElementPos('summary');
  const posPlanner = getElementPos('planner');

  // 1. Logo HTML
  let logoInnerHtml = '';
  if (s.showLogo) {
    const logoSrc = s.logoUrl || getRegisteredLogo();
    if (logoSrc) {
      logoInnerHtml = `
        <div style="display:inline-flex; align-items:center; padding:4px;">
          <img src="${logoSrc}" style="height:${s.logoSize || 42}px; max-width:480px; width:auto; object-fit:contain; filter:drop-shadow(0 2px 6px rgba(0,0,0,0.12));" />
        </div>
      `;
    } else {
      logoInnerHtml = `
        <div style="display:inline-flex; align-items:center; gap:8px; padding:6px 14px; border-radius:10px; background:${cardBg}; border:1px solid ${cardBorder}; box-shadow:0 4px 12px rgba(0,0,0,0.08);">
          <div style="width:28px; height:28px; border-radius:6px; background:linear-gradient(135deg, ${element}, ${accent}); display:flex; align-items:center; justify-content:center; color:#fff; font-size:13px; font-weight:900;">
            <i class="fa-solid fa-shapes"></i>
          </div>
          <div style="text-align:left;">
            <div style="font-size:9px; font-weight:800; color:${element}; letter-spacing:0.5px;">WERACLE BRAND</div>
            <div style="font-size:12px; font-weight:900; color:${textMainColor};">${s.plannerOrg || '위라클 파이낸셜'}</div>
          </div>
        </div>
      `;
    }
  }

  const logoHtml = s.showLogo ? `
    <div id="canvasEl_logo" class="canvas-movable" onmousedown="onCanvasMovableMouseDown(event, 'logo')" title="클릭하여 로고 위치/크기 조절" style="transform:translate(${posLogo.x}px, ${posLogo.y}px); display:inline-flex; align-items:center; z-index:25;">
      ${logoInnerHtml}
    </div>
  ` : '';

  // 2. Photo HTML
  let photoHtml = '';
  if (s.showPhoto && s.photoUrl) {
    const sc = s.photoSize / 100;
    const flip = s.photoFlip ? 'scaleX(-1)' : '';
    const photoH = Math.round(440 * sc);
    photoHtml = `
      <div id="canvasEl_photo" class="canvas-movable" onmousedown="onCanvasMovableMouseDown(event, 'photo')" title="클릭하여 내 사진 위치/크기 조절" style="transform:translate(${posPhoto.x}px, ${posPhoto.y}px); position:absolute; right:20px; bottom:44px; z-index:18; display:inline-flex; align-items:flex-end; justify-content:center; pointer-events:auto; line-height:0;">
        <img id="canvasImg_photo" src="${s.photoUrl}" style="height:${photoH}px; max-height:780px; width:auto; max-width:560px; object-fit:contain; transform:${flip}; transform-origin:bottom center; filter:drop-shadow(0 20px 25px rgba(0,0,0,0.3)); -webkit-mask-image:linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 90%, rgba(0,0,0,0) 100%); mask-image:linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 90%, rgba(0,0,0,0) 100%); display:block; pointer-events:none;" />
      </div>
    `;
  }

  // 3. Footer Bar HTML (설계사 네임표 바)
  const footerHtml = `
    <div id="canvasEl_planner" class="canvas-movable" onmousedown="onCanvasMovableMouseDown(event, 'planner')" title="클릭하여 설계사 네임표 위치 이동" style="transform:translate(${posPlanner.x}px, ${posPlanner.y}px); position:absolute; bottom:0; left:0; width:100%; height:44px; background:linear-gradient(90deg, #091426, #112847, #091426); border-top:1px solid rgba(255,255,255,0.15); display:flex; align-items:center; justify-content:space-between; padding:0 24px; color:#ffffff; font-size:11px; font-weight:600; z-index:30; box-sizing:border-box;">
      <div style="display:flex; align-items:center; gap:8px;">
        <span style="padding:2px 8px; border-radius:4px; background:rgba(56,189,248,0.2); border:1px solid rgba(56,189,248,0.35); color:${accent}; font-weight:800; font-size:10px;">${s.plannerOrg}</span>
        <span style="font-size:12px; font-weight:800; color:#ffffff;">${s.plannerName}</span>
        <span style="font-size:11px; color:#cbd5e1;">${s.plannerRole}</span>
      </div>
      <div style="color:#cbd5e1;">
        <i class="fa-solid fa-phone" style="color:${accent}; margin-right:4px;"></i>${s.plannerPhone}
      </div>
    </div>
  `;

  // Standard Client HTML
  const getClientHtml = (subColor = element, badgeBg = isDarkBg ? 'rgba(255,255,255,0.12)' : '#f1f5f9', badgeBorder = isDarkBg ? 'rgba(255,255,255,0.25)' : '#cbd5e1', badgeText = isDarkBg ? '#ffffff' : element) => `
    <div id="canvasEl_client" class="canvas-movable" onmousedown="onCanvasMovableMouseDown(event, 'client')" ondblclick="enableDirectInlineTextEdit('client')" title="클릭하여 위치/크기 조절 (더블클릭시 직접 입력)" style="transform:translate(${posClient.x}px, ${posClient.y}px); display:inline-flex; flex-direction:column; align-items:flex-start; width:fit-content; margin-bottom:8px;">
      <div style="font-size:12px; font-weight:800; color:${subColor}; letter-spacing:0.5px; margin-bottom:6px;">${s.clientSub}</div>
      <div style="display:inline-flex; align-items:center; gap:8px; padding:5px 14px; border-radius:30px; background:${badgeBg}; border:1px solid ${badgeBorder}; font-size:${s.clientSize}px; font-weight:800; color:${badgeText};">
        <span style="width:7px; height:7px; border-radius:50%; background:${accent}; display:inline-block;"></span>
        <span id="canvasText_client">${s.clientName}</span>
      </div>
    </div>
  `;

  // Standard Headline HTML
  const getHeadlineHtml = (color = textMainColor) => `
    <div id="canvasEl_headline" class="canvas-movable" onmousedown="onCanvasMovableMouseDown(event, 'headline')" ondblclick="enableDirectInlineTextEdit('headline')" title="클릭하여 대제목 위치/크기 조절 (더블클릭시 직접 입력)" style="transform:translate(${posHeadline.x}px, ${posHeadline.y}px); display:inline-block; width:fit-content; padding:2px 0;">
      <h1 id="canvasText_headline" style="display:inline-block; width:fit-content; font-size:${s.headlineSize}px; font-weight:900; line-height:1.1; color:${color}; white-space:pre-line; letter-spacing:-1px; margin:0; padding:0;">${s.headline}</h1>
    </div>
  `;

  // Standard Slogan Box HTML
  const getSloganHtml = (boxBg = cardBg, border = `1px solid ${cardBorder}`, titleColor = element, bodyColor = isDarkBg ? '#cbd5e1' : '#475569', shadow = '0 12px 30px rgba(0,0,0,0.06)', bottom = 64) => {
    if (!s.showSloganBox) return '';
    return `
      <div id="canvasEl_slogan" class="canvas-movable" onmousedown="onCanvasMovableMouseDown(event, 'slogan')" ondblclick="enableDirectInlineTextEdit('slogan')" title="클릭하여 슬로건 위치/크기 조절 (더블클릭시 직접 입력)" style="transform:translate(${posSlogan.x}px, ${posSlogan.y}px); position:absolute; left:36px; bottom:${bottom}px; max-width:320px; width:fit-content; z-index:20; background:${boxBg}; border:${border}; border-radius:14px; padding:18px 20px; box-shadow:${shadow}; box-sizing:border-box;">
        <div style="font-size:15px; font-weight:900; color:${titleColor}; margin-bottom:6px; display:flex; align-items:center; gap:6px;">
          <span style="width:6px; height:6px; border-radius:50%; background:${accent};"></span>
          ${s.sloganTitle}
        </div>
        <p id="canvasText_slogan" style="font-size:${s.sloganSize}px; line-height:1.6; color:${bodyColor}; white-space:pre-line; margin:0; padding:0;">
          ${s.sloganBody}
        </p>
      </div>
    `;
  };


  // Standard Analysis Summary Checklist HTML (첨부 디자인: 둥근 사각 블루 체크 + 깔끔한 정리 리스트)
  const getSummaryHtml = (textColor = isDarkBg ? '#f1f5f9' : '#1e293b', top = 335) => {
    if (!s.showSummaryBox) return '';
    const rawLines = String(s.summaryItems || '').split('\n').map(l => l.trim()).filter(Boolean);
    if (rawLines.length === 0) return '';
    const fSize = Number(s.summarySize) || 15;
    const iconBoxSize = Math.max(18, Math.round(fSize * 1.38));
    const checkCol = s.summaryCheckColor || '#3b82f6';
    const itemsHtml = rawLines.map(line => `
      <div style="display:flex; align-items:center; gap:10px;">
        <span style="width:${iconBoxSize}px; height:${iconBoxSize}px; border-radius:${Math.max(4, Math.round(iconBoxSize * 0.24))}px; background:${checkCol}; display:inline-flex; align-items:center; justify-content:center; flex-shrink:0; box-shadow:0 2px 6px ${checkCol}40;">
          <svg width="${Math.round(iconBoxSize * 0.62)}" height="${Math.round(iconBoxSize * 0.62)}" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
        </span>
        <span style="font-size:${fSize}px; font-weight:750; color:${textColor}; line-height:1.35; letter-spacing:-0.4px; word-break:keep-all;">${line.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</span>
      </div>
    `).join('');

    return `
      <div id="canvasEl_summary" class="canvas-movable" onmousedown="onCanvasMovableMouseDown(event, 'summary')" ondblclick="focusCanvasElement('cardSecSummary', 'inpSummaryItems')" title="클릭하여 위치/크기 조절 (더블클릭시 항목 수정)" style="transform:translate(${posSummary.x}px, ${posSummary.y}px); position:absolute; left:38px; top:${top}px; max-width:340px; width:fit-content; z-index:21; padding:8px 10px; border-radius:10px; display:flex; flex-direction:column; gap:${Math.max(9, Math.round(fSize * 0.72))}px; box-sizing:border-box;">
        ${itemsHtml}
      </div>
    `;
  };

  const style = s.themeStyle;

  // -------------------------------------------------------------
  // DESIGN 01: 소프트 아치 (Soft Arch Frame)
  // -------------------------------------------------------------
  if (style === 'design_01') {
    canvas.innerHTML = `
      <div class="canvas-bg-layer" style="position:relative; width:595px; height:842px; background:${bg}; overflow:hidden;">
        <div style="position:absolute; top:-120px; left:-50px; width:695px; height:380px; border-radius:0 0 50% 50%; background:linear-gradient(180deg, ${element}30 0%, ${element}0a 65%, rgba(0,0,0,0) 100%); z-index:1;"></div>
        <div style="position:relative; z-index:20; padding:38px 38px 0; display:flex; justify-content:space-between; align-items:flex-start;">
          <div style="max-width:340px;">
            ${getClientHtml()}
            ${getHeadlineHtml()}
          </div>
          ${logoHtml}
        </div>
        ${getSummaryHtml()}
        ${getSloganHtml()}
        ${photoHtml}
        ${footerHtml}
      </div>
    `;
  }
  // -------------------------------------------------------------
  // DESIGN 02: 헤더 블록 (Header Block & Grid)
  // -------------------------------------------------------------
  else if (style === 'design_02') {
    canvas.innerHTML = `
      <div class="canvas-bg-layer" style="position:relative; width:595px; height:842px; background:${bg}; overflow:hidden;">
        <div style="position:absolute; top:0; left:0; right:0; height:310px; background:${element}; z-index:1; padding:38px 38px 0; box-sizing:border-box;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start;">
            <div style="max-width:340px;">
              ${getClientHtml('rgba(255,255,255,0.7)', 'rgba(255,255,255,0.18)', 'rgba(255,255,255,0.25)', '#ffffff')}
              ${getHeadlineHtml('#ffffff')}
            </div>
            ${logoHtml}
          </div>
        </div>
        ${getSummaryHtml()}
        ${getSloganHtml()}
        ${photoHtml}
        ${footerHtml}
      </div>
    `;
  }
  // -------------------------------------------------------------
  // DESIGN 03: 시그니처 사선 (Signature Diagonal Two-Tone)
  // -------------------------------------------------------------
  else if (style === 'design_03' || style === 'signature') {
    canvas.innerHTML = `
      <div class="canvas-bg-layer" style="position:relative; width:595px; height:842px; background:${bg}; overflow:hidden;">
        <div style="position:absolute; top:0; left:0; width:100%; height:380px; background:${element}; clip-path:polygon(0 0, 100% 0, 100% 280px, 0 380px); z-index:1;"></div>
        <div style="position:absolute; top:0; left:0; width:100%; height:392px; background:${accent}; clip-path:polygon(0 376px, 100% 276px, 100% 288px, 0 388px); z-index:2;"></div>
        <div style="position:relative; z-index:20; padding:38px 38px 0; display:flex; justify-content:space-between; align-items:flex-start;">
          <div style="max-width:340px;">
            ${getClientHtml('rgba(255,255,255,0.7)', 'rgba(255,255,255,0.18)', 'rgba(255,255,255,0.25)', '#ffffff')}
            ${getHeadlineHtml('#ffffff')}
          </div>
          ${logoHtml}
        </div>
        ${getSummaryHtml()}
        ${getSloganHtml()}
        ${photoHtml}
        ${footerHtml}
      </div>
    `;
  }
  // -------------------------------------------------------------
  // DESIGN 04: 모던 더블 아치 (Modern Double Arch)
  // -------------------------------------------------------------
  else if (style === 'design_04') {
    canvas.innerHTML = `
      <div class="canvas-bg-layer" style="position:relative; width:595px; height:842px; background:${bg}; overflow:hidden; padding:24px; box-sizing:border-box;">
        <div style="position:absolute; inset:24px; border:2px solid ${cardBorder}; border-radius:28px 28px 0 0; pointer-events:none; z-index:2;"></div>
        <div style="position:absolute; inset:32px; border:1.5px solid ${element}; opacity:0.5; border-radius:22px 22px 0 0; pointer-events:none; z-index:2;"></div>
        <div style="position:relative; z-index:20; padding:24px 20px 0; display:flex; justify-content:space-between; align-items:flex-start;">
          <div style="max-width:340px;">
            ${getClientHtml()}
            ${getHeadlineHtml()}
          </div>
          ${logoHtml}
        </div>
        ${getSummaryHtml()}
        ${getSloganHtml()}
        ${photoHtml}
        ${footerHtml}
      </div>
    `;
  }
  // -------------------------------------------------------------
  // DESIGN 05: 스위스 미니멀 (Swiss Minimal Line Grid)
  // -------------------------------------------------------------
  else if (style === 'design_05') {
    canvas.innerHTML = `
      <div class="canvas-bg-layer" style="position:relative; width:595px; height:842px; background:${bg}; overflow:hidden; border-top:8px solid ${element};">
        <div style="position:relative; z-index:20; padding:38px 38px 0;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; border-bottom:2px solid ${textMainColor}; padding-bottom:12px; margin-bottom:18px;">
            ${getClientHtml()}
            ${logoHtml}
          </div>
          ${getHeadlineHtml()}
        </div>
        ${getSummaryHtml()}
        ${getSloganHtml()}
        ${photoHtml}
        ${footerHtml}
      </div>
    `;
  }
  // -------------------------------------------------------------
  // DESIGN 06: 글래스모피즘 (Glassmorphism Neo-Tech)
  // -------------------------------------------------------------
  else if (style === 'design_06' || style === 'magazine') {
    canvas.innerHTML = `
      <div class="canvas-bg-layer" style="position:relative; width:595px; height:842px; background:${bg}; overflow:hidden; color:${textMainColor};">
        <div style="position:absolute; top:-60px; right:-60px; width:340px; height:340px; border-radius:50%; background:radial-gradient(circle, ${element}40 0%, rgba(0,0,0,0) 70%); filter:blur(40px); z-index:1;"></div>
        <div style="position:absolute; bottom:80px; left:-80px; width:320px; height:320px; border-radius:50%; background:radial-gradient(circle, ${accent}30 0%, rgba(0,0,0,0) 70%); filter:blur(40px); z-index:1;"></div>
        <div style="position:relative; z-index:20; padding:38px 38px 0; display:flex; justify-content:space-between; align-items:flex-start;">
          <div style="max-width:340px;">
            ${getClientHtml(accent, 'rgba(255,255,255,0.12)', 'rgba(255,255,255,0.25)', '#ffffff')}
            ${getHeadlineHtml()}
          </div>
          ${logoHtml}
        </div>
        ${getSummaryHtml()}
        ${getSloganHtml('rgba(255,255,255,0.08)', `1px solid ${element}50`, accent, isDarkBg ? '#cbd5e1' : '#475569', '0 20px 40px rgba(0,0,0,0.5)', 64)}
        ${photoHtml}
        ${footerHtml}
      </div>
    `;
  }
  // -------------------------------------------------------------
  // DESIGN 07: 클래식 보증서 (Classic Certificate)
  // -------------------------------------------------------------
  else if (style === 'design_07') {
    canvas.innerHTML = `
      <div class="canvas-bg-layer" style="position:relative; width:595px; height:842px; background:${bg}; overflow:hidden; padding:24px; box-sizing:border-box;">
        <div style="position:absolute; inset:24px; border:2px solid ${element}; z-index:2; pointer-events:none;"></div>
        <div style="position:absolute; inset:30px; border:1px solid ${accent}60; z-index:2; pointer-events:none;"></div>
        <div style="position:relative; z-index:20; padding:26px 20px 0; display:flex; justify-content:space-between; align-items:flex-start;">
          <div style="max-width:340px;">
            ${getClientHtml()}
            ${getHeadlineHtml()}
          </div>
          ${logoHtml}
        </div>
        ${getSummaryHtml()}
        ${getSloganHtml()}
        ${photoHtml}
        ${footerHtml}
      </div>
    `;
  }
  // -------------------------------------------------------------
  // DESIGN 08: 핀테크 슬림 (Fintech Slim)
  // -------------------------------------------------------------
  else if (style === 'design_08' || style === 'clean') {
    canvas.innerHTML = `
      <div class="canvas-bg-layer" style="position:relative; width:595px; height:842px; background:${bg}; overflow:hidden;">
        <div style="position:relative; z-index:20; padding:38px 38px 0; display:flex; justify-content:space-between; align-items:flex-start;">
          <div style="max-width:340px;">
            ${getClientHtml()}
            ${getHeadlineHtml()}
          </div>
          ${logoHtml}
        </div>
        ${getSummaryHtml()}
        ${getSloganHtml()}
        ${photoHtml}
        ${footerHtml}
      </div>
    `;
  }
  // -------------------------------------------------------------
  // DESIGN 09: 스칸디 페블 (Scandi Organic Pebble)
  // -------------------------------------------------------------
  else if (style === 'design_09') {
    canvas.innerHTML = `
      <div class="canvas-bg-layer" style="position:relative; width:595px; height:842px; background:${bg}; overflow:hidden;">
        <div style="position:absolute; top:-80px; left:-60px; width:460px; height:380px; border-radius:60% 40% 50% 50%; background:${element}25; opacity:0.7; z-index:1;"></div>
        <div style="position:absolute; top:80px; right:-60px; width:300px; height:300px; border-radius:50% 50% 60% 40%; background:${accent}25; opacity:0.5; z-index:1;"></div>
        <div style="position:relative; z-index:20; padding:38px 38px 0; display:flex; justify-content:space-between; align-items:flex-start;">
          <div style="max-width:340px;">
            ${getClientHtml()}
            ${getHeadlineHtml()}
          </div>
          ${logoHtml}
        </div>
        ${getSummaryHtml()}
        ${getSloganHtml()}
        ${photoHtml}
        ${footerHtml}
      </div>
    `;
  }
  // -------------------------------------------------------------
  // DESIGN 10: 다크 럭셔리 (Dark Luxury Pinstripe)
  // -------------------------------------------------------------
  else if (style === 'design_10') {
    canvas.innerHTML = `
      <div class="canvas-bg-layer" style="position:relative; width:595px; height:842px; background:${bg}; overflow:hidden; color:${textMainColor}; padding:24px; box-sizing:border-box;">
        <div style="position:absolute; inset:24px; border:1px solid ${element}40; z-index:2; pointer-events:none;"></div>
        <div style="position:absolute; inset:28px; border:1px solid ${accent}; opacity:0.5; z-index:2; pointer-events:none;"></div>
        <div style="position:relative; z-index:20; padding:26px 20px 0; display:flex; justify-content:space-between; align-items:flex-start;">
          <div style="max-width:340px;">
            ${getClientHtml()}
            ${getHeadlineHtml()}
          </div>
          ${logoHtml}
        </div>
        ${getSummaryHtml()}
        ${getSloganHtml(cardBg, `1px solid ${element}40`, accent, textSubColor, '0 16px 36px rgba(0,0,0,0.6)', 64)}
        ${photoHtml}
        ${footerHtml}
      </div>
    `;
  }
  // -------------------------------------------------------------
  // DESIGN 11: 보태니컬 실루엣 (Botanical Silhouette)
  // -------------------------------------------------------------
  else if (style === 'design_11') {
    canvas.innerHTML = `
      <div class="canvas-bg-layer" style="position:relative; width:595px; height:842px; background:${bg}; overflow:hidden;">
        <svg style="position:absolute; top:-40px; right:-40px; width:360px; height:360px; opacity:0.18; z-index:1;" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
          <path fill="${element}" d="M48.2,-64.3C62.7,-54.6,74.8,-40.4,79.5,-24C84.3,-7.6,81.7,11,73.8,26.7C65.8,42.4,52.5,55.2,37.3,64.2C22.1,73.1,4.9,78.2,-12.3,77.5C-29.6,76.8,-46.8,70.2,-58.9,58.3C-71,46.3,-78,29,-79.8,11.2C-81.6,-6.6,-78.2,-24.8,-68.4,-38.5C-58.5,-52.1,-42.2,-61.2,-26.2,-69.5C-10.2,-77.8,5.4,-85.4,21.5,-83.4C37.6,-81.4,54.1,-69.8,48.2,-64.3Z" transform="translate(100 100)" />
        </svg>
        <div style="position:relative; z-index:20; padding:38px 38px 0; display:flex; justify-content:space-between; align-items:flex-start;">
          <div style="max-width:340px;">
            ${getClientHtml()}
            ${getHeadlineHtml()}
          </div>
          ${logoHtml}
        </div>
        ${getSummaryHtml()}
        ${getSloganHtml()}
        ${photoHtml}
        ${footerHtml}
      </div>
    `;
  }
  // -------------------------------------------------------------
  // DESIGN 12: 부티크 프레임 (Boutique Double Frame)
  // -------------------------------------------------------------
  else {
    canvas.innerHTML = `
      <div class="canvas-bg-layer" style="position:relative; width:595px; height:842px; background:${bg}; overflow:hidden; padding:24px; box-sizing:border-box;">
        <div style="position:absolute; inset:24px; border:2px solid ${element}; z-index:2; pointer-events:none;"></div>
        <div style="position:absolute; inset:30px; border:1px solid ${accent}40; z-index:2; pointer-events:none;"></div>
        <div style="position:relative; z-index:20; padding:26px 20px 0; display:flex; justify-content:space-between; align-items:flex-start;">
          <div style="max-width:340px;">
            ${getClientHtml()}
            ${getHeadlineHtml()}
          </div>
          ${logoHtml}
        </div>
        ${getSummaryHtml()}
        ${getSloganHtml()}
        ${photoHtml}
        ${footerHtml}
      </div>
    `;
  }

  if (selectedElementId) {
    setTimeout(updateSelectionOverlay, 30);
  }
}

function saveDesignToVault() {
  const list = getStoredVault();
  const entry = {
    id: 'sv_' + Date.now(),
    date: new Date().toLocaleDateString('ko-KR'),
    title: `${coverState.clientName} ${coverState.headline.split('\n')[0]}`,
    ...coverState
  };
  list.unshift(entry);
  if (typeof setActiveCover === 'function') { setActiveCover(entry.id); }
  try {
    if (typeof saveCoverVaultToCloud === 'function') { saveCoverVaultToCloud(list); } else { localStorage.setItem('weracle_simple_cover_vault', JSON.stringify(list)); }
    showToast('현재 표지가 보관함에 저장되었습니다.');
  } catch(e) {
    if (e && (e.name === 'QuotaExceededError' || e.code === 22 || e.code === 1014)) {
      alert('브라우저 저장 공간(5MB)이 초과되었습니다. 불필요한 표지를 정리해 주시거나 사진 크기를 줄여주세요.');
    } else {
      showToast('저장 중 오류가 발생했습니다.');
    }
  }
  if (currentTool === 'vault') renderToolDrawer();
}

function loadDesignFromVault(idx) {
  try {
    const list = (typeof getCoverVault === 'function') ? getCoverVault() : getStoredVault();
    if (list[idx]) {
      const item = list[idx];
      coverState = Object.assign({}, DEFAULT_COVER_TEMPLATE, item.state || item);
      if (typeof setActiveCover === 'function') { setActiveCover(item.id); }
      renderCoverCanvas();
      renderToolDrawer();
      showToast('보관함에서 표지를 불러왔습니다.');
    }
  } catch(e) {}
}

function deleteFromVault(idx) {
  if (!confirm('해당 표지를 보관함에서 삭제하시겠습니까?')) return;
  const list = (typeof getCoverVault === 'function') ? getCoverVault() : getStoredVault();
  if (!Array.isArray(list) || idx < 0 || idx >= list.length) return;
  list.splice(idx, 1);
  try {
    if (typeof saveCoverVault === 'function') {
      saveCoverVault(list, true);
    } else {
      localStorage.setItem('weracle_simple_cover_vault', JSON.stringify(list));
      localStorage.setItem('weracle_a4_cover_library_v2', JSON.stringify(list));
      if (typeof saveCoverVaultToCloud === 'function') {
        saveCoverVaultToCloud(list);
      }
    }
  } catch(e) {
    console.error('Delete cover error:', e);
  }
  if (currentTool === 'vault') renderToolDrawer();
  showToast('선택한 표지가 보관함에서 삭제되었습니다.');
}

// -------------------------------------------------------------------------
// Zoom Controls
// -------------------------------------------------------------------------
function zoomCanvas(delta) {
  currentZoom = Math.max(0.5, Math.min(1.5, currentZoom + delta));
  applyZoom();
}
function resetZoom() {
  currentZoom = 1.0;
  applyZoom();
}
function applyZoom() {
  const lbl = document.getElementById('lblZoom');
  if (lbl) lbl.innerText = Math.round(currentZoom * 100) + '%';
  const target = currentMode === 'cover' 
    ? document.getElementById('scalerCover')
    : document.getElementById('scalerCard');
  if (target) target.style.transform = `scale(${currentZoom})`;
  if (selectedElementId) {
    setTimeout(updateSelectionOverlay, 30);
  }
}

// -------------------------------------------------------------------------
// Studio Mode Switcher & Digital Card Preview Engine
// -------------------------------------------------------------------------
function switchStudioMode(mode) {
  currentMode = mode;
  launcherMode = mode;
  const btnCover = document.getElementById('btnModeCover');
  const btnCard = document.getElementById('btnModeCard');
  const scalerCover = document.getElementById('scalerCover');
  const scalerCard = document.getElementById('scalerCard');

  if (mode === 'cover') {
    if (btnCover) btnCover.classList.add('active');
    if (btnCard) btnCard.classList.remove('active');
    if (scalerCover) scalerCover.style.display = 'block';
    if (scalerCard) scalerCard.style.display = 'none';
    renderToolNav();
    renderToolDrawer();
    renderCoverCanvas();
  } else {
    if (btnCover) btnCover.classList.remove('active');
    if (btnCard) btnCard.classList.add('active');
    if (scalerCover) scalerCover.style.display = 'none';
    if (scalerCard) scalerCard.style.display = 'block';
    renderToolNav();
    renderToolDrawer();
    renderCardCanvas();
  }
}

// -------------------------------------------------------------------------
// Left Config Drawer for DIGITAL BUSINESS CARD (Clean, Segmented, Intuitive)
// -------------------------------------------------------------------------
function renderCardToolDrawer() {
  const drawer = document.getElementById('toolDrawer');
  if (!drawer) return;
  const c = cardState;

  // 1. 디자인 & 색상 (bg tool)
  if (currentTool === 'bg') {
    const prevBody = drawer.querySelector('.drawer-body');
    const savedScrollTop = prevBody ? prevBody.scrollTop : 0;

    drawer.innerHTML = `
      <div class="drawer-header">
        <div class="drawer-title"><i class="fa-solid fa-palette" style="color:#0284c7;"></i> 명함 디자인 & 색상</div>
        <span class="drawer-badge">6종 템플릿</span>
      </div>
      <div class="drawer-body">
        <div class="slot-card" style="padding:14px;">
          
          <!-- 1. 명함 디자인 템플릿 선택 -->
          <div class="form-section-title" style="margin-bottom:12px; display:flex; justify-content:space-between; align-items:center;">
            <span><i class="fa-solid fa-layer-group" style="color:#0284c7;"></i> 1. 명함 디자인 템플릿 선택</span>
            <span class="value-badge" style="background:#e0f2fe; color:#0284c7; font-size:10.5px; font-weight:800;">클릭 즉시 반영</span>
          </div>

          <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:8px; margin-bottom:18px;">
            ${CARD_PRESETS.map((p, idx) => {
              const num = idx + 1;
              const isSelected = c.cardDesignId === p.id;
              return `
                <div class="thumb-card ${isSelected ? 'selected' : ''}" 
                     onclick="updateCardDesign('${p.id}')"
                     style="cursor:pointer; border-radius:10px; border:${isSelected ? '2.5px solid #0284c7' : '1.5px solid #e2e8f0'}; background:#ffffff; box-shadow:${isSelected ? '0 0 0 2px rgba(2,132,199,0.3), 0 6px 14px rgba(2,132,199,0.18)' : '0 1px 4px rgba(0,0,0,0.04)'}; overflow:hidden; transition:all 0.18s ease; display:flex; flex-direction:column;">
                  <div style="display:flex; justify-content:space-between; align-items:center; padding:4px 7px; background:${isSelected ? '#0284c7' : '#f8fafc'}; border-bottom:1px solid ${isSelected ? '#0284c7' : '#e2e8f0'};">
                    <span style="font-size:11.5px; font-weight:900; color:${isSelected ? '#ffffff' : '#0f172a'};">${num}</span>
                    ${isSelected ? '<i class="fa-solid fa-circle-check" style="font-size:10px; color:#ffffff;"></i>' : '<span style="width:4px; height:4px; border-radius:50%; background:#cbd5e1;"></span>'}
                  </div>
                  <!-- Mobile Mockup Miniature -->
                  <div style="height:80px; background:${p.bgColor}; position:relative; overflow:hidden; padding:4px; display:flex; flex-direction:column; align-items:center; justify-content:${p.id === 'card_02' ? 'center' : 'flex-start'};">
                    ${p.id === 'card_01' ? `
                      <div style="width:100%; height:32px; background:#cbd5e1; border-radius:0 0 8px 8px; margin-bottom:4px;"></div>
                      <div style="width:90%; height:16px; background:${p.elementColor}; border-radius:4px; box-shadow:0 1px 3px rgba(0,0,0,0.1); margin-bottom:3px;"></div>
                      <div style="display:flex; gap:2px;">
                        <span style="width:6px; height:6px; border-radius:50%; background:${p.accentColor};"></span>
                        <span style="width:6px; height:6px; border-radius:50%; background:#10b981;"></span>
                        <span style="width:6px; height:6px; border-radius:50%; background:#e1306c;"></span>
                      </div>
                    ` : p.id === 'card_02' ? `
                      <div style="width:20px; height:20px; border-radius:50%; background:${p.accentColor}; margin-bottom:4px; border:1.5px solid #ffffff;"></div>
                      <div style="width:60%; height:5px; background:#0f172a; border-radius:2px; margin-bottom:3px;"></div>
                      <div style="width:80%; height:10px; background:${p.elementColor}; border-radius:10px; border:1px solid #e2e8f0;"></div>
                    ` : p.id === 'card_03' ? `
                      <div style="width:100%; height:100%; background:linear-gradient(145deg, #0f172a, #1e293b); padding:4px; display:flex; flex-direction:column; align-items:center; justify-content:center;">
                        <div style="width:18px; height:18px; border-radius:50%; background:#38bdf8; margin-bottom:3px;"></div>
                        <div style="width:80%; height:14px; background:rgba(255,255,255,0.15); border-radius:4px; border:1px solid rgba(255,255,255,0.2);"></div>
                      </div>
                    ` : p.id === 'card_04' ? `
                      <div style="width:88%; height:34px; background:#cbd5e1; border-radius:8px; margin-top:4px; margin-bottom:4px; box-shadow:0 1px 3px rgba(0,0,0,0.08);"></div>
                      <div style="width:88%; padding:4px 5px; background:${p.elementColor}; border-radius:6px; border:1px solid #e2e8f0; display:flex; flex-direction:column; gap:2px;">
                        <div style="display:flex; gap:3px; align-items:center;">
                          <span style="width:45%; height:4px; background:#0f172a; border-radius:2px;"></span>
                          <span style="width:28%; height:3px; background:${p.accentColor}; border-radius:2px;"></span>
                        </div>
                        <div style="width:92%; height:7px; background:#f1f5f9; border-radius:3px;"></div>
                      </div>
                    ` : p.id === 'card_05' ? `
                      <div style="width:100%; height:100%; background:#fdfbf7; padding:4px; display:flex; flex-direction:column; align-items:center; justify-content:center;">
                        <div style="width:22px; height:22px; border-radius:50%; background:#fb923c; margin-bottom:3px;"></div>
                        <div style="width:85%; height:20px; background:#ffffff; border-radius:8px; border:1px solid #fed7aa;"></div>
                      </div>
                    ` : `
                      <div style="width:100%; height:100%; background:#0a0e17; padding:4px; display:flex; flex-direction:column;">
                        <div style="width:100%; height:10px; background:#8b5cf6; margin-bottom:3px; border-radius:2px;"></div>
                        <div style="width:70%; height:6px; background:#ffffff; margin-bottom:4px;"></div>
                        <div style="width:100%; height:12px; background:#111827; border:1px solid #374151; border-radius:2px;"></div>
                      </div>
                    `}
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <!-- 2. 색상 설정 (배경 · 요소 · 강조) - 3단계 분리 -->
          <div class="form-section-title" style="margin-bottom:12px; display:flex; justify-content:space-between; align-items:center;">
            <span><i class="fa-solid fa-palette" style="color:#0284c7;"></i> 2. 색상 설정 (배경 · 요소 · 강조)</span>
            <span class="value-badge" style="background:#f0f9ff; color:#0284c7; border:1px solid #bae6fd; font-size:10px; font-weight:800;">3단계 분리</span>
          </div>

          <!-- (1) 배경색 -->
          <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:10px; padding:12px; margin-bottom:10px; box-shadow:0 1px 3px rgba(0,0,0,0.03);">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
              <div style="font-size:12.5px; font-weight:850; color:#0f172a; display:flex; align-items:center; gap:6px;">
                <span style="display:inline-block; width:13px; height:13px; border-radius:3px; background:${c.bgColor || '#f6f5ef'}; border:1.5px solid #cbd5e1;"></span>
                <span>1) 배경색</span>
              </div>
              <div style="display:flex; align-items:center; gap:6px;">
                <input type="color" value="${c.bgColor || '#f6f5ef'}" style="width:26px; height:24px; border:1px solid #cbd5e1; border-radius:4px; cursor:pointer;" onchange="updateCardBgColor(this.value)">
                <span style="font-size:10.5px; font-weight:700; color:#64748b; font-family:monospace;">${c.bgColor || '#f6f5ef'}</span>
              </div>
            </div>
            <!-- 순수 직관적 색상 칩 -->
            <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
              ${[
                '#f6f5ef', // 웜크림 (홈페이지 기본)
                '#ffffff', // 순백 화이트
                '#0f172a', // 다크 네이비
                '#fdfbf7', // 소프트 크림
                '#f0f9ff', // 스카이 틴트
                '#fdf2f8', // 핑크 틴트
                '#f0fdf4', // 민트 틴트
                '#1e293b'  // 딥 슬레이트
              ].map(hex => {
                const isActive = (c.bgColor || '#f6f5ef').toLowerCase() === hex.toLowerCase();
                const dark = (hex === '#0f172a' || hex === '#1e293b');
                return `
                  <button type="button" onclick="updateCardBgColor('${hex}')" title="${hex}" style="cursor:pointer; width:34px; height:34px; border-radius:8px; border:${isActive ? '2.5px solid #0284c7' : '1.5px solid #cbd5e1'}; background:${hex}; box-shadow:${isActive ? '0 0 0 2px rgba(2,132,199,0.35)' : '0 1px 2px rgba(0,0,0,0.05)'}; display:inline-flex; align-items:center; justify-content:center; transition:all 0.15s ease; padding:0;">
                    ${isActive ? `<i class="fa-solid fa-check" style="font-size:12px; color:${dark ? '#ffffff' : '#0284c7'};"></i>` : ''}
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          <!-- (2) 요소들 색상 -->
          <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:10px; padding:12px; margin-bottom:10px; box-shadow:0 1px 3px rgba(0,0,0,0.03);">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
              <div style="font-size:12.5px; font-weight:850; color:#0f172a; display:flex; align-items:center; gap:6px;">
                <span style="display:inline-block; width:13px; height:13px; border-radius:3px; background:${c.elementColor || '#ffffff'}; border:1px solid rgba(0,0,0,0.1);"></span>
                <span>2) 요소들 색상 (프로필카드·버튼배경)</span>
              </div>
              <div style="display:flex; align-items:center; gap:6px;">
                <input type="color" value="${c.elementColor || '#ffffff'}" style="width:26px; height:24px; border:1px solid #cbd5e1; border-radius:4px; cursor:pointer;" onchange="updateCardElementColor(this.value)">
                <span style="font-size:10.5px; font-weight:700; color:#64748b; font-family:monospace;">${c.elementColor || '#ffffff'}</span>
              </div>
            </div>
            <!-- 순수 직관적 색상 칩 -->
            <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
              ${[
                '#ffffff', // 순백 화이트
                '#0284c7', // 오션 블루
                '#1e293b', // 딥 네이비
                '#38bdf8', // 소프트 스카이
                '#2dd4bf', // 세이지 민트
                '#f472b6', // 파우더 핑크
                '#fb923c', // 피치 오렌지
                '#facc15', // 버터 옐로우
                '#a78bfa', // 라벤더
                '#f1f5f9'  // 라이트 그레이
              ].map(hex => {
                const isActive = (c.elementColor || '#ffffff').toLowerCase() === hex.toLowerCase();
                const dark = (hex === '#1e293b' || hex === '#0284c7');
                return `
                  <button type="button" onclick="updateCardElementColor('${hex}')" title="${hex}" style="cursor:pointer; width:34px; height:34px; border-radius:8px; border:${isActive ? '2.5px solid #0284c7' : '1.5px solid rgba(0,0,0,0.12)'}; background:${hex}; box-shadow:${isActive ? '0 0 0 2px rgba(2,132,199,0.35)' : '0 1px 2px rgba(0,0,0,0.05)'}; display:inline-flex; align-items:center; justify-content:center; transition:all 0.15s ease; padding:0;">
                    ${isActive ? `<i class="fa-solid fa-check" style="font-size:12px; color:${dark ? '#ffffff' : '#0f172a'};"></i>` : ''}
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          <!-- (3) 강조들 색상 -->
          <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:10px; padding:12px; margin-bottom:14px; box-shadow:0 1px 3px rgba(0,0,0,0.03);">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
              <div style="font-size:12.5px; font-weight:850; color:#0f172a; display:flex; align-items:center; gap:6px;">
                <span style="display:inline-block; width:13px; height:13px; border-radius:3px; background:${c.accentColor || '#f97316'}; border:1px solid rgba(0,0,0,0.15);"></span>
                <span>3) 강조들 색상 (브랜드광택·아이콘·예약버튼)</span>
              </div>
              <div style="display:flex; align-items:center; gap:6px;">
                <input type="color" value="${c.accentColor || '#f97316'}" style="width:26px; height:24px; border:1px solid #cbd5e1; border-radius:4px; cursor:pointer;" onchange="updateCardAccentColor(this.value)">
                <span style="font-size:10.5px; font-weight:700; color:#64748b; font-family:monospace;">${c.accentColor || '#f97316'}</span>
              </div>
            </div>
            <!-- 순수 직관적 색상 칩 -->
            <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
              ${[
                '#f97316', // 선셋 오렌지 (홈페이지 원본)
                '#0284c7', // 위라클 블루
                '#38bdf8', // 스카이 시안
                '#d97706', // 로열 골드
                '#10b981', // 에메랄드
                '#7c3aed', // 네온 바이올렛
                '#e11d48', // 로즈 핑크
                '#ffffff', // 순백 화이트
                '#0f172a'  // 딥 슬레이트
              ].map(hex => {
                const isActive = (c.accentColor || '#f97316').toLowerCase() === hex.toLowerCase();
                const dark = (hex === '#0f172a' || hex === '#0284c7' || hex === '#7c3aed' || hex === '#e11d48');
                return `
                  <button type="button" onclick="updateCardAccentColor('${hex}')" title="${hex}" style="cursor:pointer; width:34px; height:34px; border-radius:8px; border:${isActive ? '2.5px solid #0284c7' : '1.5px solid rgba(0,0,0,0.12)'}; background:${hex}; box-shadow:${isActive ? '0 0 0 2px rgba(2,132,199,0.35)' : '0 1px 2px rgba(0,0,0,0.05)'}; display:inline-flex; align-items:center; justify-content:center; transition:all 0.15s ease; padding:0;">
                    ${isActive ? `<i class="fa-solid fa-check" style="font-size:12px; color:${dark ? '#ffffff' : '#0f172a'};"></i>` : ''}
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          <!-- 3색 조화 추천 세트 -->
          <div class="form-section-title" style="margin-top:16px; margin-bottom:8px; display:flex; justify-content:space-between; align-items:center;">
            <span><i class="fa-solid fa-swatchbook" style="color:#d97706;"></i> 3색 조화 추천 세트</span>
          </div>
          <div style="display:grid; grid-template-columns:repeat(2, 1fr); gap:8px;">
            ${[
              { bg: '#f6f5ef', el: '#ffffff', ac: '#f97316' }, // 공식 웜오렌지
              { bg: '#ffffff', el: '#f8fafc', ac: '#0284c7' }, // 클린 블루
              { bg: '#0f172a', el: '#1e293b', ac: '#38bdf8' }, // 다크 네온
              { bg: '#f1f5f9', el: '#ffffff', ac: '#10b981' }, // 핀테크 그린
              { bg: '#fdfbf7', el: '#ffffff', ac: '#fb923c' }, // 소프트 피치
              { bg: '#fefce8', el: '#ffffff', ac: '#eab308' }, // 웜 골드
              { bg: '#0a0e17', el: '#111827', ac: '#8b5cf6' }, // 사이버 바이올렛
              { bg: '#ffffff', el: '#fdf2f8', ac: '#e11d48' }  // 로즈 에디션
            ].map(p => {
              const curBg = (c.bgColor || '#f6f5ef').toLowerCase();
              const curEl = (c.elementColor || '#ffffff').toLowerCase();
              const curAc = (c.accentColor || '#f97316').toLowerCase();
              const isPresetActive = (curBg === p.bg.toLowerCase() && curEl === p.el.toLowerCase() && curAc === p.ac.toLowerCase());
              return `
                <button type="button" onclick="applyCard3ColorPreset('${p.bg}', '${p.el}', '${p.ac}')" title="배경 ${p.bg} · 요소 ${p.el} · 강조 ${p.ac}" style="cursor:pointer; height:38px; padding:3px; border-radius:8px; border:${isPresetActive ? '2.5px solid #0284c7' : '1px solid #cbd5e1'}; background:#ffffff; box-shadow:${isPresetActive ? '0 0 0 2px rgba(2,132,199,0.3)' : '0 1px 2px rgba(0,0,0,0.04)'}; display:flex; align-items:center; transition:all 0.15s ease;">
                  <div style="flex:1; height:100%; display:flex; border-radius:5px; overflow:hidden; border:1px solid rgba(0,0,0,0.08);">
                    <div style="flex:1.4; background:${p.bg}; border-right:1px solid rgba(0,0,0,0.06);" title="배경색"></div>
                    <div style="flex:1.2; background:${p.el}; border-right:1px solid rgba(0,0,0,0.06);" title="요소색"></div>
                    <div style="flex:0.8; background:${p.ac};" title="강조색"></div>
                  </div>
                  ${isPresetActive ? '<i class="fa-solid fa-check" style="color:#0284c7; font-size:11px; margin:0 4px;"></i>' : ''}
                </button>
              `;
            }).join('')}
          </div>

        </div>
      </div>
      <div class="drawer-footer">
        <button type="button" class="btn-action btn-action-save" style="width:100%; justify-content:center;" onclick="saveCardToVault()">
          <i class="fa-solid fa-floppy-disk"></i> 현재 명함 보관함에 저장
        </button>
      </div>
    `;

    const newBody = drawer.querySelector('.drawer-body');
    if (newBody && savedScrollTop > 0) newBody.scrollTop = savedScrollTop;
    return;
  }

  // 2. 프로필 정보 (profile tool)
  if (currentTool === 'profile') {
    drawer.innerHTML = `
      <div class="drawer-header">
        <div class="drawer-title"><i class="fa-solid fa-user-tie" style="color:#0284c7;"></i> 설계사 프로필 정보</div>
        <span class="drawer-badge">기본 정보</span>
      </div>
      <div class="drawer-body">
        <div class="slot-card" style="padding:14px;">
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label" style="font-size:12px; font-weight:800; color:#334155; margin-bottom:4px; display:block;">설계사 성함</label>
            <input type="text" class="form-input" value="${c.name}" oninput="updateCardField('name', this.value)" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:13px; font-weight:700;">
          </div>
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label" style="font-size:12px; font-weight:800; color:#334155; margin-bottom:4px; display:block;">공식 직책 / 직급</label>
            <input type="text" class="form-input" value="${c.officialTitle}" oninput="updateCardField('officialTitle', this.value)" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:13px;">
          </div>
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label" style="font-size:12px; font-weight:800; color:#334155; margin-bottom:4px; display:block;">소속 회사명</label>
            <input type="text" class="form-input" value="${c.company}" oninput="updateCardField('company', this.value)" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:13px;">
          </div>
          <div class="form-group" style="margin-bottom:14px;">
            <label class="form-label" style="font-size:12px; font-weight:800; color:#334155; margin-bottom:4px; display:block;">소속 본부 / 지점 / 센터</label>
            <input type="text" class="form-input" value="${c.team}" oninput="updateCardField('team', this.value)" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:13px;">
          </div>
          <button type="button" onclick="syncFromMyPage(true)" style="cursor:pointer; width:100%; padding:8px; border-radius:6px; background:#f0f9ff; border:1px solid #bae6fd; color:#0284c7; font-weight:800; font-size:12px; display:flex; align-items:center; justify-content:center; gap:6px;">
            <i class="fa-solid fa-arrows-rotate"></i> 마이페이지 연동 정보 자동 불러오기
          </button>
        </div>
      </div>
      <div class="drawer-footer">
        <button type="button" class="btn-action btn-action-save" style="width:100%; justify-content:center;" onclick="saveCardToVault()">
          <i class="fa-solid fa-floppy-disk"></i> 현재 명함 보관함에 저장
        </button>
      </div>
    `;
    return;
  }

  // 3. 문구 & 태그 (text tool)
  if (currentTool === 'text') {
    drawer.innerHTML = `
      <div class="drawer-header">
        <div class="drawer-title"><i class="fa-solid fa-quote-left" style="color:#0284c7;"></i> 슬로건 & 전문 분야 태그</div>
        <span class="drawer-badge">문구 설정</span>
      </div>
      <div class="drawer-body">
        <div class="slot-card" style="padding:14px;">
          <div class="form-group" style="margin-bottom:14px;">
            <label class="form-label" style="font-size:12px; font-weight:800; color:#334155; margin-bottom:4px; display:block;">다짐 슬로건 본문</label>
            <textarea class="form-input" rows="3" oninput="updateCardField('slogan', this.value)" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:12.5px; line-height:1.55; resize:none;">${c.slogan}</textarea>
          </div>
          <div class="form-group" style="margin-bottom:14px;">
            <label class="form-label" style="font-size:12px; font-weight:800; color:#334155; margin-bottom:4px; display:block;">전문 분야 태그 (쉼표로 구분)</label>
            <input type="text" class="form-input" value="${(c.tags || []).join(', ')}" oninput="updateCardTags(this.value)" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:12.5px;">
            <div style="margin-top:6px; display:flex; flex-wrap:wrap; gap:4px;">
              ${(c.tags || []).map(t => `<span style="font-size:10.5px; padding:2px 7px; border-radius:10px; background:#e0f2fe; color:#0284c7; font-weight:700;">#${t}</span>`).join('')}
            </div>
          </div>
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label" style="font-size:12px; font-weight:800; color:#334155; margin-bottom:4px; display:block;">상담 가능 시간 문구</label>
            <input type="text" class="form-input" value="${c.hoursText}" oninput="updateCardField('hoursText', this.value)" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:12px;">
          </div>
          <div class="form-group" style="margin-bottom:10px;">
            <label class="form-label" style="font-size:12px; font-weight:800; color:#334155; margin-bottom:4px; display:block;">부재중 안내 문구</label>
            <textarea class="form-input" rows="2" oninput="updateCardField('noticeDetail', this.value)" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:11.5px; line-height:1.45; resize:none;">${c.noticeDetail}</textarea>
          </div>
        </div>
      </div>
      <div class="drawer-footer">
        <button type="button" class="btn-action btn-action-save" style="width:100%; justify-content:center;" onclick="saveCardToVault()">
          <i class="fa-solid fa-floppy-disk"></i> 현재 명함 보관함에 저장
        </button>
      </div>
    `;
    return;
  }

  // 4. 바로가기 버튼 설정 (contact tool -> 버튼)
  if (currentTool === 'contact') {
    const escAttr = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;');
    drawer.innerHTML = `
      <div class="drawer-header">
        <div class="drawer-title"><i class="fa-solid fa-table-cells-large" style="color:#0284c7;"></i> 바로가기 버튼 설정</div>
        <span class="drawer-badge">버튼 편집</span>
      </div>
      <div class="drawer-body">
        <div style="font-size:11.5px; color:#64748b; background:#f0f9ff; border:1px solid #bae6fd; border-radius:8px; padding:8px 10px; margin-bottom:12px; line-height:1.45;">
          <strong style="color:#0284c7;">왼쪽</strong>에 원하는 버튼 이름을, <strong style="color:#0284c7;">오른쪽</strong>에 전화번호나 링크를 입력하면 실시간으로 반영됩니다.
        </div>
        <div class="slot-card" style="padding:12px 14px;">
          <div style="display:flex; gap:6px; margin-bottom:10px; padding-bottom:6px; border-bottom:1px solid #e2e8f0; font-size:11px; font-weight:800; color:#64748b;">
            <span style="width:38%;">버튼 이름</span>
            <span style="width:62%;">연결 번호 / 링크</span>
          </div>

          <!-- 1. 전화 버튼 -->
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label" style="font-size:11.5px; font-weight:800; color:#334155; margin-bottom:4px; display:flex; align-items:center; gap:6px;">
              <i class="fa-solid fa-phone" style="color:#0284c7;"></i> 버튼 1 (전화 연결)
            </label>
            <div style="display:flex; gap:6px;">
              <input type="text" class="form-input" value="${escAttr(c.phoneLabel !== undefined ? c.phoneLabel : '전화')}" oninput="updateCardField('phoneLabel', this.value)" placeholder="버튼명" style="width:38%; padding:8px; border:1px solid #cbd5e1; border-radius:6px; font-size:12px; font-weight:700;">
              <input type="text" class="form-input" value="${escAttr(c.phone)}" oninput="updateCardField('phone', this.value)" placeholder="010-1234-5678" style="width:62%; padding:8px; border:1px solid #cbd5e1; border-radius:6px; font-size:12px;">
            </div>
          </div>

          <!-- 2. 문자 버튼 -->
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label" style="font-size:11.5px; font-weight:800; color:#334155; margin-bottom:4px; display:flex; align-items:center; gap:6px;">
              <i class="fa-solid fa-message" style="color:#10b981;"></i> 버튼 2 (문자 발송)
            </label>
            <div style="display:flex; gap:6px;">
              <input type="text" class="form-input" value="${escAttr(c.smsLabel !== undefined ? c.smsLabel : '문자')}" oninput="updateCardField('smsLabel', this.value)" placeholder="버튼명" style="width:38%; padding:8px; border:1px solid #cbd5e1; border-radius:6px; font-size:12px; font-weight:700;">
              <input type="text" class="form-input" value="${escAttr(c.sms)}" oninput="updateCardField('sms', this.value)" placeholder="010-1234-5678" style="width:62%; padding:8px; border:1px solid #cbd5e1; border-radius:6px; font-size:12px;">
            </div>
          </div>

          <!-- 3. 인스타그램 / SNS 버튼 -->
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label" style="font-size:11.5px; font-weight:800; color:#334155; margin-bottom:4px; display:flex; align-items:center; gap:6px;">
              <i class="fa-brands fa-instagram" style="color:#e1306c;"></i> 버튼 3 (인스타 / SNS)
            </label>
            <div style="display:flex; gap:6px;">
              <input type="text" class="form-input" value="${escAttr(c.instagramLabel !== undefined ? c.instagramLabel : '인스타')}" oninput="updateCardField('instagramLabel', this.value)" placeholder="버튼명" style="width:38%; padding:8px; border:1px solid #cbd5e1; border-radius:6px; font-size:12px; font-weight:700;">
              <input type="text" class="form-input" value="${escAttr(c.instagram)}" oninput="updateCardField('instagram', this.value)" placeholder="https://instagram.com/..." style="width:62%; padding:8px; border:1px solid #cbd5e1; border-radius:6px; font-size:12px;">
            </div>
          </div>

          <!-- 4. 오픈카톡 / 채팅 버튼 -->
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label" style="font-size:11.5px; font-weight:800; color:#334155; margin-bottom:4px; display:flex; align-items:center; gap:6px;">
              <i class="fa-solid fa-comment" style="color:#eab308;"></i> 버튼 4 (오픈카톡 / 상담)
            </label>
            <div style="display:flex; gap:6px;">
              <input type="text" class="form-input" value="${escAttr(c.kakaoLabel !== undefined ? c.kakaoLabel : '오픈카톡')}" oninput="updateCardField('kakaoLabel', this.value)" placeholder="버튼명" style="width:38%; padding:8px; border:1px solid #cbd5e1; border-radius:6px; font-size:12px; font-weight:700;">
              <input type="text" class="form-input" value="${escAttr(c.kakao)}" oninput="updateCardField('kakao', this.value)" placeholder="https://open.kakao.com/..." style="width:62%; padding:8px; border:1px solid #cbd5e1; border-radius:6px; font-size:12px;">
            </div>
          </div>

          <!-- 5. 이미지명함 저장 버튼 -->
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label" style="font-size:11.5px; font-weight:800; color:#334155; margin-bottom:4px; display:flex; align-items:center; gap:6px;">
              <i class="fa-solid fa-download" style="color:#64748b;"></i> 버튼 5 (이미지 저장)
            </label>
            <div style="display:flex; gap:6px; align-items:center;">
              <input type="text" class="form-input" value="${escAttr(c.imageCardLabel !== undefined ? c.imageCardLabel : '이미지명함')}" oninput="updateCardField('imageCardLabel', this.value)" placeholder="버튼명" style="width:38%; padding:8px; border:1px solid #cbd5e1; border-radius:6px; font-size:12px; font-weight:700;">
              <input type="text" class="form-input" value="명함 이미지 저장 (자동)" readonly style="width:62%; padding:8px; border:1px solid #e2e8f0; border-radius:6px; font-size:11.5px; background:#f8fafc; color:#94a3b8; cursor:default;">
            </div>
          </div>

          <!-- 6. 홈페이지 / 자유 링크 버튼 -->
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label" style="font-size:11.5px; font-weight:800; color:#334155; margin-bottom:4px; display:flex; align-items:center; gap:6px;">
              <i class="fa-solid fa-globe" style="color:#6366f1;"></i> 버튼 6 (홈페이지 / 자유 링크)
            </label>
            <div style="display:flex; gap:6px;">
              <input type="text" class="form-input" value="${escAttr(c.websiteLabel !== undefined ? c.websiteLabel : '홈페이지')}" oninput="updateCardField('websiteLabel', this.value)" placeholder="버튼명" style="width:38%; padding:8px; border:1px solid #cbd5e1; border-radius:6px; font-size:12px; font-weight:700;">
              <input type="text" class="form-input" value="${escAttr(c.website)}" oninput="updateCardField('website', this.value)" placeholder="https://..." style="width:62%; padding:8px; border:1px solid #cbd5e1; border-radius:6px; font-size:12px;">
            </div>
          </div>

          <!-- 7. 하단 메인 예약 버튼 -->
          <div class="form-group" style="margin-bottom:6px; padding-top:8px; border-top:1px dashed #e2e8f0;">
            <label class="form-label" style="font-size:11.5px; font-weight:800; color:#334155; margin-bottom:4px; display:flex; align-items:center; gap:6px;">
              <i class="fa-solid fa-calendar-check" style="color:#0284c7;"></i> 하단 메인 버튼
            </label>
            <div style="display:flex; gap:6px;">
              <input type="text" class="form-input" value="${escAttr(c.consultBtnText)}" oninput="updateCardField('consultBtnText', this.value)" placeholder="버튼 문구" style="width:46%; padding:8px; border:1px solid #cbd5e1; border-radius:6px; font-size:12px; font-weight:700;">
              <input type="text" class="form-input" value="${escAttr(c.consultUrl || '')}" oninput="updateCardField('consultUrl', this.value)" placeholder="연결 링크 (비우면 카톡)" style="width:54%; padding:8px; border:1px solid #cbd5e1; border-radius:6px; font-size:11.5px;">
            </div>
          </div>
        </div>
      </div>
      <div class="drawer-footer">
        <button type="button" class="btn-action btn-action-save" style="width:100%; justify-content:center;" onclick="saveCardToVault()">
          <i class="fa-solid fa-floppy-disk"></i> 현재 명함 보관함에 저장
        </button>
      </div>
    `;
    return;
  }

  // 5. 프로필 사진 & 액자틀 위치 조절 (photo tool)
  if (currentTool === 'photo' || currentTool === 'logo') {
    const pos = c.avatarPosition || 'center 15%';
    const h = c.avatarHeight || 580;
    const px = c.photoPosX !== undefined ? c.photoPosX : 50;
    const py = c.photoPosY !== undefined ? c.photoPosY : 15;
    const pz = c.photoZoom || 100;
    const lx = c.logoPosX !== undefined ? c.logoPosX : 86;
    const ly = c.logoPosY !== undefined ? c.logoPosY : 4;
    const ls = c.logoSize || 36;

    drawer.innerHTML = `
      <div class="drawer-header">
        <div class="drawer-title"><i class="fa-solid fa-camera" style="color:#0284c7;"></i> 프로필 사진 & 로고 위치</div>
        <span class="drawer-badge">이미지 위치 · 로고</span>
      </div>
      <div class="drawer-body">
        
        <!-- 1. 사진 업로드 & 미리보기 -->
        <div class="slot-card" style="padding:15px; margin-bottom:12px;">
          <div class="form-section-title" style="margin-bottom:12px; display:flex; justify-content:space-between; align-items:center;">
            <span><i class="fa-solid fa-image" style="color:#0284c7;"></i> 1. 사진 업로드 및 선택</span>
            <span class="value-badge" style="background:#e0f2fe; color:#0284c7; font-size:10.5px; font-weight:800;">필수 항목</span>
          </div>

          <div style="display:flex; gap:14px; align-items:center; margin-bottom:12px; padding:12px; background:#f8fafc; border-radius:12px; border:1px solid #e2e8f0;">
            <div style="width:84px; height:110px; border-radius:10px; overflow:hidden; border:2px solid #0284c7; box-shadow:0 4px 12px rgba(2,132,199,0.2); flex-shrink:0; background:#cbd5e1; position:relative;">
              <img src="${c.avatarUrl}" style="width:100%; height:100%; object-fit:cover; object-position:${px}% ${py}%; transform:${getCardAvatarTransform(c)}; transform-origin:${getCardAvatarOrigin(c)}; display:block;" onerror="this.src=getCleanSuitSvgUrl()">
              <span style="position:absolute; bottom:3px; right:3px; background:rgba(15,23,42,0.75); color:#ffffff; font-size:8.5px; padding:1px 3px; border-radius:3px; font-weight:700;">미리보기</span>
            </div>
            <div style="flex:1;">
              <input type="file" id="cardAvatarUploadInput" accept="image/*" style="display:none;" onchange="handleCardAvatarUpload(event)">
              <button type="button" onclick="document.getElementById('cardAvatarUploadInput').click()" style="cursor:pointer; width:100%; padding:9px 12px; border-radius:8px; background:linear-gradient(135deg, #0284c7, #2563eb); color:#ffffff; border:none; font-size:12px; font-weight:850; display:flex; align-items:center; justify-content:center; gap:6px; box-shadow:0 3px 10px rgba(2,132,199,0.25); margin-bottom:6px;">
                <i class="fa-solid fa-cloud-arrow-up"></i> 내 사진 직접 업로드
              </button>
              <button type="button" onclick="openCutoutStudioModal()" style="cursor:pointer; width:100%; padding:9px 12px; border-radius:8px; background:linear-gradient(135deg, #10b981, #0284c7); color:#ffffff; border:none; font-size:12px; font-weight:850; display:flex; align-items:center; justify-content:center; gap:6px; box-shadow:0 3px 10px rgba(16,185,129,0.25); margin-bottom:6px;">
                <i class="fa-solid fa-scissors"></i> AI 누끼 편집실 (배경 자동 제거)
              </button>
              <div style="font-size:10.5px; color:#64748b; line-height:1.4;">인물 사진을 올리시면 액자틀 안에서 얼굴 위치를 자유롭게 조절할 수 있습니다.</div>
            </div>
          </div>

          <!-- 샘플 사진 4종 선택 -->
          <div style="font-size:11px; font-weight:800; color:#64748b; margin-bottom:6px;">샘플 인물 사진으로 테스트</div>
          <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:5px; margin-bottom:8px;">
            ${[
              { label: '정장 여성 A', url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=600&q=80' },
              { label: '정장 여성 B', url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80' },
              { label: '정장 남성 A', url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=600&q=80' },
              { label: '단정한 일러스트', url: getCleanSuitSvgUrl() }
            ].map(av => `
              <button type="button" onclick="updateCardField('avatarUrl', '${av.url}')" style="cursor:pointer; padding:5px 3px; border-radius:6px; border:1px solid #e2e8f0; background:#f8fafc; font-size:10px; font-weight:750; color:#334155; text-align:center;">
                ${av.label}
              </button>
            `).join('')}
          </div>
        </div>

        <!-- 2. 액자 안 이미지 위치 이동 (Pan & Zoom) -->
        <div class="slot-card" style="padding:15px; margin-bottom:12px; background:#f0f9ff; border:1.5px solid #bae6fd;">
          <div class="form-section-title" style="margin-bottom:8px; display:flex; justify-content:space-between; align-items:center;">
            <span style="color:#0369a1;"><i class="fa-solid fa-arrows-up-down-left-right"></i> 2. 액자 안 이미지 위치 & 크기 조절</span>
            <span class="value-badge" style="background:#0284c7; color:#ffffff; font-size:10px; font-weight:800;">마우스 드래그 가능</span>
          </div>

          <div style="background:#ffffff; border:1px solid #bae6fd; border-radius:8px; padding:8px 10px; font-size:11px; color:#0369a1; line-height:1.45; margin-bottom:12px;">
            <i class="fa-solid fa-hand-pointer" style="margin-right:4px;"></i>
            <b>마우스 직접 이동:</b> 우측 화면의 사진을 <b>마우스로 꾹 누르고 드래그</b>하면 액자 안에서 인물 위치가 부드럽게 움직입니다!
          </div>

          <!-- 4-Way Directional Pad -->
          <div style="display:flex; flex-direction:column; align-items:center; margin-bottom:12px;">
            <div style="font-size:11px; font-weight:800; color:#475569; margin-bottom:6px;">원클릭 방향 미세 이동</div>
            <div style="display:grid; grid-template-columns:repeat(3, 38px); gap:4px; justify-content:center;">
              <div></div>
              <button type="button" onclick="panCardPhoto(0, 12)" style="cursor:pointer; width:38px; height:32px; border-radius:6px; border:1px solid #cbd5e1; background:#ffffff; color:#0284c7; font-size:11px; font-weight:bold; display:flex; align-items:center; justify-content:center;" title="사진 위로 이동">▲</button>
              <div></div>
              <button type="button" onclick="panCardPhoto(12, 0)" style="cursor:pointer; width:38px; height:32px; border-radius:6px; border:1px solid #cbd5e1; background:#ffffff; color:#0284c7; font-size:11px; font-weight:bold; display:flex; align-items:center; justify-content:center;" title="사진 왼쪽 이동">◀</button>
              <button type="button" onclick="resetCardPhotoPosition()" style="cursor:pointer; width:38px; height:32px; border-radius:6px; border:1px solid #cbd5e1; background:#e0f2fe; color:#0284c7; font-size:10px; font-weight:850; display:flex; align-items:center; justify-content:center;" title="중앙 초기화">중앙</button>
              <button type="button" onclick="panCardPhoto(-12, 0)" style="cursor:pointer; width:38px; height:32px; border-radius:6px; border:1px solid #cbd5e1; background:#ffffff; color:#0284c7; font-size:11px; font-weight:bold; display:flex; align-items:center; justify-content:center;" title="사진 오른쪽 이동">▶</button>
              <div></div>
              <button type="button" onclick="panCardPhoto(0, -12)" style="cursor:pointer; width:38px; height:32px; border-radius:6px; border:1px solid #cbd5e1; background:#ffffff; color:#0284c7; font-size:11px; font-weight:bold; display:flex; align-items:center; justify-content:center;" title="사진 아래로 이동">▼</button>
              <div></div>
            </div>
          </div>

          <!-- Coordinate Sliders -->
          <div style="margin-bottom:8px;">
            <div style="display:flex; justify-content:space-between; font-size:11px; color:#475569; font-weight:750; margin-bottom:3px;">
              <span>가로 위치 (0% 왼쪽 ↔ 100% 오른쪽)</span>
              <span id="lblCardPhotoX" style="color:#0284c7; font-weight:800;">${px}%</span>
            </div>
            <input type="range" id="rangeCardPhotoX" min="0" max="100" value="${px}" oninput="updateCardPhotoPos(this.value, cardState.photoPosY ?? 15, 'x')" style="width:100%; accent-color:#0284c7; cursor:pointer;">
          </div>

          <div style="margin-bottom:8px;">
            <div style="display:flex; justify-content:space-between; font-size:11px; color:#475569; font-weight:750; margin-bottom:3px;">
              <span>세로 위치 (0% 위 ↔ 100% 아래)</span>
              <span id="lblCardPhotoY" style="color:#0284c7; font-weight:800;">${py}%</span>
            </div>
            <input type="range" id="rangeCardPhotoY" min="0" max="100" value="${py}" oninput="updateCardPhotoPos(cardState.photoPosX ?? 50, this.value, 'y')" style="width:100%; accent-color:#0284c7; cursor:pointer;">
          </div>

          <div>
            <div style="display:flex; justify-content:space-between; font-size:11px; color:#475569; font-weight:750; margin-bottom:3px;">
              <span>사진 확대 / 줌 (Zoom)</span>
              <span id="lblCardPhotoZoom" style="color:#0284c7; font-weight:800;">${pz}%</span>
            </div>
            <input type="range" id="rangeCardPhotoZoom" min="100" max="220" step="5" value="${Math.max(100, pz)}" oninput="updateCardPhotoZoom(this.value)" style="width:100%; accent-color:#0284c7; cursor:pointer;">
          </div>
        </div>

        <!-- 3. 회사 로고 위치 & 크기 조절 (NEW) -->
        <div class="slot-card" style="padding:15px; margin-bottom:12px; background:#fffbeb; border:1.5px solid #fde68a;">
          <div class="form-section-title" style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
            <span style="color:#b45309;"><i class="fa-solid fa-stamp"></i> 4. 회사 로고 위치 & 크기</span>
            <label style="cursor:pointer; display:flex; align-items:center; gap:6px; font-size:11.5px; font-weight:750;">
              <input type="checkbox" ${c.showLogo ? 'checked' : ''} onchange="updateCardField('showLogo', this.checked)"> 사진 위 표시
            </label>
          </div>

          <div style="background:#ffffff; border:1px solid #fde68a; border-radius:8px; padding:8px 10px; font-size:11px; color:#92400e; line-height:1.45; margin-bottom:12px;">
            <i class="fa-solid fa-up-down-left-right" style="margin-right:4px;"></i>
            <b>로고 자유 이동:</b> 아래의 모서리 버튼을 누르거나, 우측 화면의 로고를 <b>마우스로 잡고 원하는 곳으로 드래그</b>하여 자유롭게 배치할 수 있습니다!
          </div>

          <!-- 로고 모서리 퀵 프리셋 버튼 -->
          <div style="font-size:11px; font-weight:800; color:#78350f; margin-bottom:6px;">로고 모서리 빠른 배치</div>
          <div style="display:grid; grid-template-columns:repeat(5, 1fr); gap:4px; margin-bottom:12px;">
            ${[
              { label: '좌상단', preset: 'top-left' },
              { label: '우상단', preset: 'top-right' },
              { label: '중상단', preset: 'top-center' },
              { label: '좌하단', preset: 'bottom-left' },
              { label: '우하단', preset: 'bottom-right' }
            ].map(p => `
              <button type="button" onclick="setCardLogoPreset('${p.preset}')" style="cursor:pointer; padding:6px 2px; border-radius:6px; border:1px solid #fcd34d; background:#ffffff; font-size:10.5px; font-weight:800; color:#b45309; text-align:center;">
                ${p.label}
              </button>
            `).join('')}
          </div>

          <!-- 로고 위치 미세 조절 슬라이더 -->
          <div style="margin-bottom:8px;">
            <div style="display:flex; justify-content:space-between; font-size:11px; color:#475569; font-weight:750; margin-bottom:3px;">
              <span>로고 가로 위치 (X축)</span>
              <span id="lblCardLogoX" style="color:#d97706; font-weight:800;">${lx}%</span>
            </div>
            <input type="range" id="rangeCardLogoX" min="5" max="95" value="${lx}" oninput="updateCardLogoPos(this.value, cardState.logoPosY || 4)" style="width:100%; accent-color:#d97706; cursor:pointer;">
          </div>

          <div style="margin-bottom:8px;">
            <div style="display:flex; justify-content:space-between; font-size:11px; color:#475569; font-weight:750; margin-bottom:3px;">
              <span>로고 세로 위치 (Y축)</span>
              <span id="lblCardLogoY" style="color:#d97706; font-weight:800;">${ly}%</span>
            </div>
            <input type="range" id="rangeCardLogoY" min="2" max="95" value="${ly}" oninput="updateCardLogoPos(cardState.logoPosX || 86, this.value)" style="width:100%; accent-color:#d97706; cursor:pointer;">
          </div>

          <div style="margin-bottom:12px;">
            <div style="display:flex; justify-content:space-between; font-size:11px; color:#475569; font-weight:750; margin-bottom:3px;">
              <span>로고 크기</span>
              <span id="lblCardLogoSize" style="color:#d97706; font-weight:800;">${ls}px</span>
            </div>
            <input type="range" id="rangeCardLogoSize" min="20" max="160" step="2" value="${ls}" oninput="updateCardLogoSize(this.value)" style="width:100%; accent-color:#d97706; cursor:pointer;">
          </div>

          <!-- 로고 직접 업로드 -->
          <div style="display:flex; gap:10px; align-items:center; margin-bottom:10px; padding:10px; background:#ffffff; border-radius:10px; border:1px solid #fde68a;">
            <div style="width:60px; height:36px; border-radius:8px; background:#f8fafc; border:1px solid #cbd5e1; display:flex; align-items:center; justify-content:center; overflow:hidden; padding:2px;">
              ${c.logoUrl ? `<img src="${c.logoUrl}" style="max-height:28px; max-width:54px; object-fit:contain; filter:drop-shadow(1px 0 0 #fff) drop-shadow(-1px 0 0 #fff) drop-shadow(0 1px 0 #fff) drop-shadow(0 -1px 0 #fff); display:block;">` : '<span style="font-size:10px; color:#94a3b8;">미등록</span>'}
            </div>
            <div style="flex:1;">
              <input type="file" id="cardLogoUploadInput" accept="image/*" style="display:none;" onchange="handleCardLogoUpload(event)">
              <button type="button" onclick="document.getElementById('cardLogoUploadInput').click()" style="cursor:pointer; width:100%; padding:7px 10px; border-radius:6px; background:#d97706; color:#ffffff; border:none; font-size:11.5px; font-weight:800; display:flex; align-items:center; justify-content:center; gap:5px;">
                <i class="fa-solid fa-arrow-up-from-bracket"></i> 로고 파일 직접 업로드
              </button>
            </div>
          </div>
        </div>

      </div>
      <div class="drawer-footer">
        <button type="button" class="btn-action btn-action-save" style="width:100%; justify-content:center;" onclick="saveCardToVault()">
          <i class="fa-solid fa-floppy-disk"></i> 현재 명함 보관함에 저장
        </button>
      </div>
    `;
    return;
  }

  // 6. 이모티콘 & 스티커 요소 (emoticon / sticker tool)
  if (currentTool === 'emoticon' || currentTool === 'sticker') {
    const list = c.stickers || [];
    const shape = c.stickerBgShape || 'diecut';
    const opacity = c.stickerBgOpacity !== undefined ? c.stickerBgOpacity : 95;

    drawer.innerHTML = `
      <div class="drawer-header">
        <div class="drawer-title"><i class="fa-solid fa-icons" style="color:#0284c7;"></i> 이모티콘 & 스티커 꾸미기</div>
        <span class="drawer-badge">${list.length}개 부착</span>
      </div>
      <div class="drawer-body">
        
        <!-- 안내 배너 -->
        <div style="background:#f0fdf4; border:1.5px solid #bbf7d0; border-radius:12px; padding:12px; margin-bottom:12px; box-shadow:0 2px 8px rgba(0,0,0,0.03);">
          <div style="font-size:12px; font-weight:850; color:#15803d; margin-bottom:4px; display:flex; align-items:center; gap:6px;">
            <i class="fa-solid fa-wand-magic-sparkles"></i> 명함 화면에서 마우스로 자유 이동
          </div>
          <div style="font-size:11px; color:#166534; line-height:1.45;">
            원하는 이모티콘이나 뱃지를 클릭하면 즉시 명함에 부착되며, 우측 스마트폰 화면에서 <b>마우스로 꾹 잡고 드래그</b>하여 원하는 위치 어디든 자유롭게 이동할 수 있습니다!
          </div>
        </div>

        <!-- 1. 추천 단일 이모티콘 (원클릭 추가) -->
        <div class="slot-card" style="padding:15px; margin-bottom:12px;">
          <div class="form-section-title" style="margin-bottom:8px; display:flex; justify-content:space-between; align-items:center;">
            <span><i class="fa-regular fa-face-smile" style="color:#0284c7;"></i> 1. 추천 감성 이모티콘</span>
            <span style="font-size:10.5px; color:#64748b; font-weight:600;">클릭 즉시 명함에 추가</span>
          </div>
          <div style="display:grid; grid-template-columns:repeat(6, 1fr); gap:6px; margin-bottom:4px;">
            ${['👑', '🍀', '🔥', '💎', '🏆', '⭐', '🎖️', '💖', '🚀', '☕', '💼', '🌸'].map(emo => `
              <button type="button" onclick="addCardSticker('${emo}')" style="cursor:pointer; height:42px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; font-size:22px; display:flex; align-items:center; justify-content:center; transition:transform 0.15s ease;" onmouseover="this.style.transform='scale(1.15)'" onmouseout="this.style.transform='scale(1)'" title="${emo} 추가">
                ${emo}
              </button>
            `).join('')}
          </div>
        </div>

        <!-- 2. 추천 텍스트 뱃지 (원클릭 추가) -->
        <div class="slot-card" style="padding:15px; margin-bottom:12px;">
          <div class="form-section-title" style="margin-bottom:8px; display:flex; justify-content:space-between; align-items:center;">
            <span><i class="fa-solid fa-certificate" style="color:#0284c7;"></i> 2. 추천 전문 뱃지 & 타이틀</span>
            <span style="font-size:10.5px; color:#64748b; font-weight:600;">클릭 즉시 추가</span>
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:6px;">
            ${[
              { text: '👑 VIP', bg: 'linear-gradient(135deg, #facc15, #eab308)', color: '#0f172a', border: '#fef08a' },
              { text: '🥇 1위', bg: 'linear-gradient(135deg, #fb923c, #f97316)', color: '#ffffff', border: '#fed7aa' },
              { text: '🔥 인기', bg: 'linear-gradient(135deg, #f87171, #ef4444)', color: '#ffffff', border: '#fecaca' },
              { text: '⭐ BEST', bg: 'linear-gradient(135deg, #38bdf8, #0284c7)', color: '#ffffff', border: '#bae6fd' },
              { text: '🍀 행운', bg: 'linear-gradient(135deg, #4ade80, #16a34a)', color: '#ffffff', border: '#bbf7d0' },
              { text: '🛡️ 안심설계', bg: 'linear-gradient(135deg, #6366f1, #4f46e5)', color: '#ffffff', border: '#c7d2fe' },
              { text: '🤝 든든한 파트너', bg: 'linear-gradient(135deg, #c084fc, #9333ea)', color: '#ffffff', border: '#f3e8ff' },
              { text: '💬 친절상담', bg: '#fef08a', color: '#854d0e', border: '#fde047' },
              { text: '🏆 우수설계사', bg: 'linear-gradient(135deg, #ffd700, #ffa500)', color: '#000000', border: '#ffffff' }
            ].map(b => `
              <button type="button" onclick="addCardSticker('${b.text}', '${b.bg}', '${b.color}', '${b.border}')" style="cursor:pointer; padding:6px 12px; border-radius:20px; background:${b.bg}; color:${b.color}; border:1.5px solid ${b.border}; font-size:11.5px; font-weight:800; display:inline-flex; align-items:center; box-shadow:0 2px 6px rgba(0,0,0,0.08); transition:transform 0.15s ease;" onmouseover="this.style.transform='scale(1.05)'" onmouseout="this.style.transform='scale(1)'">
                ${b.text}
              </button>
            `).join('')}
          </div>
        </div>

        <!-- 3. 직접 나만의 스티커 제작 -->
        <div class="slot-card" style="padding:15px; margin-bottom:12px; background:#f8fafc; border:1px solid #cbd5e1;">
          <div class="form-section-title" style="margin-bottom:10px;">
            <span><i class="fa-solid fa-pen-nib" style="color:#0284c7;"></i> 3. 나만의 커스텀 스티커 제작</span>
          </div>

          <div style="margin-bottom:8px;">
            <input type="text" id="inputCustomStickerText" value="👑 VIP" placeholder="스티커 문구 (예: 👑 VIP, 친절상담, 수석팀장)" maxlength="14" style="width:100%; padding:8px 10px; border-radius:6px; border:1px solid #cbd5e1; font-size:12px; font-weight:700;">
          </div>

          <!-- 서체 선택 -->
          <div style="margin-bottom:8px;">
            <div style="font-size:10.5px; font-weight:750; color:#64748b; margin-bottom:4px;">서체 스타일</div>
            <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:4px;">
              ${[
                { id: 'sans', label: '깔끔 고딕' },
                { id: 'myeongjo', label: '품격 명조' },
                { id: 'black', label: '강렬 볼드' },
                { id: 'gaegu', label: '손글씨' }
              ].map(f => `
                <button type="button" class="btn-font-chip" data-font="${f.id}" onclick="setCustomStickerFont('${f.id}')" style="cursor:pointer; padding:5px 2px; border-radius:6px; border:1px solid #cbd5e1; background:#ffffff; font-size:10px; font-weight:800; color:#334155; text-align:center;">
                  ${f.label}
                </button>
              `).join('')}
            </div>
          </div>

          <!-- 색상 퀵 선택 -->
          <div style="margin-bottom:10px;">
            <div style="font-size:10.5px; font-weight:750; color:#64748b; margin-bottom:4px;">배경 컬러 칩</div>
            <div style="display:flex; flex-wrap:wrap; gap:5px;">
              ${[
                { bg: 'linear-gradient(135deg, #facc15, #eab308)', color: '#0f172a', border: '#fef08a' },
                { bg: 'linear-gradient(135deg, #38bdf8, #0284c7)', color: '#ffffff', border: '#bae6fd' },
                { bg: 'linear-gradient(135deg, #4ade80, #16a34a)', color: '#ffffff', border: '#bbf7d0' },
                { bg: 'linear-gradient(135deg, #f87171, #ef4444)', color: '#ffffff', border: '#fecaca' },
                { bg: 'linear-gradient(135deg, #c084fc, #9333ea)', color: '#ffffff', border: '#f3e8ff' },
                { bg: '#0f172a', color: '#ffffff', border: '#334155' },
                { bg: '#ffffff', color: '#0f172a', border: '#cbd5e1' }
              ].map(c => `
                <button type="button" onclick="setCustomStickerColors('${c.bg}', '${c.color}', '${c.border}')" style="cursor:pointer; width:26px; height:26px; border-radius:50%; background:${c.bg}; border:1.5px solid ${c.border}; box-shadow:0 1px 3px rgba(0,0,0,0.15);"></button>
              `).join('')}
            </div>
          </div>

          <button type="button" onclick="addCustomStickerFromInput()" style="cursor:pointer; width:100%; padding:9px; border-radius:8px; background:#0284c7; color:#ffffff; font-size:12px; font-weight:850; border:none; display:flex; align-items:center; justify-content:center; gap:6px; box-shadow:0 2px 6px rgba(2,132,199,0.3);">
            <i class="fa-solid fa-plus"></i> 명함에 스티커 추가하기
          </button>
        </div>

        <!-- 4. 스티커 스타일 및 투명도 -->
        <div class="slot-card" style="padding:15px; margin-bottom:12px;">
          <div class="form-section-title" style="margin-bottom:8px;">
            <span><i class="fa-solid fa-sliders" style="color:#0284c7;"></i> 4. 스티커 형태 & 투명도</span>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-bottom:8px;">
            <button type="button" onclick="updateCardStickerSettings('diecut', undefined)" style="cursor:pointer; padding:7px; border-radius:6px; border:${shape === 'diecut' ? '2px solid #0284c7' : '1px solid #cbd5e1'}; background:${shape === 'diecut' ? '#e0f2fe' : '#ffffff'}; color:${shape === 'diecut' ? '#0284c7' : '#475569'}; font-size:11px; font-weight:800; text-align:center;">
              ✨ 외곽선 맞춤 (다이컷)
            </button>
            <button type="button" onclick="updateCardStickerSettings('box', undefined)" style="cursor:pointer; padding:7px; border-radius:6px; border:${shape === 'box' ? '2px solid #0284c7' : '1px solid #cbd5e1'}; background:${shape === 'box' ? '#e0f2fe' : '#ffffff'}; color:${shape === 'box' ? '#0284c7' : '#475569'}; font-size:11px; font-weight:800; text-align:center;">
              📦 배경 박스형 (카드형)
            </button>
          </div>

          <div style="display:flex; justify-content:space-between; font-size:11px; color:#475569; font-weight:750; margin-bottom:3px;">
            <span>배경 투명도</span>
            <span style="color:#0284c7; font-weight:800;">${opacity}%</span>
          </div>
          <input type="range" min="20" max="100" value="${opacity}" oninput="updateCardStickerSettings(undefined, this.value)" style="width:100%; accent-color:#0284c7; cursor:pointer;">
        </div>

        <!-- 5. 현재 부착된 스티커 목록 -->
        <div class="slot-card" style="padding:15px; margin-bottom:12px;">
          <div class="form-section-title" style="margin-bottom:8px; display:flex; justify-content:space-between; align-items:center;">
            <span><i class="fa-solid fa-layer-group" style="color:#0284c7;"></i> 5. 현재 부착된 요소 (${list.length}/8)</span>
            ${list.length > 0 ? `<button type="button" onclick="clearCardStickers()" style="cursor:pointer; background:#fee2e2; border:none; color:#dc2626; font-size:10.5px; font-weight:800; padding:3px 8px; border-radius:4px;">전체 삭제</button>` : ''}
          </div>

          ${list.length === 0 ? `
            <div style="padding:20px; text-align:center; color:#94a3b8; font-size:11.5px; border:1px dashed #cbd5e1; border-radius:8px;">
              부착된 이모티콘이나 스티커가 없습니다.<br>위 추천 팔레트에서 클릭하여 추가해보세요!
            </div>
          ` : `
            <div style="display:flex; flex-direction:column; gap:6px;">
              ${list.map((st, idx) => `
                <div style="padding:8px 10px; border:1px solid #e2e8f0; border-radius:8px; background:#ffffff; display:flex; justify-content:space-between; align-items:center;">
                  <div style="font-size:13px; font-weight:800; color:#0f172a; display:flex; align-items:center; gap:6px;">
                    <span>${st.text}</span>
                    <span style="font-size:10px; color:#64748b; font-weight:normal;">(${st.x}%, ${st.y}%)</span>
                  </div>
                  <div style="display:flex; gap:4px; align-items:center;">
                    <button type="button" onclick="setCardStickerPosPreset(${idx}, 'top-left')" style="cursor:pointer; padding:3px 5px; font-size:9.5px; border-radius:4px; border:1px solid #cbd5e1; background:#f8fafc;" title="좌측 상단">좌상</button>
                    <button type="button" onclick="setCardStickerPosPreset(${idx}, 'top-right')" style="cursor:pointer; padding:3px 5px; font-size:9.5px; border-radius:4px; border:1px solid #cbd5e1; background:#f8fafc;" title="우측 상단">우상</button>
                    <button type="button" onclick="setCardStickerPosPreset(${idx}, 'bottom-left')" style="cursor:pointer; padding:3px 5px; font-size:9.5px; border-radius:4px; border:1px solid #cbd5e1; background:#f8fafc;" title="좌측 하단">좌하</button>
                    <button type="button" onclick="setCardStickerPosPreset(${idx}, 'bottom-right')" style="cursor:pointer; padding:3px 5px; font-size:9.5px; border-radius:4px; border:1px solid #cbd5e1; background:#f8fafc;" title="우측 하단">우하</button>
                    <button type="button" onclick="removeCardSticker(${idx})" style="cursor:pointer; padding:3px 6px; font-size:10px; border-radius:4px; border:1px solid #fecaca; background:#fee2e2; color:#dc2626;" title="삭제"><i class="fa-solid fa-trash"></i></button>
                  </div>
                </div>
              `).join('')}
            </div>
          `}
        </div>

      </div>
      <div class="drawer-footer">
        <button type="button" class="btn-action btn-action-save" style="width:100%; justify-content:center;" onclick="saveCardToVault()">
          <i class="fa-solid fa-floppy-disk"></i> 현재 명함 보관함에 저장
        </button>
      </div>
    `;
    return;
  }
// 7. 명함 보관함 (vault tool)
  if (currentTool === 'vault') {
    let list = (typeof getCardVault === 'function') ? getCardVault() : [];

    drawer.innerHTML = `
      <div class="drawer-header">
        <div class="drawer-title"><i class="fa-solid fa-box-archive" style="color:#0284c7;"></i> 디지털명함 보관함</div>
        <span class="drawer-badge">${list.length}개 보관</span>
      </div>
      <div class="drawer-body">
        <div style="margin-bottom:12px;">
          <button type="button" class="btn-action btn-action-save" style="width:100%; justify-content:center; padding:10px;" onclick="saveCardToVault()">
            <i class="fa-solid fa-cloud-arrow-up"></i> 현재 명함 보관함에 새로 저장
          </button>
        </div>
        <div style="font-size:12px; font-weight:800; color:#475569; margin-bottom:8px;">저장된 명함 목록</div>
        ${list.length === 0 ? `
          <div style="padding:30px 16px; text-align:center; color:#94a3b8; font-size:13px; border:1.5px dashed #cbd5e1; border-radius:10px; background:#f8fafc;">
            <i class="fa-solid fa-folder-open" style="font-size:24px; margin-bottom:8px; display:block;"></i>
            보관함에 저장된 명함이 없습니다.<br>상단 버튼을 눌러 저장해보세요.
          </div>
        ` : `
          <div style="display:flex; flex-direction:column; gap:8px;">
            ${list.map((item, idx) => `
              <div style="padding:10px 12px; border:1px solid #e2e8f0; border-radius:8px; background:#ffffff; display:flex; justify-content:space-between; align-items:center; box-shadow:0 1px 3px rgba(0,0,0,0.02);">
                <div>
                  <div style="font-size:13px; font-weight:850; color:#0f172a;">${item.name || '디지털명함'} <span style="font-size:11px; font-weight:600; color:#0284c7;">${item.title || ''}</span></div>
                  <div style="font-size:10.5px; color:#94a3b8; margin-top:2px;">${item.savedAt ? item.savedAt.slice(0, 10) : ''}</div>
                </div>
                <div style="display:flex; gap:6px;">
                  <button type="button" onclick="loadCardFromVault(${idx})" style="cursor:pointer; padding:5px 9px; border-radius:6px; background:#0284c7; color:#ffffff; border:none; font-size:11px; font-weight:750;">불러오기</button>
                  <button type="button" onclick="deleteCardFromVault(${idx})" style="cursor:pointer; padding:5px 8px; border-radius:6px; background:#f1f5f9; color:#ef4444; border:1px solid #e2e8f0; font-size:11px;"><i class="fa-solid fa-trash"></i></button>
                </div>
              </div>
            `).join('')}
          </div>
        `}
      </div>
      <div class="drawer-footer">
        <button type="button" class="btn-action" style="width:100%; justify-content:center; background:#f8fafc; border:1px solid #cbd5e1; color:#475569;" onclick="resetActiveDesign()">
          <i class="fa-solid fa-rotate-left"></i> 기본 샘플로 복원
        </button>
      </div>
    `;
    return;
  }
}

// -------------------------------------------------------------------------
// REAL-TIME MOBILE CARD CANVAS RENDERER (Accurate Website Components)
// -------------------------------------------------------------------------
function renderCardCanvas() {
  const screen = document.getElementById('cardScreen');
  if (!screen) return;
  const c = cardState;
  const dark = isDark(c.bgColor);
  const textTitleColor = dark ? '#ffffff' : '#0f172a';
  const textSubColor = dark ? 'rgba(255,255,255,0.75)' : '#475569';
  const cardBg = c.elementColor || '#ffffff';
  const cardDark = isDark(cardBg);
  const cardTextColor = cardDark ? '#ffffff' : '#0f172a';
  const cardSubTextColor = cardDark ? 'rgba(255,255,255,0.7)' : '#64748b';
  const avatarPos = c.avatarPosition || 'center 15%';

  // 1. TOP BRANDING BAR
  const topNavBarHtml = `
    <div style="display:flex; justify-content:center; align-items:center; padding:24px 18px 8px; background:${c.bgColor}; z-index:10; position:relative;">
      <div style="display:flex; align-items:center; gap:6px; font-size:17px; font-weight:800; color:${textTitleColor}; letter-spacing:-0.5px;">
        <span style="color:${c.accentColor}; font-size:16px;">${c.brandSparkle || '✨'}</span>
        <span style="font-size:13px; font-weight:600; color:${textSubColor};">${c.brandSub || '내 삶의 든든한'}</span>
        <strong style="color:${c.accentColor}; font-weight:900; font-size:17px;">${c.brandTitle || '디지털 명함'}</strong>
      </div>
    </div>
  `;

  // 2. QUICK ACTIONS 6 BUTTONS GRID (콤팩트 슬림 바 - 사진 공간 극대화)
  const quickActionsHtml = `
    <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:6px; margin:8px 14px;">
      <!-- 1. 전화걸기 -->
      <a href="tel:${c.phone}" style="display:flex; align-items:center; justify-content:center; gap:6px; text-decoration:none; padding:7px 4px; background:${cardBg}; border-radius:10px; box-shadow:0 1px 4px rgba(0,0,0,0.04); border:1px solid ${dark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'};">
        <div style="width:26px; height:26px; border-radius:50%; background:${c.accentColor}; color:#ffffff; display:flex; align-items:center; justify-content:center; font-size:12px; flex-shrink:0;">
          <i class="fa-solid fa-phone"></i>
        </div>
        <span style="font-size:11px; font-weight:800; color:${cardTextColor}; text-overflow:ellipsis; overflow:hidden; white-space:nowrap; max-width:65px;">${c.phoneLabel || '전화'}</span>
      </a>
      <!-- 2. 문자전송 -->
      <a href="sms:${c.sms}" style="display:flex; align-items:center; justify-content:center; gap:6px; text-decoration:none; padding:7px 4px; background:${cardBg}; border-radius:10px; box-shadow:0 1px 4px rgba(0,0,0,0.04); border:1px solid ${dark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'};">
        <div style="width:26px; height:26px; border-radius:50%; background:#10b981; color:#ffffff; display:flex; align-items:center; justify-content:center; font-size:12px; flex-shrink:0;">
          <i class="fa-solid fa-message"></i>
        </div>
        <span style="font-size:11px; font-weight:800; color:${cardTextColor}; text-overflow:ellipsis; overflow:hidden; white-space:nowrap; max-width:65px;">${c.smsLabel || '문자'}</span>
      </a>
      <!-- 3. 인스타그램 -->
      <a href="${c.instagram}" target="_blank" style="display:flex; align-items:center; justify-content:center; gap:6px; text-decoration:none; padding:7px 4px; background:${cardBg}; border-radius:10px; box-shadow:0 1px 4px rgba(0,0,0,0.04); border:1px solid ${dark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'};">
        <div style="width:26px; height:26px; border-radius:50%; background:linear-gradient(45deg, #f09433, #e6683c, #dc2743, #cc2366, #bc1888); color:#ffffff; display:flex; align-items:center; justify-content:center; font-size:12px; flex-shrink:0;">
          <i class="fa-brands fa-instagram"></i>
        </div>
        <span style="font-size:11px; font-weight:800; color:${cardTextColor}; text-overflow:ellipsis; overflow:hidden; white-space:nowrap; max-width:65px;">${c.instagramLabel || '인스타'}</span>
      </a>
      <!-- 4. 오픈카톡 -->
      <a href="${c.kakao}" target="_blank" style="display:flex; align-items:center; justify-content:center; gap:6px; text-decoration:none; padding:7px 4px; background:${cardBg}; border-radius:10px; box-shadow:0 1px 4px rgba(0,0,0,0.04); border:1px solid ${dark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'};">
        <div style="width:26px; height:26px; border-radius:50%; background:#facc15; color:#3b2000; display:flex; align-items:center; justify-content:center; font-size:12px; flex-shrink:0;">
          <i class="fa-solid fa-comment"></i>
        </div>
        <span style="font-size:11px; font-weight:800; color:${cardTextColor}; text-overflow:ellipsis; overflow:hidden; white-space:nowrap; max-width:65px;">${c.kakaoLabel || '오픈카톡'}</span>
      </a>
      <!-- 5. 이미지명함 -->
      <div onclick="showToast('이미지명함 다운로드 기능은 실제 배포 환경에서 작동합니다.')" style="cursor:pointer; display:flex; align-items:center; justify-content:center; gap:6px; text-decoration:none; padding:7px 4px; background:${cardBg}; border-radius:10px; box-shadow:0 1px 4px rgba(0,0,0,0.04); border:1px solid ${dark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'};">
        <div style="width:26px; height:26px; border-radius:50%; background:#64748b; color:#ffffff; display:flex; align-items:center; justify-content:center; font-size:12px; flex-shrink:0;">
          <i class="fa-solid fa-download"></i>
        </div>
        <span style="font-size:11px; font-weight:800; color:${cardTextColor}; text-overflow:ellipsis; overflow:hidden; white-space:nowrap; max-width:65px;">${c.imageCardLabel || '이미지명함'}</span>
      </div>
      <!-- 6. 위라클매니지먼트 / 홈페이지 -->
      <a href="${c.website || 'javascript:void(0)'}" ${c.website ? 'target="_blank"' : ''} style="display:flex; align-items:center; justify-content:center; gap:6px; text-decoration:none; padding:7px 4px; background:${cardBg}; border-radius:10px; box-shadow:0 1px 4px rgba(0,0,0,0.04); border:1px solid ${dark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'};">
        <div style="width:26px; height:26px; border-radius:50%; background:${c.accentColor}; color:#ffffff; display:flex; align-items:center; justify-content:center; font-size:12px; flex-shrink:0;">
          <i class="fa-solid fa-globe"></i>
        </div>
        <span style="font-size:11px; font-weight:800; color:${cardTextColor}; text-overflow:ellipsis; overflow:hidden; white-space:nowrap; max-width:65px;">${c.websiteLabel || '홈페이지'}</span>
      </a>
    </div>
  `;

  // 3. NOTICE BANNER & BOTTOM STICKY CONSULTATION BUTTON (콤팩트 슬림 바)
  const noticeAndFooterHtml = `
    <div style="margin:6px 14px 10px; padding:7px 10px; border-radius:10px; background:${dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.03)'}; border:1px solid ${dark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'};">
      <div style="display:flex; align-items:center; gap:6px;">
        <span style="font-size:12px;">💡</span>
        <div style="flex:1; display:flex; justify-content:space-between; align-items:center;">
          <span style="font-size:11px; font-weight:800; color:${textTitleColor};">${c.hoursText}</span>
          <span style="font-size:10px; color:${textSubColor};">${c.noticeDetail}</span>
        </div>
      </div>
    </div>

    <!-- 맨밑 전용 보험 상담 예약 신청 버튼 -->
    <div style="margin:0 14px 20px;">
      <a href="${c.consultUrl || c.kakao}" target="_blank" style="display:flex; align-items:center; justify-content:center; gap:6px; width:100%; padding:10px; border-radius:12px; background:${c.accentColor}; color:#ffffff; font-size:13px; font-weight:850; text-decoration:none; box-shadow:0 4px 14px ${c.accentColor}33; transition:transform 0.15s ease;">
        <i class="fa-solid fa-calendar-check" style="font-size:13px;"></i> ${c.consultBtnText}
      </a>
    </div>
  `;

  // [디자인 01: 클래식 리틀리 - 시그니처 대형 프로필 히어로]
  const imgTransform = getCardAvatarTransform(c);
  const imgOrigin = getCardAvatarOrigin(c);
  if (c.cardDesignId === 'card_01') {
    const heroH = 540;
    designContent = `
      <!-- LARGE PROFILE HERO IMAGE -->
      <div id="cardPhotoHero" class="card-photo-hero" style="position:relative; width:100%; height:${heroH}px; flex-shrink:0; overflow:hidden; border-radius:0 0 32px 32px; background:#cbd5e1; box-shadow:0 12px 30px rgba(0,0,0,0.08); cursor:grab; isolation:isolate;">
        <img id="cardAvatarImg" class="card-avatar-img" src="${c.avatarUrl}" style="width:100%; height:100%; object-fit:cover; object-position:${c.photoPosX ?? 50}% ${c.photoPosY ?? 15}%; transform:${imgTransform}; transform-origin:${imgOrigin}; display:block; pointer-events:none;" onerror="this.src=getCleanSuitSvgUrl()" />
        
        <!-- 상단 플로팅 브랜드 바 -->
        <div style="position:absolute; top:0; inset-inline:0; padding:24px 18px 8px; z-index:10; display:flex; justify-content:center; align-items:center; pointer-events:none;">
          <div style="display:inline-flex; align-items:center; gap:6px; padding:5px 14px; border-radius:20px; background:rgba(15,23,42,0.45); backdrop-filter:blur(10px); border:1px solid rgba(255,255,255,0.2); box-shadow:0 4px 14px rgba(0,0,0,0.25);">
            <span style="color:#ffd166; font-size:13.5px;">${c.brandSparkle || '✨'}</span>
            <span style="font-size:11.5px; font-weight:600; color:rgba(255,255,255,0.92);">${c.brandSub || '내 삶의 든든한'}</span>
            <strong style="color:#ffffff; font-weight:900; font-size:14.5px; letter-spacing:-0.3px;">${c.brandTitle || '디지털 명함'}</strong>
          </div>
        </div>

        <!-- 하단 부드러운 그라데이션 오버레이로 인물 분리 -->
        <div style="position:absolute; inset:0; background:linear-gradient(to top, rgba(0,0,0,0.35) 0%, transparent 35%); pointer-events:none;"></div>
        
        <!-- 로고 및 스티커 배치 -->
        ${getCardLogoHtml(c, 24, 14)}
        ${getCardStickersHtml(c)}
      </div>

      <!-- PROFILE INFO DETAILS CARD (왼쪽 곡선 색상선 제거된 깔끔한 네임표) -->
      <div style="margin:-26px 14px 0; position:relative; z-index:2; padding:14px 16px; border-radius:20px; background:${cardBg}; box-shadow:0 8px 24px rgba(0,0,0,0.06); border:1px solid ${dark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.04)'};">
        <div style="display:flex; flex-wrap:wrap; gap:4px; margin-bottom:6px;">
          ${(c.tags || []).map(t => `<span style="font-size:10px; font-weight:750; padding:2px 7px; border-radius:10px; background:${c.accentColor}15; color:${c.accentColor};">#${t}</span>`).join('')}
        </div>
        <h2 style="font-size:21px; font-weight:900; color:${cardTextColor}; letter-spacing:-0.5px; margin-bottom:2px; display:flex; align-items:baseline; gap:6px;">
          <span>${c.name}</span>
          <span style="font-size:12.5px; font-weight:600; color:${cardSubTextColor};">${c.officialTitle}</span>
        </h2>
        <p style="font-size:11px; color:${cardSubTextColor}; margin-bottom:8px;">${c.company} | ${c.team}</p>

        <!-- Quote Slogan (왼쪽 색상 바 제거) -->
        <div style="padding:8px 12px; border-radius:10px; background:${dark ? 'rgba(255,255,255,0.05)' : '#f8fafc'};">
          <p style="font-size:11px; line-height:1.45; color:${cardTextColor}; font-weight:500;">"${c.slogan}"</p>
        </div>
      </div>

      ${quickActionsHtml}
      ${noticeAndFooterHtml}
    `;
  }
  // [디자인 02: 모던 포트레이트 - 첨부 이미지 전체가 하단 잘림 없이 모두 표시]
  else if (c.cardDesignId === 'card_02') {
    designContent = `
      ${topNavBarHtml}

      <!-- FULL IMAGE PORTRAIT CARD (하단 잘림 없이 이미지 전체 비율 그대로 표시) -->
      <div style="width:100%; margin:0 0 12px; border-radius:0 0 28px 28px; overflow:hidden; box-shadow:0 12px 30px rgba(0,0,0,0.08); background:${c.bgColor}; flex-shrink:0;">
        <div id="cardPhotoHero" class="card-photo-hero" style="width:100%; position:relative; height:auto; border-radius:0 0 28px 28px; overflow:hidden; background:${c.bgColor}; cursor:grab; isolation:isolate; clip-path:inset(0 round 0 0 28px 28px); flex-shrink:0;">
          <img id="cardAvatarImg" class="card-avatar-img" src="${c.avatarUrl}" style="width:100%; height:auto; display:block; transform:${imgTransform}; transform-origin:${imgOrigin}; pointer-events:none;" onerror="this.src=getCleanSuitSvgUrl()" />
          ${getCardLogoHtml(c, 12, 14)}
          ${getCardStickersHtml(c)}
        </div>
      </div>

      <!-- CENTER INFO CARD -->
      <div style="margin:0 14px; padding:14px 16px; border-radius:20px; background:${cardBg}; box-shadow:0 6px 20px rgba(0,0,0,0.04); border:1px solid ${dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.04)'}; text-align:center;">
        <h2 style="font-size:22px; font-weight:900; color:${cardTextColor}; letter-spacing:-0.5px; margin-bottom:2px;">${c.name}</h2>
        <div style="font-size:12.5px; font-weight:750; color:${c.accentColor}; margin-bottom:2px;">${c.officialTitle}</div>
        <div style="font-size:11px; color:${cardSubTextColor};">${c.company} | ${c.team}</div>

        <div style="display:flex; flex-wrap:wrap; justify-content:center; gap:4px; margin:8px 0 6px;">
          ${(c.tags || []).map(t => `<span style="font-size:10px; font-weight:750; padding:2px 7px; border-radius:10px; background:${c.accentColor}18; color:${c.accentColor};">#${t}</span>`).join('')}
        </div>

        <div style="margin:6px 0 2px; padding:8px 12px; border-radius:10px; background:${dark ? 'rgba(255,255,255,0.05)' : '#f8fafc'}; font-size:11px; line-height:1.45; color:${cardTextColor};">
          "${c.slogan}"
        </div>
      </div>

      ${quickActionsHtml}
      ${noticeAndFooterHtml}
    `;
  }
  // [디자인 03: 다크 럭셔리 VIP - 상하단 모든 모서리 깔끔한 곡선 클리핑]
  else if (c.cardDesignId === 'card_03') {
    const heroH = 520;
    designContent = `
      ${topNavBarHtml}

      <!-- LARGE VIP EXECUTIVE PORTRAIT (상하단 곡선 모서리 완벽 클리핑 - 이미지 튀어나감 차단) -->
      <div style="margin:0 14px 10px; border-radius:26px; border:1.5px solid ${c.accentColor}66; box-shadow:0 15px 40px rgba(0,0,0,0.6); overflow:hidden; background:#1e293b; flex-shrink:0;">
        <div id="cardPhotoHero" class="card-photo-hero" style="position:relative; width:100%; height:${heroH}px; border-radius:24px; overflow:hidden; isolation:isolate; clip-path:inset(0 round 24px); -webkit-mask-image:-webkit-radial-gradient(white, black); background:#1e293b; cursor:grab;">
          <img id="cardAvatarImg" class="card-avatar-img" src="${c.avatarUrl}" style="width:100%; height:100%; object-fit:cover; object-position:${c.photoPosX ?? 50}% ${c.photoPosY ?? 15}%; transform:${imgTransform}; transform-origin:${imgOrigin}; display:block; pointer-events:none;" onerror="this.src=getCleanSuitSvgUrl()" />
          ${getCardLogoHtml(c, 12, 12)}
          ${getCardStickersHtml(c)}
          <!-- 하단 글래스 네임 플레이트 오버레이 (하단 둥근 모서리 완벽 일치) -->
          <div style="position:absolute; bottom:0; inset-inline:0; padding:16px 14px; border-radius:0 0 24px 24px; background:linear-gradient(to top, rgba(15,23,42,0.96) 0%, rgba(15,23,42,0.68) 75%, transparent 100%); pointer-events:none;">
            <div style="display:inline-block; font-size:9px; font-weight:800; color:${c.accentColor}; padding:2px 5px; border-radius:4px; background:${c.accentColor}22; border:1px solid ${c.accentColor}55; margin-bottom:3px;">VIP PRIVATE CONSULTANT</div>
            <div style="font-size:22px; font-weight:900; color:#ffffff; letter-spacing:-0.5px;">${c.name} <span style="font-size:12.5px; font-weight:600; color:${c.accentColor};">${c.officialTitle}</span></div>
            <div style="font-size:11px; color:rgba(255,255,255,0.75);">${c.company} | ${c.team}</div>
          </div>
        </div>
      </div>

      <!-- GLASS SLOGAN & TAGS CARD -->
      <div style="margin:0 14px; padding:12px 14px; border-radius:18px; background:rgba(30,41,59,0.75); border:1px solid rgba(255,255,255,0.12); box-shadow:0 10px 30px rgba(0,0,0,0.4); backdrop-filter:blur(10px);">
        <div style="font-size:11px; line-height:1.45; color:#f1f5f9; margin-bottom:8px;">
          "${c.slogan}"
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:4px;">
          ${(c.tags || []).map(t => `<span style="font-size:9.5px; font-weight:700; padding:2px 6px; border-radius:6px; background:rgba(255,255,255,0.1); color:#e2e8f0;">#${t}</span>`).join('')}
        </div>
      </div>

      ${quickActionsHtml}
      ${noticeAndFooterHtml}
    `;
  }
  // [디자인 04: 핀테크 와이드 히어로 - 썸네일 미리보기와 100% 일치]
  else if (c.cardDesignId === 'card_04') {
    const heroH = 500;
    designContent = `
      ${topNavBarHtml}

      <!-- FINTECH WIDE PORTRAIT HERO -->
      <div id="cardPhotoHero" class="card-photo-hero" style="margin:0 14px 10px; position:relative; height:${heroH}px; flex-shrink:0; border-radius:22px; overflow:hidden; box-shadow:0 8px 24px rgba(0,0,0,0.06); background:#e2e8f0; cursor:grab; isolation:isolate; clip-path:inset(0 round 22px);">
        <img id="cardAvatarImg" class="card-avatar-img" src="${c.avatarUrl}" style="width:100%; height:100%; object-fit:cover; object-position:${c.photoPosX ?? 50}% ${c.photoPosY ?? 15}%; transform:${imgTransform}; transform-origin:${imgOrigin}; display:block; pointer-events:none;" onerror="this.src=getCleanSuitSvgUrl()" />
        ${getCardLogoHtml(c, 12, 12)}
        ${getCardStickersHtml(c)}
      </div>

      <div style="margin:0 14px; padding:14px 16px; border-radius:18px; background:${cardBg}; box-shadow:0 6px 20px rgba(0,0,0,0.04); border:1px solid ${dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.04)'};">
        <h2 style="font-size:20px; font-weight:900; color:${cardTextColor};">${c.name} <span style="font-size:12px; font-weight:600; color:${c.accentColor};">${c.officialTitle}</span></h2>
        <div style="font-size:11px; color:${cardSubTextColor}; margin-top:2px;">${c.company} | ${c.team}</div>
        <div style="margin-top:8px; padding:8px 12px; border-radius:10px; background:${dark ? 'rgba(255,255,255,0.05)' : '#f8fafc'}; font-size:11px; line-height:1.45; color:${cardTextColor};">
          <i class="fa-solid fa-quote-left" style="color:${c.accentColor}; font-size:10px; margin-right:4px;"></i>
          ${c.slogan}
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:4px; margin-top:8px;">
          ${(c.tags || []).map(t => `<span style="font-size:9.5px; font-weight:700; padding:2px 6px; border-radius:6px; background:${c.accentColor}15; color:${c.accentColor};">#${t}</span>`).join('')}
        </div>
      </div>

      ${quickActionsHtml}
      ${noticeAndFooterHtml}
    `;
  }
  // [디자인 05: 소프트 웜크림 감성 포트레이트 - 첨부 이미지 하단 잘림 없이 전체 표시]
  else if (c.cardDesignId === 'card_05') {
    designContent = `
      ${topNavBarHtml}

      <!-- SOFT PORTRAIT FRAME (하단 잘림 없이 이미지 전체 비율 그대로 표시) -->
      <div style="margin:0 14px 10px; border-radius:26px; border:2.5px solid #ffffff; box-shadow:0 10px 30px rgba(0,0,0,0.06); overflow:hidden; background:${c.bgColor}; flex-shrink:0;">
        <div id="cardPhotoHero" class="card-photo-hero" style="position:relative; width:100%; height:auto; flex-shrink:0; border-radius:23px; overflow:hidden; isolation:isolate; clip-path:inset(0 round 23px); background:${c.bgColor}; cursor:grab;">
          <img id="cardAvatarImg" class="card-avatar-img" src="${c.avatarUrl}" style="width:100%; height:auto; display:block; transform:${imgTransform}; transform-origin:${imgOrigin}; pointer-events:none;" onerror="this.src=getCleanSuitSvgUrl()" />
          ${getCardLogoHtml(c, 12, 12)}
          ${getCardStickersHtml(c)}
        </div>
      </div>

      <div style="margin:0 14px; padding:16px 14px; border-radius:22px; background:${cardBg}; box-shadow:0 8px 24px rgba(0,0,0,0.04); border:1.5px solid ${c.accentColor}25; text-align:center;">
        <h2 style="font-size:22px; font-weight:900; color:${cardTextColor}; letter-spacing:-0.5px;">${c.name}</h2>
        <div style="font-size:12px; font-weight:750; color:${c.accentColor}; margin-top:2px;">${c.officialTitle}</div>
        <div style="font-size:11px; color:${cardSubTextColor}; margin-top:2px;">${c.company}</div>

        <div style="margin:10px 0 8px; padding:8px 12px; border-radius:14px; background:${c.bgColor}; font-size:11px; line-height:1.45; color:${cardTextColor};">
          "${c.slogan}"
        </div>
        <div style="display:flex; flex-wrap:wrap; justify-content:center; gap:4px;">
          ${(c.tags || []).map(t => `<span style="font-size:9.5px; font-weight:700; padding:2px 6px; border-radius:8px; background:${c.accentColor}15; color:${c.accentColor};">#${t}</span>`).join('')}
        </div>
      </div>

      ${quickActionsHtml}
      ${noticeAndFooterHtml}
    `;
  }
  // [디자인 06: 네오 테크니컬 풀배너]
  else {
    const heroH = 520;
    designContent = `
      <div style="background:${c.bgColor}; padding:24px 14px 8px; display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid rgba(255,255,255,0.1);">
        <div style="font-size:13px; font-weight:900; color:${c.accentColor}; letter-spacing:0.5px;">WERACLE SMART CARD</div>
        <div style="display:flex; align-items:center; gap:4px; font-size:9.5px; font-weight:800; color:#10b981; background:rgba(16,185,129,0.15); padding:2px 6px; border-radius:8px;">
          <span style="width:5px; height:5px; border-radius:50%; background:#10b981;"></span> 실시간 상담
        </div>
      </div>

      <!-- FULL BLEED PHOTO HERO -->
      <div id="cardPhotoHero" class="card-photo-hero" style="position:relative; width:100%; height:${heroH}px; flex-shrink:0; overflow:hidden; background:#111827; cursor:grab; isolation:isolate;">
        <img id="cardAvatarImg" class="card-avatar-img" src="${c.avatarUrl}" style="width:100%; height:100%; object-fit:cover; object-position:${c.photoPosX ?? 50}% ${c.photoPosY ?? 15}%; transform:${imgTransform}; transform-origin:${imgOrigin}; display:block; pointer-events:none;" onerror="this.src=getCleanSuitSvgUrl()" />
        ${getCardLogoHtml(c, 12, 12)}
        ${getCardStickersHtml(c)}
        <div style="position:absolute; bottom:0; inset-inline:0; padding:18px 14px; background:linear-gradient(to top, #0f172a 0%, rgba(15,23,42,0.85) 60%, transparent 100%); pointer-events:none;">
          <div style="font-size:9.5px; font-weight:800; color:${c.accentColor}; letter-spacing:1px; margin-bottom:2px;">FINANCIAL CONSULTANT</div>
          <div style="font-size:23px; font-weight:900; color:#ffffff; letter-spacing:-0.5px;">${c.name} <span style="font-size:12.5px; font-weight:600; color:${c.accentColor};">${c.officialTitle}</span></div>
          <div style="font-size:11px; color:#94a3b8;">${c.company} | ${c.team}</div>
        </div>
      </div>

      <div style="margin:8px 14px; padding:12px 14px; border-radius:14px; background:#1e293b; border:1px solid rgba(255,255,255,0.08);">
        <div style="font-size:11px; line-height:1.45; color:#cbd5e1; margin-bottom:8px;">"${c.slogan}"</div>
        <div style="display:flex; flex-wrap:wrap; gap:4px;">
          ${(c.tags || []).map(t => `<span style="font-size:9.5px; font-weight:700; padding:2px 6px; border-radius:6px; background:rgba(255,255,255,0.06); color:${c.accentColor};">#${t}</span>`).join('')}
        </div>
      </div>

      ${quickActionsHtml}
      ${noticeAndFooterHtml}
    `;
  }

  screen.innerHTML = `
    <div style="background:${c.bgColor}; min-height:100%; display:block; position:relative; overflow-x:hidden;">
      ${designContent}
    </div>
  `;
  initCardCanvasInteraction();
}


// -------------------------------------------------------------------------
// Digital Card Direct Canvas Drag Interaction (Photo Pan, Logo, Stickers)
// -------------------------------------------------------------------------
function initCardCanvasInteraction() {
  const photoHero = document.getElementById('cardPhotoHero');
  const logoOverlay = document.getElementById('cardLogoOverlay');
  const stickers = document.querySelectorAll('.card-sticker-item');

  // 1. Photo Pan inside Frame
  if (photoHero && !photoHero.dataset.panInit) {
    photoHero.dataset.panInit = 'true';
    let isPhotoDragging = false;
    let startX = 0, startY = 0;
    let startPosX = 50, startPosY = 15;

    function onPhotoStart(clientX, clientY, target) {
      if (target.closest('#cardLogoOverlay') || target.closest('.card-sticker-item')) return false;
      isPhotoDragging = true;
      startX = clientX;
      startY = clientY;
      startPosX = cardState.photoPosX !== undefined ? cardState.photoPosX : 50;
      startPosY = cardState.photoPosY !== undefined ? cardState.photoPosY : 15;
      photoHero.style.cursor = 'grabbing';
      return true;
    }

    function onPhotoMove(clientX, clientY) {
      if (!isPhotoDragging) return;
      const rect = photoHero.getBoundingClientRect();
      const dx = clientX - startX;
      const dy = clientY - startY;

      // 모든 디자인(1~6번)에서 동일한 실제 픽셀 기반 1:1 직접 드래그
      const dragAxis = (Math.abs(dx) > 4 && Math.abs(dy) > 4) ? 'both' : (Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y');
      ensureCardPhotoSlack(dragAxis);
      const m = getCardPhotoMetrics();
      const effSlackX = Math.max(60, m ? m.slackX : rect.width * 0.5);
      const effSlackY = Math.max(60, m ? m.slackY : rect.height * 0.5);
      let newX = startPosX - (dx / effSlackX) * 100;
      let newY = startPosY - (dy / effSlackY) * 100;
      newX = Math.max(0, Math.min(100, Math.round(newX)));
      newY = Math.max(0, Math.min(100, Math.round(newY)));
      updateCardPhotoPos(newX, newY);
    }

    function onPhotoEnd() {
      if (!isPhotoDragging) return;
      isPhotoDragging = false;
      photoHero.style.cursor = 'grab';
    }

    photoHero.addEventListener('mousedown', (e) => {
      if (onPhotoStart(e.clientX, e.clientY, e.target)) {
        e.preventDefault();
        function onMouseMove(me) { onPhotoMove(me.clientX, me.clientY); }
        function onMouseUp() {
          window.removeEventListener('mousemove', onMouseMove);
          window.removeEventListener('mouseup', onMouseUp);
          onPhotoEnd();
        }
        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('mouseup', onMouseUp);
      }
    });

    photoHero.addEventListener('touchstart', (e) => {
      const t = e.touches[0];
      if (onPhotoStart(t.clientX, t.clientY, e.target)) {
        function onTouchMove(te) {
          const tm = te.touches[0];
          onPhotoMove(tm.clientX, tm.clientY);
        }
        function onTouchEnd() {
          window.removeEventListener('touchmove', onTouchMove);
          window.removeEventListener('touchend', onTouchEnd);
          onPhotoEnd();
        }
        window.addEventListener('touchmove', onTouchMove, { passive: false });
        window.addEventListener('touchend', onTouchEnd);
      }
    }, { passive: true });
  }

  // 2. Logo Dragging
  if (logoOverlay && !logoOverlay.dataset.dragInit) {
    logoOverlay.dataset.dragInit = 'true';

    function onLogoStart(e) {
      e.preventDefault();
      e.stopPropagation();
      const parentFrame = photoHero || logoOverlay.parentElement;
      if (!parentFrame) return;
      const rect = parentFrame.getBoundingClientRect();
      logoOverlay.style.cursor = 'grabbing';
      logoOverlay.style.zIndex = '9999';

      function onLogoMove(clientX, clientY) {
        let xp = ((clientX - rect.left) / rect.width) * 100;
        let yp = ((clientY - rect.top) / rect.height) * 100;
        xp = Math.max(5, Math.min(95, Math.round(xp)));
        yp = Math.max(3, Math.min(95, Math.round(yp)));

        logoOverlay.style.left = xp + '%';
        logoOverlay.style.top = yp + '%';
        cardState.logoPosX = xp;
        cardState.logoPosY = yp;

        const lblX = document.getElementById('lblCardLogoX');
        const lblY = document.getElementById('lblCardLogoY');
        const rangeX = document.getElementById('rangeCardLogoX');
        const rangeY = document.getElementById('rangeCardLogoY');
        if (lblX) lblX.innerText = xp + '%';
        if (lblY) lblY.innerText = yp + '%';
        if (rangeX) rangeX.value = xp;
        if (rangeY) rangeY.value = yp;
      }

      function onMouse(me) { onLogoMove(me.clientX, me.clientY); }
      function onEnd() {
        window.removeEventListener('mousemove', onMouse);
        window.removeEventListener('mouseup', onEnd);
        logoOverlay.style.cursor = 'grab';
        logoOverlay.style.zIndex = '25';
      }
      window.addEventListener('mousemove', onMouse);
      window.addEventListener('mouseup', onEnd);
    }

    logoOverlay.addEventListener('mousedown', onLogoStart);
    logoOverlay.addEventListener('touchstart', (e) => {
      const t0 = e.touches[0];
      e.preventDefault();
      e.stopPropagation();
      const parentFrame = photoHero || logoOverlay.parentElement;
      if (!parentFrame) return;
      const rect = parentFrame.getBoundingClientRect();

      function onTouch(te) {
        const t = te.touches[0];
        let xp = ((t.clientX - rect.left) / rect.width) * 100;
        let yp = ((t.clientY - rect.top) / rect.height) * 100;
        xp = Math.max(5, Math.min(95, Math.round(xp)));
        yp = Math.max(3, Math.min(95, Math.round(yp)));
        logoOverlay.style.left = xp + '%';
        logoOverlay.style.top = yp + '%';
        cardState.logoPosX = xp;
        cardState.logoPosY = yp;
      }
      function onTouchEnd() {
        window.removeEventListener('touchmove', onTouch);
        window.removeEventListener('touchend', onTouchEnd);
      }
      window.addEventListener('touchmove', onTouch, { passive: false });
      window.addEventListener('touchend', onTouchEnd);
    }, { passive: false });
  }

  // 3. Stickers Dragging
  stickers.forEach(stEl => {
    if (stEl.dataset.dragInit) return;
    stEl.dataset.dragInit = 'true';
    const idx = parseInt(stEl.dataset.stickerIdx, 10);

    function onStickerStart(e) {
      e.preventDefault();
      e.stopPropagation();
      const parentFrame = photoHero || stEl.parentElement;
      if (!parentFrame) return;
      const rect = parentFrame.getBoundingClientRect();
      stEl.style.cursor = 'grabbing';
      stEl.style.zIndex = '9999';

      function onStickerMove(clientX, clientY) {
        let xp = ((clientX - rect.left) / rect.width) * 100;
        let yp = ((clientY - rect.top) / rect.height) * 100;
        xp = Math.max(5, Math.min(95, Math.round(xp)));
        yp = Math.max(5, Math.min(92, Math.round(yp)));

        stEl.style.left = xp + '%';
        stEl.style.top = yp + '%';
        if (cardState.stickers && cardState.stickers[idx]) {
          cardState.stickers[idx].x = xp;
          cardState.stickers[idx].y = yp;
        }
      }

      function onMouse(me) { onStickerMove(me.clientX, me.clientY); }
      function onEnd() {
        window.removeEventListener('mousemove', onMouse);
        window.removeEventListener('mouseup', onEnd);
        stEl.style.cursor = 'grab';
        stEl.style.zIndex = '22';
      }
      window.addEventListener('mousemove', onMouse);
      window.addEventListener('mouseup', onEnd);
    }

    stEl.addEventListener('mousedown', onStickerStart);
    stEl.addEventListener('touchstart', (e) => {
      const t0 = e.touches[0];
      e.preventDefault();
      e.stopPropagation();
      const parentFrame = photoHero || stEl.parentElement;
      if (!parentFrame) return;
      const rect = parentFrame.getBoundingClientRect();

      function onTouch(te) {
        const t = te.touches[0];
        let xp = ((t.clientX - rect.left) / rect.width) * 100;
        let yp = ((t.clientY - rect.top) / rect.height) * 100;
        xp = Math.max(5, Math.min(95, Math.round(xp)));
        yp = Math.max(5, Math.min(92, Math.round(yp)));
        stEl.style.left = xp + '%';
        stEl.style.top = yp + '%';
        if (cardState.stickers && cardState.stickers[idx]) {
          cardState.stickers[idx].x = xp;
          cardState.stickers[idx].y = yp;
        }
      }
      function onTouchEnd() {
        window.removeEventListener('touchmove', onTouch);
        window.removeEventListener('touchend', onTouchEnd);
      }
      window.addEventListener('touchmove', onTouch, { passive: false });
      window.addEventListener('touchend', onTouchEnd);
    }, { passive: false });
  });
}

function resetActiveDesign() {
  if (!confirm('현재 편집 중인 디자인을 초기화하고 기본 샘플로 복원하시겠습니까?')) return;
  if (currentMode === 'cover') {
    coverState = JSON.parse(JSON.stringify(DEFAULT_COVER_TEMPLATE));
    syncFromMyPage(false);
    renderCoverCanvas();
    renderToolDrawer();
    showToast('기본 표지 템플릿으로 복원되었습니다.');
  } else {
    cardState = JSON.parse(JSON.stringify(DEFAULT_CARD_TEMPLATE));
    syncFromMyPage(false);
    renderCardCanvas();
    renderToolDrawer();
    showToast('디지털명함 디자인이 기본 샘플로 복원되었습니다.');
  }
}

function saveActiveDesign() {
  if (currentMode === 'cover') {
    saveDesignToVault();
  } else {
    saveCardToVault();
  }
}

// -------------------------------------------------------------------------
// STUDIO LAUNCHER CONTROLLER (3-Step Ultra-Simple Entrance)
// -------------------------------------------------------------------------
function openLauncher(step = 1) {
  const launcher = document.getElementById('studioLauncher');
  if (!launcher) return;
  launcher.classList.remove('hidden');
  const btnClose = document.getElementById('btnLauncherClose');
  if (btnClose) btnClose.style.display = 'flex';

  if (step === 1) {
    backToLauncherStep1();
  } else if (step === 2) {
    openLauncherStep2(launcherMode);
  }
}

function closeLauncher() {
  const launcher = document.getElementById('studioLauncher');
  if (launcher) launcher.classList.add('hidden');
}

function selectLauncherMode(mode) {
  launcherMode = mode;
  openLauncherStep2(mode);
}

function openLauncherStep2(mode) {
  document.getElementById('launcherStep1').style.display = 'none';
  document.getElementById('launcherStep2').style.display = 'flex';
  document.getElementById('launcherStep3').style.display = 'none';

  const badge = document.getElementById('launcherSelectedModeBadge');
  if (badge) {
    if (mode === 'cover') {
      badge.innerHTML = '<i class="fa-solid fa-file-shield"></i> 보장분석 VIP 표지 디자인';
    } else {
      badge.innerHTML = '<i class="fa-solid fa-id-badge"></i> 디지털명함 랜딩페이지 디자인';
    }
  }
}

function backToLauncherStep1() {
  document.getElementById('launcherStep1').style.display = 'flex';
  document.getElementById('launcherStep2').style.display = 'none';
  document.getElementById('launcherStep3').style.display = 'none';
}

function backToLauncherStep2() {
  openLauncherStep2(launcherMode);
}

function startNewDesign() {
  if (launcherMode === 'cover') {
    coverState = JSON.parse(JSON.stringify(DEFAULT_COVER_TEMPLATE));
    syncFromMyPage(false);
    switchStudioMode('cover');
    renderCoverCanvas();
    renderToolDrawer();
    closeLauncher();
    showToast('새 보장분석 표지 템플릿으로 편집을 시작합니다.');
  } else {
    cardState = JSON.parse(JSON.stringify(DEFAULT_CARD_TEMPLATE));
    syncFromMyPage(false);
    switchStudioMode('card');
    renderCardCanvas();
    renderToolDrawer();
    closeLauncher();
    showToast('새 디지털명함 템플릿으로 편집을 시작합니다.');
  }
}

function openLauncherVault() {
  document.getElementById('launcherStep1').style.display = 'none';
  document.getElementById('launcherStep2').style.display = 'none';
  document.getElementById('launcherStep3').style.display = 'flex';

  const badge = document.getElementById('launcherVaultModeBadge');
  if (badge) {
    badge.innerHTML = launcherMode === 'cover' 
      ? '<i class="fa-solid fa-box-archive"></i> 보장분석 표지 보관함' 
      : '<i class="fa-solid fa-box-archive"></i> 디지털명함 보관함';
  }
  renderLauncherVaultGrid();
}

function getVaultItemsForLauncher(mode) {
  if (mode === 'cover') {
    return (typeof getCoverVault === 'function') ? getCoverVault() : getStoredVault();
  } else {
    return (typeof getCardVault === 'function') ? getCardVault() : [];
  }
}

function renderLauncherVaultGrid() {
  const container = document.getElementById('launcherVaultGrid');
  if (!container) return;
  const list = getVaultItemsForLauncher(launcherMode);

  if (!list || list.length === 0) {
    container.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 46px 20px; background: #0f172a; border: 1.5px dashed #334155; border-radius: 14px; color: #94a3b8;">
        <i class="fa-solid fa-folder-open" style="font-size: 36px; color: #64748b; margin-bottom: 12px; display: block;"></i>
        <div style="font-size: 15px; font-weight: 750; color: #f8fafc; margin-bottom: 6px;">보관함에 저장된 맞춤 디자인이 없습니다</div>
        <div style="font-size: 12.5px; color: #94a3b8;">하단 [새 디자인 만들기] 버튼을 눌러 나만의 맞춤 디자인을 시작해 보세요.</div>
      </div>
    `;
    return;
  }

  if (launcherMode === 'cover') {
    container.innerHTML = list.map((item, idx) => `
      <div class="launcher-vault-card" onclick="loadLauncherVaultItem(${idx})">
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <span style="font-size:11px; padding:3px 8px; border-radius:4px; background:#1e293b; color:#38bdf8; font-weight:800; border:1px solid #334155;">
              ${item.themeStyle === 'signature' ? '시그니처 사선' : (item.themeStyle === 'magazine' ? '매거진 화보' : '심플 모던')}
            </span>
            <span style="font-size:11.5px; color:#64748b;">${item.date || '저장됨'}</span>
          </div>
          <div style="font-size:16px; font-weight:850; color:#f8fafc; margin-bottom:6px; line-height:1.35;">
            ${item.title || (item.headline ? item.headline.replace('\n', ' ') : '보장분석 제안서')}
          </div>
          <div style="font-size:13px; color:#94a3b8; margin-bottom:14px; display:flex; align-items:center; gap:6px;">
            <i class="fa-solid fa-user" style="color:#0284c7; font-size:11px;"></i>
            <span>${item.clientName || '고객님'}</span>
            <span style="color:#475569;">|</span>
            <span>${item.plannerName || '설계사'}</span>
          </div>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; padding-top:14px; border-top:1px solid #1e293b; margin-top:8px;">
          <div style="display:flex; gap:6px; align-items:center;">
            <span style="width:14px; height:14px; border-radius:50%; background:${item.mainColor || '#0284c7'}; border:1.5px solid #fff;"></span>
            <span style="width:14px; height:14px; border-radius:50%; background:${item.accentColor || '#f59e0b'}; border:1.5px solid #fff;"></span>
          </div>
          <div style="display:flex; align-items:center; gap:8px;">
            <button type="button" class="btn-launcher-vault-del" onclick="event.stopPropagation(); deleteLauncherVaultItem(${idx})" title="보관함에서 삭제">
              <i class="fa-solid fa-trash-can"></i> 삭제
            </button>
            <button type="button" class="btn-action btn-action-save" style="padding:6px 14px; font-size:12px; pointer-events:none;">
              <i class="fa-solid fa-pen-to-square"></i> 이 디자인 편집
            </button>
          </div>
        </div>
      </div>
    `).join('');
  } else {
    container.innerHTML = list.map((item, idx) => `
      <div class="launcher-vault-card" onclick="loadLauncherVaultItem(${idx})">
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <span style="font-size:11px; padding:3px 8px; border-radius:4px; background:#1e293b; color:#c084fc; font-weight:800; border:1px solid #334155;">
              ${item.tag || '모바일 명함'}
            </span>
            <span style="font-size:11.5px; color:#64748b;">스마트 명함</span>
          </div>
          <div style="font-size:16px; font-weight:850; color:#f8fafc; margin-bottom:6px; line-height:1.35;">
            ${item.themeName || item.name + ' 명함'}
          </div>
          <div style="font-size:13px; color:#94a3b8; margin-bottom:14px; display:flex; align-items:center; gap:6px;">
            <i class="fa-solid fa-address-card" style="color:#a855f7; font-size:11px;"></i>
            <span>${item.name} ${item.officialTitle || ''}</span>
          </div>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; padding-top:14px; border-top:1px solid #1e293b; margin-top:8px;">
          <div style="width:24px; height:24px; border-radius:6px; background:${item.bgGradient || '#0284c7'}; border:1px solid #475569;"></div>
          <div style="display:flex; align-items:center; gap:8px;">
            <button type="button" class="btn-launcher-vault-del" onclick="event.stopPropagation(); deleteLauncherVaultItem(${idx})" title="보관함에서 삭제">
              <i class="fa-solid fa-trash-can"></i> 삭제
            </button>
            <button type="button" class="btn-action btn-action-save" style="padding:6px 14px; font-size:12px; pointer-events:none;">
              <i class="fa-solid fa-pen-to-square"></i> 이 디자인 편집
            </button>
          </div>
        </div>
      </div>
    `).join('');
  }
}

function loadLauncherVaultItem(idx) {
  const list = getVaultItemsForLauncher(launcherMode);
  const item = list[idx];
  if (!item) return;

  if (launcherMode === 'cover') {
    coverState = Object.assign({}, DEFAULT_COVER_TEMPLATE, item);
    switchStudioMode('cover');
    renderCoverCanvas();
    renderToolDrawer();
    closeLauncher();
    showToast(`'${item.title || item.clientName}' 디자인을 불러왔습니다.`);
  } else {
    cardState = Object.assign({}, cardState, item);
    switchStudioMode('card');
    renderCardCanvas();
    closeLauncher();
    showToast(`'${item.themeName || item.name}' 명함 디자인을 불러왔습니다.`);
  }
}

function deleteLauncherVaultItem(idx) {
  if (launcherMode === 'cover') {
    if (!confirm('이 표지 디자인을 보관함에서 삭제하시겠습니까?')) return;
    const list = (typeof getCoverVault === 'function') ? getCoverVault() : getStoredVault();
    if (!Array.isArray(list) || idx < 0 || idx >= list.length) return;
    list.splice(idx, 1);
    try {
      if (typeof saveCoverVault === 'function') {
        saveCoverVault(list, true);
      } else {
        localStorage.setItem('weracle_simple_cover_vault', JSON.stringify(list));
        localStorage.setItem('weracle_a4_cover_library_v2', JSON.stringify(list));
        if (typeof saveCoverVaultToCloud === 'function') {
          saveCoverVaultToCloud(list);
        }
      }
    } catch(e) {
      console.error('Delete cover error:', e);
    }
    renderLauncherVaultGrid();
    showToast('선택한 표지가 보관함에서 삭제되었습니다.');
  } else {
    if (!confirm('이 디지털명함을 보관함에서 삭제하시겠습니까?')) return;
    const list = (typeof getCardVault === 'function') ? getCardVault() : [];
    if (!Array.isArray(list) || idx < 0 || idx >= list.length) return;
    list.splice(idx, 1);
    try {
      if (typeof saveCardVault === 'function') {
        saveCardVault(list, true);
      } else {
        localStorage.setItem('weracle_card_vault_v2', JSON.stringify(list));
        localStorage.setItem('weracle_digital_cards', JSON.stringify(list));
        if (typeof saveCardVaultToCloud === 'function') {
          saveCardVaultToCloud(list);
        }
      }
    } catch(e) {
      console.error('Delete card error:', e);
    }
    renderLauncherVaultGrid();
    showToast('선택한 명함이 보관함에서 삭제되었습니다.');
  }
}

// -------------------------------------------------------------------------
// App Initialization
// -------------------------------------------------------------------------
// =========================================================================
// AUTO-HYDRATE USER SAVED DESIGN FROM SUPABASE CLOUD & VAULT
// =========================================================================
async function autoHydrateFromUserCloudVault() {
  try {
    // 1. Fetch user's latest cloud vaults
    if (typeof syncCardVaultFromCloud === 'function') {
      try { await syncCardVaultFromCloud(); } catch(e) {}
    }
    if (typeof syncCoverVaultFromCloud === 'function') {
      try { await syncCoverVaultFromCloud(); } catch(e) {}
    }

    let hydratedCard = false;
    let hydratedCover = false;

    // 2. Hydrate Digital Card design if saved cards exist
    if (typeof getCardVault === 'function') {
      const cards = getCardVault();
      if (cards && cards.length > 0) {
        const activeId = (typeof getActiveCard === 'function') ? getActiveCard() : null;
        const targetCard = cards.find(c => c && c.id === activeId) || cards[0];
        if (targetCard) {
          if (targetCard.state) {
            cardState = Object.assign({}, DEFAULT_CARD_TEMPLATE, targetCard.state);
          } else {
            cardState = Object.assign({}, DEFAULT_CARD_TEMPLATE, targetCard);
          }
          hydratedCard = true;
          console.log('[Studio] User saved card design successfully loaded:', targetCard.name, targetCard.id);
        }
      }
    }

    // 3. Hydrate VIP Cover design if saved covers exist
    if (typeof getCoverVault === 'function') {
      const covers = getCoverVault();
      if (covers && covers.length > 0) {
        const activeId = (typeof getActiveCover === 'function') ? getActiveCover() : null;
        const targetCover = covers.find(c => c && c.id === activeId) || covers[0];
        if (targetCover) {
          coverState = Object.assign({}, DEFAULT_COVER_TEMPLATE, targetCover.state || targetCover);
          hydratedCover = true;
          console.log('[Studio] User saved cover design successfully loaded:', targetCover.title, targetCover.id);
        }
      }
    }

    // 4. If no custom card/cover, sync fields from profile
    if (!hydratedCard || !hydratedCover) {
      syncFromMyPage(false);
    }

    // 5. Re-render UI and canvas with user's actual design
    renderToolDrawer();
    if (currentMode === 'card') {
      renderCardCanvas();
    } else {
      renderCoverCanvas();
    }
  } catch(err) {
    console.warn('[Studio] Auto-hydration warning:', err);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  const urlParams = new URLSearchParams(window.location.search);
  const toolParam = urlParams.get('tool');
  const directParam = urlParams.get('direct');
  const modeParam = urlParams.get('mode');

  if (toolParam) currentTool = toolParam;
  if (modeParam && (modeParam === 'cover' || modeParam === 'card')) {
    currentMode = modeParam;
    launcherMode = modeParam;
  }

  // Auto-sync registered Profile, Logo, and Photo from My Page / localStorage
  syncFromMyPage(false);

  // Auto-load Client Name from URL or uploaded file cache
  const clientParam = urlParams.get('client') || urlParams.get('clientName');
  if (clientParam) {
    coverState.clientName = clientParam;
    coverState.clientSub = `${clientParam}의 건강한 삶을 위한`;
  } else {
    try {
      const cachedClient = localStorage.getItem('weracle_uploaded_client');
      if (cachedClient) {
        coverState.clientName = cachedClient;
        coverState.clientSub = `${cachedClient}의 건강한 삶을 위한`;
      }
    } catch (e) {}
  }

  renderToolNav();
  renderToolDrawer();
  renderCoverCanvas();
  initCanvasDirectInteraction();
  autoHydrateFromUserCloudVault();

  // Launcher display condition:
  // Show launcher at Step 1 by default, unless ?direct=1 is requested
  if (directParam === '1' || directParam === 'true') {
    closeLauncher();
  } else {
    const launcher = document.getElementById('studioLauncher');
    if (launcher) {
      launcher.classList.remove('hidden');
      backToLauncherStep1();
    }
  }
});
