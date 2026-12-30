
// ==========================================
// [위라클 파트너스 권한 판별 및 위라클 일정 탭 제어]
// ==========================================
function checkIsPartnerUser() {
  let profile = getParentProp('currentProfile') || window.currentProfile;
  if (!profile) {
    try {
      const cached = JSON.parse(localStorage.getItem('cached_profile') || '{}');
      if (cached && (cached.user_grade || cached.grade)) profile = cached;
    } catch(e) {}
  }
  if (!profile) return false;
  const tokens = String((profile.user_grade || profile.grade || '') + ',' + (profile.access_grades || '')).toLowerCase().split(',').map(s => s.trim());
  return tokens.includes('family') || tokens.includes('식구') || tokens.includes('manager') || tokens.includes('admin') || tokens.includes('svip') || tokens.includes('m');
}

function updatePartnersTabVisibility() {
  const isPartner = checkIsPartnerUser();
  const tabEl = document.getElementById('tabWeracleSchedule');
  if (tabEl) {
    tabEl.style.display = isPartner ? 'flex' : 'none';
  }
}

// ==========================================
// 위라클 대시보드 - 스마트 캘린더 & 핵심 비즈니스 로직 (dashboard.js)
// ==========================================

// ==========================================================================
// [설정 1] 영업 인사이트 유튜브 영상 목록 (Item 6-4, 9)
// 유튜브 영상 주소(https://www.youtube.com/watch?v=...) 또는 공유링크(https://youtu.be/...)를 
// 아래 목록에 자유롭게 추가/수정하시면 대시보드 우측 영상 슬라이더에서 즉시 재생됩니다.
// ==========================================================================
const SALES_INSIGHT_VIDEOS = [
  {
    title: "설계사 세일즈 화법 & 실전 클로징 노하우",
    subtitle: "고객의 거절을 극복하고 계약 체결로 이끄는 핵심 화법",
    url: "https://www.youtube.com/watch?v=ScMzIvxBSi4"
  },
  {
    title: "상령일 도래 고객 맞춤 보장분석 공략법",
    subtitle: "보험료 인상 전 골든타임 리모델링 성공 전략",
    url: "https://www.youtube.com/watch?v=ScMzIvxBSi4"
  }
];

// ==========================================================================
// [설정 2] 위라클 주요소식 배너 이미지 목록 (통합컨트롤타워 실시간 연동)
// Supabase partners_settings(key='dashboard_promo_banners_v1')가 있으면 우선 적용되며,
// 미설정 시 아래 기본 2장(손사1·손사2)이 자동 표시됩니다.
// ==========================================================================
const PROMO_STORAGE_KEY = 'weracle_dashboard_promo_v1';
const PROMO_SUPABASE_URL = "https://tjohrovsvgnkrlqhjkwt.supabase.co";
const PROMO_SUPABASE_ANON = "sb_publishable_m2fpA60L66F8uGnynEbmvg_BBepUlmR";
const DEFAULT_PROMO_IMAGES = [
  { id: 'default_1', title: "손해사정 바로 · 교통사고 전문", src: "images/promo_1.png", link: "" },
  { id: 'default_2', title: "나우 손해사정법인 · 영업배상/개인보험 전문", src: "images/promo_2.png", link: "" }
];

let PROMO_IMAGES = DEFAULT_PROMO_IMAGES.map(item => ({ ...item }));
let promoAutoPlay = true;
let promoIntervalMs = 4500;
let promoAutoTimer = null;
let promoPausedByHover = false;
let promoLightboxOpen = false;
let currentPromoIdx = 0;
let currentVideoIdx = 0;


// --- SAFEGUARD V3 (미존재 요소 참조 에러 방지) ---
const originalGetElementById = document.getElementById.bind(document);
document.getElementById = function(id) {
  const el = originalGetElementById(id);
  if (!el) { return document.createElement('div'); }
  return el;
};

// --- 전역 상태 변수 ---
function getParentProp(prop) {
  try {
    if (window.parent && window.parent !== window) {
      return window.parent[prop];
    }
  } catch(e) {}
  return null;
}

const parentProfile = getParentProp('currentProfile');
let crmData = [];
let targetData = [];
let crmEventsList = [];   // 파싱된 모든 CRM 고객 이벤트 리스트
let agentEvents = [];     // 구글 캘린더에서 가져온 현재 조회 범위 일정 리스트
let upcomingMeetingEvents = []; // 중앙 '만남 일정' 전용 (오늘~향후 6개월 · 왼쪽 달력 월 이동과 완전 독립)
let _gcalFetchSeq = 0;
let _lastGcalSuccessAt = 0;
let _lastGcalTokenUsed = '';
let _lastGcalFetchKey = '';
let _lastGcalFetchStartedAt = 0;
let _gcalCacheHydratedUid = '';
let currentCalDate = new Date(); // 현재 캘린더가 가리키는 기준일 (기본: 오늘)
let activeFilter = 'all'; // 전체 데이터가 기본으로 정상 노출되도록 설정
let calViewMode = (window.isMobileDevice) ? 'vertical' : (localStorage.getItem('weracle_cal_view_mode') || 'horizontal');
if (!window.isMobileDevice && (!calViewMode || calViewMode === 'vertical')) {
  calViewMode = 'horizontal';
  try { localStorage.setItem('weracle_cal_view_mode', 'horizontal'); } catch(e){}
}
let currentMonthStr = new Date().toISOString().substring(0, 7);
let checkDataInterval = null;

function isDeadGoogleToken(tok) {
  if (!tok || tok === 'undefined' || tok === 'null') return true;
  try {
    const deadSig = localStorage.getItem('g_dead_token_sig');
    if (deadSig && String(tok).slice(-24) === deadSig) return true;
  } catch (e) {}
  return false;
}

function resolveValidDashboardGToken() {
  const curUser = getParentProp('currentUser') || window.currentUser;
  const curProf = getParentProp('currentProfile') || window.currentProfile || parentProfile;
  const uid = (curUser && curUser.id) || (curProf && curProf.id) || '';

  // 1순위: 부모창 통합 토큰 검증기 (만료 59분 및 좀비 토큰 시그니처 일괄 검증)
  try {
    if (window.parent && window.parent !== window && typeof window.parent.getValidUnifiedGoogleToken === 'function') {
      const parentTok = window.parent.getValidUnifiedGoogleToken(uid, curProf && curProf.google_access_token);
      if (parentTok && !isDeadGoogleToken(parentTok)) return parentTok;
      return '';
    }
  } catch (e) {}

  // 2순위: 단독 실행 시 localStorage TTL(59분) 직접 검증
  try {
    const savedTime = parseInt(localStorage.getItem('g_token_time') || '0', 10);
    if (savedTime > 0 && Date.now() > savedTime + 3540000) {
      return '';
    }
    const cand =
      (uid ? localStorage.getItem('g_access_token_' + uid) : '') ||
      localStorage.getItem('g_access_token') ||
      localStorage.getItem('google_access_token') ||
      (curProf && curProf.google_access_token) ||
      '';
    if (cand && !isDeadGoogleToken(cand)) return cand;
  } catch (e) {}
  return '';
}

function handleGoogleTokenExpired(expiredToken) {
  const failedTok = expiredToken || window.gToken || '';
  window.gToken = '';
  _lastGcalTokenUsed = '';
  _lastGcalSuccessAt = 0;
  try {
    if (failedTok) {
      localStorage.setItem('g_dead_token_sig', String(failedTok).slice(-24));
    }
    const curUser = getParentProp('currentUser') || window.currentUser;
    const uid = (curUser && curUser.id) || localStorage.getItem('g_token_owner_uid') || '';
    localStorage.removeItem('google_access_token');
    localStorage.removeItem('g_access_token');
    localStorage.removeItem('g_token_time');
    if (uid) localStorage.removeItem('g_access_token_' + uid);
  } catch (e) {}

  try {
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: 'CRM_TOKEN_EXPIRED', expiredToken: failedTok }, '*');
    }
  } catch (e) {}

  updateGoogleStatusUI();
  if (typeof renderMeetingList === 'function') renderMeetingList();
}

function getGcalCacheStorageKey() {
  const curUser = getParentProp('currentUser') || window.currentUser;
  const curProf = getParentProp('currentProfile') || window.currentProfile || parentProfile;
  const uid = (curUser && curUser.id) || (curProf && curProf.id) || localStorage.getItem('g_token_owner_uid') || '';
  return uid ? ('weracle_gcal_cache_v2_' + uid) : '';
}

function hydrateGcalFromCache() {
  try {
    const key = getGcalCacheStorageKey();
    if (!key || _gcalCacheHydratedUid === key) return false;
    const raw = localStorage.getItem(key);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.savedAt || (Date.now() - parsed.savedAt) > 12 * 60 * 60 * 1000) return false;
    _gcalCacheHydratedUid = key;
    if (Array.isArray(parsed.agentEvents) && agentEvents.length === 0) {
      agentEvents = parsed.agentEvents;
    }
    if (Array.isArray(parsed.upcomingMeetings) && upcomingMeetingEvents.length === 0) {
      upcomingMeetingEvents = parsed.upcomingMeetings;
    }
    return true;
  } catch (e) {
    return false;
  }
}

function persistGcalToCache() {
  try {
    const key = getGcalCacheStorageKey();
    if (!key) return;
    localStorage.setItem(key, JSON.stringify({
      savedAt: Date.now(),
      agentEvents: agentEvents.filter(e => !e._pendingSync).slice(0, 600),
      upcomingMeetings: upcomingMeetingEvents.filter(e => !e._pendingSync).slice(0, 200)
    }));
  } catch (e) {}
}

// 구글 토큰 초기화 (만료·좀비 토큰 자동 필터링)
window.gToken = (window.gToken && !isDeadGoogleToken(window.gToken)) ? window.gToken : resolveValidDashboardGToken();

// ==========================================
// 1. 구글 연동 및 상태 UI 제어
// ==========================================
function updateGoogleStatusUI() {
  const btn = document.getElementById('btnGoogleStatus');
  const label = document.getElementById('googleStatusLabel');
  if (!btn || !label) return;

  if (window.gToken) {
    btn.className = 'wh-cal-fbtn google-sync-btn linked';
    label.innerText = '구글 연동됨';
    btn.title = '구글 캘린더와 연결되어 있습니다. 클릭 시 최신 일정을 동기화합니다.';
  } else {
    btn.className = 'wh-cal-fbtn google-sync-btn unlinked';
    label.innerText = '구글 연동';
    btn.title = '구글 계정과 연동하여 개인 일정을 캘린더에서 바로 확인하고 관리하세요.';
  }
}

function handleGoogleSyncClick() {
  if (window.gToken) {
    const label = document.getElementById('googleStatusLabel');
    if (label) label.innerText = '동기화 중...';
    fetchGoogleCalendarEvents({ force: true, refreshMeetings: true }).finally(() => {
      updateGoogleStatusUI();
    });
  } else {
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: 'REQUEST_GOOGLE_LOGIN' }, '*');
    } else {
      alert("구글 연동을 위해 상위 플랫폼 로그인이 필요합니다.");
    }
  }
}

// ==========================================
// 2. 뷰 전환 & 주간 네비게이션 & 필터링
// ==========================================
function switchCalendarView(mode) {
  if (window.isMobileDevice) {
    mode = 'vertical';
  }
  calViewMode = mode;
  if (!window.isMobileDevice) {
    localStorage.setItem('weracle_cal_view_mode', mode);
  }

  const btnV = document.getElementById('btnViewVertical');
  const btnH = document.getElementById('btnViewHorizontal');
  if (btnV && btnH) {
    if (mode === 'vertical') {
      btnV.classList.add('active');
      btnH.classList.remove('active');
    } else {
      btnH.classList.add('active');
      btnV.classList.remove('active');
    }
  }

  renderV3Calendar();
}


// ==========================================================================
// [신규 기능] 명함링크 복사 & 연동 시트보기 & 포털 바로가기 (Items 3, 6-1, 6-2)
// ==========================================================================
function copyMyCardLink() {
  const profile = getParentProp('currentProfile') || window.currentProfile;
  const currentUser = getParentProp('currentUser') || window.currentUser;

  // 1. 도메인 추출 (배포 도메인 우선 적용)
  let baseDomain = window.location.origin;
  if (!baseDomain || baseDomain === 'null' || window.location.protocol === 'file:' || baseDomain.includes('localhost') || baseDomain.includes('127.0.0.1')) {
    baseDomain = 'https://weracle.kr';
  }

  // 2. 단축 슬러그(slug) 우선순위 추출 (디지털 명함 에디터와 100% 동일)
  let slug = '';
  if (profile && profile.card_slug && String(profile.card_slug).trim()) {
    slug = String(profile.card_slug).trim();
  }
  
  if (!slug) {
    try {
      const cp = localStorage.getItem('cached_profile');
      if (cp) {
        const p = JSON.parse(cp);
        if (p && p.card_slug && String(p.card_slug).trim()) {
          slug = String(p.card_slug).trim();
        }
      }
    } catch(e) {}
  }

  if (!slug) {
    try {
      const prev = localStorage.getItem('weracle_preview_card_data');
      if (prev) {
        const p = JSON.parse(prev);
        const s = p.card_slug || (p.card_data && p.card_data.card_slug);
        if (s && String(s).trim()) {
          slug = String(s).trim();
        }
      }
    } catch(e) {}
  }

  if (!slug && profile && profile.nickname) {
    slug = String(profile.nickname).trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
  }

  if (!slug && currentUser && currentUser.email) {
    slug = currentUser.email.split('@')[0].toLowerCase().replace(/[^a-z0-9_-]/g, '');
  }

  if (!slug) {
    slug = 'my';
  }

  const cleanSlug = slug.toLowerCase().replace(/[^a-z0-9_-]/g, '') || 'my';
  const shortCardUrl = `${baseDomain}/c/${cleanSlug}`;

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(shortCardUrl).then(() => {
      alert(`📋 모바일 디지털 명함 단축 링크가 복사되었습니다!\n\n${shortCardUrl}\n\n고객에게 카카오톡 또는 문자로 전달해 보세요.`);
    }).catch(() => {
      prompt('아래 명함 링크를 복사하여 전달하세요:', shortCardUrl);
    });
  } else {
    prompt('아래 명함 링크를 복사하여 전달하세요:', shortCardUrl);
  }
}

function openConnectedSheet() {
  const profile = getParentProp('currentProfile') || window.currentProfile;
  const user = getParentProp('currentUser') || window.currentUser;
  const uId = user ? user.id : (profile ? profile.id : null);
  const userEmail = (user && user.email) || (profile && profile.email) || '';
  // [다중 사용자 격리] 1순위: 현재 로그인된 프로필의 DB google_sheet_id, 2순위: 유저 ID별 격리 키
  const sheetId = (profile && profile.google_sheet_id) || (uId ? localStorage.getItem('g_sheet_id_' + uId) : null);
  if (sheetId) {
    let url = `https://docs.google.com/spreadsheets/d/${sheetId}/edit`;
    if (userEmail) {
      url += `?authuser=${encodeURIComponent(userEmail)}`;
    }
    window.open(url, '_blank');
  } else {
    if (confirm('현재 연결된 구글 시트 ID를 찾을 수 없습니다.\n고객관리(CRM) 페이지로 이동하여 시트를 연동하시겠습니까?')) {
      if (window.parent && typeof window.parent.loadSubPage === 'function') {
        window.parent.loadSubPage('고객관리', '고객관리', 'contacts/contacts.html?v=20261217_v14');
      } else {
        window.open('https://docs.google.com/spreadsheets/', '_blank');
      }
    }
  }
}

function openClaimPage() {
  if (window.parent && typeof window.parent.loadSubPage === 'function') {
    window.parent.loadSubPage('고객관리', '보험금 청구', 'claim/claim.html');
  } else {
    window.location.href = '../claim/claim.html';
  }
}

function openAnalysisPage() {
  if (window.parent && typeof window.parent.loadSubPage === 'function') {
    window.parent.loadSubPage('영업전략', '보장 브랜딩', 'branding/pdf_p.html');
  } else {
    window.location.href = '../branding/pdf_p.html';
  }
}

function openInsurerContacts() {
  openInsurerContactsModal();
}

