// Website 2: same content as Website 1 in a new design. Builds into ./site
// Business details, text and listings are read from Website 1, so a correction there reaches both sites.
// Run: node build.js
const fs = require('fs');
const path = require('path');
const ONE = path.join(__dirname, '..', '320-sunny-estate-website');
const cfg = require(path.join(ONE, 'config'));
// Version tag for app.js and style.css, so browsers load the new copy right after each update.
const ASSET_V = require('crypto').createHash('md5').update(
  fs.readFileSync(path.join(__dirname, 'assets', 'app.js')) + fs.readFileSync(path.join(__dirname, 'assets', 'style.css'))).digest('hex').slice(0, 8);
const T = require(path.join(ONE, 'i18n'));
const LISTINGS = require(path.join(ONE, 'data', 'listings')).concat(require(path.join(ONE, 'data', 'listings-more.json')));
const SRC = require(path.join(ONE, 'data', 'source.json'));
// Homes whose photos may not be shown get a "Photos on request" picture; write() puts in the one for the page's language.
const REQUEST = 'photos-on-request';
// Never show agency logo pictures, photos with another agency's branding, or photos that no longer exist.
{
  const f = path.join(ONE, 'data', 'blocked-images.json');
  if (fs.existsSync(f)) {
    const b = JSON.parse(fs.readFileSync(f, 'utf8'));
    const blocked = new Set([...(b.logos || []), ...(b.missing || []), ...(b.branded || [])]);
    for (const s of Object.values(SRC)) if (s.imgs && s.imgs.length) { s.imgs = s.imgs.filter((u) => !blocked.has(u)); if (!s.imgs.length) s.imgs = [REQUEST]; }
  }
}
const X = require('./i18n2');
const HIRES = require('./data/hires.json');

const OUT = path.join(__dirname, 'site');
const ALT_PHOTO = true;
const LANGS = ['en', 'es', 'uk', 'ru'];
const UPDATED = new Date().toISOString().slice(0, 10); // the day the pages were built, so search engines see daily updates
const SITE = cfg.siteUrl.replace(/\/$/, '');

const TOWNS = {
  'Torrevieja': { uk: 'Торрев’єха', ru: 'Торревьеха' }, 'Alicante': { uk: 'Аліканте', ru: 'Аликанте' },
  'San Juan de Alicante': { uk: 'Сан-Хуан-де-Аліканте', ru: 'Сан-Хуан-де-Аликанте' }, 'Benidorm': { uk: 'Бенідорм', ru: 'Бенидорм' },
  'Finestrat': { uk: 'Фінестрат', ru: 'Финестрат' }, 'Calpe': { uk: 'Кальпе', ru: 'Кальпе' },
  'Villajoyosa': { uk: 'Вільяхойоса', ru: 'Вильяхойоса' }, 'Relleu': { uk: 'Реллеу', ru: 'Реллеу' },
  'Bétera': { uk: 'Бетера', ru: 'Бетера' }, 'Estepona': { uk: 'Естепона', ru: 'Эстепона' },
  'Mijas': { uk: 'Міхас', ru: 'Михас' }, 'Marbella': { uk: 'Марбелья', ru: 'Марбелья' },
  'Manilva': { uk: 'Манілва', ru: 'Манильва' }, 'Fuengirola': { uk: 'Фуенхірола', ru: 'Фуэнхирола' },
  'Benahavís': { uk: 'Бенаавіс', ru: 'Бенаавис' }, 'Las Lagunas de Mijas': { uk: 'Лас-Лагунас-де-Міхас', ru: 'Лас-Лагунас-де-Михас' },
};
Object.assign(TOWNS, require(path.join(ONE, 'data', 'towns-more.json')));
// Corrected Ukrainian and Russian spellings are kept with the town descriptions.
for (const tp of require(path.join(ONE, 'data', 'town-pages.json'))) if (tp.name && (tp.name.uk || tp.name.ru)) TOWNS[tp.key] = { ...TOWNS[tp.key], ...(tp.name.uk && { uk: tp.name.uk }), ...(tp.name.ru && { ru: tp.name.ru }) };
const AREA_KEYS = ['Torrevieja', 'Alicante', 'San Juan de Alicante', 'Benidorm', 'Finestrat', 'Calpe', 'Villajoyosa', 'Relleu'];
const PROVINCE = { cbn: 'Alicante', cbs: 'Alicante', alc: 'Alicante', val: 'Valencia', cds: 'Málaga' };
const LANG_NAMES = { uk: 'Українська', ru: 'Русский', en: 'English', es: 'Español' };
// The large "chapters" on the home page: [listing slug, source ref, photo index]
const CHAPTERS = [
  ['villajoyosa-beachfront-penthouse', 'QU3435', 3],
  ['benidorm-skyscraper-apartments', 'NC7300TM', 0],
  ['marbella-boutique-villa-cortijo-blanco', 'MI-523133-490944', 4],
  ['manilva-beachfront-apartments-la-duquesa', 'MI-651420-492579', 0],
  ['san-juan-alicante-villa-private-pool', 'OD0001', 1],
  ['torrevieja-new-homes-near-lagoons', 'NC7121TM', 0],
];
const HERO = [['NC7300TM', 4], ['MI-578973-454458', 2], ['NC0571TM', 0], ['MI-523133-490944', 3], ['QU3435', 4]];

const readData = (name, none) => { const f = path.join(ONE, 'data', name); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : none; };
const hi = (u) => HIRES[u] || u;
// Showcase photos are stored with the site at 2000px so they appear straight away.
const srcImg = (ref, i) => `../assets/photos/${ref}-${i}.jpg`;
const townName = (town, lang) => (TOWNS[town] && TOWNS[town][lang]) || town;
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const num = (s) => { const m = String(s ?? '').replace(/[.\s]/g, '').match(/\d+/); return m ? +m[0] : null; };
const fmtPrice = (n, lang) => new Intl.NumberFormat(T[lang].numLocale, { style: 'currency', currency: 'EUR', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 }).format(n);
const range = (a) => { const v = a.filter((x) => x != null); if (!v.length) return null; const lo = Math.min(...v), hi2 = Math.max(...v); return lo === hi2 ? String(lo) : `${lo}–${hi2}`; };

const realPhotos = (r) => SRC[r].imgs.length && SRC[r].imgs[0] !== REQUEST;
const listings = LISTINGS.filter((l) => l.refs.some((r) => SRC[r] && SRC[r].imgs.length)).map((l, i) => {
  l = { ...l, refs: l.refs.filter((r) => SRC[r]) };
  const units = l.refs.map((r) => {
    const s = SRC[r];
    if (!s) throw new Error('Unknown ref ' + r);
    return { ref: r, price: num(s.price), beds: num(s.beds), baths: num(s.baths), area: num(s.area), plot: num(s.plot), from: !!s.from };
  }).sort((a, b) => a.price - b.price);
  const imgSrc = SRC[l.imgFrom || l.refs.find(realPhotos) || l.refs[0]], req = !imgSrc.imgs.length || imgSrc.imgs[0] === REQUEST;
  return {
    ...l, id: 'SE-' + String(101 + i), units, price: units[0].price, from: units.length > 1 || units[0].from,
    beds: range(units.map((u) => u.beds)), bedsMax: Math.max(0, ...units.map((u) => u.beds || 0)),
    baths: range(units.map((u) => u.baths)), area: range(units.map((u) => u.area)),
    plot: units.length === 1 ? units[0].plot : null, imgs: req ? [`${SITE}/assets/${REQUEST}.jpg`] : [...new Set(imgSrc.imgs)].slice(0, 12), req, order: req ? 1e6 + i : i,
  };
}).sort((a, b) => a.req - b.req); // homes without photos come last, so they are never a cover picture
const PHOTO_REQ = {
  en: ['Photos on request', 'We cannot show the photos of this home here. Write to Nataliya and she will send you what is available.', 'Ask for photos on WhatsApp', 'Hello! Please send me photos of this home:'],
  es: ['Fotos a petición', 'No podemos mostrar aquí las fotos de esta vivienda. Escribe a Nataliya y te enviará las que haya disponibles.', 'Pedir fotos por WhatsApp', '¡Hola! Envíame fotos de esta vivienda, por favor:'],
  uk: ['Фото за запитом', 'Ми не можемо показати тут фотографії цього об’єкта. Напишіть Наталії, і вона надішле вам ті, що є.', 'Попросити фото у WhatsApp', 'Вітаю! Надішліть, будь ласка, фото цього об’єкта:'],
  ru: ['Фото по запросу', 'Мы не можем показать здесь фотографии этого объекта. Напишите Наталье, и она пришлёт вам те, что есть.', 'Попросить фото в WhatsApp', 'Здравствуйте! Пришлите, пожалуйста, фото этого объекта:'],
};
const bySlug = Object.fromEntries(listings.map((l) => [l.slug, l]));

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
// For visitors in any other language: the same page in English (the language chooser only for the home page).
const defaultUrl = (p) => (p === 'index.html' ? `${SITE}/` : pageUrl('en', p));
const waLink = (text) => cfg.whatsapp ? `https://wa.me/${cfg.whatsapp}${text ? '?text=' + encodeURIComponent(text) : ''}` : null;
const igLink = `https://www.instagram.com/${cfg.instagram}/`; // the profile page; visitors can send a message from there
const igProfile = `https://www.instagram.com/${cfg.instagram}/`;

const ICON = {
  heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 7.9 3.5 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.5 0 5.6 3.4 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg>',
  wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11.9A8 8 0 0 1 8.2 19l-4.2 1.1 1.1-4.1A8 8 0 1 1 20 11.9z"/><path d="M9 8.5c.2-.5.5-.5.8-.5h.5c.2 0 .4.1.5.4l.7 1.6c.1.2 0 .5-.1.6l-.5.6c.6 1.2 1.6 2.1 2.8 2.7l.6-.6c.2-.2.4-.2.6-.1l1.6.7c.3.1.4.3.4.5v.5c0 .3-.2.7-.5.8-1.6.9-4.4-.4-6-2.2C9.6 12.1 8.4 10 9 8.5z"/></svg>',
  ig: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".9"/></svg>',
  phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h3l1.5 4-2 1.2a11 11 0 0 0 5.3 5.3l1.2-2 4 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6 8.5 7 8.5-7"/></svg>',
  share: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16M14 6l6 6-6 6"/></svg>',
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4M10 6l-6 6 6 6"/></svg>',
  sliders: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>',
};
const SUN = `<svg class="sun-mark" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="9"/>${Array.from({ length: 16 }, (_, i) => `<path d="M24 3v7" transform="rotate(${i * 22.5} 24 24)"/>`).join('')}</svg>`;
const LOGO = `${SUN}<span class="logo-text"><b>320</b> Sunny Estate</span>`;

