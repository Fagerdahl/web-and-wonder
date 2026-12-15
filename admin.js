// ======================================================
// WEB & WONDER
// ADMINISTRATION
// ======================================================


// ======================================================
// 01. API CONFIGURATION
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

const normalizeText = (value) =>
  String(value ?? "")
    .toLocaleLowerCase("sv-SE")
    .normalize("NFC")
    .trim();


// ======================================================
// 03. DOM ELEMENTS
// ======================================================

const loginSection = $("[data-admin-login]");

const reviewsSection = $("[data-admin-reviews]");

const loginForm = $("[data-login-form]");

const usernameInput = $("#admin-username");

const passwordInput = $("#admin-password");

const passwordToggle = $("[data-password-toggle]");

const message = $("[data-admin-message]");

const reviewList = $("[data-review-list]");

const reviewCount = $("[data-review-count]");

const logoutButton = $("[data-logout]");

const searchInput = $("[data-admin-search]");

const searchResult = $("[data-search-result]");

const emptyState = $("[data-search-empty]");

const clearSearchButton = $("[data-clear-search]");

const loginButton = loginForm?.querySelector(
  'button[type="submit"]'
);


// ======================================================
// 04. APPLICATION STATE
// ======================================================

let allReviews = [];

let activeFilter = "all";

let activeSort = "newest";

let notificationTimeout = null;

let isUpdating = false;

let sessionVersion = 0;


// ======================================================
// 05. API REQUESTS
// ======================================================

const request = async (path, options = {}) => {
  const response = await fetch(
    `${API_BASE_URL}${path}`,
    {
      ...options,

      credentials: "include",

      headers: {
        Accept: "application/json",

        ...options.headers,
      },
    }
  );

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get(
    "content-type"
  );

  const result = contentType?.includes("application/json")
    ? await response.json()
    : null;

  if (!response.ok) {
    const error = new Error(
      result?.message ?? "Något gick fel."
    );

    error.status = response.status;

    throw error;
  }

  return result;
};


// ======================================================
// 06. DATE FORMATTING
// ======================================================

const formatDate = (dateString) => {
  if (!dateString) return "Datum saknas";

  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) {
    return "Datum saknas";
  }

  return new Intl.DateTimeFormat("sv-SE", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
};

const getTimestamp = (dateString) => {
  const timestamp = new Date(dateString).getTime();

  return Number.isNaN(timestamp) ? 0 : timestamp;
};


// ======================================================
// 07. LOGIN MESSAGES
// ======================================================

const setMessage = (text, type = "error") => {
  if (!message) return;

  message.textContent = text;

  message.classList.remove(
    "success",
    "error"
  );

  if (text) {
    message.classList.add(type);
  }
};


// ======================================================
// 08. NOTIFICATIONS
// ======================================================

const notification = document.createElement("div");

notification.className = "admin-notification";

notification.setAttribute("role", "status");

notification.setAttribute("aria-live", "polite");

notification.hidden = true;

document.body.append(notification);

const showNotification = (
  text,
  type = "success"
) => {
  clearTimeout(notificationTimeout);

  notification.textContent = text;

  notification.className =
    `admin-notification ${type}`;

  notification.hidden = false;

  notificationTimeout = setTimeout(() => {
    notification.hidden = true;
  }, 4000);
};


// ======================================================
// 09. UI STATE
// ======================================================

const showLogin = () => {
  sessionVersion += 1;

  allReviews = [];

  activeFilter = "all";

  activeSort = "newest";

  if (loginSection) {
    loginSection.hidden = false;
  }

  if (reviewsSection) {
    reviewsSection.hidden = true;
  }

  if (reviewList) {
    reviewList.replaceChildren();
  }

  if (reviewCount) {
    reviewCount.textContent = "";
  }

  if (searchInput) {
    searchInput.value = "";
  }

  if (searchResult) {
    searchResult.hidden = true;
  }

  if (emptyState) {
    emptyState.hidden = true;
  }

  if (passwordInput) {
    passwordInput.value = "";
  }

  if (sortSelect) {
    sortSelect.value = "newest";
  }

  notification.hidden = true;

  setPasswordVisibility(false);

  updateStatistics();
};