// -------------------------------------------------------------
// 위라클 주요소식 슬라이더 + 자동 슬라이드 + 크게 보기 라이트박스
// -------------------------------------------------------------
function resolveDashboardPromoSrc(src) {
  const s = String(src || '').trim();
  if (!s) return '';
  if (s.startsWith('../dashboard/')) return s.replace(/^\.\.\/dashboard\//, '');
  return s;
}

function sanitizePromoLink(link) {
  const s = String(link || '').trim();
  if (!s || s === '#') return '';
  if (/^https?:\/\//i.test(s)) return s;
  return '';
}

function normalizePromoPayload(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const hasItemsArray = Array.isArray(raw.items);
  const items = hasItemsArray
    ? raw.items
        .filter(it => it && typeof it.src === 'string' && it.src.trim())
        .map((it, idx) => ({
          id: it.id || ('promo_' + idx),
          title: typeof it.title === 'string' ? it.title.trim() : '',
          src: resolveDashboardPromoSrc(it.src),
          link: sanitizePromoLink(it.link)
        }))
    : DEFAULT_PROMO_IMAGES.map(item => ({ ...item }));

  const autoPlay = raw.autoPlay !== undefined ? Boolean(raw.autoPlay) : true;
  const secNum = Number(raw.intervalSec);
  const intervalSec = Number.isFinite(secNum) ? Math.min(20, Math.max(2, secNum)) : 4.5;
  return { items, autoPlay, intervalSec };
}

function applyPromoConfig(rawConfig, persistCache = false) {
  const norm = normalizePromoPayload(rawConfig);
  if (!norm) return;
  PROMO_IMAGES = norm.items;
  promoAutoPlay = norm.autoPlay;
  promoIntervalMs = Math.round(norm.intervalSec * 1000);
  if (currentPromoIdx >= PROMO_IMAGES.length) currentPromoIdx = 0;

  if (persistCache) {
    try { localStorage.setItem(PROMO_STORAGE_KEY, JSON.stringify(rawConfig)); } catch (_) {}
  }

  renderPromoSlide();
  restartPromoAutoSlide();
  if (promoLightboxOpen) {
    if (PROMO_IMAGES.length === 0) closePromoLightbox();
    else syncPromoLightboxView();
  }
}

async function loadPromoBannersFromCloud() {
  // 1) 로컬 캐시 우선 반영 (즉시 표시)
  try {
    const cachedRaw = localStorage.getItem(PROMO_STORAGE_KEY);
    if (cachedRaw) {
      const parsed = JSON.parse(cachedRaw);
      if (parsed && typeof parsed === 'object') {
        applyPromoConfig(parsed, false);
      }
    }
  } catch (_) {}

  // 2) Supabase partners_settings 실시간 동기화
  try {
    const url = `${PROMO_SUPABASE_URL}/rest/v1/partners_settings?key=eq.dashboard_promo_banners_v1&select=value`;
    const res = await fetch(url, {
      cache: 'no-store',
      headers: {
        'apikey': PROMO_SUPABASE_ANON,
        'Authorization': 'Bearer ' + PROMO_SUPABASE_ANON
      }
    });
    if (!res.ok) return;
    const rows = await res.json().catch(() => []);
    if (Array.isArray(rows) && rows.length > 0 && rows[0] && rows[0].value && typeof rows[0].value === 'object') {
      applyPromoConfig(rows[0].value, true);
    }
  } catch (err) {
    console.warn('[Promo] cloud sync warning:', err);
  }
}

function stopPromoAutoSlide() {
  if (promoAutoTimer) {
    clearInterval(promoAutoTimer);
    promoAutoTimer = null;
  }
}

function restartPromoAutoSlide() {
  stopPromoAutoSlide();
  if (!promoAutoPlay || PROMO_IMAGES.length <= 1) return;
  promoAutoTimer = setInterval(() => {
    if (document.hidden || promoPausedByHover || promoLightboxOpen) return;
    if (PROMO_IMAGES.length <= 1) return;
    currentPromoIdx = (currentPromoIdx + 1) % PROMO_IMAGES.length;
    renderPromoSlide();
  }, promoIntervalMs);
}

function pausePromoAutoSlide() {
  promoPausedByHover = true;
}

function resumePromoAutoSlide() {
  promoPausedByHover = false;
}

function renderPromoSlide() {
  const area = document.getElementById('promoSliderArea');
  const counter = document.getElementById('promoSlideCounter');
  if (!area) return;

  if (!PROMO_IMAGES || PROMO_IMAGES.length === 0) {
    if (counter) counter.innerText = '0 / 0';
    area.innerHTML = `
      <div class="promo-placeholder">
        <div style="font-size:24px;">📢</div>
        <div class="promo-placeholder-title">등록된 주요소식이 없습니다</div>
        <div class="promo-placeholder-desc">통합컨트롤타워 &gt; 공지·주요소식에서 배너 이미지를 등록할 수 있습니다.</div>
      </div>
    `;
    return;
  }

  if (currentPromoIdx < 0 || currentPromoIdx >= PROMO_IMAGES.length) {
    currentPromoIdx = 0;
  }

  const item = PROMO_IMAGES[currentPromoIdx];
  const displayTitle = item.title || `위라클 주요소식 ${currentPromoIdx + 1}`;
  if (counter) counter.innerText = `${currentPromoIdx + 1} / ${PROMO_IMAGES.length}`;

  const dotsHtml = PROMO_IMAGES.length > 1
    ? `<div class="promo-dots" onclick="event.stopPropagation()">${PROMO_IMAGES.map((_, idx) =>
        `<button type="button" class="promo-dot ${idx === currentPromoIdx ? 'active' : ''}" onclick="goPromoSlide(${idx})" aria-label="배너 ${idx + 1}"></button>`
      ).join('')}</div>`
    : '';

  area.innerHTML = `
    <div class="promo-slide-wrap" onclick="openPromoLightbox(${currentPromoIdx})" title="클릭하여 크게 보기">
      <img src="${escapeHtml(item.src)}" alt="${escapeHtml(displayTitle)}" onerror="this.onerror=null; this.parentElement.innerHTML='<div class=\\\'promo-placeholder\\\'><div style=\\\'font-size:24px;\\\'>📢</div><div class=\\\'promo-placeholder-title\\\'>${escapeHtml(displayTitle)}</div><div class=\\\'promo-placeholder-desc\\\'>위라클 주요소식 (${currentPromoIdx + 1}/${PROMO_IMAGES.length})</div><div style=\\\'font-size:11px; color:#0284c7; font-weight:600;\\\'>광고&amp;제휴 문의: 010-4606-5189</div></div>';">
      <div class="promo-zoom-hint"><i class="fa-solid fa-magnifying-glass-plus"></i> 크게 보기</div>
      ${dotsHtml}
    </div>
  `;
}

function goPromoSlide(idx) {
  if (!PROMO_IMAGES || PROMO_IMAGES.length === 0) return;
  currentPromoIdx = ((idx % PROMO_IMAGES.length) + PROMO_IMAGES.length) % PROMO_IMAGES.length;
  renderPromoSlide();
  restartPromoAutoSlide();
}

function prevPromoSlide() {
  if (!PROMO_IMAGES || PROMO_IMAGES.length === 0) return;
  currentPromoIdx = (currentPromoIdx - 1 + PROMO_IMAGES.length) % PROMO_IMAGES.length;
  renderPromoSlide();
  restartPromoAutoSlide();
}

function nextPromoSlide() {
  if (!PROMO_IMAGES || PROMO_IMAGES.length === 0) return;
  currentPromoIdx = (currentPromoIdx + 1) % PROMO_IMAGES.length;
  renderPromoSlide();
  restartPromoAutoSlide();
}

function syncPromoLightboxView() {
  if (!PROMO_IMAGES || PROMO_IMAGES.length === 0) return;
  const item = PROMO_IMAGES[currentPromoIdx] || PROMO_IMAGES[0];
  const imgEl = document.getElementById('promoLightboxImg');
  const titleEl = document.getElementById('promoLightboxTitleText');
  const counterEl = document.getElementById('promoLightboxCounter');
  const prevBtn = document.getElementById('promoLbPrevBtn');
  const nextBtn = document.getElementById('promoLbNextBtn');
  const linkBtn = document.getElementById('promoLightboxLinkBtn');

  if (imgEl) {
    imgEl.src = item.src;
    imgEl.alt = item.title || `위라클 주요소식 ${currentPromoIdx + 1}`;
  }
  if (titleEl) {
    titleEl.textContent = item.title || `주요소식 #${currentPromoIdx + 1}`;
  }
  if (counterEl) {
    counterEl.textContent = `${currentPromoIdx + 1} / ${PROMO_IMAGES.length}`;
  }
  const showNav = PROMO_IMAGES.length > 1;
  if (prevBtn) prevBtn.style.display = showNav ? 'flex' : 'none';
  if (nextBtn) nextBtn.style.display = showNav ? 'flex' : 'none';
  if (linkBtn) {
    const safeUrl = sanitizePromoLink(item.link);
    if (safeUrl) {
      linkBtn.href = safeUrl;
      linkBtn.style.display = 'inline-flex';
    } else {
      linkBtn.href = '#';
      linkBtn.style.display = 'none';
    }
  }
}

function openPromoLightbox(idx) {
  if (!PROMO_IMAGES || PROMO_IMAGES.length === 0) return;
  if (typeof idx === 'number' && idx >= 0 && idx < PROMO_IMAGES.length) {
    currentPromoIdx = idx;
  }
  promoLightboxOpen = true;
  syncPromoLightboxView();
  const modal = document.getElementById('promoLightboxModal');
  if (modal) modal.classList.add('open');
}

function closePromoLightbox() {
  promoLightboxOpen = false;
  const modal = document.getElementById('promoLightboxModal');
  if (modal) modal.classList.remove('open');
  restartPromoAutoSlide();
}

function stepPromoLightbox(delta) {
  if (!PROMO_IMAGES || PROMO_IMAGES.length <= 1) return;
  currentPromoIdx = (currentPromoIdx + delta + PROMO_IMAGES.length) % PROMO_IMAGES.length;
  renderPromoSlide();
  syncPromoLightboxView();
}

document.addEventListener('keydown', (ev) => {
  if (!promoLightboxOpen) return;
  if (ev.key === 'Escape') {
    closePromoLightbox();
  } else if (ev.key === 'ArrowLeft') {
    stepPromoLightbox(-1);
  } else if (ev.key === 'ArrowRight') {
    stepPromoLightbox(1);
  }
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopPromoAutoSlide();
  else restartPromoAutoSlide();
});

window.addEventListener('message', (ev) => {
  if (ev.data && ev.data.type === 'WERACLE_PROMO_UPDATED' && ev.data.config) {
    applyPromoConfig(ev.data.config, true);
  }
});

window.addEventListener('storage', (ev) => {
  if (ev.key === PROMO_STORAGE_KEY && ev.newValue) {
    try {
      const parsed = JSON.parse(ev.newValue);
      applyPromoConfig(parsed, false);
    } catch (_) {}
  }
});

// -------------------------------------------------------------
// 영업 인사이트 영상 슬라이더 제어 (Item 6-4, 9)
// -------------------------------------------------------------
function getYouTubeEmbedUrl(url) {
  if (!url) return '';
  let videoId = '';
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  if (match && match[2].length === 11) {
    videoId = match[2];
  } else if (url.length === 11) {
    videoId = url;
  }
  return videoId ? `https://www.youtube.com/embed/${videoId}?rel=0` : url;
}

function renderVideoSlide() {
  const area = document.getElementById('videoSliderArea');
  const counter = document.getElementById('videoSlideCounter');
  if (!area) return;

  if (!SALES_INSIGHT_VIDEOS || SALES_INSIGHT_VIDEOS.length === 0) {
    if (counter) counter.innerText = '0 / 0';
    area.innerHTML = '<div style="padding:40px 20px; text-align:center; color:var(--text-muted); background:#f8fafc; border-radius:8px;">준비 중인 영상입니다.</div>';
    return;
  }
  if (currentVideoIdx >= SALES_INSIGHT_VIDEOS.length) {
    currentVideoIdx = 0;
  }
  const item = SALES_INSIGHT_VIDEOS[currentVideoIdx] || SALES_INSIGHT_VIDEOS[0];
  if (counter) counter.innerText = `${currentVideoIdx + 1} / ${SALES_INSIGHT_VIDEOS.length}`;

  const embedUrl = getYouTubeEmbedUrl(item.url);

  area.innerHTML = `
    <div class="video-frame-container">
      <iframe src="${embedUrl}" title="${escapeHtml(item.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
    </div>
    <div class="video-info-box">
      <div class="video-info-title">${escapeHtml(item.title)}</div>
      <div class="video-info-sub">${escapeHtml(item.subtitle || item.desc || '')}</div>
    </div>
  `;
}

function prevVideoSlide() {
  currentVideoIdx = (currentVideoIdx - 1 + SALES_INSIGHT_VIDEOS.length) % SALES_INSIGHT_VIDEOS.length;
  renderVideoSlide();
}

function nextVideoSlide() {
  currentVideoIdx = (currentVideoIdx + 1) % SALES_INSIGHT_VIDEOS.length;
  renderVideoSlide();
}

// 전역 window 바인딩 (onclick 완벽 작동 보장)
window.copyMyCardLink = copyMyCardLink;
window.openConnectedSheet = openConnectedSheet;
window.openClaimPage = openClaimPage;
window.openAnalysisPage = openAnalysisPage;
window.openInsurerContacts = openInsurerContacts;
window.prevPromoSlide = prevPromoSlide;
window.nextPromoSlide = nextPromoSlide;
window.goPromoSlide = goPromoSlide;
window.pausePromoAutoSlide = pausePromoAutoSlide;
window.resumePromoAutoSlide = resumePromoAutoSlide;
window.openPromoLightbox = openPromoLightbox;
window.closePromoLightbox = closePromoLightbox;
window.stepPromoLightbox = stepPromoLightbox;
window.loadPromoBannersFromCloud = loadPromoBannersFromCloud;
window.prevVideoSlide = prevVideoSlide;
window.nextVideoSlide = nextVideoSlide;
window.renderPromoSlide = renderPromoSlide;
window.renderVideoSlide = renderVideoSlide;

function getStartOfWeek(date) {
  const d = new Date(date);
  const day = d.getDay(); // 0: 일요일, 1: 월요일 ...
  const diff = d.getDate() - day; // 일요일을 주의 첫날로 맞춤
  return new Date(d.getFullYear(), d.getMonth(), diff);
}

function navigateWeek(offset) {
  // V5 미니달력 및 큰 달력 모두 안전하게 1달 단위 이동 (31일 오버플로 방지)
  currentCalDate = new Date(currentCalDate.getFullYear(), currentCalDate.getMonth() + offset, 1);
  const today = new Date();
  if (currentCalDate.getFullYear() === today.getFullYear() && currentCalDate.getMonth() === today.getMonth()) {
    window.selectedCalDate = formatYMD(today);
  } else {
    window.selectedCalDate = formatYMD(currentCalDate);
  }
  renderV3Calendar();
  fetchGoogleCalendarEvents();
}

function navigateToday() {
  currentCalDate = new Date();
  window.selectedCalDate = formatYMD(currentCalDate);
  renderV3Calendar();
  fetchGoogleCalendarEvents();
}

function getFilterKoreanName(type) {
  if (type === 'google') return '내 일정';
  if (type === 'weracle') return '위라클 일정';
  if (type === 'bday') return '🎂 생일';
  if (type === 'sang') return '📈 상령일';
  if (type === 'expiry') return '📑 만기·갱신';
  if (type === 'pay') return '💳 결제일';
  return '전체 일정';
}

function setCalendarFilter(filterType) {
  activeFilter = filterType;
  document.querySelectorAll('.cal-filter-chip, .cal-filter-tab, .wh-fbtn').forEach(chip => {
    if (chip.getAttribute('data-filter') === filterType) {
      chip.classList.add('active');
    } else {
      chip.classList.remove('active');
    }
  });
  renderV3Calendar();
}

// ==========================================
// 3. CRM 고객 데이터 분석 엔진 (생일, 상령일, 갱신, 결제일)
// ==========================================
function parseClientBirthday(client) {
  const jumin = (client['주민번호'] || client['주민등록번호'] || '').toString().trim();
  if (jumin.length >= 6) {
    const raw = jumin.replace(/[^0-9]/g, '');
    if (raw.length >= 6) {
      const mm = parseInt(raw.substring(2, 4), 10);
      const dd = parseInt(raw.substring(4, 6), 10);
      if (mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31) {
        return { month: mm, day: dd };
      }
    }
  }
  const birthStr = (client['생년월일'] || client['생일'] || '').toString().trim();
  if (birthStr) {
    const parts = birthStr.split(/[-./]/);
    if (parts.length >= 3) {
      const mm = parseInt(parts[1], 10);
      const dd = parseInt(parts[2], 10);
      if (mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31) {
        return { month: mm, day: dd };
      }
    }
    const rawNum = birthStr.replace(/[^0-9]/g, '');
    if (rawNum.length === 8) {
      const mm = parseInt(rawNum.substring(4, 6), 10);
      const dd = parseInt(rawNum.substring(6, 8), 10);
      if (mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31) return { month: mm, day: dd };
    } else if (rawNum.length === 6) {
      const mm = parseInt(rawNum.substring(2, 4), 10);
      const dd = parseInt(rawNum.substring(4, 6), 10);
      if (mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31) return { month: mm, day: dd };
    }
  }
  return null;
}

function analyzeCrmData() {
  if (!crmData || crmData.length === 0) return;
  crmEventsList = [];
  const crmEventSeenKeys = new Set();

  const thisYear = currentCalDate.getFullYear();

  crmData.forEach(client => {
    const name = client['고객명'] || client['성명'] || client['대표자명'] || client['상호명'] || '고객';
    const phone = client['연락처'] || client['폰번호'] || client['휴대폰'] || '';
    const mainProd = client['상품명'] || client['보험사'] || '보험계약';

    // 1) 생일 (Birthday)
    const bday = parseClientBirthday(client);
    if (bday) {
      [-1, 0, 1].forEach(yearOffset => {
        const y = thisYear + yearOffset;
        const mm = String(bday.month).padStart(2, '0');
        const dd = String(bday.day).padStart(2, '0');
        const dateStr = `${y}-${mm}-${dd}`;
        const key = `bday_${dateStr}_${name}_${phone}`;
        if (!crmEventSeenKeys.has(key)) {
          crmEventSeenKeys.add(key);
          crmEventsList.push({
            type: 'bday',
            name: name,
            phone: phone,
            prod: mainProd,
            fullDate: dateStr,
            title: `🎂 [생일] ${name}`,
            note: `${name} 고객님의 생일입니다. 따뜻한 축하 인사와 안부 전화를 건네보세요!`
          });
        }
      });

      // 2) 상령일 (Insurance Age Increase Date: 생년월일 + 6개월)
      let sangMonth = bday.month + 6;
      let sangYearOffset = 0;
      if (sangMonth > 12) {
        sangMonth -= 12;
        sangYearOffset = 1;
      }
      [-1, 0, 1].forEach(yearOffset => {
        const y = thisYear + yearOffset + sangYearOffset;
        const lastDay = new Date(y, sangMonth, 0).getDate();
        const safeDay = Math.min(bday.day, lastDay);
        const mm = String(sangMonth).padStart(2, '0');
        const dd = String(safeDay).padStart(2, '0');
        const dateStr = `${y}-${mm}-${dd}`;
        const key = `sang_${dateStr}_${name}_${phone}`;
        if (!crmEventSeenKeys.has(key)) {
          crmEventSeenKeys.add(key);
          crmEventsList.push({
            type: 'sang',
            name: name,
            phone: phone,
            prod: mainProd,
            fullDate: dateStr,
            title: `📈 [상령일] ${name}`,
            note: `상령일 도래: 보험나이가 1세 증가하기 직전입니다. 보험료 인상 전 맞춤 보장 리모델링을 제안하세요!`
          });
        }
      });
    } else if (client['상령일'] || client['상령일자'] || client['상령월']) {
      // 생년월일이 없으나 시트/CRM에 '상령일' 컬럼이 직접 등록되어 있는 경우
      const rawSang = (client['상령일'] || client['상령일자'] || client['상령월']).toString().trim();
      const sangNums = rawSang.replace(/[^0-9]/g, '');
      let sM = 0, sD = 0;
      if (sangNums.length >= 8) {
        sM = parseInt(sangNums.substring(4, 6), 10);
        sD = parseInt(sangNums.substring(6, 8), 10);
      } else if (sangNums.length === 4) {
        sM = parseInt(sangNums.substring(0, 2), 10);
        sD = parseInt(sangNums.substring(2, 4), 10);
      } else if (rawSang.includes('-') || rawSang.includes('.') || rawSang.includes('/')) {
        const parts = rawSang.split(/[-./]/);
        if (parts.length >= 2) {
          sM = parseInt(parts[0], 10);
          sD = parseInt(parts[1], 10);
        }
      }
      if (sM >= 1 && sM <= 12 && sD >= 1 && sD <= 31) {
        [-1, 0, 1].forEach(yearOffset => {
          const y = thisYear + yearOffset;
          const lastDay = new Date(y, sM, 0).getDate();
          const safeDay = Math.min(sD, lastDay);
          const mm = String(sM).padStart(2, '0');
          const dd = String(safeDay).padStart(2, '0');
          const dateStr = `${y}-${mm}-${dd}`;
          const key = `sang_${dateStr}_${name}_${phone}`;
          if (!crmEventSeenKeys.has(key)) {
            crmEventSeenKeys.add(key);
            crmEventsList.push({
              type: 'sang',
              name: name,
              phone: phone,
              prod: mainProd,
              fullDate: dateStr,
              title: `📈 [상령일] ${name}`,
              note: `상령일 도래: 보험나이가 1세 증가하기 직전입니다. 보험료 인상 전 맞춤 보장 리모델링을 제안하세요!`
            });
          }
        });
      }
    }

    // 3) 계약 만기 및 갱신일, 결제일 파싱 (단일 소스 수집 + 중복 방지)
    // 보험가입리스트가 존재하면 최우선 단일 소스로 사용하고, 없으면 가입내역 JSON 파싱
    let insList = [];
    if (Array.isArray(client['보험가입리스트']) && client['보험가입리스트'].length > 0) {
      insList = client['보험가입리스트'];
    } else {
      const rawIns = client['가입내역'] || client['보험가입내역'] || client['insurance'];
      if (rawIns) {
        if (Array.isArray(rawIns)) {
          insList = rawIns;
        } else if (typeof rawIns === 'string' && (rawIns.trim().startsWith('[') || rawIns.trim().startsWith('{'))) {
          try {
            const parsed = JSON.parse(rawIns);
            if (Array.isArray(parsed)) insList = parsed;
            else if (typeof parsed === 'object') insList = [parsed];
          } catch(e) {}
        }
      }
    }

    if (insList.length > 0) {
      insList.forEach(ins => {
        const prodName = ins['상품명'] || ins['보험사명'] || ins['보험종류'] || mainProd;
        extractContractEvents(ins, name, phone, prodName, thisYear, crmEventSeenKeys);
      });
    } else {
      // 별도 보험 리스트가 없는 단일 계약일 때만 고객 루트 필드에서 1회 추출
      extractContractEvents(client, name, phone, mainProd, thisYear, crmEventSeenKeys);
    }
  });

  renderV3Calendar();
}

function extractContractEvents(item, name, phone, prod, thisYear, crmEventSeenKeys) {
  if (!item) return;

  // 계약자가 명시되어 있고 고객명과 다른 경우(피보험자 보장내역 미러링 뷰 등)
  const contractor = (item['계약자'] || item['계약자명'] || '').toString().trim();
  const isDifferentContractor = contractor && contractor !== name;

  // 만기일 / 갱신일 (피보험자와 계약자 모두에게 만기 도래 알림 유효)
  const rDateStr = (item['갱신일'] || item['만기일'] || item['자동차_만기일'] || '').toString().trim();
  if (rDateStr) {
    let rawNums = rDateStr.replace(/[^0-9]/g, '');
    let cleanDate = '';
    if (rawNums.length >= 8) {
      cleanDate = `${rawNums.substring(0, 4)}-${rawNums.substring(4, 6)}-${rawNums.substring(6, 8)}`;
    } else if (rawNums.length === 4) {
      cleanDate = `${rawNums.substring(0, 2)}-${rawNums.substring(2, 4)}`;
    } else {
      cleanDate = rDateStr.split('T')[0].replace(/\s+/g, '').replace(/[\.\/]/g, '-');
    }

    if (cleanDate.match(/^\d{4}-\d{2}-\d{2}$/)) {
      const key = `expiry_${cleanDate}_${name}_${prod}`;
      if (!crmEventSeenKeys || !crmEventSeenKeys.has(key)) {
        if (crmEventSeenKeys) crmEventSeenKeys.add(key);
        crmEventsList.push({
          type: 'expiry',
          name: name,
          phone: phone,
          prod: prod,
          fullDate: cleanDate,
          title: `📑 [만기·갱신] ${name}`,
          note: `${name} 고객님의 계약(${prod}) 만기/갱신일입니다. 사전 연장 및 만기 환급금 상담을 진행하세요.`
        });
      }
    } else if (cleanDate.match(/^\d{2}-\d{2}$/)) {
      [-1, 0, 1].forEach(yearOffset => {
        const fullDate = `${thisYear + yearOffset}-${cleanDate}`;
        const key = `expiry_${fullDate}_${name}_${prod}`;
        if (!crmEventSeenKeys || !crmEventSeenKeys.has(key)) {
          if (crmEventSeenKeys) crmEventSeenKeys.add(key);
          crmEventsList.push({
            type: 'expiry',
            name: name,
            phone: phone,
            prod: prod,
            fullDate: fullDate,
            title: `📑 [만기·갱신] ${name}`,
            note: `${name} 고객님의 계약(${prod}) 만기/갱신일입니다. 사전 연장 및 만기 환급금 상담을 진행하세요.`
          });
        }
      });
    }
  }

  // 보험료 결제일 (Payment Day - 계약자 본인 기준 생성, 피보험자에게는 결제 알림 중복 생성 안 함)
  if (isDifferentContractor) {
    return;
  }

  const payDayRaw = item['결제일'] || item['납입일'] || '';
  const payDay = parseInt(payDayRaw.toString().replace(/[^0-9]/g, ''), 10);
  if (payDay && payDay >= 1 && payDay <= 31) {
    for (let mOffset = -2; mOffset <= 2; mOffset++) {
      let targetD = new Date(thisYear, currentCalDate.getMonth() + mOffset, 1);
      const y = targetD.getFullYear();
      const m = targetD.getMonth() + 1;
      const lastDayOfMonth = new Date(y, m, 0).getDate();
      const actualDay = Math.min(payDay, lastDayOfMonth);
      const fullDateStr = `${y}-${String(m).padStart(2, '0')}-${String(actualDay).padStart(2, '0')}`;
      
      const key = `pay_${fullDateStr}_${name}_${prod}_${payDay}`;
      if (!crmEventSeenKeys || !crmEventSeenKeys.has(key)) {
        if (crmEventSeenKeys) crmEventSeenKeys.add(key);
        crmEventsList.push({
          type: 'pay',
          name: name,
          phone: phone,
          prod: prod,
          fullDate: fullDateStr,
          title: `💳 [결제] ${name}`,
          note: `${name} 고객님의 정기 보험료 결제일(${payDay}일)입니다. 통장 잔고 및 정상 출금 여부를 체크하세요.`
        });
      }
    }
  }
}

// ==========================================
// 4. 통합 스마트 캘린더 렌더링 (세로형 기본 / 가로형 지원)
// ==========================================
function renderV3Calendar() {
  const grid = document.getElementById("dashboardCalendarGrid");
  const headerRow = document.getElementById("calHeaderRow");
  const periodText = document.getElementById("cal-period-text");
  if (!grid) return;

  grid.innerHTML = "";

  const dayNames = ["일", "월", "화", "수", "목", "금", "토"];
  const todayStr = formatYMD(new Date());

  // [2026-12-10] V5 미니달력 + 선택날짜 일정 + 만남 일정은 항상 즉시 렌더링
  if (typeof renderV5MiniCalendar === 'function') {
    renderV5MiniCalendar();
  }
  if (typeof renderMeetingList === 'function') {
    renderMeetingList();
  }

  // 큰 달력 모달(#bigCalendarModal) 내부는 항상 가로 월간 전체 뷰로 렌더링
  calViewMode = 'horizontal';
  const bigCalModalEl = originalGetElementById('bigCalendarModal');
  if (bigCalModalEl && bigCalModalEl.style.display !== 'flex') {
    if (typeof sendResize === 'function' && window.innerWidth <= 900) {
      sendResize();
    }
    return;
  }

  // ----------------------------------------------------
  // [A] 세로 타임라인 뷰 (Vertical Agenda - 주간 7일)
  // ----------------------------------------------------
  if (calViewMode === 'vertical') {
    if (headerRow) {
      headerRow.style.setProperty('display', 'none', 'important');
      headerRow.innerHTML = '';
    }
    grid.className = 'cal-vertical-timeline';

    const startOfWeek = getStartOfWeek(currentCalDate);
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);

    // 헤더 기간 텍스트
    const sm = startOfWeek.getMonth() + 1;
    const em = endOfWeek.getMonth() + 1;
    if (periodText) {
      if (sm === em) {
        periodText.innerText = `${startOfWeek.getFullYear()}. ${String(sm).padStart(2, "0")} (${startOfWeek.getDate()}일 ~ ${endOfWeek.getDate()}일)`;
      } else {
        periodText.innerText = `${startOfWeek.getFullYear()}. ${String(sm).padStart(2, "0")}.${startOfWeek.getDate()} ~ ${String(em).padStart(2, "0")}.${endOfWeek.getDate()}`;
      }
    }

    const weekDates = [];
    for (let i = 0; i < 7; i++) {
      let d = new Date(startOfWeek);
      d.setDate(d.getDate() + i);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      weekDates.push(`${y}-${m}-${day}`);
    }

    // 주간 필터 카운트
    updateFilterCounts(weekDates);

    // 필터 활성화 시 해당 주간 전체에 일정이 없을 때 상단 안내 배너
    if (activeFilter !== 'all') {
      let totalFilteredWeek = 0;
      if (activeFilter === 'google') {
        totalFilteredWeek = agentEvents.filter(e => weekDates.includes(e.fullDate)).length;
      } else {
        totalFilteredWeek = crmEventsList.filter(e => e.type === activeFilter && weekDates.includes(e.fullDate)).length;
      }
      if (totalFilteredWeek === 0) {
        const banner = document.createElement("div");
        banner.className = "cal-filter-summary-banner";
        banner.innerHTML = `
          <div style="display:flex; align-items:center; gap:8px;">
            <i class="fa-solid fa-circle-info" style="color:#0284c7; font-size:15px;"></i>
            <span>이번 주에는 <b>${getFilterKoreanName(activeFilter)}</b> 일정이 없습니다.</span>
          </div>
          <button type="button" onclick="setCalendarFilter('all')" style="background:#ffffff; border:1px solid #cbd5e1; color:#0f172a; font-weight:700; font-size:12px; padding:4px 10px; border-radius:6px; cursor:pointer;">전체 일정 보기</button>
        `;
        grid.appendChild(banner);
      }
    }

    for (let i = 0; i < 7; i++) {
      const fullDateStr = weekDates[i];
      const dDate = new Date(startOfWeek);
      dDate.setDate(dDate.getDate() + i);
      const dd = dDate.getDate();
      const mm = dDate.getMonth() + 1;
      const dayIdx = dDate.getDay();
      const isToday = (fullDateStr === todayStr);

      const dayGoogleEvents = agentEvents.filter(e => e.fullDate === fullDateStr);
      const dayCrmEvents = crmEventsList.filter(e => e.fullDate === fullDateStr);

      let dayEvents = [];

      if (activeFilter === 'all') {
        dayEvents.push(...dayGoogleEvents.map(e => ({
          isGoogle: true,
          id: e.id,
          badge: e.timeText || (e.isAllDay ? '종일' : (e.isShared ? '위라클' : '구글')),
          title: e.name,
          sub: e.description || '',
          raw: e,
          isShared: e.isShared
        })));
        dayEvents.push(...dayCrmEvents.map(e => ({
          isGoogle: false,
          type: e.type,
          badge: getCrmBadgeText(e.type),
          title: `${e.name} 고객님`,
          sub: e.prod ? `(${e.prod})` : '',
          raw: e
        })));
      } else if (activeFilter === 'google') {
        const personalOnly = dayGoogleEvents.filter(e => !e.isShared);
        dayEvents.push(...personalOnly.map(e => ({
          isGoogle: true,
          id: e.id,
          badge: e.timeText || (e.isAllDay ? '종일' : '구글'),
          title: e.name,
          sub: e.description || '',
          raw: e
        })));
      } else if (activeFilter === 'weracle') {
        const weracleOnly = dayGoogleEvents.filter(e => e.isShared);
        dayEvents.push(...weracleOnly.map(e => ({
          isGoogle: true,
          id: e.id,
          badge: e.timeText || (e.isAllDay ? '종일' : '위라클'),
          title: e.name,
          sub: e.description || '',
          raw: e,
          isShared: true
        })));
      } else {
        const filteredCrm = dayCrmEvents.filter(e => e.type === activeFilter);
        dayEvents.push(...filteredCrm.map(e => ({
          isGoogle: false,
          type: e.type,
          badge: getCrmBadgeText(e.type),
          title: `${e.name} 고객님`,
          sub: e.prod ? `(${e.prod})` : '',
          raw: e
        })));
      }

      let eventsHtml = "";
      if (dayEvents.length > 0) {
        eventsHtml = dayEvents.map(item => {
          if (item.isGoogle) {
            const e = item.raw;
            return `
              <div class="cal-v-event-item google" onclick="openGoogleEventDetail('${e.id}')">
                <div class="cal-v-event-info">
                  <span class="cal-v-event-badge google"><i class="fa-regular fa-clock"></i> ${escapeHtml(item.badge)}</span>
                  <span class="cal-v-event-title">${escapeHtml(item.title)}</span>
                  ${item.sub ? `<span class="cal-v-event-sub">${escapeHtml(item.sub)}</span>` : ''}
                </div>
                <div class="cal-v-event-actions">
                  <button type="button" class="cal-v-action-btn" onclick="event.stopPropagation(); openGoogleEventDetail('${e.id}')">
                    <i class="fa-solid fa-pen-to-square"></i> 상세/삭제
                  </button>
                </div>
              </div>`;
          } else {
            const e = item.raw;
            return `
              <div class="cal-v-event-item ${e.type}" onclick="openCrmEventDetail('${e.type}', '${escapeJs(e.name)}', '${escapeJs(e.phone)}', '${escapeJs(e.prod)}', '${escapeJs(e.note)}', '${fullDateStr}')">
                <div class="cal-v-event-info">
                  <span class="cal-v-event-badge ${e.type}">${escapeHtml(item.badge)}</span>
                  <span class="cal-v-event-title">${escapeHtml(item.title)}</span>
                  ${item.sub ? `<span class="cal-v-event-sub">${escapeHtml(item.sub)}</span>` : ''}
                </div>
                <div class="cal-v-event-actions">
                  ${e.phone ? `
                    <a href="tel:${e.phone}" class="cal-v-action-btn" onclick="event.stopPropagation()" title="전화걸기">
                      <i class="fa-solid fa-phone" style="color:#10b981;"></i> 통화
                    </a>
                    <a href="sms:${e.phone}" class="cal-v-action-btn" onclick="event.stopPropagation()" title="문자보내기">
                      <i class="fa-solid fa-comment-sms" style="color:#0ea5e9;"></i> 문자
                    </a>
                  ` : ''}
                  <button type="button" class="cal-v-action-btn" onclick="event.stopPropagation(); openCrmEventDetail('${e.type}', '${escapeJs(e.name)}', '${escapeJs(e.phone)}', '${escapeJs(e.prod)}', '${escapeJs(e.note)}', '${fullDateStr}')">
                    가이드
                  </button>
                </div>
              </div>`;
          }
        }).join('');
      } else {
        const emptyMsg = (activeFilter === 'all') 
          ? '등록된 일정이 없습니다.' 
          : `선택하신 '${getFilterKoreanName(activeFilter)}' 일정이 없습니다.`;
        eventsHtml = `
          <div class="cal-v-empty-day">
            <span>${emptyMsg}</span>
            <button type="button" class="cal-v-quick-add-btn" onclick="openScheduleModalForDate('${fullDateStr}')">
              <i class="fa-solid fa-plus"></i> 이 날에 일정 추가
            </button>
          </div>`;
      }

      const dayCard = document.createElement("div");
      let cardClass = `cal-timeline-day-card${isToday ? ' is-today' : ''}`;
      if (activeFilter !== 'all') {
        if (dayEvents.length > 0) {
          cardClass += ' has-filtered-events';
        } else {
          cardClass += ' has-no-filtered-events';
        }
      }
      dayCard.className = cardClass;
      dayCard.innerHTML = `
        <div class="cal-day-left-badge">
          <div class="cal-day-date-number">${dd}</div>
          <div class="cal-day-weekday-text">${mm}.${dd} (${dayNames[dayIdx]})</div>
          ${isToday ? '<span class="cal-today-pill">오늘</span>' : ''}
        </div>
        <div class="cal-day-right-content">${eventsHtml}</div>
      `;
      grid.appendChild(dayCard);
    }
  } 
  // ----------------------------------------------------
  // [B] 가로형 달력 뷰 (월 일정 전체가 보이는 월간 7열 그리드 달력 - Item 5)
  // ----------------------------------------------------
  else {
    if (headerRow) {
      headerRow.style.setProperty('display', 'grid', 'important');
      headerRow.style.setProperty('grid-template-columns', 'repeat(7, minmax(0, 1fr))', 'important');
      headerRow.style.setProperty('gap', '6px', 'important');
      headerRow.style.setProperty('width', '100%', 'important');
      headerRow.style.setProperty('padding', '6px 16px 6px 16px', 'important');
      headerRow.style.setProperty('margin', '0', 'important');
      headerRow.style.setProperty('box-sizing', 'border-box', 'important');
      const colDays = ["일", "월", "화", "수", "목", "금", "토"];
      headerRow.innerHTML = colDays.map((name, i) => {
        const color = i === 0 ? "var(--danger)" : (i === 6 ? "var(--primary)" : "var(--text-muted)");
        return `<div style="color:${color}; font-weight:800; font-size:12.5px; text-align:center; padding:8px 0; background:#f8fafc; border-radius:6px; border:1px solid #cbd5e1; box-sizing:border-box;">${name}</div>`;
      }).join('');
    }
    grid.className = 'cal-grid-monthly';

    const curYear = currentCalDate.getFullYear();
    const curMonth = currentCalDate.getMonth(); // 0-based

    const bigCalPeriodEl = originalGetElementById("bigCalPeriodText");
    if (bigCalPeriodEl) {
      bigCalPeriodEl.innerText = `${curYear}년 ${curMonth + 1}월`;
    }

    // 당월의 1일 및 마지막 일자
    const firstDayObj = new Date(curYear, curMonth, 1);
    const lastDayObj = new Date(curYear, curMonth + 1, 0);
    const firstDayOfWeek = firstDayObj.getDay(); // 0(일) ~ 6(토)
    const daysInMonth = lastDayObj.getDate();

    // 월간 달력 전체 일자 생성 (이전 달 꼬리 + 당월 + 다음 달 머리 = 7의 배수)
    const monthCalendarDates = [];

    // 이전 달 꼬리
    const prevMonthLastDay = new Date(curYear, curMonth, 0).getDate();
    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      const dNum = prevMonthLastDay - i;
      const prevD = new Date(curYear, curMonth - 1, dNum);
      monthCalendarDates.push({
        dateObj: prevD,
        dateNum: dNum,
        fullDateStr: formatYMD(prevD),
        isCurrentMonth: false
      });
    }

    // 당월 일자
    for (let d = 1; d <= daysInMonth; d++) {
      const thisD = new Date(curYear, curMonth, d);
      monthCalendarDates.push({
        dateObj: thisD,
        dateNum: d,
        fullDateStr: formatYMD(thisD),
        isCurrentMonth: true
      });
    }

    // 다음 달 머리
    const remainingCells = (7 - (monthCalendarDates.length % 7)) % 7;
    for (let d = 1; d <= remainingCells; d++) {
      const nextD = new Date(curYear, curMonth + 1, d);
      monthCalendarDates.push({
        dateObj: nextD,
        dateNum: d,
        fullDateStr: formatYMD(nextD),
        isCurrentMonth: false
      });
    }

    // 월간 전체 일자에 대한 필터 카운트 업데이트
    const allFullDates = monthCalendarDates.map(c => c.fullDateStr);
    updateFilterCounts(allFullDates);

    // 각 셀 렌더링
    monthCalendarDates.forEach(cellData => {
      const { fullDateStr, dateNum, isCurrentMonth } = cellData;
      const isToday = (fullDateStr === todayStr);

      const dayGoogleEvents = agentEvents.filter(e => e.fullDate === fullDateStr && (e.isShared || !isMeetingEventObj(e)));
      const dayCrmEvents = crmEventsList.filter(e => e.fullDate === fullDateStr);

      let displayEvents = [];
      if (activeFilter === 'all') {
        displayEvents.push(...dayGoogleEvents.map(e => ({
          isGoogle: true,
          id: e.id,
          title: (e.timeText ? `[${e.timeText}] ` : '') + e.name,
          raw: e,
          isShared: e.isShared
        })));
        displayEvents.push(...dayCrmEvents.map(e => ({ isGoogle: false, type: e.type, title: e.title, raw: e })));
      } else if (activeFilter === 'google') {
        const personalOnly = dayGoogleEvents.filter(e => !e.isShared);
        displayEvents.push(...personalOnly.map(e => ({
          isGoogle: true,
          id: e.id,
          title: (e.timeText ? `[${e.timeText}] ` : '') + e.name,
          raw: e,
          isShared: false
        })));
      } else if (activeFilter === 'weracle') {
        const weracleOnly = dayGoogleEvents.filter(e => e.isShared);
        displayEvents.push(...weracleOnly.map(e => ({
          isGoogle: true,
          id: e.id,
          title: (e.timeText ? `[${e.timeText}] ` : '') + e.name,
          raw: e,
          isShared: true
        })));
      } else {
        const filteredCrm = dayCrmEvents.filter(e => e.type === activeFilter);
        displayEvents.push(...filteredCrm.map(e => ({ isGoogle: false, type: e.type, title: e.title, raw: e })));
      }

      let eventsHtml = "";
      const maxShow = 3;
      if (displayEvents.length > 0) {
        eventsHtml = displayEvents.slice(0, maxShow).map(item => {
          if (item.isGoogle) {
            const e = item.raw;
            return `${item.isShared ? `
            <div class="cal-event-chip cal-event-weracle" onclick="event.stopPropagation(); openGoogleEventDetail('${escapeJs(e.id)}')" title="위라클 공식 일정">
              <i class="fa-solid fa-building" style="font-size:9px; color:#6366f1;"></i>
              <span>${escapeHtml(item.title)}</span>
            </div>` : `
            <div class="cal-event-chip cal-event-google" onclick="event.stopPropagation(); openGoogleEventDetail('${escapeJs(e.id)}')" title="개인 일정">
              <i class="fa-solid fa-clock" style="font-size:9px;"></i>
              <span>${escapeHtml(item.title)}</span>
            </div>`}`;
          } else {
            const e = item.raw;
            return `<div class="cal-event-chip cal-event-${e.type}" onclick="event.stopPropagation(); openCrmEventDetail('${e.type}', '${escapeJs(e.name)}', '${escapeJs(e.phone)}', '${escapeJs(e.prod)}', '${escapeJs(e.note)}', '${fullDateStr}')" title="클릭하여 세일즈 가이드 확인">
              <span>${escapeHtml(item.title)}</span>
            </div>`;
          }
        }).join('');

        if (displayEvents.length > maxShow) {
          eventsHtml += `<div class="cal-event-more" onclick="event.stopPropagation(); openDayDetailModal('${fullDateStr}', 'filtered')" title="상세 일정 보기">+ ${displayEvents.length - maxShow}개 더보기</div>`;
        }
      }

      const cell = document.createElement("div");
      let cellClass = `cal-cell-monthly${isToday ? ' is-today' : ''}${!isCurrentMonth ? ' other-month' : ''}`;
      if (activeFilter !== 'all') {
        if (displayEvents.length > 0) {
          cellClass += ' has-filtered-events';
        } else {
          cellClass += ' has-no-filtered-events';
        }
      }
      cell.className = cellClass;
      cell.style.cursor = 'pointer';
      cell.title = '클릭하여 이 날의 전체 일정 보기';
      cell.innerHTML = `
        <div class="cal-cell-monthly-head">
          <div style="display:flex; align-items:center; gap:4px;">
            <span class="cal-monthly-num">${dateNum}</span>
            ${isToday ? '<span class="cal-today-pill" style="font-size:9px; padding:1px 4px;">오늘</span>' : ''}
          </div>
          <button type="button" class="cal-cell-detail-btn" onclick="event.stopPropagation(); openDayDetailModal('${fullDateStr}', 'all')" title="이 날의 전체 일정 보기">
            <i class="fa-solid fa-plus"></i>
          </button>
        </div>
        <div class="cal-monthly-events">${eventsHtml}</div>
      `;
      cell.onclick = () => {
        openDayDetailModal(fullDateStr, 'filtered');
      };
      grid.appendChild(cell);
    });
  }
  if (typeof sendResize === 'function' && window.innerWidth <= 900) {
    sendResize();
  }
}

