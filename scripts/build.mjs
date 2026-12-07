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
const assetVersions = Object.fromEntries(await Promise.all(['site.css','app-home-fr.png','app-inventory-fr.png','app-sharing-fr.png'].map(async name => [name, createHash('sha256').update(await readFile(new URL(`../assets/${name}`,import.meta.url))).digest('hex').slice(0,12)])));
const asset = name => `${site.url}/assets/${name}?v=${assetVersions[name]}`;
const languages = ['fr', 'en', 'es', 'zh', 'ka'];
const slugs = ['', 'storage', 'privacy', 'terms', 'legal', 'support', 'delete-account'];
const content = Object.fromEntries(await Promise.all(languages.map(async lang => [lang, JSON.parse(await readFile(new URL(`../content/${lang}.json`, import.meta.url), 'utf8'))])));
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const url = (lang, slug = '') => `${site.url}/${lang}/${slug ? slug + '/' : ''}`;
const a = (href, title) => `<a href="${esc(href)}">${esc(title)}</a>`;
function switcher(lang, slug) {
  return `<details class="languages"><summary>${content[lang].name}<span aria-hidden="true">⌄</span></summary><nav aria-label="${esc(content[lang].labels.language)}">${languages.map(l => `<a lang="${l}" hreflang="${l}" href="${url(l, slug)}" ${l === lang ? 'aria-current="true"' : ''}>${content[l].name}</a>`).join('')}</nav></details>`;
}
function shell(lang, slug, body) {
  const c = content[lang], l = c.labels, title = slug ? `${c.pages[slug].title} · Milkee` : `Milkee · ${c.tagline}`;
  const description = slug ? c.pages[slug].intro : c.description;
  return `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(title)}</title>
<meta name="description" content="${esc(description)}"><meta name="theme-color" content="#F4F2EF"><link rel="canonical" href="${url(lang, slug)}">
${languages.map(l => `<link rel="alternate" hreflang="${l}" href="${url(l, slug)}">`).join('')}<link rel="alternate" hreflang="x-default" href="${url('en', slug)}">
<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${url(lang, slug)}"><meta property="og:image" content="${site.url}/assets/icon.png"><meta property="og:site_name" content="Milkee">
<link rel="icon" type="image/png" href="${site.url}/assets/icon.png"><link rel="stylesheet" href="${asset('site.css')}"></head>
<body><a class="skip" href="#main">${l.skip}</a><header class="header wrap"><a class="brand" href="${url(lang)}" aria-label="Milkee · ${l.back}"><img src="${site.url}/assets/icon.png" width="40" height="40" alt="">milkee<span aria-hidden="true">.</span></a><nav class="primary-nav" aria-label="Milkee">${a(url(lang) + '#app', c.nav[0])}${a(url(lang, 'storage'), c.nav[1])}${a(url(lang, 'support'), c.nav[2])}</nav>${switcher(lang, slug)}</header>
<main id="main">${body}</main><footer class="footer wrap"><div class="footer-brand"><a class="brand" href="${url(lang)}">milkee<span aria-hidden="true">.</span></a><p>${l.footer}</p></div><nav aria-label="Milkee">${Object.keys(c.pages).map(p => a(url(lang,p), c.pages[p].title)).join('')}${a(site.github,l.contact)}</nav><p class="date">${l.updated}</p></footer></body></html>`;
}
const playIcon = `<svg aria-hidden="true" width="22" height="24" viewBox="0 0 22 24" fill="none"><path d="M2 1.5 14 12 2 22.5V1.5Z" fill="currentColor"/><path d="m4 1 14 8-3 2.5L4 1Zm0 22 14-8-3-2.5L4 23Zm12-11 3-2 3 2-3 2-3-2Z" fill="currentColor"/></svg>`;
const icons = [
  '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M4 10h16M9 6v1m0 6v4"/>',
  '<circle cx="9" cy="8" r="3"/><path d="M3 21v-2a6 6 0 0 1 12 0v2m3-16a3 3 0 0 1 0 6m1 4a5 5 0 0 1 2 4v2"/>',
  '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
];
const icon = paths => `<svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
function home(lang) {
  const c = content[lang], l = c.labels;
  const screens = ['home','inventory','sharing'];
  return `<section class="hero wrap">
    <div class="hero-copy"><p class="eyebrow">${icon('<path d="M12 3c-2 4-7 8-7 12a7 7 0 0 0 14 0c0-4-5-8-7-12Z"/>')}${esc(l.eyebrow)}</p><h1>${esc(c.tagline)}</h1><p class="lead">${esc(c.description)}</p><div class="hero-actions"><a class="button" href="${site.store}">${playIcon}${esc(l.download)}</a><a class="quiet-link" href="#app">${esc(c.nav[0])}</a></div><p class="platform">${esc(l.platform)}</p></div>
    <figure class="app-preview"><fieldset><legend class="sr-only">${esc(l.previewTitle)}</legend>
      <div class="preview-topline"><span>Milkee</span><span>Android</span></div>
      <div class="preview-controls">${screens.map((name,i)=>`<input type="radio" name="preview" id="preview-${name}" ${i===0?'checked':''}><label for="preview-${name}">${esc(l.previewScreens[i])}</label>`).join('')}</div>
      <div class="preview-stage"><div class="preview-orbit" aria-hidden="true"></div><div class="preview-device">${screens.map((name,i)=>`<img class="preview-image preview-${name}" src="${asset(`app-${name}-fr.png`)}" width="1280" height="2856" alt="${esc(l.previewAlts[i])}" ${i===0?'fetchpriority="high"':'loading="lazy"'}>`).join('')}</div></div>
      </fieldset><figcaption>${esc(l.example)}</figcaption></figure>
  </section>
  <section id="app" class="features wrap"><div class="section-heading"><p class="eyebrow">Milkee</p><h2>${esc(l.features)}</h2><p>${esc(l.featureIntro)}</p></div><div class="feature-list">${c.features.map(([title,text],i)=>`<article><span class="feature-icon">${icon(icons[i])}</span><h3>${esc(title)}</h3><p>${esc(text)}</p></article>`).join('')}</div></section>
  <section class="storage-band"><div class="wrap"><div class="guide-heading"><div><p class="eyebrow">${esc(l.guideEyebrow)}</p><h2>${esc(l.guideTitle)}</h2></div><div><p>${esc(l.guideIntro)}</p><a class="text-link" href="${url(lang,'storage')}">${esc(l.guideLink)}</a></div></div><div class="metrics">${c.metrics.map(([value,title,note])=>`<div><span class="metric-value">${esc(value)}</span><h3>${esc(title)}</h3><p>${esc(note)}</p></div>`).join('')}</div></div></section>
  <section class="privacy-band wrap"><span class="privacy-icon">${icon('<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>')}</span><h2>${esc(l.privacyTitle)}</h2><div><p>${esc(l.privacyText)}</p><a class="text-link" href="${url(lang,'privacy')}">${esc(l.privacyLink)}</a></div></section>
  <section class="download-band wrap"><div><h2>${esc(l.ctaTitle).replace('\n','<br>')}</h2><p>${esc(l.ctaText)}</p></div><a class="button" href="${site.store}">${playIcon}${esc(l.download)}</a></section>`;
}

function article(lang, slug) {
  const c = content[lang], p = c.pages[slug], l=c.labels;
  let refs = [];
  if (['storage','legal','terms'].includes(slug)) refs.push([site.milkStorage,l.source],[site.faq,l.faqSource]);
  if (['privacy','legal'].includes(slug)) refs.push(['https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement',l.privacySource]);
  if (slug==='legal') refs.push(['https://support.github.com/',l.hostContact]);
  if (slug==='privacy') refs.push([url(lang,'delete-account'),c.pages['delete-account'].title],['https://supabase.com/privacy','Supabase'],['https://posthog.com/privacy','PostHog'],['https://sentry.io/privacy/','Sentry'],['https://policies.google.com/privacy','Google'],['https://www.apple.com/legal/privacy/','Apple'],['https://www.cnil.fr/','CNIL']);
  if (slug==='support') refs.push([site.repository+'/issues','GitHub Issues']);
  if (slug==='delete-account') refs.push([url(lang,'privacy'),c.pages.privacy.title]);
  refs.push([site.github,l.contact]);
  const toc = p.sections.map(([title],i)=>a(`#section-${i+1}`,title)).join('');
  const mobileToc = `<details class="mobile-toc"><summary>${l.contents}<span aria-hidden="true">⌄</span></summary><nav aria-label="${l.contents}">${toc}</nav></details>`;
  const notice = slug==='delete-account' ? `<div class="notice" role="note"><h2>${l.deletionNoticeTitle}</h2><p>${l.deletionNotice}</p></div>` : '';
  return `<div class="article-layout wrap"><aside><a class="back" href="${url(lang)}">${l.back}</a><nav aria-label="${l.contents}">${toc}</nav></aside><article class="prose"><header><p class="eyebrow">Milkee</p><h1>${p.title}</h1><p class="lead">${p.intro}</p><p class="date">${l.updated}</p></header>${mobileToc}${notice}${p.sections.map(([title,text],i)=>`<section id="section-${i+1}"><h2>${title}</h2><p>${text}</p></section>`).join('')}<section class="resources"><h2>${l.resources}</h2><ul>${refs.map(([href,title])=>`<li>${a(href,title)}</li>`).join('')}</ul></section></article></div>`;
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
await writeFile(new URL('../dist/index.html',import.meta.url),shell('fr','',home('fr')));
await writeFile(new URL('../dist/404.html',import.meta.url),chooser.replace('<title>Milkee · Choose your language</title>','<title>Milkee · 404</title>').replace('</head>','<meta name="robots" content="noindex"></head>').replace('<h1>Every pouch counts.</h1>','<h1>404</h1><p>Page not found · Page introuvable · Página no encontrada · 页面未找到 · გვერდი ვერ მოიძებნა</p>'));
await writeFile(new URL('../dist/.nojekyll',import.meta.url),'');
await writeFile(new URL('../dist/robots.txt',import.meta.url),`User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`);
await writeFile(new URL('../dist/sitemap.xml',import.meta.url),`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${languages.flatMap(lang=>slugs.map(slug=>`<url><loc>${url(lang,slug)}</loc><lastmod>2026-12-07</lastmod></url>`)).join('')}</urlset>`);
console.log(`Built ${languages.length * slugs.length} translated pages, homepage and 404.`);
