/**
 * 위라클랩(WERACLE LAB) AI 언더라이팅 상용 심사 엔진 (v4.0 Enhanced)
 * - 좌측 고정 컴팩트 심사 현황 사이드바 + 우측 프라이버시 초기 화면 / 리포트 2단 워크스페이스
 * - 설계사 사전입력 고객 동의링크 + 고령 고객용 직접 조회(대기 0초 백그라운드)
 * - 유병자(간편심사) 26개 보험사 예외인수 질환 자동 교차 매칭 (Supabase 연동 · 장애 시 안전 폴백)
 * - 정확도 패치: 월말 날짜 계산, 다중병원 상병 매칭, 퇴원일 기준 경과기간, 당뇨약 11대질병 보완, 고지문 완치 문구 안전화
 */

function notifyUser(message, alertType = 'info') {
    try {
        if (window.parent && window.parent !== window) {
            window.parent.postMessage({ type: 'SHOW_ALERT', message: String(message), alertType }, '*');
            return;
        }
    } catch (e) {}
    alert(message);
}

// iframe 환경에서도 안전하게 동작하는 클립보드 복사 유틸
function copyTextSafe(text) {
    const str = String(text || '');
    if (!str) return Promise.reject(new Error('복사할 내용이 없습니다.'));
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        return navigator.clipboard.writeText(str).catch(() => fallbackExecCopy(str));
    }
    return fallbackExecCopy(str);
}

function fallbackExecCopy(str) {
    return new Promise((resolve, reject) => {
        try {
            const ta = document.createElement('textarea');
            ta.value = str;
            ta.setAttribute('readonly', '');
            ta.style.cssText = 'position:fixed; top:-9999px; left:-9999px; opacity:0;';
            document.body.appendChild(ta);
            ta.select();
            const ok = document.execCommand('copy');
            document.body.removeChild(ta);
            if (ok) resolve();
            else reject(new Error('클립보드 복사를 지원하지 않는 환경입니다.'));
        } catch (e) {
            reject(e);
        }
    });
}

// ========================================================
// 0. 로그인 설계사 세션 동기화 & 상태 관리
// ========================================================
window._uwPlanner = {
    id: '',
    name: '담당 설계사',
    company: '위라클랩',
    phone: ''
};
window._uwQueueList = [];
window._uwQueueFilter = 'all';
window._activeRequestId = null;
window._uwPollTimer = null;
window._openReportSeq = 0;
window._excLookupSeq = 0;
window._currentExcState = {
    available: false,
    sourceDate: '',
    results: {},
    insurerSummary: [],
    queriedItems: []
};
window._medFilterMode = 'all';
window._drugFilterMode = 'all';

function resolvePlannerSessionFromStorage() {
    try {
        if (window.parent && window.parent !== window && window.parent.currentUser) {
            const u = window.parent.currentUser;
            const p = window.parent.currentProfile || {};
            window._uwPlanner = {
                id: u.id || u.email || 'planner',
                name: p.name || p.full_name || p.nickname || (u.email ? u.email.split('@')[0] : '담당 설계사'),
                company: p.company || '',
                phone: p.phone || ''
            };
            return true;
        }

        let foundUser = null;
        for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && k.startsWith('sb-') && k.endsWith('-auth-token')) {
                const raw = JSON.parse(localStorage.getItem(k) || '{}');
                foundUser = raw.user || (raw.currentSession && raw.currentSession.user) || null;
                if (foundUser) break;
            }
        }
        const cachedProf = JSON.parse(localStorage.getItem('cached_profile') || '{}');
        if (foundUser || cachedProf.id) {
            const uid = (foundUser && foundUser.id) || cachedProf.id || cachedProf.email || '';
            const uEmail = (foundUser && foundUser.email) || cachedProf.email || '';
            window._uwPlanner = {
                id: uid,
                name: cachedProf.name || cachedProf.full_name || cachedProf.nickname || (uEmail ? uEmail.split('@')[0] : '담당 설계사'),
                company: cachedProf.company || '',
                phone: cachedProf.phone || ''
            };
            return Boolean(uid);
        }

        let guestId = localStorage.getItem('weracle_uw_guest_id');
        if (!guestId) {
            guestId = 'planner_' + Math.random().toString(36).substring(2, 10);
            localStorage.setItem('weracle_uw_guest_id', guestId);
        }
        window._uwPlanner.id = guestId;
        return false;
    } catch (e) {
        if (!window._uwPlanner.id) window._uwPlanner.id = 'planner_default';
        return false;
    }
}

// 부모 대시보드의 SB_SESSION_SYNC 메시지 수신
window.addEventListener('message', (event) => {
    if (!event.data) return;
    if (event.data.type === 'SB_SESSION_SYNC' && event.data.user) {
        const u = event.data.user;
        const p = event.data.profile || {};
        const prevId = window._uwPlanner.id;
        window._uwPlanner = {
            id: u.id || u.email || 'planner',
            name: p.name || p.full_name || p.nickname || (u.email ? u.email.split('@')[0] : '담당 설계사'),
            company: p.company || '',
            phone: p.phone || ''
        };
        if (prevId !== window._uwPlanner.id) {
            loadUwRequestList(false);
        }
    }
});

// ========================================================
// 1. 좌측 심사 현황 사이드바 & 고객 인증링크 발송 시스템
// ========================================================
function toggleUwQueuePanel() {
    const ws = document.getElementById('uwWorkspace');
    if (ws) {
        ws.classList.toggle('sidebar-collapsed');
        return;
    }
    const panel = document.getElementById('uwQueuePanel');
    if (panel) panel.style.display = panel.style.display === 'none' ? 'flex' : 'none';
}

function setQueueStatusFilter(filterKey, btn) {
    window._uwQueueFilter = filterKey || 'all';
    document.querySelectorAll('.uw-qfilter-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    else {
        const target = document.querySelector(`.uw-qfilter-btn[data-qfilter="${window._uwQueueFilter}"]`);
        if (target) target.classList.add('active');
    }
    renderUwQueueList();
}

function showUwReportView() {
    const landing = document.getElementById('uwLandingView');
    const report = document.getElementById('uwReportContent');
    if (landing) landing.style.display = 'none';
    if (report) report.style.display = 'block';
}

function closeActiveUwReport() {
    window._activeRequestId = null;
    const landing = document.getElementById('uwLandingView');
    const report = document.getElementById('uwReportContent');
    if (landing) landing.style.display = 'block';
    if (report) report.style.display = 'none';
    document.title = 'AI 언더라이팅 심사 분석 리포트 - 위라클랩';
    renderUwQueueList();
}

function calcRemainingDaysInfo(expiresAtIso) {
    if (!expiresAtIso) return { label: 'D-7', days: 7, urgent: false };
    const diffMs = new Date(expiresAtIso).getTime() - Date.now();
    if (diffMs <= 0) return { label: '만료', days: 0, urgent: true };
    const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    return { label: `D-${days}`, days, urgent: days <= 1 };
}

function calcRemainingDaysLabel(expiresAtIso) {
    return calcRemainingDaysInfo(expiresAtIso).label;
}

function formatShortDateTime(isoStr) {
    if (!isoStr) return '-';
    const d = new Date(isoStr);
    if (isNaN(d)) return '-';
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mi = String(d.getMinutes()).padStart(2, '0');
    return `${mm}.${dd} ${hh}:${mi}`;
}

function escapeSafeHtml(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, m => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
}

function buildCustomerAuthLinkUrl(token) {
    const base = window.location.origin + window.location.pathname.replace(/\/[^/]*$/, '/auth.html');
    return `${base}?t=${encodeURIComponent(token)}`;
}

async function loadUwRequestList(isManual = false) {
    if (!window._uwPlanner.id) resolvePlannerSessionFromStorage();

    try {
        const res = await callUnderwritingApi({
            action: 'uw_list_requests',
            plannerId: window._uwPlanner.id
        });
        const list = Array.isArray(res.list) ? res.list : [];
        window._uwQueueList = list;
        renderUwQueueList();

        const hasActivePending = list.some(item => item.status === 'pending_auth' || item.status === 'analyzing');
        const syncTxt = document.getElementById('uwQueueAutoSyncText');
        const syncDot = document.getElementById('uwSyncDot');
        if (hasActivePending) {
            if (syncTxt) syncTxt.innerText = '실시간 대기 감지 중 (8초 갱신)';
            if (syncDot) syncDot.classList.add('polling');
            startUwPolling();
        } else {
            if (syncTxt) syncTxt.innerText = '7일 보관 후 자동 파기';
            if (syncDot) syncDot.classList.remove('polling');
            stopUwPolling();
        }

        if (isManual) notifyUser('심사 현황 리스트를 최신 상태로 갱신했습니다.', 'info');
    } catch (err) {
        console.warn('[UW Queue Load Warning]', err.message);
        const bodyEl = document.getElementById('uwQueueListBody');
        if (bodyEl && window._uwQueueList.length === 0) {
            bodyEl.innerHTML = `<div style="text-align:center; padding:22px 12px; font-size:12px; color:#64748b;">등록된 심사 내역이 없습니다.<br>상단 버튼으로 새 심사를 시작하세요.</div>`;
        }
    }
}

function startUwPolling() {
    if (window._uwPollTimer) return;
    window._uwPollTimer = setInterval(() => {
        if (!document.hidden) loadUwRequestList(false);
    }, 8000);
}

function stopUwPolling() {
    if (window._uwPollTimer) {
        clearInterval(window._uwPollTimer);
        window._uwPollTimer = null;
    }
}

function renderUwQueueList() {
    const badgeEl = document.getElementById('uwQueueCountBadge');
    const bodyEl = document.getElementById('uwQueueListBody');
    const hintEl = document.getElementById('landingQueueHint');
    const allList = window._uwQueueList || [];

    if (badgeEl) badgeEl.innerText = String(allList.length);

    const completedCnt = allList.filter(i => i.status === 'completed').length;
    if (hintEl) {
        hintEl.innerHTML = completedCnt > 0
            ? `<i class="fa-solid fa-arrow-left"></i><span>좌측 심사 현황에 완료된 <b>${completedCnt}건</b>의 리포트가 보관 중입니다. 고객 이름을 클릭하면 바로 열립니다.</span>`
            : `<i class="fa-solid fa-arrow-left"></i><span>좌측 심사 현황 리스트에서 완료된 고객을 선택하면 우측 화면에 리포트가 표시됩니다.</span>`;
    }

    if (!bodyEl) return;

    const searchQ = (document.getElementById('uwQueueSearchInput')?.value || '').trim().toLowerCase();
    const filterKey = window._uwQueueFilter || 'all';

    const filtered = allList.filter(item => {
        if (filterKey === 'completed' && item.status !== 'completed') return false;
        if (filterKey === 'pending' && item.status === 'completed') return false;
        if (searchQ && !String(item.customer_name || '').toLowerCase().includes(searchQ)) return false;
        return true;
    });

    if (filtered.length === 0) {
        bodyEl.innerHTML = allList.length === 0
            ? `<div style="text-align:center; padding:28px 12px; font-size:12px; color:#64748b; line-height:1.6;">보관 중인 심사 내역이 없습니다.<br>상단 <b>[인증링크 발송]</b> 또는 <b>[직접 조회]</b>로 시작하세요.</div>`
            : `<div style="text-align:center; padding:24px 12px; font-size:12px; color:#64748b;">조건에 맞는 심사 내역이 없습니다.</div>`;
        return;
    }

    // 프라이버시 안전 컴팩트 2줄 카드: 성명 + 상태 + 건수 + D-day (생년월일·전화번호 비노출)
    bodyEl.innerHTML = filtered.map(item => {
        const ddayInfo = calcRemainingDaysInfo(item.expires_at);
        const isSelected = window._activeRequestId === item.id;
        const safeId = escapeSafeHtml(item.id);
        const safeToken = escapeSafeHtml(item.token || '');
        const safeName = escapeSafeHtml(item.customer_name || '고객');
        const metaInfo = item.summary_meta || {};

        let dotCls = 'dot-pending';
        let subLine = '';
        let miniBtns = '';
        let clickableCls = '';
        let errLineHtml = '';

        if (item.status === 'completed') {
            dotCls = 'dot-completed';
            clickableCls = 'is-clickable';
            const cntTxt = metaInfo.visitCount !== undefined
                ? `진료 ${metaInfo.visitCount} · 약 ${metaInfo.drugCount || 0}`
                : '심사완료';
            subLine = `<span style="color:#047857; font-weight:800;">완료</span> · ${cntTxt}`;
        } else if (item.status === 'analyzing') {
            dotCls = 'dot-analyzing';
            subLine = `<span style="color:#1d4ed8; font-weight:800;">인증·분석중...</span> · ${formatShortDateTime(item.created_at)}`;
            miniBtns = `
                <button type="button" class="uw-icon-btn" data-qact="copy" data-token="${safeToken}" data-name="${safeName}" title="인증 링크 복사">
                    <i class="fa-solid fa-link"></i>
                </button>
            `;
        } else if (item.status === 'failed') {
            dotCls = 'dot-failed';
            subLine = `<span style="color:#dc2626; font-weight:800;">재인증 필요</span> · ${formatShortDateTime(item.created_at)}`;
            miniBtns = `
                <button type="button" class="uw-icon-btn send" data-qact="resend" data-id="${safeId}" data-name="${safeName}" title="알림톡·문자 재발송">
                    <i class="fa-solid fa-paper-plane"></i>
                </button>
                <button type="button" class="uw-icon-btn" data-qact="copy" data-token="${safeToken}" data-name="${safeName}" title="재발송 링크 복사">
                    <i class="fa-regular fa-copy"></i>
                </button>
            `;
            if (item.error_msg) {
                const rawErr = String(item.error_msg);
                const shortErr = /LOGIN-004|AnyID|Any-ID|최초 등록/i.test(rawErr)
                    ? '심평원 웹(hira.or.kr) Any-ID 로그인·내 진료정보 열람 1회 필요'
                    : rawErr.substring(0, 48);
                errLineHtml = `<div class="uw-req-errline" title="${escapeSafeHtml(rawErr)}">${escapeSafeHtml(shortErr)}</div>`;
            }
        } else {
            dotCls = 'dot-pending';
            subLine = `<span style="color:#b45309; font-weight:800;">인증대기</span> · ${formatShortDateTime(item.created_at)}`;
            miniBtns = `
                <button type="button" class="uw-icon-btn send" data-qact="resend" data-id="${safeId}" data-name="${safeName}" title="알림톡·문자 재발송">
                    <i class="fa-solid fa-paper-plane"></i>
                </button>
                <button type="button" class="uw-icon-btn" data-qact="copy" data-token="${safeToken}" data-name="${safeName}" title="인증 링크 복사">
                    <i class="fa-regular fa-copy"></i>
                </button>
            `;
        }

        return `
            <div class="uw-req-card ${clickableCls} ${isSelected ? 'active-selected' : ''}" data-card-id="${safeId}" data-card-status="${escapeSafeHtml(item.status)}">
                <div class="uw-req-top">
                    <div class="uw-req-name-wrap">
                        <span class="uw-status-dot ${dotCls}"></span>
                        <span class="uw-req-name">${safeName} 님</span>
                    </div>
                    <span class="uw-dday-pill ${ddayInfo.urgent ? 'urgent' : ''}" title="수집일로부터 7일 보관 후 자동 영구 파기">${ddayInfo.label}</span>
                </div>
                <div class="uw-req-bottom">
                    <span class="uw-req-subinfo">${subLine}</span>
                    <div class="uw-req-mini-actions">
                        ${miniBtns}
                        <button type="button" class="uw-icon-btn danger" data-qact="delete" data-id="${safeId}" data-name="${safeName}" title="즉시 영구 파기">
                            <i class="fa-regular fa-trash-can"></i>
                        </button>
                    </div>
                </div>
                ${errLineHtml}
            </div>
        `;
    }).join('');
}

// 좌측 현황 리스트 이벤트 위임 (인라인 onclick 따옴표 깨짐/XSS 원천 차단)
function bindUwQueueEvents() {
    const bodyEl = document.getElementById('uwQueueListBody');
    if (!bodyEl || bodyEl.dataset.bound === '1') return;
    bodyEl.dataset.bound = '1';
    bodyEl.addEventListener('click', (ev) => {
        const actBtn = ev.target.closest('button[data-qact]');
        if (actBtn) {
            ev.stopPropagation();
            const act = actBtn.getAttribute('data-qact');
            const id = actBtn.getAttribute('data-id') || '';
            const token = actBtn.getAttribute('data-token') || '';
            const name = actBtn.getAttribute('data-name') || '고객';
            if (act === 'delete') deleteUwRequestItem(id, name);
            else if (act === 'copy') copyExistingAuthLink(token, name);
            else if (act === 'resend') resendUwInvite(id, name);
            return;
        }
        const card = ev.target.closest('.uw-req-card[data-card-id]');
        if (card && card.getAttribute('data-card-status') === 'completed') {
            openSavedUwReport(card.getAttribute('data-card-id'));
        }
    });
}

// 완료된 건 클릭 시 재인증 없이 즉시 리포트 열람 (연타 Race Condition 방지 포함)
async function openSavedUwReport(requestId) {
    const seq = ++window._openReportSeq;
    try {
        const res = await callUnderwritingApi({
            action: 'uw_get_detail',
            requestId
        });
        if (seq !== window._openReportSeq) return; // 더 최근 클릭이 있으면 이전 응답 무시

        const item = res.item;
        if (!item || !item.nhis_data) {
            notifyUser('아직 병력 데이터가 수집되지 않았거나 만료된 건입니다.', 'warning');
            return;
        }

        window._activeRequestId = item.id;
        renderUwQueueList();

        if (item.nhis_data._collectionMeta && item.nhis_data._collectionMeta.partialDrugWarning) {
            notifyUser('주의: 조회 당시 공단 투약 서버 지연으로 처방약 목록이 0건으로 수신된 기록이 있습니다. 투약 이력이 있는 고객이라면 재조회를 권장합니다.', 'warning');
        }

        renderUnderwritingData(item.nhis_data, item.customer_name, {
            requestId: item.id,
            cachedAiResult: item.ai_result || null,
            expiresAt: item.expires_at
        });

        const metaEl = document.getElementById('uCustMeta');
        if (metaEl && item.expires_at) {
            const dInfo = calcRemainingDaysInfo(item.expires_at);
            metaEl.innerText = `7일 안전 보관 리포트 (${dInfo.label} 후 자동 파기)`;
        }
        switchMainTab('tabSummary');
    } catch (err) {
        if (seq !== window._openReportSeq) return;
        notifyUser('리포트 불러오기 실패: ' + err.message, 'error');
    }
}

async function deleteUwRequestItem(requestId, custName) {
    if (!confirm(`${custName} 님의 심사 요청 및 보관된 병력 데이터를 즉시 영구 파기하시겠습니까?`)) return;
    try {
        await callUnderwritingApi({
            action: 'uw_delete_request',
            requestId
        });
        window._uwQueueList = (window._uwQueueList || []).filter(r => r.id !== requestId);
        if (window._activeRequestId === requestId) {
            closeActiveUwReport();
        } else {
            renderUwQueueList();
        }
        notifyUser(`${custName} 님의 데이터가 영구 파기되었습니다.`, 'success');
    } catch (err) {
        notifyUser('삭제 중 오류 발생: ' + err.message, 'error');
    }
}

// 고객 전송용 링크 모달 제어 (사전입력 필드 초기화 포함)
function openLinkSendModal() {
    const elName = document.getElementById('linkCustName');
    const elPhone = document.getElementById('linkCustPhone');
    const elBirth6 = document.getElementById('linkCustBirth6');
    const elOrg = document.getElementById('linkCustOrg');
    if (elName) elName.value = '';
    if (elPhone) elPhone.value = '';
    if (elBirth6) elBirth6.value = '';
    if (elOrg) elOrg.value = 'kakao';

    document.getElementById('linkCreateInputWrap').style.display = 'block';
    document.getElementById('linkResultWrap').style.display = 'none';
    const btnSend = document.getElementById('btnSendAuthNow');
    const btnOnly = document.getElementById('btnCreateLinkOnly');
    const btnCopy = document.getElementById('btnCopyKakaoLinkMsg');
    if (btnSend) btnSend.style.display = 'inline-flex';
    if (btnOnly) btnOnly.style.display = 'inline-flex';
    if (btnCopy) btnCopy.style.display = 'none';
    const modal = document.getElementById('uLinkSendModal');
    if (modal) {
        modal.style.display = 'flex';
        modal.scrollTop = 0;
        if (window.innerWidth <= 640) window.scrollTo(0, 0);
    }
}

function closeLinkSendModal() {
    const modal = document.getElementById('uLinkSendModal');
    if (modal) modal.style.display = 'none';
}

function buildKakaoInviteMessage(custName, authUrl) {
    const planner = window._uwPlanner || {};
    const pName = planner.name || '담당 설계사';
    const pTitle = [planner.company, pName.endsWith('설계사') ? pName : `${pName} 설계사`].filter(Boolean).join(' ');
    const pPhone = planner.phone || '031-875-5188';
    return [
        `[위라클] 보험 가입 사전심사 간편인증 안내`,
        `안녕하세요 ${custName}님,`,
        `요청하신 보험 가입 가능 여부 및 알릴의무 사전점검을 위해 본인인증 링크를 안내해 드립니다.`,
        ``,
        `■ 요청 담당자: ${pTitle}`,
        `■ 본인인증 링크:`,
        `${authUrl}`,
        ``,
        `위 보안 링크에 접속하여 간편인증을 완료해 주시면 담당자에게 분석 리포트가 안전하게 전달됩니다.`,
        `(입력하시는 본인확인 정보는 조회 직후 즉시 폐기되며, 분석 데이터는 7일 후 자동 파기됩니다.)`,
        ``,
        `※ 문의: ${pTitle} (${pPhone})`
    ].join('\n');
}

if (window.WeracleQuota) { window.addEventListener('DOMContentLoaded', () => window.WeracleQuota.initBadge('underwriting')); }
async function createCustomerAuthLink(sendNow = true) {
    if (window.WeracleQuota) {
        const ok = await window.WeracleQuota.consume('underwriting');
        if (!ok) return;
    }
    const custName = document.getElementById('linkCustName')?.value?.trim();
    const custPhone = document.getElementById('linkCustPhone')?.value?.trim().replace(/[^0-9]/g, '');
    const custBirth6 = (document.getElementById('linkCustBirth6')?.value || '').trim().replace(/[^0-9]/g, '');
    const preferredOrg = document.getElementById('linkCustOrg')?.value || 'kakao';

    if (!custName) {
        notifyUser('고객 성명을 입력해 주세요.', 'warning');
        return;
    }
    if (sendNow && custPhone.length < 10) {
        notifyUser('고객 휴대폰 번호를 숫자 10~11자리로 정확히 입력해 주세요.', 'warning');
        return;
    }
    if (custBirth6 && custBirth6.length !== 6) {
        notifyUser('생년월일을 입력하실 경우 앞 6자리(예: 851105)로 입력해 주세요.', 'warning');
        return;
    }

    if (!window._uwPlanner.id) resolvePlannerSessionFromStorage();

    const btnSend = document.getElementById('btnSendAuthNow');
    const btnOnly = document.getElementById('btnCreateLinkOnly');
    if (btnSend) { btnSend.disabled = true; btnSend.innerText = sendNow ? '발송 처리 중...' : '생성 중...'; }
    if (btnOnly) btnOnly.disabled = true;

    const authBaseUrl = window.location.origin + window.location.pathname.replace(/\/[^/]*$/, '/auth.html');

    try {
        const res = await callUnderwritingApi({
            action: 'uw_create_request',
            requestType: 'link',
            sendNow,
            authBaseUrl,
            plannerId: window._uwPlanner.id,
            plannerName: window._uwPlanner.name,
            plannerCompany: window._uwPlanner.company,
            plannerPhone: window._uwPlanner.phone,
            customerName: custName,
            customerPhone: custPhone,
            customerBirth6: custBirth6,
            preferredOrg
        });

        const row = res.request;
        const sendRes = res.sendResult;
        const authUrl = buildCustomerAuthLinkUrl(row.token);
        const finalMsg = (sendRes && sendRes.content) ? sendRes.content : buildKakaoInviteMessage(custName, authUrl);

        document.getElementById('generatedAuthUrl').value = authUrl;
        document.getElementById('generatedKakaoMsg').value = finalMsg;
        document.getElementById('linkCreateInputWrap').style.display = 'none';
        document.getElementById('linkResultWrap').style.display = 'block';
        if (btnSend) btnSend.style.display = 'none';
        if (btnOnly) btnOnly.style.display = 'none';
        document.getElementById('btnCopyKakaoLinkMsg').style.display = 'inline-flex';

        const bannerEl = document.getElementById('linkSendStatusBanner');
        if (sendNow) {
            if (sendRes && sendRes.success) {
                const chLabel = sendRes.channel === 'ALIMTALK' ? '카카오 알림톡' : '문자(LMS)';
                if (bannerEl) {
                    bannerEl.style.background = '#ecfdf5';
                    bannerEl.style.borderColor = '#a7f3d0';
                    bannerEl.style.color = '#059669';
                    bannerEl.innerText = `✓ ${custName} 님 휴대폰으로 ${chLabel} 실발송이 완료되었습니다!`;
                }
                notifyUser(`${custName} 님께 인증링크 ${chLabel} 발송이 완료되었습니다!`, 'success');
            } else {
                const errReason = (sendRes && sendRes.error) || '발신번호 설정 확인 필요';
                if (bannerEl) {
                    bannerEl.style.background = '#fffbeb';
                    bannerEl.style.borderColor = '#fde68a';
                    bannerEl.style.color = '#b45309';
                    bannerEl.innerText = `⚠️ 링크는 생성되었으나 자동 발송이 지연되었습니다 (${errReason}). 아래 [안내문 복사]를 이용해 주세요.`;
                }
            }
        } else {
            if (bannerEl) {
                bannerEl.style.background = '#eff6ff';
                bannerEl.style.borderColor = '#bfdbfe';
                bannerEl.style.color = '#113f67';
                bannerEl.innerText = '✓ 전용 보안 링크가 생성되었습니다. 우측 하단 [안내문 복사]를 눌러 전달하세요.';
            }
            copyTextSafe(finalMsg).catch(() => {});
            notifyUser('전용 인증 링크와 안내문이 클립보드에 자동 복사되었습니다!', 'success');
        }

        await loadUwRequestList(false);
    } catch (err) {
        notifyUser('처리 실패: ' + err.message, 'error');
    } finally {
        if (btnSend) {
            btnSend.disabled = false;
            btnSend.innerHTML = '<i class="fa-solid fa-paper-plane"></i> 고객에게 즉시 발송';
        }
        if (btnOnly) btnOnly.disabled = false;
    }
}

function copyGeneratedLinkMessage() {
    const msg = document.getElementById('generatedKakaoMsg')?.value || '';
    if (!msg) return;
    copyTextSafe(msg).then(() => {
        notifyUser('안내문과 전용 인증 링크가 복사되었습니다!', 'success');
        closeLinkSendModal();
    }).catch(err => notifyUser('복사 실패: ' + err.message, 'error'));
}

function copyExistingAuthLink(token, custName) {
    const authUrl = buildCustomerAuthLinkUrl(token);
    const msg = buildKakaoInviteMessage(custName, authUrl);
    copyTextSafe(msg).then(() => {
        notifyUser(`${custName} 님 전용 안내문과 인증 링크가 복사되었습니다!`, 'success');
    }).catch(err => notifyUser('복사 실패: ' + err.message, 'error'));
}

async function resendUwInvite(requestId, custName) {
    const authBaseUrl = window.location.origin + window.location.pathname.replace(/\/[^/]*$/, '/auth.html');
    try {
        const res = await callUnderwritingApi({
            action: 'uw_resend_invite',
            requestId,
            authBaseUrl,
            plannerName: window._uwPlanner.name,
            plannerCompany: window._uwPlanner.company,
            plannerPhone: window._uwPlanner.phone
        });
        const chLabel = res.sendResult?.channel === 'ALIMTALK' ? '카카오 알림톡' : '문자(LMS)';
        notifyUser(`${custName} 님께 ${chLabel} 재발송이 완료되었습니다!`, 'success');
    } catch (err) {
        const inputPhone = prompt(`${custName} 님의 수신 휴대폰 번호를 입력해 주세요 (- 없이 숫자만):`);
        if (!inputPhone) return;
        const clean = inputPhone.replace(/[^0-9]/g, '');
        if (clean.length < 10) {
            notifyUser('올바른 휴대폰 번호를 입력해 주세요.', 'warning');
            return;
        }
        try {
            const retryRes = await callUnderwritingApi({
                action: 'uw_resend_invite',
                requestId,
                customerPhone: clean,
                authBaseUrl,
                plannerName: window._uwPlanner.name,
                plannerCompany: window._uwPlanner.company,
                plannerPhone: window._uwPlanner.phone
            });
            const chLabel = retryRes.sendResult?.channel === 'ALIMTALK' ? '카카오 알림톡' : '문자(LMS)';
            notifyUser(`${custName} 님께 ${chLabel} 발송이 완료되었습니다!`, 'success');
        } catch (retryErr) {
            notifyUser('발송 실패: ' + retryErr.message, 'error');
        }
    }
}