function formatYMD(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function isMeetingEventObj(e) {
  if (!e) return false;
  if (e.extendedProperties && e.extendedProperties.private) {
    if (e.extendedProperties.private.weracleType === 'meeting') return true;
    if (e.extendedProperties.private.weracleType === 'general') return false;
  }
  if (e.isMeeting === true) return true;
  if (e.isMeeting === false) return false;
  const title = String(e.name || e.summary || '').trim();
  return title.includes('(미팅)');
}

function updateFilterCounts(dateList) {
  const counts = { all: 0, google: 0, weracle: 0, bday: 0, sang: 0, expiry: 0, pay: 0 };
  // 구글 개인 일정 중 (미팅)은 중앙 만남 공간 전용이므로 왼쪽 달력 카운트에서 제외
  agentEvents.forEach(e => {
    if (dateList.includes(e.fullDate)) {
      if (e.isShared) {
        counts.weracle++;
        counts.all++;
      } else if (!isMeetingEventObj(e)) {
        counts.google++;
        counts.all++;
      }
    }
  });
  crmEventsList.forEach(e => {
    if (dateList.includes(e.fullDate)) {
      if (counts[e.type] !== undefined) counts[e.type]++;
      counts.all++;
    }
  });

  const countAllEl = document.getElementById('count-all'); if (countAllEl) countAllEl.innerText = counts.all;
  const countGoogleEl = document.getElementById('count-google'); if (countGoogleEl) countGoogleEl.innerText = counts.google;
  const countWeracleEl = document.getElementById('count-weracle'); if (countWeracleEl) countWeracleEl.innerText = counts.weracle;
  const countBdayEl = document.getElementById('count-bday'); if (countBdayEl) countBdayEl.innerText = counts.bday;
  const countSangEl = document.getElementById('count-sang'); if (countSangEl) countSangEl.innerText = counts.sang;
  const countExpiryEl = document.getElementById('count-expiry'); if (countExpiryEl) countExpiryEl.innerText = counts.expiry;
  const countPayEl = document.getElementById('count-pay'); if (countPayEl) countPayEl.innerText = counts.pay;
}

function getCrmBadgeText(type) {
  if (type === 'sang') return ' 상령일';
  if (type === 'bday') return ' 생일';
  if (type === 'expiry') return ' 만기·갱신';
  if (type === 'pay') return ' 결제일';
  return '고객';
}

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function escapeJs(str) {
  if (!str) return '';
  return str.replace(/'/g, "\\'").replace(/"/g, '\\"');
}

// ==========================================
// 5. 구글 캘린더 REST API CRUD (조회 / 등록 / 삭제)
// ==========================================
function mapGoogleApiEvent(e, calId) {
  const startStr = (e.start && (e.start.dateTime || e.start.date)) || '';
  const isAllDay = !e.start || !e.start.dateTime;
  const fullDate = startStr.split('T')[0];
  let timeText = "";
  if (!isAllDay && startStr.includes('T')) {
    timeText = startStr.split('T')[1].substring(0, 5);
  }
  const isSharedCal = (calId && calId !== 'primary');
  return {
    id: e.id,
    calId: calId || 'primary',
    name: e.summary || '(제목 없음)',
    description: e.description || '',
    startStr: startStr,
    fullDate: fullDate,
    timeText: timeText,
    isAllDay: isAllDay,
    htmlLink: e.htmlLink || '',
    isAgent: true,
    isShared: isSharedCal,
    isMeeting: !isSharedCal && isMeetingEventObj(e),
    extendedProperties: e.extendedProperties || undefined,
    source: 'google'
  };
}

async function fetchSingleCalendarRange(calId, timeMin, timeMax, token) {
  const items = [];
  let pageToken = '';
  let pageCount = 0;
  while (pageCount < 3) {
    pageCount++;
    let url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calId)}/events?timeMin=${encodeURIComponent(timeMin)}&timeMax=${encodeURIComponent(timeMax)}&singleEvents=true&orderBy=startTime&maxResults=2500`;
    if (pageToken) url += `&pageToken=${encodeURIComponent(pageToken)}`;
    const res = await fetch(url, {
      headers: { "Authorization": "Bearer " + token }
    });
    if (res.status === 401) {
      return { ok: false, unauthorized: true, items: [] };
    }
    if (!res.ok) {
      return { ok: false, unauthorized: false, status: res.status, items: [] };
    }
    const data = await res.json();
    (data.items || []).forEach(e => {
      if (!e || !e.id) return;
      // [중복 방지] 알림 연동으로 구글에 전송한 [위라클] 고객 알림은 내일정/만남에서 자동 제외
      if (calId === 'primary' && typeof isDashboardCustomerEvent === 'function' && isDashboardCustomerEvent(e)) {
        return;
      }
      items.push(e);
    });
    if (!data.nextPageToken) break;
    pageToken = data.nextPageToken;
  }
  return { ok: true, unauthorized: false, items };
}

async function fetchGoogleCalendarEvents(opts) {
  const options = opts || {};
  // 토큰이 비었거나 만료 시그니처라면 최신 유효 토큰 재확인
  if (!window.gToken || isDeadGoogleToken(window.gToken)) {
    window.gToken = resolveValidDashboardGToken();
  }
  if (!window.gToken) {
    updateGoogleStatusUI();
    if (typeof renderMeetingList === 'function') renderMeetingList();
    return;
  }

  const usedToken = window.gToken;
  const curYear = currentCalDate.getFullYear();
  const curMonth = currentCalDate.getMonth();
  const today = new Date();
  const todayStr = formatYMD(today);

  // 달력 조회 범위 (이전 달 20일 ~ 다음 달 +1개월 10일)
  const calMinDate = new Date(curYear, curMonth - 1, 20);
  const calMaxDate = new Date(curYear, curMonth + 2, 10);
  // 중앙 '만남 일정' 전용 범위 (어제 ~ 향후 6개월 — 왼쪽 달력 월 이동과 독립 보장)
  const meetMinDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  const meetMaxDate = new Date(today.getFullYear(), today.getMonth() + 6, today.getDate());

  // 달력 조회 범위가 오늘 기준 2개월 이내이거나 최초/강제 동기화면 1회 요청으로 만남 6개월까지 통합 커버
  const monthDiffFromToday = Math.abs((curYear - today.getFullYear()) * 12 + (curMonth - today.getMonth()));
  const shouldRefreshMeetings = Boolean(options.refreshMeetings || options.force || upcomingMeetingEvents.length === 0 || monthDiffFromToday <= 2);

  const primaryMinDate = (shouldRefreshMeetings && monthDiffFromToday <= 2 && meetMinDate < calMinDate) ? meetMinDate : calMinDate;
  const primaryMaxDate = (shouldRefreshMeetings && monthDiffFromToday <= 2 && meetMaxDate > calMaxDate) ? meetMaxDate : calMaxDate;

  const calTimeMin = calMinDate.toISOString();
  const calTimeMax = calMaxDate.toISOString();
  const primaryTimeMin = primaryMinDate.toISOString();
  const primaryTimeMax = primaryMaxDate.toISOString();

  // 단시간(450ms) 동일 요청 중복 발사 방지 (onload + REQUEST_GOOGLE_TOKEN + checkSession 겹침 차단)
  const fetchKey = `${curYear}-${curMonth}|${shouldRefreshMeetings ? 1 : 0}|${usedToken.slice(-12)}`;
  const nowTs = Date.now();
  if (!options.force && fetchKey === _lastGcalFetchKey && (nowTs - _lastGcalFetchStartedAt) < 450) {
    return;
  }
  _lastGcalFetchKey = fetchKey;
  _lastGcalFetchStartedAt = nowTs;
  const mySeq = ++_gcalFetchSeq;

  try {
    updatePartnersTabVisibility();
    const isPartner = checkIsPartnerUser();
    const sharedCals = [];
    if (isPartner) {
      sharedCals.push('boheomdapda@gmail.com');
      try {
        const gcs = JSON.parse(localStorage.getItem('weracle_google_cal_settings') || '{}');
        if (gcs && gcs.calId && gcs.calId !== 'primary' && !sharedCals.includes(gcs.calId)) {
          sharedCals.push(gcs.calId);
        }
      } catch(e) {}
    }

    // 1) primary 조회 (+ 달력이 먼 달이면 만남 전용 6개월 창도 필요 시 병렬 1회 조회)
    const needSeparateMeetingFetch = shouldRefreshMeetings && monthDiffFromToday > 2;
    const [primaryRes, separateMeetRes, ...sharedResults] = await Promise.all([
      fetchSingleCalendarRange('primary', primaryTimeMin, primaryTimeMax, usedToken).catch(() => ({ ok: false, unauthorized: false, items: [] })),
      needSeparateMeetingFetch
        ? fetchSingleCalendarRange('primary', meetMinDate.toISOString(), meetMaxDate.toISOString(), usedToken).catch(() => ({ ok: false, unauthorized: false, items: [] }))
        : Promise.resolve(null),
      ...sharedCals.map(cId => fetchSingleCalendarRange(cId, calTimeMin, calTimeMax, usedToken).catch(() => ({ ok: false, unauthorized: false, items: [] })))
    ]);

    // 더 최신 요청이 이미 시작되었으면 늦게 도착한 응답은 폐기 (race condition 방지)
    if (mySeq !== _gcalFetchSeq) return;

    // 401 만료 감지 시 즉시 모든 만료 토큰·부모창·DB 정리 (좀비 토큰 부활 루프 차단)
    if (primaryRes.unauthorized || (separateMeetRes && separateMeetRes.unauthorized)) {
      console.warn("구글 토큰이 만료되었습니다 (401). 통합 만료 처리를 실행합니다.");
      handleGoogleTokenExpired(usedToken);
      return;
    }

    // 네트워크/일시 오류 시 기존 화면 일정·만남 유지 (빈 배열 덮어쓰기 방지!)
    if (!primaryRes.ok) {
      console.warn("구글 기본 캘린더 일시 조회 실패(기존 일정 유지):", primaryRes.status || 'network');
      updateGoogleStatusUI();
      return;
    }

    const seenEventIds = new Set();
    const nextAgentEvents = [];

    primaryRes.items.forEach(e => {
      if (seenEventIds.has(e.id)) return;
      seenEventIds.add(e.id);
      nextAgentEvents.push(mapGoogleApiEvent(e, 'primary'));
    });

    sharedCals.forEach((cId, idx) => {
      const sRes = sharedResults[idx];
      if (sRes && sRes.ok) {
        sRes.items.forEach(e => {
          if (seenEventIds.has(e.id)) return;
          seenEventIds.add(e.id);
          nextAgentEvents.push(mapGoogleApiEvent(e, cId));
        });
      }
    });

    // 방금 등록해서 백그라운드 POST 진행 중인 임시 일정(_pendingSync)은 덮어쓰지 않고 보존
    const pendingList = agentEvents.filter(e => e && e._pendingSync);
    pendingList.forEach(pEv => {
      const dup = nextAgentEvents.some(n => n.id === pEv.id || (n.name === pEv.name && n.fullDate === pEv.fullDate && n.timeText === pEv.timeText));
      if (!dup) nextAgentEvents.push(pEv);
    });
    nextAgentEvents.sort((a, b) => (a.startStr || '').localeCompare(b.startStr || ''));
    agentEvents = nextAgentEvents;

    // 중앙 '만남 일정' 전용 리스트 갱신 (오늘 이후 6개월 구간이 포함된 정상 응답일 때만 갱신)
    if (shouldRefreshMeetings) {
      const meetingSource = (needSeparateMeetingFetch && separateMeetRes && separateMeetRes.ok)
        ? separateMeetRes.items.map(e => mapGoogleApiEvent(e, 'primary'))
        : (!needSeparateMeetingFetch ? nextAgentEvents : null);

      if (meetingSource) {
        const nextMeetings = [];
        const seenMeetIds = new Set();
        meetingSource.forEach(ev => {
          if (!ev || ev.isShared || !isMeetingEventObj(ev) || !ev.fullDate) return;
          if (ev.fullDate < todayStr) return;
          if (seenMeetIds.has(ev.id)) return;
          seenMeetIds.add(ev.id);
          nextMeetings.push(ev);
        });
        // 진행 중인 임시 만남(_pendingSync) 보존
        upcomingMeetingEvents.filter(e => e && e._pendingSync && e.fullDate >= todayStr).forEach(pEv => {
          const dup = nextMeetings.some(n => n.id === pEv.id || (n.name === pEv.name && n.fullDate === pEv.fullDate && n.timeText === pEv.timeText));
          if (!dup) nextMeetings.push(pEv);
        });
        nextMeetings.sort((a, b) => (a.startStr || '').localeCompare(b.startStr || ''));
        upcomingMeetingEvents = nextMeetings;
      }
    }

    _lastGcalSuccessAt = Date.now();
    _lastGcalTokenUsed = usedToken;
    persistGcalToCache();
    updateGoogleStatusUI();
    renderV3Calendar();
  } catch (err) {
    console.error("구글 캘린더 일정 가져오기 실패(기존 일정 유지):", err);
  }
}

let currentScheduleModalMode = 'meeting'; // 'meeting' (구글 캘린더 ㅇㅇㅇ(미팅)) | 'general' (Supabase 왼쪽 캘린더)

function populateCrmClientDatalist() {
  const dl = originalGetElementById('crmClientDatalist');
  if (!dl) return;
  const names = new Set();
  (crmData || []).forEach(c => {
    const nm = String(c['고객명'] || c['성명'] || c['대표자명'] || '').trim();
    if (nm) names.add(nm);
  });
  dl.innerHTML = Array.from(names).slice(0, 300).map(n => `<option value="${escapeHtml(n)}"></option>`).join('');
}

function formatMeetingSummary(rawName) {
  const clean = String(rawName || '').trim().replace(/\(미팅\)\s*$/g, '').trim();
  return clean ? `${clean}(미팅)` : '';
}

function updateSchedulePreviewHint() {
  const hintEl = originalGetElementById('schMeetingPreviewHint');
  const titleEl = originalGetElementById('schTitle');
  if (!hintEl || !titleEl) return;
  const raw = (titleEl.value || '').trim();
  if (currentScheduleModalMode !== 'meeting') {
    hintEl.style.display = 'block';
    hintEl.innerHTML = '📅 구글 캘린더에 저장되어 <b>왼쪽 달력</b>에만 표시됩니다 (만남 일정 미노출).';
    return;
  }
  if (!raw) {
    hintEl.style.display = 'block';
    hintEl.innerHTML = '💡 구글 캘린더에 <b>ㅇㅇㅇ(미팅)</b>으로 저장되어 중앙 <b>만남 일정</b>에만 표시됩니다.';
  } else {
    hintEl.style.display = 'block';
    hintEl.innerHTML = `✨ 구글 캘린더 등록 제목: <b>${escapeHtml(formatMeetingSummary(raw))}</b> (만남 공간 전용)`;
  }
}

function setScheduleModalMode(mode) {
  currentScheduleModalMode = (mode === 'general') ? 'general' : 'meeting';
  document.querySelectorAll('.wh-sch-tab').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-schmode') === currentScheduleModalMode);
  });
  const headEl = originalGetElementById('schModalHeaderTitle');
  const titleLabel = originalGetElementById('schTitleLabel');
  const titleEl = originalGetElementById('schTitle');
  const memoLabel = originalGetElementById('schMemoLabel');
  const memoEl = originalGetElementById('schMemo');
  const saveBtn = originalGetElementById('btnSaveSchedule');

  if (currentScheduleModalMode === 'meeting') {
    if (headEl) headEl.innerHTML = '<i class="fa-solid fa-handshake" style="color:var(--primary);"></i> 만남 일정 추가 (구글 캘린더)';
    if (titleLabel) titleLabel.innerText = '만날 고객명 *';
    if (titleEl) {
      titleEl.placeholder = '예: 홍길동 (CRM 고객 검색 또는 직접 입력)';
      titleEl.setAttribute('list', 'crmClientDatalist');
    }
    if (memoLabel) memoLabel.innerText = '장소 / 상담 메모 (선택)';
    if (memoEl) memoEl.placeholder = '예: 강남 스타벅스 2층 · 보장 리모델링 상담';
    if (saveBtn) saveBtn.innerHTML = '<i class="fa-solid fa-check"></i> 구글 캘린더에 만남 저장';
    populateCrmClientDatalist();
  } else {
    if (headEl) headEl.innerHTML = '<i class="fa-regular fa-calendar-plus" style="color:var(--primary);"></i> 일반 일정 추가 (구글 캘린더)';
    if (titleLabel) titleLabel.innerText = '일정 제목 *';
    if (titleEl) {
      titleEl.placeholder = '예: 지점 조회, 교육 세미나, 개인 일정';
      titleEl.removeAttribute('list');
    }
    if (memoLabel) memoLabel.innerText = '메모 및 내용 (선택)';
    if (memoEl) memoEl.placeholder = '간단한 메모를 입력하세요 (구글 캘린더에 함께 저장)';
    if (saveBtn) saveBtn.innerHTML = '<i class="fa-solid fa-check"></i> 구글 캘린더에 일정 저장';
  }
  updateSchedulePreviewHint();
}

function openScheduleModalMode(mode, dateStr) {
  openScheduleModalForDate(dateStr || window.selectedCalDate || formatYMD(new Date()), mode || 'meeting');
}

function openScheduleModal() {
  openScheduleModalForDate(window.selectedCalDate || formatYMD(new Date()), 'general');
}

function openScheduleModalForDate(dateStr, mode) {
  const schDateEl = document.getElementById('schDate');
  const schTitleEl = document.getElementById('schTitle');
  const schMemoEl = document.getElementById('schMemo');
  const schAllDayEl = document.getElementById('schAllDay');
  const schTimeEl = document.getElementById('schTime');

  if (schTitleEl) schTitleEl.value = '';
  if (schDateEl) schDateEl.value = dateStr || formatYMD(new Date());
  if (schTimeEl) {
    schTimeEl.value = '10:00';
    schTimeEl.disabled = false;
  }
  if (schMemoEl) schMemoEl.value = '';
  if (schAllDayEl) schAllDayEl.checked = false;

  setScheduleModalMode(mode || 'general');

  const modal = document.getElementById('scheduleModal');
  if (modal) modal.style.display = 'flex';
  if (schTitleEl) setTimeout(() => schTitleEl.focus(), 60);
}

function closeScheduleModal() {
  const modal = document.getElementById('scheduleModal');
  if (modal) modal.style.display = 'none';
}

let _whToastTimer = null;
function showWhQuickToast(message, isError) {
  let el = originalGetElementById('whQuickToast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'whQuickToast';
    el.style.cssText = [
      'position:fixed', 'left:50%', 'bottom:24px', 'transform:translateX(-50%) translateY(10px)',
      'z-index:100200', 'padding:10px 18px', 'border-radius:999px',
      'font-size:13px', 'font-weight:800', 'letter-spacing:-0.2px',
      'box-shadow:0 10px 28px rgba(15,23,42,0.22)', 'pointer-events:none',
      'opacity:0', 'transition:opacity 0.18s ease, transform 0.18s ease',
      'white-space:nowrap', 'max-width:92vw', 'overflow:hidden', 'text-overflow:ellipsis'
    ].join(';');
    document.body.appendChild(el);
  }
  el.style.background = isError ? '#dc2626' : '#0f172a';
  el.style.color = '#ffffff';
  el.textContent = message;
  requestAnimationFrame(() => {
    el.style.opacity = '1';
    el.style.transform = 'translateX(-50%) translateY(0)';
  });
  if (_whToastTimer) clearTimeout(_whToastTimer);
  _whToastTimer = setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateX(-50%) translateY(10px)';
  }, 2400);
}

async function saveGoogleCalendarEvent() {
  const isMeetingMode = (currentScheduleModalMode === 'meeting');
  const rawTitle = (document.getElementById('schTitle').value || '').trim();
  const date = document.getElementById('schDate').value;
  const time = document.getElementById('schTime').value || '10:00';
  const memo = (document.getElementById('schMemo').value || '').trim();
  const isAllDay = document.getElementById('schAllDay').checked;

  if (!window.gToken) {
    alert("구글 캘린더에 저장하려면 먼저 좌측 하단의 [구글 연동] 버튼을 눌러 구글 캘린더를 연동해주세요.");
    return;
  }
  if (!rawTitle) {
    return alert(isMeetingMode ? "만날 고객명을 입력해주세요." : "일정 제목을 입력해주세요.");
  }
  if (!date) return alert("날짜를 선택해주세요.");

  const finalSummary = isMeetingMode ? formatMeetingSummary(rawTitle) : rawTitle;
  const extProps = {
    private: isMeetingMode
      ? { weracleType: 'meeting', clientName: rawTitle.replace(/\(미팅\)\s*$/g, '').trim() }
      : { weracleType: 'general' }
  };

  let eventPayload = {
    summary: finalSummary,
    description: memo,
    extendedProperties: extProps
  };

  if (isAllDay) {
    eventPayload.start = { date: date };
    const [yy, mm, dd] = date.split('-').map(Number);
    const nextDateObj = new Date(yy, mm - 1, dd + 1);
    eventPayload.end = { date: formatYMD(nextDateObj) };
  } else {
    const startDateTime = new Date(`${date}T${time}:00`).toISOString();
    const endDateTime = new Date(new Date(startDateTime).getTime() + 60 * 60 * 1000).toISOString();
    eventPayload.start = { dateTime: startDateTime, timeZone: 'Asia/Seoul' };
    eventPayload.end = { dateTime: endDateTime, timeZone: 'Asia/Seoul' };
  }

  // [즉시 UI 반영 - 0ms] 저장 버튼 누르자마자 화면에 즉시 띄우고 구글 API는 백그라운드 동기화
  const tempId = 'tmp_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
  const optimisticEv = {
    id: tempId,
    calId: 'primary',
    name: finalSummary,
    description: memo,
    startStr: isAllDay ? date : `${date}T${time}:00+09:00`,
    fullDate: date,
    timeText: isAllDay ? '' : time,
    isAllDay: isAllDay,
    htmlLink: '',
    isAgent: true,
    isShared: false,
    isMeeting: isMeetingMode,
    extendedProperties: extProps,
    source: 'google',
    _pendingSync: true
  };

  agentEvents.push(optimisticEv);
  agentEvents.sort((a, b) => (a.startStr || '').localeCompare(b.startStr || ''));

  const todayStrNow = formatYMD(new Date());
  if (isMeetingMode && date >= todayStrNow) {
    upcomingMeetingEvents.push(optimisticEv);
    upcomingMeetingEvents.sort((a, b) => (a.startStr || '').localeCompare(b.startStr || ''));
  }

  if (!isMeetingMode) {
    window.selectedCalDate = date;
    const [yy, mm] = date.split('-').map(Number);
    if (yy && mm && (yy !== currentCalDate.getFullYear() || (mm - 1) !== currentCalDate.getMonth())) {
      currentCalDate = new Date(yy, mm - 1, 1);
    }
  }

  closeScheduleModal();
  renderV3Calendar();
  showWhQuickToast(isMeetingMode ? `✅ '${finalSummary}' 만남 일정이 등록되었습니다.` : `✅ '${finalSummary}' 일정이 등록되었습니다.`);

  const usedToken = window.gToken;
  try {
    const res = await fetch("https://www.googleapis.com/calendar/v3/calendars/primary/events", {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + usedToken,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(eventPayload)
    });

    if (res.status === 401) {
      agentEvents = agentEvents.filter(e => e.id !== tempId);
      upcomingMeetingEvents = upcomingMeetingEvents.filter(e => e.id !== tempId);
      handleGoogleTokenExpired(usedToken);
      renderV3Calendar();
      alert("구글 로그인 세션이 만료되었습니다.\n좌측 하단의 [구글 연동] 버튼을 다시 눌러 연동한 뒤 등록해주세요.");
      return;
    }

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.error?.message || "등록 실패");
    }

    const created = await res.json().catch(() => null);
    const target = agentEvents.find(e => e.id === tempId);
    const meetTarget = upcomingMeetingEvents.find(e => e.id === tempId);
    [target, meetTarget].forEach(t => {
      if (!t) return;
      if (created && created.id) t.id = created.id;
      if (created && created.htmlLink) t.htmlLink = created.htmlLink;
      delete t._pendingSync;
    });
    persistGcalToCache();
    renderV3Calendar();
  } catch (err) {
    // 저장 실패 시 즉시 롤백하고 안내
    agentEvents = agentEvents.filter(e => e.id !== tempId);
    upcomingMeetingEvents = upcomingMeetingEvents.filter(e => e.id !== tempId);
    renderV3Calendar();
    showWhQuickToast('❌ 구글 캘린더 저장에 실패했습니다.', true);
    alert("일정 저장 중 오류가 발생했습니다: " + err.message);
  }
}

function openGoogleEventDetail(eventId) {
  const ev = agentEvents.find(e => e.id === eventId) || upcomingMeetingEvents.find(e => e.id === eventId);
  if (!ev) return;

  document.getElementById('viewEventId').value = ev.id;
  const hdrEl = originalGetElementById('viewEventModalHeader');
  if (hdrEl) {
    if (isMeetingEventObj(ev)) {
      hdrEl.innerHTML = '<i class="fa-solid fa-handshake" style="color:#10b981;"></i> 고객 만남 상세 (구글 캘린더)';
    } else if (ev.isShared) {
      hdrEl.innerHTML = '<i class="fa-solid fa-building" style="color:#6366f1;"></i> 위라클 공식 일정 상세';
    } else {
      hdrEl.innerHTML = '<i class="fa-brands fa-google" style="color:#10b981;"></i> 구글 캘린더 일정 상세';
    }
  }
  document.getElementById('viewEventTitle').innerText = ev.name;

  let timeDesc = ev.fullDate;
  if (ev.isAllDay) {
    timeDesc += " (종일)";
  } else if (ev.timeText) {
    timeDesc += ` ${ev.timeText}`;
  }
  document.getElementById('viewEventDateTime').innerText = timeDesc;
  document.getElementById('viewEventMemo').innerText = ev.description || "(메모 없음)";

  const modal = document.getElementById('googleEventModal');
  if (modal) modal.style.display = 'flex';
}

function closeGoogleEventModal() {
  const modal = document.getElementById('googleEventModal');
  if (modal) modal.style.display = 'none';
}

async function executeDeleteGoogleEvent() {
  const eventId = document.getElementById('viewEventId').value;
  if (!eventId) return;

  if (!window.gToken) {
    alert("구글 로그인이 필요합니다.");
    return;
  }

  const targetEv = agentEvents.find(e => e.id === eventId) || upcomingMeetingEvents.find(e => e.id === eventId);
  if (targetEv && targetEv._pendingSync) {
    alert("방금 등록한 일정을 구글 캘린더에 동기화 중입니다.\n1초 후 다시 삭제를 눌러주세요.");
    return;
  }

  if (!confirm("정말 이 일정을 구글 캘린더에서 삭제하시겠습니까?")) return;

  // [즉시 UI 반영 - 0ms] 확인 즉시 화면에서 제거하고 실패 시 복원
  closeGoogleEventModal();
  const backupEv = targetEv ? Object.assign({}, targetEv) : null;
  const wasInAgent = agentEvents.some(e => e.id === eventId);
  const wasInMeet = upcomingMeetingEvents.some(e => e.id === eventId);
  agentEvents = agentEvents.filter(e => e.id !== eventId);
  upcomingMeetingEvents = upcomingMeetingEvents.filter(e => e.id !== eventId);
  renderV3Calendar();
  showWhQuickToast('🗑 일정이 구글 캘린더에서 삭제되었습니다.');

  const usedToken = window.gToken;
  try {
    const res = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(eventId)}`, {
      method: "DELETE",
      headers: { "Authorization": "Bearer " + usedToken }
    });

    if (res.status === 401) {
      if (backupEv) {
        if (wasInAgent) { agentEvents.push(backupEv); agentEvents.sort((a, b) => (a.startStr || '').localeCompare(b.startStr || '')); }
        if (wasInMeet) { upcomingMeetingEvents.push(backupEv); upcomingMeetingEvents.sort((a, b) => (a.startStr || '').localeCompare(b.startStr || '')); }
      }
      handleGoogleTokenExpired(usedToken);
      renderV3Calendar();
      alert("구글 로그인 세션이 만료되었습니다.\n좌측 하단의 [구글 연동] 버튼을 다시 눌러 연동한 뒤 삭제해주세요.");
      return;
    }

    if (!(res.status === 204 || res.ok || res.status === 404 || res.status === 410)) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.error?.message || "삭제 실패");
    }
    persistGcalToCache();
  } catch (err) {
    if (backupEv) {
      if (wasInAgent) {
        agentEvents.push(backupEv);
        agentEvents.sort((a, b) => (a.startStr || '').localeCompare(b.startStr || ''));
      }
      if (wasInMeet) {
        upcomingMeetingEvents.push(backupEv);
        upcomingMeetingEvents.sort((a, b) => (a.startStr || '').localeCompare(b.startStr || ''));
      }
      renderV3Calendar();
    }
    showWhQuickToast('❌ 일정 삭제에 실패했습니다.', true);
    alert("일정 삭제 중 오류가 발생했습니다: " + err.message);
  }
}

// ==========================================
// 6. CRM 고객 이벤트 상세 모달 제어
// ==========================================
function openCrmEventDetail(type, name, phone, prod, note, dateStr) {
  const badgeEl = document.getElementById('crmEventBadge');
  const nameEl = document.getElementById('crmEventClientName');
  const dateEl = document.getElementById('crmEventDateText');
  const phoneEl = document.getElementById('crmEventClientPhone');
  const prodEl = document.getElementById('crmEventProduct');
  const guideEl = document.getElementById('crmEventGuideBox');
  const callBtn = document.getElementById('btnCallClient');
  const smsBtn = document.getElementById('btnSmsClient');

  if (nameEl) nameEl.innerText = `${name} 고객님`;
  if (dateEl) dateEl.innerText = dateStr;
  if (phoneEl) phoneEl.innerText = phone || '연락처 미등록';
  if (prodEl) prodEl.innerText = prod || '가입 정보 없음';

  if (type === 'sang') {
    badgeEl.innerText = ' 상령일';
    badgeEl.style.background = '#ede9fe';
    badgeEl.style.color = '#6d28d9';
    badgeEl.style.border = '1px solid #ddd6fe';
    guideEl.innerHTML = ` <strong>상령일 세일즈 팁:</strong> 상령일이 지나면 보험나이가 1세 증가하여 보험료가 상승합니다! <em>"${name} 고객님, 이번 달 보험나이 변동 전 마지막으로 보장을 점검해 드리겠습니다."</em>라고 제안해보세요.`;
  } else if (type === 'bday') {
    badgeEl.innerText = ' 생일';
    badgeEl.style.background = '#ffe4e6';
    badgeEl.style.color = '#e11d48';
    badgeEl.style.border = '1px solid #fecdd3';
    guideEl.innerHTML = ` <strong>생일 세일즈 팁:</strong> 고객님의 생일 축하 메시지나 기프티콘을 발송하여 따뜻한 라포(신뢰)를 형성하세요!`;
  } else if (type === 'expiry') {
    badgeEl.innerText = ' 만기·갱신';
    badgeEl.style.background = '#fef3c7';
    badgeEl.style.color = '#d97706';
    badgeEl.style.border = '1px solid #fde68a';
    guideEl.innerHTML = ` <strong>만기/갱신 안내:</strong> 계약 갱신 또는 만기 도래 건입니다. 다른 경쟁사 이탈을 방지하고 재가입/특약 보강 상담을 진행하세요.`;
  } else if (type === 'pay') {
    badgeEl.innerText = ' 결제일';
    badgeEl.style.background = '#e0f2fe';
    badgeEl.style.color = '#0284c7';
    badgeEl.style.border = '1px solid #bae6fd';
    guideEl.innerHTML = `ℹ <strong>보험료 결제일:</strong> 정상 출금 여부를 모니터링하여 미납/실효를 사전에 예방하세요.`;
  }

  if (callBtn) {
    callBtn.href = phone ? `tel:${phone}` : '#';
    callBtn.style.opacity = phone ? '1' : '0.5';
    callBtn.onclick = phone ? null : (e) => { e.preventDefault(); alert("등록된 연락처가 없습니다."); };
  }
  if (smsBtn) {
    smsBtn.href = phone ? `sms:${phone}` : '#';
    smsBtn.style.opacity = phone ? '1' : '0.5';
    smsBtn.onclick = phone ? null : (e) => { e.preventDefault(); alert("등록된 연락처가 없습니다."); };
  }

  const modal = document.getElementById('crmEventModal');
  if (modal) modal.style.display = 'flex';
}

function closeCrmEventModal() {
  const modal = document.getElementById('crmEventModal');
  if (modal) modal.style.display = 'none';
}

// ==========================================
// 6-1. 날짜별 일정 및 고객 이벤트 통합 상세 모달 (필터 완벽 연동 & 서브탭 지원)
// ==========================================
let currentDayModalDate = null;
let currentDayModalMode = 'filtered'; // 'filtered' (선택 필터만) or 'all' (전체 일정)

