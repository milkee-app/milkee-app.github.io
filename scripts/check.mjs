import assert from 'node:assert/strict';
import { readdir, readFile, access } from 'node:fs/promises';
import path from 'node:path';
import { runInNewContext } from 'node:vm';
import {createHash} from 'node:crypto';
const root = new URL('../dist/',import.meta.url);
const base = 'https://milkee-app.github.io/';
let count = 0;
async function scan(dir) {
  for(const item of await readdir(dir,{withFileTypes:true})) {
    const file = new URL(item.name+(item.isDirectory()?'/':''),dir);
    if(item.isDirectory()) await scan(file);
    else if(item.name.endsWith('.html')) {
      const html = await readFile(file,'utf8'); count++;
      assert(!/\bundefined\b|\[object Object\]|\bTODO\b|lorem ipsum/i.test(html), `Unfinished content: ${file}`);
      assert(!/mailto:|thomas\.mosmant|Thomas Mosmant|app\.notion\.com/.test(html), `Unexpected personal information or old URL: ${file}`);
      assert(/<html lang="(en|fr|es|zh|ka)">/.test(html));
      assert(/<main\b/.test(html));
      const scripts = [...html.matchAll(/<script[^>]*>/g)].map(match => match[0]);
      const relative = file.pathname.slice(root.pathname.length);
      const shouldTrack = !!process.env.POSTHOG_WEB_PROJECT_TOKEN && relative !== '404.html';
      assert.equal(scripts.length, shouldTrack ? 1 : 0, `Unexpected script on ${relative}`);
      if (shouldTrack) {
        assert.match(scripts[0], /audience\.js\?v=[a-f0-9]{12}/);
        assert(scripts[0].includes(`data-page="/${relative.replace(/index\.html$/, '')}"`));
      }
      assert.equal((html.match(/<h1>/g)||[]).length,1,`One H1: ${file}`);
      const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
      assert.equal(ids.length,new Set(ids).size,`Duplicate IDs: ${file}`);
      for(const [,ref] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
        if(ref.startsWith('#')) assert(ids.includes(ref.slice(1)),`Broken fragment ${ref}: ${file}`);
        if(ref.startsWith(base)) {
          const parsed=new URL(ref); const relative=decodeURIComponent(parsed.pathname.slice(new URL(base).pathname.length));
          const target=new URL(relative.endsWith('/')?relative+'index.html':relative,root);
          await access(target);
          if(parsed.hash) assert((await readFile(target,'utf8')).includes(`id="${parsed.hash.slice(1)}"`),`Broken target fragment: ${ref}`);
        }
      }
      for(const [,tag] of html.matchAll(/<img\b([^>]+)>/g)) assert(/alt="[^"]*"/.test(tag),'Missing image alt');
      if(/\/dist\/(fr|en|es|zh|ka)\//.test(file.pathname)) {
        for(const lang of ['fr','en','es','zh','ka']) assert(html.includes(`hreflang="${lang}"`));
        const lang=file.pathname.match(/\/dist\/(fr|en|es|zh|ka)\//)[1];
        const slug=path.relative(new URL(`${lang}/`,root).pathname,file.pathname).split('/')[0];
        for(const [,link] of html.matchAll(/hreflang="(?:fr|en|es|zh|ka)" href="([^"]+)"/g)) {
          if(slug!=='index.html') assert(link.endsWith(`/${slug}/`),`Language switch lost page: ${link}`);
        }
      }
    }
  }
}
await scan(root);
assert.equal(count,37);
const screenshots = JSON.parse(await readFile(new URL('assets/screenshots.json',root),'utf8'));
assert.equal(screenshots.demoData,true,'Only demo captures belong on the public site');
assert.equal(screenshots.images.length,3);
for(const capture of screenshots.images) {
  const bytes=await readFile(new URL(`assets/${capture.file}`,root));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),capture.sha256,'Capture provenance must match the published image');
  assert.equal(bytes.readUInt32BE(16),capture.width);
  assert.equal(bytes.readUInt32BE(20),capture.height);
}
const homepage = await readFile(new URL('index.html',root),'utf8');
assert(homepage.includes('https://play.google.com/store/apps/details?id=com.milkee.mobile'), 'Root homepage must offer the app store link');
assert(homepage.includes('/fr/privacy/'), 'Root homepage must expose the privacy policy');
for(const lang of ['fr','en','es','zh','ka']) {
  const home = await readFile(new URL(`${lang}/index.html`,root),'utf8');
  for(const screen of ['home','inventory','sharing']) {
    assert(home.includes(`name="preview" value="${screen}" id="preview-${screen}"`), `Missing product preview control: ${lang}/${screen}`);
    assert(home.includes(`app-${screen}-fr.png?v=`), `Missing versioned screenshot: ${lang}/${screen}`);
  }
  assert.equal((home.match(/name="preview"/g)||[]).length,3, `Preview group: ${lang}`);
  for (const destination of ['app', 'storage', 'support', 'privacy', 'google_play']) {
    assert(home.includes(`data-audience-link="${destination}"`), `Missing tracking marker: ${lang}/${destination}`);
  }
  const guide = await readFile(new URL(`${lang}/storage/index.html`,root),'utf8');
  assert(guide.includes('lllfrance.org/') && guide.includes('cofam-allaitement.org/'), `Missing LLL/CoFAM sources: ${lang}`);
  assert(!guide.includes('cdc.gov') && !home.includes('cdc.gov'), `Obsolete storage source: ${lang}`);
  const deletion = await readFile(new URL(`${lang}/delete-account/index.html`,root),'utf8');
  assert(deletion.includes('class="notice"'), `Deletion limitations must remain prominent: ${lang}`);
}