function head(lang, { title, desc, page, depth, image, jsonld = [], noindex = false }) {
  const alt = LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${pageUrl(l, page)}">`).join('\n') + `\n<link rel="alternate" hreflang="x-default" href="${defaultUrl(page)}">`;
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
<meta name="theme-color" content="#1C1729">
<link rel="icon" href="${up(depth)}assets/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant:ital,wght@0,300;0,400;0,500;1,300;1,400&family=Jost:wght@300;400;500&display=swap">
<link rel="stylesheet" href="${up(depth)}assets/style.css?v=${ASSET_V}">
${jsonld.map((j) => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join('\n')}
</head>`;
}

// Useful articles: [file in articles/, web address, photo in assets/photos]. Tax rates change: re-read them against the official
// sources every year (January), then change ARTICLES_CHECKED.
const ARTICLES_PUBLISHED = '2026-12-31', ARTICLES_CHECKED = '2026-12-31';
// An article re-checked later than the others has its own date here.
const ARTICLE_CHECKED = { 'taxes-and-costs-of-buying-in-spain': '2027-01-02' };
const checkedDay = (page) => ARTICLE_CHECKED[page.split('/').pop().replace('.html', '')] || ARTICLES_CHECKED;
const ARTICLE_FILES = [
  ['3-steps', 'how-to-buy-property-in-spain', 'QU3435-4'], ['2-taxes', 'taxes-and-costs-of-buying-in-spain', 'NC7300TM-0'], ['1-nie', 'nie-number-spain', 'NC0571TM-4'],
  ['4-mortgage', 'mortgage-in-spain-for-foreigners', 'NC7121TM-0'], ['5-new-or-resale', 'new-build-or-resale', 'NC7300TM-2'],
];
const SOURCES = JSON.parse(fs.readFileSync(path.join(__dirname, 'articles', 'sources.json'), 'utf8'));
const AT = {
  en: { nav: 'Articles', h1: 'Useful articles', metaTitle: 'Buying property in Spain: useful articles', metaDesc: 'Clear articles about buying a home in Spain: the NIE, taxes and costs, the steps of a purchase, mortgages for foreigners, new build or resale.', lead: 'Clear answers to the questions buyers ask most: documents, taxes, mortgages and the steps of a purchase in Spain.', sources: 'Official sources', checked: 'Checked on {date}. This article is for general information and explanation. Check the conditions and rates on the date of your own purchase.', ask: 'Hello, I have a question about the article', askBtn: 'Ask Nataliya on WhatsApp', more: 'More articles' },
  es: { nav: 'Artículos', h1: 'Artículos útiles', metaTitle: 'Comprar vivienda en España: artículos útiles', metaDesc: 'Artículos claros sobre la compra de vivienda en España: NIE, impuestos y gastos, pasos de la compra, hipotecas para extranjeros, obra nueva o segunda mano.', lead: 'Respuestas claras a lo que más preguntan los compradores: documentos, impuestos, hipotecas y pasos de la compra en España.', sources: 'Fuentes oficiales', checked: 'Revisado el {date}. Este artículo es solo informativo y explicativo. Comprueba las condiciones y los tipos en la fecha de tu operación.', ask: 'Hola, tengo una pregunta sobre el artículo', askBtn: 'Preguntar a Nataliya por WhatsApp', more: 'Más artículos' },
  uk: { nav: 'Статті', h1: 'Корисні статті', metaTitle: 'Купівля нерухомості в Іспанії: корисні статті', metaDesc: 'Зрозумілі статті про купівлю житла в Іспанії: NIE, податки та витрати, етапи купівлі, іпотека для іноземців, новобудова чи вторинне житло.', lead: 'Зрозумілі відповіді на найчастіші запитання покупців: документи, податки, іпотека та етапи купівлі в Іспанії.', sources: 'Офіційні джерела', checked: 'Перевірено {date}. Матеріал має загальний інформаційно-роз’яснювальний характер. Умови та ставки потрібно уточнювати на дату конкретної угоди.', ask: 'Вітаю! У мене є запитання щодо статті', askBtn: 'Запитати Наталію у WhatsApp', more: 'Інші статті' },
  ru: { nav: 'Статьи', h1: 'Полезные статьи', metaTitle: 'Покупка недвижимости в Испании: полезные статьи', metaDesc: 'Понятные статьи о покупке жилья в Испании: NIE, налоги и расходы, этапы сделки, ипотека для иностранцев, новостройка или вторичное жильё.', lead: 'Понятные ответы на самые частые вопросы покупателей: документы, налоги, ипотека и этапы покупки в Испании.', sources: 'Официальные источники', checked: 'Проверено {date}. Материал носит общий информационно-разъяснительный характер. Условия и ставки необходимо уточнять на дату конкретной сделки.', ask: 'Здравствуйте! У меня вопрос по статье', askBtn: 'Спросить Наталью в WhatsApp', more: 'Другие статьи' },
};
const MAIN_HOME = { en: 'Main home page', es: 'Página principal', uk: 'Головна сторінка', ru: 'Главная страница' };
const HOME_ICON = '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/><path d="M10 19.5v-5h4v5"/></svg>';
function header(lang, page, depth, hero = false) {
  const t = T[lang];
  const L = (p) => `${up(depth - 1)}${p}`;
  const items = [['properties.html', t.nav.properties], ['areas.html', t.nav.areas], ['buying-guide.html', t.nav.guide], ['articles.html', AT[lang].nav], ['about.html', t.nav.about]];
  const cur = (p) => (page === p || (p === 'properties.html' && page.startsWith('property/')) || (p === 'areas.html' && page.startsWith('areas/')) || (p === 'articles.html' && page.startsWith('articles/'))) ? ' aria-current="page"' : '';
  const langLinks = LANGS.map((l) => `<a href="${up(depth)}${l}/${page}" hreflang="${l}" lang="${l}"${l === lang ? ' aria-current="true"' : ''}>${T[l].short}</a>`).join('');
  return `<body data-lang="${lang}" data-page="${page.startsWith('property/') ? 'property' : page.startsWith('areas/') ? 'town' : page.startsWith('articles/') ? 'article' : page.replace('.html', '')}"${hero ? ' class="has-hero"' : ''}>
<a class="skip" href="#main">${esc(t.skip)}</a>
<header class="site-header">
  <div class="header-row">
    <a class="logo" href="${L('index.html')}" aria-label="${esc(cfg.brand)}">${LOGO}</a>
    <nav class="main-nav" id="main-nav" aria-label="Main">
      <a class="only-menu" href="${L('index.html')}"${cur('index.html')}>${esc(t.nav.home)}</a>
      ${items.map(([p, n]) => `<a href="${L(p)}"${cur(p)}>${esc(n)}</a>`).join('')}
      <a href="${L('contact.html')}"${cur('contact.html')}>${esc(t.nav.contact)}</a>
      <div class="nav-langs">${LANGS.map((l) => `<a href="${up(depth)}${l}/${page}" hreflang="${l}" lang="${l}"${l === lang ? ' aria-current="true"' : ''}>${LANG_NAMES[l]}</a>`).join('')}</div>
    </nav>
    <div class="header-tools">
      ${page === 'index.html' ? '' : `<a class="home-link" href="${L('index.html')}">${HOME_ICON}<span>${esc(MAIN_HOME[lang])}</span></a>`}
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
  if (wa) out.push(`<a class="chan" href="${wa}" target="_blank" rel="noopener">${ICON.wa}<span>${esc(t.cta.whatsapp)}</span></a>`);
  if (cfg.phone) out.push(`<a class="chan" href="tel:${cfg.phone.replace(/\s/g, '')}">${ICON.phone}<span>${esc(cfg.phone)}</span></a>`);
  if (cfg.email) out.push(`<a class="chan" href="mailto:${cfg.email}">${ICON.mail}<span>${esc(cfg.email)}</span></a>`);
  out.push(`<a class="chan" href="${igLink}" target="_blank" rel="noopener">${ICON.ig}<span>${esc(t.cta.instagram)}</span></a>`);
  return `<div class="channels">${out.join('')}</div>`;
}

function footer(lang, depth) {
  const t = T[lang];
  const L = (p) => `${up(depth - 1)}${p}`;
  const fl = cfg.whatsapp ? `<a class="float-btn" href="${waLink()}" target="_blank" rel="noopener" aria-label="WhatsApp">${ICON.wa}</a>` : '';
  return `</main>
<footer class="site-footer">
  <div class="wrap">
    <p class="foot-word"><i>320</i> Sunny Estate</p>
    <div class="footer-grid">
      <div><p class="foot-tag">${esc(t.footer.tagline)}</p><p class="foot-agent">${esc(cfg.agent)} · ${esc(t.role)}${cfg.raicv ? ` · RAICV ${esc(cfg.raicv)}` : ''}</p></div>
      <div><h2>${esc(t.footer.explore)}</h2><ul>${[['properties.html', t.nav.properties], ['areas.html', t.nav.areas], ['buying-guide.html', t.nav.guide], ['articles.html', AT[lang].h1], ['about.html', t.nav.about], ['contact.html', t.nav.contact]].map(([p, n]) => `<li><a href="${L(p)}">${esc(n)}</a></li>`).join('')}</ul></div>
      <div><h2>${esc(t.footer.contact)}</h2>${contactLinks(lang)}${cfg.officeAddress ? `<p>${esc(cfg.officeAddress)}</p>` : ''}</div>
      <div><h2>${esc(t.langPicker)}</h2><ul>${LANGS.map((l) => `<li><a href="${up(depth)}${l}/index.html" lang="${l}">${LANG_NAMES[l]}</a></li>`).join('')}</ul></div>
    </div>
    <div class="footer-bottom"><span>© ${UPDATED.slice(0, 4)} ${esc(cfg.brand)}. ${esc(t.footer.rights)}</span><span><a href="${L('privacy.html')}">${esc(t.footer.privacy)}</a> · <a href="${L('legal.html')}">${esc(t.footer.legalNotice)}</a></span></div>
  </div>
</footer>
${fl}
<script>window.SUNNY=${JSON.stringify({ lang, numLocale: t.numLocale, t: { fav: t.cta.fav, unfav: t.cta.unfav, copied: t.cta.copied, sending: t.cta.sending, send: t.cta.send, ok: t.form.ok, err: t.form.err, required: t.form.required, viaWa: ({en:'Send it by WhatsApp',es:'Enviar por WhatsApp',uk:'Надіслати у WhatsApp',ru:'Отправить в WhatsApp'})[lang], viaMail: ({en:'Send it by email',es:'Enviar por email',uk:'Надіслати email',ru:'Отправить по email'})[lang], waToo: ({en:'Send it on WhatsApp too',es:'Enviarlo también por WhatsApp',uk:'Надіслати також у WhatsApp',ru:'Отправить также в WhatsApp'})[lang], wa: cfg.whatsapp, mail: cfg.email, w3: cfg.web3formsKey, results: { one: t.filters.results(1), few: t.filters.results(2), many: t.filters.results(5), other: t.filters.results(lang === 'uk' || lang === 'ru' ? 5 : 2) } } })};</script>
<script src="${up(depth)}assets/app.js?v=${ASSET_V}" defer></script>
</body>
</html>`;
}

function cardHtml(v) {
  return `<article class="card" data-slug="${v.slug}">
  <a class="card-media" href="${v.href}" tabindex="-1" aria-hidden="true">
    <img src="${v.img}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-alt="${v.alt}">
    <span class="badge">${v.statusLabel}</span>
  </a>
  <button class="fav" type="button" data-fav="${v.slug}" aria-pressed="false" aria-label="${v.favLabel}">${ICON.heart}</button>
  <div class="card-body">
    <p class="card-loc">${v.loc}</p>
    <h3><a href="${v.href}">${v.title}</a></h3>
    <p class="price"><small>${v.from}</small> ${v.price}</p>
    <p class="specs">${v.specs}</p>
  </div>
</article>`;
}

function card(l, lang, depth) {
  const t = T[lang];
  const specs = [l.beds && `${l.beds} ${t.spec.bedsShort}`, l.baths && `${l.baths} ${t.spec.bathsShort}`, l.area && `${l.area} m²`].filter(Boolean).join(' · ');
  return cardHtml({
    slug: l.slug, href: `${up(depth - 1)}property/${l.slug}.html`, img: esc(l.imgs[0]), alt: esc(l.imgs[1] || ''), statusLabel: esc(t.status[l.status]), favLabel: esc(t.cta.fav),
    loc: esc(`${townName(l.town, lang)} · ${t.region[l.region]}`), title: esc(l.t[lang]), from: l.from ? esc(t.spec.from) : '', price: fmtPrice(l.price, lang), specs: esc(specs),
  });
}

function cardTemplate(lang) {
  const t = T[lang];
  const k = ['slug', 'img', 'alt', 'statusLabel', 'loc', 'title', 'from', 'price', 'specs'];
  const v = Object.fromEntries(k.map((x) => [x, `{{${x}}}`]));
  // The unfilled links are kept as data-href / data-src, so Google does not follow "{{slug}}.html"; app.js turns them back.
  return `<template id="card-tpl">${cardHtml({ ...v, href: 'property/{{slug}}.html', favLabel: esc(t.cta.fav) }).replace(/ (href|src)=/g, ' data-$1=')}</template>`;
}

function requestForm(lang, depth, { type = 'question', ref = '', compact = false, id = 'request' } = {}) {
  const t = T[lang], f = t.form;
  const types = Object.entries(f.types).map(([k, v]) => `<option value="${k}"${k === type ? ' selected' : ''}>${esc(v)}</option>`).join('');
  const contactBy = Object.entries(f.contactOpts).map(([k, v], i) => `<label class="pill"><input type="radio" name="contact_by" value="${k}"${i === 0 ? ' checked' : ''}><span>${esc(v)}</span></label>`).join('');
  const replyLang = LANGS.map((l) => `<option value="${l}"${l === lang ? ' selected' : ''}>${LANG_NAMES[l]}</option>`).join('');
  const budget = f.budgetOpts.map((b) => `<option>${esc(b)}</option>`).join('');
  return `<form class="request-form${compact ? ' compact' : ''}" id="${id}" name="request" method="POST" action="https://api.web3forms.com/submit" novalidate>
  <input type="hidden" name="access_key" value="${esc(cfg.web3formsKey)}">
  <input type="hidden" name="redirect" value="${SITE}/${lang}/thanks.html">
  <input type="hidden" name="_subject" value="New request from the website (320 Sunny Estate)">
  <input type="hidden" name="_template" value="table">
  <input type="hidden" name="_captcha" value="false">
  <input type="hidden" name="_next" value="${SITE}/${lang}/thanks.html">
  <input type="hidden" name="page_lang" value="${lang}">
  <input type="hidden" name="page_url" value="">
  <input type="checkbox" name="botcheck" class="hp" tabindex="-1" aria-hidden="true" style="display:none">
  <div class="field full"><label for="${id}-type">${esc(f.type)}</label><select id="${id}-type" name="request_type">${types}</select></div>
  <div class="field"><label for="${id}-name">${esc(f.name)} <span class="req">*</span></label><input id="${id}-name" name="name" autocomplete="name" required></div>
  <div class="field"><label for="${id}-phone">${esc(f.phone)} <span class="req">*</span></label><input id="${id}-phone" name="phone" type="tel" autocomplete="tel" required></div>
  <div class="field"><label for="${id}-email">${esc(f.email)}</label><input id="${id}-email" name="email" type="email" autocomplete="email"></div>
  <div class="field"><label for="${id}-lang">${esc(f.lang)}</label><select id="${id}-lang" name="reply_language">${replyLang}</select></div>
  <fieldset class="field full"><legend>${esc(f.contactBy)}</legend><div class="pills">${contactBy}</div></fieldset>
  ${compact ? '<input type="hidden" name="preferred_date" value=""><input type="hidden" name="budget" value="">' : `<div class="field" data-show-for="viewing callback"><label for="${id}-date">${esc(f.date)}</label><input id="${id}-date" name="preferred_date" type="date"></div>
  <div class="field" data-show-for="search invest viewing question other"><label for="${id}-budget">${esc(f.budget)}</label><select id="${id}-budget" name="budget"><option value="">—</option>${budget}</select></div>`}
  ${ref ? `<div class="field full"><label for="${id}-ref">${esc(f.ref)}</label><input id="${id}-ref" name="property" value="${esc(ref)}" readonly></div>` : '<input type="hidden" name="property" value="">'}
  <div class="field full"><label for="${id}-msg">${esc(f.message)}</label><textarea id="${id}-msg" name="message" rows="${compact ? 3 : 4}" placeholder="${esc(f.messagePh)}"></textarea></div>
  <label class="consent full"><input type="checkbox" name="consent" value="yes" required> <span>${esc(f.consent)} <a href="${up(depth - 1)}privacy.html" target="_blank">${esc(f.privacy)}</a>. <span class="req">*</span></span></label>
  <div class="full form-actions"><button class="btn" type="submit">${esc(t.cta.send)} ${ICON.arrow}</button><p class="form-status" role="status" aria-live="polite"></p></div>
</form>`;
}

const agentLd = (lang) => ({
  '@context': 'https://schema.org', '@type': 'RealEstateAgent', '@id': SITE + '/#agent',
  name: cfg.brand, url: pageUrl(lang, 'index.html'), image: SITE + '/assets/natalia.jpg', logo: SITE + '/assets/favicon.svg', description: T[lang].home.metaDesc,
  founder: { '@type': 'Person', name: cfg.agent, jobTitle: 'Independent real estate agent' },
  areaServed: ['Costa Blanca', 'Alicante', 'Torrevieja', 'Benidorm', 'Finestrat', 'Calpe', 'Villajoyosa', 'San Juan de Alicante', 'Costa del Sol'].map((n) => ({ '@type': 'Place', name: n })),
  knowsLanguage: cfg.speaks, sameAs: [igProfile],
  ...(cfg.phone ? { telephone: cfg.phone } : {}), ...(cfg.email ? { email: cfg.email } : {}),
  address: { '@type': 'PostalAddress', addressLocality: 'Alicante', addressRegion: 'Comunidad Valenciana', addressCountry: 'ES', ...(cfg.officeAddress ? { streetAddress: cfg.officeAddress } : {}) },
});
const crumbs = (lang, list) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: list.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: pageUrl(lang, p) })) });
const listingLd = (l, lang) => ({
  '@context': 'https://schema.org', '@type': 'RealEstateListing', name: l.t[lang], description: l.d[lang], url: pageUrl(lang, `property/${l.slug}.html`), ...(!l.req && { image: l.imgs.slice(0, 6) }), datePosted: UPDATED, inLanguage: lang,
  offers: { '@type': 'Offer', price: l.price, priceCurrency: 'EUR', availability: 'https://schema.org/InStock', seller: { '@id': SITE + '/#agent' } },
  about: {
    '@type': l.type === 'villa' ? 'SingleFamilyResidence' : 'Apartment',
    ...(l.units[0].beds ? { numberOfBedrooms: l.units[0].beds } : {}), ...(l.units[0].baths ? { numberOfBathroomsTotal: l.units[0].baths } : {}),
    ...(l.units[0].area ? { floorSize: { '@type': 'QuantitativeValue', value: l.units[0].area, unitCode: 'MTK' } } : {}),
    address: { '@type': 'PostalAddress', addressLocality: l.town, addressRegion: PROVINCE[l.region], addressCountry: 'ES' },
  },
});

