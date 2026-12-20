/* The MageTender case-study page's extras, in the spirit of the homepage card but only to
   look at, not to play with:

   1. The key art stands as a thick tilted slab with the game's 3D ingredients (mug, salt,
      horn, eyes) drifting around it. The slab leans a little as the page scrolls past,
      and everything floats gently while it's on screen. The ingredients are voxel models
      built from the game's sprites by js/voxel.js; without WebGL they're simply absent.
   2. A small pixel mood graph in the playtest section acts out the fix: the old "X"
      marker pops in, wobbles under a question mark, and turns into the customer's head.
      The animation itself is CSS (css/case-study.css); this file only draws the pixels.

   The hanging sign in the hero is pure CSS. With reduced motion everything is still. */
(function () {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- the pixel mood graph ----------

  const NS = 'http://www.w3.org/2000/svg';
  const svgEl = (name, attrs, parent) => {
    const node = document.createElementNS(NS, name);
    for (const k in attrs) node.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(node);
    return node;
  };

  // Draws a pixel map (one string per row, one character per pixel) as rects.
  function pixels(map, palette, x0, y0, parent) {
    const g = svgEl('g', {}, parent);
    map.forEach((row, y) => [...row].forEach((ch, x) => {
      if (palette[ch]) svgEl('rect', { x: x0 + x, y: y0 + y, width: 1.02, height: 1.02, fill: palette[ch] }, g);
    }));
    return g;
  }

  const X_MAP = ['rr...rr', 'rRr.rRr', '.rRrRr.', '..rRr..', '.rRrRr.', 'rRr.rRr', 'rr...rr'];
  const HEAD_MAP = ['..xxxxx..', '.xgggggx.', 'xgwwwgggx', 'xgwkwgggx', 'xgwwwgggx', 'xgggggggx', '.xgggggx.', '..xgggx..', '...xxx...'];
  const Q_MAP = ['.qqq.', 'q...q', '...q.', '..q..', '.....', '..q..'];
  const PALETTE = { r: '#7A1D16', R: '#E0483A', x: '#2E5320', g: '#7CC45A', w: '#FFFFFF', k: '#141414', q: '#3A2614' };

  function drawGraph(figure) {
    const svg = svgEl('svg', { viewBox: '0 0 64 64', role: 'img', 'aria-label': 'A mood graph whose X marker turns into the customer’s head' });
    svgEl('rect', { x: 2, y: 2, width: 60, height: 60, rx: 3, fill: '#E7D1A2', stroke: '#6B4C2A', 'stroke-width': 1.5 }, svg);
    svgEl('path', { d: 'M32 9V55M9 32H55', stroke: '#6B4C2A', 'stroke-width': 0.8 }, svg);
    // the four moods on the axes
    for (const [cx, cy, fill] of [[32, 8, '#5F7FE0'], [56, 32, '#E8A04A'], [32, 56, '#C0392B'], [8, 32, '#4E9A4E']]) {
      svgEl('circle', { cx, cy, r: 4.2, fill, stroke: '#3A2614', 'stroke-width': 0.8 }, svg);
    }
    // the drink's target
    for (const [r, fill] of [[4.6, '#C0392B'], [3.2, '#FFFFFF'], [1.8, '#C0392B']]) svgEl('circle', { cx: 22, cy: 21, r, fill }, svg);
    // the marker: the old X, the question it raised, and the customer's head that replaced it
    const at = svgEl('g', { transform: 'translate(36 34)' }, svg);
    const x = pixels(X_MAP, PALETTE, 0, 0, at);
    x.setAttribute('class', 'mt-graph-x');
    const q = pixels(Q_MAP, PALETTE, 6, -8, at);
    q.setAttribute('class', 'mt-graph-q');
    const head = pixels(HEAD_MAP, PALETTE, -1, -1, at);
    head.setAttribute('class', 'mt-graph-head');
    figure.prepend(svg);
    figure.classList.add('is-built');
  }

  document.querySelectorAll('[data-mt-graph]').forEach(drawGraph);

  // ---------- the key-art slab and its ingredients ----------

  const showcase = document.querySelector('[data-mt-showcase]');
  if (!showcase) return;
  const slab = showcase.querySelector('.mt-slab');
  const canvas = showcase.querySelector('canvas');

  let onScreen = false, raf = 0, t = 0, last = 0, drawItems = null;

  // -1 when the showcase is just below the fold, 0 centred, 1 when it's leaving at the top
  function scrollProgress() {
    const r = showcase.getBoundingClientRect();
    const vh = window.innerHeight;
    return Math.max(-1, Math.min(1, ((vh / 2) - (r.top + r.height / 2)) / (vh / 2 + r.height / 2)));
  }

  function frame(now) {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    if (!reduceMotion) t += dt;
    const p = scrollProgress();
    const lift = Math.sin(t * 0.9) * 7;
    slab.style.transform =
      `translateY(${lift.toFixed(2)}px) rotateX(${(6 + Math.sin(t * 0.55) * 2).toFixed(2)}deg) ` +
      `rotateY(${(-16 + p * 12 + Math.sin(t * 0.4 + 1.3) * 3).toFixed(2)}deg) rotateZ(${(-2.5 + Math.sin(t * 0.5) * 0.8).toFixed(2)}deg)`;
    if (drawItems) drawItems(t);
    if (onScreen && !reduceMotion) raf = requestAnimationFrame(frame);
  }
  const wake = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };

  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    if (onScreen) wake();
  }, { rootMargin: '80px 0px' }).observe(showcase);
  if (reduceMotion) window.addEventListener('scroll', wake, { passive: true });

  // The ingredients. Placed around the slab: au/av are 0..1 across and down the slab's box
  // (beyond 0..1 is outside it), sa is the model's height as a share of the slab's.
  async function initItems() {
    const V = window.Voxel;
    const gl = canvas && V && canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true });
    if (!gl) return;
    let prog;
    try { prog = V.program(gl, V.VS_MESH, V.FS_MESH); } catch (err) { return; }
    const specs = [
      { src: 'assets/magetender/mug.png', puff: 0.32, au: -0.32, av: 0.18, sa: 0.3, ph: 0.2, spin: 0.35 },
      { src: 'assets/magetender/salt.png', puff: 0.5, au: 1.3, av: 0.1, sa: 0.26, ph: 1.9, spin: -0.3 },
      { src: 'assets/magetender/horn.png', puff: 0.85, au: 1.34, av: 0.74, sa: 0.24, ph: 3.1, spin: 0.25 },
      { src: 'assets/magetender/eyes.png', puff: 0.9, au: -0.36, av: 0.82, sa: 0.2, ph: 4.4, spin: -0.4 },
    ];
    let sprites;
    try { sprites = await Promise.all(specs.map((s) => V.loadPixels(s.src))); } catch (err) { return; } // file:// can't read pixels
    const items = specs.map((s, i) => {
      const v = V.voxelize(sprites[i], s.puff);
      return { ...s, h: v.h, solid: V.upload(gl, prog, v.solid), glass: V.upload(gl, prog, v.glass) };
    });
    const uPV = gl.getUniformLocation(prog, 'uPV');
    const uModel = gl.getUniformLocation(prog, 'uModel');
    const uAlpha = gl.getUniformLocation(prog, 'uAlpha');

    const FOV = (28 * Math.PI) / 180, CAMZ = 12;
    let PV = null, cw = 1, ch = 1, box = null;
    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas.getBoundingClientRect();
      const a = slab.parentElement.getBoundingClientRect();
      cw = r.width; ch = r.height;
      canvas.width = Math.max(1, Math.round(cw * dpr));
      canvas.height = Math.max(1, Math.round(ch * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      box = { x: a.left - r.left, y: a.top - r.top, w: a.width, h: a.height };
      PV = V.M.mul(V.M.persp(FOV, cw / ch, 0.1, 40), [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -CAMZ, 1]);
    }
    resize();
    new ResizeObserver(() => { resize(); wake(); }).observe(showcase);

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    drawItems = (time) => {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(prog);
      gl.uniformMatrix4fv(uPV, false, PV);
      const halfH = Math.tan(FOV / 2) * CAMZ; // world units from the centre to the top edge
      const perPx = (halfH * 2) / ch;
      for (const it of items) {
        const px = box.x + it.au * box.w, py = box.y + it.av * box.h + Math.sin(time * 0.8 + it.ph) * 9;
        const wx = (px - cw / 2) * perPx, wy = (ch / 2 - py) * perPx;
        const s = ((it.sa * box.h) / it.h) * perPx;
        const m = V.M.model(wx, wy, 0, 0.25 + Math.sin(time * 0.6 + it.ph) * 0.18,
          Math.sin(time * it.spin + it.ph) * 0.7, Math.sin(time * 0.5 + it.ph) * 0.12, s);
        gl.uniformMatrix4fv(uModel, false, m);
        for (const part of [it.solid, it.glass]) {
          if (!part) continue;
          gl.uniform1f(uAlpha, 1);
          gl.bindVertexArray(part.vao);
          gl.drawArrays(gl.TRIANGLES, 0, part.count);
        }
      }
      gl.bindVertexArray(null);
    };
    showcase.classList.add('has-items');
    wake();
  }
  initItems();
  wake();
})();
