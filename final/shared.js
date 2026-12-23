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
  ACTIVE_CARD: 'weracle_active_card_id',
  VAULT_OWNER: 'weracle_vault_owner_uid',
  BOJANG_COVER_CONFIG: 'weracle_bojang_cover_config'
};

function _isFileProtocolVault() {
  try { return window.location && window.location.protocol === 'file:'; } catch (e) { return false; }
}

function getSyncVaultUserId() {
  if (window.currentUser && window.currentUser.id) return String(window.currentUser.id);
  if (window.currentProfile && window.currentProfile.id) return String(window.currentProfile.id);
  try {
    if (window.parent && window.parent !== window) {
      if (window.parent.currentUser && window.parent.currentUser.id) return String(window.parent.currentUser.id);
      if (window.parent.currentProfile && window.parent.currentProfile.id) return String(window.parent.currentProfile.id);
    }
  } catch (e) {}
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('sb-') && k.endsWith('-auth-token')) {
        const parsed = JSON.parse(localStorage.getItem(k) || 'null');
        if (parsed && parsed.user && parsed.user.id) return String(parsed.user.id);
      }
    }
  } catch (e) {}
  return null;
}

function clearLocalVaultCaches() {
  window.__weracleCoverVaultMem = null;
  window.__weracleCardVaultMem = null;
  const keys = [
    STORAGE_KEYS.COVERS,
    STORAGE_KEYS.COVERS_STUDIO,
    STORAGE_KEYS.ACTIVE_COVER,
    STORAGE_KEYS.CARDS,
    STORAGE_KEYS.CARDS_LEGACY,
    STORAGE_KEYS.ACTIVE_CARD,
    STORAGE_KEYS.BOJANG_COVER_CONFIG
  ];
  keys.forEach(k => { try { localStorage.removeItem(k); } catch (e) {} });
}

function ensureVaultOwnerIsolation(explicitUid) {
  const uid = explicitUid ? String(explicitUid) : getSyncVaultUserId();
  let prevOwner = '';
  try { prevOwner = localStorage.getItem(STORAGE_KEYS.VAULT_OWNER) || ''; } catch (e) {}

  if (!uid) {
    if (!_isFileProtocolVault()) {
      // 웹 환경 비로그인 시 타인 로컬 캐시 노출 방지 (메모리만 비우고 읽기 차단)
      window.__weracleCoverVaultMem = null;
      window.__weracleCardVaultMem = null;
    }
    return { uid: null, prevOwner, changed: false };
  }

  if (prevOwner && prevOwner !== uid) {
    clearLocalVaultCaches();
    try { localStorage.setItem(STORAGE_KEYS.VAULT_OWNER, uid); } catch (e) {}
    return { uid, prevOwner, changed: true };
  }

  if (!prevOwner) {
    // 소유자 태그가 없던 구형 캐시(계정 불명)는 계정 혼선 방지를 위해 비우고 새 소유자로 확정
    // (클라우드 DB의 vault_covers_<uid> / vault_cards_<uid>에서 즉시 본인 데이터 복원)
    clearLocalVaultCaches();
    try { localStorage.setItem(STORAGE_KEYS.VAULT_OWNER, uid); } catch (e) {}
    return { uid, prevOwner: '', changed: true };
  }

  return { uid, prevOwner, changed: false };
}

window.getSyncVaultUserId = getSyncVaultUserId;
window.clearLocalVaultCaches = clearLocalVaultCaches;
window.ensureVaultOwnerIsolation = ensureVaultOwnerIsolation;

// 가짜 샘플 완전 배제: 초기 상태는 순수 빈 배열
const DEFAULT_COVERS = [];
const DEFAULT_CARDS = [];

// 메모리 안전 캐시 (localStorage 용량 초과 시에도 현재 세션 무중단 동작)
window.__weracleCoverVaultMem = window.__weracleCoverVaultMem || null;
window.__weracleCardVaultMem = window.__weracleCardVaultMem || null;
window.__weracleUploadedMediaCache = window.__weracleUploadedMediaCache || new Map();