function homePage(lang) {
  const t = T[lang], h = t.home, x = X[lang], depth = 1;
  const towns = AREA_KEYS.map((k) => ({ k, n: listings.filter((l) => l.town === k).length, img: (listings.find((l) => l.town === k) || {}).imgs?.[0] })).filter((o) => o.n);
  const opts = (obj) => Object.entries(obj).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('');
  const maxOpts = [150000, 300000, 500000, 750000, 1000000, 2000000, 3000000, 5000000, 10000000].map((v) => `<option value="${v}">${fmtPrice(v, lang)}</option>`).join('');
  const title = esc(h.h1).replace('320', '<em>320</em>');
  return head(lang, {
    title: h.metaTitle, desc: h.metaDesc, page: 'index.html', depth, image: `${SITE}/assets/photos/${HERO[0][0]}-${HERO[0][1]}.jpg`,
    jsonld: [agentLd(lang), { '@context': 'https://schema.org', '@type': 'WebSite', name: cfg.brand, url: SITE + '/', inLanguage: LANGS }],
  }) + header(lang, 'index.html', depth, true) + `
<section class="hero">
  <div class="hero-slides" aria-hidden="true">${HERO.map(([r, i], n) => `<img class="${n === 0 ? 'on' : ''}" src="${esc(srcImg(r, i))}" alt="" ${n === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} referrerpolicy="no-referrer">`).join('')}</div>
  <div class="wrap hero-inner">
    <p class="eyebrow">${esc(h.eyebrow)}</p>
    <h1>${title}</h1>
    <form class="hero-search" action="properties.html" method="get" role="search">
      <label><span>${esc(t.filters.region)}</span><select name="region"><option value="">${esc(t.filters.any)}</option>${opts(t.region)}</select></label>
      <label><span>${esc(t.filters.type)}</span><select name="type"><option value="">${esc(t.filters.any)}</option>${opts(t.type)}</select></label>
      <label><span>${esc(t.filters.max)}</span><select name="max"><option value="">${esc(t.filters.any)}</option>${maxOpts}</select></label>
      <label><span>${esc(t.filters.beds)}</span><select name="beds"><option value="">${esc(t.filters.bedsAny)}</option><option value="1">1+</option><option value="2">2+</option><option value="3">3+</option><option value="4">4+</option></select></label>
      <button class="btn" type="submit">${esc(t.cta.find)} ${ICON.arrow}</button>
    </form>
  </div>
</section>
<section class="manifesto">
  <div class="wrap manifesto-grid">
    <figure class="arch portrait reveal"><img src="../assets/natalia.jpg" alt="${esc(t.about.photoAlt)}" loading="lazy"><figcaption>${esc(cfg.agent)}<span>${esc(t.role)}</span></figcaption></figure>
    <div class="reveal">
      <p class="manifesto-text">${esc(h.lead)}</p>
      <dl class="stats">${h.stats.map(([n, l]) => `<div><dt>${esc(n)}</dt><dd>${esc(l)}</dd></div>`).join('')}</dl>
    </div>
  </div>
</section>
<section class="chapters" aria-label="${esc(h.featured)}">
  ${CHAPTERS.filter(([slug]) => bySlug[slug]).map(([slug, ref, i]) => {
    const l = bySlug[slug];
    return `<article class="chapter">
    <img src="${esc(srcImg(ref, i))}" alt="${esc(l.t[lang])}" loading="lazy" referrerpolicy="no-referrer">
    <div class="wrap chapter-inner">
      <p class="eyebrow">${esc(townName(l.town, lang))} · ${esc(t.region[l.region])}</p>
      <h2><a href="property/${l.slug}.html">${esc(l.t[lang])}</a></h2>
      <p class="chapter-meta"><span class="price">${l.from ? `<small>${esc(t.spec.from)}</small> ` : ''}${fmtPrice(l.price, lang)}</span><a class="line-link" href="property/${l.slug}.html">${esc(x.discover)} ${ICON.arrow}</a></p>
    </div>
  </article>`;
  }).join('')}
</section>
<section class="after-chapters">
  <div class="wrap center"><p class="eyebrow dark">${esc(h.featured)}</p><p class="big-line">${esc(h.featuredSub)}</p><a class="btn" href="properties.html">${esc(t.cta.all)} ${ICON.arrow}</a></div>
</section>
<section class="natalia">
  <div class="wrap natalia-grid">
    <figure class="arch tall reveal"><img src="../assets/natalia.jpg" alt="${esc(t.about.photoAlt)}" loading="lazy"><figcaption>${esc(cfg.agent)}<span>${esc(t.role)}</span></figcaption></figure>
    <div>
      <p class="eyebrow">${esc(h.whyTitle)}</p>
      <blockquote class="quote reveal">${esc(t.about.lead)}</blockquote>
      <div class="why-list">${h.why.map(([a, b]) => `<div class="reveal"><h3>${esc(a)}</h3><p>${esc(b)}</p></div>`).join('')}</div>
      <p class="partners-note">${esc(t.partners)}</p>
      <p class="btn-row"><a class="btn" href="about.html">${esc(t.nav.about)} ${ICON.arrow}</a><a class="btn ghost" href="contact.html?type=search">${esc(t.cta.find)}</a></p>
    </div>
  </div>
</section>
<section class="journey" id="journey">
  <div class="wrap">
    <h2>${esc(h.stepsTitle)}</h2>
    <svg class="arc" viewBox="0 0 1200 220" aria-hidden="true"><path id="arc-path" d="M10 210 Q600 -190 1190 210"/><circle id="arc-sun" cx="10" cy="210" r="13"/></svg>
    <ol class="steps">${h.steps.map(([a, b]) => `<li><h3>${esc(a)}</h3><p>${esc(b)}</p></li>`).join('')}</ol>
    <p class="center"><a class="line-link dark" href="buying-guide.html">${esc(t.nav.guide)} ${ICON.arrow}</a></p>
  </div>
</section>
<section class="towns">
  <div class="wrap towns-head"><div><h2>${esc(h.areasTitle)}</h2><p>${esc(h.areasSub)}</p></div>
    <div class="rail-btns"><button type="button" data-rail="-1" aria-label="${esc(x.prev)}">${ICON.back}</button><button type="button" data-rail="1" aria-label="${esc(x.next)}">${ICON.arrow}</button></div></div>
  <div class="rail" id="towns-rail" tabindex="0">${towns.map((o) => `<a class="town" href="${townHref(o.k, depth)}"><span class="town-img"><img src="${esc(o.img)}" alt="" loading="lazy" referrerpolicy="no-referrer"></span><span class="town-name">${esc(townName(o.k, lang))}</span><span class="town-count">${esc(t.filters.results(o.n))}</span></a>`).join('')}</div>
</section>
<section class="request-band">
  <img src="${esc(srcImg('NC0571TM', 4))}" alt="" loading="lazy" referrerpolicy="no-referrer">
  <div class="wrap request-grid">
    <div><h2>${esc(h.requestTitle)}</h2><p class="lead">${esc(h.requestSub)}</p><p>${esc(t.contactDirect)}:</p>${contactLinks(lang)}</div>
    ${requestForm(lang, depth, { type: 'search', compact: true, id: 'home-request' })}
  </div>
</section>` + footer(lang, depth);
}

