// Builds the static site from src/ into public/. Run: npm run build
import { createHash } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import en from './src/content/en.mjs';
import fr from './src/content/fr.mjs';

// Where the site is served. The GitHub workflow sets SITE_URL, for example
// https://<user>.github.io/<repo> before the domain is connected.
const LIVE = 'https://www.tiktakheat.com';
const SITE = (process.env.SITE_URL || LIVE).replace(/\/$/, '');
const BASE = new URL(SITE).pathname.replace(/\/$/, '');
const NOINDEX = SITE !== LIVE; // keep trial addresses out of search engines
const EMAIL = 'TikTakHeat@Gmail.com';
const ADDRESS = '56 Gwillimbury Drive, Bradford, Ontario, L3Z 0C8';
const MAP = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(ADDRESS);
const OUT = 'public';
const PAGES = { home: '', how: 'how-to-use', privacy: 'privacy-policy', accessibility: 'accessibility-statement' };

const out = async (file, data) => {
  await mkdir(path.dirname(path.join(OUT, file)), { recursive: true });
  await writeFile(path.join(OUT, file), data);
};
// Assets carry a content hash so nginx can let browsers cache them for a year.
const asset = async (name, data) => {
  const hash = createHash('sha256').update(data).digest('hex').slice(0, 10);
  const { name: base, ext } = path.parse(name);
  const file = `assets/${base}.${hash}${ext}`;
  await out(file, data);
  return '/' + file;
};
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const url = (lang, page) => (lang === 'fr' ? '/fr/' : '/') + PAGES[page];
// Pages are written with links from "/"; this puts them under BASE.
const rebase = (html) => html
  .replace(/((?:href|src|data-fr)=")\/(?!\/)/g, `$1${BASE}/`)
  .replace(/srcset="[^"]*"/g, (s) => s.replace(/\/assets\//g, `${BASE}/assets/`));
const CSP = "default-src 'none'; img-src 'self'; style-src 'self'; script-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'";

await rm(OUT, { recursive: true, force: true });

async function image(name, widths) {
  const src = await readFile(`src/images/${name}.jpg`);
  const variants = [];
  for (const w of widths) {
    // sharp drops EXIF (including GPS) unless asked to keep it.
    const { data, info } = await sharp(src).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer({ resolveWithObject: true });
    if (variants.some((v) => v.w === info.width)) continue;
    variants.push({ w: info.width, h: info.height, url: await asset(`${name}-${info.width}.webp`, data) });
  }
  return variants;
}
const img = (v, alt, sizes, { eager = false, cls = '' } = {}) => {
  const mid = v[Math.min(1, v.length - 1)];
  return `<img${cls && ` class="${cls}"`} src="${mid.url}" srcset="${v.map((x) => `${x.url} ${x.w}w`).join(', ')}" sizes="${sizes}" width="${mid.w}" height="${mid.h}" alt="${esc(alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`;
};

const I = {
  hero: await image('hero', [800, 1200, 1800]),
  shoulder: await image('shoulder', [480, 800, 1200]),
  stand: await image('stand', [480, 800, 1200]),
  products: await Promise.all(Array.from({ length: 8 }, (_, i) => image(`product-${i + 1}`, [480, 800, 1600]))),
};
const og = await asset('share.jpg', await sharp('src/images/hero.jpg').resize(1200, 630).jpeg({ quality: 82 }).toBuffer());

const font = async (pkg, file) => asset(file, await readFile(`node_modules/@fontsource-variable/${pkg}/files/${file}`));
const serif = await font('fraunces', 'fraunces-latin-opsz-normal.woff2');
const sans = await font('nunito-sans', 'nunito-sans-latin-wght-normal.woff2');
const css = await asset('site.css', (await readFile('src/assets/site.css', 'utf8')).replace('{{serif}}', path.basename(serif)).replace('{{sans}}', path.basename(sans)));
const siteJs = await asset('site.js', await readFile('src/assets/site.js'));
const langJs = await asset('lang.js', await readFile('src/assets/lang.js'));
await out('favicon.svg', await readFile('src/assets/mark.svg'));
await out('apple-touch-icon.png', await sharp('src/assets/mark.svg', { density: 400 }).resize(180, 180).flatten({ background: '#d4ecb1' }).png().toBuffer());

const svg = (body) => `<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const mark = svg('<rect x="6" y="16" width="36" height="26" rx="8"/><circle cx="33" cy="33" r="4"/><path d="M15 11c-2-2.5 2-4 0-7M24 11c-2-2.5 2-4 0-7M33 11c-2-2.5 2-4 0-7"/>');
const icons = [
  '<path d="M27 4 11 27h11l-2 17 17-24H25z"/>',
  '<circle cx="24" cy="24" r="19"/><path d="M14 20c1.5 2 4.5 2 6 0M28 20c1.5 2 4.5 2 6 0M15 29c4 6.5 14 6.5 18 0"/>',
  '<path d="M19 27V11a3.5 3.5 0 0 1 7 0v12l9 2.5c3 .8 4.5 3 4 6l-1.5 8c-.6 3-2.5 4.5-5.5 4.5h-8c-2.5 0-4-1-5.5-3L10 31c-1.5-2.5 1.5-5 4-3z"/><path d="M14 13a8.5 8.5 0 1 1 17 0"/>',
  '<path d="M8 20a17 17 0 0 1 30-6M40 28a17 17 0 0 1-30 6"/><path d="M39 5v10H29M9 43V33h10"/><rect x="17" y="18" width="14" height="12" rx="3"/>',
  '<circle cx="24" cy="26" r="17"/><path d="M24 15v11l7 5M19 4h10"/>',
  '<path d="M24 4 8 10v13c0 10 6.5 17 16 21 9.5-4 16-11 16-21V10z"/><path d="m16.5 24 5.5 5.5L32 19"/>',
].map(svg);

const emailLink = `<a href="mailto:${EMAIL}">${EMAIL}</a>`;

function layout(t, page, main, { noindex = false } = {}) {
  const other = t.lang === 'en' ? 'fr' : 'en';
  const target = page === 'notFound' ? 'home' : page;
  const home = url(t.lang, 'home');
  const nav = [
    ['home', home], ['how', url(t.lang, 'how')], ['where', `${home}#where`], ['products', `${home}#products`], ['contact', '#contact'],
  ];
  const langLink = (l) => `<a href="${url(l, target)}" lang="${l}" hreflang="${l}" data-lang="${l}" aria-label="${l === 'en' ? 'English' : 'Français'}"${l === t.lang ? ' aria-current="true"' : ''}>${l.toUpperCase()}</a>`;
  return `<!doctype html>
<html lang="${t.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<title>${esc(t.titles[page])}</title>${NOINDEX && !noindex ? '\n<meta name="robots" content="noindex">' : ''}
${noindex ? '<meta name="robots" content="noindex">' : `<meta name="description" content="${esc(t.descriptions[page])}">
<link rel="canonical" href="${SITE}${url(t.lang, page)}">
<link rel="alternate" hreflang="en" href="${SITE}${url('en', page)}">
<link rel="alternate" hreflang="fr" href="${SITE}${url('fr', page)}">
<link rel="alternate" hreflang="x-default" href="${SITE}${url('en', page)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Tiktak Heat">
<meta property="og:locale" content="${t.ogLocale}">
<meta property="og:title" content="${esc(t.titles[page])}">
<meta property="og:description" content="${esc(t.descriptions[page])}">
<meta property="og:url" content="${SITE}${url(t.lang, page)}">
<meta property="og:image" content="${SITE}${og}">
<meta name="twitter:card" content="summary_large_image">`}
<meta name="theme-color" content="#fff8f1">
${t.lang === 'en' && page === 'home' ? `<script src="${langJs}" data-fr="${url('fr', 'home')}"></script>\n` : ''}<link rel="preload" href="${serif}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${css}">
<script src="${siteJs}" defer></script>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
</head>
<body>
<a class="skip" href="#main">${t.skip}</a>
<header class="header">
<div class="wrap header-row">
<a class="brand" href="${home}">${t.brand}</a>
<nav class="nav" id="nav" aria-label="${t.navLabel}">
<ul>
${nav.map(([k, href]) => `<li><a href="${href}"${k === page ? ' aria-current="page"' : ''}>${t.nav[k]}</a></li>`).join('\n')}
</ul>
</nav>
<div class="langs" role="group" aria-label="${t.langLabel}">${langLink('en')}${langLink('fr')}</div>
<a class="btn btn-green header-cta" href="#contact">${t.contactNow}</a>
<button class="menu-btn" type="button" aria-expanded="false" aria-controls="nav" aria-label="${t.menu}"><span></span><span></span></button>
</div>
</header>
<main id="main" tabindex="-1">
${main}
</main>
<footer class="footer" id="contact" tabindex="-1">
<div class="wrap footer-grid">
<div>
<a class="footer-brand" href="${home}">${mark}Tiktak</a>
<dl class="contact">
<div><dt>${t.footer.email}</dt><dd>${emailLink}</dd></div>
<div><dt>${t.footer.address}</dt><dd><a href="${esc(MAP)}" rel="noopener">${ADDRESS}</a></dd></div>
</dl>
<ul class="legal">
<li><a href="${url(t.lang, 'privacy')}">${t.footer.privacy}</a></li>
<li><a href="${url(t.lang, 'accessibility')}">${t.footer.accessibility}</a></li>
</ul>
</div>
${img(I.stand, t.footer.standAlt, '(min-width: 800px) 560px, 92vw')}
</div>
</footer>
</body>
</html>
`;
}