// ==========================================================================
// 스튜디오/보관함 이미지 자동 경량화 & Supabase Storage(ad_media) 직통 업로드
// - Base64 원본(1~3MB)을 Storage URL(~100B)로 치환하여 5MB 한도 영구 해결
// ==========================================================================

function _getSupabaseStorageConfig() {
  const cfg = window.SUPABASE_CONFIG || (window.parent && window.parent !== window && window.parent.SUPABASE_CONFIG) || {};
  return {
    url: cfg.url || 'https://tjohrovsvgnkrlqhjkwt.supabase.co',
    key: cfg.anonKey || 'sb_publishable_m2fpA60L66F8uGnynEbmvg_BBepUlmR'
  };
}

function _quickStrHash(str) {
  let h = 2166136261;
  const len = str.length;
  const step = Math.max(1, Math.floor(len / 512));
  for (let i = 0; i < len; i += step) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return len + '_' + (h >>> 0).toString(36);
}

function optimizeStudioImage(fileOrDataUrl, options = {}) {
  const { isPng = false, maxDim = 1200, quality = 0.86 } = options;
  return new Promise((resolve) => {
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          let w = img.naturalWidth || img.width || 1;
          let h = img.naturalHeight || img.height || 1;
          if (w > maxDim || h > maxDim) {
            if (w >= h) {
              h = Math.max(1, Math.round((h * maxDim) / w));
              w = maxDim;
            } else {
              w = Math.max(1, Math.round((w * maxDim) / h));
              h = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!isPng) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, w, h);
          }
          ctx.drawImage(img, 0, 0, w, h);
          const outMime = isPng ? 'image/png' : 'image/jpeg';
          canvas.toBlob((blob) => {
            let fallbackDataUrl = '';
            try { fallbackDataUrl = canvas.toDataURL(outMime, isPng ? undefined : quality); } catch (e) {}
            resolve({ blob, mime: outMime, ext: isPng ? 'png' : 'jpg', dataUrl: fallbackDataUrl });
          }, outMime, isPng ? undefined : quality);
        } catch (e) {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      if (typeof fileOrDataUrl === 'string') {
        img.src = fileOrDataUrl;
      } else {
        const objUrl = URL.createObjectURL(fileOrDataUrl);
        img.onload = ((orig) => () => { try { URL.revokeObjectURL(objUrl); } catch (e) {} orig(); })(img.onload);
        img.src = objUrl;
      }
    } catch (e) {
      resolve(null);
    }
  });
}