function pageHead(title, lead, image) {
  return `<section class="page-head"><img src="${esc(image)}" alt="" referrerpolicy="no-referrer"><div class="wrap"><h1>${esc(title)}</h1>${lead ? `<p class="lead">${esc(lead)}</p>` : ''}</div></section>`;
}

function propertiesPage(lang) {
  const t = T[lang], f = t.filters, x = X[lang], depth = 1;
  const towns = [...new Set(listings.map((l) => l.town))].sort((a, b) => townName(a, lang).localeCompare(townName(b, lang), t.numLocale));
  const sel = (name, label, opts) => `<label class="flt"><span>${esc(label)}</span><select name="${name}" id="f-${name}"><option value="">${esc(f.any)}</option>${opts}</select></label>`;
  const o = (obj) => Object.entries(obj).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('');
  const prices = [100000, 150000, 200000, 300000, 500000, 750000, 1000000, 2000000, 3000000, 5000000, 10000000];
  return head(lang, {
    title: t.props.metaTitle, desc: t.props.metaDesc, page: 'properties.html', depth,
    jsonld: [crumbs(lang, [[t.nav.home, 'index.html'], [t.nav.properties, 'properties.html']]), { '@context': 'https://schema.org', '@type': 'ItemList', name: t.props.h1, itemListElement: listings.map((l, i) => ({ '@type': 'ListItem', position: i + 1, url: pageUrl(lang, `property/${l.slug}.html`), name: l.t[lang] })) }],
  }) + header(lang, 'properties.html', depth, true) + pageHead(t.props.h1, t.props.lead, srcImg('QU3435', 4)) + `
<div class="toolbar">
  <div class="wrap toolbar-row">
    <div class="region-pills"><button type="button" data-region-pill="" aria-pressed="true">${esc(x.allRegions)}</button>${Object.entries(t.region).map(([k, v]) => `<button type="button" data-region-pill="${k}" aria-pressed="false">${esc(v)}</button>`).join('')}</div>
    <p class="results-count" id="results-count" aria-live="polite">${esc(f.results(listings.length))}</p>
    <button class="refine-btn" type="button" id="refine-open" aria-expanded="false" aria-controls="filters-drawer">${ICON.sliders} ${esc(x.refine)}</button>
  </div>
</div>
<div class="drawer" id="filters-drawer" hidden>
  <div class="drawer-scrim" data-drawer-close></div>
  <form class="filters" id="filters" role="search" aria-label="${esc(f.title)}">
    <div class="drawer-head"><h2>${esc(f.title)}</h2><button type="button" class="drawer-x" data-drawer-close aria-label="${esc(t.close)}">×</button></div>
    <label class="flt"><span>${esc(f.search)}</span><input type="search" name="q" id="f-q"></label>
    ${sel('region', f.region, o(t.region))}
    ${sel('town', f.town, towns.map((v) => `<option value="${esc(v)}">${esc(townName(v, lang))}</option>`).join(''))}
    ${sel('type', f.type, o(t.type))}
    ${sel('status', f.status, o(t.status))}
    ${sel('min', f.min, prices.map((v) => `<option value="${v}">${fmtPrice(v, lang)}</option>`).join(''))}
    ${sel('max', f.max, prices.map((v) => `<option value="${v}">${fmtPrice(v, lang)}</option>`).join(''))}
    <label class="flt"><span>${esc(f.beds)}</span><select name="beds" id="f-beds"><option value="">${esc(f.bedsAny)}</option><option value="1">1+</option><option value="2">2+</option><option value="3">3+</option><option value="4">4+</option></select></label>
    <label class="flt"><span>${esc(f.sort)}</span><select name="sort" id="f-sort"><option value="">${esc(f.sortFeatured)}</option><option value="low">${esc(f.sortLow)}</option><option value="high">${esc(f.sortHigh)}</option><option value="new">${esc(f.sortNew)}</option></select></label>
    <label class="toggle"><input type="checkbox" name="favs" id="f-favs" value="1"> <span>${esc(f.favs)}</span></label>
    <div class="drawer-actions"><button class="btn" type="button" data-drawer-close>${esc(x.showResults)}</button><button type="reset" class="btn-text">${esc(f.reset)}</button></div>
  </form>
</div>
<section class="collection">
  <div class="wrap">
    <div class="cards" id="results" data-wide="1">${FIRST.map((l) => card(l, lang, depth)).join('')}</div>
    ${cardTemplate(lang)}
    <p class="more-wrap"><button class="btn" type="button" id="more">${esc(t.cta.more)}</button></p>
    <div class="empty" id="empty" hidden><p>${esc(f.none)}</p><a class="btn" href="contact.html?type=search">${esc(f.noneCta)}</a></div>
  </div>
</section>` + footer(lang, depth);
}

