/**
 * 위라클 보관함 & 편집 시스템 공통 데이터 및 스토리지 (shared.js)
 * - 브라우저 로컬스토리지 + 수파베이스(Supabase) 클라우드 DB 하이브리드 연동
 * - 가짜 샘플 완전 제거 (사용자가 직접 저장한 데이터만 깨끗하게 표시)
 * - 다른 PC 및 모바일 기기 간 100% 클라우드 동기화 지원
 */

const STORAGE_KEYS = {
  COVERS: 'weracle_a4_cover_library_v2',
  COVERS_STUDIO: 'weracle_simple_cover_vault',
  ACTIVE_COVER: 'weracle_active_cover_id',
  CARDS: 'weracle_card_vault_v2',
  CARDS_LEGACY: 'weracle_digital_cards',
  ACTIVE_CARD: 'weracle_active_card_id'
};

// 가짜 샘플 완전 배제: 초기 상태는 순수 빈 배열
const DEFAULT_COVERS = [];
const DEFAULT_CARDS = [];

// ==========================================================================
// SUPABASE 클라우드 동기화 헬퍼 (다른 PC에서도 내 보관함 100% 노출)
// ==========================================================================

async function getCloudUserId() {
  if (window.currentUser && window.currentUser.id) return window.currentUser.id;
  if (window.currentProfile && window.currentProfile.id) return window.currentProfile.id;
  try {
    if (window.parent && window.parent !== window) {
      if (window.parent.currentUser && window.parent.currentUser.id) return window.parent.currentUser.id;
      if (window.parent.currentProfile && window.parent.currentProfile.id) return window.parent.currentProfile.id;
    }
  } catch(e) {}
  const client = await getSupabaseClient();
  if (client && client.auth) {
    try {
      const { data } = await client.auth.getSession();
      if (data && data.session && data.session.user) return data.session.user.id;
    } catch(e) {}
  }
  return null;
}

async function getSupabaseClient() {
  if (window.sb) return window.sb;
  try {
    if (window.parent && window.parent !== window && window.parent.sb) return window.parent.sb;
  } catch(e) {}
  if (typeof initSupabaseConfigOnly === 'function') {
    try { return await initSupabaseConfigOnly(); } catch(e) {}
  }
  if (window.supabase && window.SUPABASE_CONFIG) {
    try {
      window.sb = window.supabase.createClient(window.SUPABASE_CONFIG.url, window.SUPABASE_CONFIG.anonKey);
      return window.sb;
    } catch(e) {}
  }
  return null;
}

// 명함 보관함 클라우드 동기화
async function syncCardVaultFromCloud() {
  const localList = getCardVault();
  const client = await getSupabaseClient();
  const uid = await getCloudUserId();
  if (!client || !uid) return localList;

  try {
    const { data, error } = await client
      .from('partners_settings')
      .select('value')
      .eq('key', 'vault_cards_' + uid)
      .maybeSingle();

    if (!error && data && Array.isArray(data.value)) {
      saveCardVault(data.value, false); // 로컬 저장소 갱신
      return data.value;
    }
  } catch(e) {
    console.warn("Cloud card vault sync error:", e);
  }
  return localList;
}

async function saveCardVaultToCloud(items) {
  saveCardVault(items, false); // 로컬 즉시 저장 (재귀 호출 방지)
  const client = await getSupabaseClient();
  const uid = await getCloudUserId();
  if (client && uid) {
    try {
      await client.from('partners_settings').upsert({
        key: 'vault_cards_' + uid,
        value: items,
        description: `회원 [${uid}] 맞춤 디지털 명함 보관함 데이터`
      }, { onConflict: 'key' });
      console.log("Card vault successfully synced to Supabase Cloud!");
    } catch(e) {
      console.warn("Cloud card vault save warning:", e);
    }
  }
}

// 표지 보관함 클라우드 동기화
async function syncCoverVaultFromCloud() {
  const localList = getCoverVault();
  const client = await getSupabaseClient();
  const uid = await getCloudUserId();
  if (!client || !uid) return localList;

  try {
    const { data, error } = await client
      .from('partners_settings')
      .select('value')
      .eq('key', 'vault_covers_' + uid)
      .maybeSingle();

    if (!error && data && Array.isArray(data.value)) {
      saveCoverVault(data.value, false);
      return data.value;
    }
  } catch(e) {
    console.warn("Cloud cover vault sync error:", e);
  }
  return localList;
}

async function saveCoverVaultToCloud(items) {
  saveCoverVault(items, false); // 로컬 즉시 저장 (재귀 호출 방지)
  const client = await getSupabaseClient();
  const uid = await getCloudUserId();
  if (client && uid) {
    try {
      await client.from('partners_settings').upsert({
        key: 'vault_covers_' + uid,
        value: items,
        description: `회원 [${uid}] 맞춤 보장분석 표지 보관함 데이터`
      }, { onConflict: 'key' });
      console.log("Cover vault successfully synced to Supabase Cloud!");
    } catch(e) {
      console.warn("Cloud cover vault save warning:", e);
    }
  }
}

