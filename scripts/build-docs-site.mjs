#!/usr/bin/env node
/**
 * Zero-dependency offline static showcase & documentation generator for dz-sandbox.
 * - Converts all Markdown files in docs/ to self-contained HTML under dist-docs/
 * - Renders bespoke interactive landing pages (AR RTL default, FR, EN) with an offline Scenario Playground
 * - Renders 2-column documentation pages with sticky Table of Contents & instant keyboard search (/ or Ctrl+K)
 * - Zero external scripts, stylesheets, or font CDN requests (100% offline-pure)
 * - Run with `--verify` to validate links, RTL default, search index, and offline purity
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DOCS_DIR = path.join(ROOT, "docs");
const OUT_DIR = path.join(ROOT, "dist-docs");

function collectMarkdownFiles(dir, base = dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectMarkdownFiles(full, base));
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      results.push({
        absPath: full,
        relPath: path.relative(base, full).replace(/\\/g, "/"),
      });
    }
  }
  return results.sort((a, b) => a.relPath.localeCompare(b.relPath));
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function slugify(text) {
  let cleaned = String(text);
  while (cleaned.includes("<") && cleaned.includes(">")) {
    const next = cleaned.replace(/<[^>]*>/g, "");
    if (next === cleaned) break;
    cleaned = next;
  }
  return cleaned
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .trim()
    .replace(/\s+/g, "-");
}

function rewriteHref(href) {
  const trimmed = href.trim();
  if (!trimmed || trimmed.startsWith("#") || /^[a-z]+:/i.test(trimmed)) {
    return trimmed;
  }
  const hashIdx = trimmed.indexOf("#");
  const pathPart = hashIdx >= 0 ? trimmed.slice(0, hashIdx) : trimmed;
  const hashPart = hashIdx >= 0 ? trimmed.slice(hashIdx) : "";
  if (pathPart.endsWith(".md")) {
    return `${pathPart.slice(0, -3)}.html${hashPart}`;
  }
  return trimmed;
}

function renderInline(text) {
  const codeTokens = [];
  let working = text.replace(/`([^`]+)`/g, (_m, code) => {
    const idx = codeTokens.length;
    codeTokens.push(`<code>${escapeHtml(code)}</code>`);
    return `@@CODE_${idx}@@`;
  });

  working = escapeHtml(working);

  working = working.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, label, rawHref) => {
    const href = escapeHtml(rewriteHref(rawHref));
    return `<a href="${href}">${label}</a>`;
  });
  working = working.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  working = working.replace(/\*([^*]+)\*/g, "<em>$1</em>");

  for (let i = 0; i < codeTokens.length; i++) {
    working = working.replace(`@@CODE_${i}@@`, codeTokens[i]);
  }
  return working;
}

function splitTableRow(line) {
  let trimmed = line.trim();
  if (trimmed.startsWith("|")) trimmed = trimmed.slice(1);
  if (trimmed.endsWith("|")) trimmed = trimmed.slice(0, -1);
  return trimmed.split("|").map((cell) => cell.trim());
}

function isTableSeparator(line) {
  const trimmed = line.trim();
  if (!trimmed.includes("|") || !trimmed.includes("-")) return false;
  return splitTableRow(trimmed).every((cell) => /^:?-{2,}:?$/.test(cell));
}

function markdownToHtml(md) {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const out = [];
  const headings = [];
  let title = "";
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    const fenceMatch = line.match(/^```([\w-]*)\s*$/);
    if (fenceMatch) {
      const lang = fenceMatch[1] || "text";
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      out.push(
        `<pre><code class="language-${escapeHtml(lang)}">${escapeHtml(
          codeLines.join("\n")
        )}</code></pre>`
      );
      continue;
    }

    if (!line.trim()) {
      i++;
      continue;
    }

    if (/^(\*{3,}|-{3,}|_{3,})\s*$/.test(line.trim())) {
      out.push("<hr />");
      i++;
      continue;
    }

    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const rawText = headingMatch[2].trim();
      const plainText = rawText
        .replace(/`([^`]+)`/g, "$1")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
      if (!title && level === 1) title = plainText;
      const id = slugify(plainText) || `sec-${headings.length + 1}`;
      headings.push({ level, text: plainText, id });
      out.push(`<h${level} id="${escapeHtml(id)}">${renderInline(rawText)}</h${level}>`);
      i++;
      continue;
    }

    if (
      line.includes("|") &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1])
    ) {
      const headers = splitTableRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim() && lines[i].includes("|")) {
        rows.push(splitTableRow(lines[i]));
        i++;
      }
      const thHtml = headers.map((h) => `<th>${renderInline(h)}</th>`).join("");
      const trHtml = rows
        .map(
          (row) =>
            `<tr>${headers
              .map((_h, idx) => `<td>${renderInline(row[idx] ?? "")}</td>`)
              .join("")}</tr>`
        )
        .join("");
      out.push(
        `<div class="table-wrap"><table><thead><tr>${thHtml}</tr></thead><tbody>${trHtml}</tbody></table></div>`
      );
      continue;
    }

    if (line.trim().startsWith(">")) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].replace(/^\s*>\s?/, ""));
        i++;
      }
      out.push(`<blockquote>${quoteLines.map((l) => renderInline(l)).join("<br />")}</blockquote>`);
      continue;
    }

    if (/^\s*[-*+]\s+/.test(line) || /^\s*\d+\.\s+/.test(line)) {
      const ordered = /^\s*\d+\.\s+/.test(line);
      const tag = ordered ? "ol" : "ul";
      const items = [];
      const itemRegex = ordered ? /^\s*\d+\.\s+(.*)$/ : /^\s*[-*+]\s+(.*)$/;
      while (i < lines.length && itemRegex.test(lines[i])) {
        const m = lines[i].match(itemRegex);
        items.push(`<li>${renderInline(m[1])}</li>`);
        i++;
      }
      out.push(`<${tag}>${items.join("")}</${tag}>`);
      continue;
    }

    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^```/.test(lines[i]) &&
      !/^(#{1,6})\s+/.test(lines[i]) &&
      !/^\s*[-*+]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !lines[i].trim().startsWith(">") &&
      !/^(\*{3,}|-{3,}|_{3,})\s*$/.test(lines[i].trim()) &&
      !(lines[i].includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    out.push(`<p>${renderInline(paraLines.join(" "))}</p>`);
  }

  return {
    title: title || "dz-sandbox Documentation",
    headings,
    html: out.join("\n"),
    plainText: md
      .replace(/```[\w-]*/g, " ")
      .replace(/[#>*`|[\]()]/g, " ")
      .replace(/\s+/g, " ")
      .trim(),
  };
}

function detectLanguage(relPath) {
  if (relPath.endsWith(".ar.md") || relPath === "index.html") return { lang: "ar", dir: "rtl" };
  if (relPath.endsWith(".fr.md")) return { lang: "fr", dir: "ltr" };
  return { lang: "en", dir: "ltr" };
}

