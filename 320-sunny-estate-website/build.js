// Builds the static multilingual site into ./site
// Run: node build.js
const fs = require('fs');
const path = require('path');
const cfg = require('./config');
const T = require('./i18n');
const LISTINGS = require('./data/listings').concat(require('./data/listings-more.json'));
const SRC = require('./data/source.json');
// Never show agency logo pictures, photos with another agency's branding, or photos that no longer exist.
{
  const f = path.join(__dirname, 'data', 'blocked-images.json');
  if (fs.existsSync(f)) {
    const b = JSON.parse(fs.readFileSync(f, 'utf8'));
    const blocked = new Set([...(b.logos || []), ...(b.missing || []), ...(b.branded || [])]);
    for (const s of Object.values(SRC)) if (s.imgs) s.imgs = s.imgs.filter((u) => !blocked.has(u));
  }
}

const OUT = path.join(__dirname, 'site');
const ALT_PHOTO = false;
const LANGS = ['en', 'es', 'uk', 'ru'];
const UPDATED = new Date().toISOString().slice(0, 10); // the day the pages were built, so search engines see daily updates
const SITE = cfg.siteUrl.replace(/\/$/, '');

const TOWNS = {
  'Torrevieja': { uk: 'Торрев’єха', ru: 'Торревьеха' },
  'Alicante': { uk: 'Аліканте', ru: 'Аликанте' },
  'San Juan de Alicante': { uk: 'Сан-Хуан-де-Аліканте', ru: 'Сан-Хуан-де-Аликанте' },
  'Benidorm': { uk: 'Бенідорм', ru: 'Бенидорм' },
  'Finestrat': { uk: 'Фінестрат', ru: 'Финестрат' },
  'Calpe': { uk: 'Кальпе', ru: 'Кальпе' },
  'Villajoyosa': { uk: 'Вільяхойоса', ru: 'Вильяхойоса' },
  'Relleu': { uk: 'Реллеу', ru: 'Реллеу' },
  'Bétera': { uk: 'Бетера', ru: 'Бетера' },
  'Estepona': { uk: 'Естепона', ru: 'Эстепона' },
  'Mijas': { uk: 'Міхас', ru: 'Михас' },
  'Marbella': { uk: 'Марбелья', ru: 'Марбелья' },
  'Manilva': { uk: 'Манілва', ru: 'Манильва' },
  'Fuengirola': { uk: 'Фуенхірола', ru: 'Фуэнхирола' },
  'Benahavís': { uk: 'Бенаавіс', ru: 'Бенаавис' },
  'Las Lagunas de Mijas': { uk: 'Лас-Лагунас-де-Міхас', ru: 'Лас-Лагунас-де-Михас' },
};
Object.assign(TOWNS, require('./data/towns-more.json'));
const AREA_KEYS = ['Torrevieja', 'Alicante', 'San Juan de Alicante', 'Benidorm', 'Finestrat', 'Calpe', 'Villajoyosa', 'Relleu'];
const PROVINCE = { cbn: 'Alicante', cbs: 'Alicante', alc: 'Alicante', val: 'Valencia', cds: 'Málaga' };
const LANG_NAMES = { uk: 'Українська', ru: 'Русский', en: 'English', es: 'Español' };

const townName = (town, lang) => (TOWNS[town] && TOWNS[town][lang]) || town;
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const num = (s) => { const m = String(s ?? '').replace(/[.\s]/g, '').match(/\d+/); return m ? +m[0] : null; };
const fmtPrice = (n, lang) => new Intl.NumberFormat(T[lang].numLocale, { style: 'currency', currency: 'EUR', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 }).format(n);
const range = (a) => { const v = a.filter((x) => x != null); if (!v.length) return null; const lo = Math.min(...v), hi = Math.max(...v); return lo === hi ? String(lo) : `${lo}–${hi}`; };

// ---------- listing data ----------
const listings = LISTINGS.filter((l) => l.refs.some((r) => SRC[r] && SRC[r].imgs.length)).map((l, i) => {
  l = { ...l, refs: l.refs.filter((r) => SRC[r]) };
  const units = l.refs.map((r) => {
    const s = SRC[r];
    if (!s) throw new Error('Unknown ref ' + r);
    return { ref: r, price: num(s.price), beds: num(s.beds), baths: num(s.baths), area: num(s.area), plot: num(s.plot), from: !!s.from };
  }).sort((a, b) => a.price - b.price);
  const imgSrc = SRC[l.imgFrom || l.refs.find((r) => SRC[r].imgs.length) || l.refs[0]];
  const imgs = [...new Set(imgSrc.imgs)].slice(0, 12);
  return {
    ...l,
    id: 'SE-' + String(101 + i),
    units,
    price: units[0].price,
    from: units.length > 1 || units[0].from,
    beds: range(units.map((u) => u.beds)),
    bedsMax: Math.max(0, ...units.map((u) => u.beds || 0)),
    baths: range(units.map((u) => u.baths)),
    area: range(units.map((u) => u.area)),
    plot: units.length === 1 ? units[0].plot : null,
    imgs,
    source: l.refs.map((r) => SRC[r].url),
    order: i,
  };
});

// ---------- helpers ----------
const byTown = {}, byRegion = {}, TWINS = {};
for (const l of listings) {
  (byTown[l.town] = byTown[l.town] || []).push(l);
  (byRegion[l.region] = byRegion[l.region] || []).push(l);
  TWINS[l.t.en + l.price] = (TWINS[l.t.en + l.price] || 0) + 1;
}
const similarPool = (l) => (byTown[l.town].length > 6 ? byTown[l.town] : byRegion[l.region]).slice(0, 400);
const FIRST = [...listings].sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || a.order - b.order).slice(0, 24);

const up = (depth) => '../'.repeat(depth);
const pageUrl = (lang, p) => `${SITE}/${lang}/${p}`;
const waLink = (text) => cfg.whatsapp ? `https://wa.me/${cfg.whatsapp}${text ? '?text=' + encodeURIComponent(text) : ''}` : null;
const igLink = `https://www.instagram.com/${cfg.instagram}/`; // the profile page; visitors can send a message from there
const igProfile = `https://www.instagram.com/${cfg.instagram}/`;

const ICON = {
  heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 7.9 3.5 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.5 0 5.6 3.4 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg>',
  bed: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18v-7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v7M3 14h18M3 18v2M21 18v2M7 9V6h4v3"/></svg>',
  bath: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16v3a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-3zM6 12V6a2 2 0 0 1 4 0M7 19l-1 2M17 19l1 2"/></svg>',
  area: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16v16H4zM4 9h5V4M15 20v-5h5"/></svg>',
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/></svg>',
  wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11.9A8 8 0 0 1 8.2 19l-4.2 1.1 1.1-4.1A8 8 0 1 1 20 11.9z"/><path d="M9 8.5c.2-.5.5-.5.8-.5h.5c.2 0 .4.1.5.4l.7 1.6c.1.2 0 .5-.1.6l-.5.6c.6 1.2 1.6 2.1 2.8 2.7l.6-.6c.2-.2.4-.2.6-.1l1.6.7c.3.1.4.3.4.5v.5c0 .3-.2.7-.5.8-1.6.9-4.4-.4-6-2.2C9.6 12.1 8.4 10 9 8.5z"/></svg>',
  ig: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".9"/></svg>',
  phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h3l1.5 4-2 1.2a11 11 0 0 0 5.3 5.3l1.2-2 4 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6 8.5 7 8.5-7"/></svg>',
  share: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
};