async function uploadVaultImageToStorage(fileOrDataUrl, tag = 'img') {
  if (!fileOrDataUrl) return '';
  if (typeof fileOrDataUrl === 'string') {
    const s = fileOrDataUrl.trim();
    if (!s.startsWith('data:image/')) return s;
    if (s.startsWith('data:image/svg+xml')) return s;
    if (s.length < 12000) return s; // 12KB 미만 초소형은 그대로 유지
    const cacheKey = tag + ':' + _quickStrHash(s);
    if (window.__weracleUploadedMediaCache.has(cacheKey)) {
      return window.__weracleUploadedMediaCache.get(cacheKey);
    }
  }

  const isPng = Boolean(
    tag === 'logo' || tag === 'cutout' ||
    (typeof fileOrDataUrl === 'string' && /^data:image\/(png|webp)/i.test(fileOrDataUrl)) ||
    (fileOrDataUrl && typeof fileOrDataUrl === 'object' && /^image\/(png|webp)/i.test(fileOrDataUrl.type || ''))
  );
  const maxDim = (tag === 'logo') ? 900 : (isPng ? 1400 : 1800);
  const opt = await optimizeStudioImage(fileOrDataUrl, { isPng, maxDim, quality: 0.92 });

  let uploadBody = opt && opt.blob ? opt.blob : null;
  let mime = opt && opt.mime ? opt.mime : (isPng ? 'image/png' : 'image/jpeg');
  let ext = opt && opt.ext ? opt.ext : (isPng ? 'png' : 'jpg');

  if (!uploadBody && fileOrDataUrl instanceof Blob) {
    uploadBody = fileOrDataUrl;
  } else if (!uploadBody && typeof fileOrDataUrl === 'string' && fileOrDataUrl.startsWith('data:')) {
    try { uploadBody = await (await fetch(fileOrDataUrl)).blob(); } catch (e) {}
  }

  if (uploadBody) {
    try {
      const { url, key } = _getSupabaseStorageConfig();
      let uid = 'shared';
      try {
        const rawUid = await getCloudUserId();
        if (rawUid) uid = String(rawUid).replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 48) || 'shared';
      } catch (e) {}
      const safeTag = String(tag || 'img').replace(/[^a-z0-9_-]/gi, '').slice(0, 16) || 'img';
      const objectPath = `users/${uid}/studio_${safeTag}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${ext}`;
      const upRes = await fetch(`${url}/storage/v1/object/ad_media/${objectPath}`, {
        method: 'POST',
        headers: {
          'Content-Type': mime,
          'apikey': key,
          'Authorization': `Bearer ${key}`,
          'x-upsert': 'true'
        },
        body: uploadBody
      });
      if (upRes.ok) {
        const publicUrl = `${url}/storage/v1/object/public/ad_media/${objectPath}`;
        if (typeof fileOrDataUrl === 'string') {
          window.__weracleUploadedMediaCache.set(tag + ':' + _quickStrHash(fileOrDataUrl), publicUrl);
        }
        return publicUrl;
      }
    } catch (e) {
      console.warn('[Vault Storage] Direct upload fallback to compressed dataUrl:', e);
    }
  }

  // 네트워크 오프라인 등 예외 시: 초경량 압축본(max 720px JPEG/PNG) 반환하여 5MB 초과 방지
  if (opt && opt.dataUrl && opt.dataUrl.length < (typeof fileOrDataUrl === 'string' ? fileOrDataUrl.length : Infinity)) {
    const light = await optimizeStudioImage(fileOrDataUrl, { isPng, maxDim: 1000, quality: 0.85 });
    return (light && light.dataUrl) ? light.dataUrl : opt.dataUrl;
  }
  return (typeof fileOrDataUrl === 'string') ? fileOrDataUrl : '';
}

const _VAULT_MEDIA_FIELDS = [
  { key: 'photoUrl', tag: 'photo' },
  { key: 'photoSrc', tag: 'photo' },
  { key: 'logoUrl', tag: 'logo' },
  { key: 'logoSrc', tag: 'logo' },
  { key: 'avatarUrl', tag: 'avatar' },
  { key: 'avatar', tag: 'avatar' },
  { key: 'bgImage', tag: 'bg' },
  { key: 'bgImageUrl', tag: 'bg' },
  { key: 'customBg', tag: 'bg' },
  { key: 'customBgUrl', tag: 'bg' },
  { key: 'thumbnail', tag: 'thumb' },
  { key: 'thumbUrl', tag: 'thumb' }
];

async function offloadVaultItemMedia(item) {
  if (!item || typeof item !== 'object') return item;
  const targets = [item];
  if (item.state && typeof item.state === 'object') targets.push(item.state);

  for (const obj of targets) {
    for (const f of _VAULT_MEDIA_FIELDS) {
      const val = obj[f.key];
      if (typeof val === 'string' && val.startsWith('data:image/') && !val.startsWith('data:image/svg+xml') && val.length >= 12000) {
        const tag = (f.key === 'photoUrl' && (obj.photoShape === 'cutout' || val.startsWith('data:image/png'))) ? 'cutout' : f.tag;
        const uploaded = await uploadVaultImageToStorage(val, tag);
        if (uploaded) obj[f.key] = uploaded;
      }
    }
  }
  // 동일 항목 내 avatar / avatarUrl 동기화
  if (item.state && item.state.avatarUrl && item.avatar && item.avatar.startsWith('data:image/')) {
    item.avatar = item.state.avatarUrl;
  }
  if (item.state && item.state.avatarUrl && item.avatarUrl && item.avatarUrl.startsWith('data:image/')) {
    item.avatarUrl = item.state.avatarUrl;
  }
  return item;
}

