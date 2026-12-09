/**
 * Weracle Unified Personal Brand Badge & Logo Engine
 * ==============================================================================
 * 기능:
 * 1. 로고가 등록되어 있을 경우 -> 기존 로고 자리에 커스텀 로고 렌더링
 * 2. 로고가 등록되어 있지 않을 경우 -> 동일한 위치에 신규 퍼스널 네임표 워터마크 렌더링
 *    - 상단 고정 알약: "보험분석전문가"
 *    - 본체: 설계사 성함 (볼드 스페이싱) + 직책 라벤더 뱃지
 *    - 우측: 마이페이지 프로필 사진 (미등록 시 세련된 이니셜 아바타)
 * 3. 캔버스 직접 그리기(draw/drawDirect) 및 SVG/HTML 데이터 생성 지원
 * 4. 마이페이지 / 수파베이스 / 로컬스토리지 프로필 데이터 자동 1:1 바인딩
 * ==============================================================================
 */

(function (window) {
  'use strict';

  // 아바타 및 로고 이미지 캐시 객체
  let cachedAvatarImg = null;
  let cachedAvatarSrc = '';
  let cachedLogoImg = null;
  let cachedLogoSrc = '';
  const logoTrimBoundsCache = typeof WeakMap === 'function' ? new WeakMap() : null;
  const defaultLogoCanvasCache = new Map();
  let defaultLogoFontRequested = false;

  function ensureDefaultLogoFont() {
    if (defaultLogoFontRequested || typeof document === 'undefined') return;
    defaultLogoFontRequested = true;
    try {
      if (!document.getElementById('weracle-default-logo-font-css')) {
        const st = document.createElement('style');
        st.id = 'weracle-default-logo-font-css';
        st.textContent = "@font-face { font-family: 'GmarketSansBold'; src: url('https://fastly.jsdelivr.net/gh/projectnoonnu/noonfonts_2001@1.1/GmarketSansBold.woff') format('woff'); font-weight: 700; font-style: normal; font-display: swap; }";
        (document.head || document.documentElement).appendChild(st);
      }
      if (document.fonts && typeof document.fonts.load === 'function') {
        document.fonts.load('700 72px "GmarketSansBold"', '안심플랜보답화니').then(() => {
          defaultLogoCanvasCache.clear();
          if (typeof window.triggerDraw === 'function') {
            try { window.triggerDraw(); } catch (e) {}
          }
        }).catch(() => {});
      }
    } catch (e) {}
  }

  function _drawRoundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  // 기본 세팅 로고 렌더러 (피치 블라썸 화이트 헤일로 + 소프트 블러쉬 바 + 화이트 보더 코랄 캡슐)
  // 로고를 별도로 세팅하지 않은 경우 전 화면에서 동일한 고품질 기본 로고로 표현
  function buildDefaultStudioLogoCanvas(brandName, slogan, opts) {
    ensureDefaultLogoFont();
    const options = opts || {};
    const text = String(brandName || '').trim() || '안심플랜';
    const sub = (slogan !== undefined && slogan !== null) ? String(slogan).trim() : '';
    const fontLoaded = (() => {
      try { return document.fonts && document.fonts.check('700 48px "GmarketSansBold"'); } catch (e) { return false; }
    })();
    const cacheKey = [text, sub, fontLoaded ? '1' : '0', options.primary || '', options.secondary || ''].join('|');
    if (defaultLogoCanvasCache.has(cacheKey)) {
      return defaultLogoCanvasCache.get(cacheKey);
    }

    const primary = options.primary || '#d46668';
    const secondary = options.secondary || '#f4978e';
    const blush = options.blush || '#fde2dc';

    const W = 1100;
    const H = 440;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');

    const chars = Array.from(text);
    const tracking = chars.length <= 3 ? 10 : (chars.length <= 5 ? 6 : 3);
    let mainSize = chars.length <= 3 ? 156 : (chars.length === 4 ? 146 : 122);
    const mainFontFam = '"GmarketSansBold", "Pretendard", "Noto Sans KR", sans-serif';

    function measureMain(fs) {
      ctx.font = '700 ' + fs + 'px ' + mainFontFam;
      const widths = [];
      let total = 0;
      chars.forEach((ch, i) => {
        const w = ctx.measureText(ch).width;
        widths.push(w);
        total += w + (i < chars.length - 1 ? tracking : 0);
      });
      return { total, widths };
    }

    let m = measureMain(mainSize);
    while (m.total > W - 200 && mainSize > 64) {
      mainSize -= 4;
      m = measureMain(mainSize);
    }

    const hasSub = sub.length > 0;
    const cx = W / 2;
    const mainY = hasSub ? 152 : 218;

    // 1) 메인 텍스트 뒤 소프트 블러쉬 라운드 바 + 화이트 스티커 외곽선 & 글로우
    const barW = m.total + 96;
    const barH = Math.round(mainSize * 0.56);
    const barX = cx - barW / 2;
    const barY = mainY + Math.round(mainSize * 0.04) - barH / 2 + 16;

    ctx.save();
    ctx.shadowColor = 'rgba(255, 255, 255, 0.96)';
    ctx.shadowBlur = 22;
    _drawRoundRectPath(ctx, barX, barY, barW, barH, barH / 2);
    ctx.lineWidth = 24;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = blush;
    ctx.fill();
    ctx.restore();

    // 2) 메인 글자 화이트 스티커 외곽선 & 은은한 화이트 발광
    ctx.save();
    ctx.font = '700 ' + mainSize + 'px ' + mainFontFam;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.miterLimit = 2;

    const charPos = [];
    let curX = cx - m.total / 2;
    chars.forEach((ch, idx) => {
      charPos.push({ ch, x: curX, w: m.widths[idx], idx });
      curX += m.widths[idx] + tracking;
    });

    // 화이트 외곽선 (선명한 스티커 헤일로)
    ctx.shadowColor = 'rgba(255, 255, 255, 0.96)';
    ctx.shadowBlur = 20;
    ctx.lineWidth = Math.max(18, Math.round(mainSize * 0.165));
    ctx.strokeStyle = '#ffffff';
    charPos.forEach(item => ctx.strokeText(item.ch, item.x, mainY));

    // 블러쉬 바를 글자 안쪽 뒤로 한 번 더 깔끔하게 얹어 글자 외곽과 자연스럽게 연결
    ctx.shadowBlur = 0;
    _drawRoundRectPath(ctx, barX, barY, barW, barH, barH / 2);
    ctx.fillStyle = blush;
    ctx.fill();

    // 글자 바로 뒤 얇은 내부 화이트 림 (가독성 극대화)
    ctx.lineWidth = Math.max(8, Math.round(mainSize * 0.065));
    ctx.strokeStyle = '#ffffff';
    charPos.forEach(item => ctx.strokeText(item.ch, item.x, mainY));

    // 2톤 코랄-피치 본체 (앞 절반 코랄로즈 / 뒷 절반 소프트 피치)
    const splitIdx = Math.ceil(chars.length / 2);
    charPos.forEach(item => {
      const isSecondHalf = chars.length >= 2 && item.idx >= splitIdx;
      ctx.fillStyle = isSecondHalf ? secondary : primary;
      ctx.fillText(item.ch, item.x, mainY);
    });
    ctx.restore();

    // 3) 하단 코랄 캡슐 바 + 화이트 외곽선 & 글로우 + 순백 볼드 슬로건
    if (hasSub) {
      ctx.save();
      let subSize = 40;
      const subFontFam = '"Pretendard", "Noto Sans KR", sans-serif';
      ctx.font = '800 ' + subSize + 'px ' + subFontFam;
      let subW = ctx.measureText(sub).width;
      while (subW + 120 > W - 120 && subSize > 22) {
        subSize -= 2;
        ctx.font = '800 ' + subSize + 'px ' + subFontFam;
        subW = ctx.measureText(sub).width;
      }
      const pillW = Math.max(Math.min(m.total + 28, subW + 96), subW + 84);
      const pillH = subSize + 32;
      const pillX = cx - pillW / 2;
      const pillY = mainY + Math.round(mainSize * 0.56) + 46;

      ctx.shadowColor = 'rgba(255, 255, 255, 0.96)';
      ctx.shadowBlur = 20;
      _drawRoundRectPath(ctx, pillX, pillY, pillW, pillH, pillH / 2);
      ctx.lineWidth = 20;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      ctx.shadowBlur = 0;
      const pillGrad = ctx.createLinearGradient(pillX, pillY, pillX + pillW, pillY);
      pillGrad.addColorStop(0, primary);
      pillGrad.addColorStop(1, secondary);
      ctx.fillStyle = pillGrad;
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sub, cx, pillY + pillH / 2 + 1);
      ctx.restore();
    }

    // 바깥 투명 여백 자동 크롭 (스튜디오 규격 500x220 최적화)
    const bounds = getTrimmedLogoBounds(c);
    const maxOutW = 500;
    const maxOutH = 220;
    let ow = bounds.sw;
    let oh = bounds.sh;
    if (ow > maxOutW) { oh = Math.round(oh * (maxOutW / ow)); ow = maxOutW; }
    if (oh > maxOutH) { ow = Math.round(ow * (maxOutH / oh)); oh = maxOutH; }
    const out = document.createElement('canvas');
    out.width = Math.max(1, ow);
    out.height = Math.max(1, oh);
    const octx = out.getContext('2d');
    octx.imageSmoothingEnabled = true;
    octx.imageSmoothingQuality = 'high';
    octx.drawImage(c, bounds.sx, bounds.sy, bounds.sw, bounds.sh, 0, 0, out.width, out.height);

    if (defaultLogoCanvasCache.size > 24) defaultLogoCanvasCache.clear();
    defaultLogoCanvasCache.set(cacheKey, out);
    return out;
  }

  // 업로드된 파일 로고의 바깥 투명/흰색 빈 여백을 스튜디오 로고와 동일한 기준(~1.5% 패딩)으로 자동 산출
  function getTrimmedLogoBounds(img) {
    const nw = (img && (img.naturalWidth || img.width)) || 0;
    const nh = (img && (img.naturalHeight || img.height)) || 0;
    const fallback = { sx: 0, sy: 0, sw: nw, sh: nh };
    if (!nw || !nh) return fallback;
    if (logoTrimBoundsCache && logoTrimBoundsCache.has(img)) {
      return logoTrimBoundsCache.get(img);
    }

    let result = fallback;
    try {
      const maxScan = 500;
      const scanScale = Math.min(1, maxScan / Math.max(nw, nh));
      const sw = Math.max(1, Math.round(nw * scanScale));
      const sh = Math.max(1, Math.round(nh * scanScale));

      const c = document.createElement('canvas');
      c.width = sw;
      c.height = sh;
      const cctx = c.getContext('2d', { willReadFrequently: true });
      if (!cctx) return fallback;
      cctx.clearRect(0, 0, sw, sh);
      cctx.drawImage(img, 0, 0, sw, sh);
      const data = cctx.getImageData(0, 0, sw, sh).data;

      // 1) 투명 여백 존재 여부 확인 및 투명 여백 기준 바운딩 박스 스캔
      let hasTransparentEdge = false;
      for (let x = 0; x < sw; x++) {
        if (data[x * 4 + 3] <= 8 || data[((sh - 1) * sw + x) * 4 + 3] <= 8) {
          hasTransparentEdge = true;
          break;
        }
      }
      if (!hasTransparentEdge) {
        for (let y = 0; y < sh; y++) {
          if (data[(y * sw) * 4 + 3] <= 8 || data[(y * sw + (sw - 1)) * 4 + 3] <= 8) {
            hasTransparentEdge = true;
            break;
          }
        }
      }

      let minX = sw, minY = sh, maxX = -1, maxY = -1;
      if (hasTransparentEdge) {
        for (let y = 0; y < sh; y++) {
          const row = y * sw * 4;
          for (let x = 0; x < sw; x++) {
            if (data[row + x * 4 + 3] > 8) {
              if (x < minX) minX = x;
              if (y < minY) minY = y;
              if (x > maxX) maxX = x;
              if (y > maxY) maxY = y;
            }
          }
        }
      } else {
        // 2) 불투명 이미지(JPG/흰배경 PNG): 네 모서리가 모두 순백색인 경우 과도한 흰 여백만 안전하게 정리
        const cornerCoords = [[0, 0], [sw - 1, 0], [0, sh - 1], [sw - 1, sh - 1]];
        const allWhiteCorners = cornerCoords.every(([cx, cy]) => {
          const off = (cy * sw + cx) * 4;
          return data[off] >= 244 && data[off + 1] >= 244 && data[off + 2] >= 244 && data[off + 3] >= 245;
        });
        if (allWhiteCorners) {
          for (let y = 0; y < sh; y++) {
            const row = y * sw * 4;
            for (let x = 0; x < sw; x++) {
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
            const areaRatio = ((maxX - minX + 1) * (maxY - minY + 1)) / (sw * sh);
            // 콘텐츠 면적이 너무 작거나(빈 흰색) 이미 꽉 차 있으면 트리밍 생략
            if (areaRatio < 0.03 || areaRatio > 0.94) {
              minX = sw; maxX = -1;
            }
          }
        }
      }

      if (maxX >= minX && maxY >= minY) {
        const contentW = maxX - minX + 1;
        const contentH = maxY - minY + 1;
        // 스튜디오 로고(createTrimmedCanvas: 1200px 기준 12px ≈ 1~1.5%)와 동일한 미세 여백 적용
        const pad = Math.max(1, Math.round(Math.max(contentW, contentH) * 0.015));
        const sxScan = Math.max(0, minX - pad);
        const syScan = Math.max(0, minY - pad);
        const exScan = Math.min(sw, maxX + 1 + pad);
        const eyScan = Math.min(sh, maxY + 1 + pad);

        const inv = 1 / scanScale;
        const sx = Math.max(0, Math.floor(sxScan * inv));
        const sy = Math.max(0, Math.floor(syScan * inv));
        const ex = Math.min(nw, Math.ceil(exScan * inv));
        const ey = Math.min(nh, Math.ceil(eyScan * inv));
        if (ex - sx >= 4 && ey - sy >= 4) {
          result = { sx, sy, sw: ex - sx, sh: ey - sy };
        }
      }
    } catch (e) {
      // Cross-origin tainted canvas 등 예외 시 원본 전체 영역 사용
      result = fallback;
    }

    if (logoTrimBoundsCache) {
      try { logoTrimBoundsCache.set(img, result); } catch (e) {}
    }
    return result;
  }

  const WeracleBrandBadge = {
    // --------------------------------------------------------------------------
    // 1. 프로필 및 등록 로고 데이터 안전 추출
    // --------------------------------------------------------------------------
    getPlannerProfileData(explicitProf) {
      let prof = {};
      try {
        if (explicitProf && typeof explicitProf === 'object') {
          prof = Object.assign({}, explicitProf);
        } else if (window.parent && window.parent !== window && window.parent.currentProfile) {
          prof = Object.assign({}, window.parent.currentProfile);
        } else if (window.currentProfile) {
          prof = Object.assign({}, window.currentProfile);
        } else {
          const raw = localStorage.getItem('cached_profile');
          if (raw) prof = JSON.parse(raw);
        }
      } catch (e) {}

      // 전용 아바타 및 로고 로컬스토리지 보존값 우선 반영
      try {
        const directAvatar = localStorage.getItem('weracle_user_avatar');
        if (directAvatar && (!prof.avatar_url || prof.avatar_url.includes('dicebear') || prof.avatar_url.includes('consultant_model'))) {
          prof.avatar_url = directAvatar;
        }
        const directLogo = localStorage.getItem('weracle_user_logo');
        if (directLogo && (!prof.logo_url || prof.logo_url.includes('560fa4f67c898.png'))) {
          prof.logo_url = directLogo;
        }
      } catch (e) {}

      return prof || {};
    },

    resolvePlannerName(profile) {
      const p = profile || this.getPlannerProfileData();
      const inpName = document.getElementById('input-name') || document.getElementById('inputAdvisorName');
      const curAdv = inpName ? (inpName.value || '').trim() : '';

      const candidates = [
        curAdv ? curAdv.split(' ')[0] : '',
        p.name,
        p.full_name,
        p.real_name,
        p.nickname,
        p.user_name,
        p.userName,
        p.user_metadata ? (p.user_metadata.name || p.user_metadata.full_name || p.user_metadata.nickname) : '',
        p.email ? p.email.split('@')[0] : ''
      ];

      for (let c of candidates) {
        if (c && typeof c === 'string') {
          const tr = c.trim();
          if (tr && tr !== '담당 설계사' && tr !== '담당설계사' && tr !== '위라클 파트너' && tr !== 'null' && tr !== 'undefined') {
            return tr;
          }
        }
      }
      return (p.nickname || p.name || '담당 설계사').trim();
    },

    resolvePlannerRole(profile) {
      const p = profile || this.getPlannerProfileData();
      const inpPos = document.getElementById('input-position') || document.getElementById('inputAdvisorPosition');
      const curPos = inpPos ? (inpPos.value || '').trim() : '';

      const candidates = [
        curPos,
        p.position,
        p.role,
        p.job_title,
        p.officialTitle,
        p.official_title,
        p.job,
        p.user_metadata ? (p.user_metadata.position || p.user_metadata.role) : ''
      ];

      for (let c of candidates) {
        if (c && typeof c === 'string') {
          const tr = c.trim();
          if (tr && tr !== 'null' && tr !== 'undefined') {
            return tr;
          }
        }
      }
      return '전문 컨설턴트';
    },

    resolvePlannerSlogan(profile) {
      const p = profile || this.getPlannerProfileData();
      const candidates = [
        p.slogan,
        p.tagline,
        p.intro,
        p.user_metadata ? p.user_metadata.slogan : ''
      ];
      for (let c of candidates) {
        if (c && typeof c === 'string') {
          const tr = c.trim();
          if (tr && tr !== 'null' && tr !== 'undefined') {
            return tr.length > 26 ? tr.slice(0, 26) : tr;
          }
        }
      }
      const name = this.resolvePlannerName(p);
      return (name && name !== '담당 설계사') ? (name + ' 맞춤 보험 설계') : '신뢰로 완성하는 맞춤 설계';
    },

    renderDefaultLogoCanvas(brandName, slogan, opts) {
      return buildDefaultStudioLogoCanvas(brandName, slogan, opts);
    },

    renderDefaultLogoDataUrl(brandName, slogan, opts) {
      try {
        const cv = buildDefaultStudioLogoCanvas(brandName, slogan, opts);
        return cv ? cv.toDataURL('image/png') : '';
      } catch (e) {
        return '';
      }
    },

    getCustomUploadedLogo(explicitProf) {
      try {
        // 1. 전용 로컬스토리지 키
        const directLogo = localStorage.getItem('weracle_user_logo');
        if (directLogo && typeof directLogo === 'string' && directLogo.trim().length > 10) {
          if (!directLogo.includes('560fa4f67c898.png')) return directLogo.trim();
        }

        // 2. 부모 창 객체 최우선 탐색 (실시간 마이페이지 프로필)
        if (window.parent && window.parent !== window && window.parent.currentProfile) {
          const pLogo = window.parent.currentProfile.logo_url;
          if (pLogo && typeof pLogo === 'string' && pLogo.trim().length > 10 && !pLogo.includes('560fa4f67c898.png')) {
            return pLogo.trim();
          }
        }

        // 3. 현재 창 프로필
        const prof = explicitProf || this.getPlannerProfileData();
        if (prof && prof.logo_url && typeof prof.logo_url === 'string' && prof.logo_url.trim().length > 10) {
          if (!prof.logo_url.includes('560fa4f67c898.png')) return prof.logo_url.trim();
        }

        // 4. 기타 로컬스토리지 백업 키
        const extraKeys = ['cached_profile', 'weracle_current_profile', 'weracle_user_profile'];
        for (const k of extraKeys) {
          try {
            const raw = localStorage.getItem(k);
            if (raw) {
              const parsed = JSON.parse(raw);
              if (parsed && parsed.logo_url && typeof parsed.logo_url === 'string' && parsed.logo_url.trim().length > 10) {
                if (!parsed.logo_url.includes('560fa4f67c898.png')) return parsed.logo_url.trim();
              }
            }
          } catch (e) {}
        }
      } catch (e) {}
      return '';
    },

    getAvatarUrl(profile) {
      const p = profile || this.getPlannerProfileData();
      try {
        const directAvatar = localStorage.getItem('weracle_user_avatar');
        if (directAvatar && directAvatar.length > 10) return directAvatar;
      } catch (e) {}
      const avatar = p.avatar_url || p.photo_url || p.profile_image || (p.user_metadata && (p.user_metadata.avatar_url || p.user_metadata.picture)) || '';
      if (avatar && avatar.length > 10 && !avatar.includes('consultant_model.jpg') && !avatar.includes('dicebear.com/7.x/bottts')) {
        return avatar;
      }
      return '';
    },

    // --------------------------------------------------------------------------
    // 2. 비동기 이미지 프리로드 헬퍼
    // --------------------------------------------------------------------------
    preloadAvatarImage(callback) {
      const src = this.getAvatarUrl();
      if (!src) {
        if (callback) callback(null);
        return;
      }
      if (cachedAvatarImg && cachedAvatarSrc === src && cachedAvatarImg.complete) {
        if (callback) callback(cachedAvatarImg);
        return;
      }
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        cachedAvatarImg = img;
        cachedAvatarSrc = src;
        if (callback) callback(img);
      };
      img.onerror = () => {
        if (callback) callback(null);
      };
      img.src = src;
    },

    preloadLogoImage(callback) {
      const src = this.getCustomUploadedLogo();
      if (!src) {
        if (callback) callback(null);
        return;
      }
      if (cachedLogoImg && cachedLogoSrc === src && cachedLogoImg.complete) {
        if (callback) callback(cachedLogoImg);
        return;
      }
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        cachedLogoImg = img;
        cachedLogoSrc = src;
        if (callback) callback(img);
      };
      img.onerror = () => {
        if (callback) callback(null);
      };
      img.src = src;
    },

    // --------------------------------------------------------------------------
    // 3. 캔버스 직접 렌더러 (로고 존재 시 로고 렌더, 미등록 시 신규 네임표 렌더)
    // --------------------------------------------------------------------------
    draw(ctx, imgW, imgH, profile, userImg, options = {}) {
      try {
        const p = profile || this.getPlannerProfileData();
        const customLogoSrc = this.getCustomUploadedLogo(p);
        const align = options.align || 'right';
        const scale = options.scale || (options.maxH ? options.maxH / 86 : Math.max(0.75, Math.min(1.5, imgW / 900)));

        // 1. 등록된 커스텀 로고가 존재하는 경우 -> 기존 로고 자리에 로고 렌더링
        let activeLogo = null;
        if (userImg && (userImg.naturalWidth || userImg.width) > 0) {
          activeLogo = userImg;
        } else if (cachedLogoImg && cachedLogoImg.complete && cachedLogoImg.src === customLogoSrc && (cachedLogoImg.naturalWidth || cachedLogoImg.width) > 0) {
          activeLogo = cachedLogoImg;
        }

        if (activeLogo) {
          const logoScale = (Number(options.logoScale) > 0) ? Number(options.logoScale) : 1;
          const maxW = Math.round(180 * scale * logoScale);
          const maxH = options.maxH ? options.maxH : Math.round(70 * scale * logoScale);
          const bounds = getTrimmedLogoBounds(activeLogo);
          const bw = bounds.sw || (activeLogo.naturalWidth || activeLogo.width);
          const bh = bounds.sh || (activeLogo.naturalHeight || activeLogo.height);
          const r = Math.min(maxW / bw, maxH / bh);
          const dw = Math.round(bw * r);
          const dh = Math.round(bh * r);

          const marginX = Math.max(22, Math.round(imgW * 0.024));
          const marginY = Math.max(18, Math.round(imgW * 0.02));
          const posX = options.x !== undefined ? options.x : (align === 'right' ? Math.round(imgW - dw - marginX) : marginX);
          const posY = options.y !== undefined ? options.y : (marginY + Math.round((maxH - dh) / 2));

          ctx.save();
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(activeLogo, bounds.sx, bounds.sy, bw, bh, posX, posY, dw, dh);
          ctx.restore();
          return { type: 'custom_logo', x: posX, y: posY, width: dw, height: dh };
        } else if (customLogoSrc) {
          // 커스텀 로고가 등록되어 있으나 아직 이미지 로드 중인 경우 -> 네임표를 그리지 않고 로드 완료 후 재렌더링 트리거
          if (!cachedLogoImg || cachedLogoImg.src !== customLogoSrc) {
            cachedLogoImg = new Image();
            cachedLogoImg.crossOrigin = 'anonymous';
            cachedLogoImg.onload = () => {
              if (typeof triggerDraw === 'function') triggerDraw();
            };
            cachedLogoImg.src = customLogoSrc;
          }
          return { type: 'custom_logo_loading' };
        }

        // 2. 등록된 로고가 없는 경우 -> 스튜디오 기본 세팅 로고(피치 블라썸 화이트 헤일로 + 코랄 캡슐) 자동 표현
        const rawName = this.resolvePlannerName(p);
        const rawSlogan = this.resolvePlannerSlogan(p);
        if (!options.forceNameplate) {
          const defCanvas = buildDefaultStudioLogoCanvas(rawName, rawSlogan);
          if (defCanvas && defCanvas.width > 0 && defCanvas.height > 0) {
            const logoScale = (Number(options.logoScale) > 0) ? Number(options.logoScale) : 1;
            const maxW = Math.round(180 * scale * logoScale);
            const maxH = options.maxH ? options.maxH : Math.round(70 * scale * logoScale);
            const r = Math.min(maxW / defCanvas.width, maxH / defCanvas.height);
            const dw = Math.round(defCanvas.width * r);
            const dh = Math.round(defCanvas.height * r);

            const marginX = Math.max(22, Math.round(imgW * 0.024));
            const marginY = Math.max(18, Math.round(imgW * 0.02));
            const posX = options.x !== undefined ? options.x : (align === 'right' ? Math.round(imgW - dw - marginX) : marginX);
            const posY = options.y !== undefined ? options.y : (marginY + Math.round((maxH - dh) / 2));

            ctx.save();
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(defCanvas, posX, posY, dw, dh);
            ctx.restore();
            return { type: 'default_studio_logo', x: posX, y: posY, width: dw, height: dh };
          }
        }
        const formattedName = rawName.length === 3 ? (rawName[0] + ' ' + rawName[1] + ' ' + rawName[2]) : rawName;
        const role = this.resolvePlannerRole(p);
        const pillText = '보험분석전문가';

        ctx.save();

        // 폰트 및 규격 계산 (시안 A - 4번 확대형 규격)
        const nameFontSize = Math.round(27 * scale);
        const nameFont = '900 ' + nameFontSize + 'px "Pretendard", "Noto Sans KR", sans-serif';
        const roleFontSize = Math.round(14 * scale);
        const roleFont = '800 ' + roleFontSize + 'px "Pretendard", "Noto Sans KR", sans-serif';
        const pillFontSize = Math.round(14.5 * scale);
        const pillFont = '800 ' + pillFontSize + 'px "Pretendard", "Noto Sans KR", sans-serif';

        ctx.font = pillFont;
        const tagTextW = ctx.measureText(pillText).width;
        const dotR = Math.max(2.5, Math.round(3.5 * scale));
        const dotGap = Math.round(6 * scale);
        const topTagW = dotR * 2 + dotGap + tagTextW;

        ctx.font = nameFont;
        const nameW = ctx.measureText(formattedName).width;

        ctx.font = roleFont;
        const roleTextW = ctx.measureText(role).width;
        const rolePadX = Math.round(8 * scale);
        const rolePillW = roleTextW + rolePadX * 2;
        const rolePillH = Math.round(24 * scale);
        const gapNameRole = Math.round(9 * scale);
        const nameRowW = nameW + gapNameRole + rolePillW;

        const textBlockW = Math.max(topTagW, nameRowW);

        // 카드 및 아바타 기하학적 배치 (좌우 대칭 및 완벽 중앙 정렬, 우측 여백 최적화)
        const avatarD = Math.round(70 * scale);
        const avatarR = avatarD / 2;
        const ringWidth = Math.max(2, Math.round(2.8 * scale));
        const photoR = avatarR - ringWidth;
        const gapAvatarText = Math.round(14 * scale);

        const innerContentW = avatarD + gapAvatarText + textBlockW;
        const padX = Math.round(18 * scale);
        const cardW = innerContentW + padX * 2;
        const cardH = Math.round(90 * scale);
        const cardRadius = Math.round(20 * scale);
        const cardPadL = padX;

        const marginX = Math.max(22, Math.round(imgW * 0.024));
        const marginY = Math.max(18, Math.round(imgW * 0.02));
        const posX = options.x !== undefined ? options.x : (align === 'right' ? Math.round(imgW - cardW - marginX) : marginX);
        const posY = options.y !== undefined ? options.y : marginY;

        // A. 소프트 스카이 틴트 배경 그라데이션 및 그림자
        ctx.save();
        ctx.shadowColor = 'rgba(2, 132, 199, 0.08)';
        ctx.shadowBlur = Math.round(14 * scale);
        ctx.shadowOffsetY = Math.round(4 * scale);

        const bgGrad = ctx.createLinearGradient(posX, posY, posX + cardW, posY + cardH);
        bgGrad.addColorStop(0, '#f0f9ff');
        bgGrad.addColorStop(1, '#e0f2fe');
        ctx.fillStyle = bgGrad;

        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(posX, posY, cardW, cardH, cardRadius);
        } else {
          ctx.rect(posX, posY, cardW, cardH);
        }
        ctx.fill();
        ctx.restore();

        // B. 소프트 스카이 테두리 (border 1.2px solid #bae6fd)
        ctx.save();
        ctx.lineWidth = Math.max(1, Math.round(1.2 * scale));
        ctx.strokeStyle = '#bae6fd';
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(posX, posY, cardW, cardH, cardRadius);
        } else {
          ctx.rect(posX, posY, cardW, cardH);
        }
        ctx.stroke();
        ctx.restore();

        // C. 좌측 원형 아바타 (아바타 링 + 사진 또는 이니셜)
        const avatarCenterX = posX + cardPadL + avatarR;
        const avatarCenterY = posY + cardH / 2;

        // 외곽 그라데이션 링 (#0284c7 -> #38bdf8 -> #0369a1)
        ctx.save();
        const ringGrad = ctx.createLinearGradient(
          avatarCenterX - avatarR,
          avatarCenterY - avatarR,
          avatarCenterX + avatarR,
          avatarCenterY + avatarR
        );
        ringGrad.addColorStop(0, '#0284c7');
        ringGrad.addColorStop(0.5, '#38bdf8');
        ringGrad.addColorStop(1, '#0369a1');
        ctx.fillStyle = ringGrad;
        ctx.beginPath();
        ctx.arc(avatarCenterX, avatarCenterY, avatarR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // 아바타 내부 이미지 또는 이니셜
        let activeAvatar = null;
        if (options.avatarImg && (options.avatarImg.naturalWidth || options.avatarImg.width) > 0) {
          activeAvatar = options.avatarImg;
        } else if (cachedAvatarImg && cachedAvatarImg.complete && cachedAvatarImg.src) {
          activeAvatar = cachedAvatarImg;
        }

        ctx.save();
        ctx.beginPath();
        ctx.arc(avatarCenterX, avatarCenterY, photoR, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();

        if (activeAvatar) {
          ctx.drawImage(activeAvatar, avatarCenterX - photoR, avatarCenterY - photoR, photoR * 2, photoR * 2);
        } else {
          // 사진 미등록 시 소프트 블루 배경 + 화이트 이니셜
          ctx.fillStyle = '#0284c7';
          ctx.fillRect(avatarCenterX - photoR, avatarCenterY - photoR, photoR * 2, photoR * 2);

          ctx.font = '900 ' + Math.round(31 * scale) + 'px "Pretendard", "Noto Sans KR", sans-serif';
          ctx.fillStyle = '#ffffff';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(rawName.charAt(0), avatarCenterX, avatarCenterY + 1 * scale);
        }
        ctx.restore();

        // 내부 화이트 보더 링 마감 (border 2px solid #ffffff)
        ctx.save();
        ctx.lineWidth = Math.max(1.5, Math.round(2 * scale));
        ctx.strokeStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(avatarCenterX, avatarCenterY, photoR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // D. 우측 상단 태그: 점(dot) + 보험분석전문가
        const textX = posX + cardPadL + avatarD + gapAvatarText;
        const dotCenterX = textX + dotR;
        const topTagCenterY = posY + Math.round(cardH * 0.35);

        ctx.save();
        ctx.fillStyle = '#0284c7';
        ctx.beginPath();
        ctx.arc(dotCenterX, topTagCenterY, dotR, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = pillFont;
        ctx.fillStyle = '#0369a1';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(pillText, textX + dotR * 2 + dotGap, topTagCenterY);
        ctx.restore();

        // E. 우측 하단 성함 (프리텐다드 900, #0c4a6e)
        const nameCenterY = posY + Math.round(cardH * 0.68);
        ctx.save();
        ctx.font = nameFont;
        ctx.fillStyle = '#0c4a6e';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(formattedName, textX, nameCenterY);
        ctx.restore();

        // F. 우측 하단 직책 알약 (배경 #ffffff, 텍스트 #0284c7, 테두리 #bae6fd)
        const rolePillX = textX + nameW + gapNameRole;
        const rolePillY = Math.round(nameCenterY - rolePillH / 2);

        ctx.save();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        const pillRadius = Math.round(5 * scale);
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(rolePillX, rolePillY, rolePillW, rolePillH, pillRadius);
        } else {
          ctx.rect(rolePillX, rolePillY, rolePillW, rolePillH);
        }
        ctx.fill();

        ctx.lineWidth = Math.max(1, Math.round(1 * scale));
        ctx.strokeStyle = '#bae6fd';
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(rolePillX, rolePillY, rolePillW, rolePillH, pillRadius);
        } else {
          ctx.rect(rolePillX, rolePillY, rolePillW, rolePillH);
        }
        ctx.stroke();

        ctx.font = roleFont;
        ctx.fillStyle = '#0284c7';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(role, rolePillX + rolePillW / 2, nameCenterY);
        ctx.restore();

        ctx.restore();
        return { type: 'nameplate_badge', x: posX, y: posY, width: cardW, height: cardH };
      } catch (err) {
        console.warn('WeracleBrandBadge.draw error:', err);
        return null;
      }
    },

    // 데일리뉴스 등 고정 좌상단 슬롯(x, y, maxH) 직접 렌더러
    drawDirect(ctx, x, y, maxH, profile) {
      const p = profile || this.getPlannerProfileData();
      const customLogo = this.getCustomUploadedLogo(p);
      if (customLogo) {
        if (cachedLogoImg && cachedLogoImg.complete && cachedLogoImg.src === customLogo && (cachedLogoImg.naturalWidth || cachedLogoImg.width) > 0) {
          const bounds = getTrimmedLogoBounds(cachedLogoImg);
          const bw = bounds.sw || (cachedLogoImg.naturalWidth || cachedLogoImg.width);
          const bh = bounds.sh || (cachedLogoImg.naturalHeight || cachedLogoImg.height);
          const maxDirectW = maxH * 3.4;
          const r = Math.min(maxDirectW / bw, maxH / bh);
          const drawW = Math.round(bw * r);
          const drawH = Math.round(bh * r);
          const drawY = y + Math.round((maxH - drawH) / 2);
          ctx.save();
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(cachedLogoImg, bounds.sx, bounds.sy, bw, bh, x, drawY, drawW, drawH);
          ctx.restore();
          return;
        } else {
          if (!cachedLogoImg || cachedLogoImg.src !== customLogo) {
            cachedLogoImg = new Image();
            cachedLogoImg.crossOrigin = 'anonymous';
            cachedLogoImg.onload = () => {
              if (typeof triggerDraw === 'function') triggerDraw();
            };
            cachedLogoImg.src = customLogo;
          }
          return; // 커스텀 로고가 등록되어 있으므로 네임표 뱃지를 그리지 않음
        }
      }
      // 로고 미등록 시: 스튜디오 기본 세팅 로고를 해당 슬롯 높이에 맞춰 안착
      const rawName = this.resolvePlannerName(p);
      const rawSlogan = this.resolvePlannerSlogan(p);
      const defCanvas = buildDefaultStudioLogoCanvas(rawName, rawSlogan);
      if (defCanvas && defCanvas.width > 0 && defCanvas.height > 0) {
        const maxDirectW = maxH * 3.4;
        const r = Math.min(maxDirectW / defCanvas.width, maxH / defCanvas.height);
        const drawW = Math.round(defCanvas.width * r);
        const drawH = Math.round(defCanvas.height * r);
        const drawY = y + Math.round((maxH - drawH) / 2);
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(defCanvas, x, drawY, drawW, drawH);
        ctx.restore();
        return;
      }
      const scale = maxH / 86;
      this.draw(ctx, 1000, 1000, p, null, { x: x, y: y, maxH: maxH, scale: scale, align: 'custom' });
    },

    // --------------------------------------------------------------------------
    // 4. SVG Data URL 생성기 (웹 <img> 태그 및 카드뉴스/PDF 삽입용)
    // --------------------------------------------------------------------------
    generateSvgDataUrl(profile) {
      const p = profile || this.getPlannerProfileData();
      const customLogo = this.getCustomUploadedLogo(p);
      if (customLogo) return customLogo;

      const rawName = this.resolvePlannerName(p);
      const rawSlogan = this.resolvePlannerSlogan(p);
      const defLogoUrl = this.renderDefaultLogoDataUrl(rawName, rawSlogan);
      if (defLogoUrl) return defLogoUrl;
      const formattedName = rawName.length === 3 ? (rawName[0] + ' ' + rawName[1] + ' ' + rawName[2]) : rawName;
      const role = this.resolvePlannerRole(p);
      const avatarUrl = this.getAvatarUrl(p);

      // SVG 규격 산출 (시안 A - 4번 소프트 스카이 틴트 확대형, 좌우 대칭 중앙 정렬)
      const nameW = formattedName.length * 19 + 12;
      const roleW = role.length * 13 + 16;
      const cardPadX = 18;
      const avatarD = 70;
      const gapAvatarText = 14;
      const nameRowW = nameW + 9 + roleW;
      const topTagW = 140;
      const textBlockW = Math.max(nameRowW, topTagW);

      const innerContentW = avatarD + gapAvatarText + textBlockW;
      const cardW = innerContentW + cardPadX * 2;
      const cardH = 90;

      const avatarCenterX = cardPadX + avatarD / 2;
      const avatarCenterY = cardH / 2;
      const photoR = avatarD / 2 - 2.8;

      const textX = cardPadX + avatarD + gapAvatarText;
      const rolePillX = textX + nameW + 9;

      const avatarContent = avatarUrl
        ? `<image href="${avatarUrl}" x="${avatarCenterX - photoR}" y="${avatarCenterY - photoR}" width="${photoR * 2}" height="${photoR * 2}" preserveAspectRatio="xMidYMid slice" clip-path="url(#avatarClip)" />`
        : `<circle cx="${avatarCenterX}" cy="${avatarCenterY}" r="${photoR}" fill="#0284c7" />
           <text x="${avatarCenterX}" y="${avatarCenterY + 11}" font-family="'Pretendard', sans-serif" font-size="31" font-weight="900" fill="#ffffff" text-anchor="middle">${rawName.charAt(0)}</text>`;

      const svgString = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${cardW} ${cardH}" width="${cardW}" height="${cardH}">
  <defs>
    <filter id="softSkyShadow" x="-10%" y="-10%" width="130%" height="130%">
      <feDropShadow dx="0" dy="4" stdDeviation="7" flood-color="#0284c7" flood-opacity="0.12" />
    </filter>
    <linearGradient id="cardBgGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f0f9ff" />
      <stop offset="100%" stop-color="#e0f2fe" />
    </linearGradient>
    <linearGradient id="avatarRingGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0284c7" />
      <stop offset="50%" stop-color="#38bdf8" />
      <stop offset="100%" stop-color="#0369a1" />
    </linearGradient>
    <clipPath id="avatarClip">
      <circle cx="${avatarCenterX}" cy="${avatarCenterY}" r="${photoR}" />
    </clipPath>
  </defs>

  <!-- Card Body -->
  <rect x="0" y="0" width="${cardW}" height="${cardH}" rx="20" fill="url(#cardBgGrad)" stroke="#bae6fd" stroke-width="1.3" filter="url(#softSkyShadow)" />

  <!-- Avatar Outer Ring -->
  <circle cx="${avatarCenterX}" cy="${avatarCenterY}" r="${avatarD / 2}" fill="url(#avatarRingGrad)" />

  <!-- Avatar Inner Photo / Initial -->
  ${avatarContent}

  <!-- Avatar Inner White Border -->
  <circle cx="${avatarCenterX}" cy="${avatarCenterY}" r="${photoR}" fill="none" stroke="#ffffff" stroke-width="2" />

  <!-- Top Tag: Dot & Text -->
  <circle cx="${textX + 3.5}" cy="31" r="3.5" fill="#0284c7" />
  <text x="${textX + 13}" y="36" font-family="'Pretendard', sans-serif" font-size="14.5" font-weight="800" fill="#0369a1">보험분석전문가</text>

  <!-- Planner Name -->
  <text x="${textX}" y="71" font-family="'Pretendard', sans-serif" font-size="27" font-weight="900" letter-spacing="1" fill="#0c4a6e">${formattedName}</text>

  <!-- Role Pill -->
  <rect x="${rolePillX}" y="50" width="${roleW}" height="24" rx="6" fill="#ffffff" stroke="#bae6fd" stroke-width="1" />
  <text x="${rolePillX + roleW / 2}" y="67" font-family="'Pretendard', sans-serif" font-size="14" font-weight="800" fill="#0284c7" text-anchor="middle">${role}</text>
</svg>
`.trim();

      return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgString);
    }
  };

  // 초기 로드시 아바타 및 로고 자동 프리로드 트리거
  WeracleBrandBadge.preloadAvatarImage();
  WeracleBrandBadge.preloadLogoImage();

  // 글로벌 네임스페이스 및 하위 호환 함수 바인딩
  window.WeracleBrandBadge = WeracleBrandBadge;

})(typeof window !== 'undefined' ? window : this);