for(const lang of ['fr','en','es','zh','ka']) {
  const page = slug => readFile(new URL(`${lang}/${slug ? slug + '/' : ''}index.html`,root),'utf8');
  const home = await page('');
  assert.match(home, /milkee-family\.webp\?v=[0-9a-f]{12}/);
  const screens = ['home', 'inventory', 'sharing'];
  for(const name of screens) {
    assert(home.includes(`aria-controls="panel-${name} screen-${name}"`));
    assert(home.includes(`id="panel-${name}"`) && home.includes(`id="screen-${name}"`));
  }
  assert.equal((home.match(/type="radio"[^>]+checked/g)||[]).length,1);
  const nav = [...home.matchAll(/<nav[^>]* aria-label="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(nav).size,nav.length,'Each navigation landmark needs a distinct name');
  assert.match(await page('storage'),/1\.0\.9/, 'Storage settings differ between mobile versions');
  assert.doesNotMatch(await page('legal'), /Centers for Disease Control|美国疾病控制与预防中心/);
}

console.log(`Checked ${count} HTML files: local links, fragments, language parity, metadata, image alternatives and public identity.`);

const audience = await readFile(new URL('assets/audience.js', root), 'utf8');
const requests = [];
const listeners = new Map();
const context = {
  document: {
    currentScript: { dataset: { token: 'phc_test', page: '/fr/' } },
    addEventListener: (event, listener) => { listeners.set(event, listener); },
  },
  navigator: {},
  location: { origin: 'https://milkee-app.github.io', href: 'https://milkee-app.github.io/fr/?token=private#private' },
  fetch: async (...args) => { requests.push(args); },
};
runInNewContext(audience, context);
assert.equal(requests.length, 1);
const [endpoint, request] = requests[0];
assert.equal(endpoint, 'https://eu.i.posthog.com/capture/');
assert.equal(request.credentials, 'omit');
assert.equal(request.referrerPolicy, 'no-referrer');
const pageview = {
  api_key: 'phc_test',
  event: '$pageview',
  distinct_id: 'anonymous',
  properties: {
    source: 'milkee_website',
    $host: 'milkee-app.github.io',
    $pathname: '/fr/',
    $current_url: 'https://milkee-app.github.io/fr/',
    $process_person_profile: false,
    $geoip_disable: true,
    $ip: '0.0.0.0',
  },
};
assert.deepEqual(JSON.parse(request.body), pageview);
assert.equal(request.keepalive, true);

const select = (value, matches = true) => listeners.get('change')({ target: { matches: () => matches, value } });
const open = audienceLink => listeners.get('click')({
  target: { closest: () => audienceLink ? { dataset: { audienceLink } } : null },
});
select('unreviewed');
select('home', false);
open(undefined);
open('unreviewed');
assert.equal(requests.length, 1, 'Only reviewed actions send events');
select('inventory');
select('sharing');
select('home');
open('app');
open('google_play');
const interactions = [
  ['website_preview_selected', { screen: 'inventory' }],
  ['website_preview_selected', { screen: 'sharing' }],
  ['website_preview_selected', { screen: 'home' }],
  ['website_navigation_clicked', { destination: 'app' }],
  ['website_google_play_clicked', {}],
].map(([event, properties]) => ({ ...pageview, event, properties: { ...pageview.properties, ...properties } }));
assert.deepEqual(requests.slice(1).map(([, options]) => JSON.parse(options.body)), interactions);

for (const navigator of [{ globalPrivacyControl: true }, { doNotTrack: '1' }]) {
  listeners.clear();
  runInNewContext(audience, { ...context, navigator });
  assert.equal(listeners.size, 0);
  assert.equal(requests.length, 6);
}