const showReviews = () => {
  if (loginSection) {
    loginSection.hidden = true;
  }

  if (reviewsSection) {
    reviewsSection.hidden = false;
  }

  setMessage("");
};


// ======================================================
// 10. PASSWORD VISIBILITY
// ======================================================

const setPasswordVisibility = (visible) => {
  if (!passwordInput || !passwordToggle) return;

  passwordInput.type = visible
    ? "text"
    : "password";

  passwordToggle.textContent = visible
    ? "Dölj"
    : "Visa";

  passwordToggle.setAttribute(
    "aria-pressed",
    String(visible)
  );

  passwordToggle.setAttribute(
    "aria-label",
    visible
      ? "Dölj lösenord"
      : "Visa lösenord"
  );
};

passwordToggle?.addEventListener("click", () => {
  setPasswordVisibility(
    passwordInput?.type === "password"
  );
});


// ======================================================
// 11. DASHBOARD STATISTICS
// ======================================================

const statistics = document.createElement("div");

statistics.className = "admin-statistics";

statistics.setAttribute(
  "aria-label",
  "Filtrera omdömen"
);

statistics.innerHTML = `

  <button
    type="button"
    class="admin-stat-card all active"
    data-filter="all"
    aria-pressed="true"
  >

    <span class="admin-stat-label">
      Alla omdömen
    </span>

    <strong data-stat-total>
      0
    </strong>

    <span class="admin-stat-description">
      Totalt mottagna
    </span>

  </button>


  <button
    type="button"
    class="admin-stat-card pending"
    data-filter="pending"
    aria-pressed="false"
  >

    <span class="admin-stat-label">
      Väntar
    </span>

    <strong data-stat-pending>
      0
    </strong>

    <span class="admin-stat-description">
      Ej publicerade
    </span>

  </button>


  <button
    type="button"
    class="admin-stat-card approved"
    data-filter="approved"
    aria-pressed="false"
  >

    <span class="admin-stat-label">
      Publicerade
    </span>

    <strong data-stat-approved>
      0
    </strong>

    <span class="admin-stat-description">
      Godkända omdömen
    </span>

  </button>

`;

const overview = $(".admin-overview");

const toolbar = $(".admin-toolbar");

if (overview) {
  overview.before(statistics);
} else {
  toolbar?.before(statistics);
}

const totalCount = $(
  "[data-stat-total]",
  statistics
);

const pendingCount = $(
  "[data-stat-pending]",
  statistics
);

const approvedCount = $(
  "[data-stat-approved]",
  statistics
);

const updateStatistics = () => {
  const total = allReviews.length;

  const approved = allReviews.filter(
    (review) => review.approved
  ).length;

  const pending = total - approved;

  totalCount.textContent = total;

  pendingCount.textContent = pending;

  approvedCount.textContent = approved;

  if (reviewCount) {
    reviewCount.textContent =
      pending === 0
        ? "Alla omdömen är hanterade."
        : `${pending} omdömen är inte publicerade.`;
  }

  $$("[data-filter]", statistics).forEach(
    (button) => {
      const isActive =
        button.dataset.filter === activeFilter;

      button.classList.toggle(
        "active",
        isActive
      );

      button.setAttribute(
        "aria-pressed",
        String(isActive)
      );
    }
  );
};


// ======================================================
// 12. SORTING
// ======================================================

const sortWrapper = document.createElement("div");

sortWrapper.className = "admin-sort";

sortWrapper.innerHTML = `

  <label for="admin-sort">
    Sortera efter
  </label>

  <select id="admin-sort">

    <option value="newest">
      Nyaste först
    </option>

    <option value="oldest">
      Äldsta först
    </option>

    <option value="name">
      Namn A–Ö
    </option>

    <option value="pending">
      Ej publicerade först
    </option>

  </select>

`;

toolbar?.append(sortWrapper);

const sortSelect = $("#admin-sort", sortWrapper);

sortSelect?.addEventListener("change", () => {
  activeSort = sortSelect.value;

  renderReviews();
});


