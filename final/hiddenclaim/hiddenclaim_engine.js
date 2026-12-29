const HC_API_URL = '/api/hidden_claim';
// 업로드하신 가이드 이미지 URL(Supabase Storage 또는 프로젝트 내 경로)로 교체해 주세요.
const HC_AUTH_GUIDE_IMAGE_URL = 'https://tjohrovsvgnkrlqhjkwt.supabase.co/storage/v1/object/public/mata%20image/aadad.png';

let _hcPlanner = { id: '', name: '담당 설계사', company: '', phone: '' };
let _hcQueue = [];
let _hcSelectedId = null;
let _hcCurrentReport = null;
let _hcCurrentTab = 'briefing';
let _hcTargetScope = 'self'; // 'self' | 'family'
let _hcSilsonFilter = 'eligible'; // 'eligible' | 'hospital' | 'pharmacy' | 'expiring' | 'all_including_zero'

function showHcToast(msg) {
    const el = document.getElementById('toastBar');
    if (!el) return;
    el.innerText = msg;
    el.style.display = 'block';
    clearTimeout(window._hcToastTimer);
    window._hcToastTimer = setTimeout(() => { el.style.display = 'none'; }, 2600);
}

function escapeHtml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function formatWon(n) {
    return `${Math.max(0, Math.round(Number(n || 0))).toLocaleString()}원`;
}

function cleanInstitutionDisplayName(name) {
    return String(name || '')
        .replace(/\[[^\]]*\]/g, '')
        .replace(/\([^)]*\)/g, '')
        .replace(/^학교법인\s*을지학원\s*/, '')
        .trim();
}

function isPharmacyItem(item) {
    return item.institutionType === '약국' || item.treatmentType === '처방조제';
}

function syncQueuePanelHeight() {
    const queueList = document.getElementById('hcQueueList');
    if (!queueList) return;
    const queuePanel = queueList.closest('.hc-queue-panel') || queueList.closest('.queue-box') || queueList.parentElement;
    const rightCol = document.getElementById('emptyReportState')?.style.display !== 'none'
        ? document.getElementById('emptyReportState')
        : document.getElementById('activeReportContent');

    if (window.innerWidth <= 980) {
        if (queuePanel) { queuePanel.style.height = 'auto'; queuePanel.style.maxHeight = 'none'; }
        queueList.style.maxHeight = '260px';
        return;
    }
    if (queuePanel && rightCol) {
        const targetH = Math.max(460, rightCol.offsetHeight || 0);
        queuePanel.style.height = `${targetH}px`;
        queuePanel.style.maxHeight = `${targetH}px`;
        queuePanel.style.display = 'flex';
        queuePanel.style.flexDirection = 'column';
        queuePanel.style.overflow = 'hidden';

        queueList.style.flex = '1 1 auto';
        queueList.style.minHeight = '0';
        queueList.style.maxHeight = 'none';
        queueList.style.overflowY = 'auto';
    }
}

function applyCompactQueueLayout() {
    const queueList = document.getElementById('hcQueueList');
    const queueCard = queueList ? (queueList.closest('.hc-queue-panel') || queueList.closest('.queue-box') || queueList.parentElement) : null;
    if (queueCard && queueCard.parentElement) {
        const parent = queueCard.parentElement;
        const cs = window.getComputedStyle(parent);
        if (cs.display === 'grid') {
            parent.style.gridTemplateColumns = '268px minmax(0, 1fr)';
            parent.style.alignItems = 'start';
        } else if (cs.display === 'flex') {
            parent.style.alignItems = 'flex-start';
            queueCard.style.flex = '0 0 268px';
            queueCard.style.width = '268px';
            queueCard.style.maxWidth = '268px';
        }
    }
    syncQueuePanelHeight();
}

function renderPlannerOnboardingGuide() {
    applyCompactQueueLayout();
    const emptyEl = document.getElementById('emptyReportState');
    if (!emptyEl) return;

    emptyEl.innerHTML = `
        <div style="text-align:left; width:100%; padding:4px 4px;">
            <div style="padding-bottom:12px; border-bottom:1px solid #e2e8f0; margin-bottom:16px;">
                <div style="font-size:21px; font-weight:800; color:#113f67; letter-spacing:-0.3px;">
                    숨은 보험금 찾기로 새로운 고객을 발굴하세요!
                </div>
            </div>

            <div class="hc-guide-grid" style="display:grid; grid-template-columns:minmax(360px, 1.2fr) minmax(270px, 1fr); gap:18px; align-items:stretch;">
                <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:12px; padding:0; overflow:hidden; min-height:460px; display:flex;">
                    <img src="${escapeHtml(HC_AUTH_GUIDE_IMAGE_URL)}" alt="고객 인증 링크 입력 화면"
                         style="width:100%; height:100%; object-fit:cover; display:block;"
                         onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                    <div style="display:none; width:100%; padding:28px 12px; align-items:center; justify-content:center; background:#f8fafc; font-size:12.5px; color:#64748b; text-align:center;">
                        가이드 이미지(<code>HC_AUTH_GUIDE_IMAGE_URL</code>)를 연결해 주세요.
                    </div>
                </div>

                <div style="display:flex; flex-direction:column; gap:11px; height:100%;">
                    <div style="flex:1; background:#ffffff; border:1px solid #cbd5e1; border-left:5px solid #113f67; border-radius:11px; padding:14px 16px; display:flex; flex-direction:column; justify-content:center;">
                        <div style="font-size:14px; font-weight:800; color:#113f67; margin-bottom:5px;">간편인증 2회 진행</div>
                        <div style="font-size:12.5px; color:#334155; line-height:1.55;">
                            건보·홈택스 조회를 위해 인증 알림이 <b>2번</b> 발송됩니다. 링크 발송 전 "인증 요청이 두 번 오니 끝까지 승인해 주세요"라고 안내하면 이탈이 크게 줄어듭니다.
                        </div>
                    </div>

                    <div style="flex:1; background:#ffffff; border:1px solid #cbd5e1; border-left:5px solid #0284c7; border-radius:11px; padding:14px 16px; display:flex; flex-direction:column; justify-content:center;">
                        <div style="font-size:14px; font-weight:800; color:#113f67; margin-bottom:5px;">신정원(내보험다보여) 연동</div>
                        <div style="font-size:12.5px; color:#334155; line-height:1.55;">
                            아이디 가입·인증이 번거로울 수 있으나 연동 시 기지급 대조 정확도가 높아지고, <b>미연동 시에도 건보·홈택스 기준으로 조회·분석이 가능</b>합니다.
                        </div>
                    </div>

                    <div style="flex:1; background:#ffffff; border:1px solid #cbd5e1; border-left:5px solid #059669; border-radius:11px; padding:14px 16px; display:flex; flex-direction:column; justify-content:center;">
                        <div style="font-size:14px; font-weight:800; color:#113f67; margin-bottom:5px;">국세청 간소화 자료 대상</div>
                        <div style="font-size:12.5px; color:#334155; line-height:1.55;">
                            연말정산 간소화 의료비·실손 수령액 자료가 제공되는 대상 위주로 조회되며, 내역이 없거나 비대상이어도 건보 이력 기준으로 미청구 추정이 산출됩니다.
                        </div>
                    </div>

                    <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:11px 15px; font-size:12px; color:#475569; line-height:1.5;">
                        <b>보안 안내:</b> 주민등록번호와 신정원 비밀번호는 조회 직후 저장하지 않고 즉시 폐기되며, 분석 리포트는 <b>7일 보관 후 자동 영구 파기</b>됩니다.
                    </div>
                </div>
            </div>
        </div>
    `;
    requestAnimationFrame(syncQueuePanelHeight);
}

function showOnboardingGuidePanel() {
    _hcSelectedId = null;
    _hcCurrentReport = null;
    renderHcQueue();
    const emptyEl = document.getElementById('emptyReportState');
    const activeEl = document.getElementById('activeReportContent');
    if (activeEl) activeEl.style.display = 'none';
    if (emptyEl) {
        renderPlannerOnboardingGuide();
        emptyEl.style.display = 'block';
    }
    requestAnimationFrame(syncQueuePanelHeight);
}

function resolvePlannerInfo() {
    try {
        if (window.parent && window.parent._uwPlanner && window.parent._uwPlanner.id) {
            _hcPlanner = { ...window.parent._uwPlanner };
            return;
        }
    } catch {}

    const keys = Object.keys(localStorage);
    for (const k of keys) {
        if (k.includes('supabase.auth.token') || k.startsWith('sb-')) {
            try {
                const parsed = JSON.parse(localStorage.getItem(k) || '{}');
                const user = parsed?.user || parsed?.currentSession?.user;
                if (user) {
                    _hcPlanner.id = user.id || _hcPlanner.id;
                    _hcPlanner.name = user.user_metadata?.name || user.email?.split('@')[0] || _hcPlanner.name;
                    _hcPlanner.phone = user.user_metadata?.phone || _hcPlanner.phone;
                }
            } catch {}
        }
    }

    if (!_hcPlanner.id) {
        let guestId = localStorage.getItem('weracle_hc_guest_id');
        if (!guestId) {
            guestId = `planner_${Date.now()}`;
            localStorage.setItem('weracle_hc_guest_id', guestId);
        }
        _hcPlanner.id = guestId;
    }
}

async function callHcApi(payload) {
    const resp = await fetch(HC_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });
    const data = await resp.json();
    if (!resp.ok || !data.success) {
        throw new Error(data.error || '요청 처리 중 오류가 발생했습니다.');
    }
    return data;
}

function buildAuthUrl(token) {
    const base = window.location.origin + window.location.pathname.replace(/\/[^/]*$/, '/auth.html');
    return `${base}?t=${encodeURIComponent(token)}`;
}

function openCreateModal() {
    const nameEl = document.getElementById('hcCustName');
    const phoneEl = document.getElementById('hcCustPhone');
    const genEl = document.getElementById('hcSilsonGen');
    if (nameEl) nameEl.value = '';
    if (phoneEl) phoneEl.value = '';
    if (genEl) genEl.value = '3';
    document.getElementById('createFormArea').style.display = 'block';
    document.getElementById('createResultArea').style.display = 'none';
    document.getElementById('btnCopyOnlyLink').style.display = 'inline-flex';
    document.getElementById('btnSendHcNow').style.display = 'inline-flex';
    document.getElementById('hcCreateModal').style.display = 'flex';
}

