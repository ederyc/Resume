// Case study pages: scroll reveals, the hero's scroll arrow and the footer's
// "Let's chat" colour change. The look lives in css/case-study.css; this file
// only adds and removes classes.
//
// The `js` class on <html> is set by a one-line script in each page's <head>,
// so content is only ever hidden when this file is going to reveal it.

(function () {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canObserve = 'IntersectionObserver' in window;

  // ---------- Scroll reveals ----------
  // [data-reveal] = "fade" (images), "slide" (copy, in from the right),
  // "rise" or "grow". Each plays once. Items that enter in the same frame,
  // like a row of columns, are staggered by STAGGER_MS so they cascade
  // instead of popping in together.

  const STAGGER_MS = 90;
  const revealItems = document.querySelectorAll('[data-reveal]');

  if (reduceMotion || !canObserve) {
    revealItems.forEach((el) => el.classList.add('is-in'));
  } else {
    const revealObserver = new IntersectionObserver((entries) => {
      const entering = entries.filter((entry) => entry.isIntersecting);
      entering.forEach((entry, i) => {
        const el = entry.target;
        if (entering.length > 1) el.style.setProperty('--reveal-delay', `${i * STAGGER_MS}ms`);
        el.classList.add('is-in');
        revealObserver.unobserve(el);
      });
    }, {
      // An element has to be 10% of the screen into view before it plays.
      rootMargin: '0px 0px -10% 0px',
    });

    revealItems.forEach((el) => revealObserver.observe(el));
  }

  // ---------- Hero scroll arrow ----------
  // Shrinks into view after a 3 s pause (CSS), then swells and fades away
  // once the page starts scrolling, and comes back at the top.

  const arrow = document.querySelector('.cs-hero-arrow');
  if (arrow && !reduceMotion) {
    let ticking = false;
    const update = () => {
      arrow.classList.toggle('is-away', window.scrollY > 40);
      ticking = false;
    };
    window.addEventListener('scroll', () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    }, { passive: true });
    update();
  }

  // ---------- "Let's chat" ----------
  // Lights up like a neon sign a second after it comes into view, and goes dark
  // again when it leaves, so it plays again on the next visit.

  const chat = document.querySelector('.cs-chat');
  if (chat && canObserve && !reduceMotion) {
    new IntersectionObserver((entries) => {
      entries.forEach((entry) => chat.classList.toggle('is-lit', entry.isIntersecting));
    }, { rootMargin: '0px 0px -10% 0px' }).observe(chat);
  } else if (chat) {
    chat.classList.add('is-lit');
  }

  // ---------- Footer button icons ----------
  // The "Let's chat" buttons each get an icon with its own hover animation, and a neon ring
  // in the link's colour that fills up around it (css/case-study.css):
  // the envelope opens and a letter rises, the LinkedIn badge flips, the GitHub cat ducks and
  // peeks back up, and the resume page tilts while its lines write themselves in. The markup
  // lives here once instead of in every page; the icons are decoration only.

  const GITHUB = document.querySelector('#icon-github path');
  const LINKEDIN = document.querySelector('#icon-linkedin path');
  const ICONS = {
    // back to front: the open flap (hidden until hover), the letter, the envelope, the closed flap
    email: '<svg viewBox="0 0 24 24"><path class="ico-flap-open" d="M3.5 7L12 -1.5L20.5 7Z"/>' +
      '<rect class="ico-letter" x="8" y="7" width="8" height="9" rx="1"/>' +
      '<path class="ico-letter-lines" d="M10 10h4M10 12.5h2.5"/>' +
      '<rect class="ico-envelope" x="3" y="6.5" width="18" height="12.5" rx="2"/>' +
      '<path class="ico-flap" d="M3.5 7.2L12 13.4l8.5-6.2"/></svg>',
    linkedin: LINKEDIN ? `<svg viewBox="0 0 24 24"><path class="ico-fill" d="${LINKEDIN.getAttribute('d')}"/></svg>` : '',
    github: GITHUB ? `<svg viewBox="0 0 24 24"><path class="ico-fill" d="${GITHUB.getAttribute('d')}"/></svg>` : '',
    resume: '<svg viewBox="0 0 24 24"><path class="ico-page" d="M6 3h8.5L19 7.5V21H6Z"/>' +
      '<path class="ico-corner" d="M14.5 3v4.5H19"/>' +
      '<path class="ico-line" d="M9 11.5h7"/><path class="ico-line ico-line--2" d="M9 14.5h7"/><path class="ico-line ico-line--3" d="M9 17.5h4"/></svg>',
  };
  // The neon ring: two arcs that start at the bottom and fill up both sides, overlapping a
  // little at the top so they close without a seam, in the link's own colour (css/case-study.css).
  const RING = '<svg class="cs-ring" viewBox="0 0 56 56" aria-hidden="true">' +
    '<path d="M28 54.5A26.5 26.5 0 1 1 29.85 1.57"/><path d="M28 54.5A26.5 26.5 0 1 0 26.15 1.57"/></svg>';
  document.querySelectorAll('.cs-button[data-icon]').forEach((button) => {
    const svg = ICONS[button.dataset.icon];
    if (!svg) return;
    button.insertAdjacentHTML('afterbegin', `<span class="cs-ico cs-ico--${button.dataset.icon}" aria-hidden="true">${svg}</span>`);
    if (button.classList.contains('cs-button--icon')) button.insertAdjacentHTML('beforeend', RING);
  });

  // ---------- Click to enlarge ----------
  // Every screenshot opens full size in a dialog, with its caption. Escape, the close button,
  // or a click anywhere closes it, and focus goes back to the image that opened it.

  const zoomable = [...document.querySelectorAll('.cs-figure img, .cs-band img')]
    .filter((img) => !img.closest('a, button'));
  if (zoomable.length && typeof HTMLDialogElement === 'function') {
    const dialog = document.createElement('dialog');
    dialog.className = 'cs-lightbox';
    dialog.setAttribute('aria-label', 'Enlarged image');
    dialog.innerHTML = '<button class="cs-lightbox-close" type="button" aria-label="Close">&times;</button>' +
      '<img class="cs-lightbox-img" alt=""><p class="cs-lightbox-caption"></p>';
    document.body.append(dialog);
    const big = dialog.querySelector('.cs-lightbox-img');
    const caption = dialog.querySelector('.cs-lightbox-caption');
    let opener = null;

    const open = (img) => {
      opener = img;
      big.src = img.currentSrc || img.src;
      big.alt = img.alt;
      big.classList.toggle('is-pixelated', Boolean(img.closest('.is-pixel')));
      const figcaption = img.closest('figure')?.querySelector('figcaption');
      caption.textContent = figcaption ? figcaption.textContent.trim() : '';
      caption.hidden = !caption.textContent;
      dialog.showModal();
    };

    zoomable.forEach((img) => {
      img.classList.add('is-zoomable');
      img.tabIndex = 0;
      img.setAttribute('role', 'button');
      img.setAttribute('aria-label', `Enlarge image: ${img.alt || 'screenshot'}`);
      img.addEventListener('click', () => open(img));
      img.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(img); }
      });
    });

    dialog.addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => { if (opener) opener.focus({ preventScroll: true }); });
  }

  // ---------- Clips ----------
  // Short, silent loops play while they're on screen and pause when they leave. Each keeps
  // its controls, and a clip someone paused stays paused. With reduced motion nothing
  // autoplays: the poster shows and the controls start it.

  const clips = document.querySelectorAll('.cs-video video');
  clips.forEach((video) => {
    video.muted = true;
    video.addEventListener('pause', () => {
      if (video.dataset.autoPause) delete video.dataset.autoPause;
      else if (!video.ended) video.dataset.userPaused = '1';
    });
    video.addEventListener('play', () => delete video.dataset.userPaused);
  });
  if (clips.length && canObserve && !reduceMotion) {
    const clipObserver = new IntersectionObserver((entries) => {
      entries.forEach(({ target: video, isIntersecting }) => {
        if (isIntersecting) {
          if (!video.dataset.userPaused) video.play().catch(() => {});
        } else if (!video.paused) {
          video.dataset.autoPause = '1';
          video.pause();
        }
      });
    }, { threshold: 0.35 });
    clips.forEach((video) => clipObserver.observe(video));
  }
})();