function propertyPage(l, lang) {
  const t = T[lang], p = t.prop, s = t.spec, x = X[lang], depth = 2;
  const page = `property/${l.slug}.html`;
  const refLabel = `${l.id} · ${l.t[lang]}`;
  const priceStr = (l.from ? s.from + ' ' : '') + fmtPrice(l.price, lang);
  const specs = [l.beds && [s.beds, l.beds], l.baths && [s.baths, l.baths], l.area && [s.area, l.area + ' m²'], l.plot && [s.plot, l.plot + ' m²'], l.floor && [s.floor, l.floor], l.delivery && [s.delivery, l.delivery.split('-').reverse().join('/')]].filter(Boolean);
  const similar = similarPool(l).filter((o) => o.slug !== l.slug).map((o) => ({ o, score: (o.town === l.town ? 3 : 0) + (o.region === l.region ? 2 : 0) + (o.type === l.type ? 1 : 0) - Math.abs(Math.log(o.price / l.price)) })).sort((a, b) => b.score - a.score).slice(0, 3).map((q) => q.o);
  const waMsg = `${refLabel} — ${pageUrl(lang, page)}`;
  const big = l.imgs.map(hi);
  const twin = TWINS[l.t.en + l.price] > 1 ? ` (${l.id})` : '';
  const desc = `${l.t[lang]}. ${t.region[l.region]}: ${t.type[l.type].toLowerCase()}, ${t.status[l.status].toLowerCase()}, ${priceStr}. ${l.d[lang]}`.slice(0, 300);
  return head(lang, { title: `${l.t[lang]}${twin} ${p.titleSuffix}, ${priceStr} | ${cfg.brand}`, desc, page, depth, image: l.imgs[0], jsonld: [listingLd(l, lang), crumbs(lang, [[t.nav.home, 'index.html'], [t.nav.properties, 'properties.html'], [l.t[lang], page]])] })
    + header(lang, page, depth, true) + `
<section class="prop-hero${l.req ? ' plain' : ''}">
  ${l.req ? '' : `<img src="${esc(big[0])}" alt="${esc(l.t[lang])}" fetchpriority="high" referrerpolicy="no-referrer">`}
  <div class="wrap prop-hero-inner">
    <p class="eyebrow">${esc(townName(l.town, lang))} · ${esc(t.region[l.region])} · ${esc(t.status[l.status])}</p>
    <h1>${esc(l.t[lang])}</h1>
    <p class="prop-price">${l.from ? `<small>${esc(s.from)}</small> ` : ''}${fmtPrice(l.price, lang)}</p>
  </div>
</section>
<dl class="spec-strip"><div class="wrap spec-row">${specs.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}<div><dt>${esc(s.ref)}</dt><dd>${l.id}</dd></div></div></dl>
${l.req ? `<section class="photo-request"><div class="wrap"><h2>${esc(PHOTO_REQ[lang][0])}</h2><p>${esc(PHOTO_REQ[lang][1])}</p>${cfg.whatsapp ? `<a class="btn" href="${esc(waLink(PHOTO_REQ[lang][3] + ' ' + waMsg))}" target="_blank" rel="noopener">${esc(PHOTO_REQ[lang][2])}</a>` : ''}</div></section>` : `<section class="prop-gallery" aria-label="${esc(p.openGallery)}">
  <div class="rail" id="prop-rail" tabindex="0">${big.map((src, i) => `<button class="shot" type="button" data-open="${i}" aria-label="${esc(p.photo)} ${i + 1}"><img src="${esc(src)}" alt="" loading="lazy" referrerpolicy="no-referrer"></button>`).join('')}</div>
  <div class="wrap gallery-foot"><span>${big.length} ${esc(x.photos)}</span><div class="rail-btns dark"><button type="button" data-rail="-1" data-rail-target="prop-rail" aria-label="${esc(p.prev)}">${ICON.back}</button><button type="button" data-rail="1" data-rail-target="prop-rail" aria-label="${esc(p.next)}">${ICON.arrow}</button></div></div>
  <template id="gallery-data">${JSON.stringify(big)}</template>
</section>
<div class="lightbox" id="lightbox" hidden role="dialog" aria-modal="true" aria-label="${esc(l.t[lang])}">
  <button class="lb-close" type="button" aria-label="${esc(t.close)}">×</button>
  <button class="lb-prev" type="button" aria-label="${esc(p.prev)}">‹</button>
  <img alt="" referrerpolicy="no-referrer">
  <button class="lb-next" type="button" aria-label="${esc(p.next)}">›</button>
  <p class="lb-count"><span data-lb-i>1</span> ${esc(p.of)} ${big.length}</p>
</div>`}
<section class="prop-body">
  <div class="wrap prop-layout">
    <article class="prop-main">
      <h2 class="eyebrow dark">${esc(p.description)}</h2>
      <p class="prop-desc">${esc(l.d[lang])}</p>
      ${l.units.length > 1 ? `<h2 class="eyebrow dark">${esc(t.units.title)}</h2>
      <div class="table-wrap"><table class="units"><thead><tr><th>${esc(t.units.unit)}</th><th>${esc(s.beds)}</th><th>${esc(s.baths)}</th><th>${esc(s.area)}</th><th>${esc(t.units.price)}</th><th></th></tr></thead><tbody>
      ${l.units.map((u, i) => `<tr><td>${l.id}-${i + 1}</td><td>${u.beds ?? '—'}</td><td>${u.baths ?? '—'}</td><td>${u.area ? u.area + ' m²' : '—'}</td><td class="num">${fmtPrice(u.price, lang)}</td><td><a href="#enquire" data-unit="${l.id}-${i + 1}">${esc(t.cta.viewing)}</a></td></tr>`).join('')}
      </tbody></table></div>` : ''}
      <h2 class="eyebrow dark">${esc(p.features)}</h2>
      <ul class="features">${l.feats.map((k) => `<li>${esc(t.feat[k])}</li>`).join('')}</ul>
      <section class="mortgage" aria-labelledby="mc-title">
        <h2 id="mc-title" class="eyebrow dark">${esc(p.mortgage)}</h2>
        <form class="mc" id="mortgage">
          <label><span>${esc(p.mPrice)}</span><input type="number" id="mc-price" value="${l.price}" min="10000" step="1000" inputmode="numeric"></label>
          <label><span>${esc(p.mDown)}</span><input type="number" id="mc-down" value="30" min="0" max="100" step="1" inputmode="numeric"></label>
          <label><span>${esc(p.mRate)}</span><input type="number" id="mc-rate" value="3.5" min="0" max="15" step="0.1" inputmode="decimal"></label>
          <label><span>${esc(p.mYears)}</span><input type="number" id="mc-years" value="25" min="1" max="40" step="1" inputmode="numeric"></label>
        </form>
        <p class="mc-result">${esc(p.mMonthly)} <output id="mc-out" for="mc-price mc-down mc-rate mc-years">—</output></p>
        <p class="note">${esc(p.mNote)}</p>
      </section>
      <p class="note">${esc(p.disclaimer)}</p>
    </article>
    <aside class="prop-side">
      <div class="side-card">
        <figure class="side-agent"><img src="../../assets/natalia.jpg" alt="${esc(t.about.photoAlt)}" loading="lazy"><figcaption>${esc(cfg.agent)}<span>${esc(t.role)}</span></figcaption></figure>
        <a class="btn block" href="#enquire" data-set-type="viewing">${esc(t.cta.viewing)}</a>
        <a class="btn ghost block" href="#enquire" data-set-type="question">${esc(t.cta.question)}</a>
        <a class="btn ghost block" href="#enquire" data-set-type="callback">${esc(t.cta.callback)}</a>
        ${contactLinks(lang, waMsg)}
        <div class="side-actions"><button class="btn-text fav-inline" type="button" data-fav="${l.slug}" aria-pressed="false">${ICON.heart}<span data-fav-label>${esc(t.cta.fav)}</span></button><button class="btn-text" type="button" data-share>${ICON.share}<span>${esc(t.cta.share)}</span></button></div>
      </div>
    </aside>
  </div>
</section>
<div class="mobile-cta"><span>${l.from ? `<small>${esc(s.from)}</small> ` : ''}${fmtPrice(l.price, lang)}</span><a class="btn" href="#enquire" data-set-type="viewing">${esc(t.cta.viewing)}</a></div>
<section class="request-band" id="enquire">
  <img src="${esc(big[Math.min(1, big.length - 1)])}" alt="" loading="lazy" referrerpolicy="no-referrer">
  <div class="wrap request-grid">
    <div><h2>${esc(p.enquire)}</h2><p class="lead">${esc(p.enquireSub)}</p><p>${esc(refLabel)}</p></div>
    ${requestForm(lang, depth, { type: 'viewing', ref: refLabel, id: 'prop-request' })}
  </div>
</section>
<section class="collection">
  <div class="wrap">
    <div class="towns-head"><h2>${esc(p.similar)}</h2><a class="line-link dark" href="../properties.html">${esc(p.back)} ${ICON.arrow}</a></div>
    <div class="cards three">${similar.map((o) => card(o, lang, depth)).join('')}</div>
  </div>
</section>` + footer(lang, depth);
}

const moreTowns = (lang) => Object.keys(byTown).filter((k) => ['cbn', 'cbs', 'alc'].includes(byTown[k][0].region) && !AREA_KEYS.includes(k))
  .sort((a, b) => townName(a, lang).localeCompare(townName(b, lang), T[lang].numLocale))
  .map((k) => `<a href="${townHref(k, 1)}">${esc(townName(k, lang))} (${byTown[k].length})</a>`).join('');

// ---------- areas grouped by region ----------
const CB_REGIONS = ['cbn', 'cbs', 'alc'];
const OTHER_REGIONS = () => Object.keys(byRegion).filter((r) => !CB_REGIONS.includes(r)).sort((a, b) => (a === 'oth') - (b === 'oth') || byRegion[b].length - byRegion[a].length);
const regionListings = (keys) => keys.flatMap((r) => byRegion[r] || []);
const regionMeta = (ls, lang) => `${esc(T[lang].filters.results(ls.length))} · ${esc(T[lang].spec.from)} ${fmtPrice(Math.min(...ls.map((l) => l.price)), lang)}`;
const regionTowns = (r, lang) => {
  const c = {};
  for (const l of byRegion[r] || []) c[l.town] = (c[l.town] || 0) + 1;
  return Object.keys(c).sort((a, b) => townName(a, lang).localeCompare(townName(b, lang), T[lang].numLocale))
    .map((k) => `<a href="${TOWN_PAGE[k] ? townHref(k, 1) : `properties.html?region=${r}&amp;town=${encodeURIComponent(k)}`}">${esc(townName(k, lang))} (${c[k]})</a>`).join('');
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
    + header(lang, 'areas.html', depth, true) + pageHead(a.h1, a.lead, srcImg('NC7300TM', 0)) + `
<div class="wrap region-jump-wrap">${regionJump(lang, 'region-jump')}</div>
<section class="areas-list" id="costa-blanca">
  <div class="wrap">
    <div class="region-head"><h2 class="region-title">${esc(a.regionTitle.cb)}</h2><p class="area-meta">${regionMeta(cb, lang)}</p>
      <p class="region-links">${CB_REGIONS.map((r) => `<a class="line-link dark" href="properties.html?region=${r}">${esc(t.region[r])} ${ICON.arrow}</a>`).join(' ')}</p></div>
    ${a.list.map(([name, text], i) => {
    const key = AREA_KEYS[i];
    const ls = listings.filter((l) => l.town === key);
    const min = ls.length ? Math.min(...ls.map((l) => l.price)) : null;
    return `<article class="area reveal" id="${key.toLowerCase().replace(/[^a-z]+/g, '-')}">
      <figure class="arch">${ls[0] ? `<img src="${esc(hi(ls[0].imgs[0]))}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}</figure>
      <div><h3 class="town-title">${esc(name)}</h3><p>${esc(text)}</p>
      ${ls.length ? `<p class="area-meta">${esc(t.filters.results(ls.length))} · ${esc(t.spec.from)} ${fmtPrice(min, lang)}</p><a class="line-link dark" href="${townHref(key, 1)}">${esc(a.see)} ${esc(townName(key, lang))} ${ICON.arrow}</a>` : ''}</div>
    </article>`;
  }).join('')}
    <article class="area-other"><h3 class="town-title small">${esc(a.moreTowns)}</h3><p class="town-links">${moreTowns(lang)}</p></article>
  </div>
