// The site icon: the kid-hero pencil sketch from the hero scene (Elaborate Backgrounds,
// js/scenes/desk.js, heroSketch), redrawn as clean ink lines from its exact stroke geometry
// (only the finished drawing: no construction lines, hatching, smudges or the rubbed-out sword).
//
//   node tools/site-icon/make.js   (then sh tools/site-icon/png.sh for the PNGs)
//
// Writes assets/icons/favicon.svg (the head on a cream tile: the only part that reads at tab
// size), assets/icons/kid.svg (the whole kid as <symbol id="kid">, drawn in currentColor, used
// by the case-page logo) and two HTML pages png.sh screenshots into the PNG icons.
const fs = require('fs');
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const line = (a, b, n = 8) => Array.from({ length: n }, (_, i) => lerp(a, b, i / (n - 1)));
const quad = (a, c, b, n = 12) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return lerp(lerp(a, c, t), lerp(c, b, t), t); });
const arc = (cx, cy, r, a0, a1, n = 20) => Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * (i / (n - 1)); return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
function curve(ps, k = 5) {
  const out = [];
  for (let i = 0; i < ps.length - 1; i++) {
    const p0 = ps[Math.max(0, i - 1)], p1 = ps[i], p2 = ps[i + 1], p3 = ps[Math.min(ps.length - 1, i + 2)];
    for (let j = 0; j < k; j++) {
      const t = j / k, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((d) => 0.5 * (2 * p1[d] + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3)));
    }
  }
  out.push(ps[ps.length - 1]);
  return out;
}

// [points, weight, part]: weight 1 = main line, 0.8 = secondary line, 1.5 = eyes
const S = [];
const add = (pts, w, part) => S.push({ pts, w, part });
// cape
add(curve([[-0.07, -0.225], [-0.19, -0.205], [-0.32, -0.11], [-0.395, 0.06], [-0.43, 0.225]], 6), 1, 'cape');
add(curve([[-0.43, 0.225], [-0.37, 0.19], [-0.32, 0.27], [-0.25, 0.205], [-0.185, 0.3], [-0.12, 0.215]], 5), 1, 'cape');
add(curve([[-0.05, -0.17], [-0.14, -0.02], [-0.18, 0.12], [-0.12, 0.215]], 5), 0.8, 'cape');
add(curve([[-0.17, -0.16], [-0.27, 0.04], [-0.3, 0.22]], 5), 0.6, 'capefold');
add([[-0.31, -0.04], [-0.24, -0.06], [-0.225, 0.01], [-0.295, 0.03], [-0.312, -0.035]], 0.8, 'capefold');
add(arc(0.012, -0.226, 0.02, 0, Math.PI * 2, 14), 0.8, 'body');
// head
add(arc(0.0, -0.372, 0.116, -0.55, Math.PI + 0.62, 26), 1, 'head');
add(curve([[-0.122, -0.385], [-0.135, -0.44], [-0.105, -0.485], [-0.07, -0.47], [-0.045, -0.515], [-0.005, -0.495], [0.025, -0.52], [0.065, -0.5], [0.095, -0.49], [0.118, -0.455], [0.125, -0.415]], 4), 1, 'head');
add(curve([[-0.005, -0.5], [0.012, -0.565], [0.045, -0.545]], 4), 0.8, 'head');
add(quad([0.0, -0.45], [0.03, -0.43], [0.05, -0.415]), 0.8, 'head');
add(line([0.026, -0.38], [0.028, -0.354], 3), 1.5, 'face');
add(line([0.078, -0.376], [0.08, -0.352], 3), 1.5, 'face');
add(line([0.005, -0.405], [0.045, -0.395], 4), 0.8, 'face');
add(line([0.062, -0.398], [0.1, -0.407], 4), 0.8, 'face');
add(quad([0.032, -0.322], [0.062, -0.296], [0.09, -0.324]), 0.8, 'face');
add([[0.108, -0.372], [0.124, -0.35], [0.11, -0.343]], 0.7, 'face');
add(arc(-0.06, -0.362, 0.022, Math.PI * 0.55, Math.PI * 1.5, 10), 0.8, 'head');
add(line([-0.018, -0.262], [-0.022, -0.228], 3), 0.8, 'body');
add(line([0.038, -0.262], [0.044, -0.228], 3), 0.8, 'body');
// body
add(curve([[-0.078, -0.212], [-0.08, -0.08], [-0.07, 0.03]]), 1, 'body');
add(curve([[0.085, -0.17], [0.082, -0.06], [0.076, 0.03]]), 1, 'body');
add(curve([[-0.072, 0.03], [0.0, 0.04], [0.078, 0.032]]), 0.8, 'body');
const star = []; for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.014 : 0.034; star.push([0.005 + r * Math.cos(a), -0.11 + r * Math.sin(a)]); }
add(star, 0.75, 'star');
add(curve([[-0.078, -0.2], [-0.14, -0.13], [-0.13, -0.06], [-0.082, -0.03]]), 1, 'body');
add(curve([[-0.07, -0.16], [-0.105, -0.12], [-0.1, -0.07], [-0.075, -0.055]]), 0.8, 'body');
add(arc(-0.078, -0.035, 0.024, 0, Math.PI * 2, 12), 0.8, 'body');
add(curve([[-0.072, 0.03], [-0.1, 0.14]]), 1, 'body');
add(curve([[0.078, 0.032], [0.12, 0.13]]), 1, 'body');
add(line([-0.1, 0.14], [-0.02, 0.152], 4), 0.8, 'body');
add(line([0.035, 0.145], [0.12, 0.13], 4), 0.8, 'body');
add(line([0.0, 0.06], [0.006, 0.145], 4), 0.8, 'body');
// sword arm + sword
add(curve([[0.085, -0.205], [0.15, -0.25], [0.19, -0.268], [0.215, -0.33], [0.232, -0.38]]), 1, 'arm');
add(curve([[0.084, -0.168], [0.15, -0.215], [0.176, -0.236], [0.196, -0.31], [0.204, -0.372]]), 1, 'arm');
add(arc(0.222, -0.405, 0.031, 0, Math.PI * 2, 14), 1, 'arm');
const h0 = [0.238, -0.44], d = [0.685, -0.729], nn = [0.729, 0.685];
const P = (u, v) => [h0[0] + d[0] * u + nn[0] * v, h0[1] + d[1] * u + nn[1] * v];
add([P(0.02, 0.024), P(0.18, 0.026), P(0.2, 0.019), P(0.33, 0.022)], 1, 'sword');
add([P(0.02, -0.024), P(0.18, -0.022), P(0.2, -0.029), P(0.33, -0.024)], 1, 'sword');
add(curve([P(0.33, 0.022), P(0.36, 0.008), P(0.365, -0.008), P(0.33, -0.024)], 4), 1, 'sword');
add([P(-0.005, 0.07), P(0.02, 0.07), P(0.02, -0.07), P(-0.005, -0.07), P(-0.005, 0.07)], 1, 'sword');
// legs + sneakers
add(curve([[0.12, 0.13], [0.158, 0.26], [0.132, 0.42]]), 1, 'legs');
add(curve([[0.04, 0.148], [0.112, 0.272], [0.097, 0.42]]), 1, 'legs');
add(curve([[-0.1, 0.14], [-0.152, 0.28], [-0.222, 0.418]]), 1, 'legs');
add(curve([[-0.03, 0.152], [-0.082, 0.282], [-0.162, 0.42]]), 1, 'legs');
add(curve([[0.092, 0.42], [0.14, 0.412], [0.2, 0.447], [0.212, 0.48], [0.09, 0.488], [0.086, 0.43]], 3), 1, 'legs');
add(curve([[-0.165, 0.418], [-0.228, 0.412], [-0.282, 0.455], [-0.288, 0.49], [-0.158, 0.492], [-0.156, 0.43]], 3), 1, 'legs');