function openDayDetailModal(fullDateStr, requestedFilterMode) {
  if (!fullDateStr) return;
  currentDayModalDate = fullDateStr;

  if (requestedFilterMode) {
    currentDayModalMode = requestedFilterMode;
  } else {
    currentDayModalMode = (activeFilter !== 'all') ? 'filtered' : 'all';
  }

  renderDayDetailModalContent();

  const modal = document.getElementById('dayDetailModal');
  if (modal) modal.style.display = 'flex';
}

function toggleDayDetailFilterMode(mode) {
  currentDayModalMode = mode;
  renderDayDetailModalContent();
}

function renderDayDetailModalContent() {
  const fullDateStr = currentDayModalDate;
  if (!fullDateStr) return;
  const dParts = fullDateStr.split('-');
  if (dParts.length < 3) return;
  const y = parseInt(dParts[0], 10);
  const m = parseInt(dParts[1], 10);
  const d = parseInt(dParts[2], 10);
  const targetDate = new Date(y, m - 1, d);
  const dayNames = ['일', '월', '화', '수', '목', '금', '토'];
  const dayOfWeek = dayNames[targetDate.getDay()];

  const titleEl = document.getElementById('dayDetailModalTitle');
  const countEl = document.getElementById('dayDetailCountBadge');
  const bodyEl = document.getElementById('dayDetailModalBody');
  const btnAdd = document.getElementById('btnDayDetailAdd');

  const allDayGoogle = (agentEvents || []).filter(e => e.fullDate === fullDateStr && (e.isShared || !isMeetingEventObj(e)));
  const allDayCrm = (crmEventsList || []).filter(e => e.fullDate === fullDateStr);
  const totalCount = allDayGoogle.length + allDayCrm.length;

  // 활성 필터에 해당하는 서브셋 추출
  let filteredGoogle = [];
  let filteredCrm = [];
  if (activeFilter === 'google') {
    filteredGoogle = allDayGoogle.filter(e => !e.isShared);
    filteredCrm = [];
  } else if (activeFilter === 'weracle') {
    filteredGoogle = allDayGoogle.filter(e => e.isShared);
    filteredCrm = [];
  } else if (activeFilter !== 'all') {
    filteredGoogle = [];
    filteredCrm = allDayCrm.filter(e => e.type === activeFilter);
  } else {
    filteredGoogle = allDayGoogle;
    filteredCrm = allDayCrm;
  }
  const filteredCount = filteredGoogle.length + filteredCrm.length;

  const isFiltered = (activeFilter !== 'all') && (currentDayModalMode === 'filtered');
  const displayGoogle = isFiltered ? filteredGoogle : allDayGoogle;
  const displayCrm = isFiltered ? filteredCrm : allDayCrm;
  const currentCount = displayGoogle.length + displayCrm.length;

  if (titleEl) {
    if (isFiltered) {
      titleEl.innerText = `${y}년 ${m}월 ${d}일 (${dayOfWeek}) · ${getFilterKoreanName(activeFilter)}`;
    } else {
      titleEl.innerText = `${y}년 ${m}월 ${d}일 (${dayOfWeek}) 전체 일정`;
    }
  }

  if (countEl) {
    if (isFiltered) {
      countEl.innerText = `${getFilterKoreanName(activeFilter)} ${currentCount}건`;
      countEl.style.display = 'inline-block';
    } else {
      countEl.innerText = `총 ${totalCount}건`;
      countEl.style.display = totalCount > 0 ? 'inline-block' : 'none';
    }
  }

  if (btnAdd) {
    btnAdd.onclick = () => {
      closeDayDetailModal();
      openScheduleModalForDate(fullDateStr, 'general');
    };
  }

  if (!bodyEl) return;

  // 필터가 'all'이 아닐 경우 상단에 필터 보기 vs 전체 일정 보기 전환 탭 제공
  let headerHtml = '';
  if (activeFilter !== 'all') {
    headerHtml = `
      <div style="display:flex; align-items:center; justify-content:space-between; padding:8px 16px; background:#f8fafc; border-bottom:1px solid #e2e8f0; margin-bottom:4px;">
        <div style="display:flex; gap:6px;">
          <button type="button" class="modal-subtab-btn ${isFiltered ? 'active' : ''}" onclick="toggleDayDetailFilterMode('filtered')">
            ${getFilterKoreanName(activeFilter)} (${filteredCount})
          </button>
          <button type="button" class="modal-subtab-btn ${!isFiltered ? 'active' : ''}" onclick="toggleDayDetailFilterMode('all')">
            이 날의 전체 일정 (${totalCount})
          </button>
        </div>
        <span style="font-size:11.5px; color:#64748b; font-weight:600;">
          ${isFiltered ? '선택 필터만 표시' : '전체 일정 표시'}
        </span>
      </div>
    `;
  }

  if (currentCount === 0) {
    let emptyMsg = '등록된 일정이 없습니다.';
    let emptyActionHtml = '';
    if (isFiltered) {
      emptyMsg = `선택하신 '${getFilterKoreanName(activeFilter)}' 일정이 이 날에는 없습니다.`;
      if (totalCount > 0) {
        emptyActionHtml = `
          <div style="margin-top:10px;">
            <button type="button" onclick="toggleDayDetailFilterMode('all')" style="background:#ffffff; border:1px solid #cbd5e1; color:#0f172a; font-weight:700; font-size:12px; padding:6px 14px; border-radius:6px; cursor:pointer;">
              이 날의 다른 일정 보기 (${totalCount}건)
            </button>
          </div>
        `;
      }
    }
    bodyEl.innerHTML = headerHtml + `
      <div style="text-align:center; padding:32px 16px; color:#94a3b8; font-size:13.5px; font-weight:700;">
        <i class="fa-regular fa-calendar-xmark" style="font-size:24px; color:#cbd5e1; margin-bottom:6px; display:block;"></i>
        ${emptyMsg}
        ${emptyActionHtml}
      </div>
    `;
  } else {
    let rowsHtml = '';

    // 1. 구글 캘린더 일반 일정 & 위라클 공유 일정 (미팅 제외 · 1줄 컴팩트)
    displayGoogle.forEach(e => {
      const timeStr = e.isAllDay ? '종일' : (e.timeText || e.timeStr || '');
      const eventTitle = e.name || e.summary || e.title || '구글 일정';
      const descStr = (e.description || e.note) ? ` · ${escapeHtml(e.description || e.note)}` : '';
      const badgeStyle = e.isShared
        ? 'background:#eef2ff; color:#4f46e5; border:1px solid #c7d2fe;'
        : 'background:#ecfdf5; color:#059669; border:1px solid #a7f3d0;';
      const badgeText = e.isShared ? '🏢 위라클' : '🟢 내일정';
      const timeColor = e.isShared ? '#4f46e5' : '#059669';
      rowsHtml += `
        <div style="display:flex; align-items:center; justify-content:space-between; padding:10px 16px; border-bottom:1px solid #f1f5f9; gap:10px; font-size:13px; transition:background 0.15s;" onmouseover="this.style.background='#f8fafc'" onmouseout="this.style.background='#ffffff'">
          <div style="display:flex; align-items:center; gap:8px; min-width:0; flex:1;">
            <span style="${badgeStyle} font-size:11px; font-weight:800; padding:2px 7px; border-radius:4px; flex-shrink:0;">
              ${badgeText}
            </span>
            ${timeStr ? `<span style="font-size:12px; font-weight:700; color:${timeColor}; flex-shrink:0;">[${escapeHtml(timeStr)}]</span>` : ''}
            <span style="font-weight:800; color:#0f172a; flex-shrink:0;">${escapeHtml(eventTitle)}</span>
            <span style="font-size:12px; color:#64748b; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; flex:1;">${descStr}</span>
          </div>
          <div style="display:flex; align-items:center; gap:5px; flex-shrink:0;">
            <button type="button" class="modal-btn secondary" style="padding:4px 9px; font-size:11.5px;" onclick="closeDayDetailModal(); openGoogleEventDetail('${escapeJs(e.id)}')">상세</button>
          </div>
        </div>
      `;
    });

    // 2. CRM Customer Events (1줄 컴팩트)
    displayCrm.forEach(e => {
      let badgeStyle = "background:#f1f5f9; color:#475569; border:1px solid #cbd5e1;";
      let badgeLabel = "고객";
      if (e.type === 'bday') {
        badgeStyle = "background:#fff1f2; color:#e11d48; border:1px solid #fecdd3;";
        badgeLabel = "🎂 생일";
      } else if (e.type === 'sang') {
        badgeStyle = "background:#f5f3ff; color:#7c3aed; border:1px solid #ddd6fe;";
        badgeLabel = "📈 상령일";
      } else if (e.type === 'expiry') {
        badgeStyle = "background:#fefce8; color:#ca8a04; border:1px solid #fef08a;";
        badgeLabel = "📑 만기";
      } else if (e.type === 'pay') {
        badgeStyle = "background:#f0f9ff; color:#0284c7; border:1px solid #bae6fd;";
        badgeLabel = "💳 결제";
      }

      const clientName = e.name || '고객';
      const phone = e.phone || '';
      let descParts = [];
      if (e.prod) descParts.push(`[${e.prod}]`);
      if (phone) descParts.push(phone);
      if (e.note && !e.prod) descParts.push(e.note);
      const descStr = descParts.join(' · ');

      rowsHtml += `
        <div style="display:flex; align-items:center; justify-content:space-between; padding:10px 16px; border-bottom:1px solid #f1f5f9; gap:10px; font-size:13px; transition:background 0.15s;" onmouseover="this.style.background='#f8fafc'" onmouseout="this.style.background='#ffffff'">
          <div style="display:flex; align-items:center; gap:8px; min-width:0; flex:1;">
            <span style="${badgeStyle} font-size:11px; font-weight:800; padding:2px 7px; border-radius:4px; flex-shrink:0;">
              ${badgeLabel}
            </span>
            <span style="font-weight:800; color:#0f172a; flex-shrink:0;">${escapeHtml(clientName)}</span>
            <span style="font-size:12px; color:#64748b; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; flex:1;">${escapeHtml(descStr)}</span>
          </div>
          <div style="display:flex; align-items:center; gap:5px; flex-shrink:0;">
            ${phone ? `
              <a href="tel:${phone}" class="modal-btn secondary" style="width:26px; height:26px; padding:0; display:inline-flex; align-items:center; justify-content:center; text-decoration:none;" title="통화">
                <i class="fa-solid fa-phone" style="font-size:10.5px; color:#10b981;"></i>
              </a>
              <a href="sms:${phone}" class="modal-btn secondary" style="width:26px; height:26px; padding:0; display:inline-flex; align-items:center; justify-content:center; text-decoration:none;" title="문자">
                <i class="fa-solid fa-comment-sms" style="font-size:10.5px; color:#0ea5e9;"></i>
              </a>
            ` : ''}
            <button type="button" class="modal-btn secondary" style="padding:4px 8px; font-size:11.5px;" onclick="closeDayDetailModal(); openCrmEventDetail('${e.type}', '${escapeJs(e.name)}', '${escapeJs(e.phone)}', '${escapeJs(e.prod)}', '${escapeJs(e.note)}', '${fullDateStr}')">가이드</button>
          </div>
        </div>
      `;
    });

    bodyEl.innerHTML = headerHtml + rowsHtml;
  }
}

function closeDayDetailModal() {
  const modal = document.getElementById('dayDetailModal');
  if (modal) modal.style.display = 'none';
}

// ==========================================
// 7. 상단 프로필, 실적 통계 및 데이터 동기화
// ==========================================
let _lastDashLogoKey = '';
function renderDashboardBrandLogo(profile) {
  const imgEl = document.getElementById('dashBrandLogoImg');
  const fallbackEl = document.getElementById('dashBrandLogoFallback');
  if (!imgEl) return;

  const p = profile || getParentProp('currentProfile') || null;
  const currentUser = getParentProp('currentUser');
  const isLoggedIn = Boolean(p || currentUser);

  if (!isLoggedIn) {
    _lastDashLogoKey = 'guest';
    imgEl.style.display = 'none';
    imgEl.removeAttribute('src');
    if (fallbackEl) fallbackEl.style.display = 'inline-block';
    return;
  }

  let customLogo = '';
  if (p && p.logo_url && String(p.logo_url).trim()) {
    customLogo = String(p.logo_url).trim();
  } else {
    try {
      const cached = localStorage.getItem('weracle_user_logo') || localStorage.getItem('user_logo') || '';
      if (cached && cached.trim()) customLogo = cached.trim();
    } catch (e) {}
  }

  const brandName = (p && (p.full_name || p.nickname)) || (currentUser && currentUser.email ? currentUser.email.split('@')[0] : '') || '안심플랜';
  const slogan = (p && p.slogan) ? String(p.slogan).trim() : (brandName + ' 맞춤 보험 설계');
  const fontReady = (() => {
    try { return document.fonts && document.fonts.check('700 48px "GmarketSansBold"'); } catch (e) { return false; }
  })();

  const logoKey = customLogo ? ('custom|' + customLogo) : ('default|' + brandName + '|' + slogan + '|' + (fontReady ? '1' : '0'));
  if (_lastDashLogoKey === logoKey && imgEl.style.display === 'block' && imgEl.src) return;
  _lastDashLogoKey = logoKey;

  const applyDefaultLogo = () => {
    if (window.WeracleBrandBadge && typeof window.WeracleBrandBadge.renderDefaultLogoDataUrl === 'function') {
      const defUrl = window.WeracleBrandBadge.renderDefaultLogoDataUrl(brandName, slogan);
      if (defUrl) {
        imgEl.onerror = null;
        imgEl.src = defUrl;
        imgEl.style.display = 'block';
        if (fallbackEl) fallbackEl.style.display = 'none';
        return;
      }
    }
    imgEl.style.display = 'none';
    if (fallbackEl) {
      fallbackEl.textContent = brandName;
      fallbackEl.style.display = 'inline-block';
    }
  };

  if (customLogo) {
    imgEl.onerror = () => applyDefaultLogo();
    imgEl.src = customLogo;
    imgEl.style.display = 'block';
    if (fallbackEl) fallbackEl.style.display = 'none';
  } else {
    applyDefaultLogo();
  }
}
window.renderDashboardBrandLogo = renderDashboardBrandLogo;

if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => {
    _lastDashLogoKey = '';
    renderDashboardBrandLogo();
  }).catch(() => {});
}

function updateDashboardV3Stats() {
  const p = getParentProp('currentProfile');
  renderDashboardBrandLogo(p);
  if (!p) return;

  const globalCust = getParentProp('globalCustomerData');
  if (globalCust && globalCust.length > 0) {
    let thisMonthCount = 0;
    let thisMonthAmount = 0;
    const now = new Date();
    const thisMonthStr = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, '0');

    globalCust.forEach(row => {
      for (let i = 1; i <= 3; i++) {
        let d = row['보험' + i + '_체결일'];
        let pr = row['보험' + i + '_보험료'];
        if (d && String(d).startsWith(thisMonthStr)) {
          thisMonthCount++;
          thisMonthAmount += (parseInt(String(pr).replace(/[^0-9]/g, ''), 10) || 0);
        }
      }
    });

    const elGoal = document.getElementById('dashGoalAchieved');
    if (elGoal) {
      elGoal.innerText = new Intl.NumberFormat('ko-KR').format(thisMonthAmount) + '원 (' + thisMonthCount + '건)';
    }
  }
}