// ========================================================
// 2. 메인 6대 탭 전환 및 날짜·문자열·약물 헬퍼
// ========================================================
function switchMainTab(paneId) {
    document.querySelectorAll('.tab-pane').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.sgez-tab-btn').forEach(b => b.classList.remove('active'));

    const target = document.getElementById(paneId);
    if (target) target.classList.add('active');

    const tabMap = {
        'tabSummary': 0,
        'tabStandard': 1,
        'tabSimple': 2,
        'tabDental': 3,
        'tabAllMedical': 4,
        'tabAllDrugs': 5
    };
    const tabBtns = document.querySelectorAll('.sgez-tab-btn');
    const idx = tabMap[paneId];
    if (idx !== undefined && tabBtns[idx]) tabBtns[idx].classList.add('active');

    if (paneId === 'tabStandard') filterStandard('all');
    if (paneId === 'tabSimple') filterSimple('all');
    if (paneId === 'tabDental') filterDental('all');
    if (paneId === 'tabAllMedical') filterAllMedical('all');
    if (paneId === 'tabAllDrugs') filterDrugs('all');

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// 월말 오버플로우(예: 5월 31일 - 3개월 -> 3월 3일 밀림) 방지 안전 날짜 감산
function subtractMonthsSafe(baseDate, months) {
    const y = baseDate.getFullYear();
    const m = baseDate.getMonth() - months;
    const d = baseDate.getDate();
    const targetFirst = new Date(y, m, 1);
    const lastDay = new Date(targetFirst.getFullYear(), targetFirst.getMonth() + 1, 0).getDate();
    return new Date(targetFirst.getFullYear(), targetFirst.getMonth(), Math.min(d, lastDay));
}

function subtractYearsSafe(baseDate, years) {
    return subtractMonthsSafe(baseDate, years * 12);
}

function addDaysToDate(dt, days) {
    const res = new Date(dt.getTime());
    res.setDate(res.getDate() + days);
    return res;
}

function parseUwDate(dateStr) {
    const digits = String(dateStr || '').replace(/[^0-9]/g, '');
    if (digits.length < 8) return null;
    const y = Number(digits.substring(0, 4));
    const m = Number(digits.substring(4, 6));
    const d = Number(digits.substring(6, 8));
    if (!y || m < 1 || m > 12 || d < 1 || d > 31) return null;
    return new Date(y, m - 1, d);
}

function formatLocalDate(dt) {
    if (!(dt instanceof Date) || isNaN(dt)) return '-';
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function shortYm(dateStr) {
    const d = String(dateStr || '').replace(/[^0-9]/g, '');
    if (d.length < 6) return dateStr || '-';
    return `${d.substring(2, 4)}.${d.substring(4, 6)}`;
}

function formatPeriodDisplay(startStr, endStr, singleLabel = '') {
    if (!endStr || startStr === endStr) {
        return singleLabel ? `${startStr} (${singleLabel})` : startStr;
    }
    return `${startStr} ~ ${endStr}`;
}

function normalizeDateDisplay(dateStr) {
    const dt = parseUwDate(dateStr);
    return dt ? formatLocalDate(dt) : String(dateStr || '-');
}

function normalizeKcdCode(rawCode) {
    const raw = String(rawCode || '').trim().toUpperCase();
    if (!raw || raw === '$' || raw === '-' || raw === 'NULL') return '-';
    let stripped = raw;
    if (/^[AB][A-Z][0-9]{2}/.test(stripped)) stripped = stripped.substring(1);
    if (/^[A-Z][0-9]{3,}$/.test(stripped)) {
        return stripped.substring(0, 3) + '.' + stripped.substring(3);
    }
    return stripped;
}

function conciseDxName(rawName) {
    let nm = String(rawName || '').trim();
    if (!nm || nm === '해당없음' || nm === '$') return '상병미기재';
    nm = nm.replace(/^\((양방|한방)\)\s*/, '').trim();
    if (/인플루엔자/.test(nm)) return '독감(인플루엔자)';
    if (/급성 비인두염/.test(nm)) return '급성 비인두염(감기)';
    if (/식도염을 동반한 위-식도역류병/.test(nm)) return '역류성 식도염';
    if (/식도염을 동반하지 않은 위-식도역류병/.test(nm)) return '위-식도역류병';
    if (/치료용으로 사용시 유해작용.*코로나19 백신/.test(nm)) return '코로나19 백신 이상반응';
    if (/순환계통 및 호흡계통의 기타 명시된 증상/.test(nm)) return '순환·호흡계 이상증상';
    if (/출혈 또는 천공이 없는 급성 상세불명 부위의 소화성 궤양/.test(nm)) return '급성 소화성 궤양';
    nm = nm
        .replace(/상세불명 부분의\s*/g, '')
        .replace(/기타 및 상세불명의\s*/g, '')
        .replace(/상세불명의\s*/g, '')
        .trim();
    return nm;
}

function conciseMedName(rawMed) {
    let m = String(rawMed || '-').trim();
    m = m.split('_')[0];
    m = m.replace(/\(수출명:[^)]*\)/g, '').replace(/\(군납용[^)]*\)/g, '');
    const mainPart = m.split('(')[0].trim();
    return mainPart || m.trim();
}

function conciseSurgName(rawSurg) {
    return String(rawSurg || '')
        .replace(/\[[^\]]*\]/g, '')
        .replace(/-복잡한것|-간단한것|\(기타\)/g, '')
        .trim();
}

function cleanHospitalDisplay(name) {
    return String(name || '-').replace(/\uFFFD+/g, '').replace(/\s+/g, ' ').trim();
}

function hospitalMatchKey(name) {
    return String(name || '').replace(/[^가-힣a-zA-Z0-9]/g, '');
}

function isSameHospital(a, b) {
    const ka = hospitalMatchKey(a);
    const kb = hospitalMatchKey(b);
    if (!ka || !kb) return false;
    if (ka === kb) return true;
    if (ka.length >= 4 && kb.length >= 4) {
        if (ka.slice(0, 3) === kb.slice(0, 3) && ka.slice(-4) === kb.slice(-4)) return true;
    }
    return false;
}

function pickCleanerHospitalName(a, b) {
    const hasBrokenA = /\uFFFD/.test(String(a || ''));
    const hasBrokenB = /\uFFFD/.test(String(b || ''));
    if (hasBrokenA && !hasBrokenB) return cleanHospitalDisplay(b);
    if (!hasBrokenA && hasBrokenB) return cleanHospitalDisplay(a);
    return String(a || '').length >= String(b || '').length ? cleanHospitalDisplay(a) : cleanHospitalDisplay(b);
}

function isPharmacyRecord(item) {
    const center = String(item.medicalCenter || '').trim();
    const filled = String(item.prescriptionFilled || '').trim();
    if (filled === '처방조제') return true;
    return /약국$/.test(center) || center.includes('약국');
}

function formatOrgDaysLabel(val) {
    const s = String(val || '').trim();
    const m = s.match(/^(\d+)\((\d+)\)$/);
    if (m) {
        const visit = Number(m[1]);
        const rx = Number(m[2]);
        if (visit > 0 && rx > 0) return `입원 ${visit}일 · 외래 ${rx}회`;
        if (visit > 0) return `입원 ${visit}일`;
        return `외래 ${rx}회`;
    }
    return `${s || 1}회`;
}

// 3개월 추가고지 5대 특별약물 판별
function detectFiveMajorDrug(drug) {
    const text = [drug.medicineName, drug.componentName, drug.efficacy].filter(Boolean).join(' ').toLowerCase();
    if (/혈압강하제|항고혈압|혈압약|암로디핀|발사르탄|텔미사르탄|로사르탄|칸데사르탄|올메사르탄|피마사르탄|네비볼롤|카르베딜롤|아테놀롤|니페디핀|딜티아젬|amlodipine|valsartan|telmisartan|losartan|candesartan|olmesartan|fimasartan|nebivolol|carvedilol|atenolol|nifedipine|diltiazem/.test(text)) {
        return '혈압강하제';
    }
    if (/신경안정제|항불안|알프라졸람|디아제팜|로라제팜|클로나제팜|부스피론|에티졸람|토피소팜|alprazolam|diazepam|lorazepam|clonazepam|buspirone|etizolam|tofisopam/.test(text)) {
        return '신경안정제';
    }
    if (/수면제|수면유도|졸피뎀|트리아졸람|에스조피클론|독세핀|쿠에티아핀|멜라토닌|zolpidem|triazolam|eszopiclone|doxepin|quetiapine/.test(text)) {
        return '수면제';
    }
    if (/각성제|흥분제|메틸페니데이트|모다피닐|아모다피닐|아토목세틴|암페타민|methylphenidate|modafinil|armodafinil|atomoxetine|amphetamine/.test(text)) {
        return '각성제(흥분제)';
    }
    if (/진통제|해열진통|소염진통|nsaid|아세트아미노펜|이부프로펜|덱시부프로펜|록소프로펜|나프록센|세레콕시브|멜록시캄|아세클로페낙|트라마돌|펠루비프로펜|잘토프로펜|케토롤락|울트라셋|파라마셋|타세놀|이알펜|펜잘|부루펜|세토펜|시너젯|엔시트라|펜타닐|acetaminophen|ibuprofen|dexibuprofen|loxoprofen|naproxen|celecoxib|meloxicam|aceclofenac|tramadol|pelubiprofen|zaltoprofen|ketorolac|fentanyl/.test(text)) {
        return '진통제';
    }
    return null;
}

function detectUnderwritingSensitiveDrug(drug) {
    const text = [drug.medicineName, drug.componentName].filter(Boolean).join(' ').toLowerCase();
    if (/플루옥세틴|에스시탈로프람|설트랄린|파록세틴|벤라팍신|데스벤라팍신|둘록세틴|미르타자핀|트라조돈|부프로피온|보르티옥세틴|아고멜라틴|아미트리프틸린|이미프라민|밀나시프란|푸록틴|렉사프로|졸로프트|이팩사|프리스틱|심발타|레메론|웰부트린|브린텔릭스|fluoxetine|escitalopram|citalopram|sertraline|paroxetine|venlafaxine|desvenlafaxine|duloxetine|mirtazapine|trazodone|bupropion|vortioxetine|agomelatine|amitriptyline|imipramine|milnacipran/.test(text)) {
        return '항우울제';
    }
    if (/에티졸람|로라제팜|알프라졸람|디아제팜|클로나제팜|졸피뎀|트리아졸람|부스피론|에스조피클론|독세핀|클로티아제팜|브로마제팜|브로티졸람|데파스|아티반|자낙스|알프람|리보트릴|스틸녹스|졸피람|할시온|부스파|사일레노|서카딘|etizolam|lorazepam|alprazolam|diazepam|clonazepam|zolpidem|triazolam|buspirone|eszopiclone|doxepin|clotiazepam|bromazepam|brotizolam|flunitrazepam/.test(text)) {
        return '신경안정·수면제';
    }
    if (/메틸페니데이트|아토목세틴|구안파신|콘서타|메디키넷|페니드|스트라테라|아토목신|인튜니브|methylphenidate|atomoxetine|guanfacine/.test(text)) {
        return 'ADHD·주의력약';
    }
    if (/쿠에티아핀|퀘티아핀|아리피프라졸|올란자핀|리스페리돈|팔리페리돈|클로자핀|아미설프리드|할로페리돌|루라시돈|블로난세린|리튬|발프로산|라모트리진|카르바마제핀|옥스카르바제핀|쎄로켈|아빌리파이|자이프렉사|리스페달|인베가|데파코트|오르필|라믹탈|quetiapine|aripiprazole|olanzapine|risperidone|paliperidone|clozapine|amisulpride|haloperidol|lurasidone|blonanserin|ziprasidone|lithium|valproate|valproic|lamotrigine|carbamazepine|oxcarbazepine/.test(text)) {
        return '기분조절·항정신병약';
    }
    if (/프레가발린|가바펜틴|카발린|가바틴|리리카|뉴론틴|pregabalin|gabapentin/.test(text)) {
        return '신경통약';
    }
    return null;
}

function inferDrugPurpose(medName, compName, rawEfficacy) {
    if (rawEfficacy && rawEfficacy !== '전문의 처방약' && rawEfficacy !== '-') return rawEfficacy;
    const sens = detectUnderwritingSensitiveDrug({ medicineName: medName, componentName: compName });
    if (sens) return sens;
    const special = detectFiveMajorDrug({ medicineName: medName, componentName: compName });
    if (special) return special;
    const t = `${medName || ''} ${compName || ''}`.toLowerCase();
    if (/metformin|glimepiride|empagliflozin|dapagliflozin|sitagliptin|linagliptin|vildagliptin|gemigliptin|pioglitazone|insulin|당뇨|메트포르민|글리메피리드|다파글리플로진|엠파글리플로진|시타글립틴|인슐린/.test(t)) return '당뇨약';
    if (/oseltamivir|한미플루|타미플루/.test(t)) return '항바이러스제(독감)';
    if (/amoxicillin|cefaclor|cefuroxime|cefpodoxime|cefradine|cefazolin|cephazedone|clarithromycin|gentamicin|아목시실린|세파|클래리/.test(t)) return '항생제';
    if (/esomeprazole|rabeprazole|lansoprazole|dexlansoprazole|pantoprazole|famotidine|lafutidine|rebamipide|mosapride|almagate|alginate|sulglycotide|benexate|lactulose|넥시움|덱실란트|가스모틴|모사|레바|파모티딘|스토가|글립타이드|모티리톤|듀락칸|울굿/.test(t)) return '위장·식도염약';
    if (/montelukast|rupatadine|bepotastine|levocetirizine|chlorpheniramine|levodropropizine|erdosteine|pseudoephedrine|mometasone|루키오|루파핀|베리맥|코푸|시네츄라|모테손/.test(t)) return '호흡기·비염약';
    if (/eperisone|에페리손|뮤렉스|에페론|엑소페린/.test(t)) return '근이완제';
    if (/ferrous|훼로바|철분/.test(t)) return '빈혈약(철분)';
    if (/folic|폴산|엽산/.test(t)) return '엽산·조혈제';
    if (/proparacaine|phenylephrine.*점안|오플록사신|타리비드|트로페린|파라카인|점안|안연고/.test(t)) return '안과용제';
    if (/dexamethasone|methylprednisolone|프레나|덱사메타손/.test(t)) return '스테로이드제';
    return '처방약';
}

// 투약 내역 <-> 상병코드 정밀 교차 매칭 엔진
function matchDiagnosisForDrug(dtStr, rawCenter, medName, compName, purpose, hospitalBasicList, pharmacyDxMap) {
    const drugText = `${medName || ''} ${compName || ''}`.toLowerCase();

    const scoreVisitCandidate = (visit, dayDiff = 0) => {
        let score = 100 - dayDiff * 12;
        if (!isPharmacyRecord({ medicalCenter: rawCenter }) && isSameHospital(visit.medicalCenter, rawCenter)) {
            score += 40;
        }
        const code = visit.cleanCode;
        const dept = visit.diagDept;
        const dxNm = visit.cleanDxName;

        if (purpose === '위장·식도염약') {
            if (/^K[2-9]|^R10/.test(code)) score += 60;
            else if (dept.includes('내과') || dept.includes('가정의학과')) score += 20;
        } else if (purpose === '진통제' || purpose === '근이완제' || purpose === '신경통약') {
            if (/^M[0-9]|^S[0-9]|^T[0-9]|^G[0-9]/.test(code)) score += 60;
            else if (dept.includes('정형외과') || dept.includes('신경') || dept.includes('외과') || dept.includes('재활')) score += 35;
            else if (/^J0|^J1/.test(code)) score += 25;
        } else if (purpose === '호흡기·비염약' || purpose === '항바이러스제(독감)' || purpose === '스테로이드제') {
            if (/^J[0-9]|^R43|^R0[5-9]/.test(code)) score += 60;
            else if (dept.includes('이비인후과') || dept.includes('호흡기') || dept.includes('소아')) score += 35;
        } else if (purpose === '빈혈약(철분)' || purpose === '엽산·조혈제') {
            if (/^D[5-6]/.test(code)) score += 70;
        } else if (purpose === '혈압강하제') {
            if (/^I1[0-5]/.test(code)) score += 70;
        } else if (purpose === '당뇨약') {
            if (/^E1[0-4]/.test(code)) score += 70;
        } else if (purpose === '안과용제' || /점안|안연고/.test(drugText)) {
            if (/^H[0-5]/.test(code) || dept.includes('안과')) score += 80;
        } else if (purpose === '항우울제' || purpose === '신경안정·수면제' || purpose === 'ADHD·주의력약' || purpose === '기분조절·항정신병약') {
            if (/^F[0-9]|^G47/.test(code) || dept.includes('정신')) score += 80;
            else if (dept.includes('내과') || dept.includes('가정의학과') || dept.includes('신경') || dept.includes('응급') || /^R|^K21|^G40/.test(code)) score += 20;
        } else if (purpose === '항생제') {
            if (/^J[0-9]|^S[0-9]|^T[0-9]|^K2|^L0/.test(code)) score += 35;
        }

        if (dxNm && dxNm !== '상병미기재' && code !== '-') score += 10;
        return score;
    };

    const sameDayVisits = hospitalBasicList.filter(b => b.treatmentStartDate === dtStr && b.cleanCode !== '-');
    if (sameDayVisits.length > 0) {
        sameDayVisits.sort((a, b) => scoreVisitCandidate(b, 0) - scoreVisitCandidate(a, 0));
        const best = sameDayVisits[0];
        return { dxCode: best.cleanCode, dxName: best.cleanDxName, matchedHospital: best.medicalCenter };
    }

    const pharmDx = pharmacyDxMap.get(`${dtStr}|${hospitalMatchKey(rawCenter)}`) || pharmacyDxMap.get(dtStr);
    if (pharmDx && pharmDx.cleanCode !== '-') {
        return { dxCode: pharmDx.cleanCode, dxName: pharmDx.cleanDxName, matchedHospital: cleanHospitalDisplay(rawCenter) };
    }

    const targetDt = parseUwDate(dtStr);
    if (targetDt) {
        const recentVisits = hospitalBasicList.filter(b => {
            if (b.cleanCode === '-') return false;
            const vDt = parseUwDate(b.treatmentStartDate);
            const diff = Math.round((targetDt - vDt) / 86400000);
            return diff >= 0 && diff <= 7;
        });
        if (recentVisits.length > 0) {
            recentVisits.sort((a, b) => {
                const diffA = Math.round((targetDt - parseUwDate(a.treatmentStartDate)) / 86400000);
                const diffB = Math.round((targetDt - parseUwDate(b.treatmentStartDate)) / 86400000);
                return scoreVisitCandidate(b, diffB) - scoreVisitCandidate(a, diffA);
            });
            const bestRecent = recentVisits[0];
            return { dxCode: bestRecent.cleanCode, dxName: bestRecent.cleanDxName, matchedHospital: bestRecent.medicalCenter };
        }
    }

    return {
        dxCode: '상병확인',
        dxName: purpose !== '처방약' ? `${purpose} 처방` : '원외처방 조제',
        matchedHospital: cleanHospitalDisplay(rawCenter)
    };
}

function isDentalItem(item) {
    const dept = String(item.diagDept || '').toUpperCase();
    const center = String(item.medicalCenter || '').toUpperCase();
    const code = String(item.cleanCode || item.dxCode || item.primaryDxCode || '').toUpperCase().replace(/\./g, '');
    const name = String(item.codeName || item.cleanDxName || item.dxName || item.primaryDxName || item.medicineName || '').toUpperCase();
    const detail = String(item.medicalDetails || '').toUpperCase();

    if (dept.includes('치과') || center.includes('치과')) return true;
    if (/^K0[0-8]/.test(code)) return true;
    const kws = ['치아', '치주', '치은', '발치', '근관', '신경치료', '레진', '인레이', '크라운', '임플란트', '치석제거', '스케일링', '발수', '우식', '틀니', '의치', '치조'];
    return kws.some(kw => name.includes(kw) || detail.includes(kw));
}

function isSurgeryDetailRecord(d) {
    const codeNm = String(d.codeName || '').trim();
    if (!codeNm || codeNm === 'null') return false;
    const surgInclude = /수술|성형술|절제술|봉합술|결찰술|제왕절개|적출술|고정술|치환술|이식술|절개술|소작술|내시경하.*절제|창상봉합/;
    const surgExclude = /수술후처치|치료후처치|후처치|단순처치|수술실\s*환자\s*안전관리료|수술팩|소독|세척|치석제거|관리료|진찰료|마취|판독료|부목|SPLINT|BAND|SUTURE|NYLON|ETHILON|VICRYL|POLYSORB|ELECTRODE|PENCILS|FORCEPS|INFUSER|PCA|회복관리료|드레싱/i;
    return surgInclude.test(codeNm) && !surgExclude.test(codeNm);
}

function isExamDetailRecord(d) {
    const details = String(d.medicalDetails || '').trim();
    const codeNm = String(d.codeName || '').trim();
    if (!codeNm || codeNm === 'null') return false;
    const excludeNoise = /세척·소독료|관리료|진찰료|영상저장및전송|PACS|회송료|선별료|조제|복약지도|의약품|주사|식사|식대|간호료|가산|치료재료|FILTER|NEEDLE|MULTIFIX|ELECTRODE|가소콜|베노카인|쿨프렙/i;
    if (excludeNoise.test(codeNm)) return false;
    if (/검사료|영상진단|방사선|특수장비|CT진단|MRI진단|초음파/.test(details)) return true;
    return /검사|촬영|초음파|내시경|결장경|심전도|전산화단층|자기공명|생검|조직검사|안저|안압|시신경|폐기능|골밀도|유방|엑스선|X-선|매$/i.test(codeNm);
}

function summarizeExamNames(rawNames) {
    const categories = new Set();
    const majorSpecifics = [];

    rawNames.forEach(nm => {
        const clean = nm.replace(/\[[^\]]*\]/g, '').replace(/_.*$/, '').trim();
        if (/내시경|결장경|초음파|전산화단층|CT|MRI|자기공명|생검|FORCEPS|부하심전도|심초음파|안구광학단층|안저|24시간혈압/i.test(nm)) {
            majorSpecifics.push(clean);
        } else if (/혈액|CBC|백혈구|적혈구|혈소판|혈색소|헤마토크리트|빌리루빈|AST|ALT|GTP|알부민|총단백|콜레스테롤|지질|크레아티닌|요소질소|요산|전해질|당검사|헤모글로빈A1C|응고|프로트롬빈|C-반응성|적혈구침강|갑상선|비타민|간염|트로포닌|CK-MB|심장표지자|D-dimer|혈액가스|유산|암모니아|효소|아밀라아제|리파아제|가스트린|펩시노겐|암항원|CA-19|알파피토/i.test(nm)) {
            categories.add('혈액·생화학검사');
        } else if (/요 일반|요침사|소변/.test(nm)) {
            categories.add('소변검사');
        } else if (/심전도/.test(nm)) {
            categories.add('심전도검사');
        } else if (/흉부|늑골|경추|흉추|요천추|복부|주관절|수관절|전박골/.test(nm)) {
            categories.add(`X-ray(${clean.replace(/\[직접\]|\d+매/g, '')})`);
        } else if (/코로나|SARS-CoV|핵산증폭/.test(nm)) {
            categories.add('코로나검사');
        } else {
            categories.add(clean);
        }
    });

    const uniqSpecifics = Array.from(new Set(majorSpecifics));
    const uniqCats = Array.from(categories);
    return {
        isMajor: uniqSpecifics.length > 0,
        summaryText: [...uniqSpecifics, ...uniqCats].slice(0, 4).join(', ')
    };
}

function parseDosingDays(val, fallback = 1) {
    if (typeof val === 'number' && !isNaN(val)) return Math.max(0, Math.floor(val));
    const cleaned = String(val ?? '').replace(/[^0-9]/g, '');
    if (!cleaned) return fallback;
    const n = parseInt(cleaned, 10);
    return isNaN(n) ? fallback : n;
}

function findContinuousEpisodes(records, getDateFn, getDaysFn, minDays) {
    const byDateMap = new Map();
    records.forEach(r => {
        const dt = getDateFn(r);
        if (!(dt instanceof Date) || isNaN(dt)) return;
        const dKey = formatLocalDate(dt);
        const days = Math.max(0, Number(getDaysFn(r) || 0));
        if (!byDateMap.has(dKey) || byDateMap.get(dKey).days < days) {
            byDateMap.set(dKey, { raw: r, dt, days: Math.max(1, days) });
        }
    });

    const sorted = Array.from(byDateMap.values()).sort((a, b) => a.dt - b.dt);
    if (sorted.length === 0) return [];

    const episodes = [];
    let cur = {
        start: sorted[0].dt,
        end: sorted[0].dt,
        totalDays: sorted[0].days,
        visitCount: 1,
        items: [sorted[0].raw]
    };

    for (let i = 1; i < sorted.length; i++) {
        const prev = sorted[i - 1];
        const curr = sorted[i];
        const allowedGap = Math.max(35, Math.min(185, prev.days + 15));
        const gapDays = Math.round((curr.dt - prev.dt) / 86400000);
        if (gapDays <= allowedGap) {
            cur.end = curr.dt;
            cur.totalDays += curr.days;
            cur.visitCount += 1;
            cur.items.push(curr.raw);
        } else {
            episodes.push(cur);
            cur = { start: curr.dt, end: curr.dt, totalDays: curr.days, visitCount: 1, items: [curr.raw] };
        }
    }
    episodes.push(cur);
    return episodes.filter(ep => ep.totalDays >= minDays);
}

// 같은 날 다중 병원 방문 시 정확한 병원 매칭으로 상병 찾기
function lookupDxForVisit(dtStr, rawCenter, hospitalBasicList) {
    const sameDay = hospitalBasicList.filter(b => b.treatmentStartDate === dtStr);
    if (sameDay.length === 0) return null;
    const exactHosp = sameDay.find(b => isSameHospital(b.medicalCenter, rawCenter) && b.cleanCode !== '-')
        || sameDay.find(b => isSameHospital(b.medicalCenter, rawCenter));
    if (exactHosp) return exactHosp;
    return sameDay.find(b => b.cleanCode !== '-') || sameDay[0];
}

// ========================================================
// 서브 탭 필터링 + 검색·기간 통합 필터
// ========================================================
function filterStandard(key, btn) {
    const subPills = document.querySelectorAll('#tabStandard .sub-pill-bar .sub-pill');
    subPills.forEach(p => p.classList.remove('active'));
    if (btn) btn.classList.add('active');
    else if (subPills[0]) subPills[0].classList.add('active');

    const rows = Array.from(document.querySelectorAll('#stdTable tbody tr'));
    if (key === 'all') {
        rows.forEach(r => { r.style.display = ''; });
        return;
    }
    if (key === 'warn_only') {
        // 고지 대상이 존재하는 섹션 헤더 + 고지 대상 행만 표시
        const visibleGroups = new Set();
        rows.forEach(r => {
            if (!r.classList.contains('group-header-row') && r.getAttribute('data-disclosure') === '1') {
                visibleGroups.add(r.getAttribute('data-period'));
            }
        });
        rows.forEach(r => {
            if (r.classList.contains('group-header-row')) {
                r.style.display = visibleGroups.has(r.getAttribute('data-period-group')) ? '' : 'none';
            } else {
                r.style.display = r.getAttribute('data-disclosure') === '1' ? '' : 'none';
            }
        });
        return;
    }

    rows.forEach(r => {
        const isGroupHeader = r.classList.contains('group-header-row');
        const rowGroup = r.getAttribute('data-period-group');
        const rowPeriod = r.getAttribute('data-period');
        r.style.display = isGroupHeader ? (rowGroup === key ? '' : 'none') : (rowPeriod === key ? '' : 'none');
    });
}
const selectStdPeriod = filterStandard;