function getUiCopy(lang) {
  if (lang === "ar") {
    return {
      searchPlaceholder: "ابحث في التوثيق والسيناريوهات والأخطاء...",
      noResults: "لا توجد نتائج مطابقة.",
      spec: "حالة المواصفات",
      bugs: "9 أخطاء تكامل",
      fixtures: "العينات",
      scenarios: "33 سيناريو",
      threat: "الأمان",
      arch: "المعمارية",
      copy: "نسخ",
      copied: "تم النسخ",
      tocTitle: "في هذه الصفحة",
      homeLabel: "الرئيسية",
      themeLabel: "تبديل المظهر",
      eyebrow: "محاكي محلي حتمي · 100% دون إنترنت · رخصة MIT",
      heroTitle: "اختبر ما يفشل، لا ما ينجح فقط.",
      heroSub:
        "بيئة تطوير محلية تحاكي بوابات الدفع والتوصيل في الجزائر (Chargily Pay v2، SATIM، Yalidine، وBaridiMob) بدقة حتمية — لاختبار أعطال الـ Webhooks، السنتيم مقابل الدينار، وانقطاع الشبكة قبل الإطلاق.",
      ctaStart: "البدء السريع",
      ctaSpec: "سجل صدق المواصفات",
      stats: [
        { val: "4", lbl: "خوادم مزودين + لوحة تحكم" },
        { val: "33", lbl: "سيناريو أعطال مدمج" },
        { val: "69", lbl: "ولاية · 1,541 بلدية" },
        { val: "0", lbl: "طلبات إنترنت خارجية" },
      ],
      playgroundTitle: "جرّب محرك السيناريوهات التفاعلي",
      playgroundSub: "اختر سيناريو عطلاً لترى الاستجابة، التوقيع، والخلل الذي يكشفه في تطبيقك:",
      clockBtn: "تقديم الساعة الافتراضية +5m",
      clockReset: "إعادة ضبط",
      naiveLabel: "بدون اختبار العطل (الخلل الشائع)",
      safeLabel: "مع dz-sandbox (الحل الآمن)",
      providersTitle: "المزودون المدعومون ونطاق الصدق التقني",
      providersSub: "كل مسار موثّق بشفافية بين ما تم التحقق منه وما زال محاكى — لا نخترع Endpoints وهمية.",
      scaffoldNote: "حزمتا ZR Express وMaystro متوفرتان كهياكل صادقة ترجع 501 NOT_IMPLEMENTED_AWAITING_SPEC حتى توفر وثائق رسمية أو عينات منقّحة.",
      quickstartTitle: "شغّل البيئة واختبر تطبيقك في أقل من دقيقة",
      precedenceTitle: "أولوية حتمية للسيناريوهات (لا مفاجآت في الاختبارات)",
      precedenceSteps: [
        { n: "01", t: "ترويسة الطلب", c: "X-DZ-Scenario" },
        { n: "02", t: "قاعدة المورد", c: "/scenario/:p/:id" },
        { n: "03", t: "تسلسل الخطوات", c: "sequence: [...]" },
        { n: "04", t: "افتراضي المزود", c: "/scenario/:p" },
        { n: "05", t: "الحالة القياسية", c: "success / created_ok" },
      ],
      guidesTitle: "الأدلة الهندسية والمرجعية",
      docsAppendixTitle: "المرجع الكامل والروابط السريعة",
      footerText:
        "dz-sandbox — أداة مفتوحة المصدر غير رسمية؛ ليست تابعة لـ Chargily أو SATIM أو Yalidine أو BaridiMob (بريد الجزائر). اختبر دائماً ضد البيئة الرسمية قبل الإنتاج.",
      providers: [
        {
          name: "Chargily Pay v2",
          port: ":4001/api/v2",
          badge: "مؤكد / جزئي",
          badgeCls: "ok",
          desc: "دورة حياة العملاء والمنتجات والأسعار وعمليات الدفع، صفحة دفع مستضافة، وتوقيع HMAC-SHA256 متوافق مع SDK الرسمي.",
        },
        {
          name: "SATIM E-Payment",
          port: ":4002/payment/rest",
          badge: "محاكاة SmartVista",
          badgeCls: "warn",
          desc: "تسجيل الطلبات بالسنتيم (register.do)، بطاقات اختبار وهمية، آلة حالة صارمة، واسترجاع كلي وجزئي مقيد.",
        },
        {
          name: "Yalidine Express",
          port: ":4003/v1",
          badge: "69 ولاية · 70 مركز",
          badgeCls: "info",
          desc: "إدارة الطرود، التحقق من 1,541 بلدية وهاتف جزائري، حساب رسوم التوصيل، وتتبع دورة الحياة عبر الساعة الافتراضية.",
        },
        {
          name: "BaridiMob Banking",
          port: ":4004/mobilebank",
          badge: "بنكي شخصي (محاكى)",
          badgeCls: "warn",
          desc: "تسجيل الدخول، ربط الجهاز بـ SMS OTP، أرصدة وحسابات تفاعلية، وتحويلات RIP — مع تنبيه معماري أنها ليست بوابة تجار.",
        },
      ],
      guides: [
        { href: "SPEC_STATUS.html", tag: "الصدق التقني", title: "جدول حالة المواصفات", desc: "تفصيل دقيق لما تم التحقق منه مقابل ما هو محاكى." },
        { href: "scenarios.html", tag: "33 سيناريو", title: "كتالوج سيناريوهات الأعطال", desc: "رفض البطاقات، تكرار الـ Webhooks، بطء الشبكة، والـ OTP." },
        { href: "guides/common-integration-bugs.html", tag: "9 أدلة عملية", title: "أشهر أخطاء التكامل في الجزائر", desc: "من الشحن المزدوج إلى خلط الدينار بالسنتيم في SATIM." },
        { href: "architecture.html", tag: "المعمارية", title: "تصميم النواة والساعة الافتراضية", desc: "كيف تعمل الحتمية، التخزين المزدوج، وتوزيع المنافذ." },
        { href: "THREAT_MODEL.html", tag: "الأمان", title: "نموذج التهديدات الأمنية", desc: "حماية SSRF، إخفاء الأسرار، ومصادقة واجهة التحكم." },
        { href: "CAPTURE_GUIDE.html", tag: "التسجيل", title: "تسجيل العينات وإخفاء الأسرار", desc: "استخدام dz-sandbox record لالتقاط استجابات حقيقية بأمان." },
      ],
    };
  }

  if (lang === "fr") {
    return {
      searchPlaceholder: "Rechercher docs, scénarios, guides d'erreurs...",
      noResults: "Aucun résultat trouvé.",
      spec: "Statut API",
      bugs: "9 Erreurs",
      fixtures: "Fixtures",
      scenarios: "33 Scénarios",
      threat: "Sécurité",
      arch: "Architecture",
      copy: "Copier",
      copied: "Copié",
      tocTitle: "Sur cette page",
      homeLabel: "Accueil",
      themeLabel: "Changer de thème",
      eyebrow: "Simulateur local déterministe · 100% Hors-ligne · MIT",
      heroTitle: "Testez ce qui échoue, pas seulement ce qui réussit.",
      heroSub:
        "Un bac à sable local reproduisant Chargily Pay v2, SATIM, Yalidine et BaridiMob sans compte marchand ni internet — pour attraper les webhooks dupliqués, erreurs DZD/centimes et coupures réseau avant la production.",
      ctaStart: "Démarrage rapide",
      ctaSpec: "Registre d'honnêteté",
      stats: [
        { val: "4", lbl: "Serveurs mocks + Dashboard" },
        { val: "33", lbl: "Scénarios de panne" },
        { val: "69", lbl: "Wilayas · 1 541 communes" },
        { val: "0", lbl: "Requête réseau externe" },
      ],
      playgroundTitle: "Simulateur de scénarios interactif",
      playgroundSub: "Cliquez sur un scénario de panne pour observer la réponse et le bug qu'il détecte :",
      clockBtn: "Avancer l'horloge +5m",
      clockReset: "Réinitialiser",
      naiveLabel: "Sans test d'échec (Bug courant)",
      safeLabel: "Avec dz-sandbox (Protégé)",
      providersTitle: "Fournisseurs simulés & transparence technique",
      providersSub: "Chaque endpoint est audité dans SPEC_STATUS.md — aucun chemin n'est inventé silencieusement.",
      scaffoldNote: "ZR Express et Maystro sont fournis comme squelettes honnêtes renvoyant 501 NOT_IMPLEMENTED_AWAITING_SPEC en attente de spécifications ou captures.",
      quickstartTitle: "Démarrez et testez en moins d'une minute",
      precedenceTitle: "Ordre de précédence déterministe",
      precedenceSteps: [
        { n: "01", t: "En-tête HTTP", c: "X-DZ-Scenario" },
        { n: "02", t: "Par ressource", c: "/scenario/:p/:id" },
        { n: "03", t: "Séquence", c: "sequence: [...]" },
        { n: "04", t: "Défaut provider", c: "/scenario/:p" },
        { n: "05", t: "Repli standard", c: "success / created_ok" },
      ],
      guidesTitle: "Guides d'ingénierie & référence",
      docsAppendixTitle: "Référence complète",
      footerText:
        "dz-sandbox — Outil open-source non officiel, non affilié à Chargily, SATIM, Yalidine ou BaridiMob (Algérie Poste). Testez toujours contre les bacs à sable officiels avant mise en production.",
      providers: [
        {
          name: "Chargily Pay v2",
          port: ":4001/api/v2",
          badge: "Vérifié / Partiel",
          badgeCls: "ok",
          desc: "Clients, produits, prix, checkouts, page hébergée locale et webhooks HMAC-SHA256 vérifiés avec le SDK officiel.",
        },
        {
          name: "SATIM E-Payment",
          port: ":4002/payment/rest",
          badge: "Simulé SmartVista",
          badgeCls: "warn",
          desc: "Enregistrement en centimes (register.do), fausses cartes de test, machine à états stricte et remboursements bornés.",
        },
        {
          name: "Yalidine Express",
          port: ":4003/v1",
          badge: "69 wilayas · 70 agences",
          badgeCls: "info",
          desc: "CRUD colis, validation de 1 541 communes et téléphones DZ, tarifs et cycle de livraison piloté par horloge virtuelle.",
        },
        {
          name: "BaridiMob Banking",
          port: ":4004/mobilebank",
          badge: "Mobile Banking (Simulé)",
          badgeCls: "warn",
          desc: "Connexion, OTP SMS, soldes dynamiques et virements RIP — avec notice architecturale (non destiné au e-commerce).",
        },
      ],
      guides: [
        { href: "SPEC_STATUS.html", tag: "Transparence", title: "Registre SPEC_STATUS", desc: "Ce qui est vérifié vs simulé endpoint par endpoint." },
        { href: "scenarios.html", tag: "33 Scénarios", title: "Catalogue des pannes", desc: "Cartes refusées, webhooks dupliqués, timeouts et OTP." },
        { href: "guides/common-integration-bugs.html", tag: "9 Guides", title: "Erreurs d'intégration fréquentes", desc: "Double expédition, DZD vs centimes et colis bloqués." },
        { href: "architecture.html", tag: "Architecture", title: "Noyau & Horloge Virtuelle", desc: "Déterminisme, double stockage SQLite/Mémoire et ports." },
        { href: "THREAT_MODEL.html", tag: "Sécurité", title: "Modèle de menaces", desc: "Anti-SSRF, masquage des secrets et authentification." },
        { href: "CAPTURE_GUIDE.html", tag: "Enregistrement", title: "Capturer & anonymiser", desc: "Utiliser dz-sandbox record pour enregistrer de vraies réponses." },
      ],
    };
  }

  return {
    searchPlaceholder: "Search docs, scenarios, bug guides...",
    noResults: "No matching documentation found.",
    spec: "Spec Status",
    bugs: "9 Bug Guides",
    fixtures: "Fixtures",
    scenarios: "33 Scenarios",
    threat: "Threat Model",
    arch: "Architecture",
    copy: "Copy",
    copied: "Copied",
    tocTitle: "On this page",
    homeLabel: "Home",
    themeLabel: "Toggle theme",
    eyebrow: "Deterministic Local Simulator · 100% Offline · MIT",
    heroTitle: "Test what fails, not just what succeeds.",
    heroSub:
      "An offline-first local sandbox simulating Algerian payment, banking, and delivery APIs (Chargily Pay v2, SATIM, Yalidine, BaridiMob) — catch duplicate webhooks, DZD/centimes bugs, and timeouts before production.",
    ctaStart: "Quick Start",
    ctaSpec: "Spec Honesty Ledger",
    stats: [
      { val: "4", lbl: "Provider Mocks + Control UI" },
      { val: "33", lbl: "Built-in Failure Scenarios" },
      { val: "69", lbl: "Wilayas · 1,541 Communes" },
      { val: "0", lbl: "External Network Calls" },
    ],
    playgroundTitle: "Interactive Scenario Explorer",
    playgroundSub: "Click any failure mode to preview the deterministic response and the bug it catches:",
    clockBtn: "Advance Virtual Clock +5m",
    clockReset: "Reset",
    naiveLabel: "Without Failure Testing (Common Bug)",
    safeLabel: "With dz-sandbox (Protected)",
    providersTitle: "Supported Providers & Honesty Ledger",
    providersSub: "Every route is explicitly tracked in SPEC_STATUS.md — verified behavior is separated from simulations.",
    scaffoldNote: "ZR Express and Maystro ship as honest scaffolds returning 501 NOT_IMPLEMENTED_AWAITING_SPEC until official docs or sanitized captures arrive.",
    quickstartTitle: "Start locally & test edge cases in 60 seconds",
    precedenceTitle: "Strict Deterministic Resolution Precedence",
    precedenceSteps: [
      { n: "01", t: "Request Header", c: "X-DZ-Scenario" },
      { n: "02", t: "Resource Rule", c: "/scenario/:p/:id" },
      { n: "03", t: "Sequence Step", c: "sequence: [...]" },
      { n: "04", t: "Provider Default", c: "/scenario/:p" },
      { n: "05", t: "Fallback", c: "success / created_ok" },
    ],
    guidesTitle: "Engineering Guides & Reference",
    docsAppendixTitle: "Full Reference & Links",
    footerText:
      "dz-sandbox — Unofficial open-source simulator, not affiliated with Chargily, SATIM, Yalidine, or BaridiMob (Algérie Poste). Always verify against official sandboxes before going live.",
    providers: [
      {
        name: "Chargily Pay v2",
        port: ":4001/api/v2",
        badge: "Verified / Partial",
        badgeCls: "ok",
        desc: "Customers, products, prices, checkouts, hosted checkout & payment links, and HMAC-SHA256 webhooks verified against the official SDK.",
      },
      {
        name: "SATIM E-Payment",
        port: ":4002/payment/rest",
        badge: "Simulated SmartVista",
        badgeCls: "warn",
        desc: "Centimes registration (register.do), synthetic test cards, strict order state machine, and bounded partial/full refunds.",
      },
      {
        name: "Yalidine Express",
        port: ":4003/v1",
        badge: "69 Wilayas · 70 Centers",
        badgeCls: "info",
        desc: "Parcel CRUD, 1,541 commune & Algerian phone validation, fee matrix, and virtual-clock delivery progression.",
      },
      {
        name: "BaridiMob Banking",
        port: ":4004/mobilebank",
        badge: "Mobile Banking (Mock)",
        badgeCls: "warn",
        desc: "Login, SMS OTP confirmation, stateful balances, and RIP transfers — with explicit notice that it is not a merchant gateway.",
      },
    ],
    guides: [
      { href: "SPEC_STATUS.html", tag: "Honesty Ledger", title: "API Spec Status", desc: "Line-by-line audit of verified vs simulated endpoints." },
      { href: "scenarios.html", tag: "33 Scenarios", title: "Failure Scenario Catalog", desc: "Card declines, duplicate webhooks, network drops, and OTP failures." },
      { href: "guides/common-integration-bugs.html", tag: "9 Bug Guides", title: "Common Algerian Integration Bugs", desc: "Double fulfillment, DZD vs centimes mixups, and stuck parcels." },
      { href: "architecture.html", tag: "Architecture", title: "Core Engine & Virtual Clock", desc: "Determinism, dual SQLite/Memory store, and port topology." },
      { href: "THREAT_MODEL.html", tag: "Security", title: "Threat Model", desc: "Webhook SSRF allowlist, secret redaction, and token auth." },
      { href: "CAPTURE_GUIDE.html", tag: "Record & Replay", title: "Capture & Redact Fixtures", desc: "Use dz-sandbox record to safely capture real sandbox payloads." },
    ],
  };
}

