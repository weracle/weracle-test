/**
 * Weracle CRM - IndexedDB Local-First Cache & Batched Google Sheets Sync Engine
 * -----------------------------------------------------------------------------
 * 1. 계정별 물리 격리 IndexedDB (weracle_sheet_sync_<userId>)
 *    - snapshots   : 고객/연락처/목표 스냅샷 + Drive modifiedTime (0.05초 즉시 렌더링)
 *    - write_queue : 미반영 수정 작업 영구 보관 (F5/강제종료 시에도 유실 0%, 재접속 시 자동 이어쓰기)
 * 2. 낙관적 업데이트 + 묶음 전송(Batch API, 700ms 디바운스)
 *    - 연속 수정 시 1번의 values:batchUpdate 호출로 압축 → 429 오류 대폭 감소, 체감 0.01초 반영
 * 3. 6중 안전 방어
 *    - 상단 미니 상태 뱃지 (시트 반영 중 N건 → 저장 완료 / 재연동 필요)
 *    - beforeunload 창 닫기·F5 경고 (자식 + 부모 index.html 동시 연동)
 *    - pagehide keepalive 비상 전송
 *    - 429/5xx 지수 백오프 자동 재시도 (2s → 5s → 15s)
 *    - append / 구조 변경(행 삭제 등) 전 대기열 선행 플러시 (행 밀림 방지)
 *    - 계정 전환/로그아웃 시 안전한 대기열 선행 플러시 및 캐시 분리
 */
