
/* =====================================
   GAZA HUB - DATABASE CONNECTION
===================================== */

const SUPABASE_URL =
  "https://qmelkgtrmjglmqrefrka.supabase.co";

const SUPABASE_KEY =
  "sb_publishable_vU6io5H-R9znfG-a73n--Q_ameXAV1U";

const db = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

/* =====================================
   GLOBAL VARIABLES
===================================== */

let categories = [];
let services = [];
let selectedCategory = "all";

const $ = id => document.getElementById(id);

/* =====================================
   SECURITY
===================================== */

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

/* =====================================
   URL VALIDATION
===================================== */

function validatePublicURL(value) {
  try {
    const parsed = new URL(String(value).trim());

    if (
      parsed.protocol !== "https:" &&
      parsed.protocol !== "http:"
    ) {
      return null;
    }

    if (!parsed.hostname.includes(".")) {
      return null;
    }

    return parsed.href;

  } catch {
    return null;
  }
}

/* =====================================
   FORM MESSAGES
===================================== */

function showFormMessage(elementId, message, type) {
  const element = $(elementId);

  if (!element) return;

  element.textContent = message;
  element.className = "gh-message " + type;
}

function clearFormMessage(elementId) {
  const element = $(elementId);

  if (!element) return;

  element.textContent = "";
  element.className = "gh-message";
}

/* =====================================
   RECORD VISIT
===================================== */

async function recordVisit() {
  try {
    const { error } = await db
      .from("site_visits")
      .insert({});

    if (error) throw error;

    console.log("Gaza Hub: Visit recorded");

    await updatePublicStats();

  } catch (error) {
    console.error("Visit tracking error:", error);
  }
}

/* =====================================
   RECORD LINK CLICK
===================================== */

async function recordLinkClick(linkId) {
  try {
    const id = Number(linkId);

    if (!Number.isInteger(id) || id <= 0) {
      console.error("Invalid link ID:", linkId);
      return false;
    }

    const { error } = await db
      .from("link_clicks")
      .insert({
        link_id: id
      });

    if (error) {
      console.error(
        "Supabase click error:",
        error.message
      );

      return false;
    }

    console.log(
      "Gaza Hub: Click recorded successfully",
      id
    );

    await updatePublicStats();

    return true;

  } catch (error) {
    console.error("Click tracking error:", error);

    return false;
  }
}

/* =====================================
   PUBLIC STATISTICS
===================================== */

async function updatePublicStats() {
  try {
    const { data, error } = await db.rpc(
      "get_public_stats"
    );

    if (error) throw error;

    const stats = Array.isArray(data)
      ? data[0]
      : data;

    if (!stats) {
      throw new Error("Statistics data is empty");
    }

    if ($("visitorsCount")) {
      $("visitorsCount").textContent =
        Number(stats.total_visits || 0)
          .toLocaleString("en-US");
    }

    if ($("clicksCount")) {
      $("clicksCount").textContent =
        Number(stats.total_clicks || 0)
          .toLocaleString("en-US");
    }

  } catch (error) {
    console.error("Statistics error:", error);
  }
}

/* =====================================
   LOAD DATABASE
===================================== */

async function loadData() {
  $("categoryGrid").innerHTML =
    '<div class="loading">جاري تحميل الأقسام...</div>';

  $("servicesGrid").innerHTML =
    '<div class="loading">جاري تحميل الخدمات...</div>';

  try {
    const [categoryResult, linkResult] =
      await Promise.all([

        db.from("categories")
          .select("*")
          .order("sort_order", {
            ascending: true
          }),

        db.from("links")
          .select("*")
          .eq("is_active", true)
          .order("created_at", {
            ascending: false
          })

      ]);

    if (categoryResult.error) {
      throw new Error(
        "خطأ الأقسام: " +
        categoryResult.error.message
      );
    }

    if (linkResult.error) {
      throw new Error(
        "خطأ الروابط: " +
        linkResult.error.message
      );
    }

    categories = (categoryResult.data || []).map(item => ({
      id: item.id,
      name: item.name_ar,
      icon: item.icon || "📌"
    }));

    services = (linkResult.data || []).map(item => ({
      id: item.id,
      category: item.category_id,
      name: item.title,
      description: item.description || "",
      source: item.source || "Gaza Hub",
      url: item.url
    }));

    if ($("categoryCount")) {
      $("categoryCount").textContent =
        categories.length;
    }

    if ($("serviceCount")) {
      $("serviceCount").textContent =
        services.length;
    }

    renderCategories();
    renderFilters();
    renderServices();

  } catch (error) {
    console.error("Gaza Hub Error:", error);

    $("categoryGrid").innerHTML =
      '<div class="empty">' +
      escapeHTML(error.message) +
      '</div>';

    $("servicesGrid").innerHTML =
      '<div class="empty">' +
      escapeHTML(error.message) +
      '</div>';
  }
}