function renderLandingBody({ lang, copy, bodyHtml, prefix }) {
  const providersHtml = copy.providers
    .map(
      (p) => `<div class="prov-card">
        <div class="prov-top">
          <strong>${escapeHtml(p.name)}</strong>
          <span class="pill pill-${p.badgeCls}">${escapeHtml(p.badge)}</span>
        </div>
        <div class="prov-port"><code>http://127.0.0.1${escapeHtml(p.port)}</code></div>
        <p>${escapeHtml(p.desc)}</p>
      </div>`
    )
    .join("");

  const statsHtml = copy.stats
    .map(
      (s) => `<div class="stat-item">
        <strong class="stat-val">${escapeHtml(s.val)}</strong>
        <span class="stat-lbl">${escapeHtml(s.lbl)}</span>
      </div>`
    )
    .join("");

  const precHtml = copy.precedenceSteps
    .map(
      (st) => `<div class="prec-step">
        <span class="prec-num">${escapeHtml(st.n)}</span>
        <strong>${escapeHtml(st.t)}</strong>
        <code>${escapeHtml(st.c)}</code>
      </div>`
    )
    .join("");

  const guidesHtml = copy.guides
    .map(
      (g) => `<a class="guide-card" href="${prefix}${escapeHtml(g.href)}">
        <span class="guide-tag">${escapeHtml(g.tag)}</span>
        <strong>${escapeHtml(g.title)}</strong>
        <p>${escapeHtml(g.desc)}</p>
      </a>`
    )
    .join("");

  return `
  <section class="hero">
    <div class="hero-copy">
      <div class="eyebrow">${escapeHtml(copy.eyebrow)}</div>
      <h1>${escapeHtml(copy.heroTitle)}</h1>
      <p class="hero-sub">${escapeHtml(copy.heroSub)}</p>
      <div class="hero-cmd">
        <code id="hero-cmd-text">npx dz-sandbox start</code>
        <button type="button" class="cmd-copy-btn" data-copy="npx dz-sandbox start">${escapeHtml(copy.copy)}</button>
      </div>
      <div class="hero-actions">
        <a class="cta-primary" href="#quickstart">${escapeHtml(copy.ctaStart)}</a>
        <a class="cta-secondary" href="${prefix}SPEC_STATUS.html">${escapeHtml(copy.ctaSpec)}</a>
      </div>
      <div class="stats-strip">${statsHtml}</div>
    </div>

    <div class="playground" id="interactive-playground">
      <div class="pg-head">
        <div>
          <strong>${escapeHtml(copy.playgroundTitle)}</strong>
          <p>${escapeHtml(copy.playgroundSub)}</p>
        </div>
        <span class="pg-status" id="pg-status">200 OK</span>
      </div>
      <div class="pg-tabs" role="tablist" aria-label="Interactive failure scenarios">
        <button type="button" class="pg-tab is-active" data-sc="duplicate_webhook">duplicate_webhook</button>
        <button type="button" class="pg-tab" data-sc="declined">SATIM declined</button>
        <button type="button" class="pg-tab" data-sc="lifecycle_fast">Yalidine clock</button>
        <button type="button" class="pg-tab" data-sc="expired_otp">BaridiMob OTP</button>
        <button type="button" class="pg-tab" data-sc="webhook_bad_signature">bad_signature</button>
      </div>
      <div class="pg-meta">
        <code id="pg-req">POST http://127.0.0.1:4001/api/v2/checkouts</code>
        <code id="pg-hdr">X-DZ-Scenario: duplicate_webhook</code>
      </div>
      <div id="pg-clock-bar" class="pg-clock-bar hidden">
        <span id="pg-clock-time">2026-01-01T09:00:00Z</span>
        <div class="pg-clock-btns">
          <button type="button" id="pg-clock-adv">${escapeHtml(copy.clockBtn)}</button>
          <button type="button" id="pg-clock-rst">${escapeHtml(copy.clockReset)}</button>
        </div>
      </div>
      <pre class="pg-code" id="pg-output"></pre>
      <div class="pg-compare" id="pg-compare">
        <div class="cmp-box cmp-bad">
          <span>${escapeHtml(copy.naiveLabel)}</span>
          <strong id="pg-naive"></strong>
        </div>
        <div class="cmp-box cmp-good">
          <span>${escapeHtml(copy.safeLabel)}</span>
          <strong id="pg-safe"></strong>
        </div>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="sec-head">
      <h2>${escapeHtml(copy.providersTitle)}</h2>
      <p>${escapeHtml(copy.providersSub)}</p>
    </div>
    <div class="prov-grid">${providersHtml}</div>
    <div class="honesty-bar">
      <span>${escapeHtml(copy.scaffoldNote)}</span>
      <a href="${prefix}SPEC_STATUS.html">${escapeHtml(copy.ctaSpec)} &rarr;</a>
    </div>
  </section>

  <section class="section" id="quickstart">
    <div class="sec-head">
      <h2>${escapeHtml(copy.quickstartTitle)}</h2>
    </div>
    <div class="qs-box">
      <div class="qs-tabs" role="tablist" aria-label="Quick start stack">
        <button type="button" class="qs-tab is-active" data-qs="cli">Node / CLI</button>
        <button type="button" class="qs-tab" data-qs="docker">Docker Compose</button>
        <button type="button" class="qs-tab" data-qs="ts">TypeScript</button>
        <button type="button" class="qs-tab" data-qs="php">PHP / Laravel</button>
        <button type="button" class="qs-tab" data-qs="py">Python</button>
      </div>
      <div class="qs-panel" data-qs-panel="cli"><pre><code class="language-bash">npm install
npm run build
npx dz-sandbox start
# Dashboard: http://127.0.0.1:4000</code></pre></div>
      <div class="qs-panel hidden" data-qs-panel="docker"><pre><code class="language-bash">docker compose up
# Exposes 4000 (Control UI), 4001 (Chargily), 4002 (SATIM), 4003 (Yalidine), 4004 (BaridiMob)</code></pre></div>
      <div class="qs-panel hidden" data-qs-panel="ts"><pre><code class="language-ts">import { createSandboxClient } from '@dz-sandbox/client';

const sandbox = createSandboxClient({ controlUrl: 'http://127.0.0.1:4000' });
await sandbox.reset();
await sandbox.scenario('chargily', 'duplicate_webhook');
const hooks = await sandbox.waitForWebhook({ provider: 'chargily', count: 2 });
await sandbox.clock.advance('2h');</code></pre></div>
      <div class="qs-panel hidden" data-qs-panel="php"><pre><code class="language-php">use DzSandbox\SandboxClient;

$sandbox = new SandboxClient('http://127.0.0.1:4000');
$sandbox->reset();
$sandbox->scenario('baridimob', 'expired_otp');
$hooks = $sandbox->waitForWebhook(provider: 'chargily', count: 2);</code></pre></div>
      <div class="qs-panel hidden" data-qs-panel="py"><pre><code class="language-python">from dz_sandbox import SandboxClient

sandbox = SandboxClient("http://127.0.0.1:4000")
sandbox.reset()
sandbox.scenario("satim", "declined")
sandbox.clock_advance("2h")</code></pre></div>
    </div>
  </section>

  <section class="section">
    <div class="sec-head">
      <h2>${escapeHtml(copy.precedenceTitle)}</h2>
    </div>
    <div class="prec-grid">${precHtml}</div>
  </section>

  <section class="section">
    <div class="sec-head">
      <h2>${escapeHtml(copy.guidesTitle)}</h2>
    </div>
    <div class="guides-grid">${guidesHtml}</div>
  </section>

  <section class="section">
    <details class="appendix">
      <summary>${escapeHtml(copy.docsAppendixTitle)}</summary>
      <div class="article-body appendix-inner">${bodyHtml}</div>
    </details>
  </section>
  `;
}