const LOGO = `<svg class="logo-mark" viewBox="0 0 48 48" aria-hidden="true"><g class="rays">${Array.from({ length: 12 }, (_, i) => `<rect x="22.6" y="1" width="2.8" height="8" rx="1.4" transform="rotate(${i * 30} 24 24)"/>`).join('')}</g><circle cx="24" cy="24" r="12.5" class="disc"/><text x="24" y="28.2" text-anchor="middle">320</text></svg>`;

function head(lang, { title, desc, page, depth, image, jsonld = [], noindex = false, alternates = true }) {
  const alt = alternates ? LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${pageUrl(l, page)}">`).join('\n') + `\n<link rel="alternate" hreflang="x-default" href="${SITE}/">` : '';
  const img = image || listings[0].imgs[0];
  return `<!doctype html>
<html lang="${T[lang].htmlLang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">' : ''}
<link rel="canonical" href="${pageUrl(lang, page)}">
${alt}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(cfg.brand)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${pageUrl(lang, page)}">
<meta property="og:image" content="${esc(img)}">
<meta property="og:locale" content="${T[lang].locale}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0E2233">
<link rel="icon" href="${up(depth)}assets/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700&family=Unbounded:wght@500;600;700&display=swap">
<link rel="stylesheet" href="${up(depth)}assets/style.css">
${jsonld.map((j) => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join('\n')}
</head>`;
}

function header(lang, page, depth) {
  const t = T[lang];
  const L = (p) => `${up(depth - 1)}${p}`; // links inside the language folder
  const items = [['index.html', t.nav.home], ['properties.html', t.nav.properties], ['areas.html', t.nav.areas], ['buying-guide.html', t.nav.guide], ['about.html', t.nav.about]];
  const cur = (p) => (page === p || (p === 'properties.html' && page.startsWith('property/'))) ? ' aria-current="page"' : '';
  const langLinks = LANGS.map((l) => `<a href="${up(depth)}${l}/${page}" hreflang="${l}" lang="${l}"${l === lang ? ' aria-current="true"' : ''}>${T[l].short}</a>`).join('');
  return `<body data-lang="${lang}" data-page="${page.startsWith('property/') ? 'property' : page.replace('.html', '')}">
<a class="skip" href="#main">${esc(t.skip)}</a>
<header class="site-header">
  <div class="wrap header-row">
    <a class="logo" href="${L('index.html')}" aria-label="${esc(cfg.brand)}">${LOGO}<span class="logo-text">320 <b>Sunny</b> Estate</span></a>
    <nav class="main-nav" id="main-nav" aria-label="Main">
      ${items.map(([p, n]) => `<a href="${L(p)}"${cur(p)}>${esc(n)}</a>`).join('')}
      <a class="nav-cta" href="${L('contact.html')}"${cur('contact.html')}>${esc(t.nav.contact)}</a>
      <div class="nav-langs">${LANGS.map((l) => `<a href="${up(depth)}${l}/${page}" hreflang="${l}" lang="${l}"${l === lang ? ' aria-current="true"' : ''}>${LANG_NAMES[l]}</a>`).join('')}</div>
    </nav>
    <div class="header-tools">
      <a class="fav-link" href="${L('properties.html')}?favs=1" aria-label="${esc(t.filters.favs)}">${ICON.heart}<span class="fav-count" data-fav-count hidden>0</span></a>
      <div class="lang-switch" role="navigation" aria-label="${esc(t.langPicker)}">${langLinks}</div>
      <button class="menu-btn" type="button" aria-expanded="false" aria-controls="main-nav"><span></span><span></span><span class="sr">${esc(t.menu)}</span></button>
    </div>
  </div>
</header>
<main id="main">`;
}

function contactLinks(lang, msg) {
  const t = T[lang];
  const out = [];
  const wa = waLink(msg);
  if (wa) out.push(`<a class="chan chan-wa" href="${wa}" target="_blank" rel="noopener">${ICON.wa}<span>${esc(t.cta.whatsapp)}</span></a>`);
  if (cfg.phone) out.push(`<a class="chan" href="tel:${cfg.phone.replace(/\s/g, '')}">${ICON.phone}<span>${esc(cfg.phone)}</span></a>`);
  if (cfg.email) out.push(`<a class="chan" href="mailto:${cfg.email}">${ICON.mail}<span>${esc(cfg.email)}</span></a>`);
  out.push(`<a class="chan chan-ig" href="${igLink}" target="_blank" rel="noopener">${ICON.ig}<span>${esc(t.cta.instagram)}</span></a>`);
  return `<div class="channels">${out.join('')}</div>`;
}

function footer(lang, depth) {
  const t = T[lang];
  const L = (p) => `${up(depth - 1)}${p}`;
  const float = cfg.whatsapp
    ? `<a class="float-btn wa" href="${waLink()}" target="_blank" rel="noopener" aria-label="WhatsApp">${ICON.wa}</a>`
    : `<a class="float-btn ig" href="${igLink}" target="_blank" rel="noopener" aria-label="${esc(t.cta.instagram)}">${ICON.ig}</a>`;
  return `</main>
<footer class="site-footer">
  <div class="wrap footer-grid">
    <div>
      <a class="logo logo-light" href="${L('index.html')}">${LOGO}<span class="logo-text">320 <b>Sunny</b> Estate</span></a>
      <p class="footer-tag">${esc(t.footer.tagline)}</p>
      <p class="footer-agent">${esc(cfg.agent)} · ${esc(t.role)}${cfg.raicv ? ` · RAICV ${esc(cfg.raicv)}` : ''}</p>
    </div>
    <div>
      <h2>${esc(t.footer.explore)}</h2>
      <ul>${[['properties.html', t.nav.properties], ['areas.html', t.nav.areas], ['buying-guide.html', t.nav.guide], ['about.html', t.nav.about], ['contact.html', t.nav.contact]].map(([p, n]) => `<li><a href="${L(p)}">${esc(n)}</a></li>`).join('')}</ul>
    </div>
    <div>
      <h2>${esc(t.footer.contact)}</h2>
      ${contactLinks(lang)}
      ${cfg.officeAddress ? `<p class="footer-addr">${esc(cfg.officeAddress)}</p>` : ''}
    </div>
    <div>
      <h2>${esc(t.langPicker)}</h2>
      <ul>${LANGS.map((l) => `<li><a href="${up(depth)}${l}/index.html" lang="${l}">${LANG_NAMES[l]}</a></li>`).join('')}</ul>
    </div>
  </div>
  <div class="wrap footer-bottom">
    <span>© 2026 ${esc(cfg.brand)}. ${esc(t.footer.rights)}</span>
    <span><a href="${L('privacy.html')}">${esc(t.footer.privacy)}</a> · <a href="${L('legal.html')}">${esc(t.footer.legalNotice)}</a></span>
  </div>
</footer>
${float}
<script>window.SUNNY=${JSON.stringify({ lang, numLocale: t.numLocale, t: { fav: t.cta.fav, unfav: t.cta.unfav, copied: t.cta.copied, sending: t.cta.sending, send: t.cta.send, ok: t.form.ok, err: t.form.err, required: t.form.required, results: { one: t.filters.results(1), few: t.filters.results(2), many: t.filters.results(5), other: t.filters.results(lang === 'uk' || lang === 'ru' ? 5 : 2) } } })};</script>
<script src="${up(depth)}assets/app.js" defer></script>
</body>
</html>`;
}