async function offloadVaultListMedia(items) {
  if (!Array.isArray(items)) return [];
  for (let i = 0; i < items.length; i++) {
    await offloadVaultItemMedia(items[i]);
  }
  return items;
}

function _freeRedundantVaultLocalStorage() {
  try { localStorage.removeItem(STORAGE_KEYS.COVERS); } catch (e) {}
  try { localStorage.removeItem(STORAGE_KEYS.CARDS_LEGACY); } catch (e) {}
  try {
    const cut = localStorage.getItem('weracle_profile_cutout_latest');
    if (cut && cut.length > 200000) localStorage.removeItem('weracle_profile_cutout_latest');
  } catch (e) {}
}

window.uploadVaultImageToStorage = uploadVaultImageToStorage;
window.offloadVaultItemMedia = offloadVaultItemMedia;
window.offloadVaultListMedia = offloadVaultListMedia;

// ==========================================================================
// SUPABASE 클라우드 동기화 헬퍼 (다른 PC에서도 내 보관함 100% 노출)
// ==========================================================================

async function getCloudUserId() {
  const syncId = getSyncVaultUserId();
  if (syncId) return syncId;
  const client = await getSupabaseClient();
  if (client && client.auth) {
    try {
      const { data } = await client.auth.getSession();
      if (data && data.session && data.session.user) return String(data.session.user.id);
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

// 명함 보관함 클라우드 동기화 (로그인 계정 uid 엄격 격리)
async function syncCardVaultFromCloud() {
  const uid = await getCloudUserId();
  if (!uid) {
    if (!_isFileProtocolVault()) {
      clearLocalVaultCaches();
      return [];
    }
    return getCardVault();
  }

  const iso = ensureVaultOwnerIsolation(uid);
  const localList = iso.changed ? [] : getCardVault();
  const client = await getSupabaseClient();
  if (!client) return localList;

  try {
    const { data, error } = await client
      .from('partners_settings')
      .select('value')
      .eq('key', 'vault_cards_' + uid)
      .maybeSingle();

    if (!error) {
      if (data && Array.isArray(data.value)) {
        _writeCardVaultLocal(data.value, uid);
        return data.value;
      }
      // 해당 계정의 클라우드 보관함이 비어 있는 경우:
      // 다른 계정에서 전환됐거나 소유자 불일치 상태면 빈 배열로 깨끗하게 초기화!
      if (iso.changed || iso.prevOwner !== uid) {
        _writeCardVaultLocal([], uid);
        return [];
      }
      // 동일 본인 계정이 오프라인/로컬에만 임시 저장해 둔 데이터가 있으면 유지 + 클라우드 백업
      if (localList.length > 0) {
        saveCardVaultToCloud(localList).catch(() => {});
      }
      return localList;
    }
  } catch(e) {
    console.warn("Cloud card vault sync error:", e);
  }
  return localList;
}

async function saveCardVaultToCloud(items) {
  const list = Array.isArray(items) ? items : [];
  const uid = await getCloudUserId();
  if (uid) ensureVaultOwnerIsolation(uid);
  await offloadVaultListMedia(list);
  _writeCardVaultLocal(list, uid);
  const client = await getSupabaseClient();
  if (client && uid) {
    try {
      const { error } = await client.from('partners_settings').upsert({
        key: 'vault_cards_' + uid,
        value: list,
        description: `회원 [${uid}] 맞춤 디지털 명함 보관함 데이터`
      }, { onConflict: 'key' });
      if (!error) {
        console.log("Card vault successfully synced to Supabase Cloud!");
        return true;
      }
    } catch(e) {
      console.warn("Cloud card vault save warning:", e);
    }
  }
  return false;
}

// 표지 보관함 클라우드 동기화 (로그인 계정 uid 엄격 격리)
async function syncCoverVaultFromCloud() {
  const uid = await getCloudUserId();
  if (!uid) {
    if (!_isFileProtocolVault()) {
      clearLocalVaultCaches();
      return [];
    }
    return getCoverVault();
  }

  const iso = ensureVaultOwnerIsolation(uid);
  const localList = iso.changed ? [] : getCoverVault();
  const client = await getSupabaseClient();
  if (!client) return localList;

  try {
    const { data, error } = await client
      .from('partners_settings')
      .select('value')
      .eq('key', 'vault_covers_' + uid)
      .maybeSingle();

    if (!error) {
      if (data && Array.isArray(data.value)) {
        _writeCoverVaultLocal(data.value, uid);
        return data.value;
      }
      if (iso.changed || iso.prevOwner !== uid) {
        _writeCoverVaultLocal([], uid);
        return [];
      }
      if (localList.length > 0) {
        saveCoverVaultToCloud(localList).catch(() => {});
      }
      return localList;
    }
  } catch(e) {
    console.warn("Cloud cover vault sync error:", e);
  }
  return localList;
}

async function saveCoverVaultToCloud(items) {
  const list = Array.isArray(items) ? items : [];
  const uid = await getCloudUserId();
  if (uid) ensureVaultOwnerIsolation(uid);
  await offloadVaultListMedia(list);
  _writeCoverVaultLocal(list, uid);
  const client = await getSupabaseClient();
  if (client && uid) {
    try {
      const { error } = await client.from('partners_settings').upsert({
        key: 'vault_covers_' + uid,
        value: list,
        description: `회원 [${uid}] 맞춤 보장분석 표지 보관함 데이터`
      }, { onConflict: 'key' });
      if (!error) {
        console.log("Cover vault successfully synced to Supabase Cloud!");
        return true;
      }
    } catch(e) {
      console.warn("Cloud cover vault save warning:", e);
    }
  }
  return false;
}

// ==========================================================================
// 로컬 스토리지 헬퍼 (단일 정규 키 사용으로 2중 중복 낭비 제거 + 소유자 ID 태깅)
// ==========================================================================

function _writeCoverVaultLocal(items, explicitUid) {
  const list = Array.isArray(items) ? items : [];
  window.__weracleCoverVaultMem = list;
  const uid = explicitUid || getSyncVaultUserId();
  if (uid) {
    try { localStorage.setItem(STORAGE_KEYS.VAULT_OWNER, String(uid)); } catch (e) {}
  }
  // 중복 키 제거로 즉시 용량 2배 확보 (단일 정규 키: weracle_simple_cover_vault)
  try { localStorage.removeItem(STORAGE_KEYS.COVERS); } catch (e) {}
  try {
    localStorage.setItem(STORAGE_KEYS.COVERS_STUDIO, JSON.stringify(list));
    return true;
  } catch (e) {
    _freeRedundantVaultLocalStorage();
    try {
      localStorage.setItem(STORAGE_KEYS.COVERS_STUDIO, JSON.stringify(list));
      return true;
    } catch (e2) {
      console.warn('[Vault] localStorage quota tight for covers (cloud/memory active):', e2);
      return false;
    }
  }
}

function _writeCardVaultLocal(items, explicitUid) {
  const list = Array.isArray(items) ? items : [];
  window.__weracleCardVaultMem = list;
  const uid = explicitUid || getSyncVaultUserId();
  if (uid) {
    try { localStorage.setItem(STORAGE_KEYS.VAULT_OWNER, String(uid)); } catch (e) {}
  }
  // 중복 키 제거로 즉시 용량 2배 확보 (단일 정규 키: weracle_card_vault_v2)
  try { localStorage.removeItem(STORAGE_KEYS.CARDS_LEGACY); } catch (e) {}
  try {
    localStorage.setItem(STORAGE_KEYS.CARDS, JSON.stringify(list));
    return true;
  } catch (e) {
    _freeRedundantVaultLocalStorage();
    try {
      localStorage.setItem(STORAGE_KEYS.CARDS, JSON.stringify(list));
      return true;
    } catch (e2) {
      console.warn('[Vault] localStorage quota tight for cards (cloud/memory active):', e2);
      return false;
    }
  }
}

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
  const activeUid = getSyncVaultUserId();
  if (!activeUid && !_isFileProtocolVault()) {
    window.__weracleCoverVaultMem = null;
    return [];
  }
  if (activeUid) {
    ensureVaultOwnerIsolation(activeUid);
  }
  try {
    const rawStudio = localStorage.getItem(STORAGE_KEYS.COVERS_STUDIO);
    const rawLegacy = localStorage.getItem(STORAGE_KEYS.COVERS);
    const merged = [];
    const seen = new Set();
    let hadLegacyDuplicate = Boolean(rawLegacy);
    let needsResave = false;

    for (const raw of [rawStudio, rawLegacy]) {
      if (!raw) continue;
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          parsed.forEach((c, i) => {
            if (!c || c.isPreset || String(c.id).startsWith('preset_')) {
              needsResave = true;
              return;
            }
            const norm = normalizeCoverData(c, i);
            if (!c.id) needsResave = true;
            if (!seen.has(norm.id)) {
              seen.add(norm.id);
              merged.push(norm);
            }
          });
        }
      } catch (e) {}
    }

    if (merged.length > 0) {
      if (hadLegacyDuplicate || needsResave) {
        _writeCoverVaultLocal(merged);
      } else {
        window.__weracleCoverVaultMem = merged;
      }
      return merged;
    }
  } catch (e) {}
  return Array.isArray(window.__weracleCoverVaultMem) ? window.__weracleCoverVaultMem : [];
}

