import type { ChargilyCheckout, ChargilyPaymentLink } from './chargily.spec.js';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const LABELS = {
  ar: {
    dir: 'rtl',
    title: 'بوابة الدفع التجريبية — Chargily Pay',
    linkTitle: 'معاينة رابط الدفع — Chargily Pay',
    badge: 'محاكاة محلية · وضع الاختبار',
    amount: 'المبلغ المطلوب',
    method: 'وسيلة الدفع',
    status: 'الحالة الحالية',
    items: 'العناصر المشمولة',
    active: 'نشط',
    inactive: 'غير نشط',
    pay: 'تأكيد الدفع (نجاح)',
    decline: 'بطاقة مرفوضة',
    insufficient: 'رصيد غير كافٍ',
    expired: 'بطاقة منتهية الصلاحية',
    cancel: 'إلغاء العملية',
    simulateFailures: 'محاكاة سيناريوهات الفشل',
    disclaimer: 'بيئة محاكاة محلية غير رسمية (dz-sandbox) — لا تدخل بيانات بطاقة حقيقية أبداً.',
  },
  fr: {
    dir: 'ltr',
    title: 'Page de paiement simulée — Chargily Pay',
    linkTitle: 'Aperçu du lien de paiement — Chargily Pay',
    badge: 'Sandbox local · Mode Test',
    amount: 'Montant à payer',
    method: 'Moyen de paiement',
    status: 'Statut actuel',
    items: 'Articles inclus',
    active: 'Actif',
    inactive: 'Inactif',
    pay: 'Payer maintenant (Succès)',
    decline: 'Carte refusée',
    insufficient: 'Solde insuffisant',
    expired: 'Carte expirée',
    cancel: 'Annuler le paiement',
    simulateFailures: 'Simuler un scénario d’échec',
    disclaimer: 'Simulation locale non officielle (dz-sandbox) — n’utilisez jamais de vraies cartes.',
  },
  en: {
    dir: 'ltr',
    title: 'Simulated Checkout — Chargily Pay',
    linkTitle: 'Payment Link Preview — Chargily Pay',
    badge: 'Local Sandbox · Test Mode',
    amount: 'Amount Due',
    method: 'Payment Method',
    status: 'Current Status',
    items: 'Included Items',
    active: 'Active',
    inactive: 'Inactive',
    pay: 'Pay Now (Success)',
    decline: 'Card Declined',
    insufficient: 'Insufficient Funds',
    expired: 'Expired Card',
    cancel: 'Cancel Payment',
    simulateFailures: 'Simulate Failure Scenarios',
    disclaimer: 'Unofficial local simulation (dz-sandbox) — never enter real card credentials.',
  },
} as const;

const SHARED_STYLES = `
  :root {
    --bg: #f6f5f1;
    --surface: #ffffff;
    --surface-2: #f1efe8;
    --ink: #161614;
    --muted: #5a5851;
    --line: #e2dfd6;
    --pine: #0a6847;
    --pine-hover: #085439;
    --copper: #b45309;
    --danger: #b91c1c;
    --danger-bg: #fef2f2;
    --warn-bg: #fffbeb;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    min-height: 100vh;
    padding: 24px 16px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--bg);
    color: var(--ink);
    font-family: system-ui, -apple-system, "Segoe UI", Tahoma, sans-serif;
    line-height: 1.5;
  }
  .shell {
    width: 100%;
    max-width: 460px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 14px;
    box-shadow: 0 12px 32px rgba(22, 22, 20, 0.06);
    overflow: hidden;
  }
  .ribbon {
    background: var(--surface-2);
    border-bottom: 1px solid var(--line);
    padding: 10px 20px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 12px;
    font-weight: 600;
    color: var(--muted);
  }
  .dot {
    display: inline-block;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--pine);
    margin-inline-end: 6px;
  }
  .content { padding: 22px 24px 24px; }
  h1 { margin: 0 0 18px; font-size: 19px; font-weight: 700; letter-spacing: -0.015em; }
  .amount-box {
    background: var(--surface-2);
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 16px 18px;
    margin-bottom: 16px;
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 12px;
  }
  .amount-label { font-size: 13px; color: var(--muted); }
  .amount-val { font-size: 24px; font-weight: 800; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
  .meta { margin-bottom: 18px; }
  .row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    padding: 9px 0;
    border-bottom: 1px dashed var(--line);
    font-size: 13.5px;
  }
  .row:last-child { border-bottom: none; }
  .row span:first-child { color: var(--muted); }
  code {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12.5px;
    background: var(--surface-2);
    padding: 2px 7px;
    border-radius: 5px;
    direction: ltr;
  }
  .actions { display: grid; gap: 8px; margin-top: 16px; }
  .divider-label {
    margin: 12px 0 4px;
    font-size: 11.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--muted);
  }
  .fail-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  button {
    width: 100%;
    padding: 11px 14px;
    border-radius: 9px;
    font-weight: 600;
    cursor: pointer;
    font-size: 13.5px;
    font-family: inherit;
    border: 1px solid transparent;
    transition: background 0.15s ease, border-color 0.15s ease;
  }
  button:focus-visible { outline: 2px solid var(--pine); outline-offset: 2px; }
  .btn-ok { background: var(--pine); color: #ffffff; padding: 13px 16px; font-size: 14.5px; }
  .btn-ok:hover { background: var(--pine-hover); }
  .btn-bad { background: var(--danger-bg); color: var(--danger); border-color: #fecaca; }
  .btn-bad:hover { background: #fee2e2; }
  .btn-warn { background: var(--warn-bg); color: var(--copper); border-color: #fde68a; }
  .btn-warn:hover { background: #fef3c7; }
  .btn-muted { background: var(--surface-2); color: var(--ink); border-color: var(--line); }
  .btn-muted:hover { background: #e8e5dc; }
  .note {
    margin: 18px 0 0;
    padding-top: 14px;
    border-top: 1px solid var(--line);
    font-size: 12px;
    color: var(--muted);
    text-align: center;
  }
`;