function filterSimple(key, btn) {
    const subPills = document.querySelectorAll('#tabSimple .sub-pill-bar .sub-pill');
    subPills.forEach(p => p.classList.remove('active'));
    if (btn) btn.classList.add('active');
    else if (subPills[0]) subPills[0].classList.add('active');

    document.querySelectorAll('#simTable tbody tr').forEach(r => {
        if (r.classList.contains('exc-drawer-row')) {
            const parentCat = r.getAttribute('data-cat');
            const isOpen = r.getAttribute('data-open') === '1';
            r.style.display = isOpen && (key === 'all' || parentCat === key) ? '' : 'none';
            return;
        }
        if (key === 'all') { r.style.display = ''; return; }
        const isGroupHeader = r.classList.contains('group-header-row');
        const rowGroup = r.getAttribute('data-period-group');
        const cat = r.getAttribute('data-cat');
        r.style.display = isGroupHeader ? (rowGroup === key ? '' : 'none') : (cat === key ? '' : 'none');
    });
}

function filterDental(key, btn) {
    const subPills = document.querySelectorAll('#tabDental .sub-pill-bar .sub-pill');
    subPills.forEach(p => p.classList.remove('active'));
    if (btn) btn.classList.add('active');
    else if (subPills[0]) subPills[0].classList.add('active');

    document.querySelectorAll('#denTable tbody tr').forEach(r => {
        if (key === 'all') { r.style.display = ''; return; }
        const isGroupHeader = r.classList.contains('group-header-row');
        const groupKey = r.getAttribute('data-period-group');
        const rowCat = r.getAttribute('data-cat');
        r.style.display = isGroupHeader ? (groupKey === key ? '' : 'none') : (rowCat === key ? '' : 'none');
    });
}

function getPeriodCutoffDate(periodVal) {
    const now = new Date();
    if (periodVal === '3m') return subtractMonthsSafe(now, 3);
    if (periodVal === '1y') return subtractYearsSafe(now, 1);
    if (periodVal === '3y') return subtractYearsSafe(now, 3);
    return null;
}

function filterDrugs(key, btn) {
    window._drugFilterMode = key || 'all';
    document.querySelectorAll('#tabAllDrugs .sub-pill').forEach(p => p.classList.remove('active'));
    if (btn) btn.classList.add('active');
    else {
        const target = document.querySelector(`#tabAllDrugs .sub-pill[data-drugkey="${window._drugFilterMode}"]`);
        if (target) target.classList.add('active');
    }
    applyDrugFilters();
}

function applyDrugFilters() {
    const key = window._drugFilterMode || 'all';
    const q = (document.getElementById('drugSearchInput')?.value || '').trim().toLowerCase();
    const periodVal = document.getElementById('drugPeriodFilter')?.value || 'all';
    const cutoff = getPeriodCutoffDate(periodVal);

    const dataRows = Array.from(document.querySelectorAll('#drugTable tbody tr')).filter(r => r.id !== 'drugNoWarnRow');
    const emptyRow = document.getElementById('drugNoWarnRow');

    let shown = 0;
    dataRows.forEach(r => {
        let ok = true;
        if (key === 'warn_only' && r.getAttribute('data-warn') !== '1') ok = false;
        if (ok && cutoff) {
            const dt = parseUwDate(r.getAttribute('data-date'));
            if (!dt || dt < cutoff) ok = false;
        }
        if (ok && q) {
            const txt = (r.textContent || '').toLowerCase();
            if (!txt.includes(q)) ok = false;
        }
        r.style.display = ok ? '' : 'none';
        if (ok) shown++;
    });

    if (emptyRow) {
        emptyRow.style.display = shown === 0 ? '' : 'none';
        const td = emptyRow.querySelector('td');
        if (td) {
            td.innerText = (q || periodVal !== 'all' || key === 'warn_only')
                ? '검색·필터 조건에 해당하는 처방·투약 내역이 없습니다.'
                : '조회된 처방·투약 내역이 없습니다.';
        }
    }
}

function filterAllMedical(key, btn) {
    window._medFilterMode = key || 'all';
    document.querySelectorAll('#tabAllMedical .sub-pill').forEach(p => p.classList.remove('active'));
    if (btn) btn.classList.add('active');
    else {
        const target = document.querySelector(`#tabAllMedical .sub-pill[data-medkey="${window._medFilterMode}"]`);
        if (target) target.classList.add('active');
    }
    applyMedicalFilters();
}

function applyMedicalFilters() {
    const key = window._medFilterMode || 'all';
    const q = (document.getElementById('medSearchInput')?.value || '').trim().toLowerCase();
    const periodVal = document.getElementById('medPeriodFilter')?.value || 'all';
    const cutoff = getPeriodCutoffDate(periodVal);

    const metricEl = document.getElementById('medResMetricNum');
    const secOrgs = document.getElementById('secMedOrgs');
    const boxOrgs = document.getElementById('medOrgs');

    let shownBasic = 0;
    let shownDetail = 0;

    document.querySelectorAll('#medBasic tbody tr').forEach(r => {
        if (!r.hasAttribute('data-date')) return;
        let ok = true;
        if (key === 'warn_only' && r.getAttribute('data-warn') !== '1') ok = false;
        if (ok && cutoff) {
            const dt = parseUwDate(r.getAttribute('data-date'));
            if (!dt || dt < cutoff) ok = false;
        }
        if (ok && q && !(r.textContent || '').toLowerCase().includes(q)) ok = false;
        r.style.display = ok ? '' : 'none';
        if (ok) shownBasic++;
    });

    document.querySelectorAll('#medDetail tbody tr').forEach(r => {
        if (!r.hasAttribute('data-date')) return;
        let ok = true;
        if (key === 'warn_only' && r.getAttribute('data-warn') !== '1') ok = false;
        if (ok && cutoff) {
            const dt = parseUwDate(r.getAttribute('data-date'));
            if (!dt || dt < cutoff) ok = false;
        }
        if (ok && q && !(r.textContent || '').toLowerCase().includes(q)) ok = false;
        r.style.display = ok ? '' : 'none';
        if (ok) shownDetail++;
    });

    const isFiltered = key !== 'all' || Boolean(q) || periodVal !== 'all';
    if (metricEl) {
        metricEl.innerText = isFiltered
            ? `필터 결과: 진료 ${shownBasic}건 · 세부 ${shownDetail}건`
            : `병·의원 ${(window._currentHospitalVisitList || []).length}건`;
    }
    if (secOrgs) secOrgs.style.display = isFiltered ? 'none' : '';
    if (boxOrgs) boxOrgs.style.display = isFiltered ? 'none' : '';
}

// ========================================================
// 3. 설계사 직접 조회 (대기시간 0초! 백그라운드 비동기 전송)
// ========================================================
function clearAuthModalInputs() {
    ['uAuthName', 'uAuthSsn1', 'uAuthSsn2', 'uAuthPhone'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
    });
    const org = document.getElementById('uAuthOrgCd');
    if (org) org.value = 'kakao';
}

function openAuthModal() {
    clearAuthModalInputs();
    const modal = document.getElementById('uAuthModal');
    if (modal) {
        modal.style.display = 'flex';
        modal.scrollTop = 0;
        if (window.innerWidth <= 640) window.scrollTo(0, 0);
    }
}

function closeAuthModal() {
    clearAuthModalInputs();
    const modal = document.getElementById('uAuthModal');
    if (modal) modal.style.display = 'none';
}

function getUnderwritingApiUrl() {
    return window.NHIS_API_URL || '/api/nhis';
}

async function callUnderwritingApi(payload) {
    const resp = await fetch(getUnderwritingApiUrl(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });
    const text = await resp.text();
    const trimmed = String(text || '').trim();
    if (!trimmed) {
        throw new Error(`서버 응답이 비어 있습니다 (HTTP ${resp.status}). 잠시 후 다시 시도해주세요.`);
    }
    let resData;
    try {
        resData = JSON.parse(trimmed);
    } catch (e) {
        throw new Error(`서버 응답 형식이 올바르지 않습니다 (HTTP ${resp.status}).`);
    }
    if (!resp.ok) throw new Error(resData.error || resData.message || `HTTP ${resp.status}`);
    return resData;
}

async function requestNhisAuth() {
    if (window.WeracleQuota) {
        const ok = await window.WeracleQuota.consume('underwriting');
        if (!ok) return;
    }
    const name = document.getElementById('uAuthName')?.value?.trim();
    const ssn1 = document.getElementById('uAuthSsn1')?.value?.trim();
    const ssn2 = document.getElementById('uAuthSsn2')?.value?.trim();
    const phone = document.getElementById('uAuthPhone')?.value?.trim().replace(/[^0-9]/g, '');
    const orgCd = document.getElementById('uAuthOrgCd')?.value || 'kakao';

    if (!name) { notifyUser('고객 성명을 입력해주세요.', 'warning'); return; }
    if (!ssn1 || !/^\d{6}$/.test(ssn1)) { notifyUser('주민등록번호 앞 6자리를 올바르게 입력해주세요.', 'warning'); return; }
    if (!ssn2 || !/^\d{7}$/.test(ssn2)) { notifyUser('주민등록번호 뒤 7자리를 올바르게 입력해주세요.', 'warning'); return; }
    if (!phone || phone.length < 10) { notifyUser('휴대폰 번호를 숫자만 올바르게 입력해주세요.', 'warning'); return; }

    if (!window._uwPlanner.id) resolvePlannerSessionFromStorage();

    const btnReq = document.getElementById('btnRequestAuth');
    if (btnReq) { btnReq.disabled = true; btnReq.innerText = '요청 등록 중...'; }

    try {
        const createdRes = await callUnderwritingApi({
            action: 'uw_create_request',
            requestType: 'direct',
            plannerId: window._uwPlanner.id,
            plannerName: window._uwPlanner.name,
            plannerCompany: window._uwPlanner.company,
            plannerPhone: window._uwPlanner.phone,
            customerName: name,
            customerPhone: phone,
            customerBirth6: ssn1,
            preferredOrg: orgCd
        });
        const reqRow = createdRes.request;

        // 모든 입력 민감정보 즉시 초기화 & 모달 닫기
        closeAuthModal();

        const ws = document.getElementById('uwWorkspace');
        if (ws) ws.classList.remove('sidebar-collapsed');
        await loadUwRequestList(false);

        notifyUser(
            `${name} 님 스마트폰(${orgCd.toUpperCase()})으로 인증 요청을 발송했습니다!\n고객이 앱에서 [인증하기]를 누르면 좌측 현황판에 자동 완료됩니다.`,
            'success'
        );

        fetch(getUnderwritingApiUrl(), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                serviceType: 'nhis',
                requestId: reqRow.id,
                name,
                ssn1,
                ssn2,
                mobileNo: phone,
                loginOrgCd: orgCd
            })
        })
            .then(r => r.text())
            .then(raw => {
                loadUwRequestList(false);
                const trimmed = String(raw || '').trim();
                if (!trimmed) {
                    notifyUser(`${name} 님의 조회 연결이 시간 초과로 중단되었습니다. 잠시 후 다시 요청해 주세요.`, 'warning');
                    return;
                }
                try {
                    const resData = JSON.parse(trimmed);
                    const common = resData.data?.common || resData.common || {};
                    if (resData.success !== false && common.errYn !== 'Y') {
                        let dataObj = resData.data || resData;
                        while (
                            dataObj &&
                            dataObj.data &&
                            typeof dataObj.data === 'object' &&
                            !dataObj.personalCareInfoList &&
                            !dataObj.basicMedicalTreatmentInfoList &&
                            !dataObj.resBasicTreatList
                        ) {
                            dataObj = dataObj.data;
                        }
                        if (!window._activeRequestId || window._activeRequestId === reqRow.id) {
                            window._activeRequestId = reqRow.id;
                            renderUnderwritingData(dataObj, name, { requestId: reqRow.id });
                        }
                        notifyUser(`${name} 님의 AI 언더라이팅 분석이 완료되어 좌측 리스트에 저장되었습니다!`, 'success');
                    } else {
                        const errMsg = common.errMsg || resData.error || '조회 중 오류가 발생했습니다.';
                        const displayErr = /LOGIN-004|AnyID|Any-ID|최초 등록/i.test(errMsg)
                            ? '심평원 최초 등록(Any-ID) 필요 — 고객 폰 웹브라우저에서 www.hira.or.kr 접속 → [정부 통합로그인(Any-ID) 사용] 로그인 → [내 진료정보 열람] 1회 조회 후 같은 인증 앱으로 재시도해 주세요.'
                            : errMsg;
                        notifyUser(`${name} 님 조회 안내: ${displayErr}`, 'warning');
                    }
                } catch (e) {}
            })
            .catch(() => {
                loadUwRequestList(false);
            });
    } catch (err) {
        notifyUser('요청 발송 실패: ' + err.message, 'error');
    } finally {
        if (btnReq) {
            btnReq.disabled = false;
            btnReq.innerHTML = '<i class="fa-solid fa-bolt"></i> 인증 발송 후 백그라운드 진행';
        }
    }
}