const f = (n) => n.toFixed(4);
const pathOf = (pts) => 'M' + pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L');
const paths = (parts, sw, ink) => S.filter((s) => !parts || parts.includes(s.part))
  .map((s) => `<path d="${pathOf(s.pts)}" stroke-width="${f(sw * s.w)}"/>`).join('');
const g = (parts, sw, ink) => `<g fill="none" stroke="${ink}" stroke-linecap="round" stroke-linejoin="round">${paths(parts, sw, ink)}</g>`;
const box = ([x, y, w, h], pad) => [x - pad, y - pad, w + pad * 2, h + pad * 2].map(f).join(' ');

const INK = '#2A1C33', CREAM = '#F3EBDC';
const HEAD = { parts: ['head', 'face'], vb: [-0.16, -0.59, 0.31, 0.31], sw: 0.016, pad: 0.035 };
const KID = { parts: null, vb: [-0.47, -0.74, 0.99, 1.26], sw: 0.024 };
// the whole kid fits a square: center its 0.99 x 1.26 box in a 1.26 square
const kidSquare = (pad) => { const [x, y, w, h] = KID.vb, side = h + pad * 2; return [x - (side - w) / 2, y - pad, side, side].map(f).join(' '); };

const out = 'assets/icons';
fs.writeFileSync(`${out}/favicon.svg`,
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box(HEAD.vb, HEAD.pad)}"><rect x="${f(HEAD.vb[0] - HEAD.pad)}" y="${f(HEAD.vb[1] - HEAD.pad)}" width="${f(HEAD.vb[2] + HEAD.pad * 2)}" height="${f(HEAD.vb[3] + HEAD.pad * 2)}" rx="${f((HEAD.vb[2] + HEAD.pad * 2) * 0.22)}" fill="${CREAM}"/>${g(HEAD.parts, HEAD.sw, INK)}</svg>\n`);
fs.writeFileSync(`${out}/kid.svg`,
  `<svg xmlns="http://www.w3.org/2000/svg"><symbol id="kid" viewBox="${kidSquare(0.02)}">${g(null, KID.sw, 'currentColor')}</symbol></svg>\n`);
// pages for png.sh: the head at 32px (tab), the whole kid full-bleed at 180px (iOS rounds the corners itself)
const page = (svg, size, bg) => `<!doctype html><style>html,body{margin:0;width:${size}px;height:${size}px;overflow:hidden;background:${bg}}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`;
const tmp = 'tools/site-icon/.build';
fs.mkdirSync(tmp, { recursive: true });
fs.writeFileSync(`${tmp}/favicon-32.html`, page(fs.readFileSync(`${out}/favicon.svg`, 'utf8'), 32, 'transparent'));
fs.writeFileSync(`${tmp}/apple-touch-icon.html`, page(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${kidSquare(0.1)}"><rect x="-9" y="-9" width="18" height="18" fill="${CREAM}"/>${g(null, KID.sw * 0.9, INK)}</svg>`, 180, CREAM));
console.log('wrote assets/icons/favicon.svg, assets/icons/kid.svg; run png.sh for the PNGs');
