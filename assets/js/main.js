// Menu mobile, header al scroll, pulsante "Chiama" su mobile.
(() => {
  const header = document.querySelector('[data-header]');
  const burger = document.querySelector('[data-burger]');
  const menu = document.querySelector('[data-menu]');
  const hero = document.querySelector('[data-hero]');
  const fab = document.querySelector('[data-fab]');
  const label = burger && burger.querySelector('.sr-only');

  // Header: sfondo quando si lascia l'apertura
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 24);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // Menu mobile
  const setMenu = (open) => {
    burger.setAttribute('aria-expanded', String(open));
    menu.classList.toggle('is-open', open);
    header.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);
    document.documentElement.style.overflow = open ? 'hidden' : '';
    if (label) label.textContent = open ? 'Chiudi il menu' : 'Apri il menu';
    if (open) menu.querySelector('a').focus();
  };
  if (burger && menu) {
    burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menu.classList.contains('is-open')) { setMenu(false); burger.focus(); }
    });
    // Se si passa a desktop con il menu aperto
    window.matchMedia('(min-width: 900px)').addEventListener('change', (mq) => { if (mq.matches) setMenu(false); });
  }

  // Pulsante "Chiama": compare dopo l'apertura
  if (hero && fab && 'IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => fab.classList.toggle('is-visible', !entry.isIntersecting), {
      threshold: 0.15,
    }).observe(hero);
  }

  const year = document.querySelector('[data-year]');
  if (year) year.textContent = new Date().getFullYear();
})();