function cardHtml(v) {
  return `<article class="card" data-slug="${v.slug}">
  <a class="card-media" href="${v.href}" tabindex="-1" aria-hidden="true">
    <img src="${v.img}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">
    <span class="badge ${v.status}">${v.statusLabel}</span>
  </a>
  <button class="fav" type="button" data-fav="${v.slug}" aria-pressed="false" aria-label="${v.favLabel}">${ICON.heart}</button>
  <div class="card-body">
    <p class="card-loc">${ICON.pin}${v.loc}</p>
    <h3><a href="${v.href}">${v.title}</a></h3>
    <p class="price"><small>${v.from}</small> ${v.price}</p>
    <ul class="specs"><li data-s>${ICON.bed}${v.beds}</li><li data-s>${ICON.bath}${v.baths}</li><li data-s>${ICON.area}${v.area}</li></ul>
  </div>
</article>`;
}

function card(l, lang, depth) {
  const t = T[lang];
  return cardHtml({
    slug: l.slug, href: `${up(depth - 1)}property/${l.slug}.html`, img: esc(l.imgs[0]), status: l.status, statusLabel: esc(t.status[l.status]), favLabel: esc(t.cta.fav),
    loc: esc(`${townName(l.town, lang)} · ${t.region[l.region]}`), title: esc(l.t[lang]), from: l.from ? esc(t.spec.from) : '', price: fmtPrice(l.price, lang),
    beds: l.beds ? `${l.beds} ${esc(t.spec.bedsShort)}` : '', baths: l.baths ? `${l.baths} ${esc(t.spec.bathsShort)}` : '', area: l.area ? `${l.area} m²` : '',
  }).replace(/<li data-s>(<svg[^]*?<\/svg>)<\/li>/g, '');
}

function cardTemplate(lang) {
  const t = T[lang];
  const k = ['slug', 'img', 'status', 'statusLabel', 'loc', 'title', 'from', 'price', 'beds', 'baths', 'area'];
  const v = Object.fromEntries(k.map((x) => [x, `{{${x}}}`]));
  return `<template id="card-tpl">${cardHtml({ ...v, href: 'property/{{slug}}.html', favLabel: esc(t.cta.fav) })}</template>`;
}

function requestForm(lang, depth, { type = 'question', ref = '', compact = false, id = 'request' } = {}) {
  const t = T[lang], f = t.form;
  const types = Object.entries(f.types).map(([k, v]) => `<option value="${k}"${k === type ? ' selected' : ''}>${esc(v)}</option>`).join('');
  const contactBy = Object.entries(f.contactOpts).map(([k, v], i) => `<label class="pill"><input type="radio" name="contact_by" value="${k}"${i === 0 ? ' checked' : ''}><span>${esc(v)}</span></label>`).join('');
  const replyLang = LANGS.map((l) => `<option value="${l}"${l === lang ? ' selected' : ''}>${LANG_NAMES[l]}</option>`).join('');
  const budget = f.budgetOpts.map((b) => `<option>${esc(b)}</option>`).join('');
  return `<form class="request-form${compact ? ' compact' : ''}" id="${id}" name="request" method="POST" action="/${lang}/thanks.html" data-netlify="true" netlify-honeypot="company" novalidate>
  <input type="hidden" name="form-name" value="request">
  <input type="hidden" name="page_lang" value="${lang}">
  <input type="hidden" name="page_url" value="">
  <p class="hp"><label>Company <input name="company" tabindex="-1" autocomplete="off"></label></p>
  <div class="field full">
    <label for="${id}-type">${esc(f.type)}</label>
    <select id="${id}-type" name="request_type">${types}</select>
  </div>
  <div class="field">
    <label for="${id}-name">${esc(f.name)} <span class="req">*</span></label>
    <input id="${id}-name" name="name" autocomplete="name" required>
  </div>
  <div class="field">
    <label for="${id}-phone">${esc(f.phone)} <span class="req">*</span></label>
    <input id="${id}-phone" name="phone" type="tel" autocomplete="tel" required>
  </div>
  <div class="field">
    <label for="${id}-email">${esc(f.email)}</label>
    <input id="${id}-email" name="email" type="email" autocomplete="email">
  </div>
  <div class="field">
    <label for="${id}-lang">${esc(f.lang)}</label>
    <select id="${id}-lang" name="reply_language">${replyLang}</select>
  </div>
  <fieldset class="field full">
    <legend>${esc(f.contactBy)}</legend>
    <div class="pills">${contactBy}</div>
  </fieldset>
  ${compact ? '<input type="hidden" name="preferred_date" value=""><input type="hidden" name="budget" value="">' : `<div class="field" data-show-for="viewing callback">
    <label for="${id}-date">${esc(f.date)}</label>
    <input id="${id}-date" name="preferred_date" type="date">
  </div>
  <div class="field" data-show-for="search invest viewing question other">
    <label for="${id}-budget">${esc(f.budget)}</label>
    <select id="${id}-budget" name="budget"><option value="">—</option>${budget}</select>
  </div>`}
  ${ref ? `<div class="field full"><label for="${id}-ref">${esc(f.ref)}</label><input id="${id}-ref" name="property" value="${esc(ref)}" readonly></div>` : '<input type="hidden" name="property" value="">'}
  <div class="field full">
    <label for="${id}-msg">${esc(f.message)}</label>
    <textarea id="${id}-msg" name="message" rows="${compact ? 3 : 5}" placeholder="${esc(f.messagePh)}"></textarea>
  </div>
  <label class="consent full"><input type="checkbox" name="consent" value="yes" required> <span>${esc(f.consent)} <a href="${up(depth - 1)}privacy.html" target="_blank">${esc(f.privacy)}</a>. <span class="req">*</span></span></label>
  <div class="full form-actions">
    <button class="btn btn-sun" type="submit">${esc(t.cta.send)} ${ICON.arrow}</button>
    <p class="form-status" role="status" aria-live="polite"></p>
  </div>
</form>`;
}

