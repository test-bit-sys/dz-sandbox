import { SATIM_SPEC } from './satim.spec.js';
import type { SatimOrder } from './state-machine.js';

function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const I18N = {
  ar: {
    dir: 'rtl',
    title: 'بوابة الدفع SATIM (محاكاة محلية)',
    badge: 'محاكاة غير رسمية — لا تستخدم بطاقة حقيقية',
    order: 'رقم الطلب',
    amount: 'المبلغ (بالسنتيم)',
    card: 'رقم البطاقة التجريبية الوهمية',
    submit: 'إرسال الدفع',
    cancel: 'إلغاء والعودة',
    disclaimer: 'بوابة اختبار محلية معزولة (dz-sandbox) — أرقام البطاقات أدناه وهمية تماماً.',
  },
  fr: {
    dir: 'ltr',
    title: 'Portail de paiement SATIM (Simulation)',
    badge: 'Non officiel — N’utilisez jamais une vraie carte',
    order: 'Référence commande',
    amount: 'Montant (centimes)',
    card: 'Numéro de carte de test fictive',
    submit: 'Valider le paiement',
    cancel: 'Annuler et retourner',
    disclaimer: 'Passerelle locale isolée (dz-sandbox) — les cartes ci-dessous sont entièrement fictives.',
  },
  en: {
    dir: 'ltr',
    title: 'SATIM Payment Gateway (Local Simulation)',
    badge: 'Unofficial Simulation — Never enter a real card',
    order: 'Order Number',
    amount: 'Amount (centimes)',
    card: 'Fake Test Card Number',
    submit: 'Submit Payment',
    cancel: 'Cancel & Return',
    disclaimer: 'Isolated local test gateway (dz-sandbox) — card numbers below are strictly synthetic.',
  },
} as const;

export function renderSatimHostedPage(order: SatimOrder): string {
  const t = I18N[order.language] ?? I18N.ar;
  const dzd = (order.amount / 100).toFixed(2);
  const cardsHtml = SATIM_SPEC.fakeTestCards
    .map(
      (c) =>
        `<option value="${esc(c.pan)}">${esc(c.pan)} — ${esc(c.label)}</option>`,
    )
    .join('');

  return `<!doctype html>
<html lang="${order.language}" dir="${t.dir}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(t.title)}</title>
  <style>
    :root {
      --bg: #f6f5f1;
      --surface: #ffffff;
      --surface-2: #f1efe8;
      --ink: #161614;
      --muted: #5a5851;
      --line: #e2dfd6;
      --cobalt: #1d4ed8;
      --cobalt-hover: #1e40af;
      --warn-bg: #fff7ed;
      --warn-ink: #9a3412;
      --warn-line: #fed7aa;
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
      max-width: 470px;
      background: var(--surface);
      border: 1px solid var(--line);
      border-radius: 14px;
      box-shadow: 0 12px 32px rgba(22, 22, 20, 0.06);
      overflow: hidden;
    }
    .warn-bar {
      background: var(--warn-bg);
      color: var(--warn-ink);
      border-bottom: 1px solid var(--warn-line);
      padding: 10px 20px;
      font-size: 12px;
      font-weight: 700;
    }
    .content { padding: 22px 24px 24px; }
    h1 { font-size: 19px; margin: 0 0 16px; letter-spacing: -0.015em; }
    .amount-box {
      background: var(--surface-2);
      border: 1px solid var(--line);
      border-radius: 10px;
      padding: 14px 16px;
      margin-bottom: 14px;
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 10px;
    }
    .amount-box span { font-size: 13px; color: var(--muted); }
    .amount-box strong { font-size: 20px; font-weight: 800; font-variant-numeric: tabular-nums; }
    .row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 9px 0;
      border-bottom: 1px dashed var(--line);
      font-size: 13.5px;
    }
    .row span { color: var(--muted); }
    code {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 12.5px;
      background: var(--surface-2);
      padding: 2px 7px;
      border-radius: 5px;
      direction: ltr;
    }
    label { display: block; margin: 16px 0 6px; font-size: 13px; font-weight: 600; color: var(--ink); }
    select {
      width: 100%;
      padding: 10px 12px;
      border-radius: 9px;
      border: 1px solid var(--line);
      background: var(--surface);
      color: var(--ink);
      font: inherit;
      font-size: 13.5px;
    }
    select:focus-visible, button:focus-visible { outline: 2px solid var(--cobalt); outline-offset: 2px; }
    .actions { display: flex; gap: 10px; margin-top: 18px; }
    button {
      flex: 1;
      padding: 11px 14px;
      border-radius: 9px;
      font-weight: 600;
      font-size: 14px;
      font-family: inherit;
      cursor: pointer;
      border: 1px solid transparent;
    }
    .primary { background: var(--cobalt); color: #ffffff; }
    .primary:hover { background: var(--cobalt-hover); }
    .secondary { background: var(--surface-2); color: var(--ink); border-color: var(--line); }
    .secondary:hover { background: #e8e5dc; }
    .note {
      margin: 18px 0 0;
      padding-top: 14px;
      border-top: 1px solid var(--line);
      font-size: 12px;
      color: var(--muted);
      text-align: center;
    }
  </style>
</head>
<body>
  <main class="shell">
    <div class="warn-bar">${esc(t.badge)}</div>
    <div class="content">
      <h1>${esc(t.title)}</h1>
      <div class="amount-box">
        <span>${esc(t.amount)}</span>
        <strong>${order.amount} (${dzd} DZD)</strong>
      </div>
      <div class="row"><span>${esc(t.order)}</span><code>${esc(order.orderNumber)}</code></div>

      <form method="POST" action="/pay/satim/${encodeURIComponent(order.orderId)}/action">
        <label for="cardPan">${esc(t.card)}</label>
        <select id="cardPan" name="cardPan">
          ${cardsHtml}
        </select>
        <div class="actions">
          <button class="primary" type="submit" name="action" value="pay">${esc(t.submit)}</button>
          <button class="secondary" type="submit" name="action" value="user_cancelled">${esc(t.cancel)}</button>
        </div>
      </form>
      <p class="note">${esc(t.disclaimer)}</p>
    </div>
  </main>
</body>
</html>`;
}