</section>
${OTHER_REGIONS().map((r) => {
    const ls = byRegion[r];
    return `<section class="areas-list region-block" id="region-${r}">
  <div class="wrap"><article class="area reveal">
    <figure class="arch"><img src="${esc(hi(ls[0].imgs[0]))}" alt="" loading="lazy" referrerpolicy="no-referrer"></figure>
    <div><h2 class="region-title">${esc(a.regionTitle[r] || t.region[r])}</h2><p class="area-meta">${regionMeta(ls, lang)}</p>
    <p class="town-links">${regionTowns(r, lang)}</p>
    <a class="line-link dark" href="properties.html?region=${r}">${esc(a.allIn)}: ${esc(t.region[r])} ${ICON.arrow}</a></div>
  </article></div>
</section>`;
  }).join('')}` + footer(lang, depth);
}

// ---------- town pages: one page per main town, with its own text, the town's properties and questions answered from live data ----------
// A page with a `region` (Tenerife, the island) covers every home in that region: the agency sometimes gives no town.
const pageHomes = (tp) => (tp.region ? byRegion[tp.region] : byTown[tp.key]) || [];
const TOWN_PAGES = (() => {
  const f = path.join(ONE, 'data', 'town-pages.json');
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).filter((tp) => pageHomes(tp).length >= 1) : [];
})();
const TOWN_PAGE = Object.fromEntries(TOWN_PAGES.map((tp) => [tp.key, tp]));
const townHref = (key, depth) => TOWN_PAGE[key] ? `${up(depth - 1)}areas/${TOWN_PAGE[key].slug}.html` : `${up(depth - 1)}properties.html?town=${encodeURIComponent(key)}`;
const TP = {
  en: { h1: 'Property for sale {in}', title: 'Property for sale {in}: apartments and villas from {p}', desc: '{res} for sale {in}, {region}: apartments, villas and new builds from {p}. Nataliya Kashkanova helps you buy in English, Spanish, Ukrainian or Russian. 0% commission for buyers.', lead: '{res} for sale, from {p}. Updated every day.', about: 'Living {in}', glance: 'At a glance', count: 'Properties for sale', from: 'Prices from', median: 'Typical price', nb: 'New builds', rs: 'Resale', types: 'Most common types', homes: 'Homes for sale {in}', seeAll: 'See all properties {in} ({n})', faq: 'Buying property {in}: questions', nearby: 'Other towns in the region', all: 'All areas', ask: 'Looking for a home {in}?', askSub: 'Tell Nataliya your budget and wishes. She will send you a selection, including homes that are not online yet.',
    qApt: 'How much does an apartment cost {in}?', aApt: 'Right now, apartments {in} on our site start at {min}, and half of them cost less than {med} ({res}, updated {date}).', qVilla: 'How much does a villa cost {in}?', aVilla: 'Right now, villas {in} on our site start at {min}, and half of them cost less than {med} ({res}, updated {date}).', qNew: 'Are there new-build homes {in}?', aNew: 'Yes: {res} {in} on our site are new builds, from {min}. Nataliya arranges viewings with the developers and checks the licences before you sign.', qHelp: 'Can I get help in my own language?', aHelp: 'Yes. Nataliya Kashkanova speaks English, Spanish, Ukrainian and Russian. She arranges viewings {in}, in person or by video, and stays with you until the notary. Buyers pay 0% commission.' },
  es: { h1: 'Pisos y casas en venta {in}', title: 'Pisos y casas en venta {in} desde {p}', desc: '{res} en venta {in}, {region}: pisos, villas y obra nueva desde {p}. Nataliya Kashkanova te ayuda a comprar en español, inglés, ucraniano o ruso. 0% de comisión para el comprador.', lead: '{res} en venta, desde {p}. Actualizado cada día.', about: 'Vivir {in}', glance: 'En cifras', count: 'Viviendas en venta', from: 'Precios desde', median: 'Precio típico', nb: 'Obra nueva', rs: 'Segunda mano', types: 'Tipos más habituales', homes: 'Viviendas en venta {in}', seeAll: 'Ver todas las viviendas {in} ({n})', faq: 'Comprar vivienda {in}: preguntas', nearby: 'Otras localidades de la zona', all: 'Todas las zonas', ask: '¿Buscas vivienda {in}?', askSub: 'Cuéntale a Nataliya tu presupuesto y lo que buscas. Te enviará una selección, también con viviendas que aún no están en internet.',
    qApt: '¿Cuánto cuesta un piso {in}?', aApt: 'Ahora mismo, los pisos {in} en nuestra web empiezan en {min}, y la mitad cuesta menos de {med} ({res}, actualizado el {date}).', qVilla: '¿Cuánto cuesta una villa {in}?', aVilla: 'Ahora mismo, las villas {in} en nuestra web empiezan en {min}, y la mitad cuesta menos de {med} ({res}, actualizado el {date}).', qNew: '¿Hay obra nueva {in}?', aNew: 'Sí: {res} {in} en nuestra web son de obra nueva, desde {min}. Nataliya organiza las visitas con los promotores y revisa las licencias antes de que firmes.', qHelp: '¿Puedo recibir ayuda en mi idioma?', aHelp: 'Sí. Nataliya Kashkanova habla español, inglés, ucraniano y ruso. Organiza visitas {in}, en persona o por vídeo, y te acompaña hasta la notaría. El comprador paga 0% de comisión.' },
  uk: { h1: 'Нерухомість {in}', title: 'Нерухомість {in}: квартири та вілли від {p}', desc: 'Квартири, вілли та новобудови на продаж {in}, {region}: {res} від {p}. Наталія Кашканова допоможе купити українською, російською, англійською чи іспанською. 0% комісії для покупця.', lead: 'На продаж: {res}, від {p}. Оновлюється щодня.', about: 'Життя {in}', glance: 'Коротко в цифрах', count: 'Об’єктів на продаж', from: 'Ціни від', median: 'Типова ціна', nb: 'Новобудови', rs: 'Вторинне житло', types: 'Найпоширеніші типи', homes: 'Нерухомість на продаж {in}', seeAll: 'Дивитися всі об’єкти {in} ({n})', faq: 'Купівля нерухомості {in}: запитання', nearby: 'Інші міста регіону', all: 'Усі райони', ask: 'Шукаєте житло {in}?', askSub: 'Розкажіть Наталії про бюджет і побажання. Вона надішле добірку, зокрема об’єкти, яких ще немає в інтернеті.',
    qApt: 'Скільки коштує квартира {in}?', aApt: 'Зараз квартири {in} на нашому сайті коштують від {min}, а половина з них — дешевше ніж {med} ({res}, оновлено {date}).', qVilla: 'Скільки коштує вілла {in}?', aVilla: 'Зараз вілли {in} на нашому сайті коштують від {min}, а половина з них — дешевше ніж {med} ({res}, оновлено {date}).', qNew: 'Чи є новобудови {in}?', aNew: 'Так: новобудов {in} на нашому сайті — {res}, від {min}. Наталія організовує перегляди із забудовниками та перевіряє ліцензії до підписання.', qHelp: 'Чи можна отримати допомогу рідною мовою?', aHelp: 'Так. Наталія Кашканова говорить українською, російською, англійською та іспанською. Вона організовує перегляди {in} — наживо або по відео — і супроводжує вас до нотаріуса. Покупець платить 0% комісії.' },
  ru: { h1: 'Недвижимость {in}', title: 'Недвижимость {in}: квартиры и виллы от {p}', desc: 'Квартиры, виллы и новостройки на продажу {in}, {region}: {res} от {p}. Наталья Кашканова поможет купить на русском, украинском, английском или испанском. 0% комиссии для покупателя.', lead: 'В продаже: {res}, от {p}. Обновляется каждый день.', about: 'Жизнь {in}', glance: 'Коротко в цифрах', count: 'Объектов в продаже', from: 'Цены от', median: 'Типичная цена', nb: 'Новостройки', rs: 'Вторичное жильё', types: 'Самые частые типы', homes: 'Недвижимость на продажу {in}', seeAll: 'Смотреть все объекты {in} ({n})', faq: 'Покупка недвижимости {in}: вопросы', nearby: 'Другие города региона', all: 'Все районы', ask: 'Ищете жильё {in}?', askSub: 'Расскажите Наталье о бюджете и пожеланиях. Она пришлёт подборку, в том числе объекты, которых ещё нет в интернете.',
    qApt: 'Сколько стоит квартира {in}?', aApt: 'Сейчас квартиры {in} на нашем сайте стоят от {min}, а половина из них — дешевле {med} ({res}, обновлено {date}).', qVilla: 'Сколько стоит вилла {in}?', aVilla: 'Сейчас виллы {in} на нашем сайте стоят от {min}, а половина из них — дешевле {med} ({res}, обновлено {date}).', qNew: 'Есть ли новостройки {in}?', aNew: 'Да: новостроек {in} на нашем сайте — {res}, от {min}. Наталья организует просмотры с застройщиками и проверяет лицензии до подписания.', qHelp: 'Можно ли получить помощь на родном языке?', aHelp: 'Да. Наталья Кашканова говорит на русском, украинском, английском и испанском. Она организует просмотры {in} — вживую или по видео — и сопровождает вас до нотариуса. Покупатель платит 0% комиссии.' },
};
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m));
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor((s.length - 1) / 2)]; };

function townPage(tp, lang) {
  const t = T[lang], s = TP[lang], depth = 2, page = `areas/${tp.slug}.html`;
  const ls = [...pageHomes(tp)].sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || a.order - b.order);
  // Island page: first the homes with no town of their own, then one home per town in turn.
  if (tp.region) {
    const seen = {}, turn = new Map(ls.map((l) => [l, l.req ? 1e6 : l.town === tp.key ? -1 : (seen[l.town] = (seen[l.town] || 0) + 1)]));
    ls.sort((a, b) => turn.get(a) - turn.get(b));
  }
  const region = ls[0].region, name = (tp.name && tp.name[lang]) || townName(tp.key, lang), IN = tp.in[lang];
  const min = Math.min(...ls.map((l) => l.price)), P = (n) => fmtPrice(n, lang);
  // "Apartments and villas from" must not quote the price of a garage, a plot or a shop.
  const dwell = ls.filter((l) => !['garage', 'plot', 'commercial'].includes(l.type)), homeMin = dwell.length ? Math.min(...dwell.map((l) => l.price)) : min;
  const date = new Date(UPDATED + 'T12:00:00Z').toLocaleDateString(t.numLocale, { day: 'numeric', month: 'long', year: 'numeric' });
  const v = { in: IN, p: P(min), res: t.filters.results(ls.length), n: ls.length, region: t.region[region], name, date };
  const newb = ls.filter((l) => l.status === 'new'), resale = ls.filter((l) => l.status !== 'new');
  const types = {};
  for (const l of ls) types[l.type] = (types[l.type] || 0) + 1;
  const topTypes = Object.entries(types).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const faq = [];
  const priceQ = (list, q, a) => { if (list.length >= 3) faq.push([fill(q, v), fill(a, { ...v, min: P(Math.min(...list.map((l) => l.price))), med: P(median(list.map((l) => l.price))), res: t.filters.results(list.length) })]); };
  priceQ(ls.filter((l) => ['apartment', 'penthouse', 'studio', 'duplex'].includes(l.type)), s.qApt, s.aApt);
  priceQ(ls.filter((l) => l.type === 'villa'), s.qVilla, s.aVilla);
  if (newb.length) faq.push([fill(s.qNew, v), fill(s.aNew, { ...v, res: t.filters.results(newb.length), min: P(Math.min(...newb.map((l) => l.price))) })]);
  faq.push([s.qHelp, fill(s.aHelp, v)]);
  const nearby = TOWN_PAGES.filter((o) => o.key !== tp.key && pageHomes(o)[0].region === region).sort((a, b) => pageHomes(b).length - pageHomes(a).length).slice(0, tp.region ? 60 : 24);
  const shown = ls.slice(0, 12);
  const glance = [[s.count, ls.length], [s.from, P(min)], [s.median, P(median(ls.map((l) => l.price)))], [s.nb, newb.length], [s.rs, resale.length]];
  return head(lang, {
    title: `${fill(s.title, { ...v, p: P(homeMin) })} | ${cfg.brand}`, desc: fill(tp.region ? s.desc.replace(', {region}', '') : s.desc, { ...v, p: P(homeMin) }), page, depth, image: ls[0].imgs[0],
    jsonld: [crumbs(lang, [[t.nav.home, 'index.html'], [t.nav.areas, 'areas.html'], [name, page]]),
      { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
      { '@context': 'https://schema.org', '@type': 'ItemList', name: fill(s.homes, v), numberOfItems: ls.length, itemListElement: shown.map((l, i) => ({ '@type': 'ListItem', position: i + 1, url: pageUrl(lang, `property/${l.slug}.html`), name: l.t[lang] })) }],
  }) + header(lang, page, depth, true) + pageHead(fill(s.h1, v), fill(s.lead, v), hi(ls[0].imgs[0])) + `