// ======================================================
// 13. FILTER & SEARCH
// ======================================================

const getFilteredReviews = () => {
  const searchTerm = normalizeText(
    searchInput?.value
  );

  const filteredReviews = allReviews.filter(
    (review) => {

      const searchableContent = normalizeText(
        [
          review.name,
          review.email,
          review.role,
          review.company,
          review.quote,
        ]
          .filter(Boolean)
          .join(" ")
      );

      const matchesSearch =
        !searchTerm ||
        searchableContent.includes(searchTerm);

      const matchesFilter =
        activeFilter === "all" ||
        (
          activeFilter === "pending" &&
          !review.approved
        ) ||
        (
          activeFilter === "approved" &&
          review.approved
        );

      return matchesSearch && matchesFilter;
    }
  );

  filteredReviews.sort((a, b) => {

    if (activeSort === "oldest") {
      return (
        getTimestamp(a.createdAt) -
        getTimestamp(b.createdAt)
      );
    }

    if (activeSort === "name") {
      return String(a.name ?? "").localeCompare(
        String(b.name ?? ""),
        "sv",
        {
          sensitivity: "base",
        }
      );
    }

    if (activeSort === "pending") {
      return (
        Number(Boolean(a.approved)) -
        Number(Boolean(b.approved)) ||
        getTimestamp(b.createdAt) -
        getTimestamp(a.createdAt)
      );
    }

    return (
      getTimestamp(b.createdAt) -
      getTimestamp(a.createdAt)
    );
  });

  return filteredReviews;
};


// ======================================================
// 14. STATISTICS BUTTONS
// ======================================================

statistics.addEventListener("click", (event) => {
  const button = event.target.closest(
    "[data-filter]"
  );

  if (!button) return;

  activeFilter = button.dataset.filter;

  renderReviews();
});


// ======================================================
// 15. LIVE SEARCH
// ======================================================

searchInput?.addEventListener("input", () => {
  renderReviews();
});

searchInput?.addEventListener(
  "keydown",
  (event) => {
    if (event.key !== "Escape") return;

    searchInput.value = "";

    renderReviews();
  }
);

const resetFilters = () => {
  activeFilter = "all";

  activeSort = "newest";

  if (searchInput) {
    searchInput.value = "";
  }

  if (sortSelect) {
    sortSelect.value = "newest";
  }

  renderReviews();
};

clearSearchButton?.addEventListener(
  "click",
  () => {
    resetFilters();

    searchInput?.focus();
  }
);


// ======================================================
// 16. RENDER REVIEWS
// ======================================================

