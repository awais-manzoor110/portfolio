(() => {
  "use strict";

  document.getElementById("year").textContent = new Date().getFullYear();

  /* ---------- Theme toggle ---------- */
  const root = document.documentElement;
  const themeToggle = document.getElementById("themeToggle");
  themeToggle.addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("theme", next); } catch {}
  });

  /* ---------- Mobile nav ---------- */
  const navToggle = document.getElementById("navToggle");
  const navLinks = document.getElementById("navLinks");
  navToggle.addEventListener("click", () => {
    const open = navLinks.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", String(open));
  });
  navLinks
    .querySelectorAll("a")
    .forEach((a) =>
      a.addEventListener("click", () => navLinks.classList.remove("open")),
    );

  /* ---------- Show nav brand once the hero photo scrolls out of view ---------- */
  const siteHeader = document.querySelector(".site-header");
  const heroAvatar = document.querySelector(".hero .avatar-ring");
  // href="#top" targets the sticky header itself, which the browser treats as
  // already in view (it's pinned at the viewport top regardless of scroll),
  // so the native anchor jump silently no-ops once you're scrolled down.
  document.querySelectorAll(".brand, .footer-top").forEach((link) =>
    link.addEventListener("click", (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }),
  );
  if (siteHeader && heroAvatar) {
    const brandObserver = new IntersectionObserver(
      ([entry]) => {
        siteHeader.classList.toggle("scrolled", !entry.isIntersecting);
      },
      { rootMargin: "-68px 0px 0px 0px" },
    );
    brandObserver.observe(heroAvatar);
  }

  /* ---------- Active nav link on scroll ---------- */
  const sections = document.querySelectorAll("main section[id]");
  const navAnchors = document.querySelectorAll(".nav-link");
  const navObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const id = entry.target.getAttribute("id");
        const link = document.querySelector(`.nav-link[href="#${id}"]`);
        if (!link) return;
        if (entry.isIntersecting) {
          navAnchors.forEach((a) => a.classList.remove("active"));
          link.classList.add("active");
        }
      });
    },
    { rootMargin: "-45% 0px -50% 0px" },
  );
  sections.forEach((s) => navObserver.observe(s));

  /* ---------- Before/after bars grow once, when they come into view ---------- */
  const impact = document.querySelector(".impact");
  if (impact && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    impact.classList.add("is-pending");
    new IntersectionObserver(
      ([entry], observer) => {
        if (!entry.isIntersecting) return;
        impact.classList.remove("is-pending");
        observer.disconnect();
      },
      { threshold: 0.5 },
    ).observe(impact);
  }

  /* ---------- Local time in Pakistan (the markup falls back to "UTC+5") ---------- */
  const timeEls = document.querySelectorAll(".js-local-time");
  const pkTime = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Karachi",
    hour: "numeric",
    minute: "2-digit",
  });
  function tickTime() {
    const now = pkTime.format(new Date()) + " PKT";
    timeEls.forEach((el) => (el.textContent = now));
  }
  tickTime();
  setInterval(tickTime, 30000);

  /* ---------- Testimonial carousel ---------- */
  const track = document.getElementById("carouselTrack");
  const cards = Array.from(track.children);

  // Navigation is the scrollbar plus drag/swipe — there are no arrows or dots.
  // The snap targets are still needed so autoplay advances card-by-card and a
  // released drag settles on a card edge instead of mid-card.
  //
  // activeIndex is the single source of truth for autoplay — never re-derived
  // from track.scrollLeft, since that read can lag or misreport while a
  // smooth-scroll animation is still in flight.
  let activeIndex = 0;
  let snapTargets = [];

  // Trailing cards near the end can't scroll to a "start"-aligned position —
  // there's no more content after them to scroll into view. Those cards'
  // clamped offsets collapse onto the same max-scroll value, so we dedupe
  // them into a single reachable target rather than several that all resolve
  // to the same scroll position.
  function computeSnapTargets() {
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    const targets = [];
    cards.forEach((c) => {
      const raw = Math.min(maxScroll, Math.max(0, c.offsetLeft - track.offsetLeft));
      if (targets.length === 0 || raw - targets[targets.length - 1] > 2) {
        targets.push(raw);
      }
    });
    if (targets.length === 0) targets.push(0);
    targets[targets.length - 1] = maxScroll;
    return targets;
  }

  function refreshSnapTargets() {
    snapTargets = computeSnapTargets();
  }

  // The edge fades exist to soften a half-scrolled card. At either extreme
  // there is nothing being cut off, so a fade there is just a vignette.
  const viewport = track.parentElement;
  // The track's own left padding means a rested scrollLeft at the start is 4,
  // not 0, so the check needs slack — but far less than a card width.
  const EDGE_SLACK = 12;
  function refreshEdgeFades() {
    const maxScroll = track.scrollWidth - track.clientWidth;
    viewport.classList.toggle("at-start", track.scrollLeft <= EDGE_SLACK);
    viewport.classList.toggle("at-end", track.scrollLeft >= maxScroll - EDGE_SLACK);
  }

  function goToIndex(i) {
    const clamped = Math.max(0, Math.min(snapTargets.length - 1, i));
    activeIndex = clamped;
    track.scrollTo({ left: snapTargets[clamped], behavior: "smooth" });
  }

  // keep activeIndex honest when the user drags, swipes or uses the scrollbar
  function nearestIndex() {
    const scrollLeft = track.scrollLeft;
    let closest = 0, min = Infinity;
    snapTargets.forEach((t, i) => {
      const d = Math.abs(t - scrollLeft);
      if (d < min) { min = d; closest = i; }
    });
    return closest;
  }

  refreshSnapTargets();
  refreshEdgeFades();

  // "Read more" only appears when the clamped quote actually overflows —
  // measured post-layout rather than guessed from character count, so it
  // stays correct across font loads, zoom levels and the mobile breakpoint.
  function refreshMoreButtons() {
    cards.forEach((card) => {
      if (card.classList.contains("expanded")) return;
      const p = card.querySelector(".t-body p");
      const btn = card.querySelector(".t-more");
      if (!p || !btn) return;
      btn.hidden = p.scrollHeight - p.clientHeight <= 2;
    });
  }
  cards.forEach((card) => {
    const btn = card.querySelector(".t-more");
    if (!btn) return;
    btn.addEventListener("click", () => {
      const expanded = card.classList.toggle("expanded");
      btn.textContent = expanded ? "Show less" : "Read more";
      btn.setAttribute("aria-expanded", String(expanded));
    });
  });
  refreshMoreButtons();
  window.addEventListener("load", refreshMoreButtons);
  let moreResizeTimeout;
  window.addEventListener("resize", () => {
    clearTimeout(moreResizeTimeout);
    moreResizeTimeout = setTimeout(refreshMoreButtons, 200);
  });

  let scrollTimeout;
  track.addEventListener("scroll", () => {
    clearTimeout(scrollTimeout);
    refreshEdgeFades();
    scrollTimeout = setTimeout(() => {
      activeIndex = nearestIndex();
    }, 120);
  });

  let resizeTimeout;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
      const prevIndex = activeIndex;
      refreshSnapTargets();
      refreshEdgeFades();
      activeIndex = Math.min(prevIndex, snapTargets.length - 1);
    }, 200);
  });

  // gentle autoplay, pauses on hover/touch
  let autoplay = setInterval(() => {
    goToIndex((activeIndex + 1) % snapTargets.length);
  }, 5500);
  ["mouseenter", "touchstart"].forEach((evt) =>
    track.addEventListener(evt, () => clearInterval(autoplay), {
      passive: true,
    }),
  );

  // drag-to-scroll via Pointer Events, unifies mouse + touch + pen
  let pointerDown = false;
  let dragStartX = 0;
  let dragStartScroll = 0;
  let dragMoved = false;
  let capturedPointerId = null;

  track.addEventListener("pointerdown", (e) => {
    if (e.button !== undefined && e.button !== 0) return; // primary button/touch only
    pointerDown = true;
    dragMoved = false;
    dragStartX = e.clientX;
    dragStartScroll = track.scrollLeft;
    clearInterval(autoplay);
  });

  track.addEventListener("pointermove", (e) => {
    if (!pointerDown) return;
    const dx = e.clientX - dragStartX;
    // Capture is deferred until the pointer actually travels: capturing on
    // pointerdown retargets the subsequent click to the track, so buttons
    // inside a card (e.g. "Read more") would never receive their own click.
    if (!dragMoved && Math.abs(dx) > 4) {
      dragMoved = true;
      track.classList.add("dragging");
      track.setPointerCapture(e.pointerId);
      capturedPointerId = e.pointerId;
    }
    if (!dragMoved) return;
    track.scrollLeft = dragStartScroll - dx;
  });

  function endDrag() {
    if (!pointerDown) return;
    pointerDown = false;
    if (capturedPointerId !== null && track.hasPointerCapture(capturedPointerId)) {
      track.releasePointerCapture(capturedPointerId);
    }
    capturedPointerId = null;
    track.classList.remove("dragging");
    if (dragMoved) goToIndex(nearestIndex());
  }
  track.addEventListener("pointerup", endDrag);
  track.addEventListener("pointercancel", endDrag);

  // suppress the click that follows a drag so it doesn't land on a card link
  track.addEventListener(
    "click",
    (e) => {
      if (dragMoved) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    true,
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
  openTriggers.forEach((btn) => btn.addEventListener("click", openModal));
  modalClose.addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("open")) closeModal();
  });

  function encodeForm(data) {
    return Object.keys(data)
      .map((k) => encodeURIComponent(k) + "=" + encodeURIComponent(data[k]))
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
      .then((res) => {
        if (!res.ok) throw new Error("Form submission failed: " + res.status);
        modalStatus.textContent =
          "✓ hears about your project: passed. I'll reply within one business day.";
        modalStatus.className = "modal-status ok";
        contactForm.reset();
        setTimeout(closeModal, 1800);
      })
      .catch(() => {
        modalStatus.textContent =
          "Something went wrong. Please email me directly instead.";
        modalStatus.className = "modal-status err";
      })
      .finally(() => {
        modalSubmit.disabled = false;
      });
  });

})();
