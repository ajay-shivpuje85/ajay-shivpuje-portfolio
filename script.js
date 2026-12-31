// Small, dependency-free interactions for navigation, motion, and the demo contact form.
(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const loader = document.querySelector(".page-loader");
  const header = document.querySelector(".site-header");
  const menuToggle = document.querySelector(".menu-toggle");
  const navLinks = document.querySelector(".nav-links");
  const backToTop = document.querySelector(".back-to-top");

  const dismissLoader = () => window.setTimeout(() => loader?.classList.add("is-done"), 280);
  if (document.readyState === "complete") dismissLoader();
  else window.addEventListener("load", dismissLoader, { once: true });

  document.querySelector("#current-year").textContent = String(new Date().getFullYear());

  // Keep the mobile menu keyboard-friendly and close it after navigating.
  const closeMenu = () => {
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation");
    navLinks.classList.remove("is-open");
  };
  menuToggle.addEventListener("click", () => {
    const expanded = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!expanded));
    menuToggle.setAttribute("aria-label", expanded ? "Open navigation" : "Close navigation");
    navLinks.classList.toggle("is-open", !expanded);
  });
  navLinks.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
      closeMenu();
      menuToggle.focus();
    }
  });

  // Reveal sections only as they approach the viewport.
  const revealItems = document.querySelectorAll(".reveal");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  } else {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealItems.forEach((item) => revealObserver.observe(item));
  }

  // Sync the active navigation item with the section in view.
  const sectionLinks = [...document.querySelectorAll(".nav-link[href^='#']")];
  const trackedSections = sectionLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);
  const setActiveLink = (id) => {
    sectionLinks.forEach((link) => {
      const active = link.getAttribute("href") === `#${id}`;
      link.classList.toggle("active", active);
      if (active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  };
  if ("IntersectionObserver" in window) {
    const sectionObserver = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) setActiveLink(visible.target.id);
    }, { rootMargin: "-25% 0px -60% 0px", threshold: [0, .1, .3] });
    trackedSections.forEach((section) => sectionObserver.observe(section));
  }

  const updateScrollDecorations = () => {
    const scrolled = window.scrollY > 24;
    header.classList.toggle("scrolled", scrolled);
    backToTop.classList.toggle("visible", window.scrollY > 500);
  };
  window.addEventListener("scroll", updateScrollDecorations, { passive: true });
  updateScrollDecorations();

  // Cycle through a few roles without moving the surrounding layout.
  const typedText = document.querySelector(".typed-text");
  if (!reduceMotion && typedText) {
    const roles = ["Web Developer", "Programmer", "IoT Enthusiast", "AI Explorer"];
    let roleIndex = 0;
    let characterIndex = roles[0].length;
    let deleting = true;
    const typeNext = () => {
      const role = roles[roleIndex];
      characterIndex += deleting ? -1 : 1;
      typedText.textContent = role.slice(0, characterIndex);
      let delay = deleting ? 55 : 95;
      if (deleting && characterIndex === 0) {
        deleting = false;
        roleIndex = (roleIndex + 1) % roles.length;
        delay = 260;
      } else if (!deleting && characterIndex === roles[roleIndex].length) {
        deleting = true;
        delay = 1450;
      }
      window.setTimeout(typeNext, delay);
    };
    window.setTimeout(typeNext, 1800);
  }

  // Desktop-only cursor; native cursors and touch interaction remain untouched.
  const cursor = document.querySelector(".custom-cursor");
  const cursorGlow = document.querySelector(".cursor-glow");
  if (window.matchMedia("(pointer: fine)").matches && !reduceMotion) {
    let frameRequested = false;
    let pointerX = 0;
    let pointerY = 0;
    document.addEventListener("pointermove", (event) => {
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (frameRequested) return;
      frameRequested = true;
      requestAnimationFrame(() => {
        cursor.style.left = `${pointerX}px`;
        cursor.style.top = `${pointerY}px`;
        cursorGlow.style.left = `${pointerX}px`;
        cursorGlow.style.top = `${pointerY}px`;
        cursor.classList.add("cursor-visible");
        frameRequested = false;
      });
    }, { passive: true });
    document.addEventListener("pointerleave", () => cursor.classList.remove("cursor-visible"));
    document.querySelectorAll("a, button, input, textarea, .project-card").forEach((element) => {
      element.addEventListener("pointerenter", () => cursor.classList.add("cursor-hover"));
      element.addEventListener("pointerleave", () => cursor.classList.remove("cursor-hover"));
    });
  }

  // Validate locally, but never imply that a message was transmitted.
  const contactForm = document.querySelector("#contact-form");
  const formStatus = document.querySelector("#form-status");
  const fields = [
    { name: "name", error: "name-error", message: "Enter your name (at least 2 characters).", test: (value) => value.trim().length >= 2 },
    { name: "email", error: "email-error", message: "Enter a valid email address.", test: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) },
    { name: "subject", error: "subject-error", message: "Add a subject (at least 3 characters).", test: (value) => value.trim().length >= 3 },
    { name: "message", error: "message-error", message: "Write a message of at least 10 characters.", test: (value) => value.trim().length >= 10 },
  ];
  contactForm.addEventListener("submit", (event) => {
    event.preventDefault();
    let firstInvalid = null;
    fields.forEach((field) => {
      const input = contactForm.elements.namedItem(field.name);
      const error = document.getElementById(field.error);
      const valid = field.test(input.value);
      input.setAttribute("aria-invalid", String(!valid));
      error.textContent = valid ? "" : field.message;
      if (!valid && !firstInvalid) firstInvalid = input;
    });
    formStatus.classList.toggle("is-invalid", Boolean(firstInvalid));
    formStatus.classList.toggle("is-valid", !firstInvalid);
    if (firstInvalid) {
      formStatus.textContent = "Please correct the highlighted fields. Demo mode — nothing has been sent.";
      firstInvalid.focus();
      return;
    }
    formStatus.textContent = "Your details look good. This is demo mode, so your message has not been sent. Please connect a backend or email service to enable delivery.";
  });
  fields.forEach((field) => {
    const input = contactForm.elements.namedItem(field.name);
    input.addEventListener("input", () => {
      if (input.getAttribute("aria-invalid") !== "true") return;
      const valid = field.test(input.value);
      input.setAttribute("aria-invalid", String(!valid));
      document.getElementById(field.error).textContent = valid ? "" : field.message;
    });
  });
})();
