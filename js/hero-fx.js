/* Hero and bio effects (landing page).

   Hero: the headline's letters soften and wobble near the cursor (Fraunces' SOFT and WONK
   axes), and the same wave sweeps through them once on its own when the page opens; and a
   highlighter swipes behind the key phrase.

   Bio: the index card's key phrases get a pencil circle and underline as the card scrolls into
   view, and the pixel kid from the laptop screen runs along the top of the card and jumps down
   onto the shelf.

   Everything here is decoration: the text reads the same without it. With reduced motion the
   marks appear already drawn and the kid just stands on the shelf. */
(function () {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const NS = 'http://www.w3.org/2000/svg';

  // ---------- pencil strokes ----------

  // The filter that roughens a stroke's edge like graphite on paper, defined once for the page.
  const defs = document.createElementNS(NS, 'svg');
  defs.setAttribute('aria-hidden', 'true');
  defs.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  defs.innerHTML = '<filter id="pencil-rough" x="-5%" y="-30%" width="110%" height="160%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="1.8"/></filter>';
  document.body.append(defs);

  // An svg sized in CSS pixels, so stroke lengths (for the draw-on) are pixels too.
  function inkSvg(cls, w, h, paths) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', cls);
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('viewBox', `0 0 ${w.toFixed(1)} ${h.toFixed(1)}`);
    for (const d of paths) {
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('class', 'pencil-stroke');
      p.setAttribute('d', d);
      svg.append(p);
    }
    return svg;
  }

  // Draws each stroke in an element, one after another, starting after `delay` ms.
  function draw(el, delay = 0, dur = 650) {
    if (reduceMotion) return;
    let t = delay;
    el.querySelectorAll('.pencil-stroke').forEach((p) => {
      const len = Math.ceil(p.getTotalLength()) + 2;
      p.style.setProperty('--len', len);
      p.style.setProperty('--delay', `${t}ms`);
      p.style.setProperty('--dur', `${dur}ms`);
      t += dur * 0.7;
    });
    el.classList.add('is-drawing');
  }

  // A small seeded wobble, so the hand-drawn marks are the same on every visit.
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) - 0.5;

  // ---------- the headline ----------

  const hero = document.querySelector('[data-hero]');
  const title = document.querySelector('[data-wobble]');
  const letters = [];

  if (title) {
    title.setAttribute('aria-label', title.textContent.replace(/\s+/g, ' ').trim());
    // Split every text node into words of letters; the words never break apart.
    const split = (node) => {
      for (const child of [...node.childNodes]) {
        if (child.nodeType === 1) { split(child); continue; }
        if (child.nodeType !== 3) continue;
        const frag = document.createDocumentFragment();
        for (const part of child.textContent.split(/(\s+)/)) {
          if (!part) continue;
          if (/^\s+$/.test(part)) { frag.append(part); continue; }
          const word = document.createElement('span');
          word.className = 'word';
          word.setAttribute('aria-hidden', 'true');
          for (const c of part) {
            const ch = document.createElement('span');
            ch.className = 'ch';
            ch.textContent = c;
            word.append(ch);
            letters.push(ch);
          }
          frag.append(word);
        }
        child.replaceWith(frag);
      }
    };
    split(title);

    // The letters near the cursor soften (SOFT), turn wonky (WONK), lift and tilt a little.
    // e is the effect's strength for one letter, 0 to 1.
    const shape = (ch, i, e) => {
      ch.style.setProperty('--soft', (e * 100).toFixed(0));
      ch.style.setProperty('--wonk', e > 0.35 ? 1 : 0);
      ch.style.setProperty('--lift', `${(-e * 0.09).toFixed(3)}em`);
      ch.style.setProperty('--tilt', `${(Math.sin(i * 2.3) * e * 7).toFixed(2)}deg`);
    };
    const flatten = () => {
      title.classList.remove('is-wobbling');
      for (const ch of letters) for (const v of ['--soft', '--wonk', '--lift', '--tilt']) ch.style.removeProperty(v);
    };
    const centersOf = () => letters.map((ch) => { const r = ch.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    const smooth = (k) => k * k * (3 - 2 * k);

    // Once, on open, the same effect sweeps through the headline from left to right on its
    // own, like light passing over it. A real cursor in the hero takes over straight away.
    let sweeping = 0;
    if (!reduceMotion) {
      const SWEEP_MS = 1100, REACH = 150;
      setTimeout(() => {
        const centers = centersOf();
        const box = title.getBoundingClientRect();
        const from = box.left - REACH, to = box.right + REACH;
        const t0 = performance.now();
        title.classList.add('is-wobbling');
        const tick = (now) => {
          const t = Math.min(1, (now - t0) / SWEEP_MS);
          const x = from + (to - from) * (0.5 - Math.cos(t * Math.PI) / 2); // eases in and out
          letters.forEach((ch, i) => shape(ch, i, smooth(clamp(1 - Math.abs(x - centers[i][0]) / REACH, 0, 1))));
          if (t < 1) sweeping = requestAnimationFrame(tick);
          else { sweeping = 0; flatten(); }
        };
        sweeping = requestAnimationFrame(tick);
      }, 1300); // after the headline has risen in and the underline is drawn
    }

    if (finePointer && !reduceMotion && hero) {
      let centers = null, pointer = null, raf = 0;
      const frame = () => {
        raf = 0;
        if (!pointer) return;
        if (!centers) centers = centersOf();
        letters.forEach((ch, i) => {
          const [x, y] = centers[i];
          shape(ch, i, smooth(clamp(1 - Math.hypot(pointer.x - x, (pointer.y - y) * 1.4) / 170, 0, 1)));
        });
      };
      hero.addEventListener('pointermove', (e) => {
        if (sweeping) { cancelAnimationFrame(sweeping); sweeping = 0; }
        pointer = { x: e.clientX, y: e.clientY };
        title.classList.add('is-wobbling');
        if (!raf) raf = requestAnimationFrame(frame);
      });
      hero.addEventListener('pointerleave', () => {
        pointer = null;
        flatten();
      });
      const reset = () => { centers = null; };
      window.addEventListener('scroll', reset, { passive: true });
      window.addEventListener('resize', reset);
    }
  }

  // ---------- the highlighter ----------

  const hl = document.querySelector('.hero-hl');
  if (hl) setTimeout(() => hl.classList.add('is-on'), reduceMotion ? 0 : 1250);

  // ---------- the hero buttons lean toward the cursor ----------
  // Within a short reach, each button drifts up to 6px toward the pointer; style.css springs it
  // back when the pointer leaves, and squashes it on press.

  const buttons = [...document.querySelectorAll('.hero-btn')];
  if (finePointer && !reduceMotion && hero && buttons.length) {
    const REACH = 40, MAX = 6;
    let pointer = null, raf = 0;
    const frame = () => {
      raf = 0;
      for (const btn of buttons) {
        const r = btn.getBoundingClientRect();
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const near = pointer &&
          Math.abs(pointer.x - cx) < r.width / 2 + REACH &&
          Math.abs(pointer.y - cy) < r.height / 2 + REACH;
        btn.classList.toggle('is-near', !!near);
        if (near) {
          btn.style.setProperty('--mx', `${clamp((pointer.x - cx) * 0.18, -MAX, MAX).toFixed(1)}px`);
          btn.style.setProperty('--my', `${clamp((pointer.y - cy) * 0.3, -MAX, MAX).toFixed(1)}px`);
        } else {
          btn.style.removeProperty('--mx');
          btn.style.removeProperty('--my');
        }
      }
    };
    hero.addEventListener('pointermove', (e) => {
      pointer = { x: e.clientX, y: e.clientY };
      if (!raf) raf = requestAnimationFrame(frame);
    });
    hero.addEventListener('pointerleave', () => { pointer = null; if (!raf) raf = requestAnimationFrame(frame); });
  }

  // ---------- the bio card: marked-up phrases ----------

  const card = document.querySelector('[data-bio-card]');
  // Measures with the card's tilt taken off, so the marks line up in the card's own space.
  function untilted(fn) {
    const prev = card.style.rotate;
    card.style.rotate = '0deg';
    try { return fn(card.getBoundingClientRect()); } finally { card.style.rotate = prev; }
  }

  function markUp(animate) {
    card.querySelectorAll('.mark-ink').forEach((m) => m.remove());
    seed = 7;
    const made = [];
    untilted((cr) => {
      for (const span of card.querySelectorAll('.mark-circle, .mark-under')) {
        const circle = span.classList.contains('mark-circle');
        for (const r of span.getClientRects()) {
          if (r.width < 4) continue;
          const pad = circle ? 7 : 2;
          const w = r.width + pad * 2, h = circle ? r.height + 10 : 12;
          const x = r.left - cr.left - pad, y = circle ? r.top - cr.top - 5 : r.bottom - cr.top - 5;
          let d;
          if (circle) {
            // one loop around the words that starts high on the left and overshoots where it began
            const j = () => rnd() * 3;
            d = `M${w * 0.06 + j()} ${h * 0.18 + j()} C ${w * 0.4} ${-2 + j()}, ${w + 3} ${h * 0.05 + j()}, ${w - 1 + j()} ${h * 0.55} ` +
                `C ${w + 1} ${h + 2 + j()}, ${w * 0.3} ${h + 3 + j()}, ${2 + j()} ${h * 0.7} ` +
                `C ${-3 + j()} ${h * 0.3}, ${w * 0.25} ${1 + j()}, ${w * 0.32 + j()} ${2 + j()}`;
          } else {
            const j = () => rnd() * 2;
            d = `M2 ${h * 0.45 + j()} C ${w * 0.3} ${h * 0.75 + j()}, ${w * 0.6} ${h * 0.2 + j()}, ${w - 2} ${h * 0.55 + j()}`;
          }
          const svg = inkSvg('mark-ink', w, h, [d]);
          svg.style.cssText = `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px`;
          card.append(svg);
          made.push(svg);
        }
      }
    });
    if (animate) made.forEach((svg, i) => draw(svg, 250 + i * 420, 560));
  }

  // ---------- the bio card: the pixel kid ----------
  // The kid from the laptop screen (Elaborate Backgrounds, js/scenes/desk.js): 10 x 12 pixels,
  // with his cardboard sword. The second frame moves his legs for the run.

  const PAL = { H: '#4A3428', S: '#E8B992', E: '#2B2228', T: '#EDE3CC', C: '#8E5670', B: '#3F6B55', K: '#2B2228', W: '#D6B47A', G: '#7A5A3E' };
  const BODY = ['........W.', '...HHH..W.', '..HHHHH.W.', '..HSSSE.W.', '.CSSSSS.W.', 'CC.SSS.GGG', 'CCTTTTTTS.', 'CCTTTTT...', 'CC.TTTT...', 'C..BBBB...'];
  const FRAMES = [
    [...BODY, '...B..B...', '..KK..KK..'],  // standing / stride
    [...BODY, '....BB....', '...KKKK...'],  // legs together
  ];
  const SCALE = 4;

  function makeKid() {
    const c = document.createElement('canvas');
    c.className = 'pixel-kid';
    c.width = 10 * 2;
    c.height = 12;
    c.setAttribute('aria-hidden', 'true');
    const g = c.getContext('2d');
    FRAMES.forEach((rows, f) => rows.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch === '.') return;
      g.fillStyle = PAL[ch];
      g.fillRect(f * 10 + x, y, 1, 1);
    })));
    // show one frame at a time: the canvas is two frames wide, the element one frame wide
    const box = document.createElement('div');
    box.className = 'pixel-kid';
    box.style.overflow = 'hidden';
    c.className = '';
    c.style.cssText = `display:block;width:${20 * SCALE}px;height:${12 * SCALE}px;image-rendering:pixelated;`;
    box.append(c);
    return { el: box, canvas: c, frame(f) { c.style.transform = `translateX(${-f * 10 * SCALE}px)`; } };
  }

  // Where the kid ends up: standing on the shelf plank, right of the last object, in card space.
  function shelfSpot() {
    const plank = document.querySelector('.shelf-plank');
    const spots = [...document.querySelectorAll('.shelf-spot')];
    if (!plank || !spots.length) return null;
    return untilted((cr) => {
      const p = plank.getBoundingClientRect(), last = spots.at(-1).getBoundingClientRect();
      const mid = last.left + last.width / 2;
      // in the gap between the last object and the cactus, clear of the object, still on the plank
      const x = Math.min(Math.max(mid + (p.right - mid) * 0.4, mid + 56), p.right - 24) - 20;
      return { x: x - cr.left, y: p.top - cr.top - 12 * SCALE + 6 };
    });
  }

  let kid = null, kidDone = false;
  function runKid() {
    kid = makeKid();
    card.append(kid.el);
    const spot = shelfSpot();
    const cw = card.offsetWidth;
    const startX = -10, runToX = cw - 40 * 1.4, topY = -12 * SCALE + 2;
    if (reduceMotion || !spot) {
      if (spot) kid.el.style.transform = `translate(${spot.x}px, ${spot.y}px) scaleX(-1)`;
      else kid.el.remove();
      kidDone = true;
      return;
    }
    // run along the top edge, then hop off the right end and fall onto the shelf
    const runMs = 2100, jumpMs = 760;
    let t0 = 0, f = 0, lastStep = 0;
    const step = (now) => {
      if (!t0) t0 = now;
      const t = now - t0;
      let x, y, flip = 1;
      if (t < runMs) {
        const k = t / runMs;
        x = startX + (runToX - startX) * k;
        y = topY - Math.abs(Math.sin(t / 60)) * 2; // a bob each stride
        if (now - lastStep > 110) { f = 1 - f; lastStep = now; kid.frame(f); }
      } else {
        const k = Math.min(1, (t - runMs) / jumpMs);
        const s = shelfSpot() || spot;
        x = runToX + (s.x - runToX) * k;
        y = topY + (s.y - topY) * k - Math.sin(Math.PI * k) * 70; // up, then down onto the plank
        kid.frame(0);
        if (k >= 1) {
          flip = -1;
          kid.el.style.transform = `translate(${s.x}px, ${s.y}px) scaleX(-1)`;
          kid.el.animate([{ scale: '1.15 0.8' }, { scale: '0.95 1.08' }, { scale: '1 1' }], { duration: 320, easing: 'ease-out' });
          kidDone = true;
          return;
        }
      }
      kid.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scaleX(${flip})`;
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  if (card) {
    let seen = false;
    new IntersectionObserver((entries, io) => {
      if (!entries[0].isIntersecting || seen) return;
      seen = true;
      io.disconnect();
      markUp(true);
      setTimeout(runKid, reduceMotion ? 0 : 1300);
    }, { threshold: 0.55 }).observe(card);
    let rt = 0;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(() => {
        if (!seen) return;
        markUp(false);
        if (kid && kidDone) { const s = shelfSpot(); if (s) kid.el.style.transform = `translate(${s.x}px, ${s.y}px) scaleX(-1)`; }
      }, 150);
    });
  }
})();
