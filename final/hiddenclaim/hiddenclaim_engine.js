const HC_API_URL = '/api/hidden_claim';

let _hcPlanner = { id: '', name: '담당 설계사', company: '', phone: '' };
let _hcQueue = [];
let _hcSelectedId = null;
let _hcCurrentReport = null;
let _hcCurrentTab = 'briefing';
let _hcTargetScope = 'self'; // 'self' | 'family'
let _hcSilsonFilter = 'eligible'; // 'eligible' | 'hospital' | 'expiring' | 'all_including_zero'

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

async function submitCreateRequest(sendNow) {
    const customerName = document.getElementById('hcCustName').value.trim();
    const customerPhone = document.getElementById('hcCustPhone').value.trim().replace(/[^0-9]/g, '');
    const silsonGeneration = Number(document.getElementById('hcSilsonGen')?.value || 3);

    if (!customerName) {
        showHcToast('고객 성명을 입력해 주세요.');
        return;
    }
    if (sendNow && customerPhone.length < 10) {
        showHcToast('휴대폰 번호를 10~11자리로 정확히 입력해 주세요.');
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
    const listEl = document.getElementById('hcQueueList');
    const badgeEl = document.getElementById('queueCountBadge');
    if (badgeEl) badgeEl.innerText = `${_hcQueue.length}건`;

    if (!_hcQueue.length) {
        listEl.innerHTML = `<div style="text-align:center; padding:32px 10px; color:var(--text-muted); font-size:12.5px;">등록된 숨은보험금 요청이 없습니다.</div>`;
        return;
    }

    listEl.innerHTML = _hcQueue.map(item => {
        const isSel = item.id === _hcSelectedId;
        let stClass = 'st-pending';
        let stLabel = '인증대기';
        if (item.status === 'completed') { stClass = 'st-completed'; stLabel = '분석완료'; }
        else if (item.status === 'analyzing' || item.status === 'hometax_signing') { stClass = 'st-analyzing'; stLabel = '인증·분석중'; }
        else if (item.status === 'failed') { stClass = 'st-failed'; stLabel = '확인필요'; }

        const remDays = item.expires_at
            ? Math.max(0, Math.ceil((new Date(item.expires_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
            : 7;

        const safeName = escapeHtml(item.customer_name);
        return `
            <div class="hc-req-row ${isSel ? 'active-selected' : ''}" onclick="selectHcReport('${item.id}')">
                <div class="row-top">
                    <span class="cust-name">${safeName} <span style="font-size:11.5px; font-weight:600; color:var(--text-muted);">(${escapeHtml(item.customer_phone || '')})</span></span>
                    <span class="st-badge ${stClass}">${stLabel}</span>
                </div>
                <div class="row-meta">
                    <span>실손 ${item.silson_generation || 3}세대 ${item.kcis_matched ? '· 신정원대조' : ''}</span>
                    <span>자동파기 D-${remDays}</span>
                </div>
                <div class="row-btns" onclick="event.stopPropagation()">
                    ${item.status !== 'completed' ? `<button type="button" class="btn-mini" onclick="resendHcInvite('${item.id}', '${safeName}')">재발송</button>` : ''}
                    <button type="button" class="btn-mini danger" onclick="deleteHcRequest('${item.id}')">삭제</button>
                </div>
            </div>
        `;
    }).join('');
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
        const manualPhone = prompt(`${custName}님의 휴대폰 번호를 입력해 주세요 (- 없이 숫자만):`);
        if (!manualPhone) return;
        const clean = manualPhone.replace(/[^0-9]/g, '');
        if (clean.length < 10) {
            showHcToast('올바른 휴대폰 번호를 입력해 주세요.');
            return;
        }
        try {
            await callHcApi({
                action: 'hc_resend_invite',
                requestId,
                customerPhone: clean,
                authBaseUrl: buildAuthUrl('__TEMP__').replace('?t=__TEMP__', ''),
                plannerName: _hcPlanner.name,
                plannerCompany: _hcPlanner.company,
                plannerPhone: _hcPlanner.phone
            });
            showHcToast(`${custName}님께 발송 완료`);
        } catch (err2) {
            showHcToast(err2.message);
        }
    }
}

async function deleteHcRequest(requestId) {
    if (!confirm('해당 요청 내역을 삭제하시겠습니까?')) return;
    try {
        await callHcApi({ action: 'hc_delete_request', requestId });
        if (_hcSelectedId === requestId) {
            _hcSelectedId = null;
            _hcCurrentReport = null;
            document.getElementById('emptyReportState').style.display = 'block';
            document.getElementById('activeReportContent').style.display = 'none';
        }
        await loadHcRequestList(false);
        showHcToast('삭제되었습니다.');
    } catch (e) {
        showHcToast(e.message);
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
        if (rep.status !== 'completed' || !rep.merged_data) {
            showHcToast('고객 인증이 아직 완료되지 않았거나 분석 진행 중입니다.');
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
    const isPharm = item.institutionType === '약국' || item.treatmentType === '처방조제';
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

function findMatchedKcisPayout(medItem, kcisPayouts = []) {
    if (!Array.isArray(kcisPayouts) || kcisPayouts.length === 0) return null;
    if (medItem.kcisClaimed && Number(medItem.kcisPayoutAmount || 0) > 0) {
        return {
            payoutAmount: Number(medItem.kcisPayoutAmount),
            company: medItem.kcisCompany || '보험회사',
            matchReason: '사고일 일치'
        };
    }

    const medDay = parseDayNumber(medItem.date);
    if (medDay === null) return null;

    const exact = kcisPayouts.find(p => {
        const accDay = parseDayNumber(p.accidentDate);
        return accDay !== null && accDay === medDay;
    });
    if (exact) {
        return { ...exact, matchReason: '사고일 일치' };
    }

    const window30 = kcisPayouts.find(p => {
        const accDay = parseDayNumber(p.accidentDate);
        const payDay = parseDayNumber(p.payoutDate);
        const nearAcc = accDay !== null && Math.abs(accDay - medDay) <= 30;
        const nearPay = payDay !== null && Math.abs(payDay - medDay) <= 30;
        return nearAcc || nearPay;
    });
    if (window30) {
        return { ...window30, matchReason: '±30일 내 지급이력' };
    }

    return null;
}

function buildFallbackVisitInfo(item) {
    if (item.visitSummary && item.actionHint) {
        return { visitSummary: item.visitSummary, actionHint: item.actionHint };
    }
    const instName = String(item.institutionName || '');
    const deptMatch = instName.match(/(내과|정형외과|소아청소년과|소아과|이비인후과|치과|피부과|성형외과|안과|산부인과|비뇨의학과|신경외과|재활의학과|가정의학과|외과|한의원|대학병원|성모병원|을지대학교병원|종합병원)/);
    const dept = deptMatch ? deptMatch[1] : '';
    const summary = [dept, item.treatmentType].filter(Boolean).join(' · ') || '일반진료';
    const amt = Number(item.amount || 0);
    const isPharm = item.institutionType === '약국' || item.treatmentType === '처방조제';
    let hint = '소액 통원·약제';
    if (String(item.treatmentType || '').includes('입원')) hint = '입원 · 실손/일당 유력';
    else if (isPharm) hint = amt >= 8000 ? '약제 공제초과' : '소액 약제';
    else if (amt >= 30000) hint = '고액 통원 · 세부내역서 확인';
    else if (amt >= 10000) hint = '공제초과 · 실손 후보';
    return { visitSummary: summary, actionHint: hint };
}

function renderFamilyNameBadge(patientName) {
    if (!patientName) return '';
    return `<span style="display:inline-flex; align-items:center; padding:2px 8px; border-radius:6px; background:#113f67; color:#ffffff; font-size:11px; font-weight:800; letter-spacing:-0.2px; margin-left:6px; vertical-align:middle;">${escapeHtml(patientName)}</span>`;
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

async function toggleManualCheck(itemId, checked) {
    if (!_hcCurrentReport) return;
    _hcCurrentReport.manual_checks = {
        ...(_hcCurrentReport.manual_checks || {}),
        [itemId]: checked
    };
    renderFullReport();
    try {
        await callHcApi({
            action: 'hc_toggle_manual_check',
            requestId: _hcCurrentReport.id,
            itemId,
            checked
        });
    } catch {}
}

function switchReportTab(tabName) {
    _hcCurrentTab = tabName;
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tabName));
    document.querySelectorAll('.tab-pane').forEach(p => {
        p.style.display = p.id === `tabPane-${tabName}` ? 'block' : 'none';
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
    const manualChecks = rep.manual_checks || {};

    let totalExpense = 0;
    let rawClaimable = 0;
    let manualCheckedClaimable = 0;
    let matchedPayoutTotal = 0;

    const computedItems = items.map(item => {
        const calc = calcItemSilson(item, gen);
        const vInfo = buildFallbackVisitInfo(item);
        totalExpense += Number(item.amount || 0);
        rawClaimable += calc.claimable;

        const matchedPay = findMatchedKcisPayout(item, kcisPayouts);
        const kcisPaid = matchedPay ? Number(matchedPay.payoutAmount || 0) : Number(item.kcisPayoutAmount ?? item.claimedPayout ?? 0);
        const kcisMatchReason = matchedPay ? matchedPay.matchReason : (kcisPaid > 0 ? '지급이력 대조' : '');

        const isManualPaid = Boolean(manualChecks[item.id]);
        const netItemClaimable = isManualPaid ? 0 : Math.max(0, calc.claimable - kcisPaid);
        if (isManualPaid) manualCheckedClaimable += calc.claimable;
        matchedPayoutTotal += kcisPaid;

        return {
            ...item,
            visitSummary: vInfo.visitSummary,
            actionHint: vInfo.actionHint,
            deductible: calc.deductible,
            calcClaimable: calc.claimable,
            kcisPaid,
            kcisMatchReason,
            netItemClaimable,
            isManualPaid
        };
    });

    const selfBaseList = selfItems.length > 0 ? selfItems : active3YrItems;
    const selfExpectedCount = selfBaseList.filter(item => {
        const calc = calcItemSilson(item, gen);
        const matchedPay = findMatchedKcisPayout(item, kcisPayouts);
        const kcisPaid = matchedPay ? Number(matchedPay.payoutAmount || 0) : Number(item.kcisPayoutAmount ?? item.claimedPayout ?? 0);
        const isManualPaid = Boolean(manualChecks[item.id]);
        return !isManualPaid && Math.max(0, calc.claimable - kcisPaid) > 0;
    }).length;

    const familyExpectedCount = familyItems.filter(item => {
        const calc = calcItemSilson(item, gen);
        const matchedPay = findMatchedKcisPayout(item, kcisPayouts);
        const kcisPaid = matchedPay ? Number(matchedPay.payoutAmount || 0) : Number(item.kcisPayoutAmount ?? item.claimedPayout ?? 0);
        const isManualPaid = Boolean(manualChecks[item.id]);
        return !isManualPaid && Math.max(0, calc.claimable - kcisPaid) > 0;
    }).length;

    const currentExpectedCount = computedItems.filter(x => !x.isManualPaid && x.netItemClaimable > 0).length;

    const ntsTotal = Number(merged.totalClaimedPayoutFromNTS || 0);
    const kcisTotal = Number(merged.kcisTotalPayout ?? merged.totalKcisPayout ?? 0);
    const kcisRecent3Yr = Number(merged.kcisRecent3YrPayout ?? kcisTotal);

    const totalClaimable = (activeScope === 'family')
        ? computedItems.reduce((s, x) => s + x.netItemClaimable, 0)
        : (rep.kcis_matched
            ? computedItems.reduce((s, x) => s + x.netItemClaimable, 0)
            : Math.max(0, rawClaimable - manualCheckedClaimable - Math.max(0, ntsTotal - matchedPayoutTotal)));

    const benefitItems = computedItems.filter(x => Array.isArray(x.benefitCandidates) && x.benefitCandidates.length > 0);
    const expiringItems = computedItems.filter(x => x.remainingDays > 0 && x.remainingDays <= 120);

    return {
        gen,
        merged,
        activeScope,
        rawItems,
        selfItems,
        familyItems,
        selfBaseList,
        selfExpectedCount,
        familyExpectedCount,
        computedItems,
        currentExpectedCount,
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
    const rep = _hcCurrentReport;
    if (!rep || !rep.merged_data) return;

    const data = computeReportData(rep);
    _hcTargetScope = data.activeScope;
    const { gen, merged, rawItems, familyItems, selfBaseList, selfExpectedCount, familyExpectedCount, computedItems, currentExpectedCount, totalExpense, totalClaimable, ntsTotal, kcisTotal, kcisRecent3Yr, benefitItems, expiringItems } = data;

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
        renderAgencyStatusBadge('kcis', kcisStatus, merged.kcisError || rep.summary_meta?.kcisError || '')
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
    document.getElementById('kpiClaimableSub').innerText = _hcTargetScope === 'family'
        ? `가족 미청구 예상 ${currentExpectedCount}건 (참고치)`
        : (rep.kcis_matched
            ? `예상 ${currentExpectedCount}건 · 3년내 기지급 ${formatWon(kcisRecent3Yr)}`
            : `예상 ${currentExpectedCount}건 · 국세청 기지급 ${formatWon(ntsTotal)}`);
    document.getElementById('kpiTotalExpense').innerText = formatWon(totalExpense);
    document.getElementById('kpiExpenseSub').innerText = `미청구 예상 ${currentExpectedCount}건 / 전체 ${computedItems.length}건`;
    document.getElementById('kpiBenefitCount').innerText = `${benefitItems.length}건`;
    document.getElementById('kpiExpiringCount').innerText = `${expiringItems.length}건`;

    renderBriefingTab(rep, computedItems, totalClaimable, familyItems, familyExpectedCount, {
        nhisStatus,
        ntsStatus,
        kcisStatus,
        kcisPayouts: data.kcisPayouts,
        kcisTotal,
        kcisRecent3Yr
    });
    renderSilsonTab(computedItems);
    renderFixedTab(benefitItems);
    renderDocsTab(computedItems);
    switchReportTab(_hcCurrentTab);
}

function renderKcisPayoutsSection(kcisPayouts = [], kcisRecent3Yr = 0, kcisTotal = 0) {
    if (!Array.isArray(kcisPayouts) || kcisPayouts.length === 0) {
        return '';
    }

    const sortedPayouts = [...kcisPayouts].sort((a, b) => {
        const da = a.payoutDate || a.accidentDate || '';
        const db = b.payoutDate || b.accidentDate || '';
        return db.localeCompare(da);
    });

    const rows = sortedPayouts.slice(0, 20).map(p => {
        const refDate = p.accidentDate || p.payoutDate || '-';
        const payDate = p.payoutDate || '-';
        const termBadge = p.isRecent3Yr
            ? `<span style="display:inline-block; padding:1px 6px; border-radius:4px; background:#ecfdf5; color:#047857; font-size:10.5px; font-weight:700;">3년내</span>`
            : `<span style="display:inline-block; padding:1px 6px; border-radius:4px; background:#f1f5f9; color:#64748b; font-size:10.5px; font-weight:700;">3년초과</span>`;
        const subInfo = [p.payoutClass, p.payoutReason, p.judgementResult].filter(Boolean).join(' · ') || '보험금지급';

        return `
            <tr>
                <td style="white-space:nowrap;">${escapeHtml(refDate)} <span style="font-size:11px; color:var(--text-muted);">(지급 ${escapeHtml(payDate)})</span></td>
                <td>
                    <b>${escapeHtml(p.company || '보험회사')}</b>
                    <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">${escapeHtml(p.productName || '')} · ${escapeHtml(subInfo)}</div>
                </td>
                <td style="white-space:nowrap;">${termBadge}</td>
                <td style="white-space:nowrap; font-weight:800; color:var(--navy);">${formatWon(p.payoutAmount)}</td>
            </tr>
        `;
    }).join('');

    const extraCountNote = sortedPayouts.length > 20
        ? `<div style="font-size:11px; color:var(--text-muted); margin-top:6px;">총 ${sortedPayouts.length}건 중 최근 20건 표시 (3년내 합계 ${formatWon(kcisRecent3Yr)} / 전체 합계 ${formatWon(kcisTotal)})</div>`
        : `<div style="font-size:11px; color:var(--text-muted); margin-top:6px;">총 ${sortedPayouts.length}건 (3년내 합계 ${formatWon(kcisRecent3Yr)} / 전체 합계 ${formatWon(kcisTotal)})</div>`;

    return `
        <div class="info-card">
            <div class="info-card-title" style="justify-content:space-between;">
                <span><i class="fa-solid fa-file-invoice-dollar"></i> 신용정보원(내보험다보여) 보험금 지급내역</span>
                <span style="font-size:11.5px; font-weight:700; color:var(--navy);">3년내 ${formatWon(kcisRecent3Yr)}</span>
            </div>
            <div style="font-size:11.5px; color:var(--text-muted); margin-bottom:8px;">
                사고일과 진료일이 다르거나 묶음 청구된 건은 아래 지급내역을 참고해 체크리스트에서 [청구함]을 체크해 주세요.
            </div>
            <div style="overflow-x:auto;">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>사고일(지급일)</th>
                            <th>보험사 · 상품/지급구분</th>
                            <th>기간</th>
                            <th>지급액</th>
                        </tr>
                    </thead>
                    <tbody>${rows}</tbody>
                </table>
            </div>
            ${extraCountNote}
        </div>
    `;
}

function renderBriefingTab(rep, items, totalClaimable, familyItems = [], familyExpectedCount = 0, extra = {}) {
    const pane = document.getElementById('tabPane-briefing');

    const topClaimItems = [...items]
        .filter(x => !x.isManualPaid && x.netItemClaimable > 0)
        .sort((a, b) => b.netItemClaimable - a.netItemClaimable)
        .slice(0, 6);

    const topClaimRows = topClaimItems.length > 0
        ? topClaimItems.map(x => {
            const matchTag = x.kcisPaid > 0
                ? `<div style="font-size:10.5px; color:#1d4ed8; margin-top:2px;">신정원 ${escapeHtml(x.kcisMatchReason || '대조')} -${formatWon(x.kcisPaid)} 반영</div>`
                : '';
            return `
                <tr>
                    <td style="white-space:nowrap;">${escapeHtml(x.date)}</td>
                    <td>
                        <b>${escapeHtml(x.institutionName)}</b>
                        ${!x.isSelf ? renderFamilyNameBadge(x.patientName) : ''}
                        <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">${escapeHtml(x.visitSummary)}</div>
                        ${matchTag}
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
        ? `<div style="background:#f8faff; border:1px solid #cbd5e1; border-radius:10px; padding:11px 14px; font-size:12.5px; color:var(--navy); margin-bottom:12px; display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
            <span>
                <i class="fa-solid fa-users"></i> 가족 미청구 예상 <b>${familyExpectedCount}건</b> <span style="font-size:11.5px; color:var(--text-muted);">(전체 ${familyItems.length}건)</span>
                ${uniqueFamilyNames.map(n => renderFamilyNameBadge(n)).join('')}
            </span>
            <button type="button" class="btn-mini" style="background:var(--navy); color:#fff; border-color:var(--navy);" onclick="setTargetScope('family')">가족 추정치 보기 →</button>
           </div>`
        : '';

    const notes = [];
    if (extra.ntsStatus === 'empty') {
        notes.push('국세청(홈택스) 조회는 완료되었으나 최근 연도 간소화 의료비 내역이 없습니다.');
    } else if (extra.ntsStatus === 'error') {
        notes.push('국세청(홈택스) 연동 중 오류가 발생해 건보공단 기준으로 산출되었습니다.');
    }
    if (extra.kcisStatus === 'empty') {
        notes.push('신정원(내보험다보여) 대조는 완료되었으나 조회된 보험금 지급 내역이 없습니다.');
    } else if (extra.kcisStatus === 'error') {
        notes.push('신정원(내보험다보여) 조회 중 오류가 발생했습니다.');
    }

    const statusNoticeHtml = notes.length > 0
        ? `<div style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:10px; padding:10px 14px; font-size:12px; color:#334155; margin-bottom:12px; line-height:1.5;">
            ${notes.map(n => `<div>· ${escapeHtml(n)}</div>`).join('')}
           </div>`
        : '';

    const kcisSectionHtml = renderKcisPayoutsSection(extra.kcisPayouts, extra.kcisRecent3Yr, extra.kcisTotal);

    pane.innerHTML = `
        ${statusNoticeHtml}
        ${familyNoticeHtml}
        <div class="info-card">
            <div class="info-card-title" style="justify-content:space-between;">
                <span><i class="fa-solid fa-list-check"></i> 미청구 실손 우선 확인 항목 (TOP ${topClaimItems.length})</span>
                <button type="button" class="btn-mini" onclick="switchReportTab('silson')">전체 체크리스트 →</button>
            </div>
            <div style="overflow-x:auto;">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>진료일</th>
                            <th>병원·진료상세</th>
                            <th>지출액</th>
                            <th>실손추정</th>
                            <th>남은기한</th>
                        </tr>
                    </thead>
                    <tbody>${topClaimRows}</tbody>
                </table>
            </div>
        </div>
        ${kcisSectionHtml}
    `;
}

function renderSilsonTab(items) {
    const pane = document.getElementById('tabPane-silson');
    if (!items.length) {
        pane.innerHTML = `<div class="info-card" style="text-align:center; color:var(--text-muted);">표시할 3년 이내 의료비 내역이 없습니다.</div>`;
        return;
    }

    const eligibleBase = items.filter(x => x.calcClaimable > 0);
    const belowDeductibleCount = items.length - eligibleBase.length;
    const checkedCount = eligibleBase.filter(x => x.isManualPaid).length;

    let filtered = [...eligibleBase];
    if (_hcSilsonFilter === 'hospital') filtered = filtered.filter(x => x.institutionType !== '약국');
    else if (_hcSilsonFilter === 'expiring') filtered = filtered.filter(x => x.remainingDays > 0 && x.remainingDays <= 120);
    else if (_hcSilsonFilter === 'all_including_zero') filtered = [...items];

    const rows = filtered.map(it => {
        const expTag = it.remainingDays <= 120 ? `<span class="tag-expiring">D-${it.remainingDays}</span>` : `${it.remainingDays}일`;
        const dxText = [it.diseaseCode, it.diseaseName].filter(Boolean).join(' ');
        const matchSub = it.kcisPaid > 0 ? `신정원 ${it.kcisMatchReason || '대조'} -${formatWon(it.kcisPaid)}` : '';
        const detailSub = [dxText, it.visitSummary, matchSub].filter(Boolean).join(' · ');
        const rowStyle = it.isManualPaid ? 'opacity:0.55; background:#f8fafc;' : '';
        return `
            <tr style="${rowStyle}">
                <td class="no-print" style="text-align:center; width:44px;">
                    <input type="checkbox" style="width:16px; height:16px; cursor:pointer; accent-color:var(--navy);" ${it.isManualPaid ? 'checked' : ''} onchange="toggleManualCheck('${it.id}', this.checked)" title="이미 청구·수령 완료 시 체크">
                </td>
                <td style="white-space:nowrap;">${escapeHtml(it.date)}</td>
                <td>
                    <b>${escapeHtml(it.institutionName)}</b>
                    ${!it.isSelf ? renderFamilyNameBadge(it.patientName) : ''}
                    <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">${escapeHtml(detailSub)}</div>
                </td>
                <td style="font-weight:700; white-space:nowrap;">${formatWon(it.amount)}</td>
                <td style="font-weight:800; white-space:nowrap; color:${it.netItemClaimable > 0 ? 'var(--emerald)' : 'var(--text-muted)'};">
                    ${it.isManualPaid ? '<span style="font-size:11px; color:#64748b;">청구완료</span>' : formatWon(it.netItemClaimable)}
                </td>
                <td style="white-space:nowrap;">${expTag}</td>
            </tr>
        `;
    }).join('');

    pane.innerHTML = `
        <div class="info-card" style="overflow-x:auto;">
            <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px; margin-bottom:10px; padding-bottom:8px; border-bottom:1px solid var(--border);">
                <div style="display:flex; gap:5px; flex-wrap:wrap;">
                    <button type="button" class="btn-mini" style="${_hcSilsonFilter === 'eligible' ? 'background:var(--navy);color:#fff;border-color:var(--navy);' : ''}" onclick="setSilsonFilter('eligible')">청구대상 (${eligibleBase.length})</button>
                    <button type="button" class="btn-mini" style="${_hcSilsonFilter === 'hospital' ? 'background:var(--navy);color:#fff;border-color:var(--navy);' : ''}" onclick="setSilsonFilter('hospital')">병·의원 (${eligibleBase.filter(x => x.institutionType !== '약국').length})</button>
                    <button type="button" class="btn-mini" style="${_hcSilsonFilter === 'expiring' ? 'background:var(--navy);color:#fff;border-color:var(--navy);' : ''}" onclick="setSilsonFilter('expiring')">소멸임박 (${eligibleBase.filter(x => x.remainingDays > 0 && x.remainingDays <= 120).length})</button>
                    <button type="button" class="btn-mini" style="${_hcSilsonFilter === 'all_including_zero' ? 'background:var(--navy);color:#fff;border-color:var(--navy);' : ''}" onclick="setSilsonFilter('all_including_zero')">공제미만 포함 (${items.length})</button>
                </div>
                <span style="font-size:11.5px; font-weight:700; color:var(--navy);">
                    ✓ 이미 청구함 체크: ${checkedCount}건 <span style="font-weight:500; color:var(--text-muted);">(공제미만 ${belowDeductibleCount}건 제외)</span>
                </span>
            </div>
            <table class="data-table">
                <thead>
                    <tr>
                        <th class="no-print" style="text-align:center;">청구함</th>
                        <th>진료일</th>
                        <th>의료기관 · 진료상세</th>
                        <th>지출액</th>
                        <th>실손추정</th>
                        <th>남은기한</th>
                    </tr>
                </thead>
                <tbody>${rows || `<tr><td colspan="6" style="text-align:center; color:var(--text-muted); padding:18px;">공제 기준을 초과한 실손 청구 대상 건이 없습니다.</td></tr>`}</tbody>
            </table>
        </div>
    `;
}

function renderFixedTab(benefitItems) {
    const pane = document.getElementById('tabPane-fixed');
    if (!benefitItems.length) {
        pane.innerHTML = `<div class="info-card" style="text-align:center; color:var(--text-muted);">수술·입원·골절·화상·응급실 등 정액특약 의심 키워드가 감지된 건이 없습니다.</div>`;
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
                <td><b>${escapeHtml(it.institutionName)}</b>${!it.isSelf ? renderFamilyNameBadge(it.patientName) : ''}</td>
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

function cleanInstShortName(name) {
    return String(name || '')
        .replace(/\[[^\]]*\]/g, '')
        .replace(/^학교법인\s*을지학원\s*/, '')
        .trim();
}

function renderDocsTab(items) {
    const pane = document.getElementById('tabPane-docs');

    const instMap = new Map();
    items.filter(i => i.institutionType !== '약국' && !i.isManualPaid && i.netItemClaimable > 0).forEach(i => {
        const key = cleanInstShortName(i.institutionName);
        const prev = instMap.get(key) || { name: key, count: 0, claimable: 0, hasFixed: false };
        prev.count += 1;
        prev.claimable += Number(i.netItemClaimable || 0);
        if (Array.isArray(i.benefitCandidates) && i.benefitCandidates.length > 0) prev.hasFixed = true;
        instMap.set(key, prev);
    });

    const targetInsts = [...instMap.values()].sort((a, b) => b.claimable - a.claimable);
    const pharmItems = items.filter(i => i.institutionType === '약국' && !i.isManualPaid && i.netItemClaimable > 0);
    const pharmClaimableSum = pharmItems.reduce((s, i) => s + Number(i.netItemClaimable || 0), 0);
    const hasPharmClaim = pharmItems.length > 0;
    const hasFixedCandidate = items.some(i => Array.isArray(i.benefitCandidates) && i.benefitCandidates.length > 0);

    const instRows = targetInsts.length
        ? targetInsts.map(inst => `
            <tr>
                <td><b>${escapeHtml(inst.name)}</b></td>
                <td style="white-space:nowrap;">${inst.count}건</td>
                <td style="white-space:nowrap; font-weight:800; color:var(--emerald);">+${formatWon(inst.claimable)}</td>
                <td style="font-size:12px; color:var(--text-sub);">
                    진료비 영수증 · 진료비 세부내역서${inst.hasFixed ? ' · 진단서(정액특약 확인)' : ''}
                </td>
            </tr>
        `).join('')
        : `<tr><td colspan="4" style="text-align:center; color:var(--text-muted); padding:16px;">발급이 필요한 병·의원 내역이 없습니다.</td></tr>`;

    const pharmNoteHtml = hasPharmClaim
        ? `<div style="margin-top:8px; font-size:11.5px; color:var(--text-muted);">
            ※ 약국 처방조제 미청구 예상 <b>${pharmItems.length}건 (+${formatWon(pharmClaimableSum)})</b>은 아래 약제비 영수증/조제내역서 항목에 별도 포함됩니다.
           </div>`
        : '';

    pane.innerHTML = `
        <div class="info-card">
            <div class="info-card-title"><i class="fa-solid fa-hospital"></i> 서류 발급 대상 병원 (${targetInsts.length}곳)</div>
            <div style="overflow-x:auto;">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>병원·의원</th>
                            <th>대상건수</th>
                            <th>실손추정</th>
                            <th>준비 서류</th>
                        </tr>
                    </thead>
                    <tbody>${instRows}</tbody>
                </table>
            </div>
            ${pharmNoteHtml}
        </div>

        <div class="info-card">
            <div class="info-card-title"><i class="fa-solid fa-clipboard-check"></i> 고객 준비 서류 체크</div>
            <ul style="padding-left:18px; font-size:12.5px; color:var(--text-sub); display:flex; flex-direction:column; gap:6px;">
                <li><b>병·의원 실손 청구:</b> 진료비 영수증(계산서) + 진료비 세부내역서</li>
                ${hasPharmClaim ? `<li><b>약국 처방조제 실손 청구:</b> 약제비 영수증(또는 조제내역서)</li>` : ''}
                ${hasFixedCandidate ? `<li><b>수술·입원·골절 등 정액특약:</b> 진단서 또는 수술확인서·입퇴원확인서 추가 확인</li>` : ''}
                <li><b>청구 기한:</b> 진료일로부터 <b>3년 이내</b> 건 대상</li>
            </ul>
        </div>
    `;
}

function copyCustomerBriefing() {
    if (!_hcCurrentReport || !_hcCurrentReport.merged_data) return;
    const rep = _hcCurrentReport;
    const data = computeReportData(rep);

    const topList = data.computedItems
        .filter(x => !x.isManualPaid && x.netItemClaimable > 0)
        .sort((a, b) => b.netItemClaimable - a.netItemClaimable)
        .slice(0, 3)
        .map(t => `• ${t.date} ${t.institutionName} (지출 ${formatWon(t.amount)})`);

    const msg = [
        `안녕하세요 ${rep.customer_name}님,`,
        `최근 3년 병원·약국 이용 내역을 점검해 보았습니다.`,
        ``,
        `■ 실손의료비 미청구 추정액: 약 ${formatWon(data.totalClaimable)}`,
        ...(topList.length ? [`■ 우선 확인 대상:`, ...topList] : []),
        ``,
        `이미 청구하신 건이 있다면 알려주세요. 미청구 건은 영수증·세부내역서로 바로 확인해 드리겠습니다!`
    ].join('\n');

    copyTextSafe(msg).then((ok) => {
        showHcToast(ok ? '고객 안내 카톡 멘트가 복사되었습니다.' : '복사에 실패했습니다.');
    });
}

window.addEventListener('DOMContentLoaded', () => {
    loadHcRequestList(false);
});

function buildPrintableReportHtml() {
    const rep = _hcCurrentReport;
    const titleEl = document.getElementById('repCustomerTitle');
    const claimEl = document.getElementById('kpiClaimable');
    const claimSubEl = document.getElementById('kpiClaimableSub');
    const expEl = document.getElementById('kpiTotalExpense');
    const expSubEl = document.getElementById('kpiExpenseSub');
    const benEl = document.getElementById('kpiBenefitCount');
    const exprEl = document.getElementById('kpiExpiringCount');

    const activePane = [...document.querySelectorAll('.tab-pane')].find(p => p.style.display !== 'none')
        || document.getElementById(`tabPane-${_hcCurrentTab}`)
        || document.getElementById('tabPane-briefing');

    const safeTitle = escapeHtml(titleEl ? titleEl.innerText : (rep?.customer_name ? `${rep.customer_name}님 숨은보험금 리포트` : '숨은보험금 리포트'));
    const bodyHtml = activePane ? activePane.innerHTML : '';

    return `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<title>${safeTitle}</title>
<style>
* { box-sizing: border-box; margin: 0; padding: 0; font-family: "Malgun Gothic", "Apple SD Gothic Neo", sans-serif; }
  body { background: #fff; color: #0f172a; padding: 24px; line-height: 1.5; }
  .head-bar { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #113f67; padding-bottom: 12px; margin-bottom: 16px; }
  .head-title { font-size: 19px; font-weight: 800; color: #113f67; }
  .print-btn { padding: 8px 14px; border-radius: 8px; border: none; background: #113f67; color: #fff; font-weight: 700; cursor: pointer; font-size: 13px; }
  .kpi-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 16px; }
  .kpi-card { border: 1px solid #cbd5e1; border-radius: 10px; padding: 10px 12px; background: #f8fafc; }
  .kpi-l { font-size: 11px; color: #64748b; font-weight: 700; }
  .kpi-v { font-size: 16px; font-weight: 800; color: #113f67; margin-top: 2px; }
  .kpi-s { font-size: 11px; color: #64748b; margin-top: 2px; }
  .info-card { border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px; margin-bottom: 12px; }
  .info-card-title { font-size: 14px; font-weight: 800; color: #113f67; margin-bottom: 10px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th, td { border-bottom: 1px solid #e2e8f0; padding: 8px 6px; text-align: left; }
  th { background: #f1f5f9; color: #113f67; font-weight: 800; }
  .tag-benefit { display: inline-block; padding: 2px 6px; border-radius: 5px; background: #ecfdf5; color: #047857; font-size: 11px; font-weight: 700; }
  .tag-expiring { display: inline-block; padding: 2px 6px; border-radius: 5px; background: #fef2f2; color: #b91c1c; font-size: 11px; font-weight: 800; }
  .btn-mini, input[type="checkbox"] { display: none; }
  @media print { .no-print-btn { display: none !important; } body { padding: 0; } }
</style>
</head>
<body>
  <div class="head-bar">
    <div class="head-title">${safeTitle}</div>
    <button type="button" class="print-btn no-print-btn" onclick="window.print()">PDF 저장 / 인쇄</button>
  </div>
  <div class="kpi-row">
    <div class="kpi-card"><div class="kpi-l">미청구 실손 추정액</div><div class="kpi-v" style="color:#059669;">${escapeHtml(claimEl?.innerText || '0원')}</div><div class="kpi-s">${escapeHtml(claimSubEl?.innerText || '')}</div></div>
    <div class="kpi-card"><div class="kpi-l">3년 총 의료비 지출</div><div class="kpi-v">${escapeHtml(expEl?.innerText || '0원')}</div><div class="kpi-s">${escapeHtml(expSubEl?.innerText || '')}</div></div>
    <div class="kpi-card"><div class="kpi-l">정액 특약 의심 건</div><div class="kpi-v">${escapeHtml(benEl?.innerText || '0건')}</div><div class="kpi-s">수술·입원·골절·화상·응급</div></div>
    <div class="kpi-card"><div class="kpi-l">소멸시효 임박(120일내)</div><div class="kpi-v" style="color:#dc2626;">${escapeHtml(exprEl?.innerText || '0건')}</div><div class="kpi-s">청구 기한 3년 기준</div></div>
  </div>
  ${bodyHtml}
</body>
</html>`;
}

function buildFullReportPrintHtml() {
    const rep = _hcCurrentReport;
    if (!rep || !rep.merged_data) return '';

    const data = computeReportData(rep);
    const { gen, activeScope, computedItems, totalExpense, totalClaimable, benefitItems, expiringItems } = data;

    const expectedItems = computedItems.filter(x => !x.isManualPaid && x.netItemClaimable > 0);

    const instMap = new Map();
    computedItems.filter(i => i.institutionType !== '약국' && !i.isManualPaid && i.netItemClaimable > 0).forEach(i => {
        const key = cleanInstShortName(i.institutionName);
        const prev = instMap.get(key) || { name: key, count: 0, claimable: 0, hasFixed: false };
        prev.count += 1;
        prev.claimable += Number(i.netItemClaimable || 0);
        if (Array.isArray(i.benefitCandidates) && i.benefitCandidates.length > 0) prev.hasFixed = true;
        instMap.set(key, prev);
    });
    const targetInsts = [...instMap.values()].sort((a, b) => b.claimable - a.claimable);

    const scopeLabel = activeScope === 'family' ? '가족(추정)' : '본인';
    const reportTitle = `${rep.customer_name}님 숨은보험금 리포트 · ${scopeLabel} (${gen}세대)`;

    const silsonRowsHtml = expectedItems.length
        ? expectedItems.map(it => {
            const expTag = it.remainingDays <= 120 ? `<span class="tag-expiring">D-${it.remainingDays}</span>` : `${it.remainingDays}일`;
            const dxText = [it.diseaseCode, it.diseaseName, it.visitSummary].filter(Boolean).join(' · ');
            return `
                <tr>
                    <td style="white-space:nowrap;">${escapeHtml(it.date)}</td>
                    <td>
                        <b>${escapeHtml(it.institutionName)}</b>
                        ${!it.isSelf && it.patientName ? `<span class="fam-tag">${escapeHtml(it.patientName)}</span>` : ''}
                        <div class="sub-txt">${escapeHtml(dxText)}</div>
                    </td>
                    <td style="white-space:nowrap;">${formatWon(it.amount)}</td>
                    <td style="white-space:nowrap; font-weight:800; color:#059669;">+${formatWon(it.netItemClaimable)}</td>
                    <td style="white-space:nowrap;">${expTag}</td>
                </tr>
            `;
        }).join('')
        : `<tr><td colspan="5" style="text-align:center; color:#64748b; padding:14px;">미청구 실손 추정 대상 건이 없습니다.</td></tr>`;

    const fixedSectionHtml = benefitItems.length
        ? `
            <div class="sec-box">
                <div class="sec-title">정액특약 후보 (${benefitItems.length}건)</div>
                <table>
                    <thead>
                        <tr>
                            <th>진료일</th>
                            <th>의료기관</th>
                            <th>진단·진료상세</th>
                            <th>특약 후보</th>
                            <th>진료비</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${benefitItems.map(it => {
                            const tags = (it.benefitCandidates || []).map(c => `<span class="tag-benefit">${escapeHtml(typeof c === 'string' ? c : (c?.type || ''))}</span>`).join(' ');
                            const dxLabel = [it.diseaseCode, it.diseaseName, it.visitSummary].filter(Boolean).join(' · ') || '-';
                            return `
                                <tr>
                                    <td style="white-space:nowrap;">${escapeHtml(it.date)}</td>
                                    <td><b>${escapeHtml(it.institutionName)}</b>${!it.isSelf && it.patientName ? `<span class="fam-tag">${escapeHtml(it.patientName)}</span>` : ''}</td>
                                    <td>${escapeHtml(dxLabel)}</td>
                                    <td>${tags}</td>
                                    <td style="white-space:nowrap; font-weight:700;">${formatWon(it.amount)}</td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            </div>
        `
        : '';

    const docsSectionHtml = `
        <div class="sec-box">
            <div class="sec-title">서류 발급 대상 병원 (${targetInsts.length}곳)</div>
            <table>
                <thead>
                    <tr>
                        <th>병원·의원</th>
                        <th>대상건수</th>
                        <th>실손추정</th>
                        <th>준비 서류</th>
                    </tr>
                </thead>
                <tbody>
                    ${targetInsts.length
                        ? targetInsts.map(inst => `
                            <tr>
                                <td><b>${escapeHtml(inst.name)}</b></td>
                                <td style="white-space:nowrap;">${inst.count}건</td>
                                <td style="white-space:nowrap; font-weight:800; color:#059669;">+${formatWon(inst.claimable)}</td>
                                <td>진료비 영수증 · 진료비 세부내역서${inst.hasFixed ? ' · 진단서(정액특약 확인)' : ''}</td>
                            </tr>
                        `).join('')
                        : `<tr><td colspan="4" style="text-align:center; color:#64748b; padding:14px;">발급이 필요한 병·의원 내역이 없습니다.</td></tr>`
                    }
                </tbody>
            </table>
        </div>
    `;

    return `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<title>${escapeHtml(reportTitle)}</title>
<style>
* { box-sizing: border-box; margin: 0; padding: 0; font-family: "Malgun Gothic", "Apple SD Gothic Neo", sans-serif; }
  body { background: #fff; color: #0f172a; padding: 20px; line-height: 1.45; }
  .top-bar { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #113f67; padding-bottom: 10px; margin-bottom: 14px; }
  .doc-title { font-size: 18px; font-weight: 800; color: #113f67; }
  .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 14px; }
  .kpi-box { border: 1px solid #cbd5e1; border-radius: 8px; padding: 9px 11px; background: #f8fafc; }
  .kpi-l { font-size: 11px; color: #64748b; font-weight: 700; }
  .kpi-v { font-size: 15px; font-weight: 800; color: #113f67; margin-top: 2px; }
  .kpi-s { font-size: 10.5px; color: #64748b; margin-top: 2px; }
  .sec-box { border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; margin-bottom: 12px; page-break-inside: avoid; }
  .sec-title { font-size: 13.5px; font-weight: 800; color: #113f67; margin-bottom: 8px; }
  table { width: 100%; border-collapse: collapse; font-size: 11.5px; }
  th, td { border-bottom: 1px solid #e2e8f0; padding: 6px 5px; text-align: left; vertical-align: middle; }
  th { background: #f1f5f9; color: #113f67; font-weight: 800; }
  tr { page-break-inside: avoid; }
  .sub-txt { font-size: 10.5px; color: #64748b; margin-top: 1px; }
  .fam-tag { display: inline-block; padding: 1px 6px; border-radius: 4px; background: #113f67; color: #fff; font-size: 10px; font-weight: 700; margin-left: 4px; }
  .tag-benefit { display: inline-block; padding: 1px 6px; border-radius: 4px; background: #ecfdf5; color: #047857; font-size: 10.5px; font-weight: 700; }
  .tag-expiring { display: inline-block; padding: 1px 6px; border-radius: 4px; background: #fef2f2; color: #b91c1c; font-size: 10.5px; font-weight: 800; }
  @page { size: A4; margin: 12mm; }
</style>
</head>
<body>
  <div class="top-bar">
    <div class="doc-title">${escapeHtml(reportTitle)}</div>
    <div style="font-size:11.5px; color:#64748b;">미청구 예상 ${expectedItems.length}건</div>
  </div>
  <div class="kpi-grid">
    <div class="kpi-box"><div class="kpi-l">미청구 실손 추정액</div><div class="kpi-v" style="color:#059669;">${formatWon(totalClaimable)}</div><div class="kpi-s">예상 ${expectedItems.length}건</div></div>
    <div class="kpi-box"><div class="kpi-l">3년 총 의료비 지출</div><div class="kpi-v">${formatWon(totalExpense)}</div><div class="kpi-s">전체 ${computedItems.length}건</div></div>
    <div class="kpi-box"><div class="kpi-l">정액 특약 의심 건</div><div class="kpi-v">${benefitItems.length}건</div><div class="kpi-s">수술·입원·골절·화상·응급</div></div>
    <div class="kpi-box"><div class="kpi-l">소멸시효 임박(120일내)</div><div class="kpi-v" style="color:#dc2626;">${expiringItems.length}건</div><div class="kpi-s">청구 기한 3년 기준</div></div>
  </div>
  <div class="sec-box">
    <div class="sec-title">미청구 실손 체크리스트 전체 (${expectedItems.length}건)</div>
    <table>
      <thead>
        <tr>
          <th>진료일</th>
          <th>의료기관 · 진료상세</th>
          <th>지출액</th>
          <th>실손추정</th>
          <th>남은기한</th>
        </tr>
      </thead>
      <tbody>${silsonRowsHtml}</tbody>
    </table>
  </div>
  ${fixedSectionHtml}
  ${docsSectionHtml}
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
