// =============================================================
// Persistent dashboard top bar + bottom tab bar.
// Drop this on any page with:
//     <script src="topbar.js" defer></script>
// It self-injects HTML + CSS, reads progress from localStorage,
// and renders the water +1 button in the top bar plus the
// Main/Health/Fitness bottom tabs. Skips chrome on finance.html
// and inside iframes (so the water tracker can embed cleanly).
// =============================================================
(function () {
  'use strict';

  // -------- Supabase config (replace with your own project URL + publishable key) --------
  const TOPBAR_SUPABASE_URL = 'https://ttxjsoahmtennnufgeqx.supabase.co';
  const TOPBAR_SUPABASE_KEY = 'sb_publishable_5lYXJme36ggS2dWTJbMSCA_Ir9Uogab';

  // -------- CSS --------
  const css = `
.topbar {
  position: sticky; top: 0; z-index: 40;
  display: flex; justify-content: flex-end; align-items: center;
  gap: 8px;
  padding: max(10px, env(safe-area-inset-top)) 14px 8px;
  background: #FFFFFF;
  border-bottom: 1px solid #E8E6DF;
  font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif;
}
.topbar-water-wrap { display: flex; align-items: stretch; }
.topbar-water-pill {
  display: inline-flex; align-items: center; gap: 8px;
  padding: 9px 14px;
  background: rgba(79,195,217,0.08);
  border: 1px solid rgba(79,195,217,0.25);
  border-right: none;
  border-radius: 12px 0 0 12px;
  text-decoration: none; color: #15140F;
  -webkit-tap-highlight-color: transparent;
}
.topbar-water-pill .topbar-pill-dot {
  width: 8px; height: 8px; border-radius: 50%;
  background: #4FC3D9; flex-shrink: 0;
}
.topbar-water-pill.warn .topbar-pill-dot { background: #C9A227; }
.topbar-water-pill.miss .topbar-pill-dot {
  background: #D4633E;
  animation: topbar-miss-pulse 1.6s ease-in-out infinite;
}
@keyframes topbar-miss-pulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(212, 99, 62, 0.4); }
  50%      { box-shadow: 0 0 0 5px rgba(212, 99, 62, 0); }
}
.topbar-pill-count {
  font-family: ui-monospace, "SF Mono", Menlo, Consolas, monospace;
  font-size: 13px; font-weight: 700; color: #15140F;
  font-variant-numeric: tabular-nums; white-space: nowrap;
}
.topbar-water-add {
  width: 44px;
  border: 1px solid rgba(79,195,217,0.25);
  background: linear-gradient(180deg, rgba(79,195,217,0.15), rgba(46,139,95,0.15));
  color: #15140F; font-family: inherit;
  font-size: 20px; font-weight: 700; line-height: 1;
  cursor: pointer; border-radius: 0 12px 12px 0;
  -webkit-tap-highlight-color: transparent;
  transition: background 0.15s, transform 0.10s;
}
.topbar-water-add:active { transform: scale(0.94); }
.topbar-water-add.flash {
  background: linear-gradient(180deg, rgba(79,195,217,0.35), rgba(46,139,95,0.35));
}
.topbar-finance-btn {
  display: inline-flex; align-items: center; justify-content: center;
  width: 44px; height: 42px;
  border: 1px solid #E8E6DF;
  background: #F4F3EF;
  border-radius: 12px; text-decoration: none;
  -webkit-tap-highlight-color: transparent;
  transition: background 0.15s;
}
.topbar-finance-btn:hover { background: #EBE9E3; }
.topbar-finance-icon {
  font-size: 20px; line-height: 1;
  opacity: 0.75;
}
.bottombar {
  position: fixed; bottom: 0; left: 0; right: 0; z-index: 40;
  display: flex; justify-content: space-around; align-items: stretch;
  padding: 6px 0 calc(6px + env(safe-area-inset-bottom));
  background: #FFFFFF;
  border-top: 1px solid #E8E6DF;
  font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif;
}
.bottombar-tab {
  flex: 1;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 3px; padding: 6px 0 4px; text-decoration: none;
  color: #A6A399;
  font-size: 10px; font-weight: 600; letter-spacing: 0.04em;
  -webkit-tap-highlight-color: transparent; transition: color 0.15s;
}
.bottombar-tab-icon {
  font-size: 24px; line-height: 1;
  opacity: 0.4;
  transition: opacity 0.15s, transform 0.10s;
}
.bottombar-tab.active { color: #15140F; }
.bottombar-tab.active .bottombar-tab-icon { opacity: 1; }
.bottombar-tab:active .bottombar-tab-icon { transform: scale(0.92); }
body.has-bottombar {
  padding-bottom: calc(72px + env(safe-area-inset-bottom)) !important;
}
@media (max-width: 480px) {
  .topbar { padding-left: 10px; padding-right: 10px; gap: 6px; }
  .topbar-water-pill { padding: 8px 11px; gap: 6px; }
  .topbar-pill-count { font-size: 12px; }
  .topbar-water-add { width: 40px; font-size: 18px; }
  .topbar-finance-btn { width: 40px; height: 38px; }
  .topbar-finance-icon { font-size: 18px; }
  .bottombar-tab-icon { font-size: 22px; }
  .bottombar-tab { font-size: 10px; }
}
html, body { -webkit-text-size-adjust: 100%; }
@media (max-width: 768px) {
  html { touch-action: pan-y; }
  ::-webkit-scrollbar { width: 0; height: 0; display: none; }
  html, body { scrollbar-width: none; -ms-overflow-style: none; }
}
.modal-bg, .modal, .po-modal-bg, .po-modal, .wt-overlay, .wt-viewer {
  overscroll-behavior: contain;
}
body.topbar-modal-open { overflow: hidden; touch-action: none; }
@media (max-width: 480px) {
  .modal-bg, .po-modal-bg {
    padding: 0 !important;
    align-items: stretch !important;
    justify-content: stretch !important;
  }
  .modal, .po-modal {
    width: 100% !important; max-width: 100% !important;
    max-height: 100vh !important; height: 100vh !important;
    border-radius: 0 !important;
    padding-top: max(20px, env(safe-area-inset-top)) !important;
    padding-bottom: max(28px, env(safe-area-inset-bottom)) !important;
    overflow-y: auto !important; overscroll-behavior: contain;
  }
}
`;

  const topbarHtml = `
<header class="topbar" id="topbar" role="navigation" aria-label="Quick actions" style="display:none"></header>`;

  const bottombarHtml = `
<nav class="bottombar" id="bottombar" role="navigation" aria-label="Main tabs">
  <a href="index.html" class="bottombar-tab" data-page="main">
    <span class="bottombar-tab-icon">🏠</span><span>Main</span>
  </a>
  <a href="character.html" class="bottombar-tab" data-page="character">
    <span class="bottombar-tab-icon">💪</span><span>Body</span>
  </a>
  <a href="character.html#skills" class="bottombar-tab" data-page="skills">
    <span class="bottombar-tab-icon">⚔️</span><span>Skills</span>
  </a>
  <a href="finance.html" class="bottombar-tab" data-page="finance">
    <span class="bottombar-tab-icon">💰</span><span>Finance</span>
  </a>
  <a href="jarvis.html" class="bottombar-tab" data-page="jarvis">
    <span class="bottombar-tab-icon">🤖</span><span>Jarvis</span>
  </a>
</nav>`;

  function isFinancePage() {
    const p = (window.location.pathname || '').toLowerCase();
    return p.endsWith('/finance.html') || p.endsWith('finance.html');
  }
  function isFinanceNavPage() { return false; }
  function isEmbedded() {
    try { return window.self !== window.top; } catch (e) { return true; }
  }
  function shouldShowChrome() { return !isFinancePage() && !isEmbedded(); }
  function currentPageKey() {
    const p = (window.location.pathname || '').toLowerCase();
    const h = (window.location.hash || '').toLowerCase();
    if (p.endsWith('character.html')) return h === '#skills' ? 'skills' : 'character';
    if (p.endsWith('finance.html')) return 'finance';
    if (p.endsWith('settings.html')) return 'settings';
    if (p.endsWith('jarvis.html')) return 'jarvis';
    if (p.endsWith('projects.html')) return 'projects';
    return 'main';
  }

  function refreshActiveTab() {
    const active = currentPageKey();
    document.querySelectorAll('.bottombar-tab').forEach((t) => {
      t.classList.toggle('active', t.getAttribute('data-page') === active);
    });
  }

  function injectStyleAndHTML() {
    if (document.getElementById('topbar') || document.getElementById('bottombar')) return;
    if (!shouldShowChrome()) return;
    const style = document.createElement('style');
    style.id = 'topbar-style';
    style.textContent = css;
    document.head.appendChild(style);
    const topWrap = document.createElement('div');
    topWrap.innerHTML = topbarHtml.trim();
    document.body.insertBefore(topWrap.firstChild, document.body.firstChild);
    const tbEl = document.getElementById('topbar');
    if (tbEl) {
      const left = document.createElement('div');
      left.className = 'topbar-left';
      left.style.cssText = 'display:flex;align-items:center;gap:4px;margin-right:auto';

      const gear = document.createElement('a');
      gear.href = 'settings.html'; gear.textContent = '⚙️';
      gear.setAttribute('aria-label', 'Settings');
      gear.style.cssText = 'text-decoration:none;font-size:18px;padding:8px 6px;-webkit-tap-highlight-color:transparent';

      const projects = document.createElement('a');
      projects.href = 'projects.html'; projects.textContent = '🗂️';
      projects.setAttribute('aria-label', 'Projects');
      projects.title = 'Projects';
      projects.style.cssText = 'text-decoration:none;font-size:18px;padding:8px 7px;border-radius:10px;-webkit-tap-highlight-color:transparent';
      if ((window.location.pathname || '').toLowerCase().endsWith('projects.html')) {
        projects.style.background = '#F4F3EF';
      }

      left.appendChild(gear);
      left.appendChild(projects);
      tbEl.appendChild(left);
    }
    const bottomWrap = document.createElement('div');
    bottomWrap.innerHTML = bottombarHtml.trim();
    document.body.appendChild(bottomWrap.firstChild);
    const active = currentPageKey();
    document.querySelectorAll('.bottombar-tab').forEach((t) => {
      t.classList.toggle('active', t.getAttribute('data-page') === active);
    });
    document.body.classList.add('has-bottombar');
    window.addEventListener('hashchange', refreshActiveTab);
  }

  function calendarDateKey() {
    const d = new Date();
    return d.getFullYear() + '-' +
      String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0');
  }
  function getWaterProgress() {
    let state = null;
    try { state = JSON.parse(localStorage.getItem('po_water_v1')); } catch (e) {}
    if (!state) return { done: 0, total: 0 };
    const todayKey = calendarDateKey();
    const done = (state.logs || {})[todayKey] || 0;
    const p = state.profile || { weightKg: 75 };
    const wKg = state.weightUnit === 'lb' ? (p.weightKg || 0) / 2.20462 : (p.weightKg || 0);
    const base = wKg * 35;
    const exercise = (p.activityHrsPerWeek || 0) / 7 * 500;
    const caffeine = Math.max(0, (state.caffeineMgPerDay || 0) - 200) * 1.5;
    const subs = (state.substances || []).reduce((s, x) => {
      const dose = (x && x.dose != null ? x.dose : (x && x.defaultDose)) || 0;
      return s + Math.max(0, dose * ((x && x.mlPerUnit) || 0));
    }, 0);
    let adjust = 0;
    if (p.sex === 'm') adjust += 200;
    if ((p.age || 0) >= 50) adjust += 100;
    const totalMl = base + exercise + caffeine + subs + adjust;
    let unitVol;
    if (state.unit === 'glass') unitVol = state.glassMl || 250;
    else if (state.unit === 'oz') unitVol = 30;
    else if (state.unit === 'ml') unitVol = 1;
    else unitVol = state.bottleMl || 500;
    const total = Math.max(1, Math.ceil(totalMl / unitVol));
    return { done, total };
  }
  function classifyStatus(done, total) {
    if (total === 0) return 'idle';
    if (done >= total) return 'good';
    if (done >= total * 0.5) return 'warn';
    const h = new Date().getHours();
    if (h >= 18 && done < total * 0.5) return 'miss';
    return 'warn';
  }
  function setPillStatus(pillEl, status) {
    pillEl.classList.remove('good', 'warn', 'miss');
    if (status === 'warn' || status === 'miss') pillEl.classList.add(status);
  }
  function render() {
    const waterEl = document.getElementById('topbarWater');
    if (!waterEl) return;
    const w = getWaterProgress();
    const countEl = document.getElementById('topbarWaterCount');
    if (countEl) countEl.textContent = w.total ? w.done + '/' + w.total : '0/0';
    setPillStatus(waterEl, classifyStatus(w.done, w.total));
  }

  function defaultWaterState() {
    return {
      unit: 'bottle', bottleMl: 500, glassMl: 250, weightUnit: 'kg',
      profile: { weightKg: 75, age: 25, sex: 'm', activityHrsPerWeek: 5 },
      caffeineMgPerDay: 200, substances: [], logs: {}
    };
  }
  function normalizeCloudCounter(value) {
    const n = Number(value);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
  }
  function isCloudCasConflict(error) {
    if (!error) return false;
    const code = String(error.code || '');
    const message = String(error.message || '');
    return code === '40001' || code === '23505' || /conflict|duplicate/i.test(message);
  }
  function mergeQuickWater(remoteState, localWater) {
    const remoteWater = remoteState && remoteState.po_water_v1 && typeof remoteState.po_water_v1 === 'object'
      ? remoteState.po_water_v1
      : null;
    if (!remoteWater) return localWater;

    // Quick Water is an increment action, not a full Health editor. Preserve
    // the server's profile/settings and only merge today's counter upward so
    // two devices (or two rapid taps) cannot make the count go backwards.
    const day = calendarDateKey();
    const next = Object.assign({}, remoteWater);
    next.logs = Object.assign({}, remoteWater.logs || {});
    const remoteCount = Number(next.logs[day] || 0);
    const localCount = Number(localWater && localWater.logs && localWater.logs[day] || 0);
    next.logs[day] = Math.max(
      Number.isFinite(remoteCount) ? remoteCount : 0,
      Number.isFinite(localCount) ? localCount : 0
    );
    return next;
  }
  async function pushWaterMergedToSupabase(localWater) {
    if (window.location.pathname.endsWith('/health.html') ||
        window.location.pathname.endsWith('health.html')) return;
    if (!window.gamenfySupabase || !window.gamenfyUserId) return;
    if (TOPBAR_SUPABASE_URL.indexOf('PASTE-') === 0) return;

    const supa = window.gamenfySupabase;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const { data, error } = await supa
          .from('user_app_state')
          .select('data,restore_generation,state_version')
          .eq('key', 'health')
          .eq('user_id', window.gamenfyUserId)
          .maybeSingle();
        if (error || !data) return;

        const current = (data.data && typeof data.data === 'object') ? data.data : {};
        const nextWater = mergeQuickWater(current, localWater);
        const merged = Object.assign({}, current, { po_water_v1: nextWater });
        const { error: writeError } = await supa.rpc('gamenfy_write_app_state', {
          p_key: 'health',
          p_data: merged,
          p_expected_generation: normalizeCloudCounter(data.restore_generation),
          p_expected_version: normalizeCloudCounter(data.state_version),
        });
        if (!writeError) {
          try {
            const localDayCount = Number(localWater && localWater.logs && localWater.logs[calendarDateKey()] || 0);
            const mergedDayCount = Number(nextWater && nextWater.logs && nextWater.logs[calendarDateKey()] || 0);
            if (mergedDayCount > localDayCount) {
              localStorage.setItem('po_water_v1', JSON.stringify(nextWater));
              render();
            }
          } catch (e) {}
          return;
        }
        if (!isCloudCasConflict(writeError)) return;
        // Another canonical Health writer won. Fresh-pull, re-merge only the
        // monotone water counter, then retry against its new version.
      } catch (e) { return; }
    }
  }
  function addWater() {
    let state = null;
    try { state = JSON.parse(localStorage.getItem('po_water_v1')); } catch (e) {}
    if (!state || typeof state !== 'object') state = defaultWaterState();
    state.logs = state.logs || {};
    const k = calendarDateKey();
    state.logs[k] = (state.logs[k] || 0) + 1;
    try { localStorage.setItem('po_water_v1', JSON.stringify(state)); } catch (e) {}
    render();
    const btn = document.getElementById('topbarWaterAdd');
    if (btn) { btn.classList.add('flash'); setTimeout(() => btn.classList.remove('flash'), 220); }
    pushWaterMergedToSupabase(state);
  }

  function blockGesture(e) { e.preventDefault(); }
  function lockGestures() {
    document.addEventListener('gesturestart', blockGesture, { passive: false });
    document.addEventListener('gesturechange', blockGesture, { passive: false });
    document.addEventListener('gestureend', blockGesture, { passive: false });
    let lastTouch = 0;
    document.addEventListener('touchend', (e) => {
      const now = Date.now();
      if (now - lastTouch <= 300) e.preventDefault();
      lastTouch = now;
    }, { passive: false });
  }
  function startModalLock() {
    const MODAL_SELECTORS = ['.modal-bg', '.po-modal-bg', '.wt-overlay', '.wt-viewer', '.wt-cam'];
    function anyOpen() {
      for (const sel of MODAL_SELECTORS) {
        const els = document.querySelectorAll(sel);
        for (const el of els) {
          if (el.classList.contains('show') || el.classList.contains('is-open')) return true;
        }
      }
      return false;
    }
    function sync() { document.body.classList.toggle('topbar-modal-open', anyOpen()); }
    const observer = new MutationObserver(sync);
    observer.observe(document.body, { attributes: true, attributeFilter: ['class'], subtree: true });
    sync();
  }

  function boot() {
    injectStyleAndHTML();
    const btn = document.getElementById('topbarWaterAdd');
    if (btn) btn.addEventListener('click', (e) => { e.preventDefault(); addWater(); });
    render();
    lockGestures();
    startModalLock();
    window.addEventListener('storage', render);
    window.addEventListener('focus', render);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
    setInterval(render, 30 * 1000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