/* =====================================
   DISPLAY CATEGORIES
===================================== */

function renderCategories() {
  if (!categories.length) {
    $("categoryGrid").innerHTML =
      '<div class="empty">لا توجد أقسام حالياً.</div>';
    return;
  }

  $("categoryGrid").innerHTML =
    categories.map(category => `

      <div class="category ${
        String(selectedCategory) === String(category.id)
          ? "active"
          : ""
      }"
      onclick="selectCategory('${category.id}')">

        <div class="emoji">
          ${escapeHTML(category.icon)}
        </div>

        <h3>
          ${escapeHTML(category.name)}
        </h3>

        <small>استكشف الروابط ←</small>

      </div>

    `).join("");
}

/* =====================================
   DISPLAY FILTERS
===================================== */

function renderFilters() {
  $("filters").innerHTML = `

    <button
      class="${selectedCategory === "all" ? "active" : ""}"
      onclick="selectCategory('all')">

      الكل

    </button>

  ` + categories.map(category => `

    <button
      class="${
        String(selectedCategory) === String(category.id)
          ? "active"
          : ""
      }"
      onclick="selectCategory('${category.id}')">

      ${escapeHTML(category.name)}

    </button>

  `).join("");
}

/* =====================================
   DISPLAY SERVICES
===================================== */

function renderServices() {
  const searchInput = $("searchInput");

  const query = searchInput
    ? searchInput.value.trim().toLowerCase()
    : "";

  const results = services.filter(service => {

    const matchesCategory =
      selectedCategory === "all" ||
      String(service.category) === String(selectedCategory);

    const searchable = [
      service.name,
      service.description,
      service.source
    ].join(" ").toLowerCase();

    return matchesCategory &&
      searchable.includes(query);
  });

  if (!results.length) {
    $("servicesGrid").innerHTML = `
      <div class="empty">
        لم يتم العثور على روابط مطابقة لبحثك.
      </div>
    `;
    return;
  }

  $("servicesGrid").innerHTML =
    results.map(service => {

      const category = categories.find(
        item =>
          String(item.id) === String(service.category)
      );

      let safeURL = "#";

      try {
        const parsedURL = new URL(service.url);

        if (
          parsedURL.protocol === "http:" ||
          parsedURL.protocol === "https:"
        ) {
          safeURL = escapeHTML(parsedURL.href);
        }

      } catch (error) {
        console.warn(
          "Invalid service URL:",
          service.url
        );
      }

      return `

        <article class="service">

          <div class="top">

            <div class="icon">
              ${escapeHTML(category?.icon || "📌")}
            </div>

            <h3>
              ${escapeHTML(service.name)}
            </h3>

          </div>

          <p>
            ${escapeHTML(service.description)}
          </p>

          <div class="meta">
            📂 ${escapeHTML(category?.name || "خدمات عامة")}
            · المصدر: ${escapeHTML(service.source)}
          </div>

          <a
            href="${safeURL}"
            data-link-id="${escapeHTML(service.id)}"
            target="_blank"
            rel="noopener noreferrer">

            زيارة الموقع ↗

          </a>

        </article>

      `;

    }).join("");
}

/* =====================================
   CATEGORY SELECTION
===================================== */

function selectCategory(id) {
  selectedCategory = id;

  renderCategories();
  renderFilters();
  renderServices();
}

/* =====================================
   SEARCH
===================================== */

function searchServices() {
  renderServices();

  const section = $("services");

  if (section) {
    section.scrollIntoView({
      behavior: "smooth"
    });
  }
}

/* =====================================
   CLICK TRACKING
===================================== */

function setupClickTracking() {

  $("servicesGrid").addEventListener(
    "click",
    async event => {

      const link = event.target.closest(
        "a[data-link-id]"
      );

      if (!link) return;

      const linkId = Number(link.dataset.linkId);

      if (!Number.isInteger(linkId) || linkId <= 0) {
        console.error(
          "Invalid link ID:",
          link.dataset.linkId
        );
        return;
      }

      const destination = link.href;

      event.preventDefault();

      const popup = window.open(
        "about:blank",
        "_blank"
      );

      if (popup) {
        popup.opener = null;
      }

      await recordLinkClick(linkId);

      if (popup) {
        popup.location.href = destination;
      } else {
        window.location.href = destination;
      }

    }
  );
}

/* =====================================
   SUGGEST SERVICE FORM
===================================== */