<section class="prose town-about">
  <div class="wrap prose-wrap">
    <p class="crumbs"><a href="../index.html">${esc(t.nav.home)}</a> › <a href="../areas.html">${esc(t.nav.areas)}</a> › <span>${esc(name)}</span></p>
    <h2>${esc(fill(s.about, v))}</h2>
    ${tp.text[lang].map((p) => `<p>${esc(p)}</p>`).join('')}
    <h2>${esc(s.glance)}</h2>
    <dl class="costs">${glance.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}<div><dt>${esc(s.types)}</dt><dd>${topTypes.map(([k, n]) => `${esc(t.type[k])} (${n})`).join(', ')}</dd></div></dl>
    <p class="note">${tp.region ? '' : `${esc(t.region[region])} · `}${esc(date)}</p>
  </div>
</section>
<section class="collection">
  <div class="wrap">
    <div class="towns-head"><h2>${esc(fill(s.homes, v))}</h2><a class="line-link dark" href="../properties.html?${tp.region ? `region=${tp.region}` : `town=${encodeURIComponent(tp.key)}`}">${esc(fill(s.seeAll, v))} ${ICON.arrow}</a></div>
    <div class="cards">${shown.map((l) => card(l, lang, depth)).join('')}</div>
    <p class="more-wrap"><a class="btn" href="../properties.html?${tp.region ? `region=${tp.region}` : `town=${encodeURIComponent(tp.key)}`}">${esc(fill(s.seeAll, v))} ${ICON.arrow}</a></p>
  </div>