function renderLayout({ title, lang, dir, relHtmlPath, bodyHtml, headings = [], isLanding = false }) {
  const depth = relHtmlPath.includes("/") ? relHtmlPath.split("/").length - 1 : 0;
  const prefix = depth === 0 ? "./" : "../".repeat(depth);
  const copy = getUiCopy(lang);

  const tocItems = headings
    .filter((h) => h.level === 2 || h.level === 3)
    .map(
      (h) =>
        `<a class="toc-link toc-l${h.level}" href="#${escapeHtml(h.id)}">${escapeHtml(h.text)}</a>`
    )
    .join("");

  const mainContent = isLanding
    ? renderLandingBody({ lang, copy, bodyHtml, prefix })
    : `<div class="doc-grid">
        <article class="doc-article">
          <div class="breadcrumb">
            <a href="${prefix}index.html">${escapeHtml(copy.homeLabel)}</a>
            <span aria-hidden="true">/</span>
            <span>${escapeHtml(title)}</span>
          </div>
          <div class="article-body">${bodyHtml}</div>
        </article>
        ${
          tocItems
            ? `<aside class="toc-sidebar" aria-label="${escapeHtml(copy.tocTitle)}">
                <div class="toc-title">${escapeHtml(copy.tocTitle)}</div>
                <nav class="toc-nav">${tocItems}</nav>
              </aside>`
            : ""
        }
      </div>`;

  const playgroundData = JSON.stringify({
    lang,
    scenarios: {
      duplicate_webhook: {
        status: "200 OK · 2x Webhooks",
        statusKind: "warn",
        req: "POST http://127.0.0.1:4001/pay/chargily/chk_27de00/action",
        hdr: "X-DZ-Scenario: duplicate_webhook",
        output: JSON.stringify(
          {
            deliveries: [
              { attempt: 1, event: "checkout.paid", id: "evt_91a8f2", signature: "hmac_sha256_valid" },
              { attempt: 2, event: "checkout.paid", id: "evt_91a8f2", signature: "hmac_sha256_valid" },
            ],
          },
          null,
          2
        ),
        naive:
          lang === "ar"
            ? "شحن الطلب مرتين (fulfillments = 2)"
            : lang === "fr"
              ? "Commande expédiée 2 fois (BUG)"
              : "Order shipped twice (fulfillments = 2)",
        safe:
          lang === "ar"
            ? "تجاهل التكرار بمعرّف event.id (fulfillments = 1)"
            : lang === "fr"
              ? "Doublon ignoré via event.id (fulfillments = 1)"
              : "Deduplicated by event.id (fulfillments = 1)",
      },
      declined: {
        status: "200 · actionCode 116",
        statusKind: "bad",
        req: "GET http://127.0.0.1:4002/payment/rest/confirmOrder.do?orderId=435af6...",
        hdr: "Card: 4000000000000002 (declined) · amount: 250000 centimes",
        output: JSON.stringify(
          {
            errorCode: 0,
            orderStatus: 6,
            actionCode: 116,
            actionCodeDescription: "Transaction declined by issuer (simulated)",
            amount: 250000,
            currency: "012",
          },
          null,
          2
        ),
        naive:
          lang === "ar"
            ? "يفحص errorCode === 0 فقط ويحسب الدفع ناجحاً!"
            : lang === "fr"
              ? "Vérifie errorCode === 0 seul et valide la commande !"
              : "Checks errorCode === 0 only and marks order paid!",
        safe:
          lang === "ar"
            ? "يتحقق من orderStatus === 2 و actionCode === 0 معاً"
            : lang === "fr"
              ? "Vérifie orderStatus === 2 ET actionCode === 0"
              : "Verifies orderStatus === 2 AND actionCode === 0",
      },
      lifecycle_fast: {
        status: "VirtualClock Active",
        statusKind: "info",
        req: "GET http://127.0.0.1:4003/v1/parcels/yal-265970",
        hdr: "X-DZ-Scenario: lifecycle_fast · Oran (31)",
        clock: true,
        steps: [
          { time: "2026-01-01T09:00:00Z", status: "En préparation", status_id: 1, center: "Agence Alger" },
          { time: "2026-01-01T09:05:00Z", status: "Expédié", status_id: 2, center: "Hub Alger" },
          { time: "2026-01-01T09:10:00Z", status: "En cours de livraison", status_id: 3, center: "Agence Oran" },
          { time: "2026-01-01T09:15:00Z", status: "Livré", status_id: 4, center: "Agence Oran" },
        ],
        naive:
          lang === "ar"
            ? "انتظار 24 ساعة حقيقية لاختبار تتبع الطرود"
            : lang === "fr"
              ? "Attendre 24h réelles pour tester le suivi colis"
              : "Waiting 24 real hours to test parcel status transitions",
        safe:
          lang === "ar"
            ? "محاكاة دورة التسليم الكاملة في 5 ميلي ثانية عبر clock.advance()"
            : lang === "fr"
              ? "Cycle complet simulé en 5 ms via clock.advance()"
              : "Full multi-day lifecycle tested in 5ms via clock.advance()",
      },
      expired_otp: {
        status: "200 · result 110",
        statusKind: "bad",
        req: "POST http://127.0.0.1:4004/mobilebank/service/transferExec",
        hdr: "X-DZ-Scenario: expired_otp · OTP: 123456",
        output: JSON.stringify(
          {
            result: 110,
            error: "EXPIRED_CONFIRMATION_CODE",
            note: "Transfer rejected; balance untouched (45,000 DZD)",
          },
          null,
          2
        ),
        naive:
          lang === "ar"
            ? "تطبيق يفترض نجاح التحويل عند HTTP 200 دون فحص result"
            : lang === "fr"
              ? "Suppose un succès sur HTTP 200 sans lire result"
              : "Assumes HTTP 200 means success without checking result === 0",
        safe:
          lang === "ar"
            ? "يكشف result === 110 ويطلب رمز SMS OTP جديداً"
            : lang === "fr"
              ? "Détecte result === 110 et relance getOTPbySMS"
              : "Catches result === 110 and prompts SMS OTP resend",
      },
      webhook_bad_signature: {
        status: "403 Rejected",
        statusKind: "bad",
        req: "POST http://127.0.0.1:3100/webhooks/chargily",
        hdr: "signature: 0000deadbeef9a2c... (tampered)",
        output: JSON.stringify(
          {
            httpStatus: 403,
            error: "INVALID_SIGNATURE",
            verifiedWith: "crypto.timingSafeEqual(hmacSha256(rawBody, secret), sig)",
          },
          null,
          2
        ),
        naive:
          lang === "ar"
            ? "يقبل Webhook مزوّراً ويمنح المنتج مجاناً!"
            : lang === "fr"
              ? "Accepte un webhook forgé et livre gratuitement !"
              : "Accepts forged webhook and fulfills unpaid order!",
        safe:
          lang === "ar"
            ? "يرفض التوقيع المزوّر بـ 403 باستخدام timingSafeEqual"
            : lang === "fr"
              ? "Rejette la signature falsifiée (403 timingSafeEqual)"
              : "Rejects tampered HMAC digest with 403 timingSafeEqual",
      },
    },
  }).replace(/</g, "\\u003c");

  return `<!doctype html>
<html lang="${lang}" dir="${dir}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(title)} — dz-sandbox</title>
<meta name="description" content="Local deterministic sandbox simulating Algerian payment, banking, and delivery APIs (Chargily Pay v2, SATIM, Yalidine, BaridiMob)." />
<meta property="og:title" content="${escapeHtml(title)} — dz-sandbox" />
<meta property="og:description" content="Local deterministic sandbox simulating Algerian payment and delivery APIs (Chargily Pay v2, SATIM, Yalidine, BaridiMob). Test what fails offline." />
<meta property="og:type" content="website" />
<meta property="og:image" content="https://test-bit-sys.github.io/dz-sandbox/assets/banner.png" />
<meta name="twitter:card" content="summary_large_image" />
<style>
  :root {
    --bg: #f8f7f3;
    --surface: #ffffff;
    --surface-2: #f0eee7;
    --border: #dfdcd2;
    --border-strong: #cbc7ba;
    --text: #151513;
    --muted: #59574f;
    --pine: #0a6847;
    --pine-hover: #085439;
    --pine-soft: #e6f5ee;
    --pine-ink: #ffffff;
    --copper: #b84a24;
    --copper-soft: #fdf0eb;
    --cobalt: #1d4ed8;
    --cobalt-soft: #eef3ff;
    --bad-fg: #991b1b;
    --bad-bg: #fef2f2;
    --code-bg: #171917;
    --code-fg: #f3f2ec;
    --inline-code-bg: #ece9e0;
    --shadow: 0 1px 3px rgba(21, 21, 19, 0.05);
  }
  body[data-theme="dark"] {
    --bg: #0f1110;
    --surface: #171a18;
    --surface-2: #202421;
    --border: #2c312d;
    --border-strong: #3d443f;
    --text: #f3f2ec;
    --muted: #a6a49b;
    --pine: #22c58b;
    --pine-hover: #34d399;
    --pine-soft: #12291f;
    --pine-ink: #041f14;
    --copper: #f59e0b;
    --copper-soft: #2a200e;
    --cobalt: #60a5fa;
    --cobalt-soft: #14223b;
    --bad-fg: #fca5a5;
    --bad-bg: #2c1415;
    --code-bg: #0a0c0b;
    --code-fg: #f3f2ec;
    --inline-code-bg: #232824;
    --shadow: 0 2px 10px rgba(0, 0, 0, 0.3);
  }
  * { box-sizing: border-box; }
  html { scroll-behavior: smooth; }
  body {
    margin: 0;
    font-family: system-ui, -apple-system, "Segoe UI", Tahoma, sans-serif;
    background: var(--bg);
    color: var(--text);
    line-height: 1.65;
    min-height: 100vh;
    display: flex;
    flex-direction: column;
  }
  a { color: var(--pine); text-decoration: none; }
  a:hover { text-decoration: underline; }
  button, input { font: inherit; }
  :focus-visible { outline: 2px solid var(--pine); outline-offset: 2px; }

  /* Header */
  header {
    background: var(--surface);
    border-bottom: 1px solid var(--border);
    position: sticky;
    top: 0;
    z-index: 40;
  }
  .nav-inner {
    max-width: 1220px;
    margin: 0 auto;
    padding: 0.78rem 1.5rem;
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem 1.25rem;
    align-items: center;
    justify-content: space-between;
  }
  .brand {
    display: inline-flex;
    align-items: center;
    gap: 0.6rem;
    font-weight: 800;
    color: var(--text);
    font-size: 1.05rem;
    letter-spacing: -0.02em;
  }
  .brand:hover { text-decoration: none; }
  .brand-mark {
    width: 28px;
    height: 28px;
    border-radius: 7px;
    background: var(--pine);
    color: var(--pine-ink);
    display: grid;
    place-items: center;
  }
  .primary-nav {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 0.9rem;
    align-items: center;
  }
  .primary-nav a {
    color: var(--muted);
    font-size: 0.9rem;
    font-weight: 600;
  }
  .primary-nav a:hover { color: var(--text); text-decoration: none; }
  .header-tools {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    flex-wrap: wrap;
  }
  .lang-pill {
    color: var(--text);
    background: var(--surface-2);
    border: 1px solid var(--border);
    border-radius: 7px;
    padding: 0.28rem 0.6rem;
    font-size: 0.8rem;
    font-weight: 600;
  }
  .lang-pill:hover { border-color: var(--border-strong); text-decoration: none; }
  .lang-pill.is-current { background: var(--pine); color: var(--pine-ink); border-color: transparent; }
  .icon-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.35rem;
    background: var(--surface-2);
    color: var(--text);
    border: 1px solid var(--border);
    border-radius: 7px;
    padding: 0.3rem 0.65rem;
    font-size: 0.8rem;
    font-weight: 600;
    cursor: pointer;
  }
  .icon-btn:hover { border-color: var(--border-strong); }
  .gh-link {
    background: var(--text);
    color: var(--bg);
    border-color: transparent;
  }
  .gh-link:hover { opacity: 0.9; text-decoration: none; }

  /* Search Bar */
  .search-bar-wrap {
    max-width: 1220px;
    width: 100%;
    margin: 0.9rem auto 0;
    padding: 0 1.5rem;
    position: relative;
  }
  .search-input-box { position: relative; }
  #docs-search {
    width: 100%;
    padding: 0.62rem 3rem 0.62rem 0.95rem;
    border-radius: 9px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    font-size: 0.92rem;
    box-shadow: var(--shadow);
  }
  [dir="rtl"] #docs-search { padding: 0.62rem 0.95rem 0.62rem 3rem; }
  .search-kbd {
    position: absolute;
    inset-inline-end: 0.75rem;
    top: 50%;
    transform: translateY(-50%);
    background: var(--surface-2);
    border: 1px solid var(--border);
    border-radius: 5px;
    padding: 0.08rem 0.42rem;
    font-size: 0.74rem;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    color: var(--muted);
    pointer-events: none;
  }
  #search-results {
    margin-top: 0.45rem;
    background: var(--surface);
    border: 1px solid var(--border-strong);
    border-radius: 10px;
    padding: 0.45rem;
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.12);
    display: none;
  }
  #search-results a {
    display: block;
    padding: 0.55rem 0.75rem;
    border-radius: 7px;
    color: var(--text);
    text-decoration: none;
  }
  #search-results a:hover { background: var(--surface-2); }
  #search-results small { color: var(--muted); display: block; font-size: 0.8rem; margin-top: 2px; }

  /* Main Container */
  main {
    max-width: 1220px;
    width: 100%;
    margin: 1.4rem auto 3.5rem;
    padding: 0 1.5rem;
    flex: 1;
  }

  /* Landing Hero */
  .hero {
    display: grid;
    grid-template-columns: minmax(0, 1.02fr) minmax(0, 1.08fr);
    gap: 2.2rem;
    align-items: start;
    padding: 1.5rem 0 2.2rem;
    border-bottom: 1px solid var(--border);
  }
  .eyebrow {
    display: inline-flex;
    align-items: center;
    padding: 0.25rem 0.7rem;
    border-radius: 999px;
    background: var(--pine-soft);
    color: var(--pine);
    font-size: 0.78rem;
    font-weight: 700;
    margin-bottom: 1rem;
  }
  .hero h1 {
    margin: 0 0 0.9rem;
    font-size: clamp(1.95rem, 3.6vw, 2.85rem);
    line-height: 1.15;
    letter-spacing: -0.025em;
    font-weight: 800;
  }
  .hero-sub {
    margin: 0 0 1.35rem;
    color: var(--muted);
    font-size: 1.02rem;
    max-width: 56ch;
  }
  .hero-cmd {
    display: inline-flex;
    align-items: center;
    gap: 0.75rem;
    background: var(--code-bg);
    color: var(--code-fg);
    border: 1px solid var(--border-strong);
    border-radius: 9px;
    padding: 0.45rem 0.55rem 0.45rem 0.95rem;
    margin-bottom: 1.15rem;
    direction: ltr;
  }
  .hero-cmd code {
    background: transparent;
    color: var(--code-fg);
    padding: 0;
    font-size: 0.9rem;
    border: none;
  }
  .cmd-copy-btn {
    background: rgba(255, 255, 255, 0.12);
    color: #ffffff;
    border: 1px solid rgba(255, 255, 255, 0.18);
    border-radius: 6px;
    padding: 0.25rem 0.65rem;
    font-size: 0.76rem;
    font-weight: 600;
    cursor: pointer;
  }
  .cmd-copy-btn:hover { background: rgba(255, 255, 255, 0.2); }
  .hero-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.65rem;
    margin-bottom: 1.65rem;
  }
  .cta-primary {
    display: inline-flex;
    align-items: center;
    background: var(--pine);
    color: var(--pine-ink);
    padding: 0.62rem 1.2rem;
    border-radius: 8px;
    font-weight: 700;
    font-size: 0.92rem;
  }
  .cta-primary:hover { background: var(--pine-hover); text-decoration: none; }
  .cta-secondary {
    display: inline-flex;
    align-items: center;
    background: var(--surface);
    color: var(--text);
    border: 1px solid var(--border-strong);
    padding: 0.62rem 1.2rem;
    border-radius: 8px;
    font-weight: 700;
    font-size: 0.92rem;
  }
  .cta-secondary:hover { background: var(--surface-2); text-decoration: none; }

  .stats-strip {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 0.75rem;
    padding-top: 1.25rem;
    border-top: 1px solid var(--border);
  }
  .stat-item { display: flex; flex-direction: column; gap: 2px; }
  .stat-val { font-size: 1.35rem; font-weight: 800; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
  .stat-lbl { font-size: 0.78rem; color: var(--muted); line-height: 1.3; }

  /* Interactive Playground */
  .playground {
    background: var(--surface);
    border: 1px solid var(--border-strong);
    border-radius: 14px;
    padding: 1.15rem;
    box-shadow: 0 12px 30px rgba(21, 21, 19, 0.06);
  }
  .pg-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 0.75rem;
    margin-bottom: 0.85rem;
  }
  .pg-head strong { display: block; font-size: 0.98rem; }
  .pg-head p { margin: 2px 0 0; font-size: 0.82rem; color: var(--muted); }
  .pg-status {
    padding: 0.2rem 0.6rem;
    border-radius: 999px;
    font-size: 0.75rem;
    font-weight: 700;
    white-space: nowrap;
    background: var(--copper-soft);
    color: var(--copper);
    direction: ltr;
  }
  .pg-status.kind-bad { background: var(--bad-bg); color: var(--bad-fg); }
  .pg-status.kind-info { background: var(--cobalt-soft); color: var(--cobalt); }
  .pg-tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3rem;
    margin-bottom: 0.85rem;
  }
  .pg-tab {
    background: var(--surface-2);
    color: var(--text);
    border: 1px solid var(--border);
    border-radius: 7px;
    padding: 0.26rem 0.5rem;
    font-size: 0.72rem;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-weight: 600;
    cursor: pointer;
  }
  .pg-tab.is-active {
    background: var(--pine);
    color: var(--pine-ink);
    border-color: transparent;
  }
  .pg-meta {
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
    margin-bottom: 0.65rem;
    direction: ltr;
    text-align: left;
  }
  .pg-meta code {
    font-size: 0.76rem;
    background: var(--surface-2);
    color: var(--text);
    padding: 0.25rem 0.55rem;
    border-radius: 6px;
    overflow-x: auto;
  }
  .pg-clock-bar {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 0.5rem;
    padding: 0.5rem 0.7rem;
    background: var(--cobalt-soft);
    border: 1px solid var(--border);
    border-radius: 8px;
    margin-bottom: 0.65rem;
  }
  .pg-clock-bar span {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.8rem;
    font-weight: 700;
    color: var(--cobalt);
    direction: ltr;
  }
  .pg-clock-btns { display: flex; gap: 0.35rem; }
  .pg-clock-btns button {
    background: var(--cobalt);
    color: #ffffff;
    border: none;
    border-radius: 6px;
    padding: 0.28rem 0.65rem;
    font-size: 0.76rem;
    font-weight: 600;
    cursor: pointer;
  }
  .pg-clock-btns button:last-child { background: var(--surface); color: var(--text); border: 1px solid var(--border-strong); }
  .pg-code {
    margin: 0 0 0.75rem;
    padding: 0.85rem 1rem;
    background: var(--code-bg);
    color: var(--code-fg);
    border-radius: 9px;
    font-size: 0.79rem;
    line-height: 1.5;
    overflow-x: auto;
    direction: ltr;
    text-align: left;
  }
  .pg-compare {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.6rem;
  }
  .cmp-box {
    padding: 0.65rem 0.75rem;
    border-radius: 8px;
    border: 1px solid var(--border);
    font-size: 0.8rem;
  }
  .cmp-box span { display: block; font-size: 0.73rem; font-weight: 700; margin-bottom: 3px; }
  .cmp-box strong { display: block; font-size: 0.82rem; line-height: 1.35; }
  .cmp-bad { background: var(--bad-bg); color: var(--bad-fg); }
  .cmp-good { background: var(--pine-soft); color: var(--pine); }

  /* Sections */
  .section { padding: 2.2rem 0 0; }
  .sec-head { margin-bottom: 1.15rem; }
  .sec-head h2 { margin: 0 0 0.3rem; font-size: 1.45rem; letter-spacing: -0.02em; }
  .sec-head p { margin: 0; color: var(--muted); font-size: 0.94rem; }

  .prov-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
    gap: 1rem;
  }
  .prov-card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 1.15rem;
    box-shadow: var(--shadow);
  }
  .prov-top { display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem; }
  .prov-port { margin-bottom: 0.6rem; direction: ltr; text-align: start; }
  .prov-port code { font-size: 0.78rem; }
  .prov-card p { margin: 0; font-size: 0.88rem; color: var(--muted); }

  .pill {
    font-size: 0.72rem;
    font-weight: 700;
    padding: 0.18rem 0.55rem;
    border-radius: 999px;
    white-space: nowrap;
  }
  .pill-ok { background: var(--pine-soft); color: var(--pine); }
  .pill-warn { background: var(--copper-soft); color: var(--copper); }
  .pill-info { background: var(--cobalt-soft); color: var(--cobalt); }

  .honesty-bar {
    margin-top: 0.9rem;
    padding: 0.85rem 1.1rem;
    background: var(--surface-2);
    border: 1px solid var(--border);
    border-radius: 10px;
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 0.75rem;
    font-size: 0.86rem;
    color: var(--muted);
  }
  .honesty-bar a { font-weight: 700; white-space: nowrap; }

  /* Quick Start Tabs */
  .qs-box {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 1rem 1.15rem;
    box-shadow: var(--shadow);
  }
  .qs-tabs { display: flex; flex-wrap: wrap; gap: 0.4rem; margin-bottom: 0.85rem; }
  .qs-tab {
    background: var(--surface-2);
    color: var(--text);
    border: 1px solid var(--border);
    border-radius: 7px;
    padding: 0.36rem 0.8rem;
    font-size: 0.84rem;
    font-weight: 600;
    cursor: pointer;
  }
  .qs-tab.is-active { background: var(--pine); color: var(--pine-ink); border-color: transparent; }

  /* Precedence Strip */
  .prec-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
    gap: 0.8rem;
  }
  .prec-step {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 0.95rem;
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
  }
  .prec-num {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.74rem;
    font-weight: 800;
    color: var(--pine);
  }
  .prec-step code { font-size: 0.78rem; align-self: flex-start; }

  /* Guides Grid */
  .guides-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
    gap: 0.95rem;
  }
  .guide-card {
    display: block;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 1.1rem;
    color: var(--text);
    box-shadow: var(--shadow);
    transition: border-color 0.14s ease, transform 0.14s ease;
  }
  .guide-card:hover { border-color: var(--pine); text-decoration: none; transform: translateY(-1px); }
  .guide-tag {
    display: inline-block;
    font-size: 0.72rem;
    font-weight: 700;
    color: var(--pine);
    background: var(--pine-soft);
    padding: 0.14rem 0.52rem;
    border-radius: 999px;
    margin-bottom: 0.5rem;
  }
  .guide-card strong { display: block; font-size: 0.98rem; margin-bottom: 0.3rem; }
  .guide-card p { margin: 0; font-size: 0.85rem; color: var(--muted); }

  .appendix {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 1rem 1.25rem;
  }
  .appendix summary { cursor: pointer; font-weight: 700; font-size: 0.95rem; }
  .appendix-inner { margin-top: 1rem; padding-top: 1rem; border-top: 1px solid var(--border); }

  /* Inner Docs 2-Column Layout */
  .doc-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 250px;
    gap: 1.8rem;
    align-items: start;
  }
  .doc-article {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 14px;
    padding: 1.8rem 2rem;
    box-shadow: var(--shadow);
    min-width: 0;
  }
  .breadcrumb {
    display: flex;
    flex-wrap: wrap;
    gap: 0.45rem;
    font-size: 0.82rem;
    color: var(--muted);
    margin-bottom: 1rem;
  }
  .toc-sidebar {
    position: sticky;
    top: 4.5rem;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 1rem;
  }
  .toc-title {
    font-size: 0.78rem;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--muted);
    margin-bottom: 0.65rem;
  }
  .toc-nav { display: flex; flex-direction: column; gap: 0.35rem; }
  .toc-link { font-size: 0.83rem; color: var(--muted); line-height: 1.35; }
  .toc-link:hover { color: var(--pine); text-decoration: none; }
  .toc-l3 { padding-inline-start: 0.85rem; font-size: 0.79rem; }

  /* Typography & Code Blocks */
  .article-body h1 { margin-top: 0; font-size: 1.85rem; letter-spacing: -0.02em; }
  .article-body h2 { margin-top: 1.8rem; padding-bottom: 0.35rem; border-bottom: 1px solid var(--border); font-size: 1.32rem; }
  .article-body h3 { margin-top: 1.35rem; font-size: 1.08rem; }
  .article-body p, .article-body li { max-width: 78ch; }
  .article-body hr { border: none; border-top: 1px solid var(--border); margin: 1.5rem 0; }
  code {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    background: var(--inline-code-bg);
    color: var(--text);
    padding: 0.12rem 0.38rem;
    border-radius: 5px;
    font-size: 0.87em;
    direction: ltr;
  }
  .code-container { position: relative; margin: 1rem 0; }
  .code-container pre { margin: 0; }
  pre {
    background: var(--code-bg);
    color: var(--code-fg);
    border: 1px solid var(--border);
    border-radius: 9px;
    padding: 0.95rem 1.05rem;
    overflow-x: auto;
    direction: ltr;
    text-align: left;
    font-size: 0.85rem;
    line-height: 1.55;
  }
  pre code { background: transparent; color: var(--code-fg); padding: 0; font-size: inherit; }
  .copy-btn {
    position: absolute;
    top: 0.5rem;
    right: 0.5rem;
    background: rgba(255, 255, 255, 0.1);
    border: 1px solid rgba(255, 255, 255, 0.16);
    color: #e5e7eb;
    border-radius: 6px;
    padding: 0.22rem 0.58rem;
    font-size: 0.74rem;
    font-weight: 600;
    cursor: pointer;
    z-index: 5;
  }
  .copy-btn:hover { background: rgba(255, 255, 255, 0.18); color: #ffffff; }
  .copy-btn.copied { background: var(--pine); border-color: transparent; color: var(--pine-ink); }
  [dir="rtl"] .copy-btn { right: auto; left: 0.5rem; }
  blockquote {
    border-inline-start: 4px solid var(--pine);
    background: var(--pine-soft);
    margin: 1rem 0;
    padding: 0.75rem 1rem;
    border-radius: 8px;
  }
  .table-wrap { overflow-x: auto; margin: 1rem 0; }
  table { border-collapse: collapse; width: 100%; font-size: 0.88rem; }
  th, td { border: 1px solid var(--border); padding: 0.55rem 0.75rem; text-align: start; }
  th { background: var(--surface-2); font-weight: 700; }
  .hidden { display: none !important; }

  footer {
    max-width: 1220px;
    width: 100%;
    margin: 0 auto;
    padding: 1.35rem 1.5rem 2.2rem;
    border-top: 1px solid var(--border);
    color: var(--muted);
    font-size: 0.83rem;
  }

  @media (max-width: 960px) {
    .hero { grid-template-columns: 1fr; }
    .doc-grid { grid-template-columns: 1fr; }
    .toc-sidebar { display: none; }
  }
  @media (max-width: 640px) {
    .stats-strip { grid-template-columns: repeat(2, 1fr); }
    .pg-compare { grid-template-columns: 1fr; }
    .doc-article { padding: 1.25rem; }
  }
</style>
</head>
<body data-theme="light">
<header>
  <div class="nav-inner">
    <a class="brand" href="${prefix}index.html">
      <span class="brand-mark" aria-hidden="true">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 2L2 7l10 5 10-5-10-5z"/>
          <path d="M2 17l10 5 10-5"/>
          <path d="M2 12l10 5 10-5"/>
        </svg>
      </span>
      <span>dz-sandbox</span>
    </a>
    <nav class="primary-nav" aria-label="Primary documentation navigation">
      <a href="${prefix}SPEC_STATUS.html">${escapeHtml(copy.spec)}</a>
      <a href="${prefix}scenarios.html">${escapeHtml(copy.scenarios)}</a>
      <a href="${prefix}guides/common-integration-bugs.html">${escapeHtml(copy.bugs)}</a>
      <a href="${prefix}architecture.html">${escapeHtml(copy.arch)}</a>
      <a href="${prefix}CONTRIBUTING-FIXTURES.html">${escapeHtml(copy.fixtures)}</a>
      <a href="${prefix}THREAT_MODEL.html">${escapeHtml(copy.threat)}</a>
    </nav>
    <div class="header-tools" aria-label="Language and display controls">
      <a class="lang-pill${lang === "ar" ? " is-current" : ""}" href="${prefix}index.ar.html" hreflang="ar">العربية</a>
      <a class="lang-pill${lang === "fr" ? " is-current" : ""}" href="${prefix}index.fr.html" hreflang="fr">FR</a>
      <a class="lang-pill${lang === "en" ? " is-current" : ""}" href="${prefix}index.en.html" hreflang="en">EN</a>
      <button type="button" class="icon-btn" id="docs-theme-toggle" aria-label="${escapeHtml(copy.themeLabel)}">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>
        </svg>
      </button>
      <a href="https://github.com/test-bit-sys/dz-sandbox" target="_blank" rel="noopener noreferrer" class="icon-btn gh-link">GitHub</a>
    </div>
  </div>
</header>
<div class="search-bar-wrap">
  <div class="search-input-box">
    <input id="docs-search" type="search" placeholder="${escapeHtml(copy.searchPlaceholder)}" aria-label="${escapeHtml(copy.searchPlaceholder)}" />
    <kbd class="search-kbd">/</kbd>
  </div>
  <div id="search-results" role="region" aria-live="polite"></div>
</div>
<main>
  ${mainContent}
</main>
<footer>
  ${escapeHtml(copy.footerText)}
</footer>
<script src="${prefix}search-index.js"></script>
<script>
(function () {
  var savedTheme = null;
  try { savedTheme = localStorage.getItem("dz_docs_theme"); } catch (e) {}
  if (savedTheme === "dark" || savedTheme === "light") {
    document.body.setAttribute("data-theme", savedTheme);
  }
  var themeBtn = document.getElementById("docs-theme-toggle");
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var next = document.body.getAttribute("data-theme") === "dark" ? "light" : "dark";
      document.body.setAttribute("data-theme", next);
      try { localStorage.setItem("dz_docs_theme", next); } catch (e) {}
    });
  }

  var input = document.getElementById("docs-search");
  var box = document.getElementById("search-results");
  var prefix = ${JSON.stringify(prefix)};
  var noResultsText = ${JSON.stringify(copy.noResults)};
  var copyLabel = ${JSON.stringify(copy.copy)};
  var copiedLabel = ${JSON.stringify(copy.copied)};

  function escHtml(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  if (input && box) {
    input.addEventListener("input", function () {
      var q = (input.value || "").trim().toLowerCase();
      if (!q) { box.style.display = "none"; box.innerHTML = ""; return; }
      var items = Array.isArray(window.__DZ_SEARCH_INDEX__) ? window.__DZ_SEARCH_INDEX__ : [];
      var hits = items.filter(function (entry) {
        return (entry.title + " " + entry.path + " " + entry.body).toLowerCase().indexOf(q) !== -1;
      }).slice(0, 10);
      box.style.display = "block";
      if (!hits.length) {
        box.innerHTML = "<div style='padding:0.55rem 0.75rem;color:var(--muted)'>" + escHtml(noResultsText) + "</div>";
        return;
      }
      box.innerHTML = hits.map(function (hit) {
        return "<a href='" + escHtml(prefix + hit.path) + "'><strong>" +
          escHtml(hit.title) + "</strong><small>" +
          escHtml(hit.path) + " — " + escHtml(hit.excerpt) + "</small></a>";
      }).join("");
    });

    window.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && box.style.display === "block") {
        box.style.display = "none";
        input.blur();
      } else if (e.key === "/" && document.activeElement !== input && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) {
        e.preventDefault();
        input.focus();
        input.select();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        input.focus();
        input.select();
      }
    });
  }

  // Interactive landing playground
  var pg = document.getElementById("interactive-playground");
  if (pg) {
    var PG_DATA = ${playgroundData};
    var activeSc = "duplicate_webhook";
    var clockIdx = 0;

    function renderPg() {
      var sc = PG_DATA.scenarios[activeSc];
      if (!sc) return;
      var statusEl = document.getElementById("pg-status");
      statusEl.textContent = sc.status;
      statusEl.className = "pg-status" + (sc.statusKind ? " kind-" + sc.statusKind : "");
      document.getElementById("pg-req").textContent = sc.req;
      document.getElementById("pg-hdr").textContent = sc.hdr;
      document.getElementById("pg-naive").textContent = sc.naive;
      document.getElementById("pg-safe").textContent = sc.safe;

      var clockBar = document.getElementById("pg-clock-bar");
      if (sc.clock && sc.steps) {
        clockBar.classList.remove("hidden");
        var step = sc.steps[clockIdx] || sc.steps[0];
        document.getElementById("pg-clock-time").textContent = step.time;
        document.getElementById("pg-output").textContent = JSON.stringify({
          tracking: "yal-265970",
          to_wilaya_name: "Oran",
          status: step.status,
          status_id: step.status_id,
          center_name: step.center,
          updated_at: step.time,
          step: (clockIdx + 1) + " / " + sc.steps.length
        }, null, 2);
      } else {
        clockBar.classList.add("hidden");
        document.getElementById("pg-output").textContent = sc.output;
      }
    }

    pg.querySelectorAll(".pg-tab").forEach(function (tab) {
      tab.addEventListener("click", function () {
        pg.querySelectorAll(".pg-tab").forEach(function (t) { t.classList.remove("is-active"); });
        tab.classList.add("is-active");
        activeSc = tab.getAttribute("data-sc");
        clockIdx = 0;
        renderPg();
      });
    });

    var advBtn = document.getElementById("pg-clock-adv");
    var rstBtn = document.getElementById("pg-clock-rst");
    if (advBtn) {
      advBtn.addEventListener("click", function () {
        var steps = PG_DATA.scenarios.lifecycle_fast.steps;
        clockIdx = Math.min(steps.length - 1, clockIdx + 1);
        renderPg();
      });
    }
    if (rstBtn) {
      rstBtn.addEventListener("click", function () {
        clockIdx = 0;
        renderPg();
      });
    }
    renderPg();
  }

  // Quick start code tabs
  document.querySelectorAll(".qs-tab").forEach(function (tab) {
    tab.addEventListener("click", function () {
      var target = tab.getAttribute("data-qs");
      document.querySelectorAll(".qs-tab").forEach(function (t) { t.classList.remove("is-active"); });
      tab.classList.add("is-active");
      document.querySelectorAll(".qs-panel").forEach(function (panel) {
        panel.classList.toggle("hidden", panel.getAttribute("data-qs-panel") !== target);
      });
    });
  });

  // Hero command copy button
  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var text = btn.getAttribute("data-copy") || "";
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          var prev = btn.textContent;
          btn.textContent = copiedLabel;
          setTimeout(function () { btn.textContent = prev; }, 1600);
        });
      }
    });
  });

  // One-click copy button for markdown code blocks (excluding playground output)
  document.querySelectorAll("pre:not(.pg-code)").forEach(function (pre) {
    var wrapper = document.createElement("div");
    wrapper.className = "code-container";
    pre.parentNode.insertBefore(wrapper, pre);
    wrapper.appendChild(pre);

    var btn = document.createElement("button");
    btn.className = "copy-btn";
    btn.type = "button";
    btn.textContent = copyLabel;
    btn.setAttribute("aria-label", copyLabel);
    btn.addEventListener("click", function () {
      var code = pre.querySelector("code") || pre;
      var text = code.innerText || code.textContent || "";
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          btn.textContent = copiedLabel;
          btn.classList.add("copied");
          setTimeout(function () {
            btn.textContent = copyLabel;
            btn.classList.remove("copied");
          }, 1800);
        });
      }
    });
    wrapper.appendChild(btn);
  });
})();
</script>
</body>
</html>
`;
}