function saveCoverVault(items, syncCloud = true) {
  const list = Array.isArray(items) ? items : [];
  const localOk = _writeCoverVaultLocal(list);
  if (syncCloud) {
    saveCoverVaultToCloud(list).catch(() => {});
  } else if (!localOk) {
    // 로컬이 꽉 찼을 때는 백그라운드로 이미지 경량화 후 재저장
    offloadVaultListMedia(list).then(() => _writeCoverVaultLocal(list)).catch(() => {});
  }
}

async function saveCoverVaultSmart(items) {
  const list = Array.isArray(items) ? items : [];
  await offloadVaultListMedia(list);
  const localOk = _writeCoverVaultLocal(list);
  const cloudOk = await saveCoverVaultToCloud(list).catch(() => false);
  return { ok: localOk || cloudOk, localOk, cloudOk, list };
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
  try { localStorage.setItem(STORAGE_KEYS.ACTIVE_COVER, id); } catch (e) {}
}

function getCardVault() {
  const activeUid = getSyncVaultUserId();
  if (!activeUid && !_isFileProtocolVault()) {
    window.__weracleCardVaultMem = null;
    return [];
  }
  if (activeUid) {
    ensureVaultOwnerIsolation(activeUid);
  }
  try {
    const rawPrimary = localStorage.getItem(STORAGE_KEYS.CARDS);
    const rawLegacy = localStorage.getItem(STORAGE_KEYS.CARDS_LEGACY);
    const merged = [];
    const seen = new Set();
    let hadLegacyDuplicate = Boolean(rawLegacy);
    let needsResave = false;

    for (const raw of [rawPrimary, rawLegacy]) {
      if (!raw) continue;
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          parsed.forEach((c, i) => {
            if (!c || c.isPreset || String(c.id).startsWith('preset_')) {
              needsResave = true;
              return;
            }
            const norm = normalizeCardData(c, i);
            if (!c.id) needsResave = true;
            if (!seen.has(norm.id)) {
              seen.add(norm.id);
              merged.push(norm);
            }
          });
        }
      } catch (e) {}
    }

    if (merged.length > 0) {
      if (hadLegacyDuplicate || needsResave) {
        _writeCardVaultLocal(merged);
      } else {
        window.__weracleCardVaultMem = merged;
      }
      return merged;
    }
  } catch (e) {}
  return Array.isArray(window.__weracleCardVaultMem) ? window.__weracleCardVaultMem : [];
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
    photoPosY: item.photoPosY !== undefined ? item.photoPosY : (rawState.photoPosY !== undefined ? rawState.photoPosY : 15),
    photoZoom: item.photoZoom !== undefined ? item.photoZoom : (rawState.photoZoom !== undefined ? rawState.photoZoom : 100),
    photoFitMode: item.photoFitMode || rawState.photoFitMode || '',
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
  const list = Array.isArray(items) ? items : [];
  const localOk = _writeCardVaultLocal(list);
  if (syncCloud) {
    saveCardVaultToCloud(list).catch(() => {});
  } else if (!localOk) {
    offloadVaultListMedia(list).then(() => _writeCardVaultLocal(list)).catch(() => {});
  }
}

