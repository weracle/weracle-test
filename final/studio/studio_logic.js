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
  return 'assets/tpl_bg/default_advisor_cutout.png';
}

// -------------------------------------------------------------------------
// Global State & Default Templates
// -------------------------------------------------------------------------
let currentMode = 'cover';
let currentTool = 'bg'; // 'templates' | 'bg' | 'text' | 'infobox' | 'photo' | 'logo' | 'profile' | 'vault'
let currentZoom = 1.0;
let launcherMode = 'cover'; // 'cover' | 'card'
let coverDocType = 'analysis'; // 'analysis' (보장분석 표지) | 'proposal' (가입제안서 표지)

function applyCoverDocTypeText(st, docType) {
  if (!st || typeof st !== 'object') return st;
  const isProp = (docType === 'proposal');
  const swap = (val) => {
    if (typeof val !== 'string' || !val) return val;
    if (isProp) {
      return val
        .replace(/보장\s*분석\s*&\s*가입\s*제안서/g, '맞춤 가입제안서')
        .replace(/보장\s*분석\n제안서/g, '맞춤형\n가입제안서')
        .replace(/보장\s*분석\s+제안서/g, '맞춤형 가입제안서')
        .replace(/보장\s*분석/g, '가입제안서')
        .replace(/보장\s*진단/g, '가입제안')
        .replace(/보장\s*리포트/g, '가입제안서')
        .replace(/COVERAGE\s*ANALYSIS/gi, 'INSURANCE PROPOSAL')
        .replace(/ANALYSIS\s*REPORT/gi, 'PROPOSAL REPORT');
    } else {
      return val
        .replace(/맞춤형\n가입\s*제안서/g, '보장분석\n제안서')
        .replace(/맞춤형\s+가입\s*제안서/g, '보장분석 제안서')
        .replace(/맞춤\s+가입\s*제안서/g, '보장분석 리포트')
        .replace(/가입\s*제안서/g, '보장분석')
        .replace(/가입\s*제안/g, '보장진단')
        .replace(/INSURANCE\s*PROPOSAL/gi, 'COVERAGE ANALYSIS')
        .replace(/PROPOSAL\s*REPORT/gi, 'ANALYSIS REPORT');
    }
  };
  ['headline', 'clientName', 'title', 'subtitle', 'badgeText', 'topBadge', 'docLabel', 'clientSub', 'sloganTitle', 'sloganBody', 'subTitle', 'reportTitle', 'infoBoxTitle', 'summaryTitle', 'summaryItems', 'plannerNotice'].forEach(k => {
    if (typeof st[k] === 'string') st[k] = swap(st[k]);
  });
  st.coverPurpose = isProp ? 'proposal' : 'analysis';
  return st;
}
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


// =========================================================================
// [NEW ELEMENTS CATALOG: UNIFIED DEFAULT COLORS + CUSTOMIZABLE COLOR ENGINE]
// =========================================================================
const HEADLINE_FONTS = [
  { id: 'pretendard', name: '기본 고딕', family: 'Pretendard, Noto Sans KR, sans-serif' },
  { id: 'blackhan',   name: '임팩트 볼드', family: 'Black Han Sans, Noto Sans KR, sans-serif' },
  { id: 'dohyeon',    name: '모던 헤드라인', family: 'Do Hyeon, Noto Sans KR, sans-serif' },
  { id: 'myeongjo',   name: '클래식 명조', family: 'Nanum Myeongjo, serif' },
  { id: 'nanumpen',   name: '감성 손글씨', family: 'Nanum Pen Script, cursive' },
  { id: 'notolight',  name: '슬림 모던', family: 'Noto Sans KR, sans-serif' }
];

const HEADLINE_EFFECTS = [
  {
    id: 'A-1', code: 'A-1', name: '임팩트 볼드 기울임', colorCount: 2,
    col1Label: '첫째 줄 강조색', col2Label: '둘째 줄 글자색',
    previewBg: '#f8fafc',
    previewHtml: '<div style="font-family:Black Han Sans,sans-serif; font-size:16px; line-height:1.05; transform:skewX(-10deg); text-align:center;"><span style="color:#0284c7;">보장분석</span><br><span style="color:#0f172a;">제안서</span></div>'
  },
  {
    id: 'A-2', code: 'A-2', name: '굵기 대비 모던 고딕', colorCount: 2,
    col1Label: '첫째 줄(얇은) 색', col2Label: '둘째 줄(굵은) 색',
    previewBg: '#f8fafc',
    previewHtml: '<div style="font-family:Noto Sans KR,sans-serif; font-size:12px; line-height:1.12; text-align:center;"><span style="font-weight:300; color:#0284c7;">보장분석</span><br><strong style="font-weight:900; font-size:16px; color:#0f172a;">제안서</strong></div>'
  },
  {
    id: 'A-3', code: 'A-3', name: '영문 필기체 포인트', colorCount: 2,
    col1Label: '영문 필기체 색', col2Label: '한글 제목 색',
    previewBg: '#f8fafc',
    previewHtml: '<div style="text-align:center; line-height:0.88;"><div style="font-size:10.5px; font-weight:900; color:#0f172a;">보장분석</div><div style="font-family:Great Vibes,cursive; font-size:21px; color:#0284c7; margin:1px 0;">Premium</div><div style="font-size:10.5px; font-weight:900; color:#0f172a;">제안서</div></div>'
  },
  {
    id: 'A-4', code: 'A-4', name: '감성 한글 손글씨', colorCount: 1,
    col1Label: '', col2Label: '손글씨 글자색',
    previewBg: '#f8fafc',
    previewHtml: '<div style="font-family:Nanum Pen Script,cursive; font-size:22px; line-height:1.02; color:#0f172a; text-align:center;">보장분석<br>제안서</div>'
  },
  {
    id: 'A-5', code: 'A-5', name: '단어별 2색 강조', colorCount: 2,
    col1Label: '첫째 줄 색상', col2Label: '둘째 줄 색상',
    previewBg: '#f8fafc',
    previewHtml: '<div style="font-family:Black Han Sans,sans-serif; font-size:16px; line-height:1.06; text-align:center;"><span style="color:#0284c7;">보장분석</span><br><span style="color:#0f172a;">제안서</span></div>'
  },
  {
    id: 'A-6', code: 'A-6', name: '글로우 & 그라데이션', colorCount: 2,
    col1Label: '하단 빛/강조색', col2Label: '상단 기본색',
    previewBg: '#f8fafc',
    previewHtml: '<div style="font-family:Black Han Sans,sans-serif; font-size:16px; line-height:1.06; text-align:center; background:linear-gradient(180deg,#0f172a 20%,#0284c7 100%); -webkit-background-clip:text; -webkit-text-fill-color:transparent; filter:drop-shadow(0 0 6px rgba(2,132,199,0.55));">보장분석<br>제안서</div>'
  }
];

const INFOBOX_BOX_PRESETS = [
  { id: 'B-1', code: 'B-1', name: '하단 3단 화이트 통합', previewBg: '#0f172a', previewHtml: '<div style="width:94%; background:#ffffff; border-radius:5px; padding:5px 4px; display:grid; grid-template-columns:1fr 1fr 1fr; text-align:center; font-size:8px; font-weight:800; color:#0f172a;"><span style="border-right:1px solid #cbd5e1;">경력</span><span style="border-right:1px solid #cbd5e1;">판정</span><span>노하우</span></div>' },
  { id: 'B-2', code: 'B-2', name: '3단 컬러 알약 뱃지', previewBg: '#f0f9ff', previewHtml: '<div style="width:94%; background:#ffffff; border:1px solid #e2e8f0; border-radius:6px; padding:4px; display:grid; grid-template-columns:1fr 1fr 1fr; gap:3px; text-align:center;"><span style="background:#0284c7;color:#fff;font-size:7px;border-radius:9px;padding:1px;">01</span><span style="background:#0284c7;color:#fff;font-size:7px;border-radius:9px;padding:1px;">02</span><span style="background:#0284c7;color:#fff;font-size:7px;border-radius:9px;padding:1px;">03</span></div>' },
  { id: 'B-3', code: 'B-3', name: '3단 다크 테두리 박스', previewBg: '#0f172a', previewHtml: '<div style="width:94%; display:grid; grid-template-columns:1fr 1fr 1fr; gap:4px;"><div style="border:1px solid #38bdf8;border-radius:4px;padding:5px 2px;font-size:7px;color:#fff;text-align:center;background:#1e293b;">1:1설계</div><div style="border:1px solid #38bdf8;border-radius:4px;padding:5px 2px;font-size:7px;color:#fff;text-align:center;background:#1e293b;">가족력</div><div style="border:1px solid #38bdf8;border-radius:4px;padding:5px 2px;font-size:7px;color:#fff;text-align:center;background:#1e293b;">생애별</div></div>' },
  { id: 'B-4', code: 'B-4', name: '4단 가로 아이콘 칩', previewBg: '#f0f9ff', previewHtml: '<div style="width:96%; display:grid; grid-template-columns:repeat(4,1fr); gap:3px;"><div style="background:#fff;border:1px solid #e2e8f0;border-radius:3px;padding:4px 2px;font-size:7px;text-align:center;color:#0284c7;font-weight:800;">● 암</div><div style="background:#fff;border:1px solid #e2e8f0;border-radius:3px;padding:4px 2px;font-size:7px;text-align:center;color:#0284c7;font-weight:800;">● 뇌</div><div style="background:#fff;border:1px solid #e2e8f0;border-radius:3px;padding:4px 2px;font-size:7px;text-align:center;color:#0284c7;font-weight:800;">● 심</div><div style="background:#fff;border:1px solid #e2e8f0;border-radius:3px;padding:4px 2px;font-size:7px;text-align:center;color:#0284c7;font-weight:800;">● 실손</div></div>' },
  { id: 'B-5', code: 'B-5', name: '2×2 체크 아이콘 카드', previewBg: '#f8fafc', previewHtml: '<div style="width:74%; display:grid; grid-template-columns:1fr 1fr; gap:4px;"><div style="background:#fff;border:1px solid #cbd5e1;border-radius:4px;padding:3px;text-align:center;font-size:7px;color:#0f172a;font-weight:800;"><span style="color:#0284c7;">✔</span> 항목1</div><div style="background:#fff;border:1px solid #cbd5e1;border-radius:4px;padding:3px;text-align:center;font-size:7px;color:#0f172a;font-weight:800;"><span style="color:#0284c7;">✔</span> 항목2</div><div style="background:#fff;border:1px solid #cbd5e1;border-radius:4px;padding:3px;text-align:center;font-size:7px;color:#0f172a;font-weight:800;"><span style="color:#0284c7;">✔</span> 항목3</div><div style="background:#fff;border:1px solid #cbd5e1;border-radius:4px;padding:3px;text-align:center;font-size:7px;color:#0f172a;font-weight:800;"><span style="color:#0284c7;">✔</span> 항목4</div></div>' },
  { id: 'B-6', code: 'B-6', name: '좌우 4대 고민 아이콘 카드', previewBg: '#ffffff', previewHtml: '<div style="width:94%; display:grid; grid-template-columns:1fr 22px 1fr; gap:3px; align-items:center;"><div style="display:flex;flex-direction:column;gap:3px;"><div style="border:1px solid #bae6fd;border-radius:4px;padding:2px;font-size:6.5px;text-align:center;background:#f8fafc;color:#0f172a;">고민1</div><div style="border:1px solid #bae6fd;border-radius:4px;padding:2px;font-size:6.5px;text-align:center;background:#f8fafc;color:#0f172a;">고민2</div></div><div style="height:30px;background:#e2e8f0;border-radius:4px;font-size:6px;display:flex;align-items:center;justify-content:center;color:#64748b;">인물</div><div style="display:flex;flex-direction:column;gap:3px;"><div style="border:1px solid #bae6fd;border-radius:4px;padding:2px;font-size:6.5px;text-align:center;background:#f8fafc;color:#0f172a;">고민3</div><div style="border:1px solid #bae6fd;border-radius:4px;padding:2px;font-size:6.5px;text-align:center;background:#f8fafc;color:#0f172a;">고민4</div></div></div>' },
  { id: 'B-7', code: 'B-7', name: '상·하 분할 말풍선 카드', previewBg: '#f0f9ff', previewHtml: '<div style="width:86%;"><div style="background:#fff;border:1px solid #bae6fd;border-radius:6px;padding:3px 6px;font-size:7.5px;font-weight:900;color:#0284c7;">지금 보험료 맞을까요?</div><div style="background:#0284c7;border-radius:6px;padding:4px 6px;font-size:7.5px;font-weight:800;color:#ffffff;margin-top:3px;">전문가 무료 진단!</div></div>' },
  { id: 'B-8', code: 'B-8', name: '상·하 실선 수치 강조', previewBg: '#f8fafc', previewHtml: '<div style="width:90%; display:flex; justify-content:space-around; align-items:center;"><div style="border-top:1.5px solid #475569;border-bottom:1.5px solid #475569;padding:3px 5px;font-size:8px;font-weight:900;color:#0284c7;">28만원</div><span style="font-size:9px;color:#64748b;">→</span><div style="border-top:1.5px solid #475569;border-bottom:1.5px solid #475569;padding:3px 5px;font-size:8px;font-weight:900;color:#0f172a;">8만원↓</div></div>' },
  { id: 'B-9', code: 'B-9', name: '계단식 3단 세로선 핀', previewBg: '#0284c7', previewHtml: '<div style="width:90%; display:flex; align-items:flex-end; justify-content:space-around; height:38px;"><div style="border-left:1.5px solid #fff;padding-left:3px;font-size:7px;color:#fff;">경력</div><div style="border-left:1.5px solid #fff;padding-left:3px;font-size:7px;color:#fff;margin-bottom:7px;">판정</div><div style="border-left:1.5px solid #fff;padding-left:3px;font-size:7px;color:#fff;margin-bottom:14px;">노하우</div></div>' },
  { id: 'B-10', code: 'B-10', name: '대괄호 [ ] 슬로건 프레임', previewBg: '#0f172a', previewHtml: '<div style="width:88%; display:flex; align-items:center; justify-content:space-between;"><div style="width:6px;height:26px;border:1.5px solid #38bdf8;border-right:none;"></div><span style="font-size:8.5px;font-weight:800;color:#fff;">제대로 알고 준비</span><div style="width:6px;height:26px;border:1.5px solid #38bdf8;border-left:none;"></div></div>' }
];

const CHECKLIST_STYLE_PRESETS = [
  { id: 'C-0', code: '기본', name: '위라클 블루 체크', previewBg: '#f8fafc', previewHtml: '<div style="font-size:9px;font-weight:800;color:#0f172a;text-align:left;line-height:1.5;"><span style="background:#0284c7;color:#fff;padding:0 3px;border-radius:3px;font-size:8px;">✓</span> 손해사정 경력<br><span style="background:#0284c7;color:#fff;padding:0 3px;border-radius:3px;font-size:8px;">✓</span> 진단비 수령 노하우</div>' },
  { id: 'C-1', code: 'C-1', name: '사각 체크박스 (☑)', previewBg: '#f0f9ff', previewHtml: '<div style="font-size:9px;font-weight:800;color:#0f172a;text-align:left;line-height:1.5;"><span style="color:#0284c7;">☑</span> 3대 진단비 분석<br><span style="color:#0284c7;">☑</span> 실손·수술비 점검</div>' },
  { id: 'C-2', code: 'C-2', name: '넘버링 리스트 (01~04)', previewBg: '#f8fafc', previewHtml: '<div style="font-size:9px;font-weight:800;color:#0f172a;text-align:left;line-height:1.5;"><span style="color:#0284c7;">01</span> 전체 계약 분석<br><span style="color:#0284c7;">02</span> 3대 진단비 점검</div>' },
  { id: 'C-3', code: 'C-3', name: '원형 체크 + 점선 구분', previewBg: '#f0f9ff', previewHtml: '<div style="font-size:8.5px;font-weight:800;color:#0f172a;text-align:left;width:88%;"><div style="border-bottom:1px dotted #94a3b8;padding-bottom:2px;"><span style="color:#0284c7;">✔</span> 생·손보 통합 진단</div><div style="padding-top:2px;"><span style="color:#0284c7;">✔</span> 평생 보상 케어</div></div>' }
];

const PROFILE_BAR_PRESETS = [
  { id: 'D-0', code: '기본', name: '위라클 기본 네임표', previewBg: '#0f172a', previewHtml: '<div style="width:94%;display:flex;justify-content:space-between;align-items:center;font-size:8px;color:#fff;"><span style="color:#38bdf8;font-weight:800;">위라클 · 팀장</span><span>010-1234-5678</span></div>' },
  { id: 'D-1', code: 'D-1', name: '화이트 카드 + 알약 캡슐', previewBg: '#f0f9ff', previewHtml: '<div style="width:92%;background:#fff;border:1px solid #cbd5e1;border-radius:6px;padding:4px 6px;text-align:center;"><div style="font-size:7.5px;font-weight:900;color:#0f172a;">언제든 문의 주세요</div><div style="border:1px solid #0284c7;border-radius:9px;font-size:7px;color:#0284c7;font-weight:800;margin-top:2px;">📞 010-1234-5678</div></div>' },
  { id: 'D-2', code: 'D-2', name: '다크 2단 아이콘 푸터', previewBg: '#0f172a', previewHtml: '<div style="width:94%;display:flex;justify-content:space-around;font-size:7.5px;color:#fff;font-weight:800;"><span><b style="color:#38bdf8;">📞</b> 010-1234</span><span><b style="color:#38bdf8;">✉</b> 이메일</span></div>' },
  { id: 'D-3', code: 'D-3', name: '로고 + 상담문의 일체형', previewBg: '#0f172a', previewHtml: '<div style="width:94%;display:flex;justify-content:space-between;align-items:center;font-size:7.5px;color:#fff;font-weight:800;"><span><b style="color:#38bdf8;">🛡</b> 위라클</span><span>1:1 문의 | 010-1234</span></div>' },
  { id: 'D-4', code: 'D-4', name: '포인트 문의뱃지 + 큰번호', previewBg: '#0f172a', previewHtml: '<div style="width:94%;border-top:1.5px solid #38bdf8;padding-top:4px;display:flex;justify-content:space-between;align-items:center;"><span style="background:#0284c7;color:#ffffff;font-size:7px;font-weight:900;padding:1px 4px;border-radius:3px;">문의</span><span style="font-size:9px;font-weight:900;color:#fff;">010-1234-5678</span></div>' },
  { id: 'D-5', code: 'D-5', name: '컬러 라벨 3줄 정보블록', previewBg: '#0f172a', previewHtml: '<div style="width:88%;display:flex;flex-direction:column;gap:2px;font-size:7px;color:#fff;"><div style="display:flex;gap:4px;"><span style="background:#0284c7;padding:0 4px;border-radius:2px;">담당</span><span>김위라클</span></div><div style="display:flex;gap:4px;"><span style="background:#0284c7;padding:0 4px;border-radius:2px;">전화</span><span style="color:#38bdf8;font-weight:800;">010-1234</span></div></div>' },
  { id: 'D-6', code: 'D-6', name: '카드형 프로필 + 태그뱃지', previewBg: '#0284c7', previewHtml: '<div style="width:88%;color:#fff;text-align:left;"><div style="font-size:8.5px;font-weight:900;">010-1234-5678</div><div style="display:flex;gap:3px;margin-top:2px;"><span style="background:#fff;color:#0284c7;font-size:6.5px;font-weight:900;padding:1px 4px;border-radius:3px;">무료상담</span><span style="background:#fff;color:#0284c7;font-size:6.5px;font-weight:900;padding:1px 4px;border-radius:3px;">친절상담</span></div></div>' },
  { id: 'D-7', code: 'D-7', name: '하단 법적 고지 안내바', previewBg: '#0f172a', previewHtml: '<div style="width:94%;font-size:7px;color:#cbd5e1;text-align:left;line-height:1.3;"><b style="color:#38bdf8;">위라클</b> | ※ 본 보고서는 증권 기준 참고자료입니다.</div>' }
];


// =========================================================================
// [완성형 표지 템플릿 50종 — assets/tpl_bg 폴더 기준 자동 동기화]
// =========================================================================
const COMPLETE_TEMPLATE_CATEGORIES = [
  {
    "id": "all",
    "label": "전체 (50)"
  },
  {
    "id": "general",
    "label": "보장성·일반 (10)"
  },
  {
    "id": "corp",
    "label": "기업·CEO (8)"
  },
  {
    "id": "fire",
    "label": "화재·자산 (7)"
  },
  {
    "id": "pet",
    "label": "펫보험 (7)"
  },
  {
    "id": "baby",
    "label": "태아·어린이 (8)"
  },
  {
    "id": "poster",
    "label": "전문가 포스터 (10)"
  }
];
const COMPLETE_COVER_TEMPLATES = [
  {
    "id": "tpl_general_a",
    "code": "템플릿 01",
    "category": "general",
    "catLabel": "보장성·일반",
    "name": "인생의 모든 계절 (스카이 가족)",
    "desc": "따뜻한 스카이 배경 + 가족 산책 일러스트 + 원형 프로필",
    "layoutType": "book_cover",
    "darkLowerBand": false,
    "hasArtImg": true,
    "state": {
      "themeStyle": "tpl_general_a",
      "bgColor": "#dff1fb",
      "elementColor": "#1e3a5f",
      "accentColor": "#38bdf8",
      "headline": "인생의 모든 계절을 함께하는\n든든한 약속",
      "headlineSize": 34,
      "headlineColor": "#112238",
      "headlineMode": "font",
      "headlineFont": "pretendard",
      "showHeadline": true,
      "clientSub": "위라클랩(Weracle Lab) 파트너",
      "clientName": "보장분석 & 가입제안서",
      "clientSize": 15,
      "clientColor": "#1e3a5f",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "당신의 소중한 일상을 지키는 약속",
      "sloganBody": "당신의 소중한 일상에 가장 필요한\n안심을 설계해 드립니다.",
      "sloganSize": 13,
      "showSummaryBox": false,
      "showPhoto": true,
      "photoShape": "circle",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-0",
      "profileBgColor": "#1e3a5f",
      "profileAccentColor": "#7dd3fc",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_general_b",
    "code": "템플릿 02",
    "category": "general",
    "catLabel": "보장성·일반",
    "name": "인생의 모든 계절 (숲속 원형)",
    "desc": "아이보리·네이비 밴드 + 원형 숲속 가족 + 원형 프로필",
    "layoutType": "book_cover",
    "darkLowerBand": false,
    "hasArtImg": true,
    "state": {
      "themeStyle": "tpl_general_b",
      "bgColor": "#f3f1ea",
      "elementColor": "#19355c",
      "accentColor": "#94a3b8",
      "headline": "인생의 모든 계절을 함께하는\n든든한 약속",
      "headlineSize": 34,
      "headlineColor": "#132640",
      "headlineMode": "font",
      "headlineFont": "pretendard",
      "showHeadline": true,
      "clientSub": "위라클랩(Weracle Lab) 파트너",
      "clientName": "보장분석 & 가입제안서",
      "clientSize": 15,
      "clientColor": "#19355c",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "평생 든든한 보장 파트너",
      "sloganBody": "당신의 소중한 일상에\n가장 필요한 안심을 설계합니다.",
      "sloganSize": 13,
      "showSummaryBox": false,
      "showPhoto": true,
      "photoShape": "circle",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-0",
      "profileBgColor": "#19355c",
      "profileAccentColor": "#cbd5e1",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_general_c",
    "code": "템플릿 03",
    "category": "general",
    "catLabel": "보장성·일반",
    "name": "골든 우산 아래 가족 (네이비)",
    "desc": "딥네이비 + 비 오는 날 황금 우산 가족 + 원형 프로필",
    "layoutType": "book_cover",
    "darkLowerBand": true,
    "hasArtImg": true,
    "state": {
      "themeStyle": "tpl_general_c",
      "bgColor": "#1c3352",
      "elementColor": "#e0a943",
      "accentColor": "#f5d07a",
      "headline": "예기치 못한 비바람에도\n든든한 우산이 됩니다",
      "headlineSize": 34,
      "headlineColor": "#ffffff",
      "headlineMode": "font",
      "headlineFont": "pretendard",
      "showHeadline": true,
      "clientSub": "위라클랩(Weracle Lab) 보장설계",
      "clientName": "가족 맞춤형 보장분석서",
      "clientSize": 15,
      "clientColor": "#f5d07a",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "어떤 날에도 흔들리지 않는 안심",
      "sloganBody": "가족의 내일을 지키는 가장 따뜻한 우산,\n꼼꼼한 보장으로 함께합니다.",
      "sloganSize": 13,
      "showSummaryBox": false,
      "showPhoto": true,
      "photoShape": "circle",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-0",
      "profileBgColor": "#0e1b2d",
      "profileAccentColor": "#f5d07a",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_general_d",
    "code": "템플릿 04",
    "category": "general",
    "catLabel": "보장성·일반",
    "name": "사계절 생명의 나무 (세이지)",
    "desc": "아이보리·세이지그린 + 원형 4계절 트리 + 원형 프로필",
    "layoutType": "book_cover",
    "darkLowerBand": true,
    "hasArtImg": true,
    "state": {
      "themeStyle": "tpl_general_d",
      "bgColor": "#f6f3ea",
      "elementColor": "#4c6b53",
      "accentColor": "#d97706",
      "headline": "봄·여름·가을·겨울\n평생 함께 자라는 보장",
      "headlineSize": 34,
      "headlineColor": "#1e3524",
      "headlineMode": "font",
      "headlineFont": "pretendard",
      "showHeadline": true,
      "clientSub": "위라클랩(Weracle Lab) 생애설계",
      "clientName": "생애주기 보장분석 리포트",
      "clientSize": 15,
      "clientColor": "#4c6b53",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "생애 전 주기를 지키는 든든한 뿌리",
      "sloganBody": "시간이 흘러도 변치 않는 가치로\n고객님의 평생 건강을 설계합니다.",
      "sloganSize": 13,
      "showSummaryBox": false,
      "showPhoto": true,
      "photoShape": "circle",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-0",
      "profileBgColor": "#3b5441",
      "profileAccentColor": "#fde68a",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_general_e",
    "code": "템플릿 05",
    "category": "general",
    "catLabel": "보장성·일반",
    "name": "노을빛 호숫가 산책 (라벤더)",
    "desc": "파스텔 라벤더 노을 + 호숫가 부부 산책 + 원형 프로필",
    "layoutType": "book_cover",
    "darkLowerBand": true,
    "hasArtImg": true,
    "state": {
      "themeStyle": "tpl_general_e",
      "bgColor": "#efe8f5",
      "elementColor": "#5b4b6b",
      "accentColor": "#e8a87c",
      "headline": "오늘보다 더 평온한\n내일을 함께 걷습니다",
      "headlineSize": 34,
      "headlineColor": "#2d2138",
      "headlineMode": "font",
      "headlineFont": "pretendard",
      "showHeadline": true,
      "clientSub": "위라클랩(Weracle Lab) 라이프케어",
      "clientName": "맞춤 보장분석 제안서",
      "clientSize": 15,
      "clientColor": "#5b4b6b",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "여유로운 노후와 건강한 일상",
      "sloganBody": "소중한 두 분의 평온한 걸음이\n오래도록 이어지도록 설계합니다.",
      "sloganSize": 13,
      "showSummaryBox": false,
      "showPhoto": true,
      "photoShape": "circle",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-0",
      "profileBgColor": "#4a3c58",
      "profileAccentColor": "#fcd5b5",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_general_g",
    "code": "템플릿 06",
    "category": "general",
    "catLabel": "보장성·일반",
    "name": "따뜻한 햇살 거실 가족 (오트밀)",
    "desc": "포근한 오트밀·테라코타 + 창가 햇살 가족 일러스트",
    "layoutType": "book_cover",
    "darkLowerBand": false,
    "hasArtImg": true,
    "state": {
      "themeStyle": "tpl_general_g",
      "bgColor": "#f5efe4",
      "elementColor": "#8c5a3c",
      "accentColor": "#d97706",
      "headline": "우리 집의 따뜻한 웃음,\n오래도록 지켜드립니다",
      "headlineSize": 34,
      "headlineColor": "#2c1e16",
      "headlineMode": "font",
      "headlineFont": "pretendard",
      "showHeadline": true,
      "clientSub": "위라클랩(Weracle Lab) 패밀리",
      "clientName": "우리 가족 통합 보장분석서",
      "clientSize": 15,
      "clientColor": "#8c5a3c",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "가족의 행복을 지키는 첫걸음",
      "sloganBody": "평범하지만 가장 소중한 가족의 일상을\n흔들림 없이 지켜드리겠습니다.",
      "sloganSize": 13,
      "showSummaryBox": false,
      "showPhoto": true,
      "photoShape": "circle",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-0",
      "profileBgColor": "#5e3c28",
      "profileAccentColor": "#fde68a",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_general_i",
    "code": "템플릿 07",
    "category": "general",
    "catLabel": "보장성·일반",
    "name": "상쾌한 아침 공원 러닝 (민트)",
    "desc": "산뜻한 스카이민트 + 건강한 부부 조깅 일러스트",
    "layoutType": "book_cover",
    "darkLowerBand": false,
    "hasArtImg": true,
    "state": {
      "themeStyle": "tpl_general_i",
      "bgColor": "#e2f4f0",
      "elementColor": "#1f6e5c",
      "accentColor": "#38bdf8",
      "headline": "활기찬 오늘의 건강,\n든든한 내일의 준비",
      "headlineSize": 34,
      "headlineColor": "#123d33",
      "headlineMode": "font",
      "headlineFont": "pretendard",
      "showHeadline": true,
      "clientSub": "위라클랩(Weracle Lab) 웰니스",
      "clientName": "건강·실손 보장분석 리포트",
      "clientSize": 15,
      "clientColor": "#1f6e5c",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "건강할 때 미리 준비하는 현명함",
      "sloganBody": "불필요한 보험료는 줄이고 핵심 보장은 높여\n활기찬 일상을 응원합니다.",
      "sloganSize": 13,
      "showSummaryBox": false,
      "showPhoto": true,
      "photoShape": "circle",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-0",
      "profileBgColor": "#195446",
      "profileAccentColor": "#a7f3d0",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_general_j",
    "code": "템플릿 08",
    "category": "general",
    "catLabel": "보장성·일반",
    "name": "샴페인 골드 보태니컬 VIP",
    "desc": "럭셔리 샴페인 아이보리 + 골드 월계수 아치 라인",
    "layoutType": "book_cover",
    "darkLowerBand": false,
    "hasArtImg": true,
    "state": {
      "themeStyle": "tpl_general_j",
      "bgColor": "#f7f2e8",
      "elementColor": "#8f7245",
      "accentColor": "#c9a66b",
      "headline": "품격 있는 미래를 위한\nVIP 맞춤 보장 플랜",
      "headlineSize": 34,
      "headlineColor": "#2e2518",
      "headlineMode": "font",
      "headlineFont": "myeongjo",
      "showHeadline": true,
      "clientSub": "위라클랩(Weracle Lab) VIP 프라이빗",
      "clientName": "VIP 노후·보장 종합 제안서",
      "clientSize": 15,
      "clientColor": "#8f7245",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "VIP 고객님을 위한 품격 설계",
      "sloganBody": "섬세한 분석과 프리미엄 관리로\n가치 있는 내일을 약속드립니다.",
      "sloganSize": 13,
      "showSummaryBox": false,
      "showPhoto": true,
      "photoShape": "circle",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-0",
      "profileBgColor": "#4d3e28",
      "profileAccentColor": "#e5c98e",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_general_k",
    "code": "템플릿 09",
    "category": "general",
    "catLabel": "보장성·일반",
    "name": "스위스 모던 그리드 리포트",
    "desc": "화이트·네이비 건축 그리드 + 정밀 분석 체크리스트 + 원형 프로필",
    "layoutType": "book_cover",
    "darkLowerBand": true,
    "hasArtImg": false,
    "state": {
      "themeStyle": "tpl_general_k",
      "bgColor": "#ffffff",
      "elementColor": "#1e3a5f",
      "accentColor": "#0284c7",
      "headline": "데이터로 증명하는\n맞춤 보장분석 리포트",
      "headlineSize": 36,
      "headlineColor": "#0f172a",
      "headlineMode": "effect",
      "headlineEffect": "A-2",
      "headlineSecondColor": "#0284c7",
      "showHeadline": true,
      "clientSub": "WERACLE REPORT · 01",
      "clientName": "보장분석 & 가입제안서",
      "clientSize": 15,
      "clientColor": "#1e3a5f",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "투명하고 객관적인 보장 진단",
      "sloganBody": "전체 계약의 장단점을 한눈에 정리해\n가장 합리적인 대안을 제시합니다.",
      "sloganSize": 13,
      "showSummaryBox": true,
      "infoBoxMode": "checklist",
      "checklistStyle": "C-2",
      "summaryItems": "가입 증권 전체 정밀 스캔\n3대 진단비·수술비 적정성 진단\n중복 특약 정리 및 보험료 절감",
      "summarySize": 14,
      "summaryCheckColor": "#0284c7",
      "infoBoxTextColor": "#1e293b",
      "showPhoto": true,
      "photoShape": "circle",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-3",
      "profileBgColor": "#0f172a",
      "profileAccentColor": "#38bdf8",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_general_l",
    "code": "템플릿 10",
    "category": "general",
    "catLabel": "보장성·일반",
    "name": "오로라 파스텔 글래스 VIP",
    "desc": "몽환적 스카이·라벤더 오로라 + 프로스트 글래스 카드 + 필기체",
    "layoutType": "book_cover",
    "darkLowerBand": false,
    "hasArtImg": false,
    "state": {
      "themeStyle": "tpl_general_l",
      "bgColor": "#eef4ff",
      "elementColor": "#4f46e5",
      "accentColor": "#38bdf8",
      "headline": "평생의 안심\n보장분석 제안서",
      "headlineSize": 36,
      "headlineColor": "#1e1b4b",
      "headlineMode": "effect",
      "headlineEffect": "A-3",
      "headlineScriptText": "Signature",
      "headlineSecondColor": "#4f46e5",
      "showHeadline": true,
      "clientSub": "위라클랩(Weracle Lab) 프라이빗",
      "clientName": "VIP 맞춤 보장분석서",
      "clientSize": 15,
      "clientColor": "#4338ca",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "당신의 빛나는 내일을 위한 플랜",
      "sloganBody": "삶의 모든 순간이 더 여유롭고 안전하도록\n프리미엄 보장 설계를 약속합니다.",
      "sloganSize": 13,
      "showSummaryBox": true,
      "infoBoxMode": "checklist",
      "checklistStyle": "C-3",
      "summaryItems": "고객님 생애주기별 맞춤 보장 정밀 진단\n3대 질병 · 수술 · 입원 핵심 담보 최적화\n전담 컨설턴트의 평생 1:1 보상 청구 케어",
      "summarySize": 13.5,
      "summaryCheckColor": "#4f46e5",
      "infoBoxTextColor": "#1e1b4b",
      "showPhoto": true,
      "photoShape": "circle",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-0",
      "profileBgColor": "#312e81",
      "profileAccentColor": "#a5b4fc",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_corp_a",
    "code": "템플릿 11",
    "category": "corp",
    "catLabel": "기업·CEO",
    "name": "기업보험 제안서 (골드 사선)",
    "desc": "딥네이비 빌딩·임원 악수 + 골드 사선 띠 + 사각 프로필",
    "layoutType": "book_cover",
    "darkLowerBand": true,
    "hasArtImg": true,
    "state": {
      "themeStyle": "tpl_corp_a",
      "bgColor": "#18293f",
      "elementColor": "#c4a46b",
      "accentColor": "#e5c98e",
      "headline": "기업의 안정적인 도약과\n내일을 위한 파트너십",
      "headlineSize": 34,
      "headlineColor": "#e5c98e",
      "headlineMode": "font",
      "headlineFont": "pretendard",
      "showHeadline": true,
      "clientSub": "위라클랩(Weracle Lab) 기업컨설팅",
      "clientName": "기업보험 제안서",
      "clientSize": 15,
      "clientColor": "#ffffff",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "CEO 리스크 매니지먼트",
      "sloganBody": "최고의 파트너십으로 기업의\n리스크를 지혜롭게 경영합니다.",
      "sloganSize": 13,
      "showSummaryBox": false,
      "showPhoto": true,
      "photoShape": "square",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-5",
      "profileBgColor": "#111d2e",
      "profileAccentColor": "#c4a46b",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_corp_b",
    "code": "템플릿 12",
    "category": "corp",
    "catLabel": "기업·CEO",
    "name": "기업보험 제안서 (골드 상승 화살표)",
    "desc": "딥네이비 빌딩 & 메탈릭 골드 화살표 + 사각 프로필",
    "layoutType": "book_cover",
    "darkLowerBand": true,
    "hasArtImg": true,
    "state": {
      "themeStyle": "tpl_corp_b",
      "bgColor": "#142645",
      "elementColor": "#d4b270",
      "accentColor": "#f3d89b",
      "headline": "기업의 안정적인 도약과\n내일을 위한 파트너십",
      "headlineSize": 34,
      "headlineColor": "#ffffff",
      "headlineMode": "font",
      "headlineFont": "pretendard",
      "showHeadline": true,
      "clientSub": "위라클랩(Weracle Lab) 기업파트너",
      "clientName": "기업보험 제안서",
      "clientSize": 15,
      "clientColor": "#f3d89b",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "지속 가능한 기업 성장",
      "sloganBody": "최고의 파트너십으로 기업의\n리스크를 지혜롭게 경영합니다.",
      "sloganSize": 13,
      "showSummaryBox": false,
      "showPhoto": true,
      "photoShape": "square",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-5",
      "profileBgColor": "#0e1b33",
      "profileAccentColor": "#d4b270",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_corp_e",
    "code": "템플릿 13",
    "category": "corp",
    "catLabel": "기업·CEO",
    "name": "아이보리·네이비 모던 빌딩",
    "desc": "클린 아이보리 + 네이비·골드 사옥 라인아트 + 사각 프로필",
    "layoutType": "book_cover",
    "darkLowerBand": true,
    "hasArtImg": true,
    "state": {
      "themeStyle": "tpl_corp_e",
      "bgColor": "#f5f4f0",
      "elementColor": "#162a45",
      "accentColor": "#c4a46b",
      "headline": "신뢰를 바탕으로 세우는\n견고한 법인 리스크 플랜",
      "headlineSize": 34,
      "headlineColor": "#162a45",
      "headlineMode": "font",
      "headlineFont": "pretendard",
      "showHeadline": true,
      "clientSub": "위라클랩(Weracle Lab) 법인자문",
      "clientName": "단체·법인보험 맞춤 제안서",
      "clientSize": 15,
      "clientColor": "#162a45",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "임직원과 기업 모두의 안심",
      "sloganBody": "투명하고 합리적인 법인 보장 설계로\n기업 가치를 한 단계 높여드립니다.",
      "sloganSize": 13,
      "showSummaryBox": false,
      "showPhoto": true,
      "photoShape": "square",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-5",
      "profileBgColor": "#0e1c30",
      "profileAccentColor": "#c4a46b",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_corp_i",
    "code": "템플릿 14",
    "category": "corp",
    "catLabel": "기업·CEO",
    "name": "이그제큐티브 화이트·골드 보더",
    "desc": "품격 있는 아이보리 + 네이비·골드 더블 프레임 + 사각 프로필",
    "layoutType": "book_cover",
    "darkLowerBand": true,
    "hasArtImg": false,
    "state": {
      "themeStyle": "tpl_corp_i",
      "bgColor": "#faf8f3",
      "elementColor": "#162a45",
      "accentColor": "#c4a46b",
      "headline": "최고 경영자를 위한\n법인 리스크 마스터플랜",
      "headlineSize": 35,
      "headlineColor": "#162a45",
      "headlineMode": "font",
      "headlineFont": "myeongjo",
      "showHeadline": true,
      "clientSub": "WERACLE CORPORATE ADVISORY",
      "clientName": "기업보험 종합 제안서",
      "clientSize": 15,
      "clientColor": "#8c6d3b",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "법인 자산 보호 · 절세 · 승계 전략",
      "sloganBody": "기업의 성장 단계와 재무 구조에 맞춘\n정교한 법인 솔루션을 제안드립니다.",
      "sloganSize": 13,
      "showSummaryBox": true,
      "infoBoxMode": "checklist",
      "checklistStyle": "C-3",
      "summaryItems": "CEO 유고 리스크 및 경영인 퇴직플랜\n법인 단체상해 · 임직원 복리후생 설계\n가업승계 재원 및 세무 리스크 대비",
      "summarySize": 13.5,
      "summaryCheckColor": "#c4a46b",
      "infoBoxTextColor": "#1e293b",
      "showPhoto": true,
      "photoShape": "square",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-5",
      "profileBgColor": "#102036",
      "profileAccentColor": "#c4a46b",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_corp_j",
    "code": "템플릿 15",
    "category": "corp",
    "catLabel": "기업·CEO",
    "name": "딥네이비 핀스트라이프 CEO",
    "desc": "클래식 맞춤 정장 핀스트라이프 + 샴페인 골드 명조 타이틀",
    "layoutType": "book_cover",
    "darkLowerBand": true,
    "hasArtImg": false,
    "state": {
      "themeStyle": "tpl_corp_j",
      "bgColor": "#102038",
      "elementColor": "#1d3557",
      "accentColor": "#dfc184",
      "headline": "기업의 백년 미래,\nCEO 전담 컨설팅",
      "headlineSize": 35,
      "headlineColor": "#f7ebd2",
      "headlineMode": "font",
      "headlineFont": "myeongjo",
      "showHeadline": true,
      "clientSub": "EXECUTIVE BRIEFING · 2026",
      "clientName": "경영인·법인 제안서",
      "clientSize": 15,
      "clientColor": "#dfc184",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "품격 있는 1:1 기업 전담 자문",
      "sloganBody": "단순한 상품 안내를 넘어 기업의 지속 가능한\n재무 안전망을 구축합니다.",
      "sloganSize": 13,
      "showSummaryBox": true,
      "infoBoxMode": "box",
      "infoBoxStyle": "B-8",
      "infoBoxItems": "법인 리스크 대비 | CEO 플랜\n임직원 복지 강화 | 단체보장",
      "infoBoxBgColor": "rgba(255,255,255,0.06)",
      "infoBoxAccentColor": "#dfc184",
      "infoBoxTextColor": "#ffffff",
      "summarySize": 14,
      "showPhoto": true,
      "photoShape": "square",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-5",
      "profileBgColor": "#091322",
      "profileAccentColor": "#dfc184",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_corp_k",
    "code": "템플릿 16",
    "category": "corp",
    "catLabel": "기업·CEO",
    "name": "모던 핀테크 코발트 매트릭스",
    "desc": "화이트 도트 매트릭스 + 코발트 사선 리본 + 2×2 핵심 전략",
    "layoutType": "book_cover",
    "darkLowerBand": false,
    "hasArtImg": false,
    "state": {
      "themeStyle": "tpl_corp_k",
      "bgColor": "#f8fafc",
      "elementColor": "#1d4ed8",
      "accentColor": "#38bdf8",
      "headline": "스마트 기업 경영의 시작,\n맞춤형 법인 보장 설계",
      "headlineSize": 35,
      "headlineColor": "#0f172a",
      "headlineMode": "effect",
      "headlineEffect": "A-5",
      "headlineSecondColor": "#1d4ed8",
      "showHeadline": true,
      "clientSub": "CORPORATE SOLUTION REPORT",
      "clientName": "법인 컨설팅 제안서",
      "clientSize": 15,
      "clientColor": "#1d4ed8",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "성장하는 기업을 위한 스마트 플랜",
      "sloganBody": "변화하는 경영 환경 속에서도 흔들리지 않는\n최적의 기업 보험 포트폴리오를 설계합니다.",
      "sloganSize": 13,
      "showSummaryBox": true,
      "infoBoxMode": "box",
      "infoBoxStyle": "B-5",
      "infoBoxItems": "경영인 정기 | 유고 대비\n법인 퇴직금 | 재원 마련\n단체 상해 | 직원 복지\n배상 책임 | 리스크 헤지",
      "infoBoxBgColor": "#ffffff",
      "infoBoxAccentColor": "#1d4ed8",
      "infoBoxTextColor": "#0f172a",
      "summarySize": 13,
      "showPhoto": true,
      "photoShape": "square",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-3",
      "profileBgColor": "#0f172a",
      "profileAccentColor": "#38bdf8",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_corp_l",
    "code": "템플릿 17",
    "category": "corp",
    "catLabel": "기업·CEO",
    "name": "브리티시 그린 프라이빗 뱅킹",
    "desc": "프레스티지 딥포레스트 그린 + 골드 코너 프레임 + PB 감성",
    "layoutType": "book_cover",
    "darkLowerBand": true,
    "hasArtImg": false,
    "state": {
      "themeStyle": "tpl_corp_l",
      "bgColor": "#112a22",
      "elementColor": "#1b4332",
      "accentColor": "#d9b974",
      "headline": "가치 있는 자산과 기업의\n품격 있는 승계 플랜",
      "headlineSize": 35,
      "headlineColor": "#f6ead0",
      "headlineMode": "font",
      "headlineFont": "myeongjo",
      "showHeadline": true,
      "clientSub": "PRIVATE WEALTH & CORPORATE",
      "clientName": "VIP 법인·자산 제안서",
      "clientSize": 15,
      "clientColor": "#d9b974",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "프라이빗 뱅킹 수준의 정밀 자문",
      "sloganBody": "기업의 자산을 안전하게 보존하고\n다음 세대까지 품격 있게 이어드립니다.",
      "sloganSize": 13,
      "showSummaryBox": false,
      "showPhoto": true,
      "photoShape": "square",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-5",
      "profileBgColor": "#0a1a15",
      "profileAccentColor": "#d9b974",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_corp_m",
    "code": "템플릿 18",
    "category": "corp",
    "catLabel": "기업·CEO",
    "name": "모노크롬 화이트·블랙 아키텍트",
    "desc": "강렬한 화이트·블랙 대비 분할 + 실버 헤어라인 + 미니멀 럭셔리",
    "layoutType": "book_cover",
    "darkLowerBand": true,
    "hasArtImg": false,
    "state": {
      "themeStyle": "tpl_corp_m",
      "bgColor": "#ffffff",
      "elementColor": "#111827",
      "accentColor": "#94a3b8",
      "headline": "본질에 집중한\n기업 리스크 솔루션",
      "headlineSize": 38,
      "headlineColor": "#111827",
      "headlineMode": "font",
      "headlineFont": "dohyeon",
      "showHeadline": true,
      "clientSub": "WERACLE EXECUTIVE STUDIO",
      "clientName": "기업보험 제안서",
      "clientSize": 15,
      "clientColor": "#374151",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "명쾌하고 단단한 기업 안전망",
      "sloganBody": "복잡한 법인 리스크를 가장 명확하게 분석해\n확실한 해결책을 제시합니다.",
      "sloganSize": 13,
      "showSummaryBox": true,
      "infoBoxMode": "checklist",
      "checklistStyle": "C-1",
      "summaryItems": "기업 재무·세무 구조 맞춤 진단\nCEO 및 핵심 임원 보장 최적화\n배상책임 및 재물 손해 통합 관리",
      "summarySize": 14,
      "summaryCheckColor": "#111827",
      "infoBoxTextColor": "#1f2937",
      "showPhoto": true,
      "photoShape": "square",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-4",
      "profileBgColor": "#090d14",
      "profileAccentColor": "#e2e8f0",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_fire_e",
    "code": "템플릿 19",
    "category": "fire",
    "catLabel": "화재·자산",
    "name": "정원 단독주택 보호 (세이지)",
    "desc": "세이지 아이보리 + 정원 속 2층 단독주택 라인아트",
    "layoutType": "book_cover",
    "darkLowerBand": true,
    "hasArtImg": true,
    "state": {
      "themeStyle": "tpl_fire_e",
      "bgColor": "#eef2e8",
      "elementColor": "#4c6647",
      "accentColor": "#d97706",
      "headline": "평온한 보금자리를 위한\n365일 빈틈없는 안전망",
      "headlineSize": 34,
      "headlineColor": "#22331f",
      "headlineMode": "font",
      "headlineFont": "pretendard",
      "showHeadline": true,
      "clientSub": "위라클랩(Weracle Lab) 홈케어",
      "clientName": "단독주택·재물보험 제안서",
      "clientSize": 15,
      "clientColor": "#4c6647",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "내 집을 지키는 확실한 기준",
      "sloganBody": "화재·풍수재·도난 등 예기치 못한 사고로부터\n소중한 보금자리를 지켜드립니다.",
      "sloganSize": 13,
      "showSummaryBox": false,
      "showPhoto": true,
      "photoShape": "circle",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-0",
      "profileBgColor": "#4a5c45",
      "profileAccentColor": "#fde68a",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_fire_f",
    "code": "템플릿 20",
    "category": "fire",
    "catLabel": "화재·자산",
    "name": "공장·물류창고 재물 안전 (슬레이트)",
    "desc": "모던 슬레이트 + 물류·공장 & 오렌지 안전 방패",
    "layoutType": "book_cover",
    "darkLowerBand": true,
    "hasArtImg": true,
    "state": {
      "themeStyle": "tpl_fire_f",
      "bgColor": "#eaeef2",
      "elementColor": "#334155",
      "accentColor": "#f97316",
      "headline": "공장·물류·사업장 자산을\n지키는 확실한 안전방패",
      "headlineSize": 34,
      "headlineColor": "#0f172a",
      "headlineMode": "font",
      "headlineFont": "pretendard",
      "showHeadline": true,
      "clientSub": "위라클랩(Weracle Lab) 기업재물",
      "clientName": "공장·창고 재물보험 제안서",
      "clientSize": 15,
      "clientColor": "#334155",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "대형 사업장 맞춤 리스크 설계",
      "sloganBody": "건물·기계·재고자산까지 실손 보상으로\n사업 연속성을 완벽하게 지켜드립니다.",
      "sloganSize": 13,
      "showSummaryBox": false,
      "showPhoto": true,
      "photoShape": "square",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-3",
      "profileBgColor": "#1e293b",
      "profileAccentColor": "#f97316",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_fire_h",
    "code": "템플릿 21",
    "category": "fire",
    "catLabel": "화재·자산",
    "name": "딥틸 안심 지붕 타운 (종합재물)",
    "desc": "아쿠아 화이트 + 딥틸 보호 지붕 타운 그래픽",
    "layoutType": "book_cover",
    "darkLowerBand": true,
    "hasArtImg": true,
    "state": {
      "themeStyle": "tpl_fire_h",
      "bgColor": "#e8f4f5",
      "elementColor": "#1e5f6b",
      "accentColor": "#f97316",
      "headline": "주택부터 상가·빌딩까지\n하나의 든든한 안심 지붕",
      "headlineSize": 34,
      "headlineColor": "#0e363d",
      "headlineMode": "font",
      "headlineFont": "pretendard",
      "showHeadline": true,
      "clientSub": "위라클랩(Weracle Lab) 종합재물",
      "clientName": "종합 화재·재물보험 제안서",
      "clientSize": 15,
      "clientColor": "#1e5f6b",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "모든 공간에 꼭 맞는 맞춤 보장",
      "sloganBody": "소중한 건물과 재산의 가치를 정확히 분석해\n합리적인 안전장치를 마련합니다.",
      "sloganSize": 13,
      "showSummaryBox": false,
      "showPhoto": true,
      "photoShape": "circle",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-0",
      "profileBgColor": "#12414a",
      "profileAccentColor": "#7dd3fc",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_fire_i",
    "code": "템플릿 22",
    "category": "fire",
    "catLabel": "화재·자산",
    "name": "블루프린트 모던 주택 설계도",
    "desc": "건축 CAD 설계도 그리드 + 2층 모던 주택 입면 일러스트",
    "layoutType": "book_cover",
    "darkLowerBand": true,
    "hasArtImg": false,
    "state": {
      "themeStyle": "tpl_fire_i",
      "bgColor": "#e9f3fc",
      "elementColor": "#1b365d",
      "accentColor": "#e86833",
      "headline": "건축 도면처럼 정밀한\n화재·배상 보장 설계서",
      "headlineSize": 34,
      "headlineColor": "#0f233c",
      "headlineMode": "font",
      "headlineFont": "pretendard",
      "showHeadline": true,
      "clientSub": "위라클랩(Weracle Lab) 건축·주거",
      "clientName": "주택·화재보험 제안서",
      "clientSize": 15,
      "clientColor": "#1b365d",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "건물·시설·배상 100% 빈틈없이",
      "sloganBody": "예기치 못한 화재와 누수·배상 사고로부터\n소중한 부동산과 사업장을 안전하게 지킵니다.",
      "sloganSize": 13,
      "showSummaryBox": false,
      "showPhoto": true,
      "photoShape": "circle",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-3",
      "profileBgColor": "#122540",
      "profileAccentColor": "#fb923c",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_fire_j",
    "code": "템플릿 23",
    "category": "fire",
    "catLabel": "화재·자산",
    "name": "테라코타 아치 타운하우스·상가",
    "desc": "웜크림 + 아치 속 햇살 타운하우스·상가 건물 일러스트",
    "layoutType": "book_cover",
    "darkLowerBand": true,
    "hasArtImg": false,
    "state": {
      "themeStyle": "tpl_fire_j",
      "bgColor": "#f8f2e8",
      "elementColor": "#c85a32",
      "accentColor": "#f3c6a5",
      "headline": "소중한 공간의 가치,\n안전으로 완성합니다",
      "headlineSize": 34,
      "headlineColor": "#2b1e17",
      "headlineMode": "font",
      "headlineFont": "pretendard",
      "showHeadline": true,
      "clientSub": "위라클랩(Weracle Lab) 공간·자산",
      "clientName": "주택·상가 화재보험 제안서",
      "clientSize": 15,
      "clientColor": "#a84724",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "따뜻한 공간을 지키는 든든한 기준",
      "sloganBody": "소중한 터전과 자산의 가치를 지켜주는\n맞춤형 화재·재물 플랜을 제안합니다.",
      "sloganSize": 13,
      "showSummaryBox": false,
      "showPhoto": true,
      "photoShape": "circle",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-0",
      "profileBgColor": "#2b1e17",
      "profileAccentColor": "#f3c6a5",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_fire_k",
    "code": "템플릿 24",
    "category": "fire",
    "catLabel": "화재·자산",
    "name": "나이트 골드 랜드마크 빌딩",
    "desc": "딥차콜 야경 + 골드 조명 상업빌딩·타워 스카이라인 일러스트",
    "layoutType": "book_cover",
    "darkLowerBand": true,
    "hasArtImg": false,
    "state": {
      "themeStyle": "tpl_fire_k",
      "bgColor": "#161e2b",
      "elementColor": "#e5a93c",
      "accentColor": "#fcd34d",
      "headline": "빌딩·상업시설·사업장\n재물 리스크 완벽 방어",
      "headlineSize": 34,
      "headlineColor": "#ffffff",
      "headlineMode": "font",
      "headlineFont": "pretendard",
      "showHeadline": true,
      "clientSub": "위라클랩(Weracle Lab) 빌딩·재물",
      "clientName": "상업빌딩·재물보험 제안서",
      "clientSize": 15,
      "clientColor": "#fcd34d",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "건물주·사업자를 위한 맞춤 안전망",
      "sloganBody": "대형 화재·시설 배상·임대 손실까지\n귀중한 부동산 자산을 완벽하게 보호합니다.",
      "sloganSize": 13,
      "showSummaryBox": false,
      "showPhoto": true,
      "photoShape": "square",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-4",
      "profileBgColor": "#0c1118",
      "profileAccentColor": "#e5a93c",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_fire_l",
    "code": "템플릿 25",
    "category": "fire",
    "catLabel": "화재·자산",
    "name": "에메랄드 원형 숲속 전원주택",
    "desc": "세이지·딥에메랄드 + 원형 숲속 전원주택 일러스트",
    "layoutType": "book_cover",
    "darkLowerBand": true,
    "hasArtImg": false,
    "state": {
      "themeStyle": "tpl_fire_l",
      "bgColor": "#eff6f2",
      "elementColor": "#1d5447",
      "accentColor": "#e5a93c",
      "headline": "우리 집과 가족의 터전,\n365일 빈틈없는 안심",
      "headlineSize": 34,
      "headlineColor": "#11332b",
      "headlineMode": "font",
      "headlineFont": "pretendard",
      "showHeadline": true,
      "clientSub": "위라클랩(Weracle Lab) 홈안심",
      "clientName": "단독·전원주택 화재 제안서",
      "clientSize": 15,
      "clientColor": "#1d5447",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "안심할 수 있는 확실한 보상 기준",
      "sloganBody": "작은 누수 사고부터 대형 화재까지\n든든한 보장으로 평온한 집을 지켜드립니다.",
      "sloganSize": 13,
      "showSummaryBox": false,
      "showPhoto": true,
      "photoShape": "circle",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-0",
      "profileBgColor": "#12382f",
      "profileAccentColor": "#fde68a",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_pet_a",
    "code": "템플릿 26",
    "category": "pet",
    "catLabel": "펫보험",
    "name": "펫보험 제안서 (옐로우·민트 펫)",
    "desc": "포근한 버터옐로우 + 강아지·고양이·손 일러스트 + 원형 프로필",
    "layoutType": "book_cover",
    "darkLowerBand": false,
    "hasArtImg": true,
    "state": {
      "themeStyle": "tpl_pet_a",
      "bgColor": "#f7efb6",
      "elementColor": "#486344",
      "accentColor": "#d97706",
      "headline": "평생을 약속한\n또 하나의 가족을 위해",
      "headlineSize": 34,
      "headlineColor": "#1f2937",
      "headlineMode": "font",
      "headlineFont": "pretendard",
      "showHeadline": true,
      "clientSub": "위라클랩(Weracle Lab) 펫케어",
      "clientName": "펫보험 제안서",
      "clientSize": 15,
      "clientColor": "#374151",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "반려동물 평생 의료비 케어",
      "sloganBody": "소중한 반려동물의 평생 건강,\n가족의 마음으로 함께 준비합니다.",
      "sloganSize": 13,
      "showSummaryBox": false,
      "showPhoto": true,
      "photoShape": "circle",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-0",
      "profileBgColor": "#486344",
      "profileAccentColor": "#fde68a",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_pet_c",
    "code": "템플릿 27",
    "category": "pet",
    "catLabel": "펫보험",
    "name": "미소 웰시코기 산책 (피치크림)",
    "desc": "사랑스러운 피치크림 + 꽃밭 속 웃는 웰시코기 일러스트",
    "layoutType": "book_cover",
    "darkLowerBand": false,
    "hasArtImg": true,
    "state": {
      "themeStyle": "tpl_pet_c",
      "bgColor": "#fcecd8",
      "elementColor": "#9a5828",
      "accentColor": "#ea580c",
      "headline": "해맑은 우리 강아지,\n병원비 걱정 없이 오래오래",
      "headlineSize": 34,
      "headlineColor": "#3b2415",
      "headlineMode": "font",
      "headlineFont": "pretendard",
      "showHeadline": true,
      "clientSub": "위라클랩(Weracle Lab) 반려견케어",
      "clientName": "강아지 펫보험 제안서",
      "clientSize": 15,
      "clientColor": "#9a5828",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "슬개골·피부·수술비 든든 대비",
      "sloganBody": "아파도 말 못하는 우리 아이를 위해\n꼭 필요한 의료비 보장을 준비합니다.",
      "sloganSize": 13,
      "showSummaryBox": false,
      "showPhoto": true,
      "photoShape": "circle",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-0",
      "profileBgColor": "#7a4b2a",
      "profileAccentColor": "#fde68a",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_pet_d",
    "code": "템플릿 28",
    "category": "pet",
    "catLabel": "펫보험",
    "name": "창가 햇살 고양이 (라벤더)",
    "desc": "파스텔 라벤더 + 햇살 창가 포근한 크림 고양이 일러스트",
    "layoutType": "book_cover",
    "darkLowerBand": true,
    "hasArtImg": true,
    "state": {
      "themeStyle": "tpl_pet_d",
      "bgColor": "#f2edf7",
      "elementColor": "#5c4b70",
      "accentColor": "#e9d5ff",
      "headline": "소중한 우리 고양이의\n포근한 내일을 지키다",
      "headlineSize": 34,
      "headlineColor": "#2d2338",
      "headlineMode": "font",
      "headlineFont": "pretendard",
      "showHeadline": true,
      "clientSub": "위라클랩(Weracle Lab) 반려묘케어",
      "clientName": "고양이 펫보험 제안서",
      "clientSize": 15,
      "clientColor": "#5c4b70",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "집사님을 위한 반려묘 안심 플랜",
      "sloganBody": "비뇨기·치과·입원 치료비까지\n고양이 맞춤 특약으로 꼼꼼히 챙깁니다.",
      "sloganSize": 13,
      "showSummaryBox": false,
      "showPhoto": true,
      "photoShape": "circle",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-0",
      "profileBgColor": "#544566",
      "profileAccentColor": "#e9d5ff",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_pet_f",
    "code": "템플릿 29",
    "category": "pet",
    "catLabel": "펫보험",
    "name": "비숑 & 푸들 베스트프렌드 (크림)",
    "desc": "웜 비스킷크림 + 복슬복슬 비숑·푸들 일러스트",
    "layoutType": "book_cover",
    "darkLowerBand": false,
    "hasArtImg": true,
    "state": {
      "themeStyle": "tpl_pet_f",
      "bgColor": "#f7efe2",
      "elementColor": "#7a5230",
      "accentColor": "#d97706",
      "headline": "언제나 곁을 지켜주는\n사랑스러운 내 단짝을 위해",
      "headlineSize": 34,
      "headlineColor": "#362415",
      "headlineMode": "font",
      "headlineFont": "pretendard",
      "showHeadline": true,
      "clientSub": "위라클랩(Weracle Lab) 펫프렌즈",
      "clientName": "소형견 맞춤 펫보험 제안서",
      "clientSize": 15,
      "clientColor": "#7a5230",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "견종별 다빈도 질환 집중 보장",
      "sloganBody": "슬개골 탈구·피부염·구강질환까지\n우리 아이 견종에 딱 맞춰 설계합니다.",
      "sloganSize": 13,
      "showSummaryBox": false,
      "showPhoto": true,
      "photoShape": "circle",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-0",
      "profileBgColor": "#69472b",
      "profileAccentColor": "#fde68a",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_pet_g",
    "code": "템플릿 30",
    "category": "pet",
    "catLabel": "펫보험",
    "name": "청진기 하트 메디컬 펫 (민트)",
    "desc": "파스텔 민트 + 틸 청진기 하트 속 강아지·고양이",
    "layoutType": "book_cover",
    "darkLowerBand": false,
    "hasArtImg": true,
    "state": {
      "themeStyle": "tpl_pet_g",
      "bgColor": "#eaf7f2",
      "elementColor": "#1f6356",
      "accentColor": "#14b8a6",
      "headline": "동물병원 진료비 걱정 끝!\n든든한 펫 메디컬 케어",
      "headlineSize": 34,
      "headlineColor": "#123b33",
      "headlineMode": "font",
      "headlineFont": "pretendard",
      "showHeadline": true,
      "clientSub": "위라클랩(Weracle Lab) 펫메디컬",
      "clientName": "반려동물 의료비 보장 제안서",
      "clientSize": 15,
      "clientColor": "#1f6356",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "최대 보장 비율로 병원비 안심",
      "sloganBody": "MRI·CT 검사비부터 수술·입원까지\n체계적인 의료비 플랜을 준비합니다.",
      "sloganSize": 13,
      "showSummaryBox": false,
      "showPhoto": true,
      "photoShape": "circle",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-0",
      "profileBgColor": "#255c4f",
      "profileAccentColor": "#a7f3d0",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_pet_i",
    "code": "템플릿 31",
    "category": "pet",
    "catLabel": "펫보험",
    "name": "피치·크림 부티크 펫 매거진",
    "desc": "따뜻한 피치·크림 라운드 아치 + 감성 손글씨 포인트 + 핵심 체크",
    "layoutType": "book_cover",
    "darkLowerBand": false,
    "hasArtImg": false,
    "state": {
      "themeStyle": "tpl_pet_i",
      "bgColor": "#fff8f1",
      "elementColor": "#d96b43",
      "accentColor": "#f59e0b",
      "headline": "반려가족 건강 가이드\n맞춤 펫보험 제안서",
      "headlineSize": 35,
      "headlineColor": "#3d2419",
      "headlineMode": "effect",
      "headlineEffect": "A-2",
      "headlineSecondColor": "#d96b43",
      "showHeadline": true,
      "clientSub": "MY LOVELY PET CARE GUIDE",
      "clientName": "반려동물 맞춤 펫보험",
      "clientSize": 15,
      "clientColor": "#c25730",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "사랑하는 아이를 위한 평생 약속",
      "sloganBody": "슬개골·피부·치과·수술비 부담을 줄여\n행복한 반려생활을 오래도록 함께합니다.",
      "sloganSize": 13,
      "showSummaryBox": true,
      "infoBoxMode": "checklist",
      "checklistStyle": "C-0",
      "summaryItems": "통원·입원·수술 의료비 실손 보장\n슬개골 탈구 · 피부질환 · 구강질환 특약\n반려동물 배상책임 및 장례비용 지원",
      "summarySize": 13.5,
      "summaryCheckColor": "#d96b43",
      "infoBoxTextColor": "#4a2e22",
      "showPhoto": true,
      "photoShape": "circle",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-0",
      "profileBgColor": "#9c4324",
      "profileAccentColor": "#fde68a",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_pet_j",
    "code": "템플릿 32",
    "category": "pet",
    "catLabel": "펫보험",
    "name": "민트·레몬 소프트 펫 플랜북",
    "desc": "화사한 레몬·민트 파스텔 아치 + 2×2 펫 의료비 혜택 카드",
    "layoutType": "book_cover",
    "darkLowerBand": false,
    "hasArtImg": false,
    "state": {
      "themeStyle": "tpl_pet_j",
      "bgColor": "#f6fce9",
      "elementColor": "#1f7a63",
      "accentColor": "#f59e0b",
      "headline": "우리 아이 병원비 걱정,\n똑똑하게 해결하는 방법",
      "headlineSize": 34,
      "headlineColor": "#173d33",
      "headlineMode": "font",
      "headlineFont": "dohyeon",
      "showHeadline": true,
      "clientSub": "HAPPY PET CARE SOLUTION",
      "clientName": "펫보험 비교 분석서",
      "clientSize": 15,
      "clientColor": "#1f7a63",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "견종·묘종별 맞춤 비교 설계",
      "sloganBody": "주요 보험사 펫보험의 보장 비율과 한도를\n한눈에 비교해 최적의 플랜을 찾아드립니다.",
      "sloganSize": 13,
      "showSummaryBox": true,
      "infoBoxMode": "box",
      "infoBoxStyle": "B-5",
      "infoBoxItems": "보장비율 | 최대 90%\n슬개골·피부 | 집중보장\nMRI·CT | 검사비지원\n배상책임 | 안심특약",
      "infoBoxBgColor": "#ffffff",
      "infoBoxAccentColor": "#1f7a63",
      "infoBoxTextColor": "#173d33",
      "summarySize": 13,
      "showPhoto": true,
      "photoShape": "circle",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-0",
      "profileBgColor": "#1f7a63",
      "profileAccentColor": "#fde68a",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_baby_a",
    "code": "템플릿 33",
    "category": "baby",
    "catLabel": "태아·어린이",
    "name": "태아보험 제안서 (파스텔 아기 둥지)",
    "desc": "사랑스러운 파스텔핑크 + 새싹 아기 둥지 + 민트 하단",
    "layoutType": "book_cover",
    "darkLowerBand": false,
    "hasArtImg": true,
    "state": {
      "themeStyle": "tpl_baby_a",
      "bgColor": "#f8d2d5",
      "elementColor": "#4c8c7d",
      "accentColor": "#f472b6",
      "headline": "첫 만남의 설렘,\n가장 아름다운 축복",
      "headlineSize": 34,
      "headlineColor": "#3f2e32",
      "headlineMode": "font",
      "headlineFont": "pretendard",
      "showHeadline": true,
      "clientSub": "위라클랩(Weracle Lab) 패밀리",
      "clientName": "태아보험 제안서",
      "clientSize": 15,
      "clientColor": "#6d4c55",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "우리 아기 첫 번째 울타리",
      "sloganBody": "세상에 첫발을 내딛는 아이의\n모든 순간에 가장 안전한 울타리가 되어줍니다.",
      "sloganSize": 13,
      "showSummaryBox": false,
      "showPhoto": true,
      "photoShape": "circle",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-0",
      "profileBgColor": "#4c8c7d",
      "profileAccentColor": "#fbcfe8",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_baby_c",
    "code": "템플릿 34",
    "category": "baby",
    "catLabel": "태아·어린이",
    "name": "구름 위 곰돌이 별밤 (베이비블루)",
    "desc": "파스텔 베이비블루 + 구름 위 잠든 곰돌이·별빛 일러스트",
    "layoutType": "book_cover",
    "darkLowerBand": false,
    "hasArtImg": true,
    "state": {
      "themeStyle": "tpl_baby_c",
      "bgColor": "#dff0fa",
      "elementColor": "#2d628a",
      "accentColor": "#facc15",
      "headline": "반짝이는 우리 아기,\n첫 번째 선물은 안심입니다",
      "headlineSize": 34,
      "headlineColor": "#16354d",
      "headlineMode": "font",
      "headlineFont": "pretendard",
      "showHeadline": true,
      "clientSub": "위라클랩(Weracle Lab) 베이비케어",
      "clientName": "태아·출생 보장 제안서",
      "clientSize": 15,
      "clientColor": "#2d628a",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "엄마 아빠의 사랑을 담은 설계",
      "sloganBody": "출생 직후부터 성인이 될 때까지\n우리 아이의 매 순간을 지켜드립니다.",
      "sloganSize": 13,
      "showSummaryBox": false,
      "showPhoto": true,
      "photoShape": "circle",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-0",
      "profileBgColor": "#2b587a",
      "profileAccentColor": "#fef08a",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_baby_d",
    "code": "템플릿 35",
    "category": "baby",
    "catLabel": "태아·어린이",
    "name": "아기 첫 신발 리본 리스 (버터크림)",
    "desc": "포근한 버터크림 + 니트 아기 신발·꽃 리스 일러스트",
    "layoutType": "book_cover",
    "darkLowerBand": false,
    "hasArtImg": true,
    "state": {
      "themeStyle": "tpl_baby_d",
      "bgColor": "#faf2df",
      "elementColor": "#7a5c38",
      "accentColor": "#f4a28c",
      "headline": "세상을 향한 첫 발걸음,\n따뜻하게 지켜줄게",
      "headlineSize": 34,
      "headlineColor": "#362818",
      "headlineMode": "font",
      "headlineFont": "pretendard",
      "showHeadline": true,
      "clientSub": "위라클랩(Weracle Lab) 예비맘케어",
      "clientName": "맞춤 태아보험 제안서",
      "clientSize": 15,
      "clientColor": "#7a5c38",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "선천이상·저체중아 완벽 대비",
      "sloganBody": "예비 부모님의 설레는 기다림이 안심이 되도록\n꼭 필요한 태아 특약을 담았습니다.",
      "sloganSize": 13,
      "showSummaryBox": false,
      "showPhoto": true,
      "photoShape": "circle",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-0",
      "profileBgColor": "#6e5332",
      "profileAccentColor": "#fde68a",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_baby_e",
    "code": "템플릿 36",
    "category": "baby",
    "catLabel": "태아·어린이",
    "name": "무지개 열기구 꿈의 여행 (피치)",
    "desc": "아이보리 피치 + 파스텔 무지개·열기구 구름 일러스트",
    "layoutType": "book_cover",
    "darkLowerBand": false,
    "hasArtImg": true,
    "state": {
      "themeStyle": "tpl_baby_e",
      "bgColor": "#fdf3ea",
      "elementColor": "#b5563c",
      "accentColor": "#f59e0b",
      "headline": "무럭무럭 자라는 꿈,\n든든한 날개를 달아주다",
      "headlineSize": 34,
      "headlineColor": "#3b2019",
      "headlineMode": "font",
      "headlineFont": "pretendard",
      "showHeadline": true,
      "clientSub": "위라클랩(Weracle Lab) 키즈플랜",
      "clientName": "어린이 종합보험 제안서",
      "clientSize": 15,
      "clientColor": "#b5563c",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "성장기 상해·질병 빈틈없는 케어",
      "sloganBody": "마음껏 뛰놀고 꿈꿀 수 있도록\n성장 단계별 맞춤 보장을 준비합니다.",
      "sloganSize": 13,
      "showSummaryBox": false,
      "showPhoto": true,
      "photoShape": "circle",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-0",
      "profileBgColor": "#8c4330",
      "profileAccentColor": "#fde68a",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_baby_f",
    "code": "템플릿 37",
    "category": "baby",
    "catLabel": "태아·어린이",
    "name": "별빛 자장가 아기 모빌 (라벤더)",
    "desc": "파스텔 라일락 + 초승달·구름·별빛 아기방 모빌",
    "layoutType": "book_cover",
    "darkLowerBand": true,
    "hasArtImg": true,
    "state": {
      "themeStyle": "tpl_baby_f",
      "bgColor": "#f4f0fa",
      "elementColor": "#5b4c80",
      "accentColor": "#fde047",
      "headline": "포근한 밤, 깊은 잠처럼\n평온한 우리 아기 보장",
      "headlineSize": 34,
      "headlineColor": "#2c2342",
      "headlineMode": "font",
      "headlineFont": "pretendard",
      "showHeadline": true,
      "clientSub": "위라클랩(Weracle Lab) 신생아케어",
      "clientName": "태아·신생아 보험 제안서",
      "clientSize": 15,
      "clientColor": "#5b4c80",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "출산 전 꼭 챙겨야 할 핵심 보장",
      "sloganBody": "신생아 입원부터 성장기 진단비까지\n부담 없는 보험료로 꽉 채웠습니다.",
      "sloganSize": 13,
      "showSummaryBox": false,
      "showPhoto": true,
      "photoShape": "circle",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-0",
      "profileBgColor": "#4c3f6b",
      "profileAccentColor": "#fef08a",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_baby_h",
    "code": "템플릿 38",
    "category": "baby",
    "catLabel": "태아·어린이",
    "name": "기린·토끼·코끼리 숲속 친구들",
    "desc": "화사한 크림옐로우 + 귀여운 아기 동물 친구들 그림책",
    "layoutType": "book_cover",
    "darkLowerBand": false,
    "hasArtImg": true,
    "state": {
      "themeStyle": "tpl_baby_h",
      "bgColor": "#fcf6db",
      "elementColor": "#2c7066",
      "accentColor": "#f59e0b",
      "headline": "건강하고 씩씩하게!\n우리 아이 첫 종합보험",
      "headlineSize": 34,
      "headlineColor": "#2b331d",
      "headlineMode": "font",
      "headlineFont": "pretendard",
      "showHeadline": true,
      "clientSub": "위라클랩(Weracle Lab) 어린이보험",
      "clientName": "어린이·주니어 보장 제안서",
      "clientSize": 15,
      "clientColor": "#2c7066",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "어린이집·학교 생활 완벽 안심",
      "sloganBody": "골절·화상·응급실 내원부터 3대 진단비까지\n우리 아이 맞춤형으로 준비합니다.",
      "sloganSize": 13,
      "showSummaryBox": false,
      "showPhoto": true,
      "photoShape": "circle",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-0",
      "profileBgColor": "#276158",
      "profileAccentColor": "#fde68a",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_baby_i",
    "code": "템플릿 39",
    "category": "baby",
    "catLabel": "태아·어린이",
    "name": "파우더핑크·로즈골드 베이비 보증서",
    "desc": "우아한 파우더핑크 + 로즈골드 더블 프레임 + 감성 필기체",
    "layoutType": "book_cover",
    "darkLowerBand": false,
    "hasArtImg": false,
    "state": {
      "themeStyle": "tpl_baby_i",
      "bgColor": "#fdf2f4",
      "elementColor": "#be5b75",
      "accentColor": "#e2a384",
      "headline": "소중한 첫 만남\n태아보험 제안서",
      "headlineSize": 36,
      "headlineColor": "#4a2530",
      "headlineMode": "effect",
      "headlineEffect": "A-3",
      "headlineScriptText": "Lovely Baby",
      "headlineSecondColor": "#be5b75",
      "showHeadline": true,
      "clientSub": "PRECIOUS FIRST GIFT · BABY CARE",
      "clientName": "예비맘 맞춤 태아보험",
      "clientSize": 15,
      "clientColor": "#be5b75",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "엄마의 마음으로 담은 첫 번째 선물",
      "sloganBody": "출생 직후 신생아 특약부터 30세·100세까지\n우리 아기에게 꼭 필요한 보장만 정성껏 담았습니다.",
      "sloganSize": 13,
      "showSummaryBox": true,
      "infoBoxMode": "checklist",
      "checklistStyle": "C-3",
      "summaryItems": "출생 직후 저체중아·선천이상 핵심 특약\n신생아 입원·인큐베이터·질병 완벽 대비\n성장기 상해·3대 진단비 30세/100세 맞춤 설계",
      "summarySize": 13.5,
      "summaryCheckColor": "#be5b75",
      "infoBoxTextColor": "#4a2530",
      "showPhoto": true,
      "photoShape": "circle",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-0",
      "profileBgColor": "#8c3b52",
      "profileAccentColor": "#fbcfe8",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_baby_j",
    "code": "템플릿 40",
    "category": "baby",
    "catLabel": "태아·어린이",
    "name": "스카이·버터 파스텔 키즈북",
    "desc": "부드러운 스카이·버터 웨이브 + 3대 핵심 어린이 체크리스트",
    "layoutType": "book_cover",
    "darkLowerBand": false,
    "hasArtImg": false,
    "state": {
      "themeStyle": "tpl_baby_j",
      "bgColor": "#edf7ff",
      "elementColor": "#0284c7",
      "accentColor": "#f59e0b",
      "headline": "건강하게 자랄 우리 아이,\n어린이 보장 마스터플랜",
      "headlineSize": 34,
      "headlineColor": "#132d46",
      "headlineMode": "font",
      "headlineFont": "dohyeon",
      "showHeadline": true,
      "clientSub": "BRIGHT FUTURE KIDS PLAN",
      "clientName": "어린이·태아 종합 제안서",
      "clientSize": 15,
      "clientColor": "#0284c7",
      "showClient": true,
      "showSloganBox": true,
      "sloganTitle": "성장기 모든 순간에 든든한 울타리",
      "sloganBody": "응급실·골절·화상·입원일당부터 중대 질병까지\n엄마 아빠가 안심할 수 있게 꼼꼼히 설계합니다.",
      "sloganSize": 13,
      "showSummaryBox": true,
      "infoBoxMode": "checklist",
      "checklistStyle": "C-0",
      "summaryItems": "출생 전 필수 태아 특약(저체중·선천이상)\n성장기 다빈도 상해·골절·화상·응급실 보장\n소아암·뇌·심장 주요 진단비 든든 확보",
      "summarySize": 13.5,
      "summaryCheckColor": "#0284c7",
      "infoBoxTextColor": "#1e3a5f",
      "showPhoto": true,
      "photoShape": "circle",
      "photoSize": 100,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-0",
      "profileBgColor": "#1e4b75",
      "profileAccentColor": "#fde68a",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_poster_wave",
    "code": "템플릿 41",
    "category": "poster",
    "catLabel": "전문가 포스터",
    "name": "블루 웨이브 컨설턴트",
    "desc": "투톤 블루 대각선 곡선 + 4대 체크리스트 + 알약 연락처",
    "layoutType": "poster",
    "darkLowerBand": false,
    "hasArtImg": false,
    "state": {
      "themeStyle": "tpl_poster_wave",
      "bgColor": "#f0f9ff",
      "elementColor": "#0284c7",
      "accentColor": "#38bdf8",
      "headline": "상담유무의 차이\n보장분석 제안서",
      "headlineSize": 44,
      "headlineColor": "#0f172a",
      "headlineMode": "effect",
      "headlineEffect": "A-2",
      "headlineSecondColor": "#0284c7",
      "showHeadline": true,
      "clientSub": "고객님의 건강한 삶을 위한",
      "clientName": "고객님",
      "clientSize": 14,
      "clientColor": "#0284c7",
      "showClient": true,
      "showSloganBox": false,
      "showSummaryBox": true,
      "infoBoxMode": "checklist",
      "checklistStyle": "C-1",
      "summaryItems": "교통사고 · 상해 후유장해 평가\n3대 진단비 보험금 수령 컨설팅\n상해·질병 관련 정밀 보장분석\n중복 특약 정리 / 실손보험 진단",
      "summarySize": 14,
      "summaryCheckColor": "#0284c7",
      "infoBoxTextColor": "#0369a1",
      "showPhoto": true,
      "photoShape": "cutout",
      "photoSize": 90,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-1",
      "profileBgColor": "#ffffff",
      "profileAccentColor": "#0284c7",
      "profileTextColor": "#0f172a"
    }
  },
  {
    "id": "tpl_poster_navy",
    "code": "템플릿 42",
    "category": "poster",
    "catLabel": "전문가 포스터",
    "name": "네이비 금융컨설팅 프레임",
    "desc": "네이비 라운드 프레임 + 하단 3단 솔루션 박스 + 일체형 바",
    "layoutType": "poster",
    "darkLowerBand": true,
    "hasArtImg": false,
    "state": {
      "themeStyle": "tpl_poster_navy",
      "bgColor": "#ffffff",
      "elementColor": "#0e2a4d",
      "accentColor": "#38bdf8",
      "headline": "보장점검 타이밍\n지금 바로 시작",
      "headlineSize": 44,
      "headlineColor": "#0e2a4d",
      "headlineMode": "effect",
      "headlineEffect": "A-5",
      "headlineSecondColor": "#0284c7",
      "showHeadline": true,
      "clientSub": "1:1 맞춤 자산·보장 컨설팅",
      "clientName": "고객님",
      "clientSize": 14,
      "clientColor": "#0e2a4d",
      "showClient": true,
      "showSloganBox": false,
      "showSummaryBox": true,
      "infoBoxMode": "box",
      "infoBoxStyle": "B-3",
      "infoBoxItems": "1:1 맞춤 | 보장 설계\n가족력 대비 | 전략 설계\n생애주기별 | 리모델링",
      "infoBoxBgColor": "#153b6e",
      "infoBoxAccentColor": "#38bdf8",
      "infoBoxTextColor": "#ffffff",
      "summarySize": 14,
      "showPhoto": true,
      "photoShape": "cutout",
      "photoSize": 90,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-3",
      "profileBgColor": "#0e2a4d",
      "profileAccentColor": "#38bdf8",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_poster_vivid",
    "code": "템플릿 43",
    "category": "poster",
    "catLabel": "전문가 포스터",
    "name": "비비드 블루 3단 경력형",
    "desc": "선명한 블루 배경 + 3단 화이트 경력카드 + 다크 아이콘 푸터",
    "layoutType": "poster",
    "darkLowerBand": true,
    "hasArtImg": false,
    "state": {
      "themeStyle": "tpl_poster_vivid",
      "bgColor": "#1565d8",
      "elementColor": "#0a2540",
      "accentColor": "#38bdf8",
      "headline": "보장분석\n전문 리포트",
      "headlineSize": 52,
      "headlineColor": "#ffffff",
      "headlineMode": "font",
      "headlineFont": "blackhan",
      "showHeadline": true,
      "clientSub": "단 한 사람의 전문가가 필요할 때",
      "clientName": "고객님",
      "clientSize": 14,
      "clientColor": "#ffffff",
      "showClient": true,
      "showSloganBox": false,
      "showSummaryBox": true,
      "infoBoxMode": "box",
      "infoBoxStyle": "B-1",
      "infoBoxItems": "보험사 출신 | 손해사정 경력\n후유장해 판정 | 수십 건 경험\n진단비 수령 | 노하우 보유",
      "infoBoxBgColor": "#ffffff",
      "infoBoxAccentColor": "#0284c7",
      "infoBoxTextColor": "#0f172a",
      "summarySize": 15,
      "showPhoto": true,
      "photoShape": "cutout",
      "photoSize": 90,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-2",
      "profileBgColor": "#0a2540",
      "profileAccentColor": "#38bdf8",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_poster_dark",
    "code": "템플릿 44",
    "category": "poster",
    "catLabel": "전문가 포스터",
    "name": "다크 임팩트 NO.1",
    "desc": "딥네이비 + 기울임 볼드 타이틀 + 2×2 체크카드 + 문의 바",
    "layoutType": "poster",
    "darkLowerBand": true,
    "hasArtImg": false,
    "state": {
      "themeStyle": "tpl_poster_dark",
      "bgColor": "#0b1936",
      "elementColor": "#0284c7",
      "accentColor": "#38bdf8",
      "headline": "압.도.적\n보장분석 NO.1",
      "headlineSize": 48,
      "headlineColor": "#ffffff",
      "headlineMode": "effect",
      "headlineEffect": "A-1",
      "headlineSecondColor": "#38bdf8",
      "showHeadline": true,
      "clientSub": "2026 고객 맞춤형 정밀 분석",
      "clientName": "고객님",
      "clientSize": 14,
      "clientColor": "#38bdf8",
      "showClient": true,
      "showSloganBox": false,
      "showSummaryBox": true,
      "infoBoxMode": "box",
      "infoBoxStyle": "B-5",
      "infoBoxItems": "중복 보장 | 완벽 필터링\n맞춤 수준별 | 리모델링\n담당제 1:1 | 청구 관리\n3대 질병 | 부족 담보 체크",
      "infoBoxBgColor": "#f8fafc",
      "infoBoxAccentColor": "#0284c7",
      "infoBoxTextColor": "#0f172a",
      "summarySize": 13.5,
      "showPhoto": true,
      "photoShape": "cutout",
      "photoSize": 90,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-4",
      "profileBgColor": "#091426",
      "profileAccentColor": "#38bdf8",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_poster_premium",
    "code": "템플릿 45",
    "category": "poster",
    "catLabel": "전문가 포스터",
    "name": "스카이 프리미엄 필기체형",
    "desc": "소프트 그라데이션 + 영문 Premium 필기체 + 3단 알약 혜택카드",
    "layoutType": "poster",
    "darkLowerBand": false,
    "hasArtImg": false,
    "state": {
      "themeStyle": "tpl_poster_premium",
      "bgColor": "#e0f2fe",
      "elementColor": "#0284c7",
      "accentColor": "#38bdf8",
      "headline": "보장분석\n제안서",
      "headlineSize": 46,
      "headlineColor": "#0f172a",
      "headlineMode": "effect",
      "headlineEffect": "A-3",
      "headlineScriptText": "Premium",
      "headlineSecondColor": "#0284c7",
      "showHeadline": true,
      "clientSub": "우량 고객님을 위한 VIP 리포트",
      "clientName": "고객님",
      "clientSize": 14,
      "clientColor": "#0284c7",
      "showClient": true,
      "showSloganBox": false,
      "showSummaryBox": true,
      "infoBoxMode": "box",
      "infoBoxStyle": "B-2",
      "infoBoxItems": "월 보험료 절감 | 30% ↓\n3대 진단비 보강 | 1억 확보\n중복 특약 정리 | 완벽 진단",
      "infoBoxBgColor": "#ffffff",
      "infoBoxAccentColor": "#0284c7",
      "infoBoxTextColor": "#0f172a",
      "summarySize": 14,
      "showPhoto": true,
      "photoShape": "cutout",
      "photoSize": 90,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-7",
      "profileBgColor": "#0f172a",
      "profileAccentColor": "#38bdf8",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_poster_emerald",
    "code": "템플릿 46",
    "category": "poster",
    "catLabel": "전문가 포스터",
    "name": "에메랄드 메디컬 진단형",
    "desc": "화이트·딥에메랄드 대각선 + 넘버링(01~04) 진단 리스트",
    "layoutType": "poster",
    "darkLowerBand": true,
    "hasArtImg": false,
    "state": {
      "themeStyle": "tpl_poster_emerald",
      "bgColor": "#f0fdf4",
      "elementColor": "#0f766e",
      "accentColor": "#34d399",
      "headline": "내 보험 건강검진\n정밀 보장진단서",
      "headlineSize": 44,
      "headlineColor": "#0f172a",
      "headlineMode": "effect",
      "headlineEffect": "A-2",
      "headlineSecondColor": "#0f766e",
      "showHeadline": true,
      "clientSub": "30개 보험사 비교 분석 리포트",
      "clientName": "고객님",
      "clientSize": 14,
      "clientColor": "#0f766e",
      "showClient": true,
      "showSloganBox": false,
      "showSummaryBox": true,
      "infoBoxMode": "checklist",
      "checklistStyle": "C-2",
      "summaryItems": "전체 가입 증권 정밀 스캔\n암·뇌·심 3대 진단비 부족 체크\n불필요한 갱신·중복 특약 절감\n평생 1:1 전담 보험금 청구 케어",
      "summarySize": 14,
      "summaryCheckColor": "#0f766e",
      "infoBoxTextColor": "#134e4a",
      "showPhoto": true,
      "photoShape": "cutout",
      "photoSize": 90,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-2",
      "profileBgColor": "#064e3b",
      "profileAccentColor": "#34d399",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_poster_gold",
    "code": "템플릿 47",
    "category": "poster",
    "catLabel": "전문가 포스터",
    "name": "블랙·골드 VIP 프라이빗",
    "desc": "딥블랙·골드 보더 + VIP 필기체 + 3단 골드테두리 박스",
    "layoutType": "poster",
    "darkLowerBand": true,
    "hasArtImg": false,
    "state": {
      "themeStyle": "tpl_poster_gold",
      "bgColor": "#111318",
      "elementColor": "#d4b270",
      "accentColor": "#f3d89b",
      "headline": "자산·보장\n종합 컨설팅",
      "headlineSize": 46,
      "headlineColor": "#ffffff",
      "headlineMode": "effect",
      "headlineEffect": "A-3",
      "headlineScriptText": "Signature",
      "headlineSecondColor": "#d4b270",
      "showHeadline": true,
      "clientSub": "VIP 고객 전담 프라이빗 리포트",
      "clientName": "고객님",
      "clientSize": 14,
      "clientColor": "#f3d89b",
      "showClient": true,
      "showSloganBox": false,
      "showSummaryBox": true,
      "infoBoxMode": "box",
      "infoBoxStyle": "B-3",
      "infoBoxItems": "VIP 전담 | 1:1 맞춤설계\n상속·증여 | 세무 리스크 케어\n프리미엄 | 평생 보상 관리",
      "infoBoxBgColor": "#1c1f26",
      "infoBoxAccentColor": "#d4b270",
      "infoBoxTextColor": "#f8fafc",
      "summarySize": 14,
      "showPhoto": true,
      "photoShape": "cutout",
      "photoSize": 90,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-5",
      "profileBgColor": "#090b0f",
      "profileAccentColor": "#d4b270",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_poster_coral",
    "code": "템플릿 48",
    "category": "poster",
    "catLabel": "전문가 포스터",
    "name": "웜코랄 Q&A 친근 상담형",
    "desc": "따뜻한 크림·코랄 곡선 + Q&A 말풍선 카드 + 키워드 태그 바",
    "layoutType": "poster",
    "darkLowerBand": false,
    "hasArtImg": false,
    "state": {
      "themeStyle": "tpl_poster_coral",
      "bgColor": "#fff7ed",
      "elementColor": "#ea580c",
      "accentColor": "#fb923c",
      "headline": "우리 가족 보험\n제대로 점검하기",
      "headlineSize": 44,
      "headlineColor": "#1c1917",
      "headlineMode": "effect",
      "headlineEffect": "A-5",
      "headlineSecondColor": "#ea580c",
      "showHeadline": true,
      "clientSub": "쉽고 친절한 1:1 보장 리모델링",
      "clientName": "고객님",
      "clientSize": 14,
      "clientColor": "#ea580c",
      "showClient": true,
      "showSloganBox": false,
      "showSummaryBox": true,
      "infoBoxMode": "box",
      "infoBoxStyle": "B-7",
      "infoBoxItems": "매달 내는 보험료, 적정할까요?\n부족한 보장은 없을까요?",
      "infoBoxSubTitle": "전 보험사 비교 전문가",
      "infoBoxHighlight": "10분 만에 깔끔하게 진단해 드립니다!",
      "infoBoxBgColor": "#ffffff",
      "infoBoxAccentColor": "#ea580c",
      "infoBoxTextColor": "#ffffff",
      "summarySize": 14,
      "showPhoto": true,
      "photoShape": "cutout",
      "photoSize": 90,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-6",
      "profileBgColor": "#ea580c",
      "profileAccentColor": "#fed7aa",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_poster_royal",
    "code": "템플릿 49",
    "category": "poster",
    "catLabel": "전문가 포스터",
    "name": "로얄 네이비 글로우 대괄호형",
    "desc": "로얄 네이비 그라데이션 + 글로우 타이틀 + [ ] 슬로건 강조",
    "layoutType": "poster",
    "darkLowerBand": true,
    "hasArtImg": false,
    "state": {
      "themeStyle": "tpl_poster_royal",
      "bgColor": "#0f172a",
      "elementColor": "#2563eb",
      "accentColor": "#60a5fa",
      "headline": "차원이 다른\n보장분석 제안서",
      "headlineSize": 48,
      "headlineColor": "#ffffff",
      "headlineMode": "effect",
      "headlineEffect": "A-6",
      "headlineSecondColor": "#60a5fa",
      "showHeadline": true,
      "clientSub": "신뢰할 수 있는 평생 금융 파트너",
      "clientName": "고객님",
      "clientSize": 14,
      "clientColor": "#93c5fd",
      "showClient": true,
      "showSloganBox": false,
      "showSummaryBox": true,
      "infoBoxMode": "box",
      "infoBoxStyle": "B-10",
      "infoBoxItems": "보험은 가입보다 제대로 받는 것이 중요합니다.",
      "infoBoxHighlight": "처음부터 끝까지 책임지는 전담 관리 · 지금 확인해 보세요.",
      "infoBoxBgColor": "#1e293b",
      "infoBoxAccentColor": "#60a5fa",
      "infoBoxTextColor": "#ffffff",
      "summarySize": 14.5,
      "showPhoto": true,
      "photoShape": "cutout",
      "photoSize": 90,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-4",
      "profileBgColor": "#080e1c",
      "profileAccentColor": "#60a5fa",
      "profileTextColor": "#ffffff"
    }
  },
  {
    "id": "tpl_poster_minimal",
    "code": "템플릿 50",
    "category": "poster",
    "catLabel": "전문가 포스터",
    "name": "화이트·코발트 매거진 프로",
    "desc": "순백 매거진 커버 + 코발트 대형 타이포 + 점선 체크리스트 + 누끼",
    "layoutType": "poster",
    "darkLowerBand": false,
    "hasArtImg": false,
    "state": {
      "themeStyle": "tpl_poster_minimal",
      "bgColor": "#ffffff",
      "elementColor": "#1d4ed8",
      "accentColor": "#38bdf8",
      "headline": "제대로 받는 보험\n정밀 보장분석",
      "headlineSize": 48,
      "headlineColor": "#0f172a",
      "headlineMode": "effect",
      "headlineEffect": "A-5",
      "headlineSecondColor": "#1d4ed8",
      "showHeadline": true,
      "clientSub": "WERACLE MAGAZINE EDITION",
      "clientName": "고객님",
      "clientSize": 14,
      "clientColor": "#1d4ed8",
      "showClient": true,
      "showSloganBox": false,
      "showSummaryBox": true,
      "infoBoxMode": "checklist",
      "checklistStyle": "C-3",
      "summaryItems": "전 보험사 약관 기준 숨은 보험금 찾기\n암·뇌·심 3대 진단비 부족 담보 보강\n불필요한 갱신·중복 특약 다이어트\n평생 1:1 전담 보험금 청구 대행 케어",
      "summarySize": 14,
      "summaryCheckColor": "#1d4ed8",
      "infoBoxTextColor": "#1e293b",
      "showPhoto": true,
      "photoShape": "cutout",
      "photoSize": 92,
      "showLogo": true,
      "showPlanner": true,
      "profileBarStyle": "D-3",
      "profileBgColor": "#0f172a",
      "profileAccentColor": "#38bdf8",
      "profileTextColor": "#ffffff"
    }
  }
];
function getCompleteTemplateBgLayer(style, bg, element, accent, idPrefix = 'main') {
  const tplObj = COMPLETE_COVER_TEMPLATES.find(t => t.id === style);
  if (tplObj && tplObj.hasArtImg) {
    const origBg = (tplObj.state && tplObj.state.bgColor || '').toLowerCase();
    const curBg = (bg || '').toLowerCase();
    const hasCustomTint = !!(origBg && curBg && curBg !== origBg);
    return `
      <div style="position:absolute; inset:0; background:${bg}; z-index:1;"></div>
      <img src="assets/tpl_bg/${style}.jpg" alt="${style}" loading="lazy" style="position:absolute; inset:0; width:100%; height:100%; object-fit:cover; object-position:center center; z-index:2; pointer-events:none; display:block;" />
      ${hasCustomTint ? `<div style="position:absolute; inset:0; background:${bg}; mix-blend-mode:color; opacity:0.48; z-index:3; pointer-events:none;"></div>` : ''}
    `;
  }

  if (style === 'tpl_poster_wave') {
    return `
      <div style="position:absolute; inset:0; background:${bg}; z-index:1;"></div>
      <svg viewBox="0 0 595 842" style="position:absolute; inset:0; width:595px; height:842px; z-index:2; pointer-events:none;">
        <path d="M 160 842 C 155 560, 260 470, 595 280 L 595 842 Z" fill="${element}"/>
        <path d="M 245 842 C 265 620, 355 535, 595 405 L 595 842 Z" fill="${accent}" opacity="0.65"/>
      </svg>
    `;
  }
  if (style === 'tpl_poster_navy') {
    return `
      <div style="position:absolute; inset:0; background:${element}; z-index:1;"></div>
      <div style="position:absolute; top:20px; left:20px; right:20px; bottom:185px; background:${bg}; border-radius:26px; z-index:2; pointer-events:none;"></div>
      <svg viewBox="0 0 595 90" style="position:absolute; left:0; bottom:155px; width:595px; height:85px; z-index:3; pointer-events:none;">
        <path d="M 0 55 L 285 55 C 345 55, 365 18, 430 18 L 595 18 L 595 90 L 0 90 Z" fill="${element}"/>
        <path d="M 0 55 L 285 55 C 345 55, 365 18, 430 18 L 595 18" fill="none" stroke="${accent}" stroke-width="3.5"/>
      </svg>
    `;
  }
  if (style === 'tpl_poster_vivid') {
    return `
      <div style="position:absolute; inset:0; background:linear-gradient(155deg, ${bg} 0%, #0f4db8 68%, ${element} 68%, ${element} 100%); z-index:1;"></div>
      <svg viewBox="0 0 595 500" style="position:absolute; top:0; left:0; width:595px; height:500px; z-index:2; pointer-events:none; opacity:0.16;">
        <path d="M-40 160 Q180 60 360 190 T640 120" fill="none" stroke="#ffffff" stroke-width="28"/>
        <path d="M-40 240 Q180 140 360 270 T640 200" fill="none" stroke="#ffffff" stroke-width="18"/>
      </svg>
    `;
  }
  if (style === 'tpl_poster_dark') {
    return `
      <div style="position:absolute; inset:0; background:radial-gradient(circle at 75% 25%, #163366 0%, ${bg} 70%); z-index:1;"></div>
      <svg viewBox="0 0 595 842" style="position:absolute; inset:0; width:595px; height:842px; z-index:2; pointer-events:none; opacity:0.2;">
        <polyline points="20,180 95,80 160,210 280,140 420,240 570,120" fill="none" stroke="${accent}" stroke-width="2"/>
        <circle cx="95" cy="80" r="6" fill="${accent}"/><circle cx="160" cy="210" r="5" fill="${accent}"/><circle cx="420" cy="240" r="6" fill="${accent}"/>
      </svg>
    `;
  }
  if (style === 'tpl_poster_premium') {
    return `
      <div style="position:absolute; inset:0; background:linear-gradient(155deg, ${bg} 0%, #f0f9ff 55%, #e0e7ff 100%); z-index:1;"></div>
      <svg viewBox="0 0 595 260" style="position:absolute; bottom:0; left:0; width:595px; height:260px; z-index:2; pointer-events:none;">
        <circle cx="75" cy="215" r="95" fill="#ffffff" opacity="0.72"/>
        <circle cx="215" cy="200" r="115" fill="#ffffff" opacity="0.82"/>
        <circle cx="380" cy="210" r="105" fill="#ffffff" opacity="0.76"/>
        <circle cx="535" cy="205" r="100" fill="#ffffff" opacity="0.82"/>
      </svg>
    `;
  }
  if (style === 'tpl_poster_emerald') {
    return `
      <div style="position:absolute; inset:0; background:${bg}; z-index:1;"></div>
      <svg viewBox="0 0 595 842" style="position:absolute; inset:0; width:595px; height:842px; z-index:2; pointer-events:none;">
        <polygon points="595,210 595,842 150,842" fill="${element}"/>
        <polygon points="595,335 595,842 260,842" fill="${accent}" opacity="0.45"/>
        <circle cx="520" cy="110" r="90" fill="${accent}" opacity="0.14"/>
      </svg>
    `;
  }
  if (style === 'tpl_poster_gold') {
    return `
      <div style="position:absolute; inset:0; background:radial-gradient(circle at 80% 18%, #26221b 0%, ${bg} 68%); z-index:1;"></div>
      <div style="position:absolute; inset:20px; border:1.5px solid ${element}75; pointer-events:none; z-index:2;"></div>
      <div style="position:absolute; inset:26px; border:1px solid ${element}30; pointer-events:none; z-index:2;"></div>
    `;
  }
  if (style === 'tpl_poster_coral') {
    return `
      <div style="position:absolute; inset:0; background:${bg}; z-index:1;"></div>
      <svg viewBox="0 0 595 842" style="position:absolute; inset:0; width:595px; height:842px; z-index:2; pointer-events:none;">
        <path d="M0 640 Q290 540 595 360 L595 842 L0 842 Z" fill="${element}" opacity="0.14"/>
        <circle cx="490" cy="640" r="220" fill="${accent}" opacity="0.24"/>
      </svg>
    `;
  }
  if (style === 'tpl_poster_royal') {
    return `
      <div style="position:absolute; inset:0; background:linear-gradient(155deg, #172554 0%, ${bg} 55%, #020617 100%); z-index:1;"></div>
      <svg viewBox="0 0 595 842" style="position:absolute; inset:0; width:595px; height:842px; z-index:2; pointer-events:none;">
        <circle cx="480" cy="240" r="190" fill="${element}" opacity="0.25"/>
        <circle cx="110" cy="680" r="160" fill="${accent}" opacity="0.14"/>
        <line x1="0" y1="295" x2="595" y2="175" stroke="${accent}" stroke-width="1.5" opacity="0.3"/>
      </svg>
    `;
  }

  // =========================================================================
  // 신규 16종 에디토리얼 · 럭셔리 스테이셔너리 · 건축 매거진 배경 레이어
  // (배경색 bg, 요소색 element, 강조색 accent 100% 실시간 연동!)
  // =========================================================================
  if (style === 'tpl_general_k') {
    return `
      <div style="position:absolute; inset:0; background:${bg}; z-index:1;"></div>
      <div style="position:absolute; inset:0; background-image:linear-gradient(to right, rgba(15,23,42,0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(15,23,42,0.045) 1px, transparent 1px); background-size:42px 42px; z-index:2; pointer-events:none;"></div>
      <div style="position:absolute; top:0; left:0; right:0; height:10px; background:linear-gradient(90deg, ${element} 0%, ${accent} 100%); z-index:3;"></div>
      <div style="position:absolute; top:275px; left:36px; right:36px; height:2px; background:${element}; z-index:3;"></div>
      <div style="position:absolute; bottom:0; left:0; right:0; height:255px; background:linear-gradient(180deg, ${element} 0%, #0f172a 100%); z-index:2;"></div>
      <div style="position:absolute; bottom:255px; left:0; right:0; height:5px; background:${accent}; z-index:3;"></div>
    `;
  }
  if (style === 'tpl_general_l') {
    return `
      <div style="position:absolute; inset:0; background:linear-gradient(155deg, ${bg} 0%, #e0e7ff 45%, #f5f3ff 75%, #dbeafe 100%); z-index:1;"></div>
      <div style="position:absolute; top:-90px; right:-70px; width:420px; height:420px; border-radius:50%; background:radial-gradient(circle, ${accent}45 0%, rgba(255,255,255,0) 70%); filter:blur(28px); z-index:2; pointer-events:none;"></div>
      <div style="position:absolute; bottom:110px; left:-90px; width:390px; height:390px; border-radius:50%; background:radial-gradient(circle, ${element}28 0%, rgba(255,255,255,0) 70%); filter:blur(32px); z-index:2; pointer-events:none;"></div>
      <div style="position:absolute; top:24px; left:24px; right:24px; bottom:24px; border:1.5px solid rgba(255,255,255,0.85); border-radius:24px; background:rgba(255,255,255,0.28); box-shadow:inset 0 1px 0 rgba(255,255,255,0.9); z-index:2; pointer-events:none;"></div>
    `;
  }
  if (style === 'tpl_corp_i') {
    return `
      <div style="position:absolute; inset:0; background:${bg}; z-index:1;"></div>
      <div style="position:absolute; top:0; left:0; bottom:0; width:14px; background:${element}; z-index:3;"></div>
      <div style="position:absolute; top:22px; left:30px; right:22px; bottom:22px; border:2px solid ${element}; z-index:2; pointer-events:none;"></div>
      <div style="position:absolute; top:29px; left:37px; right:29px; bottom:29px; border:1px solid ${accent}; z-index:2; pointer-events:none;"></div>
      <div style="position:absolute; bottom:0; left:14px; right:0; height:258px; background:${element}; z-index:2;"></div>
      <div style="position:absolute; bottom:258px; left:14px; right:0; height:4px; background:${accent}; z-index:3;"></div>
    `;
  }
  if (style === 'tpl_corp_j') {
    return `
      <div style="position:absolute; inset:0; background:${bg}; z-index:1;"></div>
      <div style="position:absolute; inset:0; background-image:repeating-linear-gradient(90deg, rgba(255,255,255,0.04) 0px, rgba(255,255,255,0.04) 1px, transparent 1px, transparent 18px); z-index:2; pointer-events:none;"></div>
      <div style="position:absolute; top:20px; left:20px; right:20px; bottom:20px; border:1px solid ${accent}70; z-index:2; pointer-events:none;"></div>
      <div style="position:absolute; top:20px; left:20px; width:36px; height:36px; border-top:3px solid ${accent}; border-left:3px solid ${accent}; z-index:3;"></div>
      <div style="position:absolute; top:20px; right:20px; width:36px; height:36px; border-top:3px solid ${accent}; border-right:3px solid ${accent}; z-index:3;"></div>
      <div style="position:absolute; bottom:0; left:0; right:0; height:255px; background:linear-gradient(180deg, rgba(9,19,34,0.88) 0%, #091322 100%); border-top:1px solid ${accent}50; z-index:2;"></div>
    `;
  }
  if (style === 'tpl_corp_k') {
    return `
      <div style="position:absolute; inset:0; background:${bg}; z-index:1;"></div>
      <div style="position:absolute; inset:0; background-image:radial-gradient(rgba(15,23,42,0.12) 1px, transparent 1px); background-size:20px 20px; opacity:0.55; z-index:2; pointer-events:none;"></div>
      <svg viewBox="0 0 595 842" style="position:absolute; inset:0; width:595px; height:842px; z-index:2; pointer-events:none;">
        <polygon points="395,0 595,0 595,310" fill="${element}" opacity="0.1"/>
        <polygon points="485,0 595,0 595,180" fill="${element}"/>
        <polygon points="468,0 485,0 595,180 595,205" fill="${accent}"/>
      </svg>
      <div style="position:absolute; bottom:0; left:0; right:0; height:250px; background:linear-gradient(180deg, #e2e8f0 0%, #cbd5e1 100%); border-top:3px solid ${element}; z-index:2;"></div>
    `;
  }
  if (style === 'tpl_corp_l') {
    return `
      <div style="position:absolute; inset:0; background:radial-gradient(circle at 75% 25%, ${element} 0%, ${bg} 72%); z-index:1;"></div>
      <div style="position:absolute; inset:22px; border:1.5px solid ${accent}90; z-index:2; pointer-events:none;"></div>
      <div style="position:absolute; inset:28px; border:1px solid ${accent}40; z-index:2; pointer-events:none;"></div>
      <svg viewBox="0 0 595 300" style="position:absolute; left:0; top:265px; width:595px; height:300px; z-index:2; pointer-events:none; opacity:0.22;">
        <circle cx="297" cy="150" r="118" fill="none" stroke="${accent}" stroke-width="1.5"/>
        <circle cx="297" cy="150" r="92" fill="none" stroke="${accent}" stroke-width="1" stroke-dasharray="4 6"/>
        <line x1="60" y1="150" x2="535" y2="150" stroke="${accent}" stroke-width="1"/>
      </svg>
      <div style="position:absolute; bottom:0; left:0; right:0; height:245px; background:rgba(8,22,18,0.72); border-top:1px solid ${accent}55; z-index:2;"></div>
    `;
  }
  if (style === 'tpl_corp_m') {
    return `
      <div style="position:absolute; inset:0; background:${bg}; z-index:1;"></div>
      <div style="position:absolute; top:0; left:36px; width:6px; height:180px; background:${element}; z-index:3;"></div>
      <div style="position:absolute; bottom:0; left:0; right:0; height:270px; background:${element}; z-index:2;"></div>
      <div style="position:absolute; bottom:270px; left:0; right:0; height:4px; background:${accent}; z-index:3;"></div>
      <div style="position:absolute; top:275px; left:36px; right:36px; height:1px; background:#e2e8f0; z-index:2;"></div>
    `;
  }
  if (style === 'tpl_fire_i') {
    return `
      <div style="position:absolute; inset:0; background:linear-gradient(180deg, ${bg} 0%, #dcebfb 67%, ${element} 67%, #122540 100%); z-index:1;"></div>
      <div style="position:absolute; top:0; left:0; right:0; height:67%; background-image:linear-gradient(to right, rgba(27,54,93,0.065) 1px, transparent 1px), linear-gradient(to bottom, rgba(27,54,93,0.065) 1px, transparent 1px); background-size:26px 26px; z-index:2; pointer-events:none;"></div>
      <!-- High-Precision Architectural CAD Elevation of Modern 2-Story Residence -->
      <svg viewBox="0 0 595 360" style="position:absolute; left:0; top:226px; width:595px; height:344px; z-index:3; pointer-events:none;">
        <!-- Subtle Drafting Dimension Lines & Crosshairs -->
        <g stroke="${element}" stroke-width="0.9" opacity="0.35" stroke-dasharray="4 4">
          <line x1="78" y1="74" x2="518" y2="74"/>
          <line x1="78" y1="64" x2="78" y2="335"/>
          <line x1="518" y1="64" x2="518" y2="335"/>
          <line x1="50" y1="145" x2="545" y2="145"/>
          <line x1="50" y1="242" x2="545" y2="242"/>
        </g>
        <!-- Drafting Corner Ticks -->
        <g stroke="${element}" stroke-width="1.4" opacity="0.55">
          <line x1="72" y1="74" x2="84" y2="74"/><line x1="78" y1="68" x2="78" y2="80"/>
          <line x1="512" y1="74" x2="524" y2="74"/><line x1="518" y1="68" x2="518" y2="80"/>
        </g>
        <!-- Soft Architectural Backdrop Trees -->
        <g opacity="0.88">
          <circle cx="98" cy="264" r="34" fill="#9bc2b8"/>
          <circle cx="118" cy="278" r="24" fill="#7aa89e"/>
          <line x1="98" y1="286" x2="98" y2="338" stroke="${element}" stroke-width="2.5"/>
          <circle cx="496" cy="252" r="38" fill="#9bc2b8"/>
          <circle cx="476" cy="276" r="26" fill="#7aa89e"/>
          <line x1="496" y1="278" x2="496" y2="338" stroke="${element}" stroke-width="2.5"/>
        </g>
        <!-- Modern 2-Story Residence Main Structure -->
        <!-- Left Wing (1F & Garage) -->
        <rect x="118" y="218" width="142" height="120" fill="#ffffff" stroke="${element}" stroke-width="2.6"/>
        <rect x="112" y="208" width="154" height="12" fill="${element}"/>
        <!-- Wide Horizontal Slatted Garage / Living Window -->
        <rect x="136" y="248" width="98" height="90" fill="#f1f5f9" stroke="${element}" stroke-width="2"/>
        <g stroke="${element}" stroke-width="1.2" opacity="0.45">
          <line x1="136" y1="266" x2="234" y2="266"/><line x1="136" y1="284" x2="234" y2="284"/>
          <line x1="136" y1="302" x2="234" y2="302"/><line x1="136" y1="320" x2="234" y2="320"/>
        </g>
        <!-- Main Center-Right 2-Story Volume -->
        <rect x="252" y="142" width="218" height="196" fill="#ffffff" stroke="${element}" stroke-width="2.8"/>
        <!-- Sloped Architectural Roof + Overhang -->
        <polygon points="236,146 361,82 486,146" fill="${element}"/>
        <polygon points="256,142 361,91 466,142" fill="#2c4e7c"/>
        <!-- Chimney -->
        <rect x="418" y="88" width="24" height="42" fill="${element}"/>
        <!-- 2nd Floor Cantilevered Balcony & Glass Railing -->
        <rect x="272" y="160" width="178" height="72" fill="#d6ebfa" stroke="${element}" stroke-width="2.2"/>
        <line x1="331" y1="160" x2="331" y2="232" stroke="${element}" stroke-width="2"/>
        <line x1="391" y1="160" x2="391" y2="232" stroke="${element}" stroke-width="2"/>
        <!-- Window Glass Diagonal Reflection -->
        <polygon points="278,164 308,164 282,226 274,226" fill="#ffffff" opacity="0.55"/>
        <polygon points="398,164 426,164 402,226 394,226" fill="#ffffff" opacity="0.55"/>
        <!-- Balcony Slab & Horizontal Rail -->
        <rect x="242" y="232" width="238" height="9" fill="${element}"/>
        <rect x="266" y="212" width="190" height="20" fill="#ffffff" fill-opacity="0.35" stroke="${element}" stroke-width="1.6"/>
        <!-- 1st Floor Entrance Door & Warm Lit Living Window -->
        <rect x="276" y="262" width="48" height="76" fill="${accent}" stroke="${element}" stroke-width="2.4"/>
        <circle cx="314" cy="302" r="3" fill="#ffffff"/>
        <rect x="344" y="260" width="106" height="58" fill="#fef3c7" stroke="${element}" stroke-width="2.2"/>
        <line x1="397" y1="260" x2="397" y2="318" stroke="${element}" stroke-width="2"/>
        <!-- Protective Floating Orange Safety Shield Emblem at Roof Peak -->
        <g transform="translate(337, 46)">
          <path d="M24 0 L46 8 L44 26 C42 38 33 46 24 50 C15 46 6 38 4 26 L2 8 Z" fill="${accent}" stroke="#ffffff" stroke-width="3"/>
          <polyline points="15,25 22,32 34,18" fill="none" stroke="#ffffff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
        </g>
        <!-- Ground Horizon Line -->
        <line x1="40" y1="338" x2="555" y2="338" stroke="${element}" stroke-width="3"/>
      </svg>
    `;
  }
  if (style === 'tpl_fire_j') {
    return `
      <div style="position:absolute; inset:0; background:linear-gradient(180deg, ${bg} 0%, ${bg} 67%, #3c2a21 67%, #2b1e17 100%); z-index:1;"></div>
      <!-- Editorial Sunlit Terracotta Arch Framing Modern Townhouse & Boutique Cafe Row -->
      <svg viewBox="0 0 595 360" style="position:absolute; left:0; top:224px; width:595px; height:346px; z-index:2; pointer-events:none;">
        <defs>
          <clipPath id="${idPrefix}_fireJArch"><path d="M108 340 L108 165 A189 155 0 0 1 487 165 L487 340 Z"/></clipPath>
        </defs>
        <!-- Outer Fine Arch Accent -->
        <path d="M98 340 L98 162 A199 164 0 0 1 497 162 L497 340" fill="none" stroke="${element}" stroke-width="1.8" opacity="0.45"/>
        <!-- Inner Warm Arch Sky -->
        <path d="M108 340 L108 165 A189 155 0 0 1 487 165 L487 340 Z" fill="#f3dfc9"/>
        <g clip-path="url(#${idPrefix}_fireJArch)">
          <!-- Warm Sun Disc -->
          <circle cx="385" cy="96" r="34" fill="#f7b277" opacity="0.7"/>
          <!-- Distant Terracotta Hills -->
          <path d="M90 250 Q210 205 330 245 T510 230 L510 340 L90 340 Z" fill="#e6c4a8" opacity="0.6"/>
          <!-- Left Townhouse (Warm Cream Facade + Terracotta Roof) -->
          <polygon points="122,190 185,146 248,190" fill="${element}" stroke="#2b1e17" stroke-width="2.2"/>
          <rect x="132" y="190" width="106" height="150" fill="#fffaf3" stroke="#2b1e17" stroke-width="2.2"/>
          <!-- Arched Windows Left Building -->
          <path d="M150 236 L150 218 A12 12 0 0 1 174 218 L174 236 Z" fill="#f5c278" stroke="#2b1e17" stroke-width="1.8"/>
          <path d="M196 236 L196 218 A12 12 0 0 1 220 218 L220 236 Z" fill="#f5c278" stroke="#2b1e17" stroke-width="1.8"/>
          <!-- Striped Boutique Awning Left -->
          <polygon points="134,264 236,264 242,282 128,282" fill="${element}" stroke="#2b1e17" stroke-width="1.8"/>
          <g fill="#fffaf3">
            <rect x="148" y="265" width="14" height="16"/><rect x="178" y="265" width="14" height="16"/><rect x="208" y="265" width="14" height="16"/>
          </g>
          <rect x="148" y="282" width="74" height="58" fill="#fde4b8" stroke="#2b1e17" stroke-width="1.8"/>
          <line x1="185" y1="282" x2="185" y2="340" stroke="#2b1e17" stroke-width="1.8"/>

          <!-- Center-Right Tall Modern Brick Villa -->
          <polygon points="236,158 326,108 416,158" fill="#8f3d21" stroke="#2b1e17" stroke-width="2.4"/>
          <rect x="248" y="158" width="156" height="182" fill="#e89a72" stroke="#2b1e17" stroke-width="2.4"/>
          <!-- Masonry Horizontal Lines -->
          <g stroke="#c85a32" stroke-width="1" opacity="0.45">
            <line x1="248" y1="215" x2="404" y2="215"/><line x1="248" y1="272" x2="404" y2="272"/>
          </g>
          <!-- 3rd Floor Arched Windows -->
          <path d="M270 206 L270 184 A14 14 0 0 1 298 184 L298 206 Z" fill="#fef3c7" stroke="#2b1e17" stroke-width="2"/>
          <path d="M312 206 L312 184 A14 14 0 0 1 340 184 L340 206 Z" fill="#fef3c7" stroke="#2b1e17" stroke-width="2"/>
          <path d="M354 206 L354 184 A14 14 0 0 1 382 184 L382 206 Z" fill="#fef3c7" stroke="#2b1e17" stroke-width="2"/>
          <!-- 2nd Floor French Balcony -->
          <rect x="272" y="226" width="44" height="44" fill="#fef3c7" stroke="#2b1e17" stroke-width="2"/>
          <rect x="336" y="226" width="44" height="44" fill="#fef3c7" stroke="#2b1e17" stroke-width="2"/>
          <rect x="264" y="256" width="124" height="14" fill="none" stroke="#2b1e17" stroke-width="2"/>
          <!-- Ground Floor Arched Entry Door -->
          <path d="M306 340 L306 300 A20 20 0 0 1 346 300 L346 340 Z" fill="#3c2a21" stroke="#2b1e17" stroke-width="2.2"/>
          <rect x="264" y="290" width="28" height="32" fill="#fef3c7" stroke="#2b1e17" stroke-width="1.8"/>
          <rect x="360" y="290" width="28" height="32" fill="#fef3c7" stroke="#2b1e17" stroke-width="1.8"/>

          <!-- Mediterranean Cypress Trees Right & Left -->
          <ellipse cx="436" cy="264" rx="18" ry="56" fill="#5b7556" stroke="#2b1e17" stroke-width="2"/>
          <line x1="436" y1="296" x2="436" y2="340" stroke="#2b1e17" stroke-width="2.5"/>
          <ellipse cx="464" cy="284" rx="14" ry="40" fill="#738f6d" stroke="#2b1e17" stroke-width="2"/>
          <line x1="464" y1="308" x2="464" y2="340" stroke="#2b1e17" stroke-width="2.2"/>
        </g>
        <!-- Crisp Baseline -->
        <line x1="70" y1="340" x2="525" y2="340" stroke="${element}" stroke-width="4"/>
      </svg>
    `;
  }
  if (style === 'tpl_fire_k') {
    return `
      <div style="position:absolute; inset:0; background:linear-gradient(180deg, #1b2434 0%, ${bg} 66%, #0c1118 66%, #090d13 100%); z-index:1;"></div>
      <!-- Prestigious Illuminated Night Landmark Towers & Commercial Property Skyline -->
      <svg viewBox="0 0 595 380" style="position:absolute; left:0; top:200px; width:595px; height:365px; z-index:2; pointer-events:none;">
        <defs>
          <radialGradient id="${idPrefix}_cityGlow" cx="50%" cy="88%" r="55%">
            <stop offset="0%" stop-color="${element}" stop-opacity="0.34"/>
            <stop offset="100%" stop-color="${element}" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="${idPrefix}_goldBeam" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stop-color="${element}" stop-opacity="0.32"/>
            <stop offset="100%" stop-color="${element}" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <!-- Subtle Golden Horizon Atmosphere -->
        <rect x="0" y="60" width="595" height="305" fill="url(#${idPrefix}_cityGlow)"/>
        <!-- Architectural Light Beams -->
        <polygon points="150,360 220,40 270,40 205,360" fill="url(#${idPrefix}_goldBeam)"/>
        <polygon points="395,360 455,55 495,55 440,360" fill="url(#${idPrefix}_goldBeam)"/>
        <!-- Far Background Skyline -->
        <g fill="#222e42" stroke="#334561" stroke-width="1">
          <rect x="38" y="185" width="54" height="175"/>
          <rect x="102" y="142" width="66" height="218"/>
          <rect x="424" y="152" width="68" height="208"/>
          <rect x="502" y="196" width="54" height="164"/>
        </g>
        <!-- Midground Glass Tower Left -->
        <rect x="136" y="112" width="92" height="248" fill="#1e2a3d" stroke="#475b78" stroke-width="1.6"/>
        <g fill="${element}" opacity="0.72">
          <rect x="150" y="130" width="22" height="6"/><rect x="188" y="130" width="26" height="6"/>
          <rect x="150" y="152" width="64" height="5" opacity="0.4"/>
          <rect x="150" y="174" width="34" height="6"/><rect x="196" y="174" width="18" height="6"/>
          <rect x="150" y="196" width="64" height="5" opacity="0.35"/>
          <rect x="150" y="218" width="26" height="6"/><rect x="184" y="218" width="30" height="6"/>
          <rect x="150" y="262" width="64" height="6" opacity="0.65"/>
        </g>
        <!-- Hero Central Landmark Spire Tower -->
        <line x1="297" y1="22" x2="297" y2="68" stroke="${accent}" stroke-width="2.2"/>
        <polygon points="244,86 297,56 350,86" fill="#2c3e59" stroke="${element}" stroke-width="1.8"/>
        <rect x="244" y="86" width="106" height="274" fill="#25344d" stroke="${element}" stroke-width="1.8"/>
        <!-- Curtain Wall Vertical Mullions -->
        <g stroke="#3d5273" stroke-width="1.2">
          <line x1="265" y1="86" x2="265" y2="360"/><line x1="286" y1="86" x2="286" y2="360"/>
          <line x1="308" y1="86" x2="308" y2="360"/><line x1="329" y1="86" x2="329" y2="360"/>
        </g>
        <!-- Glowing Executive Floors -->
        <g fill="${accent}">
          <rect x="252" y="102" width="90" height="7" opacity="0.9"/>
          <rect x="252" y="126" width="48" height="6" opacity="0.75"/><rect x="312" y="126" width="30" height="6" opacity="0.5"/>
          <rect x="252" y="150" width="90" height="6" opacity="0.45"/>
          <rect x="252" y="174" width="34" height="6" opacity="0.85"/><rect x="294" y="174" width="48" height="6" opacity="0.85"/>
          <rect x="252" y="198" width="90" height="6" opacity="0.6"/>
          <rect x="252" y="222" width="58" height="6" opacity="0.8"/>
          <rect x="252" y="246" width="90" height="6" opacity="0.35"/>
          <rect x="252" y="270" width="42" height="6" opacity="0.75"/><rect x="304" y="270" width="38" height="6" opacity="0.75"/>
          <rect x="252" y="294" width="90" height="7" opacity="0.85"/>
        </g>
        <!-- Midground Modern Commercial Tower Right -->
        <polygon points="366,128 456,104 456,360 366,360" fill="#1e2a3d" stroke="#475b78" stroke-width="1.6"/>
        <g fill="${element}" opacity="0.75">
          <rect x="378" y="142" width="66" height="5"/><rect x="378" y="164" width="40" height="5"/>
          <rect x="378" y="186" width="66" height="5" opacity="0.45"/><rect x="378" y="208" width="52" height="5"/>
          <rect x="378" y="230" width="66" height="5" opacity="0.6"/><rect x="378" y="252" width="36" height="5"/>
          <rect x="378" y="274" width="66" height="5" opacity="0.8"/>
        </g>
        <!-- Metallic Gold Horizon Accent Line -->
        <line x1="0" y1="360" x2="595" y2="360" stroke="${element}" stroke-width="3.5"/>
      </svg>
    `;
  }
  if (style === 'tpl_fire_l') {
    return `
      <div style="position:absolute; inset:0; background:linear-gradient(180deg, ${bg} 0%, ${bg} 45%, #164036 45%, #164036 51%, ${element} 51%, #143d33 100%); z-index:1;"></div>
      <!-- Centered Circular Sunlit Forest-Meadow Home Medallion (Echoing Reference Style!) -->
      <svg viewBox="0 0 360 360" style="position:absolute; left:50%; top:222px; transform:translateX(-50%); width:328px; height:328px; z-index:2; pointer-events:none; filter:drop-shadow(0 14px 28px rgba(15,23,42,0.18));">
        <defs>
          <clipPath id="${idPrefix}_homeCircle"><circle cx="180" cy="180" r="158"/></clipPath>
        </defs>
        <circle cx="180" cy="180" r="164" fill="#ffffff"/>
        <g clip-path="url(#${idPrefix}_homeCircle)">
          <!-- Soft Morning Sky -->
          <rect width="360" height="360" fill="#e6f2ec"/>
          <circle cx="242" cy="92" r="32" fill="#fde68a" opacity="0.9"/>
          <!-- Rolling Distant Hills -->
          <path d="M0 218 Q95 168 195 205 T360 192 L360 360 L0 360 Z" fill="#9bc2b3"/>
          <path d="M0 242 Q125 210 240 238 T360 228 L360 360 L0 360 Z" fill="#5e9482"/>
          <!-- Layered Forest Pine & Round Trees Behind Home -->
          <g fill="#23574a">
            <polygon points="32,248 64,148 96,248"/>
            <polygon points="62,250 92,164 122,250" fill="#1b473c"/>
            <polygon points="246,248 278,150 310,248"/>
            <polygon points="274,252 308,166 342,252" fill="#1b473c"/>
          </g>
          <!-- Winding Warm Stone Pathway -->
          <path d="M164 252 Q178 292 138 358 L224 358 Q194 294 196 252 Z" fill="#f3ead8"/>
          <!-- Charming Gabled Courtyard Home -->
          <!-- Roof & Chimney -->
          <rect x="218" y="138" width="18" height="38" fill="#1b473c"/>
          <polygon points="104,192 180,132 256,192" fill="#193d34" stroke="#ffffff" stroke-width="2.5" stroke-linejoin="round"/>
          <!-- Cream House Walls -->
          <rect x="118" y="190" width="124" height="68" fill="#fcfaf2" stroke="#193d34" stroke-width="2.5"/>
          <!-- Warm Glowing Windows & Arched Entry Door -->
          <path d="M166 258 L166 226 A14 14 0 0 1 194 226 L194 258 Z" fill="#c87d4b" stroke="#193d34" stroke-width="2"/>
          <rect x="130" y="206" width="24" height="24" rx="2" fill="#fde68a" stroke="#193d34" stroke-width="2"/>
          <line x1="142" y1="206" x2="142" y2="230" stroke="#193d34" stroke-width="1.5"/>
          <line x1="130" y1="218" x2="154" y2="218" stroke="#193d34" stroke-width="1.5"/>
          <rect x="206" y="206" width="24" height="24" rx="2" fill="#fde68a" stroke="#193d34" stroke-width="2"/>
          <line x1="218" y1="206" x2="218" y2="230" stroke="#193d34" stroke-width="1.5"/>
          <line x1="206" y1="218" x2="230" y2="218" stroke="#193d34" stroke-width="1.5"/>
          <!-- Attic Round Window -->
          <circle cx="180" cy="166" r="10" fill="#fde68a" stroke="#ffffff" stroke-width="2"/>
          <!-- Foreground Garden Bushes -->
          <circle cx="114" cy="254" r="18" fill="#2d6a5a"/>
          <circle cx="246" cy="254" r="18" fill="#2d6a5a"/>
          <circle cx="96" cy="260" r="14" fill="#3f8573"/>
          <circle cx="264" cy="260" r="14" fill="#3f8573"/>
        </g>
        <circle cx="180" cy="180" r="158" fill="none" stroke="${accent}" stroke-width="2.5" opacity="0.65"/>
      </svg>
    `;
  }
  if (style === 'tpl_pet_i') {
    return `
      <div style="position:absolute; inset:0; background:${bg}; z-index:1;"></div>
      <div style="position:absolute; top:-80px; right:-80px; width:360px; height:360px; border-radius:50%; background:${accent}25; z-index:2; pointer-events:none;"></div>
      <div style="position:absolute; top:265px; left:28px; right:28px; height:285px; border-radius:26px; background:#ffffff; border:2px solid ${element}30; box-shadow:0 12px 30px rgba(217,107,67,0.08); z-index:2; pointer-events:none;"></div>
      <div style="position:absolute; bottom:0; left:0; right:0; height:255px; background:linear-gradient(180deg, #fae3d0 0%, #f5d4ba 100%); border-top:3px solid ${element}55; z-index:2;"></div>
    `;
  }
  if (style === 'tpl_pet_j') {
    return `
      <div style="position:absolute; inset:0; background:linear-gradient(180deg, ${bg} 0%, #ecfdf5 68%, #c7eadb 68%, #b3e2ce 100%); z-index:1;"></div>
      <div style="position:absolute; top:24px; left:24px; right:24px; height:510px; border-radius:180px 180px 24px 24px; border:2px dashed ${element}45; z-index:2; pointer-events:none;"></div>
      <div style="position:absolute; top:280px; right:36px; width:140px; height:140px; border-radius:50%; background:${accent}24; z-index:2; pointer-events:none;"></div>
    `;
  }
  if (style === 'tpl_baby_i') {
    return `
      <div style="position:absolute; inset:0; background:linear-gradient(180deg, ${bg} 0%, #fff7f8 68%, #f8dde3 68%, #f2cfd7 100%); z-index:1;"></div>
      <div style="position:absolute; inset:20px; border:2px solid ${accent}85; border-radius:24px; z-index:2; pointer-events:none;"></div>
      <div style="position:absolute; inset:28px; border:1px dashed ${element}60; border-radius:18px; z-index:2; pointer-events:none;"></div>
      <div style="position:absolute; top:290px; left:50%; transform:translateX(-50%); width:230px; height:230px; border-radius:50%; background:radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0) 72%); z-index:2; pointer-events:none;"></div>
    `;
  }
  if (style === 'tpl_baby_j') {
    return `
      <div style="position:absolute; inset:0; background:linear-gradient(180deg, ${bg} 0%, #fefce8 67%, #cfe8fb 67%, #b8dcf7 100%); z-index:1;"></div>
      <svg viewBox="0 0 595 160" style="position:absolute; left:0; top:485px; width:595px; height:110px; z-index:2; pointer-events:none;">
        <path d="M0 70 Q150 15 300 65 T595 55 L595 160 L0 160 Z" fill="#cfe8fb"/>
      </svg>
      <div style="position:absolute; top:275px; left:28px; right:28px; height:245px; border-radius:20px; background:rgba(255,255,255,0.78); border:1.5px solid ${element}28; z-index:2; pointer-events:none;"></div>
    `;
  }
  if (style === 'tpl_poster_minimal') {
    return `
      <div style="position:absolute; inset:0; background:${bg}; z-index:1;"></div>
      <div style="position:absolute; top:0; left:0; width:100%; height:10px; background:${element}; z-index:3;"></div>
      <div style="position:absolute; top:265px; left:38px; right:38px; height:1.5px; background:#0f172a; z-index:2;"></div>
      <div style="position:absolute; top:290px; right:0; width:275px; height:510px; background:linear-gradient(180deg, #eff6ff 0%, #dbeafe 100%); border-radius:140px 0 0 0; z-index:2; pointer-events:none;"></div>
    `;
  }
  return '';
}

let activeCompleteCategory = "all";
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
  showHeadline: true,
  showClient: true,
  photoShape: 'cutout',       // 'cutout' (누끼 자유형) | 'circle' (원형 프로필) | 'square' (사각 액자)
  headlineMode: 'font',       // 'font' (기본 폰트) | 'effect' (연출 스타일)
  headlineFont: 'pretendard',
  headlineEffect: 'A-1',
  headlineScriptText: 'Premium',
  headlineSecondColor: '', // 비어있으면 테마 기본 포인트색(#0284c7) 자동 연동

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

  // 3-2. 정보박스 (박스형 B-1~B-10 / 체크리스트형 C-0~C-3)
  showSummaryBox: true,
  infoBoxMode: 'checklist',
  infoBoxStyle: 'B-1',
  checklistStyle: 'C-0',
  infoBoxAccentColor: '', // 비어있으면 테마 기본 포인트색 자동 연동
  infoBoxBgColor: '',     // 비어있으면 기본값 자동 적용
  infoBoxTextColor: '',   // 비어있으면 기본값 자동 적용
  infoBoxItems: '보험사 출신 | 손해사정 경력\n후유장해 판정 | 수십 건 경험\n진단비 수령 | 노하우 보유\n실손·수술비 | 보장 완벽 점검',
  infoBoxSubTitle: '12년차 보험전문가',
  infoBoxHighlight: '내 보험, 지금 진단 받아보세요!',
  summaryItems: '보험사 출신 손해사정 경력\n후유장해 판정 수십 건 경험\n실손 및 진단비 수령 노하우 보유',
  summarySize: 15,
  summaryCheckColor: '',  // 비어있으면 테마 기본 포인트색 자동 연동

  // 4. 설계사 정보 & 하단 프로필 바 (카테고리 D)
  showPlanner: true,
  plannerName: '설계사',
  plannerRole: '수석 컨설턴트',
  plannerPhone: '010-1234-5678',
  plannerOrg: '위라클 파이낸셜',
  profileBarStyle: 'D-0',
  profileBgColor: '',     // 비어있으면 기본값(#0f172a 또는 D-1 화이트) 자동 적용
  profileAccentColor: '', // 비어있으면 테마 기본 포인트색 자동 연동
  profileTextColor: '',   // 비어있으면 기본값 자동 적용
  plannerEmail: 'weracle@gmail.com',
  plannerTags: '무료상담, 친절상담, 전국출장OK',
  plannerNotice: '본 보장분석 보고서는 고객님의 보험증권 및 가입내역을 바탕으로 작성된 참고자료입니다.',

  // 5. 사진 & 로고
  showPhoto: true,
  photoUrl: getCleanSuitSvgUrl(),
  photoSize: 100, // 40 ~ 240 (틀/전체 크기)
  photoFlip: false,
  photoOffsetX: 0, // -120 ~ 120 (틀 안 사진 가로 이동 px)
  photoOffsetY: 0, // -120 ~ 120 (틀 안 사진 세로 이동 px)
  photoZoom: 100,  // 50 ~ 260 (틀 안 사진 확대/축소 %)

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
  hiddenButtons: [],

  // 5. 상담 시간 & 예약 안내
  hoursText: '상담 가능 시간: 09:00 ~ 24:00 (연중무휴)',
  noticeDetail: '부재중일 경우 문자나 오픈카카오톡을 남겨주시면 가장 신속히 보장 진단 및 피드백을 전달해 드리겠습니다.',
  consultBtnText: '보험 상담 예약하기'
};

let cardState = JSON.parse(JSON.stringify(DEFAULT_CARD_TEMPLATE));


// -------------------------------------------------------------------------
// Digital Card State Update Functions (Preserve Drawer Scroll)
// -------------------------------------------------------------------------


function normalizeUploadedLogoDataUrlToStudioSpec(rawDataUrl, maxW = 500, maxH = 220) {
  return new Promise((resolve) => {
    if (!rawDataUrl) return resolve('');
    const img = new Image();
    img.onload = () => {
      try {
        const origW = img.naturalWidth || img.width || 1;
        const origH = img.naturalHeight || img.height || 1;
        const workScale = Math.min(1, 1200 / Math.max(origW, origH));
        const w = Math.max(1, Math.round(origW * workScale));
        const h = Math.max(1, Math.round(origH * workScale));

        const srcCanvas = document.createElement('canvas');
        srcCanvas.width = w;
        srcCanvas.height = h;
        const sctx = srcCanvas.getContext('2d', { willReadFrequently: true });
        sctx.imageSmoothingEnabled = true;
        sctx.imageSmoothingQuality = 'high';
        sctx.clearRect(0, 0, w, h);
        sctx.drawImage(img, 0, 0, w, h);

        let sx = 0, sy = 0, sw = w, sh = h;
        try {
          const data = sctx.getImageData(0, 0, w, h).data;
          let hasTransparentEdge = false;
          for (let x = 0; x < w; x++) {
            if (data[x * 4 + 3] <= 8 || data[((h - 1) * w + x) * 4 + 3] <= 8) {
              hasTransparentEdge = true;
              break;
            }
          }
          if (!hasTransparentEdge) {
            for (let y = 0; y < h; y++) {
              if (data[(y * w) * 4 + 3] <= 8 || data[(y * w + (w - 1)) * 4 + 3] <= 8) {
                hasTransparentEdge = true;
                break;
              }
            }
          }

          let minX = w, minY = h, maxX = -1, maxY = -1;
          if (hasTransparentEdge) {
            for (let y = 0; y < h; y++) {
              const row = y * w * 4;
              for (let x = 0; x < w; x++) {
                if (data[row + x * 4 + 3] > 8) {
                  if (x < minX) minX = x;
                  if (y < minY) minY = y;
                  if (x > maxX) maxX = x;
                  if (y > maxY) maxY = y;
                }
              }
            }
          } else {
            const corners = [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]];
            const allWhite = corners.every(([cx, cy]) => {
              const off = (cy * w + cx) * 4;
              return data[off] >= 244 && data[off + 1] >= 244 && data[off + 2] >= 244 && data[off + 3] >= 245;
            });
            if (allWhite) {
              for (let y = 0; y < h; y++) {
                const row = y * w * 4;
                for (let x = 0; x < w; x++) {
                  const off = row + x * 4;
                  if (data[off] < 238 || data[off + 1] < 238 || data[off + 2] < 238) {
                    if (x < minX) minX = x;
                    if (y < minY) minY = y;
                    if (x > maxX) maxX = x;
                    if (y > maxY) maxY = y;
                  }
                }
              }
              if (maxX >= minX && maxY >= minY) {
                const ratio = ((maxX - minX + 1) * (maxY - minY + 1)) / (w * h);
                if (ratio < 0.03 || ratio > 0.94) {
                  minX = w; maxX = -1;
                }
              }
            }
          }

          if (maxX >= minX && maxY >= minY) {
            const cw = maxX - minX + 1;
            const ch = maxY - minY + 1;
            const pad = Math.max(2, Math.round(Math.max(cw, ch) * 0.015));
            sx = Math.max(0, minX - pad);
            sy = Math.max(0, minY - pad);
            sw = Math.min(w - sx, cw + pad * 2);
            sh = Math.min(h - sy, ch + pad * 2);
          }
        } catch (e) {}

        let outW = sw;
        let outH = sh;
        if (outW > maxW) { outH = Math.round(outH * (maxW / outW)); outW = maxW; }
        if (outH > maxH) { outW = Math.round(outW * (maxH / outH)); outH = maxH; }

        const out = document.createElement('canvas');
        out.width = Math.max(1, outW);
        out.height = Math.max(1, outH);
        const octx = out.getContext('2d');
        octx.imageSmoothingEnabled = true;
        octx.imageSmoothingQuality = 'high';
        octx.drawImage(srcCanvas, sx, sy, sw, sh, 0, 0, out.width, out.height);
        resolve(out.toDataURL('image/png'));
      } catch (err) {
        resolve(rawDataUrl);
      }
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

function handleCardLogoUpload(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async function(e) {
    const dataUrl = await normalizeUploadedLogoDataUrlToStudioSpec(e.target.result, 500, 220);
    cardState.logoUrl = dataUrl;
    cardState.showLogo = true;
    renderToolDrawer();
    renderCardCanvas();
    showToast('회사 로고가 스튜디오 표준 규격으로 최적화되어 반영되었습니다.');
    if (typeof uploadVaultImageToStorage === 'function') {
      uploadVaultImageToStorage(dataUrl, 'logo').then((url) => {
        if (url && cardState.logoUrl === dataUrl) {
          cardState.logoUrl = url;
        }
      }).catch(() => {});
    }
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
  // 사진 위치 이동/드래그 시 자동 강제 확대(최대 165%) 방지 — 사용자가 직접 배율을 조절할 때만 확대 적용
  return;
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
    cardState.photoFitMode = 'original';
    cardState.photoZoom = 100;
    cardState.photoPosX = 50;
    cardState.photoPosY = 15;
    renderToolDrawer();
    renderCardCanvas();
    showToast('프로필 사진이 원본 비율 그대로 반영되었습니다.');
    if (typeof uploadVaultImageToStorage === 'function') {
      uploadVaultImageToStorage(file, 'avatar').then((url) => {
        if (url && cardState.avatarUrl === dataUrl) {
          cardState.avatarUrl = url;
        }
      }).catch(() => {});
    }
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

function isCardButtonHidden(c, btnId) {
  const hidden = (c && Array.isArray(c.hiddenButtons)) ? c.hiddenButtons : [];
  return hidden.includes(btnId);
}

function toggleCardButtonVisibility(btnId, hide) {
  if (!Array.isArray(cardState.hiddenButtons)) cardState.hiddenButtons = [];
  const idx = cardState.hiddenButtons.indexOf(btnId);
  if (hide) {
    if (idx === -1) cardState.hiddenButtons.push(btnId);
  } else {
    if (idx !== -1) cardState.hiddenButtons.splice(idx, 1);
  }
  const drawerBody = document.querySelector('#toolDrawer .drawer-body');
  const savedScroll = drawerBody ? drawerBody.scrollTop : 0;
  renderCardCanvas();
  renderToolDrawer();
  const newBody = document.querySelector('#toolDrawer .drawer-body');
  if (newBody) newBody.scrollTop = savedScroll;
  if (typeof showToast === 'function') {
    showToast(hide ? '버튼이 삭제되었습니다. 아래에서 언제든 다시 추가할 수 있습니다.' : '버튼이 다시 추가되었습니다.');
  }
}

function restoreAllCardButtons() {
  cardState.hiddenButtons = [];
  const drawerBody = document.querySelector('#toolDrawer .drawer-body');
  const savedScroll = drawerBody ? drawerBody.scrollTop : 0;
  renderCardCanvas();
  renderToolDrawer();
  const newBody = document.querySelector('#toolDrawer .drawer-body');
  if (newBody) newBody.scrollTop = savedScroll;
  if (typeof showToast === 'function') showToast('삭제된 버튼이 모두 복원되었습니다.');
}

function updateCardTags(tagsStr) {
  cardState.tags = tagsStr.split(',').map(t => t.trim().replace(/^#/, '')).filter(Boolean);
  renderCardCanvas();
}

let __isSavingCardVault = false;
async function saveCardToVault() {
  if (__isSavingCardVault) return;
  __isSavingCardVault = true;
  try {
    const list = (typeof getCardVault === 'function')
      ? getCardVault()
      : (JSON.parse(localStorage.getItem('weracle_card_vault_v2') || '[]'));
    const item = {
      id: 'card_' + Date.now(),
      savedAt: new Date().toISOString(),
      name: cardState.name || '디지털명함',
      title: cardState.officialTitle || '수석 컨설턴트',
      designId: cardState.cardDesignId,
      state: JSON.parse(JSON.stringify(cardState))
    };
    const isHeavy = (v) => typeof v === 'string' && v.startsWith('data:image/') && !v.startsWith('data:image/svg+xml') && v.length >= 12000;
    if (isHeavy(item.state.avatarUrl) || isHeavy(item.state.logoUrl)) {
      showToast('이미지를 클라우드에 최적화 저장 중입니다...');
    }
    list.unshift(item);
    if (typeof setActiveCard === 'function') { setActiveCard(item.id); }

    if (typeof saveCardVaultSmart === 'function') {
      const res = await saveCardVaultSmart(list);
      if (item.state.avatarUrl && !item.state.avatarUrl.startsWith('data:image/')) cardState.avatarUrl = item.state.avatarUrl;
      if (item.state.logoUrl && !item.state.logoUrl.startsWith('data:image/')) cardState.logoUrl = item.state.logoUrl;
      showToast((res && res.ok) ? '디지털명함이 보관함에 안전하게 저장되었습니다.' : '디지털명함이 임시 저장되었습니다. 네트워크 상태를 확인해 주세요.');
    } else if (typeof saveCardVaultToCloud === 'function') {
      await saveCardVaultToCloud(list);
      showToast('디지털명함이 보관함에 안전하게 저장되었습니다.');
    } else {
      localStorage.setItem('weracle_card_vault_v2', JSON.stringify(list));
      showToast('디지털명함이 보관함에 안전하게 저장되었습니다.');
    }
    if (typeof window.weracleTrackService === 'function') {
      window.weracleTrackService('studio_save_card', '디자인 스튜디오 · 디지털 명함 저장', { page_key: 'studio', page_label: '디자인 스튜디오' });
    }
    if (currentTool === 'vault') renderToolDrawer();
  } catch (e) {
    console.error('[Studio] saveCardToVault error:', e);
    showToast('저장 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.');
  } finally {
    __isSavingCardVault = false;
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
// Automatically pulls registered Profile, Logo, and Photo from My Page / localStorage / Supabase
// =========================================================================
function isLegacySampleLogoUrl(url) {
  if (!url || typeof url !== 'string') return true;
  const u = url.trim();
  if (u.length < 10) return true;
  return u.includes('560fa4f67c898.png') || u.includes('RpZJnfxq');
}

function isLegacySampleAvatarUrl(url) {
  if (!url || typeof url !== 'string') return true;
  const u = url.trim();
  if (u.length < 10) return true;
  return u.includes('dicebear.com') || u.includes('consultant_model.jpg');
}

function getMyPageRegisteredData() {
  let prof = {};

  // 1. Check parent window & current window profile (live My Page session)
  try {
    if (window.parent && window.parent !== window) {
      if (window.parent.currentProfile) Object.assign(prof, window.parent.currentProfile);
      else if (window.parent.currentUser && window.parent.currentUser.user_metadata) {
        Object.assign(prof, window.parent.currentUser.user_metadata);
      }
    }
  } catch(e) {}
  try {
    if (window.currentProfile && typeof window.currentProfile === 'object') {
      for (const k in window.currentProfile) {
        if (window.currentProfile[k] && (!prof[k] || prof[k] === '')) {
          prof[k] = window.currentProfile[k];
        }
      }
    }
  } catch(e) {}

  // 2. Check localStorage cached_profile & variants
  const storageKeys = ['cached_profile', 'weracle_current_profile', 'weracle_user_profile', 'user_profile', 'weracle_profile'];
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

  // 4. Resolve Avatar / Photo (exclude default placeholder/bottts/consultant_model)
  let avatar = '';
  try {
    const avatarCandidates = [
      localStorage.getItem('weracle_user_avatar'),
      prof.avatar_url,
      prof.photo_url,
      prof.profile_image
    ];
    for (const c of avatarCandidates) {
      if (c && !isLegacySampleAvatarUrl(c)) {
        avatar = c.trim();
        break;
      }
    }
  } catch(e) {}

  // 5. Resolve Logo (exclude legacy sample logo 560fa4f67c898.png / 보답화니 sample)
  let logo = '';
  try {
    const logoCandidates = [
      localStorage.getItem('weracle_user_logo'),
      localStorage.getItem('user_logo'),
      prof.logo_url,
      localStorage.getItem('weracle_logo')
    ];
    for (const c of logoCandidates) {
      if (c && !isLegacySampleLogoUrl(c)) {
        logo = c.trim();
        break;
      }
    }
  } catch(e) {}
  let logoIsAvatarFallback = false;
  if (!logo && avatar) {
    logo = avatar;
    logoIsAvatarFallback = true;
  }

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
    logoIsAvatarFallback,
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
    coverState.logoSource = 'mypage';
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
      <button type="button" class="rail-btn ${currentTool==='templates'?'active':''}" onclick="setStudioTool('templates')" title="표지 템플릿 (50종)">
        <i class="fa-solid fa-wand-magic-sparkles"></i><span>템플릿</span>
      </button>
      <button type="button" class="rail-btn ${currentTool==='bg'?'active':''}" onclick="setStudioTool('bg')" title="배경 & 테마 스타일 (나만의 표지)">
        <i class="fa-solid fa-palette"></i><span>배경</span>
      </button>
      <button type="button" class="rail-btn ${currentTool==='text'?'active':''}" onclick="setStudioTool('text')" title="제목 연출, 대제목, 고객명, 슬로건">
        <i class="fa-solid fa-font"></i><span>텍스트</span>
      </button>
      <button type="button" class="rail-btn ${currentTool==='infobox'?'active':''}" onclick="setStudioTool('infobox')" title="정보박스 (박스형 / 체크리스트형)">
        <i class="fa-solid fa-layer-group"></i><span>정보박스</span>
      </button>
      <button type="button" class="rail-btn ${currentTool==='frame'?'active':''}" onclick="setStudioTool('frame')" title="액자 모양 · 액자 크기 · 위치 이동">
        <i class="fa-regular fa-square"></i><span>액자</span>
      </button>
      <button type="button" class="rail-btn ${currentTool==='photo'?'active':''}" onclick="setStudioTool('photo')" title="사진 업로드 · 액자 안 사진 크기/위치 조절">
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
    iframe.src = '../cutout/profile_studio.html?from=studio';
  }
  modal.style.display = 'flex';
}

function closeCutoutStudioModal() {
  const modal = document.getElementById('cutoutStudioModal');
  if (modal) {
    modal.style.display = 'none';
  }
}

// -------------------------------------------------------------------------
// Logo Design Studio Modal Handlers (Auto-sync MyPage Profile & Logo)
// -------------------------------------------------------------------------
function syncProfileToLogoIframe(iframe) {
  if (!iframe || !iframe.contentWindow) return;
  try {
    let prof = window.currentProfile || null;
    if (!prof) {
      try {
        if (window.parent && window.parent !== window && window.parent.currentProfile) {
          prof = window.parent.currentProfile;
        }
      } catch (e) {}
    }
    if (!prof) {
      try {
        const raw = localStorage.getItem('cached_profile');
        if (raw) prof = JSON.parse(raw);
      } catch (e) {}
    }
    const usr = window.currentUser || (window.parent && window.parent.currentUser) || null;
    if (prof || usr) {
      iframe.contentWindow.postMessage({
        type: 'setProfile',
        profile: prof || {},
        user: usr ? { email: usr.email, user_metadata: usr.user_metadata } : null
      }, '*');
    }
  } catch (e) {}
}

function openLogoDesignModal() {
  const modal = document.getElementById('logoDesignModal');
  const iframe = document.getElementById('logoDesignIframe');
  if (!modal || !iframe) return;

  const targetSrc = 'logo_design.html?from=studio&v=20261209_v4';
  if (!iframe.src || iframe.src === 'about:blank' || !iframe.src.includes('logo_design.html')) {
    iframe.onload = () => syncProfileToLogoIframe(iframe);
    iframe.src = targetSrc;
  } else {
    syncProfileToLogoIframe(iframe);
  }
  modal.style.display = 'flex';
}

function closeLogoDesignModal() {
  const modal = document.getElementById('logoDesignModal');
  if (modal) {
    modal.style.display = 'none';
  }
}

function getDualLogoSlotsForStudio() {
  const out = { uploaded: '', studio: '', active: '' };
  const isOk = u => Boolean(u && typeof u === 'string' && u.trim().length > 10 && !isLegacySampleLogoUrl(u));
  try {
    const raw = localStorage.getItem('weracle_logo_slots');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        if (isOk(parsed.uploaded)) out.uploaded = parsed.uploaded;
        if (isOk(parsed.studio)) out.studio = parsed.studio;
        if (parsed.active === 'uploaded' || parsed.active === 'studio') out.active = parsed.active;
      }
    }
  } catch (e) {}
  return out;
}

function applyDualLogoSlotInStudio(slotKey) {
  const slots = getDualLogoSlotsForStudio();
  const url = slotKey === 'studio' ? slots.studio : slots.uploaded;
  if (!url) {
    if (slotKey === 'studio') openLogoDesignModal();
    else showToast('마이페이지에 직접 업로드한 로고가 없습니다.');
    return;
  }
  slots.active = slotKey;
  try {
    localStorage.setItem('weracle_logo_slots', JSON.stringify(slots));
    localStorage.setItem('weracle_user_logo', url);
  } catch (e) {}

  coverState.logoUrl = url;
  coverState.logoSource = 'mypage';
  coverState.showLogo = true;
  cardState.logoUrl = url;
  renderCoverCanvas();
  if (currentMode === 'card') renderCardCanvas();
  renderToolDrawer();
  showToast(slotKey === 'studio' ? '스튜디오 제작 로고로 전환되었습니다!' : '마이페이지 업로드 로고로 전환되었습니다!');

  // 클라우드(profiles.logo_url + partners_settings)에도 비동기 반영
  (async () => {
    try {
      const activeSb = (window.parent && window.parent.sb) || window.sb || (typeof getSupabaseClient === 'function' ? await getSupabaseClient() : null);
      const uid = (window.currentUser && window.currentUser.id) || (window.parent && window.parent.currentUser && window.parent.currentUser.id) || (window.currentProfile && window.currentProfile.id) || '';
      if (activeSb && uid && !String(uid).startsWith('preview')) {
        await activeSb.from('profiles').update({ logo_url: url }).eq('id', uid);
        await activeSb.from('partners_settings').upsert({
          key: 'logo_slots_' + uid,
          value: slots,
          description: `회원 [${uid}] 업로드·스튜디오 듀얼 로고 슬롯`
        }, { onConflict: 'key' });
      }
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({ type: 'WERACLE_LOGO_UPDATED', logo_url: url, active_slot: slotKey, slots }, '*');
      }
    } catch (e) {}
  })();
}

// URL 파라미터 ?open=logo 로 진입 시 로고 디자인 모달 즉시 오픈
window.addEventListener('DOMContentLoaded', function() {
  try {
    if (new URLSearchParams(window.location.search).get('open') === 'logo') {
      setTimeout(() => openLogoDesignModal(), 150);
    }
  } catch (e) {}
});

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
  closeLauncher();
  showToast('🎉 누끼 사진이 현재 캔버스에 즉시 반영되었습니다!');
  if (typeof window.weracleTrackService === 'function') {
    window.weracleTrackService('studio_cutout', '디자인 스튜디오 · AI 누끼 제작', { page_key: 'studio', page_label: '디자인 스튜디오' });
  }
  if (typeof uploadVaultImageToStorage === 'function' && typeof dataUrl === 'string' && dataUrl.startsWith('data:image/')) {
    uploadVaultImageToStorage(dataUrl, 'cutout').then((url) => {
      if (!url) return;
      if (coverState.photoUrl === dataUrl) coverState.photoUrl = url;
      if (cardState.avatarUrl === dataUrl) cardState.avatarUrl = url;
      try { localStorage.setItem('weracle_profile_cutout_latest', url); } catch (err) {}
    }).catch(() => {});
  }
}

function setStudioTool(tool) {
  currentTool = tool;
  if (currentMode === 'cover') {
    const shape = coverState.photoShape || 'cutout';
    if (tool === 'photo' && shape !== 'cutout') {
      isCoverPhotoPanMode = true;
    } else if (tool !== 'photo') {
      isCoverPhotoPanMode = false;
    }
    const photoEl = document.getElementById('canvasEl_photo');
    if (photoEl) {
      photoEl.style.cursor = isCoverPhotoPanMode ? 'grab' : 'move';
      photoEl.style.outline = isCoverPhotoPanMode ? '2.5px dashed #0284c7' : '';
    }
    if ((tool === 'frame' || tool === 'photo') && coverState.showPhoto) {
      selectedElementId = 'photo';
      setTimeout(updateSelectionOverlay, 10);
    } else if (selectedElementId === 'photo') {
      setTimeout(updateSelectionOverlay, 10);
    }
  }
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
  const prevToolName = drawer.dataset.activeTool || '';
  drawer.dataset.activeTool = currentTool;

  // 0. ✨ 표지 템플릿 리스트 (50종: 목적별 북커버 + 전문가 포스터)
  if (currentTool === 'templates') {
    const prevBody = drawer.querySelector('.drawer-body');
    const wasTemplatesTool = (prevToolName === 'templates');
    const savedScrollTop = (!window.__resetTplDrawerScroll && wasTemplatesTool && prevBody) ? prevBody.scrollTop : -1;
    window.__resetTplDrawerScroll = false;

    const filteredTpls = (activeCompleteCategory === 'all')
      ? COMPLETE_COVER_TEMPLATES
      : COMPLETE_COVER_TEMPLATES.filter(t => t.category === activeCompleteCategory);
    const activeTplObj = COMPLETE_COVER_TEMPLATES.find(t => t.id === s.themeStyle);

    drawer.innerHTML = `
      <div class="drawer-header">
        <div class="drawer-title"><i class="fa-solid fa-wand-magic-sparkles" style="color:#0284c7;"></i> 템플릿</div>
        <span class="drawer-badge">50종 바로사용</span>
      </div>
      <div class="drawer-body">
        <div class="cover-title-preset-box">
          <div class="ctp-head">
            <span class="ctp-lbl">✏️ 원클릭 제목 변경</span>
            <button type="button" class="ctp-blank-btn" onclick="startCoverWorkflow('custom')">✨ 빈 용지 꾸미기</button>
          </div>
                    <div class="ctp-chips">
            <button type="button" class="ctp-chip" onclick="applyQuickCoverTitle('analysis')">보장분석 리포트</button>
            <button type="button" class="ctp-chip" onclick="applyQuickCoverTitle('proposal')">가입제안서</button>
            <button type="button" class="ctp-chip" onclick="applyQuickCoverTitle('remodel')">리모델링 제안서</button>
            <button type="button" class="ctp-chip" onclick="applyQuickCoverTitle('corp')">법인·상속</button>
          </div>
        </div>
        <!-- 2-Way 작업 방식 전환 -->
        <div class="el-seg-tabs" style="margin-bottom:8px;">
          <button type="button" class="el-seg-btn active" onclick="setStudioTool('templates')">
            <i class="fa-solid fa-wand-magic-sparkles"></i> 템플릿 (50종)
          </button>
          <button type="button" class="el-seg-btn" onclick="enterStudioWorkflow('custom')">
            <i class="fa-solid fa-sliders"></i> 나만의 표지
          </button>
        </div>

        <!-- 전체 큰 화면으로 모아보기 버튼 -->
        <button type="button" onclick="openAllTemplatesModal()" style="width:100%; margin-bottom:10px; padding:9px 12px; border-radius:10px; border:1.5px solid #0284c7; background:linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%); color:#0369a1; font-size:12px; font-weight:850; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:7px; box-shadow:0 2px 8px rgba(2,132,199,0.12);">
          <i class="fa-solid fa-images"></i> 50종 전체 큰 화면으로 한눈에 고르기
        </button>

        <!-- 툴 연동 안내 배너 -->
        <div style="padding:9px 11px; border-radius:10px; background:#f0f9ff; border:1px solid #bae6fd; margin-bottom:12px; font-size:11.5px; color:#0369a1; line-height:1.45;">
          <i class="fa-solid fa-link" style="margin-right:4px;"></i>
          <b>좌측 툴 100% 연동:</b> 템플릿 선택 후 <b>사진 · 제목 · 배경 · 프로필</b>을 클릭하면 좌측 툴에서 바로 수정·교체됩니다!
        </div>

        <!-- 카테고리 필터 -->
        <div class="tpl-cat-bar">
          ${COMPLETE_TEMPLATE_CATEGORIES.map(c => `
            <button type="button" class="tpl-cat-pill ${activeCompleteCategory === c.id ? 'active' : ''}" onclick="setCompleteCategory('${c.id}')">
              ${c.label}
            </button>
          `).join('')}
        </div>

        <!-- 2열 비주얼 템플릿 갤러리 -->
        <div class="tpl-gallery-grid">
          ${filteredTpls.map(tpl => {
            const isActive = (s.themeStyle === tpl.id);
            return `
              <button type="button" class="tpl-card ${isActive ? 'active' : ''}" onclick="applyCompleteTemplate('${tpl.id}')">
                ${isActive ? '<span class="tpl-active-badge"><i class="fa-solid fa-check"></i> 적용중</span>' : ''}
                <div class="tpl-mini-stage">
                  <div class="tpl-mini-inner">${renderCompleteTemplateThumb(tpl)}</div>
                </div>
                <div class="tpl-card-head">
                  <span class="tpl-card-cat">${tpl.catLabel}</span>
                  <span class="tpl-card-code">${tpl.code}</span>
                </div>
                <div class="tpl-card-title">${tpl.name}</div>
                <div class="tpl-card-desc">${tpl.desc}</div>
              </button>
            `;
          }).join('')}
        </div>

        ${activeTplObj ? `
          <div style="margin-top:14px; padding:12px; border-radius:12px; background:#ffffff; border:1px solid #e2e8f0;">
            <div style="font-size:11.5px; font-weight:850; color:#0f172a; margin-bottom:8px;">
              <i class="fa-solid fa-bolt" style="color:#0284c7;"></i> 현재 템플릿 빠른 수정 바로가기
            </div>
            <div style="display:grid; grid-template-columns:repeat(2, 1fr); gap:6px;">
              <button type="button" class="btn-action btn-action-ghost" style="justify-content:center; font-size:11.5px; padding:7px;" onclick="setStudioTool('photo')">
                <i class="fa-solid fa-camera" style="color:#0284c7;"></i> 내 사진 교체
              </button>
              <button type="button" class="btn-action btn-action-ghost" style="justify-content:center; font-size:11.5px; padding:7px;" onclick="setStudioTool('text')">
                <i class="fa-solid fa-font" style="color:#0284c7;"></i> 제목·문구 수정
              </button>
              <button type="button" class="btn-action btn-action-ghost" style="justify-content:center; font-size:11.5px; padding:7px;" onclick="setStudioTool('bg')">
                <i class="fa-solid fa-palette" style="color:#0284c7;"></i> 배경 색상 변경
              </button>
              <button type="button" class="btn-action btn-action-ghost" style="justify-content:center; font-size:11.5px; padding:7px;" onclick="setStudioTool('profile')">
                <i class="fa-solid fa-user-tie" style="color:#0284c7;"></i> 이름·연락처 변경
              </button>
            </div>
          </div>
        ` : ''}
      </div>
      <div class="drawer-footer">
        <button type="button" class="btn-action btn-action-save" style="width:100%; justify-content:center;" onclick="saveDesignToVault()">
          <i class="fa-solid fa-floppy-disk"></i> 현재 표지 보관함에 저장
        </button>
      </div>
    `;

    // 선택한 템플릿이 위로 튀지 않도록 스크롤 위치 유지 / 라이트박스·재진입 시 선택된 템플릿 카드로 바로 이동
    const newBody = drawer.querySelector('.drawer-body');
    if (newBody) {
      if (window.__scrollActiveTemplateIntoView) {
        window.__scrollActiveTemplateIntoView = false;
        const activeCard = newBody.querySelector('.tpl-card.active');
        if (activeCard) {
          activeCard.scrollIntoView({ block: 'center', behavior: 'instant' });
        }
      } else if (savedScrollTop >= 0) {
        newBody.scrollTop = savedScrollTop;
      } else {
        const activeCard = newBody.querySelector('.tpl-card.active');
        if (activeCard) {
          activeCard.scrollIntoView({ block: 'center', behavior: 'instant' });
        }
      }
    }
  }
  // 1. 🖼️ 배경 (숫자 + 조그만 미리보기 그리드)
  else if (currentTool === 'bg') {
    drawer.dataset.activeTool = 'bg';
    const prevBody = drawer.querySelector('.drawer-body');
    const savedScrollTop = prevBody ? prevBody.scrollTop : 0;

    drawer.innerHTML = `
      <div class="drawer-header">
        <div class="drawer-title"><i class="fa-solid fa-palette" style="color:#0284c7;"></i> 배경 & 테마</div>
        <span class="drawer-badge">12종 템플릿</span>
      </div>
      <div class="drawer-body">
        <!-- 2-Way 작업 방식 전환 -->
        <div class="el-seg-tabs" style="margin-bottom:10px;">
          <button type="button" class="el-seg-btn" onclick="setStudioTool('templates')">
            <i class="fa-solid fa-wand-magic-sparkles"></i> 템플릿 (50종)
          </button>
          <button type="button" class="el-seg-btn active" onclick="setStudioTool('bg')">
            <i class="fa-solid fa-sliders"></i> 나만의 표지
          </button>
        </div>
        ${(s.themeStyle && s.themeStyle.startsWith('tpl_')) ? `
          <div style="padding:10px 12px; border-radius:10px; background:#f0f9ff; border:1px solid #7dd3fc; margin-bottom:10px; font-size:11.5px; color:#0369a1; line-height:1.45;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">
              <span><i class="fa-solid fa-wand-magic-sparkles" style="margin-right:4px;"></i><b>템플릿 배경 연동 중!</b></span>
              <button type="button" onclick="resetCompleteTemplateBgColor()" style="font-size:10px; font-weight:800; padding:2px 7px; border-radius:5px; background:#ffffff; color:#0284c7; border:1px solid #7dd3fc; cursor:pointer;">원본 색감 복원</button>
            </div>
            아래 <b>2. 색상 설정(배경·요소·강조)</b>을 바꾸면 템플릿 일러스트/배경 색감이 실시간 반영됩니다.
          </div>
        ` : ''}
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
  // 2. 텍스트 편집 (상단: 카테고리 A 기본 폰트 vs 연출 스타일 선택 + 텍스트 간편 편집)
  else if (currentTool === 'text') {
    const hMode = s.headlineMode || 'font';
    const activeFont = s.headlineFont || 'pretendard';
    const activeEffect = s.headlineEffect || 'A-1';
    const activeEffMeta = HEADLINE_EFFECTS.find(e => e.id === activeEffect) || HEADLINE_EFFECTS[0];
    const isTwoColorEff = (hMode === 'effect' && activeEffMeta.colorCount === 2);
    const effPointCol = s.headlineSecondColor || s.elementColor || s.mainColor || '#0284c7';
    const effBaseCol = s.headlineColor || '#0f172a';
    drawer.innerHTML = `
      <div class="drawer-header">
        <div class="drawer-title"><i class="fa-solid fa-font" style="color:#0284c7;"></i> 텍스트 & 제목 연출</div>
        <span class="drawer-badge">카테고리 A</span>
      </div>
      <div class="drawer-body">
        <!-- [카테고리 A] 기본 폰트 vs 연출 스타일 선택하기 (텍스트 간편 편집 맨 위) -->
        <div class="slot-card" id="cardSecTitleEffect" style="border-color:#bae6fd; background:linear-gradient(180deg, #f8fcff 0%, #ffffff 100%);">
          <div class="form-section-title" style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
            <span><i class="fa-solid fa-wand-magic-sparkles" style="color:#0284c7;"></i> 제목 스타일 선택하기</span>
            <span class="slot-badge">카테고리 A</span>
          </div>

          <!-- 2택 1 전환 탭: 기본 폰트 vs 연출 스타일 -->
          <div class="el-seg-tabs" style="margin-bottom:10px;">
            <button type="button" class="el-seg-btn ${hMode === 'font' ? 'active' : ''}" onclick="setHeadlineMode('font')">
              <i class="fa-solid fa-font"></i> 기본 폰트 (6종)
            </button>
            <button type="button" class="el-seg-btn ${hMode === 'effect' ? 'active' : ''}" onclick="setHeadlineMode('effect')">
              <i class="fa-solid fa-wand-magic-sparkles"></i> 연출 스타일 (6종)
            </button>
          </div>

          ${hMode === 'font' ? `
            <div class="tool-group" style="margin-top:4px; margin-bottom:0;">
              <label class="tool-label" style="margin-bottom:4px;">원하는 기본 폰트를 선택하세요</label>
              <div class="el-font-chip-grid">
                ${HEADLINE_FONTS.map(f => `
                  <button type="button" class="el-font-chip ${activeFont === f.id ? 'active' : ''}" onclick="setHeadlineFont('${f.id}')" style="font-family:${f.family};">
                    ${f.name}
                  </button>
                `).join('')}
              </div>
            </div>
          ` : `
            <div class="tool-group" style="margin-top:4px; margin-bottom:0;">
              <label class="tool-label" style="margin-bottom:4px;">연출 스타일 선택 (전용 폰트 고정 · 색상/크기 자유 수정)</label>
              <div class="el-sample-grid">
                ${HEADLINE_EFFECTS.map(ef => `
                  <button type="button" class="el-sample-card ${activeEffect === ef.id ? 'active' : ''}" onclick="setHeadlineEffect('${ef.id}')">
                    <div class="el-sample-preview" style="background:${ef.previewBg};">${ef.previewHtml}</div>
                    <div class="el-sample-meta">
                      <span class="el-sample-code">${ef.code}</span>
                      <span class="el-sample-name">${ef.name}</span>
                    </div>
                  </button>
                `).join('')}
              </div>
            </div>

            ${activeEffect === 'A-3' ? `
              <div class="tool-group" style="margin-top:12px; padding-top:10px; border-top:1px dashed #cbd5e1; margin-bottom:0;">
                <label class="tool-label" style="color:#0284c7;">✨ 영문 필기체 포인트 문구 (A-3)</label>
                <input type="text" class="tool-input" value="${s.headlineScriptText || 'Premium'}" oninput="updateCoverField('headlineScriptText', this.value)" placeholder="예: Premium, Signature, Special">
              </div>
            ` : ''}
          `}
        </div>

        <!-- 텍스트 간편 편집 구분 타이틀 -->
        <div style="font-size:11.5px; font-weight:850; color:#64748b; margin:6px 4px 10px; display:flex; align-items:center; gap:6px;">
          <i class="fa-solid fa-pen-to-square" style="color:#0284c7;"></i> 텍스트 간편 편집
        </div>

        <!-- 대제목 -->
        <div class="slot-card" id="cardSecTitle">
          <div class="form-section-title" style="display:flex; justify-content:space-between; align-items:center;">
            <span><i class="fa-solid fa-heading" style="color:#0284c7;"></i> 메인 대제목</span>
            <div style="display:flex; align-items:center; gap:6px;">
              ${isTwoColorEff ? `<span class="slot-badge">2색 연출</span>` : `<span class="slot-badge">1색 기본</span>`}
              ${s.showHeadline !== false
                ? `<button type="button" class="btn-el-delete" onclick="removeCanvasElement('headline')" title="표지에서 대제목 삭제"><i class="fa-solid fa-trash-can"></i> 삭제</button>`
                : `<button type="button" class="btn-el-restore" style="width:auto; padding:3px 9px; font-size:11px;" onclick="restoreCanvasElement('headline')"><i class="fa-solid fa-plus"></i> 추가</button>`}
            </div>
          </div>
          ${s.showHeadline === false ? `
            <div style="text-align:center; padding:12px 0;">
              <p style="font-size:12px; color:#94a3b8; margin-bottom:10px;">메인 대제목이 표지에서 삭제되었습니다.</p>
              <button type="button" class="btn-el-restore" onclick="restoreCanvasElement('headline')"><i class="fa-solid fa-plus"></i> 표지에 대제목 다시 추가</button>
            </div>
          ` : `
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

          ${isTwoColorEff ? `
            <!-- 2색 연출일 때: 색상 1 & 색상 2를 나란히 명확하게 표시 -->
            <div class="tool-group" style="padding:10px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; margin-bottom:0;">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                <span style="font-size:11.5px; font-weight:800; color:#0f172a;">제목 2가지 색상 설정 (${activeEffMeta.name})</span>
                ${s.headlineSecondColor ? `<button type="button" onclick="updateCoverField('headlineSecondColor', ''); updateCoverField('headlineColor', '#0f172a'); renderToolDrawer();" style="font-size:10px; color:#64748b; background:#fff; border:1px solid #cbd5e1; border-radius:4px; padding:2px 6px; cursor:pointer; font-weight:700;">기본값</button>` : ''}
              </div>
              <!-- 색상 1 (강조/포인트색) -->
              <div class="el-color-row" style="margin-top:0; margin-bottom:8px;">
                <label class="tool-label" style="margin:0; font-size:11.5px; color:#0284c7; font-weight:800;">색상 1 · ${activeEffMeta.col1Label}</label>
                <div class="el-color-swatches">
                  ${['#0284c7', '#38bdf8', '#2563eb', '#10b981', '#e11d48'].map(col => `
                    <button type="button" class="el-swatch-btn" onclick="updateCoverField('headlineSecondColor', '${col}'); renderToolDrawer();" style="background:${col}; border:${effPointCol === col ? '2px solid #0f172a' : '1px solid #cbd5e1'};"></button>
                  `).join('')}
                  <input type="color" value="${effPointCol}" style="width:26px; height:22px; padding:0; border:1px solid #cbd5e1; border-radius:5px; cursor:pointer;" onchange="updateCoverField('headlineSecondColor', this.value); renderToolDrawer();">
                </div>
              </div>
              <!-- 색상 2 (기본/둘째줄색) -->
              <div class="el-color-row" style="margin-top:0;">
                <label class="tool-label" style="margin:0; font-size:11.5px; color:#334155; font-weight:800;">색상 2 · ${activeEffMeta.col2Label}</label>
                <div class="el-color-swatches">
                  ${['#0f172a', '#334155', '#0284c7', '#ffffff', '#64748b'].map(col => `
                    <button type="button" class="el-swatch-btn" onclick="updateCoverField('headlineColor', '${col}'); renderToolDrawer();" style="background:${col}; border:${effBaseCol === col ? '2px solid #0284c7' : '1px solid #cbd5e1'};"></button>
                  `).join('')}
                  <input type="color" value="${effBaseCol}" style="width:26px; height:22px; padding:0; border:1px solid #cbd5e1; border-radius:5px; cursor:pointer;" onchange="updateCoverField('headlineColor', this.value); renderToolDrawer();">
                </div>
              </div>
            </div>
          ` : `
            <!-- 1색 (기본 폰트 or A-4 손글씨)일 때: 글자 색상 1개만 깔끔하게 표시 -->
            <div class="tool-group" style="margin-bottom:0;">
              <label class="tool-label">${hMode === 'effect' ? activeEffMeta.col2Label : '글자 색상'}</label>
              <div style="display:flex; gap:8px; align-items:center;">
                <input type="color" value="${effBaseCol}" style="width:38px; height:34px; padding:0; border:1px solid #cbd5e1; border-radius:6px; background:transparent; cursor:pointer;" onchange="updateCoverField('headlineColor', this.value); renderToolDrawer();">
                <input type="text" class="tool-input" value="${effBaseCol}" oninput="updateCoverField('headlineColor', this.value)">
              </div>
            </div>
          `}
          `}
        </div>

        <!-- 고객 성함 및 수식어 -->
        <div class="slot-card" id="cardSecClient">
          <div class="form-section-title" style="display:flex; justify-content:space-between; align-items:center;">
            <span><i class="fa-solid fa-user-tag" style="color:#0284c7;"></i> 고객 성함</span>
            <div style="display:flex; align-items:center; gap:5px;">
              ${s.showClient !== false ? `
                <button type="button" onclick="toggleClientEditLock()" style="background:#f1f5f9; color:${isClientEditUnlocked ? '#d97706' : '#475569'}; border:1px solid #cbd5e1; border-radius:5px; padding:3px 7px; font-size:10.5px; cursor:pointer; font-weight:700;">
                  <i class="fa-solid ${isClientEditUnlocked ? 'fa-lock' : 'fa-pen'}"></i> ${isClientEditUnlocked ? '잠금' : '직접수정'}
                </button>
                <button type="button" class="btn-el-delete" onclick="removeCanvasElement('client')" title="표지에서 고객 성함 삭제"><i class="fa-solid fa-trash-can"></i> 삭제</button>
              ` : `
                <button type="button" class="btn-el-restore" style="width:auto; padding:3px 9px; font-size:11px;" onclick="restoreCanvasElement('client')"><i class="fa-solid fa-plus"></i> 추가</button>
              `}
            </div>
          </div>
          ${s.showClient === false ? `
            <div style="text-align:center; padding:12px 0;">
              <p style="font-size:12px; color:#94a3b8; margin-bottom:10px;">고객 성함 영역이 표지에서 삭제되었습니다.</p>
              <button type="button" class="btn-el-restore" onclick="restoreCanvasElement('client')"><i class="fa-solid fa-plus"></i> 표지에 고객 성함 다시 추가</button>
            </div>
          ` : `
          <div class="tool-group" style="margin-top:10px;">
            <label class="tool-label" style="margin-bottom:4px;">고객 성함</label>
            <input type="text" class="tool-input" id="inpClientName" value="${s.clientName || ''}" ${!isClientEditUnlocked ? 'readonly' : ''} oninput="updateCoverField('clientName', this.value)" style="font-weight:700;">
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
          `}
        </div>

        <!-- 다짐 / 슬로건 -->
        <div class="slot-card" id="cardSecSlogan">
          <div class="form-section-title" style="display:flex; justify-content:space-between; align-items:center;">
            <span><i class="fa-solid fa-shield-halved" style="color:#f59e0b;"></i> 다짐 & 슬로건 박스</span>
            ${s.showSloganBox
              ? `<button type="button" class="btn-el-delete" onclick="removeCanvasElement('slogan')" title="표지에서 슬로건 박스 삭제"><i class="fa-solid fa-trash-can"></i> 삭제</button>`
              : `<button type="button" class="btn-el-restore" style="width:auto; padding:3px 9px; font-size:11px;" onclick="restoreCanvasElement('slogan')"><i class="fa-solid fa-plus"></i> 추가</button>`}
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
          ` : `
            <div style="text-align:center; padding:12px 0;">
              <p style="font-size:12px; color:#94a3b8; margin-bottom:10px;">다짐 & 슬로건 박스가 표지에서 삭제되었습니다.</p>
              <button type="button" class="btn-el-restore" onclick="restoreCanvasElement('slogan')"><i class="fa-solid fa-plus"></i> 표지에 슬로건 박스 다시 추가</button>
            </div>
          `}
        </div>
      </div>
      <div class="drawer-footer">
        <button type="button" class="btn-action btn-action-save" style="width:100%; justify-content:center;" onclick="saveDesignToVault()">
          <i class="fa-solid fa-floppy-disk"></i> 현재 표지 보관함에 저장
        </button>
      </div>
    `;
  }
  // 2-2. [신설] 정보박스 탭 (카테고리 B: 박스형 10종 / 카테고리 C: 체크리스트형 4종)
  else if (currentTool === 'infobox') {
    const mode = s.infoBoxMode || 'checklist';
    const boxStyle = s.infoBoxStyle || 'B-1';
    const chkStyle = s.checklistStyle || 'C-0';
    const themeElCol = s.elementColor || s.mainColor || '#0284c7';
    const curAccent = s.infoBoxAccentColor || themeElCol;
    const curBg = s.infoBoxBgColor || (['B-3','B-10'].includes(boxStyle) ? '#0f172a' : (boxStyle === 'B-9' ? themeElCol : '#ffffff'));
    const curText = s.infoBoxTextColor || (['B-3','B-9','B-10'].includes(boxStyle) ? '#ffffff' : '#0f172a');
    const curChkCol = s.summaryCheckColor || themeElCol;

    drawer.innerHTML = `
      <div class="drawer-header">
        <div class="drawer-title"><i class="fa-solid fa-layer-group" style="color:#0284c7;"></i> 정보박스 설정</div>
        <span class="drawer-badge">카테고리 B · C</span>
      </div>
      <div class="drawer-body">
        <!-- 표시 토글 + 삭제/추가 버튼 + 박스형 / 체크리스트형 선택 -->
        <div class="slot-card" id="cardSecSummary">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
            <span style="font-size:13.5px; font-weight:850; color:#0f172a;"><i class="fa-solid fa-layer-group" style="color:#0284c7;"></i> 정보박스</span>
            ${s.showSummaryBox
              ? `<button type="button" class="btn-el-delete" onclick="removeCanvasElement('summary')" title="표지에서 정보박스 삭제"><i class="fa-solid fa-trash-can"></i> 표지에서 삭제</button>`
              : `<button type="button" class="btn-el-restore" style="width:auto; padding:4px 10px; font-size:11px;" onclick="restoreCanvasElement('summary')"><i class="fa-solid fa-plus"></i> 추가</button>`}
          </div>

          ${s.showSummaryBox ? `
            <!-- 형식 선택: 박스형 vs 체크리스트형 -->
            <div class="el-seg-tabs">
              <button type="button" class="el-seg-btn ${mode === 'box' ? 'active' : ''}" onclick="setInfoBoxMode('box')">
                <i class="fa-solid fa-table-cells-large"></i> 박스형 (10종)
              </button>
              <button type="button" class="el-seg-btn ${mode === 'checklist' ? 'active' : ''}" onclick="setInfoBoxMode('checklist')">
                <i class="fa-solid fa-list-check"></i> 체크리스트형 (4종)
              </button>
            </div>

            <!-- 상단: 샘플 선택 목록 -->
            ${mode === 'box' ? `
              <div class="form-section-title" style="margin-bottom:4px;"><span><i class="fa-solid fa-swatchbook" style="color:#0284c7;"></i> 정보박스 샘플 선택 (B-1 ~ B-10)</span></div>
              <div class="el-sample-grid">
                ${INFOBOX_BOX_PRESETS.map(p => `
                  <button type="button" class="el-sample-card ${boxStyle === p.id ? 'active' : ''}" onclick="setInfoBoxStyle('${p.id}')">
                    <div class="el-sample-preview" style="background:${p.previewBg};">${p.previewHtml}</div>
                    <div class="el-sample-meta">
                      <span class="el-sample-code">${p.code}</span>
                      <span class="el-sample-name">${p.name}</span>
                    </div>
                  </button>
                `).join('')}
              </div>
            ` : `
              <div class="form-section-title" style="margin-bottom:4px;"><span><i class="fa-solid fa-square-check" style="color:#0284c7;"></i> 체크리스트 스타일 선택 (기본 + C-1~C-3)</span></div>
              <div class="el-sample-grid">
                ${CHECKLIST_STYLE_PRESETS.map(p => `
                  <button type="button" class="el-sample-card ${chkStyle === p.id ? 'active' : ''}" onclick="setChecklistStyle('${p.id}')">
                    <div class="el-sample-preview" style="background:${p.previewBg};">${p.previewHtml}</div>
                    <div class="el-sample-meta">
                      <span class="el-sample-code">${p.code}</span>
                      <span class="el-sample-name">${p.name}</span>
                    </div>
                  </button>
                `).join('')}
              </div>
            `}
          ` : `
            <div style="text-align:center; padding:14px 6px;">
              <p style="font-size:12px; color:#94a3b8; margin-bottom:10px;">정보박스가 표지에서 삭제되었습니다.</p>
              <button type="button" class="btn-el-restore" onclick="restoreCanvasElement('summary')"><i class="fa-solid fa-plus"></i> 표지에 정보박스 다시 추가</button>
            </div>
          `}
        </div>

        <!-- 하단: 정보박스 내용 & 색상 수정 -->
        ${s.showSummaryBox ? `
          <div class="slot-card" id="cardSecInfoContent">
            <div class="form-section-title" style="display:flex; justify-content:space-between; align-items:center;">
              <span><i class="fa-solid fa-pen-to-square" style="color:#0284c7;"></i> 정보박스 내용 수정</span>
              <button type="button" onclick="resetInfoBoxColors()" style="font-size:10px; color:#64748b; background:#f1f5f9; border:1px solid #cbd5e1; border-radius:4px; padding:2px 7px; cursor:pointer; font-weight:700;">색상 기본값</button>
            </div>
            ${mode === 'box' ? `
              ${(boxStyle === 'B-7' || boxStyle === 'B-10') ? `
                <div class="tool-group">
                  <label class="tool-label">${boxStyle === 'B-7' ? '상단 말풍선 질문 문구' : '대괄호 메인 강조 문구'}</label>
                  <input type="text" class="tool-input" value="${(s.infoBoxItems || '').split('\n')[0] || ''}" oninput="updateInfoBoxFirstLine(this.value)" placeholder="예: 지금 보험료, 맞는 금액일까요?">
                </div>
                ${boxStyle === 'B-7' ? `
                  <div class="tool-group">
                    <label class="tool-label">알약 배지 문구</label>
                    <input type="text" class="tool-input" value="${s.infoBoxSubTitle || '12년차 보험전문가'}" oninput="updateCoverField('infoBoxSubTitle', this.value)">
                  </div>
                ` : ''}
                <div class="tool-group">
                  <label class="tool-label">${boxStyle === 'B-7' ? '하단 강조 문구' : '대괄호 보조 설명 문구'}</label>
                  <input type="text" class="tool-input" value="${s.infoBoxHighlight || '내 보험, 지금 진단 받아보세요!'}" oninput="updateCoverField('infoBoxHighlight', this.value)">
                </div>
              ` : `
                <div class="tool-group">
                  <label class="tool-label" style="display:flex; justify-content:space-between; align-items:center;">
                    <span>카드 항목 (줄바꿈 구분 · <b>제목 | 설명</b>)</span>
                    <span style="font-size:10px; color:#0284c7; font-weight:750;">실시간 반영</span>
                  </label>
                  <textarea class="tool-textarea" id="inpSummaryItems" rows="4" oninput="updateCoverField('infoBoxItems', this.value)" placeholder="보험사 출신 | 손해사정 경력&#10;후유장해 판정 | 수십 건 경험">${s.infoBoxItems || ''}</textarea>
                </div>
              `}
              <div class="tool-group">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                  <label class="tool-label" style="margin:0;">박스 글자 크기</label>
                  <span id="lblSummarySize" class="value-badge">${s.summarySize || 15}px</span>
                </div>
                <input type="range" class="tool-range" min="11" max="22" step="0.5" value="${s.summarySize || 15}" oninput="updateRange('summarySize', this.value, 'lblSummarySize', 'px')">
              </div>
              <div class="el-color-row">
                <label class="tool-label" style="margin:0;">포인트 색상</label>
                <div class="el-color-swatches">
                  ${['#0284c7', '#0f172a', '#2563eb', '#10b981', '#8b5cf6', '#e11d48'].map(col => `
                    <button type="button" class="el-swatch-btn" onclick="updateCoverField('infoBoxAccentColor', '${col}'); renderToolDrawer();" style="background:${col}; border:${curAccent === col ? '2px solid #0f172a' : '1px solid #cbd5e1'};"></button>
                  `).join('')}
                  <input type="color" value="${curAccent}" onchange="updateCoverField('infoBoxAccentColor', this.value); renderToolDrawer();" style="width:24px; height:22px; border:1px solid #cbd5e1; border-radius:4px; cursor:pointer; padding:0;">
                </div>
              </div>
              <div class="el-color-row">
                <label class="tool-label" style="margin:0;">박스 배경색</label>
                <div class="el-color-swatches">
                  ${['#ffffff', '#f8fafc', '#f0f9ff', '#0f172a', '#1e293b', '#0284c7'].map(col => `
                    <button type="button" class="el-swatch-btn" onclick="updateCoverField('infoBoxBgColor', '${col}'); renderToolDrawer();" style="background:${col}; border:${curBg === col ? '2px solid #0284c7' : '1px solid #cbd5e1'};"></button>
                  `).join('')}
                  <input type="color" value="${curBg}" onchange="updateCoverField('infoBoxBgColor', this.value); renderToolDrawer();" style="width:24px; height:22px; border:1px solid #cbd5e1; border-radius:4px; cursor:pointer; padding:0;">
                </div>
              </div>
              <div class="el-color-row" style="margin-bottom:10px;">
                <label class="tool-label" style="margin:0;">박스 글자색</label>
                <div class="el-color-swatches">
                  ${['#0f172a', '#334155', '#0284c7', '#ffffff', '#e2e8f0'].map(col => `
                    <button type="button" class="el-swatch-btn" onclick="updateCoverField('infoBoxTextColor', '${col}'); renderToolDrawer();" style="background:${col}; border:${curText === col ? '2px solid #0284c7' : '1px solid #cbd5e1'};"></button>
                  `).join('')}
                  <input type="color" value="${curText}" onchange="updateCoverField('infoBoxTextColor', this.value); renderToolDrawer();" style="width:24px; height:22px; border:1px solid #cbd5e1; border-radius:4px; cursor:pointer; padding:0;">
                </div>
              </div>
            ` : `
              <div class="tool-group">
                <label class="tool-label" style="display:flex; justify-content:space-between; align-items:center;">
                  <span>체크리스트 항목 (줄바꿈으로 추가)</span>
                  <span style="font-size:10px; color:#0284c7; font-weight:750;">아이콘 자동 생성</span>
                </label>
                <textarea class="tool-textarea" id="inpSummaryItems" rows="4" oninput="updateCoverField('summaryItems', this.value)" placeholder="한 줄에 하나씩 입력해 주세요.">${s.summaryItems || ''}</textarea>
              </div>
              <div class="tool-group">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                  <label class="tool-label" style="margin:0;">글자 크기</label>
                  <span id="lblSummarySize" class="value-badge">${s.summarySize || 15}px</span>
                </div>
                <input type="range" class="tool-range" min="11" max="24" step="0.5" value="${s.summarySize || 15}" oninput="updateRange('summarySize', this.value, 'lblSummarySize', 'px')">
              </div>
              <div class="el-color-row">
                <label class="tool-label" style="margin:0;">체크/번호 색상</label>
                <div class="el-color-swatches">
                  ${['#0284c7', '#38bdf8', '#0f172a', '#10b981', '#8b5cf6', '#e11d48'].map(col => `
                    <button type="button" class="el-swatch-btn" onclick="updateCoverField('summaryCheckColor', '${col}'); renderToolDrawer();" style="background:${col}; border:${curChkCol === col ? '2px solid #0f172a' : '1px solid #cbd5e1'};"></button>
                  `).join('')}
                  <input type="color" value="${curChkCol}" onchange="updateCoverField('summaryCheckColor', this.value); renderToolDrawer();" style="width:24px; height:22px; border:1px solid #cbd5e1; border-radius:4px; cursor:pointer; padding:0;">
                </div>
              </div>
              <div class="el-color-row" style="margin-bottom:10px;">
                <label class="tool-label" style="margin:0;">항목 글자색</label>
                <div class="el-color-swatches">
                  ${['#0f172a', '#334155', '#0284c7', '#ffffff', '#cbd5e1'].map(col => `
                    <button type="button" class="el-swatch-btn" onclick="updateCoverField('infoBoxTextColor', '${col}'); renderToolDrawer();" style="background:${col}; border:${(s.infoBoxTextColor || '#0f172a') === col ? '2px solid #0284c7' : '1px solid #cbd5e1'};"></button>
                  `).join('')}
                  <input type="color" value="${s.infoBoxTextColor || '#0f172a'}" onchange="updateCoverField('infoBoxTextColor', this.value); renderToolDrawer();" style="width:24px; height:22px; border:1px solid #cbd5e1; border-radius:4px; cursor:pointer; padding:0;">
                </div>
              </div>
            `}
            <button type="button" class="btn-action btn-action-ghost" style="width:100%; justify-content:center; font-size:12px; margin-top:6px;" onclick="resetCanvasElementPosition('summary')">
              <i class="fa-solid fa-rotate-left"></i> 정보박스 기본 위치로 리셋
            </button>
          </div>
        ` : ''}
      </div>
      <div class="drawer-footer">
        <button type="button" class="btn-action btn-action-save" style="width:100%; justify-content:center;" onclick="saveDesignToVault()">
          <i class="fa-solid fa-floppy-disk"></i> 현재 표지 보관함에 저장
        </button>
      </div>
    `;
  }

  // 3-A. 액자 (액자 모양 · 액자 크기 · 액자 위치 이동)
  else if (currentTool === 'frame') {
    const posP = (s.positions && s.positions.photo) ? s.positions.photo : { x: 0, y: 0 };
    drawer.innerHTML = `
      <div class="drawer-header">
        <div class="drawer-title"><i class="fa-regular fa-square" style="color:#0284c7;"></i> 액자 설정</div>
        <span class="drawer-badge">틀 모양 · 크기</span>
      </div>
      <div class="drawer-body">
        <div class="slot-card" id="cardSecFrame">
          <div class="form-section-title" style="display:flex; justify-content:space-between; align-items:center;">
            <span><i class="fa-regular fa-square" style="color:#0284c7;"></i> 표지 액자 틀</span>
            ${s.showPhoto
              ? `<button type="button" class="btn-el-delete" onclick="removeCanvasElement('photo')" title="표지에서 액자/사진 삭제"><i class="fa-solid fa-trash-can"></i> 삭제</button>`
              : `<button type="button" class="btn-el-restore" style="width:auto; padding:4px 10px; font-size:11px;" onclick="restoreCanvasElement('photo')"><i class="fa-solid fa-plus"></i> 추가</button>`}
          </div>

          ${!s.showPhoto ? `
            <div style="text-align:center; padding:14px 0;">
              <p style="font-size:12px; color:#94a3b8; margin-bottom:10px;">표지에서 사진 액자가 숨겨져 있습니다.</p>
              <button type="button" class="btn-el-restore" onclick="restoreCanvasElement('photo')"><i class="fa-solid fa-plus"></i> 표지에 액자 다시 추가</button>
            </div>
          ` : `
            <div style="background:#f0f9ff; border:1px solid #bae6fd; border-radius:8px; padding:8px 10px; font-size:11px; color:#0369a1; line-height:1.45; margin-bottom:12px;">
              <i class="fa-solid fa-up-down-left-right" style="margin-right:3px;"></i>
              <b>액자 모드:</b> 캔버스에서 드래그하면 <b>액자(틀) 전체가 이동</b>하고, 모서리를 끌면 <b>액자 크기</b>가 조절됩니다.
            </div>

            <!-- 액자 모양 선택 -->
            <div class="tool-group">
              <label class="tool-label" style="margin-bottom:6px;">액자 모양 선택</label>
              <div style="display:grid; grid-template-columns:repeat(2, 1fr); gap:6px;">
                <button type="button" class="el-seg-btn ${s.photoShape==='original' ? 'active' : ''}" onclick="setPhotoShape('original')" style="padding:10px 6px; font-size:12px; font-weight:800; border:1.5px solid #e2e8f0; border-radius:10px;">
                  <i class="fa-solid fa-expand"></i> 원본비율
                </button>
                <button type="button" class="el-seg-btn ${(!s.photoShape || s.photoShape==='cutout') ? 'active' : ''}" onclick="setPhotoShape('cutout')" style="padding:10px 6px; font-size:12px; font-weight:800; border:1.5px solid #e2e8f0; border-radius:10px;">
                  <i class="fa-solid fa-user"></i> 누끼 (틀없음)
                </button>
                <button type="button" class="el-seg-btn ${s.photoShape==='circle' ? 'active' : ''}" onclick="setPhotoShape('circle')" style="padding:10px 6px; font-size:12px; font-weight:800; border:1.5px solid #e2e8f0; border-radius:10px;">
                  <i class="fa-regular fa-circle-user"></i> 원형 액자
                </button>
                <button type="button" class="el-seg-btn ${s.photoShape==='square' ? 'active' : ''}" onclick="setPhotoShape('square')" style="padding:10px 6px; font-size:12px; font-weight:800; border:1.5px solid #e2e8f0; border-radius:10px;">
                  <i class="fa-regular fa-square"></i> 사각 액자
                </button>
              </div>
            </div>

            <!-- 액자 크기 -->
            <div class="tool-group" style="margin-top:12px;">
              <label class="tool-label">
                <span>액자 크기</span>
                <span class="value-badge" id="lblPhotoSize">${s.photoSize}%</span>
              </label>
              <input type="range" class="tool-range" min="40" max="240" value="${s.photoSize}" oninput="updateRange('photoSize', this.value, 'lblPhotoSize', '%')">
            </div>

            <!-- 액자 위치 미세 이동 -->
            <div class="slot-card" style="padding:12px; margin:12px 0; background:#f8fafc; border:1px solid #e2e8f0;">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                <span style="font-size:11.5px; font-weight:800; color:#334155;"><i class="fa-solid fa-arrows-up-down-left-right" style="color:#0284c7;"></i> 액자 위치 미세 이동</span>
                <span id="lblFramePosXY" style="font-size:10.5px; font-weight:800; color:#0284c7;">X ${Math.round(posP.x || 0)} · Y ${Math.round(posP.y || 0)}</span>
              </div>
              <div style="display:flex; flex-direction:column; align-items:center;">
                <div style="display:grid; grid-template-columns:repeat(3, 40px); gap:4px; justify-content:center;">
                  <div></div>
                  <button type="button" onclick="nudgeCoverFramePos(0, -12)" style="cursor:pointer; width:40px; height:32px; border-radius:7px; border:1px solid #cbd5e1; background:#ffffff; color:#0284c7; font-size:11px; font-weight:bold; display:flex; align-items:center; justify-content:center;" title="액자 위로">▲</button>
                  <div></div>
                  <button type="button" onclick="nudgeCoverFramePos(-12, 0)" style="cursor:pointer; width:40px; height:32px; border-radius:7px; border:1px solid #cbd5e1; background:#ffffff; color:#0284c7; font-size:11px; font-weight:bold; display:flex; align-items:center; justify-content:center;" title="액자 왼쪽">◀</button>
                  <button type="button" onclick="resetCanvasElementPosition('photo')" style="cursor:pointer; width:40px; height:32px; border-radius:7px; border:1px solid #cbd5e1; background:#e0f2fe; color:#0284c7; font-size:10px; font-weight:850; display:flex; align-items:center; justify-content:center;" title="액자 원래 위치">원위치</button>
                  <button type="button" onclick="nudgeCoverFramePos(12, 0)" style="cursor:pointer; width:40px; height:32px; border-radius:7px; border:1px solid #cbd5e1; background:#ffffff; color:#0284c7; font-size:11px; font-weight:bold; display:flex; align-items:center; justify-content:center;" title="액자 오른쪽">▶</button>
                  <div></div>
                  <button type="button" onclick="nudgeCoverFramePos(0, 12)" style="cursor:pointer; width:40px; height:32px; border-radius:7px; border:1px solid #cbd5e1; background:#ffffff; color:#0284c7; font-size:11px; font-weight:bold; display:flex; align-items:center; justify-content:center;" title="액자 아래로">▼</button>
                  <div></div>
                </div>
              </div>
            </div>

            <button type="button" class="btn-action" onclick="setStudioTool('photo')" style="width:100%; justify-content:center; padding:10px; font-size:12px; font-weight:800; background:linear-gradient(135deg,#0284c7,#2563eb); color:#ffffff;">
              <i class="fa-solid fa-camera"></i> 사진 교체 · 액자 안 사진 조절하기 →
            </button>
          `}
        </div>
      </div>
      <div class="drawer-footer">
        <button type="button" class="btn-action btn-action-save" style="width:100%; justify-content:center;" onclick="saveDesignToVault()">
          <i class="fa-solid fa-floppy-disk"></i> 현재 표지 보관함에 저장
        </button>
      </div>
    `;
  }
  // 3-B. 사진 (사진 업로드 · 액자 안 사진 크기/위치 자유 조절)
  else if (currentTool === 'photo') {
    const myData = getMyPageRegisteredData();
    const hasMyPageAvatar = !!myData.avatar;
    const isFramed = !!(s.photoShape && s.photoShape !== 'cutout');
    drawer.innerHTML = `
      <div class="drawer-header">
        <div class="drawer-title"><i class="fa-solid fa-camera" style="color:#0284c7;"></i> 사진 편집</div>
        <span class="drawer-badge">${isFramed ? '안쪽 사진 조절' : '누끼 사진'}</span>
      </div>
      <div class="drawer-body">
        <div class="slot-card" id="cardSecPhoto">
          <div class="form-section-title" style="display:flex; justify-content:space-between; align-items:center;">
            <span><i class="fa-solid fa-user-tie" style="color:#0284c7;"></i> 인물 사진 교체</span>
            ${hasMyPageAvatar ? `
              <span class="value-badge" style="background:#f0f9ff; color:#0284c7; border:1px solid #bae6fd; font-size:10px;">
                <i class="fa-solid fa-cloud-arrow-down"></i> 마이페이지 연동됨
              </span>
            ` : ''}
          </div>
          ${!s.showPhoto ? `
            <div style="text-align:center; padding:12px 0;">
              <p style="font-size:12px; color:#94a3b8; margin-bottom:10px;">인물 사진이 표지에서 삭제되었습니다.</p>
              <button type="button" class="btn-el-restore" onclick="restoreCanvasElement('photo')"><i class="fa-solid fa-plus"></i> 표지에 사진 다시 추가</button>
            </div>
          ` : `
            <div class="tool-group" style="margin-top:6px;">
              <label class="btn-action btn-action-ghost" style="width:100%; justify-content:center; cursor:pointer; font-size:12px; margin:0; padding:10px; border-color:#bae6fd; background:#f8fbff; color:#0369a1;">
                <i class="fa-solid fa-arrow-up-from-bracket"></i> 내 사진 파일 선택 (PNG/JPG)
                <input type="file" id="inpPhotoUpload" accept="image/*" style="display:none;" onchange="handlePhotoUpload(this)">
              </label>
              <button type="button" class="btn-action" style="width:100%; justify-content:center; margin-top:7px; background:linear-gradient(135deg, #0284c7, #10b981); color:#fff; font-size:12px; font-weight:800; padding:9px;" onclick="openCutoutStudioModal()">
                <i class="fa-solid fa-scissors"></i> AI 누끼 편집실 열기 (배경 제거)
              </button>
            </div>

            <!-- 액자 안 사진 자유 이동 & 확대/축소 -->
            <div class="slot-card" style="padding:13px; margin:12px 0; background:#f0f9ff; border:1.5px solid #bae6fd;">
              <div class="form-section-title" style="margin-bottom:8px; display:flex; justify-content:space-between; align-items:center;">
                <span style="color:#0369a1; font-size:12px;">
                  <i class="fa-solid fa-hand"></i>
                  ${isFramed ? '액자 안 사진 위치 & 크기' : '누끼 사진 위치 & 크기'}
                </span>
                <span class="value-badge" style="background:#0284c7; color:#ffffff; font-size:10px; font-weight:800;">드래그 가능</span>
              </div>

              <div style="background:#ffffff; border:1px solid #bae6fd; border-radius:7px; padding:7px 9px; font-size:10.8px; color:#0369a1; line-height:1.42; margin-bottom:10px;">
                ${isFramed
                  ? '<i class="fa-solid fa-hand-pointer"></i> <b>바로 조작 중:</b> 캔버스 사진을 <b>드래그</b>하면 액자 안에서 이동하고, <b>마우스 휠</b>로 확대·축소됩니다.'
                  : '<i class="fa-solid fa-hand-pointer"></i> 캔버스에서 누끼 사진을 드래그하거나 아래 버튼·슬라이더로 위치와 크기를 조절하세요.'}
              </div>

              <!-- 4방향 미세 이동 패드 -->
              <div style="display:flex; flex-direction:column; align-items:center; margin-bottom:10px;">
                <div style="display:grid; grid-template-columns:repeat(3, 40px); gap:4px; justify-content:center;">
                  <div></div>
                  <button type="button" onclick="panCoverPhoto(0, -10)" style="cursor:pointer; width:40px; height:31px; border-radius:7px; border:1px solid #cbd5e1; background:#ffffff; color:#0284c7; font-size:11px; font-weight:bold; display:flex; align-items:center; justify-content:center;" title="사진 위로">▲</button>
                  <div></div>
                  <button type="button" onclick="panCoverPhoto(-10, 0)" style="cursor:pointer; width:40px; height:31px; border-radius:7px; border:1px solid #cbd5e1; background:#ffffff; color:#0284c7; font-size:11px; font-weight:bold; display:flex; align-items:center; justify-content:center;" title="사진 왼쪽">◀</button>
                  <button type="button" onclick="resetCoverPhotoInner()" style="cursor:pointer; width:40px; height:31px; border-radius:7px; border:1px solid #cbd5e1; background:#e0f2fe; color:#0284c7; font-size:10px; font-weight:850; display:flex; align-items:center; justify-content:center;" title="중앙 초기화">중앙</button>
                  <button type="button" onclick="panCoverPhoto(10, 0)" style="cursor:pointer; width:40px; height:31px; border-radius:7px; border:1px solid #cbd5e1; background:#ffffff; color:#0284c7; font-size:11px; font-weight:bold; display:flex; align-items:center; justify-content:center;" title="사진 오른쪽">▶</button>
                  <div></div>
                  <button type="button" onclick="panCoverPhoto(0, 10)" style="cursor:pointer; width:40px; height:31px; border-radius:7px; border:1px solid #cbd5e1; background:#ffffff; color:#0284c7; font-size:11px; font-weight:bold; display:flex; align-items:center; justify-content:center;" title="사진 아래로">▼</button>
                  <div></div>
                </div>
              </div>

              ${isFramed ? `
                <div style="margin-bottom:7px;">
                  <div style="display:flex; justify-content:space-between; font-size:11px; color:#475569; font-weight:750; margin-bottom:2px;">
                    <span>가로 이동 (좌 ↔ 우)</span>
                    <span id="lblCoverPhotoOffX" style="color:#0284c7; font-weight:800;">${Math.round(s.photoOffsetX || 0)}px</span>
                  </div>
                  <input type="range" id="rangeCoverPhotoOffX" min="-140" max="140" value="${Math.round(s.photoOffsetX || 0)}" oninput="updateCoverPhotoOffset(this.value, coverState.photoOffsetY || 0)" style="width:100%; accent-color:#0284c7; cursor:pointer;">
                </div>
                <div style="margin-bottom:7px;">
                  <div style="display:flex; justify-content:space-between; font-size:11px; color:#475569; font-weight:750; margin-bottom:2px;">
                    <span>세로 이동 (상 ↔ 하)</span>
                    <span id="lblCoverPhotoOffY" style="color:#0284c7; font-weight:800;">${Math.round(s.photoOffsetY || 0)}px</span>
                  </div>
                  <input type="range" id="rangeCoverPhotoOffY" min="-140" max="140" value="${Math.round(s.photoOffsetY || 0)}" oninput="updateCoverPhotoOffset(coverState.photoOffsetX || 0, this.value)" style="width:100%; accent-color:#0284c7; cursor:pointer;">
                </div>
                <div>
                  <div style="display:flex; justify-content:space-between; font-size:11px; color:#475569; font-weight:750; margin-bottom:2px;">
                    <span>사진 크기 (확대 / 축소)</span>
                    <span id="lblCoverPhotoZoom" style="color:#0284c7; font-weight:800;">${Math.round(s.photoZoom || 100)}%</span>
                  </div>
                  <input type="range" id="rangeCoverPhotoZoom" min="50" max="260" step="2" value="${Math.round(s.photoZoom || 100)}" oninput="updateCoverPhotoZoom(this.value)" style="width:100%; accent-color:#0284c7; cursor:pointer;">
                </div>
              ` : `
                <div>
                  <div style="display:flex; justify-content:space-between; font-size:11px; color:#475569; font-weight:750; margin-bottom:2px;">
                    <span>누끼 사진 크기</span>
                    <span id="lblPhotoSize" style="color:#0284c7; font-weight:800;">${s.photoSize}%</span>
                  </div>
                  <input type="range" class="tool-range" min="40" max="240" value="${s.photoSize}" oninput="updateRange('photoSize', this.value, 'lblPhotoSize', '%')">
                </div>
              `}
            </div>

            <div class="tool-group" style="display:flex; justify-content:space-between; align-items:center;">
              <label class="tool-label" style="margin:0;">좌우 반전</label>
              <input type="checkbox" ${s.photoFlip ? 'checked' : ''} onchange="updateToggle('photoFlip', this.checked)">
            </div>

            <button type="button" class="btn-action btn-action-ghost" onclick="setStudioTool('frame')" style="width:100%; justify-content:center; margin-top:8px; font-size:12px; font-weight:800; color:#0369a1; border-color:#bae6fd; background:#f8fbff;">
              <i class="fa-regular fa-square"></i> 액자 모양 · 액자 크기 바꾸기 →
            </button>

            <div style="margin-top:8px; display:flex; flex-direction:column; gap:6px;">
              ${hasMyPageAvatar ? `
                <button type="button" class="btn-action btn-action-ghost" style="width:100%; justify-content:center; font-size:11.5px; color:#0284c7; border-color:rgba(2,132,199,0.28);" onclick="restoreToMyPageAvatar()">
                  <i class="fa-solid fa-cloud-arrow-down"></i> 마이페이지 등록 사진으로 복원
                </button>
              ` : ''}
              <button type="button" class="btn-action btn-action-ghost" style="width:100%; justify-content:center; font-size:11.5px;" onclick="resetToSuitCharacter()">
                <i class="fa-solid fa-rotate-left"></i> 기본 정장 캐릭터로 복원
              </button>
            </div>
          `}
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
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
            <span style="font-size:12px; font-weight:750; color:#475569;">표지 상단 로고</span>
            ${s.showLogo
              ? `<button type="button" class="btn-el-delete" onclick="removeCanvasElement('logo')" title="표지에서 로고 삭제"><i class="fa-solid fa-trash-can"></i> 삭제</button>`
              : `<button type="button" class="btn-el-restore" style="width:auto; padding:4px 10px; font-size:11px;" onclick="restoreCanvasElement('logo')"><i class="fa-solid fa-plus"></i> 추가</button>`}
          </div>
          ${!s.showLogo ? `
            <div style="text-align:center; padding:12px 0;">
              <p style="font-size:12px; color:#94a3b8; margin-bottom:10px;">상단 로고가 표지에서 삭제되었습니다.</p>
              <button type="button" class="btn-el-restore" onclick="restoreCanvasElement('logo')"><i class="fa-solid fa-plus"></i> 표지에 로고 다시 추가</button>
            </div>
          ` : ''}
          ${s.showLogo ? `
            ${(() => {
              const dSlots = getDualLogoSlotsForStudio();
              if (!dSlots.uploaded && !dSlots.studio) {
                return `
                  <div class="tool-group" style="margin-top:8px;">
                    <button type="button" class="btn-action" style="width:100%; justify-content:center; font-size:12px; background:linear-gradient(135deg,#2563eb,#4f46e5); color:#fff; border:none;" onclick="openLogoDesignModal()">
                      <i class="fa-solid fa-pen-nib"></i> 스튜디오에서 새 로고 만들기
                    </button>
                  </div>`;
              }
              const upActive = dSlots.uploaded && s.logoUrl === dSlots.uploaded;
              const stActive = dSlots.studio && s.logoUrl === dSlots.studio;
              return `
                <div class="tool-group" style="margin-top:8px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:9px;">
                  <label class="tool-label" style="margin-bottom:6px;">내 로고 빠른 선택 (업로드 / 스튜디오)</label>
                  <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px;">
                    <button type="button" onclick="applyDualLogoSlotInStudio('uploaded')" style="cursor:pointer; padding:7px 6px; border-radius:8px; font-size:11px; font-weight:800; border:1.5px solid ${upActive ? '#0284c7' : '#cbd5e1'}; background:${upActive ? '#e0f2fe' : '#ffffff'}; color:${upActive ? '#0369a1' : '#475569'};">
                      ${upActive ? '✓ ' : ''}업로드 로고
                    </button>
                    <button type="button" onclick="applyDualLogoSlotInStudio('studio')" style="cursor:pointer; padding:7px 6px; border-radius:8px; font-size:11px; font-weight:800; border:1.5px solid ${stActive ? '#2563eb' : '#cbd5e1'}; background:${stActive ? '#eff6ff' : '#ffffff'}; color:${stActive ? '#1d4ed8' : '#475569'};">
                      ${stActive ? '✓ ' : ''}스튜디오 로고
                    </button>
                  </div>
                  <button type="button" onclick="openLogoDesignModal()" style="margin-top:6px; width:100%; cursor:pointer; padding:6px; border-radius:7px; font-size:11px; font-weight:750; border:1px dashed #93c5fd; background:#ffffff; color:#2563eb;">
                    <i class="fa-solid fa-pen-nib"></i> 스튜디오 로고 편집 / 새로 만들기
                  </button>
                </div>`;
            })()}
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
        <!-- [카테고리 D] 하단 프로필 · 연락처 바 디자인 & 색상 선택 (프로필 맨 위) -->
        <div class="slot-card" id="cardSecProfileStyle" style="border-color:#bae6fd; background:linear-gradient(180deg, #f8fcff 0%, #ffffff 100%);">
          <div class="form-section-title" style="display:flex; justify-content:space-between; align-items:center;">
            <span><i class="fa-solid fa-rectangle-list" style="color:#0284c7;"></i> 하단 프로필 바 모양 선택</span>
            <div style="display:flex; align-items:center; gap:5px;">
              ${s.showPlanner !== false ? `
                <button type="button" onclick="resetProfileBarColors()" style="font-size:10px; color:#64748b; background:#f1f5f9; border:1px solid #cbd5e1; border-radius:4px; padding:2px 6px; cursor:pointer; font-weight:700;">색상 기본값</button>
                <button type="button" class="btn-el-delete" onclick="removeCanvasElement('planner')" title="표지에서 하단 프로필 바 삭제"><i class="fa-solid fa-trash-can"></i> 삭제</button>
              ` : `
                <button type="button" class="btn-el-restore" style="width:auto; padding:3px 9px; font-size:11px;" onclick="restoreCanvasElement('planner')"><i class="fa-solid fa-plus"></i> 추가</button>
              `}
            </div>
          </div>
          ${s.showPlanner === false ? `
            <div style="text-align:center; padding:14px 6px;">
              <p style="font-size:12px; color:#94a3b8; margin-bottom:10px;">하단 프로필 바가 표지에서 삭제되었습니다.</p>
              <button type="button" class="btn-el-restore" onclick="restoreCanvasElement('planner')"><i class="fa-solid fa-plus"></i> 표지에 하단 프로필 바 다시 추가</button>
            </div>
          ` : `
          <div class="el-sample-grid">
            ${PROFILE_BAR_PRESETS.map(p => `
              <button type="button" class="el-sample-card ${(s.profileBarStyle || 'D-0') === p.id ? 'active' : ''}" onclick="setProfileBarStyle('${p.id}')">
                <div class="el-sample-preview" style="background:${p.previewBg};">${p.previewHtml}</div>
                <div class="el-sample-meta">
                  <span class="el-sample-code">${p.code}</span>
                  <span class="el-sample-name">${p.name}</span>
                </div>
              </button>
            `).join('')}
          </div>

          <!-- 하단 프로필 바 색상 수정 -->
          <div style="margin-top:12px; padding-top:10px; border-top:1px dashed #cbd5e1;">
            <div class="el-color-row" style="margin-top:0;">
              <label class="tool-label" style="margin:0;">바 배경색</label>
              <div class="el-color-swatches">
                ${['#0f172a', '#1e293b', '#0284c7', '#1d4ed8', '#ffffff', '#f8fafc'].map(col => `
                  <button type="button" class="el-swatch-btn" onclick="updateCoverField('profileBgColor', '${col}'); renderToolDrawer();" style="background:${col}; border:${(s.profileBgColor || (s.profileBarStyle==='D-1' ? '#ffffff' : (s.profileBarStyle==='D-6' ? (s.elementColor||'#0284c7') : '#0f172a'))) === col ? '2px solid #0284c7' : '1px solid #cbd5e1'};"></button>
                `).join('')}
                <input type="color" value="${s.profileBgColor || (s.profileBarStyle==='D-1' ? '#ffffff' : (s.profileBarStyle==='D-6' ? (s.elementColor||'#0284c7') : '#0f172a'))}" onchange="updateCoverField('profileBgColor', this.value); renderToolDrawer();" style="width:24px; height:22px; border:1px solid #cbd5e1; border-radius:4px; cursor:pointer; padding:0;">
              </div>
            </div>
            <div class="el-color-row">
              <label class="tool-label" style="margin:0;">포인트 색상</label>
              <div class="el-color-swatches">
                ${['#38bdf8', '#0284c7', '#60a5fa', '#10b981', '#f59e0b', '#e11d48'].map(col => `
                  <button type="button" class="el-swatch-btn" onclick="updateCoverField('profileAccentColor', '${col}'); renderToolDrawer();" style="background:${col}; border:${(s.profileAccentColor || s.accentColor || '#38bdf8') === col ? '2px solid #0f172a' : '1px solid #cbd5e1'};"></button>
                `).join('')}
                <input type="color" value="${s.profileAccentColor || s.accentColor || '#38bdf8'}" onchange="updateCoverField('profileAccentColor', this.value); renderToolDrawer();" style="width:24px; height:22px; border:1px solid #cbd5e1; border-radius:4px; cursor:pointer; padding:0;">
              </div>
            </div>
            <div class="el-color-row">
              <label class="tool-label" style="margin:0;">글자 색상</label>
              <div class="el-color-swatches">
                ${['#ffffff', '#e2e8f0', '#0f172a', '#0284c7', '#fef08a'].map(col => `
                  <button type="button" class="el-swatch-btn" onclick="updateCoverField('profileTextColor', '${col}'); renderToolDrawer();" style="background:${col}; border:${(s.profileTextColor || (s.profileBarStyle==='D-1' ? '#0f172a' : '#ffffff')) === col ? '2px solid #0284c7' : '1px solid #cbd5e1'};"></button>
                `).join('')}
                <input type="color" value="${s.profileTextColor || (s.profileBarStyle==='D-1' ? '#0f172a' : '#ffffff')}" onchange="updateCoverField('profileTextColor', this.value); renderToolDrawer();" style="width:24px; height:22px; border:1px solid #cbd5e1; border-radius:4px; cursor:pointer; padding:0;">
              </div>
            </div>
          </div>

          ${(s.profileBarStyle === 'D-1' || s.profileBarStyle === 'D-2') ? `
            <div class="tool-group" style="margin-top:12px; padding-top:10px; border-top:1px dashed #cbd5e1; margin-bottom:0;">
              <label class="tool-label" style="color:#0284c7;">이메일 주소 (${s.profileBarStyle} 표시용)</label>
              <input type="text" class="tool-input" value="${s.plannerEmail || 'weracle@gmail.com'}" oninput="updateCoverField('plannerEmail', this.value)" placeholder="예: weracle@gmail.com">
            </div>
          ` : ''}

          ${s.profileBarStyle === 'D-6' ? `
            <div class="tool-group" style="margin-top:12px; padding-top:10px; border-top:1px dashed #cbd5e1; margin-bottom:0;">
              <label class="tool-label" style="color:#0284c7;">미니 키워드 태그 (쉼표로 구분 · D-6)</label>
              <input type="text" class="tool-input" value="${s.plannerTags || '무료상담, 친절상담, 전국출장OK'}" oninput="updateCoverField('plannerTags', this.value)">
            </div>
          ` : ''}

          ${s.profileBarStyle === 'D-7' ? `
            <div class="tool-group" style="margin-top:12px; padding-top:10px; border-top:1px dashed #cbd5e1; margin-bottom:0;">
              <label class="tool-label" style="color:#0284c7;">하단 법적 고지 / 안내 문구 (D-7)</label>
              <textarea class="tool-textarea" rows="2" oninput="updateCoverField('plannerNotice', this.value)">${s.plannerNotice || ''}</textarea>
            </div>
          ` : ''}
          `}
        </div>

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
        ` : list.map((item, idx) => {
          const bgStyle = resolveStudioThumbBgStyle(item);
          const hlShort = String(item.headline || item.title || '표지').replace(/\n/g, ' ');
          return `
          <div class="vault-item-card">
            <div class="vault-thumb-row">
              <div class="vault-mini-preview" style="${bgStyle}" onclick="loadDesignFromVault(${idx})" title="클릭하여 불러오기">
                <span>${hlShort.replace(/</g,'&lt;')}</span>
              </div>
              <div style="flex:1; min-width:0; display:flex; flex-direction:column; justify-content:space-between;">
                <div>
                  <div class="vault-item-title" style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${item.title || '맞춤 표지'}</div>
                  <div class="vault-item-meta">
                    <span>${item.clientName || '고객님'}</span>
                    <span>|</span>
                    <span>${item.date || ''}</span>
                  </div>
                </div>
                <div class="vault-item-actions" style="margin-top:6px;">
                  <button type="button" class="btn-vault-load" onclick="loadDesignFromVault(${idx})">
                    <i class="fa-solid fa-arrow-up-right-from-square"></i> 불러오기
                  </button>
                  <button type="button" class="btn-vault-del" onclick="deleteFromVault(${idx})" title="보관함에서 삭제">
                    <i class="fa-solid fa-trash-can"></i> 삭제
                  </button>
                </div>
              </div>
            </div>
          </div>
        `; }).join('')}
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


// =========================================================================
// [COMPLETE TEMPLATES & 2-WAY WORKFLOW HANDLERS]
// =========================================================================
function openCoverQuickChoice() {
  launcherMode = 'cover';
  const launcher = document.getElementById('studioLauncher');
  if (!launcher) return;
  launcher.classList.remove('hidden');
  const btnClose = document.getElementById('btnLauncherClose');
  if (btnClose) btnClose.style.display = 'flex';
  openLauncherCoverChoice();
}
function openCoverEntryModal() { openCoverQuickChoice(); }
function closeCoverEntryModal() { closeLauncher(); }
function enterStudioWorkflow(mode) {
  closeCoverEntryModal();
  if (mode === 'complete') {
    if (!coverState.themeStyle || !coverState.themeStyle.startsWith('tpl_')) {
      applyCompleteTemplate('tpl_general_a', true);
    }
    setStudioTool('templates');
    if (typeof showToast === 'function') showToast('✨ 템플릿 리스트입니다. 원하는 표지를 골라 사진·이름만 바꿔보세요!');
  } else {
    if (coverState.themeStyle && coverState.themeStyle.startsWith('tpl_')) {
      const keepPhoto = coverState.photoUrl;
      const keepLogo = coverState.logoUrl;
  const keepLogoSource = coverState.logoSource;
      const keepPlannerName = coverState.plannerName;
      const keepPlannerRole = coverState.plannerRole;
      const keepPlannerPhone = coverState.plannerPhone;
      const keepPlannerOrg = coverState.plannerOrg;
      const defaultClientNames = new Set(['', '김철수 고객님', '고객님']);
      COMPLETE_COVER_TEMPLATES.forEach(t => { if (t.state && t.state.clientName) defaultClientNames.add(t.state.clientName); });
      const curClientName = (coverState.clientName || '').trim();
      const hasRealClientName = curClientName && !defaultClientNames.has(curClientName);
      Object.assign(coverState, JSON.parse(JSON.stringify(DEFAULT_COVER_TEMPLATE)), {
        clientName: hasRealClientName ? curClientName : DEFAULT_COVER_TEMPLATE.clientName,
        photoUrl: keepPhoto,
        logoUrl: keepLogo,
        plannerName: keepPlannerName,
        plannerRole: keepPlannerRole,
        plannerPhone: keepPlannerPhone,
        plannerOrg: keepPlannerOrg,
        positions: {}
      });
    }
    setStudioTool('bg');
    renderCoverCanvas();
    if (typeof showToast === 'function') showToast('🛠️ 나만의 표지 만들기 모드입니다. 배경·텍스트·정보박스·프로필을 자유롭게 조합해 보세요!');
  }
}
function setCompleteCategory(catId) {
  activeCompleteCategory = catId;
  window.__resetTplDrawerScroll = true;
  renderToolDrawer();
}
function setPhotoShape(shape) {
  coverState.photoShape = shape;
  coverState.showPhoto = true;
  if (shape === 'cutout') isCoverPhotoPanMode = false;
  if (coverState.positions && coverState.positions.photo) {
    coverState.positions.photo = { x: 0, y: 0 };
  }
  renderToolDrawer();
  renderCoverCanvas();
}
function applyCompleteTemplate(tplId, silent) {
  const tpl = COMPLETE_COVER_TEMPLATES.find(t => t.id === tplId);
  if (!tpl) return;
  const keepPhoto = coverState.photoUrl;
  const keepLogo = coverState.logoUrl;
  const keepLogoSource = coverState.logoSource;
  const keepPlannerName = coverState.plannerName;
  const keepPlannerRole = coverState.plannerRole;
  const keepPlannerPhone = coverState.plannerPhone;
  const keepPlannerOrg = coverState.plannerOrg;
  const keepPlannerEmail = coverState.plannerEmail;

  // 이미 연동/입력된 실제 고객 성함 보존 (템플릿 기본 문구가 아닌 경우 유지!)
  const defaultClientNames = new Set(['', '김철수 고객님', '고객님']);
  COMPLETE_COVER_TEMPLATES.forEach(t => { if (t.state && t.state.clientName) defaultClientNames.add(t.state.clientName); });
  const curClientName = (coverState.clientName || '').trim();
  const hasRealClientName = curClientName && !defaultClientNames.has(curClientName);

  const fresh = JSON.parse(JSON.stringify(DEFAULT_COVER_TEMPLATE));
  Object.assign(coverState, fresh, tpl.state, {
    mainColor: tpl.state.elementColor || fresh.elementColor,
    clientName: hasRealClientName ? curClientName : (tpl.state.clientName || fresh.clientName),
    photoUrl: keepPhoto || fresh.photoUrl,
    logoUrl: keepLogo || '',
    logoSource: keepLogoSource || '',
    plannerName: keepPlannerName || fresh.plannerName,
    plannerRole: keepPlannerRole || fresh.plannerRole,
    plannerPhone: keepPlannerPhone || fresh.plannerPhone,
    plannerOrg: keepPlannerOrg || fresh.plannerOrg,
    plannerEmail: keepPlannerEmail || fresh.plannerEmail,
    positions: {}
  });
  applyCoverDocTypeText(coverState, coverDocType);
  if (typeof deselectCanvasElement === 'function') deselectCanvasElement();
  renderToolNav();
  renderToolDrawer();
  renderCoverCanvas();
  if (!silent && typeof showToast === 'function') {
    showToast('✨ [' + tpl.name + '] 템플릿이 적용되었습니다! 사진·제목·배경을 클릭해 수정하세요.');
  }
}
function openAllTemplatesModal(catId) {
  if (catId) activeCompleteCategory = catId;
  const titleEl = document.getElementById('allTplModalTitleText');
  if (titleEl) {
    titleEl.innerText = (coverDocType === 'proposal')
      ? '가입제안서 표지 템플릿 50종 전체 모아보기'
      : '보장분석 표지 템플릿 50종 전체 모아보기';
  }
  const m = document.getElementById('allTemplatesModal');
  if (m) {
    m.style.display = 'flex';
    renderAllTemplatesModalGrid();
  }
}
function closeAllTemplatesModal() {
  const m = document.getElementById('allTemplatesModal');
  if (m) m.style.display = 'none';
}
function setAllModalCategory(catId) {
  activeCompleteCategory = catId;
  renderAllTemplatesModalGrid();
  if (currentTool === 'templates') renderToolDrawer();
}
function pickTemplateFromLightbox(tplId) {
  closeAllTemplatesModal();
  window.__scrollActiveTemplateIntoView = true;
  applyCompleteTemplate(tplId);
  if (currentTool !== 'templates') { window.__scrollActiveTemplateIntoView = true; setStudioTool('templates'); }
}
function renderAllTemplatesModalGrid() {
  const catBar = document.getElementById('allTplModalCatBar');
  const grid = document.getElementById('allTplModalGrid');
  if (!catBar || !grid) return;
  catBar.innerHTML = COMPLETE_TEMPLATE_CATEGORIES.map(c =>
    '<button type="button" class="tpl-cat-pill ' + (activeCompleteCategory === c.id ? 'active' : '') + '" onclick="setAllModalCategory(\'' + c.id + '\')">' + c.label + '</button>'
  ).join('');
  const list = (activeCompleteCategory === 'all')
    ? COMPLETE_COVER_TEMPLATES
    : COMPLETE_COVER_TEMPLATES.filter(t => t.category === activeCompleteCategory);
  grid.innerHTML = list.map(tpl => {
    const isActive = (coverState.themeStyle === tpl.id);
    return '<button type="button" class="all-tpl-big-card ' + (isActive ? 'active' : '') + '" onclick="pickTemplateFromLightbox(\'' + tpl.id + '\')">'
      + (isActive ? '<span class="tpl-active-badge"><i class="fa-solid fa-check"></i> 적용중</span>' : '')
      + '<div class="all-tpl-big-stage"><div class="all-tpl-big-inner">' + renderCompleteTemplateThumb(tpl) + '</div></div>'
      + '<div class="tpl-card-head"><span class="tpl-card-cat">' + tpl.catLabel + '</span><span class="tpl-card-code">' + tpl.code + '</span></div>'
      + '<div class="tpl-card-title">' + tpl.name + '</div>'
      + '<div class="tpl-card-desc">' + tpl.desc + '</div>'
      + '</button>';
  }).join('');
}
function resetCompleteTemplateBgColor() {
  const tpl = COMPLETE_COVER_TEMPLATES.find(t => t.id === coverState.themeStyle);
  if (!tpl) return;
  coverState.bgColor = tpl.state.bgColor;
  coverState.elementColor = tpl.state.elementColor;
  coverState.mainColor = tpl.state.elementColor;
  coverState.accentColor = tpl.state.accentColor;
  renderToolDrawer();
  renderCoverCanvas();
  if (typeof showToast === 'function') showToast('원본 일러스트 색감으로 복원되었습니다.');
}
function renderCompleteTemplateThumb(tpl) {
  const st = applyCoverDocTypeText(Object.assign({}, tpl.state), coverDocType);
  const bgHtml = getCompleteTemplateBgLayer(tpl.id, st.bgColor, st.elementColor, st.accentColor, 'thumb_' + tpl.id);
  const isBook = tpl.layoutType === 'book_cover';
  const hLines = String(st.headline || '').replace(/</g, '&lt;').replace(/\n/g, '<br>');
  const hCol = st.headlineColor || '#0f172a';
  const hSecond = st.headlineSecondColor || st.elementColor || '#0284c7';
  const shape = st.photoShape || 'cutout';
  const thumbPhotoSrc = (coverState && coverState.photoUrl) ? coverState.photoUrl : 'assets/tpl_bg/default_advisor_cutout.png';
  let miniPhoto = '';
  if (shape === 'circle') {
    miniPhoto = '<div style="position:absolute; right:32px; bottom:72px; width:140px; height:140px; border-radius:50%; background:linear-gradient(180deg,#f8fafc,#e2e8f0); border:5px solid #ffffff; box-shadow:0 8px 20px rgba(0,0,0,0.22); z-index:24; overflow:hidden;"><img src="' + thumbPhotoSrc + '" style="width:100%; height:100%; object-fit:cover; object-position:center 8%; display:block;" /></div>';
  } else if (shape === 'square') {
    miniPhoto = '<div style="position:absolute; right:32px; bottom:74px; width:126px; height:150px; border-radius:10px; background:linear-gradient(180deg,#f8fafc,#e2e8f0); border:4px solid ' + st.accentColor + '; box-shadow:0 10px 22px rgba(0,0,0,0.34); z-index:24; overflow:hidden;"><img src="' + thumbPhotoSrc + '" style="width:100%; height:100%; object-fit:cover; object-position:center 8%; display:block;" /></div>';
  } else {
    miniPhoto = '<img src="' + thumbPhotoSrc + '" style="position:absolute; right:18px; bottom:44px; height:365px; width:auto; object-fit:contain; z-index:18; filter:drop-shadow(0 12px 18px rgba(0,0,0,0.28)); display:block;" />';
  }
  const darkLower = !!tpl.darkLowerBand;
  const miniSlogan = isBook
    ? '<div style="position:absolute; left:38px; bottom:90px; max-width:340px; z-index:20; color:' + (darkLower ? '#ffffff' : '#1e293b') + '; font-size:18px; font-weight:800; line-height:1.45;">' + String(st.sloganBody || '').replace(/\n/g, '<br>') + '</div>'
    : '<div style="position:absolute; left:36px; top:350px; width:260px; z-index:20; display:flex; flex-direction:column; gap:12px;"><div style="height:22px; width:90%; border-radius:6px; background:' + hSecond + '; opacity:0.85;"></div><div style="height:22px; width:78%; border-radius:6px; background:' + hSecond + '; opacity:0.65;"></div><div style="height:22px; width:84%; border-radius:6px; background:' + hSecond + '; opacity:0.5;"></div></div>';
  const miniFooter = '<div style="position:absolute; bottom:0; left:0; right:0; height:46px; background:' + (st.profileBgColor || '#0f172a') + '; z-index:30; display:flex; align-items:center; justify-content:space-between; padding:0 24px; color:' + (st.profileTextColor || '#ffffff') + '; font-size:14px; font-weight:800;"><span>위라클 파트너</span><span>010-1234-5678</span></div>';

  return `
    <div style="position:relative; width:595px; height:842px; overflow:hidden; background:${st.bgColor};">
      ${bgHtml}
      <div style="position:relative; z-index:20; padding:${tpl.id==='tpl_poster_navy' ? '44px 44px 0' : '36px 38px 0'};">
        <div style="font-size:17px; font-weight:800; color:${st.clientColor || st.elementColor}; margin-bottom:10px;">${st.clientSub} · ${st.clientName}</div>
        <div style="font-size:${isBook ? 36 : 48}px; font-weight:900; line-height:1.15; color:${hCol}; letter-spacing:-1px;">${hLines}</div>
      </div>
      ${miniSlogan}
      ${miniPhoto}
      ${miniFooter}
    </div>
  `;
}

// =========================================================================
// [NEW ELEMENTS HELPER HANDLERS: A, B, C, D]
// =========================================================================
function setHeadlineMode(mode) {
  coverState.headlineMode = mode;
  if (mode === 'effect' && (!coverState.headlineEffect || coverState.headlineEffect === 'default')) {
    coverState.headlineEffect = 'A-1';
  }
  renderToolDrawer();
  renderCoverCanvas();
}
function setHeadlineFont(fontId) {
  coverState.headlineMode = 'font';
  coverState.headlineFont = fontId;
  renderToolDrawer();
  renderCoverCanvas();
}
function setHeadlineEffect(effectId) {
  coverState.headlineMode = 'effect';
  coverState.headlineEffect = effectId;
  renderToolDrawer();
  renderCoverCanvas();
}
function setInfoBoxMode(mode) {
  coverState.infoBoxMode = mode;
  renderToolDrawer();
  renderCoverCanvas();
}
function setInfoBoxStyle(styleId) {
  coverState.infoBoxMode = 'box';
  coverState.infoBoxStyle = styleId;
  renderToolDrawer();
  renderCoverCanvas();
}
function setChecklistStyle(styleId) {
  coverState.infoBoxMode = 'checklist';
  coverState.checklistStyle = styleId;
  renderToolDrawer();
  renderCoverCanvas();
}
function updateInfoBoxFirstLine(val) {
  const lines = String(coverState.infoBoxItems || '').split('\n');
  lines[0] = val;
  coverState.infoBoxItems = lines.join('\n');
  renderCoverCanvas();
}
function resetInfoBoxColors() {
  coverState.infoBoxAccentColor = '';
  coverState.infoBoxBgColor = '';
  coverState.infoBoxTextColor = '';
  coverState.summaryCheckColor = '';
  renderToolDrawer();
  renderCoverCanvas();
}
function setProfileBarStyle(styleId) {
  coverState.profileBarStyle = styleId;
  renderToolDrawer();
  renderCoverCanvas();
}
function resetProfileBarColors() {
  coverState.profileBgColor = '';
  coverState.profileAccentColor = '';
  coverState.profileTextColor = '';
  renderToolDrawer();
  renderCoverCanvas();
}
function removeCanvasElement(elementId) {
  const toggleMap = {
    headline: { key: 'showHeadline', label: '메인 대제목' },
    client:   { key: 'showClient', label: '고객 성함' },
    slogan:   { key: 'showSloganBox', label: '다짐 & 슬로건 박스' },
    summary:  { key: 'showSummaryBox', label: '정보박스' },
    photo:    { key: 'showPhoto', label: '인물 사진' },
    logo:     { key: 'showLogo', label: '상단 로고' },
    planner:  { key: 'showPlanner', label: '하단 프로필 바' }
  };
  const info = toggleMap[elementId];
  if (!info) return;
  coverState[info.key] = false;
  if (typeof deselectCanvasElement === 'function') deselectCanvasElement();
  renderToolDrawer();
  renderCoverCanvas();
  if (typeof showToast === 'function') showToast(info.label + '이(가) 표지에서 삭제되었습니다. (좌측 탭에서 다시 추가 가능)');
}
function restoreCanvasElement(elementId) {
  const toggleMap = {
    headline: { key: 'showHeadline', label: '메인 대제목' },
    client:   { key: 'showClient', label: '고객 성함' },
    slogan:   { key: 'showSloganBox', label: '다짐 & 슬로건 박스' },
    summary:  { key: 'showSummaryBox', label: '정보박스' },
    photo:    { key: 'showPhoto', label: '인물 사진' },
    logo:     { key: 'showLogo', label: '상단 로고' },
    planner:  { key: 'showPlanner', label: '하단 프로필 바' }
  };
  const info = toggleMap[elementId];
  if (!info) return;
  coverState[info.key] = true;
  renderToolDrawer();
  renderCoverCanvas();
  if (typeof showToast === 'function') showToast(info.label + '이(가) 표지에 다시 추가되었습니다.');
}
document.addEventListener('keydown', function(e) {
  if ((e.key === 'Delete' || e.key === 'Backspace') && currentMode === 'cover' && selectedElementId) {
    const tag = (document.activeElement && document.activeElement.tagName || '').toLowerCase();
    const isEditing = tag === 'input' || tag === 'textarea' || (document.activeElement && document.activeElement.isContentEditable);
    if (!isEditing) {
      e.preventDefault();
      removeCanvasElement(selectedElementId);
    }
  }
});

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
    const file = input.files[0];
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target.result;
      coverState.photoUrl = dataUrl;
      coverState.showPhoto = true;
      coverState.photoOffsetX = 0;
      coverState.photoOffsetY = 0;
      coverState.photoZoom = 100;
      const isTransparentPng = /^image\/(png|webp)/i.test(file.type || '');
      if (!isTransparentPng && coverState.photoShape !== 'circle' && coverState.photoShape !== 'square') {
        coverState.photoShape = 'original';
      }
      renderToolDrawer();
      renderCoverCanvas();
      showToast('내 사진이 등록되었습니다. 틀 안에서 위치와 크기를 자유롭게 조절할 수 있어요!');
      if (typeof uploadVaultImageToStorage === 'function') {
        const tag = isTransparentPng ? 'cutout' : 'photo';
        uploadVaultImageToStorage(file, tag).then((url) => {
          if (url && coverState.photoUrl === dataUrl) {
            coverState.photoUrl = url;
          }
        }).catch(() => {});
      }
    };
    reader.readAsDataURL(file);
  }
}

function resetToSuitCharacter() {
  coverState.photoUrl = getCleanSuitSvgUrl();
  coverState.photoSize = 100;
  coverState.photoFlip = false;
  coverState.photoOffsetX = 0;
  coverState.photoOffsetY = 0;
  coverState.photoZoom = 100;
  isCoverPhotoPanMode = false;
  renderToolDrawer();
  renderCoverCanvas();
  showToast('기본 정장 캐릭터로 복원되었습니다.');
}

function getRegisteredLogo() {
  const myData = getMyPageRegisteredData();
  if (myData.logo) return myData.logo;
  return '';
}

function applyLatestMyPageAssetsToCover(targetState) {
  if (!targetState) return;
  const myData = getMyPageRegisteredData();
  // 로고: 비어있거나, 구형 샘플 로고이거나, 마이페이지 자동연동 표지인 경우 최신 마이페이지 로고로 갱신
  if (myData.logo && targetState.showLogo !== false) {
    if (!targetState.logoUrl || isLegacySampleLogoUrl(targetState.logoUrl) || targetState.logoSource === 'mypage') {
      targetState.logoUrl = myData.logo;
      targetState.logoSource = 'mypage';
    }
  } else if (targetState.logoUrl && isLegacySampleLogoUrl(targetState.logoUrl)) {
    targetState.logoUrl = '';
  }
  // 인물 사진: 기본 샘플 이미지 상태이고 마이페이지 아바타가 있으면 자동 반영
  if (myData.avatar) {
    const curP = String(targetState.photoUrl || '');
    const isDefaultPhoto = !curP || curP.includes('default_advisor_cutout.png') || curP.startsWith('data:image/svg+xml') || isLegacySampleAvatarUrl(curP);
    if (isDefaultPhoto) {
      targetState.photoUrl = myData.avatar;
    }
  }
  // 설계사 기본값이 그대로 남아있는 경우 최신 마이페이지 정보로 자동 채움
  if (myData.name && (!targetState.plannerName || targetState.plannerName === '설계사')) {
    targetState.plannerName = myData.name;
  }
  if (myData.role && (!targetState.plannerRole || targetState.plannerRole === '수석 컨설턴트')) {
    targetState.plannerRole = myData.role;
  }
  if (myData.phone && (!targetState.plannerPhone || targetState.plannerPhone === '010-1234-5678')) {
    targetState.plannerPhone = myData.phone;
  }
  if (myData.company && (!targetState.plannerOrg || targetState.plannerOrg === '위라클 파이낸셜')) {
    targetState.plannerOrg = myData.company;
  }
}

async function syncProfileFromSupabaseDirectly() {
  try {
    let sb = null;
    try { if (window.parent && window.parent !== window && window.parent.sb) sb = window.parent.sb; } catch(e) {}
    if (!sb && window.sb) sb = window.sb;
    if (!sb && typeof getSupabaseClient === 'function') sb = getSupabaseClient();
    if (!sb && window.supabase && typeof SUPABASE_URL !== 'undefined' && typeof SUPABASE_ANON_KEY !== 'undefined') {
      sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    }
    if (!sb || !sb.auth) return false;

    const { data: sessionData } = await sb.auth.getSession();
    const user = sessionData && sessionData.session ? sessionData.session.user : null;
    if (!user || !user.id) return false;

    const { data: prof } = await sb
      .from('profiles')
      .select('id, name, nickname, position, company, phone, logo_url, avatar_url, slogan')
      .eq('id', user.id)
      .single();

    if (prof && typeof prof === 'object') {
      const merged = Object.assign({}, window.currentProfile || {}, prof);
      if (isLegacySampleLogoUrl(merged.logo_url)) {
        const lsLogo = localStorage.getItem('weracle_user_logo');
        merged.logo_url = (lsLogo && !isLegacySampleLogoUrl(lsLogo)) ? lsLogo : '';
      } else if (merged.logo_url) {
        try { localStorage.setItem('weracle_user_logo', merged.logo_url); } catch(e) {}
      }
      if (isLegacySampleAvatarUrl(merged.avatar_url)) {
        const lsAv = localStorage.getItem('weracle_user_avatar');
        merged.avatar_url = (lsAv && !isLegacySampleAvatarUrl(lsAv)) ? lsAv : '';
      } else if (merged.avatar_url) {
        try { localStorage.setItem('weracle_user_avatar', merged.avatar_url); } catch(e) {}
      }
      window.currentProfile = merged;
      try {
        const prevCached = JSON.parse(localStorage.getItem('cached_profile') || '{}');
        localStorage.setItem('cached_profile', JSON.stringify(Object.assign({}, prevCached, merged)));
      } catch(e) {}
      return true;
    }
  } catch(e) {
    console.warn('[Studio] Supabase direct profile sync skipped:', e.message || e);
  }
  return false;
}

function handleLogoUpload(input) {
  if (input.files && input.files[0]) {
    const file = input.files[0];
    const reader = new FileReader();
    reader.onload = async (e) => {
      const dataUrl = await normalizeUploadedLogoDataUrlToStudioSpec(e.target.result, 500, 220);
      coverState.logoUrl = dataUrl;
      coverState.logoSource = 'custom';
      renderToolDrawer();
      renderCoverCanvas();
      showToast('상단 로고가 스튜디오 표준 규격으로 최적화되어 등록되었습니다.');
      if (typeof uploadVaultImageToStorage === 'function') {
        uploadVaultImageToStorage(dataUrl, 'logo').then((url) => {
          if (url) {
            if (coverState.logoUrl === dataUrl) coverState.logoUrl = url;
            try { localStorage.setItem('weracle_user_logo', url); } catch(err) {}
          }
        }).catch(() => {});
      } else {
        try { localStorage.setItem('weracle_user_logo', dataUrl); } catch(err) {}
      }
    };
    reader.readAsDataURL(file);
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
    summary:  { tool: 'infobox', cardId: 'cardSecSummary' },
    photo:    { tool: 'photo', cardId: 'cardSecPhoto' },
    logo:     { tool: 'logo', cardId: 'cardSecLogo' },
    planner:  { tool: 'profile', cardId: 'cardSecPlanner' }
  };

  const linked = linkMap[elementId];
  if (linked) {
    // 사진 요소 클릭 시 이미 '액자(frame)' 또는 '사진(photo)' 탭에 있으면 현재 모드를 유지!
    if (elementId === 'photo' && (currentTool === 'frame' || currentTool === 'photo')) {
      highlightLeftDrawerCard(currentTool === 'frame' ? 'cardSecFrame' : 'cardSecPhoto');
    } else {
      const targetTool = (elementId === 'photo') ? 'frame' : linked.tool;
      const targetCard = (elementId === 'photo') ? 'cardSecFrame' : linked.cardId;
      if (currentTool !== targetTool) {
        setStudioTool(targetTool);
      }
      highlightLeftDrawerCard(targetCard);
    }
  }

  updateSelectionOverlay();
}

let isCoverPhotoPanMode = false;
let isPanningCoverPhoto = false;
let panStartClientX = 0;
let panStartClientY = 0;
let panInitialOffX = 0;
let panInitialOffY = 0;

function nudgeCoverFramePos(dx, dy) {
  const pos = getElementPos('photo');
  pos.x = Math.round((pos.x || 0) + dx);
  pos.y = Math.round((pos.y || 0) + dy);
  const el = document.getElementById('canvasEl_photo');
  if (el) el.style.transform = `translate(${pos.x}px, ${pos.y}px)`;
  const lbl = document.getElementById('lblFramePosXY');
  if (lbl) lbl.innerText = `X ${pos.x} · Y ${pos.y}`;
  if (selectedElementId === 'photo') updateSelectionOverlay();
}

function toggleCoverPhotoPanMode(forceVal) {
  const shape = coverState.photoShape || 'cutout';
  if (shape === 'cutout') {
    isCoverPhotoPanMode = false;
    setStudioTool('photo');
    return;
  }
  const nextPan = (typeof forceVal === 'boolean') ? forceVal : !isCoverPhotoPanMode;
  setStudioTool(nextPan ? 'photo' : 'frame');
  if (nextPan) {
    showToast('사진 편집 모드 — 드래그로 액자 안 사진 이동 · 휠로 확대/축소하세요.');
  } else {
    showToast('액자 편집 모드 — 드래그로 액자 위치 이동 · 모서리로 액자 크기를 조절하세요.');
  }
}

function fitCoverFrameImg(img) {
  if (!img) return;
  const box = img.parentElement;
  if (!box) return;
  const shape = coverState.photoShape || 'cutout';
  if (shape === 'circle' || shape === 'square') {
    const bw = box.clientWidth || parseFloat(box.style.width) || 150;
    const bh = box.clientHeight || parseFloat(box.style.height) || 150;
    const nw = img.naturalWidth || bw;
    const nh = img.naturalHeight || bh;
    if (nw > 0 && nh > 0 && bw > 0 && bh > 0) {
      const imgRatio = nw / nh;
      const boxRatio = bw / bh;
      // 원본 비율 100% 유지하면서 틀을 빈틈없이 채움 (찌그러짐/깨짐 0%)
      if (imgRatio > boxRatio) {
        img.style.height = '100%';
        img.style.width = 'auto';
      } else {
        img.style.width = '100%';
        img.style.height = 'auto';
      }
    }
  }
  applyCoverPhotoTransformToDOM();
}

function applyCoverPhotoTransformToDOM() {
  const img = document.getElementById('canvasImg_photo');
  if (!img) return;
  const shape = coverState.photoShape || 'cutout';
  const flip = coverState.photoFlip ? 'scaleX(-1)' : '';
  const offX = Math.round(Number(coverState.photoOffsetX) || 0);
  const offY = Math.round(Number(coverState.photoOffsetY) || 0);
  const zoom = Math.max(50, Math.min(260, Number(coverState.photoZoom) || 100)) / 100;

  if (shape === 'circle' || shape === 'square') {
    img.style.transform = `translate(calc(-50% + ${offX}px), calc(-50% + ${offY}px)) scale(${zoom}) ${flip}`.trim();
  } else if (shape === 'original') {
    img.style.transform = `translate(${offX}px, ${offY}px) scale(${zoom}) ${flip}`.trim();
  } else {
    img.style.transform = flip;
  }
}

function updateCoverPhotoOffset(x, y) {
  coverState.photoOffsetX = Math.max(-140, Math.min(140, Math.round(Number(x) || 0)));
  coverState.photoOffsetY = Math.max(-140, Math.min(140, Math.round(Number(y) || 0)));
  const lx = document.getElementById('lblCoverPhotoOffX');
  const ly = document.getElementById('lblCoverPhotoOffY');
  const rx = document.getElementById('rangeCoverPhotoOffX');
  const ry = document.getElementById('rangeCoverPhotoOffY');
  if (lx) lx.innerText = coverState.photoOffsetX + 'px';
  if (ly) ly.innerText = coverState.photoOffsetY + 'px';
  if (rx) rx.value = coverState.photoOffsetX;
  if (ry) ry.value = coverState.photoOffsetY;
  applyCoverPhotoTransformToDOM();
}

function updateCoverPhotoZoom(zoom) {
  coverState.photoZoom = Math.max(50, Math.min(260, Math.round(Number(zoom) || 100)));
  const lz = document.getElementById('lblCoverPhotoZoom');
  const rz = document.getElementById('rangeCoverPhotoZoom');
  if (lz) lz.innerText = coverState.photoZoom + '%';
  if (rz) rz.value = coverState.photoZoom;
  applyCoverPhotoTransformToDOM();
}

function panCoverPhoto(dx, dy) {
  const shape = coverState.photoShape || 'cutout';
  if (shape === 'cutout') {
    const pos = getElementPos('photo');
    pos.x = Math.round((pos.x || 0) + dx);
    pos.y = Math.round((pos.y || 0) + dy);
    const el = document.getElementById('canvasEl_photo');
    if (el) el.style.transform = `translate(${pos.x}px, ${pos.y}px)`;
    if (selectedElementId === 'photo') updateSelectionOverlay();
  } else {
    updateCoverPhotoOffset((coverState.photoOffsetX || 0) + dx, (coverState.photoOffsetY || 0) + dy);
  }
}

function resetCoverPhotoInner() {
  const shape = coverState.photoShape || 'cutout';
  if (shape === 'cutout') {
    resetCanvasElementPosition('photo');
    return;
  }
  coverState.photoOffsetX = 0;
  coverState.photoOffsetY = 0;
  coverState.photoZoom = 100;
  updateCoverPhotoOffset(0, 0);
  updateCoverPhotoZoom(100);
}

function onCoverPhotoWheel(e) {
  const shape = coverState.photoShape || 'cutout';
  if (shape === 'cutout') return;
  if (!isCoverPhotoPanMode && !e.altKey && !e.ctrlKey) return;
  e.preventDefault();
  e.stopPropagation();
  const delta = e.deltaY < 0 ? 8 : -8;
  updateCoverPhotoZoom((coverState.photoZoom || 100) + delta);
}

function deselectCanvasElement() {
  selectedElementId = null;
  if (isCoverPhotoPanMode) {
    isCoverPhotoPanMode = false;
    if (currentTool === 'photo') renderToolDrawer();
  }
  const overlay = document.getElementById('canvasSelectionOverlay');
  if (overlay) overlay.classList.remove('active');
  document.querySelectorAll('.canvas-movable').forEach(el => {
    el.classList.remove('canvas-active');
    el.style.outline = '';
  });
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

  // Exact target bounds: framed photos measure the outer frame; cutout/logo measure img; headline measures h1
  let measureEl = targetEl;
  if (selectedElementId === 'logo' || (selectedElementId === 'photo' && (!coverState.photoShape || coverState.photoShape === 'cutout'))) {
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
      <button type="button" class="quick-tb-btn btn-delete" onclick="removeCanvasElement('planner')" title="표지에서 삭제">
        <i class="fa-solid fa-trash-can"></i> 삭제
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
      <button type="button" class="quick-tb-btn btn-delete" onclick="removeCanvasElement('client')" title="표지에서 삭제">
        <i class="fa-solid fa-trash-can"></i> 삭제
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
      ${(coverState.photoShape && coverState.photoShape !== 'cutout') ? `
        <button type="button" class="quick-tb-btn" onclick="setStudioTool('frame')" style="${currentTool==='frame' ? 'background:#0284c7; color:#ffffff; border-color:#0284c7;' : ''}" title="액자 모양·크기·위치 수정">
          <i class="fa-regular fa-square"></i> 액자
        </button>
        <button type="button" class="quick-tb-btn" onclick="setStudioTool('photo')" style="${currentTool==='photo' ? 'background:#0284c7; color:#ffffff; border-color:#0284c7;' : ''}" title="액자 안 사진 위치·크기 수정">
          <i class="fa-solid fa-camera"></i> 사진안
        </button>
      ` : ''}
      <button type="button" class="quick-tb-btn" onclick="togglePhotoFlip()" title="좌우 반전">
        <i class="fa-solid fa-arrows-left-right"></i> 반전
      </button>
    ` : ''}
    <button type="button" class="quick-tb-btn" onclick="resetCanvasElementPosition('${elementId}')" title="원래 위치로 리셋">
      <i class="fa-solid fa-rotate-left"></i> 위치리셋
    </button>
    <button type="button" class="quick-tb-btn btn-delete" onclick="removeCanvasElement('${elementId}')" title="표지에서 삭제">
      <i class="fa-solid fa-trash-can"></i> 삭제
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

  if (elementId !== 'photo' && isCoverPhotoPanMode) {
    isCoverPhotoPanMode = false;
  }
  selectCanvasElement(elementId);

  // 틀 안 사진 이동 모드(또는 Shift+드래그): 바깥 틀은 고정하고 안쪽 사진만 자유롭게 이동!
  const shape = coverState.photoShape || 'cutout';
  if (elementId === 'photo' && shape !== 'cutout' && (isCoverPhotoPanMode || e.shiftKey)) {
    isPanningCoverPhoto = true;
    panStartClientX = e.clientX;
    panStartClientY = e.clientY;
    panInitialOffX = Number(coverState.photoOffsetX) || 0;
    panInitialOffY = Number(coverState.photoOffsetY) || 0;
    const targetEl = document.getElementById('canvasEl_photo');
    if (targetEl) targetEl.style.cursor = 'grabbing';
    window.addEventListener('mousemove', onCanvasDragMouseMove);
    window.addEventListener('mouseup', onCanvasDragMouseUp);
    return;
  }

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
  if (isPanningCoverPhoto) {
    const dx = (e.clientX - panStartClientX) / currentZoom;
    const dy = (e.clientY - panStartClientY) / currentZoom;
    updateCoverPhotoOffset(panInitialOffX + dx, panInitialOffY + dy);
    return;
  }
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
    } else if (selectedElementId === 'photo') {
      const lblF = document.getElementById('lblFramePosXY');
      if (lblF) lblF.innerText = `X ${pos.x} · Y ${pos.y}`;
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
  if (isPanningCoverPhoto) {
    isPanningCoverPhoto = false;
    const targetEl = document.getElementById('canvasEl_photo');
    if (targetEl) targetEl.style.cursor = isCoverPhotoPanMode ? 'grab' : 'move';
  }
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
  else if (targetCardId === 'cardSecSummary') currentTool = 'infobox';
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

  // 2. Photo HTML (원본 비율 100% 유지 + 틀 안 자유 이동/확대축소 지원 · html2canvas 왜곡 0%)
  let photoHtml = '';
  if (s.showPhoto && s.photoUrl) {
    const sc = (s.photoSize || 100) / 100;
    const flip = s.photoFlip ? 'scaleX(-1)' : '';
    const shape = s.photoShape || 'cutout';
    const offX = Math.round(Number(s.photoOffsetX) || 0);
    const offY = Math.round(Number(s.photoOffsetY) || 0);
    const pZoom = Math.max(50, Math.min(260, Number(s.photoZoom) || 100)) / 100;
    const panCursor = isCoverPhotoPanMode ? 'cursor:grab; outline:2.5px dashed #0284c7;' : '';

    if (shape === 'circle') {
      const dia = Math.max(84, Math.min(340, Math.round(152 * sc)));
      photoHtml = `
        <div id="canvasEl_photo" class="canvas-movable" onmousedown="onCanvasMovableMouseDown(event, 'photo')" ondblclick="toggleCoverPhotoPanMode()" onwheel="onCoverPhotoWheel(event)" title="드래그: 틀 위치 이동 · 더블클릭: 틀 안 사진 자유 이동/확대" style="transform:translate(${posPhoto.x}px, ${posPhoto.y}px); position:absolute; right:36px; bottom:74px; z-index:24; width:${dia}px; height:${dia}px; border-radius:50%; overflow:hidden; border:4px solid #ffffff; box-shadow:0 10px 26px rgba(15,23,42,0.24), 0 0 0 2px ${accent}55; background:linear-gradient(180deg, #f8fafc 0%, #e2e8f0 100%); pointer-events:auto; box-sizing:border-box; ${panCursor}">
          <img id="canvasImg_photo" src="${s.photoUrl}" onload="fitCoverFrameImg(this)" style="position:absolute; left:50%; top:50%; width:100%; height:auto; max-width:none; max-height:none; transform:translate(calc(-50% + ${offX}px), calc(-50% + ${offY}px)) scale(${pZoom}) ${flip}; transform-origin:center center; image-rendering:auto; display:block; pointer-events:none;" />
        </div>
      `;
    } else if (shape === 'square') {
      const boxW = Math.max(96, Math.min(360, Math.round(176 * sc)));
      const boxH = Math.max(116, Math.min(440, Math.round(220 * sc)));
      photoHtml = `
        <div id="canvasEl_photo" class="canvas-movable" onmousedown="onCanvasMovableMouseDown(event, 'photo')" ondblclick="toggleCoverPhotoPanMode()" onwheel="onCoverPhotoWheel(event)" title="드래그: 액자 위치 이동 · 더블클릭: 액자 안 사진 자유 이동/확대" style="transform:translate(${posPhoto.x}px, ${posPhoto.y}px); position:absolute; right:36px; bottom:76px; z-index:24; width:${boxW}px; height:${boxH}px; border-radius:10px; overflow:hidden; border:3.5px solid ${accent}; background:linear-gradient(180deg, #f8fafc 0%, #e2e8f0 100%); box-shadow:0 12px 28px rgba(0,0,0,0.30); pointer-events:auto; box-sizing:border-box; ${panCursor}">
          <img id="canvasImg_photo" src="${s.photoUrl}" onload="fitCoverFrameImg(this)" style="position:absolute; left:50%; top:50%; width:100%; height:auto; max-width:none; max-height:none; transform:translate(calc(-50% + ${offX}px), calc(-50% + ${offY}px)) scale(${pZoom}) ${flip}; transform-origin:center center; image-rendering:auto; display:block; pointer-events:none;" />
        </div>
      `;
    } else if (shape === 'original') {
      const maxH = Math.max(120, Math.min(760, Math.round(320 * sc)));
      const maxW = Math.max(120, Math.min(540, Math.round(320 * sc)));
      photoHtml = `
        <div id="canvasEl_photo" class="canvas-movable" onmousedown="onCanvasMovableMouseDown(event, 'photo')" ondblclick="toggleCoverPhotoPanMode()" onwheel="onCoverPhotoWheel(event)" title="원본 비율 유지 · 더블클릭: 사진 내부 확대/이동" style="transform:translate(${posPhoto.x}px, ${posPhoto.y}px); position:absolute; right:28px; bottom:64px; z-index:24; display:inline-block; line-height:0; border-radius:10px; overflow:hidden; box-shadow:0 12px 28px rgba(0,0,0,0.28); pointer-events:auto; ${panCursor}">
          <img id="canvasImg_photo" src="${s.photoUrl}" style="display:block; width:auto; height:auto; max-width:${maxW}px; max-height:${maxH}px; transform:translate(${offX}px, ${offY}px) scale(${pZoom}) ${flip}; transform-origin:center center; image-rendering:auto; pointer-events:none;" />
        </div>
      `;
    } else {
      const photoH = Math.max(140, Math.min(780, Math.round(440 * sc)));
      photoHtml = `
        <div id="canvasEl_photo" class="canvas-movable" onmousedown="onCanvasMovableMouseDown(event, 'photo')" title="드래그하여 내 사진 위치/크기 자유 조절" style="transform:translate(${posPhoto.x}px, ${posPhoto.y}px); position:absolute; right:20px; bottom:44px; z-index:18; display:inline-flex; align-items:flex-end; justify-content:center; pointer-events:auto; line-height:0;">
          <img id="canvasImg_photo" src="${s.photoUrl}" style="height:auto; max-height:${photoH}px; width:auto; max-width:560px; transform:${flip}; transform-origin:bottom center; image-rendering:auto; filter:drop-shadow(0 20px 25px rgba(0,0,0,0.3)); -webkit-mask-image:linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 90%, rgba(0,0,0,0) 100%); mask-image:linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 90%, rgba(0,0,0,0) 100%); display:block; pointer-events:none;" />
        </div>
      `;
    }
  }

  // 3. Footer Bar HTML (카테고리 D: 기본 색상 통일 + 사용자 색상 수정 100% 반영)
  const pStyle = s.profileBarStyle || 'D-0';
  const pBgDefault = (pStyle === 'D-1') ? '#ffffff' : (pStyle === 'D-6' ? element : '#0f172a');
  const pBg = s.profileBgColor || pBgDefault;
  const pAccent = s.profileAccentColor || (pStyle === 'D-1' ? element : accent);
  const pTextDefault = (pStyle === 'D-1') ? '#0f172a' : '#ffffff';
  const pText = s.profileTextColor || pTextDefault;
  const pSubText = s.profileTextColor ? pText : (isDark(pBg) ? '#cbd5e1' : '#64748b');

  let footerInnerHtml = '';
  if (pStyle === 'D-1') {
    footerInnerHtml = `
      <div style="position:absolute; bottom:10px; left:22px; right:22px; background:${pBg}; border-radius:12px; padding:11px 16px; text-align:center; color:${pText}; box-shadow:0 8px 22px rgba(0,0,0,0.18); border:1px solid #e2e8f0;">
        <div style="font-size:13px; font-weight:900; color:${pText};">${s.plannerOrg} · ${s.plannerName} ${s.plannerRole}</div>
        <div style="margin-top:6px; border:1.5px solid ${pAccent}; border-radius:999px; padding:4px 12px; display:inline-flex; align-items:center; justify-content:center; gap:16px; font-size:10.5px; font-weight:800; color:${pAccent};">
          <span><i class="fa-solid fa-headset"></i> 상담문의 : ${s.plannerPhone}</span>
          <span><i class="fa-regular fa-envelope"></i> ${s.plannerEmail || 'weracle@gmail.com'}</span>
        </div>
      </div>
    `;
  } else if (pStyle === 'D-2') {
    footerInnerHtml = `
      <div style="position:absolute; bottom:0; left:0; width:100%; height:48px; background:${pBg}; border-top:1px solid rgba(255,255,255,0.12); display:flex; align-items:center; justify-content:space-around; padding:0 20px; color:${pText}; box-sizing:border-box;">
        <div style="display:flex; align-items:center; gap:7px;">
          <span style="width:24px; height:24px; border-radius:50%; background:${pAccent}; color:#0f172a; display:inline-flex; align-items:center; justify-content:center; font-size:11px;"><i class="fa-solid fa-phone"></i></span>
          <span style="color:${pAccent}; font-weight:800; font-size:11px;">상담문의</span>
          <span style="font-size:13px; font-weight:900; color:${pText};">${s.plannerPhone}</span>
        </div>
        <div style="display:flex; align-items:center; gap:7px;">
          <span style="width:24px; height:24px; border-radius:50%; background:${pAccent}; color:#0f172a; display:inline-flex; align-items:center; justify-content:center; font-size:11px;"><i class="fa-solid fa-envelope"></i></span>
          <span style="color:${pAccent}; font-weight:800; font-size:11px;">이메일</span>
          <span style="font-size:11.5px; font-weight:700; color:${pText};">${s.plannerEmail || 'weracle@gmail.com'}</span>
        </div>
      </div>
    `;
  } else if (pStyle === 'D-3') {
    footerInnerHtml = `
      <div style="position:absolute; bottom:0; left:0; width:100%; height:48px; background:${pBg}; display:flex; align-items:center; justify-content:space-between; padding:0 24px; color:${pText}; box-sizing:border-box;">
        <div style="display:flex; align-items:center; gap:8px; font-size:13px; font-weight:900; color:${pText};">
          <i class="fa-solid fa-shield-halved" style="color:${pAccent}; font-size:16px;"></i>
          <span>${s.plannerOrg}</span>
        </div>
        <div style="display:flex; align-items:center; gap:10px; font-size:14px; font-weight:900; color:${pText};">
          <span style="font-size:11px; color:${pSubText};">1:1 맞춤 상담 문의</span>
          <span style="color:${pAccent};">|</span>
          <span>${s.plannerPhone}</span>
        </div>
      </div>
    `;
  } else if (pStyle === 'D-4') {
    footerInnerHtml = `
      <div style="position:absolute; bottom:0; left:0; width:100%; height:50px; background:${pBg}; border-top:2px solid ${pAccent}; display:flex; align-items:center; justify-content:space-between; padding:0 24px; color:${pText}; box-sizing:border-box;">
        <div style="display:flex; align-items:center; gap:9px;">
          <span style="background:${pAccent}; color:${isDark(pAccent) ? '#ffffff' : '#0f172a'}; font-size:11px; font-weight:900; padding:3px 9px; border-radius:4px;">문의</span>
          <span style="font-size:14px; font-weight:900; color:${pText};">${s.plannerOrg} ${s.plannerName}</span>
        </div>
        <div style="font-size:17px; font-weight:900; letter-spacing:0.6px; color:${pText};">${s.plannerPhone}</div>
      </div>
    `;
  } else if (pStyle === 'D-5') {
    footerInnerHtml = `
      <div style="position:absolute; bottom:0; left:0; width:100%; background:${pBg}; border-top:1px solid rgba(255,255,255,0.12); padding:10px 24px; color:${pText}; box-sizing:border-box; display:flex; align-items:center; justify-content:space-between; gap:14px;">
        <div style="display:flex; flex-direction:column; gap:4px; flex:1;">
          <div style="display:flex; align-items:center; gap:8px;">
            <span style="width:54px; text-align:center; background:${pAccent}; color:${isDark(pAccent) ? '#ffffff' : '#0f172a'}; font-size:9.5px; font-weight:800; padding:2px 0; border-radius:4px;">담당자</span>
            <span style="font-size:11.5px; font-weight:700; color:${pText};">${s.plannerName} ${s.plannerRole}</span>
          </div>
          <div style="display:flex; align-items:center; gap:8px;">
            <span style="width:54px; text-align:center; background:${pAccent}; color:${isDark(pAccent) ? '#ffffff' : '#0f172a'}; font-size:9.5px; font-weight:800; padding:2px 0; border-radius:4px;">소 속</span>
            <span style="font-size:11.5px; font-weight:700; color:${pText};">${s.plannerOrg}</span>
          </div>
        </div>
        <div style="text-align:right;">
          <span style="display:inline-block; background:${pAccent}; color:${isDark(pAccent) ? '#ffffff' : '#0f172a'}; font-size:9.5px; font-weight:800; padding:2px 8px; border-radius:4px; margin-bottom:2px;">상담전화</span>
          <div style="font-size:17px; font-weight:900; color:${pAccent}; letter-spacing:0.5px;">${s.plannerPhone}</div>
        </div>
      </div>
    `;
  } else if (pStyle === 'D-6') {
    const tagList = String(s.plannerTags || '무료상담, 친절상담').split(',').map(t => t.trim()).filter(Boolean).slice(0, 4);
    footerInnerHtml = `
      <div style="position:absolute; bottom:10px; left:24px; width:275px; background:${pBg}; color:${pText}; border-radius:12px; padding:11px 15px; box-shadow:0 8px 20px rgba(0,0,0,0.2); box-sizing:border-box; border:1px solid ${pAccent}50;">
        <div style="font-size:11.5px; font-weight:800; opacity:0.95; color:${pText};">${s.plannerName} ${s.plannerRole} · ${s.plannerOrg}</div>
        <div style="font-size:17px; font-weight:900; letter-spacing:0.5px; margin:2px 0 7px; color:${pText};">${s.plannerPhone}</div>
        <div style="display:flex; flex-wrap:wrap; gap:5px;">
          ${tagList.map(t => `<span style="background:#ffffff; color:${isDark(pBg) ? pBg : element}; font-size:9.5px; font-weight:900; padding:2px 7px; border-radius:4px;">${t}</span>`).join('')}
        </div>
      </div>
    `;
  } else if (pStyle === 'D-7') {
    footerInnerHtml = `
      <div style="position:absolute; bottom:0; left:0; width:100%; background:${pBg}; color:${pSubText}; padding:10px 22px; box-sizing:border-box; display:flex; align-items:center; gap:14px;">
        <div style="font-size:11px; font-weight:900; color:${pText}; white-space:nowrap; border-right:1px solid rgba(255,255,255,0.25); padding-right:12px;">
          <i class="fa-solid fa-shield-halved" style="color:${pAccent};"></i> ${s.plannerOrg}<br>
          <span style="font-size:10px; color:${pAccent};">${s.plannerPhone}</span>
        </div>
        <div style="font-size:9.5px; line-height:1.45; color:${pSubText};">
          ※ ${s.plannerNotice || (coverDocType === 'proposal' ? '본 가입제안서는 고객님의 맞춤 설계안을 바탕으로 작성된 참고자료입니다.' : '본 보장분석 보고서는 고객님의 보험증권 및 가입내역을 바탕으로 작성된 참고자료입니다.')}
        </div>
      </div>
    `;
  } else {
    // D-0: 기본 위라클 네임표 바
    const d0Bg = s.profileBgColor ? pBg : 'linear-gradient(90deg, #091426, #112847, #091426)';
    footerInnerHtml = `
      <div style="position:absolute; bottom:0; left:0; width:100%; height:44px; background:${d0Bg}; border-top:1px solid rgba(255,255,255,0.15); display:flex; align-items:center; justify-content:space-between; padding:0 24px; color:${pText}; font-size:11px; font-weight:600; box-sizing:border-box;">
        <div style="display:flex; align-items:center; gap:8px;">
          <span style="padding:2px 8px; border-radius:4px; background:${pAccent}28; border:1px solid ${pAccent}55; color:${pAccent}; font-weight:800; font-size:10px;">${s.plannerOrg}</span>
          <span style="font-size:12px; font-weight:800; color:${pText};">${s.plannerName}</span>
          <span style="font-size:11px; color:${pSubText};">${s.plannerRole}</span>
        </div>
        <div style="color:${pSubText};">
          <i class="fa-solid fa-phone" style="color:${pAccent}; margin-right:4px;"></i>${s.plannerPhone}
        </div>
      </div>
    `;
  }

  const footerHtml = (s.showPlanner === false) ? '' : `
    <div id="canvasEl_planner" class="canvas-movable" onmousedown="onCanvasMovableMouseDown(event, 'planner')" title="클릭하여 하단 프로필 바 선택/이동/삭제" style="transform:translate(${posPlanner.x}px, ${posPlanner.y}px); position:absolute; bottom:0; left:0; width:100%; height:${pStyle==='D-1' || pStyle==='D-6' ? '82px' : (pStyle==='D-5' || pStyle==='D-7' ? '58px' : '48px')}; z-index:30; box-sizing:border-box;">
      ${footerInnerHtml}
    </div>
  `;

  // Standard Client HTML
  const getClientHtml = (subColor = element, badgeBg = isDarkBg ? 'rgba(255,255,255,0.12)' : '#f1f5f9', badgeBorder = isDarkBg ? 'rgba(255,255,255,0.25)' : '#cbd5e1', badgeText = isDarkBg ? '#ffffff' : element) => (s.showClient === false) ? '' : `
    <div id="canvasEl_client" class="canvas-movable" onmousedown="onCanvasMovableMouseDown(event, 'client')" ondblclick="enableDirectInlineTextEdit('client')" title="클릭하여 위치/크기 조절 (더블클릭시 직접 입력)" style="transform:translate(${posClient.x}px, ${posClient.y}px); display:inline-flex; flex-direction:column; align-items:flex-start; width:fit-content; margin-bottom:8px;">
      <div style="font-size:12px; font-weight:800; color:${subColor}; letter-spacing:0.5px; margin-bottom:6px;">${s.clientSub}</div>
      <div style="display:inline-flex; align-items:center; gap:8px; padding:5px 14px; border-radius:30px; background:${badgeBg}; border:1px solid ${badgeBorder}; font-size:${s.clientSize}px; font-weight:800; color:${badgeText};">
        <span style="width:7px; height:7px; border-radius:50%; background:${accent}; display:inline-block;"></span>
        <span id="canvasText_client">${s.clientName}</span>
      </div>
    </div>
  `;

  // Standard Headline HTML (카테고리 A: 기본 폰트 모드 vs 연출 스타일 모드 완전 분리)
  const getHeadlineHtml = (fallbackColor = textMainColor) => {
    if (s.showHeadline === false) return '';
    const fontMeta = HEADLINE_FONTS.find(f => f.id === (s.headlineFont || 'pretendard')) || HEADLINE_FONTS[0];
    const hMode = s.headlineMode || 'font';
    const eff = (hMode === 'effect') ? (s.headlineEffect || 'A-1') : 'default';
    const baseCol = s.headlineColor || fallbackColor;
    const pointCol = s.headlineSecondColor || element || '#0284c7';
    const rawLines = String(s.headline || '').split('\n');
    const esc = (str) => String(str || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    let innerHtml = '';
    let extraH1Style = `font-family:${fontMeta.family}; font-size:${s.headlineSize}px; font-weight:${s.headlineFont==='notolight' ? 400 : (s.headlineFont==='blackhan' || s.headlineFont==='dohyeon' || s.headlineFont==='nanumpen' ? 400 : 900)}; line-height:1.12; color:${baseCol}; white-space:pre-line; letter-spacing:-1px; margin:0; padding:0;`;

    if (eff === 'A-1') {
      extraH1Style = `font-family:Black Han Sans,Noto Sans KR,sans-serif; font-size:${s.headlineSize}px; font-weight:400; line-height:1.06; transform:skewX(-10deg); display:inline-block; letter-spacing:0.5px; margin:0; padding:0;`;
      innerHtml = rawLines.map((ln, idx) => idx === 0
        ? `<span style="display:block; color:${pointCol};">${esc(ln)}</span>`
        : `<span style="display:block; color:${baseCol};">${esc(ln)}</span>`
      ).join('');
    } else if (eff === 'A-2') {
      extraH1Style = `font-family:Noto Sans KR,sans-serif; font-size:${s.headlineSize}px; line-height:1.12; color:${baseCol}; letter-spacing:-1.2px; margin:0; padding:0;`;
      innerHtml = rawLines.map((ln, idx) => idx === 0
        ? `<span style="display:block; font-weight:300; color:${pointCol}; font-size:${Math.round(s.headlineSize * 0.72)}px;">${esc(ln)}</span>`
        : `<span style="display:block; font-weight:900; color:${baseCol};">${esc(ln)}</span>`
      ).join('');
    } else if (eff === 'A-3') {
      const scriptTxt = esc(s.headlineScriptText || 'Premium');
      extraH1Style = `font-family:Pretendard,Noto Sans KR,sans-serif; font-size:${s.headlineSize}px; font-weight:900; line-height:1.08; color:${baseCol}; margin:0; padding:0;`;
      innerHtml = `
        <span style="display:block;">${esc(rawLines[0] || '보장분석')}</span>
        <span style="display:inline-block; position:relative; font-family:Great Vibes,cursive; font-weight:400; font-size:${Math.round(s.headlineSize * 1.15)}px; color:${pointCol}; line-height:0.9; margin:2px 0; text-shadow:0 3px 12px ${pointCol}35;">
          ${scriptTxt}
          <svg width="18" height="18" viewBox="0 0 24 24" style="position:absolute; top:0; right:-14px;"><path d="M12 0 L14.5 9.5 L24 12 L14.5 14.5 L12 24 L9.5 14.5 L0 12 L9.5 9.5 Z" fill="${pointCol}"/></svg>
        </span>
        ${rawLines.slice(1).map(ln => `<span style="display:block;">${esc(ln)}</span>`).join('')}
      `;
    } else if (eff === 'A-4') {
      extraH1Style = `font-family:Nanum Pen Script,cursive; font-size:${Math.round(s.headlineSize * 1.18)}px; font-weight:400; line-height:1.08; color:${baseCol}; white-space:pre-line; margin:0; padding:0;`;
      innerHtml = esc(s.headline);
    } else if (eff === 'A-5') {
      extraH1Style = `font-family:Black Han Sans,Noto Sans KR,sans-serif; font-size:${s.headlineSize}px; font-weight:400; line-height:1.08; letter-spacing:-0.8px; margin:0; padding:0;`;
      innerHtml = rawLines.map((ln, idx) => `<span style="display:block; color:${idx === 0 ? pointCol : baseCol};">${esc(ln)}</span>`).join('');
    } else if (eff === 'A-6') {
      extraH1Style = `font-family:Black Han Sans,Noto Sans KR,sans-serif; font-size:${s.headlineSize}px; font-weight:400; line-height:1.08; background:linear-gradient(180deg, ${baseCol} 20%, ${pointCol} 100%); -webkit-background-clip:text; -webkit-text-fill-color:transparent; filter:drop-shadow(0 0 10px ${pointCol}85); white-space:pre-line; margin:0; padding:0;`;
      innerHtml = esc(s.headline);
    } else {
      innerHtml = esc(s.headline);
    }

    return `
      <div id="canvasEl_headline" class="canvas-movable" onmousedown="onCanvasMovableMouseDown(event, 'headline')" ondblclick="enableDirectInlineTextEdit('headline')" title="클릭하여 대제목 위치/크기 조절 (더블클릭시 직접 입력)" style="transform:translate(${posHeadline.x}px, ${posHeadline.y}px); display:block; width:fit-content; margin-top:4px; padding:2px 0;">
        <h1 id="canvasText_headline" style="display:inline-block; width:fit-content; ${extraH1Style}">${innerHtml}</h1>
      </div>
    `;
  };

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


  // Standard InfoBox HTML (카테고리 B·C: 기본 색상 통일 + 사용자 색상 수정 100% 반영)
  const getSummaryHtml = (defaultTextColor = isDarkBg ? '#f1f5f9' : '#1e293b', top = 335) => {
    if (!s.showSummaryBox) return '';
    const esc = (str) => String(str || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const mode = s.infoBoxMode || 'checklist';
    const fSize = Number(s.summarySize) || 15;

    // -------------------------------------------------------------
    // MODE 1: 체크리스트형 (C-0 ~ C-3)
    // -------------------------------------------------------------
    if (mode === 'checklist') {
      const rawLines = String(s.summaryItems || '').split('\n').map(l => l.trim()).filter(Boolean);
      if (rawLines.length === 0) return '';
      const chkStyle = s.checklistStyle || 'C-0';
      const checkCol = s.summaryCheckColor || element || '#0284c7';
      const txtCol = s.infoBoxTextColor || defaultTextColor;
      const iconBoxSize = Math.max(18, Math.round(fSize * 1.35));

      let itemsHtml = '';
      if (chkStyle === 'C-1') {
        itemsHtml = rawLines.map(line => `
          <div style="display:flex; align-items:flex-start; gap:9px;">
            <i class="fa-regular fa-square-check" style="color:${checkCol}; font-size:${Math.round(fSize * 1.2)}px; margin-top:2px;"></i>
            <span style="font-size:${fSize}px; font-weight:750; color:${txtCol}; line-height:1.35; word-break:keep-all;">${esc(line)}</span>
          </div>
        `).join('');
      } else if (chkStyle === 'C-2') {
        itemsHtml = rawLines.map((line, i) => `
          <div style="display:flex; align-items:center; gap:11px;">
            <span style="font-size:${Math.round(fSize * 1.15)}px; font-weight:900; color:${checkCol}; min-width:24px;">${String(i + 1).padStart(2, '0')}</span>
            <span style="font-size:${fSize}px; font-weight:750; color:${txtCol}; line-height:1.35; word-break:keep-all;">${esc(line)}</span>
          </div>
        `).join('');
      } else if (chkStyle === 'C-3') {
        itemsHtml = rawLines.map((line, i) => `
          <div style="display:flex; align-items:center; gap:9px; padding:${Math.round(fSize * 0.45)}px 0; ${i < rawLines.length - 1 ? 'border-bottom:1.5px dotted rgba(100,116,139,0.45);' : ''}">
            <i class="fa-regular fa-circle-check" style="color:${checkCol}; font-size:${Math.round(fSize * 1.2)}px;"></i>
            <span style="font-size:${fSize}px; font-weight:750; color:${txtCol}; line-height:1.35; word-break:keep-all;">${esc(line)}</span>
          </div>
        `).join('');
      } else {
        itemsHtml = rawLines.map(line => `
          <div style="display:flex; align-items:center; gap:10px;">
            <span style="width:${iconBoxSize}px; height:${iconBoxSize}px; border-radius:${Math.max(4, Math.round(iconBoxSize * 0.24))}px; background:${checkCol}; display:inline-flex; align-items:center; justify-content:center; flex-shrink:0; box-shadow:0 2px 6px ${checkCol}40;">
              <svg width="${Math.round(iconBoxSize * 0.62)}" height="${Math.round(iconBoxSize * 0.62)}" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
            </span>
            <span style="font-size:${fSize}px; font-weight:750; color:${txtCol}; line-height:1.35; letter-spacing:-0.4px; word-break:keep-all;">${esc(line)}</span>
          </div>
        `).join('');
      }

      return `
        <div id="canvasEl_summary" class="canvas-movable" onmousedown="onCanvasMovableMouseDown(event, 'summary')" ondblclick="focusCanvasElement('cardSecSummary', 'inpSummaryItems')" title="클릭하여 정보박스 위치 이동 (더블클릭시 항목 수정)" style="transform:translate(${posSummary.x}px, ${posSummary.y}px); position:absolute; left:38px; top:${top}px; max-width:340px; width:fit-content; z-index:21; padding:8px 10px; border-radius:10px; display:flex; flex-direction:column; gap:${chkStyle==='C-3' ? 0 : Math.max(9, Math.round(fSize * 0.72))}px; box-sizing:border-box;">
          ${itemsHtml}
        </div>
      `;
    }

    // -------------------------------------------------------------
    // MODE 2: 박스형 (B-1 ~ B-10, 기본 색상 통일 + 사용자 색상 수정 반영)
    // -------------------------------------------------------------
    const boxStyle = s.infoBoxStyle || 'B-1';
    const bAccent = s.infoBoxAccentColor || element || '#0284c7';
    const defaultBoxBg = ['B-3', 'B-10'].includes(boxStyle) ? '#0f172a' : (boxStyle === 'B-9' ? bAccent : '#ffffff');
    const bBg = s.infoBoxBgColor || defaultBoxBg;
    const defaultBoxText = ['B-3', 'B-9', 'B-10'].includes(boxStyle) ? '#ffffff' : '#0f172a';
    const bText = s.infoBoxTextColor || defaultBoxText;
    const bSubText = s.infoBoxTextColor ? bText : (isDark(bBg) ? '#cbd5e1' : '#64748b');

    const parsedItems = String(s.infoBoxItems || '').split('\n').map(l => l.trim()).filter(Boolean).map(line => {
      const parts = line.split('|').map(x => x.trim());
      return { title: parts[0] || '', sub: parts[1] || '' };
    });
    const safeItems = parsedItems.length > 0 ? parsedItems : [
      { title: '보험사 출신', sub: '손해사정 경력' },
      { title: '후유장해 판정', sub: '수십 건 경험' },
      { title: '진단비 수령', sub: '노하우 보유' },
      { title: '실손·수술비', sub: '보장 완벽 점검' }
    ];

    let boxHtml = '';
    let boxContainerStyle = `transform:translate(${posSummary.x}px, ${posSummary.y}px); position:absolute; left:36px; top:${top}px; z-index:21; box-sizing:border-box;`;

    if (boxStyle === 'B-1') {
      const cols = safeItems.slice(0, 3);
      boxContainerStyle = `transform:translate(${posSummary.x}px, ${posSummary.y}px); position:absolute; left:28px; top:650px; width:539px; z-index:22; box-sizing:border-box;`;
      boxHtml = `
        <div style="background:${bBg}; border-radius:14px; padding:16px 10px; display:grid; grid-template-columns:repeat(${cols.length}, 1fr); text-align:center; box-shadow:0 10px 26px rgba(15,23,42,0.16); border:1px solid ${bAccent}35; color:${bText};">
          ${cols.map((it, idx) => `
            <div style="${idx < cols.length - 1 ? 'border-right:1.5px solid ' + bAccent + '30;' : ''} padding:0 8px;">
              <div style="font-size:${Math.round(fSize * 1.05)}px; font-weight:900; color:${bText};">${esc(it.title)}</div>
              ${it.sub ? `<div style="font-size:${Math.max(10, Math.round(fSize * 0.78))}px; font-weight:600; color:${bSubText}; margin-top:3px;">${esc(it.sub)}</div>` : ''}
            </div>
          `).join('')}
        </div>
      `;
    } else if (boxStyle === 'B-2') {
      const cols = safeItems.slice(0, 3);
      boxContainerStyle = `transform:translate(${posSummary.x}px, ${posSummary.y}px); position:absolute; left:28px; top:642px; width:539px; z-index:22; box-sizing:border-box;`;
      boxHtml = `
        <div style="background:${bBg}; border-radius:14px; padding:16px 10px; display:grid; grid-template-columns:repeat(${cols.length}, 1fr); text-align:center; box-shadow:0 10px 24px rgba(15,23,42,0.14); border:1px solid ${bAccent}35;">
          ${cols.map((it, idx) => `
            <div style="${idx < cols.length - 1 ? 'border-right:1px solid ' + bAccent + '25;' : ''} padding:0 6px;">
              <span style="display:inline-block; background:${bAccent}; color:#fff; font-size:9.5px; font-weight:800; padding:2px 9px; border-radius:999px;">핵심 0${idx + 1}</span>
              <div style="font-size:${Math.max(10, Math.round(fSize * 0.78))}px; font-weight:700; color:${bText}; margin-top:6px;">${esc(it.title)}</div>
              ${it.sub ? `<div style="font-size:${Math.round(fSize * 1.05)}px; font-weight:900; color:${bAccent}; margin-top:2px;">${esc(it.sub)}</div>` : ''}
            </div>
          `).join('')}
        </div>
      `;
    } else if (boxStyle === 'B-3') {
      const cols = safeItems.slice(0, 3);
      boxContainerStyle = `transform:translate(${posSummary.x}px, ${posSummary.y}px); position:absolute; left:28px; top:650px; width:539px; z-index:22; box-sizing:border-box;`;
      boxHtml = `
        <div style="display:grid; grid-template-columns:repeat(${cols.length}, 1fr); gap:10px;">
          ${cols.map(it => `
            <div style="background:${bBg}; border:1.5px solid ${bAccent}; border-radius:12px; padding:14px 8px; text-align:center; color:${bText}; box-shadow:0 8px 18px rgba(15,23,42,0.18);">
              <div style="font-size:${Math.round(fSize * 0.95)}px; font-weight:900; line-height:1.3; color:${bText};">${esc(it.title)}</div>
              ${it.sub ? `<div style="font-size:${Math.max(10, Math.round(fSize * 0.75))}px; color:${bSubText}; margin-top:3px;">${esc(it.sub)}</div>` : ''}
            </div>
          `).join('')}
        </div>
      `;
    } else if (boxStyle === 'B-4') {
      const cols = safeItems.slice(0, 4);
      const icons = ['fa-shield-heart', 'fa-file-invoice-dollar', 'fa-hospital-user', 'fa-award'];
      boxContainerStyle = `transform:translate(${posSummary.x}px, ${posSummary.y}px); position:absolute; left:24px; top:525px; width:547px; z-index:22; box-sizing:border-box;`;
      boxHtml = `
        <div style="display:grid; grid-template-columns:repeat(${cols.length}, 1fr); gap:7px;">
          ${cols.map((it, idx) => `
            <div style="background:${bBg}; border:1px solid ${bAccent}35; border-radius:9px; padding:8px 6px; display:flex; align-items:center; gap:6px; box-shadow:0 4px 12px rgba(15,23,42,0.1); color:${bText};">
              <div style="width:24px; height:24px; border-radius:6px; background:${bAccent}; color:#fff; display:flex; align-items:center; justify-content:center; font-size:11px; flex-shrink:0;"><i class="fa-solid ${icons[idx % icons.length]}"></i></div>
              <div style="font-size:${Math.max(9.5, Math.round(fSize * 0.68))}px; font-weight:800; line-height:1.2; color:${bText}; word-break:keep-all;">${esc(it.title)}${it.sub ? '<br><span style="font-weight:600;color:' + bSubText + ';">' + esc(it.sub) + '</span>' : ''}</div>
            </div>
          `).join('')}
        </div>
      `;
    } else if (boxStyle === 'B-5') {
      const cols = safeItems.slice(0, 4);
      boxContainerStyle = `transform:translate(${posSummary.x}px, ${posSummary.y}px); position:absolute; left:36px; top:${top}px; width:276px; z-index:21; box-sizing:border-box;`;
      boxHtml = `
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:9px;">
          ${cols.map(it => `
            <div style="background:${bBg}; border:1px solid ${bAccent}40; border-radius:12px; padding:12px 8px; text-align:center; color:${bText}; box-shadow:0 4px 12px rgba(15,23,42,0.08);">
              <div style="width:22px; height:22px; border-radius:50%; background:${bAccent}; color:#fff; display:inline-flex; align-items:center; justify-content:center; font-size:10px; margin-bottom:5px;"><i class="fa-solid fa-check"></i></div>
              <div style="font-size:${Math.max(11, Math.round(fSize * 0.8))}px; font-weight:800; line-height:1.25; color:${bText};">${esc(it.title)}</div>
              ${it.sub ? `<div style="font-size:${Math.max(9.5, Math.round(fSize * 0.68))}px; color:${bSubText}; margin-top:2px;">${esc(it.sub)}</div>` : ''}
            </div>
          `).join('')}
        </div>
      `;
    } else if (boxStyle === 'B-6') {
      const cols = safeItems.slice(0, 4);
      const icons = ['fa-won-sign', 'fa-heart-pulse', 'fa-house-medical', 'fa-piggy-bank'];
      boxContainerStyle = `transform:translate(${posSummary.x}px, ${posSummary.y}px); position:absolute; left:34px; top:${top}px; width:292px; z-index:21; box-sizing:border-box;`;
      boxHtml = `
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:16px 10px; padding-top:12px;">
          ${cols.map((it, idx) => `
            <div style="position:relative; background:${bBg}; border:1.5px solid ${bAccent}45; border-radius:11px; padding:18px 8px 10px; text-align:center; color:${bText}; box-shadow:0 4px 12px rgba(15,23,42,0.06);">
              <div style="position:absolute; top:-13px; left:50%; transform:translateX(-50%); width:26px; height:26px; border-radius:50%; background:${bBg}; border:1.5px solid ${bAccent}; color:${bAccent}; display:flex; align-items:center; justify-content:center; font-size:11px;"><i class="fa-solid ${icons[idx % icons.length]}"></i></div>
              <div style="font-size:${Math.max(10.5, Math.round(fSize * 0.78))}px; font-weight:800; line-height:1.25; color:${bText};">${esc(it.title)}</div>
              ${it.sub ? `<div style="font-size:${Math.max(9.5, Math.round(fSize * 0.68))}px; color:${bSubText}; margin-top:2px;">${esc(it.sub)}</div>` : ''}
            </div>
          `).join('')}
        </div>
      `;
    } else if (boxStyle === 'B-7') {
      const topQ = esc((safeItems[0] && safeItems[0].title) || '지금 보험료, 맞는 금액일까요?');
      boxContainerStyle = `transform:translate(${posSummary.x}px, ${posSummary.y}px); position:absolute; left:36px; top:${top}px; width:290px; z-index:21; box-sizing:border-box;`;
      boxHtml = `
        <div style="position:relative;">
          <div style="background:${bBg}; border:1.5px solid ${bAccent}45; border-radius:14px; padding:12px 16px; box-shadow:0 6px 16px rgba(15,23,42,0.1); position:relative; z-index:2;">
            <div style="font-size:${Math.round(fSize * 1.05)}px; font-weight:900; color:${bAccent}; line-height:1.3;">${topQ}</div>
            <div style="position:absolute; bottom:-10px; left:32px; width:0; height:0; border-left:10px solid transparent; border-right:10px solid transparent; border-top:12px solid ${bBg};"></div>
          </div>
          <div style="background:${bAccent}; color:#ffffff; border-radius:14px; padding:16px 16px 14px; margin-top:-2px; box-shadow:0 8px 20px rgba(15,23,42,0.18);">
            <span style="display:inline-block; background:#ffffff; color:${bAccent}; font-size:10px; font-weight:900; padding:2px 10px; border-radius:999px; margin-bottom:6px;">${esc(s.infoBoxSubTitle || '12년차 보험전문가')}</span>
            <div style="font-size:${Math.round(fSize * 0.98)}px; font-weight:900; color:${s.infoBoxTextColor || '#ffffff'}; line-height:1.3;">${esc(s.infoBoxHighlight || '내 보험, 지금 진단 받아보세요!')}</div>
          </div>
        </div>
      `;
    } else if (boxStyle === 'B-8') {
      const cols = safeItems.slice(0, 2);
      boxContainerStyle = `transform:translate(${posSummary.x}px, ${posSummary.y}px); position:absolute; left:34px; top:${top}px; width:300px; z-index:21; box-sizing:border-box;`;
      boxHtml = `
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px; text-align:center;">
          ${cols.map((it, idx) => `
            <div style="border-top:2px solid ${bAccent}; border-bottom:2px solid ${bAccent}; padding:10px 4px; background:${s.infoBoxBgColor || 'transparent'}; border-radius:4px;">
              <div style="font-size:${Math.max(10, Math.round(fSize * 0.75))}px; font-weight:700; color:${bSubText};">${esc(it.title)}</div>
              <div style="font-size:${Math.round(fSize * 1.15)}px; font-weight:900; color:${idx===0 ? bAccent : bText}; margin-top:3px;">${esc(it.sub || '맞춤 진단')}</div>
            </div>
          `).join('')}
        </div>
      `;
    } else if (boxStyle === 'B-9') {
      const cols = safeItems.slice(0, 3);
      boxContainerStyle = `transform:translate(${posSummary.x}px, ${posSummary.y}px); position:absolute; left:32px; top:430px; width:340px; z-index:21; box-sizing:border-box;`;
      boxHtml = `
        <div style="display:flex; align-items:flex-end; justify-content:space-between; gap:10px; height:120px; background:${bBg}; padding:14px 16px; border-radius:14px; box-shadow:0 8px 22px rgba(15,23,42,0.18);">
          ${cols.map((it, idx) => `
            <div style="border-left:2px solid ${bText}; padding-left:8px; position:relative; margin-bottom:${idx * 16}px; padding-bottom:4px; color:${bText};">
              <div style="font-size:${Math.max(10.5, Math.round(fSize * 0.78))}px; font-weight:850; line-height:1.25;">${esc(it.title)}</div>
              ${it.sub ? `<div style="font-size:${Math.max(9.5, Math.round(fSize * 0.68))}px; opacity:0.88;">${esc(it.sub)}</div>` : ''}
              <div style="position:absolute; bottom:-3px; left:-4.5px; width:7px; height:7px; border-radius:50%; background:${bText};"></div>
            </div>
          `).join('')}
        </div>
      `;
    } else {
      // B-10: 대괄호 [ ] 슬로건 강조 프레임
      const mainLine = esc((safeItems[0] && safeItems[0].title) || '보험금, 제대로 알고 준비해야 합니다.');
      boxContainerStyle = `transform:translate(${posSummary.x}px, ${posSummary.y}px); position:absolute; left:36px; top:655px; width:523px; z-index:22; box-sizing:border-box;`;
      boxHtml = `
        <div style="background:${bBg}; border-radius:12px; padding:14px 18px; display:flex; align-items:center; justify-content:space-between; box-shadow:0 8px 22px rgba(15,23,42,0.2);">
          <div style="width:12px; height:48px; border:2px solid ${bAccent}; border-right:none;"></div>
          <div style="text-align:center; padding:0 12px;">
            <div style="font-size:${Math.round(fSize * 1.05)}px; font-weight:900; color:${bText};">${mainLine}</div>
            <div style="font-size:${Math.max(10.5, Math.round(fSize * 0.76))}px; color:${bSubText}; margin-top:4px;">${esc(s.infoBoxHighlight || '전문가와 함께라면 다릅니다. 언제든 문의 주세요.')}</div>
          </div>
          <div style="width:12px; height:48px; border:2px solid ${bAccent}; border-left:none;"></div>
        </div>
      `;
    }

    return `
      <div id="canvasEl_summary" class="canvas-movable" onmousedown="onCanvasMovableMouseDown(event, 'summary')" ondblclick="focusCanvasElement('cardSecSummary', 'inpSummaryItems')" title="클릭하여 정보박스 위치 이동 (더블클릭시 수정)" style="${boxContainerStyle}">
        ${boxHtml}
      </div>
    `;
  };

  const style = s.themeStyle;

  // -------------------------------------------------------------
  // COMPLETE TEMPLATES (완성형 표지 15종: 북커버 10종 + 포스터 5종)
  // -------------------------------------------------------------
  if (style && style.startsWith('tpl_')) {
    const tplMeta = COMPLETE_COVER_TEMPLATES.find(t => t.id === style);
    const isBookCover = tplMeta && tplMeta.layoutType === 'book_cover';
    const bgLayerHtml = getCompleteTemplateBgLayer(style, bg, element, accent, 'main');

    if (isBookCover) {
      const darkLowerBand = !!(tplMeta && tplMeta.darkLowerBand);
      const bookSloganTitleCol = darkLowerBand ? (accent || '#f3d89b') : (element || '#1e3a5f');
      const bookSloganBodyCol = darkLowerBand ? '#f8fafc' : '#1e293b';
      const bookClientSubCol = s.clientColor || (isDarkBg ? '#f3d89b' : element);
      const bookClientBg = isDarkBg ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.68)';
      const bookClientBorder = isDarkBg ? 'rgba(255,255,255,0.24)' : 'rgba(15,23,42,0.12)';
      const bookClientText = s.clientColor || textMainColor;

      canvas.innerHTML = `
        <div class="canvas-bg-layer" style="position:relative; width:595px; height:842px; background:${bg}; overflow:hidden;">
          ${bgLayerHtml}
          <div style="position:relative; z-index:20; padding:34px 36px 0; display:flex; justify-content:space-between; align-items:flex-start;">
            <div style="max-width:395px;">
              ${getClientHtml(bookClientSubCol, bookClientBg, bookClientBorder, bookClientText)}
              ${getHeadlineHtml(s.headlineColor || textMainColor)}
            </div>
            ${logoHtml}
          </div>
          ${getSummaryHtml(textMainColor, 345)}
          ${getSloganHtml('transparent', 'none', bookSloganTitleCol, bookSloganBodyCol, 'none', 76)}
          ${photoHtml}
          ${footerHtml}
        </div>
      `;
    } else {
      const isNavyFrame = (style === 'tpl_poster_navy');
      const isDarkPoster = isDark(bg);
      const pPad = isNavyFrame ? '44px 44px 0' : '36px 38px 0';
      const pClientSub = s.clientColor || (isDarkPoster ? '#ffffff' : element);
      const pClientBg = isDarkPoster ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.85)';
      const pClientBorder = isDarkPoster ? 'rgba(255,255,255,0.28)' : 'rgba(2,132,199,0.24)';
      const pClientTxt = isDarkPoster ? '#ffffff' : (s.clientColor || element);

      canvas.innerHTML = `
        <div class="canvas-bg-layer" style="position:relative; width:595px; height:842px; background:${bg}; overflow:hidden;">
          ${bgLayerHtml}
          <div style="position:relative; z-index:20; padding:${pPad}; display:flex; justify-content:space-between; align-items:flex-start;">
            <div style="max-width:390px;">
              ${getClientHtml(pClientSub, pClientBg, pClientBorder, pClientTxt)}
              ${getHeadlineHtml(s.headlineColor || textMainColor)}
            </div>
            ${logoHtml}
          </div>
          ${getSummaryHtml(isDarkPoster ? '#ffffff' : '#1e293b', 330)}
          ${getSloganHtml()}
          ${photoHtml}
          ${footerHtml}
        </div>
      `;
    }
  }
  // -------------------------------------------------------------
  // DESIGN 01: 소프트 아치 (Soft Arch Frame)
  // -------------------------------------------------------------
  else if (style === 'design_01') {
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

  const _photoImgEl = document.getElementById('canvasImg_photo');
  if (_photoImgEl && _photoImgEl.complete && _photoImgEl.naturalWidth > 0) {
    fitCoverFrameImg(_photoImgEl);
  }
  if (selectedElementId) {
    setTimeout(updateSelectionOverlay, 30);
  }
}

function getCoverThemeDisplayMeta(item) {
  const st = (item && item.themeStyle) || '';
  if (st.startsWith('tpl_')) {
    const tpl = COMPLETE_COVER_TEMPLATES.find(t => t.id === st);
    if (tpl) {
      return {
        themeName: '템플릿 · ' + tpl.name,
        shortBadge: tpl.catLabel || '템플릿',
        bgImageUrl: tpl.hasArtImg ? ('studio/assets/tpl_bg/' + tpl.id + '.jpg') : '',
        bgGradient: tpl.hasArtImg
          ? 'linear-gradient(135deg, ' + (item.bgColor || tpl.state.bgColor || '#0f172a') + ', ' + (item.elementColor || tpl.state.elementColor || '#0284c7') + ')'
          : 'linear-gradient(135deg, ' + (item.bgColor || tpl.state.bgColor || '#0f172a') + ' 0%, ' + (item.elementColor || tpl.state.elementColor || '#1e293b') + ' 100%)',
        isLight: !isDark(item.bgColor || tpl.state.bgColor || '#ffffff')
      };
    }
    return { themeName: item.themeName || '템플릿 표지', shortBadge: '템플릿', bgImageUrl: item.bgImageUrl || '', bgGradient: item.bgGradient || 'linear-gradient(135deg, #0f172a, #1e293b)', isLight: false };
  }
  const preset = (typeof BACKGROUND_PRESETS !== 'undefined') ? BACKGROUND_PRESETS.find(p => p.themeStyle === st || p.id === st) : null;
  if (preset) {
    return {
      themeName: preset.name,
      shortBadge: preset.name,
      bgImageUrl: '',
      bgGradient: 'linear-gradient(135deg, ' + (item.bgColor || preset.bgColor || '#f8fafc') + ' 0%, ' + (item.elementColor || preset.elementColor || '#0284c7') + ' 100%)',
      isLight: !isDark(item.bgColor || preset.bgColor || '#ffffff')
    };
  }
  if (st === 'signature') return { themeName: '시그니처 사선', shortBadge: '시그니처', bgImageUrl: '', bgGradient: item.bgGradient || 'linear-gradient(135deg, #0f172a, #1e293b)', isLight: false };
  if (st === 'magazine') return { themeName: '매거진 화보', shortBadge: '매거진', bgImageUrl: '', bgGradient: item.bgGradient || 'linear-gradient(135deg, #1e293b, #334155)', isLight: false };
  return { themeName: item.themeName || '맞춤 표지', shortBadge: '커스텀', bgImageUrl: item.bgImageUrl || '', bgGradient: item.bgGradient || 'linear-gradient(135deg, #0f172a, #0284c7)', isLight: !isDark(item.bgColor || '#0f172a') };
}

let __isSavingCoverVault = false;
async function saveDesignToVault() {
  if (__isSavingCoverVault) return;
  __isSavingCoverVault = true;
  try {
    const list = (typeof getCoverVault === 'function') ? getCoverVault() : getStoredVault();
    const meta = getCoverThemeDisplayMeta(coverState);
    const firstHeadline = String(coverState.headline || '보장분석 제안서').split('\n')[0];
    const entry = {
      id: 'sv_' + Date.now(),
      date: new Date().toLocaleDateString('ko-KR'),
      title: `${coverState.clientName || '고객님'} ${firstHeadline}`.trim(),
      subtitle: coverState.sloganTitle || coverState.clientSub || meta.themeName,
      themeName: meta.themeName,
      bgImageUrl: meta.bgImageUrl,
      bgGradient: meta.bgGradient,
      isLight: meta.isLight,
      agency: coverState.plannerOrg || '',
      plannerTitle: coverState.plannerRole || '',
      phone: coverState.plannerPhone || '',
      source: 'studio_v3',
      coverPurpose: (coverDocType === 'proposal' ? 'proposal' : 'analysis'),
      ...JSON.parse(JSON.stringify(coverState))
    };

    const isHeavy = (v) => typeof v === 'string' && v.startsWith('data:image/') && !v.startsWith('data:image/svg+xml') && v.length >= 12000;
    const listHasHeavy = list.some(it => it && (isHeavy(it.photoUrl) || isHeavy(it.logoUrl) || isHeavy(it.bgImageUrl) || (it.state && (isHeavy(it.state.photoUrl) || isHeavy(it.state.logoUrl)))));
    if (isHeavy(entry.photoUrl) || isHeavy(entry.logoUrl) || isHeavy(entry.bgImageUrl) || listHasHeavy) {
      showToast('표지 이미지를 클라우드에 최적화 저장 중입니다...');
    }

    list.unshift(entry);
    if (typeof setActiveCover === 'function') { setActiveCover(entry.id); }
    else { try { localStorage.setItem('weracle_active_cover_id', entry.id); } catch(e) {} }

    if (typeof saveCoverVaultSmart === 'function') {
      const res = await saveCoverVaultSmart(list);
      // 현재 캔버스 상태도 경량 URL로 치환해 다음 저장 시 즉시 완료
      if (entry.photoUrl && !entry.photoUrl.startsWith('data:image/')) coverState.photoUrl = entry.photoUrl;
      if (entry.logoUrl && !entry.logoUrl.startsWith('data:image/')) coverState.logoUrl = entry.logoUrl;
      try {
        localStorage.setItem('weracle_bojang_cover_config', JSON.stringify(Object.assign({ activeCoverId: entry.id, coverTitle: entry.title }, entry)));
      } catch(e) {}
      if (res && res.ok) {
        showToast(coverDocType === 'proposal' ? '현재 표지가 보관함에 저장되고 가입제안서 표지로 즉시 적용되었습니다.' : '현재 표지가 보관함에 저장되고 보장분석 표지로 즉시 적용되었습니다.');
      } else {
        showToast('표지가 임시 저장되었습니다. 네트워크 상태를 확인해 주세요.');
      }
    } else if (typeof saveCoverVault === 'function') {
      saveCoverVault(list, true);
      try {
        localStorage.setItem('weracle_bojang_cover_config', JSON.stringify(Object.assign({ activeCoverId: entry.id, coverTitle: entry.title }, entry)));
      } catch(e) {}
      showToast(coverDocType === 'proposal' ? '현재 표지가 보관함에 저장되고 가입제안서 표지로 즉시 적용되었습니다.' : '현재 표지가 보관함에 저장되고 보장분석 표지로 즉시 적용되었습니다.');
    } else {
      localStorage.setItem('weracle_simple_cover_vault', JSON.stringify(list));
      if (typeof saveCoverVaultToCloud === 'function') await saveCoverVaultToCloud(list);
      showToast('현재 표지가 보관함에 저장되었습니다.');
    }
    if (typeof window.weracleTrackService === 'function') {
      window.weracleTrackService('studio_save_cover', coverDocType === 'proposal' ? '디자인 스튜디오 · 가입제안서 표지 저장' : '디자인 스튜디오 · 보장분석 표지 저장', { page_key: 'studio', page_label: '디자인 스튜디오' });
    }
    if (currentTool === 'vault') renderToolDrawer();
  } catch(e) {
    console.error('[Studio] saveDesignToVault error:', e);
    showToast('저장 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.');
  } finally {
    __isSavingCoverVault = false;
  }
}

function loadDesignFromVault(idx) {
  try {
    const list = (typeof getCoverVault === 'function') ? getCoverVault() : getStoredVault();
    if (list[idx]) {
      const item = list[idx];
      coverState = Object.assign({}, DEFAULT_COVER_TEMPLATE, item.state || item);
      applyLatestMyPageAssetsToCover(coverState);
      if (typeof setActiveCover === 'function') { setActiveCover(item.id); }
      currentTool = (coverState.themeStyle && coverState.themeStyle.startsWith('tpl_')) ? 'templates' : 'bg';
      renderToolNav();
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
function switchStudioMode(mode, docType) {
  if (mode === 'proposal') {
    mode = 'cover';
    docType = 'proposal';
  }
  currentMode = mode;
  launcherMode = mode;
  if (mode === 'cover' && (docType === 'proposal' || docType === 'analysis')) {
    coverDocType = docType;
    applyCoverDocTypeText(coverState, coverDocType);
  }
  const btnCover = document.getElementById('btnModeCover');
  const btnProposal = document.getElementById('btnModeProposal');
  const btnCard = document.getElementById('btnModeCard');
  const scalerCover = document.getElementById('scalerCover');
  const scalerCard = document.getElementById('scalerCard');

  const btnSwitchWf = document.getElementById('btnCoverWorkflowSwitch');
  if (btnSwitchWf) btnSwitchWf.style.display = (mode === 'cover') ? 'inline-flex' : 'none';
  if (mode === 'cover') {
    if (btnCover) btnCover.classList.toggle('active', coverDocType !== 'proposal');
    if (btnProposal) btnProposal.classList.toggle('active', coverDocType === 'proposal');
    if (btnCard) btnCard.classList.remove('active');
    if (scalerCover) scalerCover.style.display = 'block';
    if (scalerCard) scalerCard.style.display = 'none';
    renderToolNav();
    renderToolDrawer();
    renderCoverCanvas();
  } else {
    if (btnCover) btnCover.classList.remove('active');
    if (btnProposal) btnProposal.classList.remove('active');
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
    const delBtnStyle = 'margin-left:auto; display:inline-flex; align-items:center; gap:3px; padding:2px 7px; border-radius:6px; border:1px solid #fecaca; background:#fff1f2; color:#dc2626; font-size:10.5px; font-weight:700; cursor:pointer;';
    const buttonConfigs = [
      {
        id: 'phone',
        restoreName: '전화 연결',
        icon: 'fa-solid fa-phone',
        iconColor: '#0284c7',
        title: '버튼 1 (전화 연결)',
        labelKey: 'phoneLabel',
        defaultLabel: '전화',
        valueKey: 'phone',
        placeholder: '010-1234-5678'
      },
      {
        id: 'sms',
        restoreName: '문자 발송',
        icon: 'fa-solid fa-message',
        iconColor: '#10b981',
        title: '버튼 2 (문자 발송)',
        labelKey: 'smsLabel',
        defaultLabel: '문자',
        valueKey: 'sms',
        placeholder: '010-1234-5678'
      },
      {
        id: 'instagram',
        restoreName: '인스타 / SNS',
        icon: 'fa-brands fa-instagram',
        iconColor: '#e1306c',
        title: '버튼 3 (인스타 / SNS)',
        labelKey: 'instagramLabel',
        defaultLabel: '인스타',
        valueKey: 'instagram',
        placeholder: 'https://instagram.com/...'
      },
      {
        id: 'kakao',
        restoreName: '오픈카톡 / 상담',
        icon: 'fa-solid fa-comment',
        iconColor: '#eab308',
        title: '버튼 4 (오픈카톡 / 상담)',
        labelKey: 'kakaoLabel',
        defaultLabel: '오픈카톡',
        valueKey: 'kakao',
        placeholder: 'https://open.kakao.com/...'
      },
      {
        id: 'imageCard',
        restoreName: '이미지 저장',
        icon: 'fa-solid fa-download',
        iconColor: '#64748b',
        title: '버튼 5 (이미지 저장)',
        labelKey: 'imageCardLabel',
        defaultLabel: '이미지명함',
        readonlyValue: '명함 이미지 저장 (자동)'
      },
      {
        id: 'website',
        restoreName: '홈페이지 / 링크',
        icon: 'fa-solid fa-globe',
        iconColor: '#6366f1',
        title: '버튼 6 (홈페이지 / 자유 링크)',
        labelKey: 'websiteLabel',
        defaultLabel: '홈페이지',
        valueKey: 'website',
        placeholder: 'https://...'
      }
    ];

    const visibleQuickConfigs = buttonConfigs.filter(b => !isCardButtonHidden(c, b.id));
    const hiddenItems = buttonConfigs.filter(b => isCardButtonHidden(c, b.id));
    const consultHidden = isCardButtonHidden(c, 'consult');
    if (consultHidden) {
      hiddenItems.push({ id: 'consult', restoreName: '하단 메인 예약 버튼', icon: 'fa-solid fa-calendar-check', iconColor: '#0284c7' });
    }

    const quickEditorsHtml = visibleQuickConfigs.length > 0
      ? visibleQuickConfigs.map(b => `
          <div class="form-group" data-card-btn-editor="${b.id}" style="margin-bottom:12px;">
            <div class="form-label" style="font-size:11.5px; font-weight:800; color:#334155; margin-bottom:4px; display:flex; align-items:center; gap:6px; width:100%;">
              <i class="${b.icon}" style="color:${b.iconColor};"></i>
              <span>${b.title}</span>
              <button type="button" data-btn-delete="${b.id}" onclick="toggleCardButtonVisibility('${b.id}', true)" title="이 버튼 삭제" style="${delBtnStyle}">
                <i class="fa-solid fa-trash-can" style="font-size:10px;"></i> 삭제
              </button>
            </div>
            <div style="display:flex; gap:6px; align-items:center;">
              <input type="text" class="form-input" value="${escAttr(c[b.labelKey] !== undefined ? c[b.labelKey] : b.defaultLabel)}" oninput="updateCardField('${b.labelKey}', this.value)" placeholder="버튼명" style="width:38%; padding:8px; border:1px solid #cbd5e1; border-radius:6px; font-size:12px; font-weight:700;">
              ${b.readonlyValue
                ? `<input type="text" class="form-input" value="${escAttr(b.readonlyValue)}" readonly style="width:62%; padding:8px; border:1px solid #e2e8f0; border-radius:6px; font-size:11.5px; background:#f8fafc; color:#94a3b8; cursor:default;">`
                : `<input type="text" class="form-input" value="${escAttr(c[b.valueKey])}" oninput="updateCardField('${b.valueKey}', this.value)" placeholder="${escAttr(b.placeholder)}" style="width:62%; padding:8px; border:1px solid #cbd5e1; border-radius:6px; font-size:12px;">`
              }
            </div>
          </div>
        `).join('')
      : `<div style="padding:14px 10px; text-align:center; font-size:11.5px; color:#94a3b8; background:#f8fafc; border-radius:8px; margin-bottom:12px;">표시 중인 바로가기 버튼이 없습니다.<br>아래에서 필요한 버튼을 다시 추가할 수 있습니다.</div>`;

    const consultEditorHtml = consultHidden ? '' : `
          <!-- 7. 하단 메인 예약 버튼 -->
          <div class="form-group" data-card-btn-editor="consult" style="margin-bottom:6px; padding-top:8px; border-top:1px dashed #e2e8f0;">
            <div class="form-label" style="font-size:11.5px; font-weight:800; color:#334155; margin-bottom:4px; display:flex; align-items:center; gap:6px; width:100%;">
              <i class="fa-solid fa-calendar-check" style="color:#0284c7;"></i>
              <span>하단 메인 버튼</span>
              <button type="button" data-btn-delete="consult" onclick="toggleCardButtonVisibility('consult', true)" title="하단 메인 버튼 삭제" style="${delBtnStyle}">
                <i class="fa-solid fa-trash-can" style="font-size:10px;"></i> 삭제
              </button>
            </div>
            <div style="display:flex; gap:6px;">
              <input type="text" class="form-input" value="${escAttr(c.consultBtnText)}" oninput="updateCardField('consultBtnText', this.value)" placeholder="버튼 문구" style="width:46%; padding:8px; border:1px solid #cbd5e1; border-radius:6px; font-size:12px; font-weight:700;">
              <input type="text" class="form-input" value="${escAttr(c.consultUrl || '')}" oninput="updateCardField('consultUrl', this.value)" placeholder="연결 링크 (비우면 카톡)" style="width:54%; padding:8px; border:1px solid #cbd5e1; border-radius:6px; font-size:11.5px;">
            </div>
          </div>
    `;

    const restoreSectionHtml = hiddenItems.length > 0 ? `
        <div class="slot-card" id="hiddenCardButtonsBox" style="padding:12px 14px; margin-top:10px; background:#f8fafc; border:1px dashed #cbd5e1;">
          <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:8px;">
            <span style="font-size:11.5px; font-weight:800; color:#475569;"><i class="fa-solid fa-rotate-left" style="color:#0284c7;"></i> 삭제된 버튼 (${hiddenItems.length}개)</span>
            ${hiddenItems.length > 1 ? `<button type="button" onclick="restoreAllCardButtons()" style="border:none; background:none; color:#0284c7; font-size:11px; font-weight:800; cursor:pointer; padding:2px 4px;">모두 복원</button>` : ''}
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:6px;">
            ${hiddenItems.map(item => `
              <button type="button" data-btn-restore="${item.id}" onclick="toggleCardButtonVisibility('${item.id}', false)" style="display:inline-flex; align-items:center; gap:5px; padding:5px 9px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; color:#334155; font-size:11.5px; font-weight:700; cursor:pointer; box-shadow:0 1px 2px rgba(0,0,0,0.03);">
                <i class="${item.icon}" style="color:${item.iconColor}; font-size:11px;"></i>
                <span>+ ${item.restoreName}</span>
              </button>
            `).join('')}
          </div>
        </div>
    ` : '';

    drawer.innerHTML = `
      <div class="drawer-header">
        <div class="drawer-title"><i class="fa-solid fa-table-cells-large" style="color:#0284c7;"></i> 바로가기 버튼 설정</div>
        <span class="drawer-badge">버튼 편집</span>
      </div>
      <div class="drawer-body">
        <div style="font-size:11.5px; color:#64748b; background:#f0f9ff; border:1px solid #bae6fd; border-radius:8px; padding:8px 10px; margin-bottom:12px; line-height:1.45;">
          <strong style="color:#0284c7;">왼쪽</strong>에 버튼 이름, <strong style="color:#0284c7;">오른쪽</strong>에 번호/링크를 입력하세요. 사용하지 않는 버튼은 <strong style="color:#dc2626;">삭제</strong>할 수 있으며 아래에서 언제든 복원됩니다.
        </div>
        <div class="slot-card" style="padding:12px 14px;">
          <div style="display:flex; gap:6px; margin-bottom:10px; padding-bottom:6px; border-bottom:1px solid #e2e8f0; font-size:11px; font-weight:800; color:#64748b;">
            <span style="width:38%;">버튼 이름</span>
            <span style="width:62%;">연결 번호 / 링크</span>
          </div>
          ${quickEditorsHtml}
          ${consultEditorHtml}
        </div>
        ${restoreSectionHtml}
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
              <div style="font-size:10.5px; color:#64748b; line-height:1.4;">사진 업로드 시 원본 세로·가로 비율 그대로 여백 없이 반영됩니다.</div>
            </div>
          </div>

          <!-- 사진 비율 모드 선택 -->
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-bottom:10px;">
            <button type="button" onclick="updateCardField('photoFitMode', 'original'); renderToolDrawer();" style="cursor:pointer; padding:7px 8px; border-radius:8px; font-size:11px; font-weight:800; border:${(c.photoFitMode || 'original') === 'original' ? '2px solid #0284c7' : '1px solid #e2e8f0'}; background:${(c.photoFitMode || 'original') === 'original' ? '#e0f2fe' : '#f8fafc'}; color:${(c.photoFitMode || 'original') === 'original' ? '#0369a1' : '#475569'};">
              <i class="fa-solid fa-expand"></i> 원본 비율 그대로
            </button>
            <button type="button" onclick="updateCardField('photoFitMode', 'cover'); renderToolDrawer();" style="cursor:pointer; padding:7px 8px; border-radius:8px; font-size:11px; font-weight:800; border:${c.photoFitMode === 'cover' ? '2px solid #0284c7' : '1px solid #e2e8f0'}; background:${c.photoFitMode === 'cover' ? '#e0f2fe' : '#f8fafc'}; color:${c.photoFitMode === 'cover' ? '#0369a1' : '#475569'};">
              <i class="fa-solid fa-crop"></i> 고정 액자 채우기
            </button>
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

  // 2. QUICK ACTIONS BUTTONS GRID (삭제된 버튼 제외 + 개수별 자동 균형 정렬)
  const quickActionItems = [
    {
      id: 'phone',
      html: `
      <a data-card-btn="phone" href="tel:${c.phone}" style="display:flex; align-items:center; justify-content:center; gap:6px; text-decoration:none; padding:7px 4px; background:${cardBg}; border-radius:10px; box-shadow:0 1px 4px rgba(0,0,0,0.04); border:1px solid ${dark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'};">
        <div style="width:26px; height:26px; border-radius:50%; background:${c.accentColor}; color:#ffffff; display:flex; align-items:center; justify-content:center; font-size:12px; flex-shrink:0;">
          <i class="fa-solid fa-phone"></i>
        </div>
        <span style="font-size:11px; font-weight:800; color:${cardTextColor}; text-overflow:ellipsis; overflow:hidden; white-space:nowrap; max-width:65px;">${c.phoneLabel || '전화'}</span>
      </a>`
    },
    {
      id: 'sms',
      html: `
      <a data-card-btn="sms" href="sms:${c.sms}" style="display:flex; align-items:center; justify-content:center; gap:6px; text-decoration:none; padding:7px 4px; background:${cardBg}; border-radius:10px; box-shadow:0 1px 4px rgba(0,0,0,0.04); border:1px solid ${dark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'};">
        <div style="width:26px; height:26px; border-radius:50%; background:#10b981; color:#ffffff; display:flex; align-items:center; justify-content:center; font-size:12px; flex-shrink:0;">
          <i class="fa-solid fa-message"></i>
        </div>
        <span style="font-size:11px; font-weight:800; color:${cardTextColor}; text-overflow:ellipsis; overflow:hidden; white-space:nowrap; max-width:65px;">${c.smsLabel || '문자'}</span>
      </a>`
    },
    {
      id: 'instagram',
      html: `
      <a data-card-btn="instagram" href="${c.instagram}" target="_blank" style="display:flex; align-items:center; justify-content:center; gap:6px; text-decoration:none; padding:7px 4px; background:${cardBg}; border-radius:10px; box-shadow:0 1px 4px rgba(0,0,0,0.04); border:1px solid ${dark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'};">
        <div style="width:26px; height:26px; border-radius:50%; background:linear-gradient(45deg, #f09433, #e6683c, #dc2743, #cc2366, #bc1888); color:#ffffff; display:flex; align-items:center; justify-content:center; font-size:12px; flex-shrink:0;">
          <i class="fa-brands fa-instagram"></i>
        </div>
        <span style="font-size:11px; font-weight:800; color:${cardTextColor}; text-overflow:ellipsis; overflow:hidden; white-space:nowrap; max-width:65px;">${c.instagramLabel || '인스타'}</span>
      </a>`
    },
    {
      id: 'kakao',
      html: `
      <a data-card-btn="kakao" href="${c.kakao}" target="_blank" style="display:flex; align-items:center; justify-content:center; gap:6px; text-decoration:none; padding:7px 4px; background:${cardBg}; border-radius:10px; box-shadow:0 1px 4px rgba(0,0,0,0.04); border:1px solid ${dark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'};">
        <div style="width:26px; height:26px; border-radius:50%; background:#facc15; color:#3b2000; display:flex; align-items:center; justify-content:center; font-size:12px; flex-shrink:0;">
          <i class="fa-solid fa-comment"></i>
        </div>
        <span style="font-size:11px; font-weight:800; color:${cardTextColor}; text-overflow:ellipsis; overflow:hidden; white-space:nowrap; max-width:65px;">${c.kakaoLabel || '오픈카톡'}</span>
      </a>`
    },
    {
      id: 'imageCard',
      html: `
      <div data-card-btn="imageCard" onclick="showToast('이미지명함 다운로드 기능은 실제 배포 환경에서 작동합니다.')" style="cursor:pointer; display:flex; align-items:center; justify-content:center; gap:6px; text-decoration:none; padding:7px 4px; background:${cardBg}; border-radius:10px; box-shadow:0 1px 4px rgba(0,0,0,0.04); border:1px solid ${dark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'};">
        <div style="width:26px; height:26px; border-radius:50%; background:#64748b; color:#ffffff; display:flex; align-items:center; justify-content:center; font-size:12px; flex-shrink:0;">
          <i class="fa-solid fa-download"></i>
        </div>
        <span style="font-size:11px; font-weight:800; color:${cardTextColor}; text-overflow:ellipsis; overflow:hidden; white-space:nowrap; max-width:65px;">${c.imageCardLabel || '이미지명함'}</span>
      </div>`
    },
    {
      id: 'website',
      html: `
      <a data-card-btn="website" href="${c.website || 'javascript:void(0)'}" ${c.website ? 'target="_blank"' : ''} style="display:flex; align-items:center; justify-content:center; gap:6px; text-decoration:none; padding:7px 4px; background:${cardBg}; border-radius:10px; box-shadow:0 1px 4px rgba(0,0,0,0.04); border:1px solid ${dark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'};">
        <div style="width:26px; height:26px; border-radius:50%; background:${c.accentColor}; color:#ffffff; display:flex; align-items:center; justify-content:center; font-size:12px; flex-shrink:0;">
          <i class="fa-solid fa-globe"></i>
        </div>
        <span style="font-size:11px; font-weight:800; color:${cardTextColor}; text-overflow:ellipsis; overflow:hidden; white-space:nowrap; max-width:65px;">${c.websiteLabel || '홈페이지'}</span>
      </a>`
    }
  ].filter(item => !isCardButtonHidden(c, item.id));

  const quickCols = quickActionItems.length === 1 ? 1 : (quickActionItems.length === 2 || quickActionItems.length === 4 ? 2 : 3);
  const quickActionsHtml = quickActionItems.length > 0 ? `
    <div data-card-quick-grid style="display:grid; grid-template-columns:repeat(${quickCols}, 1fr); gap:6px; margin:8px 14px;">
      ${quickActionItems.map(item => item.html).join('')}
    </div>
  ` : '';

  // 3. NOTICE BANNER & BOTTOM STICKY CONSULTATION BUTTON (콤팩트 슬림 바)
  const consultCtaHtml = isCardButtonHidden(c, 'consult') ? '' : `
    <!-- 맨밑 전용 보험 상담 예약 신청 버튼 -->
    <div data-card-btn="consult" style="margin:0 14px 20px;">
      <a href="${c.consultUrl || c.kakao}" target="_blank" style="display:flex; align-items:center; justify-content:center; gap:6px; width:100%; padding:10px; border-radius:12px; background:${c.accentColor}; color:#ffffff; font-size:13px; font-weight:850; text-decoration:none; box-shadow:0 4px 14px ${c.accentColor}33; transition:transform 0.15s ease;">
        <i class="fa-solid fa-calendar-check" style="font-size:13px;"></i> ${c.consultBtnText}
      </a>
    </div>
  `;
  const noticeAndFooterHtml = `
    <div style="margin:6px 14px ${isCardButtonHidden(c, 'consult') ? '20px' : '10px'}; padding:7px 10px; border-radius:10px; background:${dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.03)'}; border:1px solid ${dark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'};">
      <div style="display:flex; align-items:center; gap:6px;">
        <span style="font-size:12px;">💡</span>
        <div style="flex:1; display:flex; justify-content:space-between; align-items:center;">
          <span style="font-size:11px; font-weight:800; color:${textTitleColor};">${c.hoursText}</span>
          <span style="font-size:10px; color:${textSubColor};">${c.noticeDetail}</span>
        </div>
      </div>
    </div>
    ${consultCtaHtml}
  `;

  // [디자인 01: 클래식 리틀리 - 시그니처 대형 프로필 히어로]
  const imgTransform = getCardAvatarTransform(c);
  const imgOrigin = getCardAvatarOrigin(c);
  const keepCardOriginal = (c.photoFitMode === 'original');
  if (c.cardDesignId === 'card_01') {
    const heroH = keepCardOriginal ? 'auto' : '540px';
    const imgStyle = keepCardOriginal
      ? `width:100%; height:auto; transform:${imgTransform}; transform-origin:${imgOrigin}; display:block; pointer-events:none;`
      : `width:100%; height:100%; object-fit:cover; object-position:${c.photoPosX ?? 50}% ${c.photoPosY ?? 15}%; transform:${imgTransform}; transform-origin:${imgOrigin}; display:block; pointer-events:none;`;
    designContent = `
      <!-- LARGE PROFILE HERO IMAGE -->
      <div id="cardPhotoHero" class="card-photo-hero" style="position:relative; width:100%; height:${heroH}; flex-shrink:0; overflow:hidden; border-radius:0 0 32px 32px; background:#cbd5e1; box-shadow:0 12px 30px rgba(0,0,0,0.08); cursor:grab; isolation:isolate;">
        <img id="cardAvatarImg" class="card-avatar-img" src="${c.avatarUrl}" style="${imgStyle}" onerror="this.src=getCleanSuitSvgUrl()" />
        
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
    const heroH = keepCardOriginal ? 'auto' : '520px';
    const imgStyle = keepCardOriginal
      ? `width:100%; height:auto; transform:${imgTransform}; transform-origin:${imgOrigin}; display:block; pointer-events:none;`
      : `width:100%; height:100%; object-fit:cover; object-position:${c.photoPosX ?? 50}% ${c.photoPosY ?? 15}%; transform:${imgTransform}; transform-origin:${imgOrigin}; display:block; pointer-events:none;`;
    designContent = `
      ${topNavBarHtml}

      <!-- LARGE VIP EXECUTIVE PORTRAIT (상하단 곡선 모서리 완벽 클리핑 - 이미지 튀어나감 차단) -->
      <div style="margin:0 14px 10px; border-radius:26px; border:1.5px solid ${c.accentColor}66; box-shadow:0 15px 40px rgba(0,0,0,0.6); overflow:hidden; background:#1e293b; flex-shrink:0;">
        <div id="cardPhotoHero" class="card-photo-hero" style="position:relative; width:100%; height:${heroH}; border-radius:24px; overflow:hidden; isolation:isolate; clip-path:inset(0 round 24px); -webkit-mask-image:-webkit-radial-gradient(white, black); background:#1e293b; cursor:grab;">
          <img id="cardAvatarImg" class="card-avatar-img" src="${c.avatarUrl}" style="${imgStyle}" onerror="this.src=getCleanSuitSvgUrl()" />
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
    const heroH = keepCardOriginal ? 'auto' : '500px';
    const imgStyle = keepCardOriginal
      ? `width:100%; height:auto; transform:${imgTransform}; transform-origin:${imgOrigin}; display:block; pointer-events:none;`
      : `width:100%; height:100%; object-fit:cover; object-position:${c.photoPosX ?? 50}% ${c.photoPosY ?? 15}%; transform:${imgTransform}; transform-origin:${imgOrigin}; display:block; pointer-events:none;`;
    designContent = `
      ${topNavBarHtml}

      <!-- FINTECH WIDE PORTRAIT HERO -->
      <div id="cardPhotoHero" class="card-photo-hero" style="margin:0 14px 10px; position:relative; height:${heroH}; flex-shrink:0; border-radius:22px; overflow:hidden; box-shadow:0 8px 24px rgba(0,0,0,0.06); background:#e2e8f0; cursor:grab; isolation:isolate; clip-path:inset(0 round 22px);">
        <img id="cardAvatarImg" class="card-avatar-img" src="${c.avatarUrl}" style="${imgStyle}" onerror="this.src=getCleanSuitSvgUrl()" />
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
    const heroH = keepCardOriginal ? 'auto' : '520px';
    const imgStyle = keepCardOriginal
      ? `width:100%; height:auto; transform:${imgTransform}; transform-origin:${imgOrigin}; display:block; pointer-events:none;`
      : `width:100%; height:100%; object-fit:cover; object-position:${c.photoPosX ?? 50}% ${c.photoPosY ?? 15}%; transform:${imgTransform}; transform-origin:${imgOrigin}; display:block; pointer-events:none;`;
    designContent = `
      <div style="background:${c.bgColor}; padding:24px 14px 8px; display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid rgba(255,255,255,0.1);">
        <div style="font-size:13px; font-weight:900; color:${c.accentColor}; letter-spacing:0.5px;">WERACLE SMART CARD</div>
        <div style="display:flex; align-items:center; gap:4px; font-size:9.5px; font-weight:800; color:#10b981; background:rgba(16,185,129,0.15); padding:2px 6px; border-radius:8px;">
          <span style="width:5px; height:5px; border-radius:50%; background:#10b981;"></span> 실시간 상담
        </div>
      </div>

      <!-- FULL BLEED PHOTO HERO -->
      <div id="cardPhotoHero" class="card-photo-hero" style="position:relative; width:100%; height:${heroH}; flex-shrink:0; overflow:hidden; background:#111827; cursor:grab; isolation:isolate;">
        <img id="cardAvatarImg" class="card-avatar-img" src="${c.avatarUrl}" style="${imgStyle}" onerror="this.src=getCleanSuitSvgUrl()" />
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
  if (mode === 'proposal') {
    coverDocType = 'proposal';
    launcherMode = 'cover';
    startCoverWorkflow('complete');
    return;
  } else if (mode === 'cover') {
    coverDocType = 'analysis';
    launcherMode = 'cover';
    startCoverWorkflow('complete');
    return;
  } else if (mode === 'card') {
    launcherMode = 'card';
    startNewDesign();
    return;
  }
  launcherMode = mode;
  openLauncherStep2(launcherMode);
}

function hideAllLauncherSteps() {
  ['launcherStep1', 'launcherStep2', 'launcherStep2b', 'launcherStep3'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });
}

function updateLauncherVaultCounts() {
  try {
    const covers = (typeof getCoverVault === 'function') ? getCoverVault() : getStoredVault();
    const cards = (typeof getCardVault === 'function') ? getCardVault() : [];
    const totalCovers = Array.isArray(covers) ? covers.length : 0;
    const propCovers = Array.isArray(covers) ? covers.filter(c => c && (c.coverPurpose === 'proposal' || /제안서|가입제안/.test((c.title || '') + (c.subtitle || '')))).length : 0;
    const analCovers = Math.max(0, totalCovers - propCovers);
    const totalCards = Array.isArray(cards) ? cards.length : 0;

    const setPill = (id, count) => {
      const el = document.getElementById(id);
      if (!el) return;
      if (count > 0) {
        el.textContent = '보관 ' + count;
        el.classList.add('has-items');
      } else {
        el.textContent = '';
        el.classList.remove('has-items');
      }
    };
    setPill('launcherCountCover', analCovers || totalCovers);
    setPill('launcherCountProposal', propCovers || totalCovers);
    setPill('launcherCountCard', totalCards);

    const totalAll = totalCovers + totalCards;
    const topVaultEl = document.getElementById('slTopVaultCount');
    if (topVaultEl) topVaultEl.textContent = totalAll > 0 ? ('내 보관함 (' + totalAll + '건)') : '내 보관함';
    const footVaultEl = document.getElementById('slFooterVaultCount');
    if (footVaultEl) footVaultEl.textContent = totalAll > 0 ? ('내 보관함 전체 보기 (' + totalAll + '건) →') : '내 보관함 전체 보기 →';

    // Step 1 로고 카드 실시간 썸네일 동기화
    const liveLogoImg = document.getElementById('slLiveLogoImg');
    const defLogoWrap = document.getElementById('slDefaultLogoPreview');
    const defNameEl = document.getElementById('slDefaultLogoName');
    const defSubEl = document.getElementById('slDefaultLogoSub');
    if (liveLogoImg && defLogoWrap) {
      let curProf = null;
      try {
        curProf = (window.parent && window.parent !== window && window.parent.currentProfile)
          || JSON.parse(localStorage.getItem('weracle_user_profile') || localStorage.getItem('cached_profile') || 'null');
      } catch (e) {}
      const customLogoUrl = (curProf && curProf.logo_url) || localStorage.getItem('weracle_user_logo') || localStorage.getItem('user_logo') || '';
      if (customLogoUrl && customLogoUrl.trim()) {
        liveLogoImg.onerror = () => {
          liveLogoImg.style.display = 'none';
          defLogoWrap.style.display = 'flex';
        };
        liveLogoImg.src = customLogoUrl.trim();
        liveLogoImg.style.display = 'block';
        defLogoWrap.style.display = 'none';
      } else {
        liveLogoImg.style.display = 'none';
        defLogoWrap.style.display = 'flex';
        const nm = (curProf && (curProf.full_name || curProf.nickname)) || '안심플랜';
        const sl = (curProf && curProf.slogan) || (nm + ' 맞춤 보험 설계');
        if (defNameEl) defNameEl.textContent = nm;
        if (defSubEl) defSubEl.textContent = sl;
      }
    }

    const s2Badge = document.getElementById('launcherStep2VaultCount');
    if (s2Badge) {
      const curCount = (launcherMode === 'card') ? totalCards : totalCovers;
      s2Badge.innerText = curCount > 0 ? ('내 보관함 · ' + curCount + '개') : '내 보관함';
    }
  } catch (e) {}
}

function updateLauncherStepper(activeNum) {
  const p1 = document.getElementById('slStepPill1');
  const p2 = document.getElementById('slStepPill2');
  const p3 = document.getElementById('slStepPill3');
  [p1, p2, p3].forEach((el, idx) => {
    if (!el) return;
    el.classList.remove('active', 'done');
    const stepNo = idx + 1;
    if (stepNo < activeNum) el.classList.add('done');
    else if (stepNo === activeNum) el.classList.add('active');
  });
}

let launcherVaultFilter = 'all';

function setLauncherVaultFilter(f) {
  launcherVaultFilter = f || 'all';
  document.querySelectorAll('#launcherVaultFilterBar .vault-filter-pill').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-vf') === launcherVaultFilter);
  });
  renderLauncherVaultGrid();
}
window.setLauncherVaultFilter = setLauncherVaultFilter;

function openLauncherAllVault() {
  launcherVaultFilter = 'all';
  hideAllLauncherSteps();
  updateLauncherStepper(2);
  const s3 = document.getElementById('launcherStep3');
  if (s3) s3.style.display = 'flex';
  const badge = document.getElementById('launcherVaultModeBadge');
  if (badge) badge.innerHTML = '<i class="fa-solid fa-box-archive"></i> 내 보관함';
  setLauncherVaultFilter('all');
}
window.openLauncherAllVault = openLauncherAllVault;

function openLauncherStep2(mode) {
  hideAllLauncherSteps();
  updateLauncherStepper(2);
  const s2 = document.getElementById('launcherStep2');
  if (s2) s2.style.display = 'flex';

  const badge = document.getElementById('launcherSelectedModeBadge');
  if (badge) {
    if (mode === 'cover') {
      badge.innerHTML = (coverDocType === 'proposal') ? '<i class="fa-solid fa-file-signature"></i> 가입제안서 표지 디자인' : '<i class="fa-solid fa-file-shield"></i> 보장분석 표지 디자인';
    } else {
      badge.innerHTML = '<i class="fa-solid fa-id-badge"></i> 디지털 명함 디자인';
    }
  }
  updateLauncherVaultCounts();
}

function openLauncherCoverChoice() {
  hideAllLauncherSteps();
  updateLauncherStepper(2);
  const s2b = document.getElementById('launcherStep2b');
  if (s2b) s2b.style.display = 'flex';
  const isProp = (coverDocType === 'proposal');
  const bEl = document.getElementById('launcherStep2bBadge');
  const tEl = document.getElementById('launcherStep2bTitle');
  const sub1 = document.getElementById('step2bTplSub');
  const sub2 = document.getElementById('step2bDiySub');
  if (bEl) {
    bEl.innerHTML = isProp
      ? '<i class="fa-solid fa-file-signature"></i> 가입제안서 VIP 표지 새로 만들기'
      : '<i class="fa-solid fa-file-shield"></i> 보장분석 VIP 표지 새로 만들기';
  }
  if (tEl) tEl.innerText = isProp ? '가입제안서 표지, 어떻게 만들까요?' : '보장분석 표지, 어떻게 만들까요?';
  if (sub1) sub1.innerText = isProp ? '가입제안서 맞춤 템플릿 · 고르고 이름만 바꾸기' : '보장분석 맞춤 템플릿 · 고르고 이름만 바꾸기';
  if (sub2) sub2.innerText = isProp ? '가입제안서 표지 배경·글꼴·요소 직접 꾸미기' : '보장분석 표지 배경·글꼴·요소 직접 꾸미기';
}

function backToLauncherStep1() {
  hideAllLauncherSteps();
  updateLauncherStepper(1);
  const s1 = document.getElementById('launcherStep1');
  if (s1) s1.style.display = 'flex';
  updateLauncherVaultCounts();
}

function backToLauncherStep2() {
  openLauncherStep2(launcherMode);
}

function startNewDesign() {
  if (launcherMode === 'cover') {
    // 보장분석 표지 새로 만들기 -> 초간단 이미지 2선택창 (완성형 템플릿 vs 직접 만들어보기)
    openLauncherCoverChoice();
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

function startCoverWorkflow(mode) {
  const cachedClient = (function() {
    try {
      const up = new URLSearchParams(window.location.search);
      return up.get('client') || up.get('clientName') || localStorage.getItem('weracle_uploaded_client') || '';
    } catch(e) { return ''; }
  })();

  coverState = JSON.parse(JSON.stringify(DEFAULT_COVER_TEMPLATE));
  syncFromMyPage(false);
  if (cachedClient) {
    coverState.clientName = cachedClient;
    coverState.clientSub = cachedClient + '의 건강한 삶을 위한';
  }
  applyCoverDocTypeText(coverState, coverDocType);
  switchStudioMode('cover', coverDocType);
  if (mode === 'complete') {
    const firstTplId = (COMPLETE_COVER_TEMPLATES[0] && COMPLETE_COVER_TEMPLATES[0].id) || 'tpl_general_a';
    applyCompleteTemplate(firstTplId, true);
    currentTool = 'templates';
    renderToolNav();
    renderToolDrawer();
    renderCoverCanvas();
    closeLauncher();
    showToast('✨ 템플릿을 고르고 사진·이름만 바꿔보세요!');
  } else {
    currentTool = 'bg';
    renderToolNav();
    renderToolDrawer();
    renderCoverCanvas();
    closeLauncher();
    showToast('🛠️ 직접 만들어보기 모드입니다. 배경·글꼴·요소를 자유롭게 꾸며보세요!');
  }
}

function openLauncherVault() {
  hideAllLauncherSteps();
  updateLauncherStepper(2);
  const s3 = document.getElementById('launcherStep3');
  if (s3) s3.style.display = 'flex';

  const badge = document.getElementById('launcherVaultModeBadge');
  if (badge) {
    badge.innerHTML = launcherMode === 'cover' 
      ? (coverDocType === 'proposal' ? '<i class="fa-solid fa-box-archive"></i> 가입제안서 표지 보관함' : '<i class="fa-solid fa-box-archive"></i> 보장분석 표지 보관함') 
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

function resolveStudioThumbBgStyle(item) {
  const meta = (typeof getCoverThemeDisplayMeta === 'function') ? getCoverThemeDisplayMeta(item) : {};
  let imgUrl = item.bgImageUrl || meta.bgImageUrl || '';
  if (imgUrl && imgUrl.startsWith('studio/')) imgUrl = imgUrl.replace(/^studio\//, '');
  if (!imgUrl && item.themeStyle && String(item.themeStyle).startsWith('tpl_')) {
    imgUrl = 'assets/tpl_bg/' + item.themeStyle + '.jpg';
  }
  const grad = item.bgGradient || meta.bgGradient || 'linear-gradient(135deg, #0f2942 0%, #0284c7 100%)';
  if (imgUrl) {
    return `background-image: url('${imgUrl.replace(/'/g, "\\'")}'), ${grad};`;
  }
  return `background: ${grad};`;
}

function renderLauncherVaultGrid() {
  const container = document.getElementById('launcherVaultGrid');
  if (!container) return;

  const covers = ((typeof getCoverVault === 'function') ? getCoverVault() : getStoredVault()) || [];
  const cards = ((typeof getCardVault === 'function') ? getCardVault() : []) || [];

  // Update filter tab counts
  const allCnt = covers.length + cards.length;
  document.querySelectorAll('#launcherVaultFilterBar .vault-filter-pill').forEach(btn => {
    const vf = btn.getAttribute('data-vf');
    if (vf === 'all') btn.textContent = '전체 (' + allCnt + ')';
    else if (vf === 'cover') btn.textContent = '표지 제작소 (' + covers.length + ')';
    else if (vf === 'card') btn.textContent = '디지털 명함 (' + cards.length + ')';
  });

  const combined = [];
  if (launcherVaultFilter === 'all' || launcherVaultFilter === 'cover') {
    covers.forEach((item, idx) => combined.push({ kind: 'cover', idx, item }));
  }
  if (launcherVaultFilter === 'all' || launcherVaultFilter === 'card') {
    cards.forEach((item, idx) => combined.push({ kind: 'card', idx, item }));
  }

  if (combined.length === 0) {
    container.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 48px 20px; background: #ffffff; border: 1.5px dashed #cbd5e1; border-radius: 16px; color: #64748b;">
        <i class="fa-solid fa-folder-open" style="font-size: 36px; color: #94a3b8; margin-bottom: 12px; display: block;"></i>
        <div style="font-size: 15px; font-weight: 800; color: #0f172a; margin-bottom: 6px;">저장된 디자인이 아직 없습니다</div>
        <div style="font-size: 12.5px; color: #64748b;">표지 제작소나 디지털 명함에서 디자인을 저장하면 이곳에 썸네일로 정리됩니다.</div>
      </div>
    `;
    return;
  }

  const escV = s => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

  container.innerHTML = combined.map(({ kind, idx, item }) => {
    if (kind === 'cover') {
      const bgStyle = resolveStudioThumbBgStyle(item);
      const hl = (item.headline || item.title || '맞춤 리포트 표지').replace(/\n/g, ' ');
      const sub = (item.clientName || '고객님') + ' · ' + (item.plannerName || '설계사');
      return `
        <div class="lv-thumb-card" onclick="openUnifiedVaultItem('cover', ${idx})">
          <div class="lv-thumb-box">
            <span class="lv-cat-badge">표지</span>
            <div class="lv-mini-a4" style="${bgStyle}">
              <div class="lv-mini-hl">${escV(hl)}</div>
              <div class="lv-mini-sub">${escV(sub)}</div>
            </div>
          </div>
          <div class="lv-card-body">
            <div class="lv-card-title">${escV(item.title || hl)}</div>
            <div class="lv-card-meta">${escV(item.date || '저장됨')} · ${escV(item.clientName || '고객님')}</div>
            <div class="lv-card-acts">
              <button type="button" class="lv-btn-open">불러오기</button>
              <button type="button" class="lv-btn-del" onclick="event.stopPropagation(); deleteUnifiedVaultItem('cover', ${idx})">삭제</button>
            </div>
          </div>
        </div>
      `;
    } else {
      const grad = item.bgGradient || 'linear-gradient(135deg, #0f2942 0%, #059669 100%)';
      const title = item.themeName || ((item.name || '내') + ' 디지털 명함');
      return `
        <div class="lv-thumb-card" onclick="openUnifiedVaultItem('card', ${idx})">
          <div class="lv-thumb-box">
            <span class="lv-cat-badge card">명함</span>
            <div class="lv-mini-a4" style="background: ${grad};">
              <div class="lv-mini-hl">${escV(item.name || '디지털 명함')}</div>
              <div class="lv-mini-sub">${escV(item.officialTitle || item.tag || '모바일 명함')}</div>
            </div>
          </div>
          <div class="lv-card-body">
            <div class="lv-card-title">${escV(title)}</div>
            <div class="lv-card-meta">${escV(item.name || '')} ${escV(item.officialTitle || '')}</div>
            <div class="lv-card-acts">
              <button type="button" class="lv-btn-open">불러오기</button>
              <button type="button" class="lv-btn-del" onclick="event.stopPropagation(); deleteUnifiedVaultItem('card', ${idx})">삭제</button>
            </div>
          </div>
        </div>
      `;
    }
  }).join('');
}

function openUnifiedVaultItem(kind, idx) {
  launcherMode = kind;
  loadLauncherVaultItem(idx);
}
window.openUnifiedVaultItem = openUnifiedVaultItem;

function deleteUnifiedVaultItem(kind, idx) {
  launcherMode = kind;
  deleteLauncherVaultItem(idx);
}
window.deleteUnifiedVaultItem = deleteUnifiedVaultItem;

function loadLauncherVaultItem(idx) {
  const list = getVaultItemsForLauncher(launcherMode);
  const item = list[idx];
  if (!item) return;

  if (launcherMode === 'cover') {
    coverState = Object.assign({}, DEFAULT_COVER_TEMPLATE, item.state || item);
    applyLatestMyPageAssetsToCover(coverState);
    currentTool = (coverState.themeStyle && coverState.themeStyle.startsWith('tpl_')) ? 'templates' : 'bg';
    switchStudioMode('cover');
    renderToolNav();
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
    // 0. Fetch latest My Page profile & logo directly from Supabase DB (ensures brand-new devices sync immediately!)
    try { await syncProfileFromSupabaseDirectly(); } catch(e) {}

    // 1. Fetch user's latest cloud vaults
    if (typeof syncCardVaultFromCloud === 'function') {
      try { await syncCardVaultFromCloud(); } catch(e) {}
    }
    if (typeof syncCoverVaultFromCloud === 'function') {
      try { await syncCoverVaultFromCloud(); } catch(e) {}
    }
    if (typeof updateLauncherVaultCounts === 'function') updateLauncherVaultCounts();

    let hydratedCard = false;
    let hydratedCover = false;

    // 2. Hydrate Digital Card design if saved cards exist
    if (typeof getCardVault === 'function') {
      const cards = getCardVault();
      if (cards && cards.length > 0) {
        const activeCardObj = (typeof getActiveCard === 'function') ? getActiveCard() : null;
        const activeId = activeCardObj && typeof activeCardObj === 'object' ? activeCardObj.id : activeCardObj;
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
        const activeCoverObj = (typeof getActiveCover === 'function') ? getActiveCover() : null;
        const activeId = activeCoverObj && typeof activeCoverObj === 'object' ? activeCoverObj.id : activeCoverObj;
        const targetCover = covers.find(c => c && c.id === activeId) || covers[0];
        if (targetCover) {
          coverState = Object.assign({}, DEFAULT_COVER_TEMPLATE, targetCover.state || targetCover);
          hydratedCover = true;
          console.log('[Studio] User saved cover design successfully loaded:', targetCover.title, targetCover.id);
        }
      }
    }

    // 4. Sync latest My Page profile, logo, and avatar (both fresh & hydrated covers)
    if (!hydratedCard || !hydratedCover) {
      syncFromMyPage(false);
    }
    applyLatestMyPageAssetsToCover(coverState);

    // 5. Re-render UI and canvas with user's actual design
    renderToolDrawer();
    if (currentMode === 'card') {
      renderCardCanvas();
    } else {
      renderCoverCanvas();
      fitPreviewIframeCanvas();
    }
  } catch(err) {
    console.warn('[Studio] Auto-hydration warning:', err);
  }
}


// =========================================================================
// [PRODUCTION PDF & VAULT BRIDGE: ?mode=preview, ?print=1, getCoverCanvas]
// =========================================================================
let __isStudioPreviewIframeMode = false;

function fitPreviewIframeCanvas() {
  if (!__isStudioPreviewIframeMode) return;
  const scaler = document.getElementById('scalerCover');
  if (!scaler) return;
  const vw = window.innerWidth || 500;
  const vh = window.innerHeight || 707;
  const scale = Math.min(vw / 595, vh / 842);
  scaler.style.transform = 'scale(' + scale + ')';
}

function mapIncomingCoverConfigToState(cfg) {
  if (!cfg || typeof cfg !== 'object') return null;
  const src = cfg.state && typeof cfg.state === 'object' ? Object.assign({}, cfg, cfg.state) : cfg;
  const next = Object.assign({}, DEFAULT_COVER_TEMPLATE, coverState);

  if (src.themeStyle) {
    // Native Studio v3 / Complete Template / Design 01~12 config
    Object.assign(next, DEFAULT_COVER_TEMPLATE, src);
  } else {
    // Graceful compatibility for legacy pdf_cover_studio configs
    if (src.client || src.clientName) next.clientName = src.client || src.clientName;
    if (src.advisor || (src.sigState && src.sigState.footer && src.sigState.footer.name)) {
      const rawAdv = src.advisor || src.sigState.footer.name;
      const parts = String(rawAdv).trim().split(' ');
      next.plannerName = parts[0] || next.plannerName;
      if (parts.length > 1) next.plannerRole = parts.slice(1).join(' ');
    }
    if (src.phone || (src.sigState && src.sigState.footer && src.sigState.footer.phone)) {
      next.plannerPhone = src.phone || src.sigState.footer.phone;
    }
    if (src.company || (src.sigState && src.sigState.footer && src.sigState.footer.org)) {
      next.plannerOrg = src.company || src.sigState.footer.org;
    }
    if (src.photoSrc && !isLegacySampleAvatarUrl(src.photoSrc)) {
      next.photoUrl = src.photoSrc;
    }
    if (src.logoSrc && !isLegacySampleLogoUrl(src.logoSrc)) {
      next.logoUrl = src.logoSrc;
      next.showLogo = true;
    }
    if (src.slogan) next.sloganBody = src.slogan;
    if (src.sigState && src.sigState.mainColor) {
      next.elementColor = src.sigState.mainColor;
      next.mainColor = src.sigState.mainColor;
    }
    if (src.sigState && src.sigState.accentColor) {
      next.accentColor = src.sigState.accentColor;
    }
  }
  applyLatestMyPageAssetsToCover(next);
  return next;
}

window.applyCoverConfigDirectly = function(cfg) {
  try {
    const mapped = mapIncomingCoverConfigToState(cfg);
    if (!mapped) return;
    coverState = mapped;
    renderCoverCanvas();
    fitPreviewIframeCanvas();
  } catch(e) {
    console.warn('[Studio Bridge] applyCoverConfigDirectly warning:', e);
  }
};

function loadCoverByIdForPreview(coverId) {
  if (!coverId) return false;
  try {
    const list = (typeof getCoverVault === 'function') ? getCoverVault() : getStoredVault();
    let found = Array.isArray(list) ? list.find(x => x && x.id === coverId) : null;
    if (!found) {
      const a4Raw = JSON.parse(localStorage.getItem('weracle_a4_cover_library_v2') || '[]');
      if (Array.isArray(a4Raw)) found = a4Raw.find(x => x && x.id === coverId);
    }
    if (found) {
      window.applyCoverConfigDirectly(found);
      return true;
    }
  } catch(e) {}
  return false;
}

async function waitForCoverAssetsReady(rootEl) {
  try {
    if (document.fonts && document.fonts.ready) {
      await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1800))]);
    }
  } catch(e) {}
  if (!rootEl) return;
  const imgs = Array.from(rootEl.querySelectorAll('img'));
  await Promise.all(imgs.map(img => {
    if (img.complete && img.naturalWidth > 0) return Promise.resolve();
    return new Promise(resolve => {
      const t = setTimeout(resolve, 2500);
      img.addEventListener('load', () => { clearTimeout(t); resolve(); }, { once: true });
      img.addEventListener('error', () => { clearTimeout(t); resolve(); }, { once: true });
    });
  }));
}

window.getCoverCanvas = async function(extractedData) {
  const prevStateSnapshot = JSON.parse(JSON.stringify(coverState));
  const scaler = document.getElementById('scalerCover');
  const canvasEl = document.getElementById('canvasCover');
  if (!canvasEl) return null;

  const origTransform = scaler ? scaler.style.transform : '';
  try {
    if (extractedData && typeof extractedData === 'object' && extractedData.coverConfig) {
      window.applyCoverConfigDirectly(extractedData.coverConfig);
    }
    const dynClient = (typeof extractedData === 'string') ? extractedData : (extractedData && extractedData.clientName);
    if (dynClient && String(dynClient).trim()) {
      const cleanName = String(dynClient).trim();
      coverState.clientName = cleanName.endsWith('님') ? cleanName : (cleanName + ' 고객님');
      coverState.clientSub = cleanName.replace(/\s*고객님$/, '') + '님의 건강한 삶을 위한';
      renderCoverCanvas();
    }

    if (scaler) scaler.style.transform = 'none';
    await waitForCoverAssetsReady(canvasEl);
    await new Promise(r => setTimeout(r, 80));

    if (typeof html2canvas !== 'function') {
      console.error('[Studio Bridge] html2canvas is not loaded');
      return null;
    }
    const rendered = await html2canvas(canvasEl, {
      scale: 2.0840336, // Exact 1240 x 1754 high-res A4
      useCORS: true,
      allowTaint: true,
      imageTimeout: 6000,
      backgroundColor: '#ffffff',
      logging: false
    });
    return rendered;
  } catch(err) {
    console.error('[Studio Bridge] getCoverCanvas error:', err);
    return null;
  } finally {
    coverState = prevStateSnapshot;
    renderCoverCanvas();
    if (scaler) scaler.style.transform = origTransform;
    fitPreviewIframeCanvas();
  }
};

// Listen to postMessage from branding/pdf_p.html & index.html
window.addEventListener('message', function(e) {
  if (!e.data || typeof e.data !== 'object') return;
  const d = e.data;
  if ((d.type === 'APPLY_COVER_CONFIG' || d.action === 'APPLY_COVER_CONFIG') && d.config) {
    window.applyCoverConfigDirectly(d.config);
  } else if ((d.type === 'APPLY_LIBRARY_COVER' || d.action === 'APPLY_LIBRARY_COVER') && d.coverId) {
    loadCoverByIdForPreview(d.coverId);
  } else if (d.type === 'UPDATE_CLIENT_NAME' && d.clientName) {
    const cleanName = String(d.clientName).trim();
    coverState.clientName = cleanName.endsWith('님') ? cleanName : (cleanName + ' 고객님');
    coverState.clientSub = cleanName.replace(/\s*고객님$/, '') + '님의 건강한 삶을 위한';
    renderCoverCanvas();
    fitPreviewIframeCanvas();
  } else if (d.type === 'requestProfile') {
    const logoIframe = document.getElementById('logoDesignIframe');
    if (logoIframe && e.source === logoIframe.contentWindow) {
      syncProfileToLogoIframe(logoIframe);
    }
  } else if (d.type === 'WERACLE_LOGO_UPDATED' && d.logo_url) {
    if (!isLegacySampleLogoUrl(d.logo_url)) {
      if (!__isStudioPreviewIframeMode) { try { localStorage.setItem('weracle_user_logo', d.logo_url); } catch(err) {} }
      window.currentProfile = Object.assign({}, window.currentProfile || {}, { logo_url: d.logo_url });
      coverState.logoUrl = d.logo_url;
      coverState.logoSource = 'mypage';
      coverState.showLogo = true;
      cardState.logoUrl = d.logo_url;
      renderCoverCanvas();
      if (currentMode === 'card') renderCardCanvas();
      if (!__isStudioPreviewIframeMode) renderToolDrawer();
      if (typeof showToast === 'function') {
        showToast('마이페이지 로고가 저장되어 표지·명함에도 즉시 반영되었습니다!');
      }
      try {
        if (window.parent && window.parent !== window) {
          window.parent.postMessage({ type: 'WERACLE_LOGO_UPDATED', logo_url: d.logo_url }, '*');
        }
      } catch (err) {}
    }
  } else if (d.type === 'setLogo' && d.data) {
    if (!isLegacySampleLogoUrl(d.data)) {
      if (!__isStudioPreviewIframeMode && !d.isAvatarFallback) { try { localStorage.setItem('weracle_user_logo', d.data); } catch(err) {} }
      if (!coverState.logoUrl || isLegacySampleLogoUrl(coverState.logoUrl) || coverState.logoSource === 'mypage') {
        coverState.logoUrl = d.data;
        coverState.logoSource = 'mypage';
        coverState.showLogo = true;
      }
      cardState.logoUrl = d.data;
      renderCoverCanvas();
      if (currentMode === 'card') renderCardCanvas();
      if (!__isStudioPreviewIframeMode) renderToolDrawer();
    }
  } else if (d.type === 'setProfile' && (d.profile || d.data || d.user)) {
    const rawMeta = (d.user && d.user.user_metadata) ? d.user.user_metadata : {};
    const p = Object.assign({}, rawMeta, d.profile || d.data || {});
    if (Object.keys(p).length > 0) {
      window.currentProfile = Object.assign({}, window.currentProfile || {}, p);
      if (p.name) { coverState.plannerName = p.name; cardState.name = p.name; }
      if (p.position || p.role) { coverState.plannerRole = p.position || p.role; cardState.officialTitle = p.position || p.role; }
      if (p.phone) { coverState.plannerPhone = p.phone; cardState.phone = p.phone; }
      if (p.company || p.org) { coverState.plannerOrg = p.company || p.org; cardState.company = p.company || p.org; }
      if (p.logo_url && !isLegacySampleLogoUrl(p.logo_url)) {
        if (!__isStudioPreviewIframeMode && !p._logoIsAvatarFallback) { try { localStorage.setItem('weracle_user_logo', p.logo_url); } catch(err) {} }
        if (!coverState.logoUrl || isLegacySampleLogoUrl(coverState.logoUrl) || coverState.logoSource === 'mypage') {
          coverState.logoUrl = p.logo_url;
          coverState.logoSource = 'mypage';
          coverState.showLogo = true;
        }
        cardState.logoUrl = p.logo_url;
      }
      const incAv = p.avatar_url || p.photo_url || p.profile_image;
      if (incAv && !isLegacySampleAvatarUrl(incAv)) {
        try { localStorage.setItem('weracle_user_avatar', incAv); } catch(err) {}
        const curP = String(coverState.photoUrl || '');
        if (!curP || curP.includes('default_advisor_cutout.png') || curP.startsWith('data:image/svg+xml') || isLegacySampleAvatarUrl(curP)) {
          coverState.photoUrl = incAv;
        }
        cardState.avatarUrl = incAv;
      }
      renderCoverCanvas();
      if (currentMode === 'card') renderCardCanvas();
      if (!__isStudioPreviewIframeMode) renderToolDrawer();
      fitPreviewIframeCanvas();
    }
  } else if (d.type === 'REQUEST_COVER_CANVAS') {
    const summary = d.summary || {};
    const reqId = d.requestId || ('req_' + Date.now());
    (async () => {
      try {
        const cv = await window.getCoverCanvas(summary);
        let dataUrl = null;
        if (cv) {
          try { dataUrl = cv.toDataURL('image/png'); } catch(te) { console.warn('[Studio Bridge] toDataURL warning:', te); }
        }
        if (window.parent && window.parent !== window) {
          window.parent.postMessage({
            type: 'RESPONSE_COVER_CANVAS',
            requestId: reqId,
            dataUrl: dataUrl,
            width: cv ? cv.width : 0,
            height: cv ? cv.height : 0,
            error: cv ? null : 'Canvas returned null'
          }, '*');
        }
      } catch(err) {
        if (window.parent && window.parent !== window) {
          window.parent.postMessage({
            type: 'RESPONSE_COVER_CANVAS',
            requestId: reqId,
            error: err.message
          }, '*');
        }
      }
    })();
  }
});

window.addEventListener('DOMContentLoaded', () => {
  const urlParams = new URLSearchParams(window.location.search);
  const toolParam = urlParams.get('tool');
  const directParam = urlParams.get('direct');
  const modeParam = urlParams.get('mode');
  const purposeParam = urlParams.get('purpose');
  if (purposeParam === 'proposal' || modeParam === 'proposal') {
    coverDocType = 'proposal';
  } else if (purposeParam === 'analysis') {
    coverDocType = 'analysis';
  }

  if (toolParam) currentTool = toolParam;
  if (modeParam && (modeParam === 'cover' || modeParam === 'card' || modeParam === 'proposal')) {
    currentMode = (modeParam === 'proposal') ? 'cover' : modeParam;
    launcherMode = currentMode;
  }
  if (currentMode === 'cover') {
    applyCoverDocTypeText(coverState, coverDocType);
    const bCov = document.getElementById('btnModeCover');
    const bProp = document.getElementById('btnModeProposal');
    if (bCov) bCov.classList.toggle('active', coverDocType !== 'proposal');
    if (bProp) bProp.classList.toggle('active', coverDocType === 'proposal');
  }

  // Auto-sync registered Profile, Logo, and Photo from My Page / localStorage
  syncFromMyPage(false);

  // Actively request live My Page Logo & Profile from parent window (index.html / pdf_p.html)
  if (window.parent && window.parent !== window) {
    try {
      window.parent.postMessage({ type: 'requestLogo' }, '*');
      window.parent.postMessage({ type: 'requestProfile' }, '*');
    } catch(e) {}
  }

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

  const isPreviewMode = (modeParam === 'preview');
  const printParam = urlParams.get('print');
  const coverIdParam = urlParams.get('coverId');

  if (isPreviewMode) {
    __isStudioPreviewIframeMode = true;
    document.body.classList.add('studio-preview-iframe-mode');
    closeLauncher();
    if (coverIdParam) {
      loadCoverByIdForPreview(coverIdParam);
    } else {
      const savedActiveId = (typeof getActiveCover === 'function') ? getActiveCover() : localStorage.getItem('weracle_active_cover_id');
      if (!loadCoverByIdForPreview(savedActiveId)) {
        try {
          const list = (typeof getCoverVault === 'function') ? getCoverVault() : getStoredVault();
          if (list && list.length > 0) window.applyCoverConfigDirectly(list[0]);
        } catch(e) {}
      }
    }
    fitPreviewIframeCanvas();
    window.addEventListener('resize', fitPreviewIframeCanvas);
    setTimeout(fitPreviewIframeCanvas, 120);
    setTimeout(fitPreviewIframeCanvas, 400);

    if (printParam === '1' || printParam === 'true') {
      (async () => {
        await waitForCoverAssetsReady(document.getElementById('canvasCover'));
        setTimeout(() => { window.print(); }, 250);
      })();
    }
  } else if (directParam === '1' || directParam === 'true') {
    closeLauncher();
  } else {
    const launcher = document.getElementById('studioLauncher');
    if (launcher) {
      launcher.classList.remove('hidden');
      backToLauncherStep1();
    }
  }
});


function applyQuickCoverTitle(presetKey) {
  const MAP = {
    analysis: { headline: '보장분석\n리포트', docType: 'analysis' },
    proposal: { headline: '맞춤 보험\n가입제안서', docType: 'proposal' },
    remodel:  { headline: '보장 리모델링\n제안서', docType: 'proposal' },
    corp:     { headline: '법인 · 상속\n컨설팅 리포트', docType: 'analysis' }
  };
  const p = MAP[presetKey] || MAP.analysis;
  coverDocType = p.docType;
  if (typeof coverState === 'object' && coverState) {
    coverState.headline = p.headline;
    if (typeof renderCoverCanvas === 'function') renderCoverCanvas();
    if (typeof showToast === 'function') showToast('표지 제목이 [' + p.headline.replace(/\n/g, ' ') + ']로 변경되었습니다.');
  }
}
window.applyQuickCoverTitle = applyQuickCoverTitle;