const renderReviews = () => {
  if (!reviewList) return;

  const reviews = getFilteredReviews();

  updateStatistics();

  if (searchResult) {
    searchResult.hidden = false;

    searchResult.textContent =
      `Visar ${reviews.length} av ${allReviews.length} omdömen`;
  }

  if (emptyState) {
    emptyState.hidden =
      reviews.length > 0 ||
      allReviews.length === 0;
  }

  // NO REVIEWS

  if (allReviews.length === 0) {
    reviewList.innerHTML = `

      <div class="admin-empty-state">

        <h3>
          Inga omdömen ännu
        </h3>

        <p>
          Här visas nya omdömen när någon
          har skickat in sin upplevelse.
        </p>

      </div>

    `;

    return;
  }

  // NO SEARCH RESULTS

  if (reviews.length === 0) {
    reviewList.innerHTML = emptyState
      ? ""
      : `
        <div class="admin-empty-state">
          Inga omdömen matchar ditt urval.
        </div>
      `;

    return;
  }

  // REVIEW CARDS

  reviewList.innerHTML = reviews
    .map((review) => {

      const statusClass = review.approved
        ? "approved"
        : "pending";

      const statusText = review.approved
        ? "Publicerad"
        : "Ej publicerad";

      const roleCompany = [
        review.role,
        review.company,
      ]
        .filter(Boolean)
        .join(" · ");

      const reviewAction = review.approved

        ? `
          <button
            type="button"
            class="button ghost"
            data-action="unapprove"
          >
            Avpublicera
          </button>
        `

        : `
          <button
            type="button"
            class="button primary"
            data-action="approve"
          >
            Godkänn &amp; publicera
          </button>
        `;

      return `

        <article
          class="admin-review-card ${statusClass}"
          data-review-id="${escapeHtml(review.id)}"
        >

          <div class="admin-review-card-header">

            <div class="admin-review-person">

              <span
                class="review-status ${statusClass}"
              >
                ${statusText}
              </span>

              <h3>
                ${escapeHtml(review.name)}
              </h3>

              ${
                roleCompany
                  ? `
                    <p class="admin-review-role">
                      ${escapeHtml(roleCompany)}
                    </p>
                  `
                  : ""
              }

            </div>

            <time class="admin-review-date">
              ${escapeHtml(formatDate(review.createdAt))}
            </time>

          </div>


          <blockquote>“${escapeHtml(review.quote)}”</blockquote>


          ${
            review.email
              ? `
                <div class="admin-review-email">

                  <a
                    href="mailto:${escapeHtml(
                      encodeURIComponent(review.email)
                    )}"
                  >
                    ${escapeHtml(review.email)}
                  </a>

                  <button
                    type="button"
                    class="admin-copy-email"
                    data-action="copy"
                  >
                    Kopiera
                  </button>

                </div>
              `
              : ""
          }


          <div class="admin-review-actions">

            ${reviewAction}

            <button
              type="button"
              class="button danger"
              data-action="delete"
            >
              Radera
            </button>

          </div>

        </article>

      `;
    })
    .join("");

  if (isUpdating) {
    $$("[data-action]", reviewList).forEach(
      (button) => {
        button.disabled = true;
      }
    );
  }
};


// ======================================================
// 17. LOAD REVIEWS
// ======================================================

const loadReviews = async () => {
  const version = sessionVersion;

  const reviews = await request(
    "/api/admin/reviews"
  );

  if (version !== sessionVersion) {
    return false;
  }

  if (!Array.isArray(reviews)) {
    throw new Error(
      "Servern returnerade ett oväntat svar."
    );
  }

  allReviews = reviews;

  renderReviews();

  showReviews();

  return true;
};


// ======================================================
// 18. SESSION MANAGEMENT
// ======================================================

const handleSessionError = (error) => {
  if (
    error.status === 401 ||
    error.status === 403
  ) {
    showLogin();

    setMessage(
      "Din session har gått ut. Logga in igen."
    );

    return true;
  }

  return false;
};

const checkSession = async () => {
  const version = sessionVersion;

  if (loginButton) {
    loginButton.disabled = true;
  }

  try {
    await request("/api/admin/me");

    if (version !== sessionVersion) return;

    await loadReviews();

  } catch (error) {

    if (version !== sessionVersion) return;

    showLogin();

    if (
      error.status !== 401 &&
      error.status !== 403
    ) {
      setMessage(
        "Kunde inte kontrollera sessionen. Försök igen."
      );
    }

  } finally {

    if (loginButton) {
      loginButton.disabled = false;
    }
  }
};


// ======================================================
// 19. LOGIN
// ======================================================

loginForm?.addEventListener(
  "submit",
  async (event) => {
    event.preventDefault();

    const username =
      usernameInput?.value.trim() ?? "";

    const password =
      passwordInput?.value ?? "";

    if (!username || !password) {
      setMessage(
        "Ange användarnamn och lösenord."
      );

      return;
    }

    setPasswordVisibility(false);

    try {
      if (loginButton) {
        loginButton.disabled = true;

        loginButton.textContent =
          "Loggar in...";
      }

      setMessage("");

      await request(
        "/api/admin/login",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            username,
            password,
          }),
        }
      );

      if (passwordInput) {
        passwordInput.value = "";
      }

      await loadReviews();

      showNotification(
        "Välkommen tillbaka!"
      );

    } catch (error) {

      console.error(error);

      setMessage(
        error.message ??
          "Kunde inte logga in."
      );

    } finally {

      if (loginButton) {
        loginButton.disabled = false;

        loginButton.textContent =
          "Logga in";
      }
    }
  }
);