function buildSite() {
  const mdFiles = collectMarkdownFiles(DOCS_DIR);
  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const searchIndex = [];
  const generatedHtmlPaths = [];

  for (const file of mdFiles) {
    const md = fs.readFileSync(file.absPath, "utf8");
    const parsed = markdownToHtml(md);
    const { lang, dir } = detectLanguage(file.relPath);
    const relHtmlPath = file.relPath.replace(/\.md$/, ".html");
    const outPath = path.join(OUT_DIR, relHtmlPath);
    const isLanding =
      relHtmlPath === "index.ar.html" ||
      relHtmlPath === "index.fr.html" ||
      relHtmlPath === "index.en.html";

    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    const fullHtml = renderLayout({
      title: parsed.title,
      lang,
      dir,
      relHtmlPath,
      bodyHtml: parsed.html,
      headings: parsed.headings,
      isLanding,
    });
    fs.writeFileSync(outPath, fullHtml, "utf8");
    generatedHtmlPaths.push(relHtmlPath);

    searchIndex.push({
      title: parsed.title,
      path: relHtmlPath,
      lang,
      headings: parsed.headings.map((h) => h.text),
      excerpt: parsed.plainText.slice(0, 140),
      body: parsed.plainText.slice(0, 6000),
    });
  }

  const assetsDir = path.join(DOCS_DIR, "assets");
  if (fs.existsSync(assetsDir)) {
    fs.cpSync(assetsDir, path.join(OUT_DIR, "assets"), { recursive: true });
  }

  const arIndexPath = path.join(OUT_DIR, "index.ar.html");
  if (!fs.existsSync(arIndexPath)) {
    throw new Error("Expected docs/index.ar.md to generate dist-docs/index.ar.html");
  }
  fs.copyFileSync(arIndexPath, path.join(OUT_DIR, "index.html"));
  generatedHtmlPaths.push("index.html");

  const indexJson = JSON.stringify(searchIndex, null, 2);
  fs.writeFileSync(path.join(OUT_DIR, "search-index.json"), indexJson, "utf8");
  fs.writeFileSync(
    path.join(OUT_DIR, "search-index.js"),
    `window.__DZ_SEARCH_INDEX__ = ${indexJson};\n`,
    "utf8"
  );

  return { mdFiles, generatedHtmlPaths, searchIndex };
}

