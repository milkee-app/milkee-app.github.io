import { mkdir, readFile, writeFile, cp, rm } from 'node:fs/promises';
import { createHash } from 'node:crypto';

export const site = {
  url: 'https://milkee-app.github.io',
  github: 'https://github.com/milkee-app',
  repository: 'https://github.com/milkee-app/milkee-app.github.io',
  store: 'https://play.google.com/store/apps/details?id=com.milkee.mobile',
  milkStorage: 'https://www.lllfrance.org/vous-informer/fonds-documentaire/autres-textes-lll/1570-tableau-comparatif-des-durees-de-conservation-du-lait',
  faq: 'https://www.cofam-allaitement.org/recueil-transport-et-conservation-du-lait-maternel/',
};
const assetVersions = Object.fromEntries(await Promise.all(['site.css','milkee-family.webp','app-home-fr.png','app-inventory-fr.png','app-sharing-fr.png','audience.js'].map(async name => [name, createHash('sha256').update(await readFile(new URL(`../assets/${name}`,import.meta.url))).digest('hex').slice(0,12)])));
const asset = name => `${site.url}/assets/${name}?v=${assetVersions[name]}`;
const languages = ['fr', 'en', 'es', 'zh', 'ka'];
const slugs = ['', 'storage', 'privacy', 'terms', 'legal', 'support', 'delete-account'];
const content = Object.fromEntries(await Promise.all(languages.map(async lang => [lang, JSON.parse(await readFile(new URL(`../content/${lang}.json`, import.meta.url), 'utf8'))])));
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const posthogToken = process.env.POSTHOG_WEB_PROJECT_TOKEN;
if (posthogToken && !/^phc_[a-zA-Z0-9_]+$/.test(posthogToken)) {
  throw new Error('POSTHOG_WEB_PROJECT_TOKEN must be a public PostHog project token');
}
const audience = page => posthogToken
  ? `<script defer src="${asset('audience.js')}" data-token="${posthogToken}" data-page="${page}"></script>`
  : '';
const url = (lang, slug = '') => `${site.url}/${lang}/${slug ? slug + '/' : ''}`;
const audienceLink = destination => destination ? ` data-audience-link="${destination}"` : '';
const a = (href, title, destination) => `<a href="${esc(href)}"${audienceLink(destination)}>${esc(title)}</a>`;
function switcher(lang, slug) {
  return `<details class="languages"><summary>${globe}<span class="sr-only">${content[lang].labels.language} </span>${content[lang].name}${chevron}</summary><nav aria-label="${esc(content[lang].labels.language)}">${languages.map(l => `<a lang="${l}" hreflang="${l}" href="${url(l, slug)}" ${l === lang ? 'aria-current="true"' : ''}>${content[l].name}</a>`).join('')}</nav></details>`;
}
const revised = slug => ['', 'storage', 'legal', 'privacy', 'support'].includes(slug);
const updated = (l,slug) => slug === 'privacy' ? l.privacyRevised : revised(slug) ? l.revised : l.updated;
function shell(lang, slug, body, page = new URL(url(lang, slug)).pathname) {
  const c = content[lang], l = c.labels, title = slug ? `${c.pages[slug].title} · Milkee` : `Milkee · ${c.tagline}`;
  const description = slug ? c.pages[slug].intro : c.description;
  return `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(title)}</title>
<meta name="description" content="${esc(description)}"><meta name="theme-color" content="#fffcf8"><link rel="canonical" href="${url(lang, slug)}">
${languages.map(l => `<link rel="alternate" hreflang="${l}" href="${url(l, slug)}">`).join('')}<link rel="alternate" hreflang="x-default" href="${url('fr', slug)}">
<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${url(lang, slug)}"><meta property="og:image" content="${site.url}/assets/icon.png"><meta property="og:site_name" content="Milkee">
<link rel="icon" type="image/png" href="${site.url}/assets/icon.png"><link rel="stylesheet" href="${asset('site.css')}">${audience(page)}</head>
<body><a class="skip" href="#main">${l.skip}</a><header class="header wrap"><a class="brand" href="${url(lang)}" aria-label="Milkee · ${l.back}"><img src="${site.url}/assets/icon.png" width="40" height="40" alt="">milkee<span aria-hidden="true">.</span></a><nav class="primary-nav" aria-label="${l.primaryNav}">${a(slug ? url(lang) + '#app' : '#app', c.nav[0], 'app')}${a(url(lang, 'storage'), c.nav[1], 'storage')}${a(url(lang, 'support'), c.nav[2], 'support')}</nav>${switcher(lang, slug)}</header>
<main id="main">${body}</main><footer class="footer wrap"><div class="footer-brand"><a class="brand" href="${url(lang)}" aria-label="Milkee · ${l.back}">milkee<span aria-hidden="true">.</span></a><p>${l.footer}</p></div><nav aria-label="${l.footerNav}">${Object.keys(c.pages).map(p => a(url(lang,p), c.pages[p].title)).join('')}${a(site.github,l.contact)}</nav><p class="date">${updated(l,slug)}</p></footer></body></html>`;
}
const playIcon = `<svg aria-hidden="true" width="23" height="25" viewBox="0 0 24 26">
  <path fill="#48ccff" d="M1 1.7 13 13 1 24.3A2 2 0 0 1 .5 23V3q0-.8.5-1.3Z"/>
  <path fill="#56df88" d="M1 1.7Q2 .5 3.8 1.4l14 7.8L13 13Z"/>
  <path fill="#ffcc47" d="M17.8 9.2 23 12q1.5 1 0 2l-5.2 2.8L13 13Z"/>
  <path fill="#ff5661" d="M17.8 16.8 3.8 24.6Q2 25.5 1 24.3L13 13Z"/></svg>`;