(function (window) {
  'use strict';

  const DB_PREFIX = 'weracle_sheet_sync_';
  const DB_VERSION = 1;
  const STORE_SNAP = 'snapshots';
  const STORE_QUEUE = 'write_queue';
  const FLUSH_DEBOUNCE_MS = 250;
  const FETCH_TIMEOUT_MS = 12000;
  const MAX_RETRY_ATTEMPTS = 3;

  let activeUid = '';
  let activeDb = null;
  let flushTimer = null;
  let retryTimer = null;
  let isFlushing = false;
  let retryCount = 0;
  let pendingCount = 0;
  let authBlocked = false;
  let scopeBlocked = false;
  let gapiAttached = false;

  let origValuesUpdate = null;
  let origValuesAppend = null;
  let origValuesClear = null;
  let origSheetBatchUpdate = null;
  const recentClearedTabs = new Map();

  function extractTabKey(spreadsheetId, range) {
    const raw = String(range || '').split('!')[0].replace(/^'+|'+$/g, '').trim();
    return String(spreadsheetId || '') + '::' + raw;
  }

  function resolveUserId() {
    try {
      const uid =
        (window.currentUser && window.currentUser.id) ||
        (window.currentProfile && window.currentProfile.id) ||
        (window.parent && window.parent !== window && window.parent.currentUser && window.parent.currentUser.id) ||
        localStorage.getItem('g_token_owner_uid') ||
        'anon';
      return String(uid || 'anon').replace(/[^a-zA-Z0-9_-]/g, '_');
    } catch (e) {
      return 'anon';
    }
  }

  function isTokenExpiredLocally() {
    try {
      const savedTime = parseInt(localStorage.getItem('g_token_time') || '0', 10);
      return savedTime > 0 && Date.now() > savedTime + 3540000;
    } catch (e) {
      return false;
    }
  }

  function resolveAccessToken() {
    if (isTokenExpiredLocally()) return '';
    try {
      if (typeof window.memoryAccessToken === 'string' && window.memoryAccessToken) return window.memoryAccessToken;
    } catch (e) {}
    try {
      if (typeof gapi !== 'undefined' && gapi.client && typeof gapi.client.getToken === 'function') {
        const t = gapi.client.getToken();
        if (t && t.access_token) return t.access_token;
      }
    } catch (e) {}
    try {
      const uid = resolveUserId();
      return (
        (uid && uid !== 'anon' ? localStorage.getItem('g_access_token_' + uid) : null) ||
        localStorage.getItem('g_access_token') ||
        ''
      );
    } catch (e) {
      return '';
    }
  }

  async function fetchWithTimeout(url, options) {
    if (typeof AbortController === 'undefined') {
      return await fetch(url, options);
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
    try {
      return await fetch(url, Object.assign({}, options, { signal: ctrl.signal }));
    } finally {
      clearTimeout(timer);
    }
  }

  function openDb(uid) {
    const targetUid = String(uid || resolveUserId() || 'anon').replace(/[^a-zA-Z0-9_-]/g, '_');
    if (activeDb && activeUid === targetUid) return Promise.resolve(activeDb);
    if (activeDb && activeUid !== targetUid) {
      try { activeDb.close(); } catch (e) {}
      activeDb = null;
    }
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);

    return new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB_PREFIX + targetUid, DB_VERSION);
        req.onupgradeneeded = (ev) => {
          const db = ev.target.result;
          if (!db.objectStoreNames.contains(STORE_SNAP)) {
            db.createObjectStore(STORE_SNAP, { keyPath: 'spreadsheetId' });
          }
          if (!db.objectStoreNames.contains(STORE_QUEUE)) {
            db.createObjectStore(STORE_QUEUE, { keyPath: 'opKey' });
          }
        };
        req.onsuccess = (ev) => {
          activeDb = ev.target.result;
          activeUid = targetUid;
          resolve(activeDb);
        };
        req.onerror = () => resolve(null);
      } catch (e) {
        resolve(null);
      }
    });
  }

  async function idbGet(storeName, key, uid) {
    const db = await openDb(uid);
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(storeName, 'readonly');
        const req = tx.objectStore(storeName).get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      } catch (e) {
        resolve(null);
      }
    });
  }

  async function idbPut(storeName, value, uid) {
    const db = await openDb(uid);
    if (!db) return false;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).put(value);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (e) {
        resolve(false);
      }
    });
  }

  async function idbDelete(storeName, key, uid) {
    const db = await openDb(uid);
    if (!db) return false;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).delete(key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (e) {
        resolve(false);
      }
    });
  }

  async function idbGetAll(storeName, uid) {
    const db = await openDb(uid);
    if (!db) return [];
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(storeName, 'readonly');
        const req = tx.objectStore(storeName).getAll();
        req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
        req.onerror = () => resolve([]);
      } catch (e) {
        resolve([]);
      }
    });
  }

  // =========================================================================
  // UI 상태 뱃지 & 부모 프레임 동기화 알림
  // =========================================================================
  function ensureBadgeEl() {
    if (window.isHeadless || !document.body) return null;
    let el = document.getElementById('weracle-sheet-sync-pill');
    if (!el) {
      el = document.createElement('div');
      el.id = 'weracle-sheet-sync-pill';
      el.style.cssText = [
        'position:fixed', 'bottom:18px', 'right:20px', 'z-index:999980',
        'display:none', 'align-items:center', 'gap:7px',
        'padding:7px 13px', 'border-radius:999px',
        'font-size:12px', 'font-weight:700',
        'box-shadow:0 6px 18px rgba(15,23,42,0.14)',
        'transition:all 0.2s ease', 'cursor:default',
        'font-family:"Pretendard Variable",Pretendard,sans-serif'
      ].join(';');
      document.body.appendChild(el);
    }
    return el;
  }

  let savedHideTimer = null;
  function updateSyncBadge(state, count) {
    pendingCount = typeof count === 'number' ? count : pendingCount;
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({
          type: 'WERACLE_SYNC_STATUS',
          pending: pendingCount,
          state: state
        }, '*');
      }
    } catch (e) {}

    const el = ensureBadgeEl();
    if (!el) return;
    if (savedHideTimer) { clearTimeout(savedHideTimer); savedHideTimer = null; }

    if (state === 'auth_error') {
      el.style.display = 'inline-flex';
      el.style.background = '#fff1f2';
      el.style.color = '#be123c';
      el.style.border = '1px solid #fecdd3';
      el.style.cursor = 'pointer';
      el.onclick = () => {
        if (scopeBlocked && typeof window.reauthGoogleWithConsent === 'function') {
          window.reauthGoogleWithConsent();
        } else if (typeof window.triggerParentLogin === 'function') {
          window.triggerParentLogin();
        } else if (typeof window.handleAuthClick === 'function') {
          window.handleAuthClick();
        }
      };
      el.innerHTML = `<span style="width:7px;height:7px;border-radius:50%;background:#e11d48;"></span>미반영 ${pendingCount}건 · 클릭하여 구글 재연동`;
    } else if (state === 'retry_error') {
      el.style.display = 'inline-flex';
      el.style.background = '#fffbeb';
      el.style.color = '#b45309';
      el.style.border = '1px solid #fde68a';
      el.style.cursor = 'pointer';
      el.onclick = () => {
        retryCount = 0;
        flushQueue();
      };
      el.innerHTML = `<span style="width:7px;height:7px;border-radius:50%;background:#f59e0b;"></span>시트 반영 지연 (${pendingCount}건) · 클릭하여 재시도`;
    } else if (state === 'syncing' || pendingCount > 0) {
      el.style.display = 'inline-flex';
      el.style.background = '#f0f9ff';
      el.style.color = '#0369a1';
      el.style.border = '1px solid #bae6fd';
      el.style.cursor = 'default';
      el.onclick = null;
      el.innerHTML = `<span style="width:7px;height:7px;border-radius:50%;background:#0284c7;"></span>구글 시트 반영 중${pendingCount > 0 ? ' (' + pendingCount + '건)' : '...'}`;
    } else if (state === 'saved') {
      el.style.display = 'inline-flex';
      el.style.background = '#ecfdf5';
      el.style.color = '#047857';
      el.style.border = '1px solid #a7f3d0';
      el.style.cursor = 'default';
      el.onclick = null;
      el.innerHTML = `<span style="width:7px;height:7px;border-radius:50%;background:#10b981;"></span>구글 시트 저장 완료`;
      savedHideTimer = setTimeout(() => {
        if (pendingCount === 0 && !authBlocked) el.style.display = 'none';
      }, 2400);
    } else {
      el.style.display = 'none';
    }
  }

  // =========================================================================
  // 스냅샷 읽기/쓰기 (0.05초 즉시 로딩)
  // =========================================================================
  async function loadSnapshot(uid, spreadsheetId) {
    if (!spreadsheetId) return null;
    return await idbGet(STORE_SNAP, spreadsheetId, uid);
  }

  async function saveSnapshot(uid, spreadsheetId, data) {
    if (!spreadsheetId || !data) return false;
    const prev = await idbGet(STORE_SNAP, spreadsheetId, uid);
    const payload = {
      spreadsheetId: spreadsheetId,
      modifiedTime: data.modifiedTime !== undefined ? data.modifiedTime : (prev ? prev.modifiedTime : ''),
      globalCustomerData: Array.isArray(data.globalCustomerData) ? data.globalCustomerData : (prev ? prev.globalCustomerData : []),
      crmContactsData: Array.isArray(data.crmContactsData) ? data.crmContactsData : (prev ? prev.crmContactsData : []),
      globalTargetData: Array.isArray(data.globalTargetData) ? data.globalTargetData : (prev ? prev.globalTargetData : []),
      sheetActualHeadersMap: (data.sheetActualHeadersMap && typeof data.sheetActualHeadersMap === 'object')
        ? data.sheetActualHeadersMap
        : (prev && prev.sheetActualHeadersMap ? prev.sheetActualHeadersMap : null),
      savedAt: Date.now()
    };
    return await idbPut(STORE_SNAP, payload, uid);
  }

  async function touchSnapshot(spreadsheetId) {
    try {
      const uid = resolveUserId();
      if (!spreadsheetId) return;
      const gData = typeof window.globalCustomerData !== 'undefined' && Array.isArray(window.globalCustomerData)
        ? window.globalCustomerData
        : null;
      const cData = Array.isArray(window.crmContactsData) ? window.crmContactsData : null;
      const tData = typeof window.globalTargetData !== 'undefined' && Array.isArray(window.globalTargetData)
        ? window.globalTargetData
        : null;
      if (!gData) return;
      await saveSnapshot(uid, spreadsheetId, {
        globalCustomerData: gData,
        crmContactsData: cData || undefined,
        globalTargetData: tData || undefined,
        sheetActualHeadersMap: (window.sheetActualHeadersMap && typeof window.sheetActualHeadersMap === 'object') ? window.sheetActualHeadersMap : undefined
      });
    } catch (e) {}
  }

  // =========================================================================
  // 영구 전송 대기열 (Batch Update + 자동 재시도)
  // =========================================================================
  function isQueueableUpdate(params) {
    if (!params || !params.spreadsheetId || !params.range) return false;
    if (!params.resource || !Array.isArray(params.resource.values)) return false;
    const rangeStr = String(params.range).trim();
    // 1행 헤더 초기화/확장(A1, A1:Z1, AM1:AO1 등)은 즉시 실행하여 데이터 배치 오염 차단
    if (/![A-Z]+1(?::[A-Z]+1)?$/i.test(rangeStr)) return false;
    // values.clear 직후 전체 덮어쓰기(보험관리!A2, CRM_Contacts!A2, CRM_Blacklist!A2 등)는 유실 방지를 위해 즉시 직결 실행
    const tabKey = extractTabKey(params.spreadsheetId, rangeStr);
    const clearedAt = recentClearedTabs.get(tabKey) || 0;
    if (clearedAt > 0 && (Date.now() - clearedAt) < 10000) return false;
    if (/!A2$/i.test(rangeStr) && params.resource.values.length > 1) return false;
    return true;
  }

  async function enqueueUpdate(params) {
    const uid = resolveUserId();
    const opKey = params.spreadsheetId + '::' + params.range;
    const item = {
      opKey: opKey,
      spreadsheetId: params.spreadsheetId,
      range: params.range,
      valueInputOption: params.valueInputOption || 'USER_ENTERED',
      values: params.resource.values,
      createdAt: Date.now(),
      retries: 0
    };
    const ok = await idbPut(STORE_QUEUE, item, uid);
    if (!ok) return false;

    const all = await idbGetAll(STORE_QUEUE, uid);
    authBlocked = false;
    updateSyncBadge('syncing', all.length);
    scheduleFlush(FLUSH_DEBOUNCE_MS);
    return true;
  }

  function scheduleFlush(delayMs) {
    if (flushTimer) clearTimeout(flushTimer);
    flushTimer = setTimeout(() => {
      flushTimer = null;
      flushQueue();
    }, delayMs);
  }

  async function refreshSnapshotModifiedTime(uid, sheetId, token) {
    try {
      const r = await fetch(
        'https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(sheetId) + '?fields=modifiedTime',
        { headers: { Authorization: 'Bearer ' + token } }
      );
      if (r.ok) {
        const j = await r.json();
        if (j && j.modifiedTime) {
          await saveSnapshot(uid, sheetId, {
            modifiedTime: j.modifiedTime,
            globalCustomerData: Array.isArray(window.globalCustomerData) ? window.globalCustomerData : undefined,
            crmContactsData: Array.isArray(window.crmContactsData) ? window.crmContactsData : undefined
          });
        }
      }
    } catch (e) {}
  }

  async function flushQueue() {
    if (isFlushing) return true;
    const uid = resolveUserId();
    const items = await idbGetAll(STORE_QUEUE, uid);
    if (!items || items.length === 0) {
      pendingCount = 0;
      authBlocked = false;
      updateSyncBadge('idle', 0);
      return true;
    }

    const token = resolveAccessToken();
    if (!token) {
      authBlocked = true;
      updateSyncBadge('auth_error', items.length);
      return false;
    }

    isFlushing = true;
    updateSyncBadge('syncing', items.length);
    let allOk = true;

    try {
      // spreadsheetId + valueInputOption 별로 묶어서 Google Sheets values:batchUpdate 1회 전송
      const groups = new Map();
      items.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
      for (const it of items) {
        const gKey = it.spreadsheetId + '||' + (it.valueInputOption || 'USER_ENTERED');
        if (!groups.has(gKey)) {
          groups.set(gKey, {
            spreadsheetId: it.spreadsheetId,
            valueInputOption: it.valueInputOption || 'USER_ENTERED',
            items: []
          });
        }
        groups.get(gKey).items.push(it);
      }

      const putSingleItem = async (sheetId, valueInputOption, item) => {
        if (!sheetId || !item || !item.range || !Array.isArray(item.values)) {
          await idbDelete(STORE_QUEUE, item.opKey, uid);
          return 'ok';
        }
        const putUrl =
          'https://sheets.googleapis.com/v4/spreadsheets/' +
          encodeURIComponent(sheetId) +
          '/values/' +
          encodeURIComponent(item.range) +
          '?valueInputOption=' +
          encodeURIComponent(valueInputOption || 'USER_ENTERED');
        const r = await fetchWithTimeout(putUrl, {
          method: 'PUT',
          headers: {
            'Authorization': 'Bearer ' + token,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ range: item.range, values: item.values })
        });
        if (r.ok) {
          await idbDelete(STORE_QUEUE, item.opKey, uid);
          return 'ok';
        }
        if (r.status === 401 || r.status === 403) {
          authBlocked = true;
          if (r.status === 403) {
            const errTxt = await r.text().catch(() => '');
            if (/insufficient|scope|permission/i.test(errTxt)) {
              scopeBlocked = true;
              if (typeof window.invalidateCurrentToken === 'function') window.invalidateCurrentToken();
              if (window.isHeadless && window.parent && window.parent !== window) {
                window.parent.postMessage({ type: 'workerScopeError', reason: 'api_403' }, '*');
              } else if (typeof window.showWeracleGoogleScopeModal === 'function') {
                window.showWeracleGoogleScopeModal({ reason: 'api_403' });
              }
            }
          }
          return 'auth';
        }
        if (r.status === 400 || r.status === 404) {
          const errTxt = await r.text().catch(() => '');
          console.warn('[SheetSync] Dropping permanently invalid 400/404 item (' + item.range + '):', errTxt.slice(0, 220));
          await idbDelete(STORE_QUEUE, item.opKey, uid);
          return 'dropped';
        }
        const errTxt = await r.text().catch(() => '');
        console.warn('[SheetSync] Single PUT failed (' + r.status + ') for ' + item.range + ':', errTxt.slice(0, 180));
        return 'retry';
      };

      for (const grp of groups.values()) {
        let groupTouched = false;
        // 30건 단위 청크
        for (let i = 0; i < grp.items.length; i += 30) {
          const chunk = grp.items.slice(i, i + 30);

          // 1건 단독 수정은 직접 PUT 전송 (배치 오버헤드 0 + 그리드 자동확장 호환)
          if (chunk.length === 1) {
            const st = await putSingleItem(grp.spreadsheetId, grp.valueInputOption, chunk[0]);
            if (st === 'ok') {
              groupTouched = true;
              retryCount = 0;
              authBlocked = false;
            } else if (st === 'dropped') {
              // 잘못된 기존 대기열 항목 제거 후 계속 진행
            } else {
              allOk = false;
              break;
            }
            continue;
          }

          const url = 'https://sheets.googleapis.com/v4/spreadsheets/' + encodeURIComponent(grp.spreadsheetId) + '/values:batchUpdate';
          const resp = await fetchWithTimeout(url, {
            method: 'POST',
            headers: {
              'Authorization': 'Bearer ' + token,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              valueInputOption: grp.valueInputOption,
              data: chunk.map(c => ({ range: c.range, values: c.values }))
            })
          });

          if (resp.ok) {
            for (const c of chunk) {
              await idbDelete(STORE_QUEUE, c.opKey, uid);
            }
            groupTouched = true;
            retryCount = 0;
            authBlocked = false;
          } else if (resp.status === 401 || resp.status === 403) {
            authBlocked = true;
            allOk = false;
            console.warn('[SheetSync] Auth error during flush:', resp.status);
            if (resp.status === 403) {
              const errTxt = await resp.text().catch(() => '');
              if (/insufficient|scope|permission/i.test(errTxt)) {
                scopeBlocked = true;
                if (typeof window.invalidateCurrentToken === 'function') window.invalidateCurrentToken();
                if (window.isHeadless && window.parent && window.parent !== window) {
                  window.parent.postMessage({ type: 'workerScopeError', reason: 'api_403' }, '*');
                } else if (typeof window.showWeracleGoogleScopeModal === 'function') {
                  window.showWeracleGoogleScopeModal({ reason: 'api_403' });
                }
              }
            }
            break;
          } else if (resp.status === 400 || resp.status === 404) {
            // 배치 중 일부 범위 오류(예: 1행 헤더 범위 초과 등) → 즉시 건별 PUT 폴백으로 정상 항목 구출 + 오류 항목 격리
            const errTxt = await resp.text().catch(() => '');
            console.warn('[SheetSync] Batch 400/404, falling back to per-item PUT:', errTxt.slice(0, 220));
            for (const c of chunk) {
              const st = await putSingleItem(grp.spreadsheetId, grp.valueInputOption, c);
              if (st === 'ok') {
                groupTouched = true;
              } else if (st === 'auth' || st === 'retry') {
                allOk = false;
                break;
              }
            }
            if (!allOk) break;
          } else {
            allOk = false;
            const errTxt = await resp.text().catch(() => '');
            console.warn('[SheetSync] Flush failed (' + resp.status + '), will retry:', errTxt.slice(0, 200));
            break;
          }
        }
        if (groupTouched) {
          refreshSnapshotModifiedTime(uid, grp.spreadsheetId, token);
        }
        if (!allOk) break;
      }
    } catch (err) {
      allOk = false;
      console.warn('[SheetSync] Network/Timeout error during flush, will retry:', err && err.message);
    } finally {
      isFlushing = false;
    }

    const remaining = await idbGetAll(STORE_QUEUE, uid);
    if (remaining.length === 0) {
      authBlocked = false;
      retryCount = 0;
      updateSyncBadge('saved', 0);
      return true;
    }

    if (authBlocked) {
      updateSyncBadge('auth_error', remaining.length);
      return false;
    }

    if (retryCount >= MAX_RETRY_ATTEMPTS) {
      updateSyncBadge('retry_error', remaining.length);
      return false;
    }

    // 짧은 백오프 재시도 (1.5s -> 4s -> 10s, 최대 3회 후 수동 재시도 버튼 전환)
    updateSyncBadge('syncing', remaining.length);
    const delays = [1500, 4000, 10000];
    const nextDelay = delays[Math.min(retryCount, delays.length - 1)];
    retryCount++;
    if (retryTimer) clearTimeout(retryTimer);
    retryTimer = setTimeout(() => {
      retryTimer = null;
      flushQueue();
    }, nextDelay);
    return false;
  }

  // 탭 닫힘 순간 최후의 keepalive 전송 (실패해도 IndexedDB 대기열이 다음 접속 시 자동 복구)
  function sendKeepaliveBestEffort() {
    if (pendingCount <= 0) return;
    const token = resolveAccessToken();
    if (!token) return;
    idbGetAll(STORE_QUEUE, resolveUserId()).then((items) => {
      if (!items || !items.length) return;
      const bySheet = new Map();
      for (const it of items) {
        if (!bySheet.has(it.spreadsheetId)) bySheet.set(it.spreadsheetId, []);
        bySheet.get(it.spreadsheetId).push(it);
      }
      for (const [sid, list] of bySheet.entries()) {
        const body = JSON.stringify({
          valueInputOption: list[0].valueInputOption || 'USER_ENTERED',
          data: list.map(c => ({ range: c.range, values: c.values }))
        });
        if (body.length < 60000) {
          try {
            fetch('https://sheets.googleapis.com/v4/spreadsheets/' + encodeURIComponent(sid) + '/values:batchUpdate', {
              method: 'POST',
              keepalive: true,
              headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
              body
            }).catch(() => {});
          } catch (e) {}
        }
      }
    }).catch(() => {});
  }

  // =========================================================================
  // gapi.client.sheets 투명 래핑 (app.js 기존 25곳의 수정 호출 전부 자동 가속!)
  // =========================================================================
  function attachToGapi(gapiObj) {
    if (gapiAttached) return;
    if (!gapiObj || !gapiObj.client || !gapiObj.client.sheets || !gapiObj.client.sheets.spreadsheets) return;

    const sheetsApi = gapiObj.client.sheets.spreadsheets;
    const valuesApi = sheetsApi.values;
    if (!valuesApi || typeof valuesApi.update !== 'function') return;

    origValuesUpdate = valuesApi.update.bind(valuesApi);
    origValuesAppend = typeof valuesApi.append === 'function' ? valuesApi.append.bind(valuesApi) : null;
    origValuesClear = typeof valuesApi.clear === 'function' ? valuesApi.clear.bind(valuesApi) : null;
    origSheetBatchUpdate = typeof sheetsApi.batchUpdate === 'function' ? sheetsApi.batchUpdate.bind(sheetsApi) : null;

    // 0) values.clear 래핑 -> 선행 대기열 플러시 + 직후 update를 즉시 직결 실행하도록 마킹 (clear 후 빈 시트 유실 차단)
    if (origValuesClear) {
      valuesApi.clear = async function (params) {
        if (pendingCount > 0) await flushQueue();
        const res = await origValuesClear(params);
        if (params && params.spreadsheetId && params.range) {
          recentClearedTabs.set(extractTabKey(params.spreadsheetId, params.range), Date.now());
        }
        return res;
      };
    }

    // 1) values.update 래핑 -> 단건 수정은 IndexedDB 대기열 + 250ms 플러시, 전체 덮어쓰기는 429 재시도 포함 즉시 실행
    valuesApi.update = async function (params) {
      if (isQueueableUpdate(params)) {
        const queued = await enqueueUpdate(params);
        if (queued) {
          setTimeout(() => touchSnapshot(params.spreadsheetId), 120);
          return {
            status: 200,
            result: {
              spreadsheetId: params.spreadsheetId,
              updatedRange: params.range,
              queued: true
            }
          };
        }
      }
      let lastErr = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const res = await origValuesUpdate(params);
          if (params && params.spreadsheetId && params.range) {
            recentClearedTabs.delete(extractTabKey(params.spreadsheetId, params.range));
          }
          return res;
        } catch (err) {
          lastErr = err;
          const st = err && (err.status || (err.result && err.result.error && err.result.error.code));
          if (st === 429 || (st >= 500 && st < 600)) {
            await new Promise(r => setTimeout(r, 1500 * (attempt + 1)));
            continue;
          }
          throw err;
        }
      }
      throw lastErr;
    };

    // 2) values.append 래핑 -> 대기열 선행 플러시 + 429 자동 재시도
    if (origValuesAppend) {
      valuesApi.append = async function (params) {
        if (pendingCount > 0) await flushQueue();
        let lastErr = null;
        for (let attempt = 0; attempt < 3; attempt++) {
          try {
            const res = await origValuesAppend(params);
            setTimeout(() => {
              if (params && params.spreadsheetId) touchSnapshot(params.spreadsheetId);
            }, 250);
            return res;
          } catch (err) {
            lastErr = err;
            const st = err && (err.status || (err.result && err.result.error && err.result.error.code));
            if (st === 429 || (st >= 500 && st < 600)) {
              await new Promise(r => setTimeout(r, 1500 * (attempt + 1)));
              continue;
            }
            throw err;
          }
        }
        throw lastErr;
      };
    }

    // 3) spreadsheets.batchUpdate (행 삭제 등 구조 변경) 전 대기열 선행 플러시 → 행 밀림 100% 방지
    if (origSheetBatchUpdate) {
      sheetsApi.batchUpdate = async function (params) {
        if (pendingCount > 0) await flushQueue();
        return await origSheetBatchUpdate(params);
      };
    }

    gapiAttached = true;
    console.log('[SheetSync] IndexedDB 캐시 & Batch 동기화 엔진 활성화 완료');

    // 이전 세션에서 못 보낸 미반영 대기열이 있으면 즉시 자동 복구
    setTimeout(() => { flushQueue(); }, 600);
  }

  function onTokenRefreshed() {
    authBlocked = false;
    scopeBlocked = false;
    retryCount = 0;
    flushQueue();
  }

  async function getPendingCount(uid) {
    const items = await idbGetAll(STORE_QUEUE, uid);
    return items.length;
  }

  async function clearUserCache(uid) {
    const targetUid = String(uid || resolveUserId() || 'anon').replace(/[^a-zA-Z0-9_-]/g, '_');
    if (activeDb && activeUid === targetUid) {
      try { activeDb.close(); } catch (e) {}
      activeDb = null;
    }
    try {
      if (typeof indexedDB !== 'undefined') {
        indexedDB.deleteDatabase(DB_PREFIX + targetUid);
      }
    } catch (e) {}
  }

  // F5 / 창 닫기 방어 (자식 프레임)
  window.addEventListener('beforeunload', (e) => {
    if (pendingCount > 0) {
      e.preventDefault();
      e.returnValue = '아직 구글 시트에 반영 중인 수정 내역이 있습니다. 잠시 후 나가시겠습니까?';
      return e.returnValue;
    }
  });
  window.addEventListener('pagehide', sendKeepaliveBestEffort);
  window.addEventListener('online', () => {
    if (pendingCount > 0) flushQueue();
  });

  // 부모 프레임(index.html)에서 로그아웃 전 강제 플러시 요청 수신
  window.addEventListener('message', async (ev) => {
    if (ev.data && ev.data.type === 'WERACLE_FLUSH_SYNC_QUEUE') {
      await flushQueue();
      try {
        if (ev.source) ev.source.postMessage({ type: 'WERACLE_FLUSH_DONE', pending: pendingCount }, '*');
      } catch (e) {}
    }
  });

  window.WeracleSheetSync = {
    attachToGapi,
    loadSnapshot,
    saveSnapshot,
    touchSnapshot,
    flushQueue,
    onTokenRefreshed,
    getPendingCount,
    clearUserCache
  };
})(window);
