/* The cartoon cursor: a soft 3D arrowhead and a rubber-hose glove that points over links,
   opens over things that can be thrown, and closes while holding them. Drawn in SVG and lit
   with SVG lighting filters; animated with springs so it stretches with speed, leans into
   turns, squashes on click, and morphs between poses. Styles live in css/cursor.css.

   Extras: on links that go somewhere the glove holds up a paper tag ("Steam ↗", "View");
   over short text links it shrinks and turns see-through so the words stay readable; a
   click on something
   clickable leaves a small ink burst; and after a few still seconds it plays a short idle
   loop at 12 frames a second.

   The arrow's tip and the pointing fingertip sit exactly on the real pointer every frame;
   only the deformation around that point is springy, so aiming never lags.

   It stays off, and the system cursor stays, for touch and pen input, reduced motion,
   forced colours (Windows high contrast), increased contrast, or when the visitor has chosen
   the system cursor (localStorage "cursor" = "system"). Over text fields and embedded frames
   it steps aside for the system cursor. */

(function () {
  const STORAGE_KEY = 'cursor';
  const media = (q) => window.matchMedia(q).matches;

  function wanted() {
    if (!media('(hover: hover) and (pointer: fine)')) return false;
    if (media('(prefers-reduced-motion: reduce)')) return false;
    if (media('(forced-colors: active)') || media('(prefers-contrast: more)')) return false;
    try {
      if (localStorage.getItem(STORAGE_KEY) === 'system') return false;
    } catch (err) { /* storage blocked: keep the default */ }
    return true;
  }
  if (!wanted()) return;

  // ---------- which pose fits the element under the pointer ----------

  const TEXT_FIELD = 'input:not([type="button"],[type="submit"],[type="reset"],[type="checkbox"],' +
    '[type="radio"],[type="range"],[type="color"],[type="file"]),textarea,select,[contenteditable]:not([contenteditable="false"])';
  const GRAB = '.pedestal.is-live,.mt-sign,[data-cursor="grab"]';
  const POINT = 'a[href],button:not(:disabled),[role="button"],summary,label[for],' +
    'input[type="checkbox"],input[type="radio"],input[type="submit"],input[type="button"],' +
    '.mt-card.is-poking,[data-cursor="point"]';

  // What a click on a link does, as a short tag the glove holds up. Plain in-page jumps get
  // no tag (the glove alone says "clickable"). A link can set its own with data-cursor-label,
  // or opt out with data-cursor-label="".
  function labelFor(link) {
    if (!link || link.tagName !== 'A') return '';
    if (link.dataset.cursorLabel !== undefined) return link.dataset.cursorLabel;
    const href = link.getAttribute('href') || '';
    if (!href || href.startsWith('#')) return '';
    if (href.startsWith('mailto:')) return 'Email';
    if (/store\.steampowered\.com/.test(href)) return 'Steam ↗';
    if (/linkedin\.com/.test(href)) return 'LinkedIn ↗';
    if (/github\.com/.test(href)) return 'Code ↗';
    if (/github\.io\//.test(href) && !/github\.io\/Resume/.test(href)) return 'Demo ↗';
    if (/\.pdf$/i.test(href)) return /resume/i.test(href) ? 'Resume ↗' : 'PDF ↗';
    if (/^https?:/.test(href)) return 'Open ↗';
    if (/\.html$/.test(href)) return 'View';
    return '';
  }

  // A short run of text link: the glove shrinks and turns see-through so the words stay readable.
  function isSmallLink(link) {
    if (!link || link.tagName !== 'A' || link.querySelector('img, video, svg, canvas')) return false;
    return link.getBoundingClientRect().height < 30;
  }

  function inspect(target) {
    const info = { mode: 'arrow', label: '', neon: '', small: false };
    if (!(target instanceof Element)) return info;
    if (target.closest('iframe') || target.closest(TEXT_FIELD)) { info.mode = 'system'; return info; }
    if (target.closest(GRAB)) info.mode = 'grab';
    else if (target.closest(POINT)) info.mode = 'point';
    if (info.mode !== 'arrow') {
      const link = target.closest('a[href]');
      info.label = labelFor(link);
      if (info.label) info.neon = getComputedStyle(target.closest('[data-icon], a[href]')).getPropertyValue('--neon').trim();
      info.small = info.mode === 'point' && isSmallLink(link);
    }
    return info;
  }

  // ---------- drawing ----------
  // Each pose is one closed silhouette (plus a cuff for the gloves), drawn three times: a
  // pale rim that keeps it visible on dark backgrounds, an ink outline, and a white body lit
  // by an SVG lighting filter. Ink details (finger creases, the cuff seam) go on top.
  // Units are CSS pixels; the hotspot is (0, 0): the arrow's tip, the pointing fingertip, or
  // the middle of the palm.

  const NS = 'http://www.w3.org/2000/svg';
  const INK = '#22192B';
  const OUTLINE = 1.7;
  const RIM = 1.4;
  const HAND_TILT = -14; // degrees, leaning like a system cursor

  const svgEl = (name, attrs, parent) => {
    const node = document.createElementNS(NS, name);
    for (const k in attrs) node.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(node);
    return node;
  };

  // The arrowhead. `fold` pulls the notch toward the tip, so it narrows into a dart at speed.
  function arrowPath(fold) {
    const nx = 8.4 - fold * 2.2, ny = 15.2 - fold * 2.6;
    return `M0 0L1.8 21.8L${nx.toFixed(2)} ${ny.toFixed(2)}L19.8 14.6Z`;
  }

  const POSES = {
    arrow: { path: arrowPath(0), tilt: 0, details: [] },
    // pointing glove: index finger up, the other three folded, thumb tucked along the palm
    point: {
      tilt: HAND_TILT,
      path: `M0 0C1.9 0 3.3 1.5 3.3 3.4L3.3 13C3.6 11.3 5 10.4 6.6 10.4C8.2 10.4 9.5 11.4 9.8 12.8
        C10.3 11.8 11.5 11.2 12.8 11.3C14.4 11.4 15.6 12.6 15.6 14.2C16.2 13.5 17.2 13.2 18.2 13.4
        C19.8 13.7 20.8 15 20.6 16.6L20.2 23C19.9 27 17.6 30 14 30.6L4.6 30.6C2.4 29.4 0.9 27.6 -0.5 25.6
        L-5.8 20.6C-7 19.4 -7 17.6 -5.8 16.5C-4.7 15.5 -3.3 15.6 -2.4 16.5L-3.3 15.6L-3.3 3.4
        C-3.3 1.5 -1.9 0 0 0Z`,
      cuff: { x: -2.6, y: 29.4, w: 22.6, h: 6.2, r: 3 },
      details: ['M3.3 13L3.3 17.6', 'M9.8 12.8L9.8 16.8', 'M15.6 14.2L15.6 17.4', 'M-2.3 16.7Q0.3 20.6 3.2 21.4', 'M-0.6 29.6L17.8 29.6'],
    },
    // open glove, over something that can be picked up and thrown
    grab: {
      tilt: HAND_TILT,
      path: `M-8.2 -11.2C-8.2 -12.7 -7.2 -13.7 -5.9 -13.7C-4.6 -13.7 -3.6 -12.7 -3.6 -11.2
        C-3.6 -14.9 -2.6 -16.1 -1.3 -16.1C0 -16.1 1 -15 1 -13.6L1 -11.4C1 -13.6 2 -14.8 3.3 -14.8
        C4.6 -14.8 5.6 -13.8 5.6 -12.4L5.6 -9.6C5.6 -10.8 6.5 -11.6 7.6 -11.6C8.7 -11.6 9.6 -10.8 9.6 -9.6
        L9.6 2C9.6 6 7.6 8.6 4.6 9.4L-3.6 9.4C-5.6 8.8 -7 7.6 -8 6L-13 0.6C-14 -0.6 -13.8 -2.2 -12.6 -3
        C-11.6 -3.7 -10.2 -3.5 -9.4 -2.6L-8.2 -1.2Z`,
      cuff: { x: -9.4, y: 8.4, w: 20.8, h: 6, r: 2.8 },
      details: ['M-3.6 -11.2L-3.6 -7.4', 'M1 -11.4L1 -7.6', 'M5.6 -9.6L5.6 -6.6', 'M-7.4 8.6L9.4 8.6'],
    },
    // closed fist, while holding
    grabbing: {
      tilt: HAND_TILT,
      path: `M-8.6 -4C-8.6 -6 -7.6 -7.2 -6.4 -7.2C-5.2 -7.2 -4.3 -6.4 -4.2 -5.4C-4 -7.2 -3 -8.2 -1.9 -8.2
        C-0.7 -8.2 0.2 -7.3 0.3 -6C0.5 -7.4 1.5 -8 2.6 -8C3.8 -8 4.7 -7.2 4.8 -5.8C5 -6.8 5.9 -7.4 6.9 -7.2
        C8.2 -7 9 -5.8 9 -4.4L9 2.4C9 6.2 6.8 8.8 3.6 9.4L-3.8 9.4C-6.4 8.6 -8.2 6.8 -9 4.4
        C-10.6 3.8 -11.4 2.4 -11 1C-10.6 -0.4 -9.4 -1 -8.6 -0.8Z`,
      cuff: { x: -9.2, y: 8.4, w: 20.4, h: 6, r: 2.8 },
      details: ['M-4.2 -5.4v2.2', 'M0.3 -6v2.2', 'M4.8 -5.8v2.2', 'M-8.6 -0.7C-5.6 0.6 -2.6 0.9 0.6 0.1', 'M-7.2 8.6L9.2 8.6'],
    },
  };

  // one copy of a pose's shapes, `grow` px larger than the body (0 for the body itself)
  function drawLayer(pose, grow, paint, parent) {
    const c = pose.cuff;
    if (c) svgEl('rect', { x: c.x - grow, y: c.y - grow, width: c.w + grow * 2, height: c.h + grow * 2, rx: c.r + grow, fill: paint }, parent);
    return svgEl('path', { d: pose.path, fill: paint, stroke: grow ? paint : 'none', 'stroke-width': grow * 2, 'stroke-linejoin': 'round' }, parent);
  }

  const root = document.createElement('div');
  root.className = 'toon-cursor';
  root.setAttribute('aria-hidden', 'true');
  const BOX = 96; // px, hotspot in the middle
  const svg = svgEl('svg', { viewBox: `${-BOX / 2} ${-BOX / 2} ${BOX} ${BOX}`, width: BOX, height: BOX }, root);

  // Lighting: a soft diffuse light from the top-left shades the rounded edges, and a point
  // light adds a glossy highlight that drifts with motion (see frame()).
  svg.innerHTML = `
    <defs>
      <filter id="toon-shade" x="-40%" y="-40%" width="180%" height="180%" color-interpolation-filters="sRGB">
        <feGaussianBlur in="SourceAlpha" stdDeviation="1.5" result="height"/>
        <feDiffuseLighting in="height" surfaceScale="2.6" diffuseConstant="1.05" lighting-color="#fff" result="diffuse">
          <feDistantLight azimuth="225" elevation="52"/>
        </feDiffuseLighting>
        <feComponentTransfer in="diffuse" result="tone">
          <feFuncR type="linear" slope="0.45" intercept="0.62"/>
          <feFuncG type="linear" slope="0.45" intercept="0.58"/>
          <feFuncB type="linear" slope="0.45" intercept="0.5"/>
        </feComponentTransfer>
        <feSpecularLighting in="height" surfaceScale="2.6" specularConstant="1.1" specularExponent="22" lighting-color="#fff" result="spec">
          <fePointLight class="toon-light" x="-16" y="-26" z="30"/>
        </feSpecularLighting>
        <feComposite in="spec" in2="SourceAlpha" operator="in" result="gloss"/>
        <feComposite in="SourceGraphic" in2="tone" operator="arithmetic" k1="1" result="lit"/>
        <feComposite in="gloss" in2="lit" operator="arithmetic" k2="0.7" k3="1" result="shiny"/>
        <feComposite in="shiny" in2="SourceAlpha" operator="in"/>
      </filter>
      <filter id="toon-drop" x="-50%" y="-50%" width="200%" height="200%">
        <feDropShadow class="toon-shadow" dx="1.2" dy="3" stdDeviation="2" flood-color="${INK}" flood-opacity="0.3"/>
      </filter>
    </defs>`;
  const light = svg.querySelector('.toon-light');
  const shadow = svg.querySelector('.toon-shadow');
  const world = svgEl('g', { filter: 'url(#toon-drop)' }, svg);   // the shadow and the idle loop
  const figure = svgEl('g', {}, world);                             // stretch, lean and squash

  const poses = {};
  for (const [name, pose] of Object.entries(POSES)) {
    const g = svgEl('g', { opacity: 0 }, figure);
    const shape = svgEl('g', { transform: `rotate(${pose.tilt})` }, g);
    const outlines = [
      drawLayer(pose, OUTLINE + RIM, 'rgba(255, 249, 238, 0.6)', shape),
      drawLayer(pose, OUTLINE, INK, shape),
    ];
    const body = drawLayer(pose, 0, '#FFFFFF', svgEl('g', { filter: 'url(#toon-shade)' }, shape));
    const top = svgEl('g', { fill: 'none', stroke: INK, 'stroke-width': 1, 'stroke-linecap': 'round', opacity: 0.85 }, shape);
    for (const d of pose.details) svgEl('path', { d }, top);
    poses[name] = { g, paths: name === 'arrow' ? [...outlines, body] : [], show: { x: 0, v: 0, to: 0, k: 700, c: 40 } };
  }
  poses.arrow.show.x = poses.arrow.show.to = 1;
  poses.arrow.g.setAttribute('opacity', 1);

  // the paper tag, plain HTML so its text is crisp
  const tag = document.createElement('span');
  tag.className = 'toon-tag';
  root.appendChild(tag);

  // ---------- springs ----------

  const spring = (k, c, x = 0) => ({ x, v: 0, to: x, k, c });
  function step(s, dt) {
    s.v += ((s.to - s.x) * s.k - s.v * s.c) * dt;
    s.x += s.v * dt;
    return Math.abs(s.to - s.x) > 1e-3 || Math.abs(s.v) > 1e-3;
  }
  const S = {
    vx: spring(120, 20),      // smoothed velocity (px/ms) that drives stretch and lean
    vy: spring(120, 20),
    tilt: spring(150, 16),    // degrees
    press: spring(600, 24),   // 0..1, squash while the button is held
    size: spring(400, 30, 1), // shrinks over small text links
  };

  // ---------- state ----------

  let x = -200, y = -200;
  let rawVx = 0, rawVy = 0, lastMove = 0;
  let mode = 'arrow', pose = 'arrow', label = '', pressed = false, visible = false;
  let raf = 0, prev = 0;

  function setVisible(on) {
    if (on === visible) return;
    visible = on;
    root.classList.toggle('is-on', on);
    if (!on) stopIdle();
  }

  function setPose(next) {
    if (next === pose) return;
    poses[pose].show.to = 0;
    poses[next].show.to = 1;
    pose = next;
    placeTag();
    wake();
  }

  // The tag hangs off the glove's lower right, or its lower left near the right edge.
  function placeTag() {
    const flip = x > window.innerWidth - 150;
    const [tx, ty] = pose === 'point' ? [24, 30] : [16, 12];
    root.style.setProperty('--tag-x', `${BOX / 2 + (flip ? -tx : tx)}px`);
    root.style.setProperty('--tag-y', `${BOX / 2 + ty}px`);
    tag.classList.toggle('is-flipped', flip);
  }

  function setLabel(next) {
    if (next === label) return;
    label = next;
    tag.classList.remove('is-on');
    if (!next) return;
    tag.textContent = next;
    placeTag();
    void tag.offsetWidth; // restart the pop when one tag replaces another
    tag.classList.add('is-on');
  }

  function apply(info) {
    mode = info.mode;
    if (mode === 'system') { setVisible(false); setLabel(''); return; }
    setVisible(true);
    setPose(mode === 'grab' && pressed ? 'grabbing' : mode);
    if (info.neon) tag.style.setProperty('--tag-neon', info.neon);
    else tag.style.removeProperty('--tag-neon');
    setLabel(info.label);
    S.size.to = info.small ? 0.8 : 1;
  }

  // ---------- frame ----------

  function frame(now) {
    raf = 0;
    const dt = Math.min(0.033, (now - (prev || now)) / 1000) || 0.016;
    prev = now;

    // the raw velocity dies out once the pointer stops sending moves
    if (now - lastMove > 50) { rawVx = 0; rawVy = 0; }
    S.vx.to = rawVx; S.vy.to = rawVy;
    S.tilt.to = Math.max(-7, Math.min(7, -rawVx * 4));
    S.press.to = pressed ? 1 : 0;

    let busy = false;
    for (const s of Object.values(S)) busy = step(s, dt) || busy;
    for (const p of Object.values(poses)) busy = step(p.show, dt) || busy;

    // Stretch along the smoothed direction of travel and thin across it, as one matrix,
    // I + a·uuᵀ − b·nnᵀ. Built from the velocity vector itself, so it can't snap around.
    const vx = S.vx.x, vy = S.vy.x, speed = Math.hypot(vx, vy);
    const st = Math.min(0.14, speed * 0.04);
    const ux = speed > 1e-4 ? vx / speed : 1, uy = speed > 1e-4 ? vy / speed : 0;
    const a = st, b = st * 0.4;
    const m11 = 1 + a * ux * ux - b * uy * uy, m12 = (a + b) * ux * uy, m22 = 1 + a * uy * uy - b * ux * ux;
    const pr = S.press.x, size = S.size.x;
    figure.setAttribute('transform',
      `scale(${size.toFixed(4)}) matrix(${m11.toFixed(4)} ${m12.toFixed(4)} ${m12.toFixed(4)} ${m22.toFixed(4)} 0 0) ` +
      `rotate(${S.tilt.x.toFixed(2)}) scale(${(1 + pr * 0.06).toFixed(4)} ${(1 - pr * 0.1).toFixed(4)})`);
    figure.setAttribute('opacity', (1 - (1 - size) * 1.25).toFixed(3)); // 0.75 at the small size

    // poses morph: the outgoing one shrinks and fades while the incoming one grows in
    for (const [name, p] of Object.entries(poses)) {
      const k = Math.max(0, p.show.x);
      if (k < 0.01 && name !== pose) { p.g.setAttribute('opacity', 0); continue; }
      p.g.setAttribute('opacity', Math.min(1, k * 1.4).toFixed(3));
      p.g.setAttribute('transform', `scale(${(0.6 + 0.4 * k).toFixed(4)})`);
      if (p.paths.length) {
        const d = arrowPath(st * 5);
        for (const n of p.paths) n.setAttribute('d', d);
      }
    }

    // the gloss slides and the shadow lengthens with speed, as if lifted off the page
    light.setAttribute('x', (-16 - vx * 10).toFixed(2));
    light.setAttribute('y', (-26 - vy * 10).toFixed(2));
    shadow.setAttribute('dx', (1.2 - vx * 3).toFixed(2));
    shadow.setAttribute('dy', (3 + speed * 2.5 - vy * 3).toFixed(2));

    root.style.transform = `translate3d(${(x - BOX / 2).toFixed(1)}px, ${(y - BOX / 2).toFixed(1)}px, 0)`;
    if (busy || speed > 0.005) raf = requestAnimationFrame(frame);
    else prev = 0;
  }
  function wake() { if (!raf) raf = requestAnimationFrame(frame); }

  // ---------- idle ----------
  // After a few still seconds the cursor plays a short loop at 12 frames a second ("on
  // twos", like hand-drawn cartoons): the arrow hops, the pointing glove taps twice, the open
  // glove waves. It stops the moment the pointer moves, and gives up after a while.

  const IDLE_AFTER = 3500, IDLE_FPS = 12, IDLE_LOOP = 36, IDLE_LOOPS = 6;
  const IDLE = {
    arrow: (f) => `translate(0 ${[0, -0.6, -1.6, -2.4, -2.6, -2.2, -1.2, 0, 0.5, 0][f] || 0})`,
    point: (f) => `scale(1 ${[1, 0.97, 0.93, 0.97, 1, 1, 0.97, 0.93, 0.97, 1][f] || 1})`,
    grab: (f) => `rotate(${[0, -4, -7, -4, 0, 4, 7, 4, 0][f] || 0})`,
  };
  let idleWait = 0, idleTick = 0, idleFrame = 0;

  function stopIdle() {
    clearTimeout(idleWait);
    clearInterval(idleTick);
    idleTick = 0;
    world.removeAttribute('transform');
  }
  function scheduleIdle() {
    stopIdle();
    idleWait = setTimeout(() => {
      if (!visible || pressed) return;
      idleFrame = 0;
      idleTick = setInterval(() => {
        const loop = IDLE[pose];
        if (!loop || idleFrame >= IDLE_LOOP * IDLE_LOOPS) { stopIdle(); return; }
        world.setAttribute('transform', loop(idleFrame % IDLE_LOOP));
        idleFrame++;
      }, 1000 / IDLE_FPS);
    }, IDLE_AFTER);
  }

  // ---------- click burst ----------
  // A comic ink "pow" where a link or a grabbable thing is clicked: short rays and a star,
  // gone in a quarter of a second. It sits on the page, not on the cursor.

  const BURST_SVG = (() => {
    const rays = Array.from({ length: 7 }, (_, i) => {
      const t = (i / 7) * Math.PI * 2 + 0.3;
      const r1 = 9, r2 = i % 2 ? 15 : 18;
      return `<path d="M${(Math.cos(t) * r1).toFixed(1)} ${(Math.sin(t) * r1).toFixed(1)}L${(Math.cos(t) * r2).toFixed(1)} ${(Math.sin(t) * r2).toFixed(1)}"/>`;
    }).join('');
    return `<svg viewBox="-20 -20 40 40" width="40" height="40"><g fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round">${rays}</g>` +
      `<path class="toon-burst-star" d="M0 -4.5L1.2 -1.2L4.5 0L1.2 1.2L0 4.5L-1.2 1.2L-4.5 0L-1.2 -1.2Z" fill="#F2C14E" stroke="${INK}" stroke-width="1"/></svg>`;
  })();

  function burst(bx, by) {
    const b = document.createElement('div');
    b.className = 'toon-burst';
    b.setAttribute('aria-hidden', 'true');
    b.style.transform = `translate(${bx - 20}px, ${by - 20}px)`;
    b.innerHTML = BURST_SVG;
    host().appendChild(b);
    setTimeout(() => b.remove(), 400);
  }

  // ---------- input ----------

  let active = false; // the system cursor is hidden only while this one is drawn
  function activate() {
    if (active) return;
    active = true;
    document.documentElement.classList.add('has-toon-cursor');
  }
  function deactivate() {
    if (!active) return;
    active = false;
    document.documentElement.classList.remove('has-toon-cursor');
    setVisible(false);
    setLabel('');
  }

  function onMove(e) {
    if (e.pointerType && e.pointerType !== 'mouse') { deactivate(); return; }
    activate();
    const now = performance.now();
    const gap = now - lastMove;
    if (lastMove && gap > 0 && gap < 100) {
      rawVx = (e.clientX - x) / gap;
      rawVy = (e.clientY - y) / gap;
    }
    x = e.clientX;
    y = e.clientY;
    lastMove = now;
    apply(inspect(e.target));
    scheduleIdle();
    wake();
  }

  function onDown(e) {
    if (e.button !== 0 || e.pointerType !== 'mouse') return;
    pressed = true;
    stopIdle();
    if (mode === 'grab') setPose('grabbing');
    if (mode === 'point' || mode === 'grab') burst(e.clientX, e.clientY);
    wake();
  }

  function onUp() {
    if (!pressed) return;
    pressed = false;
    S.press.v -= 7; // the release kicks past rest
    if (pose === 'grabbing') setPose(mode === 'grab' ? 'grab' : mode === 'system' ? 'arrow' : mode);
    scheduleIdle();
    wake();
  }

  // scrolling moves the page under a still pointer, so check what it's over now
  let scrollQueued = false;
  function onScroll() {
    if (!visible || scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(() => {
      scrollQueued = false;
      const target = document.elementFromPoint(x, y);
      if (target) apply(inspect(target));
      wake();
    });
  }

  // A modal dialog (the case studies' image lightbox) is drawn in the browser's top layer, above
  // everything in the page, so the cursor would vanish behind it. While one is open, the cursor
  // lives inside it; when it closes, the cursor goes back to the page.
  function host() {
    const open = document.querySelectorAll('dialog[open]');
    for (let i = open.length - 1; i >= 0; i--) {
      let modal = true;
      try { modal = open[i].matches(':modal'); } catch (e) { /* older browsers: treat it as modal */ }
      if (modal) return open[i];
    }
    return document.body;
  }
  function rehome() {
    const h = host();
    if (root.parentNode !== h) h.appendChild(root);
  }
  document.body.appendChild(root);
  new MutationObserver(rehome).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
  const listening = new AbortController();
  const opts = { passive: true, signal: listening.signal };
  window.addEventListener('scroll', onScroll, opts);
  document.addEventListener('pointermove', onMove, opts);
  document.addEventListener('pointerdown', onDown, opts);
  document.addEventListener('pointerup', onUp, opts);
  document.addEventListener('pointercancel', onUp, opts); // drags can end outside the window
  window.addEventListener('blur', () => { onUp(); setVisible(false); }, opts);
  document.documentElement.addEventListener('pointerleave', () => setVisible(false), opts);

  // if a setting changes mid-visit (say, reduced motion turned on), step aside for good
  for (const q of ['(prefers-reduced-motion: reduce)', '(forced-colors: active)', '(prefers-contrast: more)']) {
    window.matchMedia(q).addEventListener('change', (e) => {
      if (!e.matches) return;
      listening.abort();
      cancelAnimationFrame(raf);
      stopIdle();
      deactivate();
      root.remove();
    }, { signal: listening.signal });
  }
})();
