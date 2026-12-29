/**
 * Weracle Lab Unified Monthly Service Quota & Billing-Cycle Engine
 * - Grades & Monthly Limits:
 *   BASIC:  fax 0,  bojang 0,  silson(file) 0,  underwriting 0,  hiddenclaim 0
 *   VIP:    fax 20, bojang 10, silson(file) 10, underwriting 10, hiddenclaim 10
 *   SVIP:   fax 30, bojang 20, silson(file) 20, underwriting 20, hiddenclaim 20
 *   Family / Admin: Unlimited (never expires)
 * - Personal Billing-Cycle Reset & Auto-Expiry:
 *   Uses profile.settings.sub_start & sub_end (KST YYYY-MM-DD).
 *   If today(KST) > sub_end for VIP/SVIP -> automatically treated as BASIC (expired).
 *   Resets monthly counts on the user's personal billing anniversary date each month.
 */
(function (global) {
  'use strict';

  const SB_URL = 'https://tjohrovsvgnkrlqhjkwt.supabase.co';
  const SB_KEY = 'sb_publishable_m2fpA60L66F8uGnynEbmvg_BBepUlmR';

  const MONTHLY_LIMITS = {
    basic:  { fax: 0,  bojang: 0,  silson: 0,  underwriting: 0,  hiddenclaim: 0  },
    vip:    { fax: 20, bojang: 10, silson: 10, underwriting: 10, hiddenclaim: 10 },
    svip:   { fax: 30, bojang: 20, silson: 20, underwriting: 20, hiddenclaim: 20 },
    family: { fax: 9999, bojang: 9999, silson: 9999, underwriting: 9999, hiddenclaim: 9999 },
    admin:  { fax: 9999, bojang: 9999, silson: 9999, underwriting: 9999, hiddenclaim: 9999 }
  };

  const SERVICE_LABELS = {
    fax: '보험금 청구 (모바일 팩스)',
    bojang: '보장 리포트 생성',
    silson: '실손계산기 (파일 자동계산)',
    underwriting: '언더라이팅 조회',
    hiddenclaim: '숨은보험금 찾기'
  };

  function getKstNow() {
    return new Date(Date.now() + 9 * 60 * 60 * 1000);
  }

  function formatYmd(y, m, d) {
    return y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  }

  function getKstTodayStr() {
    const k = getKstNow();
    return formatYmd(k.getUTCFullYear(), k.getUTCMonth() + 1, k.getUTCDate());
  }

  function getKstMonth() {
    const k = getKstNow();
    return k.getUTCFullYear() + '-' + String(k.getUTCMonth() + 1).padStart(2, '0');
  }

  function parseYmd(str) {
    const m = String(str || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return null;
    return { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) };
  }

  function daysInMonth(y, m) {
    return new Date(Date.UTC(y, m, 0)).getUTCDate();
  }

  function addMonthsClamped(ymdStr, addM) {
    const p = parseYmd(ymdStr);
    if (!p) return '';
    const totalM = (p.y * 12 + (p.m - 1)) + addM;
    const ny = Math.floor(totalM / 12);
    const nm = (totalM % 12) + 1;
    const nd = Math.min(p.d, daysInMonth(ny, nm));
    return formatYmd(ny, nm, nd);
  }

  function addDaysYmd(ymdStr, deltaDays) {
    const p = parseYmd(ymdStr);
    if (!p) return '';
    const dt = new Date(Date.UTC(p.y, p.m - 1, p.d + deltaDays));
    return formatYmd(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
  }

  function diffDaysYmd(fromYmd, toYmd) {
    const a = parseYmd(fromYmd);
    const b = parseYmd(toYmd);
    if (!a || !b) return null;
    const msA = Date.UTC(a.y, a.m - 1, a.d);
    const msB = Date.UTC(b.y, b.m - 1, b.d);
    return Math.round((msB - msA) / 86400000);
  }

  function computeBillingCycle(settings, tier) {
    const today = getKstTodayStr();
    const st = (settings && typeof settings === 'object') ? settings : {};
    const subStart = parseYmd(st.sub_start) ? String(st.sub_start).slice(0, 10) : '';
    const subEnd = parseYmd(st.sub_end) ? String(st.sub_end).slice(0, 10) : '';
    const isPaidTier = (tier === 'vip' || tier === 'svip');
    const isExpired = Boolean(isPaidTier && subEnd && today > subEnd);
    const dDay = subEnd ? diffDaysYmd(today, subEnd) : null;

    // Personal billing cycle based on sub_start anniversary
    if (subStart && today >= subStart) {
      let k = 0;
      while (k < 240) {
        const nextStart = addMonthsClamped(subStart, k + 1);
        if (today < nextStart) {
          const cycleStart = addMonthsClamped(subStart, k);
          return {
            cycleKey: cycleStart,
            cycleStart,
            nextResetDate: nextStart,
            subStart,
            subEnd,
            dDay,
            isExpired,
            isPersonalCycle: true
          };
        }
        k++;
      }
    }

    // Fallback: KST calendar month (1st of next month)
    const ym = getKstMonth();
    const nextMonthStart = addMonthsClamped(ym + '-01', 1);
    return {
      cycleKey: ym,
      cycleStart: ym + '-01',
      nextResetDate: nextMonthStart,
      subStart,
      subEnd,
      dDay,
      isExpired,
      isPersonalCycle: false
    };
  }

  function parseTierFromGrade(raw) {
    const toks = String(raw || 'basic').toLowerCase().split(',').map(s => s.trim()).filter(Boolean);
    if (toks.some(t => t === 'admin' || t === 'manager' || t === 'm')) return 'admin';
    if (toks.some(t => t === 'family' || t === '식구')) return 'family';
    if (toks.includes('svip')) return 'svip';
    if (toks.some(t => t === 'vip' || t === 'premium')) return 'vip';
    return 'basic';
  }

  function readCachedUserProfile(overrideProf) {
    if (overrideProf && (overrideProf.id || overrideProf.user_grade || overrideProf.email)) return overrideProf;
    if (window.currentProfile && (window.currentProfile.id || window.currentProfile.user_grade)) return window.currentProfile;
    if (window.currentUserProfile && (window.currentUserProfile.id || window.currentUserProfile.user_grade)) return window.currentUserProfile;
    try {
      for (const w of [window.parent, window.top]) {
        if (!w || w === window) continue;
        if (w.currentProfile && (w.currentProfile.id || w.currentProfile.user_grade)) return w.currentProfile;
        if (w.currentUserProfile && (w.currentUserProfile.id || w.currentUserProfile.user_grade)) return w.currentUserProfile;
        if (w.userProfile && (w.userProfile.id || w.userProfile.user_grade)) return w.userProfile;
      }
    } catch (_) {}
    const keys = ['cached_profile', 'weracle_user_profile', 'weracle_cached_profile', 'userProfile', 'currentUserProfile'];
    for (const st of [localStorage, sessionStorage]) {
      for (const k of keys) {
        try {
          const raw = st.getItem(k);
          if (!raw) continue;
          const obj = JSON.parse(raw);
          if (obj && (obj.id || obj.user_id || obj.email || obj.user_grade)) return obj;
        } catch (_) {}
      }
    }
    try {
      for (const st of [localStorage, sessionStorage]) {
        const raw = st.getItem('sb-tjohrovsvgnkrlqhjkwt-auth-token');
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        const u = parsed && (parsed.user || (parsed.currentSession && parsed.currentSession.user));
        if (u && u.id) return { id: u.id, email: u.email || '', user_grade: (u.user_metadata && u.user_metadata.user_grade) || 'basic' };
      }
    } catch (_) {}
    return null;
  }

  let _cachedProfile = null;
  let _cachedUsage = null;
  let _usageLoadedForUid = '';

  async function resolveUserAndTier(forceRefresh, overrideProf) {
    let prof = overrideProf || ((!forceRefresh && _cachedProfile) ? _cachedProfile : readCachedUserProfile());
    if (prof && prof.id && (!prof._verifiedFromDb || forceRefresh)) {
      try {
        const res = await fetch(SB_URL + '/rest/v1/profiles?id=eq.' + encodeURIComponent(prof.id) + '&select=id,email,nickname,user_grade,role,access_grades,team,fax_count,settings', {
          cache: 'no-store',
          headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY }
        });
        if (res.ok) {
          const rows = await res.json().catch(() => []);
          if (Array.isArray(rows) && rows[0]) {
            prof = Object.assign({}, prof, rows[0], { _verifiedFromDb: true });
          }
        }
      } catch (_) {}
    }
    _cachedProfile = prof;
    const rawGrade = prof
      ? [prof.user_grade, prof.access_grades, prof.role, (prof.team === '관리자' || prof.team === '본사') ? 'admin' : ''].filter(Boolean).join(',')
      : 'basic';
    let tier = parseTierFromGrade(rawGrade);
    const cycle = computeBillingCycle(prof && prof.settings, tier);

    // Auto-expire VIP/SVIP when today(KST) > sub_end
    if (cycle.isExpired) {
      tier = 'basic';
      if (prof && prof.id && !prof._expirySynced) {
        prof._expirySynced = true;
        try {
          fetch(SB_URL + '/rest/v1/profiles?id=eq.' + encodeURIComponent(prof.id), {
            method: 'PATCH',
            headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_grade: 'basic', fax_count: 0 })
          }).catch(() => {});
        } catch (_) {}
      }
    }

    return { userId: prof ? String(prof.id || prof.user_id || '') : '', tier, profile: prof, cycle };
  }

  function makeEmptyUsage(cycleKey) {
    return {
      ym: getKstMonth(),
      cycleKey,
      used: { bojang: 0, silson: 0, underwriting: 0, hiddenclaim: 0 },
      bonus: { bojang: 0, silson: 0, underwriting: 0, hiddenclaim: 0 },
      updated_at: new Date().toISOString()
    };
  }

  async function loadUsage(userId, cycleKey, forceRefresh) {
    const ck = cycleKey || getKstMonth();
    if (!userId) return makeEmptyUsage(ck);
    if (!forceRefresh && _cachedUsage && _usageLoadedForUid === userId && (_cachedUsage.cycleKey || _cachedUsage.ym) === ck) {
      return _cachedUsage;
    }

    const dbKey = 'service_quota_' + userId;
    let data = null;
    try {
      const res = await fetch(SB_URL + '/rest/v1/partners_settings?key=eq.' + encodeURIComponent(dbKey) + '&select=value', {
        cache: 'no-store',
        headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY }
      });
      if (res.ok) {
        const rows = await res.json().catch(() => []);
        if (Array.isArray(rows) && rows[0] && rows[0].value && typeof rows[0].value === 'object') {
          data = rows[0].value;
        }
      }
    } catch (_) {}

    const storedCk = data ? (data.cycleKey || data.ym) : '';
    if (!data || storedCk !== ck) {
      data = makeEmptyUsage(ck);
    } else {
      data.cycleKey = ck;
      data.used = Object.assign({ bojang: 0, silson: 0, underwriting: 0, hiddenclaim: 0 }, data.used || {});
      data.bonus = Object.assign({ bojang: 0, silson: 0, underwriting: 0, hiddenclaim: 0 }, data.bonus || {});
    }

    _cachedUsage = data;
    _usageLoadedForUid = userId;
    try { localStorage.setItem(dbKey, JSON.stringify(data)); } catch (_) {}
    return data;
  }

  async function saveUsage(userId, usageObj) {
    if (!userId) return false;
    const dbKey = 'service_quota_' + userId;
    usageObj.updated_at = new Date().toISOString();
    _cachedUsage = usageObj;
    _usageLoadedForUid = userId;
    try { localStorage.setItem(dbKey, JSON.stringify(usageObj)); } catch (_) {}

    try {
      const res = await fetch(SB_URL + '/rest/v1/partners_settings', {
        method: 'POST',
        cache: 'no-store',
        headers: {
          apikey: SB_KEY,
          Authorization: 'Bearer ' + SB_KEY,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=minimal'
        },
        body: JSON.stringify({
          key: dbKey,
          value: usageObj,
          description: '회원 결제주기별 서비스 이용 횟수 (' + userId + ')'
        })
      });
      return res.ok;
    } catch (_) {
      return false;
    }
  }

  function showQuotaBlockedModal(serviceKey, status, customNote) {
    const old = document.getElementById('weracleQuotaModalBg');
    if (old) old.remove();

    const label = SERVICE_LABELS[serviceKey] || serviceKey;
    const isBasic = status.tier === 'basic';
    const nextResetFmt = (status.cycle && status.cycle.nextResetDate) ? status.cycle.nextResetDate.replace(/-/g, '.') : '다음 결제일';
    const title = (status.cycle && status.cycle.isExpired)
      ? '구독 기간이 만료되었습니다'
      : (isBasic
          ? `${label}은 VIP 이상 전용 기능입니다`
          : `이번 주기 ${label} 횟수를 모두 사용하셨습니다`);
    const body = (status.cycle && status.cycle.isExpired)
      ? `이용 기간(${status.cycle.subEnd})이 종료되어 <b>BASIC(무료)</b> 등급으로 자동 전환되었습니다.<br/>구독을 연장하시면 즉시 모든 기능과 월간 횟수가 복구됩니다.`
      : (isBasic
          ? `현재 <b>BASIC(무료)</b> 등급은 월 <b>0회</b>입니다.<br/><b>VIP(월 ${MONTHLY_LIMITS.vip[serviceKey]}회)</b> 또는 <b>SVIP(월 ${MONTHLY_LIMITS.svip[serviceKey]}회)</b> 멤버십으로 업그레이드하시면 바로 이용하실 수 있습니다.${customNote ? '<br/><span style="color:#0284c7;font-weight:700;">' + customNote + '</span>' : ''}`
          : `현재 <b>${status.tier.toUpperCase()}</b> 등급 제공 횟수(<b>${status.limit + status.bonus}회</b>)를 모두 소진하셨습니다.<br/>다음 초기화일(<b>${nextResetFmt}</b>)에 자동 충전되며, ${status.tier === 'vip' ? `<b>SVIP</b> 업그레이드 시 <b>월 ${MONTHLY_LIMITS.svip[serviceKey]}회</b>로 2배 확대됩니다.` : '추가 충전이 필요하시면 관리자에게 문의해 주세요.'}`);

    const wrap = document.createElement('div');
    wrap.id = 'weracleQuotaModalBg';
    wrap.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.55);backdrop-filter:blur(4px);z-index:999999;display:flex;align-items:center;justify-content:center;padding:16px;font-family:Pretendard,-apple-system,sans-serif;';
    wrap.innerHTML = `
      <div style="background:#fff;width:100%;max-width:430px;border-radius:20px;padding:26px 24px 22px;box-shadow:0 24px 50px rgba(15,23,42,0.28);text-align:center;">
        <div style="width:52px;height:52px;border-radius:50%;background:#e0f2fe;color:#0284c7;display:inline-flex;align-items:center;justify-content:center;font-size:22px;margin-bottom:12px;">🔒</div>
        <h3 style="margin:0 0 10px;font-size:18px;font-weight:900;color:#0f2547;letter-spacing:-0.4px;">${title}</h3>
        <p style="margin:0 0 20px;font-size:13.5px;line-height:1.65;color:#475569;">${body}</p>
        <div style="display:flex;gap:8px;justify-content:center;">
          <button type="button" id="wqCloseBtn" style="flex:1;padding:12px;border-radius:12px;border:1.5px solid #cbd5e1;background:#fff;color:#334155;font-size:14px;font-weight:800;cursor:pointer;">확인</button>
        </div>
      </div>`;
    wrap.addEventListener('click', function (ev) { if (ev.target === wrap) wrap.remove(); });
    document.body.appendChild(wrap);
    const btn = document.getElementById('wqCloseBtn');
    if (btn) btn.onclick = () => wrap.remove();
  }

  function renderFloatingPill(serviceKey, status) {
    let pill = document.getElementById('weracleQuotaPill');
    if (!pill) {
      pill = document.createElement('div');
      pill.id = 'weracleQuotaPill';
      pill.style.cssText = 'position:fixed;right:18px;bottom:18px;z-index:9990;display:inline-flex;align-items:center;gap:7px;padding:8px 14px;border-radius:999px;background:rgba(15,37,71,0.92);color:#fff;font-family:Pretendard,-apple-system,sans-serif;font-size:12.5px;font-weight:800;box-shadow:0 8px 22px rgba(15,37,71,0.24);backdrop-filter:blur(6px);pointer-events:auto;';
      document.body.appendChild(pill);
    }
    const tierLbl = status.tier === 'admin' ? '관리자' : (status.tier === 'family' ? '식구' : status.tier.toUpperCase());
    if (status.isUnlimited) {
      pill.innerHTML = `<span style="color:#7dd3fc;">${tierLbl}</span> · ${SERVICE_LABELS[serviceKey] || serviceKey} <b style="color:#38bdf8;">무제한</b>`;
    } else if (status.tier === 'basic') {
      pill.innerHTML = `<span style="color:#cbd5e1;">BASIC</span> · ${SERVICE_LABELS[serviceKey] || serviceKey} <b style="color:#fca5a5;">0회 (VIP+)</b>`;
    } else {
      const clr = status.remaining > 0 ? '#38bdf8' : '#fca5a5';
      pill.innerHTML = `<span style="color:#7dd3fc;">${tierLbl}</span> · 잔여 <b style="color:${clr};">${status.remaining} / ${status.limit + status.bonus}회</b>`;
    }
  }

  async function getStatus(serviceKey, forceRefresh, overrideProf) {
    const { userId, tier, profile, cycle } = await resolveUserAndTier(forceRefresh, overrideProf);
    const isUnlimited = (tier === 'admin' || tier === 'family');
    const limit = (MONTHLY_LIMITS[tier] && MONTHLY_LIMITS[tier][serviceKey] !== undefined)
      ? MONTHLY_LIMITS[tier][serviceKey]
      : 0;
    if (isUnlimited) {
      return { userId, tier, profile, cycle, isUnlimited: true, limit: 9999, bonus: 0, used: 0, remaining: 9999, ym: getKstMonth() };
    }
    const usage = await loadUsage(userId, cycle.cycleKey, forceRefresh);
    const used = Number((usage.used && usage.used[serviceKey]) || 0);
    const bonus = Number((usage.bonus && usage.bonus[serviceKey]) || 0);
    const remaining = Math.max(0, limit + bonus - used);
    return { userId, tier, profile, cycle, isUnlimited: false, limit, bonus, used, remaining, ym: getKstMonth() };
  }

  async function consume(serviceKey, customNote) {
    const status = await getStatus(serviceKey, true);
    renderFloatingPill(serviceKey, status);
    if (status.isUnlimited) return true;
    if (status.remaining <= 0) {
      showQuotaBlockedModal(serviceKey, status, customNote);
      return false;
    }
    const usage = await loadUsage(status.userId, status.cycle.cycleKey, false);
    usage.used[serviceKey] = Number(usage.used[serviceKey] || 0) + 1;
    await saveUsage(status.userId, usage);
    const nextStatus = await getStatus(serviceKey, false);
    renderFloatingPill(serviceKey, nextStatus);
    return true;
  }

  async function checkOnly(serviceKey, customNote) {
    const status = await getStatus(serviceKey, false);
    renderFloatingPill(serviceKey, status);
    if (status.isUnlimited) return true;
    if (status.remaining <= 0) {
      showQuotaBlockedModal(serviceKey, status, customNote);
      return false;
    }
    return true;
  }

  async function initBadge(serviceKey) {
    try {
      const status = await getStatus(serviceKey, false);
      renderFloatingPill(serviceKey, status);
    } catch (_) {}
  }

  global.WeracleQuota = {
    MONTHLY_LIMITS,
    SERVICE_LABELS,
    getKstMonth,
    getKstTodayStr,
    addMonthsClamped,
    addDaysYmd,
    diffDaysYmd,
    computeBillingCycle,
    parseTierFromGrade,
    getStatus,
    consume,
    checkOnly,
    initBadge,
    loadUsageForUser: loadUsage,
    saveUsageForUser: saveUsage
  };
})(window);
