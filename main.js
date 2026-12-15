// ======================================================
// 01. API
// ======================================================

const API_BASE_URL =
  window.location.hostname === "localhost" ||
  window.location.hostname === "127.0.0.1"
    ? "http://localhost:3000"
    : "https://api.webwonder.se";


// ======================================================
// 02. HELPERS
// ======================================================

const $ = (selector, root = document) =>
  root.querySelector(selector);

const $$ = (selector, root = document) =>
  Array.from(root.querySelectorAll(selector));

const escapeHtml = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");


// ======================================================
// 03. TESTIMONIALS
// CAROUSEL & AUTOMATIC SLIDESHOW
// ======================================================

(async () => {
  const track = $(".testimonial-track");
  const dotsWrap = $(".t-dots");
  const prev = $(".t-btn.prev");
  const next = $(".t-btn.next");

  if (!track || !dotsWrap) return;

  let reviews = [];
  let index = 0;
  let intervalId = null;
  let restartTimeoutId = null;

  const AUTO_DELAY = 6000;
  const RESTART_DELAY = 8000;

  // EMPTY STATE

  const showEmptyState = (
    message = "Verifierade omdömen kommer snart."
  ) => {
    track.style.transform = "";

    track.innerHTML = `
      <article class="testimonial-slide active">

        <div class="t-avatar">✨</div>

        <p class="t-quote">
          ${escapeHtml(message)}
        </p>

        <p class="t-name">
          Web &amp; Wonder
        </p>

      </article>
    `;

    dotsWrap.innerHTML = "";

    if (prev) prev.hidden = true;
    if (next) next.hidden = true;
  };

  // LOAD REVIEWS

  const loadReviews = async () => {
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/reviews`
      );

      if (!response.ok) {
        throw new Error(
          "Kunde inte hämta recensionerna."
        );
      }

      const contentType = response.headers.get(
        "content-type"
      );

      if (!contentType?.includes("application/json")) {
        throw new Error(
          "Servern returnerade ett oväntat svar."
        );
      }

      reviews = await response.json();

    } catch (error) {
      console.error(
        "Kunde inte hämta recensioner:",
        error
      );

      showEmptyState(
        "Kunde inte ladda kundomdömen just nu."
      );

      return false;
    }

    return true;
  };

  // BUILD HTML

  const buildMarkup = () => {
    if (reviews.length === 0) {
      showEmptyState();

      return;
    }

    if (prev) {
      prev.hidden = reviews.length <= 1;
    }

    if (next) {
      next.hidden = reviews.length <= 1;
    }

    track.innerHTML = reviews
      .map(
        (review, reviewIndex) => `
          <article
            class="testimonial-slide ${
              reviewIndex === 0 ? "active" : ""
            }"
          >

            <div class="t-avatar">✨</div>

            <p class="t-quote">
              “${escapeHtml(review.quote)}”
            </p>

            <p class="t-name">

              ${escapeHtml(review.name)}

              ${
                review.role || review.company
                  ? ` · ${escapeHtml(
                      [review.role, review.company]
                        .filter(Boolean)
                        .join(", ")
                    )}`
                  : ""
              }

            </p>

          </article>
        `
      )
      .join("");

    dotsWrap.innerHTML = reviews
      .map(
        (_, dotIndex) => `
          <button
            class="t-dot ${
              dotIndex === 0 ? "active" : ""
            }"
            type="button"
            data-index="${dotIndex}"
            aria-label="Visa kundomdöme ${dotIndex + 1}"
            aria-selected="${
              dotIndex === 0 ? "true" : "false"
            }"
          ></button>
        `
      )
      .join("");
  };

  const loaded = await loadReviews();

  if (!loaded) return;

  buildMarkup();

  const slides = $$(".testimonial-slide", track);

  const dots = $$(".t-dot", dotsWrap);

  if (reviews.length === 0) return;

  // RENDER CURRENT SLIDE

  const render = () => {
    track.style.transform =
      `translateX(-${index * 100}%)`;

    slides.forEach((slide, slideIndex) => {
      slide.classList.toggle(
        "active",
        slideIndex === index
      );
    });

    dots.forEach((dot, dotIndex) => {
      const isActive = dotIndex === index;

      dot.classList.toggle("active", isActive);

      dot.setAttribute(
        "aria-selected",
        String(isActive)
      );
    });
  };

  // CHANGE SLIDE

  const setIndex = (nextIndex) => {
    index =
      (nextIndex + slides.length) % slides.length;

    render();
  };

  const step = (direction) => {
    if (slides.length <= 1) return;

    setIndex(index + direction);
  };

  // AUTOMATIC SLIDESHOW

  const stopAuto = () => {
    if (intervalId) {
      clearInterval(intervalId);
    }

    intervalId = null;
  };

  const startAuto = () => {
    stopAuto();

    if (slides.length <= 1) return;

    intervalId = setInterval(
      () => step(1),
      AUTO_DELAY
    );
  };

  const pauseAndRestart = () => {
    stopAuto();

    if (restartTimeoutId) {
      clearTimeout(restartTimeoutId);
    }

    if (slides.length <= 1) return;

    restartTimeoutId = setTimeout(
      startAuto,
      RESTART_DELAY
    );
  };

  // NAVIGATION BUTTONS

  next?.addEventListener("click", () => {
    step(1);

    pauseAndRestart();
  });

  prev?.addEventListener("click", () => {
    step(-1);

    pauseAndRestart();
  });

  // DOT NAVIGATION

  dotsWrap.addEventListener("click", (event) => {
    const target = event.target;

    if (!(target instanceof HTMLButtonElement)) {
      return;
    }

    const nextIndex = Number(target.dataset.index);

    if (Number.isNaN(nextIndex)) return;

    setIndex(nextIndex);

    pauseAndRestart();
  });

  render();

  startAuto();
})();


// ======================================================
// 04. INTERACTIVE SECTIONS
// AI, BILLING, REVIEWS, MOBILE MENU & TECH MODAL
// ======================================================

(() => {

  // ELEMENTS

  const details = $$(
    "details.ai-details, details.billing-details"
  );

  const reviews = $(".review-section");

  const button = $(".review-toggle");

  const panel = $(".review-form-wrapper");

  const menu = $(".main-nav");

  const hamburger = $(".nav-toggle");

  const modal = $("#techModal");

  const trigger = $(".tech-trigger");

  const dialog = modal?.querySelector(
    ".tech-modal-content"
  );

  const closeButton = modal?.querySelector(
    ".tech-modal-close"
  );


  // ====================================================
  // CURRENT STATE
  // ====================================================

  const reviewOpen = () =>
    button?.getAttribute("aria-expanded") === "true";

  const menuOpen = () =>
    menu?.classList.contains("is-open");

  const modalOpen = () =>
    modal?.classList.contains("active");


  // ====================================================
  // REVIEW FORM
  // ====================================================

  const setReview = (open) => {
    if (!button || !panel) return;

    button.setAttribute(
      "aria-expanded",
      String(open)
    );

    button.classList.toggle(
      "is-open",
      open
    );

    panel.hidden = !open;

    if (open) {
      $("#review-name")?.focus({
        preventScroll: true,
      });
    }
  };


  // ====================================================
  // MOBILE NAVIGATION
  // ====================================================

  const setMenu = (open) => {
    if (!menu || !hamburger) return;

    menu.classList.toggle(
      "is-open",
      open
    );

    hamburger.setAttribute(
      "aria-expanded",
      String(open)
    );

    hamburger.setAttribute(
      "aria-label",
      open ? "Stäng meny" : "Öppna meny"
    );
  };


  // ====================================================
  // TECHNICAL STACK MODAL
  // ====================================================

  const setModal = (open) => {
    if (!modal || !dialog) return;

    if (!open) {
      trigger?.focus({
        preventScroll: true,
      });
    }

    modal.classList.toggle(
      "active",
      open
    );

    modal.setAttribute(
      "aria-hidden",
      String(!open)
    );

    if (open) {
      (closeButton ?? dialog).focus();
    }
  };


  // ====================================================
  // REVIEW TOGGLE
  // ====================================================

  button?.addEventListener("click", () => {
    setReview(!reviewOpen());
  });


  // ====================================================
  // MOBILE MENU TOGGLE
  // ====================================================

  hamburger?.addEventListener("click", () => {
    setMenu(!menuOpen());
  });

  // Close menu when a navigation link is selected

  menu?.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
      setMenu(false);
    }
  });


  // ====================================================
  // TECH MODAL EVENTS
  // ====================================================

  trigger?.addEventListener("click", () => {
    setModal(true);
  });

  closeButton?.addEventListener("click", () => {
    setModal(false);
  });

  // Close when clicking outside the dialog

  modal?.addEventListener("click", (event) => {
    if (!dialog?.contains(event.target)) {
      setModal(false);
    }
  });


  // ====================================================
  // CLICK OUTSIDE TO CLOSE
  // ====================================================

  document.addEventListener("click", ({ target }) => {

    // AI & BILLING

    for (const section of details) {
      if (
        section.open &&
        !section.contains(target)
      ) {
        section.open = false;
      }
    }

    // REVIEW FORM

    if (
      reviewOpen() &&
      !reviews?.contains(target)
    ) {
      setReview(false);
    }

    // MOBILE MENU

    if (
      menuOpen() &&
      !menu.contains(target) &&
      !hamburger?.contains(target)
    ) {
      setMenu(false);
    }
  });


  // ====================================================
  // KEYBOARD ACCESSIBILITY
  // ESCAPE & TAB
  // ====================================================

  document.addEventListener("keydown", (event) => {
    if (
      event.defaultPrevented ||
      event.isComposing
    ) {
      return;
    }

    // TECH MODAL

    if (modalOpen()) {

      if (event.key === "Escape") {
        setModal(false);
      }

      // Keep keyboard focus inside the modal

      if (event.key === "Tab") {

        const items = $$(
          "button:not(:disabled), a[href], [tabindex='0']",
          dialog
        );

        const first = items[0] ?? dialog;

        const last = items.at(-1) ?? dialog;

        if (
          document.activeElement ===
            (event.shiftKey ? first : last) ||
          !dialog.contains(document.activeElement)
        ) {
          event.preventDefault();

          (event.shiftKey ? last : first).focus();
        }
      }

      return;
    }

    if (event.key !== "Escape") return;

    // MOBILE MENU

    if (menuOpen()) {

      setMenu(false);

      hamburger?.focus();

    // REVIEW FORM

    } else if (reviewOpen()) {

      setReview(false);

      button.focus();

    // AI & BILLING

    } else {

      const section = details.find(
        (item) => item.open
      );

      if (!section) return;

      section.open = false;

      $("summary", section)?.focus();
    }
  });

})();


// ======================================================
// 05. SUBMIT REVIEW
// ======================================================

(() => {
  const form = $(".review-form");

  const message = $(".review-message");

  const submitButton = $(".review-submit");

  if (!form) return;

  const setMessage = (text, type) => {
    if (!message) return;

    message.textContent = text;

    message.classList.remove(
      "success",
      "error"
    );

    if (type) {
      message.classList.add(type);
    }
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const formData = new FormData(form);

    const review = {
      name: String(
        formData.get("name") ?? ""
      ).trim(),

      email: String(
        formData.get("email") ?? ""
      ).trim(),

      role: String(
        formData.get("role") ?? ""
      ).trim(),

      company: String(
        formData.get("company") ?? ""
      ).trim(),

      quote: String(
        formData.get("quote") ?? ""
      ).trim(),

      website: String(
        formData.get("website") ?? ""
      ).trim(),
    };

    setMessage("");

    // VALIDATION

    if (!review.name) {
      setMessage(
        "Du måste ange ditt namn.",
        "error"
      );

      return;
    }

    if (review.quote.length < 10) {
      setMessage(
        "Recensionen måste innehålla minst 10 tecken.",
        "error"
      );

      return;
    }

    // SEND REVIEW

    try {
      if (submitButton) {
        submitButton.disabled = true;

        submitButton.textContent = "Skickar...";
      }

      const response = await fetch(
        `${API_BASE_URL}/api/reviews`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },

          body: JSON.stringify(review),
        }
      );

      const contentType = response.headers.get(
        "content-type"
      );

      const result =
        contentType?.includes("application/json")
          ? await response.json()
          : null;

      if (!response.ok) {
        throw new Error(
          result?.message ||
            "Recensionen kunde inte skickas."
        );
      }

      if (!result) {
        throw new Error(
          "Servern returnerade ett oväntat svar."
        );
      }

      form.reset();

      setMessage(
        result.message ||
          "Tack! Din recension har skickats och väntar på godkännande.",
        "success"
      );

    } catch (error) {

      console.error(
        "Kunde inte skicka recension:",
        error
      );

      setMessage(
        error instanceof Error
          ? error.message
          : "Något gick fel. Försök igen.",
        "error"
      );

    } finally {

      if (submitButton) {
        submitButton.disabled = false;

        submitButton.textContent =
          "Skicka recension";
      }
    }
  });
})();


// ======================================================
// 06. CONTACT FORM
// FORMSPREE
// ======================================================

(() => {
  const form = $(".contact-form");

  if (!form) return;

  const successMarkup = `
    <p
      style="
        font-family:
          'Playfair Display',
          serif;
      "
    >
      ✅ Tack för ditt meddelande!
      <br />

      /Ronja, Web &amp; Wonder
    </p>
  `;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    try {
      const response = await fetch(
        form.action,
        {
          method: "POST",

          body: new FormData(form),

          headers: {
            Accept: "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error("Form submit failed");
      }

      form.innerHTML = successMarkup;

    } catch {

      alert(
        "Något gick fel. Försök igen senare, eller mejla mig på ronjafagerdahl@gmail.com."
      );
    }
  });
})();


// ======================================================
// 07. SMART HEADER
// Desktop: Reveal on mouse proximity
// Mobile: Reveal on scroll up
// ======================================================

(() => {
  const header = document.querySelector(".site-header");

  const nav = document.querySelector(".main-nav");

  if (!header) return;

  // SETTINGS

  const REVEAL_ZONE = 24;
  const HIDE_DELAY = 600;
  const TOP_THRESHOLD = 40;
  const SCROLL_THRESHOLD = 10;

  // DEVICE DETECTION

  const desktopPointer = window.matchMedia(
    "(hover: hover) and (pointer: fine)"
  );

  // STATE

  let lastScrollY = window.scrollY;

  let hideTimeout = null;

  let pointerInside = false;

  let pointerNearTop = false;

  let keyboardNavigation = false;

  // ====================================================
  // HELPERS
  // ====================================================

  const menuIsOpen = () =>
    nav?.classList.contains("is-open") ?? false;

  const isAtTop = () =>
    window.scrollY <= TOP_THRESHOLD;

  const keyboardFocusInside = () =>
    keyboardNavigation &&
    header.contains(document.activeElement);

  const clearHideTimeout = () => {
    window.clearTimeout(hideTimeout);

    hideTimeout = null;
  };

  // ====================================================
  // SHOW HEADER
  // ====================================================

  const showHeader = () => {
    clearHideTimeout();

    header.classList.remove("is-hidden");
  };

  // ====================================================
  // HIDE HEADER
  // ====================================================

  const hideHeader = () => {
    if (
      isAtTop() ||
      menuIsOpen() ||
      keyboardFocusInside()
    ) {
      return;
    }

    if (
      desktopPointer.matches &&
      (pointerInside || pointerNearTop)
    ) {
      return;
    }

    header.classList.add("is-hidden");
  };

  // ====================================================
  // DELAYED HIDE
  // ====================================================

  const scheduleHide = () => {
    clearHideTimeout();

    hideTimeout = window.setTimeout(() => {
      hideHeader();
    }, HIDE_DELAY);
  };

  // ====================================================
  // DESKTOP — MOUSE POSITION
  // ====================================================

  document.addEventListener(
    "pointermove",
    (event) => {
      if (!desktopPointer.matches) return;

      if (event.pointerType === "touch") return;

      const nearTop =
        event.clientY <= REVEAL_ZONE;

      if (nearTop === pointerNearTop) return;

      pointerNearTop = nearTop;

      if (pointerNearTop) {
        showHeader();

        return;
      }

      if (!pointerInside && !isAtTop()) {
        scheduleHide();
      }
    },
    {
      passive: true,
    }
  );

  // ====================================================
  // POINTER ENTERS HEADER
  // ====================================================

  header.addEventListener("pointerenter", (event) => {
    if (!desktopPointer.matches) return;

    if (event.pointerType === "touch") return;

    pointerInside = true;

    showHeader();
  });

  // ====================================================
  // POINTER LEAVES HEADER
  // ====================================================

  header.addEventListener("pointerleave", (event) => {
    if (!desktopPointer.matches) return;

    if (event.pointerType === "touch") return;

    pointerInside = false;

    pointerNearTop =
      event.clientY >= 0 &&
      event.clientY <= REVEAL_ZONE;

    if (!isAtTop()) {
      scheduleHide();
    }
  });

  // ====================================================
  // POINTER LEAVES BROWSER WINDOW
  // ====================================================

  document.addEventListener("pointerout", (event) => {
    if (event.relatedTarget !== null) return;

    if (!desktopPointer.matches) return;

    pointerInside = false;
    pointerNearTop = false;

    if (!isAtTop()) {
      scheduleHide();
    }
  });

  // ====================================================
  // SCROLL BEHAVIOUR
  // ====================================================

  window.addEventListener(
    "scroll",
    () => {
      const currentY = Math.max(0, window.scrollY);

      const difference = currentY - lastScrollY;

      // Always visible at the top

      if (isAtTop()) {
        showHeader();

        lastScrollY = currentY;

        return;
      }

      // Keep navigation accessible

      if (menuIsOpen() || keyboardFocusInside()) {
        showHeader();

        lastScrollY = currentY;

        return;
      }

      // DESKTOP

      if (desktopPointer.matches) {
        if (
          !pointerInside &&
          !pointerNearTop &&
          hideTimeout === null
        ) {
          hideHeader();
        }

        lastScrollY = currentY;

        return;
      }

      // MOBILE & TOUCH DEVICES

      if (Math.abs(difference) < SCROLL_THRESHOLD) {
        return;
      }

      if (difference > 0) {
        hideHeader();
      } else {
        showHeader();
      }

      lastScrollY = currentY;
    },
    {
      passive: true,
    }
  );

  // ====================================================
  // KEYBOARD ACCESSIBILITY
  // ====================================================

  document.addEventListener("keydown", (event) => {
    if (event.key === "Tab") {
      keyboardNavigation = true;
    }
  });

  document.addEventListener("pointerdown", () => {
    keyboardNavigation = false;
  });

  header.addEventListener("focusin", () => {
    if (keyboardNavigation) {
      showHeader();
    }
  });

  header.addEventListener("focusout", () => {
    if (!desktopPointer.matches) return;

    if (!pointerInside && !isAtTop()) {
      scheduleHide();
    }
  });

  // ====================================================
  // DEVICE CHANGES
  // ====================================================

  desktopPointer.addEventListener("change", () => {
    pointerInside = false;

    pointerNearTop = false;

    lastScrollY = window.scrollY;

    showHeader();

    if (desktopPointer.matches && !isAtTop()) {
      scheduleHide();
    }
  });

  // ====================================================
  // INITIAL STATE
  // ====================================================

  if (isAtTop()) {
    showHeader();
  } else if (desktopPointer.matches) {
    hideHeader();
  }
})();