async function loadDataAndRender() {
  const currentProfile = getParentProp('currentProfile') || window.currentProfile;
  const currentUser = getParentProp('currentUser') || window.currentUser;
  const parentSessionChecked = (window.parent && window.parent !== window)
    ? Boolean(getParentProp('isSessionChecked'))
    : true;

  // [계정간 데이터 혼입 완벽 방지] 부모창 세션 체크가 완료된 뒤 실제 비로그인일 때만 일정 초기화
  // (초기 로딩 중 checkSession 완료 전 agentEvents/upcomingMeetingEvents 조기 삭제 방지!)
  if (!currentUser && !currentProfile) {
    crmData = [];
    targetData = [];
    crmEventsList = [];
    if (parentSessionChecked) {
      agentEvents = [];
      upcomingMeetingEvents = [];
    }
    analyzeCrmData();
    renderV3Calendar();
    return;
  }

  const globalCust = getParentProp('globalCustomerData');
  if (globalCust && globalCust.length > 0) {
    crmData = globalCust;
    const globalTgt = getParentProp('globalTargetData');
    if (globalTgt) targetData = globalTgt;
  } else {
    // 1. Check persistent localStorage cache ONLY if user matches
    try {
      const currentUserId = currentUser ? currentUser.id : (currentProfile ? currentProfile.id : '');
      const cachedOwner = localStorage.getItem('weracle_cache_user_id');
      
      if (currentUserId && cachedOwner && currentUserId !== cachedOwner) {
        // 다른 아이디의 캐시인 경우 즉시 영구 삭제!
        localStorage.removeItem('weracle_crm_cached_data');
        localStorage.removeItem('weracle_crm_customers_cache');
        localStorage.removeItem('weracle_crm_insurance_cache');
        localStorage.removeItem('cached_profile');
        crmData = [];
      } else {
        const cached = localStorage.getItem('weracle_crm_cached_data');
        if (cached) {
          crmData = JSON.parse(cached);
        }
      }
    } catch(e) {}

    // 2. If still empty, check google sheet directly using gToken
    if ((!crmData || crmData.length === 0) && window.gToken) {
      const profile = getParentProp('currentProfile');
      const user = getParentProp('currentUser') || window.currentUser;
      const uId = user ? user.id : (profile ? profile.id : null);
      const sheetId = (profile && profile.google_sheet_id) || (uId ? localStorage.getItem('g_sheet_id_' + uId) : null);
      if (sheetId) {
        try {
          const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/weraclecrm!A:Z`, {
            headers: { Authorization: `Bearer ${window.gToken}` }
          });
          if (res.ok) {
            const d = await res.json();
            if (d.values && d.values.length > 1) {
              const headers = d.values[0];
              crmData = d.values.slice(1).map(row => {
                const obj = {};
                headers.forEach((h, i) => { obj[h] = row[i] || ''; });
                return obj;
              });
              try { localStorage.setItem('weracle_crm_cached_data', JSON.stringify(crmData)); } catch(e){}
            }
          }
        } catch(err) {
          console.warn('Failed to fetch CRM sheet directly in dashboard:', err);
        }
      }
    }

    // 3. Fallback: If no CRM data exists, keep empty (no fake sample data)
    if (!crmData || crmData.length === 0) {
      crmData = [];
      try { localStorage.removeItem('demo_crm_data'); } catch(e) {}
    }
  }

  analyzeCrmData();
  renderV3Calendar();
}

function getInitialMockData() {
  return [];
}

async function initDashboard() {
  activeFilter = 'all';
  window.selectedCalDate = formatYMD(new Date());
  calViewMode = 'horizontal';

  // 자주 쓰는 기능 & 해야 할 업무(10개) 초기 로드
  if (typeof initHomeWorkspace === 'function') {
    initHomeWorkspace();
  }

  // 슬라이더 초기 렌더링 (Items 6-3, 6-4) + 클라우드 실시간 연동
  renderPromoSlide();
  restartPromoAutoSlide();
  loadPromoBannersFromCloud();
  renderVideoSlide();

  // 뷰 모드 버튼 상태 동기화
  const btnV = document.getElementById('btnViewVertical');
  const btnH = document.getElementById('btnViewHorizontal');
  if (btnV && btnH) {
    if (calViewMode === 'vertical') {
      btnV.classList.add('active');
      btnH.classList.remove('active');
    } else {
      btnH.classList.add('active');
      btnV.classList.remove('active');
    }
  }

  const profile = getParentProp('currentProfile');
  renderDashboardBrandLogo(profile);
  if (profile) {

    const gradeTokens = String(profile.user_grade || 'basic').toLowerCase().split(',').map(s => s.trim());
    const isUnlimitedFax = gradeTokens.some(t => ['manager', 'admin', 'family', '식구', 'svip'].includes(t));
    const isPureVipFax = !isUnlimitedFax && gradeTokens.some(t => ['vip', 'premium'].includes(t));
    const kstNowFax = new Date(Date.now() + 9 * 60 * 60 * 1000);
    const kstMonthFax = `${kstNowFax.getUTCFullYear()}-${String(kstNowFax.getUTCMonth() + 1).padStart(2, '0')}`;
    const profSettingsFax = (profile.settings && typeof profile.settings === 'object') ? profile.settings : {};
    const remainingFax = isPureVipFax && profSettingsFax.fax_reset_month !== kstMonthFax
      ? 30
      : Math.max(0, Number(profile.fax_count ?? 0));
    const faxDisplayText = isUnlimitedFax ? '무제한' : `${remainingFax}건`;
    const quotaSummaryEl = document.getElementById('quota-summary');
    if (quotaSummaryEl) {
      quotaSummaryEl.innerHTML = `
        <div style="background: #fff; padding: 10px 14px; border-radius: 8px; border: 1px solid #e2e8f0; font-size: 13px; font-weight: 600;">
          <span style="color: var(--text-muted);">잔여 팩스:</span> <span style="color: var(--primary); font-weight: 800;">${faxDisplayText}</span>
        </div>
      `;
    }

    // 만료·좀비 토큰 필터링 후 유효한 토큰만 적용
    const validTok = resolveValidDashboardGToken();
    if (validTok) {
      window.gToken = validTok;
    } else if (profile.google_access_token && !isDeadGoogleToken(profile.google_access_token)) {
      window.gToken = profile.google_access_token;
    }
  } else {
    window.gToken = resolveValidDashboardGToken();
  }

  // 유효 토큰이 있으면 로컬 캐시에서 0ms 즉시 복원하여 첫 화면 깜빡임 제거
  if (window.gToken) {
    hydrateGcalFromCache();
  }

  updateGoogleStatusUI();
  loadDataAndRender();
  updateDashboardV3Stats();

  if (!window.gToken && window.parent && window.parent !== window) {
    window.parent.postMessage({ type: 'REQUEST_GOOGLE_TOKEN' }, '*');
  }

  if (window.gToken) {
    fetchGoogleCalendarEvents({ refreshMeetings: true });
  }

  if (!checkDataInterval) {
    checkDataInterval = setInterval(() => {
      const currentUser = getParentProp('currentUser') || window.currentUser;
      const currentProfile = getParentProp('currentProfile') || window.currentProfile;
      const parentChecked = (window.parent && window.parent !== window)
        ? Boolean(getParentProp('isSessionChecked'))
        : true;
      renderDashboardBrandLogo(currentProfile);
      if (typeof syncHomeWorkspaceUserIfNeeded === 'function') {
        syncHomeWorkspaceUserIfNeeded(currentUser, currentProfile);
      }
      if (!currentUser && !currentProfile) {
        if (parentChecked && (crmData.length > 0 || crmEventsList.length > 0 || agentEvents.length > 0 || upcomingMeetingEvents.length > 0)) {
          crmData = [];
          crmEventsList = [];
          agentEvents = [];
          upcomingMeetingEvents = [];
          renderV3Calendar();
        }
        return;
      }
      // 세션 체크가 뒤늦게 완료되어 토큰이 생긴 경우 1회 자동 동기화
      if (!window.gToken) {
        const lateTok = resolveValidDashboardGToken();
        if (lateTok) {
          window.gToken = lateTok;
          hydrateGcalFromCache();
          updateGoogleStatusUI();
          fetchGoogleCalendarEvents({ refreshMeetings: true });
        }
      }
      const gCust = getParentProp('globalCustomerData');
      if (gCust && gCust.length > 0) {
        if (crmData.length !== gCust.length) {
          crmData = gCust;
          analyzeCrmData();
          renderV3Calendar();
          updateDashboardV3Stats();
        }
      }
    }, 1500);
  }
}

function sendResize() {
  if (window.parent && window.parent !== window) {
    if (!window.isMobileDevice && window.innerWidth > 900) return;
    window.parent.postMessage({ type: 'CRM_RESIZE', height: document.body.scrollHeight }, '*');
  }
}
window.addEventListener('resize', sendResize);

window.addEventListener("message", (event) => {
  if (event.data && event.data.type === "GOOGLE_TOKEN") {
    const incomingTok = event.data.token;
    if (!incomingTok || isDeadGoogleToken(incomingTok)) {
      updateGoogleStatusUI();
      if (typeof renderMeetingList === 'function') renderMeetingList();
      return;
    }
    const isSameToken = (incomingTok === _lastGcalTokenUsed);
    const recentlySynced = isSameToken && (Date.now() - _lastGcalSuccessAt) < 1500;
    window.gToken = incomingTok;
    try {
      localStorage.setItem('google_access_token', window.gToken);
      if (event.data.tokenTime) {
        localStorage.setItem('g_token_time', String(event.data.tokenTime));
      }
      const deadSig = localStorage.getItem('g_dead_token_sig');
      if (deadSig && String(incomingTok).slice(-24) !== deadSig) {
        localStorage.removeItem('g_dead_token_sig');
      }
    } catch (e) {}
    if (agentEvents.length === 0 && upcomingMeetingEvents.length === 0) {
      if (hydrateGcalFromCache()) renderV3Calendar();
    }
    updateGoogleStatusUI();
    if (!recentlySynced) {
      fetchGoogleCalendarEvents({ refreshMeetings: true });
    }
    if (typeof loadInsCodesForCurrentUser === 'function') {
      loadInsCodesForCurrentUser(true);
    }
  }
  if (event.data && event.data.type === 'WERACLE_LOGOUT') {
    window.gToken = '';
    agentEvents = [];
    upcomingMeetingEvents = [];
    crmData = [];
    crmEventsList = [];
    if (typeof resetInsCodeStateOnLogout === 'function') {
      resetInsCodeStateOnLogout();
    }
    updateGoogleStatusUI();
    renderV3Calendar();
  }
  if (event.data && event.data.type === 'syncData') {
    crmData = event.data.data || [];
    targetData = event.data.targetData || [];
    analyzeCrmData();
    renderV3Calendar();
    updateDashboardV3Stats();
  }
  if (event.data && event.data.type === 'CRM_DATA_SYNC') {
    crmData = event.data.data || [];
    analyzeCrmData();
    renderV3Calendar();
  }
  if (event.data && event.data.type === 'SB_SESSION_SYNC') {
    if (typeof syncHomeWorkspaceUserIfNeeded === 'function') {
      syncHomeWorkspaceUserIfNeeded(event.data.user, event.data.profile);
    }
    if (typeof loadInsCodesForCurrentUser === 'function') {
      loadInsCodesForCurrentUser(false);
    }
    if (!window.gToken) {
      const tok = resolveValidDashboardGToken();
      if (tok) {
        window.gToken = tok;
        hydrateGcalFromCache();
        updateGoogleStatusUI();
        fetchGoogleCalendarEvents({ refreshMeetings: true });
        if (typeof loadInsCodesForCurrentUser === 'function') {
          loadInsCodesForCurrentUser(true);
        }
      }
    }
  }
  if (event.data && event.data.type === 'OPEN_MOBILE_PORTAL_SHEET') {
    if (typeof openMobilePortalModal === 'function') {
      openMobilePortalModal();
    }
  }
});

if (window.parent && window.parent !== window) {
  window.parent.postMessage({ type: 'DASHBOARD_READY' }, '*');
  window.parent.postMessage({ type: 'REQUEST_SESSION' }, '*');
  window.parent.postMessage({ type: 'REQUEST_GOOGLE_TOKEN' }, '*');
}

// ==========================================
// 8. 34개 보험사 포털 사이드바 데이터
// ==========================================
const insData = [
  { name: '삼성화재', link: 'https://erp.samsungfire.com/irj/servlet/prt/portal/prtroot/logon.LogonPage', logoUrl: '../assets/insurer_logos/samsungfire.png' },
  { name: '메리츠화재', link: 'http://sales.meritzfire.com', logoUrl: '../assets/insurer_logos/meritzfire.png' },
  { name: 'DB손해보험', link: 'https://www.mdbins.com/chrome.html?ver=202508181307', logoUrl: '../assets/insurer_logos/db_ins.png' },
  { name: 'KB손해보험', link: 'https://nsales.kbinsure.co.kr/eus/ch/ch_index.jsp', logoUrl: '../assets/insurer_logos/kb_ins.png' },
  { name: '현대해상', link: 'https://sp.hi.co.kr/websquare/websquare.html?w2xPath=/common/xml/Login.xml', logoUrl: '../assets/insurer_logos/hyundai_marine.png' },
  { name: '한화손해보험', link: 'https://portal.hwgeneralins.com/3rdParty/loginFormPage_v2.jsp', logoUrl: '../assets/insurer_logos/hanwha_ins.png' },
  { name: '롯데손해보험', link: 'https://lottero.lotteins.co.kr/ncrmwebroot/thirdparty/veraport/install20/install.html', logoUrl: '../assets/insurer_logos/lotte_ins.png' },
  { name: '흥국화재', link: 'https://salesup.heungkukfire.co.kr', logoUrl: '../assets/insurer_logos/heungkuk_fire.png' },
  { name: '하나손해보험', link: 'https://sfa.saleshana.com/wq/login', logoUrl: '../assets/insurer_logos/hana_ins.png' },
  { name: 'NH농협손해보험', link: 'https://ss.nhfire.co.kr/smartweb_prj/index_t.jsp', logoUrl: '../assets/insurer_logos/nh_fire.png' },
  { name: '라이나손보', link: 'https://ga.linagi.com/html/gap/GA/GAZ911M0.html', logoUrl: '../assets/insurer_logos/lina_ins.png' },
  { name: 'AIG손보', link: 'https://sso.aig.co.kr/gaLogin/gaLogin.jsp', logoUrl: '../assets/insurer_logos/aig_ins.png' },
  { name: '예별손해보험', link: 'https://mganet.mggeneralins.com', logoUrl: './yb.png' },
  { name: '한화생명', link: 'https://hmp.hanwhalife.com/online/solutions/websquare/websquare.html?w2xPath=/online/ui/uv/gmn/uvgmn010mvw.xml', logoUrl: '../assets/insurer_logos/hanwha_life.png' },
  { name: '동양생명', link: 'https://1004.myangel.co.kr/view/cowqvsf005m', logoUrl: '../assets/insurer_logos/dongyang_life.png' },
  { name: '교보생명', link: 'https://v3agent.kyobo.com:5443/wizvera/veraport/install20/install_V3_GA.html', logoUrl: '../assets/insurer_logos/kyobo_life.png' },
  { name: '삼성생명', link: 'https://ga.samsunglife.com/', logoUrl: '../assets/insurer_logos/samsung_life.png' },
  { name: '라이나생명', link: 'https://ga.lina.co.kr/html/gap/GA/GAZ911M0.html', logoUrl: '../assets/insurer_logos/lina_life.png' },
  { name: 'KDB생명', link: 'https://sfa.kdblife.co.kr/', logoUrl: '../assets/insurer_logos/kdb_life.png' },
  { name: 'iM라이프', link: 'https://fgs.imlifeins.co.kr:8443/', logoUrl: '../assets/insurer_logos/im_life.png' },
  { name: '미래에셋생명', link: 'https://www.loveageplan.com/', logoUrl: '../assets/insurer_logos/miraeasset_life.png' },
  { name: '신한라이프', link: 'https://ga.shinhanlife.co.kr:11043/colomga010m.msv', logoUrl: '../assets/insurer_logos/shinhan_life.png' },
  { name: 'KB라이프', link: 'https://sfa.kblife.co.kr/scr/m/sfa-login?request=sfaLogin', logoUrl: '../assets/insurer_logos/kb_life.png' },
  { name: 'DB생명', link: 'https://etopia.idblife.com/SSSCO00001M.mvc', logoUrl: '../assets/insurer_logos/db_life.png' },
  { name: '하나생명', link: 'https://ga.hanalife.co.kr/', logoUrl: '../assets/insurer_logos/hana_life.png' },
  { name: '흥국생명', link: 'https://sales.heungkuklife.co.kr/', logoUrl: '../assets/insurer_logos/heungkuk_life.png' },
  { name: 'ABL생명', link: 'https://ga.abllife.co.kr/ui2/login/login.jsp', logoUrl: '../assets/insurer_logos/abl_life.png' },
  { name: 'IBK연금보험', link: 'https://sf.ibki.co.kr/websquare/websquare.html?w2xPath=/ui/SF/CO/SFCO100M01.xml', logoUrl: '../assets/insurer_logos/ibk_pension.png' },
  { name: 'NH농협생명', link: 'https://www.nhlife.co.kr/nhsmart.nhl', logoUrl: '../assets/insurer_logos/nh_life.png' },
  { name: 'MetLife', link: 'https://metplus.metlife.co.kr/index.jsp', logoUrl: '../assets/insurer_logos/metlife.png' },
  { name: '처브라이프', link: 'https://esmart.chubblife.co.kr/index.do', logoUrl: '../assets/insurer_logos/chubb_life.png' },
  { name: '푸본현대생명', link: 'https://ez.fubonhyundai.com/browser.html', logoUrl: '../assets/insurer_logos/fubon_hyundai.png' },
  { name: 'BNP파리바카디프생명', link: 'https://ga.cardif.co.kr/login/loginForm.do', logoUrl: '../assets/insurer_logos/cardif_life.png' },
  { name: 'AIA생명', link: 'https://omni.aia.co.kr/imap/login', logoUrl: '../assets/insurer_logos/aia_life.png' }
];

function renderInsWidget() {
  const container = document.getElementById('ins-sidebar-list');
  if (!container) return;
  const nonLife = insData.slice(0, 13);
  const life = insData.slice(13);
  const savedCnt = typeof getSavedInsCodeCount === 'function' ? getSavedInsCodeCount() : 0;

  const renderGroup = (title, items, isCustom) => {
    let groupHtml = `<div class="ins-group-title">${title}</div>`;
    items.forEach((ins) => {
      const safeName = escapeHtml(ins.name || '');
      const encName = encodeURIComponent(ins.name || '');
      const entry = typeof getInsCodeEntry === 'function' ? getInsCodeEntry(ins.name) : null;
      const hasCode = !!(entry && (entry.id || entry.pw));
      const hrefAttr = ins.link
        ? `href="${escapeHtml(ins.link)}" target="_blank" rel="noopener"`
        : `href="javascript:void(0)" onclick="openInsCodePopover(event, '${encName}')"`;
      const logoHtml = isCustom
        ? `<div class="ins-sidebar-logo" style="font-size:16px;">⭐</div>`
        : `<img class="ins-sidebar-logo" src="${ins.logoUrl}" alt="${safeName}" onerror="this.onerror=null; this.style.display='none'; if(this.nextElementSibling){this.nextElementSibling.style.opacity='1'; this.nextElementSibling.style.transform='none';}">`;
      groupHtml += `
        <div class="ins-sidebar-row">
          <a ${hrefAttr} class="ins-sidebar-item" title="${safeName} 전산 열기">
            ${logoHtml}
            <span class="ins-sidebar-text">${safeName}</span>
          </a>
          <button type="button" class="ins-key-btn ${hasCode ? 'saved' : 'empty'}" title="${hasCode ? safeName + ' 코드·비번 복사' : safeName + ' 코드 등록하기'}" onclick="openInsCodePopover(event, '${encName}')">🔑</button>
        </div>`;
    });
    return groupHtml;
  };

  const customItems = (typeof getInsCustomList === 'function' ? getInsCustomList() : [])
    .filter(c => c && (c.name || '').trim())
    .map(c => ({ name: c.name.trim(), link: normalizeInsLink(c.link) }));

  let html = `<button type="button" class="ins-code-cfg-btn" onclick="openInsCodeSettingsModal()">⚙ 코드·비번 설정${savedCnt ? ` (${savedCnt})` : ''}</button>`;
  html += renderGroup('손해보험', nonLife, false);
  html += renderGroup('생명보험', life, false);
  if (customItems.length > 0) {
    html += renderGroup('⭐ 직접 추가', customItems, true);
  }
  container.innerHTML = html;
}

function renderPortalWidget() {
  const container = document.getElementById('ins-portal-list');
  if (!container) return;

  const smartSolutions = [
    { name: '보험금 청구', emoji: '📄', action: 'openClaimPage()' },
    { name: '보장 브랜딩', emoji: '📊', action: 'openAnalysisPage()' }
  ];

  const officialPortals = [
    { name: '실손24', emoji: '🏥', link: 'https://www.silson24.or.kr/' },
    { name: '34개사 연락처', emoji: '📞', action: 'openInsurerContacts()' },
    { name: '보험개발원', emoji: '📈', link: 'https://www.kidi.or.kr' },
    { name: '보험연수원', emoji: '🎓', link: 'https://www.inbi.or.kr/' },
    { name: '손해보험협회', emoji: '☂️', link: 'https://www.knia.or.kr' },
    { name: '생명보험협회', emoji: '❤️', link: 'https://www.klia.or.kr' }
  ];

  const renderGroup = (title, items) => {
    let groupHtml = `<div class="ins-group-title">${title}</div>`;
    items.forEach((item) => {
      const isLink = !!item.link;
      groupHtml += `
        <a href="${isLink ? item.link : 'javascript:void(0)'}" ${isLink ? 'target="_blank"' : `onclick="${item.action}"`} class="ins-sidebar-item" title="${item.name}">
          <div class="ins-sidebar-logo">${item.emoji}</div>
          <span class="ins-sidebar-text">${item.name}</span>
        </a>`;
    });
    return groupHtml;
  };

  container.innerHTML = renderGroup('스마트 솔루션', smartSolutions) + renderGroup('공식 지원 포털', officialPortals);
}

function switchSidebarTab(tab) {
  const btnIns = document.getElementById('tabBtnIns');
  const btnPortal = document.getElementById('tabBtnPortal');
  const centerBadge = document.getElementById('centerBadge');
  const listIns = document.getElementById('ins-sidebar-list');
  const listPortal = document.getElementById('ins-portal-list');
  if (!listIns || !listPortal) return;

  if (tab === 'ins') {
    if (btnIns) btnIns.classList.add('active');
    if (btnPortal) btnPortal.classList.remove('active');
    if (centerBadge) centerBadge.innerHTML = '🔗';
    listPortal.style.display = 'none';
    listIns.style.display = 'flex';
    listIns.style.animation = 'slideDownFade 0.2s ease forwards';
  } else {
    if (btnPortal) btnPortal.classList.add('active');
    if (btnIns) btnIns.classList.remove('active');
    if (centerBadge) centerBadge.innerHTML = '⚡';
    listIns.style.display = 'none';
    listPortal.style.display = 'flex';
    listPortal.style.animation = 'slideDownFade 0.2s ease forwards';
  }
}
window.switchSidebarTab = switchSidebarTab;

function toggleSidebarTab() {
  const listPortal = document.getElementById('ins-portal-list');
  const isPortal = listPortal && listPortal.style.display !== 'none';
  switchSidebarTab(isPortal ? 'ins' : 'portal');
}
window.toggleSidebarTab = toggleSidebarTab;

function syncInsSidebarToViewport() {
  const sidebar = document.getElementById('ins-sidebar');
  if (!sidebar) return;
  if (window.innerWidth <= 900 || document.documentElement.classList.contains('is-mobile-device')) return;

  try {
    let parentWin = null;
    let frameEl = null;
    if (window.parent && window.parent !== window && window.frameElement) {
      parentWin = window.parent;
      frameEl = window.frameElement;
    }

    if (parentWin && frameEl) {
      const parentH = parentWin.innerHeight || window.innerHeight || 860;
      const headerEl = parentWin.document.getElementById('topGlobalNav');
      const headerH = headerEl ? Math.round(headerEl.getBoundingClientRect().height || 76) : 76;
      const usableH = Math.max(420, parentH - headerH - 28);
      const targetH = Math.max(420, Math.min(720, Math.round(usableH * 0.9)));

      const frameRect = frameEl.getBoundingClientRect();
      // 부모 화면 가시 영역 기준 상단 여백(항상 첫 화면 오른쪽 상단 정렬 + 스크롤 시 자연스럽게 추적)
      const visibleTopInIframe = Math.max(16, Math.round(headerH - frameRect.top + 16));
      const docH = Math.max(document.body.scrollHeight || 0, document.documentElement.scrollHeight || 0, targetH + 32);
      const maxTop = Math.max(16, docH - targetH - 16);
      const targetTop = Math.min(maxTop, visibleTopInIframe);

      sidebar.style.top = targetTop + 'px';
      sidebar.style.height = targetH + 'px';
      sidebar.style.transform = 'none';
      return;
    }
  } catch (_) {}

  // 단독 열람 폴백
  const fallbackH = Math.max(420, Math.min(720, Math.round((window.innerHeight - 32) * 0.9)));
  sidebar.style.top = '16px';
  sidebar.style.height = fallbackH + 'px';
  sidebar.style.transform = 'none';
}

function bindInsSidebarViewportSync() {
  if (window._insSidebarSyncBound) return;
  window._insSidebarSyncBound = true;
  let rafId = 0;
  const scheduleSync = () => {
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      syncInsSidebarToViewport();
    });
  };
  window.addEventListener('resize', scheduleSync, { passive: true });
  try {
    if (window.parent && window.parent !== window) {
      window.parent.addEventListener('scroll', scheduleSync, { passive: true });
      window.parent.addEventListener('resize', scheduleSync, { passive: true });
      const contentArea = window.parent.document.querySelector('.pb-content-area');
      if (contentArea) contentArea.addEventListener('scroll', scheduleSync, { passive: true });
    }
  } catch (_) {}
  syncInsSidebarToViewport();
  setTimeout(syncInsSidebarToViewport, 250);
  setTimeout(syncInsSidebarToViewport, 900);
}

function initSmartSidebar() {
  renderInsWidget();
  renderPortalWidget();
  switchSidebarTab('portal');
  bindInsSidebarViewportSync();
  syncInsSidebarToViewport();
}

function toggleWidget(show) {
  const sidebar = document.getElementById('ins-sidebar');
  if (sidebar) sidebar.style.display = show ? 'flex' : 'none';
}

// 스마트 퀵 바 즉각 실행 및 다중 생명주기 바인딩
try { initSmartSidebar(); } catch(e) {}
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initSmartSidebar);
}

// ==========================================
// 9. 초기화 및 이벤트 바인딩
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
  initSmartSidebar();
});

window.onload = function() {
  initSmartSidebar();
  initDashboard();
};
if (window.innerWidth <= 900) {
  setTimeout(sendResize, 150);
}



// ==========================================
// 10. 34개 보험사 고객센터 연락처 모달 기능
// ==========================================
const INSURER_CONTACTS_DATA = [
  // --- 손해보험 (13개) ---
  { name: '삼성화재', type: 'nonlife', phone: '1588-5114', logoUrl: '../assets/insurer_logos/samsungfire.png' },
  { name: '메리츠화재', type: 'nonlife', phone: '1566-7711', logoUrl: '../assets/insurer_logos/meritzfire.png' },
  { name: 'DB손해보험', type: 'nonlife', phone: '1588-0100', logoUrl: '../assets/insurer_logos/db_ins.png' },
  { name: 'KB손해보험', type: 'nonlife', phone: '1544-0114', logoUrl: '../assets/insurer_logos/kb_ins.png' },
  { name: '현대해상', type: 'nonlife', phone: '1588-5656', logoUrl: '../assets/insurer_logos/hyundai_marine.png' },
  { name: '한화손해보험', type: 'nonlife', phone: '1566-8000', logoUrl: '../assets/insurer_logos/hanwha_ins.png' },
  { name: '롯데손해보험', type: 'nonlife', phone: '1588-3344', logoUrl: '../assets/insurer_logos/lotte_ins.png' },
  { name: '흥국화재', type: 'nonlife', phone: '1688-1688', logoUrl: '../assets/insurer_logos/heungkuk_fire.png' },
  { name: '하나손해보험', type: 'nonlife', phone: '1566-3000', logoUrl: '../assets/insurer_logos/hana_ins.png' },
  { name: 'NH농협손해보험', type: 'nonlife', phone: '1644-9000', logoUrl: '../assets/insurer_logos/nh_fire.png' },
  { name: '라이나원(손보)', type: 'nonlife', phone: '1566-5800', logoUrl: '../assets/insurer_logos/lina_ins.png' },
  { name: 'AIG손해보험', type: 'nonlife', phone: '1544-2792', logoUrl: '../assets/insurer_logos/aig_ins.png' },
  { name: '예별손해보험', type: 'nonlife', phone: '1588-5959', logoUrl: './yb.png' },

  // --- 생명보험 (21개) ---
  { name: '한화생명', type: 'life', phone: '1588-6363', logoUrl: '../assets/insurer_logos/hanwha_life.png' },
  { name: '동양생명', type: 'life', phone: '1577-1004', logoUrl: '../assets/insurer_logos/dongyang_life.png' },
  { name: '교보생명', type: 'life', phone: '1588-1001', logoUrl: '../assets/insurer_logos/kyobo_life.png' },
  { name: '삼성생명', type: 'life', phone: '1588-3114', logoUrl: '../assets/insurer_logos/samsung_life.png' },
  { name: '라이나생명', type: 'life', phone: '1588-0058', logoUrl: '../assets/insurer_logos/lina_life.png' },
  { name: 'KDB생명', type: 'life', phone: '1588-4040', logoUrl: '../assets/insurer_logos/kdb_life.png' },
  { name: 'iM라이프', type: 'life', phone: '1588-4770', logoUrl: '../assets/insurer_logos/im_life.png' },
  { name: '미래에셋생명', type: 'life', phone: '1588-0220', logoUrl: '../assets/insurer_logos/miraeasset_life.png' },
  { name: '신한라이프', type: 'life', phone: '1588-5580', logoUrl: '../assets/insurer_logos/shinhan_life.png' },
  { name: 'KB라이프', type: 'life', phone: '1588-3374', logoUrl: '../assets/insurer_logos/kb_life.png' },
  { name: 'DB생명', type: 'life', phone: '1588-3131', logoUrl: '../assets/insurer_logos/db_life.png' },
  { name: '하나생명', type: 'life', phone: '1577-1112', logoUrl: '../assets/insurer_logos/hana_life.png' },
  { name: '흥국생명', type: 'life', phone: '1588-2288', logoUrl: '../assets/insurer_logos/heungkuk_life.png' },
  { name: 'ABL생명', type: 'life', phone: '1588-6500', logoUrl: '../assets/insurer_logos/abl_life.png' },
  { name: 'IBK연금보험', type: 'life', phone: '1577-4117', logoUrl: '../assets/insurer_logos/ibk_pension.png' },
  { name: 'NH농협생명', type: 'life', phone: '1544-4000', logoUrl: '../assets/insurer_logos/nh_life.png' },
  { name: 'MetLife', type: 'life', phone: '1588-9600', logoUrl: '../assets/insurer_logos/metlife.png' },
  { name: '처브라이프', type: 'life', phone: '1599-4600', logoUrl: '../assets/insurer_logos/chubb_life.png' },
  { name: '푸본현대생명', type: 'life', phone: '1577-3311', logoUrl: '../assets/insurer_logos/fubon_hyundai.png' },
  { name: 'BNP파리바카디프', type: 'life', phone: '1688-1118', logoUrl: '../assets/insurer_logos/cardif_life.png' },
  { name: 'AIA생명', type: 'life', phone: '1588-9898', logoUrl: '../assets/insurer_logos/aia_life.png' }
];

let currentContactTab = 'all';

function openInsurerContactsModal() {
  const modal = document.getElementById('insurerContactsModal');
  if (modal) {
    modal.scrollTop = 0;
    try { window.scrollTo({ top: 0, behavior: 'instant' }); } catch(e) {}
    if (window.parent && window.parent !== window) {
      try { window.parent.scrollTo({ top: 0, behavior: 'instant' }); } catch(e) {}
    }
    modal.style.display = 'flex';
    const input = document.getElementById('contactSearchInput');
    if (input) {
      input.value = '';
    }
    currentContactTab = 'all';
    document.querySelectorAll('.contact-tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === 'all');
    });
    filterContacts();
    setTimeout(() => {
      if (input) input.focus();
    }, 150);
  }
}

function closeInsurerContactsModal() {
  const modal = document.getElementById('insurerContactsModal');
  if (modal) {
    modal.style.display = 'none';
  }
}

function setContactTab(tab) {
  currentContactTab = tab;
  document.querySelectorAll('.contact-tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-tab') === tab);
  });
  filterContacts();
}

function filterContacts() {
  const input = document.getElementById('contactSearchInput');
  const query = (input ? input.value : '').trim().toLowerCase();
  const container = document.getElementById('insurerContactsList');
  const badge = document.getElementById('contactCountBadge');
  if (!container) return;

  const filtered = INSURER_CONTACTS_DATA.filter(item => {
    const matchTab = (currentContactTab === 'all') || (item.type === currentContactTab);
    if (!matchTab) return false;
    if (!query) return true;
    const cleanPhone = item.phone.replace(/[^0-9]/g, '');
    const cleanQuery = query.replace(/[^0-9]/g, '');
    const matchName = item.name.toLowerCase().includes(query);
    const matchPhone = item.phone.includes(query) || (cleanQuery && cleanPhone.includes(cleanQuery));
    return matchName || matchPhone;
  });

  if (badge) {
    badge.innerHTML = query || currentContactTab !== 'all'
      ? '조회 결과 <strong style="color:#0284c7;">' + filtered.length + '</strong> / 34개사'
      : '총 <strong style="color:#0284c7;">34</strong>개 보험사';
  }

  if (filtered.length === 0) {
    container.innerHTML = '<div style="grid-column: 1 / -1; text-align: center; padding: 45px 15px; color: #94a3b8;"><i class="fa-solid fa-magnifying-glass" style="font-size: 26px; margin-bottom: 8px; opacity: 0.5;"></i><p style="margin: 0; font-size: 13.5px; font-weight: 600;">일치하는 보험사 또는 전화번호가 없습니다.</p></div>';
    return;
  }

  container.innerHTML = filtered.map(item => {
    const badgeClass = item.type === 'nonlife' ? 'contact-badge-nonlife' : 'contact-badge-life';
    const typeLabel = item.type === 'nonlife' ? '손해보험' : '생명보험';
    return '<div class="contact-card-item">' +
      '<div class="contact-card-top">' +
        '<div class="contact-card-info">' +
          '<img class="contact-card-logo" src="' + item.logoUrl + '" alt="' + item.name + '" onerror="this.onerror=null; this.style.display=\'none\';">' +
          '<span class="contact-card-name">' + item.name + '</span>' +
        '</div>' +
        '<span class="' + badgeClass + '">' + typeLabel + '</span>' +
      '</div>' +
      '<div class="contact-card-bottom">' +
        '<div class="contact-phone-num">' + item.phone + '</div>' +
        '<div class="contact-actions">' +
          '<a href="tel:' + item.phone + '" class="btn-contact-action btn-contact-call" title="전화 걸기">' +
            '<i class="fa-solid fa-phone"></i> 통화' +
          '</a>' +
          '<button type="button" class="btn-contact-action btn-contact-copy" onclick="copyContactNumber(\'' + item.phone + '\', this)" title="번호 복사">' +
            '<i class="fa-regular fa-copy"></i> 복사' +
          '</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }).join('');
}

function copyContactNumber(num, btn) {
  if (!num) return;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(num).then(() => {
      showCopyFeedback(btn);
    }).catch(() => {
      fallbackCopy(num, btn);
    });
  } else {
    fallbackCopy(num, btn);
  }
}

function fallbackCopy(num, btn) {
  try {
    const ta = document.createElement('textarea');
    ta.value = num;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    showCopyFeedback(btn);
  } catch (e) {
    alert('전화번호: ' + num);
  }
}

function showCopyFeedback(btn) {
  const origHtml = btn.innerHTML;
  btn.innerHTML = '<i class="fa-solid fa-check" style="color:#059669;"></i> 복사됨!';
  btn.style.borderColor = '#10b981';
  btn.style.background = '#ecfdf5';
  btn.style.color = '#047857';
  setTimeout(() => {
    btn.innerHTML = origHtml;
    btn.style.borderColor = '';
    btn.style.background = '';
    btn.style.color = '';
  }, 1200);
}

// 모달 외부 클릭 & ESC 키 닫기 이벤트 등록
window.addEventListener('click', (e) => {
  const modal = document.getElementById('insurerContactsModal');
  if (e.target === modal) {
    closeInsurerContactsModal();
  }
  const dayModal = document.getElementById('dayDetailModal');
  if (e.target === dayModal) {
    closeDayDetailModal();
  }
  const dSyncModal = document.getElementById('dashboardSyncModal');
  if (e.target === dSyncModal) {
    closeDashboardCalendarSyncModal();
  }
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeInsurerContactsModal();
    closeDayDetailModal();
    closeDashboardCalendarSyncModal();
  }
});

// 전역 바인딩
window.openInsurerContactsModal = openInsurerContactsModal;
window.closeInsurerContactsModal = closeInsurerContactsModal;
window.openDayDetailModal = openDayDetailModal;
window.closeDayDetailModal = closeDayDetailModal;
window.setContactTab = setContactTab;
window.filterContacts = filterContacts;
window.copyContactNumber = copyContactNumber;

// ==========================================
// 7. 대시보드 고객 일정 캘린더 연동 엔진 (crmEventsList -> Google Calendar / .ics)
// ==========================================
const D_CALENDAR_NAME = 'Weracle CRM 고객알림';
const D_CALENDAR_DESC = '대시보드 고객 생일, 상령일, 만기/갱신, 보험 결제일 알림 전용 캘린더입니다. (체크 해제 시 언제든 숨길 수 있습니다)';

let dSyncState = {
  year: new Date().getFullYear(),
  month: new Date().getMonth() + 1,
  include: {
    bday: true,
    sang: true,
    expiry: true,
    pay: true
  },
  isSyncing: false
};

function getDashboardFilteredEvents() {
  if (!Array.isArray(crmEventsList) || crmEventsList.length === 0) return [];
  const targetYear = dSyncState.year;
  const targetMonthStr = String(dSyncState.month).padStart(2, '0');
  const targetPrefix = `${targetYear}-${targetMonthStr}`;

  return crmEventsList.filter(ev => {
    if (!ev || !ev.fullDate || !ev.fullDate.startsWith(targetPrefix)) return false;
    if (ev.type && !dSyncState.include[ev.type]) return false;
    return true;
  });
}

function updateDashboardSyncModalCounts() {
  const targetYear = dSyncState.year;
  const targetMonthStr = String(dSyncState.month).padStart(2, '0');
  const targetPrefix = `${targetYear}-${targetMonthStr}`;

  const monthEvents = (crmEventsList || []).filter(ev => ev && ev.fullDate && ev.fullDate.startsWith(targetPrefix));
  const bdayCount = monthEvents.filter(ev => ev.type === 'bday').length;
  const sangCount = monthEvents.filter(ev => ev.type === 'sang').length;
  const expiryCount = monthEvents.filter(ev => ev.type === 'expiry').length;
  const payCount = monthEvents.filter(ev => ev.type === 'pay').length;

  const activeEvents = getDashboardFilteredEvents();

  const labelEl = document.getElementById('dSyncCurrentMonthLabel');
  if (labelEl) labelEl.innerText = `${targetYear}년 ${dSyncState.month}월`;

  const bdayEl = document.getElementById('dSyncCountBirth');
  const sangEl = document.getElementById('dSyncCountSang');
  const expEl = document.getElementById('dSyncCountExpiry');
  const payEl = document.getElementById('dSyncCountPay');
  const totalEl = document.getElementById('dSyncTotalCountBadge');

  if (bdayEl) bdayEl.innerText = `${bdayCount}명`;
  if (sangEl) sangEl.innerText = `${sangCount}명`;
  if (expEl) expEl.innerText = `${expiryCount}건`;
  if (payEl) payEl.innerText = `${payCount}건`;
  if (totalEl) totalEl.innerText = `${activeEvents.length}`;
}

function openDashboardCalendarSyncModal() {
  if (typeof currentCalDate !== 'undefined' && currentCalDate instanceof Date) {
    dSyncState.year = currentCalDate.getFullYear();
    dSyncState.month = currentCalDate.getMonth() + 1;
  } else {
    dSyncState.year = new Date().getFullYear();
    dSyncState.month = new Date().getMonth() + 1;
  }

  dSyncState.include.bday = true;
  dSyncState.include.sang = true;
  dSyncState.include.expiry = true;
  dSyncState.include.pay = true;

  const cbBday = document.getElementById('dSyncCheckBirth');
  const cbSang = document.getElementById('dSyncCheckSang');
  const cbExp = document.getElementById('dSyncCheckExpiry');
  const cbPay = document.getElementById('dSyncCheckPay');
  if (cbBday) cbBday.checked = true;
  if (cbSang) cbSang.checked = true;
  if (cbExp) cbExp.checked = true;
  if (cbPay) cbPay.checked = true;

  updateDashboardSyncModalCounts();

  const modal = document.getElementById('dashboardSyncModal');
  if (modal) modal.style.display = 'flex';
}

function closeDashboardCalendarSyncModal() {
  const modal = document.getElementById('dashboardSyncModal');
  if (modal) modal.style.display = 'none';
}

function changeDashboardSyncMonth(delta) {
  let m = dSyncState.month + delta;
  let y = dSyncState.year;
  if (m < 1) { m = 12; y -= 1; }
  else if (m > 12) { m = 1; y += 1; }
  dSyncState.year = y;
  dSyncState.month = m;
  updateDashboardSyncModalCounts();
}

function toggleDashboardSyncCategory(cat, checked) {
  if (dSyncState.include.hasOwnProperty(cat)) {
    dSyncState.include[cat] = checked;
  }
  updateDashboardSyncModalCounts();
}

async function getDashboardAuthToken() {
  let tok = window.gToken || 
            localStorage.getItem('google_access_token') || 
            localStorage.getItem('g_access_token') || 
            (typeof parentProfile !== 'undefined' && parentProfile && parentProfile.google_access_token) || 
            '';
  if (!tok && window.parent && window.parent !== window) {
    try {
      if (typeof window.parent.ensureValidToken === 'function') {
        tok = await window.parent.ensureValidToken();
      }
    } catch(e) {}
  }
  return tok;
}

function addDaysToDateStr(dateStr, days) {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

async function findOrCreateDashboardSubCalendar(token) {
  try {
    const listRes = await fetch('https://www.googleapis.com/calendar/v3/users/me/calendarList', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (listRes.ok) {
      const listData = await listRes.json();
      const found = (listData.items || []).find(cal => cal.summary === D_CALENDAR_NAME || cal.summary === `[Weracle CRM] 고객알림`);
      if (found) return found.id;

      const createRes = await fetch('https://www.googleapis.com/calendar/v3/calendars', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          summary: D_CALENDAR_NAME,
          description: D_CALENDAR_DESC,
          timeZone: 'Asia/Seoul'
        })
      });
      if (createRes.ok) {
        const newCal = await createRes.json();
        return newCal.id;
      }
    }
  } catch(e) {
    console.warn("Sub-calendar check exception, falling back to primary:", e);
  }

  // 구글 OAuth 권한이 '기본 캘린더 일정(calendar.events)'만 허용되어 있거나 403인 경우,
  // 에러 없이 사용자의 기본 캘린더('primary')로 즉시 안전하게 폴백하여 동기화 진행!
  console.log("[Calendar Sync] Secondary calendar not accessible (403/restricted scope). Using 'primary' calendar.");
  return 'primary';
}

async function fetchSubCalendarExistingEvents(calendarId, token, targetYear, targetMonth) {
  let url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events?maxResults=2500&singleEvents=true`;
  if (calendarId === 'primary' && targetYear && targetMonth) {
    const y = parseInt(targetYear, 10);
    const m = parseInt(targetMonth, 10) - 1;
    const startIso = new Date(y, m, 1, 0, 0, 0).toISOString();
    const endIso = new Date(y, m + 1, 1, 23, 59, 59).toISOString();
    url += `&timeMin=${encodeURIComponent(startIso)}&timeMax=${encodeURIComponent(endIso)}`;
  }
  try {
    const res = await fetch(url, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) return [];
    const data = await res.json();
    return data.items || [];
  } catch(e) {
    return [];
  }
}

function downloadDashboardIcsNow() {
  const events = getDashboardFilteredEvents();
  if (events.length === 0) {
    alert('동기화할 대상 고객 일정이 없습니다. 다른 월을 선택하거나 포함 항목을 확인해주세요.');
    return;
  }

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Weracle CRM//Dashboard Alert Calendar//KO',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${D_CALENDAR_NAME}`,
    'X-WR-TIMEZONE:Asia/Seoul',
    `X-WR-CALDESC:${D_CALENDAR_DESC}`
  ];

  events.forEach((ev, idx) => {
    const uid = `weracle_dash_${idx}_${Date.now()}@weracle.com`;
    const dtstart = ev.fullDate.replace(/\D/g, '');
    const dtend = addDaysToDateStr(ev.fullDate, 1).replace(/\D/g, '');
    const summary = `${ev.title}${ev.phone ? ' - ' + ev.phone : ''}`;
    const desc = `[대시보드 고객 알림]\n• 고객명: ${ev.name}\n• 연락처: ${ev.phone || '-'}\n• 상품명: ${ev.prod || '-'}\n• 안내: ${ev.note || '-'}`;

    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${uid}`);
    lines.push(`DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z`);
    lines.push(`DTSTART;VALUE=DATE:${dtstart}`);
    lines.push(`DTEND;VALUE=DATE:${dtend}`);
    lines.push(`SUMMARY:${summary.replace(/,/g, '\\,')}`);
    lines.push(`DESCRIPTION:${desc.replace(/\n/g, '\\n')}`);
    lines.push('STATUS:CONFIRMED');

    lines.push('BEGIN:VALARM');
    lines.push('TRIGGER:-P1D');
    lines.push('ACTION:DISPLAY');
    lines.push(`DESCRIPTION:${summary.replace(/,/g, '\\,')}`);
    lines.push('END:VALARM');

    lines.push('END:VEVENT');
  });

  lines.push('END:VCALENDAR');
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const filename = `Weracle_고객일정_${dSyncState.year}년${dSyncState.month}월.ics`;
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

async function executeDashboardCalendarSync() {
  const events = getDashboardFilteredEvents();
  if (events.length === 0) {
    alert('선택된 월에 동기화할 대상 고객 일정이 없습니다.');
    return;
  }

  const token = await getDashboardAuthToken();
  if (!token) {
    const useIcs = confirm('구글 계정 연동 토큰을 확인할 수 없습니다.\n구글 권한 대신 [.ics 캘린더 파일]로 바로 다운로드하여 캘린더 앱에 등록하시겠습니까?');
    if (useIcs) downloadDashboardIcsNow();
    return;
  }

  const btn = document.getElementById('btnExecuteDashboardSync');
  const progContainer = document.getElementById('dSyncProgressContainer');
  const progBar = document.getElementById('dSyncProgressBar');
  const progText = document.getElementById('dSyncProgressStatusText');
  const progPercent = document.getElementById('dSyncProgressPercent');

  if (btn) btn.disabled = true;
  if (progContainer) progContainer.style.display = 'block';

  try {
    if (progText) progText.innerText = '캘린더 확인 중...';
    const calendarId = await findOrCreateDashboardSubCalendar(token);
    const isSubCal = (calendarId !== 'primary');

    if (progText) progText.innerText = '기존 등록된 일정 조회 중...';
    const existingEvents = await fetchSubCalendarExistingEvents(calendarId, token, dSyncState.year, dSyncState.month);
    const existingMap = new Map();
    existingEvents.forEach(e => {
      const privKey = e.extendedProperties?.private?.crmKey;
      if (privKey) existingMap.set(privKey, e.id);
      else if (e.summary && e.start?.date) {
        existingMap.set(`${e.summary}_${e.start.date}`, e.id);
      }
    });

    let syncedCount = 0;
    const total = events.length;

    for (let i = 0; i < total; i++) {
      const ev = events[i];
      if (progText) progText.innerText = `[${i + 1}/${total}] ${ev.title.slice(0, 20)}...`;
      const pct = Math.round(((i + 1) / total) * 100);
      if (progBar) progBar.style.width = pct + '%';
      if (progPercent) progPercent.innerText = pct + '%';

      let reminders = [{ method: 'popup', minutes: 540 }]; // 기본 당일 09시
      if (ev.type === 'sang') {
        reminders = [
          { method: 'popup', minutes: 10080 }, // 7일 전
          { method: 'popup', minutes: 4320 },  // 3일 전
          { method: 'popup', minutes: 540 }    // 당일 오전 9시
        ];
      } else if (ev.type === 'expiry') {
        reminders = [
          { method: 'popup', minutes: 43200 }, // 30일 전
          { method: 'popup', minutes: 20160 }, // 14일 전
          { method: 'popup', minutes: 4320 },  // 3일 전
          { method: 'popup', minutes: 540 }    // 당일 오전 9시
        ];
      } else if (ev.type === 'pay') {
        reminders = [
          { method: 'popup', minutes: 1440 }, // 1일 전
          { method: 'popup', minutes: 540 }   // 당일 오전 9시
        ];
      }

      const crmKey = `${ev.type}_${ev.name}_${ev.fullDate}_${ev.phone || ''}`;
      const prefix = isSubCal ? '' : '[위라클] ';
      const summaryText = `${prefix}${ev.title}${ev.phone ? ' - ' + ev.phone : ''}`;
      const payload = {
        summary: summaryText,
        description: `[대시보드 고객 알림]\n• 고객명: ${ev.name}\n• 연락처: ${ev.phone || '-'}\n• 상품명: ${ev.prod || '-'}\n• 세부내용: ${ev.note || '-'}`,
        start: { date: ev.fullDate },
        end: { date: addDaysToDateStr(ev.fullDate, 1) },
        reminders: {
          useDefault: false,
          overrides: reminders
        },
        extendedProperties: {
          private: {
            crmKey: crmKey
          }
        }
      };

      const existingEventId = existingMap.get(crmKey) || existingMap.get(`${summaryText}_${ev.fullDate}`) || existingMap.get(`${ev.title}_${ev.fullDate}`);
      let evUrl = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events`;
      let method = 'POST';

      if (existingEventId) {
        evUrl += `/${existingEventId}`;
        method = 'PUT';
      }

      try {
        const resp = await fetch(evUrl, {
          method: method,
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload)
        });
        if (resp.ok) {
          syncedCount++;
        } else {
          console.warn('Single event sync error:', resp.status, ev.title);
        }
      } catch(netErr) {
        console.warn('Dashboard single event sync fail:', ev.title, netErr);
      }
    }

    if (progText) progText.innerText = `동기화 완료! (총 ${syncedCount}개 일정)`;
    if (progBar) progBar.style.width = '100%';
    if (progPercent) progPercent.innerText = '100%';

    if (isSubCal) {
      alert(`✅ [${D_CALENDAR_NAME}] 전용 캘린더에 총 ${syncedCount}개의 일정이 성공적으로 등록되었습니다!\n\n구글 캘린더나 스마트폰 캘린더 앱에서 '[${D_CALENDAR_NAME}]' 체크박스를 끄면 언제든 숨길 수 있습니다.`);
    } else {
      alert(`✅ 구글 캘린더에 총 ${syncedCount}개의 고객 일정이 성공적으로 등록되었습니다!\n\n※ 기본 캘린더에 '[위라클]' 태그와 함께 스마트폰 알림이 자동 등록되었습니다.\n(체크박스로 켜고 끌 수 있는 전용 보조 캘린더 생성을 원하실 경우, 추후 구글 연동 권한 갱신 시 자동 지원됩니다.)`);
    }

    closeDashboardCalendarSyncModal();
    if (typeof fetchGoogleCalendarEvents === 'function') {
      fetchGoogleCalendarEvents();
    }
  } catch(err) {
    console.error('Dashboard calendar sync error:', err);
    alert('캘린더 동기화 중 오류가 발생했습니다: ' + (err.message || err));
  } finally {
    if (btn) btn.disabled = false;
    if (progContainer) progContainer.style.display = 'none';
  }
}

function isDashboardCustomerEvent(item) {
  if (!item) return false;
  // 1. 설명에 [대시보드 고객 알림] 명시
  if (item.description && item.description.includes('[대시보드 고객 알림]')) return true;
  // 2. private 속성에 crmKey 명시
  if (item.extendedProperties && item.extendedProperties.private && item.extendedProperties.private.crmKey) return true;
  // 3. 제목이 [위라클] 로 시작하고 고객 알림 카테고리 포함
  if (item.summary && item.summary.startsWith('[위라클]') && 
      (item.summary.includes('생일') || item.summary.includes('상령일') || item.summary.includes('만기') || item.summary.includes('결제일'))) {
    return true;
  }
  return false;
}

async function deleteSyncedDashboardEvents() {
  const token = await getDashboardAuthToken();
  if (!token) {
    alert('구글 계정 연동 토큰이 확인되지 않습니다.\n대시보드 상단의 [구글 캘린더 연동하기] 버튼을 먼저 눌러 로그인한 후 다시 시도해주세요.');
    return;
  }

  const btnCancel = document.getElementById('btnCancelDashboardSync');
  const btnSync = document.getElementById('btnExecuteDashboardSync');
  const progContainer = document.getElementById('dSyncProgressContainer');
  const progBar = document.getElementById('dSyncProgressBar');
  const progText = document.getElementById('dSyncProgressStatusText');
  const progPercent = document.getElementById('dSyncProgressPercent');

  const confirmMsg = 
    '현재 연동된 구글 캘린더에서 대시보드가 전송한 고객 일정([대시보드 고객 알림])만 조회하여 안전하게 일괄 삭제합니다.\n\n' +
    '※ 위라클 파트너스 공식 일정이나 개인 일정은 절대 삭제되지 않고 100% 안전하게 유지됩니다.\n\n' +
    '대시보드 전송 일정 일괄 취소 및 삭제를 진행하시겠습니까?';

  if (!confirm(confirmMsg)) return;

  if (btnCancel) btnCancel.disabled = true;
  if (btnSync) btnSync.disabled = true;
  if (progContainer) progContainer.style.display = 'block';

  try {
    if (progText) progText.innerText = '캘린더 목록 확인 중...';
    if (progBar) progBar.style.width = '10%';
    if (progPercent) progPercent.innerText = '10%';

    // 대상 캘린더 수집 (기본 캘린더 primary 및 보조 캘린더)
    let calendarIds = ['primary'];
    try {
      const listRes = await fetch('https://www.googleapis.com/calendar/v3/users/me/calendarList', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (listRes.ok) {
        const listData = await listRes.json();
        const found = (listData.items || []).filter(cal => 
          cal.summary === D_CALENDAR_NAME || 
          cal.summary === '[Weracle CRM] 고객알림' ||
          (cal.summary && cal.summary.includes('Weracle CRM'))
        );
        found.forEach(cal => {
          if (cal.id && !calendarIds.includes(cal.id)) {
            calendarIds.push(cal.id);
          }
        });
      }
    } catch(e) {
      console.warn('Sub-calendar search error:', e);
    }

    if (progText) progText.innerText = '대시보드 전송 고객 일정 검색 중...';
    if (progBar) progBar.style.width = '20%';
    if (progPercent) progPercent.innerText = '20%';

    let eventsToDelete = [];
    const seenEventKeys = new Set();

    for (const calId of calendarIds) {
      // 1. Google Calendar API search query '대시보드 고객 알림'
      try {
        let qUrl = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calId)}/events?q=${encodeURIComponent('대시보드 고객 알림')}&maxResults=2500&singleEvents=true`;
        const qRes = await fetch(qUrl, { headers: { 'Authorization': `Bearer ${token}` } });
        if (qRes.ok) {
          const qData = await qRes.json();
          (qData.items || []).forEach(item => {
            if (item.id && !seenEventKeys.has(`${calId}_${item.id}`)) {
              if (isDashboardCustomerEvent(item)) {
                seenEventKeys.add(`${calId}_${item.id}`);
                eventsToDelete.push({ calId, id: item.id, summary: item.summary });
              }
            }
          });
        }
      } catch(e) {
        console.warn('Query search failed:', e);
      }

      // 2. 전체 일정 리스트 조회 (최대 2500개)로 혹시 쿼리에서 누락된 crmKey 일정까지 교차 확인
      try {
        let listUrl = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calId)}/events?maxResults=2500&singleEvents=true`;
        const listRes = await fetch(listUrl, { headers: { 'Authorization': `Bearer ${token}` } });
        if (listRes.ok) {
          const listData = await listRes.json();
          (listData.items || []).forEach(item => {
            if (item.id && !seenEventKeys.has(`${calId}_${item.id}`)) {
              if (isDashboardCustomerEvent(item)) {
                seenEventKeys.add(`${calId}_${item.id}`);
                eventsToDelete.push({ calId, id: item.id, summary: item.summary });
              }
            }
          });
        }
      } catch(e) {
        console.warn('List search failed:', e);
      }
    }

    if (eventsToDelete.length === 0) {
      alert('현재 캘린더에서 대시보드가 전송한 고객 일정이 발견되지 않았습니다.\n(이미 삭제되었거나 등록된 고객 일정이 없습니다.)');
      return;
    }

    const total = eventsToDelete.length;
    const finalConfirm = confirm(
      `대시보드에서 전송된 고객 일정 총 ${total}건이 발견되었습니다.\n\n` +
      `해당 ${total}건을 구글 캘린더에서 모두 삭제하시겠습니까?\n` +
      `※ 위라클 파트너스 공식 일정은 안전하게 유지됩니다.`
    );
    if (!finalConfirm) return;

    let deletedCount = 0;
    for (let i = 0; i < total; i++) {
      const target = eventsToDelete[i];
      if (progText) progText.innerText = `[삭제 진행 중 ${i + 1}/${total}] ${(target.summary || '').slice(0, 20)}...`;
      const pct = Math.round(((i + 1) / total) * 100);
      if (progBar) progBar.style.width = pct + '%';
      if (progPercent) progPercent.innerText = pct + '%';

      try {
        const delRes = await fetch(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(target.calId)}/events/${encodeURIComponent(target.id)}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (delRes.ok || delRes.status === 204 || delRes.status === 404 || delRes.status === 410) {
          deletedCount++;
        }
      } catch(e) {
        console.warn('Failed to delete event:', target.id, e);
      }
    }

    if (progText) progText.innerText = `일괄 삭제 완료! (총 ${deletedCount}건)`;
    if (progBar) progBar.style.width = '100%';
    if (progPercent) progPercent.innerText = '100%';

    alert(`총 ${deletedCount}건의 대시보드 고객 일정이 성공적으로 삭제되었습니다!\n\n위라클 파트너스 공식 일정은 안전하게 보존되었습니다.`);

    closeDashboardCalendarSyncModal();
    if (typeof fetchGoogleCalendarEvents === 'function') {
      fetchGoogleCalendarEvents();
    }
  } catch(err) {
    console.error('deleteSyncedDashboardEvents error:', err);
    alert('일정 삭제 처리 중 오류가 발생했습니다: ' + (err.message || err));
  } finally {
    if (btnCancel) btnCancel.disabled = false;
    if (btnSync) btnSync.disabled = false;
    if (progContainer) progContainer.style.display = 'none';
  }
}

window.openDashboardCalendarSyncModal = openDashboardCalendarSyncModal;
window.closeDashboardCalendarSyncModal = closeDashboardCalendarSyncModal;
window.changeDashboardSyncMonth = changeDashboardSyncMonth;
window.toggleDashboardSyncCategory = toggleDashboardSyncCategory;
window.executeDashboardCalendarSync = executeDashboardCalendarSync;
window.downloadDashboardIcsNow = downloadDashboardIcsNow;
window.deleteSyncedDashboardEvents = deleteSyncedDashboardEvents;
window.isDashboardCustomerEvent = isDashboardCustomerEvent;

// ============================================================================
// [2026-12-10] 위라클랩 홈 리뉴얼 엔진 (V5 미니달력 · 만남 일정 · 자주 쓰는 기능 · 업무 10개 · 모바일 M1)
// ============================================================================
window.selectedCalDate = formatYMD(new Date());
let currentMeetingFilter = 'upcoming';
let currentMobileHomeTab = 'cal';
let currentMobilePortalTab = 'portal';
let _homeWorkspaceLoadedUid = '__init__';
let _homeQuickLinks = ['crm', 'bojang', 'claim', 'target', 'strategy', 'card'];
let _homeTodoList = [];
let _favDraftSelection = [];

const HOME_MAX_FAVS = 6;
const HOME_MAX_TODOS = 10;
const HOME_TODO_DONE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 완료(체크)된 업무 7일 보관 후 자동 삭제

const HOME_MENU_CATALOG = [
  { id: 'crm', icon: '👥', bg: '#e0f2fe', label: '고객관리', tab: '고객관리', sub: '고객관리', url: 'contacts/contacts.html?v=20261217_v14' },
  { id: 'contacts', icon: '📋', bg: '#ecfdf5', label: '계약 고객관리', tab: '고객관리', sub: '고객관리', url: 'crm/crm_test.html?v=20261217_v14' },
  { id: 'bojang', icon: '📋', bg: '#ede9fe', label: '보장 리포트', tab: '고객관리', sub: '보장리포트', url: 'bojang/bojang.html?v=20261212_canon1' },
  { id: 'claim', icon: '🧾', bg: '#dcfce7', label: '보험금 청구', tab: '고객관리', sub: '보험금 청구', url: 'claim/claim.html?v=20261124_storage_direct_v2' },
  { id: 'target', icon: '🎯', bg: '#ffe4e6', label: '타겟 관리', tab: '고객관리', sub: '타겟 관리', url: 'target/target.html?v=20261210_noup1' },
  { id: 'strategy', icon: '🚀', bg: '#fef3c7', label: '전략 플랜', tab: '고객관리', sub: '전략 플랜', url: 'strategy/strategy_plan.html?v=20261210_noup1' },
  { id: 'card', icon: '🪪', bg: '#ccfbf1', label: '디지털 명함', tab: '브랜딩', sub: '디지털 명함', url: 'card/card_edit.html' },
  { id: 'news', icon: '📰', bg: '#e0f2fe', label: '영업 소식지', tab: '보험인사이트', sub: '영업 소식지', url: 'insight/insight_news_v4.html?v=20261212_mob1' },
  { id: 'compare', icon: '📊', bg: '#e0e7ff', label: '한장 비교표', tab: '보험인사이트', sub: '한장 비교표', url: 'insight/insight_compare_v2.html?v=V20261102_2' },
  { id: 'video', icon: '🎬', bg: '#fee2e2', label: '보험 영상', tab: '보험인사이트', sub: '보험 영상', url: 'insight/video.html?v=20261212_mob1' },
  { id: 'underwriting', icon: '🩺', bg: '#ecfdf5', label: '언더라이팅', tab: '고객관리', sub: '언더라이팅', url: 'underwriting/underwriting.html?v=20261124_2' },
  { id: 'hiddenclaim', icon: '🔎', bg: '#fef9c3', label: '숨은보험금찾기', tab: '고객관리', sub: '숨은보험금찾기', url: '/final/hiddenclaim/hiddenclaim.html?v=20261212_mob1' },
  { id: 'studio', icon: '🎨', bg: '#fce7f3', label: '디자인 스튜디오', tab: '업무도구함', sub: '디자인 스튜디오', url: 'studio/studio.html?v=20261209_v6' },
  { id: 'direct_send', icon: '📤', bg: '#e0f2fe', label: '이미지 전송', tab: '업무도구함', sub: '이미지 전송', url: 'direct_send/direct_send.html?v=20261217_v1' },
  { id: 'sender_download', icon: '⬇️', bg: '#e0f2fe', label: '전송프로그램', tab: '업무도구함', sub: '전송프로그램', url: 'strategy/sender_download.html?v=20261212_v1' },
  { id: 'branding', icon: '💎', bg: '#f3e8ff', label: '위라클 브랜딩', tab: '브랜딩', sub: '위라클 브랜딩', url: 'branding/branding.html?v=20261208_v2' },
  { id: 'market', icon: '🛍', bg: '#ffedd5', label: '브랜딩 마켓', tab: '브랜딩', sub: '브랜딩 마켓', url: 'branding/market.html?v=20261209_pg1' },
  { id: 'ads', icon: '📣', bg: '#ede9fe', label: '광고관리', tab: '광고관리', sub: '광고관리', url: 'meta_ads.html' },
  { id: 'landing', icon: '📝', bg: '#e0f2fe', label: '신청 랜딩페이지', tab: '광고관리', sub: '신청 랜딩페이지', url: 'sns_apply.html' },
  { id: 'dailynews', icon: '☀', bg: '#fef3c7', label: '데일리 뉴스', tab: '영업전략', sub: '데일리 뉴스', url: 'branding/dailynews.html?v=20261212_mob1' },
  { id: 'partners', icon: '👑', bg: '#eef2ff', label: '파트너스', tab: '위라클', sub: '파트너스', url: 'management/management.html' }
];

function getHomeUserId(userOverride, profileOverride) {
  const u = userOverride || getParentProp('currentUser') || window.currentUser;
  const p = profileOverride || getParentProp('currentProfile') || window.currentProfile;
  return (u && u.id) || (p && p.id) || '';
}

function getParentSbClient() {
  return getParentProp('sb') || window.sb || null;
}

// ------------------------------------------------------------
// 1. V5 미니달력 + 하단 선택 날짜 일정 리스트
// ------------------------------------------------------------
function getFilteredDayEvents(ymd) {
  const dayGoogle = agentEvents.filter(e => e.fullDate === ymd);
  const dayCrm = crmEventsList.filter(e => e.fullDate === ymd);
  const list = [];

  if (activeFilter === 'all' || activeFilter === 'google') {
    // 구글 개인 일정 중 (미팅) 제외 항목만 표시 — (미팅)은 중앙 만남 공간 전용!
    dayGoogle.filter(e => !e.isShared && !isMeetingEventObj(e)).forEach(e => {
      list.push({
        isGoogle: true,
        color: '#10b981',
        tag: e.timeText || (e.isAllDay ? '종일' : '내일정'),
        title: e.name,
        sub: e.description || '구글 캘린더 일정',
        raw: e
      });
    });
  }
  if (activeFilter === 'all' || activeFilter === 'weracle') {
    dayGoogle.filter(e => e.isShared).forEach(e => {
      list.push({
        isGoogle: true,
        isShared: true,
        color: '#6366f1',
        tag: e.timeText || '위라클',
        title: e.name,
        sub: e.description || '위라클 공식 일정',
        raw: e
      });
    });
  }
  if (activeFilter === 'all' || ['bday', 'sang', 'expiry', 'pay'].includes(activeFilter)) {
    const colorMap = { bday: '#f43f5e', sang: '#6366f1', expiry: '#f59e0b', pay: '#0284c7' };
    const tagMap = { bday: '생일', sang: '상령일', expiry: '만기', pay: '결제일' };
    dayCrm
      .filter(e => activeFilter === 'all' || e.type === activeFilter)
      .forEach(e => {
        list.push({
          isGoogle: false,
          type: e.type,
          color: colorMap[e.type] || '#0284c7',
          tag: tagMap[e.type] || '고객',
          title: `${e.name} 고객님`,
          sub: [e.phone, e.prod].filter(Boolean).join(' · ') || 'CRM 고객 일정',
          raw: e
        });
      });
  }
  return list;
}

function renderV5MiniCalendar() {
  const gridEl = originalGetElementById('whMiniCalGrid');
  if (!gridEl) return;

  const curYear = currentCalDate.getFullYear();
  const curMonth = currentCalDate.getMonth();
  const todayStr = formatYMD(new Date());
  if (!window.selectedCalDate) window.selectedCalDate = todayStr;

  const periodText = originalGetElementById('cal-period-text');
  if (periodText) {
    periodText.innerText = `${curYear}년 ${curMonth + 1}월`;
  }

  const firstDayObj = new Date(curYear, curMonth, 1);
  const lastDayObj = new Date(curYear, curMonth + 1, 0);
  const firstDow = firstDayObj.getDay();
  const daysInMonth = lastDayObj.getDate();
  const prevLastDay = new Date(curYear, curMonth, 0).getDate();

  const cells = [];
  for (let i = firstDow - 1; i >= 0; i--) {
    const dNum = prevLastDay - i;
    const dObj = new Date(curYear, curMonth - 1, dNum);
    cells.push({ dateNum: dNum, ymd: formatYMD(dObj), inMonth: false });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const dObj = new Date(curYear, curMonth, d);
    cells.push({ dateNum: d, ymd: formatYMD(dObj), inMonth: true });
  }
  const rem = (7 - (cells.length % 7)) % 7;
  for (let d = 1; d <= rem; d++) {
    const dObj = new Date(curYear, curMonth + 1, d);
    cells.push({ dateNum: d, ymd: formatYMD(dObj), inMonth: false });
  }

  // 당월 날짜 기준 필터 카운트 계산
  const monthOnlyDates = cells.filter(c => c.inMonth).map(c => c.ymd);
  updateFilterCounts(monthOnlyDates);

  const countAllEl = originalGetElementById('count-all');
  const totalBadgeEl = originalGetElementById('whCalTotalCount');
  if (totalBadgeEl && countAllEl) {
    totalBadgeEl.innerText = `(${countAllEl.innerText}건)`;
  }

  // 날짜별 도트 색 맵 생성 (최대 3개 도트)
  const dotsByDate = {};
  const addDot = (ymd, color) => {
    if (!dotsByDate[ymd]) dotsByDate[ymd] = [];
    if (!dotsByDate[ymd].includes(color) && dotsByDate[ymd].length < 3) {
      dotsByDate[ymd].push(color);
    }
  };
  agentEvents.forEach(e => {
    if (!e.fullDate) return;
    if (!e.isShared && isMeetingEventObj(e)) return; // (미팅) 일정은 중앙 만남 공간 전용 — 왼쪽 달력 도트 제외
    if (activeFilter === 'all' || (activeFilter === 'google' && !e.isShared) || (activeFilter === 'weracle' && e.isShared)) {
      addDot(e.fullDate, e.isShared ? '#6366f1' : '#10b981');
    }
  });
  const crmDotColor = { bday: '#f43f5e', sang: '#6366f1', expiry: '#f59e0b', pay: '#0284c7' };
  crmEventsList.forEach(e => {
    if (!e.fullDate) return;
    if (activeFilter === 'all' || activeFilter === e.type) {
      addDot(e.fullDate, crmDotColor[e.type] || '#0284c7');
    }
  });

  gridEl.innerHTML = cells.map(c => {
    const isToday = c.ymd === todayStr;
    const isSel = c.ymd === window.selectedCalDate;
    const dots = dotsByDate[c.ymd] || [];
    const cls = [
      'wh-mcal-cell',
      !c.inMonth ? 'other-month' : '',
      isToday ? 'is-today' : '',
      isSel ? 'is-selected' : ''
    ].filter(Boolean).join(' ');
    const dotsHtml = dots.length
      ? `<span class="wh-mcal-dots">${dots.map(col => `<span class="wh-mcal-dot" style="background:${col};"></span>`).join('')}</span>`
      : '';
    return `<button type="button" class="${cls}" onclick="selectCalendarDate('${c.ymd}')"><span>${c.dateNum}</span>${dotsHtml}</button>`;
  }).join('');

  renderSelectedDayList();
}

function selectCalendarDate(ymd) {
  if (!ymd) return;
  window.selectedCalDate = ymd;
  const parts = ymd.split('-').map(Number);
  if (parts.length === 3) {
    if (parts[0] !== currentCalDate.getFullYear() || (parts[1] - 1) !== currentCalDate.getMonth()) {
      currentCalDate = new Date(parts[0], parts[1] - 1, 1);
      fetchGoogleCalendarEvents();
    }
  }
  renderV5MiniCalendar();
}

function renderSelectedDayList() {
  const headEl = originalGetElementById('whSelectedDayHeader');
  const cntEl = originalGetElementById('whSelectedDayCount');
  const listEl = originalGetElementById('whSelectedDayList');
  if (!listEl) return;

  const ymd = window.selectedCalDate || formatYMD(new Date());
  const todayStr = formatYMD(new Date());
  const parts = ymd.split('-').map(Number);
  const dObj = new Date(parts[0], parts[1] - 1, parts[2]);
  const dow = ['일', '월', '화', '수', '목', '금', '토'][dObj.getDay()];

  if (headEl) {
    headEl.innerText = `${parts[1]}월 ${parts[2]}일 (${dow})${ymd === todayStr ? ' · 오늘' : ' 선택됨'}`;
  }

  const items = getFilteredDayEvents(ymd);
  if (cntEl) cntEl.innerText = `${items.length}건`;

  if (items.length === 0) {
    const label = activeFilter === 'all' ? '등록된 일정이 없습니다.' : `'${getFilterKoreanName(activeFilter)}' 일정이 없습니다.`;
    listEl.innerHTML = `<div class="wh-day-empty">${escapeHtml(label)}</div>`;
    return;
  }

  listEl.innerHTML = items.map(item => {
    if (item.isGoogle) {
      const e = item.raw;
      return `
        <div class="wh-day-item" onclick="openGoogleEventDetail('${escapeJs(e.id)}')">
          <span class="wh-day-dot" style="background:${item.color};"></span>
          <div class="wh-day-info">
            <div class="wh-day-row1">
              <span class="wh-day-tag" style="color:${item.color};">${escapeHtml(item.tag)}</span>
              <span class="wh-day-name">${escapeHtml(item.title)}</span>
            </div>
            <div class="wh-day-sub">${escapeHtml(item.sub)}</div>
          </div>
          <span class="wh-day-act">상세</span>
        </div>`;
    } else {
      const e = item.raw;
      const actBtn = e.phone
        ? `<a href="tel:${escapeHtml(e.phone)}" class="wh-day-act" onclick="event.stopPropagation()">전화</a>`
        : `<span class="wh-day-act">확인</span>`;
      return `
        <div class="wh-day-item" onclick="openCrmEventDetail('${escapeJs(e.type)}','${escapeJs(e.name)}','${escapeJs(e.phone)}','${escapeJs(e.prod)}','${escapeJs(e.note)}','${escapeJs(ymd)}')">
          <span class="wh-day-dot" style="background:${item.color};"></span>
          <div class="wh-day-info">
            <div class="wh-day-row1">
              <span class="wh-day-tag" style="color:${item.color};">${escapeHtml(item.tag)}</span>
              <span class="wh-day-name">${escapeHtml(item.title)}</span>
            </div>
            <div class="wh-day-sub">${escapeHtml(item.sub)}</div>
          </div>
          ${actBtn}
        </div>`;
    }
  }).join('');
}

function openScheduleModalForSelectedDate(mode) {
  openScheduleModalForDate(window.selectedCalDate || formatYMD(new Date()), mode || 'general');
}

function openBigCalendarModal() {
  const modal = originalGetElementById('bigCalendarModal');
  if (!modal) return;
  modal.style.display = 'flex';
  renderV3Calendar();
}

function closeBigCalendarModal() {
  const modal = originalGetElementById('bigCalendarModal');
  if (modal) modal.style.display = 'none';
}

// ------------------------------------------------------------
// 2. 🤝 만남 일정 (구글 캘린더 'ㅇㅇㅇ(미팅)' 전용 · 왼쪽 달력 비노출)
// ------------------------------------------------------------
function findCrmPhoneByName(rawName) {
  const clean = String(rawName || '').replace(/\(미팅\)\s*$/g, '').replace(/\s*고객님?\s*$/g, '').trim();
  if (!clean || !Array.isArray(crmData) || crmData.length === 0) return '';
  const hit = crmData.find(c => {
    const nm = String(c['고객명'] || c['성명'] || c['대표자명'] || c['상호명'] || '').trim();
    return nm && nm === clean;
  });
  if (!hit) return '';
  return String(hit['연락처'] || hit['폰번호'] || hit['휴대폰'] || hit['전화번호'] || '').trim();
}

function setMeetingFilter(mode) {
  currentMeetingFilter = mode || 'upcoming';
  document.querySelectorAll('.wh-mchip').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-mfilter') === currentMeetingFilter);
  });
  renderMeetingList();
}