export function renderChargilyHostedPage(checkout: ChargilyCheckout): string {
  const t = LABELS[checkout.locale] ?? LABELS.ar;
  return `<!doctype html>
<html lang="${checkout.locale}" dir="${t.dir}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(t.title)}</title>
  <style>${SHARED_STYLES}</style>
</head>
<body>
  <main class="shell">
    <div class="ribbon">
      <span><span class="dot"></span>${escapeHtml(t.badge)}</span>
      <code>dz-sandbox</code>
    </div>
    <div class="content">
      <h1>${escapeHtml(t.title)}</h1>
      <div class="amount-box">
        <span class="amount-label">${escapeHtml(t.amount)}</span>
        <strong class="amount-val">${checkout.amount} ${escapeHtml(checkout.currency.toUpperCase())}</strong>
      </div>
      <div class="meta">
        <div class="row"><span>ID</span><code>${escapeHtml(checkout.id)}</code></div>
        <div class="row"><span>${escapeHtml(t.method)}</span><strong>${escapeHtml((checkout.payment_method ?? 'edahabia').toUpperCase())}</strong></div>
        <div class="row"><span>${escapeHtml(t.status)}</span><strong id="checkout-status">${escapeHtml(checkout.status)}</strong></div>
      </div>

      <form class="actions" method="POST" action="/pay/chargily/${encodeURIComponent(checkout.id)}/action">
        <button class="btn-ok" type="submit" name="action" value="success">${escapeHtml(t.pay)}</button>
        <div class="divider-label">${escapeHtml(t.simulateFailures)}</div>
        <div class="fail-grid">
          <button class="btn-bad" type="submit" name="action" value="declined">${escapeHtml(t.decline)}</button>
          <button class="btn-warn" type="submit" name="action" value="insufficient_funds">${escapeHtml(t.insufficient)}</button>
          <button class="btn-warn" type="submit" name="action" value="expired_card">${escapeHtml(t.expired)}</button>
          <button class="btn-muted" type="submit" name="action" value="user_cancelled">${escapeHtml(t.cancel)}</button>
        </div>
      </form>

      <p class="note">${escapeHtml(t.disclaimer)}</p>
    </div>
  </main>
</body>
</html>`;
}

export function renderChargilyPaymentLinkPage(link: ChargilyPaymentLink): string {
  const t = LABELS[link.locale] ?? LABELS.ar;
  const items = link._items ?? [];
  const totalAmount = items.reduce((sum, item) => sum + item.amount * item.quantity, 0);
  const currency = (items[0]?.currency ?? 'dzd').toUpperCase();
  const itemsHtml = items
    .map(
      (item) =>
        `<div class="row"><span><code>${escapeHtml(item.id)}</code> &times; ${item.quantity}</span><strong>${item.amount * item.quantity} ${escapeHtml(item.currency.toUpperCase())}</strong></div>`,
    )
    .join('');

  return `<!doctype html>
<html lang="${link.locale}" dir="${t.dir}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(link.name)} — ${escapeHtml(t.linkTitle)}</title>
  <style>${SHARED_STYLES}</style>
</head>
<body>
  <main class="shell">
    <div class="ribbon">
      <span><span class="dot"></span>${escapeHtml(t.badge)}</span>
      <code>${escapeHtml(link.id)}</code>
    </div>
    <div class="content">
      <h1>${escapeHtml(link.name)}</h1>
      <div class="amount-box">
        <span class="amount-label">${escapeHtml(t.amount)}</span>
        <strong class="amount-val">${totalAmount} ${escapeHtml(currency)}</strong>
      </div>
      <div class="meta">
        <div class="row"><span>${escapeHtml(t.status)}</span><strong>${escapeHtml(link.active ? t.active : t.inactive)}</strong></div>
        <div class="row"><span>${escapeHtml(t.items)}</span><strong>${items.length}</strong></div>
        ${itemsHtml}
      </div>
      <p class="note">${escapeHtml(t.disclaimer)}</p>
    </div>
  </main>
</body>
</html>`;
}
