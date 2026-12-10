/* Hair by Drie — interactions */
(() => {
  if ('scrollRestoration' in history && document.querySelector('.hero')) {
    history.scrollRestoration = 'manual';
    const target = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target) {   // arriving from an inner page menu (index.html#services): land on that section once the layout has settled
      const go = () => target.scrollIntoView({ behavior: 'instant', block: 'start' });
      go(); window.addEventListener('load', go); if (document.fonts) document.fonts.ready.then(go);
    } else window.scrollTo(0, 0);
  }
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const range = (v, a, b) => clamp((v - a) / (b - a));
  const easeInOut = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  const header = document.querySelector('.site-header');
  const brand = document.querySelector('.brand');
  const hero = document.querySelector('.hero');
  const title = hero && hero.querySelector('.hero__title');
  const words = hero ? {
    hair: hero.querySelector('.hero__word--hair'),
    by: hero.querySelector('.hero__word--by'),
    drie: hero.querySelector('.hero__word--drie'),
  } : null;
  const media = hero && hero.querySelector('.hero__media');
  const foot = hero && hero.querySelector('.hero__foot');
  const dark = hero && hero.querySelector('.hero__dark');

  /* ---------- Hero (after casamomo.at) ----------
     1. dark screen: HAIR BY DRIE rolls in letter by letter, together, in the centre (.is-ready, CSS)
     2. the words spread apart sideways                                              (spread 0 → 1)
     3. the video grows from the centre to fill the screen (.is-open, CSS) while
        HAIR goes to the top-left corner and DRIE to the bottom-right; BY stays put     (corner 0 → 1)
     4. scrolling out (no pinning): it darkens slightly, HAIR rises, DRIE sinks under the next section */
  let spread = 0, corner = 0;
  let side = 0;                                   // sideways distance for step 2
  let off = { hair: [0, 0], drie: [0, 0] };       // distance to the corners for step 3

  function measure() {
    if (!hero) return;
    const vw = document.documentElement.clientWidth, vh = window.innerHeight;   // clientWidth: without the scrollbar
    const rs = getComputedStyle(document.documentElement);
    const margin = parseFloat(rs.getPropertyValue("--hero-gap")) + parseFloat(rs.getPropertyValue("--hero-pad"));   // same as the CSS --edge
    const h = words.hair, d = words.drie;         // offsetLeft/Top ignore transforms
    side = Math.min(vw * 0.05, (h.offsetLeft - margin) * 0.6);
    // Each letter has vertical padding (room for the roll-in): measure from the letters themselves, so top/bottom match the sides.
    const lt = h.querySelector(".lt"), padY = lt ? parseFloat(getComputedStyle(lt).paddingTop) || 0 : 0;
    off.hair = [margin - h.offsetLeft, margin - padY - h.offsetTop];
    off.drie = [(vw - margin) - (d.offsetLeft + d.offsetWidth), (vh - margin) + padY - (d.offsetTop + d.offsetHeight)];
  }

  const lerp = (a, b, t) => a + (b - a) * t;

  function heroFrame() {
    if (!hero) return;
    const vh = window.innerHeight;
    // The hero scrolls away normally (no pinning); p = how much of it has left the screen.
    const p = clamp(window.scrollY / hero.offsetHeight);
    const sp = easeInOut(spread), c = easeInOut(corner);

    const hx = lerp(-side * sp, off.hair[0], c), dx = lerp(side * sp, off.drie[0], c);
    words.hair.style.transform = `translate3d(${hx}px, ${off.hair[1] * c - p * vh * 0.3}px, 0)`;
    words.drie.style.transform = `translate3d(${dx}px, ${off.drie[1] * c + p * vh * 0.15}px, 0)`;
    words.by.style.opacity = String(1 - range(p, 0, .8));

    if (dark) dark.style.opacity = String(p * 0.45);
    // The address (and scroll cue) sink like DRIE, disappearing behind the next section.
    if (foot) foot.style.transform = `translate3d(0, ${p * vh * 0.15}px, 0)`;

    // With a third of the hero left on screen, the symbol slides into the top-left corner and stays.
    brand.classList.toggle('is-visible', window.scrollY > hero.offsetHeight * (2 / 3));
  }

  // Small tween helper with a timer fallback (frames pause in background tabs).
  function tween(dur, set, done) {
    if (reduced) { set(1); heroFrame(); done && done(); return; }
    const t0 = performance.now();
    let finished = false;
    const step = now => {
      const t = clamp((now - t0) / dur); set(t); heroFrame();
      if (t < 1) requestAnimationFrame(step); else if (!finished) { finished = true; done && done(); }
    };
    requestAnimationFrame(step);
    setTimeout(() => { if (!finished) { finished = true; set(1); heroFrame(); done && done(); } }, dur + 250);
  }

  function runIntro() {
    if (!hero) return;
    if (reduced) { hero.classList.add('is-ready', 'is-open'); header && header.classList.add('is-in'); spread = corner = 1; heroFrame(); return; }
    setTimeout(() => hero.classList.add('is-ready'), 50);                  // 1. letters roll in
    setTimeout(() => tween(650, t => { spread = t; }), 1000);              // 2. words spread
    setTimeout(() => {                                                     // 3. video grows, words to corners
      hero.classList.add('is-open');
      tween(1150, t => { corner = t; });
    }, 1700);
    setTimeout(() => header && header.classList.add('is-in'), 2900);           // 4. menu drops in, after the address
    // (the address and scroll cue come in from CSS, 1.2s after .is-open)
  }

  /* ---------- Manifesto: words fill in as the page scrolls past (no pinning) ---------- */
  const mText = document.querySelector('.manifesto__text');
  const splitWords = (node, make) => {
    [...node.childNodes].forEach(child => {
      if (child.nodeType === 3) {
        const frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          frag.appendChild(make(part));
        });
        child.replaceWith(frag);
      } else if (child.nodeType === 1 && child.tagName !== 'BR' && child.tagName !== 'svg') {
        splitWords(child, make);
      }
    });
  };
  let mWords = [];
  if (mText && !reduced) {
    splitWords(mText, w => { const s = document.createElement('span'); s.className = 'w'; s.textContent = w; return s; });
    mWords = [...mText.querySelectorAll('.w')];
  }
  function manifestoFrame() {
    if (!mWords.length) return;
    const r = mText.getBoundingClientRect(), vh = window.innerHeight;
    // starts when the text's top reaches 85% of the screen, complete when its bottom reaches 45%
    const p = clamp((vh * 0.85 - r.top) / (vh * 0.4 + r.height));
    const lit = Math.round(p * mWords.length);
    mWords.forEach((w, i) => w.classList.toggle('is-on', i < lit));
  }

  /* ---------- Manifesto services: a photo follows the cursor while hovering a service ---------- */
  const mx = [...document.querySelectorAll('.mx[data-img]')];
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (mx.length && !finePointer) {
    /* Touch: tapping a service shows its photo just above (or below) the word; a second tap on the same word follows the link */
    const peek = document.createElement('div'); peek.className = 'mx-peek mx-peek--tap'; peek.setAttribute('aria-hidden', 'true');
    peek.innerHTML = '<div class="mx-peek__in"><img alt=""></div>';
    document.body.appendChild(peek);
    const pimg = peek.querySelector('img');
    let current = null;
    const hide = () => { current = null; peek.classList.remove('is-on'); };
    mx.forEach(el => el.addEventListener('click', e => {
      if (current === el) { hide(); return; }          // second tap: go to the section
      e.preventDefault();
      current = el; pimg.src = el.dataset.img;
      const r = el.getBoundingClientRect(), w = peek.offsetWidth, h = peek.offsetHeight, m = 12;
      const x = Math.min(Math.max(r.left + r.width / 2 - w / 2, m), window.innerWidth - w - m);
      const y = r.top - h - m > m ? r.top - h - m : r.bottom + m;
      peek.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      peek.classList.remove('is-on'); void peek.offsetWidth; peek.classList.add('is-on');
    }));
    document.addEventListener('click', e => { if (current && !e.target.closest('.mx')) hide(); });
    window.addEventListener('scroll', () => { if (current) hide(); }, { passive: true });
  }
  if (mx.length && finePointer) {
    const peek = document.createElement('div'); peek.className = 'mx-peek'; peek.setAttribute('aria-hidden', 'true');
    peek.innerHTML = '<div class="mx-peek__in"><img alt=""></div>';
    document.body.appendChild(peek);
    const pimg = peek.querySelector('img');
    mx.forEach(el => { const i = new Image(); i.src = el.dataset.img; });
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0, on = false;
    const place = () => { peek.style.transform = 'translate(' + x + 'px,' + y + 'px)'; };
    const loop = () => {
      x += (tx - x) * (reduced ? 1 : 0.18); y += (ty - y) * (reduced ? 1 : 0.18); place();
      raf = (on || Math.abs(tx - x) + Math.abs(ty - y) > 0.5) ? requestAnimationFrame(loop) : 0;
    };
    const target = e => { tx = e.clientX + 28; ty = e.clientY - peek.offsetHeight / 2; };
    mx.forEach(el => {
      el.addEventListener('mouseenter', e => {
        pimg.src = el.dataset.img; target(e);
        if (!on) { x = tx; y = ty; place(); }
        on = true; peek.classList.add('is-on'); if (!raf) raf = requestAnimationFrame(loop);
      });
      el.addEventListener('mousemove', target);
      el.addEventListener('mouseleave', () => { on = false; peek.classList.remove('is-on'); });
    });
  }

  /* ---------- Headings and paragraphs: words rise from a mask when they come into view ---------- */
  const riseSel = 'main h2, main h3, .section-head p, .ext__text > p, .svc p, .pillar p, .about__text > p, .quote blockquote, .pkg > p:not(.pkg__price), .contact > div > p';
  const rises = reduced ? [] : [...document.querySelectorAll(riseSel)];
  rises.forEach(el => {
    let i = 0;
    splitWords(el, w => {
      const o = document.createElement('span'); o.className = 'rw';
      const n = document.createElement('span'); n.className = 'rw__i'; n.textContent = w;
      n.style.setProperty('--wi', Math.min(i++, 40));
      o.appendChild(n); return o;
    });
    el.classList.add('rise');
  });
  const rio = 'IntersectionObserver' in window && new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); rio.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  rises.forEach(el => rio ? rio.observe(el) : el.classList.add('is-in'));

  /* ---------- Header colours: light text over dark sections, dark text over light ones ---------- */
  const darkAreas = [...document.querySelectorAll('.hero, .section--black, .section--brown, .site-footer')];
  const brownAreas = [...document.querySelectorAll('.section--brown, .site-footer')];
  function headerFrame() {
    if (!header) return;
    const y = header.offsetHeight / 2;
    const overDark = darkAreas.some(el => { const r = el.getBoundingClientRect(); return r.top <= y && r.bottom > y; });
    header.classList.toggle('on-light', !overDark);
    // The symbol swaps colour over a section with its own brown background.
    if (brand) {
      const b = brand.getBoundingClientRect(), by = b.top + b.height / 2;
      brand.classList.toggle('on-brown', brownAreas.some(el => { const r = el.getBoundingClientRect(); return r.top <= by && r.bottom > by; }));
      const hr = hero && hero.getBoundingClientRect();
      brand.classList.toggle('on-hero', !!hr && hr.bottom > by);
    }
  }

  /* ---------- Loop ---------- */
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { heroFrame(); manifestoFrame(); headerFrame(); ticking = false; });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => { measure(); heroFrame(); manifestoFrame(); headerFrame(); });

  let started = false;
  // Respect reduced motion: keep the hero videos still.
  if (reduced) document.querySelectorAll('.hero video').forEach(v => { v.removeAttribute('autoplay'); v.pause(); });

  const start = () => {
    if (started) return;
    started = true;
    measure();
    heroFrame();
    manifestoFrame();
    headerFrame();
    runIntro();
  };
  // Wait for the fonts (no layout depends on them now, but it keeps the first paint clean); never longer than 1.2s.
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(start);
  setTimeout(start, 1200);
  // Re-measure once fonts arrive late.
  if (document.fonts) document.fonts.addEventListener && document.fonts.addEventListener('loadingdone', () => { measure(); heroFrame(); });
  if (!hero && brand) brand.classList.add('is-visible');
  if (!hero && header) header.classList.add('is-in');

  /* ---------- Mobile menu ---------- */
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.nav');
  if (toggle && nav) {
    const setOpen = open => {
      nav.classList.toggle('is-open', open);
      header.classList.toggle('menu-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      document.body.style.overflow = open ? 'hidden' : '';
    };
    toggle.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));
    nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setOpen(false)));
    if (brand) brand.addEventListener('click', () => setOpen(false));
  }

  /* ---------- Reviews carousel: slow drift + drag with momentum, loops forever ---------- */
  document.querySelectorAll('.rv-carousel').forEach(rvBox => {
    const pauseOnHover = !rvBox.hasAttribute('data-no-pause');   // the shop lists keep moving unless held
    const track = rvBox.querySelector('.rv-track');
    const originals = [...track.children];
    originals.forEach(n => { const c = n.cloneNode(true); c.setAttribute('aria-hidden', 'true'); track.appendChild(c); });  // second copy for the loop
    let x = 0, v = 0, loopW = 0, dragging = false, lastX = 0, lastT = 0, hover = false, visible = false;
    const drift = reduced ? 0 : -0.35;            // px per frame when left alone
    const measureLoop = () => { loopW = (track.scrollWidth + (parseFloat(getComputedStyle(track).columnGap) || 0)) / 2; };   // one copy + its gap
    const wrap = () => { if (loopW) { x = ((x % loopW) - loopW) % loopW; } };
    const render = () => { track.style.transform = 'translate3d(' + x + 'px,0,0)'; };
    const loop = () => {
      if (!dragging) {
        const target = hover && pauseOnHover ? 0 : drift;
        v += (target - v) * 0.04;                 // ease back to the drift after a throw
        x += v;
      }
      wrap(); render();
      if (visible || dragging) requestAnimationFrame(loop); else running = false;
    };
    let running = false;
    const start = () => { if (!running) { running = true; requestAnimationFrame(loop); } };
    new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) start(); }).observe(rvBox);
    let moved = 0;
    rvBox.addEventListener('dragstart', e => e.preventDefault());   // no native link/image drag
    rvBox.addEventListener('click', e => { if (moved > 6) { e.preventDefault(); e.stopPropagation(); } }, true);   // a drag is not a click
    rvBox.addEventListener('pointerdown', e => {
      dragging = true; moved = 0; lastX = e.clientX; lastT = performance.now(); v = 0;
      rvBox.classList.add('is-dragging'); start();
    });
    rvBox.addEventListener('pointermove', e => {
      if (!dragging) return;
      if (!rvBox.hasPointerCapture(e.pointerId) && moved + Math.abs(e.clientX - lastX) > 3) rvBox.setPointerCapture(e.pointerId);   // capture only once it is a drag, so plain clicks still reach links
      const now = performance.now(), dx = e.clientX - lastX;
      x += dx; moved += Math.abs(dx); v = dx / Math.max(1, (now - lastT) / 16.7); lastX = e.clientX; lastT = now;
    });
    const end = () => { dragging = false; rvBox.classList.remove('is-dragging'); };
    rvBox.addEventListener('pointerup', end); rvBox.addEventListener('pointercancel', end);
    rvBox.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hover = true; });
    rvBox.addEventListener('pointerleave', () => { hover = false; });
    rvBox.addEventListener('keydown', e => {
      const step = originals[0].offsetWidth + 24;
      if (e.key === 'ArrowLeft') { v = step / 20; e.preventDefault(); }
      if (e.key === 'ArrowRight') { v = -step / 20; e.preventDefault(); }
    });
    measureLoop(); window.addEventListener('resize', measureLoop);
    if (document.fonts) document.fonts.ready.then(measureLoop);
  });

  /* ---------- Email: kept out of the HTML (reversed in data-m) so scrapers miss it; built on load ---------- */
  document.querySelectorAll('.js-mail').forEach(a => {
    const m = a.dataset.m.split('').reverse().join('');
    a.href = 'mailto:' + m;
    a.textContent = m;
  });

  /* ---------- Reveal on scroll ---------- */
  const io = 'IntersectionObserver' in window && new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -10% 0px' });
  document.querySelectorAll('.reveal').forEach(el => io ? io.observe(el) : el.classList.add('is-in'));

  /* ---------- Scroll cue: a slow, eased glide to the next section (the browser's own smooth scroll is too quick) ---------- */
  const cue = document.querySelector('.hero__scroll');
  if (cue && !reduced) cue.addEventListener('click', e => {
    const target = document.querySelector(cue.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    const from = window.scrollY, to = target.getBoundingClientRect().top + from, dist = to - from;
    const dur = Math.min(2200, Math.max(1400, Math.abs(dist) * 1.6));
    const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;   // easeInOutCubic
    const t0 = performance.now();
    let cancelled = false;
    const stop = () => { cancelled = true; };
    window.addEventListener('wheel', stop, { once: true, passive: true });
    window.addEventListener('touchstart', stop, { once: true, passive: true });
    const step = now => {
      if (cancelled) return;
      const t = Math.min(1, (now - t0) / dur);
      window.scrollTo({ top: from + dist * ease(t), behavior: 'instant' });
      if (t < 1) requestAnimationFrame(step);
      else { window.removeEventListener('wheel', stop); window.removeEventListener('touchstart', stop); }
    };
    requestAnimationFrame(step);
  });
})();
