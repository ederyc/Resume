// Portfolio QA: loads every page in a real browser at phone, tablet and laptop widths and
// checks that nothing is broken. It serves the site itself, so nothing else needs to run.
//
//   sh tools/qa/run.sh              # local checks + screenshots in tools/qa/out/
//   sh tools/qa/run.sh --external   # also checks that outside links (Steam, GitHub, ...) answer
//
// Exit code 0 means no failures. Warnings are printed but don't fail the run.

const http = require('http');
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');

const ROOT = path.resolve(__dirname, '../..');
const OUT = path.join(__dirname, 'out');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const EXTERNAL = process.argv.includes('--external');
const PAGES = ['index.html', 'about.html', 'magetender.html',
  'elaborate-backgrounds.html', '404.html'];
const SIZES = [
  { name: 'phone', width: 390, height: 844 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'laptop', width: 1440, height: 900 },
];

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4', '.webm': 'video/webm',
  '.mp3': 'audio/mpeg', '.pdf': 'application/pdf', '.json': 'application/json' };

// The site lives at /Resume/ on GitHub Pages; serve it there so the 404 page's <base> works too.
function serve() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const url = decodeURIComponent(req.url.split('?')[0]);
      if (!url.startsWith('/Resume/')) { res.writeHead(302, { Location: '/Resume/' }); return res.end(); }
      let file = path.join(ROOT, url.slice('/Resume/'.length) || 'index.html');
      if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
      if (!file.startsWith(ROOT) || !fs.existsSync(file)) {
        res.writeHead(404, { 'Content-Type': 'text/html' });
        return res.end(fs.readFileSync(path.join(ROOT, '404.html')));
      }
      const stat = fs.statSync(file);
      const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
      const range = req.headers.range;
      if (range) { // videos need byte ranges
        const [s, e] = range.replace('bytes=', '').split('-');
        const start = +s;
        const end = e ? +e : stat.size - 1;
        res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${stat.size}`,
          'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1 });
        return fs.createReadStream(file, { start, end }).pipe(res);
      }
      res.writeHead(200, { 'Content-Type': type, 'Content-Length': stat.size, 'Accept-Ranges': 'bytes' });
      fs.createReadStream(file).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

const fails = [];
const warns = [];
const fail = (where, msg) => fails.push(`${where}: ${msg}`);
const warn = (where, msg) => warns.push(`${where}: ${msg}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function checkPage(browser, base, page, size) {
  const where = `${page} @ ${size.name}`;
  const tab = await browser.newPage();
  await tab.setViewport({ width: size.width, height: size.height, deviceScaleFactor: 1 });
  tab.on('pageerror', (e) => fail(where, `script error: ${e.message}`));
  tab.on('console', (m) => { if (m.type() === 'error') warn(where, `console error: ${m.text()}`); });
  tab.on('requestfailed', (r) => {
    const u = r.url();
    if (u.startsWith(base) && !/net::ERR_ABORTED/.test(r.failure()?.errorText || '')) fail(where, `failed to load ${u.slice(base.length)}`);
  });
  tab.on('response', (r) => {
    if (r.url().startsWith(base) && r.status() >= 400 && page !== '404.html') fail(where, `HTTP ${r.status()} for ${r.url().slice(base.length)}`);
  });

  await tab.goto(base + page, { waitUntil: 'networkidle0', timeout: 60000 });
  // Scroll through so lazy images, reveals and in-view players all run.
  const height = await tab.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y <= height; y += Math.round(size.height * 0.6)) {
    await tab.evaluate((yy) => window.scrollTo(0, yy), y);
    await sleep(150);
  }
  await sleep(800);

  const r = await tab.evaluate(() => {
    const out = {};
    out.overflow = document.documentElement.scrollWidth - window.innerWidth;
    out.brokenImages = [...document.images].filter((i) => i.getAttribute('src') && i.complete && i.naturalWidth === 0 && !i.closest('[hidden]')).map((i) => i.getAttribute('src'));
    out.noAlt = [...document.images].filter((i) => !i.hasAttribute('alt')).map((i) => i.getAttribute('src'));
    out.videos = [...document.querySelectorAll('video')].map((v) => ({ src: v.currentSrc || v.getAttribute('src') || '', ready: v.readyState, error: v.error ? v.error.code : 0, inCase: Boolean(v.closest('.cs-video')) }));
    out.h1 = document.querySelectorAll('h1').length;
    out.newTabs = [...document.querySelectorAll('a[target="_blank"]')].map((a) => a.href);
    out.emptyLinks = [...document.querySelectorAll('a[href]')].filter((a) => a.getAttribute('href') === '#' && !a.hidden && a.offsetParent !== null).map((a) => a.textContent.trim().slice(0, 40));
    // The address in the page's own mailto: link has to be written out somewhere visible too.
    const mail = document.querySelector('a[href^="mailto:"]');
    const address = mail ? mail.getAttribute('href').slice(7).split('?')[0] : '';
    out.hasMailto = Boolean(address);
    out.emailVisible = Boolean(address) && document.body.innerText.includes(address);
    out.resumeLink = Boolean(document.querySelector('a[href$="resume.pdf"]'));
    out.links = [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href'));
    out.media = [...document.querySelectorAll('video[src], audio[src], video[poster]')].flatMap((m) => [m.getAttribute('src'), m.getAttribute('poster')]).filter(Boolean);
    out.ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
    out.zoomable = document.querySelectorAll('img.is-zoomable').length;
    out.caseFigures = [...document.querySelectorAll('.cs-figure img')].filter((i) => !i.closest('a')).length;
    // text that spills out of a box that hides overflow (cut-off words)
    out.clipped = [...document.querySelectorAll('h1,h2,h3,p,li,a,span,dd,dt,td,th,figcaption')]
      .filter((e) => e.offsetParent !== null && e.clientWidth > 4 && !e.closest('.visually-hidden') && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX === 'hidden')
      .slice(0, 5).map((e) => e.textContent.trim().slice(0, 50));
    return out;
  });

  if (r.overflow > 1) fail(where, `page scrolls sideways by ${r.overflow}px`);
  r.brokenImages.forEach((s) => fail(where, `image didn't load: ${s}`));
  r.noAlt.forEach((s) => fail(where, `image has no alt attribute: ${s}`));
  r.videos.forEach((v) => {
    if (v.error) fail(where, `video error ${v.error}: ${v.src}`);
    else if (v.inCase && v.ready < 1) warn(where, `video hasn't loaded its metadata: ${v.src}`);
  });
  if (r.h1 !== 1) warn(where, `${r.h1} <h1> elements (expected 1)`);
  r.newTabs.forEach((h) => fail(where, `link opens a new tab: ${h}`));
  r.emptyLinks.forEach((t) => fail(where, `visible link goes nowhere (#): "${t}"`));
  if (!r.hasMailto) fail(where, 'no email link on the page');
  else if (!r.emailVisible) fail(where, 'the email address is only an icon; it is not written out');
  if (!r.resumeLink && page !== '404.html') fail(where, 'no link to the resume PDF');
  r.clipped.forEach((t) => warn(where, `text cut off: "${t}"`));

  // Every local link and media file points at a real file, and every #anchor at a real id.
  for (const href of new Set([...r.links, ...r.media])) {
    if (/^(https?:|mailto:|tel:)/.test(href)) continue;
    const [file, hash] = href.split('#');
    if (file) {
      if (!fs.existsSync(path.join(ROOT, file))) fail(where, `points at a missing file: ${href}`);
    } else if (hash && !r.ids.includes(hash)) fail(where, `link to missing anchor: #${hash}`);
  }

  // Screenshots open full size, and Escape closes them.
  if (r.caseFigures && size.name === 'laptop') {
    if (r.zoomable < r.caseFigures) fail(where, `${r.caseFigures - r.zoomable} screenshot(s) don't enlarge on click`);
    if (r.zoomable) {
      // click near the top of the first image, which is on screen even when the image is tall
      await tab.evaluate(() => document.querySelector('img.is-zoomable').scrollIntoView({ block: 'start', behavior: 'instant' }));
      await sleep(400);
      const spot = await tab.evaluate(() => {
        const r = document.querySelector('img.is-zoomable').getBoundingClientRect();
        return { x: r.left + r.width / 2, y: Math.max(r.top, 0) + Math.min(60, r.height / 2) };
      });
      await tab.mouse.click(spot.x, spot.y);
      await sleep(250);
      const open = await tab.evaluate(() => Boolean(document.querySelector('dialog.cs-lightbox[open]')));
      if (!open) fail(where, 'clicking a screenshot did not open it full size');
      await tab.keyboard.press('Escape');
      await sleep(200);
      const closed = await tab.evaluate(() => !document.querySelector('dialog.cs-lightbox[open]'));
      if (!closed) fail(where, 'Escape did not close the enlarged screenshot');
    }
  }

  await tab.evaluate(() => window.scrollTo(0, 0));
  await sleep(300);
  await tab.screenshot({ path: path.join(OUT, `${page.replace('.html', '')}-${size.name}.png`), fullPage: true });
  // and what a reviewer sees first, before scrolling
  await tab.screenshot({ path: path.join(OUT, `${page.replace('.html', '')}-${size.name}-first-screen.png`) });
  await tab.close();
  return r.links.filter((h) => /^https?:/.test(h));
}

async function checkExternal(urls) {
  for (const url of urls) {
    try {
      const res = await fetch(url, { method: 'GET', redirect: 'follow', headers: { 'User-Agent': 'Mozilla/5.0' } });
      if (res.status === 999) warn('external', `LinkedIn blocks automated checks (999); open it by hand: ${url}`);
      else if (res.status >= 400) fail('external', `HTTP ${res.status}: ${url}`);
    } catch (e) {
      fail('external', `no answer from ${url} (${e.message})`);
    }
  }
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}/Resume/`;
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new' });
  const external = new Set();
  for (const page of PAGES) {
    for (const size of SIZES) {
      const links = await checkPage(browser, base, page, size);
      links.forEach((l) => external.add(l));
    }
  }
  // An address that doesn't exist should get the 404 page.
  const tab = await browser.newPage();
  const res = await tab.goto(base + 'no-such-page', { waitUntil: 'networkidle0' });
  if (res.status() !== 404 || !(await tab.content()).includes('This one popped')) fail('404', 'a missing page does not show the 404 page');
  await tab.close();
  await browser.close();
  server.close();
  if (EXTERNAL) await checkExternal([...external]);

  console.log(`\nChecked ${PAGES.length} pages at ${SIZES.map((s) => s.width).join(', ')} px wide. Screenshots: tools/qa/out/`);
  if (warns.length) console.log(`\nWarnings (${new Set(warns).size}):\n  ` + [...new Set(warns)].join('\n  '));
  if (fails.length) {
    console.log(`\nFAIL (${new Set(fails).size}):\n  ` + [...new Set(fails)].join('\n  '));
    process.exit(1);
  }
  console.log('\nPASS: no failures.');
})();
