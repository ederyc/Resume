// The music player on magetender.html (.st, data-soundtrack).
// Each .st-track holds its own <audio> (plain controls without JavaScript) and its waveform as
// data-peaks (tools/audio/peaks.py). This builds one deck for all of them: a play button with a
// progress ring, a waveform that fills as the track plays and seeks on click, drag or the arrow
// keys, and a track list. While a track plays, the bass drives --beat: the button glows, the mug
// hops and the bars by the playhead bounce. With reduced motion, --beat stays 0.
(function () {
  'use strict';

  var root = document.querySelector('[data-soundtrack]');
  if (!root) return;

  var deck = root.querySelector('.st-deck');
  var playBtn = root.querySelector('.st-play');
  var ringFill = root.querySelector('.st-ring-fill');
  var titleEl = root.querySelector('.st-title');
  var kickerEl = root.querySelector('.st-kicker-text');
  var curEl = root.querySelector('.st-cur');
  var durEl = root.querySelector('.st-dur');
  var wave = root.querySelector('.st-wave');
  var canvas = wave.querySelector('canvas');
  var hoverTag = wave.querySelector('.st-hover');
  var ctx2d = canvas.getContext('2d');
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');

  var tracks = Array.prototype.map.call(root.querySelectorAll('.st-track'), function (li, i) {
    var audio = li.querySelector('audio');
    audio.removeAttribute('controls');
    audio.hidden = true;
    // The row becomes one button; the audio element stays in the row, out of sight.
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'st-track-btn';
    var num = document.createElement('span');
    num.className = 'st-track-num';
    num.setAttribute('aria-hidden', 'true');
    num.innerHTML = '<span class="st-track-digit">0' + (i + 1) + '</span>' +
      '<span class="st-eq"><i></i><i></i><i></i></span>';
    btn.appendChild(num);
    btn.appendChild(li.querySelector('.st-track-name'));
    btn.appendChild(li.querySelector('.st-track-len'));
    li.insertBefore(btn, audio);
    return {
      li: li,
      btn: btn,
      audio: audio,
      title: li.dataset.title,
      peaks: li.dataset.peaks.split(',').map(Number),
      source: null,
      analyser: null
    };
  });
  if (!tracks.length) return;

  deck.hidden = false;
  root.classList.add('st-ready');

  var current = 0;
  var hoverX = -1;
  var dragging = false;
  var beat = 0;
  var bassAvg = 0;
  var bassPeak = 0.2;
  var raf = 0;
  var audioCtx = null;
  var bins = null;

  function fmt(s) {
    if (!isFinite(s) || s < 0) s = 0;
    var m = Math.floor(s / 60);
    var r = Math.floor(s % 60);
    return m + ':' + (r < 10 ? '0' : '') + r;
  }

  function t() { return tracks[current]; }
  function duration() { var d = t().audio.duration; return isFinite(d) ? d : 0; }
  function progress() { var d = duration(); return d ? t().audio.currentTime / d : 0; }

  // ---- Web Audio, for the beat. Made on the first play (it needs a click), and skipped
  // quietly where it isn't allowed (an old browser, or the page opened from a file).
  function hookUp(track) {
    if (track.analyser || still.matches) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      track.source = audioCtx.createMediaElementSource(track.audio);
      track.analyser = audioCtx.createAnalyser();
      track.analyser.fftSize = 256;
      track.analyser.smoothingTimeConstant = 0.6;
      track.source.connect(track.analyser);
      track.analyser.connect(audioCtx.destination);
      bins = new Uint8Array(track.analyser.frequencyBinCount);
    } catch (e) {
      track.analyser = null;
    }
  }

  function listen() {
    var a = t().analyser;
    if (!a || t().audio.paused || still.matches) {
      beat *= 0.85;
      return [0, 0, 0];
    }
    a.getByteFrequencyData(bins);
    var bass = (bins[1] + bins[2] + bins[3]) / 765;
    // A hit is bass rising above its own recent level, so a steady drone stays calm and a
    // quiet intro still moves.
    bassAvg = bassAvg * 0.94 + bass * 0.06;
    bassPeak = Math.max(bass, bassPeak * 0.997, bassAvg + 0.05);
    var hit = Math.max(0, Math.min(1, (bass - bassAvg * 1.02) / (bassPeak - bassAvg)));
    hit = Math.pow(hit, 1.3);
    beat = hit > beat ? hit : beat * 0.88;
    var mid = 0, high = 0, i;
    for (i = 8; i < 24; i++) mid += bins[i];
    for (i = 30; i < 64; i++) high += bins[i];
    return [Math.pow(bass, 1.5), mid / (16 * 255), Math.min(1, (high / (34 * 255)) * 1.8)];
  }

  // ---- Drawing
  var size = { w: 0, h: 0, dpr: 1 };
  function resize() {
    var r = wave.getBoundingClientRect();
    size.dpr = Math.min(2, window.devicePixelRatio || 1);
    size.w = Math.max(1, Math.round(r.width * size.dpr));
    size.h = Math.max(1, Math.round(r.height * size.dpr));
    canvas.width = size.w;
    canvas.height = size.h;
    draw();
  }

  function roundBar(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx2d.beginPath();
    ctx2d.moveTo(x + r, y);
    ctx2d.arcTo(x + w, y, x + w, y + h, r);
    ctx2d.arcTo(x + w, y + h, x, y + h, r);
    ctx2d.arcTo(x, y + h, x, y, r);
    ctx2d.arcTo(x, y, x + w, y, r);
    ctx2d.fill();
  }

  function draw() {
    var W = size.w, H = size.h, dpr = size.dpr;
    if (!W) return;
    var peaks = t().peaks;
    // On narrow screens, pair the bars up so each stays thick enough to read.
    if (W / dpr < 520) {
      var half = [];
      for (var k = 0; k + 1 < peaks.length; k += 2) half.push(Math.max(peaks[k], peaks[k + 1]));
      peaks = half;
    }
    var n = peaks.length;
    var gap = 2 * dpr;
    var bw = (W - gap * (n - 1)) / n;
    var p = progress();
    var head = p * W;
    var hover = hoverX >= 0 ? hoverX * dpr : -1;
    var played = ctx2d.createLinearGradient(0, 0, W, 0);
    played.addColorStop(0, '#F0C25E');
    played.addColorStop(0.55, '#E2789A');
    played.addColorStop(1, '#A884F0');
    ctx2d.clearRect(0, 0, W, H);
    var mid = H / 2;
    for (var i = 0; i < n; i++) {
      var x = i * (bw + gap);
      var d = Math.abs(x + bw / 2 - head) / (bw + gap);
      var lift = d < 7 ? beat * 0.35 * (1 - d / 7) : 0;
      var h = Math.max(3 * dpr, (peaks[i] / 100) * H * 0.86 * (1 + lift));
      h = Math.min(H, h);
      var y = mid - h / 2;
      var isPlayed = x + bw <= head;
      var inHover = hover >= 0 && ((x >= head && x < hover) || (x < head && x >= hover));
      ctx2d.fillStyle = isPlayed ? played : (inHover ? '#6A635C' : '#3A3632');
      if (isPlayed && inHover) ctx2d.globalAlpha = 0.55;
      roundBar(x, y, bw, h, bw / 2);
      ctx2d.globalAlpha = 1;
      // The bar the playhead is crossing fills partway.
      if (!isPlayed && x < head) {
        ctx2d.save();
        ctx2d.beginPath();
        ctx2d.rect(x, 0, head - x, H);
        ctx2d.clip();
        ctx2d.fillStyle = played;
        roundBar(x, y, bw, h, bw / 2);
        ctx2d.restore();
      }
    }
    if (p > 0) {
      ctx2d.fillStyle = 'rgba(255, 246, 228, 0.9)';
      ctx2d.fillRect(Math.min(W - dpr * 2, head), 0, 2 * dpr, H);
    }
  }

  // ---- State shown around the waveform
  function sync() {
    var tr = t();
    var d = duration();
    var now = tr.audio.currentTime;
    var p = progress();
    curEl.textContent = fmt(now);
    durEl.textContent = fmt(d);
    ringFill.style.strokeDashoffset = String(100 - p * 100);
    wave.setAttribute('aria-valuemax', String(Math.round(d)));
    wave.setAttribute('aria-valuenow', String(Math.round(now)));
    wave.setAttribute('aria-valuetext', fmt(now) + ' of ' + fmt(d));
  }

  function setPlayingUI() {
    var playing = !t().audio.paused;
    root.classList.toggle('is-playing', playing);
    var started = t().audio.currentTime > 0;
    kickerEl.textContent = playing ? 'Now playing' : (started ? 'Paused' : 'Soundtrack');
    playBtn.setAttribute('aria-label', (playing ? 'Pause ' : 'Play ') + 'the ' + t().title.toLowerCase());
    tracks.forEach(function (tr, i) {
      var on = i === current;
      tr.li.classList.toggle('is-current', on);
      tr.li.classList.toggle('is-playing', on && playing);
      if (on) tr.btn.setAttribute('aria-current', 'true'); else tr.btn.removeAttribute('aria-current');
    });
  }

  function frame() {
    var bands = listen();
    root.style.setProperty('--beat', beat.toFixed(3));
    var eq = t().li;
    eq.style.setProperty('--b1', bands[0].toFixed(3));
    eq.style.setProperty('--b2', bands[1].toFixed(3));
    eq.style.setProperty('--b3', bands[2].toFixed(3));
    sync();
    draw();
    if (!t().audio.paused || beat > 0.01) raf = requestAnimationFrame(frame);
    else { raf = 0; root.style.setProperty('--beat', '0'); draw(); }
  }
  function loop() { if (!raf) raf = requestAnimationFrame(frame); }

  function select(i) {
    if (i === current) return;
    t().audio.pause();
    current = i;
    titleEl.textContent = t().title;
    if (t().audio.readyState >= 1) t().audio.currentTime = 0;
    sync();
    draw();
    setPlayingUI();
  }

  function play() {
    var tr = t();
    hookUp(tr);
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    // Only one sound on the page at a time.
    document.querySelectorAll('audio, video').forEach(function (m) {
      if (m !== tr.audio && !m.paused && !m.muted) m.pause();
    });
    var go = tr.audio.play();
    if (go && go.catch) go.catch(function () { setPlayingUI(); });
  }

  function toggle() { if (t().audio.paused) play(); else t().audio.pause(); }

  function seekTo(frac) {
    var d = duration();
    if (!d) return;
    t().audio.currentTime = Math.max(0, Math.min(d - 0.05, frac * d));
    sync();
    draw();
  }

  // ---- Wiring
  tracks.forEach(function (tr, i) {
    tr.audio.addEventListener('play', function () { if (i === current) { setPlayingUI(); loop(); } });
    tr.audio.addEventListener('pause', function () { if (i === current) { setPlayingUI(); loop(); } });
    tr.audio.addEventListener('loadedmetadata', function () { if (i === current) { sync(); draw(); } });
    tr.audio.addEventListener('timeupdate', function () { if (i === current && tr.audio.paused) { sync(); draw(); } });
    tr.audio.addEventListener('ended', function () {
      if (i !== current) return;
      tr.audio.currentTime = 0;
      if (i + 1 < tracks.length) { select(i + 1); play(); }
      else { sync(); draw(); setPlayingUI(); }
    });
    tr.btn.addEventListener('click', function () {
      if (i === current) toggle(); else { select(i); play(); }
    });
  });

  playBtn.addEventListener('click', toggle);

  function fracAt(e) {
    var r = wave.getBoundingClientRect();
    return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
  }
  function showHover(e) {
    var r = wave.getBoundingClientRect();
    hoverX = Math.max(0, Math.min(r.width, e.clientX - r.left));
    hoverTag.textContent = fmt(fracAt(e) * duration());
    hoverTag.style.left = hoverX + 'px';
    hoverTag.classList.add('is-on');
    draw();
  }
  wave.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    dragging = true;
    wave.setPointerCapture(e.pointerId);
    seekTo(fracAt(e));
    showHover(e);
  });
  wave.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'mouse' || dragging) showHover(e);
    if (dragging) seekTo(fracAt(e));
  });
  function endDrag() { dragging = false; }
  wave.addEventListener('pointerup', endDrag);
  wave.addEventListener('pointercancel', endDrag);
  wave.addEventListener('pointerleave', function () {
    if (dragging) return;
    hoverX = -1;
    hoverTag.classList.remove('is-on');
    draw();
  });
  wave.addEventListener('keydown', function (e) {
    var d = duration();
    var now = t().audio.currentTime;
    var to = null;
    switch (e.key) {
      case 'ArrowRight': case 'ArrowUp': to = now + 5; break;
      case 'ArrowLeft': case 'ArrowDown': to = now - 5; break;
      case 'PageUp': to = now + 15; break;
      case 'PageDown': to = now - 15; break;
      case 'Home': to = 0; break;
      case 'End': to = d - 1; break;
      case ' ': case 'Enter': e.preventDefault(); toggle(); return;
      default: return;
    }
    e.preventDefault();
    if (d) seekTo(to / d);
  });

  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(wave);
  else window.addEventListener('resize', resize);

  titleEl.textContent = t().title;
  setPlayingUI();
  resize();
  sync();
})();