// ========================================================
// 4. 핵심 심사 규칙 정밀 판정 엔진
// ========================================================
function evaluateAllUnderwritingRules(hospitalBasicList, detailList, dedupDrugList) {
    const now = new Date();
    const d3m = subtractMonthsSafe(now, 3);
    const d1y = subtractYearsSafe(now, 1);
    const d2y = subtractYearsSafe(now, 2);
    const d3y = subtractYearsSafe(now, 3);
    const d4y = subtractYearsSafe(now, 4);
    const d5y = subtractYearsSafe(now, 5);

    // [1] 최근 3개월 이내
    const visits3m = hospitalBasicList.filter(b => {
        const dt = parseUwDate(b.treatmentStartDate);
        return dt && dt >= d3m && dt <= now && !isDentalItem(b);
    });

    const surgeries3m = [];
    const exams3mRaw = [];
    detailList.forEach(d => {
        const dt = parseUwDate(d.treatmentStartDate);
        if (!dt || dt < d3m || dt > now || isDentalItem(d)) return;
        if (isSurgeryDetailRecord(d)) {
            const dx = lookupDxForVisit(d.treatmentStartDate, d.medicalCenter, hospitalBasicList);
            surgeries3m.push({
                ...d,
                dxCode: dx ? dx.cleanCode : '-',
                dxName: dx ? dx.cleanDxName : ''
            });
        } else if (isExamDetailRecord(d)) {
            exams3mRaw.push(d);
        }
    });

    const exams3mMap = new Map();
    exams3mRaw.forEach(ex => {
        const key = `${ex.treatmentStartDate}|${hospitalMatchKey(ex.medicalCenter)}`;
        if (!exams3mMap.has(key)) {
            exams3mMap.set(key, {
                treatmentStartDate: ex.treatmentStartDate,
                medicalCenter: cleanHospitalDisplay(ex.medicalCenter),
                rawNames: []
            });
        }
        exams3mMap.get(key).rawNames.push(ex.codeName);
    });
    const exams3m = Array.from(exams3mMap.values()).map(g => {
        const sum = summarizeExamNames(g.rawNames);
        const dx = lookupDxForVisit(g.treatmentStartDate, g.medicalCenter, hospitalBasicList);
        return {
            treatmentStartDate: g.treatmentStartDate,
            medicalCenter: g.medicalCenter,
            examSummary: sum.summaryText,
            dxCode: dx ? dx.cleanCode : '-',
            dxName: dx ? dx.cleanDxName : '진찰·검사'
        };
    });

    const drugs3m = dedupDrugList.filter(dr => {
        const dt = parseUwDate(dr.treatmentStartDate);
        return dt && dt >= d3m && dt <= now && !isDentalItem(dr);
    });

    const specialDrugs3m = drugs3m
        .map(dr => ({ ...dr, specialCategory: detectFiveMajorDrug(dr) }))
        .filter(dr => Boolean(dr.specialCategory));

    const ep3mMap = new Map();
    visits3m.forEach(v => {
        const isSuspicion = /의심|^R[0-9]/.test(`${v.cleanDxName} ${v.cleanCode}`);
        const isHosp = v.inOutpatient.includes('입원');
        const key = `${v.cleanCode !== '-' ? v.cleanCode : v.cleanDxName}|${isHosp ? '입원' : '외래'}`;
        if (!ep3mMap.has(key)) {
            ep3mMap.set(key, {
                code: v.cleanCode,
                name: v.cleanDxName,
                actType: isHosp ? '3개월내 입원' : (isSuspicion ? '질병의심소견·진찰' : '질병확정·외래치료'),
                isHosp,
                visitDays: Math.max(1, Number(v.numberVisitDays || 1)),
                firstDate: v.treatmentStartDate,
                lastDate: v.treatmentStartDate,
                hospitals: new Set([cleanHospitalDisplay(v.medicalCenter)]),
                maxDrugDays: 0,
                drugNames: new Set()
            });
        } else {
            const ep = ep3mMap.get(key);
            ep.visitDays += Math.max(1, Number(v.numberVisitDays || 1));
            ep.hospitals.add(cleanHospitalDisplay(v.medicalCenter));
            if (v.treatmentStartDate < ep.firstDate) ep.firstDate = v.treatmentStartDate;
            if (v.treatmentStartDate > ep.lastDate) ep.lastDate = v.treatmentStartDate;
        }
    });

    const standaloneDrugs3m = [];
    drugs3m.forEach(dr => {
        const days = Number(dr.totalDosingDays || 1);
        let linked = false;
        ep3mMap.forEach(ep => {
            const sameCode = ep.code !== '-' && dr.dxCode !== '상병확인' && ep.code === dr.dxCode;
            const sameHospAndDate = Array.from(ep.hospitals).some(h => isSameHospital(h, dr.medicalCenter))
                && dr.treatmentStartDate >= ep.firstDate && dr.treatmentStartDate <= ep.lastDate;
            if (sameCode || sameHospAndDate) {
                ep.maxDrugDays = Math.max(ep.maxDrugDays, days);
                ep.drugNames.add(dr.shortMedName);
                linked = true;
            }
        });
        if (!linked && !detectFiveMajorDrug(dr)) {
            standaloneDrugs3m.push(dr);
        }
    });

    const episodes3m = Array.from(ep3mMap.values()).map(ep => ({
        ...ep,
        dateLabel: ep.firstDate === ep.lastDate ? ep.firstDate : `${ep.firstDate} ~ ${ep.lastDate}`,
        hospitalLabel: Array.from(ep.hospitals).join(', '),
        drugSampleLabel: Array.from(ep.drugNames).slice(0, 2).join(', ')
    }));

    const hasAny3m = episodes3m.length > 0 || surgeries3m.length > 0 || exams3m.length > 0 || drugs3m.length > 0;
    const total3mCount = episodes3m.length + surgeries3m.length + exams3m.length + specialDrugs3m.length + standaloneDrugs3m.length;

    // [2] 최근 1년 이내 검사 전수 분류 (병원+날짜 정밀 매칭으로 다중병원 오매칭 방지)
    const rawExams1y = detailList.filter(d => {
        const dt = parseUwDate(d.treatmentStartDate);
        if (!dt || dt < d1y || dt > now || isDentalItem(d)) return false;
        return isExamDetailRecord(d);
    });

    const exams1yGroupMap = new Map();
    rawExams1y.forEach(d => {
        const key = `${d.treatmentStartDate}|${hospitalMatchKey(d.medicalCenter)}`;
        if (!exams1yGroupMap.has(key)) {
            exams1yGroupMap.set(key, {
                treatmentStartDate: d.treatmentStartDate,
                medicalCenter: cleanHospitalDisplay(d.medicalCenter),
                rawNames: []
            });
        }
        exams1yGroupMap.get(key).rawNames.push(d.codeName);
    });

    const dxExamCount1y = {};
    Array.from(exams1yGroupMap.values()).forEach(g => {
        const dx = lookupDxForVisit(g.treatmentStartDate, g.medicalCenter, hospitalBasicList);
        const dxKey = (dx && dx.cleanCode !== '-') ? dx.cleanCode.split('.')[0] : 'UNKNOWN';
        dxExamCount1y[dxKey] = (dxExamCount1y[dxKey] || 0) + 1;
    });

    const additionalRetest1y = [];
    const routineFollowup1y = [];

    Array.from(exams1yGroupMap.values())
        .sort((a, b) => b.treatmentStartDate.localeCompare(a.treatmentStartDate))
        .forEach(g => {
            const dx = lookupDxForVisit(g.treatmentStartDate, g.medicalCenter, hospitalBasicList);
            const dxCode = dx ? dx.cleanCode : '-';
            const dxName = dx ? dx.cleanDxName : '진찰·검사';
            const dxBase = dxCode !== '-' ? dxCode.split('.')[0] : 'UNKNOWN';
            const sum = summarizeExamNames(g.rawNames);
            const isAcuteInfection = /^J0|^J1[0-1]|^J20|^A09/.test(dxCode.replace(/\./g, ''));
            const isSuspicionOrAbnormal = /^R[0-9]|의심|이상소견/.test(`${dxCode} ${dxName}`);
            const isRepeatedDxExam = dxBase !== 'UNKNOWN' && dxExamCount1y[dxBase] >= 2;

            const itemObj = {
                treatmentStartDate: g.treatmentStartDate,
                medicalCenter: g.medicalCenter,
                dxCode,
                dxName,
                examSummary: sum.summaryText,
                isMajor: sum.isMajor
            };

            if (!isAcuteInfection && (sum.isMajor || isSuspicionOrAbnormal || isRepeatedDxExam)) {
                additionalRetest1y.push(itemObj);
            } else {
                routineFollowup1y.push(itemObj);
            }
        });

    // [3] 최근 5년 이내 입원 · 수술 · 계속 7일치료 · 계속 30일투약
    // 입원일수 기반 퇴원예정일(dischargeDate) 반영하여 장기입원 병합 및 경과기간 정확도 확보
    const rawHosp5y = hospitalBasicList.filter(b => {
        const dt = parseUwDate(b.treatmentStartDate);
        if (!dt || dt > now || isDentalItem(b)) return false;
        const days = Math.max(1, Number(b.numberVisitDays || 1));
        const endDt = addDaysToDate(dt, days - 1);
        if (endDt < d5y) return false;
        return b.inOutpatient.includes('입원') || b.diagDept.includes('입원');
    });

    const sortedHosp = [...rawHosp5y].sort((a, b) => a.treatmentStartDate.localeCompare(b.treatmentStartDate));
    const mergedHosp5y = [];
    sortedHosp.forEach(h => {
        const dt = parseUwDate(h.treatmentStartDate);
        const days = Math.max(1, Number(h.numberVisitDays || 1));
        const currDischarge = addDaysToDate(dt, days - 1);
        const prev = mergedHosp5y[mergedHosp5y.length - 1];
        if (prev) {
            const prevDischargeDt = parseUwDate(prev.endDate);
            const gap = Math.round((dt - prevDischargeDt) / 86400000);
            const sameEpisode = gap <= 14 && (
                isSameHospital(prev.medicalCenter, h.medicalCenter) ||
                (prev.cleanCode !== '-' && prev.cleanCode.split('.')[0] === h.cleanCode.split('.')[0])
            );
            if (sameEpisode) {
                if (currDischarge > prevDischargeDt) prev.endDate = formatLocalDate(currDischarge);
                prev.medicalCenter = pickCleanerHospitalName(prev.medicalCenter, h.medicalCenter);
                prev.totalDays = Math.max(1, prev.totalDays + days);
                return;
            }
        }
        mergedHosp5y.push({
            treatmentStartDate: h.treatmentStartDate,
            endDate: formatLocalDate(currDischarge),
            medicalCenter: cleanHospitalDisplay(h.medicalCenter),
            diagDept: h.diagDept,
            cleanCode: h.cleanCode,
            cleanDxName: h.cleanDxName,
            totalDays: days
        });
    });
    mergedHosp5y.sort((a, b) => b.endDate.localeCompare(a.endDate));

    const rawSurg5y = detailList.filter(d => {
        const dt = parseUwDate(d.treatmentStartDate);
        if (!dt || dt < d5y || dt > now || isDentalItem(d)) return false;
        return isSurgeryDetailRecord(d);
    });

    const sortedSurg = [...rawSurg5y].sort((a, b) => a.treatmentStartDate.localeCompare(b.treatmentStartDate));
    const mergedSurg5y = [];
    sortedSurg.forEach(s => {
        const dt = parseUwDate(s.treatmentStartDate);
        const shortSurg = conciseSurgName(s.codeName);
        const prev = mergedSurg5y[mergedSurg5y.length - 1];
        if (prev && isSameHospital(prev.medicalCenter, s.medicalCenter)) {
            const prevDt = parseUwDate(prev.endDate);
            if (Math.round((dt - prevDt) / 86400000) <= 14) {
                prev.endDate = s.treatmentStartDate;
                prev.medicalCenter = pickCleanerHospitalName(prev.medicalCenter, s.medicalCenter);
                prev.surgNames.add(shortSurg);
                return;
            }
        }
        const matchedBasic = lookupDxForVisit(s.treatmentStartDate, s.medicalCenter, hospitalBasicList)
            || hospitalBasicList.find(b =>
                isSameHospital(b.medicalCenter, s.medicalCenter) &&
                Math.abs((parseUwDate(b.treatmentStartDate) - dt) / 86400000) <= 10
            );
        mergedSurg5y.push({
            treatmentStartDate: s.treatmentStartDate,
            endDate: s.treatmentStartDate,
            medicalCenter: cleanHospitalDisplay(s.medicalCenter),
            surgNames: new Set([shortSurg]),
            dxCode: matchedBasic ? matchedBasic.cleanCode : '-',
            dxName: matchedBasic ? matchedBasic.cleanDxName : ''
        });
    });

    const finalSurgList5y = mergedSurg5y
        .map(s => ({
            treatmentStartDate: s.treatmentStartDate,
            endDate: s.endDate,
            medicalCenter: s.medicalCenter,
            codeName: Array.from(s.surgNames).join(' · '),
            dxCode: s.dxCode,
            dxName: s.dxName
        }))
        .sort((a, b) => b.endDate.localeCompare(a.endDate));

    const diseaseGroups = {};
    hospitalBasicList.forEach(b => {
        const dt = parseUwDate(b.treatmentStartDate);
        if (!dt || dt < d5y || dt > now || isDentalItem(b)) return;
        const baseCode = b.cleanCode !== '-' ? b.cleanCode.split('.')[0] : b.cleanDxName;
        if (!baseCode || baseCode === '-') return;
        if (!diseaseGroups[baseCode]) {
            diseaseGroups[baseCode] = { code: b.cleanCode, name: b.cleanDxName, records: [] };
        }
        diseaseGroups[baseCode].records.push(b);
    });

    const treat7d5y = [];
    Object.values(diseaseGroups).forEach(g => {
        findContinuousEpisodes(
            g.records,
            r => parseUwDate(r.treatmentStartDate),
            r => Math.max(0, Number(r.numberVisitDays || 0)),
            7
        ).forEach(ep => {
            const uniqHosp = [];
            ep.items.forEach(it => {
                const cName = cleanHospitalDisplay(it.medicalCenter);
                const idx = uniqHosp.findIndex(u => isSameHospital(u, cName));
                if (idx === -1) uniqHosp.push(cName);
                else uniqHosp[idx] = pickCleanerHospitalName(uniqHosp[idx], cName);
            });
            let realDays = 0;
            const dateMax = new Map();
            ep.items.forEach(it => {
                const d = Number(it.numberVisitDays || 0);
                const prevD = dateMax.get(it.treatmentStartDate) || 0;
                if (d > prevD) dateMax.set(it.treatmentStartDate, d);
            });
            dateMax.forEach(v => { realDays += v; });
            if (realDays < 7) return;

            treat7d5y.push({
                code: g.code,
                name: g.name,
                hospital: uniqHosp.join(', '),
                continuousDays: realDays,
                startDate: formatLocalDate(ep.start),
                lastDate: formatLocalDate(ep.end)
            });
        });
    });
    treat7d5y.sort((a, b) => b.lastDate.localeCompare(a.lastDate));

    const drugGroups = {};
    dedupDrugList.forEach(dr => {
        const dt = parseUwDate(dr.treatmentStartDate);
        if (!dt || dt < d5y || dt > now || isDentalItem(dr)) return;
        const compKey = String(
            dr.componentName && dr.componentName !== '-'
                ? dr.componentName.toLowerCase().replace(/\(.*?\)/g, '').trim()
                : dr.shortMedName
        );
        if (!compKey || /sodium chloride|dextrose|oxygen|simethicone|benoxinate/.test(compKey)) return;

        if (!drugGroups[compKey]) {
            drugGroups[compKey] = {
                name: dr.shortMedName,
                purpose: dr.purpose,
                sensitiveTag: detectUnderwritingSensitiveDrug(dr),
                records: []
            };
        }
        drugGroups[compKey].records.push(dr);
    });

    const drug30d5y = [];
    Object.values(drugGroups).forEach(g => {
        findContinuousEpisodes(
            g.records,
            r => parseUwDate(r.treatmentStartDate),
            r => parseDosingDays(r.totalDosingDays, 1),
            30
        ).forEach(ep => {
            const validDxItem = ep.items.find(it => it.dxCode && it.dxCode !== '-' && it.dxCode !== '상병확인') || ep.items[0];
            const epDxCode = validDxItem?.dxCode || '상병확인';
            const epDxName = validDxItem?.dxName || g.purpose;

            const uniqHosp = [];
            ep.items.forEach(it => {
                const h = cleanHospitalDisplay(it.prescribingHospital || it.medicalCenter);
                if (!isPharmacyRecord({ medicalCenter: h }) && !uniqHosp.some(u => isSameHospital(u, h))) {
                    uniqHosp.push(h);
                }
            });

            drug30d5y.push({
                name: g.name,
                purpose: g.purpose,
                dxCode: epDxCode,
                dxName: epDxName,
                sensitiveTag: g.sensitiveTag,
                hospital: uniqHosp.slice(0, 2).join(', ') || cleanHospitalDisplay(ep.items[0]?.medicalCenter),
                continuousDays: ep.totalDays,
                startDate: formatLocalDate(ep.start),
                lastDate: formatLocalDate(ep.end)
            });
        });
    });

    // 동일 상병 내 약물 변경·복합처방 누적 30일 이상 투약 보완 탐지 (예: 정신과·만성질환 약물 교체)
    const dxDrugGroups = {};
    dedupDrugList.forEach(dr => {
        const dt = parseUwDate(dr.treatmentStartDate);
        if (!dt || dt < d5y || dt > now || isDentalItem(dr)) return;
        const rawCode = String(dr.dxCode || '').trim().toUpperCase();
        const baseCode = rawCode.split('.')[0];
        if (!/^[A-Z][0-9]{2}$/.test(baseCode) || /^Z0[0-9]/.test(baseCode)) return;
        const compKey = String(
            dr.componentName && dr.componentName !== '-'
                ? dr.componentName.toLowerCase().replace(/\(.*?\)/g, '').trim()
                : dr.shortMedName
        );
        if (!compKey || /sodium chloride|dextrose|oxygen|simethicone|benoxinate/.test(compKey)) return;
        if (!dxDrugGroups[baseCode]) {
            dxDrugGroups[baseCode] = {
                dxCode: rawCode,
                dxName: dr.dxName || dr.purpose || rawCode,
                records: []
            };
        }
        dxDrugGroups[baseCode].records.push(dr);
    });

    Object.entries(dxDrugGroups).forEach(([baseCode, g]) => {
        findContinuousEpisodes(
            g.records,
            r => parseUwDate(r.treatmentStartDate),
            r => parseDosingDays(r.totalDosingDays, 1),
            30
        ).forEach(ep => {
            const epStartStr = formatLocalDate(ep.start);
            const epEndStr = formatLocalDate(ep.end);

            const covered = drug30d5y.find(d => {
                const dBase = String(d.dxCode || '').trim().toUpperCase().split('.')[0];
                return dBase === baseCode && d.startDate <= epEndStr && d.lastDate >= epStartStr;
            });

            const epRecords = g.records.filter(r => {
                const dStr = r.treatmentStartDate;
                return dStr >= epStartStr && dStr <= epEndStr;
            });
            const medNames = [];
            let epSensitiveTag = null;
            let epPurpose = '';
            const uniqHosp = [];

            epRecords.forEach(it => {
                if (it.shortMedName && !medNames.includes(it.shortMedName)) medNames.push(it.shortMedName);
                if (!epSensitiveTag) epSensitiveTag = detectUnderwritingSensitiveDrug(it);
                if (!epPurpose && it.purpose) epPurpose = it.purpose;
                const h = cleanHospitalDisplay(it.prescribingHospital || it.medicalCenter);
                if (!isPharmacyRecord({ medicalCenter: h }) && !uniqHosp.some(u => isSameHospital(u, h))) {
                    uniqHosp.push(h);
                }
            });

            if (covered) {
                if (ep.totalDays > covered.continuousDays) {
                    covered.continuousDays = ep.totalDays;
                    if (epStartStr < covered.startDate) covered.startDate = epStartStr;
                    if (epEndStr > covered.lastDate) covered.lastDate = epEndStr;
                    if (!covered.sensitiveTag && epSensitiveTag) covered.sensitiveTag = epSensitiveTag;
                }
                return;
            }

            const combinedMedName = medNames.length <= 2
                ? medNames.join('·')
                : `${medNames.slice(0, 2).join('·')} 외 ${medNames.length - 2}종`;

            drug30d5y.push({
                name: combinedMedName || '처방약(동일상병 합산)',
                purpose: epPurpose || g.dxName,
                dxCode: g.dxCode,
                dxName: g.dxName,
                sensitiveTag: epSensitiveTag,
                hospital: uniqHosp.slice(0, 2).join(', ') || cleanHospitalDisplay(ep.items[0]?.medicalCenter),
                continuousDays: ep.totalDays,
                startDate: epStartStr,
                lastDate: epEndStr
            });
        });
    });

    drug30d5y.sort((a, b) => b.lastDate.localeCompare(a.lastDate));

    const dxDrugEpisodeMap = new Map();
    drug30d5y.forEach(d => {
        const dxKey = (d.dxCode && d.dxCode !== '상병확인')
            ? d.dxCode
            : `SENS_${d.sensitiveTag || d.purpose}`;
        const existing = dxDrugEpisodeMap.get(dxKey);
        if (!existing) {
            dxDrugEpisodeMap.set(dxKey, {
                dxCode: d.dxCode,
                dxName: d.dxName,
                purpose: d.sensitiveTag || d.purpose,
                drugs: new Set([d.name]),
                maxDays: d.continuousDays,
                startDate: d.startDate,
                lastDate: d.lastDate,
                isSensitive: Boolean(d.sensitiveTag)
            });
        } else {
            existing.drugs.add(d.name);
            if (d.continuousDays > existing.maxDays) existing.maxDays = d.continuousDays;
            if (d.startDate < existing.startDate) existing.startDate = d.startDate;
            if (d.lastDate > existing.lastDate) existing.lastDate = d.lastDate;
            if (d.sensitiveTag) existing.isSensitive = true;
        }
    });

    const groupedDrug30ByDx = Array.from(dxDrugEpisodeMap.values())
        .map(g => {
            const drugArr = Array.from(g.drugs);
            const drugLabel = drugArr.length <= 2 ? drugArr.join('·') : `${drugArr.slice(0, 2).join('·')} 외 ${drugArr.length - 2}종`;
            return { ...g, drugLabel };
        })
        .sort((a, b) => b.lastDate.localeCompare(a.lastDate));

    // [4] 최근 5년 이내 11대 중대질병 (고혈압 + 당뇨병 약물 보완 탐지 포함)
    const critical11Defs = [
        { id: 'leukemia', label: '백혈병', regex: /^C9[1-5]/, indemnityOnly: false },
        { id: 'cancer', label: '암', regex: /^(C[0-9]{2}|D0[0-9])/, indemnityOnly: false },
        { id: 'htn', label: '고혈압', regex: /^I1[0-5]/, indemnityOnly: false, keywords: ['고혈압'] },
        { id: 'angina', label: '협심증', regex: /^I20/, indemnityOnly: false, keywords: ['협심증'] },
        { id: 'ami', label: '심근경색', regex: /^I2[1-3]/, indemnityOnly: false, keywords: ['심근경색'] },
        { id: 'valve', label: '심장판막증', regex: /^(I0[5-8]|I3[4-7])/, indemnityOnly: false, keywords: ['판막'] },
        { id: 'cirrhosis', label: '간경화증', regex: /^K74/, indemnityOnly: false, keywords: ['간경변', '간경화'] },
        { id: 'stroke', label: '뇌졸중증(뇌출혈·뇌경색)', regex: /^I6[0-4]/, indemnityOnly: false, keywords: ['뇌출혈', '뇌경색', '뇌졸중'] },
        { id: 'diabetes', label: '당뇨병', regex: /^E1[0-4]/, indemnityOnly: false, keywords: ['당뇨'] },
        { id: 'hiv', label: '에이즈 및 HIV보균', regex: /^(B2[0-4]|Z21)/, indemnityOnly: false },
        {
            id: 'anorectal',
            label: '직장·항문질환(실손만 해당)',
            regex: /^K6[0-2]/,
            indemnityOnly: true,
            keywords: ['치질', '치핵', '치루', '누공', '치열', '항문농양', '항문 농양', '직장탈출', '항문탈출', '항문출혈', '항문궤양']
        }
    ];

    const dis11General = [];
    const dis11IndemnityOnly = [];
    const seen11 = new Set();

    hospitalBasicList.forEach(b => {
        const dt = parseUwDate(b.treatmentStartDate);
        if (!dt || dt < d5y || dt > now) return;
        const plainCode = b.cleanCode.replace(/\./g, '');
        const dxName = b.cleanDxName;
        for (const def of critical11Defs) {
            const hit = def.regex.test(plainCode) || (Array.isArray(def.keywords) && def.keywords.some(k => dxName.includes(k)));
            if (hit) {
                const uniq = `${def.id}|${b.cleanCode}`;
                if (seen11.has(uniq)) break;
                seen11.add(uniq);
                const entry = {
                    treatmentStartDate: b.treatmentStartDate,
                    diseaseId: def.id,
                    diseaseCategory: def.label,
                    primaryDxCode: b.cleanCode,
                    primaryDxName: dxName,
                    medicalCenter: cleanHospitalDisplay(b.medicalCenter),
                    indemnityOnly: def.indemnityOnly
                };
                if (def.indemnityOnly) dis11IndemnityOnly.push(entry);
                else dis11General.push(entry);
                break;
            }
        }
    });

    if (!dis11General.some(d => d.diseaseId === 'htn')) {
        const htnDrug = dedupDrugList.find(dr => {
            const dt = parseUwDate(dr.treatmentStartDate);
            return dt && dt >= d5y && detectFiveMajorDrug(dr) === '혈압강하제';
        });
        if (htnDrug) {
            dis11General.push({
                treatmentStartDate: htnDrug.treatmentStartDate,
                diseaseId: 'htn',
                diseaseCategory: '고혈압(혈압약 확인)',
                primaryDxCode: (htnDrug.dxCode && htnDrug.dxCode !== '상병확인') ? htnDrug.dxCode : 'I10',
                primaryDxName: `${htnDrug.shortMedName} 처방`,
                medicalCenter: cleanHospitalDisplay(htnDrug.medicalCenter),
                indemnityOnly: false
            });
        }
    }

    if (!dis11General.some(d => d.diseaseId === 'diabetes')) {
        const dmDrug = dedupDrugList.find(dr => {
            const dt = parseUwDate(dr.treatmentStartDate);
            return dt && dt >= d5y && dr.purpose === '당뇨약';
        });
        if (dmDrug) {
            dis11General.push({
                treatmentStartDate: dmDrug.treatmentStartDate,
                diseaseId: 'diabetes',
                diseaseCategory: '당뇨병(당뇨약 확인)',
                primaryDxCode: (dmDrug.dxCode && dmDrug.dxCode !== '상병확인') ? dmDrug.dxCode : 'E11',
                primaryDxName: `${dmDrug.shortMedName} 처방`,
                medicalCenter: cleanHospitalDisplay(dmDrug.medicalCenter),
                indemnityOnly: false
            });
        }
    }

    // [5] 일반심사 숨은 리스크 태그
    const compactRiskBadges = [];
    const sensitiveLongDrugs = groupedDrug30ByDx.filter(g => g.isSensitive);
    if (sensitiveLongDrugs.length > 0) {
        compactRiskBadges.push(`인수주의 약물: ${sensitiveLongDrugs.map(s => `${s.purpose}(${s.drugLabel}, ${s.maxDays}일)`).join(' · ')}`);
    }
    const erVisits = hospitalBasicList.filter(b => b.diagDept.includes('응급'));
    if (erVisits.length >= 2) {
        compactRiskBadges.push(`5년 내 응급실 ${erVisits.length}회 (${erVisits[0].cleanCode} ${erVisits[0].cleanDxName} 등)`);
    }
    const suspGlaucoma = hospitalBasicList.find(b => /H40/.test(b.cleanCode) || b.cleanDxName.includes('녹내장'));
    if (suspGlaucoma) {
        compactRiskBadges.push(`의심소견: ${suspGlaucoma.cleanCode} ${suspGlaucoma.cleanDxName}(${shortYm(suspGlaucoma.treatmentStartDate)})`);
    }

    const stdPass = (
        !hasAny3m &&
        additionalRetest1y.length === 0 &&
        mergedHosp5y.length === 0 &&
        finalSurgList5y.length === 0 &&
        treat7d5y.length === 0 &&
        drug30d5y.length === 0 &&
        dis11General.length === 0
    );

    // [6] 유병자(간편심사 3/N/5) 경과기간 및 플랜 매칭
    const hosp3m = mergedHosp5y.filter(h => parseUwDate(h.endDate || h.treatmentStartDate) >= d3m);
    const retest3m = additionalRetest1y.filter(r => parseUwDate(r.treatmentStartDate) >= d3m && r.isMajor);
    const findings3m = hosp3m.length + surgeries3m.length + retest3m.length;

    const hasHospSurgIn = (sinceDate) =>
        mergedHosp5y.some(h => parseUwDate(h.endDate || h.treatmentStartDate) >= sinceDate) ||
        finalSurgList5y.some(s => parseUwDate(s.endDate || s.treatmentStartDate) >= sinceDate);

    const hs5y = hasHospSurgIn(d5y);
    const hs4y = hasHospSurgIn(d4y);
    const hs3y = hasHospSurgIn(d3y);
    const hs2y = hasHospSurgIn(d2y);
    const hs1y = hasHospSurgIn(d1y);

    const sixIds = new Set(['cancer', 'leukemia', 'angina', 'ami', 'valve', 'cirrhosis', 'stroke']);
    const dis6Items = dis11General.filter(d => sixIds.has(d.diseaseId));

    let simGrade = '3.5.5 가능';
    let simReasonShort = '3개월 소견 · 5년 입원/수술 · 6대질병 해당 없음 (※ 6~10년 무사고 시 3.6.5~3.10.5 검토 가능)';
    let simPass = true;

    if (findings3m > 0) {
        simGrade = '3개월 경과 확인';
        simReasonShort = '최근 3개월 내 입원·수술·정밀재검 존재 (치료종결 및 예외인수 보험사 확인)';
        simPass = false;
    } else if (dis6Items.length > 0) {
        simGrade = '3/N/5 고지심사';
        simReasonShort = `5년 내 6대 중대질병(${dis6Items.map(d => d.diseaseCategory).join(', ')}) 고지 심사 필요`;
        simPass = false;
    } else if (!hs5y) {
        simGrade = '3.5.5 무고지 가능';
        simPass = true;
    } else if (!hs4y) {
        simGrade = '3.4.5 / 3.3.5 가능';
        simReasonShort = '3.5.5는 5년내 입원·수술 고지심사(예외질환 확인) / 3.4.5·3.3.5는 만 4년 경과 무고지 가능';
        simPass = true;
    } else if (!hs3y) {
        simGrade = '3.3.5 / 3.2.5 가능';
        simReasonShort = '3.4.5 이상은 입원·수술 고지심사(예외질환 확인) / 3.3.5·3.2.5는 무고지 가능';
        simPass = true;
    } else if (!hs2y) {
        simGrade = '3.2.5 가능';
        simReasonShort = '3.3.5 이상은 입원·수술 고지심사(예외질환 확인) / 3.2.5는 무고지 가능';
        simPass = true;
    } else if (!hs1y) {
        simGrade = '3.1.5 가능';
        simReasonShort = '최근 1~2년 입원·수술 존재 → 예외인수 보험사 확인 또는 3.1.5 무고지 가능';
        simPass = true;
    } else {
        simGrade = '3.0.5 / 예외심사';
        simReasonShort = '최근 1년 내 입원·수술 존재 → 유병자 예외인수 보험사 확인 또는 3.0.5 검토';
        simPass = false;
    }

    const headlineVerdict = stdPass
        ? '건강체(표준체) 무고지 청약 가능 (※최근 3개월 미반영 내역만 재확인)'
        : (simPass && (mergedHosp5y.length > 0 || finalSurgList5y.length > 0 || sensitiveLongDrugs.length > 0 || drug30d5y.length >= 2))
            ? `간편심사 [${simGrade}] 유리 (예외인수 보험사 병행 검토)`
            : `건강체 고지심사 vs 간편심사 [${simGrade}] 비교 추천`;

    // [7] 카톡 전송용 실전 고지문 생성 (병원명 제외 + 완치/치료중 안전 표기)
    const calcYrsElapsed = (dStr) => {
        const dt = parseUwDate(dStr);
        if (!dt) return '';
        return `${((now - dt) / (86400000 * 365.25)).toFixed(1)}년 경과`;
    };

    const buildCleanKakaoTexts = (custName) => {
        const stdLines = [`[${custName}님 일반심사(건강체) 고지사항]`];

        if (!hasAny3m) {
            stdLines.push('■ 3개월 내 진료/검사/투약 : 전산 조회 내역 없음');
        } else {
            stdLines.push('■ 3개월 내 진료/검사/투약');
            episodes3m.forEach(ep => {
                stdLines.push(`- ${shortYm(ep.lastDate)} [${ep.code}] ${ep.name} : ${ep.isHosp ? '입원' : '통원'} ${ep.visitDays}일${ep.maxDrugDays ? ` · 투약 ${ep.maxDrugDays}일(${ep.drugSampleLabel})` : ''} (완치/치료중 확인)`);
            });
            surgeries3m.forEach(s => {
                stdLines.push(`- ${shortYm(s.treatmentStartDate)} [${s.dxCode && s.dxCode !== '-' ? s.dxCode : '수술'}] 수술(${conciseSurgName(s.codeName)})`);
            });
            specialDrugs3m.forEach(dr => {
                stdLines.push(`- [5대약물/${dr.specialCategory}] ${shortYm(dr.treatmentStartDate)} [${dr.dxCode}] ${dr.dxName} : ${dr.shortMedName} (${dr.totalDosingDays}일분)`);
            });
            standaloneDrugs3m.forEach(dr => {
                stdLines.push(`- ${shortYm(dr.treatmentStartDate)} [${dr.dxCode}] ${dr.dxName} : ${dr.shortMedName} (${dr.totalDosingDays}일분)`);
            });
        }

        if (additionalRetest1y.length === 0) {
            stdLines.push('■ 1년 내 추가/재검사 : 해당 없음');
        } else {
            stdLines.push('■ 1년 내 검사 내역');
            additionalRetest1y.forEach(ex => {
                stdLines.push(`- ${shortYm(ex.treatmentStartDate)} [${ex.dxCode}] ${ex.dxName} : ${ex.examSummary}`);
            });
        }

        if (mergedHosp5y.length === 0 && finalSurgList5y.length === 0) {
            stdLines.push('■ 5년 내 입원/수술 : 해당 없음');
        } else {
            stdLines.push('■ 5년 내 입원/수술');
            mergedHosp5y.forEach(h => {
                const matchS = finalSurgList5y.find(s => Math.abs((parseUwDate(s.treatmentStartDate) - parseUwDate(h.treatmentStartDate)) / 86400000) <= 14);
                stdLines.push(`- ${shortYm(h.treatmentStartDate)} [${h.cleanCode}] ${h.cleanDxName} : 입원 ${h.totalDays}일${matchS ? ` · 수술(${matchS.codeName})` : ''} (치료종결 여부 확인)`);
            });
            finalSurgList5y.forEach(s => {
                const already = mergedHosp5y.some(h => Math.abs((parseUwDate(s.treatmentStartDate) - parseUwDate(h.treatmentStartDate)) / 86400000) <= 14);
                if (!already) {
                    stdLines.push(`- ${shortYm(s.treatmentStartDate)} [${s.dxCode}] ${s.dxName || '수술'} : 수술(${s.codeName})`);
                }
            });
        }

        if (treat7d5y.length === 0 && groupedDrug30ByDx.length === 0) {
            stdLines.push('■ 5년 내 7일치료 / 30일투약 : 해당 없음');
        } else {
            if (treat7d5y.length > 0) {
                stdLines.push('■ 5년 내 계속 7일 이상 치료');
                treat7d5y.forEach(t => {
                    stdLines.push(`- ${shortYm(t.startDate)}~${shortYm(t.lastDate)} [${t.code}] ${t.name} : 총 ${t.continuousDays}일`);
                });
            }
            if (groupedDrug30ByDx.length > 0) {
                stdLines.push('■ 5년 내 계속 30일 이상 투약');
                groupedDrug30ByDx.forEach(g => {
                    stdLines.push(`- ${shortYm(g.startDate)}~${shortYm(g.lastDate)} [${g.dxCode}] ${g.dxName} : ${g.drugLabel} (${g.purpose}, 총 ${g.maxDays}일)`);
                });
            }
        }

        if (dis11General.length === 0 && dis11IndemnityOnly.length === 0) {
            stdLines.push('■ 5년 내 11대 중대질병 : 해당 없음');
        } else {
            stdLines.push('■ 5년 내 11대 중대질병');
            dis11General.forEach(d => stdLines.push(`- [${d.diseaseCategory}] ${shortYm(d.treatmentStartDate)} [${d.primaryDxCode}] ${d.primaryDxName}`));
            dis11IndemnityOnly.forEach(d => stdLines.push(`- [실손만 해당] ${shortYm(d.treatmentStartDate)} [${d.primaryDxCode}] ${d.primaryDxName}`));
        }
        stdLines.push('※ 심평원 반영 시차로 최근 1~3개월 내 미반영 병원·비급여 이력 및 완치 여부는 고객 확인 필수');

        const simLines = [`[${custName}님 간편심사(3/N/5) 고지사항]`];
        if (findings3m === 0) {
            if (episodes3m.length > 0) {
                const simple3mTxt = episodes3m.map(e => `${shortYm(e.lastDate)} [${e.code}] ${e.name} 통원 ${e.visitDays}일`).join(', ');
                simLines.push(`■ 3개월 내 입원·수술·추가검사 소견 : 해당 없음\n  (※ 참고 단순외래: ${simple3mTxt})`);
            } else {
                simLines.push('■ 3개월 내 입원·수술·추가검사 소견 : 전산 조회 내역 없음');
            }
        } else {
            simLines.push('■ 3개월 내 입원·수술·추가검사 소견');
            hosp3m.forEach(h => simLines.push(`- ${shortYm(h.treatmentStartDate)} [${h.cleanCode}] ${h.cleanDxName} : 입원 ${h.totalDays}일`));
            surgeries3m.forEach(s => {
                simLines.push(`- ${shortYm(s.treatmentStartDate)} [${s.dxCode && s.dxCode !== '-' ? s.dxCode : '수술'}] 수술(${conciseSurgName(s.codeName)})`);
            });
            retest3m.forEach(r => simLines.push(`- ${shortYm(r.treatmentStartDate)} [${r.dxCode}] ${r.dxName} : ${r.examSummary}`));
        }

        if (mergedHosp5y.length === 0 && finalSurgList5y.length === 0) {
            simLines.push('■ 5년 내 입원/수술 : 해당 없음');
        } else {
            simLines.push('■ 5년 내 입원/수술 이력 (3/N/5 플랜별 고지대상)');
            mergedHosp5y.forEach(h => {
                const matchS = finalSurgList5y.find(s => Math.abs((parseUwDate(s.treatmentStartDate) - parseUwDate(h.treatmentStartDate)) / 86400000) <= 14);
                simLines.push(`- ${shortYm(h.treatmentStartDate)} (${calcYrsElapsed(h.endDate || h.treatmentStartDate)}) [${h.cleanCode}] ${h.cleanDxName} : 입원 ${h.totalDays}일${matchS ? ` · 수술(${matchS.codeName})` : ''} (완치/치료중 확인)`);
            });
            finalSurgList5y.forEach(s => {
                const already = mergedHosp5y.some(h => Math.abs((parseUwDate(s.treatmentStartDate) - parseUwDate(h.treatmentStartDate)) / 86400000) <= 14);
                if (!already) {
                    simLines.push(`- ${shortYm(s.treatmentStartDate)} (${calcYrsElapsed(s.endDate || s.treatmentStartDate)}) [${s.dxCode}] ${s.dxName || '수술'} : 수술(${s.codeName})`);
                }
            });
        }

        if (dis6Items.length === 0) {
            simLines.push('■ 5년 내 6대 중대질병(암·뇌졸중·협심증·심근경색·판막증·간경화) : 해당 없음');
        } else {
            simLines.push('■ 5년 내 6대 중대질병');
            dis6Items.forEach(d => simLines.push(`- [${d.diseaseCategory}] ${shortYm(d.treatmentStartDate)} [${d.primaryDxCode}] ${d.primaryDxName}`));
        }
        simLines.push(`▶ 심사 가이드 : ${simReasonShort}`);
        simLines.push('※ 심평원 반영 시차로 최근 1~3개월 내 미반영 병원 이력 및 완치 여부는 고객 확인 필수');

        return {
            stdText: stdLines.join('\n'),
            simText: simLines.join('\n')
        };
    };

    const dentureItems = [];
    const cavityItems = [];
    const perioItems = [];
    const allDentalVisits5y = [];
    const seenDentureKeys = new Set();
    const seenCavityKeys = new Set();
    const seenPerioKeys = new Set();

    // 치과 방문별 세부 처치명 맵 (5년 전체 치과 방문 이력에 처치 내용 함께 표기)
    const dentalProcNoise = /진찰료|초진|재진|방사선|촬영|파노라마|치근단|마취|전달마취|침윤마취|관리료|안전관리|소독|세척|가산|후처치/i;
    const dentalProcMap = new Map();
    detailList.forEach(d => {
        if (!isDentalItem(d)) return;
        const pKey = `${d.treatmentStartDate}|${hospitalMatchKey(d.medicalCenter)}`;
        const cname = String(d.codeName || '').trim();
        if (!cname || cname === '-' || dentalProcNoise.test(cname)) return;
        if (!dentalProcMap.has(pKey)) dentalProcMap.set(pKey, []);
        const arr = dentalProcMap.get(pKey);
        if (!arr.includes(cname)) arr.push(cname);
    });

    hospitalBasicList.forEach(b => {
        const dt = parseUwDate(b.treatmentStartDate);
        const plainCode = b.cleanCode.replace(/\./g, '');
        const dxName = String(b.cleanDxName || '');

        if (dt && dt >= d5y && dt <= now && isDentalItem(b)) {
            const pKey = `${b.treatmentStartDate}|${hospitalMatchKey(b.medicalCenter)}`;
            const procs = dentalProcMap.get(pKey) || [];
            allDentalVisits5y.push({
                ...b,
                procSummary: procs.slice(0, 3).join(', ')
            });
        }

        if (/틀니|의치/.test(dxName)) {
            const dKey = `${b.treatmentStartDate}|${hospitalMatchKey(b.medicalCenter)}`;
            if (!seenDentureKeys.has(dKey)) {
                seenDentureKeys.add(dKey);
                dentureItems.push({ ...b, displayTitle: `[${b.cleanCode}] ${dxName}` });
            }
        }

        if (dt && dt >= d1y && dt <= now) {
            const isCavity = plainCode.startsWith('K02') || /우식|충치/.test(dxName);
            const isNerve = !isCavity && (plainCode.startsWith('K04') || /치수염|근관|신경치료/.test(dxName));
            if (isCavity || isNerve) {
                const cKey = `${b.treatmentStartDate}|${hospitalMatchKey(b.medicalCenter)}|${plainCode || dxName}`;
                if (!seenCavityKeys.has(cKey)) {
                    seenCavityKeys.add(cKey);
                    cavityItems.push({
                        ...b,
                        cavityType: isCavity ? '1년내 충치' : '1년내 신경치료(치수)'
                    });
                }
            }
        }

        // 치아상실(K08.1 등) 상병으로 5년 내 기록된 경우 치주·발치 항목에도 보완 포함
        if (dt && dt >= d5y && dt <= now && (plainCode.startsWith('K081') || /치아의?\s*상실|치아상실/.test(dxName))) {
            const pKey = `${b.treatmentStartDate}|${hospitalMatchKey(b.medicalCenter)}|${plainCode || dxName}`;
            if (!seenPerioKeys.has(pKey)) {
                seenPerioKeys.add(pKey);
                perioItems.push({
                    treatmentStartDate: b.treatmentStartDate,
                    medicalCenter: b.medicalCenter,
                    codeName: `[${b.cleanCode}] ${dxName}`,
                    perioType: '치아상실'
                });
            }
        }
    });

    detailList.forEach(d => {
        const dt = parseUwDate(d.treatmentStartDate);
        if (!dt || dt < d5y || dt > now) return;
        const codeNm = String(d.codeName || '').trim();
        const combo = `${codeNm} ${d.medicalDetails || ''}`;

        // 틀니·의치 세부 처치 보완 탐지
        if (/완전틀니|부분틀니|국소의치|총의치|레진상.*틀니|금속상.*틀니/.test(combo)) {
            const dKey = `${d.treatmentStartDate}|${hospitalMatchKey(d.medicalCenter)}`;
            if (!seenDentureKeys.has(dKey)) {
                seenDentureKeys.add(dKey);
                dentureItems.push({
                    treatmentStartDate: d.treatmentStartDate,
                    medicalCenter: d.medicalCenter,
                    cleanCode: '틀니',
                    cleanDxName: codeNm,
                    displayTitle: codeNm
                });
            }
        }

        // 최근 5년 치주수술 및 발치 (단순 발치술·난발치·매복치 발치 포함!)
        const perioExclude = /후처치|소독|세척|단순처치|치석제거|스케일링|방사선|촬영|파노라마|진찰|마취|관리료|드레싱/i;
        const isExtract = /발치|난발치|매복치/.test(codeNm);
        const isPerioSurg = /치주소파|치은박리|치근활택|치은절제|치관확장|치조골성형|구강내소염수술|치주.*수술|치근단절제|치아재식|임플란트/.test(combo);
        if (!perioExclude.test(codeNm) && (isExtract || isPerioSurg)) {
            const pKey = `${d.treatmentStartDate}|${hospitalMatchKey(d.medicalCenter)}|${codeNm}`;
            if (!seenPerioKeys.has(pKey)) {
                seenPerioKeys.add(pKey);
                perioItems.push({
                    ...d,
                    perioType: isExtract ? '발치' : '치주수술'
                });
            }
        }
    });

    dentureItems.sort((a, b) => b.treatmentStartDate.localeCompare(a.treatmentStartDate));
    cavityItems.sort((a, b) => b.treatmentStartDate.localeCompare(a.treatmentStartDate));
    perioItems.sort((a, b) => b.treatmentStartDate.localeCompare(a.treatmentStartDate));
    allDentalVisits5y.sort((a, b) => b.treatmentStartDate.localeCompare(a.treatmentStartDate));

    return {
        headlineVerdict,
        compactRiskBadges,
        groupedDrug30ByDx,
        buildCleanKakaoTexts,
        stdEval: {
            pass: stdPass,
            hasAny3m,
            total3mCount,
            episodes3m,
            surgeries3m,
            exams3m,
            drugs3m,
            standaloneDrugs3m,
            specialDrugs3m,
            items1y: additionalRetest1y,
            followup1y: routineFollowup1y,
            hospItems5y: mergedHosp5y,
            surgItems5y: finalSurgList5y,
            treat7dItems: treat7d5y,
            drug30dItems: drug30d5y,
            dis11Items: dis11General,
            dis11IndemnityOnly
        },
        simEval: {
            pass: simPass,
            grade: simGrade,
            desc: simReasonShort,
            findings3m,
            hospSurg5y: mergedHosp5y.length + finalSurgList5y.length,
            dis6Items,
            hospItems5y: mergedHosp5y,
            surgItems5y: finalSurgList5y,
            hosp3m,
            surg3m: surgeries3m,
            retest3m
        },
        denEval: { dentureItems, cavityItems, perioItems, allDentalVisits5y }
    };
}

