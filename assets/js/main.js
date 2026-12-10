/* =========================================================
   Interazioni e movimento (condiviso dai due siti)
   - Lenis: scorrimento morbido (su touch resta quello nativo)
   - GSAP + ScrollTrigger: apertura, parallasse, rivelazioni, corsi orizzontali
   Tutto il contenuto resta visibile anche senza JS o con "riduci movimento".
   ========================================================= */
(() => {
  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  const motion = !reduce && hasGsap;
  if (!motion) root.classList.remove('motion', 'has-loader');

  /* ---------- Scorrimento morbido ---------- */
  let lenis = null;
  if (motion && window.Lenis) {
    lenis = new Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.9 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const scrollToTarget = (target) => {
    const offset = target.id === 'top' ? 0 : -80;
    if (lenis) lenis.scrollTo(target, { offset, duration: 1.4 });
    else window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY + offset, behavior: reduce ? 'auto' : 'smooth' });
  };

  /* ---------- Header: compare/scompare ---------- */
  const header = $('[data-header]');
  let lastY = window.scrollY;
  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 40);
    const goingDown = y > lastY + 4, goingUp = y < lastY - 4;
    if (goingDown && y > 400 && !root.classList.contains('menu-open')) header.classList.add('is-hidden');
    if (goingUp || y < 400) header.classList.remove('is-hidden');
    lastY = y;
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Menu mobile ---------- */
  const burger = $('[data-burger]');
  const menu = $('[data-menu]');
  const burgerLabel = $('[data-burger-label]');
  if (menu) { menu.hidden = false; menu.inert = true; }
  const setMenu = (open) => {
    if (!menu) return;
    burger.setAttribute('aria-expanded', String(open));
    menu.classList.toggle('is-open', open);
    menu.inert = !open;
    root.classList.toggle('menu-open', open);
    if (burgerLabel) burgerLabel.textContent = open ? 'Chiudi il menu' : 'Apri il menu';
    if (lenis) open ? lenis.stop() : lenis.start();
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) header.classList.remove('is-hidden');
  };
  if (burger) {
    burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.classList.contains('menu-open')) { setMenu(false); burger.focus(); } });
    window.matchMedia('(min-width: 900px)').addEventListener('change', (m) => m.matches && setMenu(false));
  }

  /* ---------- Link interni ---------- */
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      const target = id.length > 1 && document.getElementById(id.slice(1));
      if (!target) return;
      e.preventDefault();
      const wasOpen = root.classList.contains('menu-open');
      setMenu(false);
      setTimeout(() => scrollToTarget(target), wasOpen ? 350 : 0);
    });
  });

  /* ---------- Pulsante "Chiama" su mobile ---------- */
  const fab = $('[data-fab]');
  const hero = $('[data-hero]');
  if (fab && hero && 'IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => fab.classList.toggle('is-visible', !en.isIntersecting), { threshold: 0.2 }).observe(hero);
  }

  /* ---------- Orari settimanali (tab) ---------- */
  const week = $('[data-week]');
  if (week && window.SCHEDULE) {
    const tabs = $$('[role="tab"]', week);
    const panel = $('[data-week-panel]', week);
    const pill = $('[data-week-pill]', week);
    const names = { 1: 'Lunedì', 2: 'Martedì', 3: 'Mercoledì', 4: 'Giovedì', 5: 'Venerdì' };
    const show = (i, focus) => {
      tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
      pill.style.transform = `translateX(${i * 100}%)`;
      const day = tabs[i].dataset.day;
      const slots = window.SCHEDULE[day] || [];
      panel.innerHTML = `<p class="week__day">${names[day]}</p>` + slots.map(([time, name]) =>
        `<div class="slot"><span class="slot__time">${time}</span><span class="slot__name">${name}</span></div>`).join('');
      if (motion) gsap.from($$('.slot, .week__day', panel), { opacity: 0, y: 14, duration: 0.6, stagger: 0.07, ease: 'power3.out' });
      if (focus) tabs[i].focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => show(i));
      t.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') show((i + 1) % tabs.length, true);
        if (e.key === 'ArrowLeft') show((i - 1 + tabs.length) % tabs.length, true);
      });
    });
    const today = new Date().getDay();
    show(today >= 1 && today <= 5 ? today - 1 : 0);
  }

  /* ---------- Corsi: barra di avanzamento (scorrimento nativo) ---------- */
  const courses = $('[data-courses]');
  const viewport = $('[data-courses-viewport]');
  const track = $('[data-courses-track]');
  const bar = $('[data-courses-bar]');
  const setBar = (p) => bar && bar.style.setProperty('--p', Math.max(0.12, Math.min(1, p)).toFixed(3));
  if (viewport) {
    const upd = () => setBar((viewport.scrollLeft + viewport.clientWidth) / viewport.scrollWidth);
    viewport.addEventListener('scroll', upd, { passive: true });
    upd();
  }

  /* ---------- Galleria: frecce avanti/indietro ---------- */
  const carousel = $('[data-carousel]');
  if (carousel) {
    const step = () => (carousel.querySelector('li')?.getBoundingClientRect().width || 300) + 14;
    $('[data-carousel-next]')?.addEventListener('click', () => carousel.scrollBy({ left: step(), behavior: reduce ? 'auto' : 'smooth' }));
    $('[data-carousel-prev]')?.addEventListener('click', () => carousel.scrollBy({ left: -step(), behavior: reduce ? 'auto' : 'smooth' }));
  }

  const year = $('[data-year]');
  if (year) year.textContent = new Date().getFullYear();

  if (!motion) return;

  /* =========================================================
     MOVIMENTO
     ========================================================= */
  gsap.registerPlugin(ScrollTrigger);
  if (window.SplitText) gsap.registerPlugin(SplitText);
  const ease = 'power3.out';

  /* Apertura + entrata dell'hero */
  const intro = () => {
    const tl = gsap.timeline({ defaults: { ease } });
    const loader = $('[data-loader]');
    if (root.classList.contains('has-loader') && loader) {
      lenis && lenis.stop();
      tl.to('.loader__logo', { clipPath: 'inset(0 0% 0 0)', duration: 1.3, ease: 'power2.inOut' })
        .to('.loader__line i', { scaleX: 1, duration: 1.3, ease: 'power2.inOut' }, 0)
        .to(loader, { yPercent: -100, duration: 1.1, ease: 'expo.inOut', onComplete: () => { loader.remove(); lenis && lenis.start(); } }, '+=.25');
      try { sessionStorage.setItem(window.INTRO_KEY || 'intro', '1'); } catch (e) {}
    }
    const media = $('[data-hero-media] img');
    if (media) tl.fromTo(media, { scale: 1.22 }, { scale: 1, duration: 2.4, ease: 'expo.out' }, tl.duration() ? '-=.9' : 0);
    const items = $$('[data-intro]');
    tl.fromTo(items, { opacity: 0, y: 34 }, { opacity: 1, y: 0, duration: 1.3, stagger: 0.12 }, '<.25');
    const logo = $('.hero__logo img');
    if (logo) tl.fromTo(logo, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1.8, ease: 'power2.inOut' }, '<');
  };
  /* Parallasse dell'hero allo scroll */
  if (hero) {
    gsap.to('[data-hero-media]', { yPercent: 10, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('[data-hero-content]', { yPercent: -18, opacity: 0.15, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
  }

  /* Nastro infinito, accelera con la velocità di scorrimento */
  $$('[data-marquee]').forEach((m) => {
    const loop = gsap.to(m, { xPercent: -50, duration: 38, ease: 'none', repeat: -1 });
    let speed = 1;
    ScrollTrigger.create({
      trigger: m, start: 'top bottom', end: 'bottom top',
      onUpdate: (self) => {
        const v = Math.min(Math.abs(self.getVelocity()) / 220, 5);
        speed = 1 + v;
        gsap.to(loop, { timeScale: speed * (self.direction === -1 ? -1 : 1), duration: 0.2, overwrite: true, onComplete: () => gsap.to(loop, { timeScale: self.direction === -1 ? -1 : 1, duration: 1.2 }) });
      },
    });
  });

  /* Testo manifesto: le parole si accendono leggendo */
  $$('[data-words]').forEach((el) => {
    el.innerHTML = el.textContent.trim().split(/\s+/).map((w) => `<span class="word">${w}</span>`).join(' ');
    gsap.to($$('.word', el), { opacity: 1, stagger: 0.08, ease: 'none', scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 50%', scrub: 0.6 } });
  });

  /* Elementi che emergono */
  const reveals = $$('[data-reveal]');
  gsap.set(reveals, { opacity: 0, y: 40 });
  ScrollTrigger.batch(reveals, {
    start: 'top 90%',
    onEnter: (batch) => gsap.to(batch, { opacity: 1, y: 0, duration: 1.2, stagger: 0.1, ease, overwrite: true }),
  });

  /* Foto che si aprono */
  $$('[data-clip]').forEach((el) => {
    gsap.fromTo(el, { clipPath: 'inset(14% 10% 14% 10% round 28px)' }, {
      clipPath: 'inset(0% 0% 0% 0% round 28px)', duration: 1.6, ease: 'expo.out',
      scrollTrigger: { trigger: el, start: 'top 85%' },
      onComplete: () => gsap.set(el, { clearProps: 'clipPath' }),
    });
  });

  /* Parallasse delle foto */
  $$('[data-speed]').forEach((img) => {
    const s = parseFloat(img.dataset.speed) || 0;
    gsap.fromTo(img, { yPercent: -s }, { yPercent: s, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  /* Linea che si disegna (nastro della danza) */
  $$('[data-draw]').forEach((path) => {
    const len = path.getTotalLength();
    gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
    gsap.to(path, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: path.closest('[data-draw-wrap]') || path, start: 'top 75%', end: 'bottom 40%', scrub: 1 } });
  });

  /* Corsi: su desktop scorrono in orizzontale mentre si scende */
  const mm = gsap.matchMedia();
  if (courses && track && viewport) {
    mm.add('(min-width: 1024px)', () => {
      courses.classList.add('is-pinned');
      const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
      const tween = gsap.to(track, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: {
          trigger: courses.querySelector('.courses__inner'), start: 'center center', end: () => '+=' + dist(),
          pin: true, scrub: 0.8, invalidateOnRefresh: true, anticipatePin: 1,
          onUpdate: (self) => setBar(0.12 + self.progress * 0.88),
        },
      });
      return () => { courses.classList.remove('is-pinned'); tween.scrollTrigger && tween.scrollTrigger.kill(); gsap.set(track, { clearProps: 'x' }); };
    });
  }

  /* Titoli: le righe salgono da una maschera (dopo il caricamento dei font) */
  const splitTitles = () => {
    if (!window.SplitText) return;
    $$('[data-split]').forEach((el) => {
      const split = SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'split-line' });
      gsap.from(split.lines, { yPercent: 110, duration: 1.3, stagger: 0.12, ease: 'power4.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
    });
  };

  const start = () => { intro(); splitTitles(); ScrollTrigger.refresh(); };
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(start);
  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