function verifySite({ mdFiles, generatedHtmlPaths, searchIndex }) {
  const failures = [];

  if (generatedHtmlPaths.length < mdFiles.length + 1) {
    failures.push("Not all markdown files produced HTML output");
  }

  for (const reqFile of ["index.html", "index.ar.html", "index.fr.html", "index.en.html", "search-index.json", "search-index.js"]) {
    if (!fs.existsSync(path.join(OUT_DIR, reqFile))) {
      failures.push(`Missing required output file: ${reqFile}`);
    }
  }

  const indexHtml = fs.readFileSync(path.join(OUT_DIR, "index.html"), "utf8");
  const indexArHtml = fs.readFileSync(path.join(OUT_DIR, "index.ar.html"), "utf8");
  if (!indexHtml.includes('<html lang="ar" dir="rtl">') || !indexArHtml.includes('<html lang="ar" dir="rtl">')) {
    failures.push("Arabic default index.html / index.ar.html must declare lang=\"ar\" dir=\"rtl\"");
  }

  let linkCount = 0;
  for (const relHtml of generatedHtmlPaths) {
    const absHtml = path.join(OUT_DIR, relHtml);
    const html = fs.readFileSync(absHtml, "utf8");

    if (/<(?:script|link)\b[^>]+(?:src|href)=["']https?:\/\//i.test(html)) {
      failures.push(`External HTTP(S) asset detected in ${relHtml}`);
    }

    const hrefMatches = html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g);
    for (const match of hrefMatches) {
      const rawHref = match[1];
      if (!rawHref || rawHref.startsWith("#") || /^[a-z]+:/i.test(rawHref)) {
        continue;
      }
      linkCount++;
      const cleanHref = rawHref.split("#")[0];
      const resolved = path.resolve(path.dirname(absHtml), cleanHref);
      if (!resolved.startsWith(OUT_DIR) || !fs.existsSync(resolved)) {
        failures.push(`Broken internal link in ${relHtml}: ${rawHref} -> ${resolved}`);
      }
    }
  }

  for (const needle of ["duplicate_webhook", "contributing-fixtures", "THREAT_MODEL"]) {
    const found = searchIndex.some((entry) =>
      `${entry.title} ${entry.path} ${entry.body}`.toLowerCase().includes(needle.toLowerCase())
    );
    if (!found) {
      failures.push(`Search index missing expected query term: ${needle}`);
    }
  }

  if (failures.length > 0) {
    console.error("DOCS VERIFICATION FAILED:\n" + failures.map((f) => `- ${f}`).join("\n"));
    process.exit(1);
  }

  console.log(
    JSON.stringify({
      docsSite: "OK",
      pagesBuilt: generatedHtmlPaths.length,
      internalLinksVerified: linkCount,
      searchEntries: searchIndex.length,
      externalAssetRequests: 0,
      defaultLocale: "ar-rtl",
    })
  );
}

const result = buildSite();
if (process.argv.includes("--verify")) {
  verifySite(result);
} else {
  console.log(`Built ${result.generatedHtmlPaths.length} HTML docs pages into dist-docs/`);
}