function copyUwText(mode) {
    const text = mode === 'simple' ? (window._copyTextSimple || '') : (window._copyTextStandard || '');
    if (!text) {
        notifyUser('먼저 심사 완료된 고객 리포트를 열어주세요.', 'warning');
        return;
    }
    copyTextSafe(text).then(() => {
        notifyUser(`${mode === 'simple' ? '간편심사(3/N/5) 고지문' : '일반심사 고지문'}이 복사되었습니다!`, 'success');
    }).catch(err => notifyUser('복사 실패: ' + err.message, 'error'));
}

// ========================================================
// 5. 초심플 3단 요약 브리핑, AI 캐시 연동 및 유병자 예외질환 2줄 결론 UI
// ========================================================
function renderExecutiveActionBoard(fullEval, aiData = null, counts = {}) {
    const board = document.getElementById('uwExecutiveBoard');
    if (!board) return;

    const { stdEval, simEval, headlineVerdict, compactRiskBadges, groupedDrug30ByDx } = fullEval;
    const finalTitle = aiData?.finalHeadline || headlineVerdict;
    const finalWhy = aiData?.whyThisTrack || simEval.desc;
    const medCnt = counts.medCount ?? (window._currentHospitalVisitList || []).length;
    const drugCnt = counts.drugCount ?? (window._currentDrugList || []).length;
    const cnt5yAll = stdEval.hospItems5y.length + stdEval.surgItems5y.length + stdEval.treat7dItems.length + groupedDrug30ByDx.length;

    const makePassChip = (txt = '해당 없음') =>
        `<span class="exec-chip" style="background:#ecfdf5; border-color:#bbf7d0; color:#047857;">✓ ${escapeSafeHtml(txt)}</span>`;

    const chips3m1y = [];
    stdEval.episodes3m.forEach(ep => {
        chips3m1y.push(`<span class="exec-chip"><span class="uw-badge b-Visit3m">3개월</span> ${escapeSafeHtml(shortYm(ep.lastDate))} <b>[${escapeSafeHtml(ep.code)}]</b> ${escapeSafeHtml(ep.name)} · ${ep.isHosp ? '입원' : '통원'} ${ep.visitDays}일</span>`);
    });
    stdEval.specialDrugs3m.forEach(dr => {
        chips3m1y.push(`<span class="exec-chip"><span class="uw-badge b-special">5대약물</span> ${escapeSafeHtml(dr.specialCategory)} · ${escapeSafeHtml(dr.shortMedName)} (${dr.totalDosingDays}일)</span>`);
    });
    stdEval.items1y.forEach(ex => {
        chips3m1y.push(`<span class="exec-chip"><span class="uw-badge b-treat7">1년검사</span> ${escapeSafeHtml(shortYm(ex.treatmentStartDate))} <b>[${escapeSafeHtml(ex.dxCode)}]</b> ${escapeSafeHtml(ex.dxName)}</span>`);
    });
    if (chips3m1y.length === 0) chips3m1y.push(makePassChip('3개월 진료·1년 추가검사 없음'));

    const chipsHospSurg = [];
    stdEval.hospItems5y.forEach(h => {
        chipsHospSurg.push(`<span class="exec-chip"><span class="uw-badge b-hosp">입원 ${h.totalDays}일</span> ${escapeSafeHtml(shortYm(h.treatmentStartDate))} <b>[${escapeSafeHtml(h.cleanCode)}]</b> ${escapeSafeHtml(h.cleanDxName)}</span>`);
    });
    stdEval.surgItems5y.forEach(s => {
        chipsHospSurg.push(`<span class="exec-chip"><span class="uw-badge b-surg">수술</span> ${escapeSafeHtml(shortYm(s.treatmentStartDate))} ${s.dxCode !== '-' ? `<b>[${escapeSafeHtml(s.dxCode)}]</b> ` : ''}${escapeSafeHtml(s.codeName)}</span>`);
    });
    if (chipsHospSurg.length === 0) chipsHospSurg.push(makePassChip('5년 내 입원·수술 없음'));

    const chipsLong = [];
    stdEval.treat7dItems.forEach(t => {
        chipsLong.push(`<span class="exec-chip"><span class="uw-badge b-treat7">7일치료</span> ${escapeSafeHtml(shortYm(t.startDate))} <b>[${escapeSafeHtml(t.code)}]</b> ${escapeSafeHtml(t.name)} (${t.continuousDays}일)</span>`);
    });
    groupedDrug30ByDx.forEach(g => {
        const badgeCls = g.isSensitive ? 'b-special' : 'b-drug30';
        chipsLong.push(`<span class="exec-chip"><span class="uw-badge ${badgeCls}">30일투약</span> <b>[${escapeSafeHtml(g.dxCode)}]</b> ${escapeSafeHtml(g.dxName)} (${g.maxDays}일)</span>`);
    });
    if (chipsLong.length === 0) chipsLong.push(makePassChip('7일 치료·30일 투약 없음'));

    const chips11Dis = [];
    stdEval.dis11Items.forEach(d => {
        chips11Dis.push(`<span class="exec-chip"><span class="uw-badge b-hosp">${escapeSafeHtml(d.diseaseCategory)}</span> ${escapeSafeHtml(shortYm(d.treatmentStartDate))} <b>[${escapeSafeHtml(d.primaryDxCode)}]</b> ${escapeSafeHtml(d.primaryDxName)}</span>`);
    });
    stdEval.dis11IndemnityOnly.forEach(d => {
        chips11Dis.push(`<span class="exec-chip"><span class="uw-badge b-indem">실손만</span> ${escapeSafeHtml(shortYm(d.treatmentStartDate))} <b>[${escapeSafeHtml(d.primaryDxCode)}]</b> ${escapeSafeHtml(d.primaryDxName)}</span>`);
    });
    if (chips11Dis.length === 0) chips11Dis.push(makePassChip('11대 중대질병 없음'));

    const recTrack = simEval.pass && !stdEval.pass ? simEval.grade : (stdEval.pass ? '건강체(표준체)' : simEval.grade);

    board.innerHTML = `
        <!-- 1단: 핵심 결론 + 4대 수치 1줄 스트립 -->
        <div class="verdict-hero-card">
            <div class="verdict-top-label">
                <span class="verdict-track-pill">추천 트랙 · ${escapeSafeHtml(recTrack)}</span>
            </div>
            <div class="verdict-headline" id="execVerdictTitle">${escapeSafeHtml(finalTitle)}</div>
            <div class="verdict-reason" id="execVerdictReason">${escapeSafeHtml(finalWhy)}</div>

            ${compactRiskBadges.length > 0 ? `
                <div class="verdict-risk-note">
                    <span>⚠️ 참고:</span>
                    ${compactRiskBadges.map(b => `<span>· ${escapeSafeHtml(b)}</span>`).join('')}
                </div>
            ` : ''}

            <div class="kpi-inline-strip">
                <div class="kpi-inline-item" onclick="switchMainTab('tabStandard')">
                    <div class="kpi-inline-label"><span>건강체 (일반)</span><span>→</span></div>
                    <div class="kpi-inline-val" style="color:${stdEval.pass ? '#047857' : '#dc2626'};">${stdEval.pass ? '표준체 가능' : '고지 필요'}</div>
                    <div class="kpi-inline-sub">3개월 ${stdEval.hasAny3m ? stdEval.total3mCount + '건' : '없음'} · 5년 ${cnt5yAll}건</div>
                </div>
                <div class="kpi-inline-item" onclick="switchMainTab('tabSimple')">
                    <div class="kpi-inline-label"><span>유병자 (간편)</span><span>→</span></div>
                    <div class="kpi-inline-val" style="color:${simEval.pass ? '#047857' : '#dc2626'};">${escapeSafeHtml(simEval.grade)}</div>
                    <div class="kpi-inline-sub">입원·수술 ${simEval.hospSurg5y}건 · 6대질병 ${simEval.dis6Items.length}건</div>
                </div>
                <div class="kpi-inline-item" onclick="switchMainTab('tabAllMedical')">
                    <div class="kpi-inline-label"><span>전체 진료</span><span>→</span></div>
                    <div class="kpi-inline-val">${medCnt}건</div>
                    <div class="kpi-inline-sub">1년 검사 ${stdEval.items1y.length + stdEval.followup1y.length}회</div>
                </div>
                <div class="kpi-inline-item" onclick="switchMainTab('tabAllDrugs')">
                    <div class="kpi-inline-label"><span>전체 투약</span><span>→</span></div>
                    <div class="kpi-inline-val">${drugCnt}건</div>
                    <div class="kpi-inline-sub">30일+ 투약 ${groupedDrug30ByDx.length}건</div>
                </div>
            </div>
        </div>

        <!-- 2단: 유병자 예외질환 2줄 결론 카드 (경과 충족 회사 있을 때만 표시 · PDF 제외) -->
        <div id="uwExceptionSummarySlot" class="no-print" style="display:none;"></div>

        <!-- 3단: 계약전 알릴의무 4대 요약 -->
        <div class="simple-4check-card">
            <div class="simple-4check-title">계약전 알릴의무 4대 핵심 요약</div>
            <div class="exec-grid-checklist">
                <div class="exec-check-item">
                    <div class="exec-check-top">
                        <span class="exec-check-title">1. 최근 3개월 진료·투약 & 1년 검사</span>
                        <span class="point-tag ${(stdEval.hasAny3m || stdEval.items1y.length > 0) ? 'tag-warn' : 'tag-pass'}">${(stdEval.hasAny3m || stdEval.items1y.length > 0) ? '고지 확인' : '없음'}</span>
                    </div>
                    <div class="exec-chip-list">${chips3m1y.join('')}</div>
                </div>

                <div class="exec-check-item">
                    <div class="exec-check-top">
                        <span class="exec-check-title">2. 최근 5년 입원 · 수술</span>
                        <span class="point-tag ${(stdEval.hospItems5y.length + stdEval.surgItems5y.length) > 0 ? 'tag-warn' : 'tag-pass'}">${(stdEval.hospItems5y.length + stdEval.surgItems5y.length) > 0 ? `총 ${stdEval.hospItems5y.length + stdEval.surgItems5y.length}건` : '없음'}</span>
                    </div>
                    <div class="exec-chip-list">${chipsHospSurg.join('')}</div>
                </div>

                <div class="exec-check-item">
                    <div class="exec-check-top">
                        <span class="exec-check-title">3. 5년 계속 7일치료 · 30일투약</span>
                        <span class="point-tag ${(stdEval.treat7dItems.length + groupedDrug30ByDx.length) > 0 ? 'tag-warn' : 'tag-pass'}">${(stdEval.treat7dItems.length + groupedDrug30ByDx.length) > 0 ? '일반심사 고지' : '없음'}</span>
                    </div>
                    <div class="exec-chip-list">${chipsLong.join('')}</div>
                </div>

                <div class="exec-check-item">
                    <div class="exec-check-top">
                        <span class="exec-check-title">4. 5년 11대 중대질병</span>
                        <span class="point-tag ${stdEval.dis11Items.length > 0 ? 'tag-warn' : 'tag-pass'}">${stdEval.dis11Items.length > 0 ? '고지 필수' : '없음'}</span>
                    </div>
                    <div class="exec-chip-list">${chips11Dis.join('')}</div>
                </div>
            </div>
        </div>
    `;
}

function applyAiBriefingToHero(ai, payload) {
    const stdStatus = document.getElementById('aiStdStatus');
    const stdSummary = document.getElementById('aiStdSummary');
    const stdDetails = document.getElementById('aiStdDetails');
    const simStatus = document.getElementById('aiSimStatus');
    const simSummary = document.getElementById('aiSimSummary');
    const simDetails = document.getElementById('aiSimDetails');

    if (ai && ai.finalHeadline) {
        const execTitle = document.getElementById('execVerdictTitle');
        if (execTitle) execTitle.innerText = ai.finalHeadline;
    }
    if (ai && ai.whyThisTrack) {
        const execReason = document.getElementById('execVerdictReason');
        if (execReason) execReason.innerText = ai.whyThisTrack;
    }

    if (stdStatus) {
        stdStatus.className = payload.standard.pass ? 'point-tag tag-pass' : 'point-tag tag-warn';
        stdStatus.innerText = payload.standard.pass ? '표준체 가능' : '고지 필요';
    }
    if (simStatus) {
        simStatus.className = payload.simple.pass ? 'point-tag tag-pass' : 'point-tag tag-warn';
        simStatus.innerText = payload.simple.grade;
    }
    if (stdSummary && ai.standardSummary) stdSummary.innerText = ai.standardSummary;
    if (stdDetails) {
        const detailLines = [
            ai.threeMonthsNote ? `<div>• <b>[최근 3개월]:</b> ${escapeSafeHtml(ai.threeMonthsNote)}</div>` : '',
            ai.oneYearNote ? `<div>• <b>[최근 1년]:</b> ${escapeSafeHtml(ai.oneYearNote)}</div>` : '',
            ai.fiveYearsNote ? `<div>• <b>[최근 5년]:</b> ${escapeSafeHtml(ai.fiveYearsNote)}</div>` : ''
        ].filter(Boolean).join('');
        if (detailLines) {
            stdDetails.style.display = 'block';
            stdDetails.innerHTML = detailLines;
        }
    }
    if (simSummary && ai.simpleSummary) simSummary.innerText = ai.simpleSummary;
    if (simDetails) {
        const plans = Array.isArray(ai.simpleCandidatePlans) && ai.simpleCandidatePlans.length > 0
            ? ai.simpleCandidatePlans.map(escapeSafeHtml).join(' / ')
            : escapeSafeHtml(payload.simple.grade);
        const disTxt = Array.isArray(ai.simpleDisclosureDiseases) && ai.simpleDisclosureDiseases.length > 0
            ? ai.simpleDisclosureDiseases.map(escapeSafeHtml).join(', ')
            : '선택 플랜 기준 별도 고지 질환 없음';
        simDetails.style.display = 'block';
        simDetails.innerHTML = `
            <div>• <b>검토 가능 상품군:</b> <span style="color:#047857; font-weight:800;">${plans}</span></div>
            <div>• <b>청약 고지 포인트:</b> <span style="color:#dc2626; font-weight:700;">${disTxt}</span></div>
        `;
    }
}

async function requestAiUnderwritingBriefing(payload, options = {}) {
    if (options.cachedAiResult) {
        applyAiBriefingToHero(options.cachedAiResult, payload);
        return;
    }

    const stdStatus = document.getElementById('aiStdStatus');
    const simStatus = document.getElementById('aiSimStatus');
    if (stdStatus) { stdStatus.className = 'point-tag tag-pass'; stdStatus.innerText = 'AI 요약 중...'; }
    if (simStatus) { simStatus.className = 'point-tag tag-pass'; simStatus.innerText = 'AI 분석 중...'; }

    try {
        const res = await callUnderwritingApi({
            action: 'ai_analyze',
            requestId: options.requestId || null,
            analysisPayload: payload
        });
        applyAiBriefingToHero(res.aiResult || {}, payload);
    } catch (err) {
        if (stdStatus) {
            stdStatus.className = payload.standard.pass ? 'point-tag tag-pass' : 'point-tag tag-warn';
            stdStatus.innerText = payload.standard.pass ? '표준체 가능' : '고지 확인';
        }
        if (simStatus) simStatus.innerText = payload.simple.grade;
    }
}

// ========================================================
// 5-2. 유병자(간편심사) 예외질환 2줄 결론 UI (고객 경과기간 자동 대조)
// ========================================================
function makeExcItemKey(code, name) {
    const c = String(code || '').trim().toUpperCase().replace(/\./g, '');
    const n = String(name || '').trim().replace(/\s+/g, '');
    return `${c || 'NOCODE'}|${n}`;
}

function formatElapsedHuman(days) {
    if (typeof days !== 'number' || isNaN(days) || days < 0) return '';
    if (days < 30) return `${days}일 경과`;
    const months = Math.floor(days / 30);
    if (months < 12) return `${months}개월 경과`;
    const yrs = Math.floor(months / 12);
    const remM = months % 12;
    return remM > 0 ? `${yrs}년 ${remM}개월 경과` : `${yrs}년 경과`;
}

function collectSimpleDisclosureItemsForException(simEval) {
    const now = new Date();
    const map = new Map();
    const pushOne = (code, name, catLabel, refDateStr, detailTag, hasHospOrSurg) => {
        const cleanC = (code && code !== '-' && code !== '상병확인') ? String(code).trim() : '';
        const cleanN = String(name || '').trim();
        if (!cleanC && cleanN.length < 2) return;
        const key = makeExcItemKey(cleanC, cleanN);
        const dt = parseUwDate(refDateStr);
        const elapsedDays = dt ? Math.max(0, Math.round((now - dt) / 86400000)) : null;
        const elapsedText = elapsedDays !== null ? formatElapsedHuman(elapsedDays) : '';
        const metaLabel = [detailTag, elapsedText].filter(Boolean).join(' · ');

        // 같은 질병이 여러 번 잡히면 가장 최근(경과일수가 짧은) 건을 보수적으로 기준으로 사용
        const prev = map.get(key);
        if (!prev || (elapsedDays !== null && (prev.elapsedDays === null || elapsedDays < prev.elapsedDays))) {
            map.set(key, {
                key,
                code: cleanC,
                name: cleanN,
                catLabel,
                elapsedDays,
                metaLabel: metaLabel || catLabel,
                hasHospOrSurg: Boolean(hasHospOrSurg)
            });
        }
    };

    (simEval.hosp3m || []).forEach(h => pushOne(h.cleanCode, h.cleanDxName, '3개월 입원', h.endDate || h.treatmentStartDate, `입원 ${h.totalDays}일`, true));
    (simEval.surg3m || []).forEach(s => pushOne(s.dxCode, s.dxName || conciseSurgName(s.codeName), '3개월 수술', s.treatmentStartDate, '수술', true));
    (simEval.retest3m || []).forEach(r => pushOne(r.dxCode, r.dxName, '3개월 재검', r.treatmentStartDate, '정밀검사', false));
    (simEval.hospItems5y || []).forEach(h => pushOne(h.cleanCode, h.cleanDxName, '5년 입원', h.endDate || h.treatmentStartDate, `입원 ${h.totalDays}일`, true));
    (simEval.surgItems5y || []).forEach(s => pushOne(s.dxCode, s.dxName || s.codeName, '5년 수술', s.endDate || s.treatmentStartDate, '수술', true));
    (simEval.dis6Items || []).forEach(d => pushOne(d.primaryDxCode, d.primaryDxName, '6대 질병', d.treatmentStartDate, d.diseaseCategory, true));

    return Array.from(map.values());
}

async function requestExceptionDiseaseLookup(simEval) {
    const seq = ++window._excLookupSeq;
    const statusBadge = document.getElementById('simExcStatusBadge');
    const summarySlot = document.getElementById('uwExceptionSummarySlot');

    window._currentExcState = {
        available: false,
        sourceDate: '',
        results: {},
        insurerSummary: [],
        queriedItems: []
    };
    if (summarySlot) { summarySlot.style.display = 'none'; summarySlot.innerHTML = ''; }
    if (statusBadge) statusBadge.innerText = '';

    const items = collectSimpleDisclosureItemsForException(simEval);
    if (items.length === 0) return;

    if (statusBadge) statusBadge.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> 예외인수 보험사 대조 중...';

    try {
        const res = await callUnderwritingApi({
            action: 'uw_lookup_exceptions',
            items: items.map(i => ({
                key: i.key,
                code: i.code,
                name: i.name,
                elapsedDays: i.elapsedDays,
                hasHospOrSurg: i.hasHospOrSurg
            }))
        });
        if (seq !== window._excLookupSeq) return;

        if (!res || !res.available) {
            if (statusBadge) statusBadge.innerText = '';
            return;
        }

        window._currentExcState = {
            available: true,
            sourceDate: res.sourceDate || '2026-12-04',
            results: res.results || {},
            insurerSummary: Array.isArray(res.insurerSummary) ? res.insurerSummary : [],
            queriedItems: items
        };

        injectExceptionBadgesIntoSimpleTable();
        renderExceptionSummaryStrip();

        const eligibleCnt = items.filter(it => (window._currentExcState.results[it.key]?.eligibleInsurers || 0) > 0).length;
        if (statusBadge) {
            statusBadge.innerText = eligibleCnt > 0
                ? `💡 경과 충족 예외보험사 자동 대조 완료 (${window._currentExcState.sourceDate} 기준)`
                : '';
        }
    } catch (err) {
        if (seq !== window._excLookupSeq) return;
        if (statusBadge) statusBadge.innerText = '';
    }
}

// 질병 1건에 대한 초직관 2줄 결론 블록 HTML (전담보 가능 / 일부 담보 제한 — 회사 클릭 시 단건 상세 팝업!)
function buildTwoLineConclusionHtml(itemMeta, itemRes, options = {}) {
    const insurers = itemRes?.insurers || [];
    const fullList = insurers.filter(i => i.tier === 'full');
    const limitedList = insurers.filter(i => i.tier === 'limited');
    const waitingCnt = insurers.filter(i => i.tier === 'waiting').length;
    const silsonCnt = insurers.filter(i => i.rules.some(r => r.isSilsonOnly)).length;
    const safeKey = escapeSafeHtml(itemMeta.key);

    if (fullList.length === 0 && limitedList.length === 0) {
        const subMsg = waitingCnt > 0
            ? `예외 기준표에 등록된 ${waitingCnt}개사 모두 현재 경과기간 미달 상태입니다.`
            : (silsonCnt > 0 ? `건강보험 예외는 없으나 유병자실손 예외 ${silsonCnt}개사가 있습니다.` : '현재 조건을 충족하는 예외인수 보험사가 없습니다.');
        return `<div style="font-size:12px; color:#64748b; padding:4px 0;">${subMsg}</div>`;
    }

    const fullHtml = fullList.length > 0 ? `
        <div class="exc-tier-line">
            <span class="exc-tier-label full">✅ 전담보 가능 (${fullList.length})</span>
            <div class="exc-tier-pills">
                ${fullList.map(ins => `
                    <button type="button" class="exc-co-pill full" data-exckey="${safeKey}" data-insurer="${escapeSafeHtml(ins.insurer)}" onclick="openSingleInsurerExcModal(this)">
                        ${escapeSafeHtml(ins.insurer)}
                    </button>
                `).join('')}
            </div>
        </div>
    ` : '';

    const limitedHtml = limitedList.length > 0 ? `
        <div class="exc-tier-line">
            <span class="exc-tier-label limited">⚠️ 일부 담보 제한 (${limitedList.length})</span>
            <div class="exc-tier-pills">
                ${limitedList.map(ins => `
                    <button type="button" class="exc-co-pill limited" data-exckey="${safeKey}" data-insurer="${escapeSafeHtml(ins.insurer)}" onclick="openSingleInsurerExcModal(this)">
                        ${escapeSafeHtml(ins.insurer)} <small>(${escapeSafeHtml(ins.shortRestriction || '제한확인')})</small>
                    </button>
                `).join('')}
            </div>
        </div>
    ` : '';

    const extraHints = [];
    if (waitingCnt > 0) extraHints.push(`경과 미달 ${waitingCnt}개사 제외됨`);
    if (silsonCnt > 0) extraHints.push(`유병자실손 별도 ${silsonCnt}개사`);

    return `
        ${fullHtml}
        ${limitedHtml}
        ${options.showHintLine && extraHints.length > 0 ? `<div style="margin-top:7px; font-size:11px; color:#94a3b8;">${extraHints.join(' · ')} · 회사명을 누르면 상세 조건 1줄이 열립니다.</div>` : ''}
    `;
}

function buildExcRulesTableHtml(insurers, filterType = 'all') {
    const filtered = (insurers || []).filter(ins => {
        if (filterType === 'sonbo') return ins.insurerType === '손보' && !ins.isSilsonOnlyAll;
        if (filterType === 'saengbo') return ins.insurerType === '생보' && !ins.isSilsonOnlyAll;
        if (filterType === 'silson') return ins.rules.some(r => r.isSilsonOnly);
        return true;
    });

    if (filtered.length === 0) {
        return `<div style="padding:14px; text-align:center; font-size:12px; color:#64748b;">해당 조건의 보험사가 없습니다.</div>`;
    }

    const rowsHtml = [];
    filtered.forEach(ins => {
        const visibleRules = filterType === 'silson'
            ? ins.rules.filter(r => r.isSilsonOnly)
            : (filterType === 'sonbo' || filterType === 'saengbo' ? ins.rules.filter(r => !r.isSilsonOnly) : ins.rules);

        visibleRules.forEach((rule, idx) => {
            const silsonTag = rule.isSilsonOnly ? `<span class="exc-silson-tag">유병자실손</span>` : '';
            const warnTag = rule.hasRestriction ? `<span class="exc-warn-tag">제한확인</span>` : '';
            const metTag = rule.elapsedMet
                ? `<span style="color:#047857; font-weight:800;">${escapeSafeHtml(rule.minElapsed)} ✓</span>`
                : `<span style="color:#94a3b8;">${escapeSafeHtml(rule.minElapsed)} (경과미달)</span>`;

            rowsHtml.push(`
                <tr>
                    <td style="font-weight:800; white-space:nowrap;">${idx === 0 ? escapeSafeHtml(ins.insurer) : '<span style="color:#cbd5e1;">└</span>'}</td>
                    <td><b>${escapeSafeHtml(rule.productGroup)}</b>${silsonTag}</td>
                    <td>${metTag}</td>
                    <td>${escapeSafeHtml(rule.treatPeriod)}</td>
                    <td>${escapeSafeHtml(rule.surgeryCond)}</td>
                    <td style="color:#475569; font-size:11.5px;">${escapeSafeHtml(rule.note || '-')}${warnTag}</td>
                </tr>
            `);
        });
    });

    return `
        <table class="exc-mini-tbl">
            <thead>
                <tr>
                    <th style="width:110px;">보험사</th>
                    <th style="width:165px;">가능 상품군</th>
                    <th style="width:130px;">최소경과</th>
                    <th style="width:95px;">치료기간</th>
                    <th style="width:95px;">수술조건</th>
                    <th>비고 · 제한담보</th>
                </tr>
            </thead>
            <tbody>${rowsHtml.join('')}</tbody>
        </table>
    `;
}