const icon = paths => `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
const arrow = icon('<path d="M4 12h16m-7-7 7 7-7 7"/>');
const chevron = icon('<path d="m6 9 6 6 6-6"/>');
const globe = icon('<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>');
const lock = icon('<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>');
const conditions = [
  icon('<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>'),
  icon('<rect x="5" y="2" width="14" height="20" rx="3"/><path d="M5 10h14M9 6v1m0 6v3"/>'),
  icon('<path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 2 3-2M9 20l3-2 3 2M4 10.5l2.8-1.6V5.8M20 13.5l-2.8 1.6v3.1M4 13.5l2.8 1.6v3.1M20 10.5l-2.8-1.6V5.8"/>'),
];
const appLink = l => `<a class="button" href="${site.store}"${audienceLink('google_play')}>${playIcon}${esc(l.download)}</a>`;
const more = (href, label, destination) => `<a class="text-link" href="${href}"${audienceLink(destination)}>${esc(label)}${arrow}</a>`;

function home(lang) {
  const c = content[lang], l = c.labels;
  const screens = ['home', 'inventory', 'sharing'];
  const split = lang === 'zh' ? c.tagline.indexOf('，') + 1 : c.tagline.lastIndexOf(' ') + 1;
  return `<section class="hero wrap">
    <div class="hero-copy">
      <h1>${esc(c.tagline.slice(0,split))}<span>${esc(c.tagline.slice(split))}<svg aria-hidden="true" viewBox="0 0 310 22" preserveAspectRatio="none"><path fill="currentColor" d="M3 16C68 1 199-6 304 11Q315 14 304 17C197 9 97 14 6 22Q-3 21 3 16"/></svg></span></h1>
      <p class="lead">${esc(c.description)}</p>
      <div class="hero-actions">${appLink(l)}${more('#app',l.explore,'app')}</div>
    </div>
    <img class="family" src="${asset('milkee-family.webp')}" width="1312" height="1199" fetchpriority="high" alt="">
  </section>
  <section id="app" class="demo" aria-labelledby="demo-title">
    <svg class="wave" aria-hidden="true" viewBox="0 0 1440 66" preserveAspectRatio="none"><path fill="currentColor" d="M0 39Q225 -17 585 22T1075 36Q1305 17 1440 2V66H0Z"/></svg>
    <div class="wrap demo-layout">
      <h2 id="demo-title">${esc(l.features)}</h2>
      <fieldset class="preview-controls">
        <legend class="sr-only">${esc(l.previewTitle)}</legend>
        ${screens.map((name,i)=>`<label><input type="radio" name="preview" value="${name}" id="preview-${name}" aria-controls="panel-${name} screen-${name}" ${i===0?'checked':''}><span>${esc(l.previewScreens[i])}</span></label>`).join('')}
      </fieldset>
      <div class="feature-list" aria-live="polite" aria-atomic="true">
        ${c.features.map(([title,text],i)=>`<div class="slide ${screens[i]}" id="panel-${screens[i]}"><h3>${esc(title)}</h3><p>${esc(text)}</p></div>`).join('')}
      </div>
      <figure class="app-preview">
        <div class="device">${screens.map((name,i)=>`<img class="slide ${name}" id="screen-${name}" src="${asset(`app-${name}-fr.png`)}" width="1280" height="2856" alt="${esc(l.previewAlts[i])}" loading="lazy">`).join('')}</div>
        <figcaption>${esc(l.example)}</figcaption>
      </figure>
    </div>
  </section>
  <section class="storage wrap">
    <div><h2>${esc(l.guideTitle)}</h2><p>${esc(l.guideIntro)}</p>${more(url(lang,'storage'),l.guideLink,'storage')}</div>
    <dl>${c.metrics.map(([value,title,note],i)=>`<div><dt>${conditions[i]}<span>${esc(title)}<small>${esc(note)}</small></span></dt><dd>${esc(value)}</dd></div>`).join('')}</dl>
  </section>
  <section class="privacy wrap"><h2>${lock}${esc(l.privacyTitle)}</h2><div><p>${esc(l.privacyText)}</p>${more(url(lang,'privacy'),l.privacyLink,'privacy')}</div></section>
  <section class="download"><div class="wrap"><h2>${esc(l.ctaTitle)}</h2>${appLink(l)}</div></section>`;
}

function paragraphs(text) {
  return text.split('\n\n').map(part => {
    const html = esc(part).replace(/(\d) (?=°C|h\b|jours?\b|mois\b)/g, '$1&nbsp;');
    return `<p>${html}</p>`;
  }).join('');
}
function article(lang, slug) {
  const c = content[lang], p = c.pages[slug], l=c.labels;
  let refs = [];
  if (['storage','legal','terms'].includes(slug)) refs.push([site.milkStorage,l.source],[site.faq,l.faqSource]);
  if (['privacy','legal'].includes(slug)) refs.push(['https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement',l.privacySource]);
  if (slug==='legal') refs.push(['https://support.github.com/',l.hostContact]);
  if (slug==='privacy') refs.push([url(lang,'delete-account'),c.pages['delete-account'].title],['https://supabase.com/privacy','Supabase'],['https://posthog.com/privacy','PostHog'],['https://sentry.io/privacy/','Sentry'],['https://policies.google.com/privacy','Google'],['https://www.apple.com/legal/privacy/','Apple'],['https://www.cnil.fr/','CNIL']);
  if (slug==='support') refs.push([site.store,l.download,'google_play'],[url(lang,'delete-account'),c.pages['delete-account'].title],[site.repository+'/issues','GitHub Issues']);
  if (slug==='delete-account') refs.push([url(lang,'privacy'),c.pages.privacy.title]);
  refs.push([site.github,l.contact]);
  const toc = p.sections.map(([title],i)=>a(`#section-${i+1}`,title)).join('');
  const mobileToc = `<details class="mobile-toc"><summary>${l.contents}${chevron}</summary><nav aria-label="${l.contents}">${toc}</nav></details>`;
  const notice = slug==='delete-account' ? `<div class="notice" role="note"><h2>${l.deletionNoticeTitle}</h2><p>${l.deletionNotice}</p></div>` : '';
  return `<div class="article-layout wrap"><aside><a class="back" href="${url(lang)}">${l.back}</a><nav aria-label="${l.contents}">${toc}</nav></aside><article class="prose"><header><h1>${esc(p.title)}</h1><p class="lead">${esc(p.intro)}</p><p class="date">${updated(l,slug)}</p></header>${mobileToc}${notice}${p.sections.map(([title,text],i)=>`<section id="section-${i+1}"><h2>${esc(title)}</h2>${paragraphs(text)}</section>`).join('')}<section class="resources"><h2>${l.resources}</h2><ul>${refs.map(([href,title,destination])=>`<li>${a(href,title,destination)}</li>`).join('')}</ul></section></article></div>`;
}
await rm(new URL('../dist/',import.meta.url), {recursive:true,force:true});
await mkdir(new URL('../dist/assets/',import.meta.url),{recursive:true});
await cp(new URL('../assets/',import.meta.url),new URL('../dist/assets/',import.meta.url),{recursive:true});
for (const lang of languages) for (const slug of slugs) {
  const dir = new URL(`../dist/${lang}/${slug ? slug+'/' : ''}`,import.meta.url);
  await mkdir(dir,{recursive:true});
  await writeFile(new URL('index.html',dir),shell(lang,slug,slug ? article(lang,slug) : home(lang)));
}
const chooser = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Milkee · Choose your language</title><meta name="description" content="Milkee — breast milk stash tracking. Choose your language."><link rel="stylesheet" href="${asset('site.css')}"><link rel="icon" href="${site.url}/assets/icon.png"><link rel="canonical" href="${site.url}/"></head><body><main class="chooser wrap"><a class="brand" href="${url('en')}">milkee.</a><h1>Every pouch counts.</h1><nav aria-label="Language">${languages.map(l=>`<a class="button secondary" lang="${l}" hreflang="${l}" href="${url(l)}">${content[l].name}</a>`).join('')}</nav></main></body></html>`;
await writeFile(new URL('../dist/index.html',import.meta.url),shell('fr','',home('fr'),'/'));
await writeFile(new URL('../dist/404.html',import.meta.url),chooser.replace('<title>Milkee · Choose your language</title>','<title>Milkee · 404</title>').replace('</head>','<meta name="robots" content="noindex"></head>').replace('<h1>Every pouch counts.</h1>','<h1>404</h1><p>Page not found · Page introuvable · Página no encontrada · 页面未找到 · გვერდი ვერ მოიძებნა</p>'));
await writeFile(new URL('../dist/.nojekyll',import.meta.url),'');
await writeFile(new URL('../dist/robots.txt',import.meta.url),`User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`);
await writeFile(new URL('../dist/sitemap.xml',import.meta.url),`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${languages.flatMap(lang=>slugs.map(slug=>`<url><loc>${url(lang,slug)}</loc><lastmod>${slug === 'privacy' ? '2026-12-16' : revised(slug) ? '2026-12-13' : '2026-12-07'}</lastmod></url>`)).join('')}</urlset>`);
console.log(`Built ${languages.length * slugs.length} translated pages, homepage and 404.`);