</section>
<section class="prose">
  <div class="wrap prose-wrap">
    <h2>${esc(fill(s.faq, v))}</h2>
    <div class="faq">${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>
    ${nearby.length ? `<h2>${esc(s.nearby)}</h2><p class="town-links">${nearby.map((o) => `<a href="${o.slug}.html">${esc((o.name && o.name[lang]) || townName(o.key, lang))} (${pageHomes(o).length})</a>`).join('')}</p>` : ''}
    <p class="btn-row"><a class="btn ghost dark" href="../areas.html">${esc(s.all)}</a></p>
  </div>
</section>
<section class="request-band">
  <img src="${esc(hi(ls[Math.min(1, ls.length - 1)].imgs[0]))}" alt="" loading="lazy" referrerpolicy="no-referrer">
  <div class="wrap request-grid">
    <div><h2>${esc(fill(s.ask, v))}</h2><p class="lead">${esc(s.askSub)}</p><p>${esc(t.contactDirect)}:</p>${contactLinks(lang)}</div>
    ${requestForm(lang, depth, { type: 'search', compact: true, id: 'town-request' })}
  </div>
</section>` + footer(lang, depth);
}

function guidePage(lang) {
  const t = T[lang], g = t.guide, depth = 1;
  return head(lang, {
    title: g.metaTitle, desc: g.metaDesc, page: 'buying-guide.html', depth,
    jsonld: [crumbs(lang, [[t.nav.home, 'index.html'], [t.nav.guide, 'buying-guide.html']]),
      { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: g.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
      { '@context': 'https://schema.org', '@type': 'HowTo', name: g.h1, step: g.steps.map(([n, v], i) => ({ '@type': 'HowToStep', position: i + 1, name: n, text: v })) }],
  }) + header(lang, 'buying-guide.html', depth, true) + pageHead(g.h1, g.lead, srcImg('OD0001', 1)) + `
<section class="prose">
  <div class="wrap prose-wrap">
    <h2>${esc(g.stepsTitle)}</h2>
    <ol class="big-steps">${g.steps.map(([a, b]) => `<li class="reveal"><h3>${esc(a)}</h3><p>${esc(b)}</p></li>`).join('')}</ol>
    <h2>${esc(g.costsTitle)}</h2>
    <dl class="costs">${g.costs.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>
    <p class="note">${esc(g.costsNote)}</p>
    <h2>${esc(g.faqTitle)}</h2>
    <div class="faq">${g.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>
    <h2>${esc(AT[lang].h1)}</h2>
    ${articleList(lang, 'articles/')}
    <p class="btn-row"><a class="btn" href="contact.html?type=question">${esc(t.cta.question)}</a><a class="btn ghost dark" href="properties.html">${esc(t.cta.all)}</a></p>
  </div>
</section>` + footer(lang, depth);
}

// ---------- useful articles: articles/<file>.<lang>.md, the sources they name are in articles/sources.json ----------
// Text marks: "## " and "### " headings, "- " and "1. " lists, "| a | b |" tables (first row = column names), **bold**.
function articleHtml(lines) {
  const inl = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  const out = [];
  for (let i = 0; i < lines.length;) {
    const l = lines[i], run = (test) => { const r = []; while (i < lines.length && test(lines[i])) r.push(lines[i++]); return r; };
    if (!l.trim()) i++;
    else if (l.startsWith('### ')) { out.push(`<h3>${inl(l.slice(4))}</h3>`); i++; }
    else if (l.startsWith('## ')) { out.push(`<h2>${inl(l.slice(3))}</h2>`); i++; }
    else if (l.startsWith('- ')) out.push(`<ul>${run((x) => x.startsWith('- ')).map((x) => `<li>${inl(x.slice(2))}</li>`).join('')}</ul>`);
    else if (/^\d+\. /.test(l)) out.push(`<ol>${run((x) => /^\d+\. /.test(x)).map((x) => `<li>${inl(x.replace(/^\d+\. /, ''))}</li>`).join('')}</ol>`);
    else if (l.startsWith('|')) {
      const [th, ...tr] = run((x) => x.startsWith('|')).map((x) => x.trim().slice(1, -1).split('|').map((c) => inl(c.trim())));
      out.push(`<table class="art-table"><thead><tr>${th.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${tr.map((r) => `<tr>${r.map((c, n) => (n ? `<td data-label="${th[n]}">${c}</td>` : `<th scope="row">${c}</th>`)).join('')}</tr>`).join('')}</tbody></table>`);
    } else { out.push(`<p>${inl(l)}</p>`); i++; }
  }
  return out.join('\n');
}
const ARTICLES = ARTICLE_FILES.map(([file, slug, img]) => ({
  slug, img, page: `articles/${slug}.html`,
  ...Object.fromEntries(LANGS.map((g) => {
    const lines = fs.readFileSync(path.join(__dirname, 'articles', `${file}.${g}.md`), 'utf8').trim().split('\n');
    const meta = {};
    while (/^(title|desc|lead): /.test(lines[0])) { const [k, ...v] = lines.shift().split(': '); meta[k] = v.join(': '); }
    meta.sources = lines.pop().replace('sources: ', '').split(', ');
    return [g, { ...meta, html: articleHtml(lines) }];
  })),
}));
const articleList = (lang, base, skip) => `<ul class="art-list">${ARTICLES.filter((a) => a.slug !== skip).map((a) => `<li><a href="${base}${a.slug}.html"><h3>${esc(a[lang].title)}</h3><p>${esc(a[lang].lead)}</p></a></li>`).join('')}</ul>`;

function articlesPage(lang) {
  const t = T[lang], s = AT[lang], depth = 1, page = 'articles.html';
  return head(lang, {
    title: `${s.metaTitle} | ${cfg.brand}`, desc: s.metaDesc, page, depth, image: `${SITE}/assets/photos/OD0001-1.jpg`,
    jsonld: [crumbs(lang, [[t.nav.home, 'index.html'], [s.h1, page]]),
      { '@context': 'https://schema.org', '@type': 'ItemList', name: s.h1, itemListElement: ARTICLES.map((a, i) => ({ '@type': 'ListItem', position: i + 1, url: pageUrl(lang, a.page), name: a[lang].title })) }],
  }) + header(lang, page, depth, true) + pageHead(s.h1, s.lead, srcImg('OD0001', 1)) + `
<section class="prose">
  <div class="wrap prose-wrap">
    ${articleList(lang, 'articles/')}
    <p class="btn-row"><a class="btn" href="contact.html?type=question">${esc(t.cta.question)}</a><a class="btn ghost dark" href="properties.html">${esc(t.cta.all)}</a></p>
  </div>
</section>` + footer(lang, depth);
}

function articlePage(a, lang) {
  const t = T[lang], s = AT[lang], x = a[lang], depth = 2;
  const wa = waLink(`${s.ask}: ${x.title}`);
  const day = new Date(checkedDay(a.page) + 'T12:00:00Z').toLocaleDateString(t.numLocale, { day: 'numeric', month: 'long', year: 'numeric' }).replace(/\.$/, '');
  const photo = `assets/photos/${a.img}.jpg`;
  return head(lang, {
    title: `${x.title} | ${cfg.brand}`, desc: x.desc, page: a.page, depth, image: `${SITE}/${photo}`,
    jsonld: [crumbs(lang, [[t.nav.home, 'index.html'], [s.h1, 'articles.html'], [x.title, a.page]]),
      { '@context': 'https://schema.org', '@type': 'Article', headline: x.title, description: x.desc, image: `${SITE}/${photo}`, datePublished: ARTICLES_PUBLISHED, dateModified: checkedDay(a.page), inLanguage: lang, mainEntityOfPage: pageUrl(lang, a.page), author: { '@type': 'Person', name: cfg.agent, url: pageUrl(lang, 'about.html') }, publisher: { '@id': SITE + '/#agent' } }],
  }) + header(lang, a.page, depth, true) + pageHead(x.title, x.lead, `../../${photo}`) + `
<section class="prose">
  <div class="wrap prose-wrap article">
    <p class="crumbs"><a href="../index.html">${esc(t.nav.home)}</a> › <a href="../articles.html">${esc(s.h1)}</a> › <span>${esc(x.title)}</span></p>
    ${x.html}
    <p class="note art-note">${esc(s.checked.replace('{date}', day))}</p>
    <details class="art-sources"><summary>${esc(s.sources)}</summary><ul>${x.sources.map((k) => { const o = SOURCES[k]; return `<li><a href="${esc(o.url)}" target="_blank" rel="noopener">${esc(o.name)}${o.note ? `: ${esc(o.note[lang])}` : ''}</a></li>`; }).join('')}</ul></details>
    <p class="btn-row">${wa ? `<a class="btn" href="${wa}" target="_blank" rel="noopener">${ICON.wa} ${esc(s.askBtn)}</a>` : ''}<a class="btn ghost dark" href="../properties.html">${esc(t.cta.all)}</a></p>
    <h2>${esc(s.more)}</h2>
    ${articleList(lang, '', a.slug)}
  </div>
</section>` + footer(lang, depth);
}

function aboutPage(lang) {
  const t = T[lang], a = t.about, depth = 1;
  return head(lang, {
    title: a.metaTitle, desc: a.metaDesc, page: 'about.html', depth, image: SITE + '/assets/natalia.jpg',
    jsonld: [agentLd(lang), { '@context': 'https://schema.org', '@type': 'Person', name: cfg.agent, jobTitle: 'Independent real estate agent', image: SITE + '/assets/natalia.jpg', worksFor: { '@id': SITE + '/#agent' }, knowsLanguage: cfg.speaks, sameAs: [igProfile] }],
  }) + header(lang, 'about.html', depth) + `
<section class="about">
  <div class="wrap about-grid">
    <figure class="arch tall"><img src="../assets/natalia.jpg" alt="${esc(a.photoAlt)}"></figure>
    <div>
      <p class="eyebrow">${esc(cfg.agent)} · ${esc(t.role)}</p>
      <h1>${esc(a.h1)}</h1>
      <blockquote class="quote">${esc(a.lead)}</blockquote>
      ${a.body.map((p) => `<p>${esc(p)}</p>`).join('')}
      ${contactLinks(lang)}
      <p class="langs">${cfg.speaks.map((l) => `<span>${LANG_NAMES[l]}</span>`).join('')}</p>
    </div>
  </div>
</section>
<section class="expert-band">
  <div class="wrap">
    <h2>${esc(a.expertTitle)}</h2>
    <ul class="expert">${a.expert.map((v) => `<li class="reveal">${esc(v)}</li>`).join('')}</ul>
    <p class="btn-row"><a class="btn" href="contact.html?type=search">${esc(t.cta.find)} ${ICON.arrow}</a><a class="btn ghost dark" href="${igProfile}" target="_blank" rel="noopener">@${esc(cfg.instagram)}</a></p>
  </div>
</section>` + footer(lang, depth);
}

function contactPage(lang) {
  const t = T[lang], c = t.contact, depth = 1;
  return head(lang, { title: c.metaTitle, desc: c.metaDesc, page: 'contact.html', depth, jsonld: [agentLd(lang)] })
    + header(lang, 'contact.html', depth, true) + pageHead(c.h1, c.lead, srcImg('NC0571TM', 4)) + `
<section class="prose">
  <div class="wrap contact-grid">
    <div>
      <figure class="arch"><img src="../assets/natalia.jpg" alt="${esc(t.about.photoAlt)}"></figure>
      <h2>${esc(t.form.title)}</h2><p>${esc(t.form.intro)}</p>
      <p>${esc(t.contactDirect)}:</p>
      ${contactLinks(lang)}
    </div>
    ${requestForm(lang, depth, { type: 'question', id: 'contact-request' })}
  </div>
</section>` + footer(lang, depth);
}

function simplePage(lang, page, key, bodyHtml, opts = {}) {
  const t = T[lang], depth = 1;
  return head(lang, { title: t[key].metaTitle, desc: t[key].lead || (t[key].body ? t[key].body[1][1] : t[key].h1), page, depth, noindex: opts.noindex })
    + header(lang, page, depth) + `
<section class="prose plain"><div class="wrap prose-wrap"><h1>${esc(t[key].h1)}</h1>${t[key].lead ? `<p class="lead">${esc(t[key].lead)}</p>` : ''}${bodyHtml}</div></section>` + footer(lang, depth);
}

function fillLegal(s) {
  return esc(s).replace('{legalName}', esc(cfg.legalName)).replace('{nif}', cfg.nif ? `, NIF/NIE ${esc(cfg.nif)}` : '').replace('{address}', cfg.officeAddress ? `, ${esc(cfg.officeAddress)}` : '').replace('{email}', cfg.email ? `, ${esc(cfg.email)}` : '').replace('{raicv}', cfg.raicv ? `, RAICV ${esc(cfg.raicv)}` : '');
}
const legalBody = (lang, key) => T[lang][key].body.map(([h, p]) => `<h2>${esc(h)}</h2><p>${fillLegal(p)}</p>`).join('');

function rootIndex() {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(cfg.brand)} — Costa Blanca property · Inmobiliaria · Нерухомість · Недвижимость</title>
<meta name="description" content="${esc(T.en.home.metaDesc)}">
<link rel="canonical" href="${SITE}/">
${LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${pageUrl(l, 'index.html')}">`).join('\n')}
<link rel="alternate" hreflang="x-default" href="${SITE}/">
<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="assets/style.css?v=${ASSET_V}">
<script>
(function(){var l=(navigator.languages||[navigator.language||'en']).map(function(x){return String(x).slice(0,2).toLowerCase()});
var pick='en';for(var i=0;i<l.length;i++){if(['en','es','uk','ru'].indexOf(l[i])>-1){pick=l[i];break}}
try{var s=localStorage.getItem('sunny-lang');if(s)pick=JSON.parse(s)}catch(e){}
location.replace(pick+'/index.html'+location.search);})();
</script>
</head>
<body class="chooser"><main class="chooser-inner"><a class="logo" href="en/index.html">${LOGO}</a><ul>${LANGS.map((l) => `<li><a class="btn" href="${l}/index.html" hreflang="${l}" lang="${l}">${LANG_NAMES[l]}</a></li>`).join('')}</ul></main></body>
</html>`;
}

function notFoundRoot() {
  return simplePage('en', '404.html', 'notFound', `<p class="btn-row">${LANGS.map((l) => `<a class="btn ghost dark" href="/${l}/properties.html" lang="${l}">${T[l].nav.properties}</a>`).join(' ')}</p>`, { noindex: true })
    .replace(/(href|src)="\.\.\//g, '$1="/')
    .replace(/(href|action)="(?![a-z]+:|\/|#)([^"]+)"/g, '$1="/en/$2"')
    // A mistyped address such as "torrevieja.html/" or "areas/torrevieja" goes to the real page instead of "Page not found".
    .replace('<head>', `<head>\n<script>(function(){var p=location.pathname,n=p;if(/\\.html\\/+$/.test(p))n=p.replace(/\\/+$/,'');else if(/\\/[^\\/.]+\\/?$/.test(p)&&!/\\/(en|es|uk|ru)\\/?$/.test(p))n=p.replace(/\\/+$/,'')+'.html';if(n!==p)location.replace(n+location.search+location.hash)})();</script>`);
}

// The real day a page last changed. Google ignores these dates if every page claims to change every day.
const DATES = readData('page-dates.json', {});
const lastDay = (ls) => ls.flatMap((l) => l.refs.map((r) => (DATES[r] || [])[1] || '')).sort().pop() || '';
function pageDay(p) {
  if (['index.html', 'properties.html', 'areas.html'].includes(p)) return UPDATED;
  const [folder, file] = p.split('/'), s = (file || '').replace('.html', '');
  if (p === 'articles.html' || folder === 'articles') return checkedDay(p);
  if (folder === 'property') return lastDay([bySlug[s]]);
  if (folder === 'areas') return lastDay(pageHomes(TOWN_PAGES.find((tp) => tp.slug === s)));
  return '';
}

// Old addresses of homes that are still for sale (new address, or the other agency's copy is shown now) lead to the right page.
function oldAddresses() {
  const byRef = {};
  for (const l of listings) for (const r of l.refs) byRef[r] = l.slug;
  const copyOf = Object.fromEntries(readData('duplicates-removed.json', []).map((d) => [d.removed, d.kept]));
  let n = 0;
  for (const [old, ref] of Object.entries(readData('old-addresses.json', {}))) {
    let r = ref;
    for (let i = 0; i < 8 && !byRef[r] && copyOf[r]; i++) r = copyOf[r];
    const to = byRef[r];
    if (!to || bySlug[old]) continue;
    n++;
    for (const lang of LANGS) {
      const url = pageUrl(lang, `property/${to}.html`);
      write(`${lang}/property/${old}.html`, `<!doctype html>\n<html lang="${lang}"><head><meta charset="utf-8"><title>${esc(bySlug[to].t[lang])}</title>\n<meta http-equiv="refresh" content="0; url=${url}">\n<link rel="canonical" href="${url}">\n</head><body><a href="${url}">${esc(bySlug[to].t[lang])}</a></body></html>\n`);
    }
  }
  return n;
}

function sitemaps() {
  const pages = ['index.html', 'properties.html', 'areas.html', 'buying-guide.html', 'articles.html', ...ARTICLES.map((a) => a.page), 'about.html', 'contact.html', ...TOWN_PAGES.map((tp) => `areas/${tp.slug}.html`), ...listings.map((l) => `property/${l.slug}.html`), 'privacy.html', 'legal.html'];
  for (const lang of LANGS) {
    const urls = pages.map((p) => `<url><loc>${pageUrl(lang, p)}</loc>${pageDay(p) && `<lastmod>${pageDay(p)}</lastmod>`}${LANGS.map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${pageUrl(l, p)}"/>`).join('')}<xhtml:link rel="alternate" hreflang="x-default" href="${defaultUrl(p)}"/></url>`);
    write(`sitemap-${lang}.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>`);
  }
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${LANGS.map((l) => `<sitemap><loc>${SITE}/sitemap-${l}.xml</loc><lastmod>${UPDATED}</lastmod></sitemap>`).join('\n')}\n</sitemapindex>`);
}

// Every name of each town (all four languages plus local spellings), so the search finds it in any language.
const TOWN_ALIASES = fs.existsSync(path.join(ONE, 'data', 'town-aliases.json')) ? JSON.parse(fs.readFileSync(path.join(ONE, 'data', 'town-aliases.json'), 'utf8')) : {};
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

function write(rel, content) {
  const g = rel.slice(0, 2);
  if (LANGS.includes(g) && typeof content === 'string') content = content.split(`${REQUEST}.jpg`).join(`${REQUEST}-${g}.jpg`);
  const f = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, content);
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'assets'), { recursive: true });
fs.cpSync(path.join(__dirname, 'assets'), path.join(OUT, 'assets'), { recursive: true });

let count = 0;
for (const lang of LANGS) {
  write(`${lang}/index.html`, homePage(lang));
  write(`${lang}/properties.html`, propertiesPage(lang));
  write(`${lang}/index.json`, indexJson(lang, ALT_PHOTO));
  write(`${lang}/areas.html`, areasPage(lang));
  write(`${lang}/buying-guide.html`, guidePage(lang));
  write(`${lang}/articles.html`, articlesPage(lang));
  for (const a of ARTICLES) write(`${lang}/${a.page}`, articlePage(a, lang));
  write(`${lang}/about.html`, aboutPage(lang));
  write(`${lang}/contact.html`, contactPage(lang));
  write(`${lang}/thanks.html`, simplePage(lang, 'thanks.html', 'thanks', `<p class="btn-row"><a class="btn" href="properties.html">${esc(T[lang].thanks.back)}</a></p>`, { noindex: true }));
  write(`${lang}/privacy.html`, simplePage(lang, 'privacy.html', 'privacy', legalBody(lang, 'privacy')));
  write(`${lang}/legal.html`, simplePage(lang, 'legal.html', 'legal', legalBody(lang, 'legal')));
  for (const tp of TOWN_PAGES) write(`${lang}/areas/${tp.slug}.html`, townPage(tp, lang));
  for (const l of listings) write(`${lang}/property/${l.slug}.html`, propertyPage(l, lang));
  count += 10 + ARTICLES.length + TOWN_PAGES.length + listings.length;
}
write('index.html', rootIndex());
write('404.html', notFoundRoot());
const sentOn = oldAddresses();
sitemaps();
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
write('_headers', `/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n`);
console.log(`Built ${count + 2} pages for ${listings.length} listings in ${LANGS.length} languages, ${sentOn} old addresses sent on → ${OUT}`);