const home = (t) => `<section class="hero">
<div class="hero-text">
<h1>${t.hero.title.map((l) => `<span>${l}</span>`).join(' ')}</h1>
<p>${t.hero.text}</p>
<a class="btn btn-green" href="#contact">${t.contactNow}</a>
</div>
<div class="hero-img">${img(I.hero, t.hero.alt, '(min-width: 900px) 80vw, 100vw', { eager: true })}</div>
</section>
<section class="features wrap">
<h2>${t.features.title}</h2>
<ul>
${t.features.items.map((f, i) => `<li>${icons[i]}<h3>${f}</h3></li>`).join('\n')}
</ul>
</section>
<section class="where" id="where">
<div class="wrap">
<h2>${t.where.title}</h2>
<div class="where-grid">
${img(I.shoulder, t.where.alt, '(min-width: 800px) 570px, 92vw')}
<div>
<p>${t.where.text}</p>
<a class="btn" href="#products">${t.where.more}</a>
</div>
</div>
</div>
</section>
<section class="uses">
<div class="wrap uses-grid">
${t.uses.map((u) => `<div>
<h3>${u.title}</h3>
<dl>
${u.items.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('\n')}
</dl>
</div>`).join('\n')}
</div>
</section>
<section class="showcase" id="products" aria-labelledby="products-title">
<div class="wrap showcase-head">
<h2 id="products-title">${t.showcase.title}</h2>
<div class="arrows" hidden>
<button type="button" data-dir="-1" aria-label="${t.showcase.prev}">${svg('<path d="M30 10 16 24l14 14"/>')}</button>
<button type="button" data-dir="1" aria-label="${t.showcase.next}">${svg('<path d="m18 10 14 14-14 14"/>')}</button>
</div>
</div>
<ul class="strip">
${I.products.map((p, i) => `<li><a href="${p.at(-1).url}" aria-label="${esc(`${t.showcase.enlarge}: ${t.showcase.alts[i]}`)}">${img(p, t.showcase.alts[i], '(min-width: 800px) 640px, 92vw')}</a></li>`).join('\n')}
</ul>
<dialog class="lightbox" aria-label="${t.showcase.title}">
<img alt="">
<button type="button" aria-label="${t.showcase.close}">${svg('<path d="M12 12l24 24M36 12 12 36"/>')}</button>
</dialog>
</section>
<section class="why wrap">
<h2>${t.why.title}</h2>
<p>${t.why.text}</p>
<p class="note"><strong>${t.why.noteTitle}</strong> ${t.why.note}</p>
</section>`;

