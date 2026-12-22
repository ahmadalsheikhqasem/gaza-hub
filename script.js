
/* =========================================
   GAZA HUB | مركز غزة الرقمي
   Main JavaScript
========================================= */

// 1. Supabase connection
const SUPABASE_URL =
  "https://qmelkgtrmjglmqrefrka.supabase.co";

const SUPABASE_KEY =
  "sb_publishable_vU6io5H-R9znfG-a73n--Q_ameXAV1U";

const db = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

// 2. Global variables
let categories = [];
let services = [];
let selectedCategory = "all";

// 3. Helper functions
function $(id) {
  return document.getElementById(id);
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function safeURL(value) {
  try {
    const url = new URL(value);

    if (url.protocol !== "https:" && url.protocol !== "http:") {
      return "#";
    }

    return url.href;
  } catch {
    return "#";
  }
}

// 4. Record website visit
async function recordVisit() {
  try {
    const { error } = await db
      .from("site_visits")
      .insert({});

    if (error) {
      console.error("Visit tracking error:", error);
    }
  } catch (error) {
    console.error("Visit error:", error);
  }
}

// 5. Record link click
async function recordLinkClick(linkId) {
  try {
    const id = Number(linkId);

    if (!Number.isInteger(id) || id <= 0) {
      console.error("Invalid link ID:", linkId);
      return;
    }

    const { error } = await db
      .from("link_clicks")
      .insert({
        link_id: id
      });

    if (error) {
      console.error("Click tracking error:", error);
      return;
    }

    console.log("Gaza Hub: Click recorded successfully", id);

    await updatePublicStats();

  } catch (error) {
    console.error("Click tracking failed:", error);
  }
}

// 6. Public statistics
async function updatePublicStats() {
  try {
    const { data, error } = await db.rpc("get_public_stats");

    if (error) {
      console.error("Statistics error:", error);
      return;
    }

    if (!data || !data.length) return;

    const stats = data[0];

    const visitElements = [
      "totalVisits",
      "total-visits",
      "visitsCount",
      "visitCount"
    ];

    const clickElements = [
      "totalClicks",
      "total-clicks",
      "clicksCount",
      "clickCount"
    ];

    visitElements.forEach(id => {
      const element = $(id);
      if (element) {
        element.textContent = Number(stats.total_visits || 0).toLocaleString("en-US");
      }
    });

    clickElements.forEach(id => {
      const element = $(id);
      if (element) {
        element.textContent = Number(stats.total_clicks || 0).toLocaleString("en-US");
      }
    });

    console.log("Public statistics updated:", stats);

  } catch (error) {
    console.error("Statistics update failed:", error);
  }
}

// 7. Load data from Supabase
async function loadData() {
  try {
    const [categoriesResult, servicesResult] = await Promise.all([
      db
        .from("categories")
        .select("*")
        .order("sort_order", { ascending: true }),

      db
        .from("links")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false })
    ]);

    if (categoriesResult.error) {
      throw categoriesResult.error;
    }

    if (servicesResult.error) {
      throw servicesResult.error;
    }

    categories = categoriesResult.data || [];
    services = servicesResult.data || [];

    renderCategories();
    renderFilters();
    renderServices();

    if ($("categoryCount")) {
      $("categoryCount").textContent = categories.length;
    }

    if ($("serviceCount")) {
      $("serviceCount").textContent = services.length;
    }

  } catch (error) {
    console.error("Loading data failed:", error);

    const grid = $("servicesGrid");

    if (grid) {
      grid.innerHTML =
        '<p>حدث خطأ أثناء تحميل الخدمات. يرجى المحاولة لاحقاً.</p>';
    }
  }
}

// 8. Render categories
function renderCategories() {
  const container = $("categoryGrid");

  if (!container) return;

  container.innerHTML = categories.map(category => `
    <div class="category-card"
         onclick="selectCategory(${Number(category.id)})">

      <div class="category-icon">
        ${escapeHTML(category.icon || "📂")}
      </div>

      <h3>${escapeHTML(category.name_ar || "")}</h3>

    </div>
  `).join("");
}

// 9. Render filters
function renderFilters() {
  const container = $("filters");

  if (!container) return;

  container.innerHTML = `
    <button class="filter-btn active"
            onclick="selectCategory('all')">
      الكل
    </button>
  `;

  categories.forEach(category => {
    container.innerHTML += `
      <button class="filter-btn"
              onclick="selectCategory(${Number(category.id)})">
        ${escapeHTML(category.name_ar || "")}
      </button>
    `;
  });
}

// 10. Render services
function renderServices() {
  const container = $("servicesGrid");

  if (!container) return;

  let filtered = services;

  if (selectedCategory !== "all") {
    filtered = filtered.filter(service =>
      Number(service.category_id) === Number(selectedCategory)
    );
  }

  const searchInput = $("searchInput");
  const searchTerm = searchInput
    ? searchInput.value.trim().toLowerCase()
    : "";

  if (searchTerm) {
    filtered = filtered.filter(service => {
      const text = [
        service.title,
        service.description,
        service.source
      ].join(" ").toLowerCase();

      return text.includes(searchTerm);
    });
  }

  if (!filtered.length) {
    container.innerHTML =
      "<p>لا توجد خدمات مطابقة لبحثك.</p>";
    return;
  }

  container.innerHTML = filtered.map(service => {
    const url = safeURL(service.url);
    const id = Number(service.id);

    return `
      <div class="service-card">

        <div class="service-content">

          <h3>${escapeHTML(service.title)}</h3>

          <p>${escapeHTML(service.description || "")}</p>

          <small>${escapeHTML(service.source || "")}</small>

          <a
            href="${escapeHTML(url)}"
            data-link-id="${id}"
            target="_blank"
            rel="noopener noreferrer"
          >
            زيارة الموقع ↗
          </a>

        </div>

      </div>
    `;
  }).join("");
}

// 11. Select category
function selectCategory(categoryId) {
  selectedCategory = categoryId;

  document.querySelectorAll(".filter-btn").forEach(button => {
    button.classList.remove("active");
  });

  if (window.event && window.event.target) {
    window.event.target.classList.add("active");
  }

  renderServices();
}

// 12. Search services
function searchServices() {
  renderServices();
}

// 13. Click tracking
function setupClickTracking() {
  const container = $("servicesGrid");

  if (!container) {
    console.error("servicesGrid element not found");
    return;
  }

  // Avoid registering the listener more than once
  if (container.dataset.trackingReady === "true") {
    return;
  }

  container.dataset.trackingReady = "true";

  container.addEventListener("click", event => {
    const link = event.target.closest("a[data-link-id]");

    if (!link || !container.contains(link)) return;

    const linkId = link.dataset.linkId;

    // Do not prevent the browser from opening the destination
    void recordLinkClick(linkId);
  });

  console.log("Gaza Hub click tracking is ready");
}

// 14. Initialize website
document.addEventListener("DOMContentLoaded", async () => {

  // Current year
  if ($("year")) {
    $("year").textContent = new Date().getFullYear();
  }

  // Record visit
  void recordVisit();

  // Load public statistics
  void updatePublicStats();

  // Load categories and links
  await loadData();

  // Activate click tracking after loading services
  setupClickTracking();

  // Search button
  if ($("searchBtn")) {
    $("searchBtn").addEventListener("click", searchServices);
  }

  // Search while typing
  if ($("searchInput")) {
    $("searchInput").addEventListener("input", searchServices);

    $("searchInput").addEventListener("keydown", event => {
      if (event.key === "Enter") {
        searchServices();
      }
    });
  }

  console.log("Gaza Hub initialized successfully");
});