// ======================================================
// 20. COPY EMAIL
// ======================================================

const copyEmail = async (email) => {
  if (!email) return;

  try {
    await navigator.clipboard.writeText(email);

    showNotification(
      "E-postadressen har kopierats."
    );

  } catch {

    showNotification(
      "Kunde inte kopiera adressen. Markera den manuellt.",
      "error"
    );
  }
};


// ======================================================
// 21. REVIEW ACTIONS
// ======================================================

reviewList?.addEventListener(
  "click",
  async (event) => {

    const button = event.target.closest(
      "[data-action]"
    );

    if (!button || isUpdating) return;

    const card = button.closest(
      "[data-review-id]"
    );

    if (!card) return;

    const reviewId = card.dataset.reviewId;

    const action = button.dataset.action;

    if (!reviewId || !action) return;

    const review = allReviews.find(
      (item) => String(item.id) === reviewId
    );

    if (!review) return;

    // COPY EMAIL

    if (action === "copy") {
      await copyEmail(review.email);

      return;
    }

    if (
      !["approve", "unapprove", "delete"].includes(action)
    ) {
      return;
    }

    // CONFIRM DELETE

    if (action === "delete") {
      const confirmed = window.confirm(
        `Vill du verkligen radera omdömet från ${review.name}?\n\n` +
        "Åtgärden går inte att ångra."
      );

      if (!confirmed) return;
    }

    const safeId = encodeURIComponent(reviewId);

    const actionMessages = {
      approve: "Omdömet har publicerats.",
      unapprove: "Omdömet har avpublicerats.",
      delete: "Omdömet har raderats.",
    };

    let actionCompleted = false;

    try {
      isUpdating = true;

      if (logoutButton) {
        logoutButton.disabled = true;
      }

      $$("[data-action]", reviewList).forEach(
        (actionButton) => {
          actionButton.disabled = true;
        }
      );

      button.textContent = "Arbetar...";

      if (action === "approve") {

        await request(
          `/api/admin/reviews/${safeId}/approve`,
          {
            method: "PATCH",
          }
        );

      } else if (action === "unapprove") {

        await request(
          `/api/admin/reviews/${safeId}/unapprove`,
          {
            method: "PATCH",
          }
        );

      } else if (action === "delete") {

        await request(
          `/api/admin/reviews/${safeId}`,
          {
            method: "DELETE",
          }
        );
      }

      actionCompleted = true;

      // Update local state

      if (action === "delete") {
        allReviews = allReviews.filter(
          (item) => String(item.id) !== reviewId
        );

      } else {

        review.approved = action === "approve";
      }

      renderReviews();

      await loadReviews();

      showNotification(
        actionMessages[action]
      );

    } catch (error) {

      console.error(error);

      if (handleSessionError(error)) {
        return;
      }

      showNotification(
        actionCompleted
          ? "Ändringen sparades men listan kunde inte uppdateras från servern."
          : error.message ?? "Något gick fel.",
        "error"
      );

    } finally {

      isUpdating = false;

      if (logoutButton) {
        logoutButton.disabled = false;
      }

      if (!reviewsSection?.hidden) {
        renderReviews();
      }
    }
  }
);


// ======================================================
// 22. LOGOUT
// ======================================================

logoutButton?.addEventListener(
  "click",
  async () => {
    try {
      logoutButton.disabled = true;

      logoutButton.textContent =
        "Loggar ut...";

      await request(
        "/api/admin/logout",
        {
          method: "POST",
        }
      );

      if (usernameInput) {
        usernameInput.value = "";
      }

      if (passwordInput) {
        passwordInput.value = "";
      }

      showLogin();

      setMessage(
        "Du är utloggad.",
        "success"
      );

      usernameInput?.focus();

    } catch (error) {

      console.error(error);

      if (handleSessionError(error)) {
        return;
      }

      showNotification(
        "Utloggningen kunde inte bekräftas. Försök igen.",
        "error"
      );

    } finally {

      logoutButton.disabled = false;

      logoutButton.textContent =
        "Logga ut";
    }
  }
);


// ======================================================
// 23. START APPLICATION
// ======================================================

checkSession();