/**
 * Imweb & Supabase Integration Config - [정리 완료 버전]
 * 
 * 기능: 데이터베이스 연결 설정 및 글로벌 변수 선언
 * 설명: 기존에 섞여 있던 로그인 로직을 걷어내고 순수한 '설정'만 남겼습니다.
 */

window.SUPABASE_CONFIG = window.SUPABASE_CONFIG || {
    //  이곳에 본인의 Supabase Project URL과 Anon Key를 입력하세요.
    url: "https://tjohrovsvgnkrlqhjkwt.supabase.co",
    anonKey: "sb_publishable_m2fpA60L66F8uGnynEbmvg_BBepUlmR"
};

// 전역 상태 변수 선언
window.sb = null;
window.currentUser = null;
window.currentProfile = null;

// 공통 이벤트 버스 (전역 위젯 감지용)
window.authEvents = {
    listeners: {},
    on(event, callback) {
        if (!this.listeners[event]) this.listeners[event] = [];
        this.listeners[event].push(callback);
    },
    emit(event, data) {
        if (this.listeners[event]) {
            this.listeners[event].forEach(cb => cb(data));
        }
    }
};

/**
 * Supabase SDK를 로드하고 기본 클라이언트(sb)를 생성합니다.
 * (로그인 세션 확인 등은 auth.js에서 담당합니다.)
 */
async function initSupabaseConfigOnly() {
    if (window.sb) return window.sb;

    // 1. Supabase JS SDK 로드
    if (!window.supabase) {
        await new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
            script.async = true;
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
        });
    }

    // 2. 클라이언트 초기화 (localStorage 5MB 용량 초과 시 캐시 자동 정리 후 세션 저장 보장)
    const { url, anonKey } = window.SUPABASE_CONFIG;
    const EVICTABLE_CACHE_KEYS = [
        'weracle_a4_cover_library_v2',
        'weracle_simple_cover_vault',
        'weracle_card_vault_v2',
        'weracle_digital_cards',
        'weracle_crm_customers_cache',
        'weracle_crm_insurance_cache',
        'weracle_crm_cached_data',
        'demo_crm_data',
        'weracle_target_cms_v1',
        'weracle_claim_records',
        'weracle_user_logo',
        'weracle_user_avatar',
        'cached_profile'
    ];
    const safeAuthStorage = {
        getItem(key) {
            try {
                const v = localStorage.getItem(key);
                if (v !== null) return v;
            } catch (_) {}
            try { return sessionStorage.getItem(key); } catch (_) { return null; }
        },
        setItem(key, value) {
            try {
                localStorage.setItem(key, value);
                return;
            } catch (e) {
                // QuotaExceededError 발생 시 재로딩 가능한 대용량 캐시 자동 정리 후 재시도
                try {
                    for (let i = 0; i < EVICTABLE_CACHE_KEYS.length; i++) {
                        localStorage.removeItem(EVICTABLE_CACHE_KEYS[i]);
                        try {
                            localStorage.setItem(key, value);
                            console.warn('[Auth] localStorage 용량 부족으로 캐시 정리 후 세션 저장 완료:', EVICTABLE_CACHE_KEYS[i]);
                            return;
                        } catch (_) {}
                    }
                    // 그래도 부족하면 auth 토큰 외 가장 큰 키 2개 제거 후 재시도
                    const keys = [];
                    for (let i = 0; i < localStorage.length; i++) {
                        const k = localStorage.key(i);
                        if (k && !k.startsWith('sb-') && k !== key) {
                            keys.push({ k, len: (localStorage.getItem(k) || '').length });
                        }
                    }
                    keys.sort((a, b) => b.len - a.len);
                    for (let i = 0; i < Math.min(3, keys.length); i++) {
                        localStorage.removeItem(keys[i].k);
                        try {
                            localStorage.setItem(key, value);
                            console.warn('[Auth] 대용량 항목 정리 후 세션 저장 완료:', keys[i].k);
                            return;
                        } catch (_) {}
                    }
                } catch (_) {}
                // 최후 안전망: sessionStorage에라도 저장하여 로그인 유지
                try { sessionStorage.setItem(key, value); } catch (_) {}
            }
        },
        removeItem(key) {
            try { localStorage.removeItem(key); } catch (_) {}
            try { sessionStorage.removeItem(key); } catch (_) {}
        }
    };

    try {
        window.sb = window.supabase.createClient(url, anonKey, {
            auth: { storage: safeAuthStorage }
        });
        console.log(" Supabase Client Initialized (Config Only · Quota-Safe)!");
    } catch (apiError) {
        console.error(" Supabase Initialization Failed:", apiError);
        window.sb = null;
        setTimeout(() => {
            alert(` 수파베이스 연동 오류!\n\n오류: ${apiError.message}`);
        }, 800);
    }
    return window.sb;
}

// 스크립트 로드 시 즉시 초기화 실행
initSupabaseConfigOnly().catch(err => console.error("Config init failed:", err));