function renderMeetingList() {
  const listEl = originalGetElementById('whMeetList');
  const badgeEl = originalGetElementById('whMeetBadge');
  const todayCntEl = originalGetElementById('whMeetTodayCnt');
  const weekCntEl = originalGetElementById('whMeetWeekCnt');
  const mobCntEl = originalGetElementById('whMobMeetCnt');
  if (!listEl) return;

  const today = new Date();
  const todayStr = formatYMD(today);
  const weekEnd = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 6);
  const weekEndStr = formatYMD(weekEnd);
  const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  const tomorrowStr = formatYMD(tomorrow);

  // [전용 분리] 중앙 만남 일정 전용 배열(upcomingMeetingEvents) 우선 사용
  // 왼쪽 미니달력을 다른 달로 이동해도 다가오는 고객 만남이 사라지지 않음!
  const mergedMap = new Map();
  const baseSource = upcomingMeetingEvents.length > 0 ? upcomingMeetingEvents : agentEvents;
  baseSource.forEach(e => {
    if (!e || e.isShared || !isMeetingEventObj(e) || !e.fullDate) return;
    if (e.fullDate >= todayStr && !mergedMap.has(e.id)) {
      mergedMap.set(e.id, e);
    }
  });
  // 방금 추가한 임시 미팅(_pendingSync)이나 agentEvents에만 있는 당월 이후 미팅도 안전하게 병합
  agentEvents.forEach(e => {
    if (!e || e.isShared || !isMeetingEventObj(e) || !e.fullDate) return;
    if (e.fullDate >= todayStr && !mergedMap.has(e.id)) {
      mergedMap.set(e.id, e);
    }
  });
  const meetings = Array.from(mergedMap.values()).sort((a, b) => (a.startStr || '').localeCompare(b.startStr || ''));
  const upcomingAll = meetings;
  const todayOnly = meetings.filter(e => e.fullDate === todayStr);
  const weekOnly = meetings.filter(e => e.fullDate >= todayStr && e.fullDate <= weekEndStr);

  if (todayCntEl) todayCntEl.innerText = String(todayOnly.length);
  if (weekCntEl) weekCntEl.innerText = String(weekOnly.length);
  if (mobCntEl) mobCntEl.innerText = String(upcomingAll.length);
  if (badgeEl) {
    badgeEl.innerText = window.gToken ? `구글 연동 · ${upcomingAll.length}건` : '구글 미연동';
  }

  let targetList = upcomingAll;
  if (currentMeetingFilter === 'today') targetList = todayOnly;
  else if (currentMeetingFilter === 'week') targetList = weekOnly;

  if (!window.gToken) {
    listEl.innerHTML = `
      <div class="wh-day-empty" style="padding:32px 14px;">
        <div style="font-size:22px; margin-bottom:6px;">🤝</div>
        <div style="color:#334155; font-weight:800; margin-bottom:4px;">구글 캘린더를 연동해보세요</div>
        <div style="font-size:11px; color:#64748b; margin-bottom:12px;">대시보드에서 추가한 <b>ㅇㅇㅇ(미팅)</b> 고객 만남이 구글 캘린더에 저장되어 이곳에만 깔끔히 정리됩니다.</div>
        <button type="button" class="wh-add-mini-btn" onclick="handleGoogleSyncClick()">구글 캘린더 연동하기</button>
      </div>`;
    return;
  }

  if (targetList.length === 0) {
    const emptyLabel = currentMeetingFilter === 'today' ? '오늘 예정된 고객 만남이 없습니다.' : '다가오는 고객 만남이 없습니다.';
    listEl.innerHTML = `
      <div class="wh-day-empty" style="padding:32px 14px;">
        <div style="margin-bottom:6px; font-weight:700; color:#334155;">${emptyLabel}</div>
        <div style="font-size:11px; color:#64748b; margin-bottom:12px;">[+ 만남 추가]로 등록하면 구글 캘린더에 <b>ㅇㅇㅇ(미팅)</b>으로 저장되어 왼쪽 달력과 겹치지 않고 여기만 표시됩니다.</div>
        <button type="button" class="wh-add-mini-btn" onclick="openScheduleModalMode('meeting')">+ 새 만남 추가</button>
      </div>`;
    return;
  }

  const dowNames = ['일', '월', '화', '수', '목', '금', '토'];
  listEl.innerHTML = targetList.slice(0, 15).map(e => {
    const isToday = e.fullDate === todayStr;
    const isTmrw = e.fullDate === tomorrowStr;
    const p = e.fullDate.split('-').map(Number);
    const dObj = new Date(p[0], p[1] - 1, p[2]);
    const dayPrefix = isToday ? '오늘' : (isTmrw ? '내일' : `${p[1]}/${p[2]} (${dowNames[dObj.getDay()]})`);
    const timeLabel = e.timeText ? `${dayPrefix} ${e.timeText}` : `${dayPrefix} (종일)`;
    const crmPhone = findCrmPhoneByName(e.name);
    const actionsHtml = crmPhone
      ? `<div style="display:flex; align-items:center; gap:5px; flex-shrink:0;">
           <a href="tel:${escapeHtml(crmPhone)}" class="wh-day-act" style="text-decoration:none; color:#059669; border-color:#a7f3d0; background:#ecfdf5;" onclick="event.stopPropagation()">전화</a>
           <span class="wh-day-act">상세</span>
         </div>`
      : `<span class="wh-day-act">상세</span>`;
    return `
      <div class="wh-meet-row ${isToday ? 'is-today' : ''}" onclick="openGoogleEventDetail('${escapeJs(e.id)}')">
        <div class="wh-meet-top">
          <span class="wh-meet-time"><span class="wh-meet-dot"></span>${escapeHtml(timeLabel)}</span>
          ${actionsHtml}
        </div>
        <div class="wh-meet-title">${escapeHtml(e.name)}</div>
        <div class="wh-meet-sub">${escapeHtml(e.description || (crmPhone ? `CRM 연락처: ${crmPhone}` : '구글 캘린더 고객 미팅'))}</div>
      </div>`;
  }).join('');
}