// ---------- JSON-LD ----------
const agentLd = (lang) => ({
  '@context': 'https://schema.org', '@type': 'RealEstateAgent', '@id': SITE + '/#agent',
  name: cfg.brand, url: pageUrl(lang, 'index.html'), image: listings[0].imgs[0], logo: SITE + '/assets/favicon.svg',
  description: T[lang].home.metaDesc,
  founder: { '@type': 'Person', name: cfg.agent, jobTitle: 'Independent real estate agent' },
  areaServed: ['Costa Blanca', 'Alicante', 'Torrevieja', 'Benidorm', 'Finestrat', 'Calpe', 'Villajoyosa', 'San Juan de Alicante', 'Costa del Sol'].map((n) => ({ '@type': 'Place', name: n })),
  knowsLanguage: cfg.speaks,
  sameAs: [igProfile],
  ...(cfg.phone ? { telephone: cfg.phone } : {}),
  ...(cfg.email ? { email: cfg.email } : {}),
  address: { '@type': 'PostalAddress', addressLocality: 'Alicante', addressRegion: 'Comunidad Valenciana', addressCountry: 'ES', ...(cfg.officeAddress ? { streetAddress: cfg.officeAddress } : {}) },
});
const crumbs = (lang, list) => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: list.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: pageUrl(lang, p) })),
});
const listingLd = (l, lang) => ({
  '@context': 'https://schema.org', '@type': 'RealEstateListing',
  name: l.t[lang], description: l.d[lang], url: pageUrl(lang, `property/${l.slug}.html`), image: l.imgs.slice(0, 6), datePosted: UPDATED, inLanguage: lang,
  offers: { '@type': 'Offer', price: l.price, priceCurrency: 'EUR', availability: 'https://schema.org/InStock', seller: { '@id': SITE + '/#agent' } },
  about: {
    '@type': l.type === 'villa' ? 'SingleFamilyResidence' : 'Apartment',
    ...(l.units[0].beds ? { numberOfBedrooms: l.units[0].beds } : {}),
    ...(l.units[0].baths ? { numberOfBathroomsTotal: l.units[0].baths } : {}),
    ...(l.units[0].area ? { floorSize: { '@type': 'QuantitativeValue', value: l.units[0].area, unitCode: 'MTK' } } : {}),
    address: { '@type': 'PostalAddress', addressLocality: l.town, addressRegion: PROVINCE[l.region], addressCountry: 'ES' },
  },
});

// ---------- pages ----------
function homePage(lang) {
  const t = T[lang], h = t.home, depth = 1;
  const featured = listings.filter((l) => l.featured).slice(0, 6);
  const hero = SRC['QU3435'].imgs[0];
  const towns = AREA_KEYS.map((k) => ({ k, n: listings.filter((l) => l.town === k).length, img: (listings.find((l) => l.town === k) || {}).imgs?.[0] }));
  const opts = (obj) => Object.entries(obj).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('');
  const maxOpts = [150000, 300000, 500000, 750000, 1000000, 2000000, 3000000, 5000000, 10000000].map((v) => `<option value="${v}">${fmtPrice(v, lang)}</option>`).join('');
  return head(lang, {
    title: h.metaTitle, desc: h.metaDesc, page: 'index.html', depth, image: hero,
    jsonld: [agentLd(lang), { '@context': 'https://schema.org', '@type': 'WebSite', name: cfg.brand, url: SITE + '/', inLanguage: LANGS }],
  }) + header(lang, 'index.html', depth) + `
<section class="hero">
  <img class="hero-img" src="${esc(hero)}" alt="" fetchpriority="high" referrerpolicy="no-referrer">
  <div class="wrap hero-inner">
    <p class="eyebrow">${esc(h.eyebrow)}</p>
    <h1>${esc(h.h1)}</h1>
    <p class="lead">${esc(h.lead)}</p>
    <form class="hero-search" action="properties.html" method="get" role="search">
      <label><span>${esc(t.filters.region)}</span><select name="region"><option value="">${esc(t.filters.any)}</option>${opts(t.region)}</select></label>
      <label><span>${esc(t.filters.type)}</span><select name="type"><option value="">${esc(t.filters.any)}</option>${opts(t.type)}</select></label>
      <label><span>${esc(t.filters.max)}</span><select name="max"><option value="">${esc(t.filters.any)}</option>${maxOpts}</select></label>
      <label><span>${esc(t.filters.beds)}</span><select name="beds"><option value="">${esc(t.filters.bedsAny)}</option><option value="1">1+</option><option value="2">2+</option><option value="3">3+</option><option value="4">4+</option></select></label>
      <button class="btn btn-sun" type="submit">${esc(t.cta.find)} ${ICON.arrow}</button>
    </form>
  </div>
</section>
<section class="stats" aria-label="320 Sunny Estate">
  <div class="wrap stats-row">${h.stats.map(([n, l]) => `<div class="stat"><b>${esc(n)}</b><span>${esc(l)}</span></div>`).join('')}</div>
</section>
<section class="section">
  <div class="wrap">
    <div class="section-head"><div><h2>${esc(h.featured)}</h2><p>${esc(h.featuredSub)}</p></div><a class="link-arrow" href="properties.html">${esc(t.cta.all)} ${ICON.arrow}</a></div>
    <div class="grid cards">${featured.map((l) => card(l, lang, depth)).join('')}</div>
  </div>
</section>
<section class="section why">
  <div class="wrap">
    <h2>${esc(h.whyTitle)}</h2>
    <div class="why-grid">${h.why.map(([a, b]) => `<div class="why-item"><span class="why-icon">${ICON.check}</span><h3>${esc(a)}</h3><p>${esc(b)}</p></div>`).join('')}</div>
    <p class="partners-note">${esc(t.partners)}</p>
    <div class="why-cta"><a class="btn btn-sea" href="contact.html?type=search">${esc(t.cta.find)}</a><a class="btn btn-ghost" href="about.html">${esc(t.nav.about)}</a></div>
  </div>
</section>
<section class="section steps-section">
  <div class="wrap">
    <h2>${esc(h.stepsTitle)}</h2>
    <ol class="steps">${h.steps.map(([a, b]) => `<li><h3>${esc(a)}</h3><p>${esc(b)}</p></li>`).join('')}</ol>
    <p class="center"><a class="link-arrow" href="buying-guide.html">${esc(t.nav.guide)} ${ICON.arrow}</a></p>
  </div>
</section>
<section class="section areas-teaser">
  <div class="wrap">
    <div class="section-head"><div><h2>${esc(h.areasTitle)}</h2><p>${esc(h.areasSub)}</p></div><a class="link-arrow" href="areas.html">${esc(t.nav.areas)} ${ICON.arrow}</a></div>
    <div class="town-grid">${towns.filter((x) => x.n).map((x) => `<a class="town" href="properties.html?town=${encodeURIComponent(x.k)}"><img src="${esc(x.img)}" alt="" loading="lazy" referrerpolicy="no-referrer"><span class="town-name">${esc(townName(x.k, lang))}</span><span class="town-count">${esc(t.filters.results(x.n))}</span></a>`).join('')}</div>
  </div>
</section>
<section class="section request-band" id="request-section">
  <div class="wrap request-grid">
    <div><h2>${esc(h.requestTitle)}</h2><p class="lead">${esc(h.requestSub)}</p><p class="muted">${esc(t.contactDirect)}:</p>${contactLinks(lang)}</div>
    ${requestForm(lang, depth, { type: 'search', compact: true, id: 'home-request' })}
  </div>
</section>` + footer(lang, depth);
}