// ==========================================================================
// 로컬 스토리지 헬퍼 (클라우드 미연동 시 또는 빠른 로컬 캐시용)
// ==========================================================================

function initVaultStorage() {
  // 가짜 샘플 자동 주입 코드 완전 배제
}

function normalizeCoverData(item, idx) {
  if (!item) return null;
  const rawState = item.state || item;
  const uniqueId = item.id || ('cover_' + Date.now() + '_' + (idx !== undefined ? idx : '') + '_' + Math.random().toString(36).substring(2, 7));
  return {
    ...item,
    id: uniqueId,
    title: item.title || rawState.title || rawState.headline || '보장분석 보고서',
    subtitle: item.subtitle || rawState.subtitle || rawState.subHeadline || '',
    badgeText: item.badgeText || rawState.badgeText || rawState.badge || 'CONFIDENTIAL REPORT',
    clientName: item.clientName || rawState.clientName || '고객님',
    plannerName: item.plannerName || rawState.plannerName || '설계사',
    plannerTitle: item.plannerTitle || rawState.plannerTitle || rawState.officialTitle || '수석 컨설턴트',
    officialTitle: item.officialTitle || rawState.officialTitle || item.plannerTitle || rawState.plannerTitle || '수석 컨설턴트',
    agency: item.agency || rawState.agency || rawState.company || '위라클 파이낸셜',
    company: item.company || rawState.company || item.agency || rawState.agency || '위라클 파이낸셜',
    phone: item.phone || rawState.phone || '',
    email: item.email || rawState.email || '',
    date: item.date || rawState.date || new Date().toLocaleDateString('ko-KR'),
    themeType: item.themeType || rawState.selectedTheme || rawState.themeType || 'design_01',
    bgGradient: item.bgGradient || rawState.bgGradient || 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
    mainColor: item.mainColor || rawState.mainColor || '#0284c7',
    accentColor: item.accentColor || rawState.accentColor || '#38bdf8',
    isLight: item.isLight !== undefined ? item.isLight : (rawState.isLight !== undefined ? rawState.isLight : false),
    tag: item.tag || rawState.tag || '맞춤 표지',
    updatedAt: item.savedAt || item.updatedAt || item.date || new Date().toLocaleDateString('ko-KR')
  };
}

function getCoverVault() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.COVERS) || localStorage.getItem(STORAGE_KEYS.COVERS_STUDIO);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        // 기존 브라우저에 남아있던 가짜 샘플(preset_, 김위라 등) 영구 정제
        const cleaned = parsed.filter(c => c && !c.isPreset && !String(c.id).startsWith('preset_'));
        let needsResave = (cleaned.length !== parsed.length);
        const normalized = cleaned.map((c, i) => {
          if (!c || !c.id) needsResave = true;
          return normalizeCoverData(c, i);
        });
        if (needsResave) {
          localStorage.setItem(STORAGE_KEYS.COVERS, JSON.stringify(normalized));
          localStorage.setItem(STORAGE_KEYS.COVERS_STUDIO, JSON.stringify(normalized));
        }
        return normalized;
      }
    }
  } catch (e) {}
  return [];
}

function saveCoverVault(items, syncCloud = true) {
  try {
    const list = Array.isArray(items) ? items : [];
    localStorage.setItem(STORAGE_KEYS.COVERS, JSON.stringify(list));
    localStorage.setItem(STORAGE_KEYS.COVERS_STUDIO, JSON.stringify(list));
  } catch (e) {
    if (e && (e.name === 'QuotaExceededError' || e.code === 22 || e.code === 1014)) {
      alert('브라우저 로컬 저장 한도(5MB)를 초과했습니다. 보관함의 오래된 항목을 정리해 주세요.');
    }
  }
  if (syncCloud) {
    saveCoverVaultToCloud(items).catch(() => {});
  }
}

function getActiveCover() {
  const id = localStorage.getItem(STORAGE_KEYS.ACTIVE_COVER);
  const vault = getCoverVault();
  if (id) {
    const found = vault.find(c => c.id === id);
    if (found) return found;
  }
  return vault[0] || null;
}

function setActiveCover(id) {
  localStorage.setItem(STORAGE_KEYS.ACTIVE_COVER, id);
}

function getCardVault() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CARDS) || localStorage.getItem(STORAGE_KEYS.CARDS_LEGACY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        // 기존 브라우저에 남아있던 가짜 샘플(preset_, 김위라 등) 영구 정제
        const cleaned = parsed.filter(c => c && !c.isPreset && !String(c.id).startsWith('preset_'));
        let needsResave = (cleaned.length !== parsed.length);
        const normalized = cleaned.map((c, i) => {
          if (!c || !c.id) needsResave = true;
          return normalizeCardData(c, i);
        });
        if (needsResave) {
          localStorage.setItem(STORAGE_KEYS.CARDS, JSON.stringify(normalized));
          localStorage.setItem(STORAGE_KEYS.CARDS_LEGACY, JSON.stringify(normalized));
        }
        return normalized;
      }
    }
  } catch (e) {}
  return [];
}

