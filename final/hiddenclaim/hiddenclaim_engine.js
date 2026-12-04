const HC_API_URL = '/api/hidden_claim';

let _hcPlanner = { id: '', name: '담당 설계사', company: '', phone: '' };
let _hcQueue = [];
let _hcSelectedId = null;
let _hcCurrentReport = null;
let _hcCurrentTab = 'briefing';

function showHcToast(msg) {
    const el = document.getElementById('toastBar');
    if (!el) return;
    el.innerText = msg;
    el.style.display = 'block';
    clearTimeout(window._hcToastTimer);
    window._hcToastTimer = setTimeout(() => { el.style.display = 'none'; }, 2800);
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
    document.getElementById('hcCustName').value = '';
    document.getElementById('hcCustPhone').value = '';
    document.getElementById('hcSilsonGen').value = '3';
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
    const silsonGeneration = Number(document.getElementById('hcSilsonGen').value || 3);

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
            showHcToast(copied ? '링크 복사 완료' : '링크 생성 완료 (입력창에서 복사)');
        } else if (res.sendResult?.success) {
            const ch = res.sendResult.channel === 'ALIMTALK' ? '카카오 알림톡' : '문자(LMS)';
            banner.style.background = '#ecfdf5';
            banner.style.color = '#047857';
            banner.innerText = `✓ ${customerName}님 휴대폰으로 ${ch} 발송이 완료되었습니다.`;
            showHcToast(`${ch} 발송 완료`);
        } else {
            banner.style.background = '#fffbeb';
            banner.style.color = '#b45309';
            banner.innerText = `링크 생성 완료 · 자동 발송 확인 필요 (${res.sendResult?.error || ''})`;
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

function renderFullReport() {
    const rep = _hcCurrentReport;
    if (!rep || !rep.merged_data) return;

    const gen = Number(rep.silson_generation || 3);
    document.querySelectorAll('.gen-pill').forEach(p => p.classList.toggle('active', Number(p.dataset.gen) === gen));

    const merged = rep.merged_data;
    const rawItems = Array.isArray(merged.medicalExpenses)
        ? merged.medicalExpenses
        : (Array.isArray(merged.mergedItems) ? merged.mergedItems : []);
    const active3YrItems = rawItems.filter(i => Number(i.remainingDays ?? 999) >= 0);

    const selfItems = active3YrItems.filter(i => i.isSelf !== false);
    const familyItems = active3YrItems.filter(i => i.isSelf === false);
    const items = selfItems.length > 0 ? selfItems : active3YrItems;

    const manualChecks = rep.manual_checks || {};

    let totalExpense = 0;
    let rawClaimable = 0;
    let manualCheckedClaimable = 0;
    let matchedPayoutTotal = 0;

    const computedItems = items.map(item => {
        const calc = calcItemSilson(item, gen);
        totalExpense += Number(item.amount || 0);
        rawClaimable += calc.claimable;

        const kcisPaid = Number(item.kcisPayoutAmount ?? item.claimedPayout ?? 0);
        const isManualPaid = Boolean(manualChecks[item.id]);
        const netItemClaimable = isManualPaid ? 0 : Math.max(0, calc.claimable - kcisPaid);
        if (isManualPaid) manualCheckedClaimable += calc.claimable;
        matchedPayoutTotal += kcisPaid;

        return {
            ...item,
            deductible: calc.deductible,
            calcClaimable: calc.claimable,
            netItemClaimable,
            isManualPaid
        };
    });

    const ntsTotal = Number(merged.totalClaimedPayoutFromNTS || 0);
    const kcisTotal = Number(merged.kcisTotalPayout ?? merged.totalKcisPayout ?? 0);
    const kcisRecent3Yr = Number(merged.kcisRecent3YrPayout ?? kcisTotal);

    const totalClaimable = rep.kcis_matched
        ? computedItems.reduce((s, x) => s + x.netItemClaimable, 0)
        : Math.max(0, rawClaimable - manualCheckedClaimable - Math.max(0, ntsTotal - matchedPayoutTotal));

    const benefitItems = computedItems.filter(x => Array.isArray(x.benefitCandidates) && x.benefitCandidates.length > 0);
    const expiringItems = computedItems.filter(x => x.remainingDays > 0 && x.remainingDays <= 120);

    const familyNote = familyItems.length > 0 ? ` · 가족 ${familyItems.length}건 별도` : '';
    document.getElementById('repCustomerTitle').innerText = `${rep.customer_name}님 숨은보험금 발굴 리포트 (${gen}세대 기준)`;
    document.getElementById('repSourceBadges').innerHTML = `
        <span class="tag-benefit">건보공단 ${merged.nhisMatched ? '연동' : '미연동'}</span>
        <span class="tag-benefit">국세청 ${merged.ntsMatched ? '연동' : '미연동'}</span>
        <span class="tag-benefit">${rep.kcis_matched ? '신정원 대조완료' : '신정원 미대조'}</span>
    `;

    document.getElementById('kpiClaimable').innerText = formatWon(totalClaimable);
    document.getElementById('kpiClaimableSub').innerText = rep.kcis_matched
        ? `3년내 신정원 ${formatWon(kcisRecent3Yr)} (전체 ${formatWon(kcisTotal)})`
        : `국세청 기지급 신고 ${formatWon(ntsTotal)} 반영`;
    document.getElementById('kpiTotalExpense').innerText = formatWon(totalExpense);
    document.getElementById('kpiExpenseSub').innerText = `소멸시효(3년) 내 ${computedItems.length}건${familyNote}`;
    document.getElementById('kpiBenefitCount').innerText = `${benefitItems.length}건`;
    document.getElementById('kpiExpiringCount').innerText = `${expiringItems.length}건`;

    renderBriefingTab(rep, computedItems, benefitItems, expiringItems, totalClaimable);
    renderSilsonTab(computedItems);
    renderFixedTab(benefitItems);
    renderDocsTab(computedItems);
    switchReportTab(_hcCurrentTab);
}

function renderBriefingTab(rep, items, benefitItems, expiringItems, totalClaimable) {
    const ai = rep.ai_result || {};
    const pane = document.getElementById('tabPane-briefing');

    const urgentHtml = expiringItems.length > 0
        ? `<div class="alert-urgent">
            <b><i class="fa-solid fa-triangle-exclamation"></i> 소멸시효(3년) 120일 이내 임박 건 ${expiringItems.length}건 발견</b><br>
            ${expiringItems.slice(0, 4).map(x => `• ${escapeHtml(x.date)} ${escapeHtml(x.institutionName)} (${formatWon(x.amount)}) — <b>만료 D-${x.remainingDays}</b>`).join('<br>')}
           </div>`
        : '';

    const actionsList = Array.isArray(ai.priorityActions) && ai.priorityActions.length
        ? ai.priorityActions
        : (Array.isArray(ai.benefitHighlights) && ai.benefitHighlights.length
            ? ai.benefitHighlights
            : null);

    const actions = actionsList
        ? actionsList.map(a => `<li>${escapeHtml(a)}</li>`).join('')
        : `<li>미청구 추정 실손액 <b>${formatWon(totalClaimable)}</b> 및 정액특약 후보 <b>${benefitItems.length}건</b> 우선 안내</li>
           <li>소멸시효(3년)가 임박한 진료일 건부터 병원 영수증·진료비세부내역서 확보</li>
           <li>정액특약(수술·입원·골절·응급실) 해당 여부 고객 확인 후 보장분석·리모델링 연결</li>`;

    const urgentNote = ai.urgentSummary ? `<div style="font-size:12.5px; color:var(--text-sub); margin-bottom:8px;">${escapeHtml(ai.urgentSummary)}</div>` : '';

    const remodelText = Array.isArray(ai.remodelingTouchpoints) && ai.remodelingTouchpoints.length
        ? ai.remodelingTouchpoints.map(r => `<li>${escapeHtml(r)}</li>`).join('')
        : (ai.salesCoaching
            ? `<li>${escapeHtml(ai.salesCoaching)}</li>`
            : `<li>청구 대행 완료 후 고객의 최근 3년 치료 패턴(입원/통원/수술 이력)에 맞춘 보장 공백 점검 제안</li>`);

    const kakaoDraft = ai.customerKakaoDraft || ai.customerMessage || buildDefaultCustomerBriefing(rep.customer_name, totalClaimable, benefitItems.length, expiringItems.length);

    pane.innerHTML = `
        ${urgentHtml}
        <div class="info-card">
            <div class="info-card-title"><i class="fa-solid fa-wand-magic-sparkles"></i> AI 핵심 브리핑</div>
            <div style="font-size:13.5px; font-weight:700; color:var(--text-main); margin-bottom:8px;">
                ${escapeHtml(ai.headline || `${rep.customer_name}님 최근 3년 기준 미청구 실손 추정 ${formatWon(totalClaimable)}, 정액특약 후보 ${benefitItems.length}건이 확인되었습니다.`)}
            </div>
            ${urgentNote}
            <ul style="padding-left:18px; font-size:12.5px; color:var(--text-sub); display:flex; flex-direction:column; gap:5px;">
                ${actions}
            </ul>
        </div>
        <div class="info-card">
            <div class="info-card-title"><i class="fa-solid fa-handshake-angle"></i> 보장분석 · 리모델링 터치 포인트</div>
            <ul style="padding-left:18px; font-size:12.5px; color:var(--text-sub); display:flex; flex-direction:column; gap:5px;">
                ${remodelText}
            </ul>
        </div>
        <div class="info-card">
            <div class="info-card-title"><i class="fa-regular fa-comment-dots"></i> 고객 안내용 카톡 브리핑 초안</div>
            <div id="kakaoBriefingText" class="kakao-box">${escapeHtml(kakaoDraft)}</div>
        </div>
    `;
}

function buildDefaultCustomerBriefing(name, claimable, benefitCnt, expCnt) {
    return [
        `안녕하세요 ${name}님,`,
        `최근 3년 이내 미청구 가능 의심 내역을 점검해 보았습니다.`,
        ``,
        `• 실손의료비 미청구 추정액: 약 ${formatWon(claimable)} (세대·비급여·기지급 여부에 따라 변동 가능)`,
        `• 정액특약(수술·입원·골절·응급실 등) 확인 후보: ${benefitCnt}건`,
        expCnt > 0 ? `• 청구 기한(3년) 임박 건: ${expCnt}건` : ``,
        ``,
        `필요한 서류와 청구 절차를 편하게 안내해 드릴게요. 편하신 시간 말씀해 주세요!`
    ].filter(Boolean).join('\n');
}

function renderSilsonTab(items) {
    const pane = document.getElementById('tabPane-silson');
    if (!items.length) {
        pane.innerHTML = `<div class="info-card" style="text-align:center; color:var(--text-muted);">표시할 3년 이내 의료비 내역이 없습니다.</div>`;
        return;
    }

    const rows = items.map(it => {
        const expTag = it.remainingDays <= 120 ? `<span class="tag-expiring">D-${it.remainingDays}</span>` : `${it.remainingDays}일`;
        const dxLabel = [it.diseaseCode, it.diseaseName].filter(Boolean).join(' ') || '-';
        return `
            <tr>
                <td>${escapeHtml(it.date)}</td>
                <td><b>${escapeHtml(it.institutionName)}</b><br><span style="font-size:11px; color:var(--text-muted);">${escapeHtml(it.institutionType)} · ${escapeHtml(it.treatmentType)}</span></td>
                <td>${escapeHtml(dxLabel)}</td>
                <td style="font-weight:700;">${formatWon(it.amount)}</td>
                <td>${formatWon(it.deductible)}</td>
                <td style="font-weight:800; color:var(--emerald);">${formatWon(it.netItemClaimable)}</td>
                <td>${expTag}</td>
                <td class="no-print" style="text-align:center;">
                    <input type="checkbox" ${it.isManualPaid ? 'checked' : ''} onchange="toggleManualCheck('${it.id}', this.checked)" title="이미 청구·수령한 건 체크">
                </td>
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
                        <th>상병</th>
                        <th>지출액</th>
                        <th>공제추정</th>
                        <th>미청구추정</th>
                        <th>남은기한</th>
                        <th class="no-print">기수령</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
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
        const dxLabel = [it.diseaseCode, it.diseaseName, it.procText].filter(Boolean).join(' / ') || '-';
        return `
            <tr>
                <td>${escapeHtml(it.date)}</td>
                <td><b>${escapeHtml(it.institutionName)}</b></td>
                <td>${escapeHtml(dxLabel)}</td>
                <td>${tags}</td>
                <td style="font-weight:700;">${formatWon(it.amount)}</td>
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
                        <th>진단·처치 내역</th>
                        <th>정액특약 후보</th>
                        <th>진료비</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
        </div>
    `;
}

function renderDocsTab(items) {
    const pane = document.getElementById('tabPane-docs');
    const uniqueInsts = [...new Set(items.filter(i => i.institutionType !== '약국').map(i => i.institutionName))];

    pane.innerHTML = `
        <div class="info-card">
            <div class="info-card-title"><i class="fa-solid fa-file-lines"></i> 기본 필요 서류 체크리스트</div>
            <ul style="padding-left:18px; font-size:12.5px; color:var(--text-sub); display:flex; flex-direction:column; gap:6px;">
                <li><b>실손의료비 청구:</b> 진료비 영수증(계산서), 진료비 세부내역서(비급여 항목 확인용), 약제비 영수증/약봉투</li>
                <li><b>수술·입원·골절·화상 정액특약 청구:</b> 진단서(또는 수술확인서·입퇴원확인서·초진차트), 사고/입원 경위 확인 자료</li>
                <li><b>청구 기한 안내:</b> 보험금 청구권 소멸시효는 <b>3년</b>이며, 3년 경과 건은 청구 대상에서 제외됩니다.</li>
            </ul>
        </div>
        <div class="info-card">
            <div class="info-card-title"><i class="fa-solid fa-hospital"></i> 서류 확인 대상 의료기관 (${uniqueInsts.length}곳)</div>
            <div style="font-size:12.5px; color:var(--text-sub);">
                ${uniqueInsts.length ? uniqueInsts.map(n => `<span class="tag-benefit">${escapeHtml(n)}</span>`).join(' ') : '확인 대상 의료기관 없음'}
            </div>
        </div>
    `;
}

function copyCustomerBriefing() {
    const text = document.getElementById('kakaoBriefingText')?.innerText || '';
    if (!text) return;
    navigator.clipboard.writeText(text).then(() => {
        showHcToast('고객 카톡 브리핑이 복사되었습니다.');
    });
}

window.addEventListener('DOMContentLoaded', () => {
    loadHcRequestList(false);
});
