/**
 * 위라클랩 보장분석·가입제안서 통합 브릿지 v2 (bojang_bridge_v2.js)
 * 1) 마이페이지 로고 연동 + 미등록 시 마이프로필 사진 로고 자동 대체 (모든 A4 페이지 상단 우측 헤더)
 * 2) 디자인 스튜디오 & 표지 보관함 연동 (제안서/보장분석 표지 선택 · 실시간 프리뷰 · PDF 1페이지 결합 · 페이지 번호 정합성)
 * 3) 서버 공용 Gemini API (/api/gemini) 자동 연동
 * 4) IndexedDB 기반 계정별 「최근 작업 리포트 보관함」(최대 15건 · 30일 보관 · 재편집 복원)
 */
(function (window) {
  'use strict';

  const SUPABASE_URL = 'https://tjohrovsvgnkrlqhjkwt.supabase.co';
  const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRqb2hyb3Zzdmdua3JscWhqa3d0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE2Nzk4MDQsImV4cCI6MjA4NzI1NTgwNH0.vT5s1R0gW7kF4-6gG42B7x84B-M6E8-j9s4Q4E9t7oA';

  const state = {
    profile: null,
    brandMode: 'default', // 'logo' | 'avatar' | 'default'
    brandImgUrl: '',
    brandDataUrl: '',
    plannerName: '',
    plannerTitle: '',
    plannerCompany: '',
    plannerPhone: '',

    vaultItems: [],
    selectedCoverId: null,
    includeCover: true,
    vaultFilter: 'auto', // 'auto' | 'all' | 'proposal' | 'analysis'
    activeDocCategory: 'proposal', // 'proposal' | 'analysis'
    currentClientName: '',

    serverGeminiReady: null,
    previewFrameReady: false
  };

  function isLegacySampleLogo(url) {
    if (!url || typeof url !== 'string') return true;
    const s = url.trim();
    if (!s) return true;
    if (s.includes('560fa4f67c898.png')) return true;
    if (s.includes('default_logo')) return true;
    return false;
  }

  function isLegacySampleAvatar(url) {
    if (!url || typeof url !== 'string') return true;
    const s = url.trim();
    if (!s) return true;
    if (s.includes('api.dicebear.com')) return true;
    if (s.includes('default_advisor_cutout.png')) return true;
    return false;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function hasActiveSupabaseToken() {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('sb-') && k.endsWith('-auth-token')) {
          const parsed = JSON.parse(localStorage.getItem(k) || 'null');
          if (parsed && parsed.access_token) return parsed;
        }
      }
    } catch (e) {}
    return null;
  }

  function readLocalProfile() {
    let p = null;
    try {
      if (window.parent && window.parent !== window && window.parent.currentProfile) {
        p = Object.assign({}, window.parent.currentProfile);
      }
    } catch (e) {}
    if (!p && window.currentProfile) {
      p = Object.assign({}, window.currentProfile);
    }
    if (!p) {
      try {
        const cached = localStorage.getItem('cached_profile');
        if (cached && (hasActiveSupabaseToken() || window.location.protocol === 'file:')) {
          p = JSON.parse(cached);
        }
      } catch (e) {}
    }
    return p || {};
  }

  async function imageToDataUrl(url) {
    if (!url) return '';
    if (url.startsWith('data:image/')) return url;
    try {
      const res = await fetch(url, { mode: 'cors' });
      if (!res.ok) return url;
      const blob = await res.blob();
      return await new Promise((resolve) => {
        const fr = new FileReader();
        fr.onloadend = () => resolve(fr.result || url);
        fr.onerror = () => resolve(url);
        fr.readAsDataURL(blob);
      });
    } catch (e) {
      return url;
    }
  }

  // =========================================================================
  // 1. 마이페이지 로고 -> 미등록 시 마이프로필 사진 자동 대체 엔진
  // =========================================================================
  async function syncBrandFromMyPage() {
    const p = readLocalProfile();

    try {
      const tok = hasActiveSupabaseToken();
      const activeUid = resolveActiveBojangUserId(tok, p);
      if (activeUid) {
        const iso = ensureBojangVaultOwnerIsolation(activeUid);
        if (tok && tok.access_token) {
          const resp = await fetch(
            `${SUPABASE_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(activeUid)}&select=id,name,nickname,position,company,phone,logo_url,avatar_url`,
            {
              headers: {
                apikey: SUPABASE_ANON_KEY,
                Authorization: 'Bearer ' + tok.access_token
              }
            }
          );
          if (resp.ok) {
            const rows = await resp.json();
            if (Array.isArray(rows) && rows[0]) {
              Object.assign(p, rows[0]);
            }
          }
        }

        // 클라우드 표지 보관함 (partners_settings: vault_covers_<uid>) 직접 동기화
        try {
          const vKey = 'vault_covers_' + activeUid;
          const vResp = await fetch(
            `${SUPABASE_URL}/rest/v1/partners_settings?key=eq.${encodeURIComponent(vKey)}&select=value`,
            {
              headers: {
                apikey: SUPABASE_ANON_KEY,
                Authorization: 'Bearer ' + ((tok && tok.access_token) || SUPABASE_ANON_KEY)
              }
            }
          );
          if (vResp.ok) {
            const vRows = await vResp.json();
            if (Array.isArray(vRows) && vRows[0] && Array.isArray(vRows[0].value)) {
              replaceVaultWithCloudItems(activeUid, vRows[0].value);
            } else if (iso.changed) {
              replaceVaultWithCloudItems(activeUid, []);
            }
            loadVaultLibrary();
          }
        } catch (ve) {}
      }
    } catch (e) {}

    state.profile = p;
    state.plannerName = p.name || p.nickname || p.full_name || '';
    state.plannerTitle = p.position || p.official_title || p.role_title || '';
    state.plannerCompany = p.company || p.team || '';
    state.plannerPhone = p.phone || p.mobile || '';

    const lsLogo = (() => { try { return localStorage.getItem('weracle_user_logo') || localStorage.getItem('user_logo') || ''; } catch (e) { return ''; } })();
    const lsAvatar = (() => { try { return localStorage.getItem('weracle_user_avatar') || ''; } catch (e) { return ''; } })();

    const profLogo = p.logo_url || '';
    const profAvatar = p.avatar_url || p.photo_url || p.profile_image || '';

    const validLogo = !isLegacySampleLogo(profLogo) ? profLogo : (!isLegacySampleLogo(lsLogo) ? lsLogo : '');
    const validAvatar = !isLegacySampleAvatar(profAvatar) ? profAvatar : (!isLegacySampleAvatar(lsAvatar) ? lsAvatar : '');

    if (validLogo) {
      state.brandMode = 'logo';
      state.brandImgUrl = validLogo;
      state.brandDataUrl = await imageToDataUrl(validLogo);
    } else if (validAvatar) {
      state.brandMode = 'avatar';
      state.brandImgUrl = validAvatar;
      state.brandDataUrl = await imageToDataUrl(validAvatar);
    } else {
      state.brandMode = 'default';
      state.brandImgUrl = '';
      state.brandDataUrl = '';
    }

    updateBrandStatusUI();
    applyHeaderBrandToAllPages();
    syncProfileToPreviewIframe();
    if (typeof window.onBojangBridgeIdentityReady === 'function') {
      try { window.onBojangBridgeIdentityReady(getActiveOwnerKey()); } catch (e) {}
    }
  }

  function updateBrandStatusUI() {
    const pill = document.getElementById('brandSyncPill');
    if (!pill) return;
    if (state.brandMode === 'logo') {
      pill.innerHTML = `<img src="${state.brandDataUrl || state.brandImgUrl}" alt="로고" style="height:18px; max-width:54px; object-fit:contain; border-radius:3px; background:#fff; padding:1px 3px;"> <span>마이페이지 로고 전 페이지 적용</span>`;
      pill.style.background = '#ecfdf5';
      pill.style.borderColor = '#86efac';
      pill.style.color = '#166534';
    } else if (state.brandMode === 'avatar') {
      pill.innerHTML = `<img src="${state.brandDataUrl || state.brandImgUrl}" alt="프로필" style="width:18px; height:18px; border-radius:50%; object-fit:cover; border:1px solid #93c5fd;"> <span>로고 미등록 · 프로필 사진 로고 자동대체</span>`;
      pill.style.background = '#eff6ff';
      pill.style.borderColor = '#93c5fd';
      pill.style.color = '#1e40af';
    } else {
      pill.innerHTML = `<span>✨ 마이페이지 로고/프로필 미등록 (기본 워드마크)</span>`;
      pill.style.background = '#f8fafc';
      pill.style.borderColor = '#cbd5e1';
      pill.style.color = '#475569';
    }
  }

  function buildHeaderBrandHtml() {
    const src = state.brandDataUrl || state.brandImgUrl;
    if (state.brandMode === 'logo' && src) {
      return `
        <div class="p-brand-slot p-brand-logo-slot" title="마이페이지 등록 로고">
          <img src="${src}" class="p-brand-logo-img" crossorigin="anonymous" alt="브랜드 로고" />
        </div>
      `;
    }
    if (state.brandMode === 'avatar' && src) {
      const label = [state.plannerName, state.plannerTitle].filter(Boolean).join(' ') || state.plannerCompany || '담당 설계사';
      return `
        <div class="p-brand-slot p-brand-avatar-slot" title="마이프로필 사진 로고 자동대체">
          <img src="${src}" class="p-brand-avatar-img" crossorigin="anonymous" alt="프로필 로고" />
          <div class="p-brand-avatar-meta">
            <span class="p-brand-avatar-name">${escapeHtml(label)}</span>
            ${state.plannerCompany ? `<span class="p-brand-avatar-org">${escapeHtml(state.plannerCompany)}</span>` : ''}
          </div>
        </div>
      `;
    }
    return `
      <div class="p-brand-slot p-brand-default-slot">
        <span class="p-brand-wordmark">WERACLE LAB</span>
      </div>
    `;
  }

  function willIncludeCoverPage() {
    if (!state.includeCover) return false;
    return !!(getSelectedCover() || state.previewFrameReady);
  }

  function applyHeaderBrandToAllPages(explicitCoverOffset) {
    const pages = document.querySelectorAll('.a4-page:not(.is-page-hidden):not(.a4-cover-preview)');
    const brandHtml = buildHeaderBrandHtml();
    const coverOffset = typeof explicitCoverOffset === 'number'
      ? explicitCoverOffset
      : (willIncludeCoverPage() ? 1 : 0);

    pages.forEach((p, i) => {
      const header = p.querySelector('.p-header');
      if (!header) return;

      let rightWrap = header.querySelector('.p-header-right');
      if (!rightWrap) {
        rightWrap = document.createElement('div');
        rightWrap.className = 'p-header-right';
        const oldNum = header.querySelector(':scope > .p-page-num');
        header.appendChild(rightWrap);
        if (oldNum) rightWrap.appendChild(oldNum);
      }

      const brandSlot = rightWrap.querySelector('.p-brand-slot');
      if (brandSlot) {
        brandSlot.outerHTML = brandHtml;
      } else {
        rightWrap.insertAdjacentHTML('afterbegin', brandHtml);
      }

      let numEl = rightWrap.querySelector('.p-page-num');
      if (!numEl) {
        numEl = document.createElement('div');
        numEl.className = 'p-page-num';
        rightWrap.appendChild(numEl);
      }
      const totalWithCover = pages.length + coverOffset;
      numEl.innerText = `Page ${i + 1 + coverOffset} / ${totalWithCover}`;
    });
  }

  // =========================================================================
  // 2. 디자인 스튜디오 & 표지 보관함 연동 (제안서 / 보장분석 필터 & 캡처)
  // =========================================================================
  function inferCoverPurpose(item) {
    if (!item) return 'analysis';
    const raw = String(item.coverPurpose || item.purpose || item.docType || (item.state && item.state.coverPurpose) || '').toLowerCase();
    if (raw === 'proposal' || raw === '제안서' || raw === '가입제안서') return 'proposal';
    if (raw === 'analysis' || raw === 'bojang' || raw === '보장분석') return 'analysis';

    const txt = ((item.title || '') + ' ' + (item.subtitle || '') + ' ' + (item.badge || '') + ' ' + (item.category || '')).toLowerCase();
    const isProp = /제안서|가입제안|설계안|비교표|신규설계|포트폴리오/.test(txt);
    return isProp ? 'proposal' : 'analysis';
  }

  function purposeBadgeText(purpose) {
    if (purpose === 'proposal') return '제안서';
    if (purpose === 'analysis') return '보장분석';
    return '공통';
  }

  function resolveActiveBojangUserId(tok, prof) {
    try {
      if (window.parent && window.parent !== window) {
        if (window.parent.currentUser && window.parent.currentUser.id) return String(window.parent.currentUser.id);
        if (window.parent.currentProfile && window.parent.currentProfile.id) return String(window.parent.currentProfile.id);
      }
    } catch (e) {}
    if (window.currentUser && window.currentUser.id) return String(window.currentUser.id);
    if (window.currentProfile && window.currentProfile.id) return String(window.currentProfile.id);
    const t = tok || hasActiveSupabaseToken();
    if (t && t.user && t.user.id) return String(t.user.id);
    if (prof && prof.id) return String(prof.id);
    return '';
  }

  function getActiveOwnerKey() {
    return resolveActiveBojangUserId(null, state.profile) || 'local_default';
  }

  function ensureBojangVaultOwnerIsolation(uid) {
    let prevOwner = '';
    try { prevOwner = localStorage.getItem('weracle_vault_owner_uid') || ''; } catch (e) {}
    if (!uid) return { changed: false, prevOwner };
    if (prevOwner !== uid) {
      ['weracle_simple_cover_vault', 'weracle_a4_cover_library_v2', 'weracle_active_cover_id', 'weracle_bojang_cover_config'].forEach(k => {
        try { localStorage.removeItem(k); } catch (e) {}
      });
      try { localStorage.setItem('weracle_vault_owner_uid', uid); } catch (e) {}
      return { changed: true, prevOwner };
    }
    return { changed: false, prevOwner };
  }

  function replaceVaultWithCloudItems(uid, cloudArr) {
    try {
      const list = Array.isArray(cloudArr) ? cloudArr : [];
      try { localStorage.removeItem('weracle_a4_cover_library_v2'); } catch (e) {}
      try { localStorage.setItem('weracle_simple_cover_vault', JSON.stringify(list)); } catch (e) {}
      if (uid) {
        try { localStorage.setItem('weracle_vault_owner_uid', String(uid)); } catch (e) {}
      }
    } catch (e) {}
  }

  function readVaultFromLocal() {
    const isFile = window.location && window.location.protocol === 'file:';
    const uid = resolveActiveBojangUserId();
    if (!isFile && !uid) return [];
    if (uid) ensureBojangVaultOwnerIsolation(uid);
    const keys = ['weracle_simple_cover_vault', 'weracle_a4_cover_library_v2'];
    const map = new Map();
    for (const k of keys) {
      try {
        const raw = localStorage.getItem(k);
        const arr = raw ? JSON.parse(raw) : [];
        if (Array.isArray(arr)) {
          arr.forEach((it, idx) => {
            if (!it || typeof it !== 'object') return;
            const id = it.id || ('vault_' + k + '_' + idx);
            if (!map.has(id)) {
              map.set(id, Object.assign({ id }, it, { _purpose: inferCoverPurpose(it) }));
            }
          });
        }
      } catch (e) {}
    }
    return Array.from(map.values());
  }

  function resolveThumbUrl(item) {
    if (!item) return '';
    const src = item.thumbnail || item.bgImageUrl || (item.state && item.state.bgImageUrl) || '';
    if (!src) return '';
    if (src.startsWith('assets/tpl_bg/')) return '../studio/' + src;
    if (src.startsWith('studio/assets/')) return '../' + src;
    return src;
  }

  function loadVaultLibrary() {
    state.vaultItems = readVaultFromLocal();
    const activeId = (() => { try { return localStorage.getItem('weracle_active_cover_id') || ''; } catch (e) { return ''; } })();
    const filtered = getFilteredVaultItems();

    if (!state.selectedCoverId || !filtered.some(v => v.id === state.selectedCoverId)) {
      const actMatch = filtered.find(v => v.id === activeId);
      state.selectedCoverId = (actMatch && actMatch.id) || (filtered[0] && filtered[0].id) || null;
    }

    renderVaultSelectorUI();
    applySelectedCoverToPreview();
    if (typeof window.syncCoverPreviewPage === 'function') window.syncCoverPreviewPage();
    applyHeaderBrandToAllPages();
  }

  function getFilteredVaultItems() {
    const target = state.activeDocCategory === 'analysis' ? 'analysis' : 'proposal';
    return state.vaultItems.filter(v => v._purpose === target);
  }

  function getSelectedCover() {
    if (!state.selectedCoverId) return null;
    return state.vaultItems.find(v => v.id === state.selectedCoverId) || null;
  }

  function selectVaultCover(coverId) {
    state.selectedCoverId = coverId;
    try { localStorage.setItem('weracle_active_cover_id', coverId); } catch (e) {}
    const sel = getSelectedCover();
    if (sel) {
      try {
        localStorage.setItem('weracle_bojang_cover_config', JSON.stringify(Object.assign({ activeCoverId: sel.id, coverTitle: sel.title }, sel)));
      } catch (e) {}
    }
    renderVaultSelectorUI();
    applySelectedCoverToPreview();
    if (typeof window.syncCoverPreviewPage === 'function') window.syncCoverPreviewPage();
    applyHeaderBrandToAllPages();
  }

  function setVaultFilter(filter) {
    state.vaultFilter = filter;
    const list = getFilteredVaultItems();
    if (list.length && !list.some(v => v.id === state.selectedCoverId)) {
      state.selectedCoverId = list[0].id;
    }
    renderVaultSelectorUI();
    applySelectedCoverToPreview();
  }

  function toggleIncludeCover(checked) {
    state.includeCover = !!checked;
    const wrap = document.getElementById('coverPreviewBody');
    const badge = document.getElementById('coverIncludeStatusBadge');
    if (wrap) wrap.style.opacity = state.includeCover ? '1' : '0.42';
    if (badge) {
      badge.innerText = state.includeCover ? 'PDF 1페이지 포함' : '표지 제외 (본문만 출력)';
      badge.style.background = state.includeCover ? '#dbeafe' : '#f1f5f9';
      badge.style.color = state.includeCover ? '#1d4ed8' : '#64748b';
    }
    if (typeof window.syncCoverPreviewPage === 'function') window.syncCoverPreviewPage();
    applyHeaderBrandToAllPages();
  }

  function setActiveDocCategory(cat) {
    state.activeDocCategory = cat === 'analysis' ? 'analysis' : 'proposal';
    const list = getFilteredVaultItems();
    if (!list.length) {
      state.selectedCoverId = null;
    } else if (!list.some(v => v.id === state.selectedCoverId)) {
      state.selectedCoverId = list[0].id;
    }
    renderVaultSelectorUI();
    applySelectedCoverToPreview();
    if (typeof window.syncCoverPreviewPage === 'function') window.syncCoverPreviewPage();
    applyHeaderBrandToAllPages();
  }

  function updateCoverClientName(name) {
    if (!name) return;
    state.currentClientName = name;
    try { localStorage.setItem('weracle_uploaded_client', name); } catch (e) {}
    const frame = document.getElementById('bojangCoverPreviewFrame');
    if (frame && frame.contentWindow) {
      try {
        frame.contentWindow.postMessage({ type: 'UPDATE_CLIENT_NAME', clientName: name }, '*');
      } catch (e) {}
    }
  }

  function renderVaultSelectorUI() {
    const strip = document.getElementById('bojangVaultStrip');
    const filterBar = document.getElementById('vaultFilterBar');
    const countBadge = document.getElementById('vaultTotalCount');
    const studioBtn = document.getElementById('btnOpenStudioMatching');
    if (!strip) return;

    const list = getFilteredVaultItems();
    const isAnal = state.activeDocCategory === 'analysis';
    const targetText = isAnal ? '보장분석' : '가입제안서';

    if (countBadge) countBadge.innerText = `${list.length}개`;
    if (studioBtn) {
      studioBtn.innerText = isAnal
        ? '🎨 보장분석 표지 새로 만들기 (스튜디오)'
        : '🎨 가입제안서 표지 새로 만들기 (스튜디오)';
    }

    if (filterBar) {
      filterBar.innerHTML = `
        <span class="vault-active-cat-label ${isAnal ? 'is-analysis' : 'is-proposal'}">
          <span class="vault-cat-dot"></span>
          <span>${targetText} 보관함</span>
          <span class="vault-cat-cnt">${list.length}</span>
        </span>
      `;
    }

    if (!list.length) {
      strip.innerHTML = `
        <div class="vault-empty-card">
          <div>
            <div style="font-weight:800; color:#0f172a; margin-bottom:2px;">${targetText} 보관함이 비어 있어요</div>
            <div style="font-size:11px; color:#64748b;">스튜디오에서 ${targetText} 표지를 저장하면 이곳에서 바로 선택할 수 있어요.</div>
          </div>
          <button type="button" class="btn-go-studio-sm" onclick="WeracleBojangBridge.openDesignStudio()">🎨 표지 만들기</button>
        </div>
      `;
      return;
    }

    const cardsHtml = list.map(item => {
      const isSel = item.id === state.selectedCoverId;
      const thumb = resolveThumbUrl(item);
      const pTag = purposeBadgeText(item._purpose);
      const title = item.title || item.coverTitle || '맞춤 표지';
      const bgCss = item.bgGradient || (item.bgColor ? item.bgColor : (item._purpose === 'proposal' ? 'linear-gradient(145deg,#0f766e,#0284c7)' : 'linear-gradient(145deg,#113f67,#1d4ed8)'));
      const styledMini = `
        <div class="vault-mini-styled-preview" style="background:${escapeHtml(bgCss)};">
          <span class="vault-mini-styled-kicker">WERACLE VIP</span>
          <span class="vault-mini-styled-title">${escapeHtml(title)}</span>
          <span class="vault-mini-styled-foot">${escapeHtml(item.plannerName || 'A4 COVER')}</span>
        </div>`;
      return `
        <button type="button" class="vault-mini-card ${isSel ? 'active' : ''}" onclick="WeracleBojangBridge.selectVaultCover('${escapeHtml(item.id)}')" title="${escapeHtml(title)}">
          <div class="vault-mini-thumb" style="background:${escapeHtml(bgCss)};">
            ${thumb ? `<img src="${escapeHtml(thumb)}" alt="${escapeHtml(title)}" onerror="this.remove()">` : styledMini}
            <span class="vault-mini-tag tag-${item._purpose}">${pTag}</span>
            ${isSel ? '<span class="vault-mini-check">✓</span>' : ''}
          </div>
          <div class="vault-mini-name">${escapeHtml(title)}</div>
        </button>
      `;
    }).join('');

    const addCardHtml = `
      <button type="button" class="vault-add-card" onclick="WeracleBojangBridge.openDesignStudio()" title="디자인 스튜디오에서 새 표지 만들기">
        <span class="vault-add-plus">+</span>
        <span class="vault-add-label">새 표지<br>만들기</span>
      </button>`;

    strip.innerHTML = cardsHtml + addCardHtml;
  }

  function syncProfileToPreviewIframe() {
    const frame = document.getElementById('bojangCoverPreviewFrame');
    if (!frame || !frame.contentWindow) return;
    try {
      const effectiveLogo = state.brandDataUrl || state.brandImgUrl;
      if (effectiveLogo) {
        frame.contentWindow.postMessage({
          type: 'setLogo',
          data: effectiveLogo,
          isAvatarFallback: state.brandMode === 'avatar'
        }, '*');
      }
      if (state.profile) {
        const profPayload = Object.assign({}, state.profile);
        if (state.brandMode === 'avatar' && effectiveLogo) {
          profPayload.logo_url = effectiveLogo;
          profPayload._logoIsAvatarFallback = true;
        }
        frame.contentWindow.postMessage({ type: 'setProfile', data: profPayload }, '*');
      }
    } catch (e) {}
  }

  function applySelectedCoverToPreview() {
    const frame = document.getElementById('bojangCoverPreviewFrame');
    const titleEl = document.getElementById('selectedCoverLabel');
    const sel = getSelectedCover();

    if (titleEl) {
      titleEl.innerText = sel
        ? `현재 선택: ${sel.title || '맞춤 표지'}`
        : '디자인 스튜디오 보관함 표지를 PDF 1페이지로 자동 결합합니다';
    }
    const stageName = document.getElementById('previewStageCoverName');
    const stageTag = document.getElementById('previewStageCoverTag');
    const fallbackName = state.activeDocCategory === 'analysis' ? '보장분석 기본 표지' : '가입제안서 기본 표지';
    if (stageName) stageName.innerText = sel ? (sel.title || '선택된 표지') : fallbackName;
    if (stageTag) stageTag.innerText = sel ? (purposeBadgeText(sel._purpose) + ' 표지') : 'A4 기본 표지';

    if (!frame || !frame.contentWindow) return;
    try {
      if (sel) {
        const cfg = sel.state ? Object.assign({}, sel, sel.state) : sel;
        if (typeof frame.contentWindow.applyCoverConfigDirectly === 'function') {
          frame.contentWindow.applyCoverConfigDirectly(cfg);
        }
        frame.contentWindow.postMessage({ type: 'APPLY_COVER_CONFIG', config: cfg }, '*');
      }
      if (state.currentClientName) {
        frame.contentWindow.postMessage({ type: 'UPDATE_CLIENT_NAME', clientName: state.currentClientName }, '*');
      }
      syncProfileToPreviewIframe();
    } catch (e) {}
  }

  async function captureSelectedCoverForPdf(summary) {
    if (!state.includeCover) return null;
    const sel = getSelectedCover();
    const frame = document.getElementById('bojangCoverPreviewFrame');

    if (frame && frame.contentWindow) {
      applySelectedCoverToPreview();
      const dataUrl = await new Promise((resolve) => {
        const reqId = 'bojang_cov_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
        let done = false;
        const timer = setTimeout(() => {
          if (!done) {
            done = true;
            window.removeEventListener('message', onMsg);
            resolve(null);
          }
        }, 6500);

        function onMsg(ev) {
          if (!ev.data || ev.data.type !== 'RESPONSE_COVER_CANVAS' || ev.data.requestId !== reqId) return;
          if (!done) {
            done = true;
            clearTimeout(timer);
            window.removeEventListener('message', onMsg);
            resolve(ev.data.dataUrl || null);
          }
        }
        window.addEventListener('message', onMsg);
        try {
          frame.contentWindow.postMessage({
            type: 'REQUEST_COVER_CANVAS',
            requestId: reqId,
            summary: Object.assign({
              clientName: state.currentClientName || '고객',
              coverConfig: sel ? (sel.state ? Object.assign({}, sel, sel.state) : sel) : null
            }, summary || {})
          }, '*');
        } catch (e) {
          clearTimeout(timer);
          window.removeEventListener('message', onMsg);
          resolve(null);
        }
      });
      if (dataUrl && dataUrl.startsWith('data:image/')) return dataUrl;
    }

    if (sel) {
      const thumb = resolveThumbUrl(sel);
      if (thumb) return await imageToDataUrl(thumb);
    }
    return null;
  }

  function openDesignStudio() {
    const purpose = state.activeDocCategory === 'analysis' ? 'analysis' : 'proposal';
    const url = `studio/studio.html?mode=cover&purpose=${purpose}`;
    try {
      if (window.parent && window.parent !== window && typeof window.parent.loadSubPage === 'function') {
        window.parent.loadSubPage('브랜딩', '디자인 스튜디오', url);
        return;
      }
    } catch (e) {}
    window.open('../' + url, '_blank');
  }

  function openCoverVault() {
    try {
      if (window.parent && window.parent !== window && typeof window.parent.loadSubPage === 'function') {
        window.parent.loadSubPage('브랜딩', '표지 보관함', 'cover_vault.html');
        return;
      }
    } catch (e) {}
    window.open('../cover_vault.html', '_blank');
  }

  function openMyPage() {
    try {
      if (window.parent && window.parent !== window && typeof window.parent.loadSubPage === 'function') {
        window.parent.loadSubPage('마이페이지', '프로필 설정', 'login/mypage.html');
        return;
      }
    } catch (e) {}
    window.open('../login/mypage.html', '_blank');
  }

  // =========================================================================
  // 3. 서버 공용 Gemini API (/api/gemini) 연동 상태 확인 및 호출
  // =========================================================================
  async function checkServerGeminiStatus() {
    if (window.location.protocol === 'file:') {
      state.serverGeminiReady = false;
      updateGeminiKeyBoxVisibility();
      return false;
    }
    try {
      const r = await fetch('/api/gemini?action=status', { method: 'GET' });
      if (r.ok) {
        const j = await r.json();
        state.serverGeminiReady = !!(j && j.configured);
      } else {
        state.serverGeminiReady = false;
      }
    } catch (e) {
      state.serverGeminiReady = false;
    }
    updateGeminiKeyBoxVisibility();
    return state.serverGeminiReady;
  }

  function updateGeminiKeyBoxVisibility(forceShowManual) {
    const badge = document.getElementById('aiReadyBadge');
    const fallbackWrap = document.getElementById('manualApiKeyWrap');
    const isFile = window.location.protocol === 'file:';
    if (fallbackWrap) {
      fallbackWrap.style.display = (isFile || forceShowManual) ? 'block' : 'none';
    }
    if (badge) {
      if (isFile) {
        badge.innerText = '🔑 로컬 테스트 모드';
        badge.style.background = '#fffbeb';
        badge.style.color = '#92400e';
        badge.style.borderColor = '#fde68a';
      } else {
        badge.innerText = '⚡ 위라클 AI 연동됨';
        badge.style.background = '#ecfdf5';
        badge.style.color = '#166534';
        badge.style.borderColor = '#86efac';
      }
    }
  }

  async function callGeminiViaProxy(parts, preferredModels, generationConfig) {
    const r = await fetch('/api/gemini', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ parts, preferredModels, generationConfig })
    });
    const j = await r.json().catch(() => ({}));
    if (r.status === 503 && j.error === 'GEMINI_API_KEY_NOT_CONFIGURED') {
      state.serverGeminiReady = false;
      updateGeminiKeyBoxVisibility(true);
      const err = new Error('GEMINI_API_KEY_NOT_CONFIGURED');
      err.code = 'GEMINI_API_KEY_NOT_CONFIGURED';
      err.status = 503;
      throw err;
    }
    if (!r.ok || !j.success) {
      const err = new Error((j.details && j.details.join(' / ')) || j.error || ('HTTP ' + r.status));
      err.status = r.status;
      throw err;
    }
    return j;
  }

  // =========================================================================
  // 4. IndexedDB 계정별 최근 리포트 보관함 (최대 15건 · 30일 유지)
  // =========================================================================
  const REPORT_DB_NAME = 'weracle_bojang_reports_v2';
  const REPORT_STORE_NAME = 'reports';
  const REPORT_MAX_ITEMS = 15;
  const REPORT_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30일

  function openReportDb() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error('IndexedDB not supported'));
      const req = indexedDB.open(REPORT_DB_NAME, 1);
      req.onupgradeneeded = (ev) => {
        const db = ev.target.result;
        if (!db.objectStoreNames.contains(REPORT_STORE_NAME)) {
          const store = db.createObjectStore(REPORT_STORE_NAME, { keyPath: 'id' });
          store.createIndex('ownerUid', 'ownerUid', { unique: false });
          store.createIndex('updatedAt', 'updatedAt', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'));
    });
  }

  async function saveReportRecord(record) {
    try {
      const db = await openReportDb();
      const ownerUid = getActiveOwnerKey();
      const now = Date.now();
      const item = Object.assign({}, record, {
        id: record.id || ('rep_' + now + '_' + Math.random().toString(36).slice(2, 7)),
        ownerUid,
        createdAt: record.createdAt || now,
        updatedAt: now
      });

      await new Promise((resolve, reject) => {
        const tx = db.transaction(REPORT_STORE_NAME, 'readwrite');
        tx.objectStore(REPORT_STORE_NAME).put(item);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
      });

      await pruneOldReports(db, ownerUid);
      return item;
    } catch (e) {
      console.warn('[ReportVault save fallback]', e);
      return null;
    }
  }

  async function pruneOldReports(db, ownerUid) {
    try {
      const all = await new Promise((resolve, reject) => {
        const tx = db.transaction(REPORT_STORE_NAME, 'readonly');
        const idx = tx.objectStore(REPORT_STORE_NAME).index('ownerUid');
        const req = idx.getAll(ownerUid);
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });

      const now = Date.now();
      const sorted = all.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      const toDelete = [];
      sorted.forEach((it, i) => {
        const expired = (now - (it.updatedAt || 0)) > REPORT_TTL_MS;
        if (expired || i >= REPORT_MAX_ITEMS) toDelete.push(it.id);
      });
      if (!toDelete.length) return;
      await new Promise((resolve) => {
        const tx = db.transaction(REPORT_STORE_NAME, 'readwrite');
        const store = tx.objectStore(REPORT_STORE_NAME);
        toDelete.forEach(id => store.delete(id));
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      });
    } catch (e) {}
  }

  async function listReportRecords() {
    try {
      const db = await openReportDb();
      const ownerUid = getActiveOwnerKey();
      await pruneOldReports(db, ownerUid);
      const rows = await new Promise((resolve, reject) => {
        const tx = db.transaction(REPORT_STORE_NAME, 'readonly');
        const idx = tx.objectStore(REPORT_STORE_NAME).index('ownerUid');
        const req = idx.getAll(ownerUid);
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
      return rows
        .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
        .map(r => ({
          id: r.id,
          customerName: r.customerName || '고객',
          reportTypeLabel: r.reportTypeLabel || '브리핑',
          mainCategory: r.mainCategory || 'proposal',
          subMode: r.subMode || 'combined',
          title: r.title || '',
          metaSummary: r.metaSummary || '',
          pageCount: r.pageCount || 0,
          updatedAt: r.updatedAt || 0
        }));
    } catch (e) {
      return [];
    }
  }

  async function getReportRecord(id) {
    try {
      const db = await openReportDb();
      const ownerUid = getActiveOwnerKey();
      const rec = await new Promise((resolve, reject) => {
        const tx = db.transaction(REPORT_STORE_NAME, 'readonly');
        const req = tx.objectStore(REPORT_STORE_NAME).get(id);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
      if (!rec || rec.ownerUid !== ownerUid) return null;
      return rec;
    } catch (e) {
      return null;
    }
  }

  async function deleteReportRecord(id) {
    try {
      const db = await openReportDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(REPORT_STORE_NAME, 'readwrite');
        tx.objectStore(REPORT_STORE_NAME).delete(id);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
      });
      return true;
    } catch (e) {
      return false;
    }
  }

  async function clearOwnerReports() {
    try {
      const db = await openReportDb();
      const ownerUid = getActiveOwnerKey();
      const rows = await listReportRecords();
      await new Promise((resolve) => {
        const tx = db.transaction(REPORT_STORE_NAME, 'readwrite');
        const store = tx.objectStore(REPORT_STORE_NAME);
        rows.forEach(r => store.delete(r.id));
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      });
      return true;
    } catch (e) {
      return false;
    }
  }

  // =========================================================================
  // 5. 초기화 & 부모/iframe 메시지 리스너
  // =========================================================================
  function init() {
    loadVaultLibrary();
    syncBrandFromMyPage();
    checkServerGeminiStatus();

    const frame = document.getElementById('bojangCoverPreviewFrame');
    if (frame) {
      frame.addEventListener('load', () => {
        state.previewFrameReady = true;
        applySelectedCoverToPreview();
        applyHeaderBrandToAllPages();
      });
    }

    if (window.parent && window.parent !== window) {
      try {
        window.parent.postMessage({ type: 'requestLogo' }, '*');
        window.parent.postMessage({ type: 'requestProfile' }, '*');
      } catch (e) {}
    }

    window.addEventListener('message', (e) => {
      if (!e.data || typeof e.data !== 'object') return;
      if (e.data.type === 'setLogo' || e.data.type === 'setProfile') {
        if (e.data.type === 'setProfile' && (e.data.profile || e.data.data)) {
          window.currentProfile = Object.assign({}, window.currentProfile || {}, e.data.profile || e.data.data);
        }
        syncBrandFromMyPage();
      } else if (e.data.type === 'requestLogo' || e.data.type === 'requestProfile') {
        syncProfileToPreviewIframe();
      }
    });

    window.addEventListener('storage', (e) => {
      if (!e.key) return;
      if (e.key.includes('cover_vault') || e.key.includes('cover_library') || e.key === 'weracle_active_cover_id') {
        loadVaultLibrary();
      }
      if (e.key.includes('logo') || e.key.includes('avatar') || e.key === 'cached_profile') {
        syncBrandFromMyPage();
      }
    });
  }

  window.WeracleBojangBridge = {
    state,
    init,
    syncBrandFromMyPage,
    applyHeaderBrandToAllPages,
    willIncludeCoverPage,
    loadVaultLibrary,
    selectVaultCover,
    setVaultFilter,
    toggleIncludeCover,
    setActiveDocCategory,
    updateCoverClientName,
    captureSelectedCoverForPdf,
    openDesignStudio,
    openCoverVault,
    openMyPage,
    checkServerGeminiStatus,
    callGeminiViaProxy,
    getSelectedCover,
    getSelectedCoverPreviewThumb: function() {
      const sel = getSelectedCover();
      return {
        thumb: sel ? resolveThumbUrl(sel) : '',
        title: sel ? (sel.title || sel.coverTitle || '맞춤 표지') : (state.activeDocCategory === 'analysis' ? '보장분석 기본 표지' : '가입제안서 기본 표지')
      };
    },
    getActiveOwnerKey,
    reportVault: {
      save: saveReportRecord,
      list: listReportRecords,
      get: getReportRecord,
      remove: deleteReportRecord,
      clear: clearOwnerReports
    }
  };
})(window);