function injectExceptionBadgesIntoSimpleTable() {
    const state = window._currentExcState;
    if (!state || !state.available) return;

    const slots = document.querySelectorAll('#simTableTbody .exc-btn-slot[data-exckey]');
    slots.forEach(slot => {
        const key = slot.getAttribute('data-exckey');
        const drawerId = slot.getAttribute('data-drawerid');
        const data = state.results[key];
        if (!data || !data.eligibleInsurers) {
            slot.innerHTML = '';
            return;
        }
        const label = data.fullCount > 0
            ? `지금 예외 가능 ${data.eligibleInsurers}개사 (전담보 ${data.fullCount})`
            : `예외 가능 ${data.eligibleInsurers}개사 (담보제한)`;

        slot.innerHTML = `
            <button type="button" class="btn-exc-toggle no-print" data-drawerid="${escapeSafeHtml(drawerId)}" data-exckey="${escapeSafeHtml(key)}" onclick="toggleExcDrawer(this)">
                <i class="fa-solid fa-shield-halved"></i> ${label} <i class="fa-solid fa-chevron-down" style="font-size:9px;"></i>
            </button>
        `;
    });
}

function toggleExcDrawer(btn) {
    const drawerId = btn.getAttribute('data-drawerid');
    const key = btn.getAttribute('data-exckey');
    const drawerRow = document.getElementById(drawerId);
    if (!drawerRow) return;

    const isOpen = drawerRow.getAttribute('data-open') === '1';
    if (isOpen) {
        drawerRow.setAttribute('data-open', '0');
        drawerRow.style.display = 'none';
        btn.classList.remove('open');
        return;
    }

    const state = window._currentExcState;
    const itemData = state.results[key];
    const itemMeta = (state.queriedItems || []).find(i => i.key === key) || { key, code: itemData?.code || '', name: itemData?.name || '', metaLabel: '' };
    if (!itemData) return;

    drawerRow.dataset.exckey = key;
    const rawWrapId = `${drawerId}_raw`;
    drawerRow.innerHTML = `
        <td colspan="6">
            <div class="exc-drawer-box">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:6px;">
                    <span style="font-size:12.5px; font-weight:800; color:#065f46;">
                        💡 [${escapeSafeHtml(itemMeta.code || '질환')}] ${escapeSafeHtml(itemMeta.name)} — 고객 경과(${escapeSafeHtml(itemMeta.metaLabel)}) 기준 지금 예외 가능한 회사
                    </span>
                    <button type="button" class="btn-sgez" style="padding:3px 9px; font-size:11px;" onclick="toggleDrawerRawTable('${escapeSafeHtml(drawerId)}', this)">
                        원문 표 보기 ▾
                    </button>
                </div>
                ${buildTwoLineConclusionHtml(itemMeta, itemData, { showHintLine: true })}
                <div id="${escapeSafeHtml(rawWrapId)}" style="display:none; margin-top:10px; border-top:1px solid #e2e8f0; padding-top:8px;">
                    ${buildExcRulesTableHtml(itemData.insurers || [], 'all')}
                </div>
            </div>
        </td>
    `;

    drawerRow.setAttribute('data-open', '1');
    drawerRow.style.display = '';
    btn.classList.add('open');
}

function toggleDrawerRawTable(drawerId, btn) {
    const el = document.getElementById(`${drawerId}_raw`);
    if (!el) return;
    const show = el.style.display === 'none';
    el.style.display = show ? 'block' : 'none';
    if (btn) btn.innerText = show ? '원문 표 접기 ▴' : '원문 표 보기 ▾';
}

