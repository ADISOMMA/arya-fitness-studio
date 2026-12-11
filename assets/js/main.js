const menu = document.querySelector("[data-menu]");

if (menu) {
  const toggle = menu.querySelector("summary");

  menu.addEventListener("click", (event) => {
    const link = event.target.closest("a[href]");
    if (!link) return;

    menu.open = false;
    if (link.pathname !== location.pathname || link.search !== location.search) return;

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

function drawTransition(context, width, height, phase, colors) {
  function drawCurve(offset, fill) {
    context.beginPath();
    for (let point = 0; point <= 72; point++) {
      const t = point / 72;
      const x = t * width;
      const y = height * (offset + .19 * Math.sin(t * 5.2 + phase) + .09 * Math.sin(t * 9.3 - phase * .55));
      if (point === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }

    if (fill) {
      context.lineTo(width, height + 1);
      context.lineTo(0, height + 1);
      context.closePath();
      context.fillStyle = fill;
      context.fill();
    } else {
      context.strokeStyle = colors.ink;
      context.lineWidth = Math.max(1, height * .013);
      context.stroke();
    }
  }

  drawCurve(.37, colors.wash);
  drawCurve(.55, colors.fill);
  drawCurve(.30);
}

const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
const transitions = [...document.querySelectorAll("[data-flow]")].flatMap((element, index) => {
  const canvas = element.querySelector("canvas");
  const context = canvas.getContext("2d");
  if (!context) return [];

  const style = getComputedStyle(element);
  return [{
    element, canvas, context, index,
    colors: {
      fill: style.getPropertyValue("--flow-to").trim(),
      wash: style.getPropertyValue("--flow-wash").trim(),
      ink: style.getPropertyValue("--flow-ink").trim()
    }
  }];
});

let transitionFrame = 0;

function updateTransitions() {
  transitionFrame = 0;
  const scale = Math.min(devicePixelRatio || 1, 2);

  for (const transition of transitions) {
    const { element, canvas, context, colors, index } = transition;
    const { width, height, top } = element.getBoundingClientRect();
    const progress = motionPreference.matches
      ? .5
      : Math.max(0, Math.min(1, (innerHeight - top) / (innerHeight + height)));
    const phase = progress * 3.2 + index * 1.05;
    const pixelWidth = Math.round(width * scale);
    const pixelHeight = Math.round(height * scale);

    if (!pixelWidth || !pixelHeight) continue;
    if (transition.phase === phase && canvas.width === pixelWidth && canvas.height === pixelHeight) continue;

    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    context.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0);
    context.clearRect(0, 0, width, height);
    drawTransition(context, width, height, phase, colors);
    transition.phase = phase;
    element.dataset.ready = "";
  }
}

function scheduleTransitions() {
  if (!transitionFrame) transitionFrame = requestAnimationFrame(updateTransitions);
}

if (transitions.length) {
  addEventListener("scroll", scheduleTransitions, { passive: true });
  addEventListener("resize", scheduleTransitions);
  motionPreference.addEventListener("change", scheduleTransitions);
  document.fonts?.ready.then(scheduleTransitions);
  scheduleTransitions();
}

const courseIndex = document.querySelector(".course-index");

if (courseIndex) {
  const links = courseIndex.querySelectorAll("a");

  function indicateCourse() {
    for (const link of links) {
      if (link.hash === location.hash) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
  }

  addEventListener("hashchange", indicateCourse);
  indicateCourse();
}

const request = document.querySelector("[data-request]");
const callbackForm = document.querySelector("[data-callback-form]");
const callbackEndpoint = "";

if (callbackForm) {
  const courseNames = new Map([
    ["reformer", "Pilates Reformer"],
    ["matwork", "Pilates Matwork"],
    ["flexibility", "Flexibility"],
    ["total-body", "Total Body"],
    ["posturale", "Ginnastica Posturale"]
  ]);
  const courseId = new URLSearchParams(location.search).get("corso");
  const course = courseNames.get(courseId);

  if (course) {
    callbackForm.elements.namedItem("course").value = courseId;
    if (request) {
      request.textContent = `Richiesta per ${course}`;
      request.hidden = false;
    }
    const subject = encodeURIComponent(`Disponibilità per ${course}`);
    const email = document.querySelector("[data-request-email]");
    if (email) email.href = `mailto:info@aryafitnessstudio.com?subject=${subject}`;
  }

  const feedback = callbackForm.querySelector("[data-callback-feedback]");
  const notice = callbackForm.querySelector("[data-callback-note]");
  const nameInput = callbackForm.elements.namedItem("name");
  const submit = callbackForm.querySelector("button[type='submit']");

  nameInput.addEventListener("input", () => nameInput.setCustomValidity(""));

  callbackForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!callbackEndpoint || submit.disabled) return;
    const data = new FormData(callbackForm);
    const name = data.get("name").trim();

    if (!name) {
      nameInput.setCustomValidity("Inserisci nome e cognome.");
      nameInput.reportValidity();
      return;
    }

    data.set("name", name);
    const selectedCourse = courseNames.get(data.get("course"));
    if (selectedCourse) data.set("course", selectedCourse);
    for (const field of ["phone", "course", "message"]) {
      const value = data.get(field).trim();
      if (value) data.set(field, value);
      else data.delete(field);
    }

    submit.disabled = true;
    callbackForm.setAttribute("aria-busy", "true");
    feedback.textContent = "Invio in corso…";

    try {
      const response = await fetch(callbackEndpoint, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: data,
        credentials: "omit"
      });
      const result = await response.json();
      if (!response.ok || result.success !== true) throw new Error("Unconfirmed submission");

      callbackForm.reset();
      if (course) callbackForm.elements.namedItem("course").value = courseId;
      feedback.textContent = "Richiesta ricevuta. Arya ti ricontatterà ai recapiti indicati.";
    } catch {
      feedback.textContent = "L’invio non è stato confermato. Puoi riprovare o contattare Arya via email o telefono.";
    } finally {
      submit.disabled = false;
      callbackForm.removeAttribute("aria-busy");
    }
  });

  if (callbackEndpoint) {
    notice.hidden = true;
    submit.disabled = false;
  }
  callbackForm.hidden = false;
}
