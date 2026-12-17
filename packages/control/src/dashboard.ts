import arLocale from './locales/ar.json' with { type: 'json' };
import enLocale from './locales/en.json' with { type: 'json' };
import frLocale from './locales/fr.json' with { type: 'json' };

export const DASHBOARD_LOCALES = {
  ar: arLocale,
  fr: frLocale,
  en: enLocale,
} as const;

export type DashboardLang = keyof typeof DASHBOARD_LOCALES;

export function renderDashboardHtml(): string {
  const localesJson = JSON.stringify(DASHBOARD_LOCALES).replace(/</g, '\\u003c');
  return `<!doctype html>
<html lang="ar" dir="rtl" data-theme="dark">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>dz-sandbox — Local Algerian Payment &amp; Delivery Sandbox</title>
  <style>
    :root, [data-theme="dark"] {
      --bg: #0e100f;
      --surface: #161917;
      --surface-2: #202421;
      --text: #f3f2ed;
      --muted: #a6a49b;
      --border: #2e332f;
      --border-strong: #3e4540;
      --accent: #22c58b;
      --accent-hover: #2dd49a;
      --accent-ink: #041f14;
      --ok-bg: #13261d;
      --ok-fg: #4ade9c;
      --ok-line: #1e4d37;
      --bad-bg: #2c1415;
      --bad-fg: #fca5a5;
      --bad-line: #5f2426;
      --warn-bg: #2b210e;
      --warn-fg: #fcd34d;
      --warn-line: #5c4316;
      --danger-bg: #b91c1c;
      --danger-fg: #ffffff;
      --live-bg: #0f3a29;
      --live-fg: #6ee7b7;
      --code-bg: #0a0c0b;
      --shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
    }
    [data-theme="light"] {
      --bg: #f6f5f1;
      --surface: #ffffff;
      --surface-2: #efede6;
      --text: #151513;
      --muted: #525048;
      --border: #dcd9ce;
      --border-strong: #c7c3b5;
      --accent: #0a6847;
      --accent-hover: #085439;
      --accent-ink: #ffffff;
      --ok-bg: #e6f6ef;
      --ok-fg: #065f46;
      --ok-line: #a7dfc7;
      --bad-bg: #fee2e2;
      --bad-fg: #991b1b;
      --bad-line: #f8b4b4;
      --warn-bg: #fef3c7;
      --warn-fg: #92400e;
      --warn-line: #f6d57a;
      --danger-bg: #b91c1c;
      --danger-fg: #ffffff;
      --live-bg: #0a6847;
      --live-fg: #ffffff;
      --code-bg: #f1efe8;
      --shadow: 0 1px 3px rgba(21, 21, 19, 0.05);
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: system-ui, -apple-system, "Segoe UI", Tahoma, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.55;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
    }
    a, button, input, select, textarea { font: inherit; }
    button:focus-visible, input:focus-visible, select:focus-visible, textarea:focus-visible, summary:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }

    /* Top Header */
    header {
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      padding: 12px 24px;
      position: sticky;
      top: 0;
      z-index: 30;
    }
    .header-inner {
      max-width: 1240px;
      margin: 0 auto;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .brand-mark {
      width: 32px;
      height: 32px;
      border-radius: 8px;
      background: var(--accent);
      color: var(--accent-ink);
      display: grid;
      place-items: center;
      flex-shrink: 0;
    }
    .brand-copy { display: flex; flex-direction: column; gap: 1px; }
    .brand h1 {
      margin: 0;
      font-size: 17px;
      font-weight: 800;
      letter-spacing: -0.02em;
      line-height: 1.2;
    }
    .tagline { color: var(--muted); font-size: 12.5px; }
    .toolbar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }

    /* Buttons & Controls */
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      border: 1px solid var(--border);
      background: var(--surface-2);
      color: var(--text);
      padding: 7px 12px;
      border-radius: 8px;
      cursor: pointer;
      font-size: 13px;
      font-weight: 600;
      transition: border-color 0.14s ease;
      white-space: nowrap;
    }
    .btn:hover { border-color: var(--border-strong); }
    .btn-accent {
      background: var(--accent);
      color: var(--accent-ink);
      border-color: transparent;
    }
    .btn-accent:hover { background: var(--accent-hover); }
    .btn-danger {
      background: var(--danger-bg);
      color: var(--danger-fg);
      border-color: transparent;
    }
    .btn-live.is-active {
      background: var(--live-bg);
      color: var(--live-fg);
      border-color: var(--ok-line);
    }
    .live-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: currentColor;
      opacity: 0.45;
    }
    .btn-live.is-active .live-dot {
      opacity: 1;
      animation: pulse-dot 1.4s ease-in-out infinite;
    }
    @keyframes pulse-dot {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.35; }
    }

    /* Navigation Tabs */
    .nav {
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      padding: 8px 24px;
      overflow-x: auto;
    }
    .nav-inner {
      max-width: 1240px;
      margin: 0 auto;
      display: flex;
      gap: 6px;
      align-items: center;
    }
    .nav button {
      background: transparent;
      border: 1px solid transparent;
      color: var(--text);
      padding: 7px 13px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
    }
    .nav button:hover { background: var(--surface-2); }
    .nav button[aria-selected="true"] {
      background: var(--accent);
      color: var(--accent-ink);
      border-color: transparent;
    }

    /* Main Layout */
    main {
      width: 100%;
      max-width: 1240px;
      margin: 0 auto;
      padding: 22px 24px 36px;
      flex: 1;
    }
    .grid {
      display: grid;
      gap: 14px;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
    }
    .stats-grid {
      display: grid;
      gap: 14px;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      margin-top: 14px;
    }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 18px;
      box-shadow: var(--shadow);
    }
    section[role="tabpanel"] > .card + .card { margin-top: 14px; }
    .card h2, .card h3 {
      margin: 0 0 10px;
      font-size: 15px;
      font-weight: 700;
      letter-spacing: -0.01em;
    }
    .provider-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 10px;
    }
    .provider-port {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 12px;
      color: var(--muted);
      direction: ltr;
    }
    .stat-num {
      font-size: 26px;
      font-weight: 800;
      letter-spacing: -0.03em;
      font-variant-numeric: tabular-nums;
      display: block;
      margin-top: 4px;
    }
    .muted-note { color: var(--muted); font-size: 13px; margin: 0; }

    /* Badges */
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 2px 9px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 700;
      background: var(--surface-2);
      color: var(--text);
      border: 1px solid var(--border);
    }
    .badge.ok { background: var(--ok-bg); color: var(--ok-fg); border-color: var(--ok-line); }
    .badge.bad { background: var(--bad-bg); color: var(--bad-fg); border-color: var(--bad-line); }
    .badge.warn { background: var(--warn-bg); color: var(--warn-fg); border-color: var(--warn-line); }

    /* Tables & Code */
    .table-wrap { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th {
      text-align: start;
      padding: 9px 10px;
      border-bottom: 1px solid var(--border-strong);
      background: var(--surface-2);
      color: var(--text);
      font-size: 12px;
      font-weight: 700;
      white-space: nowrap;
    }
    td {
      text-align: start;
      padding: 10px;
      border-bottom: 1px solid var(--border);
      vertical-align: top;
    }
    tr:last-child td { border-bottom: none; }
    code {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 12.5px;
      background: var(--code-bg);
      padding: 2px 6px;
      border-radius: 5px;
      border: 1px solid var(--border);
      direction: ltr;
      display: inline-block;
    }
    pre {
      background: var(--code-bg);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 10px 12px;
      overflow-x: auto;
      font-size: 12px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      direction: ltr;
      text-align: left;
      margin: 8px 0 0;
      max-height: 260px;
    }
    details.payload-box summary {
      cursor: pointer;
      font-size: 12px;
      color: var(--muted);
      font-weight: 600;
      user-select: none;
    }

    input, select, textarea {
      background: var(--bg);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 7px 11px;
      font-size: 13px;
    }
    textarea { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; direction: ltr; text-align: left; }
    .row-flex { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
    .hidden { display: none; }
    .clock-readout {
      font-size: 18px;
      padding: 8px 14px;
      font-weight: 700;
    }
    .timer-list {
      margin: 8px 0 0;
      padding-inline-start: 20px;
      font-size: 13px;
    }
    .timer-list li { margin-bottom: 6px; }
    .toast {
      position: fixed;
      bottom: 20px;
      inset-inline-end: 20px;
      background: var(--accent);
      color: var(--accent-ink);
      padding: 9px 14px;
      border-radius: 9px;
      font-size: 13px;
      font-weight: 700;
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.28);
      opacity: 0;
      transform: translateY(8px);
      pointer-events: none;
      transition: opacity 0.18s ease, transform 0.18s ease;
      z-index: 60;
    }
    .toast.show { opacity: 1; transform: translateY(0); }

    footer {
      max-width: 1240px;
      width: 100%;
      margin: 0 auto;
      padding: 16px 24px 26px;
      border-top: 1px solid var(--border);
      font-size: 12px;
      color: var(--muted);
    }
    iframe {
      width: 100%;
      height: 520px;
      border: 1px solid var(--border);
      border-radius: 10px;
      background: var(--bg);
    }
    @media (max-width: 680px) {
      header, .nav, main, footer { padding-inline: 14px; }
    }
  </style>
</head>
<body>
  <header>
    <div class="header-inner">
      <div class="brand">
        <div class="brand-mark" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 2L2 7l10 5 10-5-10-5z"/>
            <path d="M2 17l10 5 10-5"/>
            <path d="M2 12l10 5 10-5"/>
          </svg>
        </div>
        <div class="brand-copy">
          <h1 id="brand-title">dz-sandbox</h1>
          <span class="tagline" id="brand-tagline"></span>
        </div>
      </div>
      <div class="toolbar">
        <label class="hidden" for="lang-select">Language</label>
        <select id="lang-select" aria-label="Language">
          <option value="ar">العربية (RTL)</option>
          <option value="fr">Français</option>
          <option value="en">English</option>
        </select>
        <button class="btn" id="theme-btn" type="button"></button>
        <button class="btn btn-live" id="live-btn" type="button" aria-pressed="false"></button>
        <button class="btn btn-danger" id="reset-btn" type="button"></button>
      </div>
    </div>
  </header>

  <nav class="nav" role="tablist" aria-label="Dashboard sections">
    <div class="nav-inner">
      <button id="tab-btn-overview" role="tab" data-tab="overview" aria-controls="tab-overview" aria-selected="true" type="button"></button>
      <button id="tab-btn-requests" role="tab" data-tab="requests" aria-controls="tab-requests" aria-selected="false" type="button"></button>
      <button id="tab-btn-webhooks" role="tab" data-tab="webhooks" aria-controls="tab-webhooks" aria-selected="false" type="button"></button>
      <button id="tab-btn-scenarios" role="tab" data-tab="scenarios" aria-controls="tab-scenarios" aria-selected="false" type="button"></button>
      <button id="tab-btn-matrix" role="tab" data-tab="matrix" aria-controls="tab-matrix" aria-selected="false" type="button"></button>
      <button id="tab-btn-preview" role="tab" data-tab="preview" aria-controls="tab-preview" aria-selected="false" type="button"></button>
      <button id="tab-btn-clock" role="tab" data-tab="clock" aria-controls="tab-clock" aria-selected="false" type="button"></button>
    </div>
  </nav>

  <main id="dashboard-main">
    <section id="tab-overview" role="tabpanel" aria-labelledby="tab-btn-overview"></section>
    <section id="tab-requests" role="tabpanel" aria-labelledby="tab-btn-requests" class="hidden"></section>
    <section id="tab-webhooks" role="tabpanel" aria-labelledby="tab-btn-webhooks" class="hidden"></section>
    <section id="tab-scenarios" role="tabpanel" aria-labelledby="tab-btn-scenarios" class="hidden"></section>
    <section id="tab-matrix" role="tabpanel" aria-labelledby="tab-btn-matrix" class="hidden"></section>
    <section id="tab-preview" role="tabpanel" aria-labelledby="tab-btn-preview" class="hidden"></section>
    <section id="tab-clock" role="tabpanel" aria-labelledby="tab-btn-clock" class="hidden"></section>
  </main>

  <div class="toast" id="toast" role="status" aria-live="polite"></div>
  <footer id="disclaimer-footer"></footer>

  <script>
    const LOCALES = ${localesJson};
    const PROVIDERS = ['chargily', 'satim', 'yalidine', 'baridimob'];
    const DEFAULT_PORTS = { chargily: 4001, satim: 4002, yalidine: 4003, baridimob: 4004 };
    let lang = 'ar';
    let currentTab = 'overview';
    let lastState = null;
    let lastHealth = null;
    let lastScenarios = [];
    let lastRequests = [];
    let lastWebhooks = [];
    let reqFilter = '';
    let reqSearch = '';
    let isLive = false;
    let liveInterval = null;
    let toastTimer = null;

    function t(path) {
      const parts = path.split('.');
      let cur = LOCALES[lang] || LOCALES.ar;
      for (const p of parts) cur = cur && cur[p];
      return cur ?? path;
    }

    function esc(v) {
      return String(v ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function showToast(msg) {
      const el = document.getElementById('toast');
      if (!el) return;
      el.textContent = msg;
      el.classList.add('show');
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => el.classList.remove('show'), 1800);
    }

    function shellQuote(str) {
      return "'" + String(str).split("'").join("'" + String.fromCharCode(92) + "''") + "'";
    }

    function updateLiveButton() {
      const btn = document.getElementById('live-btn');
      if (!btn) return;
      btn.setAttribute('aria-pressed', String(isLive));
      btn.innerHTML = '<span class="live-dot" aria-hidden="true"></span><span>' + esc(isLive ? t('liveStreamActive') : t('liveStream')) + '</span>';
      btn.classList.toggle('is-active', isLive);
    }

    function applyLocaleChrome() {
      const loc = LOCALES[lang] || LOCALES.ar;
      document.documentElement.lang = loc.lang;
      document.documentElement.dir = loc.dir;
      document.getElementById('brand-title').textContent = loc.brand;
      document.getElementById('brand-tagline').textContent = loc.tagline;
      document.getElementById('theme-btn').textContent = loc.themeToggle;
      document.getElementById('reset-btn').textContent = loc.resetBtn;
      document.getElementById('disclaimer-footer').textContent = loc.disclaimer;
      updateLiveButton();
      document.querySelectorAll('[role="tab"]').forEach((btn) => {
        const key = btn.getAttribute('data-tab');
        btn.textContent = loc.tabs[key] || key;
        btn.setAttribute('aria-selected', String(key === currentTab));
      });
    }

    function switchTab(tab) {
      currentTab = tab;
      document.querySelectorAll('[role="tabpanel"]').forEach((el) => {
        el.classList.toggle('hidden', el.id !== 'tab-' + tab);
      });
      applyLocaleChrome();
      renderActiveTab();
      void refreshAll();
    }

    async function api(path, opts) {
      const token = sessionStorage.getItem('dz_control_token');
      const headers = { ...(opts && opts.headers ? opts.headers : {}) };
      if (token) headers.Authorization = 'Bearer ' + token;
      let res = await fetch(path, { ...(opts || {}), headers });
      if (res.status === 401 && typeof window !== 'undefined' && typeof window.prompt === 'function') {
        const entered = window.prompt('Control API Bearer token (DZ_CONTROL_TOKEN):') || '';
        if (entered.trim()) {
          sessionStorage.setItem('dz_control_token', entered.trim());
          headers.Authorization = 'Bearer ' + entered.trim();
          res = await fetch(path, { ...(opts || {}), headers });
        }
      }
      return res.json();
    }

    async function refreshAll() {
      const reqQuery = reqFilter
        ? '?limit=500&provider=' + encodeURIComponent(reqFilter)
        : '?limit=500';
      const [health, state, scenData, reqData, whData] = await Promise.all([
        api('/__control/health'),
        api('/__control/state'),
        api('/__control/scenarios'),
        api('/__control/requests' + reqQuery),
        api('/__control/webhooks?limit=500'),
      ]);
      lastHealth = health;
      lastState = state;
      lastScenarios = scenData.scenarios || [];
      lastRequests = reqData.requests || [];
      lastWebhooks = whData.webhooks || [];
      renderActiveTab();
    }

    function buildCurl(req) {
      const healthProv = lastHealth && lastHealth.providers && lastHealth.providers[req.provider];
      const port = (healthProv && healthProv.port) || DEFAULT_PORTS[req.provider] || 4000;
      const headers = Object.entries(req.headers || {})
        .filter(([k]) => !['host', 'content-length', 'connection'].includes(k.toLowerCase()))
        .map(([k, v]) => '-H ' + shellQuote(k + ': ' + v))
        .join(' ');
      const bodyPart = req.body && typeof req.body === 'object' && Object.keys(req.body).length
        ? ' -d ' + shellQuote(JSON.stringify(req.body))
        : '';
      return 'curl -X ' + req.method + ' ' + shellQuote('http://127.0.0.1:' + port + req.path) + (headers ? ' ' + headers : '') + bodyPart;
    }

    function renderActiveTab() {
      if (!lastState) return;
      if (currentTab === 'overview') renderOverview();
      if (currentTab === 'requests') renderRequests();
      if (currentTab === 'webhooks') renderWebhooks();
      if (currentTab === 'scenarios') renderScenarios();
      if (currentTab === 'matrix') renderMatrix();
      if (currentTab === 'preview') renderPreview();
      if (currentTab === 'clock') renderClock();
    }

    function renderOverview() {
      const provHealth = (lastHealth && lastHealth.providers) || {};
      const cards = PROVIDERS.map((p) => {
        const cur = (lastState.defaults && lastState.defaults[p]) || (p === 'yalidine' ? 'created_ok' : 'success');
        const info = provHealth[p];
        const status = info ? info.status : 'ok';
        const isOk = status === 'ok';
        const port = (info && info.port) || DEFAULT_PORTS[p];
        return '<div class="card">' +
          '<div class="provider-head">' +
            '<h3 style="margin:0">' + esc(p.toUpperCase()) + '</h3>' +
            '<span class="provider-port">:' + esc(port) + '</span>' +
          '</div>' +
          '<p style="margin:0 0 10px"><span class="badge ' + (isOk ? 'ok' : 'bad') + '">' + esc(isOk ? 'online' : status) + '</span></p>' +
          '<p class="muted-note">' + esc(t('overview.activeScenario')) + ': <code>' + esc(cur) + '</code></p>' +
        '</div>';
      }).join('');

      document.getElementById('tab-overview').innerHTML =
        '<div class="grid">' + cards + '</div>' +
        '<div class="stats-grid">' +
          '<div class="card"><h3>' + esc(t('overview.requestsTotal')) + '</h3><strong class="stat-num">' + esc(lastState.requestCount) + '</strong></div>' +
          '<div class="card"><h3>' + esc(t('overview.webhooksTotal')) + '</h3><strong class="stat-num">' + esc(lastState.webhookCount) + '</strong></div>' +
          '<div class="card"><h3>' + esc(t('overview.clockNow')) + '</h3><code>' + esc(lastState.clockIso) + '</code></div>' +
        '</div>' +
        '<div class="card" style="margin-top:14px">' +
          '<span class="badge warn">' + esc(t('overview.experimentalBadge')) + '</span> ' +
          '<span class="muted-note" style="margin-inline-start:6px">' + esc(t('overview.experimentalNote')) + '</span>' +
        '</div>';
    }

    function renderRequests() {
      const panel = document.getElementById('tab-requests');
      if (!document.getElementById('requests-shell')) {
        panel.innerHTML =
          '<div class="card" id="requests-shell">' +
            '<div class="row-flex" style="margin-bottom:14px">' +
              '<label id="req-filter-label" for="req-filter-select"></label>' +
              '<select id="req-filter-select">' +
                '<option value="" id="req-opt-all"></option>' +
                '<option value="chargily">chargily</option>' +
                '<option value="satim">satim</option>' +
                '<option value="yalidine">yalidine</option>' +
                '<option value="baridimob">baridimob</option>' +
              '</select>' +
              '<input id="req-search-input" type="search" style="flex:1;min-width:200px" />' +
            '</div>' +
            '<div id="requests-body"></div>' +
          '</div>';
        document.getElementById('req-filter-select').addEventListener('change', (e) => {
          reqFilter = e.target.value;
          void refreshAll();
        });
        document.getElementById('req-search-input').addEventListener('input', (e) => {
          reqSearch = e.target.value.trim().toLowerCase();
          renderRequestsData();
        });
      }
      document.getElementById('req-filter-label').textContent = t('requests.filterProvider') + ':';
      document.getElementById('req-opt-all').textContent = t('requests.all');
      const searchInput = document.getElementById('req-search-input');
      searchInput.placeholder = t('requests.searchPlaceholder');
      searchInput.setAttribute('aria-label', t('requests.searchPlaceholder'));
      document.getElementById('req-filter-select').value = reqFilter;
      renderRequestsData();
    }

    function renderRequestsData() {
      const container = document.getElementById('requests-body');
      if (!container) return;
      const filtered = reqSearch
        ? lastRequests.filter((r) => (r.path + ' ' + r.scenario + ' ' + r.method + ' ' + r.provider).toLowerCase().includes(reqSearch))
        : lastRequests;

      if (!filtered.length) {
        container.innerHTML = '<p class="muted-note">' + esc(t('requests.noData')) + '</p>';
        return;
      }

      const rows = filtered.map((r) => {
        const origIdx = lastRequests.indexOf(r);
        const statusCls = r.statusCode >= 400 || r.statusCode === 0 ? 'bad' : 'ok';
        return '<tr>' +
          '<td><code>' + esc(r.provider) + '</code></td>' +
          '<td>' +
            '<div><strong>' + esc(r.method) + '</strong> <code>' + esc(r.path) + '</code></div>' +
            '<details class="payload-box" style="margin-top:6px"><summary>' + esc(t('requests.inspect')) + ' (' + esc(r.durationMs) + 'ms)</summary>' +
            '<pre>' + esc(JSON.stringify({ req: r.body, res: r.responseBody }, null, 2)) + '</pre></details>' +
          '</td>' +
          '<td><span class="badge ' + statusCls + '">' + esc(r.statusCode) + '</span></td>' +
          '<td><code>' + esc(r.scenario) + '</code></td>' +
          '<td><button class="btn" type="button" data-action="copy-curl" data-index="' + origIdx + '">' + esc(t('requests.copyCurl')) + '</button></td>' +
        '</tr>';
      }).join('');

      container.innerHTML = '<div class="table-wrap"><table><tbody>' + rows + '</tbody></table></div>';
    }

    function renderWebhooks() {
      const panel = document.getElementById('tab-webhooks');
      if (!document.getElementById('webhooks-shell')) {
        panel.innerHTML =
          '<div class="card" id="webhooks-shell">' +
            '<h3 id="wh-trigger-heading"></h3>' +
            '<div class="row-flex">' +
              '<select id="trig-provider" aria-label="Webhook provider"><option value="chargily">chargily</option><option value="yalidine">yalidine</option></select>' +
              '<input id="trig-event" aria-label="Webhook event type" value="checkout.paid" />' +
              '<input id="trig-url" aria-label="Webhook target URL" value="http://127.0.0.1:3100/webhooks/chargily" style="flex:1;min-width:240px" />' +
              '<button class="btn btn-accent" id="trig-submit-btn" type="button" data-action="trigger-hook"></button>' +
            '</div>' +
          '</div>' +
          '<div class="card" id="webhooks-list"></div>';
      }
      document.getElementById('wh-trigger-heading').textContent = t('webhooks.triggerTitle');
      document.getElementById('trig-submit-btn').textContent = t('webhooks.triggerBtn');

      const listEl = document.getElementById('webhooks-list');
      if (!lastWebhooks.length) {
        listEl.innerHTML = '<p class="muted-note">' + esc(t('webhooks.noData')) + '</p>';
        return;
      }

      const rows = lastWebhooks.map((w) => {
        const cls = w.status === 'delivered' ? 'ok' : w.status === 'suppressed' ? 'warn' : 'bad';
        return '<tr>' +
          '<td><code>' + esc(w.provider) + '</code></td>' +
          '<td><code>' + esc(w.eventType) + '</code></td>' +
          '<td><span class="badge ' + cls + '">' + esc(w.status) + '</span></td>' +
          '<td><code>' + esc((w.signature || '').slice(0, 16)) + '...</code> <span class="badge ' + (w.signatureValid ? 'ok' : 'bad') + '">' + (w.signatureValid ? 'valid' : 'INVALID') + '</span></td>' +
          '<td>' + esc(w.attempts ? w.attempts.length : 0) + '</td>' +
          '<td><button class="btn" type="button" data-action="redeliver-hook" data-id="' + esc(w.id) + '">' + esc(t('webhooks.redeliver')) + '</button></td>' +
        '</tr>';
      }).join('');

      listEl.innerHTML = '<div class="table-wrap"><table><tbody>' + rows + '</tbody></table></div>';
    }

    function renderScenarios() {
      const panel = document.getElementById('tab-scenarios');
      if (!document.getElementById('scenarios-shell')) {
        panel.innerHTML =
          '<div class="card" id="scenarios-shell">' +
            '<h3 id="scen-set-heading"></h3>' +
            '<div class="row-flex">' +
              '<select id="scen-provider" aria-label="Scenario provider">' +
                '<option value="chargily">chargily</option>' +
                '<option value="satim">satim</option>' +
                '<option value="yalidine">yalidine</option>' +
                '<option value="baridimob">baridimob</option>' +
              '</select>' +
              '<select id="scen-name" aria-label="Scenario name"></select>' +
              '<button class="btn btn-accent" id="scen-apply-btn" type="button" data-action="apply-scenario"></button>' +
            '</div>' +
          '</div>' +
          '<div class="card">' +
            '<h3 id="scen-custom-heading"></h3>' +
            '<textarea id="custom-scen-json" aria-label="Custom scenario JSON" rows="4" style="width:100%">{"name":"my_custom_slow","provider":"chargily","category":"network","description":"500ms latency","behavior":{"latencyMs":500}}</textarea>' +
            '<div style="margin-top:10px"><button class="btn" id="scen-create-btn" type="button" data-action="register-scenario"></button></div>' +
          '</div>' +
          '<div class="card" id="scenarios-table"></div>';
      }
      document.getElementById('scen-set-heading').textContent = t('scenarios.setProvider');
      document.getElementById('scen-apply-btn').textContent = t('scenarios.apply');
      document.getElementById('scen-custom-heading').textContent = t('scenarios.customTitle');
      document.getElementById('scen-create-btn').textContent = t('scenarios.createBtn');

      const selectEl = document.getElementById('scen-name');
      const prevVal = selectEl.value;
      const optionsHtml = lastScenarios
        .map((s) => '<option value="' + esc(s.name) + '">' + esc(s.name) + ' (' + esc(s.category) + ')</option>')
        .join('');
      if (selectEl.innerHTML !== optionsHtml) {
        selectEl.innerHTML = optionsHtml;
        if (prevVal) selectEl.value = prevVal;
      }

      const listRows = lastScenarios.map((s) =>
        '<tr>' +
          '<td><code>' + esc(s.name) + '</code></td>' +
          '<td><code>' + esc(s.provider) + '</code></td>' +
          '<td>' + esc(s.description) + '</td>' +
          '<td><span class="badge">' + esc(s.builtIn ? t('scenarios.builtIn') : t('scenarios.custom')) + '</span></td>' +
        '</tr>'
      ).join('');
      document.getElementById('scenarios-table').innerHTML =
        '<div class="table-wrap"><table><tbody>' + listRows + '</tbody></table></div>';
    }

    function renderMatrix() {
      const hitCounts = {};
      for (const r of lastRequests) {
        const k = r.provider + ':' + r.scenario;
        hitCounts[k] = (hitCounts[k] || 0) + 1;
      }
      const pairs = [];
      for (const p of PROVIDERS) {
        const relevant = lastScenarios.filter(
          (s) => (s.provider === 'all' || s.provider === p) && s.name !== 'success' && s.name !== 'created_ok',
        );
        for (const s of relevant) {
          const hits = hitCounts[p + ':' + s.name] || 0;
          pairs.push({ provider: p, name: s.name, category: s.category, hits });
        }
      }
      const testedCount = pairs.filter((x) => x.hits > 0).length;
      const rows = pairs.map((row) =>
        '<tr>' +
          '<td><code>' + esc(row.provider) + '</code></td>' +
          '<td><code>' + esc(row.name) + '</code></td>' +
          '<td>' + esc(row.category) + '</td>' +
          '<td><span class="badge ' + (row.hits > 0 ? 'ok' : 'warn') + '">' + esc(row.hits > 0 ? t('matrix.tested') : t('matrix.untested')) + '</span></td>' +
          '<td>' + esc(row.hits) + '</td>' +
          '<td><button class="btn" type="button" data-action="activate-matrix" data-provider="' + esc(row.provider) + '" data-scenario="' + esc(row.name) + '">' + esc(t('matrix.activate')) + '</button></td>' +
        '</tr>'
      ).join('');

      document.getElementById('tab-matrix').innerHTML =
        '<div class="card">' +
          '<h2>' + esc(t('matrix.title')) + '</h2>' +
          '<p style="margin:0 0 12px"><strong>' + esc(t('matrix.summary')) + ' ' + testedCount + ' / ' + pairs.length + '</strong></p>' +
          '<div class="table-wrap"><table><thead><tr>' +
            '<th scope="col">' + esc(t('matrix.provider')) + '</th>' +
            '<th scope="col">' + esc(t('matrix.scenario')) + '</th>' +
            '<th scope="col">' + esc(t('matrix.category')) + '</th>' +
            '<th scope="col">' + esc(t('matrix.status')) + '</th>' +
            '<th scope="col">' + esc(t('matrix.hits')) + '</th>' +
            '<th scope="col">' + esc(t('matrix.action')) + '</th>' +
          '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
        '</div>';
    }

    function renderPreview() {
      if (!document.getElementById('preview-frame')) {
        document.getElementById('tab-preview').innerHTML =
          '<div class="card">' +
            '<h3 id="preview-title"></h3>' +
            '<p class="muted-note" id="preview-desc" style="margin-bottom:12px"></p>' +
            '<div class="row-flex" style="margin-bottom:12px">' +
              '<input id="preview-url" aria-label="Hosted payment page URL" placeholder="http://127.0.0.1:4001/pay/chargily/chk_..." style="flex:1;min-width:260px" />' +
              '<button class="btn btn-accent" id="preview-open-btn" type="button" data-action="load-preview"></button>' +
            '</div>' +
            '<iframe id="preview-frame" title="Hosted payment page preview" sandbox="allow-forms allow-scripts allow-same-origin"></iframe>' +
          '</div>';
      }
      document.getElementById('preview-title').textContent = t('preview.title');
      document.getElementById('preview-desc').textContent = t('preview.desc');
      document.getElementById('preview-open-btn').textContent = t('preview.openUrl');
    }

    function renderClock() {
      const panel = document.getElementById('tab-clock');
      if (!document.getElementById('clock-shell')) {
        panel.innerHTML =
          '<div class="card" id="clock-shell">' +
            '<h3 id="clock-cur-heading"></h3>' +
            '<p style="margin:6px 0 14px"><code class="clock-readout" id="clock-iso-display"></code></p>' +
            '<div class="row-flex" style="margin-bottom:16px">' +
              '<button class="btn" type="button" data-action="advance-clock" data-duration="5m">+5m</button>' +
              '<button class="btn" type="button" data-action="advance-clock" data-duration="15m">+15m</button>' +
              '<button class="btn" type="button" data-action="advance-clock" data-duration="1h">+1h</button>' +
              '<button class="btn" type="button" data-action="advance-clock" data-duration="24h">+24h</button>' +
              '<input id="clock-custom" aria-label="Custom clock advance duration" />' +
              '<button class="btn btn-accent" id="clock-advance-btn" type="button" data-action="advance-clock-custom"></button>' +
              '<button class="btn btn-danger" id="clock-reset-btn" type="button" data-action="reset-clock"></button>' +
            '</div>' +
            '<h3 id="clock-pending-heading"></h3>' +
            '<ul class="timer-list" id="clock-timers-list"></ul>' +
          '</div>';
      }
      document.getElementById('clock-cur-heading').textContent = t('clock.current');
      document.getElementById('clock-iso-display').textContent = lastState.clockIso;
      document.getElementById('clock-custom').placeholder = t('clock.customDuration');
      document.getElementById('clock-advance-btn').textContent = t('clock.advance');
      document.getElementById('clock-reset-btn').textContent = t('clock.reset');
      document.getElementById('clock-pending-heading').textContent =
        t('clock.pending') + ' (' + lastState.pendingTimers + ')';

      const timers = (lastState.pendingTimersList || [])
        .map((tm) => '<li><code>' + esc(tm.fireAtIso) + '</code> — ' + esc(tm.label) + '</li>')
        .join('');
      document.getElementById('clock-timers-list').innerHTML = timers || '<li>—</li>';
    }

    // Event delegation for all panel actions (zero inline JS string interpolation)
    document.getElementById('dashboard-main').addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.getAttribute('data-action');

      if (action === 'copy-curl') {
        const idx = Number.parseInt(btn.getAttribute('data-index') || '-1', 10);
        const req = lastRequests[idx];
        if (req && navigator.clipboard) {
          await navigator.clipboard.writeText(buildCurl(req));
          showToast(t('requests.copied'));
        }
      } else if (action === 'redeliver-hook') {
        const id = btn.getAttribute('data-id');
        if (!id) return;
        await api('/__control/webhooks/' + encodeURIComponent(id) + '/redeliver', { method: 'POST' });
        await refreshAll();
      } else if (action === 'trigger-hook') {
        const p = document.getElementById('trig-provider').value;
        const ev = document.getElementById('trig-event').value;
        const url = document.getElementById('trig-url').value;
        await api('/__control/trigger/' + encodeURIComponent(p) + '/' + encodeURIComponent(ev), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ targetUrl: url }),
        });
        await refreshAll();
      } else if (action === 'apply-scenario') {
        const p = document.getElementById('scen-provider').value;
        const s = document.getElementById('scen-name').value;
        await api('/__control/scenario/' + encodeURIComponent(p), {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ scenario: s }),
        });
        await refreshAll();
      } else if (action === 'activate-matrix') {
        const p = btn.getAttribute('data-provider');
        const s = btn.getAttribute('data-scenario');
        if (!p || !s) return;
        await api('/__control/scenario/' + encodeURIComponent(p), {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ scenario: s }),
        });
        await refreshAll();
      } else if (action === 'register-scenario') {
        try {
          const raw = JSON.parse(document.getElementById('custom-scen-json').value);
          await api('/__control/scenarios', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(raw),
          });
          await refreshAll();
        } catch (err) {
          showToast(String(err));
        }
      } else if (action === 'load-preview') {
        const u = (document.getElementById('preview-url').value || '').trim();
        const lowerU = u.toLowerCase();
        if (lowerU.startsWith('http://') || lowerU.startsWith('https://')) {
          document.getElementById('preview-frame').src = u;
        }
      } else if (action === 'advance-clock') {
        const duration = btn.getAttribute('data-duration');
        if (!duration) return;
        await api('/__control/clock/advance', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ duration }),
        });
        await refreshAll();
      } else if (action === 'advance-clock-custom') {
        const duration = (document.getElementById('clock-custom').value || '').trim();
        if (!duration) return;
        await api('/__control/clock/advance', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ duration }),
        });
        await refreshAll();
      } else if (action === 'reset-clock') {
        await api('/__control/clock/reset', { method: 'POST' });
        await refreshAll();
      }
    });

    document.getElementById('lang-select').addEventListener('change', (e) => {
      lang = e.target.value;
      applyLocaleChrome();
      renderActiveTab();
    });
    document.getElementById('theme-btn').addEventListener('click', () => {
      const cur = document.documentElement.getAttribute('data-theme');
      document.documentElement.setAttribute('data-theme', cur === 'dark' ? 'light' : 'dark');
    });
    document.getElementById('live-btn').addEventListener('click', () => {
      isLive = !isLive;
      updateLiveButton();
      if (isLive) {
        void refreshAll();
        liveInterval = setInterval(() => { void refreshAll(); }, 2500);
      } else {
        if (liveInterval) clearInterval(liveInterval);
        liveInterval = null;
      }
    });
    document.getElementById('reset-btn').addEventListener('click', async () => {
      await api('/__control/reset', { method: 'POST' });
      await refreshAll();
    });
    const tabButtons = Array.from(document.querySelectorAll('[role="tab"]'));
    tabButtons.forEach((btn, idx) => {
      btn.addEventListener('click', () => switchTab(btn.getAttribute('data-tab')));
      btn.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        const step = e.key === 'ArrowRight' ? 1 : -1;
        const nextIdx = (idx + step + tabButtons.length) % tabButtons.length;
        const nextBtn = tabButtons[nextIdx];
        if (nextBtn) {
          nextBtn.focus();
          switchTab(nextBtn.getAttribute('data-tab'));
        }
      });
    });

    applyLocaleChrome();
    void refreshAll();
  </script>
</body>
</html>`;
}
