#!/usr/bin/env node
/**
 * Zero-dependency offline static showcase & documentation generator for dz-sandbox.
 * - Converts all Markdown files in docs/ to self-contained HTML under dist-docs/
 * - Renders bespoke interactive landing pages (AR RTL default, FR, EN) with a Workbench simulator
 * - Includes Spotlight command-palette search (/ or Ctrl+K), PowerShell/cURL/SDK quick-copy tabs,
 *   and 2-column inner docs with sticky Table of Contents
 * - Zero external scripts, stylesheets, or font CDN requests (100% offline-pure)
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
    codeTokens.push(`<code dir="ltr">${escapeHtml(code)}</code>`);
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
      searchTrigger: "بحث في التوثيق...",
      searchPlaceholder: "اكتب للبحث في السيناريوهات والأدلة والمواصفات...",
      searchHint: "اضغط Esc للإغلاق",
      noResults: "لا توجد نتائج مطابقة.",
      spec: "المواصفات",
      bugs: "أخطاء التكامل",
      fixtures: "العينات",
      scenarios: "السيناريوهات",
      threat: "الأمان",
      arch: "المعمارية",
      copy: "نسخ",
      copied: "تم النسخ",
      copyUrl: "نسخ الرابط",
      tocTitle: "في هذه الصفحة",
      homeLabel: "الرئيسية",
      themeLabel: "تبديل المظهر",
      metaLine: "الإصدار 0.1.0 · يعمل محلياً 100% دون إنترنت · رخصة MIT",
      heroTitle: "اختبر ما يفشل، لا ما ينجح فقط.",
      heroSubHtml:
        'بيئة محاكاة محلية وحتمية لبوابات الدفع والتوصيل في الجزائر — <bdi dir="ltr">Chargily Pay v2</bdi> و <bdi dir="ltr">SATIM</bdi> و <bdi dir="ltr">Yalidine</bdi> و <bdi dir="ltr">BaridiMob</bdi> — لاكتشاف أخطاء الـ <bdi dir="ltr">Webhooks</bdi> والسنتيم وانقطاع الشبكة قبل الإطلاق.',
      ctaStart: "ابدأ التشغيل المحلي",
      ctaSpec: "سجل صدق المواصفات",
      wbTitle: "معاينة تفاعلية لمحرك السيناريوهات",
      wbHint: "اختر سيناريو من القائمة الجانبية لمعاينة الاستجابة الحتمية",
      clockBtn: "تقديم 5 دقائق",
      clockReset: "إعادة ضبط",
      naiveLabel: "بدون اختبار الأعطال",
      safeLabel: "مع dz-sandbox",
      providersKicker: "خوادم المحاكاة المحلية",
      providersTitle: "أربعة مزودين بواجهات واضحة وسجل صدق تقني",
      providersSub: "كل مسار موثّق بشفافية بين ما تم التحقق منه وما زال محاكى — بلا مسارات مخترعة.",
      scaffoldNote:
        "حزمتا ZR Express و Maystro متوفرتان كهياكل صادقة تعيد 501 NOT_IMPLEMENTED_AWAITING_SPEC حتى توفر وثائق رسمية أو عينات منقّحة.",
      qsKicker: "البدء السريع والأوامر الجاهزة",
      qsTitle: "شغّل البيئة وأرسل أول طلب في ثوانٍ",
      qsSub: "اختر بيئتك المفضلة وانسخ الأوامر مباشرة لتشغيل الخوادم واختبار كل مزود.",
      precKicker: "الحتمية في كل تشغيل",
      precTitle: "خمس درجات أولوية واضحة لحل السيناريو",
      precedenceSteps: [
        { n: "01", t: "ترويسة الطلب", c: "X-DZ-Scenario" },
        { n: "02", t: "قاعدة المورد", c: "/scenario/:p/:id" },
        { n: "03", t: "تسلسل محدد", c: "sequence: [...]" },
        { n: "04", t: "افتراضي المزود", c: "/scenario/:p" },
        { n: "05", t: "المسار القياسي", c: "success / created_ok" },
      ],
      guidesKicker: "التوثيق الهندسي",
      guidesTitle: "أدلة عملية لمطوري الجزائر",
      docsAppendixTitle: "عرض المرجع النصي الكامل والروابط",
      footerText:
        "dz-sandbox — محاكي مفتوح المصدر غير رسمي؛ ليس تابعاً لـ Chargily أو SATIM أو Yalidine أو BaridiMob (بريد الجزائر). اختبر دائماً على البيئة الرسمية قبل الإنتاج.",
      metrics: [
        { k: "المزودون النشطون", v: "4 خوادم + لوحة تحكم" },
        { k: "سيناريوهات الأعطال", v: "33 سيناريو حتمي" },
        { k: "التغطية الجغرافية", v: "69 ولاية · 1,541 بلدية" },
        { k: "الاتصال الخارجي", v: "0 طلبات · 100% محلي" },
      ],
      providers: [
        {
          name: "Chargily Pay v2",
          url: "http://127.0.0.1:4001/api/v2",
          port: ":4001",
          status: "مؤكد / جزئي",
          dot: "ok",
          desc: "دورة حياة العملاء والمنتجات وعمليات الدفع، صفحة دفع مستضافة، وتوقيع HMAC-SHA256 متوافق مع SDK الرسمي.",
        },
        {
          name: "SATIM E-Payment",
          url: "http://127.0.0.1:4002/payment/rest",
          port: ":4002",
          status: "محاكاة SmartVista",
          dot: "warn",
          desc: "تسجيل الطلبات بالسنتيم (register.do)، بطاقات اختبار وهمية، آلة حالة صارمة، واسترجاع كلي وجزئي مقيد.",
        },
        {
          name: "Yalidine Express",
          url: "http://127.0.0.1:4003/v1",
          port: ":4003",
          status: "69 ولاية · 70 مركز",
          dot: "info",
          desc: "إدارة الطرود، التحقق من 1,541 بلدية ورقم هاتف جزائري، حساب الرسوم، وتتبع التسليم عبر الساعة الافتراضية.",
        },
        {
          name: "BaridiMob Banking",
          url: "http://127.0.0.1:4004/mobilebank/service",
          port: ":4004",
          status: "بنكي شخصي (محاكى)",
          dot: "warn",
          desc: "تسجيل الدخول، تأكيد SMS OTP، أرصدة ديناميكية وتحويلات RIP مع منع إعادة التنفيذ (وليست بوابة تجار).",
        },
      ],
      guides: [
        { href: "SPEC_STATUS.html", tag: "الصدق التقني", title: "سجل حالة المواصفات (SPEC_STATUS)", desc: "مراجعة دقيقة لكل مسار: ما تم التحقق منه مقابل ما هو محاكى." },
        { href: "scenarios.html", tag: "33 سيناريو", title: "كتالوج سيناريوهات الأعطال", desc: "رفض البطاقات، تكرار الإشعارات، انقطاع الاتصال، وانتهاء الـ OTP." },
        { href: "guides/common-integration-bugs.html", tag: "9 أدلة عملية", title: "أشهر أخطاء التكامل في الجزائر", desc: "الشحن المزدوج، خلط الدينار بالسنتيم في SATIM، والطرود العالقة." },
        { href: "architecture.html", tag: "المعمارية", title: "النواة الحتمية والساعة الافتراضية", desc: "بنية الحزم العشر، التخزين المزدوج SQLite/Memory، وعزل المواصفات." },
        { href: "THREAT_MODEL.html", tag: "الأمان", title: "نموذج التهديدات الأمنية", desc: "حماية SSRF على الـ Webhooks، إخفاء الأسرار، ومصادقة التوكن." },
        { href: "CAPTURE_GUIDE.html", tag: "التسجيل", title: "تسجيل العينات الحقيقية وإخفاء الأسرار", desc: "استخدام dz-sandbox record لالتقاط استجابات حقيقية بأمان تام." },
      ],
    };
  }

  if (lang === "fr") {
    return {
      searchTrigger: "Rechercher...",
      searchPlaceholder: "Rechercher scénarios, guides d'erreurs, spécifications...",
      searchHint: "Appuyez sur Esc pour fermer",
      noResults: "Aucun résultat trouvé.",
      spec: "Spécifications",
      bugs: "9 Erreurs",
      fixtures: "Fixtures",
      scenarios: "Scénarios",
      threat: "Sécurité",
      arch: "Architecture",
      copy: "Copier",
      copied: "Copié",
      copyUrl: "Copier URL",
      tocTitle: "Sur cette page",
      homeLabel: "Accueil",
      themeLabel: "Changer de thème",
      metaLine: "v0.1.0 · 100% Hors-ligne & Déterministe · Licence MIT",
      heroTitle: "Testez ce qui échoue, pas seulement ce qui réussit.",
      heroSubHtml:
        'Un environnement local déterministe simulant <bdi dir="ltr">Chargily Pay v2</bdi>, <bdi dir="ltr">SATIM</bdi>, <bdi dir="ltr">Yalidine</bdi> et <bdi dir="ltr">BaridiMob</bdi> — pour attraper les webhooks dupliqués, erreurs DZD/centimes et pannes réseau avant la production.',
      ctaStart: "Démarrer en local",
      ctaSpec: "Registre SPEC_STATUS",
      wbTitle: "Atelier interactif des scénarios",
      wbHint: "Sélectionnez un scénario à gauche pour inspecter la réponse déterministe",
      clockBtn: "Avancer horloge +5m",
      clockReset: "Réinitialiser",
      naiveLabel: "Sans test d'échec",
      safeLabel: "Avec dz-sandbox",
      providersKicker: "Services locaux simulés",
      providersTitle: "Quatre fournisseurs, transparence complète",
      providersSub: "Chaque endpoint est documenté dans SPEC_STATUS.md — aucun chemin inventé.",
      scaffoldNote:
        "ZR Express et Maystro sont fournis en squelettes honnêtes renvoyant 501 NOT_IMPLEMENTED_AWAITING_SPEC en attente de spécifications ou captures.",
      qsKicker: "Démarrage rapide & requêtes prêtes",
      qsTitle: "Lancez les serveurs et envoyez votre première requête",
      qsSub: "Copiez les commandes prêtes pour CLI, Docker, PowerShell, cURL ou nos SDKs.",
      precKicker: "Résolution déterministe",
      precTitle: "Cinq niveaux de priorité sans ambiguïté",
      precedenceSteps: [
        { n: "01", t: "En-tête HTTP", c: "X-DZ-Scenario" },
        { n: "02", t: "Par ressource", c: "/scenario/:p/:id" },
        { n: "03", t: "Séquence", c: "sequence: [...]" },
        { n: "04", t: "Défaut provider", c: "/scenario/:p" },
        { n: "05", t: "Repli standard", c: "success / created_ok" },
      ],
      guidesKicker: "Documentation d'ingénierie",
      guidesTitle: "Guides pratiques pour l'écosystème algérien",
      docsAppendixTitle: "Afficher la référence textuelle complète",
      footerText:
        "dz-sandbox — Simulateur open-source non officiel, non affilié à Chargily, SATIM, Yalidine ou BaridiMob (Algérie Poste). Testez toujours contre les bacs à sable officiels avant mise en production.",
      metrics: [
        { k: "Services actifs", v: "4 mocks + Dashboard" },
        { k: "Scénarios de panne", v: "33 modes déterministes" },
        { k: "Couverture géo", v: "69 wilayas · 1 541 communes" },
        { k: "Réseau externe", v: "0 requête · 100% local" },
      ],
      providers: [
        {
          name: "Chargily Pay v2",
          url: "http://127.0.0.1:4001/api/v2",
          port: ":4001",
          status: "Vérifié / Partiel",
          dot: "ok",
          desc: "Clients, produits, prix, checkouts, pages hébergées et webhooks HMAC-SHA256 vérifiés avec le SDK officiel.",
        },
        {
          name: "SATIM E-Payment",
          url: "http://127.0.0.1:4002/payment/rest",
          port: ":4002",
          status: "Simulé SmartVista",
          dot: "warn",
          desc: "Enregistrement en centimes (register.do), cartes fictives, machine à états stricte et remboursements bornés.",
        },
        {
          name: "Yalidine Express",
          url: "http://127.0.0.1:4003/v1",
          port: ":4003",
          status: "69 wilayas · 70 agences",
          dot: "info",
          desc: "CRUD colis, validation 1 541 communes et téléphones DZ, tarifs et cycle de vie via horloge virtuelle.",
        },
        {
          name: "BaridiMob Banking",
          url: "http://127.0.0.1:4004/mobilebank/service",
          port: ":4004",
          status: "Mobile Banking (Mock)",
          dot: "warn",
          desc: "Connexion, OTP SMS, soldes dynamiques et virements RIP anti-rejeu (non destiné au checkout marchand).",
        },
      ],
      guides: [
        { href: "SPEC_STATUS.html", tag: "Transparence", title: "Registre SPEC_STATUS", desc: "Audit endpoint par endpoint : vérifié vs simulé." },
        { href: "scenarios.html", tag: "33 Scénarios", title: "Catalogue des pannes", desc: "Cartes refusées, webhooks dupliqués, timeouts et OTP." },
        { href: "guides/common-integration-bugs.html", tag: "9 Guides", title: "Erreurs d'intégration courantes", desc: "Double expédition, DZD vs centimes et colis bloqués." },
        { href: "architecture.html", tag: "Architecture", title: "Noyau & Horloge Virtuelle", desc: "Déterminisme, double stockage SQLite/Mémoire et ports." },
        { href: "THREAT_MODEL.html", tag: "Sécurité", title: "Modèle de menaces", desc: "Protection SSRF, masquage des secrets et Bearer auth." },
        { href: "CAPTURE_GUIDE.html", tag: "Enregistrement", title: "Capturer & anonymiser", desc: "Enregistrer des échanges réels en toute sécurité via dz-sandbox record." },
      ],
    };
  }

  return {
    searchTrigger: "Search docs...",
    searchPlaceholder: "Search scenarios, bug guides, API specs...",
    searchHint: "Press Esc to close",
    noResults: "No matching documentation found.",
    spec: "Spec Status",
    bugs: "Bug Guides",
    fixtures: "Fixtures",
    scenarios: "Scenarios",
    threat: "Security",
    arch: "Architecture",
    copy: "Copy",
    copied: "Copied",
    copyUrl: "Copy URL",
    tocTitle: "On this page",
    homeLabel: "Home",
    themeLabel: "Toggle theme",
    metaLine: "v0.1.0 · 100% Offline Deterministic Runtime · MIT License",
    heroTitle: "Test what fails, not just what succeeds.",
    heroSubHtml:
      'A deterministic local sandbox simulating Algerian payment, banking, and delivery APIs — <bdi dir="ltr">Chargily Pay v2</bdi>, <bdi dir="ltr">SATIM</bdi>, <bdi dir="ltr">Yalidine</bdi>, and <bdi dir="ltr">BaridiMob</bdi> — catch duplicate webhooks, centimes mixups, and timeouts before shipping.',
    ctaStart: "Get Started Locally",
    ctaSpec: "Read Spec Honesty Ledger",
    wbTitle: "Interactive Scenario Workbench",
    wbHint: "Select any failure mode on the rail to inspect the deterministic response",
    clockBtn: "Advance Clock +5m",
    clockReset: "Reset",
    naiveLabel: "Without failure testing",
    safeLabel: "With dz-sandbox",
    providersKicker: "Local Mock Servers",
    providersTitle: "Four Algerian providers, honest specification boundaries",
    providersSub: "Every endpoint is audited in SPEC_STATUS.md — verified behavior is never blurred with simulations.",
    scaffoldNote:
      "ZR Express and Maystro ship as honest scaffolds returning 501 NOT_IMPLEMENTED_AWAITING_SPEC until official docs or sanitized captures arrive.",
    qsKicker: "Quick Start & Ready Commands",
    qsTitle: "Boot all 5 servers and run your first request in seconds",
    qsSub: "Pick your preferred shell or SDK and copy ready-to-run local requests.",
    precKicker: "Deterministic Engine",
    precTitle: "Five-level scenario resolution precedence",
    precedenceSteps: [
      { n: "01", t: "Request Header", c: "X-DZ-Scenario" },
      { n: "02", t: "Resource Binding", c: "/scenario/:p/:id" },
      { n: "03", t: "Sequence Rule", c: "sequence: [...]" },
      { n: "04", t: "Provider Default", c: "/scenario/:p" },
      { n: "05", t: "Fallback", c: "success / created_ok" },
    ],
    guidesKicker: "Engineering Reference",
    guidesTitle: "Practical guides for Algerian integrations",
    docsAppendixTitle: "View full text reference & links",
    footerText:
      "dz-sandbox — Unofficial open-source simulator, not affiliated with Chargily, SATIM, Yalidine, or BaridiMob (Algérie Poste). Always verify against official sandboxes before going live.",
    metrics: [
      { k: "Local Runtime", v: "4 mocks + Control UI" },
      { k: "Failure Catalog", v: "33 deterministic modes" },
      { k: "Geo Coverage", v: "69 wilayas · 1,541 communes" },
      { k: "External Calls", v: "0 requests · 100% offline" },
    ],
    providers: [
      {
        name: "Chargily Pay v2",
        url: "http://127.0.0.1:4001/api/v2",
        port: ":4001",
        status: "Verified / Partial",
        dot: "ok",
        desc: "Customers, products, prices, checkouts, hosted checkout & payment links, and HMAC-SHA256 webhooks verified against the official SDK.",
      },
      {
        name: "SATIM E-Payment",
        url: "http://127.0.0.1:4002/payment/rest",
        port: ":4002",
        status: "Simulated SmartVista",
        dot: "warn",
        desc: "Centimes order registration (register.do), synthetic test cards, strict order state machine, and bounded refunds.",
      },
      {
        name: "Yalidine Express",
        url: "http://127.0.0.1:4003/v1",
        port: ":4003",
        status: "69 Wilayas · 70 Centers",
        dot: "info",
        desc: "Parcel CRUD, 1,541 commune & Algerian phone validation, fee matrix, and virtual-clock delivery progression.",
      },
      {
        name: "BaridiMob Banking",
        url: "http://127.0.0.1:4004/mobilebank/service",
        port: ":4004",
        status: "Mobile Banking (Mock)",
        dot: "warn",
        desc: "Login, SMS OTP confirmation, stateful balances, and replay-safe RIP transfers (explicitly marked non-merchant).",
      },
    ],
    guides: [
      { href: "SPEC_STATUS.html", tag: "Honesty Ledger", title: "API Spec Status (SPEC_STATUS)", desc: "Line-by-line audit separating verified endpoints from simulations." },
      { href: "scenarios.html", tag: "33 Scenarios", title: "Failure Scenario Catalog", desc: "Card declines, duplicate webhooks, network drops, and OTP expirations." },
      { href: "guides/common-integration-bugs.html", tag: "9 Bug Guides", title: "Common Algerian Integration Bugs", desc: "Double fulfillment, DZD vs centimes mixups, and stuck parcels." },
      { href: "architecture.html", tag: "Architecture", title: "Core Engine & Virtual Clock", desc: "Monorepo design, SQLite/Memory stores, and spec isolation." },
      { href: "THREAT_MODEL.html", tag: "Security", title: "Security Threat Model", desc: "Webhook SSRF protection, secret redaction, and Bearer token auth." },
      { href: "CAPTURE_GUIDE.html", tag: "Record & Replay", title: "Capture & Redact Live Fixtures", desc: "Safely record and sanitize real sandbox traffic with dz-sandbox record." },
    ],
  };
}

function renderLandingBody({ copy, bodyHtml, prefix }) {
  const metricsHtml = copy.metrics
    .map(
      (m) => `<div class="metric-cell">
        <span class="metric-k">${escapeHtml(m.k)}</span>
        <strong class="metric-v">${escapeHtml(m.v)}</strong>
      </div>`
    )
    .join("");

  const providersHtml = copy.providers
    .map(
      (p) => `<div class="grid-cell">
        <div class="cell-head">
          <div class="cell-title-row">
            <span class="status-dot dot-${p.dot}" aria-hidden="true"></span>
            <strong>${escapeHtml(p.name)}</strong>
          </div>
          <span class="cell-port" dir="ltr">${escapeHtml(p.port)}</span>
        </div>
        <div class="cell-status">${escapeHtml(p.status)}</div>
        <p class="cell-desc">${escapeHtml(p.desc)}</p>
        <div class="cell-url-row">
          <code dir="ltr">${escapeHtml(p.url)}</code>
          <button type="button" class="mini-copy" data-copy="${escapeHtml(p.url)}">${escapeHtml(copy.copyUrl)}</button>
        </div>
      </div>`
    )
    .join("");

  const precHtml = copy.precedenceSteps
    .map(
      (st) => `<div class="prec-cell">
        <span class="prec-n">${escapeHtml(st.n)}</span>
        <strong>${escapeHtml(st.t)}</strong>
        <code dir="ltr">${escapeHtml(st.c)}</code>
      </div>`
    )
    .join("");

  const guidesHtml = copy.guides
    .map(
      (g) => `<a class="guide-row" href="${prefix}${escapeHtml(g.href)}">
        <div class="guide-main">
          <span class="guide-kicker">${escapeHtml(g.tag)}</span>
          <strong>${escapeHtml(g.title)}</strong>
          <p>${escapeHtml(g.desc)}</p>
        </div>
        <span class="guide-arrow" aria-hidden="true">&rarr;</span>
      </a>`
    )
    .join("");

  const psChargily = `Invoke-RestMethod -Method Post -Uri "http://127.0.0.1:4001/api/v2/checkouts" -Headers @{ Authorization = "Bearer test_sk_demo123456" } -ContentType "application/json" -Body '{"amount":2500,"currency":"dzd","success_url":"http://127.0.0.1:4000"}'`;
  const psYalidine = `Invoke-RestMethod -Method Post -Uri "http://127.0.0.1:4003/v1/parcels" -Headers @{ "X-API-ID" = "demo"; "X-API-TOKEN" = "demo" } -ContentType "application/json" -Body '{"order_id":"CMD-1","to_wilaya_name":"Oran","to_commune_name":"Oran","firstname":"Amine","familyname":"Ali","contact_phone":"0550112233","address":"Rue 1","product_list":"Phone","price":15000}'`;
  const psSatim = `Invoke-RestMethod -Method Get -Uri "http://127.0.0.1:4002/payment/rest/register.do?userName=test_merchant&password=test_password&orderNumber=ORD-101&amount=250000&currency=012&returnUrl=http://127.0.0.1:4000"`;
  const psBaridi = `Invoke-RestMethod -Method Post -Uri "http://127.0.0.1:4004/mobilebank/service/transferCheck" -ContentType "application/json" -Body '{"sourceId":"00799999000000000001","targetId":"00799999000000000002","amount":2500,"currency":"DZD"}'`;

  const curlChargily = `curl -X POST "http://127.0.0.1:4001/api/v2/checkouts" -H "Authorization: Bearer test_sk_demo123456" -H "Content-Type: application/json" -d '{"amount":2500,"currency":"dzd","success_url":"http://127.0.0.1:4000"}'`;
  const curlYalidine = `curl -X POST "http://127.0.0.1:4003/v1/parcels" -H "X-API-ID: demo" -H "X-API-TOKEN: demo" -H "Content-Type: application/json" -d '{"order_id":"CMD-1","to_wilaya_name":"Oran","to_commune_name":"Oran","firstname":"Amine","familyname":"Ali","contact_phone":"0550112233","address":"Rue 1","product_list":"Phone","price":15000}'`;
  const curlSatim = `curl "http://127.0.0.1:4002/payment/rest/register.do?userName=test_merchant&password=test_password&orderNumber=ORD-101&amount=250000&currency=012&returnUrl=http://127.0.0.1:4000"`;
  const curlBaridi = `curl -X POST "http://127.0.0.1:4004/mobilebank/service/transferCheck" -H "Content-Type: application/json" -d '{"sourceId":"00799999000000000001","targetId":"00799999000000000002","amount":2500,"currency":"DZD"}'`;

  return `
  <section class="hero-stage">
    <div class="hero-grid-bg" aria-hidden="true"></div>
    <div class="hero-inner">
      <div class="hero-meta">${escapeHtml(copy.metaLine)}</div>
      <h1>${escapeHtml(copy.heroTitle)}</h1>
      <p class="hero-lead">${copy.heroSubHtml}</p>
      <div class="hero-bar">
        <a class="btn-solid" href="#quickstart">${escapeHtml(copy.ctaStart)}</a>
        <a class="btn-outline" href="${prefix}SPEC_STATUS.html">${escapeHtml(copy.ctaSpec)}</a>
        <div class="cli-chip" dir="ltr">
          <span class="cli-prompt">$</span>
          <code>npx dz-sandbox start</code>
          <button type="button" class="cli-copy" data-copy="npx dz-sandbox start">${escapeHtml(copy.copy)}</button>
        </div>
      </div>
    </div>

    <div class="wb-frame" id="interactive-playground">
      <div class="wb-chrome" dir="ltr">
        <div class="wb-dots" aria-hidden="true"><span></span><span></span><span></span></div>
        <div class="wb-address">127.0.0.1:4000 — dz-sandbox workbench</div>
        <span class="wb-pill" id="pg-status">200 OK</span>
      </div>
      <div class="wb-body">
        <div class="wb-rail" role="tablist" aria-label="Failure scenarios">
          <div class="wb-rail-head">
            <strong>${escapeHtml(copy.wbTitle)}</strong>
            <span>${escapeHtml(copy.wbHint)}</span>
          </div>
          <button type="button" class="wb-item is-active" data-sc="duplicate_webhook">
            <span class="wb-prov">Chargily Pay v2</span>
            <code dir="ltr">duplicate_webhook</code>
          </button>
          <button type="button" class="wb-item" data-sc="declined">
            <span class="wb-prov">SATIM E-Payment</span>
            <code dir="ltr">declined · centimes</code>
          </button>
          <button type="button" class="wb-item" data-sc="lifecycle_fast">
            <span class="wb-prov">Yalidine Express</span>
            <code dir="ltr">lifecycle_fast · clock</code>
          </button>
          <button type="button" class="wb-item" data-sc="expired_otp">
            <span class="wb-prov">BaridiMob Banking</span>
            <code dir="ltr">expired_otp · 110</code>
          </button>
          <button type="button" class="wb-item" data-sc="webhook_bad_signature">
            <span class="wb-prov">Chargily Security</span>
            <code dir="ltr">webhook_bad_signature</code>
          </button>
        </div>

        <div class="wb-pane">
          <div class="wb-req-bar" dir="ltr">
            <span class="http-method" id="pg-method">POST</span>
            <code class="http-url" id="pg-req">http://127.0.0.1:4001/pay/chargily/chk_27de00/action</code>
          </div>
          <div class="wb-hdr-line" dir="ltr" id="pg-hdr">X-DZ-Scenario: duplicate_webhook</div>

          <div id="pg-clock-bar" class="wb-clock hidden">
            <div class="wb-clock-steps" id="pg-clock-steps" dir="ltr"></div>
            <div class="wb-clock-actions">
              <code dir="ltr" id="pg-clock-time">2026-01-01T09:00:00Z</code>
              <button type="button" class="wb-clock-primary" id="pg-clock-adv">${escapeHtml(copy.clockBtn)}</button>
              <button type="button" class="wb-clock-ghost" id="pg-clock-rst">${escapeHtml(copy.clockReset)}</button>
            </div>
          </div>

          <pre class="wb-code" id="pg-output" dir="ltr"></pre>

          <div class="wb-diff">
            <div class="diff-col diff-fail">
              <span class="diff-label">${escapeHtml(copy.naiveLabel)}</span>
              <p id="pg-naive"></p>
            </div>
            <div class="diff-col diff-ok">
              <span class="diff-label">${escapeHtml(copy.safeLabel)}</span>
              <p id="pg-safe"></p>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="metrics-bar">${metricsHtml}</div>
  </section>

  <section class="page-sec">
    <div class="sec-kicker">${escapeHtml(copy.providersKicker)}</div>
    <h2 class="sec-title">${escapeHtml(copy.providersTitle)}</h2>
    <p class="sec-sub">${escapeHtml(copy.providersSub)}</p>
    <div class="swiss-grid">${providersHtml}</div>
    <div class="scaffold-strip">
      <span>${escapeHtml(copy.scaffoldNote)}</span>
      <a href="${prefix}SPEC_STATUS.html">${escapeHtml(copy.ctaSpec)} &rarr;</a>
    </div>
  </section>

  <section class="page-sec" id="quickstart">
    <div class="sec-kicker">${escapeHtml(copy.qsKicker)}</div>
    <h2 class="sec-title">${escapeHtml(copy.qsTitle)}</h2>
    <p class="sec-sub">${escapeHtml(copy.qsSub)}</p>
    <div class="qs-shell">
      <div class="qs-nav" role="tablist" aria-label="Quick start stack">
        <button type="button" class="qs-btn is-active" data-qs="cli">Node / CLI</button>
        <button type="button" class="qs-btn" data-qs="ps">PowerShell</button>
        <button type="button" class="qs-btn" data-qs="curl">cURL</button>
        <button type="button" class="qs-btn" data-qs="docker">Docker</button>
        <button type="button" class="qs-btn" data-qs="ts">TypeScript</button>
        <button type="button" class="qs-btn" data-qs="php">PHP / Laravel</button>
        <button type="button" class="qs-btn" data-qs="py">Python</button>
      </div>
      <div class="qs-body">
        <div class="qs-pane" data-qs-panel="cli"><pre><code class="language-bash">npm install
npm run build
npx dz-sandbox start
# Dashboard: http://127.0.0.1:4000</code></pre></div>

        <div class="qs-pane hidden" data-qs-panel="ps">
          <div class="snippet-label">Chargily Pay v2 — Create Checkout (2,500 DZD)</div>
          <pre><code class="language-powershell">${escapeHtml(psChargily)}</code></pre>
          <div class="snippet-label">Yalidine Express — Create COD Parcel (Oran)</div>
          <pre><code class="language-powershell">${escapeHtml(psYalidine)}</code></pre>
          <div class="snippet-label">SATIM E-Payment — Register Order (250,000 centimes)</div>
          <pre><code class="language-powershell">${escapeHtml(psSatim)}</code></pre>
          <div class="snippet-label">BaridiMob — RIP Transfer Check</div>
          <pre><code class="language-powershell">${escapeHtml(psBaridi)}</code></pre>
        </div>

        <div class="qs-pane hidden" data-qs-panel="curl">
          <div class="snippet-label">Chargily Pay v2 — Create Checkout (2,500 DZD)</div>
          <pre><code class="language-bash">${escapeHtml(curlChargily)}</code></pre>
          <div class="snippet-label">Yalidine Express — Create COD Parcel (Oran)</div>
          <pre><code class="language-bash">${escapeHtml(curlYalidine)}</code></pre>
          <div class="snippet-label">SATIM E-Payment — Register Order (250,000 centimes)</div>
          <pre><code class="language-bash">${escapeHtml(curlSatim)}</code></pre>
          <div class="snippet-label">BaridiMob — RIP Transfer Check</div>
          <pre><code class="language-bash">${escapeHtml(curlBaridi)}</code></pre>
        </div>

        <div class="qs-pane hidden" data-qs-panel="docker"><pre><code class="language-bash">docker compose up
# 4000 Control UI · 4001 Chargily · 4002 SATIM · 4003 Yalidine · 4004 BaridiMob</code></pre></div>

        <div class="qs-pane hidden" data-qs-panel="ts"><pre><code class="language-ts">import { createSandboxClient } from '@dz-sandbox/client';

const sandbox = createSandboxClient({ controlUrl: 'http://127.0.0.1:4000' });
await sandbox.reset();
await sandbox.scenario('chargily', 'duplicate_webhook');
const hooks = await sandbox.waitForWebhook({ provider: 'chargily', count: 2 });
await sandbox.clock.advance('2h');</code></pre></div>

        <div class="qs-pane hidden" data-qs-panel="php"><pre><code class="language-php">use DzSandbox\SandboxClient;

$sandbox = new SandboxClient('http://127.0.0.1:4000');
$sandbox->reset();
$sandbox->scenario('baridimob', 'expired_otp');
$hooks = $sandbox->waitForWebhook(provider: 'chargily', count: 2);</code></pre></div>

        <div class="qs-pane hidden" data-qs-panel="py"><pre><code class="language-python">from dz_sandbox import SandboxClient

sandbox = SandboxClient("http://127.0.0.1:4000")
sandbox.reset()
sandbox.scenario("satim", "declined")
sandbox.clock_advance("2h")</code></pre></div>
      </div>
    </div>
  </section>

  <section class="page-sec">
    <div class="sec-kicker">${escapeHtml(copy.precKicker)}</div>
    <h2 class="sec-title">${escapeHtml(copy.precTitle)}</h2>
    <div class="prec-strip">${precHtml}</div>
  </section>

  <section class="page-sec">
    <div class="sec-kicker">${escapeHtml(copy.guidesKicker)}</div>
    <h2 class="sec-title">${escapeHtml(copy.guidesTitle)}</h2>
    <div class="guides-list">${guidesHtml}</div>
  </section>

  <section class="page-sec">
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
    ? renderLandingBody({ copy, bodyHtml, prefix })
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
    scenarios: {
      duplicate_webhook: {
        method: "POST",
        status: "200 OK · 2x Webhooks",
        statusKind: "warn",
        req: "http://127.0.0.1:4001/pay/chargily/chk_27de00/action",
        hdr: "X-DZ-Scenario: duplicate_webhook  ·  HMAC-SHA256 signed",
        payload: {
          deliveries: [
            { attempt: 1, event: "checkout.paid", id: "evt_91a8f2", amount: 2500, signatureValid: true },
            { attempt: 2, event: "checkout.paid", id: "evt_91a8f2", amount: 2500, signatureValid: true },
          ],
        },
        naive:
          lang === "ar"
            ? "يُعالج الإشعار مرتين ويشحن الطلب مرتين (fulfillments = 2)."
            : lang === "fr"
              ? "Traite l'événement deux fois et expédie en double (fulfillments = 2)."
              : "Processes both deliveries and ships the order twice (fulfillments = 2).",
        safe:
          lang === "ar"
            ? "يتحقق من event.id ويتجاهل النسخة المكررة (fulfillments = 1)."
            : lang === "fr"
              ? "Déduplique par event.id et ignore le doublon (fulfillments = 1)."
              : "Deduplicates by event.id and ignores the retry (fulfillments = 1).",
      },
      declined: {
        method: "GET",
        status: "200 · actionCode 116",
        statusKind: "bad",
        req: "http://127.0.0.1:4002/payment/rest/confirmOrder.do?orderId=435af6...",
        hdr: "Test card: 4000000000000002 (declined)  ·  amount: 250000 centimes",
        payload: {
          errorCode: 0,
          orderStatus: 6,
          actionCode: 116,
          actionCodeDescription: "Transaction declined by issuer (simulated)",
          amount: 250000,
          currency: "012",
        },
        naive:
          lang === "ar"
            ? "يفحص errorCode === 0 فقط ويظن أن العملية نجحت."
            : lang === "fr"
              ? "Ne vérifie que errorCode === 0 et valide une carte refusée."
              : "Checks errorCode === 0 alone and marks a declined card paid.",
        safe:
          lang === "ar"
            ? "يتحقق من orderStatus === 2 و actionCode === 0 معاً."
            : lang === "fr"
              ? "Vérifie orderStatus === 2 ET actionCode === 0 ensemble."
              : "Verifies orderStatus === 2 AND actionCode === 0 together.",
      },
      lifecycle_fast: {
        method: "GET",
        status: "VirtualClock · +5m",
        statusKind: "info",
        req: "http://127.0.0.1:4003/v1/parcels/yal-265970",
        hdr: "X-DZ-Scenario: lifecycle_fast  ·  Alger (16) -> Oran (31)",
        clock: true,
        steps: [
          { label: "En préparation", time: "2026-01-01T09:00:00Z", status_id: 1, center: "Agence Alger" },
          { label: "Expédié", time: "2026-01-01T09:05:00Z", status_id: 2, center: "Hub Alger" },
          { label: "En livraison", time: "2026-01-01T09:10:00Z", status_id: 3, center: "Agence Oran" },
          { label: "Livré", time: "2026-01-01T09:15:00Z", status_id: 4, center: "Agence Oran" },
        ],
        naive:
          lang === "ar"
            ? "انتظار 24 ساعة حقيقية لاختبار مراحل تتبع الطرود."
            : lang === "fr"
              ? "Attendre 24h réelles pour tester chaque statut de livraison."
              : "Waiting 24 real hours to test multi-stage parcel tracking.",
        safe:
          lang === "ar"
            ? "تقديم الزمن لحظياً عبر clock.advance() في 5 ميلي ثانية."
            : lang === "fr"
              ? "Avance instantanée du cycle complet en 5 ms via clock.advance()."
              : "Full delivery lifecycle exercised in 5ms via clock.advance().",
      },
      expired_otp: {
        method: "POST",
        status: "200 · result 110",
        statusKind: "bad",
        req: "http://127.0.0.1:4004/mobilebank/service/transferExec",
        hdr: "X-DZ-Scenario: expired_otp  ·  confirmVal: 123456",
        payload: {
          result: 110,
          error: "EXPIRED_CONFIRMATION_CODE",
          sourceBalanceDzd: 45000,
          executed: false,
        },
        naive:
          lang === "ar"
            ? "يفترض نجاح التحويل عند HTTP 200 دون فحص قيمة result."
            : lang === "fr"
              ? "Suppose un succès sur HTTP 200 sans lire le champ result."
              : "Treats HTTP 200 as success without checking result === 0.",
        safe:
          lang === "ar"
            ? "يكتشف الكود 110 ويُبقي الرصيد سليماً ويطلب رمز SMS جديداً."
            : lang === "fr"
              ? "Détecte le code 110, préserve le solde et relance getOTPbySMS."
              : "Catches result 110, keeps balance untouched, and retries SMS OTP.",
      },
      webhook_bad_signature: {
        method: "POST",
        status: "403 Rejected",
        statusKind: "bad",
        req: "http://127.0.0.1:3100/webhooks/chargily",
        hdr: "signature: 0000deadbeef9a2c... (tampered HMAC digest)",
        payload: {
          httpStatus: 403,
          error: "INVALID_SIGNATURE",
          verifiedBy: "crypto.timingSafeEqual(expected, received)",
        },
        naive:
          lang === "ar"
            ? "يقبل طلباً مزوّراً ويمنح الطلب للعميل دون دفع فعلي."
            : lang === "fr"
              ? "Accepte un webhook forgé et valide une commande impayée."
              : "Accepts a spoofed webhook and fulfills an unpaid order.",
        safe:
          lang === "ar"
            ? "يرفض التوقيع المزوّر بـ 403 باستخدام مقارنة زمنية آمنة."
            : lang === "fr"
              ? "Rejette la signature invalide (403) en temps constant."
              : "Rejects tampered signature with 403 in constant time.",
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
<meta property="og:description" content="Local deterministic sandbox simulating Algerian payment and delivery APIs. Test what fails offline." />
<meta property="og:type" content="website" />
<meta property="og:image" content="https://test-bit-sys.github.io/dz-sandbox/assets/banner.png" />
<meta name="twitter:card" content="summary_large_image" />
<style>
  :root {
    --bg: #ffffff;
    --bg-subtle: #fafafa;
    --surface: #ffffff;
    --surface-2: #f4f4f5;
    --border: #e4e4e7;
    --border-strong: #d4d4d8;
    --text: #09090b;
    --muted: #52525b;
    --ink-btn: #18181b;
    --ink-btn-fg: #ffffff;
    --brand: #0d6e4f;
    --brand-soft: #ecfdf5;
    --warn: #b45309;
    --warn-soft: #fffbeb;
    --bad: #b91c1c;
    --bad-soft: #fef2f2;
    --info: #1d4ed8;
    --info-soft: #eff6ff;
    --code-bg: #111113;
    --code-fg: #f4f4f5;
    --inline-code: #f4f4f5;
    --grid-line: rgba(9, 9, 11, 0.045);
    --syn-key: #93c5fd;
    --syn-str: #86efac;
    --syn-num: #fcd34d;
    --syn-bool: #f9a8d4;
  }
  body[data-theme="dark"] {
    --bg: #09090b;
    --bg-subtle: #0e0e11;
    --surface: #111113;
    --surface-2: #18181b;
    --border: #27272a;
    --border-strong: #3f3f46;
    --text: #fafafa;
    --muted: #a1a1aa;
    --ink-btn: #fafafa;
    --ink-btn-fg: #09090b;
    --brand: #34d399;
    --brand-soft: #0c261d;
    --warn: #fbbf24;
    --warn-soft: #271d0b;
    --bad: #f87171;
    --bad-soft: #2a1215;
    --info: #60a5fa;
    --info-soft: #122138;
    --code-bg: #09090b;
    --code-fg: #f4f4f5;
    --inline-code: #1f1f23;
    --grid-line: rgba(255, 255, 255, 0.045);
  }
  * { box-sizing: border-box; }
  html { scroll-behavior: smooth; }
  body {
    margin: 0;
    font-family: "IBM Plex Sans Arabic", "Cairo", "Segoe UI Variable", "Segoe UI", -apple-system, BlinkMacSystemFont, Tahoma, sans-serif;
    background: var(--bg);
    color: var(--text);
    line-height: 1.65;
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    -webkit-font-smoothing: antialiased;
  }
  a { color: var(--brand); text-decoration: none; }
  a:hover { text-decoration: underline; }
  button, input { font: inherit; }
  :focus-visible { outline: 2px solid var(--brand); outline-offset: 2px; }

  /* Sleek Single-Row Sticky Navbar */
  header {
    background: color-mix(in srgb, var(--bg) 88%, transparent);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    border-bottom: 1px solid var(--border);
    position: sticky;
    top: 0;
    z-index: 40;
  }
  .nav-inner {
    max-width: 1180px;
    margin: 0 auto;
    height: 58px;
    padding: 0 1.5rem;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
  }
  .nav-start { display: flex; align-items: center; gap: 1.75rem; min-width: 0; }
  .brand {
    display: inline-flex;
    align-items: center;
    gap: 0.55rem;
    font-weight: 800;
    color: var(--text);
    font-size: 0.98rem;
    letter-spacing: -0.025em;
    white-space: nowrap;
  }
  .brand:hover { text-decoration: none; }
  .brand-mark {
    width: 24px;
    height: 24px;
    border-radius: 6px;
    background: var(--ink-btn);
    color: var(--ink-btn-fg);
    display: grid;
    place-items: center;
  }
  .primary-nav { display: flex; align-items: center; gap: 1.25rem; }
  .primary-nav a {
    color: var(--muted);
    font-size: 0.875rem;
    font-weight: 500;
    white-space: nowrap;
    transition: color 0.12s ease;
  }
  .primary-nav a:hover { color: var(--text); text-decoration: none; }
  .nav-end { display: flex; align-items: center; gap: 0.5rem; }

  .search-trigger {
    display: inline-flex;
    align-items: center;
    gap: 0.55rem;
    height: 32px;
    padding: 0 0.65rem;
    border-radius: 7px;
    border: 1px solid var(--border);
    background: var(--bg-subtle);
    color: var(--muted);
    font-size: 0.82rem;
    cursor: pointer;
    min-width: 170px;
    justify-content: space-between;
  }
  .search-trigger:hover { border-color: var(--border-strong); color: var(--text); }
  .kbd {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.7rem;
    padding: 1px 5px;
    border-radius: 4px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--muted);
  }
  .lang-seg {
    display: inline-flex;
    border: 1px solid var(--border);
    border-radius: 7px;
    overflow: hidden;
    background: var(--bg-subtle);
  }
  .lang-seg a {
    height: 30px;
    padding: 0 0.52rem;
    display: inline-flex;
    align-items: center;
    font-size: 0.76rem;
    font-weight: 600;
    color: var(--muted);
  }
  .lang-seg a:hover { color: var(--text); text-decoration: none; }
  .lang-seg a.is-current { background: var(--surface); color: var(--text); box-shadow: 0 1px 2px rgba(0,0,0,0.06); }
  .icon-btn {
    width: 32px;
    height: 32px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 7px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    cursor: pointer;
  }
  .icon-btn:hover { border-color: var(--border-strong); background: var(--surface-2); text-decoration: none; }

  /* Spotlight Search Modal */
  .search-backdrop {
    position: fixed;
    inset: 0;
    background: rgba(9, 9, 11, 0.45);
    backdrop-filter: blur(4px);
    z-index: 80;
    display: none;
    align-items: flex-start;
    justify-content: center;
    padding: 10vh 1rem 2rem;
  }
  .search-backdrop.open { display: flex; }
  .search-dialog {
    width: 100%;
    max-width: 600px;
    background: var(--surface);
    border: 1px solid var(--border-strong);
    border-radius: 12px;
    box-shadow: 0 24px 64px rgba(0, 0, 0, 0.22);
    overflow: hidden;
  }
  .search-head {
    display: flex;
    align-items: center;
    gap: 0.65rem;
    padding: 0.85rem 1rem;
    border-bottom: 1px solid var(--border);
  }
  #docs-search {
    flex: 1;
    border: none;
    background: transparent;
    color: var(--text);
    font-size: 0.96rem;
    outline: none;
  }
  #search-results {
    max-height: 360px;
    overflow-y: auto;
    padding: 0.45rem;
  }
  #search-results a {
    display: block;
    padding: 0.6rem 0.8rem;
    border-radius: 8px;
    color: var(--text);
  }
  #search-results a:hover { background: var(--surface-2); text-decoration: none; }
  #search-results strong { display: block; font-size: 0.9rem; }
  #search-results small { display: block; font-size: 0.78rem; color: var(--muted); margin-top: 2px; }
  .search-foot {
    padding: 0.5rem 1rem;
    border-top: 1px solid var(--border);
    background: var(--bg-subtle);
    font-size: 0.75rem;
    color: var(--muted);
    display: flex;
    justify-content: space-between;
  }

  /* Main Container */
  main {
    max-width: 1180px;
    width: 100%;
    margin: 0 auto 4rem;
    padding: 0 1.5rem;
    flex: 1;
  }

  /* Editorial Hero Stage */
  .hero-stage {
    position: relative;
    padding: 3.4rem 0 1rem;
  }
  .hero-grid-bg {
    position: absolute;
    inset: 0 -1.5rem auto;
    height: 400px;
    background-image:
      linear-gradient(to right, var(--grid-line) 1px, transparent 1px),
      linear-gradient(to bottom, var(--grid-line) 1px, transparent 1px);
    background-size: 36px 36px;
    mask-image: radial-gradient(ellipse 80% 70% at 50% 25%, #000 35%, transparent 100%);
    -webkit-mask-image: radial-gradient(ellipse 80% 70% at 50% 25%, #000 35%, transparent 100%);
    pointer-events: none;
    z-index: 0;
  }
  .hero-inner {
    position: relative;
    z-index: 1;
    max-width: 780px;
    margin: 0 auto 2.5rem;
    text-align: center;
  }
  .hero-meta {
    display: inline-block;
    font-size: 0.78rem;
    font-weight: 600;
    color: var(--muted);
    letter-spacing: 0.01em;
    padding: 0.25rem 0.75rem;
    border: 1px solid var(--border);
    border-radius: 999px;
    background: var(--surface);
    margin-bottom: 1.25rem;
  }
  .hero-inner h1 {
    margin: 0 0 1rem;
    font-size: clamp(2.1rem, 4.5vw, 3.3rem);
    font-weight: 800;
    line-height: 1.14;
    letter-spacing: -0.03em;
  }
  .hero-lead {
    margin: 0 auto 1.65rem;
    max-width: 62ch;
    font-size: 1.04rem;
    color: var(--muted);
    line-height: 1.75;
  }
  .hero-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 0.65rem;
  }
  .btn-solid {
    height: 40px;
    padding: 0 1.25rem;
    display: inline-flex;
    align-items: center;
    border-radius: 8px;
    background: var(--ink-btn);
    color: var(--ink-btn-fg);
    font-size: 0.9rem;
    font-weight: 600;
  }
  .btn-solid:hover { opacity: 0.9; text-decoration: none; }
  .btn-outline {
    height: 40px;
    padding: 0 1.25rem;
    display: inline-flex;
    align-items: center;
    border-radius: 8px;
    border: 1px solid var(--border-strong);
    background: var(--surface);
    color: var(--text);
    font-size: 0.9rem;
    font-weight: 600;
  }
  .btn-outline:hover { background: var(--surface-2); text-decoration: none; }
  .cli-chip {
    height: 40px;
    display: inline-flex;
    align-items: center;
    gap: 0.55rem;
    padding: 0 0.45rem 0 0.85rem;
    border-radius: 8px;
    border: 1px solid var(--border);
    background: var(--bg-subtle);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.84rem;
  }
  .cli-prompt { color: var(--brand); font-weight: 700; }
  .cli-chip code { background: transparent; padding: 0; border: none; font-size: inherit; }
  .cli-copy {
    height: 28px;
    padding: 0 0.6rem;
    border-radius: 6px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    font-size: 0.74rem;
    font-weight: 600;
    cursor: pointer;
    font-family: inherit;
  }
  .cli-copy:hover { border-color: var(--border-strong); }

  /* Interactive Workbench Frame */
  .wb-frame {
    position: relative;
    z-index: 1;
    border: 1px solid var(--border-strong);
    border-radius: 14px;
    background: var(--surface);
    box-shadow: 0 20px 50px rgba(9, 9, 11, 0.08);
    overflow: hidden;
  }
  .wb-chrome {
    height: 42px;
    padding: 0 1rem;
    background: var(--bg-subtle);
    border-bottom: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
  }
  .wb-dots { display: flex; gap: 6px; }
  .wb-dots span { width: 10px; height: 10px; border-radius: 50%; background: var(--border-strong); }
  .wb-address {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.76rem;
    color: var(--muted);
  }
  .wb-pill {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.72rem;
    font-weight: 700;
    padding: 2px 8px;
    border-radius: 999px;
    background: var(--warn-soft);
    color: var(--warn);
  }
  .wb-pill.kind-bad { background: var(--bad-soft); color: var(--bad); }
  .wb-pill.kind-info { background: var(--info-soft); color: var(--info); }

  .wb-body {
    display: grid;
    grid-template-columns: 270px minmax(0, 1fr);
    min-height: 390px;
  }
  .wb-rail {
    background: var(--bg-subtle);
    border-inline-end: 1px solid var(--border);
    padding: 0.9rem;
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
  }
  .wb-rail-head { padding: 0.25rem 0.45rem 0.65rem; border-bottom: 1px solid var(--border); margin-bottom: 0.35rem; }
  .wb-rail-head strong { display: block; font-size: 0.84rem; }
  .wb-rail-head span { display: block; font-size: 0.74rem; color: var(--muted); margin-top: 2px; line-height: 1.4; }
  .wb-item {
    width: 100%;
    text-align: start;
    padding: 0.6rem 0.75rem;
    border-radius: 8px;
    border: 1px solid transparent;
    background: transparent;
    color: var(--text);
    cursor: pointer;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .wb-item:hover { background: var(--surface-2); }
  .wb-item.is-active {
    background: var(--surface);
    border-color: var(--border-strong);
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
  }
  .wb-prov { font-size: 0.74rem; color: var(--muted); font-weight: 600; }
  .wb-item code { background: transparent; padding: 0; font-size: 0.79rem; color: var(--text); font-weight: 600; }
  .wb-item.is-active code { color: var(--brand); }

  .wb-pane {
    padding: 1.15rem 1.25rem;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    min-width: 0;
  }
  .wb-req-bar {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    padding: 0.5rem 0.75rem;
    border-radius: 8px;
    border: 1px solid var(--border);
    background: var(--bg-subtle);
    overflow-x: auto;
  }
  .http-method {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.72rem;
    font-weight: 800;
    padding: 2px 6px;
    border-radius: 4px;
    background: var(--brand-soft);
    color: var(--brand);
  }
  .http-url { background: transparent; padding: 0; font-size: 0.8rem; color: var(--text); }
  .wb-hdr-line {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.76rem;
    color: var(--muted);
    padding-inline: 0.2rem;
  }

  .wb-clock {
    border: 1px solid var(--border);
    border-radius: 9px;
    padding: 0.7rem 0.85rem;
    background: var(--bg-subtle);
    display: flex;
    flex-direction: column;
    gap: 0.65rem;
  }
  .wb-clock-steps {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 0.4rem;
  }
  .clock-step {
    font-size: 0.72rem;
    padding: 0.35rem 0.5rem;
    border-radius: 6px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--muted);
    text-align: center;
    font-weight: 600;
  }
  .clock-step.done { border-color: var(--brand); color: var(--brand); background: var(--brand-soft); }
  .wb-clock-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; justify-content: space-between; }
  .wb-clock-primary {
    height: 30px;
    padding: 0 0.75rem;
    border-radius: 6px;
    border: none;
    background: var(--ink-btn);
    color: var(--ink-btn-fg);
    font-size: 0.78rem;
    font-weight: 600;
    cursor: pointer;
  }
  .wb-clock-ghost {
    height: 30px;
    padding: 0 0.7rem;
    border-radius: 6px;
    border: 1px solid var(--border-strong);
    background: var(--surface);
    color: var(--text);
    font-size: 0.78rem;
    font-weight: 600;
    cursor: pointer;
  }

  .wb-code {
    margin: 0;
    padding: 1rem 1.1rem;
    border-radius: 9px;
    background: var(--code-bg);
    color: var(--code-fg);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.81rem;
    line-height: 1.6;
    overflow-x: auto;
    flex: 1;
  }
  .syn-k { color: var(--syn-key); }
  .syn-s { color: var(--syn-str); }
  .syn-n { color: var(--syn-num); }
  .syn-b { color: var(--syn-bool); }

  .wb-diff {
    display: grid;
    grid-template-columns: 1fr 1fr;
    border: 1px solid var(--border);
    border-radius: 9px;
    overflow: hidden;
  }
  .diff-col { padding: 0.7rem 0.9rem; background: var(--bg-subtle); }
  .diff-col + .diff-col { border-inline-start: 1px solid var(--border); }
  .diff-label {
    display: block;
    font-size: 0.72rem;
    font-weight: 700;
    margin-bottom: 3px;
  }
  .diff-fail .diff-label { color: var(--bad); }
  .diff-ok .diff-label { color: var(--brand); }
  .diff-col p { margin: 0; font-size: 0.82rem; color: var(--text); line-height: 1.45; }

  /* Metrics Hairline Bar */
  .metrics-bar {
    margin-top: 1.5rem;
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    border: 1px solid var(--border);
    border-radius: 10px;
    background: var(--border);
    gap: 1px;
    overflow: hidden;
  }
  .metric-cell {
    background: var(--surface);
    padding: 0.9rem 1.1rem;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .metric-k { font-size: 0.75rem; color: var(--muted); }
  .metric-v { font-size: 0.92rem; font-weight: 700; }

  /* Sections */
  .page-sec { padding-top: 3.6rem; }
  .sec-kicker {
    font-size: 0.76rem;
    font-weight: 700;
    color: var(--brand);
    letter-spacing: 0.02em;
    margin-bottom: 0.35rem;
  }
  .sec-title {
    margin: 0 0 0.4rem;
    font-size: clamp(1.35rem, 2.2vw, 1.75rem);
    font-weight: 800;
    letter-spacing: -0.025em;
  }
  .sec-sub { margin: 0 0 1.4rem; color: var(--muted); font-size: 0.95rem; max-width: 64ch; }

  /* Swiss Grid Providers */
  .swiss-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1px;
    background: var(--border);
    border: 1px solid var(--border);
    border-radius: 12px;
    overflow: hidden;
  }
  .grid-cell {
    background: var(--surface);
    padding: 1.35rem 1.4rem;
    display: flex;
    flex-direction: column;
    gap: 0.55rem;
  }
  .cell-head { display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; }
  .cell-title-row { display: inline-flex; align-items: center; gap: 0.5rem; font-size: 1rem; }
  .status-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
  .dot-ok { background: var(--brand); }
  .dot-warn { background: var(--warn); }
  .dot-info { background: var(--info); }
  .cell-port {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.78rem;
    color: var(--muted);
  }
  .cell-status { font-size: 0.76rem; font-weight: 600; color: var(--muted); }
  .cell-desc { margin: 0; font-size: 0.88rem; color: var(--muted); flex: 1; }
  .cell-url-row {
    margin-top: 0.35rem;
    padding-top: 0.7rem;
    border-top: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
  }
  .cell-url-row code { font-size: 0.76rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .mini-copy {
    height: 26px;
    padding: 0 0.55rem;
    border-radius: 6px;
    border: 1px solid var(--border);
    background: var(--bg-subtle);
    color: var(--text);
    font-size: 0.72rem;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
  }
  .mini-copy:hover { border-color: var(--border-strong); }

  .scaffold-strip {
    margin-top: 0.85rem;
    padding: 0.85rem 1.1rem;
    border: 1px solid var(--border);
    border-radius: 10px;
    background: var(--bg-subtle);
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 0.75rem;
    font-size: 0.85rem;
    color: var(--muted);
  }
  .scaffold-strip a { font-weight: 700; white-space: nowrap; }

  /* Quick Start Shell */
  .qs-shell {
    border: 1px solid var(--border);
    border-radius: 12px;
    overflow: hidden;
    background: var(--surface);
  }
  .qs-nav {
    display: flex;
    flex-wrap: wrap;
    gap: 0.2rem;
    padding: 0.55rem 0.75rem;
    background: var(--bg-subtle);
    border-bottom: 1px solid var(--border);
  }
  .qs-btn {
    height: 32px;
    padding: 0 0.85rem;
    border-radius: 7px;
    border: 1px solid transparent;
    background: transparent;
    color: var(--muted);
    font-size: 0.82rem;
    font-weight: 600;
    cursor: pointer;
  }
  .qs-btn:hover { color: var(--text); }
  .qs-btn.is-active { background: var(--surface); color: var(--text); border-color: var(--border); box-shadow: 0 1px 2px rgba(0,0,0,0.04); }
  .qs-body { padding: 1.1rem 1.25rem; }
  .snippet-label { font-size: 0.8rem; font-weight: 700; color: var(--muted); margin: 0.85rem 0 0.3rem; }
  .snippet-label:first-child { margin-top: 0; }

  /* Precedence Strip */
  .prec-strip {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 1px;
    background: var(--border);
    border: 1px solid var(--border);
    border-radius: 12px;
    overflow: hidden;
  }
  .prec-cell {
    background: var(--surface);
    padding: 1rem 1.1rem;
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
  }
  .prec-n { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 0.74rem; font-weight: 800; color: var(--brand); }
  .prec-cell strong { font-size: 0.88rem; }
  .prec-cell code { font-size: 0.74rem; align-self: flex-start; }

  /* Guides List */
  .guides-list {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1px;
    background: var(--border);
    border: 1px solid var(--border);
    border-radius: 12px;
    overflow: hidden;
  }
  .guide-row {
    background: var(--surface);
    padding: 1.2rem 1.35rem;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    color: var(--text);
  }
  .guide-row:hover { background: var(--bg-subtle); text-decoration: none; }
  .guide-kicker { display: block; font-size: 0.72rem; font-weight: 700; color: var(--brand); margin-bottom: 3px; }
  .guide-main strong { display: block; font-size: 0.96rem; margin-bottom: 3px; }
  .guide-main p { margin: 0; font-size: 0.84rem; color: var(--muted); }
  .guide-arrow { color: var(--muted); font-size: 1.05rem; flex-shrink: 0; }
  [dir="rtl"] .guide-arrow { transform: scaleX(-1); }

  .appendix {
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 0.9rem 1.15rem;
    background: var(--bg-subtle);
  }
  .appendix summary { cursor: pointer; font-weight: 700; font-size: 0.9rem; color: var(--muted); }
  .appendix-inner { margin-top: 1rem; padding-top: 1rem; border-top: 1px solid var(--border); }

  /* Inner Docs 2-Column Layout */
  .doc-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 240px;
    gap: 2.2rem;
    align-items: start;
    padding-top: 2rem;
  }
  .doc-article { min-width: 0; }
  .breadcrumb {
    display: flex;
    flex-wrap: wrap;
    gap: 0.45rem;
    font-size: 0.82rem;
    color: var(--muted);
    margin-bottom: 1.25rem;
  }
  .toc-sidebar {
    position: sticky;
    top: 4.5rem;
    border-inline-start: 1px solid var(--border);
    padding-inline-start: 1rem;
  }
  .toc-title { font-size: 0.74rem; font-weight: 800; color: var(--text); margin-bottom: 0.65rem; }
  .toc-nav { display: flex; flex-direction: column; gap: 0.4rem; }
  .toc-link { font-size: 0.82rem; color: var(--muted); line-height: 1.35; }
  .toc-link:hover { color: var(--text); text-decoration: none; }
  .toc-l3 { padding-inline-start: 0.85rem; font-size: 0.78rem; }

  /* Prose & Code */
  .article-body h1 { margin-top: 0; font-size: 2rem; letter-spacing: -0.025em; line-height: 1.2; }
  .article-body h2 { margin-top: 2rem; padding-bottom: 0.4rem; border-bottom: 1px solid var(--border); font-size: 1.32rem; letter-spacing: -0.015em; }
  .article-body h3 { margin-top: 1.4rem; font-size: 1.08rem; }
  .article-body p, .article-body li { max-width: 74ch; }
  .article-body hr { border: none; border-top: 1px solid var(--border); margin: 1.75rem 0; }
  code {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    background: var(--inline-code);
    color: var(--text);
    padding: 0.12rem 0.38rem;
    border-radius: 5px;
    font-size: 0.86em;
  }
  .code-container { position: relative; margin: 0.65rem 0 1rem; }
  .code-container pre { margin: 0; }
  pre {
    background: var(--code-bg);
    color: var(--code-fg);
    border: 1px solid var(--border);
    border-radius: 9px;
    padding: 0.9rem 4.8rem 0.9rem 1.05rem;
    overflow-x: auto;
    direction: ltr;
    text-align: left;
    font-size: 0.82rem;
    line-height: 1.6;
  }
  pre code { background: transparent; color: var(--code-fg); padding: 0; font-size: inherit; }
  .copy-btn {
    position: absolute;
    top: 0.5rem;
    right: 0.5rem;
    background: #1f1f23;
    border: 1px solid #3f3f46;
    color: #f4f4f5;
    border-radius: 6px;
    padding: 0.22rem 0.6rem;
    font-size: 0.72rem;
    font-weight: 600;
    cursor: pointer;
    z-index: 5;
  }
  .copy-btn:hover { background: #27272a; border-color: #52525b; color: #ffffff; }
  .copy-btn.copied { background: var(--brand); border-color: transparent; color: #ffffff; }
  blockquote {
    border-inline-start: 3px solid var(--brand);
    background: var(--bg-subtle);
    margin: 1rem 0;
    padding: 0.75rem 1rem;
    border-radius: 0 8px 8px 0;
    color: var(--muted);
  }
  .table-wrap { overflow-x: auto; margin: 1.1rem 0; border: 1px solid var(--border); border-radius: 9px; }
  table { border-collapse: collapse; width: 100%; font-size: 0.86rem; }
  th, td { border-bottom: 1px solid var(--border); padding: 0.6rem 0.8rem; text-align: start; }
  tr:last-child td { border-bottom: none; }
  th { background: var(--bg-subtle); font-weight: 700; }
  .hidden { display: none !important; }

  footer {
    max-width: 1180px;
    width: 100%;
    margin: 0 auto;
    padding: 1.5rem 1.5rem 2.5rem;
    border-top: 1px solid var(--border);
    color: var(--muted);
    font-size: 0.82rem;
  }

  @media (max-width: 960px) {
    .primary-nav { display: none; }
    .wb-body { grid-template-columns: 1fr; }
    .wb-rail { border-inline-end: none; border-bottom: 1px solid var(--border); }
    .swiss-grid, .guides-list { grid-template-columns: 1fr; }
    .prec-strip { grid-template-columns: repeat(2, 1fr); }
    .metrics-bar { grid-template-columns: repeat(2, 1fr); }
    .doc-grid { grid-template-columns: 1fr; }
    .toc-sidebar { display: none; }
  }
  @media (max-width: 640px) {
    .search-trigger { min-width: auto; }
    .wb-diff, .wb-clock-steps { grid-template-columns: 1fr; }
    .diff-col + .diff-col { border-inline-start: none; border-top: 1px solid var(--border); }
  }
</style>
</head>
<body data-theme="light">
<header>
  <div class="nav-inner">
    <div class="nav-start">
      <a class="brand" href="${prefix}index.html">
        <span class="brand-mark" aria-hidden="true">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/>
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
    </div>

    <div class="nav-end">
      <button type="button" class="search-trigger" id="open-search-btn" aria-label="${escapeHtml(copy.searchTrigger)}">
        <span>${escapeHtml(copy.searchTrigger)}</span>
        <span class="kbd">/</span>
      </button>
      <div class="lang-seg" aria-label="Language switcher">
        <a class="${lang === "ar" ? "is-current" : ""}" href="${prefix}index.ar.html" hreflang="ar">ع</a>
        <a class="${lang === "fr" ? "is-current" : ""}" href="${prefix}index.fr.html" hreflang="fr">FR</a>
        <a class="${lang === "en" ? "is-current" : ""}" href="${prefix}index.en.html" hreflang="en">EN</a>
      </div>
      <button type="button" class="icon-btn" id="docs-theme-toggle" aria-label="${escapeHtml(copy.themeLabel)}">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>
        </svg>
      </button>
      <a href="https://github.com/test-bit-sys/dz-sandbox" target="_blank" rel="noopener noreferrer" class="icon-btn" aria-label="GitHub repository">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.57.1.78-.25.78-.55v-2.1c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.23-1.28-5.23-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.07.78 2.15v3.19c0 .31.21.66.79.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"/>
        </svg>
      </a>
    </div>
  </div>
</header>

<div class="search-backdrop" id="search-modal" role="dialog" aria-modal="true" aria-label="Documentation search">
  <div class="search-dialog">
    <div class="search-head">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
      </svg>
      <input id="docs-search" type="search" placeholder="${escapeHtml(copy.searchPlaceholder)}" aria-label="${escapeHtml(copy.searchPlaceholder)}" autocomplete="off" />
      <span class="kbd">Esc</span>
    </div>
    <div id="search-results" role="region" aria-live="polite"></div>
    <div class="search-foot">
      <span>${escapeHtml(copy.searchHint)}</span>
      <span>dz-sandbox offline index</span>
    </div>
  </div>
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

  var modal = document.getElementById("search-modal");
  var openBtn = document.getElementById("open-search-btn");
  var input = document.getElementById("docs-search");
  var box = document.getElementById("search-results");
  var prefix = ${JSON.stringify(prefix)};
  var noResultsText = ${JSON.stringify(copy.noResults)};
  var copyLabel = ${JSON.stringify(copy.copy)};
  var copiedLabel = ${JSON.stringify(copy.copied)};

  function escHtml(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function highlightJson(obj) {
    var raw = escHtml(JSON.stringify(obj, null, 2));
    return raw.replace(/(&quot;(?:\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\&])*?&quot;)(:?)|\b(true|false|null)\b|\b(-?\d+(?:\.\d+)?)\b/g, function (m, str, colon, bool, num) {
      if (str) return colon ? '<span class="syn-k">' + str + '</span>:' : '<span class="syn-s">' + str + '</span>';
      if (bool) return '<span class="syn-b">' + bool + '</span>';
      if (num) return '<span class="syn-n">' + num + '</span>';
      return m;
    });
  }

  function openSearch() {
    if (!modal || !input) return;
    modal.classList.add("open");
    input.focus();
    input.select();
    renderSearch();
  }
  function closeSearch() {
    if (!modal) return;
    modal.classList.remove("open");
  }
  function renderSearch() {
    if (!input || !box) return;
    var q = (input.value || "").trim().toLowerCase();
    var items = Array.isArray(window.__DZ_SEARCH_INDEX__) ? window.__DZ_SEARCH_INDEX__ : [];
    var hits = q
      ? items.filter(function (entry) {
          return (entry.title + " " + entry.path + " " + entry.body).toLowerCase().indexOf(q) !== -1;
        }).slice(0, 10)
      : items.slice(0, 6);
    if (!hits.length) {
      box.innerHTML = "<div style='padding:0.75rem;color:var(--muted);font-size:0.86rem'>" + escHtml(noResultsText) + "</div>";
      return;
    }
    box.innerHTML = hits.map(function (hit) {
      return "<a href='" + escHtml(prefix + hit.path) + "'><strong dir='auto'>" +
        escHtml(hit.title) + "</strong><small dir='auto'>" +
        escHtml(hit.path) + " — " + escHtml(hit.excerpt) + "</small></a>";
    }).join("");
  }

  if (openBtn) openBtn.addEventListener("click", openSearch);
  if (modal) {
    modal.addEventListener("click", function (e) {
      if (e.target === modal) closeSearch();
    });
  }
  if (input) input.addEventListener("input", renderSearch);
  window.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && modal && modal.classList.contains("open")) {
      closeSearch();
    } else if (e.key === "/" && (!document.activeElement || !/INPUT|TEXTAREA/.test(document.activeElement.tagName))) {
      e.preventDefault();
      openSearch();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      openSearch();
    }
  });

  // Interactive Workbench Playground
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
      statusEl.className = "wb-pill" + (sc.statusKind ? " kind-" + sc.statusKind : "");
      document.getElementById("pg-method").textContent = sc.method;
      document.getElementById("pg-req").textContent = sc.req;
      document.getElementById("pg-hdr").textContent = sc.hdr;
      document.getElementById("pg-naive").textContent = sc.naive;
      document.getElementById("pg-safe").textContent = sc.safe;

      var clockBar = document.getElementById("pg-clock-bar");
      if (sc.clock && sc.steps) {
        clockBar.classList.remove("hidden");
        var step = sc.steps[clockIdx] || sc.steps[0];
        document.getElementById("pg-clock-time").textContent = step.time;
        document.getElementById("pg-clock-steps").innerHTML = sc.steps.map(function (st, idx) {
          return '<div class="clock-step' + (idx <= clockIdx ? ' done' : '') + '">' + escHtml(st.label) + '</div>';
        }).join("");
        document.getElementById("pg-output").innerHTML = highlightJson({
          tracking: "yal-265970",
          to_wilaya_name: "Oran",
          status: step.label,
          status_id: step.status_id,
          center_name: step.center,
          updated_at: step.time,
          progress: (clockIdx + 1) + " / " + sc.steps.length
        });
      } else {
        clockBar.classList.add("hidden");
        document.getElementById("pg-output").innerHTML = highlightJson(sc.payload);
      }
    }

    pg.querySelectorAll(".wb-item").forEach(function (tab) {
      tab.addEventListener("click", function () {
        pg.querySelectorAll(".wb-item").forEach(function (t) { t.classList.remove("is-active"); });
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
  document.querySelectorAll(".qs-btn").forEach(function (tab) {
    tab.addEventListener("click", function () {
      var target = tab.getAttribute("data-qs");
      document.querySelectorAll(".qs-btn").forEach(function (t) { t.classList.remove("is-active"); });
      tab.classList.add("is-active");
      document.querySelectorAll(".qs-pane").forEach(function (panel) {
        panel.classList.toggle("hidden", panel.getAttribute("data-qs-panel") !== target);
      });
    });
  });

  // Inline copy buttons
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

  // One-click copy button for code blocks
  document.querySelectorAll("pre:not(.wb-code)").forEach(function (pre) {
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
