const menu = document.querySelector("[data-menu]");

if (menu) {
  const toggle = menu.querySelector("summary");

  menu.addEventListener("click", (event) => {
    const link = event.target.closest("a[href^='#']");
    if (!link) return;

    menu.open = false;
    const target = document.getElementById(link.hash.slice(1));
    if (target) {
      target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.open) {
      menu.open = false;
      toggle.focus();
    }
  });

  document.addEventListener("click", (event) => {
    if (menu.open && !menu.contains(event.target)) menu.open = false;
  });
}

if (!matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window) {
  const reveal = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (isIntersecting) {
        target.classList.add("has-entered");
        reveal.unobserve(target);
      }
    }
  }, { threshold: 0.12 });

  document.querySelectorAll("[data-reveal]").forEach((item) => reveal.observe(item));
}