function propertiesPage(lang) {
  const t = T[lang], f = t.filters, depth = 1;
  const towns = [...new Set(listings.map((l) => l.town))].sort((a, b) => townName(a, lang).localeCompare(townName(b, lang), t.numLocale));
  const sel = (name, label, opts) => `<label class="flt"><span>${esc(label)}</span><select name="${name}" id="f-${name}"><option value="">${esc(f.any)}</option>${opts}</select></label>`;
  const o = (obj) => Object.entries(obj).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('');
  const prices = [100000, 150000, 200000, 300000, 500000, 750000, 1000000, 2000000, 3000000, 5000000, 10000000];
  return head(lang, {
    title: t.props.metaTitle, desc: t.props.metaDesc, page: 'properties.html', depth,
    jsonld: [crumbs(lang, [[t.nav.home, 'index.html'], [t.nav.properties, 'properties.html']]), {
      '@context': 'https://schema.org', '@type': 'ItemList', name: t.props.h1,
      itemListElement: listings.map((l, i) => ({ '@type': 'ListItem', position: i + 1, url: pageUrl(lang, `property/${l.slug}.html`), name: l.t[lang] })),
    }],
  }) + header(lang, 'properties.html', depth) + `
<section class="page-head"><div class="wrap"><h1>${esc(t.props.h1)}</h1><p class="lead">${esc(t.props.lead)}</p></div></section>
<section class="section tight">
  <div class="wrap">
    <form class="filters" id="filters" role="search" aria-label="${esc(f.title)}">
      <label class="flt flt-q"><span>${esc(f.search)}</span><input type="search" name="q" id="f-q" placeholder="${esc(f.search)}"></label>
      ${sel('region', f.region, o(t.region))}
      ${sel('town', f.town, towns.map((x) => `<option value="${esc(x)}">${esc(townName(x, lang))}</option>`).join(''))}
      ${sel('type', f.type, o(t.type))}
      ${sel('status', f.status, o(t.status))}
      ${sel('min', f.min, prices.map((v) => `<option value="${v}">${fmtPrice(v, lang)}</option>`).join(''))}
      ${sel('max', f.max, prices.map((v) => `<option value="${v}">${fmtPrice(v, lang)}</option>`).join(''))}
      <label class="flt"><span>${esc(f.beds)}</span><select name="beds" id="f-beds"><option value="">${esc(f.bedsAny)}</option><option value="1">1+</option><option value="2">2+</option><option value="3">3+</option><option value="4">4+</option></select></label>
      <label class="flt"><span>${esc(f.sort)}</span><select name="sort" id="f-sort"><option value="">${esc(f.sortFeatured)}</option><option value="low">${esc(f.sortLow)}</option><option value="high">${esc(f.sortHigh)}</option><option value="new">${esc(f.sortNew)}</option></select></label>
      <div class="flt-actions">
        <label class="toggle"><input type="checkbox" name="favs" id="f-favs" value="1"> <span>${ICON.heart} ${esc(f.favs)}</span></label>
        <button type="reset" class="btn-text">${esc(f.reset)}</button>
      </div>
    </form>
    <p class="results-count" id="results-count" aria-live="polite">${esc(f.results(listings.length))}</p>
    <div class="grid cards" id="results">${FIRST.map((l) => card(l, lang, depth)).join('')}</div>
    ${cardTemplate(lang)}
    <p class="more-wrap"><button class="btn btn-ghost" type="button" id="more">${esc(t.cta.more)}</button></p>
    <div class="empty" id="empty" hidden><p>${esc(f.none)}</p><a class="btn btn-sea" href="contact.html?type=search">${esc(f.noneCta)}</a></div>
  </div>
</section>` + footer(lang, depth);
}