function closeCreateModal() {
    document.getElementById('hcCreateModal').style.display = 'none';
}

async function copyTextSafe(text) {
    try {
        if (navigator.clipboard && window.isSecureContext && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(text);
            return true;
        }
    } catch {}

    try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-9999px';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        return Boolean(ok);
    } catch {
        return false;
    }
}

if (window.WeracleQuota) { window.addEventListener('DOMContentLoaded', () => window.WeracleQuota.initBadge('hiddenclaim')); }
async function submitCreateRequest(sendNow) {
    if (window.WeracleQuota) {
        const ok = await window.WeracleQuota.consume('hiddenclaim');
        if (!ok) return;
    }
    const customerName = document.getElementById('hcCustName').value.trim();
    const customerPhone = document.getElementById('hcCustPhone').value.trim().replace(/[^0-9]/g, '');
    const silsonGeneration = Number(document.getElementById('hcSilsonGen')?.value || 3);

    if (!customerName) {
        showHcToast('고객 성명을 입력해 주세요.');
        return;
    }
    if (sendNow && !/^01[016789]\d{7,8}$/.test(customerPhone)) {
        showHcToast('010으로 시작하는 휴대폰 번호(10~11자리)를 정확히 입력해 주세요.');
        return;
    }

    const btnSend = document.getElementById('btnSendHcNow');
    const btnCopy = document.getElementById('btnCopyOnlyLink');
    if (btnSend) btnSend.disabled = true;
    if (btnCopy) btnCopy.disabled = true;

    try {
        const res = await callHcApi({
            action: 'hc_create_request',
            sendNow,
            authBaseUrl: buildAuthUrl('__TEMP__').replace('?t=__TEMP__', ''),
            plannerId: _hcPlanner.id,
            plannerName: _hcPlanner.name,
            plannerCompany: _hcPlanner.company,
            plannerPhone: _hcPlanner.phone,
            customerName,
            customerPhone,
            silsonGeneration
        });

        const row = res.request;
        const authUrl = buildAuthUrl(row.token);
        const msgText = res.sendResult?.content || `[위라클] 숨은보험금 찾기 간편인증 안내\n${customerName}님, 아래 링크에서 간편인증을 진행해 주세요.\n${authUrl}`;

        document.getElementById('createFormArea').style.display = 'none';
        document.getElementById('createResultArea').style.display = 'block';

        const urlInput = document.getElementById('hcGeneratedUrl');
        if (urlInput) urlInput.value = authUrl;
        document.getElementById('hcGeneratedMsg').innerText = msgText;

        if (btnCopy) btnCopy.style.display = 'none';
        if (btnSend) btnSend.style.display = 'none';

        const banner = document.getElementById('createResultBanner');
        if (!sendNow) {
            const copied = await copyTextSafe(authUrl);
            if (urlInput) {
                urlInput.focus();
                urlInput.select();
            }
            banner.style.background = '#eff6ff';
            banner.style.color = '#113f67';
            banner.innerText = copied
                ? '✓ 전용 인증 링크가 클립보드에 복사되었습니다.'
                : '전용 인증 링크가 생성되었습니다. 아래 입력창에서 복사해 주세요.';
            showHcToast(copied ? '링크 복사 완료' : '링크 생성 완료');
        } else if (res.sendResult?.success) {
            const ch = res.sendResult.channel === 'ALIMTALK' ? '카카오 알림톡' : '문자(LMS)';
            banner.style.background = '#ecfdf5';
            banner.style.color = '#047857';
            banner.innerText = `✓ ${customerName}님 휴대폰으로 ${ch} 발송 완료`;
            showHcToast(`${ch} 발송 완료`);
        } else {
            banner.style.background = '#fffbeb';
            banner.style.color = '#b45309';
            banner.innerText = `링크 생성 완료 · 발송 확인 필요 (${res.sendResult?.error || ''})`;
        }

        await loadHcRequestList(false);
    } catch (e) {
        showHcToast(e.message);
    } finally {
        if (btnSend) btnSend.disabled = false;
        if (btnCopy) btnCopy.disabled = false;
    }
}

async function loadHcRequestList(showToastAfter = false) {
    resolvePlannerInfo();
    applyCompactQueueLayout();
    try {
        const res = await callHcApi({
            action: 'hc_list_requests',
            plannerId: _hcPlanner.id
        });
        _hcQueue = res.requests || [];
        renderHcQueue();
        if (showToastAfter) showHcToast('현황을 갱신했습니다.');
    } catch (e) {
        document.getElementById('hcQueueList').innerHTML = `<div style="color:var(--rose); font-size:12.5px; padding:16px;">${escapeHtml(e.message)}</div>`;
    }
}