// ------------------------------------------------------------
// 3. ⭐ 자주 쓰는 기능 (6칸 맞춤 편집) & ✅ 해야 할 업무 (최대 10개) + Supabase 동기화
// ------------------------------------------------------------
function initHomeWorkspace() {
  const u = getParentProp('currentUser') || window.currentUser;
  const p = getParentProp('currentProfile') || window.currentProfile;
  syncHomeWorkspaceUserIfNeeded(u, p, true);
}

function syncHomeWorkspaceUserIfNeeded(userObj, profileObj, force) {
  const uid = getHomeUserId(userObj, profileObj) || 'guest';
  if (!force && uid === _homeWorkspaceLoadedUid) return;
  _homeWorkspaceLoadedUid = uid;

  // 기본값 초기화 (계정 전환 시 이전 계정 데이터 잔류 원천 차단)
  let nextFavs = ['crm', 'bojang', 'claim', 'target', 'strategy', 'card'];
  let nextTodos = [];

  if (uid !== 'guest') {
    // 1) localStorage 즉시 복원 (0ms)
    try {
      const raw = localStorage.getItem('weracle_home_ws_' + uid);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.quickLinks) && parsed.quickLinks.length > 0) nextFavs = parsed.quickLinks.slice(0, HOME_MAX_FAVS);
        if (Array.isArray(parsed.todos)) nextTodos = parsed.todos.slice(0, HOME_MAX_TODOS);
      }
    } catch (e) {}

    // 2) currentProfile.settings에 저장된 최신 값 우선 적용
    const p = profileObj || getParentProp('currentProfile');
    const st = (p && p.settings && typeof p.settings === 'object') ? p.settings : null;
    if (st) {
      if (Array.isArray(st.home_quick_links) && st.home_quick_links.length > 0) {
        nextFavs = st.home_quick_links.slice(0, HOME_MAX_FAVS);
      }
      if (Array.isArray(st.home_todos)) {
        nextTodos = st.home_todos.slice(0, HOME_MAX_TODOS);
      }
    }

    const normInit = normalizeAndSortHomeTodos(nextTodos);
    _homeQuickLinks = nextFavs;
    _homeTodoList = normInit.todos;
    renderHomeFavorites();
    renderHomeTodos();
    if (normInit.mutated) saveHomeWorkspaceToSupabase();

    // 3) Supabase 백그라운드 최신 동기화 (다른 기기/모바일에서 변경한 내용 반영)
    fetchHomeWorkspaceFromSupabase(uid);
  } else {
    _homeQuickLinks = nextFavs;
    _homeTodoList = [];
    renderHomeFavorites();
    renderHomeTodos();
  }
}

async function fetchHomeWorkspaceFromSupabase(uid) {
  const sb = getParentSbClient();
  if (!sb || !uid || uid === 'guest') return;
  try {
    const { data, error } = await sb.from('profiles').select('settings').eq('id', uid).maybeSingle();
    if (!error && data && data.settings && typeof data.settings === 'object') {
      const st = data.settings;
      let changed = false;
      let pruned = false;
      if (Array.isArray(st.home_quick_links) && st.home_quick_links.length > 0) {
        _homeQuickLinks = st.home_quick_links.slice(0, HOME_MAX_FAVS);
        changed = true;
      }
      if (Array.isArray(st.home_todos)) {
        const norm = normalizeAndSortHomeTodos(st.home_todos);
        _homeTodoList = norm.todos;
        pruned = norm.mutated;
        changed = true;
      }
      if (changed) {
        try {
          localStorage.setItem('weracle_home_ws_' + uid, JSON.stringify({
            quickLinks: _homeQuickLinks,
            todos: _homeTodoList,
            updatedAt: Date.now()
          }));
        } catch (e) {}
        renderHomeFavorites();
        renderHomeTodos();
        if (pruned) saveHomeWorkspaceToSupabase();
        return;
      }
    }
    // Fallback: partners_settings 체크
    const { data: psRow } = await sb.from('partners_settings').select('value').eq('key', 'home_workspace_' + uid).maybeSingle();
    if (psRow && psRow.value) {
      const parsed = typeof psRow.value === 'string' ? JSON.parse(psRow.value) : psRow.value;
      if (parsed && typeof parsed === 'object') {
        let pruned = false;
        if (Array.isArray(parsed.quickLinks) && parsed.quickLinks.length > 0) _homeQuickLinks = parsed.quickLinks.slice(0, HOME_MAX_FAVS);
        if (Array.isArray(parsed.todos)) {
          const norm = normalizeAndSortHomeTodos(parsed.todos);
          _homeTodoList = norm.todos;
          pruned = norm.mutated;
        }
        renderHomeFavorites();
        renderHomeTodos();
        if (pruned) saveHomeWorkspaceToSupabase();
      }
    }
  } catch (e) {
    console.warn('[HomeWorkspace] Supabase sync notice:', e);
  }
}

async function saveHomeWorkspaceToSupabase() {
  const uid = getHomeUserId();
  const payload = {
    quickLinks: _homeQuickLinks.slice(0, HOME_MAX_FAVS),
    todos: _homeTodoList.slice(0, HOME_MAX_TODOS),
    updatedAt: Date.now()
  };

  if (uid) {
    try {
      localStorage.setItem('weracle_home_ws_' + uid, JSON.stringify(payload));
    } catch (e) {}
  }

  const sb = getParentSbClient();
  if (!sb || !uid) return;

  try {
    // 기존 profiles.settings 전체를 보존하면서 home_quick_links / home_todos만 안전하게 병합
    const { data: row } = await sb.from('profiles').select('settings').eq('id', uid).maybeSingle();
    const curSettings = (row && row.settings && typeof row.settings === 'object') ? Object.assign({}, row.settings) : {};
    curSettings.home_quick_links = payload.quickLinks;
    curSettings.home_todos = payload.todos;
    curSettings.home_ws_updated_at = new Date().toISOString();

    const { error } = await sb.from('profiles').update({ settings: curSettings }).eq('id', uid);
    if (!error) {
      const parentProf = getParentProp('currentProfile');
      if (parentProf && parentProf.id === uid) {
        parentProf.settings = curSettings;
      }
      return;
    }
    console.warn('[HomeWorkspace] profiles.settings update fallback:', error.message);
  } catch (e) {
    console.warn('[HomeWorkspace] profiles.settings error:', e);
  }

  // Fallback: partners_settings 테이블에 유저별 키로 안전 저장
  try {
    await sb.from('partners_settings').upsert({
      key: 'home_workspace_' + uid,
      value: JSON.stringify(payload),
      updated_at: new Date().toISOString()
    }, { onConflict: 'key' });
  } catch (e2) {
    console.warn('[HomeWorkspace] fallback save notice:', e2);
  }
}

function renderHomeFavorites() {
  const grid = originalGetElementById('whFavGrid');
  if (!grid) return;
  const byId = new Map(HOME_MENU_CATALOG.map(m => [m.id, m]));
  const items = _homeQuickLinks.map(id => byId.get(id)).filter(Boolean);
  const displayList = items.length > 0 ? items : HOME_MENU_CATALOG.slice(0, HOME_MAX_FAVS);

  grid.innerHTML = displayList.map(m => `
    <button type="button" class="wh-fav-item" onclick="navigateHomeShortcut('${escapeJs(m.id)}')">
      <span class="wh-fav-left">
        <span class="wh-fav-icon" style="background:${m.bg};">${m.icon}</span>
        <span class="wh-fav-label">${escapeHtml(m.label)}</span>
      </span>
      <span class="wh-fav-arrow">›</span>
    </button>
  `).join('');
}

function navigateHomeShortcut(menuId) {
  const item = HOME_MENU_CATALOG.find(m => m.id === menuId);
  if (!item) return;
  if (window.parent && typeof window.parent.loadSubPage === 'function') {
    window.parent.loadSubPage(item.tab, item.sub, item.url);
  } else {
    window.location.href = '../' + item.url.replace(/^\/final\//, '');
  }
}

function openFavEditModal() {
  _favDraftSelection = _homeQuickLinks.slice(0, HOME_MAX_FAVS);
  renderFavEditGrid();
  const modal = originalGetElementById('favEditModal');
  if (modal) modal.style.display = 'flex';
}

function closeFavEditModal() {
  const modal = originalGetElementById('favEditModal');
  if (modal) modal.style.display = 'none';
}

function renderFavEditGrid() {
  const grid = originalGetElementById('favEditGrid');
  const cntText = originalGetElementById('favEditCountText');
  if (!grid) return;

  if (cntText) cntText.innerText = `선택됨: ${_favDraftSelection.length} / ${HOME_MAX_FAVS}개`;
  const selSet = new Set(_favDraftSelection);
  grid.innerHTML = HOME_MENU_CATALOG.map(m => {
    const on = selSet.has(m.id);
    return `
      <button type="button" class="wh-fav-opt ${on ? 'selected' : ''}" onclick="toggleFavDraft('${escapeJs(m.id)}')">
        <span>${m.icon} ${escapeHtml(m.label)}</span>
        <strong>${on ? '✓' : '+'}</strong>
      </button>`;
  }).join('');
}

function toggleFavDraft(menuId) {
  const idx = _favDraftSelection.indexOf(menuId);
  if (idx >= 0) {
    if (_favDraftSelection.length <= 1) {
      alert('최소 1개 이상의 기능을 선택해주세요.');
      return;
    }
    _favDraftSelection.splice(idx, 1);
  } else {
    if (_favDraftSelection.length >= HOME_MAX_FAVS) {
      alert(`자주 쓰는 기능은 최대 ${HOME_MAX_FAVS}개까지 선택할 수 있습니다.\n기존 항목을 해제한 뒤 추가해주세요.`);
      return;
    }
    _favDraftSelection.push(menuId);
  }
  renderFavEditGrid();
}

async function saveHomeFavorites() {
  _homeQuickLinks = _favDraftSelection.slice(0, HOME_MAX_FAVS);
  renderHomeFavorites();
  closeFavEditModal();
  await saveHomeWorkspaceToSupabase();
}

// ---- 해야 할 업무 리스트 (최대 10개 · 완료 항목 맨 아래 정렬 · 완료 7일 후 자동 삭제) ----
function normalizeAndSortHomeTodos(list) {
  const now = Date.now();
  let mutated = false;
  const cleaned = [];
  (Array.isArray(list) ? list : []).forEach(item => {
    if (!item || !item.text) return;
    const copy = Object.assign({}, item);
    if (copy.done) {
      if (!copy.doneAt) {
        copy.doneAt = now;
        mutated = true;
      }
      if (now - Number(copy.doneAt) >= HOME_TODO_DONE_TTL_MS) {
        mutated = true;
        return; // 완료 후 7일 경과 → 자동 삭제
      }
    } else if (copy.doneAt) {
      delete copy.doneAt;
      mutated = true;
    }
    cleaned.push(copy);
  });
  const pending = cleaned.filter(t => !t.done);
  const completed = cleaned.filter(t => t.done);
  const sorted = [...pending, ...completed].slice(0, HOME_MAX_TODOS);
  return { todos: sorted, mutated };
}

function renderHomeTodos() {
  const listEl = originalGetElementById('whTodoList');
  const badgeEl = originalGetElementById('whTodoCountBadge');
  const mobCntEl = originalGetElementById('whMobTodoCnt');
  const inputEl = originalGetElementById('whTodoInput');
  if (!listEl) return;

  const norm = normalizeAndSortHomeTodos(_homeTodoList);
  _homeTodoList = norm.todos;
  if (norm.mutated) saveHomeWorkspaceToSupabase();

  const total = _homeTodoList.length;
  if (badgeEl) badgeEl.innerText = `${total} / ${HOME_MAX_TODOS}`;
  if (mobCntEl) mobCntEl.innerText = `${total}/${HOME_MAX_TODOS}`;
  if (inputEl) {
    inputEl.placeholder = total >= HOME_MAX_TODOS
      ? '최대 10개까지 등록 가능합니다 (완료 항목 삭제 후 추가)'
      : '업무 입력 후 Enter...';
  }

  if (total === 0) {
    listEl.innerHTML = `
      <div class="wh-day-empty" style="padding:32px 14px;">
        오늘 처리할 업무를 최대 10개까지 간단히 적어두세요.<br>
        <span style="font-size:11px; color:#64748b;">(완료 체크 시 하단 이동 · 7일 후 자동 정리)</span>
      </div>`;
    return;
  }

  listEl.innerHTML = _homeTodoList.map(item => `
    <div class="wh-todo-row ${item.done ? 'is-done' : ''}">
      <button type="button" class="wh-todo-chk ${item.done ? 'is-done' : ''}" onclick="toggleHomeTodo('${escapeJs(item.id)}')" title="완료 체크">${item.done ? '✓' : ''}</button>
      <span class="wh-todo-text" onclick="toggleHomeTodo('${escapeJs(item.id)}')">${escapeHtml(item.text)}</span>
      <button type="button" class="wh-todo-del" onclick="deleteHomeTodo('${escapeJs(item.id)}')" title="삭제">✕</button>
    </div>
  `).join('');
}

function addHomeTodo() {
  const inputEl = originalGetElementById('whTodoInput');
  if (!inputEl) return;
  const text = (inputEl.value || '').trim();
  if (!text) return;
  const norm = normalizeAndSortHomeTodos(_homeTodoList);
  _homeTodoList = norm.todos;
  if (_homeTodoList.length >= HOME_MAX_TODOS) {
    alert(`해야 할 업무는 최대 ${HOME_MAX_TODOS}개까지 등록할 수 있습니다.\n완료된 항목을 삭제한 뒤 추가해주세요.`);
    return;
  }
  _homeTodoList.unshift({
    id: 'td_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    text: text.slice(0, 80),
    done: false,
    createdAt: Date.now()
  });
  inputEl.value = '';
  renderHomeTodos();
  saveHomeWorkspaceToSupabase();
}

function toggleHomeTodo(id) {
  const idx = _homeTodoList.findIndex(t => t.id === id);
  if (idx < 0) return;
  const target = _homeTodoList[idx];
  target.done = !target.done;
  _homeTodoList.splice(idx, 1);
  if (target.done) {
    target.doneAt = Date.now();
    _homeTodoList.push(target); // 완료 체크 시 맨 아래로 이동
  } else {
    delete target.doneAt;
    _homeTodoList.unshift(target); // 체크 해제 시 다시 위쪽 미완료 목록으로 복귀
  }
  renderHomeTodos();
  saveHomeWorkspaceToSupabase();
}

function deleteHomeTodo(id) {
  _homeTodoList = _homeTodoList.filter(t => t.id !== id);
  renderHomeTodos();
  saveHomeWorkspaceToSupabase();
}

// ------------------------------------------------------------
// 4. 모바일 M1 3탭 전환 & 모바일 전산/업무포털 모달
// ------------------------------------------------------------
function switchMobileHomeTab(tabName) {
  currentMobileHomeTab = tabName || 'cal';
  const grid = originalGetElementById('whMainGrid');
  if (grid) grid.setAttribute('data-mobile-tab', currentMobileHomeTab);
  document.querySelectorAll('.wh-mob-tab').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-mtab') === currentMobileHomeTab);
  });
  if (typeof sendResize === 'function' && window.innerWidth <= 900) {
    setTimeout(sendResize, 60);
  }
}

function openMobilePortalModal() {
  const modal = originalGetElementById('mobilePortalModal');
  if (!modal) return;
  modal.style.display = 'flex';
  switchMobilePortalTab(currentMobilePortalTab || 'portal');
}

function closeMobilePortalModal() {
  const modal = originalGetElementById('mobilePortalModal');
  if (modal) modal.style.display = 'none';
}

function switchMobilePortalTab(tab) {
  currentMobilePortalTab = tab === 'ins' ? 'ins' : 'portal';
  document.querySelectorAll('.wh-mportal-tab').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-mptab') === currentMobilePortalTab);
  });
  const area = originalGetElementById('mobilePortalListArea');
  if (!area) return;

  if (currentMobilePortalTab === 'portal') {
    const portals = [
      { name: '보험금 청구', emoji: '📄', action: 'closeMobilePortalModal(); openClaimPage();' },
      { name: '보장 브랜딩', emoji: '📊', action: 'closeMobilePortalModal(); openAnalysisPage();' },
      { name: '실손24', emoji: '🏥', link: 'https://www.silson24.or.kr/' },
      { name: '34개사 연락처', emoji: '📞', action: 'closeMobilePortalModal(); openInsurerContacts();' },
      { name: '보험개발원', emoji: '📈', link: 'https://www.kidi.or.kr' },
      { name: '보험연수원', emoji: '🎓', link: 'https://www.inbi.or.kr/' },
      { name: '손해보험협회', emoji: '☂️', link: 'https://www.knia.or.kr' },
      { name: '생명보험협회', emoji: '❤️', link: 'https://www.klia.or.kr' }
    ];
    area.innerHTML = portals.map(p => p.link
      ? `<a href="${p.link}" target="_blank" class="wh-mportal-item"><span style="font-size:18px;">${p.emoji}</span><span>${p.name}</span></a>`
      : `<a href="javascript:void(0)" onclick="${p.action}" class="wh-mportal-item"><span style="font-size:18px;">${p.emoji}</span><span>${p.name}</span></a>`
    ).join('');
  } else {
    const savedCnt = typeof getSavedInsCodeCount === 'function' ? getSavedInsCodeCount() : 0;
    const customItems = (typeof getInsCustomList === 'function' ? getInsCustomList() : [])
      .filter(c => c && (c.name || '').trim())
      .map(c => ({ name: c.name.trim(), link: normalizeInsLink(c.link), isCustom: true }));
    const allList = [...insData.map(i => ({ ...i, isCustom: false })), ...customItems];

    const cfgBar = `
      <div class="wh-mp-cfgbar">
        <span>🔑 등록된 보험사 코드: ${savedCnt}곳</span>
        <button type="button" onclick="closeMobilePortalModal(); openInsCodeSettingsModal();">⚙ 코드·비번 설정</button>
      </div>
    `;

    area.innerHTML = cfgBar + allList.map((ins, idx) => {
      const safeName = escapeHtml(ins.name);
      const encName = encodeURIComponent(ins.name);
      const entry = typeof getInsCodeEntry === 'function' ? getInsCodeEntry(ins.name) : null;
      const hasCode = !!(entry && (entry.id || entry.pw));
      const isOpen = window._openMobileInsDrawer === ins.name;
      const logoHtml = ins.isCustom
        ? `<span style="font-size:17px;">⭐</span>`
        : `<img src="${ins.logoUrl}" alt="${safeName}" onerror="this.style.display='none'">`;
      const drawerHtml = (isOpen && hasCode) ? `
        <div class="wh-mp-drawer">
          <div class="icp-field" style="margin-bottom:0;">
            <div class="icp-lbl">설계사 코드 (ID)</div>
            <div class="icp-val-row">
              <span class="icp-val">${escapeHtml(entry.id || '-')}</span>
              ${entry.id ? `<button type="button" class="icp-copy-btn" onclick="copyInsCodeText(this, '${encodeURIComponent(entry.id)}')">복사</button>` : ''}
            </div>
          </div>
          <div class="icp-field" style="margin-bottom:0;">
            <div class="icp-lbl">비밀번호</div>
            <div class="icp-val-row">
              <span class="icp-val" id="mpPwVal_${idx}">${entry.pw ? '••••••••' : '-'}</span>
              <div class="icp-btn-grp">
                ${entry.pw ? `<button type="button" class="icp-eye-btn" onclick="toggleMobPw('mpPwVal_${idx}', '${encodeURIComponent(entry.pw)}')">👁</button><button type="button" class="icp-copy-btn" onclick="copyInsCodeText(this, '${encodeURIComponent(entry.pw)}')">복사</button>` : ''}
              </div>
            </div>
          </div>
        </div>
      ` : '';
      return `
        <div class="wh-mp-ins-card ${isOpen ? 'open' : ''}">
          <div class="wh-mp-ins-top">
            <div class="wh-mp-ins-left">${logoHtml}<b>${safeName}</b></div>
            <div class="wh-mp-ins-acts">
              <button type="button" class="wh-mp-key ${hasCode ? 'saved' : ''}" onclick="toggleMobileInsDrawer('${encName}')">${hasCode ? (isOpen ? '🔑 닫기' : '🔑 코드') : '🔑 등록'}</button>
              ${ins.link ? `<a href="${escapeHtml(ins.link)}" target="_blank" rel="noopener" class="wh-mp-go">열기 ↗</a>` : ''}
            </div>
          </div>
          ${drawerHtml}
        </div>
      `;
    }).join('');
  }
}

window.selectCalendarDate = selectCalendarDate;
window.openScheduleModalForSelectedDate = openScheduleModalForSelectedDate;
window.openScheduleModalMode = openScheduleModalMode;
window.setScheduleModalMode = setScheduleModalMode;
window.updateSchedulePreviewHint = updateSchedulePreviewHint;
window.isMeetingEventObj = isMeetingEventObj;
window.openBigCalendarModal = openBigCalendarModal;
window.closeBigCalendarModal = closeBigCalendarModal;
window.setMeetingFilter = setMeetingFilter;
window.navigateHomeShortcut = navigateHomeShortcut;
window.openFavEditModal = openFavEditModal;
window.closeFavEditModal = closeFavEditModal;
window.toggleFavDraft = toggleFavDraft;
window.saveHomeFavorites = saveHomeFavorites;
window.addHomeTodo = addHomeTodo;
window.toggleHomeTodo = toggleHomeTodo;
window.deleteHomeTodo = deleteHomeTodo;
window.switchMobileHomeTab = switchMobileHomeTab;
window.openMobilePortalModal = openMobilePortalModal;
window.closeMobilePortalModal = closeMobilePortalModal;
window.switchMobilePortalTab = switchMobilePortalTab;



// =========================================================================
// 🔑 설계사 보험사별 코드·비밀번호 관리 모듈 (로그인 계정별 개인 구글 시트 자동 연동)
// =========================================================================
const INS_CODE_SHEET_NAME = '보험사_코드관리';
const INS_CODE_HEADERS = ['구분', '보험사명', '코드_ID', '비밀번호', '메모', '링크URL', '수정일시'];

let insCodeState = {
  userId: '',
  map: {},        // { [companyName]: { id, pw, memo, link, isCustom } }
  customList: [], // [{ uid, name, id, pw, memo, link }]
  loadedFromSheet: false
};
let insCodeDraft = null;
let insCodeFilter = 'all';
let _insCodePopoverTarget = '';
let _insCodeSheetLoading = false;

function normalizeInsLink(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  return 'https://' + s;
}

function getInsCodeUserContext() {
  const profile = (typeof getParentProp === 'function' ? getParentProp('currentProfile') : null) || window.currentProfile || null;
  const user = (typeof getParentProp === 'function' ? getParentProp('currentUser') : null) || window.currentUser || null;
  let uId = (user && user.id) || (profile && profile.id) || (user && user.email) || '';
  if (!uId) {
    try {
      const cp = JSON.parse(localStorage.getItem('cached_profile') || 'null');
      if (cp && (cp.id || cp.email)) uId = cp.id || cp.email;
    } catch (e) {}
  }
  const sheetId =
    (profile && profile.google_sheet_id) ||
    (uId ? localStorage.getItem('g_sheet_id_' + uId) : null) ||
    localStorage.getItem('google_sheet_id') ||
    '';
  const token = window.gToken || (typeof resolveValidDashboardGToken === 'function' ? resolveValidDashboardGToken() : '');
  return { uId: uId || 'guest', sheetId, token, email: (user && user.email) || (profile && profile.email) || '' };
}

function getInsCodeCacheKey(uId) {
  return 'weracle_ins_codes_v1_' + (uId || 'guest');
}

function getInsCodeEntry(name) {
  if (!name) return null;
  return insCodeState.map[name] || null;
}

function getInsCustomList() {
  return insCodeState.customList || [];
}

function getSavedInsCodeCount() {
  let cnt = 0;
  Object.values(insCodeState.map || {}).forEach(v => {
    if (v && ((v.id || '').trim() || (v.pw || '').trim())) cnt++;
  });
  return cnt;
}

function hydrateInsCodesFromCache(uId) {
  try {
    const raw = localStorage.getItem(getInsCodeCacheKey(uId));
    if (raw) {
      const parsed = JSON.parse(raw);
      insCodeState.userId = uId;
      insCodeState.map = parsed.map || {};
      insCodeState.customList = Array.isArray(parsed.customList) ? parsed.customList : [];
      return true;
    }
  } catch (e) {}
  insCodeState.userId = uId;
  insCodeState.map = {};
  insCodeState.customList = [];
  return false;
}

function persistInsCodesToCache(uId) {
  try {
    localStorage.setItem(getInsCodeCacheKey(uId), JSON.stringify({
      map: insCodeState.map,
      customList: insCodeState.customList,
      updatedAt: Date.now()
    }));
  } catch (e) {}
}

function resetInsCodeStateOnLogout() {
  insCodeState = { userId: '', map: {}, customList: [], loadedFromSheet: false };
  closeInsCodePopover();
  renderInsWidget();
}

async function ensureInsCodeSheetTab(sheetId, token) {
  const metaRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}?fields=sheets.properties.title`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (!metaRes.ok) {
    throw new Error('SHEET_META_ERR_' + metaRes.status);
  }
  const meta = await metaRes.json();
  const exists = (meta.sheets || []).some(s => s.properties && s.properties.title === INS_CODE_SHEET_NAME);
  if (exists) return true;

  // 탭이 없으면 자동으로 [보험사_코드관리] 탭 생성
  const addRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}:batchUpdate`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        requests: [{
          addSheet: {
            properties: {
              title: INS_CODE_SHEET_NAME,
              gridProperties: { frozenRowCount: 1 }
            }
          }
        }]
      })
    }
  );
  if (!addRes.ok) {
    throw new Error('SHEET_CREATE_ERR_' + addRes.status);
  }

  // 헤더 행 자동 작성
  await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/${encodeURIComponent(INS_CODE_SHEET_NAME)}!A1:G1?valueInputOption=RAW`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ values: [INS_CODE_HEADERS] })
    }
  );
  return true;
}

async function loadInsCodesForCurrentUser(fetchRemote) {
  const ctx = getInsCodeUserContext();
  if (insCodeState.userId !== ctx.uId) {
    hydrateInsCodesFromCache(ctx.uId);
    insCodeState.loadedFromSheet = false;
    renderInsWidget();
  }
  if (!fetchRemote || !ctx.sheetId || !ctx.token || _insCodeSheetLoading) return;
  _insCodeSheetLoading = true;
  try {
    // 탭이 없으면 먼저 자동 생성 (400 에러 방지)
    await ensureInsCodeSheetTab(ctx.sheetId, ctx.token);
    const range = `${encodeURIComponent(INS_CODE_SHEET_NAME)}!A1:G300`;
    const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${ctx.sheetId}/values/${range}`, {
      headers: { Authorization: `Bearer ${ctx.token}` }
    });
    if (!res.ok) return;
    const data = await res.json();
    const values = data.values || [];
    const newMap = {};
    const newCustom = [];
    const stdSet = new Set(insData.map(i => i.name));

    for (let i = 1; i < values.length; i++) {
      const row = values[i] || [];
      const kind = String(row[0] || '').trim();
      const name = String(row[1] || '').trim();
      if (!name) continue;
      const entry = {
        id: String(row[2] || '').trim(),
        pw: String(row[3] || '').trim(),
        memo: String(row[4] || '').trim(),
        link: String(row[5] || '').trim(),
        isCustom: kind === '직접추가' || !stdSet.has(name)
      };
      newMap[name] = entry;
      if (entry.isCustom) {
        newCustom.push({
          uid: 'c_' + i + '_' + Math.random().toString(36).slice(2, 6),
          name,
          id: entry.id,
          pw: entry.pw,
          memo: entry.memo,
          link: entry.link
        });
      }
    }
    insCodeState.userId = ctx.uId;
    insCodeState.map = newMap;
    insCodeState.customList = newCustom;
    insCodeState.loadedFromSheet = true;
    persistInsCodesToCache(ctx.uId);
    renderInsWidget();
    const mpModal = document.getElementById('mobilePortalModal');
    if (mpModal && mpModal.style.display !== 'none' && currentMobilePortalTab === 'ins') {
      switchMobilePortalTab('ins');
    }
  } catch (err) {
    console.warn('[InsCode] Sheet load skipped:', err);
  } finally {
    _insCodeSheetLoading = false;
  }
}