function normalizeCardData(item, idx) {
  if (!item) return null;
  const rawState = item.state || item;
  const uniqueId = item.id || ('card_' + Date.now() + '_' + (idx !== undefined ? idx : '') + '_' + Math.random().toString(36).substring(2, 7));
  const tags = item.tags || rawState.tags || [];
  const tagsArray = Array.isArray(tags) ? tags : (typeof tags === 'string' ? tags.split(',').map(t => t.trim()).filter(Boolean) : []);

  return {
    ...item,
    id: uniqueId,
    title: item.title || rawState.title || (rawState.name ? (rawState.name + ' 명함') : '설계사 명함'),
    name: item.name || rawState.name || '설계사',
    job: item.job || rawState.job || item.officialTitle || rawState.officialTitle || '수석 컨설턴트',
    officialTitle: item.officialTitle || rawState.officialTitle || item.job || rawState.job || '수석 컨설턴트',
    comp: item.comp || rawState.comp || item.company || rawState.company || '위라클 파이낸셜',
    company: item.company || rawState.company || item.comp || rawState.comp || '위라클 파이낸셜',
    slogan: item.slogan || rawState.slogan || item.quote || rawState.quote || '',
    phone: item.phone || rawState.phone || '',
    email: item.email || rawState.email || '',
    avatar: item.avatar || rawState.avatar || item.avatarUrl || rawState.avatarUrl || rawState.photoSrc || '',
    avatarUrl: item.avatarUrl || rawState.avatarUrl || item.avatar || rawState.avatar || rawState.photoSrc || '',
    tags: tagsArray,
    cardDesignId: item.cardDesignId || rawState.cardDesignId || item.designId || 'design_1',
    stickers: item.stickers || rawState.stickers || [],
    photoPosX: item.photoPosX !== undefined ? item.photoPosX : (rawState.photoPosX !== undefined ? rawState.photoPosX : 50),
    photoPosY: item.photoPosY !== undefined ? item.photoPosY : (rawState.photoPosY !== undefined ? rawState.photoPosY : 50),
    photoZoom: item.photoZoom !== undefined ? item.photoZoom : (rawState.photoZoom !== undefined ? rawState.photoZoom : 100),
    logoPosX: item.logoPosX !== undefined ? item.logoPosX : (rawState.logoPosX !== undefined ? rawState.logoPosX : 50),
    logoPosY: item.logoPosY !== undefined ? item.logoPosY : (rawState.logoPosY !== undefined ? rawState.logoPosY : 50),
    logoSize: item.logoSize !== undefined ? item.logoSize : (rawState.logoSize !== undefined ? rawState.logoSize : 100),
    bgGradient: item.bgGradient || rawState.bgGradient || 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
    mainColor: item.mainColor || rawState.mainColor || '#0284c7',
    accentColor: item.accentColor || rawState.accentColor || '#38bdf8',
    isLight: item.isLight !== undefined ? item.isLight : (rawState.isLight !== undefined ? rawState.isLight : false),
    tag: item.tag || rawState.tag || '맞춤 명함',
    state: item.state || null,
    updatedAt: item.savedAt || item.updatedAt || new Date().toLocaleDateString('ko-KR')
  };
}

function saveCardVault(items, syncCloud = true) {
  try {
    const list = Array.isArray(items) ? items : [];
    localStorage.setItem(STORAGE_KEYS.CARDS, JSON.stringify(list));
    localStorage.setItem(STORAGE_KEYS.CARDS_LEGACY, JSON.stringify(list));
  } catch (e) {
    if (e && (e.name === 'QuotaExceededError' || e.code === 22 || e.code === 1014)) {
      alert('브라우저 로컬 저장 한도(5MB)를 초과했습니다. 보관함의 오래된 항목을 정리해 주세요.');
    }
  }
  if (syncCloud) {
    saveCardVaultToCloud(items).catch(() => {});
  }
}

function getActiveCard() {
  const id = localStorage.getItem(STORAGE_KEYS.ACTIVE_CARD);
  const vault = getCardVault();
  if (id) {
    const found = vault.find(c => c.id === id);
    if (found) return found;
  }
  return vault[0] || null;
}

function setActiveCard(id) {
  localStorage.setItem(STORAGE_KEYS.ACTIVE_CARD, id);
}

function showToast(message, type = 'success') {
  let toastContainer = document.getElementById('vault-toast-container');
  if (!toastContainer) {
    toastContainer = document.createElement('div');
    toastContainer.id = 'vault-toast-container';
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
  const bg = type === 'error' ? '#ef4444' : '#0284c7';
  toast.style.cssText = `
    background: ${bg};
    color: #ffffff;
    padding: 12px 20px;
    border-radius: 12px;
    box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.2);
    font-size: 13.5px;
    font-weight: 700;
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
