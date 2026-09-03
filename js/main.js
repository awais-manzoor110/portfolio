(() => {
  "use strict";

  document.getElementById("year").textContent = new Date().getFullYear();

  /* ---------- Theme toggle ---------- */
  const root = document.documentElement;
  const themeToggle = document.getElementById("themeToggle");
  const savedTheme = localStorage.getItem("theme");
  if (savedTheme) root.setAttribute("data-theme", savedTheme);
  else if (window.matchMedia("(prefers-color-scheme: light)").matches) {
    root.setAttribute("data-theme", "light");
  }
  themeToggle.addEventListener("click", () => {
    const isLight = root.getAttribute("data-theme") === "light";
    const next = isLight ? "dark" : "light";
    root.setAttribute("data-theme", next);
    localStorage.setItem("theme", next);
  });

  /* ---------- Mobile nav ---------- */
  const navToggle = document.getElementById("navToggle");
  const navLinks = document.getElementById("navLinks");
  navToggle.addEventListener("click", () => {
    const open = navLinks.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", String(open));
  });
  navLinks.querySelectorAll("a").forEach(a =>
    a.addEventListener("click", () => navLinks.classList.remove("open"))
  );

  /* ---------- Active nav link on scroll ---------- */
  const sections = document.querySelectorAll("main section[id]");
  const navAnchors = document.querySelectorAll(".nav-link");
  const navObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      const id = entry.target.getAttribute("id");
      const link = document.querySelector(`.nav-link[href="#${id}"]`);
      if (!link) return;
      if (entry.isIntersecting) {
        navAnchors.forEach(a => a.classList.remove("active"));
        link.classList.add("active");
      }
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  sections.forEach(s => navObserver.observe(s));

  /* ---------- Scroll reveal ---------- */
  const revealEls = document.querySelectorAll(".reveal");
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("in-view");
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  revealEls.forEach(el => revealObserver.observe(el));

  /* ---------- Animated stat counters ---------- */
  const stats = document.querySelectorAll(".stat-num");
  const statObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const target = parseFloat(el.dataset.count);
      const suffix = el.dataset.suffix || "";
      const isDecimal = String(target).includes(".");
      const duration = 1400;
      const start = performance.now();
      function tick(now) {
        const p = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        const val = target * eased;
        el.textContent = (isDecimal ? val.toFixed(1) : Math.round(val)) + suffix;
        if (p < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
      statObserver.unobserve(el);
    });
  }, { threshold: 0.5 });
  stats.forEach(el => statObserver.observe(el));

  /* ---------- Skills tabs ---------- */
  const tabBtns = document.querySelectorAll(".tab-btn");
  const tabPanels = document.querySelectorAll(".tab-panel");
  tabBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      tabBtns.forEach(b => b.classList.remove("active"));
      tabPanels.forEach(p => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
    });
  });

  /* ---------- Testimonial carousel ---------- */
  const track = document.getElementById("carouselTrack");
  const dotsWrap = document.getElementById("carDots");
  const cards = Array.from(track.children);
  cards.forEach((_, i) => {
    const dot = document.createElement("span");
    if (i === 0) dot.classList.add("active");
    dot.addEventListener("click", () => scrollToCard(i));
    dotsWrap.appendChild(dot);
  });
  const dots = Array.from(dotsWrap.children);

  function scrollToCard(i) {
    const card = cards[i];
    track.scrollTo({ left: card.offsetLeft - track.offsetLeft, behavior: "smooth" });
  }
  function currentIndex() {
    const scrollLeft = track.scrollLeft;
    let closest = 0, min = Infinity;
    cards.forEach((c, i) => {
      const d = Math.abs(c.offsetLeft - track.offsetLeft - scrollLeft);
      if (d < min) { min = d; closest = i; }
    });
    return closest;
  }
  let scrollTimeout;
  track.addEventListener("scroll", () => {
    clearTimeout(scrollTimeout);
    scrollTimeout = setTimeout(() => {
      const idx = currentIndex();
      dots.forEach((d, i) => d.classList.toggle("active", i === idx));
    }, 80);
  });
  document.getElementById("carPrev").addEventListener("click", () => {
    scrollToCard(Math.max(0, currentIndex() - 1));
  });
  document.getElementById("carNext").addEventListener("click", () => {
    scrollToCard(Math.min(cards.length - 1, currentIndex() + 1));
  });

  // gentle autoplay, pauses on hover/touch
  let autoplay = setInterval(() => {
    const next = (currentIndex() + 1) % cards.length;
    scrollToCard(next);
  }, 5500);
  ["mouseenter", "touchstart"].forEach(evt =>
    track.addEventListener(evt, () => clearInterval(autoplay), { passive: true })
  );

  /* ---------- Copy email ---------- */
  const copyBtn = document.getElementById("copyEmail");
  copyBtn.addEventListener("click", async () => {
    const email = copyBtn.dataset.email;
    try {
      await navigator.clipboard.writeText(email);
      const original = copyBtn.textContent;
      copyBtn.textContent = "Copied!";
      setTimeout(() => (copyBtn.textContent = original), 1800);
    } catch {
      window.location.href = `mailto:${email}`;
    }
  });

  /* ---------- Back to top ---------- */
  const backToTop = document.getElementById("backToTop");
  backToTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  window.addEventListener("scroll", () => {
    backToTop.classList.toggle("visible", window.scrollY > 500);
  }, { passive: true });

  /* ---------- Contact modal ---------- */
  const modal = document.getElementById("contactModal");
  const modalClose = document.getElementById("modalClose");
  const openTriggers = document.querySelectorAll(".js-open-contact");
  const contactForm = document.getElementById("contactForm");
  const modalSubmit = document.getElementById("modalSubmit");
  const modalStatus = document.getElementById("modalStatus");
  let lastFocused = null;

  function openModal() {
    lastFocused = document.activeElement;
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    const firstField = contactForm.querySelector('input[name="name"]');
    if (firstField) firstField.focus();
  }
  function closeModal() {
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    if (lastFocused) lastFocused.focus();
  }
  openTriggers.forEach(btn => btn.addEventListener("click", openModal));
  modalClose.addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("open")) closeModal();
  });

  function encodeForm(data) {
    return Object.keys(data)
      .map(k => encodeURIComponent(k) + "=" + encodeURIComponent(data[k]))
      .join("&");
  }

  contactForm.addEventListener("submit", (e) => {
    e.preventDefault();
    modalSubmit.disabled = true;
    modalStatus.textContent = "Sending…";
    modalStatus.className = "modal-status";

    const data = Object.fromEntries(new FormData(contactForm).entries());
    fetch("/", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: encodeForm(data),
    })
      .then(() => {
        modalStatus.textContent = "Message sent — I'll get back to you soon.";
        modalStatus.className = "modal-status ok";
        contactForm.reset();
        setTimeout(closeModal, 1800);
      })
      .catch(() => {
        modalStatus.textContent = "Something went wrong — please email me directly instead.";
        modalStatus.className = "modal-status err";
      })
      .finally(() => { modalSubmit.disabled = false; });
  });

  /* ---------- Cursor glow ---------- */
  const glow = document.querySelector(".cursor-glow");
  window.addEventListener("pointermove", (e) => {
    glow.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%,-50%)`;
  }, { passive: true });

  /* ---------- Terminal typing effect ---------- */
  const terminalBody = document.getElementById("terminalBody");
  const lines = [
    { text: "$ playwright test --project=chromium --grep @regression", cls: "" },
    { text: "Running 248 tests using 12 workers", cls: "dim" },
    { text: "", cls: "" },
    { text: "  248 passed (1m 42s)", cls: "ok" },
    { text: "", cls: "" },
    { text: "$ echo \"release testing: 2h -> 10min\"", cls: "" },
    { text: "release testing: 2h -> 10min", cls: "dim" },
    { text: "", cls: "" },
    { text: "$ claude run authoring-skill --spec checkout.spec", cls: "" },
    { text: "✓ page-object template matched", cls: "ok" },
    { text: "✓ locator conventions applied", cls: "ok" },
    { text: "✓ 12/12 quality invariants passed", cls: "ok" },
  ];

  function typeTerminal() {
    terminalBody.textContent = "";
    let li = 0, ci = 0;
    const cursor = document.createElement("span");
    cursor.className = "cursor";

    function typeChar() {
      if (li >= lines.length) {
        terminalBody.appendChild(cursor);
        return;
      }
      const line = lines[li];
      if (ci === 0) {
        const lineEl = document.createElement("div");
        if (line.cls) lineEl.className = line.cls;
        lineEl.dataset.idx = li;
        terminalBody.appendChild(lineEl);
      }
      const lineEl = terminalBody.querySelector(`div[data-idx="${li}"]`);
      if (ci < line.text.length) {
        lineEl.textContent = line.text.slice(0, ci + 1);
        ci++;
        setTimeout(typeChar, line.text.startsWith("$") ? 26 : 10);
      } else {
        li++; ci = 0;
        setTimeout(typeChar, line.text === "" ? 60 : 220);
      }
    }
    typeChar();
  }

  const terminalObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        typeTerminal();
        terminalObserver.disconnect();
      }
    });
  }, { threshold: 0.3 });
  terminalObserver.observe(document.querySelector(".hero-terminal"));

})();