function propertyPage(l, lang) {
  const t = T[lang], p = t.prop, s = t.spec, depth = 2;
  const page = `property/${l.slug}.html`;
  const loc = `${townName(l.town, lang)}, ${t.region[l.region]}`;
  const refLabel = `${l.id} · ${l.t[lang]}`;
  const priceStr = (l.from ? s.from + ' ' : '') + fmtPrice(l.price, lang);
  const specs = [
    l.beds && [s.beds, l.beds, ICON.bed], l.baths && [s.baths, l.baths, ICON.bath], l.area && [s.area, l.area + ' m²', ICON.area],
    l.plot && [s.plot, l.plot + ' m²', ICON.area], l.floor && [s.floor, l.floor, ''], l.delivery && [s.delivery, l.delivery.split('-').reverse().join('/'), ''],
  ].filter(Boolean);
  const similar = similarPool(l).filter((x) => x.slug !== l.slug).map((x) => ({ x, score: (x.town === l.town ? 3 : 0) + (x.region === l.region ? 2 : 0) + (x.type === l.type ? 1 : 0) - Math.abs(Math.log(x.price / l.price)) }))
    .sort((a, b) => b.score - a.score).slice(0, 3).map((o) => o.x);
  const waMsg = `${refLabel} — ${pageUrl(lang, page)}`;
  const twin = TWINS[l.t.en + l.price] > 1 ? ` (${l.id})` : '';
  const desc = `${l.t[lang]}. ${t.region[l.region]}: ${t.type[l.type].toLowerCase()}, ${t.status[l.status].toLowerCase()}, ${priceStr}. ${l.d[lang]}`.slice(0, 300);
  return head(lang, {
    title: `${l.t[lang]}${twin} ${p.titleSuffix}, ${priceStr} | ${cfg.brand}`, desc, page, depth, image: l.imgs[0],
    jsonld: [listingLd(l, lang), crumbs(lang, [[t.nav.home, 'index.html'], [t.nav.properties, 'properties.html'], [l.t[lang], page]])],
  }) + header(lang, page, depth) + `
<div class="wrap crumbs"><a href="../index.html">${esc(t.nav.home)}</a> / <a href="../properties.html">${esc(t.nav.properties)}</a> / <span>${esc(townName(l.town, lang))}</span></div>
<section class="gallery" data-gallery>
  <div class="wrap gallery-grid">
    <button class="g-main" type="button" data-open="0" aria-label="${esc(p.openGallery)}"><img src="${esc(l.imgs[0])}" alt="${esc(l.t[lang])}" referrerpolicy="no-referrer"></button>
    ${l.imgs.slice(1, 5).map((src, i) => `<button class="g-thumb" type="button" data-open="${i + 1}" aria-label="${esc(p.photo)} ${i + 2}"><img src="${esc(src)}" alt="" loading="lazy" referrerpolicy="no-referrer">${i === 3 && l.imgs.length > 5 ? `<span class="g-more">+${l.imgs.length - 5}</span>` : ''}</button>`).join('')}
  </div>
  <template id="gallery-data">${JSON.stringify(l.imgs)}</template>
</section>
<div class="lightbox" id="lightbox" hidden role="dialog" aria-modal="true" aria-label="${esc(l.t[lang])}">
  <button class="lb-close" type="button" aria-label="${esc(t.close)}">×</button>
  <button class="lb-prev" type="button" aria-label="${esc(p.prev)}">‹</button>
  <img alt="" referrerpolicy="no-referrer">
  <button class="lb-next" type="button" aria-label="${esc(p.next)}">›</button>
  <p class="lb-count"><span data-lb-i>1</span> ${esc(p.of)} ${l.imgs.length}</p>
</div>
<section class="section tight">
  <div class="wrap prop-layout">
    <article class="prop-main">
      <p class="prop-tags"><span class="badge ${l.status}">${esc(t.status[l.status])}</span><span class="tag">${esc(t.type[l.type])}</span><span class="tag ref">${esc(s.ref)} ${l.id}</span></p>
      <h1>${esc(l.t[lang])}</h1>
      <p class="prop-loc">${ICON.pin}${esc(loc)}</p>
      <dl class="spec-row">${specs.map(([k, v, ic]) => `<div><dt>${esc(k)}</dt><dd>${ic}${esc(v)}</dd></div>`).join('')}</dl>
      <h2>${esc(p.description)}</h2>
      <p class="prop-desc">${esc(l.d[lang])}</p>
      ${l.units.length > 1 ? `<h2>${esc(t.units.title)}</h2>
      <div class="table-wrap"><table class="units"><thead><tr><th>${esc(t.units.unit)}</th><th>${esc(s.beds)}</th><th>${esc(s.baths)}</th><th>${esc(s.area)}</th><th>${esc(t.units.price)}</th><th></th></tr></thead><tbody>
      ${l.units.map((u, i) => `<tr><td>${l.id}-${i + 1}</td><td>${u.beds ?? '—'}</td><td>${u.baths ?? '—'}</td><td>${u.area ? u.area + ' m²' : '—'}</td><td class="num">${fmtPrice(u.price, lang)}</td><td><a href="#enquire" data-unit="${l.id}-${i + 1}">${esc(t.cta.viewing)}</a></td></tr>`).join('')}
      </tbody></table></div>` : ''}
      <h2>${esc(p.features)}</h2>
      <ul class="features">${l.feats.map((k) => `<li>${ICON.check}${esc(t.feat[k])}</li>`).join('')}</ul>
      <section class="mortgage" aria-labelledby="mc-title">
        <h2 id="mc-title">${esc(p.mortgage)}</h2>
        <form class="mc" id="mortgage">
          <label><span>${esc(p.mPrice)}</span><input type="number" id="mc-price" value="${l.price}" min="10000" step="1000" inputmode="numeric"></label>
          <label><span>${esc(p.mDown)}</span><input type="number" id="mc-down" value="30" min="0" max="100" step="1" inputmode="numeric"></label>
          <label><span>${esc(p.mRate)}</span><input type="number" id="mc-rate" value="3.5" min="0" max="15" step="0.1" inputmode="decimal"></label>
          <label><span>${esc(p.mYears)}</span><input type="number" id="mc-years" value="25" min="1" max="40" step="1" inputmode="numeric"></label>
        </form>
        <p class="mc-result">${esc(p.mMonthly)}: <output id="mc-out" for="mc-price mc-down mc-rate mc-years">—</output></p>
        <p class="note">${esc(p.mNote)}</p>
      </section>
      <p class="note">${esc(p.disclaimer)}</p>
    </article>
    <aside class="prop-side">
      <div class="side-card">
        <p class="side-price">${l.from ? `<small>${esc(s.from)}</small> ` : ''}${fmtPrice(l.price, lang)}</p>
        <p class="side-ref">${esc(s.ref)} ${l.id}</p>
        <a class="btn btn-sun block" href="#enquire" data-set-type="viewing">${esc(t.cta.viewing)}</a>
        <a class="btn btn-sea block" href="#enquire" data-set-type="question">${esc(t.cta.question)}</a>
        <a class="btn btn-ghost block" href="#enquire" data-set-type="callback">${esc(t.cta.callback)}</a>
        ${contactLinks(lang, waMsg)}
        <div class="side-actions">
          <button class="btn-text fav-inline" type="button" data-fav="${l.slug}" aria-pressed="false">${ICON.heart}<span data-fav-label>${esc(t.cta.fav)}</span></button>
          <button class="btn-text" type="button" data-share>${ICON.share}<span>${esc(t.cta.share)}</span></button>
        </div>
      </div>
    </aside>
  </div>
</section>
<div class="mobile-cta"><a class="btn btn-sun" href="#enquire" data-set-type="viewing">${esc(t.cta.viewing)}</a>${cfg.whatsapp ? `<a class="btn btn-wa" href="${waLink(waMsg)}" target="_blank" rel="noopener" aria-label="WhatsApp">${ICON.wa}</a>` : `<a class="btn btn-ig" href="${igLink}" target="_blank" rel="noopener" aria-label="${esc(t.cta.instagram)}">${ICON.ig}</a>`}</div>
<section class="section request-band" id="enquire">
  <div class="wrap request-grid">
    <div><h2>${esc(p.enquire)}</h2><p class="lead">${esc(p.enquireSub)}</p><p class="muted">${esc(refLabel)}</p></div>
    ${requestForm(lang, depth, { type: 'viewing', ref: refLabel, id: 'prop-request' })}
  </div>
</section>
<section class="section">
  <div class="wrap">
    <div class="section-head"><h2>${esc(p.similar)}</h2><a class="link-arrow" href="../properties.html">${esc(p.back)} ${ICON.arrow}</a></div>
    <div class="grid cards">${similar.map((x) => card(x, lang, depth)).join('')}</div>
  </div>
</section>` + footer(lang, depth);
}

const moreTowns = (lang) => Object.keys(byTown).filter((k) => ['cbn', 'cbs', 'alc'].includes(byTown[k][0].region) && !AREA_KEYS.includes(k))
  .sort((a, b) => townName(a, lang).localeCompare(townName(b, lang), T[lang].numLocale))
  .map((k) => `<a href="properties.html?town=${encodeURIComponent(k)}">${esc(townName(k, lang))} (${byTown[k].length})</a>`).join('');

// ---------- areas grouped by region ----------
const CB_REGIONS = ['cbn', 'cbs', 'alc'];
const OTHER_REGIONS = () => Object.keys(byRegion).filter((r) => !CB_REGIONS.includes(r)).sort((a, b) => (a === 'oth') - (b === 'oth') || byRegion[b].length - byRegion[a].length);
const regionListings = (keys) => keys.flatMap((r) => byRegion[r] || []);
const regionMeta = (ls, lang) => `${esc(T[lang].filters.results(ls.length))} · ${esc(T[lang].spec.from)} ${fmtPrice(Math.min(...ls.map((l) => l.price)), lang)}`;
const regionTowns = (r, lang) => {
  const c = {};
  for (const l of byRegion[r] || []) c[l.town] = (c[l.town] || 0) + 1;
  return Object.keys(c).sort((a, b) => townName(a, lang).localeCompare(townName(b, lang), T[lang].numLocale))
    .map((k) => `<a href="properties.html?region=${r}&amp;town=${encodeURIComponent(k)}">${esc(townName(k, lang))} (${c[k]})</a>`).join('');
};
const regionJump = (lang, cls) => {
  const a = T[lang].areas;
  const cb = regionListings(CB_REGIONS);
  return `<nav class="${cls}" aria-label="${esc(a.jump)}"><span>${esc(a.jump)}:</span> <a href="#costa-blanca">${esc(a.cbName)} (${cb.length})</a>${OTHER_REGIONS().map((r) => `<a href="#region-${r}">${esc(T[lang].region[r])} (${byRegion[r].length})</a>`).join('')}</nav>`;
};