async function submitSuggestion(event) {
  event.preventDefault();

  const form = $("suggestionForm");
  const button = form.querySelector(
    'button[type="submit"]'
  );

  clearFormMessage("suggestionMessage");

  const formData = new FormData(form);

  const serviceName =
    String(formData.get("service_name") || "").trim();

  const categoryName =
    String(formData.get("category_name") || "").trim();

  const serviceURL = validatePublicURL(
    formData.get("service_url")
  );

  const organizationName =
    String(formData.get("organization_name") || "").trim();

  const submitterName =
    String(formData.get("submitter_name") || "").trim();

  const notes =
    String(formData.get("notes") || "").trim();

  if (!serviceName || !categoryName || !serviceURL) {
    showFormMessage(
      "suggestionMessage",
      "يرجى إدخال اسم الخدمة والقسم ورابط صحيح.",
      "error"
    );
    return;
  }

  button.disabled = true;
  button.textContent = "جاري إرسال الاقتراح...";

  try {
    const { error } = await db
      .from("service_suggestions")
      .insert({
        service_name: serviceName,
        category_name: categoryName,
        service_url: serviceURL,
        organization_name: organizationName || null,
        submitter_name: submitterName || null,
        notes: notes || null
      });

    if (error) throw error;

    form.reset();

    showFormMessage(
      "suggestionMessage",
      "تم إرسال اقتراحك بنجاح! شكراً لمساهمتك في تطوير Gaza Hub 💙",
      "success"
    );

  } catch (error) {
    console.error("Suggestion submission error:", error);

    showFormMessage(
      "suggestionMessage",
      "تعذر إرسال الاقتراح. يرجى المحاولة مرة أخرى.",
      "error"
    );

  } finally {
    button.disabled = false;
    button.textContent = "إرسال الاقتراح";
  }
}

/* =====================================
   REPORT BROKEN LINK FORM
===================================== */

async function submitReport(event) {
  event.preventDefault();

  const form = $("reportForm");
  const button = form.querySelector(
    'button[type="submit"]'
  );

  clearFormMessage("reportMessage");

  const formData = new FormData(form);

  const serviceName =
    String(formData.get("service_name") || "").trim();

  const serviceURL = validatePublicURL(
    formData.get("service_url")
  );

  const reportDetails =
    String(formData.get("report_details") || "").trim();

  const submitterName =
    String(formData.get("submitter_name") || "").trim();

  if (!serviceName || !serviceURL || !reportDetails) {
    showFormMessage(
      "reportMessage",
      "يرجى إدخال اسم الخدمة والرابط الصحيح وتوضيح المشكلة.",
      "error"
    );
    return;
  }

  button.disabled = true;
  button.textContent = "جاري إرسال البلاغ...";

  try {
    const { error } = await db
      .from("link_reports")
      .insert({
        service_name: serviceName,
        service_url: serviceURL,
        report_details: reportDetails,
        submitter_name: submitterName || null
      });

    if (error) throw error;

    form.reset();

    showFormMessage(
      "reportMessage",
      "تم إرسال البلاغ بنجاح! شكراً لمساعدتنا في تحديث الروابط 💙",
      "success"
    );

  } catch (error) {
    console.error("Report submission error:", error);

    showFormMessage(
      "reportMessage",
      "تعذر إرسال البلاغ. يرجى المحاولة مرة أخرى.",
      "error"
    );

  } finally {
    button.disabled = false;
    button.textContent = "إرسال البلاغ";
  }
}

/* =====================================
   INITIALIZATION
===================================== */

document.addEventListener("DOMContentLoaded", () => {

  if (!window.supabase) {

    $("categoryGrid").innerHTML =
      '<div class="empty">مكتبة Supabase لم يتم تحميلها. تحقق من ملف index.html.</div>';

    $("servicesGrid").innerHTML =
      '<div class="empty">تعذر تشغيل قاعدة البيانات.</div>';

    return;
  }

  if ($("year")) {
    $("year").textContent =
      new Date().getFullYear();
  }

  if ($("searchInput")) {
    $("searchInput").addEventListener(
      "input",
      renderServices
    );
  }

  if ($("searchBtn")) {
    $("searchBtn").addEventListener(
      "click",
      searchServices
    );
  }

  if ($("suggestionForm")) {
    $("suggestionForm").addEventListener(
      "submit",
      submitSuggestion
    );
  }

  if ($("reportForm")) {
    $("reportForm").addEventListener(
      "submit",
      submitReport
    );
  }

  recordVisit();

  updatePublicStats();

  setInterval(() => {
    updatePublicStats();
  }, 30000);

  setupClickTracking();

  loadData();

});

/* =====================================
   GAZA HUB - PWA SERVICE WORKER
===================================== */

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/service-worker.js")
      .then(registration => {
        console.log(
          "Gaza Hub PWA activated:",
          registration.scope
        );
      })
      .catch(error => {
        console.error(
          "PWA registration failed:",
          error
        );
      });
  });
}