const how = (t) => `<section class="how">
<div class="wrap how-card">
${img(I.products[3], t.how.alt, '(min-width: 900px) 760px, 92vw')}
<div class="how-text">
<h1>${t.how.title}</h1>
<ol>
${t.how.steps.map((s) => `<li>${s}</li>`).join('\n')}
</ol>
${t.how.tips.map((s) => `<p>${s}</p>`).join('\n')}
<p class="note"><strong>${t.how.reuseTitle}</strong> ${t.how.reuse}</p>
</div>
</div>
</section>`;

const doc = (d) => `<article class="doc wrap">
<h1>${d.title}</h1>
<p>${d.intro}</p>
${d.sections.map(([h, ps, list]) => `<h2>${h}</h2>
${ps.map((p) => `<p>${p.replace('{email}', emailLink)}</p>`).join('\n')}${list ? `\n<ul>\n${list.map((l) => `<li>${l}</li>`).join('\n')}\n</ul>` : ''}`).join('\n')}
</article>`;

// GitHub Pages has one 404 page for the whole site, so it speaks both languages.
const notFound = () => `<article class="doc wrap">
${[en, fr].map((t, i) => `<div lang="${t.lang}">
<h${i + 1}>${t.notFound.title}</h${i + 1}>
<p>${t.notFound.text}</p>
<p><a class="btn btn-green" href="${url(t.lang, 'home')}">${t.notFound.back}</a></p>
</div>`).join('\n')}
</article>`;