function areasPage(lang) {
  const t = T[lang], a = t.areas, depth = 1;
  const cb = regionListings(CB_REGIONS);
  return head(lang, { title: a.metaTitle, desc: a.metaDesc, page: 'areas.html', depth, jsonld: [crumbs(lang, [[t.nav.home, 'index.html'], [t.nav.areas, 'areas.html']])] })
    + header(lang, 'areas.html', depth) + `
<section class="page-head"><div class="wrap"><h1>${esc(a.h1)}</h1><p class="lead">${esc(a.lead)}</p>${regionJump(lang, 'region-jump')}</div></section>
<section class="section tight" id="costa-blanca">
  <div class="wrap region-head"><h2 class="region-title">${esc(a.regionTitle.cb)}</h2><p class="area-meta">${regionMeta(cb, lang)}</p>
    <p class="region-links">${CB_REGIONS.map((r) => `<a class="link-arrow" href="properties.html?region=${r}">${esc(t.region[r])} ${ICON.arrow}</a>`).join(' ')}</p></div>
  <div class="wrap areas-list">
    ${a.list.map(([name, text], i) => {
      const key = AREA_KEYS[i];
      const ls = listings.filter((l) => l.town === key);
      const min = ls.length ? Math.min(...ls.map((l) => l.price)) : null;
      return `<article class="area" id="${key.toLowerCase().replace(/[^a-z]+/g, '-')}">
      ${ls[0] ? `<img src="${esc(ls[0].imgs[0])}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}
      <div><h3>${esc(name)}</h3><p>${esc(text)}</p>
      ${ls.length ? `<p class="area-meta">${esc(t.filters.results(ls.length))} · ${esc(t.spec.from)} ${fmtPrice(min, lang)}</p><a class="link-arrow" href="properties.html?town=${encodeURIComponent(key)}">${esc(a.see)} ${esc(townName(key, lang))} ${ICON.arrow}</a>` : ''}</div>
    </article>`;
    }).join('')}
    <article class="area area-other"><div><h3>${esc(a.moreTowns)}</h3><p class="town-links">${moreTowns(lang)}</p></div></article>
  </div>
</section>
${OTHER_REGIONS().map((r) => {
    const ls = byRegion[r];
    return `<section class="section tight region-block" id="region-${r}">
  <div class="wrap areas-list"><article class="area">
    <img src="${esc(ls[0].imgs[0])}" alt="" loading="lazy" referrerpolicy="no-referrer">
    <div><h2 class="region-title">${esc(a.regionTitle[r] || t.region[r])}</h2><p class="area-meta">${regionMeta(ls, lang)}</p>
    <p class="town-links">${regionTowns(r, lang)}</p>
    <a class="link-arrow" href="properties.html?region=${r}">${esc(a.allIn)}: ${esc(t.region[r])} ${ICON.arrow}</a></div>
  </article></div>
</section>`;
  }).join('')}` + footer(lang, depth);
}

function guidePage(lang) {
  const t = T[lang], g = t.guide, depth = 1;
  return head(lang, {
    title: g.metaTitle, desc: g.metaDesc, page: 'buying-guide.html', depth,
    jsonld: [
      crumbs(lang, [[t.nav.home, 'index.html'], [t.nav.guide, 'buying-guide.html']]),
      { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: g.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
      { '@context': 'https://schema.org', '@type': 'HowTo', name: g.h1, step: g.steps.map(([n, x], i) => ({ '@type': 'HowToStep', position: i + 1, name: n, text: x })) },
    ],
  }) + header(lang, 'buying-guide.html', depth) + `
<section class="page-head"><div class="wrap"><h1>${esc(g.h1)}</h1><p class="lead">${esc(g.lead)}</p></div></section>
<section class="section tight">
  <div class="wrap prose-wrap">
    <h2>${esc(g.stepsTitle)}</h2>
    <ol class="steps vertical">${g.steps.map(([a, b]) => `<li><h3>${esc(a)}</h3><p>${esc(b)}</p></li>`).join('')}</ol>
    <h2>${esc(g.costsTitle)}</h2>
    <dl class="costs">${g.costs.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>
    <p class="note">${esc(g.costsNote)}</p>
    <h2>${esc(g.faqTitle)}</h2>
    <div class="faq">${g.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>
    <p class="cta-row"><a class="btn btn-sun" href="contact.html?type=question">${esc(t.cta.question)}</a><a class="btn btn-ghost" href="properties.html">${esc(t.cta.all)}</a></p>
  </div>
</section>` + footer(lang, depth);
}

function aboutPage(lang) {
  const t = T[lang], a = t.about, depth = 1;
  const photo = fs.existsSync(path.join(__dirname, 'assets', 'natalia.jpg'));
  return head(lang, {
    title: a.metaTitle, desc: a.metaDesc, page: 'about.html', depth,
    jsonld: [agentLd(lang), { '@context': 'https://schema.org', '@type': 'Person', name: cfg.agent, jobTitle: 'Independent real estate agent', image: SITE + '/assets/natalia.jpg', worksFor: { '@id': SITE + '/#agent' }, knowsLanguage: cfg.speaks, sameAs: [igProfile] }],
  }) + header(lang, 'about.html', depth) + `
<section class="section about">
  <div class="wrap about-grid">
    <figure class="about-photo">${photo ? `<img src="../assets/natalia.jpg" alt="${esc(a.photoAlt)}">` : `<div class="photo-placeholder" role="img" aria-label="${esc(a.photoAlt)}">${LOGO}<span>N</span></div>`}</figure>
    <div class="about-text">
      <p class="eyebrow dark">${esc(cfg.agent)} · ${esc(t.role)}</p>
      <h1>${esc(a.h1)}</h1>
      <p class="about-quote">${esc(a.lead)}</p>
      ${a.body.map((p) => `<p>${esc(p)}</p>`).join('')}
      ${contactLinks(lang)}
      <p class="langs">${cfg.speaks.map((l) => `<span class="tag">${LANG_NAMES[l]}</span>`).join('')}</p>
    </div>
  </div>
</section>
<section class="section why">
  <div class="wrap">
    <h2>${esc(a.expertTitle)}</h2>
    <ul class="expert">${a.expert.map((x) => `<li>${ICON.check}<span>${esc(x)}</span></li>`).join('')}</ul>
    <div class="why-cta"><a class="btn btn-sun" href="contact.html?type=search">${esc(t.cta.find)}</a><a class="btn btn-ghost" href="${igProfile}" target="_blank" rel="noopener">${ICON.ig} @${esc(cfg.instagram)}</a></div>
  </div>
</section>` + footer(lang, depth);
}

function contactPage(lang) {
  const t = T[lang], c = t.contact, depth = 1;
  return head(lang, { title: c.metaTitle, desc: c.metaDesc, page: 'contact.html', depth, jsonld: [agentLd(lang)] })
    + header(lang, 'contact.html', depth) + `
<section class="page-head"><div class="wrap"><h1>${esc(c.h1)}</h1><p class="lead">${esc(c.lead)}</p></div></section>
<section class="section tight">
  <div class="wrap request-grid contact-grid">
    <div>
      <h2>${esc(t.form.title)}</h2><p>${esc(t.form.intro)}</p>
      <p class="muted">${esc(t.contactDirect)}:</p>
      ${contactLinks(lang)}
      ${cfg.officeAddress ? `<p class="addr">${ICON.pin}${esc(cfg.officeAddress)}</p>` : ''}
    </div>
    ${requestForm(lang, depth, { type: 'question', id: 'contact-request' })}
  </div>
</section>` + footer(lang, depth);
}

function simplePage(lang, page, key, bodyHtml, opts = {}) {
  const t = T[lang], depth = 1;
  return head(lang, { title: t[key].metaTitle, desc: t[key].lead || (t[key].body ? t[key].body[1][1] : t[key].h1), page, depth, noindex: opts.noindex })
    + header(lang, page, depth) + `
<section class="page-head"><div class="wrap"><h1>${esc(t[key].h1)}</h1>${t[key].lead ? `<p class="lead">${esc(t[key].lead)}</p>` : ''}</div></section>
<section class="section tight"><div class="wrap prose-wrap">${bodyHtml}</div></section>` + footer(lang, depth);
}

function fillLegal(s) {
  return esc(s)
    .replace('{legalName}', esc(cfg.legalName))
    .replace('{nif}', cfg.nif ? `, NIF/NIE ${esc(cfg.nif)}` : '')
    .replace('{address}', cfg.officeAddress ? `, ${esc(cfg.officeAddress)}` : '')
    .replace('{email}', cfg.email ? `, ${esc(cfg.email)}` : '')
    .replace('{raicv}', cfg.raicv ? `, RAICV ${esc(cfg.raicv)}` : '');
}
const legalBody = (lang, key) => T[lang][key].body.map(([h, p]) => `<h2>${esc(h)}</h2><p>${fillLegal(p)}</p>`).join('');

function rootIndex() {
  const t = T.en;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(cfg.brand)} — Costa Blanca property · Inmobiliaria · Нерухомість · Недвижимость</title>
<meta name="description" content="${esc(t.home.metaDesc)}">
<link rel="canonical" href="${SITE}/">
${LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${pageUrl(l, 'index.html')}">`).join('\n')}
<link rel="alternate" hreflang="x-default" href="${SITE}/">
<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="assets/style.css">
<script>
(function(){var l=(navigator.languages||[navigator.language||'en']).map(function(x){return String(x).slice(0,2).toLowerCase()});
var pick='en';for(var i=0;i<l.length;i++){if(['en','es','uk','ru'].indexOf(l[i])>-1){pick=l[i];break}}
try{var s=localStorage.getItem('sunny-lang');if(s)pick=s}catch(e){}
location.replace(pick+'/index.html'+location.search);})();
</script>
</head>
<body class="chooser">
<main class="wrap chooser-inner">
  <a class="logo" href="en/index.html">${LOGO}<span class="logo-text">320 <b>Sunny</b> Estate</span></a>
  <ul>${LANGS.map((l) => `<li><a class="btn btn-ghost" href="${l}/index.html" hreflang="${l}" lang="${l}">${LANG_NAMES[l]}</a></li>`).join('')}</ul>