async function saveCardVaultSmart(items) {
  const list = Array.isArray(items) ? items : [];
  await offloadVaultListMedia(list);
  const localOk = _writeCardVaultLocal(list);
  const cloudOk = await saveCardVaultToCloud(list).catch(() => false);
  return { ok: localOk || cloudOk, localOk, cloudOk, list };
}

window.saveCoverVaultSmart = saveCoverVaultSmart;
window.saveCardVaultSmart = saveCardVaultSmart;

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
  try { localStorage.setItem(STORAGE_KEYS.ACTIVE_CARD, id); } catch (e) {}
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


// ==========================================================================
// 위라클랩 방문 · 페이지 접속 · 서비스 이용 자동 추적 헬퍼 (무차단 비동기)
// ==========================================================================
(function (win) {
  if (win.weracleTrack) return;
  function getIds() {
    let vid = '', sid = '';
    try {
      vid = localStorage.getItem('weracle_vid') || '';
      if (!vid) {
        vid = 'v_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 9);
        localStorage.setItem('weracle_vid', vid);
      }
      sid = sessionStorage.getItem('weracle_sid') || '';
      if (!sid) {
        sid = 's_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
        sessionStorage.setItem('weracle_sid', sid);
      }
    } catch (_) {}
    return { vid, sid };
  }
  function getUserMeta() {
    let u = null, p = null;
    try {
      u = win.currentUser || (win.parent && win.parent !== win && win.parent.currentUser) || null;
      p = win.currentProfile || (win.parent && win.parent !== win && win.parent.currentProfile) || null;
    } catch (_) {}
    if (!p) {
      try { const raw = localStorage.getItem('cached_profile'); if (raw) p = JSON.parse(raw); } catch (_) {}
    }
    return {
      user_id: (u && u.id) || (p && p.id) || null,
      user_name: (p && (p.name || p.nickname)) || (u && u.email ? u.email.split('@')[0] : null),
      user_email: (u && u.email) || (p && p.email) || null
    };
  }
  win.weracleTrack = function (eventType, opts) {
    try {
      if (win.location && win.location.protocol === 'file:') return;
      const { vid, sid } = getIds();
      const user = getUserMeta();
      const payload = Object.assign({
        event_type: eventType,
        visitor_id: vid,
        session_id: sid
      }, user, opts || {});
      fetch('/api/analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true
      }).catch(() => {});
    } catch (_) {}
  };
  win.weracleTrackService = function (serviceKey, serviceLabel, meta) {
    win.weracleTrack('service_use', {
      page_key: (meta && meta.page_key) || null,
      page_label: (meta && meta.page_label) || null,
      service_key: serviceKey,
      service_label: serviceLabel,
      meta: meta || {}
    });
  };
})(window);