function copyInsCodeText(btnEl, encodedVal) {
  const txt = decodeURIComponent(encodedVal || '');
  if (!txt) return;
  const done = () => {
    if (!btnEl) return;
    const orig = btnEl.textContent;
    btnEl.textContent = '✔ 복사됨';
    btnEl.classList.add('copied');
    setTimeout(() => {
      btnEl.textContent = orig;
      btnEl.classList.remove('copied');
    }, 1400);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).then(done).catch(() => {
      const ta = document.createElement('textarea');
      ta.value = txt;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      done();
    });
  } else {
    const ta = document.createElement('textarea');
    ta.value = txt;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    done();
  }
}

function openInsCodePopover(ev, encodedName, forceEdit) {
  if (ev) {
    ev.preventDefault();
    ev.stopPropagation();
  }
  const name = decodeURIComponent(encodedName || '');
  if (!name) return;

  const pop = document.getElementById('insCodePopover');
  const sb = document.getElementById('ins-sidebar');
  if (!pop) return;

  if (!forceEdit && _insCodePopoverTarget === name && pop.classList.contains('show')) {
    closeInsCodePopover();
    return;
  }
  _insCodePopoverTarget = name;

  const entry = getInsCodeEntry(name);
  const hasCode = !!(entry && ((entry.id || '').trim() || (entry.pw || '').trim()));
  const isEditMode = !!forceEdit || !hasCode;

  renderInsCodePopoverContent(name, isEditMode);

  pop.classList.add('show');
  if (sb) sb.classList.add('keep-open');

  // Position cleanly to the left of the sidebar & within viewport
  const rect = ev && ev.currentTarget ? ev.currentTarget.getBoundingClientRect() : { top: 140 };
  const sbRect = sb ? sb.getBoundingClientRect() : { left: window.innerWidth - 220 };
  const popH = pop.offsetHeight || 200;
  const popW = pop.offsetWidth || 254;
  let top = Math.max(12, Math.min(rect.top - 16, window.innerHeight - popH - 12));
  let left = Math.max(12, sbRect.left - popW - 12);
  pop.style.top = top + 'px';
  pop.style.left = left + 'px';
}

function renderInsCodePopoverContent(name, isEditMode) {
  const pop = document.getElementById('insCodePopover');
  if (!pop) return;
  const entry = getInsCodeEntry(name) || { id: '', pw: '', memo: '', link: '' };
  const stdIns = insData.find(i => i.name === name);
  const encName = encodeURIComponent(name);
  const logoHtml = stdIns
    ? `<img src="${stdIns.logoUrl}" alt="${escapeHtml(name)}" onerror="this.style.display='none'">`
    : `<span style="font-size:15px;">⭐</span>`;

  if (isEditMode) {
    pop.innerHTML = `
      <div class="icp-head">
        <div class="icp-co">${logoHtml}<b>${escapeHtml(name)}</b></div>
        <div class="icp-head-acts">
          <button type="button" class="icp-close-btn" onclick="closeInsCodePopover()">✕</button>
        </div>
      </div>
      <div class="icp-field">
        <div class="icp-lbl">아이디 (설계사 코드)</div>
        <input type="text" id="icpEditId" class="icm-inp" placeholder="아이디 / 코드 입력" value="${escapeHtml(entry.id || '')}" />
      </div>
      <div class="icp-field">
        <div class="icp-lbl">비밀번호</div>
        <div class="icm-pw-wrap">
          <input type="password" id="icpEditPw" class="icm-inp" placeholder="비밀번호 입력" value="${escapeHtml(entry.pw || '')}" />
          <button type="button" class="icm-pw-eye" onclick="toggleIcmPwInput(this)" title="비밀번호 보기">👁</button>
        </div>
      </div>
      <div id="icpSaveMsg" style="font-size:11px; font-weight:700; color:#059669; margin-bottom:6px; display:none;"></div>
      <div style="display:flex; gap:6px;">
        ${(entry.id || entry.pw) ? `<button type="button" class="icp-edit-btn" style="flex:0 0 auto; padding:7px 10px;" onclick="renderInsCodePopoverContent(decodeURIComponent('${encName}'), false)">취소</button>` : ''}
        <button type="button" id="icpQuickSaveBtn" class="icp-go-btn" style="border:none; cursor:pointer;" onclick="saveSingleInsCodeFromPopover('${encName}')">💾 저장</button>
      </div>
    `;
    setTimeout(() => {
      const inp = document.getElementById('icpEditId');
      if (inp) inp.focus();
    }, 30);
    return;
  }

  // 깔끔하게 딱 그 회사의 아이디·비번(+메모)만 표시
  pop.innerHTML = `
    <div class="icp-head">
      <div class="icp-co">${logoHtml}<b>${escapeHtml(name)}</b></div>
      <div class="icp-head-acts">
        <button type="button" class="icp-edit-btn" onclick="renderInsCodePopoverContent(decodeURIComponent('${encName}'), true)">수정</button>
        <button type="button" class="icp-close-btn" onclick="closeInsCodePopover()">✕</button>
      </div>
    </div>
    <div class="icp-field">
      <div class="icp-lbl">아이디 (코드)</div>
      <div class="icp-val-row">
        <span class="icp-val">${escapeHtml(entry.id || '-')}</span>
        ${entry.id ? `<button type="button" class="icp-copy-btn" onclick="copyInsCodeText(this, '${encodeURIComponent(entry.id)}')">복사</button>` : ''}
      </div>
    </div>
    <div class="icp-field" style="margin-bottom:0;">
      <div class="icp-lbl">비밀번호</div>
      <div class="icp-val-row">
        <span class="icp-val" id="icpPwVal">${entry.pw ? '••••••••••' : '-'}</span>
        <div class="icp-btn-grp">
          ${entry.pw ? `<button type="button" class="icp-eye-btn" onclick="togglePopPw('${encodeURIComponent(entry.pw)}')">👁</button><button type="button" class="icp-copy-btn" onclick="copyInsCodeText(this, '${encodeURIComponent(entry.pw)}')">복사</button>` : ''}
        </div>
      </div>
    </div>
  `;
}

async function saveSingleInsCodeFromPopover(encName) {
  const name = decodeURIComponent(encName || '');
  if (!name) return;
  const id = String((document.getElementById('icpEditId') || {}).value || '').trim();
  const pw = String((document.getElementById('icpEditPw') || {}).value || '').trim();
  const memo = String((document.getElementById('icpEditMemo') || {}).value || '').trim();
  const btn = document.getElementById('icpQuickSaveBtn');
  const msg = document.getElementById('icpSaveMsg');

  const ctx = getInsCodeUserContext();
  if (insCodeState.userId !== ctx.uId) {
    hydrateInsCodesFromCache(ctx.uId);
  }
  const stdIns = insData.find(i => i.name === name);
  const existing = insCodeState.map[name];

  if (!id && !pw && !memo) {
    delete insCodeState.map[name];
  } else {
    const link = (stdIns && stdIns.link) || (existing && existing.link) || '';
    const isCustom = !stdIns;
    insCodeState.map[name] = { id, pw, memo, link, isCustom };
    if (isCustom) {
      const idx = (insCodeState.customList || []).findIndex(c => c.name === name);
      if (idx >= 0) {
        insCodeState.customList[idx] = { ...insCodeState.customList[idx], id, pw, memo };
      }
    }
  }

  insCodeState.userId = ctx.uId;
  persistInsCodesToCache(ctx.uId);
  renderInsWidget();

  // 구글 시트에도 즉시 동기화
  if (ctx.sheetId && ctx.token) {
    if (btn) { btn.disabled = true; btn.textContent = '⏳ 저장 중...'; }
    try {
      const nowStr = new Date().toLocaleString('ko-KR');
      const sheetRows = [INS_CODE_HEADERS];
      insData.forEach(ins => {
        const d = insCodeState.map[ins.name];
        if (d && (d.id || d.pw || d.memo)) {
          sheetRows.push(['기본', ins.name, d.id || '', d.pw || '', d.memo || '', ins.link || '', nowStr]);
        }
      });
      (insCodeState.customList || []).forEach(c => {
        if (!c || !c.name) return;
        const d = insCodeState.map[c.name] || c;
        sheetRows.push(['직접추가', c.name, d.id || '', d.pw || '', d.memo || '', d.link || '', nowStr]);
      });
      await ensureInsCodeSheetTab(ctx.sheetId, ctx.token);
      await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${ctx.sheetId}/values/${encodeURIComponent(INS_CODE_SHEET_NAME)}!A1:G300:clear`,
        { method: 'POST', headers: { Authorization: `Bearer ${ctx.token}` } }
      );
      const putRes = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${ctx.sheetId}/values/${encodeURIComponent(INS_CODE_SHEET_NAME)}!A1:G${sheetRows.length}?valueInputOption=RAW`,
        {
          method: 'PUT',
          headers: { Authorization: `Bearer ${ctx.token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ values: sheetRows })
        }
      );
      if (!putRes.ok) throw new Error('PUT_ERR_' + putRes.status);
    } catch (err) {
      console.warn('[InsCode] Quick save sheet sync failed:', err);
      if (msg) {
        msg.style.display = 'block';
        msg.style.color = '#d97706';
        msg.textContent = '기기에 저장됨 (시트 재연동 필요)';
      }
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = '💾 저장'; }
    }
  }

  // 저장 완료 후 깔끔한 보기 화면으로 전환 (비웠으면 닫기)
  if (!id && !pw) {
    closeInsCodePopover();
  } else {
    renderInsCodePopoverContent(name, false);
  }
}

function togglePopPw(encPw) {
  const el = document.getElementById('icpPwVal');
  if (!el) return;
  const pw = decodeURIComponent(encPw || '');
  if (el.dataset.shown === '1') {
    el.textContent = '••••••••••';
    el.dataset.shown = '0';
  } else {
    el.textContent = pw;
    el.dataset.shown = '1';
  }
}

function toggleMobPw(elId, encPw) {
  const el = document.getElementById(elId);
  if (!el) return;
  const pw = decodeURIComponent(encPw || '');
  if (el.dataset.shown === '1') {
    el.textContent = '••••••••';
    el.dataset.shown = '0';
  } else {
    el.textContent = pw;
    el.dataset.shown = '1';
  }
}

function toggleMobileInsDrawer(encName) {
  const name = decodeURIComponent(encName || '');
  const entry = getInsCodeEntry(name);
  if (!entry || (!entry.id && !entry.pw)) {
    closeMobilePortalModal();
    openInsCodeSettingsModal(name);
    return;
  }
  window._openMobileInsDrawer = (window._openMobileInsDrawer === name) ? '' : name;
  switchMobilePortalTab('ins');
}

function closeInsCodePopover() {
  const pop = document.getElementById('insCodePopover');
  const sb = document.getElementById('ins-sidebar');
  if (pop) pop.classList.remove('show');
  if (sb) sb.classList.remove('keep-open');
  _insCodePopoverTarget = '';
}

document.addEventListener('click', (e) => {
  const pop = document.getElementById('insCodePopover');
  if (!pop || !pop.classList.contains('show')) return;
  if (!e.target.closest('#insCodePopover') && !e.target.closest('.ins-key-btn')) {
    closeInsCodePopover();
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeInsCodePopover();
    closeInsCodeSettingsModal();
  }
});

// =========================================================================
// ⚙ 설정 모달 (34개 보험사 + 직접 칸 추가 + 개인 구글 시트 저장)
// =========================================================================
function openInsCodeSettingsModal(focusCompany) {
  const modal = document.getElementById('insCodeSettingsModal');
  if (!modal) return;
  const ctx = getInsCodeUserContext();
  if (insCodeState.userId !== ctx.uId) {
    hydrateInsCodesFromCache(ctx.uId);
  }
  // Clone current state into editable draft
  insCodeDraft = {
    std: {},
    custom: (insCodeState.customList || []).map(c => ({ ...c }))
  };
  insData.forEach(ins => {
    const ex = insCodeState.map[ins.name] || {};
    insCodeDraft.std[ins.name] = { id: ex.id || '', pw: ex.pw || '', memo: ex.memo || '' };
  });

  insCodeFilter = 'all';
  const searchEl = document.getElementById('icmSearchInput');
  const decodedFocus = focusCompany ? decodeURIComponent(focusCompany) : '';
  if (searchEl) searchEl.value = decodedFocus;

  const statusEl = document.getElementById('icmSyncStatus');
  if (statusEl) {
    statusEl.style.color = '#059669';
    statusEl.textContent = ctx.sheetId
      ? '🔒 내 개인 구글 시트 [보험사_코드관리] 탭에 자동 저장됩니다'
      : '💡 현재 기기에 저장됩니다 (구글 시트 연동 시 자동 동기화)';
  }

  modal.style.display = 'flex';
  updateInsCodeFilterUI();
  renderInsCodeSettingsRows();
}

function closeInsCodeSettingsModal() {
  const modal = document.getElementById('insCodeSettingsModal');
  if (modal) modal.style.display = 'none';
}

function setInsCodeFilter(f) {
  insCodeFilter = f;
  updateInsCodeFilterUI();
  renderInsCodeSettingsRows();
}

function updateInsCodeFilterUI() {
  document.querySelectorAll('#icmFilterPills .icm-pill').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-icmfilter') === insCodeFilter);
  });
  if (!insCodeDraft) return;
  let saved = 0;
  Object.values(insCodeDraft.std).forEach(v => { if ((v.id || '').trim() || (v.pw || '').trim()) saved++; });
  insCodeDraft.custom.forEach(v => { if ((v.name || '').trim() && ((v.id || '').trim() || (v.pw || '').trim())) saved++; });
  const sc = document.getElementById('icmSavedCnt');
  const cc = document.getElementById('icmCustomCnt');
  if (sc) sc.textContent = String(saved);
  if (cc) cc.textContent = String(insCodeDraft.custom.length);
}

function onInsStdInput(encName, field, val) {
  if (!insCodeDraft) return;
  const name = decodeURIComponent(encName);
  if (!insCodeDraft.std[name]) insCodeDraft.std[name] = { id: '', pw: '', memo: '' };
  insCodeDraft.std[name][field] = val;
  updateInsCodeFilterUI();
}

function clearInsStdRow(encName) {
  if (!insCodeDraft) return;
  const name = decodeURIComponent(encName);
  insCodeDraft.std[name] = { id: '', pw: '', memo: '' };
  updateInsCodeFilterUI();
  renderInsCodeSettingsRows();
}

function addCustomInsCodeRow() {
  if (!insCodeDraft) return;
  insCodeDraft.custom.push({
    uid: 'c_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
    name: '',
    id: '',
    pw: '',
    memo: '',
    link: ''
  });
  const searchEl = document.getElementById('icmSearchInput');
  if (searchEl) searchEl.value = '';
  if (insCodeFilter !== 'all' && insCodeFilter !== 'custom') {
    insCodeFilter = 'custom';
  }
  updateInsCodeFilterUI();
  renderInsCodeSettingsRows();
  const body = document.getElementById('icmListBody');
  if (body) body.scrollTop = body.scrollHeight;
}

function onInsCustomInput(uid, field, val) {
  if (!insCodeDraft) return;
  const item = insCodeDraft.custom.find(c => c.uid === uid);
  if (item) item[field] = val;
  updateInsCodeFilterUI();
}

function deleteCustomInsCodeRow(uid) {
  if (!insCodeDraft) return;
  insCodeDraft.custom = insCodeDraft.custom.filter(c => c.uid !== uid);
  updateInsCodeFilterUI();
  renderInsCodeSettingsRows();
}

function toggleIcmPwInput(btn) {
  const inp = btn && btn.previousElementSibling;
  if (!inp) return;
  inp.type = inp.type === 'password' ? 'text' : 'password';
}

function renderInsCodeSettingsRows() {
  const body = document.getElementById('icmListBody');
  if (!body || !insCodeDraft) return;
  const q = String((document.getElementById('icmSearchInput') || {}).value || '').trim().toLowerCase();

  let html = `
    <div class="icm-tbl-head">
      <span>보험사 / 사이트명</span>
      <span>아이디 (설계사 코드)</span>
      <span>비밀번호</span>
      <span></span>
    </div>
  `;

  if (insCodeFilter !== 'custom') {
    insData.forEach((ins, idx) => {
      const isLife = idx >= 13;
      if (insCodeFilter === 'nonlife' && isLife) return;
      if (insCodeFilter === 'life' && !isLife) return;
      const d = insCodeDraft.std[ins.name] || { id: '', pw: '', memo: '' };
      const hasVal = !!((d.id || '').trim() || (d.pw || '').trim());
      if (insCodeFilter === 'saved' && !hasVal) return;
      if (q && !ins.name.toLowerCase().includes(q) && !(d.id || '').toLowerCase().includes(q) && !(d.memo || '').toLowerCase().includes(q)) return;

      const enc = encodeURIComponent(ins.name);
      html += `
        <div class="icm-row ${hasVal ? 'has-val' : ''}">
          <div class="icm-co">
            <img src="${ins.logoUrl}" alt="${escapeHtml(ins.name)}" onerror="this.style.display='none'">
            <b>${escapeHtml(ins.name)}</b>
            <span class="icm-tag ${isLife ? 'seng' : ''}">${isLife ? '생보' : '손보'}</span>
          </div>
          <input class="icm-inp" type="text" placeholder="코드(ID)" value="${escapeHtml(d.id)}" oninput="onInsStdInput('${enc}','id',this.value)" />
          <div class="icm-pw-wrap">
            <input class="icm-inp" type="password" placeholder="비밀번호" value="${escapeHtml(d.pw)}" oninput="onInsStdInput('${enc}','pw',this.value)" />
            <button type="button" class="icm-pw-eye" title="비밀번호 보기" onclick="toggleIcmPwInput(this)">👁</button>
          </div>
          <button type="button" class="icm-clear-btn" title="초기화" onclick="clearInsStdRow('${enc}')">↺</button>
        </div>
      `;
    });
  }

  // 직접 추가한 칸 영역
  if (insCodeFilter === 'all' || insCodeFilter === 'custom' || insCodeFilter === 'saved') {
    const filteredCustom = insCodeDraft.custom.filter(c => {
      const hasVal = !!((c.id || '').trim() || (c.pw || '').trim());
      if (insCodeFilter === 'saved' && !hasVal) return false;
      if (q && !(c.name || '').toLowerCase().includes(q) && !(c.id || '').toLowerCase().includes(q) && !(c.memo || '').toLowerCase().includes(q)) return false;
      return true;
    });

    html += `
      <div class="icm-sec-div">
        <span>⭐ 내가 직접 추가한 칸 (원하는 사이트·링크·코드 자유 입력)</span>
        <button type="button" class="icm-add-btn" style="padding:4px 10px; font-size:11px;" onclick="addCustomInsCodeRow()">+ 칸 추가</button>
      </div>
    `;

    if (filteredCustom.length === 0) {
      html += `<div style="text-align:center; padding:14px; font-size:12px; color:#64748b; background:#f8fafc; border-radius:10px;">필요한 사이트가 있으면 우측 상단 <b>[+ 직접 칸 추가]</b> 버튼을 눌러 추가하세요.</div>`;
    } else {
      filteredCustom.forEach(c => {
        html += `
          <div class="icm-row is-custom">
            <input class="icm-inp" type="text" placeholder="사이트명 (예: 인카 IIMS)" value="${escapeHtml(c.name)}" oninput="onInsCustomInput('${c.uid}','name',this.value)" />
            <input class="icm-inp" type="text" placeholder="코드(ID)" value="${escapeHtml(c.id)}" oninput="onInsCustomInput('${c.uid}','id',this.value)" />
            <div class="icm-pw-wrap">
              <input class="icm-inp" type="password" placeholder="비밀번호" value="${escapeHtml(c.pw)}" oninput="onInsCustomInput('${c.uid}','pw',this.value)" />
              <button type="button" class="icm-pw-eye" title="비밀번호 보기" onclick="toggleIcmPwInput(this)">👁</button>
            </div>
            <button type="button" class="icm-clear-btn" title="삭제" style="color:#ef4444; font-weight:900;" onclick="deleteCustomInsCodeRow('${c.uid}')">✕</button>
            <div class="icm-custom-sub">
              <input class="icm-inp" type="text" placeholder="🔗 접속 링크 URL (선택, 예: https://iims.inca.co.kr)" value="${escapeHtml(c.link)}" oninput="onInsCustomInput('${c.uid}','link',this.value)" />
            </div>
          </div>
        `;
      });
    }
  }

  body.innerHTML = html;
}

async function saveInsCodesFromModal() {
  if (!insCodeDraft) return;
  const ctx = getInsCodeUserContext();
  const saveBtn = document.getElementById('icmSaveBtn');
  const statusEl = document.getElementById('icmSyncStatus');

  const newMap = {};
  const newCustom = [];
  const nowStr = new Date().toLocaleString('ko-KR');
  const sheetRows = [INS_CODE_HEADERS];

  insData.forEach(ins => {
    const d = insCodeDraft.std[ins.name];
    if (!d) return;
    const id = (d.id || '').trim();
    const pw = (d.pw || '').trim();
    const memo = (d.memo || '').trim();
    if (id || pw || memo) {
      newMap[ins.name] = { id, pw, memo, link: ins.link, isCustom: false };
      sheetRows.push(['기본', ins.name, id, pw, memo, ins.link, nowStr]);
    }
  });

  insCodeDraft.custom.forEach(c => {
    const name = (c.name || '').trim();
    const id = (c.id || '').trim();
    const pw = (c.pw || '').trim();
    const memo = (c.memo || '').trim();
    const link = (c.link || '').trim();
    if (!name) return;
    newCustom.push({ uid: c.uid, name, id, pw, memo, link });
    newMap[name] = { id, pw, memo, link, isCustom: true };
    sheetRows.push(['직접추가', name, id, pw, memo, link, nowStr]);
  });

  insCodeState.userId = ctx.uId;
  insCodeState.map = newMap;
  insCodeState.customList = newCustom;
  persistInsCodesToCache(ctx.uId);
  renderInsWidget();

  if (!ctx.sheetId || !ctx.token) {
    if (statusEl) {
      statusEl.style.color = '#d97706';
      statusEl.textContent = '✅ 기기에 임시 저장됨 · 구글 로그인/시트 연동 후 다시 저장하면 시트에 동기화됩니다';
    }
    return;
  }

  if (saveBtn) {
    saveBtn.disabled = true;
    saveBtn.textContent = '⏳ 시트 저장 중...';
  }
  try {
    // 탭이 없으면 자동 생성
    await ensureInsCodeSheetTab(ctx.sheetId, ctx.token);
    // 기존 범위 초기화 후 최신 행 덮어쓰기
    await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${ctx.sheetId}/values/${encodeURIComponent(INS_CODE_SHEET_NAME)}!A1:G300:clear`,
      { method: 'POST', headers: { Authorization: `Bearer ${ctx.token}` } }
    );
    const putRes = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${ctx.sheetId}/values/${encodeURIComponent(INS_CODE_SHEET_NAME)}!A1:G${sheetRows.length}?valueInputOption=RAW`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${ctx.token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ values: sheetRows })
      }
    );
    if (!putRes.ok) throw new Error('PUT_ERR_' + putRes.status);
    insCodeState.loadedFromSheet = true;
    if (statusEl) {
      statusEl.style.color = '#059669';
      statusEl.textContent = `✅ 내 구글 시트 [${INS_CODE_SHEET_NAME}]에 저장 완료! (${sheetRows.length - 1}건)`;
    }
  } catch (err) {
    console.error('[InsCode] Sheet save error:', err);
    if (statusEl) {
      statusEl.style.color = '#dc2626';
      statusEl.textContent = '⚠ 기기에는 저장됐으나 구글 시트 동기화 실패 (구글 재연동 후 다시 저장해 주세요)';
    }
  } finally {
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.textContent = '💾 구글 시트에 저장하기';
    }
  }
}

// 초기 로드: 캐시 즉시 반영 + 토큰 있으면 시트 자동 동기화
(function bootInsCodeManager() {
  try {
    loadInsCodesForCurrentUser(true);
  } catch (e) {}
})();

window.openInsCodePopover = openInsCodePopover;
window.renderInsCodePopoverContent = renderInsCodePopoverContent;
window.saveSingleInsCodeFromPopover = saveSingleInsCodeFromPopover;
window.closeInsCodePopover = closeInsCodePopover;
window.openInsCodeSettingsModal = openInsCodeSettingsModal;
window.closeInsCodeSettingsModal = closeInsCodeSettingsModal;
window.setInsCodeFilter = setInsCodeFilter;
window.renderInsCodeSettingsRows = renderInsCodeSettingsRows;
window.onInsStdInput = onInsStdInput;
window.clearInsStdRow = clearInsStdRow;
window.addCustomInsCodeRow = addCustomInsCodeRow;
window.onInsCustomInput = onInsCustomInput;
window.deleteCustomInsCodeRow = deleteCustomInsCodeRow;
window.toggleIcmPwInput = toggleIcmPwInput;
window.saveInsCodesFromModal = saveInsCodesFromModal;
window.copyInsCodeText = copyInsCodeText;
window.togglePopPw = togglePopPw;
window.toggleMobPw = toggleMobPw;
window.toggleMobileInsDrawer = toggleMobileInsDrawer;
window.loadInsCodesForCurrentUser = loadInsCodesForCurrentUser;
window.resetInsCodeStateOnLogout = resetInsCodeStateOnLogout;


// =========================================================================
// 📢 홈화면 우측 상단: 위라클 주요소식 (통합관리자페이지 app_notices 실시간 연동)
// =========================================================================
const DASH_NOTICE_CACHE_KEY = 'weracle_dashboard_notices_v1';
let dashNoticesList = [];

function formatDashNoticeDate(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return mm + '.' + dd;
  } catch (e) { return ''; }
}

function getDashNoticePriorityMeta(p) {
  if (p === 'urgent') return { cls: 'urgent', label: '🚨 긴급' };
  if (p === 'important') return { cls: 'important', label: '🔴 중요' };
  return { cls: 'normal', label: '📢 공지' };
}

function filterNoticesForCurrentUser(items) {
  const profile = (typeof getParentProp === 'function' ? getParentProp('currentProfile') : null) || window.currentProfile || null;
  const grade = String((profile && (profile.grade || profile.membership_grade)) || '').toLowerCase();
  const isVip = grade.includes('vip') || grade.includes('svip') || grade.includes('admin');
  return (Array.isArray(items) ? items : []).filter(n => {
    if (!n || !n.title) return false;
    const t = String(n.target || 'all').toLowerCase();
    if (t === 'all' || !t) return true;
    if (t === 'vip') return isVip;
    if (t === 'basic') return !isVip;
    return true;
  });
}

function renderDashboardNotices() {
  const listEl = document.getElementById('dashboardNoticeList');
  const cntEl = document.getElementById('dashNoticeCount');
  if (!listEl) return;

  const visible = filterNoticesForCurrentUser(dashNoticesList);
  if (cntEl) cntEl.textContent = visible.length + '건';

  if (visible.length === 0) {
    listEl.innerHTML = '<div class="wh-notice-empty">등록된 주요소식이 없습니다.<br>통합관리자페이지에서 공지를 등록하면 이곳에 표시됩니다.</div>';
    return;
  }

  listEl.innerHTML = visible.map((n, idx) => {
    const pm = getDashNoticePriorityMeta(n.priority);
    const dt = formatDashNoticeDate(n.created_at);
    return `
      <button type="button" class="wh-notice-item" onclick="openDashNoticeDetail(${idx})">
        <div class="wh-notice-top">
          <span class="wh-notice-pill ${pm.cls}">${pm.label}</span>
          <span class="wh-notice-date">${escapeHtml(dt)}</span>
        </div>
        <div class="wh-notice-title">${escapeHtml(n.title)}</div>
        ${n.image_url ? `<img class="wh-notice-thumb" src="${escapeHtml(n.image_url)}" alt="${escapeHtml(n.title)}" />` : ''}
        ${n.content ? `<div class="wh-notice-preview">${escapeHtml(String(n.content).replace(/\s+/g, ' '))}</div>` : ''}
      </button>
    `;
  }).join('');
}

function openDashNoticeDetail(idx) {
  const visible = filterNoticesForCurrentUser(dashNoticesList);
  const n = visible[idx];
  if (!n) return;
  const modal = document.getElementById('dashNoticeDetailModal');
  if (!modal) return;
  const pm = getDashNoticePriorityMeta(n.priority);
  const badgeEl = document.getElementById('dnModalBadge');
  const dateEl = document.getElementById('dnModalDate');
  const titleEl = document.getElementById('dnModalTitle');
  const bodyEl = document.getElementById('dnModalBody');
  const authEl = document.getElementById('dnModalAuthor');

  if (badgeEl) {
    badgeEl.className = 'wh-notice-pill ' + pm.cls;
    badgeEl.textContent = pm.label;
  }
  if (dateEl) {
    try {
      dateEl.textContent = n.created_at ? new Date(n.created_at).toLocaleDateString('ko-KR') : '';
    } catch (e) { dateEl.textContent = ''; }
  }
  const imgEl = document.getElementById('dnModalImg');
  if (imgEl) {
    if (n.image_url) {
      imgEl.src = n.image_url;
      imgEl.style.display = 'block';
    } else {
      imgEl.src = '';
      imgEl.style.display = 'none';
    }
  }
  if (titleEl) titleEl.textContent = n.title || '';
  if (bodyEl) {
    bodyEl.textContent = n.content || '';
    bodyEl.style.display = n.content ? 'block' : 'none';
  }
  if (authEl) authEl.textContent = n.author || '위라클 본사 관리자';

  modal.style.display = 'flex';
}

function closeDashNoticeDetail() {
  const modal = document.getElementById('dashNoticeDetailModal');
  if (modal) modal.style.display = 'none';
}

async function loadDashboardNotices() {
  // 1. 캐시 즉시 렌더
  try {
    const cached = localStorage.getItem(DASH_NOTICE_CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed)) {
        dashNoticesList = parsed;
        renderDashboardNotices();
      }
    }
  } catch (e) {}

  // 2. Supabase partners_settings (key='app_notices') 실시간 로드
  try {
    const url = `${PROMO_SUPABASE_URL}/rest/v1/partners_settings?key=eq.app_notices&select=value`;
    const res = await fetch(url, {
      headers: {
        apikey: PROMO_SUPABASE_ANON,
        Authorization: 'Bearer ' + PROMO_SUPABASE_ANON
      }
    });
    if (res.ok) {
      const rows = await res.json();
      if (Array.isArray(rows) && rows.length > 0 && Array.isArray(rows[0].value)) {
        dashNoticesList = rows[0].value;
        try { localStorage.setItem(DASH_NOTICE_CACHE_KEY, JSON.stringify(dashNoticesList)); } catch (e) {}
      } else {
        dashNoticesList = [];
      }
      renderDashboardNotices();
    }
  } catch (err) {
    console.warn('[DashNotices] load error:', err);
    renderDashboardNotices();
  }
}

(function bootDashNotices() {
  try { loadDashboardNotices(); } catch (e) {}
})();

window.loadDashboardNotices = loadDashboardNotices;
window.openDashNoticeDetail = openDashNoticeDetail;
window.closeDashNoticeDetail = closeDashNoticeDetail;