</main>
</body>
</html>`;
}

function notFoundRoot() {
  // Netlify serves /404.html for missing pages; show it in English with links to every language.
  return simplePage('en', '404.html', 'notFound', `<p>${LANGS.map((l) => `<a class="btn btn-ghost" href="/${l}/properties.html" lang="${l}">${T[l].nav.properties} · ${T[l].short}</a>`).join(' ')}</p>`, { noindex: true })
    .replace(/(href|src)="\.\.\//g, '$1="/')
    .replace(/(href|action)="(?![a-z]+:|\/|#)([^"]+)"/g, '$1="/en/$2"');
}

function sitemaps() {
  const pages = ['index.html', 'properties.html', 'areas.html', 'buying-guide.html', 'about.html', 'contact.html', ...listings.map((l) => `property/${l.slug}.html`), 'privacy.html', 'legal.html'];
  for (const lang of LANGS) {
    const urls = pages.map((p) => `<url><loc>${pageUrl(lang, p)}</loc><lastmod>${UPDATED}</lastmod>${LANGS.map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${pageUrl(l, p)}"/>`).join('')}<xhtml:link rel="alternate" hreflang="x-default" href="${SITE}/"/></url>`);
    write(`sitemap-${lang}.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>`);
  }
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${LANGS.map((l) => `<sitemap><loc>${SITE}/sitemap-${l}.xml</loc><lastmod>${UPDATED}</lastmod></sitemap>`).join('\n')}\n</sitemapindex>`);
}

// Every name of each town (all four languages plus local spellings), so the search finds it in any language.
const TOWN_ALIASES = fs.existsSync(path.join(__dirname, 'data', 'town-aliases.json')) ? JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'town-aliases.json'), 'utf8')) : {};
let SEARCH_NAMES = null;
const searchNames = () => SEARCH_NAMES || (SEARCH_NAMES = Object.fromEntries([...new Set(listings.map((l) => l.town))]
  .map((k) => [k, [...new Set([k, ...LANGS.map((g) => townName(k, g)), TOWN_ALIASES[k] || ''])].join(' ').trim()])));
function indexJson(lang, alt) {
  const t = T[lang];
  const feats = Object.keys(t.feat);
  return JSON.stringify({
    names: searchNames(), regions: t.region, types: t.type, statuses: t.status, feats: feats.map((k) => t.feat[k]), from: t.spec.from, bed: t.spec.bedsShort, bath: t.spec.bathsShort,
    items: listings.map((l) => {
      const row = [l.slug, l.region, l.town, l.type, l.status, l.price, l.bedsMax, l.featured ? 1 : 0, l.t[lang], townName(l.town, lang), l.beds || '', l.baths || '', l.area || '', l.imgs[0], l.from ? 1 : 0, l.feats.map((k) => feats.indexOf(k)).filter((n) => n >= 0)];
      if (alt) row.push(l.imgs[1] || '');
      return row;
    }),
  });
}

// ---------- write ----------
function write(rel, content) {
  const f = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, content);
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'assets'), { recursive: true });
for (const f of fs.readdirSync(path.join(__dirname, 'assets'))) fs.copyFileSync(path.join(__dirname, 'assets', f), path.join(OUT, 'assets', f));

let count = 0;
for (const lang of LANGS) {
  write(`${lang}/index.html`, homePage(lang));
  write(`${lang}/properties.html`, propertiesPage(lang));
  write(`${lang}/index.json`, indexJson(lang, ALT_PHOTO));
  write(`${lang}/areas.html`, areasPage(lang));
  write(`${lang}/buying-guide.html`, guidePage(lang));
  write(`${lang}/about.html`, aboutPage(lang));
  write(`${lang}/contact.html`, contactPage(lang));
  write(`${lang}/thanks.html`, simplePage(lang, 'thanks.html', 'thanks', `<p class="cta-row"><a class="btn btn-sun" href="properties.html">${esc(T[lang].thanks.back)}</a></p>`, { noindex: true }));
  write(`${lang}/privacy.html`, simplePage(lang, 'privacy.html', 'privacy', legalBody(lang, 'privacy')));
  write(`${lang}/legal.html`, simplePage(lang, 'legal.html', 'legal', legalBody(lang, 'legal')));
  for (const l of listings) write(`${lang}/property/${l.slug}.html`, propertyPage(l, lang));
  count += 9 + listings.length;
}
write('index.html', rootIndex());
write('404.html', notFoundRoot());
sitemaps();
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
// Keep a private note of where each listing came from (not linked from the site, excluded from search).
write('_headers', `/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n`);
fs.writeFileSync(path.join(__dirname, 'listing-sources.txt'), listings.map((l) => `${l.id}  ${l.slug}\n    ${l.source.join('\n    ')}`).join('\n'));
console.log(`Built ${count + 2} pages for ${listings.length} listings in ${LANGS.length} languages → ${OUT}`);