const redirect = (to) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Tiktak Heat</title>
<link rel="canonical" href="${SITE}${to}">
<meta http-equiv="refresh" content="0; url=${BASE}${to}">
</head>
<body><a href="${to}">${LIVE.slice(8)}${to}</a></body>
</html>
`;

for (const t of [en, fr]) {
  // French puts a non-breaking space before : ; ! ? % and inside « ».
  const finish = (html) => rebase(t.lang === 'fr' ? html.replace(/>[^<]+</g, (s) => s.replace(/ (?=[:;!?%»])/g, '\u00a0').replace(/« /g, '«\u00a0')) : html);
  const file = (page) => (url(t.lang, page) + (PAGES[page] ? '' : 'index')).slice(1) + '.html';
  await out(file('home'), finish(layout(t, 'home', home(t))));
  await out(file('how'), finish(layout(t, 'how', how(t))));
  await out(file('privacy'), finish(layout(t, 'privacy', doc(t.privacy))));
  await out(file('accessibility'), finish(layout(t, 'accessibility', doc(t.accessibility))));
  if (t === en) await out('404.html', finish(layout(t, 'notFound', notFound(), { noindex: true })));
  // The old Wix address of the "How to use" page.
  await out((t === fr ? 'fr/' : '') + 'about-5.html', rebase(redirect(url(t.lang, 'how'))));
}

await out('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
await out('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${Object.keys(PAGES).flatMap((p) => ['en', 'fr'].map((l) => `<url><loc>${SITE}${url(l, p)}</loc>${['en', 'fr'].map((a) => `<xhtml:link rel="alternate" hreflang="${a}" href="${SITE}${url(a, p)}"/>`).join('')}</url>`)).join('\n')}
</urlset>
`);
console.log(`Built into ${OUT} for ${SITE}`);