function filterExcDrawer(drawerId, filterType, btn) {
    const drawerRow = document.getElementById(drawerId);
    if (!drawerRow) return;
    drawerRow.querySelectorAll('.exc-filter-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    const key = drawerRow.dataset.exckey || '';
    const itemData = window._currentExcState?.results?.[key];
    const wrap = document.getElementById(`${drawerId}_raw`);
    if (wrap && itemData) {
        wrap.innerHTML = buildExcRulesTableHtml(itemData.insurers || [], filterType);
    }
}

// TAB 1 요약브리핑: 2단 유병자 예외질환 초직관 2줄 결론 카드!
function renderExceptionSummaryStrip() {
    const slot = document.getElementById('uwExceptionSummarySlot');
    const state = window._currentExcState;
    if (!slot || !state || !state.available) return;

    const eligibleItems = (state.queriedItems || []).filter(it => (state.results[it.key]?.eligibleInsurers || 0) > 0);
    if (eligibleItems.length === 0) {
        slot.style.display = 'none';
        slot.innerHTML = '';
        return;
    }

    // 2개 이상 질병이 걸렸을 때 "모두 예외로 받아주는 보험사" 한 줄 하이라이트
    let commonHtml = '';
    if (eligibleItems.length >= 2) {
        const allCover = (state.insurerSummary || []).filter(s => s.matchedCount >= eligibleItems.length);
        if (allCover.length > 0) {
            commonHtml = `
                <div class="exc-common-banner">
                    <span>⭐ 걸린 ${eligibleItems.length}건 병력 모두 예외 인정:</span>
                    <span>${allCover.slice(0, 8).map(c => escapeSafeHtml(c.insurer)).join(' · ')}${allCover.length > 8 ? ` 외 ${allCover.length - 8}개사` : ''}</span>
                </div>
            `;
        }
    }

    const blocksHtml = eligibleItems.map(it => {
        const res = state.results[it.key];
        return `
            <div class="exc-disease-block">
                <div class="exc-disease-top">
                    <span class="exc-disease-name">▸ ${it.code ? `[${escapeSafeHtml(it.code)}] ` : ''}${escapeSafeHtml(it.name)}</span>
                    <span class="exc-disease-meta">${escapeSafeHtml(it.metaLabel)}</span>
                </div>
                ${buildTwoLineConclusionHtml(it, res, { showHintLine: false })}
            </div>
        `;
    }).join('');

    slot.style.display = 'block';
    slot.innerHTML = `
        <div class="exc-conclusion-card">
            <div class="exc-card-head">
                <div>
                    <div class="exc-card-title">
                        <i class="fa-solid fa-lightbulb"></i>
                        <span>유병자 예외질환으로 '고지 완화 · 상위 플랜' 검토 가능한 보험사</span>
                    </div>
                    <div class="exc-card-sub">고객의 실제 경과기간과 대조해 <b>지금 조건이 맞는 회사만</b> 추렸습니다. 회사명을 누르면 상세 조건이 보입니다.</div>
                </div>
                <button type="button" class="btn-sgez" style="padding:5px 10px; font-size:11.5px;" onclick="openExcCompareModal('')">
                    전체 원문 표
                </button>
            </div>
            ${commonHtml}
            ${blocksHtml}
            <div class="exc-card-foot">
                <span>※ ${escapeSafeHtml(state.sourceDate)} 유병자 예외기준표 참고 · 경과기간 미달 및 실손 전용은 제외됨</span>
                <span>최종 인수 여부는 보험사 사전심사 필수</span>
            </div>
        </div>
    `;
}

// 회사명 1개 클릭 시: 복잡한 전체 표 대신 "그 보험사 1곳의 조건만" 깔끔하게 보여줌!
function openSingleInsurerExcModal(btn) {
    const key = btn.getAttribute('data-exckey') || '';
    const insurerName = btn.getAttribute('data-insurer') || '';
    const state = window._currentExcState;
    const modal = document.getElementById('uExcCompareModal');
    const titleEl = document.getElementById('excModalTitle');
    const subEl = document.getElementById('excModalSubtitle');
    const body = document.getElementById('excModalBody');
    if (!modal || !body || !state || !state.available) return;

    const itemRes = state.results[key];
    const itemMeta = (state.queriedItems || []).find(i => i.key === key) || { code: itemRes?.code || '', name: itemRes?.name || '', metaLabel: '' };
    const insObj = (itemRes?.insurers || []).find(i => i.insurer === insurerName);
    if (!insObj) return;

    if (titleEl) titleEl.innerText = `${insurerName} — 예외인수 상세 조건`;
    if (subEl) subEl.innerText = `[${itemMeta.code || '질환'}] ${itemMeta.name} (${itemMeta.metaLabel}) · ${state.sourceDate} 기준`;

    const cardsHtml = (insObj.rules || []).map(rule => {
        const statusPill = rule.isSilsonOnly
            ? `<span class="exc-silson-tag">유병자실손 전용</span>`
            : (rule.elapsedMet
                ? (rule.hasRestriction ? `<span class="exc-warn-tag">일부 담보 제한</span>` : `<span class="point-tag tag-pass">경과 충족 · 전담보</span>`)
                : `<span class="uw-badge b-muted">경과 미달</span>`);

        return `
            <div style="border:1px solid #e2e8f0; border-radius:10px; padding:14px 16px; margin-bottom:10px; background:#ffffff;">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:10px;">
                    <span style="font-size:14px; font-weight:900; color:#113f67;">${escapeSafeHtml(rule.productGroup)}</span>
                    ${statusPill}
                </div>
                <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:8px; background:#f8fafc; border-radius:8px; padding:10px 12px; font-size:12.5px;">
                    <div><div style="font-size:11px; color:#64748b; font-weight:700;">최소경과</div><div style="font-weight:800; color:#0f172a; margin-top:2px;">${escapeSafeHtml(rule.minElapsed)}</div></div>
                    <div><div style="font-size:11px; color:#64748b; font-weight:700;">치료기간 기준</div><div style="font-weight:800; color:#0f172a; margin-top:2px;">${escapeSafeHtml(rule.treatPeriod)}</div></div>
                    <div><div style="font-size:11px; color:#64748b; font-weight:700;">수술조건</div><div style="font-weight:800; color:#0f172a; margin-top:2px;">${escapeSafeHtml(rule.surgeryCond)}</div></div>
                </div>
                ${rule.note ? `<div style="margin-top:9px; font-size:12.5px; color:${rule.hasRestriction ? '#b45309' : '#334155'}; background:${rule.hasRestriction ? '#fffbeb' : '#f8fafc'}; padding:8px 11px; border-radius:7px; font-weight:600;">📌 비고: ${escapeSafeHtml(rule.note)}</div>` : ''}
            </div>
        `;
    }).join('');

    body.innerHTML = cardsHtml;
    modal.style.display = 'flex';
}

function openExcCompareModal(highlightInsurer = '') {
    const modal = document.getElementById('uExcCompareModal');
    const titleEl = document.getElementById('excModalTitle');
    const body = document.getElementById('excModalBody');
    const subtitle = document.getElementById('excModalSubtitle');
    const state = window._currentExcState;
    if (!modal || !body || !state || !state.available) return;

    if (titleEl) titleEl.innerText = '유병자 예외질환 원문 기준표 (전체 비교)';
    if (subtitle) {
        subtitle.innerText = `유병자 고지 대상 질환별 26개 보험사 원문 기준 (${state.sourceDate} 기준)`;
    }

    const sections = (state.queriedItems || []).map(it => {
        const res = state.results[it.key];
        if (!res || !res.totalInsurers) {
            return `
                <div style="margin-bottom:12px; border:1px solid #e2e8f0; border-radius:10px; padding:11px 14px; background:#f8fafc;">
                    <div style="font-size:13px; font-weight:800; color:#64748b;">
                        [${escapeSafeHtml(it.code || '-')}] ${escapeSafeHtml(it.name)} (${escapeSafeHtml(it.metaLabel)}) — 매칭되는 예외질환 없음
                    </div>
                </div>
            `;
        }
        let insurers = res.insurers || [];
        if (highlightInsurer) {
            const pinned = insurers.filter(i => i.insurer === highlightInsurer);
            const rest = insurers.filter(i => i.insurer !== highlightInsurer);
            insurers = [...pinned, ...rest];
        }
        return `
            <div style="margin-bottom:16px; border:1px solid #cbd5e1; border-radius:10px; overflow:hidden;">
                <div style="padding:9px 13px; background:#f8fafc; border-bottom:1px solid #e2e8f0; display:flex; justify-content:space-between; align-items:center;">
                    <span style="font-size:13px; font-weight:900; color:#0f172a;">
                        [${escapeSafeHtml(it.code || '질환')}] ${escapeSafeHtml(it.name)} <span style="font-size:11.5px; color:#64748b; font-weight:600;">(${escapeSafeHtml(it.metaLabel)})</span>
                    </span>
                    <span class="point-tag tag-pass">지금 가능 ${res.eligibleInsurers}개사 / 전체 ${res.totalInsurers}개사</span>
                </div>
                ${buildExcRulesTableHtml(insurers, 'all')}
            </div>
        `;
    });

    body.innerHTML = sections.join('') || '<div style="text-align:center; padding:24px; color:#64748b;">매칭된 예외질환 정보가 없습니다.</div>';
    modal.style.display = 'flex';
}

function closeExcCompareModal() {
    const modal = document.getElementById('uExcCompareModal');
    if (modal) modal.style.display = 'none';
}

// ========================================================
// 6. 전체 화면 렌더링
// ========================================================
function renderUnderwritingData(data, patientName, options = {}) {
    if (!data) return;

    showUwReportView();

    const cleanName = patientName || '고객';
    window._currentPatientName = cleanName;

    // 이전 고객 AI 상세 요약 및 검색 필터 잔류 완전 초기화!
    const prevStdDetails = document.getElementById('aiStdDetails');
    const prevSimDetails = document.getElementById('aiSimDetails');
    if (prevStdDetails) { prevStdDetails.style.display = 'none'; prevStdDetails.innerHTML = ''; }
    if (prevSimDetails) { prevSimDetails.style.display = 'none'; prevSimDetails.innerHTML = ''; }
    const medSearchEl = document.getElementById('medSearchInput');
    const drugSearchEl = document.getElementById('drugSearchInput');
    const medPerEl = document.getElementById('medPeriodFilter');
    const drugPerEl = document.getElementById('drugPeriodFilter');
    if (medSearchEl) medSearchEl.value = '';
    if (drugSearchEl) drugSearchEl.value = '';
    if (medPerEl) medPerEl.value = 'all';
    if (drugPerEl) drugPerEl.value = 'all';

    const elName = document.getElementById('uCustName');
    const elAvatar = document.getElementById('uCustAvatar');
    const elStatus = document.getElementById('uCustStatus');
    if (elName) elName.innerText = cleanName + ' 님';
    if (elAvatar) elAvatar.innerText = cleanName.charAt(0);
    if (elStatus) elStatus.innerText = 'AI 언더라이팅 완료';
    document.title = `AI 언더라이팅 리포트 - ${cleanName} 님`;

    const rawBasic = data.basicMedicalTreatmentInfoList || data.resBasicTreatList || [];
    const pharmacyDxMap = new Map();
    const parseMoney = (v) => Number(String(v || 0).replace(/[^0-9-]/g, '')) || 0;

    const allNormalizedBasic = rawBasic.map(item => {
        const rawCode = item.primaryDxCode || item.resDiseaseCode || item.diseaseCode || '-';
        const rawDxName = item.primaryDxName || item.resDiseaseName || item.diseaseName || '-';
        const norm = {
            treatmentStartDate: normalizeDateDisplay(item.treatmentStartDate || item.resTreatStartDate || item.treatStartDate),
            medicalCenter: String(item.medicalCenter || item.resHospitalName || item.hospitalName || '-').trim(),
            diagDept: String(item.diagDept || item.resTreatDept || item.treatDept || '일반').trim(),
            inOutpatient: String(item.inOutpatient || item.resInOutpatient || (String(item.diagDept || '').includes('입원') ? '입원' : '외래')).trim(),
            cleanCode: normalizeKcdCode(rawCode),
            cleanDxName: conciseDxName(rawDxName),
            numberVisitDays: String(item.numberVisitDays ?? item.resTreatDays ?? '1').trim(),
            medicalExpensesIPaid: parseMoney(item.medicalExpensesIPaid || item.resUserShareAmount || 0),
            amtBenefited: parseMoney(item.amtBenefited || item.resPublicShareAmount || 0),
            totalMedicalExpenses: parseMoney(item.totalMedicalExpenses || item.resTotalAmount || 0)
        };
        if (isPharmacyRecord(norm) && norm.cleanCode !== '-') {
            pharmacyDxMap.set(`${norm.treatmentStartDate}|${hospitalMatchKey(norm.medicalCenter)}`, norm);
            if (!pharmacyDxMap.has(norm.treatmentStartDate)) pharmacyDxMap.set(norm.treatmentStartDate, norm);
        }
        return norm;
    });

    // 동일 날짜·병원·상병 중복 병합 시 진료비도 정확히 합산!
    const hospMap = new Map();
    allNormalizedBasic.filter(b => !isPharmacyRecord(b)).forEach(b => {
        const dxDistinction = b.cleanCode !== '-' ? b.cleanCode : `${b.cleanDxName}_${b.diagDept}`;
        const key = `${b.treatmentStartDate}|${hospitalMatchKey(b.medicalCenter)}|${dxDistinction}|${b.inOutpatient}`;
        if (!hospMap.has(key)) {
            hospMap.set(key, { ...b, medicalCenter: cleanHospitalDisplay(b.medicalCenter) });
        } else {
            const prev = hospMap.get(key);
            prev.medicalCenter = pickCleanerHospitalName(prev.medicalCenter, b.medicalCenter);
            prev.numberVisitDays = String(Number(prev.numberVisitDays || 0) + Number(b.numberVisitDays || 0));
            prev.medicalExpensesIPaid += b.medicalExpensesIPaid;
            prev.amtBenefited += b.amtBenefited;
            prev.totalMedicalExpenses += b.totalMedicalExpenses;
        }
    });
    const hospitalBasicList = Array.from(hospMap.values()).sort((a, b) => b.treatmentStartDate.localeCompare(a.treatmentStartDate));

    const rawDetail = data.detailedMedicalTreatmentInfoList || data.resDetailTreatList || [];
    const noiseDetailRegex = /약국관리료|조제기본료|복약지도료|의약품관리료|의료질평가지원금|기본식사|일반식가산|식대-직영가산|안전관리료|감염예방·관리료|야간간호료|신속대응시스템|^null$/i;
    const seenDetailSet = new Set();
    const detailList = [];

    rawDetail.forEach(item => {
        const dt = normalizeDateDisplay(item.treatmentStartDate || item.resTreatStartDate);
        const center = String(item.medicalCenter || item.resHospitalName || '-').trim();
        const details = String(item.medicalDetails || item.resTreatType || '처치/검사').trim();
        const codeName = String(item.codeName || item.resCodeName || item.resTreatName || '-').trim();
        if (isPharmacyRecord({ medicalCenter: center }) || noiseDetailRegex.test(codeName)) return;

        const uKey = `${dt}|${hospitalMatchKey(center)}|${codeName}`;
        if (seenDetailSet.has(uKey)) return;
        seenDetailSet.add(uKey);

        detailList.push({
            treatmentStartDate: dt,
            medicalCenter: cleanHospitalDisplay(center),
            medicalDetails: details,
            codeName,
            singleDose: item.singleDose || item.resOneDose || '1',
            singleDoseCount: item.singleDoseCount || item.resDailyDosesNumber || '1',
            totalDosingDays: String(parseDosingDays(item.totalDosingDays ?? item.resTotalDosingdays ?? item.resTotalDosingDays, 1))
        });
    });

    const rawDrug = data.prescriptionFormulationInfoList || data.resPrescribeDrugList || [];
    const dedupDrugMap = new Map();

    rawDrug.forEach(item => {
        const dt = normalizeDateDisplay(item.treatmentStartDate || item.resTreatStartDate);
        const center = String(item.medicalCenter || item.resHospitalName || '-').trim();
        const medName = String(item.medicineName || item.resDrugName || '-').trim();
        const shortMed = conciseMedName(medName);
        const compName = String(item.componentName || item.resIngredients || '-').trim();
        const days = parseDosingDays(item.totalDosingDays ?? item.resTotalDosingdays ?? item.resTotalDosingDays, 1);
        const filled = String(item.prescriptionFilled || '').trim();

        const dKey = `${dt}|${shortMed}`;
        const purpose = inferDrugPurpose(medName, compName, item.efficacy || item.resTreatType);
        const dxMatch = matchDiagnosisForDrug(dt, center, medName, compName, purpose, hospitalBasicList, pharmacyDxMap);

        const existing = dedupDrugMap.get(dKey);
        if (!existing || days > parseDosingDays(existing.totalDosingDays, 1) || (filled === '처방조제' && days >= parseDosingDays(existing.totalDosingDays, 1))) {
            const finalDxCode = (dxMatch.dxCode !== '상병확인' || !existing) ? dxMatch.dxCode : existing.dxCode;
            const finalDxName = (dxMatch.dxCode !== '상병확인' || !existing) ? dxMatch.dxName : existing.dxName;
            const finalHosp = !isPharmacyRecord({ medicalCenter: center, prescriptionFilled: filled })
                ? cleanHospitalDisplay(center)
                : (existing && !isPharmacyRecord({ medicalCenter: existing.prescribingHospital }) ? existing.prescribingHospital : dxMatch.matchedHospital);

            dedupDrugMap.set(dKey, {
                treatmentStartDate: dt,
                medicalCenter: finalHosp,
                prescribingHospital: finalHosp,
                dxCode: finalDxCode,
                dxName: finalDxName,
                medicineName: medName,
                shortMedName: shortMed,
                componentName: compName,
                singleDose: item.singleDose || item.resOneDose || '1',
                singleDoseCount: item.singleDoseCount || item.resDailyDosesNumber || '1',
                totalDosingDays: String(days),
                purpose,
                efficacy: purpose
            });
        }
    });

    // 원내조제 장기처방(정신건강의학과·종합병원 등 detailedMedicalTreatmentInfoList에만 기록된 7일 이상 투약) 보완 병합
    detailList.forEach(d => {
        const dDays = parseDosingDays(d.totalDosingDays, 0);
        if (dDays < 7) return;
        const detText = String(d.medicalDetails || '');
        const medName = String(d.codeName || '').trim();
        if (!medName || medName === '-') return;
        if (!/(투약|원내|조제|의약품|내복|약제)/i.test(detText)) return;
        if (/(검사|촬영|초음파|내시경|수술|처치|주사|수액|물리치료|도수|진찰|입원료|관리료|식대|재료)/i.test(detText)) return;
        if (/(생리식염|포도당|주사액|주사$|수액|조영제|소독|거즈|주사기)/i.test(medName)) return;

        const shortMed = conciseMedName(medName);
        if (!shortMed || shortMed === '-') return;
        const dKey = `${d.treatmentStartDate}|${shortMed}`;
        const existing = dedupDrugMap.get(dKey);
        if (existing && parseDosingDays(existing.totalDosingDays, 1) >= dDays) return;

        const purpose = inferDrugPurpose(medName, '-', detText);
        const directDx = lookupDxForVisit(d.treatmentStartDate, d.medicalCenter, hospitalBasicList);
        const dxMatch = (directDx && directDx.cleanCode !== '-')
            ? { dxCode: directDx.cleanCode, dxName: directDx.cleanDxName, matchedHospital: directDx.medicalCenter }
            : matchDiagnosisForDrug(d.treatmentStartDate, d.medicalCenter, medName, '-', purpose, hospitalBasicList, pharmacyDxMap);

        dedupDrugMap.set(dKey, {
            treatmentStartDate: d.treatmentStartDate,
            medicalCenter: d.medicalCenter,
            prescribingHospital: d.medicalCenter,
            dxCode: dxMatch.dxCode,
            dxName: dxMatch.dxName,
            medicineName: medName,
            shortMedName: shortMed,
            componentName: '-',
            singleDose: d.singleDose || '1',
            singleDoseCount: d.singleDoseCount || '1',
            totalDosingDays: String(dDays),
            purpose,
            efficacy: purpose
        });
    });

    const drugList = Array.from(dedupDrugMap.values()).sort((a, b) => b.treatmentStartDate.localeCompare(a.treatmentStartDate));
    const orgs = (data.personalCareInfoList || []).filter(o => !isPharmacyRecord(o));

    window._currentHospitalVisitList = hospitalBasicList;
    window._currentDrugList = drugList;

    const fullEval = evaluateAllUnderwritingRules(hospitalBasicList, detailList, drugList);
    const { stdEval, simEval, denEval } = fullEval;
    const cleanKakao = fullEval.buildCleanKakaoTexts(cleanName);
    window._copyTextStandard = cleanKakao.stdText;
    window._copyTextSimple = cleanKakao.simText;
    window._lastFullEval = fullEval;

    const setElText = (id, txt, color) => {
        const el = document.getElementById(id);
        if (el) {
            el.innerText = txt;
            if (color) el.style.color = color;
        }
    };

    // TAB 1 초심플 3단 요약 보드 렌더링
    renderExecutiveActionBoard(fullEval, options.cachedAiResult || null, {
        medCount: hospitalBasicList.length,
        drugCount: drugList.length
    });

    // [TAB 2 건강체] 히어로 브리핑 렌더링
    setElText(
        'aiStdSummary',
        stdEval.pass
            ? '전산 조회 기준 일반심사(건강체) 알릴의무 해당사항 없음 — 표준체 청약 가능!'
            : '일반심사(건강체) 청약 시 아래 고지 대상 항목이 존재합니다.',
        stdEval.pass ? '#047857' : '#dc2626'
    );

    const stdHeroStats = document.getElementById('stdHeroStats');
    if (stdHeroStats) {
        stdHeroStats.style.display = 'flex';
        const makePill = (lbl, cnt, activeColor) => `
            <span class="hero-stat-pill" style="${cnt > 0 ? `border-color:${activeColor}; background:#ffffff;` : ''}">
                ${lbl} <b style="color:${cnt > 0 ? activeColor : '#059669'};">${cnt}건</b>
            </span>
        `;
        stdHeroStats.innerHTML = [
            makePill('3개월 진료·검사·투약', stdEval.total3mCount - stdEval.specialDrugs3m.length, '#e11d48'),
            makePill('3개월 5대약물', stdEval.specialDrugs3m.length, '#113f67'),
            makePill('1년 추가·재검', stdEval.items1y.length, '#d97706'),
            makePill('5년 입원', stdEval.hospItems5y.length, '#dc2626'),
            makePill('5년 수술', stdEval.surgItems5y.length, '#7c3aed'),
            makePill('계속 7일치료', stdEval.treat7dItems.length, '#d97706'),
            makePill('계속 30일투약', fullEval.groupedDrug30ByDx.length, '#2563eb'),
            makePill('11대 중대질병', stdEval.dis11Items.length, '#dc2626')
        ].join('');
    }

    const stdTableTbody = document.getElementById('stdTableTbody');
    if (stdTableTbody) {
        let html = '';

        html += `<tr class="group-header-row" data-period-group="3m"><td colspan="6">1. [최근 3개월 이내] 진찰 · 검사 · 확정진단 · 의심소견 · 치료 · 입원 · 수술 · 투약 및 ★5대 특별약물</td></tr>`;
        if (!stdEval.hasAny3m) {
            html += `<tr data-period="3m" data-disclosure="0"><td colspan="6" class="clean-pass-td">전산 조회된 최근 3개월 이내 의료행위 기록이 없습니다. (※ 미청구·비급여 방문 여부는 고객 직접 확인)</td></tr>`;
        } else {
            stdEval.episodes3m.forEach(ep => {
                const badgeCls = ep.isHosp ? 'b-hosp' : 'b-Visit3m';
                const rowCls = ep.isHosp ? 'row-hosp' : '';
                html += `
                    <tr data-period="3m" data-disclosure="1" class="${rowCls}">
                        <td style="font-weight:700;">${escapeSafeHtml(ep.dateLabel)}</td>
                        <td><span class="uw-badge b-muted" style="margin-right:5px;">${escapeSafeHtml(ep.code)}</span><b>${escapeSafeHtml(ep.name)}</b>${ep.drugSampleLabel ? `<div style="font-size:11.5px; color:#64748b; margin-top:2px;">처방약: ${escapeSafeHtml(ep.drugSampleLabel)}</div>` : ''}</td>
                        <td><span class="uw-badge ${badgeCls}">${escapeSafeHtml(ep.actType)}</span></td>
                        <td style="text-align:center; font-weight:700;">${ep.visitDays}일${ep.maxDrugDays ? `<div style="font-size:11px; color:#64748b;">(약 ${ep.maxDrugDays}일)</div>` : ''}</td>
                        <td>${escapeSafeHtml(ep.hospitalLabel)}</td>
                        <td style="text-align:center;"><span class="point-tag tag-warn">3개월 고지</span></td>
                    </tr>
                `;
            });
            stdEval.surgeries3m.forEach(s => {
                html += `
                    <tr data-period="3m" data-disclosure="1" class="row-surg">
                        <td style="font-weight:700;">${escapeSafeHtml(s.treatmentStartDate)}</td>
                        <td style="font-weight:700;">${escapeSafeHtml(conciseSurgName(s.codeName))}</td>
                        <td><span class="uw-badge b-surg">3개월내 수술</span></td>
                        <td style="text-align:center; font-weight:700;">1회</td>
                        <td>${escapeSafeHtml(s.medicalCenter)}</td>
                        <td style="text-align:center;"><span class="point-tag tag-warn">고지필수</span></td>
                    </tr>
                `;
            });
            stdEval.exams3m.forEach(ex => {
                html += `
                    <tr data-period="3m" data-disclosure="1" class="row-treat7">
                        <td style="font-weight:700;">${escapeSafeHtml(ex.treatmentStartDate)}</td>
                        <td><span class="uw-badge b-muted" style="margin-right:5px;">${escapeSafeHtml(ex.dxCode)}</span><b>${escapeSafeHtml(ex.dxName)}</b> — <span style="color:#475569;">${escapeSafeHtml(ex.examSummary)}</span></td>
                        <td><span class="uw-badge b-treat7">3개월내 검사</span></td>
                        <td style="text-align:center;">1회</td>
                        <td>${escapeSafeHtml(ex.medicalCenter)}</td>
                        <td style="text-align:center;"><span class="point-tag tag-warn">3개월 고지</span></td>
                    </tr>
                `;
            });
            stdEval.specialDrugs3m.forEach(dr => {
                html += `
                    <tr data-period="3m" data-disclosure="1" class="row-special">
                        <td style="font-weight:700;">${escapeSafeHtml(dr.treatmentStartDate)}</td>
                        <td>
                            <div><span class="uw-badge b-muted" style="margin-right:5px;">${escapeSafeHtml(dr.dxCode)}</span><b>${escapeSafeHtml(dr.dxName)}</b></div>
                            <div style="font-size:12px; color:#113f67; font-weight:700; margin-top:3px;">투약약물: ${escapeSafeHtml(dr.shortMedName)} (${escapeSafeHtml(dr.componentName.split('(')[0])})</div>
                        </td>
                        <td><span class="uw-badge b-special">★ 5대약물: ${escapeSafeHtml(dr.specialCategory)}</span></td>
                        <td style="text-align:center; font-weight:700;">${dr.totalDosingDays}일분</td>
                        <td>${escapeSafeHtml(dr.medicalCenter)}</td>
                        <td style="text-align:center;"><span class="uw-badge b-special">추가고지 강조</span></td>
                    </tr>
                `;
            });
            stdEval.standaloneDrugs3m.forEach(dr => {
                html += `
                    <tr data-period="3m" data-disclosure="1" class="row-drug30">
                        <td>${escapeSafeHtml(dr.treatmentStartDate)}</td>
                        <td>
                            <div><span class="uw-badge b-muted" style="margin-right:5px;">${escapeSafeHtml(dr.dxCode)}</span><b>${escapeSafeHtml(dr.dxName)}</b></div>
                            <div style="font-size:12px; color:#475569; margin-top:2px;">투약약물: ${escapeSafeHtml(dr.shortMedName)} (${escapeSafeHtml(dr.purpose)})</div>
                        </td>
                        <td><span class="uw-badge b-drug30">3개월내 투약</span></td>
                        <td style="text-align:center;">${dr.totalDosingDays}일분</td>
                        <td>${escapeSafeHtml(dr.medicalCenter)}</td>
                        <td style="text-align:center;"><span class="point-tag tag-warn">3개월 고지</span></td>
                    </tr>
                `;
            });
        }

        html += `<tr class="group-header-row" data-period-group="1y"><td colspan="6">2. [최근 1년 이내] 검사 내역 전수 분류 (추가·재검사 확인 vs 정기·단순검사 제외)</td></tr>`;
        if (stdEval.items1y.length === 0 && stdEval.followup1y.length === 0) {
            html += `<tr data-period="1y" data-disclosure="0"><td colspan="6" class="clean-pass-td">최근 1년 이내 시행된 검사 내역이 없습니다. (통과)</td></tr>`;
        } else {
            stdEval.items1y.forEach(ex => {
                html += `
                    <tr data-period="1y" data-disclosure="1" class="row-treat7">
                        <td style="font-weight:700;">${escapeSafeHtml(ex.treatmentStartDate)}</td>
                        <td><span class="uw-badge b-muted" style="margin-right:5px;">${escapeSafeHtml(ex.dxCode)}</span><b>${escapeSafeHtml(ex.dxName)}</b> — ${escapeSafeHtml(ex.examSummary)}</td>
                        <td><span class="uw-badge b-treat7">추가·재검사 확인</span></td>
                        <td style="text-align:center;">1회</td>
                        <td>${escapeSafeHtml(ex.medicalCenter)}</td>
                        <td style="text-align:center;"><span class="point-tag tag-warn">재검여부 확인</span></td>
                    </tr>
                `;
            });
            stdEval.followup1y.forEach(ex => {
                html += `
                    <tr data-period="1y" data-disclosure="0">
                        <td>${escapeSafeHtml(ex.treatmentStartDate)}</td>
                        <td><span class="uw-badge b-muted" style="margin-right:5px;">${escapeSafeHtml(ex.dxCode)}</span>${escapeSafeHtml(ex.dxName)} — <span style="color:#64748b;">${escapeSafeHtml(ex.examSummary)}</span></td>
                        <td><span class="uw-badge b-muted">일반/정기·추적검사</span></td>
                        <td style="text-align:center;">1회</td>
                        <td>${escapeSafeHtml(ex.medicalCenter)}</td>
                        <td style="text-align:center;"><span class="uw-badge b-muted">정기검진 제외</span></td>
                    </tr>
                `;
            });
        }

        html += `<tr class="group-header-row" data-period-group="5y_hosp"><td colspan="6">3-1. [최근 5년 이내] 입원 이력</td></tr>`;
        if (stdEval.hospItems5y.length === 0) {
            html += `<tr data-period="5y_hosp" data-disclosure="0"><td colspan="6" class="clean-pass-td">최근 5년 이내 입원 이력이 없습니다. (통과)</td></tr>`;
        } else {
            stdEval.hospItems5y.forEach(h => {
                html += `
                    <tr data-period="5y_hosp" data-disclosure="1" class="row-hosp">
                        <td style="font-weight:700;">${escapeSafeHtml(h.treatmentStartDate)}</td>
                        <td><span class="uw-badge b-hosp" style="margin-right:5px;">${escapeSafeHtml(h.cleanCode)}</span><b>${escapeSafeHtml(h.cleanDxName)}</b></td>
                        <td><span class="uw-badge b-hosp">5년내 입원 (${escapeSafeHtml(h.diagDept)})</span></td>
                        <td style="text-align:center; font-weight:800; color:#dc2626;">입원 ${h.totalDays}일</td>
                        <td>${escapeSafeHtml(h.medicalCenter)}</td>
                        <td style="text-align:center;"><span class="uw-badge b-hosp">고지필수</span></td>
                    </tr>
                `;
            });
        }

        html += `<tr class="group-header-row" data-period-group="5y_surg"><td colspan="6">3-2. [최근 5년 이내] 수술 이력 (제왕절개 포함)</td></tr>`;
        if (stdEval.surgItems5y.length === 0) {
            html += `<tr data-period="5y_surg" data-disclosure="0"><td colspan="6" class="clean-pass-td">최근 5년 이내 수술(제왕절개 포함) 이력이 없습니다. (통과)</td></tr>`;
        } else {
            stdEval.surgItems5y.forEach(s => {
                html += `
                    <tr data-period="5y_surg" data-disclosure="1" class="row-surg">
                        <td style="font-weight:700;">${escapeSafeHtml(s.treatmentStartDate)}</td>
                        <td>
                            <div style="font-weight:700;">${escapeSafeHtml(s.codeName)}</div>
                            ${s.dxName ? `<div style="font-size:11.5px; color:#64748b; margin-top:2px;">원인상병: <b>[${escapeSafeHtml(s.dxCode)}]</b> ${escapeSafeHtml(s.dxName)}</div>` : ''}
                        </td>
                        <td><span class="uw-badge b-surg">5년내 수술</span></td>
                        <td style="text-align:center; font-weight:700; color:#7c3aed;">수술 1건</td>
                        <td>${escapeSafeHtml(s.medicalCenter)}</td>
                        <td style="text-align:center;"><span class="uw-badge b-surg">고지필수</span></td>
                    </tr>
                `;
            });
        }

        html += `<tr class="group-header-row" data-period-group="5y_treat7"><td colspan="6">3-3. [최근 5년 이내] 동일 원인으로 계속하여 7일 이상 치료</td></tr>`;
        if (stdEval.treat7dItems.length === 0) {
            html += `<tr data-period="5y_treat7" data-disclosure="0"><td colspan="6" class="clean-pass-td">최근 5년 이내 동일 원인 계속 7일 이상 치료 이력이 없습니다. (통과)</td></tr>`;
        } else {
            stdEval.treat7dItems.forEach(t => {
                html += `
                    <tr data-period="5y_treat7" data-disclosure="1" class="row-treat7">
                        <td style="font-weight:700;">${escapeSafeHtml(formatPeriodDisplay(t.startDate, t.lastDate))}</td>
                        <td><span class="uw-badge b-treat7" style="margin-right:5px;">${escapeSafeHtml(t.code)}</span><b>${escapeSafeHtml(t.name)}</b></td>
                        <td><span class="uw-badge b-treat7">계속 7일이상 치료</span></td>
                        <td style="text-align:center; font-weight:800; color:#d97706;">총 ${t.continuousDays}일</td>
                        <td>${escapeSafeHtml(t.hospital)}</td>
                        <td style="text-align:center;"><span class="uw-badge b-treat7">고지필수</span></td>
                    </tr>
                `;
            });
        }

        html += `<tr class="group-header-row" data-period-group="5y_drug30"><td colspan="6">3-4. [최근 5년 이내] 동일 원인으로 계속하여 30일 이상 투약</td></tr>`;
        if (stdEval.drug30dItems.length === 0) {
            html += `<tr data-period="5y_drug30" data-disclosure="0"><td colspan="6" class="clean-pass-td">최근 5년 이내 계속 30일 이상 투약 이력이 없습니다. (통과)</td></tr>`;
        } else {
            stdEval.drug30dItems.forEach(dr => {
                const isSens = Boolean(dr.sensitiveTag);
                const rowCls = isSens ? 'row-special' : 'row-drug30';
                const badgeCls = isSens ? 'b-special' : 'b-drug30';
                const periodTxt = formatPeriodDisplay(dr.startDate, dr.lastDate, `1회 ${dr.continuousDays}일분`);
                html += `
                    <tr data-period="5y_drug30" data-disclosure="1" class="${rowCls}">
                        <td style="font-weight:700;">${escapeSafeHtml(periodTxt)}</td>
                        <td>
                            <div><span class="uw-badge b-muted" style="margin-right:5px;">${escapeSafeHtml(dr.dxCode)}</span><b>${escapeSafeHtml(dr.dxName)}</b></div>
                            <div style="font-size:12px; color:#2563eb; font-weight:700; margin-top:3px;">투약약물: ${escapeSafeHtml(dr.name)} <span style="color:#64748b; font-weight:500;">(${escapeSafeHtml(dr.purpose)})</span></div>
                        </td>
                        <td><span class="uw-badge ${badgeCls}">${isSens ? `★ 주의(${escapeSafeHtml(dr.sensitiveTag)})` : '계속 30일이상 투약'}</span></td>
                        <td style="text-align:center; font-weight:800; color:${isSens ? '#113f67' : '#2563eb'};">총 ${dr.continuousDays}일</td>
                        <td>${escapeSafeHtml(dr.hospital)}</td>
                        <td style="text-align:center;"><span class="uw-badge ${badgeCls}">고지필수</span></td>
                    </tr>
                `;
            });
        }

        html += `<tr class="group-header-row" data-period-group="5y_11dis"><td colspan="6">4. [최근 5년 이내] 11대 중대질병 (암·백혈병·고혈압·협심증·심근경색·심장판막증·간경화·뇌졸중·당뇨·HIV + ※실손 항문질환)</td></tr>`;
        if (stdEval.dis11Items.length === 0 && stdEval.dis11IndemnityOnly.length === 0) {
            html += `<tr data-period="5y_11dis" data-disclosure="0"><td colspan="6" class="clean-pass-td">최근 5년 이내 11대 중대질병 및 직장·항문 관련질환 이력이 없습니다. (통과)</td></tr>`;
        } else {
            stdEval.dis11Items.forEach(d => {
                html += `
                    <tr data-period="5y_11dis" data-disclosure="1" class="row-hosp">
                        <td style="font-weight:700;">${escapeSafeHtml(d.treatmentStartDate)}</td>
                        <td><span class="uw-badge b-hosp" style="margin-right:5px;">${escapeSafeHtml(d.primaryDxCode)}</span><b>[${escapeSafeHtml(d.diseaseCategory)}] ${escapeSafeHtml(d.primaryDxName)}</b></td>
                        <td><span class="uw-badge b-hosp">11대 중대질병</span></td>
                        <td style="text-align:center;">-</td>
                        <td>${escapeSafeHtml(d.medicalCenter)}</td>
                        <td style="text-align:center;"><span class="uw-badge b-hosp">고지필수</span></td>
                    </tr>
                `;
            });
            stdEval.dis11IndemnityOnly.forEach(d => {
                html += `
                    <tr data-period="5y_11dis" data-disclosure="1" class="row-indem">
                        <td style="font-weight:700;">${escapeSafeHtml(d.treatmentStartDate)}</td>
                        <td><span class="uw-badge b-indem" style="margin-right:5px;">${escapeSafeHtml(d.primaryDxCode)}</span><b>${escapeSafeHtml(d.primaryDxName)}</b></td>
                        <td><span class="uw-badge b-indem">직장·항문질환 (실손전용)</span></td>
                        <td style="text-align:center;">-</td>
                        <td>${escapeSafeHtml(d.medicalCenter)}</td>
                        <td style="text-align:center;"><span class="uw-badge b-indem">실손만 고지</span></td>
                    </tr>
                `;
            });
        }

        stdTableTbody.innerHTML = html;
    }

    // [TAB 3 유병자(간편심사)] 히어로 브리핑 + 예외질환 드로어 슬롯 포함 렌더링
    setElText('aiSimSummary', `[추천: ${simEval.grade}] — ${simEval.desc}`, simEval.pass ? '#047857' : '#dc2626');
    const simHeroStats = document.getElementById('simHeroStats');
    if (simHeroStats) {
        simHeroStats.style.display = 'flex';
        simHeroStats.innerHTML = `
            <span class="hero-stat-pill">3개월 입원·수술·재검소견 <b style="color:${simEval.findings3m > 0 ? '#dc2626' : '#059669'};">${simEval.findings3m}건</b></span>
            <span class="hero-stat-pill">5년내 입원·수술 <b style="color:${simEval.hospSurg5y > 0 ? '#d97706' : '#059669'};">${simEval.hospSurg5y}건</b></span>
            <span class="hero-stat-pill">5년내 6대 중대질병 <b style="color:${simEval.dis6Items.length > 0 ? '#dc2626' : '#059669'};">${simEval.dis6Items.length}건</b></span>
            <span class="hero-stat-pill" style="background:#ecfdf5; border-color:#a7f3d0; color:#047857;">7일 통원 · 30일 투약 · 고혈압·당뇨 <b>간편심사 무고지!</b></span>
        `;
    }

    const simTableTbody = document.getElementById('simTableTbody');
    if (simTableTbody) {
        const calcYearsAgo = (dStr) => {
            const dt = parseUwDate(dStr);
            if (!dt) return '';
            return `약 ${((new Date() - dt) / (86400000 * 365.25)).toFixed(1)}년 경과`;
        };

        let drawerIdx = 0;
        const makeExcSlotAndDrawer = (cat, code, name) => {
            const key = makeExcItemKey(code, name);
            const drawerId = `excDrawer_${++drawerIdx}`;
            return {
                slotHtml: `<div class="exc-btn-slot no-print" data-exckey="${escapeSafeHtml(key)}" data-drawerid="${drawerId}"></div>`,
                drawerRowHtml: `<tr id="${drawerId}" class="exc-drawer-row no-print" data-cat="${cat}" data-open="0" style="display:none;"></tr>`
            };
        };

        let sHtml = `<tr class="group-header-row" data-period-group="3m"><td colspan="6">1. 최근 3개월 이내 입원 · 수술 · 추가검사(재검사) 필요 소견 (※ 단순 통원·투약은 간편심사 무고지)</td></tr>`;
        if (simEval.findings3m === 0) {
            sHtml += `<tr data-cat="3m"><td colspan="6" class="clean-pass-td">전산 조회된 최근 3개월 이내 입원·수술·정밀재검 소견이 없습니다.</td></tr>`;
        } else {
            [...simEval.hosp3m, ...simEval.surg3m, ...simEval.retest3m].forEach(it => {
                const codeLbl = it.dxCode || it.cleanCode || '-';
                const dxNameLbl = it.dxName || it.cleanDxName || conciseSurgName(it.codeName) || '';
                const titleLbl = it.examSummary ? `${dxNameLbl} — ${it.examSummary}` : (it.codeName ? conciseSurgName(it.codeName) : dxNameLbl);
                const exc = makeExcSlotAndDrawer('3m', codeLbl, dxNameLbl);
                sHtml += `
                    <tr data-cat="3m" class="row-treat7">
                        <td style="font-weight:700;">${escapeSafeHtml(it.treatmentStartDate)}</td>
                        <td>
                            <div><span class="uw-badge b-muted" style="margin-right:5px;">${escapeSafeHtml(codeLbl)}</span><b>${escapeSafeHtml(titleLbl)}</b></div>
                            ${exc.slotHtml}
                        </td>
                        <td><span class="uw-badge b-treat7">3개월 소견·수술·입원</span></td>
                        <td style="text-align:center;">확인필요</td>
                        <td>${escapeSafeHtml(it.medicalCenter)}</td>
                        <td style="text-align:center;"><span class="point-tag tag-warn">고지·경과확인</span></td>
                    </tr>
                    ${exc.drawerRowHtml}
                `;
            });
        }

        sHtml += `<tr class="group-header-row" data-period-group="5y_hosp"><td colspan="6">2. 최근 5년 이내 입원 · 수술 이력 (퇴원일 기준 경과기간 · 3/N/5 고지 및 예외인수 확인)</td></tr>`;
        if (simEval.hospSurg5y === 0) {
            sHtml += `<tr data-cat="5y_hosp"><td colspan="6" class="clean-pass-td">최근 5년 이내 입원 및 수술 이력이 없습니다. (3.5.5 무고지 가능)</td></tr>`;
        } else {
            simEval.hospItems5y.forEach(h => {
                const exc = makeExcSlotAndDrawer('5y_hosp', h.cleanCode, h.cleanDxName);
                sHtml += `
                    <tr data-cat="5y_hosp" class="row-hosp">
                        <td style="font-weight:700;">${escapeSafeHtml(h.treatmentStartDate)}<div style="font-size:11px; color:#059669;">(${calcYearsAgo(h.endDate || h.treatmentStartDate)})</div></td>
                        <td>
                            <div><span class="uw-badge b-hosp" style="margin-right:5px;">${escapeSafeHtml(h.cleanCode)}</span><b>${escapeSafeHtml(h.cleanDxName)}</b></div>
                            ${exc.slotHtml}
                        </td>
                        <td><span class="uw-badge b-hosp">입원 (${escapeSafeHtml(h.diagDept)})</span></td>
                        <td style="text-align:center; font-weight:700;">${h.totalDays}일</td>
                        <td>${escapeSafeHtml(h.medicalCenter)}</td>
                        <td style="text-align:center;"><span class="point-tag tag-pass">${escapeSafeHtml(simEval.grade)}</span></td>
                    </tr>
                    ${exc.drawerRowHtml}
                `;
            });
            simEval.surgItems5y.forEach(s => {
                const exc = makeExcSlotAndDrawer('5y_hosp', s.dxCode, s.dxName || s.codeName);
                sHtml += `
                    <tr data-cat="5y_hosp" class="row-surg">
                        <td style="font-weight:700;">${escapeSafeHtml(s.treatmentStartDate)}<div style="font-size:11px; color:#059669;">(${calcYearsAgo(s.endDate || s.treatmentStartDate)})</div></td>
                        <td>
                            <div style="font-weight:700;">${escapeSafeHtml(s.codeName)}</div>
                            ${s.dxCode !== '-' ? `<div style="font-size:11.5px; color:#64748b;">상병: [${escapeSafeHtml(s.dxCode)}] ${escapeSafeHtml(s.dxName)}</div>` : ''}
                            ${exc.slotHtml}
                        </td>
                        <td><span class="uw-badge b-surg">수술</span></td>
                        <td style="text-align:center;">1건</td>
                        <td>${escapeSafeHtml(s.medicalCenter)}</td>
                        <td style="text-align:center;"><span class="point-tag tag-pass">${escapeSafeHtml(simEval.grade)}</span></td>
                    </tr>
                    ${exc.drawerRowHtml}
                `;
            });
        }

        sHtml += `<tr class="group-header-row" data-period-group="5y_6dis"><td colspan="6">3. 최근 5년 이내 6대 중대질병 (암·백혈병·협심증·심근경색·심장판막증·간경화·뇌졸중 — ※고혈압·당뇨 제외)</td></tr>`;
        if (simEval.dis6Items.length === 0) {
            sHtml += `<tr data-cat="5y_6dis"><td colspan="6" class="clean-pass-td">최근 5년 이내 6대 중대질병 이력이 없습니다. (통과)</td></tr>`;
        } else {
            simEval.dis6Items.forEach(d => {
                const exc = makeExcSlotAndDrawer('5y_6dis', d.primaryDxCode, d.primaryDxName);
                sHtml += `
                    <tr data-cat="5y_6dis" class="row-hosp">
                        <td style="font-weight:700;">${escapeSafeHtml(d.treatmentStartDate)}</td>
                        <td>
                            <div><span class="uw-badge b-hosp" style="margin-right:5px;">${escapeSafeHtml(d.primaryDxCode)}</span><b>[${escapeSafeHtml(d.diseaseCategory)}] ${escapeSafeHtml(d.primaryDxName)}</b></div>
                            ${exc.slotHtml}
                        </td>
                        <td><span class="uw-badge b-hosp">6대 중대질병</span></td>
                        <td style="text-align:center;">-</td>
                        <td>${escapeSafeHtml(d.medicalCenter)}</td>
                        <td style="text-align:center;"><span class="uw-badge b-hosp">고지필수</span></td>
                    </tr>
                    ${exc.drawerRowHtml}
                `;
            });
        }
        simTableTbody.innerHTML = sHtml;
    }

    // TAB 4 치아 요약 카드 동적 갱신 + 테이블 렌더링
    const denSummaryEl = document.getElementById('denSummaryReport');
    if (denSummaryEl) {
        const dCnt = denEval.dentureItems.length;
        const cCnt = denEval.cavityItems.length;
        const pCnt = denEval.perioItems.length;
        const vCnt = (denEval.allDentalVisits5y || []).length;
        const denClean = dCnt === 0 && cCnt === 0 && pCnt === 0;
        denSummaryEl.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
                <div style="font-weight:900; font-size:14.5px; color:#0f172a;">치아보험 3대 고지 점검 · 5년 치과 이력</div>
                <span class="point-tag ${denClean ? 'tag-pass' : 'tag-warn'}">${denClean ? (vCnt > 0 ? '3대 고지 없음 (일반 치과방문 참고)' : '치아 고지사항 없음') : `고지 확인 ${dCnt + cCnt + pCnt}건`}</span>
            </div>
            <div class="hero-stat-strip" style="margin-bottom:0;">
                <span class="hero-stat-pill">틀니(의치) <b style="color:${dCnt > 0 ? '#dc2626' : '#059669'};">${dCnt}건</b></span>
                <span class="hero-stat-pill">최근 1년 충치·신경 <b style="color:${cCnt > 0 ? '#d97706' : '#059669'};">${cCnt}건</b></span>
                <span class="hero-stat-pill">최근 5년 치주수술·발치 <b style="color:${pCnt > 0 ? '#7c3aed' : '#059669'};">${pCnt}건</b></span>
                <span class="hero-stat-pill">5년 전체 치과 방문 <b style="color:#113f67;">${vCnt}건</b></span>
            </div>
        `;
    }

    const denTableTbody = document.getElementById('denTableTbody');
    if (denTableTbody) {
        let dHtml = `<tr class="group-header-row" data-period-group="denture"><td colspan="6">1. 틀니(의치) 치료·착용 이력</td></tr>`;
        dHtml += denEval.dentureItems.length === 0
            ? `<tr data-cat="denture"><td colspan="6" class="clean-pass-td">틀니(의치) 기록이 없습니다.</td></tr>`
            : denEval.dentureItems.map(i => `<tr data-cat="denture" class="row-hosp"><td>${escapeSafeHtml(i.treatmentStartDate)}</td><td>${escapeSafeHtml(i.displayTitle || `[${i.cleanCode}] ${i.cleanDxName}`)}</td><td><span class="uw-badge b-hosp">틀니</span></td><td style="text-align:center;">1일</td><td>${escapeSafeHtml(i.medicalCenter)}</td><td style="text-align:center;"><span class="point-tag tag-warn">고지필요</span></td></tr>`).join('');

        dHtml += `<tr class="group-header-row" data-period-group="cavity"><td colspan="6">2. 최근 1년 이내 충치(치아우식증) · 신경치료(치수염)</td></tr>`;
        dHtml += denEval.cavityItems.length === 0
            ? `<tr data-cat="cavity"><td colspan="6" class="clean-pass-td">최근 1년 이내 충치·신경치료 내역이 없습니다.</td></tr>`
            : denEval.cavityItems.map(i => `<tr data-cat="cavity" class="row-treat7"><td>${escapeSafeHtml(i.treatmentStartDate)}</td><td>[${escapeSafeHtml(i.cleanCode)}] ${escapeSafeHtml(i.cleanDxName)}</td><td><span class="uw-badge b-treat7">${escapeSafeHtml(i.cavityType || '1년내 충치')}</span></td><td style="text-align:center;">${escapeSafeHtml(i.numberVisitDays)}일</td><td>${escapeSafeHtml(i.medicalCenter)}</td><td style="text-align:center;"><span class="point-tag tag-warn">고지필요</span></td></tr>`).join('');

        dHtml += `<tr class="group-header-row" data-period-group="perio"><td colspan="6">3. 최근 5년 이내 치주질환 수술 · 발치 · 치아상실</td></tr>`;
        dHtml += denEval.perioItems.length === 0
            ? `<tr data-cat="perio"><td colspan="6" class="clean-pass-td">최근 5년 이내 치주수술 및 발치 내역이 없습니다.</td></tr>`
            : denEval.perioItems.map(i => `<tr data-cat="perio" class="row-surg"><td>${escapeSafeHtml(i.treatmentStartDate)}</td><td>${escapeSafeHtml(i.codeName)}</td><td><span class="uw-badge b-surg">${escapeSafeHtml(i.perioType || '치주수술·발치')}</span></td><td style="text-align:center;">1회</td><td>${escapeSafeHtml(i.medicalCenter)}</td><td style="text-align:center;"><span class="point-tag tag-warn">고지필요</span></td></tr>`).join('');

        const allVisits = denEval.allDentalVisits5y || [];
        dHtml += `<tr class="group-header-row" data-period-group="visits"><td colspan="6">4. 최근 5년 전체 치과 방문 이력 (${allVisits.length}건 · 스케일링·1년 경과 치료 등 참고)</td></tr>`;
        dHtml += allVisits.length === 0
            ? `<tr data-cat="visits"><td colspan="6" class="clean-pass-td">최근 5년 이내 치과 방문 이력이 없습니다.</td></tr>`
            : allVisits.map(i => `
                <tr data-cat="visits">
                    <td>${escapeSafeHtml(i.treatmentStartDate)}</td>
                    <td>
                        <b>[${escapeSafeHtml(i.cleanCode)}] ${escapeSafeHtml(i.cleanDxName)}</b>
                        ${i.procSummary ? `<div style="font-size:11.5px; color:#64748b; margin-top:2px;">처치: ${escapeSafeHtml(i.procSummary)}</div>` : ''}
                    </td>
                    <td><span class="uw-badge b-muted">치과 방문</span></td>
                    <td style="text-align:center;">${escapeSafeHtml(i.numberVisitDays)}일</td>
                    <td>${escapeSafeHtml(i.medicalCenter)}</td>
                    <td style="text-align:center;"><span class="point-tag tag-pass">참고</span></td>
                </tr>
            `).join('');

        denTableTbody.innerHTML = dHtml;
    }

    // TAB 5 모든진료내역 & TAB 6 모든투약내역 (data-date 부여로 기간필터 지원)
    const numFmt = (n) => Number(String(n || 0).replace(/[^0-9-]/g, '') || 0).toLocaleString('ko-KR') + '원';
    setElText('medResMetricNum', `병·의원 ${hospitalBasicList.length}건`);

    const basicTbody = document.querySelector('#medBasic tbody');
    if (basicTbody) {
        basicTbody.innerHTML = hospitalBasicList.length === 0
            ? '<tr><td colspan="9" style="text-align:center; padding:32px; color:#94a3b8;">조회된 진료내역이 없습니다.</td></tr>'
            : hospitalBasicList.map(item => {
                const isHosp = item.inOutpatient.includes('입원');
                return `
                    <tr data-date="${escapeSafeHtml(item.treatmentStartDate)}" data-warn="${isHosp ? '1' : '0'}" class="${isHosp ? 'row-hosp' : ''}">
                        <td>${escapeSafeHtml(item.treatmentStartDate)}</td>
                        <td style="font-weight:600;">${escapeSafeHtml(item.medicalCenter)}</td>
                        <td>${isHosp ? `<span class="uw-badge b-hosp">입원(${escapeSafeHtml(item.diagDept)})</span>` : escapeSafeHtml(item.diagDept)}</td>
                        <td><span class="uw-badge ${isHosp ? 'b-hosp' : 'b-muted'}">${escapeSafeHtml(item.cleanCode)}</span></td>
                        <td style="font-weight:600;">${escapeSafeHtml(item.cleanDxName)}</td>
                        <td style="text-align:center; font-weight:${isHosp ? '800' : '400'};">${escapeSafeHtml(item.numberVisitDays)}일</td>
                        <td style="text-align:right; color:#2563eb;">${numFmt(item.medicalExpensesIPaid)}</td>
                        <td style="text-align:right; color:#64748b;">${numFmt(item.amtBenefited)}</td>
                        <td style="text-align:right; font-weight:700;">${numFmt(item.totalMedicalExpenses)}</td>
                    </tr>
                `;
            }).join('');
    }

    const detailTbody = document.querySelector('#medDetail tbody');
    if (detailTbody) {
        detailTbody.innerHTML = detailList.length === 0
            ? '<tr><td colspan="7" style="text-align:center; padding:32px; color:#94a3b8;">주요 처치·수술·검사 내역이 없습니다.</td></tr>'
            : detailList.map(item => {
                const isSurg = isSurgeryDetailRecord(item);
                const isEx = !isSurg && isExamDetailRecord(item);
                const badge = isSurg
                    ? `<span class="uw-badge b-surg">수술</span>`
                    : (isEx ? `<span class="uw-badge b-treat7">검사</span>` : `<span class="uw-badge b-muted">처치/투약</span>`);
                return `
                    <tr data-date="${escapeSafeHtml(item.treatmentStartDate)}" data-warn="${(isSurg || isEx) ? '1' : '0'}" class="${isSurg ? 'row-surg' : ''}">
                        <td>${escapeSafeHtml(item.treatmentStartDate)}</td>
                        <td style="font-weight:600;">${escapeSafeHtml(item.medicalCenter)}</td>
                        <td>${badge}</td>
                        <td style="font-weight:600;">${escapeSafeHtml(item.codeName)}</td>
                        <td style="text-align:center;">${escapeSafeHtml(item.singleDose)}</td>
                        <td style="text-align:center;">${escapeSafeHtml(item.singleDoseCount)}</td>
                        <td style="text-align:center;">${escapeSafeHtml(item.totalDosingDays)}일</td>
                    </tr>
                `;
            }).join('');
    }

    const orgsTbody = document.querySelector('#medOrgs tbody');
    if (orgsTbody) {
        orgsTbody.innerHTML = orgs.length === 0
            ? '<tr><td colspan="5" style="text-align:center; padding:32px; color:#94a3b8;">조회된 의료기관 내역이 없습니다.</td></tr>'
            : orgs.map(o => `
                <tr>
                    <td style="font-weight:600;">${escapeSafeHtml(cleanHospitalDisplay(o.medicalCenter))}</td>
                    <td style="text-align:center; font-weight:600;">${escapeSafeHtml(formatOrgDaysLabel(o.daysHsptTrtm))}</td>
                    <td style="text-align:right; color:#2563eb; font-weight:600;">${numFmt(o.medicalExpensesIPaid)}</td>
                    <td style="text-align:right; color:#64748b;">${numFmt(o.amtBenefited)}</td>
                    <td style="text-align:right; font-weight:700;">${numFmt(o.totalMedicalExpenses)}</td>
                </tr>
            `).join('');
    }

    const maxDrugDays = drugList.reduce((m, d) => Math.max(m, Number(d.totalDosingDays || 0)), 0);
    setElText('drugResMetricNum', `총 ${drugList.length}건 (1회 최장 ${maxDrugDays}일)`);
    setElText('drugResMetricUnit', `3개월 5대약물 ${stdEval.specialDrugs3m.length}건 · 5년 30일이상 ${stdEval.drug30dItems.length}종`);

    const drugTbody = document.querySelector('#drugTable tbody');
    if (drugTbody) {
        const rowsHtml = drugList.map(item => {
            const days = Number(item.totalDosingDays || 0);
            const specialCat = detectFiveMajorDrug(item);
            const sensCat = detectUnderwritingSensitiveDrug(item);
            const isWarn = days >= 30 || Boolean(specialCat) || Boolean(sensCat);
            let badgeHtml = `<span class="uw-badge b-muted">일반처방</span>`;
            let rowCls = '';
            if (sensCat) { badgeHtml = `<span class="uw-badge b-special">주의(${escapeSafeHtml(sensCat)})</span>`; rowCls = 'row-special'; }
            else if (specialCat) { badgeHtml = `<span class="uw-badge b-Visit3m">5대약물(${escapeSafeHtml(specialCat)})</span>`; }
            else if (days >= 30) { badgeHtml = `<span class="uw-badge b-drug30">30일이상</span>`; rowCls = 'row-drug30'; }

            return `
                <tr data-date="${escapeSafeHtml(item.treatmentStartDate)}" data-warn="${isWarn ? '1' : '0'}" class="${rowCls}">
                    <td>${escapeSafeHtml(item.treatmentStartDate)}</td>
                    <td>
                        <span class="uw-badge b-muted" style="margin-right:4px;">${escapeSafeHtml(item.dxCode)}</span>
                        <span style="font-weight:700;">${escapeSafeHtml(item.dxName)}</span>
                    </td>
                    <td>
                        <div style="font-weight:700;">${escapeSafeHtml(item.shortMedName)}</div>
                        <div style="font-size:11px; color:#64748b;">${escapeSafeHtml(item.componentName.split('(')[0])}</div>
                    </td>
                    <td style="font-weight:600;">${escapeSafeHtml(item.purpose)}</td>
                    <td style="text-align:center; font-weight:700; ${days >= 30 ? 'color:#2563eb;' : ''}">${days}일</td>
                    <td style="font-weight:600;">${escapeSafeHtml(item.medicalCenter)}</td>
                    <td style="text-align:center;">${badgeHtml}</td>
                </tr>
            `;
        }).join('');
        drugTbody.innerHTML = rowsHtml + `<tr id="drugNoWarnRow" style="display:${drugList.length === 0 ? '' : 'none'};"><td colspan="7" class="clean-pass-td">조회된 처방·투약 내역이 없습니다.</td></tr>`;
    }

    // 비동기 병렬 호출: (1) AI 브리핑 요약, (2) 유병자 예외질환 26개 보험사 매칭
    requestAiUnderwritingBriefing({
        patientName: cleanName,
        strategicEngineVerdict: fullEval.headlineVerdict,
        standard: {
            pass: stdEval.pass,
            episodes3m: stdEval.episodes3m,
            specialDrugs3m: stdEval.specialDrugs3m.map(d => ({ dxCode: d.dxCode, dxName: d.dxName, name: d.shortMedName, category: d.specialCategory })),
            additionalExams1y: stdEval.items1y,
            hospitalizations5y: stdEval.hospItems5y,
            surgeries5y: stdEval.surgItems5y,
            continuous7DaysTreat5y: stdEval.treat7dItems,
            continuous30DaysDrugs5y: fullEval.groupedDrug30ByDx,
            critical11Diseases5y: stdEval.dis11Items,
            anorectalIndemnityOnly5y: stdEval.dis11IndemnityOnly
        },
        simple: {
            pass: simEval.pass,
            grade: simEval.grade,
            desc: simEval.desc,
            findings3m: simEval.findings3m,
            dis6Items: simEval.dis6Items
        }
    }, options);

    requestExceptionDiseaseLookup(simEval);
}

// =========================================================================
// 7. A4 정사이즈 미리보기 & 백지·잘림 없는 PDF 다운로드 엔진
// =========================================================================
function ensurePdfModalsExist() {
    let st = document.getElementById('uwA4PreviewFixStyle');
    if (!st) {
        st = document.createElement('style');
        st.id = 'uwA4PreviewFixStyle';
        document.head.appendChild(st);
    }
    st.textContent = `
        .a4-preview-page {
            width: 794px !important;
            min-width: 794px !important;
            max-width: 794px !important;
            height: 1123px !important;
            min-height: 1123px !important;
            max-height: 1123px !important;
            background: #ffffff !important;
            color: #0f172a !important;
            padding: 28px 30px 24px 30px !important;
            box-shadow: 0 14px 34px rgba(0,0,0,0.35);
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            overflow: hidden !important;
            box-sizing: border-box !important;
        }
        .a4-preview-page .verdict-hero-card { padding: 13px 15px 11px; border-radius: 10px; box-shadow: none; margin-bottom: 10px; }
        .a4-preview-page .verdict-headline { font-size: 14.5px; }
        .a4-preview-page .verdict-reason { font-size: 10.5px; }
        .a4-preview-page .kpi-inline-strip { display: grid !important; grid-template-columns: repeat(4, 1fr) !important; gap: 6px !important; margin-top: 10px !important; padding-top: 9px !important; }
        .a4-preview-page .kpi-inline-item { padding: 6px 8px; }
        .a4-preview-page .kpi-inline-val { font-size: 12px; }
        .a4-preview-page .kpi-inline-sub { font-size: 9.5px; }
        .a4-preview-page .simple-4check-card { padding: 11px 13px; border-radius: 10px; }
        .a4-preview-page .simple-4check-title { font-size: 11.5px; margin-bottom: 8px; }
        .a4-preview-page .exec-grid-checklist { display: grid !important; grid-template-columns: repeat(2, 1fr) !important; gap: 7px !important; }
        .a4-preview-page .exec-check-item { padding: 8px 10px; }
        .a4-preview-page .exec-check-title { font-size: 10.5px; }
        .a4-preview-page .exec-chip { font-size: 9.5px; padding: 2px 6px; }
        .a4-preview-page .tbl-box {
            width: 100% !important;
            max-width: 100% !important;
            overflow: hidden !important;
            margin-bottom: 8px !important;
        }
        .a4-preview-page table.sgez-tbl {
            width: 100% !important;
            max-width: 100% !important;
            table-layout: fixed !important;
            border-collapse: collapse !important;
            font-size: 9.5px !important;
        }
        .a4-preview-page table.sgez-tbl th {
            padding: 5px 4px !important;
            font-size: 9.5px !important;
            white-space: nowrap !important;
            overflow: hidden !important;
            text-overflow: ellipsis !important;
        }
        .a4-preview-page table.sgez-tbl td {
            padding: 5px 5px !important;
            font-size: 9.5px !important;
            white-space: normal !important;
            word-break: keep-all !important;
            overflow-wrap: break-word !important;
            line-height: 1.35 !important;
        }
        .a4-preview-page .uw-badge,
        .a4-preview-page .point-tag {
            font-size: 9px !important;
            padding: 2px 5px !important;
        }
    `;
}

function loadPdfLibIfNeeded(src) {
    return new Promise((resolve, reject) => {
        if (document.querySelector(`script[src="${src}"]`)) return resolve();
        const s = document.createElement('script');
        s.src = src;
        s.onload = () => resolve();
        s.onerror = () => reject(new Error('PDF 라이브러리 로드 실패: ' + src));
        document.head.appendChild(s);
    });
}

function openPdfSelectModal() {
    if (!window._lastFullEval) {
        notifyUser('먼저 심사 완료된 고객 리포트를 열어주세요.', 'warning');
        return;
    }
    const modal = document.getElementById('uPdfSelectModal');
    if (modal) modal.style.display = 'flex';
}

function closePdfSelectModal() {
    const modal = document.getElementById('uPdfSelectModal');
    if (modal) modal.style.display = 'none';
}

function setPdfPreset(mode) {
    const isAll = mode === 'all';
    const ids = {
        pdfOptSummary: true,
        pdfOptStandard: true,
        pdfOptSimple: true,
        pdfOptDental: isAll,
        pdfOptAllMed: isAll,
        pdfOptAllDrug: isAll
    };
    Object.entries(ids).forEach(([id, val]) => {
        const el = document.getElementById(id);
        if (el) el.checked = val;
    });
}

function closePdfPreviewModal() {
    const prevModal = document.getElementById('uPdfPreviewModal');
    const container = document.getElementById('pdfPreviewPagesContainer');
    if (prevModal) prevModal.style.display = 'none';
    if (container) container.innerHTML = '';
}

function backToPdfOptions() {
    closePdfPreviewModal();
    openPdfSelectModal();
}

function openPdfPreviewModal() {
    try {
        ensurePdfModalsExist();

        const incSummary = document.getElementById('pdfOptSummary')?.checked;
        const incStd = document.getElementById('pdfOptStandard')?.checked;
        const incSim = document.getElementById('pdfOptSimple')?.checked;
        const incDen = document.getElementById('pdfOptDental')?.checked;
        const incMed = document.getElementById('pdfOptAllMed')?.checked;
        const incDrug = document.getElementById('pdfOptAllDrug')?.checked;

        if (!incSummary && !incStd && !incSim && !incDen && !incMed && !incDrug) {
            notifyUser('최소 1개 이상의 출력 항목을 선택해주세요.', 'warning');
            return;
        }

        closePdfSelectModal();

        const prevModal = document.getElementById('uPdfPreviewModal');
        const container = document.getElementById('pdfPreviewPagesContainer');
        const pageCntLabel = document.getElementById('pdfPrevPageCount');
        if (!prevModal || !container) return;

        container.innerHTML = '';
        prevModal.style.display = 'flex';
        container.scrollTop = 0;

        const custName = window._currentPatientName || '고객';
        const todayStr = formatLocalDate(new Date());
        const MAX_CONTENT_H = 985;

        const pages = [];
        let curContent = null;

        const addNewA4Sheet = (isFirstPage = false) => {
            const sheet = document.createElement('div');
            sheet.className = 'a4-preview-page';

            const content = document.createElement('div');
            content.className = 'a4-page-content';

            if (isFirstPage) {
                const header = document.createElement('div');
                header.style.cssText = 'border-bottom:2.5px solid #113f67; padding-bottom:8px; margin-bottom:8px; display:flex; justify-content:space-between; align-items:flex-end;';
                header.innerHTML = `
                    <div>
                        <div style="font-size:10px; font-weight:800; color:#113f67; letter-spacing:0.5px;">WERACLE LAB · AI UNDERWRITING REPORT</div>
                        <div style="font-size:17.5px; font-weight:900; color:#0f172a; margin-top:2px;">${escapeSafeHtml(custName)} 님 AI 언더라이팅 심사 분석 리포트</div>
                    </div>
                    <div style="font-size:11px; color:#64748b; font-weight:700;">발행일: ${todayStr}</div>
                `;
                content.appendChild(header);

                const lagNote = document.createElement('div');
                lagNote.style.cssText = 'background:#eff6ff; border:1px solid #bfdbfe; border-left:3.5px solid #113f67; border-radius:6px; padding:6px 10px; margin-bottom:10px; font-size:9.8px; color:#1e3a8a; line-height:1.42;';
                lagNote.innerHTML = `<b>[필수 확인]</b> 심평원·건보공단 전산 반영 시차(통상 1~3개월) 및 비급여 미조회 특성상, <b>최근 3개월 이내 실제 병원 내원·검사·투약 여부는 반드시 고객님께 직접 재확인</b>해 주시기 바랍니다.`;
                content.appendChild(lagNote);
            }

            const footer = document.createElement('div');
            footer.className = 'a4-page-footer';
            footer.style.cssText = 'width:100%; padding-top:7px; border-top:1px solid #e2e8f0; display:flex; justify-content:space-between; font-size:10px; color:#64748b;';
            footer.innerHTML = `
                <span>위라클랩 AI 언더라이팅 리포트 (${escapeSafeHtml(custName)} 님)</span>
                <span class="a4-pg-num"></span>
            `;

            sheet.appendChild(content);
            sheet.appendChild(footer);
            container.appendChild(sheet);
            pages.push(sheet);
            curContent = content;
            return content;
        };

        addNewA4Sheet(true);

        if (incSummary) {
            const execSrc = document.getElementById('uwExecutiveBoard');
            if (execSrc) {
                const clone = execSrc.cloneNode(true);
                clone.querySelectorAll('.no-print').forEach(el => el.remove());
                clone.style.marginBottom = '10px';
                curContent.appendChild(clone);
                if (curContent.offsetHeight > MAX_CONTENT_H) {
                    // 요약 보드가 매우 길면 칩 크기를 살짝 압축해 1페이지 잘림 방지
                    clone.style.zoom = '0.9';
                }
            }
        }

        const paginateTableIntoA4 = (title, color, tableSelector, colPercents = []) => {
            const srcTbl = document.querySelector(tableSelector);
            if (!srcTbl) return;

            const thead = srcTbl.querySelector('thead');
            const allRows = Array.from(srcTbl.querySelectorAll('tbody > tr')).filter(tr => {
                if (tr.classList.contains('no-print') || tr.classList.contains('exc-drawer-row')) return false;
                if (tr.id === 'drugNoWarnRow' && (window._currentDrugList || []).length > 0) return false;
                return true;
            });
            if (allRows.length === 0) return;

            const makeHeading = (cont = false) => {
                const h = document.createElement('div');
                h.className = 'a4-sec-heading';
                h.style.cssText = `font-size:12px; font-weight:900; color:${color}; margin:8px 0 5px 0; padding-bottom:3px; border-bottom:2px solid ${color};`;
                h.innerText = cont ? `${title} (계속)` : title;
                return h;
            };

            const makeTableShell = () => {
                const box = document.createElement('div');
                box.className = 'tbl-box';
                const tbl = document.createElement('table');
                tbl.className = 'sgez-tbl';

                if (colPercents.length > 0) {
                    const cg = document.createElement('colgroup');
                    colPercents.forEach(w => {
                        const col = document.createElement('col');
                        col.style.width = w;
                        cg.appendChild(col);
                    });
                    tbl.appendChild(cg);
                }

                if (thead) {
                    const thClone = thead.cloneNode(true);
                    thClone.querySelectorAll('th').forEach(th => th.style.removeProperty('width'));
                    tbl.appendChild(thClone);
                }
                const tb = document.createElement('tbody');
                tbl.appendChild(tb);
                box.appendChild(tbl);
                return { box, tb };
            };

            const cloneRow = (tr) => {
                const r = tr.cloneNode(true);
                r.style.display = '';
                r.querySelectorAll('td').forEach(td => td.style.removeProperty('width'));
                r.querySelectorAll('.no-print').forEach(el => el.remove());
                return r;
            };

            const hadExisting = curContent.children.length > 0;
            let heading = makeHeading(false);
            let { box, tb } = makeTableShell();
            tb.appendChild(cloneRow(allRows[0]));

            curContent.appendChild(heading);
            curContent.appendChild(box);

            if (hadExisting && curContent.offsetHeight > MAX_CONTENT_H) {
                curContent.removeChild(heading);
                curContent.removeChild(box);
                addNewA4Sheet(false);
                curContent.appendChild(heading);
                curContent.appendChild(box);
            }

            for (let i = 1; i < allRows.length; i++) {
                const rClone = cloneRow(allRows[i]);
                tb.appendChild(rClone);

                if (curContent.offsetHeight > MAX_CONTENT_H && tb.children.length > 1) {
                    tb.removeChild(rClone);
                    addNewA4Sheet(false);
                    const nextHead = makeHeading(true);
                    const nextShell = makeTableShell();
                    box = nextShell.box;
                    tb = nextShell.tb;
                    tb.appendChild(rClone);
                    curContent.appendChild(nextHead);
                    curContent.appendChild(box);
                }
            }
        };

        if (incStd) paginateTableIntoA4('■ 일반심사(건강체) 계약전 알릴의무 정밀 분류표', '#113f67', '#stdTable', ['14%', '35%', '17%', '9%', '15%', '10%']);
        if (incSim) paginateTableIntoA4('■ 유병자(간편심사 3/N/5) 경과기간 및 고지 분석표', '#059669', '#simTable', ['14%', '34%', '16%', '9%', '15%', '12%']);
        if (incDen) paginateTableIntoA4('■ 치아보험 3대 고지 점검표', '#113f67', '#denTable', ['14%', '34%', '16%', '9%', '16%', '11%']);
        if (incMed) {
            paginateTableIntoA4('■ 최근 5년 전체 병·의원 기본 진료내역', '#113f67', '#medBasic table', ['10%', '16%', '11%', '8%', '22.5%', '5.5%', '9%', '9%', '9%']);
            paginateTableIntoA4('■ 최근 5년 세부 처치 · 수술 · 검사 내역', '#113f67', '#medDetail table', ['10%', '18%', '10%', '41%', '7%', '7%', '7%']);
            paginateTableIntoA4('■ 방문 병·의원 요약', '#113f67', '#medOrgs table', ['34%', '21%', '15%', '15%', '15%']);
        }
        if (incDrug) {
            paginateTableIntoA4('■ 최근 5년 전체 처방·투약 내역 (상병코드 매칭)', '#113f67', '#drugTable', ['10%', '23%', '24%', '12%', '8%', '13%', '10%']);
        }

        const total = pages.length;
        pages.forEach((p, i) => {
            const pgEl = p.querySelector('.a4-pg-num');
            if (pgEl) pgEl.innerText = `${i + 1} / ${total} 페이지`;
        });
        if (pageCntLabel) pageCntLabel.innerText = `총 ${total} 페이지 (A4 규격)`;
    } catch (err) {
        console.error('[Preview Error]', err);
        notifyUser('미리보기 생성 오류: ' + err.message, 'error');
    }
}

async function savePreviewedPdfFile() {
    const pages = Array.from(document.querySelectorAll('#pdfPreviewPagesContainer .a4-preview-page'));
    if (pages.length === 0) {
        notifyUser('저장할 미리보기 페이지가 없습니다.', 'warning');
        return;
    }

    const btn = document.getElementById('btnSaveFinalPdf');
    const origHtml = btn ? btn.innerHTML : '';
    if (btn) btn.disabled = true;

    const custName = window._currentPatientName || '고객';
    const todayStr = formatLocalDate(new Date());

    const captureSlot = document.createElement('div');
    captureSlot.style.cssText = 'position:fixed; top:0; left:0; width:794px; height:1123px; z-index:99998; background:#ffffff; overflow:hidden; pointer-events:none;';
    document.body.appendChild(captureSlot);

    const prevWinScrollY = window.scrollY || 0;
    window.scrollTo(0, 0);

    try {
        if (typeof window.html2canvas !== 'function') {
            await loadPdfLibIfNeeded('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js');
        }
        if (!window.jspdf || !window.jspdf.jsPDF) {
            await loadPdfLibIfNeeded('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
        }

        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });

        for (let i = 0; i < pages.length; i++) {
            if (btn) {
                btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> 다운로드 생성 중 (${i + 1}/${pages.length}쪽)...`;
            }

            captureSlot.innerHTML = '';
            const pageCopy = pages[i].cloneNode(true);
            pageCopy.style.margin = '0';
            pageCopy.style.boxShadow = 'none';
            captureSlot.appendChild(pageCopy);

            await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

            const canvas = await window.html2canvas(pageCopy, {
                scale: 2,
                useCORS: true,
                allowTaint: false,
                backgroundColor: '#ffffff',
                logging: false,
                width: 794,
                height: 1123,
                windowWidth: 794,
                windowHeight: 1123,
                x: 0,
                y: 0,
                scrollX: 0,
                scrollY: 0
            });

            const imgData = canvas.toDataURL('image/jpeg', 0.94);
            if (i > 0) pdf.addPage();
            pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');

            canvas.width = 0;
            canvas.height = 0;
        }

        pdf.save(`AI언더라이팅_${custName}_${todayStr}.pdf`);
        notifyUser(`${custName} 님의 A4 PDF 리포트(총 ${pages.length}페이지) 다운로드가 완료되었습니다!`, 'success');
    } catch (err) {
        console.error('[PDF Save Error]', err);
        notifyUser('PDF 파일 저장 중 오류가 발생했습니다: ' + err.message, 'error');
    } finally {
        if (captureSlot.parentNode) captureSlot.parentNode.removeChild(captureSlot);
        window.scrollTo(0, prevWinScrollY);
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = origHtml;
        }
    }
}

// ========================================================
// 8. 페이지 초기 진입 시 세션 요청 및 심사 현황 리스트 자동 로드
// ========================================================
document.addEventListener('DOMContentLoaded', () => {
    resolvePlannerSessionFromStorage();
    bindUwQueueEvents();
    try {
        if (window.parent && window.parent !== window) {
            window.parent.postMessage({ type: 'REQUEST_SESSION' }, '*');
        }
    } catch (e) {}
    setTimeout(() => {
        loadUwRequestList(false);
    }, 150);
});

// 전역 바인딩 (기존 호환성 100% 유지 + 신규 함수 추가)
window.switchMainTab = switchMainTab;
window.filterStandard = filterStandard;
window.selectStdPeriod = selectStdPeriod;
window.filterSimple = filterSimple;
window.filterDental = filterDental;
window.filterDrugs = filterDrugs;
window.applyDrugFilters = applyDrugFilters;
window.filterAllMedical = filterAllMedical;
window.applyMedicalFilters = applyMedicalFilters;
window.openAuthModal = openAuthModal;
window.closeAuthModal = closeAuthModal;
window.getUnderwritingApiUrl = getUnderwritingApiUrl;
window.callUnderwritingApi = callUnderwritingApi;
window.requestNhisAuth = requestNhisAuth;
window.copyUwText = copyUwText;
window.renderUnderwritingData = renderUnderwritingData;
window.openPdfSelectModal = openPdfSelectModal;
window.closePdfSelectModal = closePdfSelectModal;
window.setPdfPreset = setPdfPreset;
window.openPdfPreviewModal = openPdfPreviewModal;
window.closePdfPreviewModal = closePdfPreviewModal;
window.backToPdfOptions = backToPdfOptions;
window.savePreviewedPdfFile = savePreviewedPdfFile;
window.downloadUnderwritingPdf = openPdfSelectModal;
window.toggleUwQueuePanel = toggleUwQueuePanel;
window.setQueueStatusFilter = setQueueStatusFilter;
window.closeActiveUwReport = closeActiveUwReport;
window.loadUwRequestList = loadUwRequestList;
window.openSavedUwReport = openSavedUwReport;
window.deleteUwRequestItem = deleteUwRequestItem;
window.openLinkSendModal = openLinkSendModal;
window.closeLinkSendModal = closeLinkSendModal;
window.createCustomerAuthLink = createCustomerAuthLink;
window.copyGeneratedLinkMessage = copyGeneratedLinkMessage;
window.copyExistingAuthLink = copyExistingAuthLink;
window.resendUwInvite = resendUwInvite;
window.toggleExcDrawer = toggleExcDrawer;
window.toggleDrawerRawTable = toggleDrawerRawTable;
window.filterExcDrawer = filterExcDrawer;
window.openSingleInsurerExcModal = openSingleInsurerExcModal;
window.openExcCompareModal = openExcCompareModal;
window.closeExcCompareModal = closeExcCompareModal;

