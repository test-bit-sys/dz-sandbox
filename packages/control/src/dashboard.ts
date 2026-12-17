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
      --bg: #09090b;
      --surface: #111113;
      --surface-2: #18181b;
      --surface-3: #222226;
      --text: #fafafa;
      --text-soft: #d4d4d8;
      --muted: #a1a1aa;
      --border: #27272a;
      --border-strong: #3f3f46;
      --brand: #10b981;
      --brand-bright: #34d399;
      --brand-ink: #041d14;
      --primary-bg: #fafafa;
      --primary-fg: #09090b;
      --primary-hover: #e4e4e7;
      --ok-bg: #0a261c;
      --ok-fg: #6ee7b7;
      --ok-line: #14533b;
      --bad-bg: #2a1012;
      --bad-fg: #fca5a5;
      --bad-line: #5c1f23;
      --warn-bg: #271c0a;
      --warn-fg: #fde68a;
      --warn-line: #573e12;
      --danger-bg: #b91c1c;
      --danger-fg: #ffffff;
      --live-bg: #0a2e20;
      --live-fg: #6ee7b7;
      --code-bg: #09090b;
      --code-fg: #e4e4e7;
      --term-bg: #09090b;
      --term-fg: #e4e4e7;
      --method-post-bg: #0a261c;
      --method-post-fg: #6ee7b7;
      --method-get-bg: #112038;
      --method-get-fg: #93c5fd;
    }
    [data-theme="light"] {
      --bg: #fafafa;
      --surface: #ffffff;
      --surface-2: #f4f4f5;
      --surface-3: #e4e4e7;
      --text: #09090b;
      --text-soft: #3f3f46;
      --muted: #52525b;
      --border: #e4e4e7;
      --border-strong: #d4d4d8;
      --brand: #0d6e4f;
      --brand-bright: #0d6e4f;
      --brand-ink: #ffffff;
      --primary-bg: #18181b;
      --primary-fg: #ffffff;
      --primary-hover: #27272a;
      --ok-bg: #ecfdf5;
      --ok-fg: #065f46;
      --ok-line: #a7f3d0;
      --bad-bg: #fef2f2;
      --bad-fg: #991b1b;
      --bad-line: #fecaca;
      --warn-bg: #fffbeb;
      --warn-fg: #92400e;
      --warn-line: #fde68a;
      --danger-bg: #b91c1c;
      --danger-fg: #ffffff;
      --live-bg: #0d6e4f;
      --live-fg: #ffffff;
      --code-bg: #f4f4f5;
      --code-fg: #18181b;
      --term-bg: #111113;
      --term-fg: #f4f4f5;
      --method-post-bg: #ecfdf5;
      --method-post-fg: #065f46;
      --method-get-bg: #eff6ff;
      --method-get-fg: #1d4ed8;
    }

    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: "IBM Plex Sans Arabic", "Cairo", "Segoe UI Variable", "Segoe UI", -apple-system, BlinkMacSystemFont, Tahoma, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.55;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      -webkit-font-smoothing: antialiased;
    }
    a, button, input, select, textarea { font: inherit; }
    button:focus-visible, input:focus-visible, select:focus-visible, textarea:focus-visible, summary:focus-visible {
      outline: 2px solid var(--brand-bright);
      outline-offset: 2px;
    }
    .ltr { direction: ltr; unicode-bidi: isolate; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
    .hidden { display: none !important; }

    /* Top Header Bar */
    header {
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      position: sticky;
      top: 0;
      z-index: 30;
    }
    .header-inner {
      height: 56px;
      padding: 0 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }
    .brand-mark {
      width: 28px;
      height: 28px;
      border-radius: 7px;
      background: var(--brand);
      color: var(--brand-ink);
      display: grid;
      place-items: center;
      flex-shrink: 0;
    }
    .brand h1 {
      margin: 0;
      font-size: 15px;
      font-weight: 800;
      letter-spacing: -0.02em;
      color: var(--text);
      white-space: nowrap;
    }
    .host-pill {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 11.5px;
      color: var(--muted);
      background: var(--surface-2);
      border: 1px solid var(--border);
      padding: 2px 8px;
      border-radius: 6px;
      white-space: nowrap;
    }
    .toolbar {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .header-clock {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 12px;
      color: var(--text-soft);
      background: var(--surface-2);
      border: 1px solid var(--border);
      padding: 5px 10px;
      border-radius: 7px;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }

    /* Buttons & Controls */
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      height: 32px;
      border: 1px solid var(--border);
      background: var(--surface-2);
      color: var(--text);
      padding: 0 11px;
      border-radius: 7px;
      cursor: pointer;
      font-size: 12.5px;
      font-weight: 600;
      white-space: nowrap;
    }
    [data-theme="light"] .btn { background: var(--surface); }
    .btn:hover { border-color: var(--border-strong); }
    .btn-accent {
      background: var(--primary-bg);
      color: var(--primary-fg);
      border-color: var(--primary-bg);
    }
    [data-theme="light"] .btn-accent { background: var(--primary-bg); color: var(--primary-fg); }
    .btn-accent:hover { background: var(--primary-hover); border-color: var(--primary-hover); }
    .btn-danger {
      background: var(--danger-bg);
      color: var(--danger-fg);
      border-color: var(--danger-bg);
    }
    [data-theme="light"] .btn-danger { background: var(--danger-bg); color: var(--danger-fg); }
    .btn-live.is-active {
      background: var(--live-bg);
      color: var(--live-fg);
      border-color: var(--ok-line);
    }
    [data-theme="light"] .btn-live.is-active { background: var(--live-bg); color: var(--live-fg); border-color: var(--live-bg); }
    .btn-sm { height: 28px; padding: 0 9px; font-size: 12px; }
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

    input, select, textarea {
      background: var(--surface);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 7px;
      padding: 6px 10px;
      font-size: 13px;
    }
    header select { height: 32px; padding: 0 10px; font-size: 12.5px; }
    textarea {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      direction: ltr;
      text-align: left;
    }

    /* Studio App Shell */
    .app-shell {
      flex: 1;
      display: grid;
      grid-template-columns: 236px minmax(0, 1fr);
      min-height: calc(100vh - 56px);
    }
    nav.sidebar {
      background: var(--surface);
      border-inline-end: 1px solid var(--border);
      padding: 16px 12px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 16px;
    }
    .nav-group {
      display: flex;
      flex-direction: column;
      gap: 3px;
    }
    .nav-section-title {
      font-size: 11px;
      font-weight: 700;
      color: var(--muted);
      padding: 4px 10px 8px;
      letter-spacing: 0.02em;
    }
    nav.sidebar button[role="tab"] {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 8px 10px;
      border-radius: 7px;
      border: 1px solid transparent;
      background: transparent;
      color: var(--text-soft);
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      text-align: start;
    }
    nav.sidebar button[role="tab"]:hover {
      background: var(--surface-2);
      color: var(--text);
    }
    nav.sidebar button[role="tab"][aria-selected="true"] {
      background: var(--surface-2);
      color: var(--text);
      border-color: var(--border);
      border-inline-start: 2.5px solid var(--brand-bright);
    }
    .nav-btn-main {
      display: inline-flex;
      align-items: center;
      gap: 9px;
      min-width: 0;
    }
    .nav-icon {
      width: 15px;
      height: 15px;
      flex-shrink: 0;
      opacity: 0.85;
    }
    nav.sidebar button[aria-selected="true"] .nav-icon {
      color: var(--brand-bright);
      opacity: 1;
    }
    .nav-count {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 11px;
      font-variant-numeric: tabular-nums;
      color: inherit;
      opacity: 0.78;
    }
    .sidebar-meta {
      border-top: 1px solid var(--border);
      padding: 12px 8px 2px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      font-size: 12px;
      color: var(--muted);
    }
    .meta-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .meta-val {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      color: var(--text-soft);
      font-size: 11.5px;
    }

    /* Main Workspace Area */
    main {
      min-width: 0;
      padding: 24px 28px 36px;
      max-width: 1200px;
      width: 100%;
      margin: 0 auto;
    }
    .page-head {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 18px;
    }
    .page-head h2 {
      margin: 0;
      font-size: 20px;
      font-weight: 800;
      letter-spacing: -0.02em;
      color: var(--text);
    }
    .page-sub {
      margin: 3px 0 0;
      font-size: 13px;
      color: var(--muted);
    }

    /* Swiss-Grid KPI Bar */
    .kpi-strip {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 1px;
      background: var(--border);
      border: 1px solid var(--border);
      border-radius: 10px;
      overflow: hidden;
      margin-bottom: 18px;
    }
    .kpi-cell {
      background: var(--surface);
      padding: 14px 16px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      min-width: 0;
    }
    .kpi-label {
      font-size: 12px;
      font-weight: 600;
      color: var(--muted);
    }
    .kpi-val {
      font-size: 22px;
      font-weight: 800;
      letter-spacing: -0.03em;
      font-variant-numeric: tabular-nums;
      color: var(--text);
      line-height: 1.2;
    }
    .kpi-clock {
      font-size: 12.5px;
      font-weight: 700;
      color: var(--text);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .kpi-online-row {
      display: inline-flex;
      align-items: center;
      gap: 8px;
    }
    .status-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--brand-bright);
      flex-shrink: 0;
    }

    /* Panels & Cards */
    .panel {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 10px;
      overflow: hidden;
    }
    .panel + .panel,
    .card + .card,
    .panel + .card,
    .card + .panel { margin-top: 16px; }
    .panel-head {
      padding: 13px 16px;
      border-bottom: 1px solid var(--border);
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      background: var(--surface);
    }
    .panel-head h3 {
      margin: 0;
      font-size: 14px;
      font-weight: 700;
      color: var(--text);
    }
    .panel-head-sub {
      margin: 2px 0 0;
      font-size: 12.5px;
      color: var(--muted);
    }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 16px;
    }
    .card h2, .card h3 {
      margin: 0 0 10px;
      font-size: 14.5px;
      font-weight: 700;
      color: var(--text);
      letter-spacing: -0.01em;
    }

    /* Swiss-Grid Providers Directory */
    .providers-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 1px;
      background: var(--border);
    }
    .prov-cell {
      background: var(--surface);
      padding: 15px 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      min-width: 0;
    }
    .prov-top {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 8px;
    }
    .prov-name {
      margin: 0;
      font-size: 14px;
      font-weight: 800;
      color: var(--text);
      letter-spacing: -0.01em;
    }
    .prov-role {
      font-size: 12px;
      color: var(--muted);
      margin-top: 2px;
    }
    .prov-meta-line {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px;
      font-size: 12px;
      color: var(--muted);
    }
    .prov-endpoint {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding-top: 10px;
      border-top: 1px solid var(--border);
    }
    .prov-url {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 12px;
      color: var(--text-soft);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    /* Quick API Snippets Workbench */
    .seg-switch {
      display: inline-flex;
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: 7px;
      padding: 2px;
      gap: 2px;
    }
    .snip-tab {
      height: 26px;
      padding: 0 10px;
      border-radius: 5px;
      border: 1px solid transparent;
      background: transparent;
      color: var(--text-soft);
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .snip-tab.is-active {
      background: var(--surface-3);
      color: var(--text);
      border-color: var(--border-strong);
    }
    [data-theme="light"] .snip-tab.is-active {
      background: var(--surface);
      color: var(--text);
      border-color: var(--border-strong);
    }
    .snip-list {
      display: flex;
      flex-direction: column;
    }
    .snip-row {
      padding: 12px 16px;
      border-bottom: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .snip-row:last-child { border-bottom: none; }
    .snip-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
    }
    .snip-title-wrap {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }
    .method-pill {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 11px;
      font-weight: 800;
      padding: 2px 7px;
      border-radius: 5px;
      background: var(--method-post-bg);
      color: var(--method-post-fg);
    }
    .method-pill.is-get {
      background: var(--method-get-bg);
      color: var(--method-get-fg);
    }
    .snip-title {
      font-size: 13px;
      font-weight: 600;
      color: var(--text);
    }
    .snip-cmd {
      margin: 0;
      background: var(--term-bg);
      color: var(--term-fg);
      border: 1px solid var(--border);
      border-radius: 7px;
      padding: 9px 12px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 11.5px;
      line-height: 1.5;
      overflow-x: auto;
      white-space: nowrap;
      direction: ltr;
      text-align: left;
    }

    .note-strip {
      margin-top: 16px;
      padding: 11px 14px;
      border: 1px solid var(--border);
      border-radius: 9px;
      background: var(--surface);
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
      font-size: 12.5px;
      color: var(--muted);
    }

    /* Badges */
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 11.5px;
      font-weight: 700;
      background: var(--surface-3);
      color: var(--text);
      border: 1px solid var(--border);
      white-space: nowrap;
    }
    [data-theme="light"] .badge { background: var(--surface-2); color: var(--text); }
    .badge.ok { background: var(--ok-bg); color: var(--ok-fg); border-color: var(--ok-line); }
    .badge.bad { background: var(--bad-bg); color: var(--bad-fg); border-color: var(--bad-line); }
    .badge.warn { background: var(--warn-bg); color: var(--warn-fg); border-color: var(--warn-line); }

    /* Tables & Code */
    .table-wrap { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th {
      text-align: start;
      padding: 9px 12px;
      border-bottom: 1px solid var(--border);
      background: var(--surface-2);
      color: var(--text-soft);
      font-size: 11.5px;
      font-weight: 700;
      white-space: nowrap;
    }
    td {
      text-align: start;
      padding: 10px 12px;
      border-bottom: 1px solid var(--border);
      vertical-align: top;
    }
    tr:last-child td { border-bottom: none; }
    code {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 12px;
      background: var(--code-bg);
      color: var(--code-fg);
      padding: 2px 6px;
      border-radius: 5px;
      border: 1px solid var(--border);
      direction: ltr;
      unicode-bidi: isolate;
      display: inline-block;
    }
    pre {
      background: var(--term-bg);
      color: var(--term-fg);
      border: 1px solid var(--border);
      border-radius: 7px;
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
    .muted-note { color: var(--muted); font-size: 13px; margin: 0; }
    .row-flex { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
    .clock-readout {
      font-size: 17px;
      padding: 8px 14px;
      font-weight: 700;
    }
    .timer-list {
      margin: 8px 0 0;
      padding-inline-start: 20px;
      font-size: 13px;
    }
    .timer-list li { margin-bottom: 6px; }
    iframe {
      width: 100%;
      height: 540px;
      border: 1px solid var(--border);
      border-radius: 8px;
      background: var(--surface);
    }

    .toast {
      position: fixed;
      bottom: 20px;
      inset-inline-end: 20px;
      background: var(--primary-bg);
      color: var(--primary-fg);
      border: 1px solid var(--border-strong);
      padding: 8px 14px;
      border-radius: 8px;
      font-size: 12.5px;
      font-weight: 700;
      opacity: 0;
      transform: translateY(8px);
      pointer-events: none;
      transition: opacity 0.16s ease, transform 0.16s ease;
      z-index: 60;
    }
    .toast.show { opacity: 1; transform: translateY(0); }

    footer {
      border-top: 1px solid var(--border);
      background: var(--surface);
      padding: 12px 20px;
      font-size: 12px;
      color: var(--muted);
    }

    @media (max-width: 920px) {
      .app-shell { grid-template-columns: 1fr; }
      nav.sidebar {
        border-inline-end: none;
        border-bottom: 1px solid var(--border);
        padding: 10px 14px;
      }
      .nav-section-title, .sidebar-meta { display: none; }
      .nav-group { flex-direction: row; overflow-x: auto; gap: 4px; }
      nav.sidebar button[role="tab"] { width: auto; white-space: nowrap; }
      .kpi-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .providers-grid { grid-template-columns: 1fr; }
      main { padding: 18px 14px 28px; }
      .header-clock, .host-pill { display: none; }
    }
  </style>
</head>
<body>
  <header>
    <div class="header-inner">
      <div class="brand">
        <div class="brand-mark" aria-hidden="true">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 2L2 7l10 5 10-5-10-5z"/>
            <path d="M2 17l10 5 10-5"/>
            <path d="M2 12l10 5 10-5"/>
          </svg>
        </div>
        <h1 id="brand-title">dz-sandbox</h1>
        <span class="host-pill ltr">127.0.0.1</span>
      </div>
      <div class="toolbar">
        <span class="header-clock ltr" id="header-clock">—</span>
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

  <div class="app-shell">
    <nav class="sidebar" role="tablist" aria-label="Dashboard sections">
      <div>
        <div class="nav-section-title" id="sidebar-workspace-label"></div>
        <div class="nav-group">
          <button id="tab-btn-overview" role="tab" data-tab="overview" aria-controls="tab-overview" aria-selected="true" type="button">
            <span class="nav-btn-main">
              <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
              <span class="nav-label"></span>
            </span>
          </button>
          <button id="tab-btn-requests" role="tab" data-tab="requests" aria-controls="tab-requests" aria-selected="false" type="button">
            <span class="nav-btn-main">
              <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>
              <span class="nav-label"></span>
            </span>
            <span class="nav-count" id="nav-count-requests">0</span>
          </button>
          <button id="tab-btn-webhooks" role="tab" data-tab="webhooks" aria-controls="tab-webhooks" aria-selected="false" type="button">
            <span class="nav-btn-main">
              <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a3 3 0 1 0-3-3"/><path d="M6 15a3 3 0 1 0 3 3"/><path d="M12 12a3 3 0 1 0 3-3"/><path d="M8.5 14.5 12 11"/><path d="M14.5 7.5 12 10"/></svg>
              <span class="nav-label"></span>
            </span>
            <span class="nav-count" id="nav-count-webhooks">0</span>
          </button>
          <button id="tab-btn-scenarios" role="tab" data-tab="scenarios" aria-controls="tab-scenarios" aria-selected="false" type="button">
            <span class="nav-btn-main">
              <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>
              <span class="nav-label"></span>
            </span>
          </button>
          <button id="tab-btn-matrix" role="tab" data-tab="matrix" aria-controls="tab-matrix" aria-selected="false" type="button">
            <span class="nav-btn-main">
              <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
              <span class="nav-label"></span>
            </span>
          </button>
          <button id="tab-btn-preview" role="tab" data-tab="preview" aria-controls="tab-preview" aria-selected="false" type="button">
            <span class="nav-btn-main">
              <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>
              <span class="nav-label"></span>
            </span>
          </button>
          <button id="tab-btn-clock" role="tab" data-tab="clock" aria-controls="tab-clock" aria-selected="false" type="button">
            <span class="nav-btn-main">
              <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              <span class="nav-label"></span>
            </span>
          </button>
        </div>
      </div>

      <div class="sidebar-meta" id="sidebar-meta"></div>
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
  </div>

  <div class="toast" id="toast" role="status" aria-live="polite"></div>
  <footer id="disclaimer-footer"></footer>

  <script>
    const LOCALES = ${localesJson};
    const PROVIDERS = ['chargily', 'satim', 'yalidine', 'baridimob'];
    const DEFAULT_PORTS = { chargily: 4001, satim: 4002, yalidine: 4003, baridimob: 4004 };
    const ROLE_KEYS = {
      chargily: 'overview.roleChargily',
      satim: 'overview.roleSatim',
      yalidine: 'overview.roleYalidine',
      baridimob: 'overview.roleBaridimob',
    };
    const isWin = typeof navigator !== 'undefined' && String(navigator.userAgent || '').includes('Windows');

    let lang = 'ar';
    let currentTab = 'overview';
    let snippetShell = isWin ? 'powershell' : 'curl';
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

    function sq(str) {
      const q = String.fromCharCode(39);
      return q + String(str) + q;
    }

    function shellQuote(str) {
      const q = String.fromCharCode(39);
      return q + String(str).split(q).join(q + String.fromCharCode(92) + q + q) + q;
    }

    function showToast(msg) {
      const el = document.getElementById('toast');
      if (!el) return;
      el.textContent = msg;
      el.classList.add('show');
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => el.classList.remove('show'), 1800);
    }

    function portOf(provider) {
      const provHealth = (lastHealth && lastHealth.providers) || {};
      const info = provHealth[provider];
      return (info && info.port) || DEFAULT_PORTS[provider] || 4000;
    }

    function buildQuickSnippets() {
      const origin = typeof window !== 'undefined' && window.location && window.location.origin
        ? window.location.origin
        : 'http://127.0.0.1:4000';
      const pChargily = portOf('chargily');
      const pSatim = portOf('satim');
      const pYalidine = portOf('yalidine');
      const pBaridi = portOf('baridimob');

      const chargilyBody = '{"amount":2500,"currency":"dzd","success_url":"' + origin + '"}';
      const yalidineBody = '{"order_id":"CMD-1","to_wilaya_name":"Oran","to_commune_name":"Oran","firstname":"Amine","familyname":"Ali","contact_phone":"0550112233","address":"Rue 1","product_list":"Phone","price":15000}';
      const baridiBody = '{"sourceId":"00799999000000000001","targetId":"00799999000000000002","amount":2500,"currency":"DZD"}';
      const satimUrl = 'http://127.0.0.1:' + pSatim + '/payment/rest/register.do?userName=test_merchant&password=test_password&orderNumber=ORD-101&amount=250000&currency=012&returnUrl=' + origin;

      return [
        {
          method: 'POST',
          title: t('overview.snippet0'),
          powershell: 'Invoke-RestMethod -Method Post -Uri "http://127.0.0.1:' + pChargily + '/api/v2/checkouts" -Headers @{ Authorization = "Bearer test_sk_demo123456" } -ContentType "application/json" -Body ' + sq(chargilyBody),
          curl: 'curl -X POST "http://127.0.0.1:' + pChargily + '/api/v2/checkouts" -H "Authorization: Bearer test_sk_demo123456" -H "Content-Type: application/json" -d ' + sq(chargilyBody),
        },
        {
          method: 'POST',
          title: t('overview.snippet1'),
          powershell: 'Invoke-RestMethod -Method Post -Uri "http://127.0.0.1:' + pYalidine + '/v1/parcels" -Headers @{ "X-API-ID" = "demo"; "X-API-TOKEN" = "demo" } -ContentType "application/json" -Body ' + sq(yalidineBody),
          curl: 'curl -X POST "http://127.0.0.1:' + pYalidine + '/v1/parcels" -H "X-API-ID: demo" -H "X-API-TOKEN: demo" -H "Content-Type: application/json" -d ' + sq(yalidineBody),
        },
        {
          method: 'GET',
          title: t('overview.snippet2'),
          powershell: 'Invoke-RestMethod -Method Get -Uri "' + satimUrl + '"',
          curl: 'curl "' + satimUrl + '"',
        },
        {
          method: 'POST',
          title: t('overview.snippet3'),
          powershell: 'Invoke-RestMethod -Method Post -Uri "http://127.0.0.1:' + pBaridi + '/mobilebank/service/transferCheck" -ContentType "application/json" -Body ' + sq(baridiBody),
          curl: 'curl -X POST "http://127.0.0.1:' + pBaridi + '/mobilebank/service/transferCheck" -H "Content-Type: application/json" -d ' + sq(baridiBody),
        },
      ];
    }

    function updateLiveButton() {
      const btn = document.getElementById('live-btn');
      if (!btn) return;
      btn.setAttribute('aria-pressed', String(isLive));
      btn.innerHTML = '<span class="live-dot" aria-hidden="true"></span><span>' + esc(isLive ? t('liveStreamActive') : t('liveStream')) + '</span>';
      btn.classList.toggle('is-active', isLive);
    }

    function updateChromeCounters() {
      if (!lastState) return;
      const hc = document.getElementById('header-clock');
      if (hc) hc.textContent = lastState.clockIso;
      const rc = document.getElementById('nav-count-requests');
      if (rc) rc.textContent = String(lastState.requestCount ?? 0);
      const wc = document.getElementById('nav-count-webhooks');
      if (wc) wc.textContent = String(lastState.webhookCount ?? 0);
      const meta = document.getElementById('sidebar-meta');
      if (meta) {
        meta.innerHTML =
          '<div class="meta-row"><span>' + esc(t('overview.storeLabel')) + '</span><span class="meta-val ltr">' + esc(lastState.storeType || 'memory') + '</span></div>' +
          '<div class="meta-row"><span>' + esc(t('overview.seedLabel')) + '</span><span class="meta-val ltr">' + esc(lastState.seed ?? 42) + '</span></div>';
      }
    }

    function applyLocaleChrome() {
      const loc = LOCALES[lang] || LOCALES.ar;
      document.documentElement.lang = loc.lang;
      document.documentElement.dir = loc.dir;
      document.getElementById('brand-title').textContent = loc.brand;
      document.getElementById('theme-btn').textContent = loc.themeToggle;
      document.getElementById('reset-btn').textContent = loc.resetBtn;
      document.getElementById('disclaimer-footer').textContent = loc.disclaimer;
      const wsLabel = document.getElementById('sidebar-workspace-label');
      if (wsLabel) wsLabel.textContent = t('overview.workspaceLabel');
      updateLiveButton();
      document.querySelectorAll('[role="tab"]').forEach((btn) => {
        const key = btn.getAttribute('data-tab');
        const labelEl = btn.querySelector('.nav-label');
        if (labelEl) labelEl.textContent = loc.tabs[key] || key;
        btn.setAttribute('aria-selected', String(key === currentTab));
      });
      updateChromeCounters();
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
      updateChromeCounters();
      renderActiveTab();
    }

    function buildCurl(req) {
      const port = portOf(req.provider);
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
      let onlineCount = 0;
      const providerCells = PROVIDERS.map((p) => {
        const cur = (lastState.defaults && lastState.defaults[p]) || (p === 'yalidine' ? 'created_ok' : 'success');
        const info = provHealth[p];
        const status = info ? info.status : 'ok';
        const isOk = status === 'ok';
        if (isOk) onlineCount += 1;
        const port = portOf(p);
        const url = 'http://127.0.0.1:' + port;
        return '<div class="prov-cell">' +
          '<div class="prov-top">' +
            '<div>' +
              '<h3 class="prov-name">' + esc(p.toUpperCase()) + '</h3>' +
              '<div class="prov-role">' + esc(t(ROLE_KEYS[p])) + '</div>' +
            '</div>' +
            '<span class="badge ' + (isOk ? 'ok' : 'bad') + '">' + esc(isOk ? 'online' : status) + '</span>' +
          '</div>' +
          '<div class="prov-meta-line">' +
            '<span>' + esc(t('overview.activeScenario')) + '</span>' +
            '<code>' + esc(cur) + '</code>' +
          '</div>' +
          '<div class="prov-endpoint">' +
            '<span class="prov-url ltr">' + esc(url) + '</span>' +
            '<button class="btn btn-sm" type="button" data-action="copy-url" data-url="' + esc(url) + '">' + esc(t('overview.copyUrl')) + '</button>' +
          '</div>' +
        '</div>';
      }).join('');

      const snippets = buildQuickSnippets();
      const snippetRows = snippets.map((sn, idx) => {
        const cmd = snippetShell === 'powershell' ? sn.powershell : sn.curl;
        const isGet = sn.method === 'GET';
        return '<div class="snip-row">' +
          '<div class="snip-head">' +
            '<span class="snip-title-wrap">' +
              '<span class="method-pill' + (isGet ? ' is-get' : '') + ' ltr">' + esc(sn.method) + '</span>' +
              '<span class="snip-title">' + esc(sn.title) + '</span>' +
            '</span>' +
            '<button class="btn btn-sm" type="button" data-action="copy-snippet" data-snippet-idx="' + idx + '">' + esc(t('overview.copy')) + '</button>' +
          '</div>' +
          '<pre class="snip-cmd">' + esc(cmd) + '</pre>' +
        '</div>';
      }).join('');

      document.getElementById('tab-overview').innerHTML =
        '<div class="page-head">' +
          '<div>' +
            '<h2>' + esc(t('tabs.overview')) + '</h2>' +
            '<p class="page-sub">' + esc(t('tagline')) + '</p>' +
          '</div>' +
        '</div>' +
        '<div class="kpi-strip">' +
          '<div class="kpi-cell">' +
            '<span class="kpi-label">' + esc(t('overview.providersOnline')) + '</span>' +
            '<div class="kpi-val kpi-online-row"><span class="status-dot" aria-hidden="true"></span><span class="ltr">' + onlineCount + ' / ' + PROVIDERS.length + '</span></div>' +
          '</div>' +
          '<div class="kpi-cell">' +
            '<span class="kpi-label">' + esc(t('overview.requestsTotal')) + '</span>' +
            '<div class="kpi-val">' + esc(lastState.requestCount) + '</div>' +
          '</div>' +
          '<div class="kpi-cell">' +
            '<span class="kpi-label">' + esc(t('overview.webhooksTotal')) + '</span>' +
            '<div class="kpi-val">' + esc(lastState.webhookCount) + '</div>' +
          '</div>' +
          '<div class="kpi-cell">' +
            '<span class="kpi-label">' + esc(t('overview.clockNow')) + '</span>' +
            '<div class="kpi-clock mono ltr">' + esc(lastState.clockIso) + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="panel">' +
          '<div class="panel-head"><h3>' + esc(t('overview.providers')) + '</h3></div>' +
          '<div class="providers-grid">' + providerCells + '</div>' +
        '</div>' +
        '<div class="panel" id="quick-snippets-panel">' +
          '<div class="panel-head">' +
            '<div>' +
              '<h3>' + esc(t('overview.snippetsTitle')) + '</h3>' +
              '<p class="panel-head-sub">' + esc(t('overview.snippetsDesc')) + '</p>' +
            '</div>' +
            '<div class="seg-switch" role="group" aria-label="Command shell format">' +
              '<button class="snip-tab' + (snippetShell === 'powershell' ? ' is-active' : '') + '" type="button" data-action="switch-snippet-shell" data-shell="powershell">PowerShell</button>' +
              '<button class="snip-tab' + (snippetShell === 'curl' ? ' is-active' : '') + '" type="button" data-action="switch-snippet-shell" data-shell="curl">cURL</button>' +
            '</div>' +
          '</div>' +
          '<div class="snip-list">' + snippetRows + '</div>' +
        '</div>' +
        '<div class="note-strip">' +
          '<span class="badge warn">' + esc(t('overview.experimentalBadge')) + '</span>' +
          '<span>' + esc(t('overview.experimentalNote')) + '</span>' +
        '</div>';
    }

    function renderRequests() {
      const panel = document.getElementById('tab-requests');
      if (!document.getElementById('requests-shell')) {
        panel.innerHTML =
          '<div class="page-head"><div><h2 id="req-page-title"></h2></div></div>' +
          '<div class="panel" id="requests-shell">' +
            '<div class="panel-head">' +
              '<div class="row-flex" style="width:100%">' +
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
      document.getElementById('req-page-title').textContent = t('tabs.requests');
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
        container.innerHTML = '<div style="padding:18px 16px"><p class="muted-note">' + esc(t('requests.noData')) + '</p></div>';
        return;
      }

      const rows = filtered.map((r) => {
        const origIdx = lastRequests.indexOf(r);
        const statusCls = r.statusCode >= 400 || r.statusCode === 0 ? 'bad' : 'ok';
        const isGet = r.method === 'GET';
        return '<tr>' +
          '<td><code>' + esc(r.provider) + '</code></td>' +
          '<td>' +
            '<div class="row-flex"><span class="method-pill' + (isGet ? ' is-get' : '') + ' ltr">' + esc(r.method) + '</span> <code>' + esc(r.path) + '</code></div>' +
            '<details class="payload-box" style="margin-top:6px"><summary>' + esc(t('requests.inspect')) + ' (' + esc(r.durationMs) + 'ms)</summary>' +
            '<pre>' + esc(JSON.stringify({ req: r.body, res: r.responseBody }, null, 2)) + '</pre></details>' +
          '</td>' +
          '<td><span class="badge ' + statusCls + '">' + esc(r.statusCode) + '</span></td>' +
          '<td><code>' + esc(r.scenario) + '</code></td>' +
          '<td><button class="btn btn-sm" type="button" data-action="copy-curl" data-index="' + origIdx + '">' + esc(t('requests.copyCurl')) + '</button></td>' +
        '</tr>';
      }).join('');

      container.innerHTML = '<div class="table-wrap"><table><thead><tr>' +
        '<th scope="col">' + esc(t('requests.providerCol')) + '</th>' +
        '<th scope="col">' + esc(t('requests.methodPath')) + '</th>' +
        '<th scope="col">' + esc(t('requests.statusCol')) + '</th>' +
        '<th scope="col">' + esc(t('requests.scenarioCol')) + '</th>' +
        '<th scope="col">' + esc(t('requests.actionCol')) + '</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div>';
    }

    function renderWebhooks() {
      const panel = document.getElementById('tab-webhooks');
      if (!document.getElementById('webhooks-shell')) {
        panel.innerHTML =
          '<div class="page-head"><div><h2 id="wh-page-title"></h2></div></div>' +
          '<div class="card" id="webhooks-shell">' +
            '<h3 id="wh-trigger-heading"></h3>' +
            '<div class="row-flex">' +
              '<select id="trig-provider" aria-label="Webhook provider"><option value="chargily">chargily</option><option value="yalidine">yalidine</option></select>' +
              '<input id="trig-event" aria-label="Webhook event type" value="checkout.paid" />' +
              '<input id="trig-url" aria-label="Webhook target URL" value="http://127.0.0.1:3100/webhooks/chargily" style="flex:1;min-width:240px" />' +
              '<button class="btn btn-accent" id="trig-submit-btn" type="button" data-action="trigger-hook"></button>' +
            '</div>' +
          '</div>' +
          '<div class="panel" id="webhooks-list"></div>';
      }
      document.getElementById('wh-page-title').textContent = t('tabs.webhooks');
      document.getElementById('wh-trigger-heading').textContent = t('webhooks.triggerTitle');
      document.getElementById('trig-submit-btn').textContent = t('webhooks.triggerBtn');

      const listEl = document.getElementById('webhooks-list');
      if (!lastWebhooks.length) {
        listEl.innerHTML = '<div style="padding:18px 16px"><p class="muted-note">' + esc(t('webhooks.noData')) + '</p></div>';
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
          '<td><button class="btn btn-sm" type="button" data-action="redeliver-hook" data-id="' + esc(w.id) + '">' + esc(t('webhooks.redeliver')) + '</button></td>' +
        '</tr>';
      }).join('');

      listEl.innerHTML = '<div class="table-wrap"><table><thead><tr>' +
        '<th scope="col">' + esc(t('webhooks.providerCol')) + '</th>' +
        '<th scope="col">' + esc(t('webhooks.eventCol')) + '</th>' +
        '<th scope="col">' + esc(t('webhooks.statusCol')) + '</th>' +
        '<th scope="col">' + esc(t('webhooks.signature')) + '</th>' +
        '<th scope="col">' + esc(t('webhooks.attempts')) + '</th>' +
        '<th scope="col">' + esc(t('webhooks.actionCol')) + '</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div>';
    }

    function renderScenarios() {
      const panel = document.getElementById('tab-scenarios');
      if (!document.getElementById('scenarios-shell')) {
        panel.innerHTML =
          '<div class="page-head"><div><h2 id="scen-page-title"></h2></div></div>' +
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
          '<div class="panel" id="scenarios-table"></div>';
      }
      document.getElementById('scen-page-title').textContent = t('tabs.scenarios');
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
        '<div class="table-wrap"><table><thead><tr>' +
          '<th scope="col">' + esc(t('scenarios.nameCol')) + '</th>' +
          '<th scope="col">' + esc(t('scenarios.providerCol')) + '</th>' +
          '<th scope="col">' + esc(t('scenarios.descCol')) + '</th>' +
          '<th scope="col">' + esc(t('scenarios.typeCol')) + '</th>' +
        '</tr></thead><tbody>' + listRows + '</tbody></table></div>';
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
          '<td><button class="btn btn-sm" type="button" data-action="activate-matrix" data-provider="' + esc(row.provider) + '" data-scenario="' + esc(row.name) + '">' + esc(t('matrix.activate')) + '</button></td>' +
        '</tr>'
      ).join('');

      document.getElementById('tab-matrix').innerHTML =
        '<div class="page-head">' +
          '<div>' +
            '<h2>' + esc(t('matrix.title')) + '</h2>' +
            '<p class="page-sub"><strong>' + esc(t('matrix.summary')) + ' ' + testedCount + ' / ' + pairs.length + '</strong></p>' +
          '</div>' +
        '</div>' +
        '<div class="panel">' +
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
          '<div class="page-head"><div><h2 id="preview-title"></h2><p class="page-sub" id="preview-desc"></p></div></div>' +
          '<div class="card">' +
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
          '<div class="page-head"><div><h2 id="clock-page-title"></h2></div></div>' +
          '<div class="card" id="clock-shell">' +
            '<h3 id="clock-cur-heading"></h3>' +
            '<p style="margin:6px 0 14px"><code class="clock-readout" id="clock-iso-display"></code></p>' +
            '<div class="row-flex" style="margin-bottom:18px">' +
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
      document.getElementById('clock-page-title').textContent = t('tabs.clock');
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

      if (action === 'copy-url') {
        const url = btn.getAttribute('data-url') || '';
        if (url && navigator.clipboard) {
          await navigator.clipboard.writeText(url);
          showToast(t('overview.copiedUrl'));
        }
      } else if (action === 'switch-snippet-shell') {
        const nextShell = btn.getAttribute('data-shell');
        if (nextShell === 'powershell' || nextShell === 'curl') {
          snippetShell = nextShell;
          renderOverview();
        }
      } else if (action === 'copy-snippet') {
        const idx = Number.parseInt(btn.getAttribute('data-snippet-idx') || '-1', 10);
        const snippets = buildQuickSnippets();
        const sn = snippets[idx];
        if (sn && navigator.clipboard) {
          const text = snippetShell === 'powershell' ? sn.powershell : sn.curl;
          await navigator.clipboard.writeText(text);
          showToast(t('overview.copiedSnippet'));
        }
      } else if (action === 'copy-curl') {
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
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        e.preventDefault();
        const step = (e.key === 'ArrowRight' || e.key === 'ArrowDown') ? 1 : -1;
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