function renderHcQueue() {
    applyCompactQueueLayout();
    const listEl = document.getElementById('hcQueueList');
    const badgeEl = document.getElementById('queueCountBadge');
    if (badgeEl) badgeEl.innerText = `${_hcQueue.length}건`;

    if (!_hcQueue.length) {
        listEl.innerHTML = `<div style="text-align:center; padding:32px 10px; color:var(--text-muted); font-size:12.5px;">등록된 숨은보험금 요청이 없습니다.</div>`;
        requestAnimationFrame(syncQueuePanelHeight);
        return;
    }

    listEl.innerHTML = _hcQueue.map(item => {
        const isSel = item.id === _hcSelectedId;
        let stClass = 'st-pending';
        let stLabel = '인증대기';
        if (item.status === 'completed') { stClass = 'st-completed'; stLabel = '분석완료'; }
        else if (item.status === 'hometax_signing') { stClass = 'st-analyzing'; stLabel = '2차서명대기'; }
        else if (item.status === 'analyzing') { stClass = 'st-analyzing'; stLabel = '인증·분석중'; }
        else if (item.status === 'failed') { stClass = 'st-failed'; stLabel = '확인필요'; }

        const remDays = item.expires_at
            ? Math.max(0, Math.ceil((new Date(item.expires_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
            : 7;

        const safeName = escapeHtml(item.customer_name);
        return `
            <div class="hc-req-row ${isSel ? 'active-selected' : ''}" onclick="selectHcReport('${item.id}')">
                <div class="row-top">
                    <span class="cust-name">${safeName} <span style="font-size:11px; font-weight:600; color:var(--text-muted);">(${escapeHtml(item.customer_phone || '')})</span></span>
                    <span class="st-badge ${stClass}">${stLabel}</span>
                </div>
                <div class="row-meta">
                    <span>실손 ${item.silson_generation || 3}세대 ${item.kcis_matched ? '· 신정원대조' : ''}</span>
                    <span>D-${remDays}</span>
                </div>
                <div class="row-btns" onclick="event.stopPropagation()">
                    ${item.status === 'hometax_signing' ? `<button type="button" class="btn-mini" style="background:#eff6ff; color:#1d4ed8; border-color:#93c5fd; font-weight:700;" onclick="completePendingHcReport('${item.id}', false)">결과확인</button>` : ''}
                    ${item.status === 'hometax_signing' ? `<button type="button" class="btn-mini" onclick="completePendingHcReport('${item.id}', true)" title="홈택스 2차 서명이 완료되지 않았을 때 1차 건보공단 내역으로 리포트를 먼저 생성합니다">건보완료</button>` : ''}
                    ${item.status !== 'completed' ? `<button type="button" class="btn-mini" onclick="resendHcInvite('${item.id}', '${safeName}')">재발송</button>` : ''}
                    <button type="button" class="btn-mini danger" onclick="deleteHcRequest('${item.id}')">삭제</button>
                </div>
            </div>
        `;
    }).join('');
    requestAnimationFrame(syncQueuePanelHeight);
}

async function resendHcInvite(requestId, custName) {
    try {
        const res = await callHcApi({
            action: 'hc_resend_invite',
            requestId,
            authBaseUrl: buildAuthUrl('__TEMP__').replace('?t=__TEMP__', ''),
            plannerName: _hcPlanner.name,
            plannerCompany: _hcPlanner.company,
            plannerPhone: _hcPlanner.phone
        });
        const ch = res.sendResult?.channel === 'ALIMTALK' ? '카카오 알림톡' : '문자(LMS)';
        showHcToast(`${custName}님께 ${ch} 재발송 완료`);
    } catch (e) {
        const msg = String(e && e.message ? e.message : '');
        const needsPhone = /휴대폰|전화번호|번호.*입력|번호가 없|유효하지 않은 수신자/.test(msg);
        if (!needsPhone) {
            showHcToast(`재발송 실패: ${msg || '발송 중 오류가 발생했습니다.'}`);
            return;
        }
        const manualPhone = prompt(`${custName}님의 휴대폰 번호를 입력해 주세요 (- 없이 숫자만):`);
        if (!manualPhone) return;
        const clean = manualPhone.replace(/[^0-9]/g, '');
        if (!/^01[016789]\d{7,8}$/.test(clean)) {
            showHcToast('010으로 시작하는 올바른 휴대폰 번호(10~11자리)를 입력해 주세요.');
            return;
        }
        try {
            const res2 = await callHcApi({
                action: 'hc_resend_invite',
                requestId,
                customerPhone: clean,
                authBaseUrl: buildAuthUrl('__TEMP__').replace('?t=__TEMP__', ''),
                plannerName: _hcPlanner.name,
                plannerCompany: _hcPlanner.company,
                plannerPhone: _hcPlanner.phone
            });
            const ch2 = res2.sendResult?.channel === 'ALIMTALK' ? '카카오 알림톡' : '문자(LMS)';
            showHcToast(`${custName}님께 ${ch2} 발송 완료`);
        } catch (err2) {
            showHcToast(`재발송 실패: ${err2.message || '발송 중 오류가 발생했습니다.'}`);
        }
    }
}

async function deleteHcRequest(requestId) {
    if (!confirm('해당 요청 내역을 삭제하시겠습니까?')) return;
    try {
        await callHcApi({ action: 'hc_delete_request', requestId });
        if (_hcSelectedId === requestId) {
            showOnboardingGuidePanel();
        }
        await loadHcRequestList(false);
        showHcToast('삭제되었습니다.');
    } catch (e) {
        showHcToast(e.message);
    }
}

async function completePendingHcReport(requestId, forceWithoutHometax = false) {
    if (forceWithoutHometax && !confirm('홈택스 2차 서명 없이 이미 조회된 건보공단 내역으로 리포트를 먼저 생성할까요?')) {
        return;
    }
    showHcToast(forceWithoutHometax ? '건보공단 내역으로 리포트를 생성하고 있습니다...' : '2차(홈택스) 서명 완료 여부를 확인하고 있습니다...');
    try {
        const res = await callHcApi({
            action: 'hc_complete_hometax',
            requestId,
            forceWithoutHometax
        });
        if (res.pending) {
            showHcToast(res.message || '고객이 아직 2차(홈택스) 서명을 완료하지 않았습니다. 건보 내역만 먼저 보려면 [건보완료]를 눌러주세요.');
            return;
        }
        await loadHcRequestList(false);
        showHcToast('분석 리포트 생성이 완료되었습니다!');
        await selectHcReport(requestId);
    } catch (e) {
        showHcToast(e.message || '결과 확인 중 오류가 발생했습니다.');
        await loadHcRequestList(false);
    }
}

async function selectHcReport(requestId) {
    _hcSelectedId = requestId;
    _hcTargetScope = 'self';
    _hcSilsonFilter = 'eligible';
    renderHcQueue();

    try {
        const res = await callHcApi({ action: 'hc_get_report', requestId });
        const rep = res.report;
        if (rep.status === 'hometax_signing') {
            await completePendingHcReport(requestId, false);
            return;
        }
        if (rep.status !== 'completed' || !rep.merged_data) {
            const msg = rep.status === 'failed' && rep.error_msg
                ? `조회 오류: ${rep.error_msg}`
                : '고객 인증이 아직 완료되지 않았거나 분석 진행 중입니다.';
            showHcToast(msg);
            return;
        }
        _hcCurrentReport = rep;
        document.getElementById('emptyReportState').style.display = 'none';
        document.getElementById('activeReportContent').style.display = 'block';
        renderFullReport();
    } catch (e) {
        showHcToast(e.message);
    }
}

function calcItemSilson(item, gen) {
    const amt = Number(item.amount || 0);
    if (amt <= 0) return { deductible: 0, claimable: 0, isEligible: false };
    const isPharm = isPharmacyItem(item);
    const isHosp = String(item.treatmentType || '').includes('입원');

    if (isHosp) {
        const rates = { 1: 0, 2: 0.1, 3: 0.15, 4: 0.25, 5: 0.3 };
        const ded = Math.min(2000000, Math.round(amt * (rates[gen] ?? 0.15)));
        const clm = Math.max(0, amt - ded);
        return { deductible: ded, claimable: clm, isEligible: clm > 0 };
    }

    const minAmt = isPharm ? (gen === 5 ? 10000 : 8000) : (gen === 5 ? 15000 : 10000);
    if (amt < minAmt) {
        return { deductible: amt, claimable: 0, isEligible: false };
    }

    let ded = 0;
    if (gen === 1) {
        ded = isPharm ? 0 : Math.min(amt, 5000);
    } else if (gen === 2) {
        ded = isPharm ? Math.min(amt, 8000) : Math.min(amt, Math.max(item.institutionType === '상급종합병원' ? 20000 : item.institutionType === '병원' ? 15000 : 10000, Math.round(amt * 0.1)));
    } else if (gen === 3) {
        ded = isPharm ? Math.min(amt, 8000) : Math.min(amt, Math.max(item.institutionType === '상급종합병원' ? 20000 : item.institutionType === '병원' ? 15000 : 10000, Math.round(amt * 0.15)));
    } else if (gen === 4) {
        ded = isPharm ? Math.min(amt, 8000) : Math.min(amt, Math.max(item.institutionType === '상급종합병원' ? 20000 : item.institutionType === '병원' ? 15000 : 10000, Math.round(amt * 0.2)));
    } else {
        ded = isPharm ? Math.min(amt, 10000) : Math.min(amt, Math.max(item.institutionType === '상급종합병원' ? 30000 : item.institutionType === '병원' ? 25000 : 15000, Math.round(amt * 0.25)));
    }

    const clm = Math.max(0, amt - ded);
    return { deductible: ded, claimable: clm, isEligible: clm > 0 };
}

function parseDayNumber(dateStr) {
    const clean = String(dateStr || '').replace(/[^0-9]/g, '');
    if (clean.length < 8) return null;
    const y = Number(clean.slice(0, 4));
    const m = Number(clean.slice(4, 6)) - 1;
    const d = Number(clean.slice(6, 8));
    const t = Date.UTC(y, m, d);
    return Number.isNaN(t) ? null : Math.floor(t / (1000 * 60 * 60 * 24));
}

function evaluateKcisMatch(medItem, kcisPayouts = [], yearlyKcisMap = {}) {
    if (!Array.isArray(kcisPayouts) || kcisPayouts.length === 0) {
        return { status: 'none', payoutAmount: 0, reason: '' };
    }

    if (medItem.kcisClaimed && Number(medItem.kcisPayoutAmount || 0) > 0) {
        return {
            status: 'exact',
            payoutAmount: Number(medItem.kcisPayoutAmount),
            reason: '신정원 지급내역 일치'
        };
    }

    const medDay = parseDayNumber(medItem.date);
    if (medDay !== null) {
        const exact = kcisPayouts.find(p => {
            const accDay = parseDayNumber(p.accidentDate);
            return accDay !== null && accDay === medDay;
        });
        if (exact) {
            return {
                status: 'exact',
                payoutAmount: Number(exact.payoutAmount || 0),
                reason: '신정원 지급내역 일치'
            };
        }

        const window30 = kcisPayouts.find(p => {
            const accDay = parseDayNumber(p.accidentDate);
            const payDay = parseDayNumber(p.payoutDate);
            const nearAcc = accDay !== null && Math.abs(accDay - medDay) <= 30;
            const nearPay = payDay !== null && Math.abs(payDay - medDay) <= 30;
            return nearAcc || nearPay;
        });
        if (window30) {
            return {
                status: 'suspected',
                payoutAmount: Number(window30.payoutAmount || 0),
                reason: '±30일 내 지급이력 확인'
            };
        }
    }

    const yr = String(medItem.date || '').slice(0, 4);
    const yrStat = yearlyKcisMap[yr];
    if (yrStat && yrStat.isBulkLikely) {
        return {
            status: 'suspected',
            payoutAmount: 0,
            reason: `${yr}년 일괄수령 가능성`
        };
    }

    return { status: 'none', payoutAmount: 0, reason: '' };
}

function calcPriorityScore(item) {
    let score = 0;
    let primaryBadge = '';

    if (Array.isArray(item.benefitCandidates) && item.benefitCandidates.length > 0) {
        score += 100000;
        primaryBadge = '정액특약';
    } else if (String(item.treatmentType || '').includes('입원')) {
        score += 80000;
        primaryBadge = '입원 건';
    } else if (item.remainingDays > 0 && item.remainingDays <= 120) {
        score += 45000 + (120 - item.remainingDays) * 200;
        primaryBadge = `소멸임박 D-${item.remainingDays}`;
    }

    if (item.kcisStatusFlag === 'none') {
        score += 20000;
    } else if (item.kcisStatusFlag === 'suspected') {
        score -= 60000;
    }

    if (!isPharmacyItem(item)) {
        score += 12000;
    }

    score += Number(item.netItemClaimable || 0);
    return { score, primaryBadge };
}

function buildFallbackVisitInfo(item) {
    const isPharm = isPharmacyItem(item);
    if (item.visitSummary) {
        return { visitSummary: item.visitSummary };
    }
    if (isPharm) {
        return { visitSummary: '처방조제' };
    }
    const instName = String(item.institutionName || '');
    const deptMatch = instName.match(/(내과|정형외과|소아청소년과|소아과|이비인후과|치과|피부과|성형외과|안과|산부인과|비뇨의학과|신경외과|재활의학과|가정의학과|외과|한의원|대학병원|성모병원|을지대학교병원|종합병원)/);
    const dept = deptMatch ? deptMatch[1] : '';
    return { visitSummary: [dept, item.treatmentType].filter(Boolean).join(' · ') || '일반진료' };
}

function renderFamilyNameBadge(patientName) {
    if (!patientName) return '';
    return `<span style="display:inline-flex; align-items:center; padding:2px 7px; border-radius:6px; background:#113f67; color:#ffffff; font-size:10.5px; font-weight:800; margin-left:5px; vertical-align:middle;">${escapeHtml(patientName)}</span>`;
}

function resolveAgencyStatus({ statusKey, matchedFlag, rawListLen = 0, hasRawObj = false, errorText = '' }) {
    if (statusKey === 'matched' || statusKey === 'empty' || statusKey === 'error' || statusKey === 'not_tried') {
        return statusKey;
    }
    if (matchedFlag) return 'matched';
    if (errorText) return 'error';
    if (hasRawObj || rawListLen > 0) return 'empty';
    return 'not_tried';
}

function renderAgencyStatusBadge(agencyType, status, errorText = '') {
    const labels = {
        nhis: {
            matched: '건보공단 연동',
            empty: '건보공단 조회완료(내역없음)',
            error: '건보공단 연동실패',
            not_tried: '건보공단 미연동'
        },
        nts: {
            matched: '국세청 연동',
            empty: '국세청 조회완료(내역없음)',
            error: '국세청 연동실패',
            not_tried: '국세청 미연동'
        },
        kcis: {
            matched: '신정원 대조완료',
            empty: '신정원 조회완료(지급내역 없음)',
            error: '신정원 조회실패',
            not_tried: '신정원 미입력'
        }
    };

    const text = (labels[agencyType] && labels[agencyType][status]) || '미확인';
    const titleAttr = errorText ? ` title="${escapeHtml(errorText)}"` : '';

    if (status === 'matched') {
        return `<span${titleAttr} style="display:inline-flex; align-items:center; gap:4px; padding:3px 9px; border-radius:999px; font-size:11px; font-weight:800; background:#ecfdf5; color:#047857; border:1px solid #a7f3d0;">● ${escapeHtml(text)}</span>`;
    }
    if (status === 'empty') {
        return `<span${titleAttr} style="display:inline-flex; align-items:center; gap:4px; padding:3px 9px; border-radius:999px; font-size:11px; font-weight:700; background:#eff6ff; color:#1d4ed8; border:1px solid #bfdbfe;">◐ ${escapeHtml(text)}</span>`;
    }
    if (status === 'error') {
        return `<span${titleAttr} style="display:inline-flex; align-items:center; gap:4px; padding:3px 9px; border-radius:999px; font-size:11px; font-weight:700; background:#fffbeb; color:#b45309; border:1px solid #fde68a;">! ${escapeHtml(text)}</span>`;
    }
    return `<span${titleAttr} style="display:inline-flex; align-items:center; gap:4px; padding:3px 9px; border-radius:999px; font-size:11px; font-weight:700; background:#f1f5f9; color:#64748b; border:1px solid #cbd5e1;">○ ${escapeHtml(text)}</span>`;
}

function setTargetScope(scope) {
    _hcTargetScope = scope;
    renderFullReport();
}

function setSilsonFilter(filter) {
    _hcSilsonFilter = filter;
    renderFullReport();
}

async function changeSilsonGen(gen) {
    if (!_hcCurrentReport) return;
    _hcCurrentReport.silson_generation = Number(gen);
    renderFullReport();
    try {
        await callHcApi({
            action: 'hc_update_generation',
            requestId: _hcCurrentReport.id,
            silsonGeneration: Number(gen)
        });
    } catch {}
}

function ensureKcisTabInfrastructure() {
    const tabBar = document.querySelector('.tab-bar') || document.querySelector('.rep-tabs') || document.querySelector('.tab-btn')?.parentElement;
    if (tabBar && !tabBar.querySelector('[data-tab="kcis"]')) {
        const docsBtn = tabBar.querySelector('[data-tab="docs"]');
        const kcisBtn = document.createElement('button');
        kcisBtn.type = 'button';
        kcisBtn.className = 'tab-btn';
        kcisBtn.dataset.tab = 'kcis';
        kcisBtn.innerText = '신정원 지급내역';
        kcisBtn.onclick = () => switchReportTab('kcis');
        if (docsBtn) tabBar.insertBefore(kcisBtn, docsBtn);
        else tabBar.appendChild(kcisBtn);
    }

    if (!document.getElementById('tabPane-kcis')) {
        const refPane = document.getElementById('tabPane-docs') || document.getElementById('tabPane-briefing');
        if (refPane && refPane.parentElement) {
            const kcisPane = document.createElement('div');
            kcisPane.id = 'tabPane-kcis';
            kcisPane.className = 'tab-pane';
            kcisPane.style.display = 'none';
            refPane.parentElement.insertBefore(kcisPane, refPane);
        }
    }
}

function switchReportTab(tabName) {
    ensureKcisTabInfrastructure();
    _hcCurrentTab = tabName;
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tabName));
    document.querySelectorAll('.tab-pane').forEach(p => {
        p.style.display = p.id === `tabPane-${tabName}` ? 'block' : 'none';
    });
    requestAnimationFrame(syncQueuePanelHeight);
}

function enrichScopeItems(list, gen, kcisPayouts, yearlyKcisMap) {
    return list.map(item => {
        const calc = calcItemSilson(item, gen);
        const vInfo = buildFallbackVisitInfo(item);
        const pharm = isPharmacyItem(item);

        const match = evaluateKcisMatch(item, kcisPayouts, yearlyKcisMap);
        const exactDeduct = match.status === 'exact' ? Number(match.payoutAmount || 0) : 0;
        const netItemClaimable = Math.max(0, calc.claimable - exactDeduct);

        const enriched = {
            ...item,
            isPharm: pharm,
            displayName: cleanInstitutionDisplayName(item.institutionName),
            visitSummary: vInfo.visitSummary,
            deductible: calc.deductible,
            calcClaimable: calc.claimable,
            kcisStatusFlag: match.status,
            kcisReason: match.reason,
            exactDeduct,
            netItemClaimable
        };

        const prio = calcPriorityScore(enriched);
        enriched.priorityScore = prio.score;
        enriched.primaryBadge = prio.primaryBadge;
        return enriched;
    });
}

function computeReportData(rep) {
    const gen = Number(rep.silson_generation || 3);
    const merged = rep.merged_data || {};
    const rawItems = Array.isArray(merged.medicalExpenses)
        ? merged.medicalExpenses
        : (Array.isArray(merged.mergedItems) ? merged.mergedItems : []);
    const active3YrItems = rawItems.filter(i => Number(i.remainingDays ?? 999) >= 0);

    const selfItems = active3YrItems.filter(i => i.isSelf !== false);
    const familyItems = active3YrItems.filter(i => i.isSelf === false);
    const activeScope = (_hcTargetScope === 'family' && familyItems.length === 0) ? 'self' : _hcTargetScope;
    const items = activeScope === 'family'
        ? familyItems
        : (selfItems.length > 0 ? selfItems : active3YrItems);

    const kcisPayouts = Array.isArray(merged.kcisPayouts) ? merged.kcisPayouts : [];

    const yearlySilsonEst = {};
    items.forEach(it => {
        const yr = String(it.date || '').slice(0, 4);
        if (yr.length === 4) {
            const c = calcItemSilson(it, gen);
            yearlySilsonEst[yr] = (yearlySilsonEst[yr] || 0) + c.claimable;
        }
    });

    const yearlyKcisSum = {};
    kcisPayouts.forEach(p => {
        const yr = String(p.accidentDate || p.payoutDate || '').slice(0, 4);
        if (yr.length === 4) {
            yearlyKcisSum[yr] = (yearlyKcisSum[yr] || 0) + Number(p.payoutAmount || 0);
        }
    });

    const yearlyKcisMap = {};
    Object.keys(yearlySilsonEst).forEach(yr => {
        const paid = yearlyKcisSum[yr] || 0;
        const est = yearlySilsonEst[yr] || 0;
        yearlyKcisMap[yr] = {
            kcisPaidSum: paid,
            silsonEstSum: est,
            isBulkLikely: est > 0 && paid >= est * 0.7
        };
    });

    let totalExpense = 0;
    let rawClaimable = 0;
    let exactMatchedPaidTotal = 0;
    let hospitalClaimable = 0;
    let pharmacyClaimable = 0;
    let hospitalExpectedCount = 0;
    let pharmacyExpectedCount = 0;

    const computedItems = enrichScopeItems(items, gen, kcisPayouts, yearlyKcisMap);
    computedItems.forEach(enriched => {
        totalExpense += Number(enriched.amount || 0);
        rawClaimable += enriched.calcClaimable;
        exactMatchedPaidTotal += enriched.exactDeduct;
        if (enriched.netItemClaimable > 0) {
            if (enriched.isPharm) {
                pharmacyClaimable += enriched.netItemClaimable;
                pharmacyExpectedCount += 1;
            } else {
                hospitalClaimable += enriched.netItemClaimable;
                hospitalExpectedCount += 1;
            }
        }
    });

    const enrichedFamilyItems = enrichScopeItems(familyItems, gen, kcisPayouts, yearlyKcisMap);
    const familyExpectedItems = enrichedFamilyItems
        .filter(x => x.netItemClaimable > 0)
        .sort((a, b) => b.priorityScore - a.priorityScore);
    const familyClaimableTotal = familyExpectedItems.reduce((s, x) => s + x.netItemClaimable, 0);

    const selfBaseList = selfItems.length > 0 ? selfItems : active3YrItems;
    const selfExpectedCount = selfBaseList.filter(item => {
        const c = calcItemSilson(item, gen);
        const m = evaluateKcisMatch(item, kcisPayouts, yearlyKcisMap);
        return Math.max(0, c.claimable - (m.status === 'exact' ? Number(m.payoutAmount || 0) : 0)) > 0;
    }).length;

    const familyExpectedCount = familyExpectedItems.length;
    const currentExpectedCount = computedItems.filter(x => x.netItemClaimable > 0).length;
    const suspectedCount = computedItems.filter(x => x.netItemClaimable > 0 && x.kcisStatusFlag === 'suspected').length;

    const ntsTotal = Number(merged.totalClaimedPayoutFromNTS || 0);
    const kcisTotal = Number(merged.kcisTotalPayout ?? merged.totalKcisPayout ?? 0);
    const kcisRecent3Yr = Number(merged.kcisRecent3YrPayout ?? kcisTotal);

    const totalClaimable = (activeScope === 'family')
        ? computedItems.reduce((s, x) => s + x.netItemClaimable, 0)
        : (rep.kcis_matched
            ? computedItems.reduce((s, x) => s + x.netItemClaimable, 0)
            : Math.max(0, rawClaimable - Math.max(0, ntsTotal - exactMatchedPaidTotal)));

    const benefitItems = computedItems.filter(x => Array.isArray(x.benefitCandidates) && x.benefitCandidates.length > 0);
    const expiringItems = computedItems.filter(x => x.remainingDays > 0 && x.remainingDays <= 120);

    return {
        gen,
        merged,
        activeScope,
        rawItems,
        selfItems,
        familyItems,
        enrichedFamilyItems,
        familyExpectedItems,
        familyClaimableTotal,
        selfBaseList,
        selfExpectedCount,
        familyExpectedCount,
        computedItems,
        currentExpectedCount,
        suspectedCount,
        hospitalClaimable,
        pharmacyClaimable,
        hospitalExpectedCount,
        pharmacyExpectedCount,
        totalExpense,
        totalClaimable,
        ntsTotal,
        kcisTotal,
        kcisRecent3Yr,
        kcisPayouts,
        benefitItems,
        expiringItems
    };
}

function renderFullReport() {
    applyCompactQueueLayout();
    const rep = _hcCurrentReport;
    if (!rep || !rep.merged_data) return;

    ensureKcisTabInfrastructure();
    const data = computeReportData(rep);
    _hcTargetScope = data.activeScope;
    const {
        gen, merged, rawItems, familyItems, selfBaseList,
        selfExpectedCount, familyExpectedCount, computedItems,
        currentExpectedCount, suspectedCount,
        hospitalClaimable, pharmacyClaimable, hospitalExpectedCount, pharmacyExpectedCount,
        totalExpense, totalClaimable, ntsTotal, kcisTotal, kcisRecent3Yr, kcisPayouts, benefitItems, expiringItems
    } = data;

    const nhisStatus = resolveAgencyStatus({
        statusKey: merged.nhisStatus || rep.summary_meta?.nhisStatus,
        matchedFlag: Boolean(merged.nhisMatched ?? rep.nhis_matched),
        rawListLen: rawItems.length
    });
    const ntsStatus = resolveAgencyStatus({
        statusKey: merged.ntsStatus || rep.summary_meta?.ntsStatus,
        matchedFlag: Boolean(merged.ntsMatched ?? rep.nts_matched),
        hasRawObj: ntsTotal > 0,
        errorText: merged.ntsError || rep.summary_meta?.ntsError || ''
    });
    const kcisStatus = resolveAgencyStatus({
        statusKey: merged.kcisStatus || rep.summary_meta?.kcisStatus,
        matchedFlag: Boolean(rep.kcis_matched || merged.kcisMatched),
        hasRawObj: kcisTotal > 0,
        errorText: merged.kcisError || rep.summary_meta?.kcisError || ''
    });

    const scopeLabel = _hcTargetScope === 'family' ? '가족(추정)' : '본인';
    document.getElementById('repCustomerTitle').innerText = `${rep.customer_name}님 숨은보험금 리포트 · ${scopeLabel} (${gen}세대)`;
    document.getElementById('repSourceBadges').innerHTML = [
        renderAgencyStatusBadge('nhis', nhisStatus),
        renderAgencyStatusBadge('nts', ntsStatus, merged.ntsError || rep.summary_meta?.ntsError || ''),
        renderAgencyStatusBadge('kcis', kcisStatus, merged.kcisError || rep.summary_meta?.kcisError || ''),
        `<button type="button" class="btn-mini" style="margin-left:4px;" onclick="showOnboardingGuidePanel()">고객 인증·조회 안내</button>`
    ].join('');

    const genBar = document.querySelector('.gen-bar');
    if (genBar) {
        const familyNames = [...new Set(familyItems.map(f => f.patientName).filter(Boolean))].join(', ');
        genBar.innerHTML = `
            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                <span style="font-size:12px; font-weight:700; color:var(--navy);">미청구 예상:</span>
                <button type="button" class="gen-pill ${_hcTargetScope === 'self' ? 'active' : ''}" onclick="setTargetScope('self')">
                    본인 ${selfExpectedCount}건 <span style="font-size:10.5px; opacity:0.75;">(총 ${selfBaseList.length}건)</span>
                </button>
                ${familyItems.length > 0 ? `
                <button type="button" class="gen-pill ${_hcTargetScope === 'family' ? 'active' : ''}" onclick="setTargetScope('family')" title="${escapeHtml(familyNames)}">
                    가족 추정 ${familyExpectedCount}건 <span style="font-size:10.5px; opacity:0.75;">(총 ${familyItems.length}건)</span>
                </button>` : ''}
            </div>
            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                <span style="font-size:12px; font-weight:700; color:var(--navy);">기준실손:</span>
                <div class="gen-pills">
                    ${[1, 2, 3, 4, 5].map(g => `<button type="button" class="gen-pill ${gen === g ? 'active' : ''}" onclick="changeSilsonGen(${g})">${g}세대</button>`).join('')}
                </div>
            </div>
        `;
    }

    document.getElementById('kpiClaimable').innerText = formatWon(totalClaimable);
    document.getElementById('kpiClaimableSub').innerHTML = `
        진료비 <b>${formatWon(hospitalClaimable)}</b> (${hospitalExpectedCount}건) · 약제비 <b>${formatWon(pharmacyClaimable)}</b> (${pharmacyExpectedCount}건)
    `;
    document.getElementById('kpiTotalExpense').innerText = formatWon(totalExpense);
    document.getElementById('kpiExpenseSub').innerText = `미청구 예상 ${currentExpectedCount}건 / 전체 ${computedItems.length}건`;
    document.getElementById('kpiBenefitCount').innerText = `${benefitItems.length}건`;
    document.getElementById('kpiExpiringCount').innerText = `${expiringItems.length}건`;

    renderBriefingTab(rep, computedItems, familyItems, familyExpectedCount, {
        nhisStatus,
        ntsStatus,
        kcisStatus,
        kcisPayouts,
        kcisRecent3Yr,
        suspectedCount
    });
    renderSilsonTab(computedItems);
    renderFixedTab(benefitItems);
    renderKcisTab(kcisPayouts, kcisRecent3Yr, kcisTotal, kcisStatus);
    renderDocsTab(computedItems);
    switchReportTab(_hcCurrentTab);
    requestAnimationFrame(syncQueuePanelHeight);
}

function renderItemBadge(item) {
    if (item.kcisStatusFlag === 'suspected') {
        return `<span style="display:inline-block; padding:2px 7px; border-radius:5px; background:#fffbeb; color:#b45309; border:1px solid #fde68a; font-size:10.5px; font-weight:800; margin-left:6px;">기지급 추정</span>`;
    }
    if (item.primaryBadge) {
        const isFixed = item.primaryBadge === '정액특약';
        const bg = isFixed ? '#ecfdf5' : '#fef2f2';
        const col = isFixed ? '#047857' : '#b91c1c';
        return `<span style="display:inline-block; padding:2px 7px; border-radius:5px; background:${bg}; color:${col}; font-size:10.5px; font-weight:800; margin-left:6px;">${escapeHtml(item.primaryBadge)}</span>`;
    }
    return '';
}

function renderBriefingTab(rep, items, familyItems = [], familyExpectedCount = 0, extra = {}) {
    const pane = document.getElementById('tabPane-briefing');

    const topPriorityItems = [...items]
        .filter(x => x.netItemClaimable > 0)
        .sort((a, b) => b.priorityScore - a.priorityScore)
        .slice(0, 6);

    const topClaimRows = topPriorityItems.length > 0
        ? topPriorityItems.map(x => {
            const subLine = [x.visitSummary, x.kcisStatusFlag === 'suspected' ? x.kcisReason : ''].filter(Boolean).join(' · ');
            return `
                <tr>
                    <td style="white-space:nowrap;">${escapeHtml(x.date)}</td>
                    <td>
                        <b>${escapeHtml(x.displayName)}</b>
                        ${!x.isSelf ? renderFamilyNameBadge(x.patientName) : ''}
                        ${renderItemBadge(x)}
                        <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">${escapeHtml(subLine)}</div>
                    </td>
                    <td style="white-space:nowrap;">${formatWon(x.amount)}</td>
                    <td style="white-space:nowrap; font-weight:800; color:var(--emerald);">+${formatWon(x.netItemClaimable)}</td>
                    <td style="white-space:nowrap;">${x.remainingDays <= 120 ? `<span class="tag-expiring">D-${x.remainingDays}</span>` : `${x.remainingDays}일`}</td>
                </tr>
            `;
        }).join('')
        : `<tr><td colspan="5" style="text-align:center; color:var(--text-muted); padding:18px;">공제금액을 초과한 미청구 실손 후보 건이 없습니다.</td></tr>`;

    const uniqueFamilyNames = [...new Set(familyItems.map(f => f.patientName).filter(Boolean))];
    const familyNoticeHtml = (_hcTargetScope === 'self' && familyItems.length > 0)
        ? `<div style="background:#f8faff; border:1px solid #cbd5e1; border-radius:10px; padding:10px 14px; font-size:12px; color:var(--navy); margin-bottom:12px; display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
            <span>
                <i class="fa-solid fa-users"></i> 가족 미청구 예상 <b>${familyExpectedCount}건</b> (${familyItems.length}건)
                ${uniqueFamilyNames.map(n => renderFamilyNameBadge(n)).join('')}
            </span>
            <button type="button" class="btn-mini" style="background:var(--navy); color:#fff; border-color:var(--navy);" onclick="setTargetScope('family')">가족 보기 →</button>
           </div>`
        : '';

    const kcisSummaryBanner = (Array.isArray(extra.kcisPayouts) && extra.kcisPayouts.length > 0)
        ? `<div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:10px 14px; font-size:12px; color:var(--navy); margin-top:12px; display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
            <span>신정원 지급내역 <b>${extra.kcisPayouts.length}건</b> (3년내 <b>${formatWon(extra.kcisRecent3Yr)}</b>)${extra.suspectedCount > 0 ? ` · 기지급 추정 <b>${extra.suspectedCount}건</b>` : ''}</span>
            <button type="button" class="btn-mini" onclick="switchReportTab('kcis')">지급내역 전체보기 →</button>
           </div>`
        : '';

    pane.innerHTML = `
        ${familyNoticeHtml}
        <div class="info-card">
            <div class="info-card-title" style="justify-content:space-between;">
                <span><i class="fa-solid fa-star"></i> 수령 유력 우선 항목 (TOP ${topPriorityItems.length})</span>
                <button type="button" class="btn-mini" onclick="switchReportTab('silson')">전체 내역 →</button>
            </div>
            <div style="overflow-x:auto;">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>진료일</th>
                            <th>기관명 · 진료구분</th>
                            <th>지출액</th>
                            <th>실손추정</th>
                            <th>남은기한</th>
                        </tr>
                    </thead>
                    <tbody>${topClaimRows}</tbody>
                </table>
            </div>
        </div>
        ${kcisSummaryBanner}
    `;
}

function renderSilsonTab(items) {
    const pane = document.getElementById('tabPane-silson');
    if (!items.length) {
        pane.innerHTML = `<div class="info-card" style="text-align:center; color:var(--text-muted);">표시할 3년 이내 의료비 내역이 없습니다.</div>`;
        return;
    }

    const eligibleBase = items.filter(x => x.calcClaimable > 0);
    const hospList = eligibleBase.filter(x => !x.isPharm);
    const pharmList = eligibleBase.filter(x => x.isPharm);
    const expList = eligibleBase.filter(x => x.remainingDays > 0 && x.remainingDays <= 120);

    let filtered = [...eligibleBase];
    if (_hcSilsonFilter === 'hospital') filtered = hospList;
    else if (_hcSilsonFilter === 'pharmacy') filtered = pharmList;
    else if (_hcSilsonFilter === 'expiring') filtered = expList;
    else if (_hcSilsonFilter === 'all_including_zero') filtered = [...items];

    const rows = filtered.map(it => {
        const expTag = it.remainingDays <= 120 ? `<span class="tag-expiring">D-${it.remainingDays}</span>` : `${it.remainingDays}일`;
        const subInfo = [it.visitSummary, it.kcisStatusFlag === 'suspected' ? it.kcisReason : ''].filter(Boolean).join(' · ');

        return `
            <tr>
                <td style="white-space:nowrap;">${escapeHtml(it.date)}</td>
                <td>
                    <b>${escapeHtml(it.displayName)}</b>
                    ${!it.isSelf ? renderFamilyNameBadge(it.patientName) : ''}
                    ${renderItemBadge(it)}
                    <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">${escapeHtml(subInfo)}</div>
                </td>
                <td style="font-weight:700; white-space:nowrap;">${formatWon(it.amount)}</td>
                <td style="font-weight:800; white-space:nowrap; color:${it.netItemClaimable > 0 ? 'var(--emerald)' : 'var(--text-muted)'};">
                    ${formatWon(it.netItemClaimable)}
                </td>
                <td style="white-space:nowrap;">${expTag}</td>
            </tr>
        `;
    }).join('');

    pane.innerHTML = `
        <div class="info-card" style="overflow-x:auto;">
            <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:6px; margin-bottom:10px; padding-bottom:8px; border-bottom:1px solid var(--border);">
                <div style="display:flex; gap:5px; flex-wrap:wrap;">
                    <button type="button" class="btn-mini" style="${_hcSilsonFilter === 'eligible' ? 'background:var(--navy);color:#fff;border-color:var(--navy);' : ''}" onclick="setSilsonFilter('eligible')">전체 (${eligibleBase.length})</button>
                    <button type="button" class="btn-mini" style="${_hcSilsonFilter === 'hospital' ? 'background:var(--navy);color:#fff;border-color:var(--navy);' : ''}" onclick="setSilsonFilter('hospital')">진료비 (${hospList.length})</button>
                    <button type="button" class="btn-mini" style="${_hcSilsonFilter === 'pharmacy' ? 'background:var(--navy);color:#fff;border-color:var(--navy);' : ''}" onclick="setSilsonFilter('pharmacy')">약제비 (${pharmList.length})</button>
                    <button type="button" class="btn-mini" style="${_hcSilsonFilter === 'expiring' ? 'background:var(--navy);color:#fff;border-color:var(--navy);' : ''}" onclick="setSilsonFilter('expiring')">소멸임박 (${expList.length})</button>
                    <button type="button" class="btn-mini" style="${_hcSilsonFilter === 'all_including_zero' ? 'background:var(--navy);color:#fff;border-color:var(--navy);' : ''}" onclick="setSilsonFilter('all_including_zero')">공제미만 포함 (${items.length})</button>
                </div>
            </div>
            <table class="data-table">
                <thead>
                    <tr>
                        <th>진료일</th>
                        <th>기관명 · 진료구분</th>
                        <th>지출액</th>
                        <th>실손추정</th>
                        <th>남은기한</th>
                    </tr>
                </thead>
                <tbody>${rows || `<tr><td colspan="5" style="text-align:center; color:var(--text-muted); padding:18px;">해당 조건의 내역이 없습니다.</td></tr>`}</tbody>
            </table>
        </div>
    `;
}

function renderFixedTab(benefitItems) {
    const pane = document.getElementById('tabPane-fixed');
    if (!benefitItems.length) {
        pane.innerHTML = `<div class="info-card" style="text-align:center; color:var(--text-muted);">수술·입원·골절·화상·응급실 등 정액특약 의심 건이 없습니다.</div>`;
        return;
    }

    const rows = benefitItems.map(it => {
        const tags = (it.benefitCandidates || []).map(c => {
            const label = typeof c === 'string' ? c : (c?.type || '');
            return `<span class="tag-benefit">${escapeHtml(label)}</span>`;
        }).join('');
        const dxLabel = [it.diseaseCode, it.diseaseName, it.visitSummary].filter(Boolean).join(' · ') || '-';
        return `
            <tr>
                <td style="white-space:nowrap;">${escapeHtml(it.date)}</td>
                <td><b>${escapeHtml(it.displayName)}</b>${!it.isSelf ? renderFamilyNameBadge(it.patientName) : ''}${renderItemBadge(it)}</td>
                <td>${escapeHtml(dxLabel)}</td>
                <td>${tags}</td>
                <td style="font-weight:700; white-space:nowrap;">${formatWon(it.amount)}</td>
            </tr>
        `;
    }).join('');

    pane.innerHTML = `
        <div class="info-card" style="overflow-x:auto;">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>진료일</th>
                        <th>의료기관</th>
                        <th>진단·진료상세</th>
                        <th>정액특약 후보</th>
                        <th>진료비</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
        </div>
    `;
}

function renderKcisTab(kcisPayouts = [], kcisRecent3Yr = 0, kcisTotal = 0, kcisStatus = 'not_tried') {
    const pane = document.getElementById('tabPane-kcis');
    if (!pane) return;

    if (!Array.isArray(kcisPayouts) || kcisPayouts.length === 0) {
        const msg = kcisStatus === 'empty'
            ? '신정원(내보험다보여) 조회는 완료되었으나 지급 내역이 없습니다.'
            : (kcisStatus === 'error'
                ? '신정원(내보험다보여) 조회 중 오류가 발생했습니다.'
                : '신정원(내보험다보여) 미연동 건입니다.');
        pane.innerHTML = `<div class="info-card" style="text-align:center; color:var(--text-muted); padding:24px;">${escapeHtml(msg)}</div>`;
        return;
    }

    const sortedPayouts = [...kcisPayouts].sort((a, b) => {
        const da = a.payoutDate || a.accidentDate || '';
        const db = b.payoutDate || b.accidentDate || '';
        return db.localeCompare(da);
    });

    const rows = sortedPayouts.map((p, idx) => {
        const accDate = p.accidentDate || '-';
        const payDate = p.payoutDate || '-';
        const termBadge = p.isRecent3Yr
            ? `<span style="display:inline-block; padding:2px 7px; border-radius:4px; background:#ecfdf5; color:#047857; font-size:10.5px; font-weight:700;">3년내</span>`
            : `<span style="display:inline-block; padding:2px 7px; border-radius:4px; background:#f1f5f9; color:#64748b; font-size:10.5px; font-weight:700;">3년초과</span>`;
        const subInfo = [p.productName, p.payoutClass].filter(Boolean).join(' · ') || '보험금지급';

        return `
            <tr>
                <td style="white-space:nowrap; color:var(--text-muted);">${idx + 1}</td>
                <td style="white-space:nowrap;">
                    <b>${escapeHtml(accDate)}</b>
                    <div style="font-size:10.5px; color:var(--text-muted);">지급 ${escapeHtml(payDate)}</div>
                </td>
                <td>
                    <b>${escapeHtml(p.company || '보험회사')}</b>
                    <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">${escapeHtml(subInfo)}</div>
                </td>
                <td style="white-space:nowrap;">${termBadge}</td>
                <td style="white-space:nowrap; font-weight:800; color:var(--navy);">${formatWon(p.payoutAmount)}</td>
            </tr>
        `;
    }).join('');

    pane.innerHTML = `
        <div class="info-card" style="overflow-x:auto;">
            <div class="info-card-title" style="justify-content:space-between;">
                <span><i class="fa-solid fa-file-invoice-dollar"></i> 신정원 보험금 지급내역 전체 (${sortedPayouts.length}건)</span>
                <span style="font-size:12px; font-weight:800; color:var(--navy);">3년내 ${formatWon(kcisRecent3Yr)} / 전체 ${formatWon(kcisTotal)}</span>
            </div>
            <table class="data-table">
                <thead>
                    <tr>
                        <th>No</th>
                        <th>사고일 · 지급일</th>
                        <th>보험사 · 상품/지급구분</th>
                        <th>구분</th>
                        <th>지급금액</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
        </div>
    `;
}

function renderDocsTab(items) {
    const pane = document.getElementById('tabPane-docs');

    const hospMap = new Map();
    items.filter(i => !i.isPharm && i.netItemClaimable > 0).forEach(i => {
        const key = i.displayName || cleanInstitutionDisplayName(i.institutionName);
        const prev = hospMap.get(key) || { name: key, count: 0, claimable: 0, hasFixed: false };
        prev.count += 1;
        prev.claimable += Number(i.netItemClaimable || 0);
        if (Array.isArray(i.benefitCandidates) && i.benefitCandidates.length > 0) prev.hasFixed = true;
        hospMap.set(key, prev);
    });
    const targetHosps = [...hospMap.values()].sort((a, b) => b.claimable - a.claimable);

    const pharmMap = new Map();
    items.filter(i => i.isPharm && i.netItemClaimable > 0).forEach(i => {
        const key = i.displayName || cleanInstitutionDisplayName(i.institutionName) || '처방약국';
        const prev = pharmMap.get(key) || { name: key, count: 0, claimable: 0 };
        prev.count += 1;
        prev.claimable += Number(i.netItemClaimable || 0);
        pharmMap.set(key, prev);
    });
    const targetPharms = [...pharmMap.values()].sort((a, b) => b.claimable - a.claimable);

    const hospRows = targetHosps.length
        ? targetHosps.map(inst => {
            const isWorthCost = inst.claimable >= 30000 || inst.hasFixed;
            const badge = isWorthCost
                ? `<span style="display:inline-block; padding:2px 7px; border-radius:4px; background:#ecfdf5; color:#047857; font-size:10.5px; font-weight:800; margin-left:5px;">발급 추천</span>`
                : `<span style="display:inline-block; padding:2px 7px; border-radius:4px; background:#f1f5f9; color:#64748b; font-size:10.5px; font-weight:700; margin-left:5px;">소액</span>`;

            return `
                <tr>
                    <td><b>${escapeHtml(inst.name)}</b>${badge}</td>
                    <td style="white-space:nowrap;">${inst.count}건</td>
                    <td style="white-space:nowrap; font-weight:800; color:${isWorthCost ? 'var(--emerald)' : 'var(--text-muted)'};">+${formatWon(inst.claimable)}</td>
                    <td style="font-size:12px; color:var(--text-sub);">${isWorthCost ? `진료비 영수증 · 세부내역서${inst.hasFixed ? ' · 진단서' : ''}` : '병원서류발급비용 고려 후 선택'}</td>
                </tr>
            `;
        }).join('')
        : `<tr><td colspan="4" style="text-align:center; color:var(--text-muted); padding:14px;">대상 병·의원이 없습니다.</td></tr>`;

    const pharmRows = targetPharms.length
        ? targetPharms.map(ph => `
            <tr>
                <td><b>${escapeHtml(ph.name)}</b></td>
                <td style="white-space:nowrap;">${ph.count}건</td>
                <td style="white-space:nowrap; font-weight:800; color:var(--emerald);">+${formatWon(ph.claimable)}</td>
                <td style="font-size:12px; color:var(--text-sub);">약제비 영수증 또는 조제내역서</td>
            </tr>
        `).join('')
        : `<tr><td colspan="4" style="text-align:center; color:var(--text-muted); padding:14px;">대상 약국이 없습니다.</td></tr>`;

    pane.innerHTML = `
        <div class="info-card">
            <div class="info-card-title"><i class="fa-solid fa-hospital"></i> 서류 발급 대상 병원 (${targetHosps.length}곳)</div>
            <div style="overflow-x:auto;">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>병원·의원</th>
                            <th>건수</th>
                            <th>실손추정</th>
                            <th>준비 서류</th>
                        </tr>
                    </thead>
                    <tbody>${hospRows}</tbody>
                </table>
            </div>
        </div>

        <div class="info-card">
            <div class="info-card-title"><i class="fa-solid fa-pills"></i> 서류 발급 대상 약국 (${targetPharms.length}곳)</div>
            <div style="overflow-x:auto;">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>약국명</th>
                            <th>건수</th>
                            <th>실손추정</th>
                            <th>준비 서류</th>
                        </tr>
                    </thead>
                    <tbody>${pharmRows}</tbody>
                </table>
            </div>
        </div>
    `;
}

function copyCustomerBriefing() {
    if (!_hcCurrentReport || !_hcCurrentReport.merged_data) return;
    const rep = _hcCurrentReport;
    const data = computeReportData(rep);

    const topList = data.computedItems
        .filter(x => x.netItemClaimable > 0)
        .sort((a, b) => b.priorityScore - a.priorityScore)
        .slice(0, 3)
        .map(t => `• ${t.date} ${t.displayName} (지출 ${formatWon(t.amount)}${t.kcisStatusFlag === 'suspected' ? ' · 기지급 확인필요' : ''})`);

    const msg = [
        `안녕하세요 ${rep.customer_name}님,`,
        `최근 3년 진료·약국 내역을 정리해 보았습니다.`,
        ``,
        `■ 실손 미청구 추정: 약 ${formatWon(data.totalClaimable)} (진료비 ${formatWon(data.hospitalClaimable)} · 약제비 ${formatWon(data.pharmacyClaimable)})`,
        ...(topList.length ? [`■ 우선 확인 항목:`, ...topList] : []),
        ``,
        `이미 받으신 건은 제외하고, 실익이 큰 건 위주로 안내해 드리겠습니다!`
    ].join('\n');

    copyTextSafe(msg).then((ok) => {
        showHcToast(ok ? '고객 안내 카톡 멘트가 복사되었습니다.' : '복사에 실패했습니다.');
    });
}

window.addEventListener('DOMContentLoaded', () => {
    renderPlannerOnboardingGuide();
    loadHcRequestList(false);
});
window.addEventListener('resize', syncQueuePanelHeight);

function buildFullReportPrintHtml() {
    const rep = _hcCurrentReport;
    if (!rep || !rep.merged_data) return '';

    const data = computeReportData(rep);
    const {
        gen, activeScope, computedItems, suspectedCount,
        hospitalClaimable, pharmacyClaimable, hospitalExpectedCount, pharmacyExpectedCount,
        totalExpense, totalClaimable, benefitItems, expiringItems, kcisPayouts, kcisRecent3Yr, kcisTotal,
        familyExpectedItems, familyClaimableTotal
    } = data;

    const expectedItems = computedItems
        .filter(x => x.netItemClaimable > 0)
        .sort((a, b) => b.priorityScore - a.priorityScore);

    const likelyItems = expectedItems.filter(x => x.kcisStatusFlag !== 'suspected');
    const topLikelyNames = [...new Set(likelyItems.map(x => x.displayName).filter(Boolean))].slice(0, 3);

    const hospMap = new Map();
    computedItems.filter(i => !i.isPharm && i.netItemClaimable > 0).forEach(i => {
        const key = i.displayName || cleanInstitutionDisplayName(i.institutionName);
        const prev = hospMap.get(key) || { name: key, count: 0, claimable: 0, hasFixed: false };
        prev.count += 1;
        prev.claimable += Number(i.netItemClaimable || 0);
        if (Array.isArray(i.benefitCandidates) && i.benefitCandidates.length > 0) prev.hasFixed = true;
        hospMap.set(key, prev);
    });
    const targetHosps = [...hospMap.values()].sort((a, b) => b.claimable - a.claimable);

    const pharmMap = new Map();
    computedItems.filter(i => i.isPharm && i.netItemClaimable > 0).forEach(i => {
        const key = i.displayName || cleanInstitutionDisplayName(i.institutionName) || '처방약국';
        const prev = pharmMap.get(key) || { name: key, count: 0, claimable: 0 };
        prev.count += 1;
        prev.claimable += Number(i.netItemClaimable || 0);
        pharmMap.set(key, prev);
    });
    const targetPharms = [...pharmMap.values()].sort((a, b) => b.claimable - a.claimable);

    const scopeLabel = activeScope === 'family' ? '가족(추정)' : '본인';
    const reportTitle = `${rep.customer_name}님 숨은보험금 브리핑 · ${scopeLabel}`;

    const suspectedLi = suspectedCount > 0
        ? `<li class="full"><strong>기지급 추정 확인:</strong> 신정원 지급내역과 시점·금액이 겹치는 <b>기지급 추정 ${suspectedCount}건</b>은 수령 여부를 먼저 확인하고, 미겹침·고액·특약 후보 건부터 우선 살펴봅니다.</li>`
        : `<li class="full"><strong>우선 검토 포인트:</strong> 이미 수령하신 내역은 제외하고 살펴보며, 소멸시효가 임박했거나 추정 금액이 큰 건${topLikelyNames.length ? `(${escapeHtml(topLikelyNames.join(' · '))})` : ''}부터 먼저 확인합니다.</li>`;

    const familySummaryLi = (activeScope === 'self' && familyExpectedItems.length > 0)
        ? `<li class="full"><strong>가족 지급 예상:</strong> 가족 추정 미청구 <b>${familyExpectedItems.length}건</b> (추정 합계 <b>${formatWon(familyClaimableTotal)}</b>) 내역도 아래 함께 정리했습니다.</li>`
        : '';

    const summaryLines = [
        suspectedLi,
        familySummaryLi,
        `<li><strong>병원 준비 서류:</strong> 진료비 영수증 + 진료비 세부내역서</li>`,
        `<li><strong>약국 준비 서류:</strong> 약제비 영수증 또는 조제내역서</li>`,
        `<li class="full"><strong>발급 실익 안내:</strong> 추정 수령액이 적은 소액 건은 <strong>병원서류발급비용 고려 후 선택</strong>하시는 것이 유리합니다.</li>`
    ].join('');

    const printRowsHtml = expectedItems.length
        ? expectedItems.map(it => {
            const isSuspected = it.kcisStatusFlag === 'suspected';
            const hasFixed = Array.isArray(it.benefitCandidates) && it.benefitCandidates.length > 0;
            const isSmall = it.netItemClaimable < 20000 && !hasFixed && !isSuspected;
            const isUrgent = it.remainingDays > 0 && it.remainingDays <= 120;
            const amtClass = isSmall ? 'amt-small' : 'amt-main';
            const dayClass = isUrgent ? 'd-urgent' : 'd-normal';
            const dayText = isUrgent ? `D-${it.remainingDays}` : `${it.remainingDays}일`;
            const susTag = isSuspected ? ` <span class="sus-tag">기지급 추정</span>` : '';
            return `
                <tr>
                    <td style="white-space:nowrap;">${escapeHtml(it.date)}</td>
                    <td>
                        <div class="inst-name">${escapeHtml(it.displayName)}${!it.isSelf && it.patientName ? ` <span class="fam-tag">${escapeHtml(it.patientName)}</span>` : ''}${susTag}</div>
                        <div class="inst-sub">${escapeHtml(it.visitSummary || '')}</div>
                    </td>
                    <td style="white-space:nowrap;">${formatWon(it.amount)}</td>
                    <td class="${amtClass}">+${formatWon(it.netItemClaimable)}</td>
                    <td class="${dayClass}">${dayText}</td>
                </tr>
            `;
        }).join('')
        : `<tr><td colspan="5" style="text-align:center; color:#64748b; padding:16px;">미청구 실손 추정 대상 건이 없습니다.</td></tr>`;

    const familySectionHtml = (activeScope === 'self' && familyExpectedItems.length > 0)
        ? `
            <div class="sec-head" style="margin-top:16px;">
                <div class="sec-title">가족 미청구 지급 예상 내역</div>
                <div class="sec-sub">${familyExpectedItems.length}건 · 추정 ${formatWon(familyClaimableTotal)}</div>
            </div>
            <table>
                <thead>
                    <tr>
                        <th>날짜</th>
                        <th>대상 · 기관명</th>
                        <th>지출액</th>
                        <th>실손추정</th>
                        <th>남은기한</th>
                    </tr>
                </thead>
                <tbody>
                    ${familyExpectedItems.map(it => {
                        const isUrgent = it.remainingDays > 0 && it.remainingDays <= 120;
                        return `
                            <tr>
                                <td style="white-space:nowrap;">${escapeHtml(it.date)}</td>
                                <td>
                                    <div class="inst-name">${it.patientName ? `<span class="fam-tag" style="margin-left:0; margin-right:5px;">${escapeHtml(it.patientName)}</span>` : ''}${escapeHtml(it.displayName)}</div>
                                    <div class="inst-sub">${escapeHtml(it.visitSummary || '')}</div>
                                </td>
                                <td style="white-space:nowrap;">${formatWon(it.amount)}</td>
                                <td class="amt-main">+${formatWon(it.netItemClaimable)}</td>
                                <td class="${isUrgent ? 'd-urgent' : 'd-normal'}">${isUrgent ? `D-${it.remainingDays}` : `${it.remainingDays}일`}</td>
                            </tr>
                        `;
                    }).join('')}
                </tbody>
            </table>
        `
        : '';

    const sortedPayouts = [...(kcisPayouts || [])].sort((a, b) => {
        const da = a.payoutDate || a.accidentDate || '';
        const db = b.payoutDate || b.accidentDate || '';
        return db.localeCompare(da);
    });

    const kcisSectionHtml = sortedPayouts.length > 0
        ? `
            <div class="sec-head" style="margin-top:16px;">
                <div class="sec-title">신정원 보험금 지급내역 전체</div>
                <div class="sec-sub">총 ${sortedPayouts.length}건 · 3년내 ${formatWon(kcisRecent3Yr)} / 전체 ${formatWon(kcisTotal)}</div>
            </div>
            <table>
                <thead>
                    <tr>
                        <th>사고일</th>
                        <th>지급일</th>
                        <th>보험사 · 상품/지급구분</th>
                        <th>지급금액</th>
                    </tr>
                </thead>
                <tbody>
                    ${sortedPayouts.map(p => {
                        const subInfo = [p.productName, p.payoutClass].filter(Boolean).join(' · ') || '보험금지급';
                        return `
                            <tr>
                                <td style="white-space:nowrap;">${escapeHtml(p.accidentDate || '-')}</td>
                                <td style="white-space:nowrap;">${escapeHtml(p.payoutDate || '-')}</td>
                                <td>
                                    <div class="inst-name">${escapeHtml(p.company || '보험회사')}</div>
                                    <div class="inst-sub">${escapeHtml(subInfo)}</div>
                                </td>
                                <td class="amt-main">${formatWon(p.payoutAmount)}</td>
                            </tr>
                        `;
                    }).join('')}
                </tbody>
            </table>
        `
        : '';

    return `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<title>${escapeHtml(reportTitle)} (${gen}세대)</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; font-family: "Malgun Gothic", "Apple SD Gothic Neo", sans-serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { background: #f1f5f9; color: #0f172a; padding: 24px; line-height: 1.5; }
  .sheet {
    max-width: 794px;
    margin: 0 auto;
    background: #ffffff;
    border-radius: 16px;
    padding: 28px 32px;
    box-shadow: 0 12px 32px rgba(17, 63, 103, 0.08);
    border-top: 6px solid #113f67;
  }
  .header {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    padding-bottom: 14px;
    border-bottom: 1px solid #e2e8f0;
    margin-bottom: 18px;
  }
  .eyebrow {
    display: inline-block;
    font-size: 11px;
    font-weight: 800;
    color: #113f67;
    background: #e0f7fa;
    padding: 3px 9px;
    border-radius: 999px;
    margin-bottom: 6px;
  }
  .title { font-size: 20px; font-weight: 800; color: #113f67; letter-spacing: -0.3px; }
  .meta { text-align: right; font-size: 12px; color: #64748b; }
  .meta strong { color: #113f67; font-size: 13px; }

  .hero-summary {
    background: linear-gradient(135deg, #113f67 0%, #195282 100%);
    color: #ffffff;
    border-radius: 14px;
    padding: 18px 20px;
    margin-bottom: 16px;
    page-break-inside: avoid;
  }
  .hero-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
    padding-bottom: 12px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.16);
    margin-bottom: 12px;
  }
  .hero-label { font-size: 11.5px; color: #bae6fd; font-weight: 700; }
  .hero-amount { font-size: 26px; font-weight: 800; color: #00e6f6; margin-top: 2px; }
  .hero-split { display: flex; gap: 8px; flex-wrap: wrap; }
  .split-pill {
    background: rgba(255, 255, 255, 0.12);
    border: 1px solid rgba(255, 255, 255, 0.18);
    border-radius: 10px;
    padding: 7px 11px;
    font-size: 11.5px;
  }
  .split-pill b { color: #00e6f6; }

  .guide-list {
    list-style: none;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px 16px;
    font-size: 11.5px;
    color: #f8fafc;
  }
  .guide-list li.full { grid-column: 1 / -1; }
  .guide-list strong { color: #00e6f6; }

  .stats-strip {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 10px;
    margin-bottom: 20px;
    page-break-inside: avoid;
  }
  .stat-box {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 12px;
    padding: 11px 13px;
  }
  .stat-k { font-size: 11px; color: #64748b; font-weight: 700; }
  .stat-v { font-size: 15.5px; font-weight: 800; color: #113f67; margin-top: 2px; }
  .stat-v.warn { color: #dc2626; }

  .sec-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    margin-bottom: 8px;
    page-break-after: avoid;
  }
  .sec-title { font-size: 14.5px; font-weight: 800; color: #113f67; }
  .sec-sub { font-size: 11px; color: #64748b; }

  table { width: 100%; border-collapse: collapse; font-size: 11.5px; margin-bottom: 14px; }
  th {
    background: #f8fafc;
    color: #113f67;
    font-weight: 800;
    padding: 8px 7px;
    border-top: 1.5px solid #113f67;
    border-bottom: 1px solid #cbd5e1;
    text-align: left;
  }
  td {
    padding: 8px 7px;
    border-bottom: 1px solid #f1f5f9;
    vertical-align: middle;
  }
  tr { page-break-inside: avoid; }
  .inst-name { font-weight: 700; color: #0f172a; }
  .inst-sub { font-size: 10.5px; color: #64748b; margin-top: 1px; }
  .fam-tag { display: inline-block; padding: 1px 6px; border-radius: 4px; background: #113f67; color: #fff; font-size: 10px; font-weight: 700; }
  .sus-tag { display: inline-block; padding: 1px 6px; border-radius: 4px; background: #fffbeb; color: #b45309; border: 1px solid #fde68a; font-size: 10px; font-weight: 800; margin-left: 4px; }
  .amt-main { font-weight: 800; color: #113f67; white-space: nowrap; }
  .amt-small { font-weight: 600; color: #64748b; white-space: nowrap; }
  .d-urgent { font-weight: 800; color: #dc2626; white-space: nowrap; }
  .d-normal { color: #64748b; white-space: nowrap; }

  .doc-note {
    margin-top: 12px;
    background: #f8fafc;
    border-left: 4px solid #113f67;
    border-radius: 8px;
    padding: 11px 13px;
    font-size: 11.5px;
    color: #334155;
    page-break-inside: avoid;
  }

  @media print {
    body { background: #ffffff !important; padding: 0 !important; }
    .sheet { box-shadow: none !important; border-radius: 0 !important; padding: 8px 10px !important; max-width: 100% !important; }
  }
  @page { size: A4; margin: 10mm; }
</style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div>
        <div class="eyebrow">숨은보험금 맞춤 브리핑</div>
        <div class="title">${escapeHtml(reportTitle)}</div>
      </div>
      <div class="meta">
        <div>기준 실손 <strong>${gen}세대</strong></div>
        <div>우선 확인 대상 <strong>${expectedItems.length}건</strong></div>
      </div>
    </div>

    <div class="hero-summary">
      <div class="hero-top">
        <div>
          <div class="hero-label">미청구 실손 추정 합계</div>
          <div class="hero-amount">${formatWon(totalClaimable)}</div>
        </div>
        <div class="hero-split">
          <div class="split-pill">진료비 추정 <b>${formatWon(hospitalClaimable)}</b> (${hospitalExpectedCount}건)</div>
          <div class="split-pill">약제비 추정 <b>${formatWon(pharmacyClaimable)}</b> (${pharmacyExpectedCount}건)</div>
        </div>
      </div>
      <ul class="guide-list">${summaryLines}</ul>
    </div>

    <div class="stats-strip">
      <div class="stat-box">
        <div class="stat-k">3년 총 의료비 지출</div>
        <div class="stat-v">${formatWon(totalExpense)}</div>
      </div>
      <div class="stat-box">
        <div class="stat-k">정액 특약 의심 건</div>
        <div class="stat-v">${benefitItems.length}건</div>
      </div>
      <div class="stat-box">
        <div class="stat-k">소멸시효 임박(120일내)</div>
        <div class="stat-v warn">${expiringItems.length}건</div>
      </div>
    </div>

    <div class="sec-head">
      <div class="sec-title">미청구 실손 확인 리스트</div>
      <div class="sec-sub">수령 유력도순 정렬</div>
    </div>

    <table>
      <thead>
        <tr>
          <th>날짜</th>
          <th>기관명 · 구분</th>
          <th>지출액</th>
          <th>실손추정</th>
          <th>남은기한</th>
        </tr>
      </thead>
      <tbody>${printRowsHtml}</tbody>
    </table>

    ${familySectionHtml}

    <div class="sec-head" style="margin-top:16px;">
      <div class="sec-title">서류 발급 대상 기관 요약</div>
      <div class="sec-sub">병원 ${targetHosps.length}곳 · 약국 ${targetPharms.length}곳</div>
    </div>

    <table>
      <thead>
        <tr>
          <th>구분 · 기관명</th>
          <th>대상건수</th>
          <th>실손추정</th>
          <th>발급 안내</th>
        </tr>
      </thead>
      <tbody>
        ${targetHosps.map(h => {
            const worth = h.claimable >= 30000 || h.hasFixed;
            return `<tr><td><b>병원 · ${escapeHtml(h.name)}</b></td><td>${h.count}건</td><td class="${worth ? 'amt-main' : 'amt-small'}">+${formatWon(h.claimable)}</td><td>${worth ? `진료비 영수증 · 세부내역서${h.hasFixed ? ' · 진단서' : ''}` : '병원서류발급비용 고려 후 선택'}</td></tr>`;
        }).join('')}
        ${targetPharms.map(p => {
            const worth = p.claimable >= 20000;
            return `<tr><td><b>약국 · ${escapeHtml(p.name)}</b></td><td>${p.count}건</td><td class="${worth ? 'amt-main' : 'amt-small'}">+${formatWon(p.claimable)}</td><td>${worth ? '약제비 영수증 또는 조제내역서' : '병원서류발급비용 고려 후 선택'}</td></tr>`;
        }).join('')}
      </tbody>
    </table>

    ${kcisSectionHtml}

    <div class="doc-note">
      <strong>상담 안내:</strong> 실제 청구 전 수령 이력을 함께 확인하며, 추정 금액이 적은 소액 건은 <strong>병원서류발급비용 고려 후 선택</strong>해 주세요.
    </div>
  </div>
</body>
</html>`;
}

function downloadReportPdfDirect() {
    if (!_hcCurrentReport || !_hcCurrentReport.merged_data) {
        showHcToast('먼저 분석 완료된 고객 리포트를 선택해 주세요.');
        return;
    }
    const html = buildFullReportPrintHtml();
    if (!html) {
        showHcToast('출력할 리포트 데이터가 없습니다.');
        return;
    }
    const win = window.open('', '_blank', 'width=980,height=800,scrollbars=yes');
    if (!win) {
        showHcToast('팝업 차단을 해제한 뒤 다시 눌러 주세요.');
        return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => {
        try {
            win.print();
        } catch {}
    }, 300);
}
