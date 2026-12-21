
const SUPABASE_URL =
  "https://qmelkgtrmjglmqrefrka.supabase.co";

const SUPABASE_KEY =
  "sb_publishable_vU6io5H-R9znfG-a73n--Q_ameXAV1U";

const db = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

let categories = [];
let services = [];
let selectedCategory = "all";

const $ = id => document.getElementById(id);

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

async function loadData() {
  $("categoryGrid").innerHTML =
    '<div class="loading">جاري تحميل الأقسام...</div>';

  $("servicesGrid").innerHTML =
    '<div class="loading">جاري تحميل الخدمات...</div>';

  try {
    const [categoryResult, linkResult] = await Promise.all([
      db.from("categories")
        .select("*")
        .order("sort_order", { ascending: true }),

      db.from("links")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false })
    ]);

    if (categoryResult.error) throw categoryResult.error;
    if (linkResult.error) throw linkResult.error;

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

    $("categoryCount").textContent = categories.length;
    $("serviceCount").textContent = services.length;

    renderCategories();
    renderFilters();
    renderServices();

  } catch (error) {
    console.error("Gaza Hub Error:", error);

    $("categoryGrid").innerHTML =
      '<div class="empty">تعذر تحميل الأقسام.</div>';

    $("servicesGrid").innerHTML =
      '<div class="empty">تعذر تحميل الروابط. تحقق من اتصال قاعدة البيانات.</div>';
  }
}

function renderCategories() {
  $("categoryGrid").innerHTML = categories.map(category => `
    <div class="category ${
      String(selectedCategory) === String(category.id) ? "active" : ""
    }" onclick="selectCategory('${category.id}')">
      <div class="emoji">${escapeHTML(category.icon)}</div>
      <h3>${escapeHTML(category.name)}</h3>
      <small>استكشف الروابط ←</small>
    </div>
  `).join("");
}

function renderFilters() {
  $("filters").innerHTML = `
    <button class="${selectedCategory === "all" ? "active" : ""}"
      onclick="selectCategory('all')">الكل</button>
  ` + categories.map(category => `
    <button class="${
      String(selectedCategory) === String(category.id) ? "active" : ""
    }" onclick="selectCategory('${category.id}')">
      ${escapeHTML(category.name)}
    </button>
  `).join("");
}

function renderServices() {
  const query = $("searchInput").value.trim().toLowerCase();

  const results = services.filter(service => {
    const matchesCategory =
      selectedCategory === "all" ||
      String(service.category) === String(selectedCategory);

    const searchable = [
      service.name,
      service.description,
      service.source
    ].join(" ").toLowerCase();

    return matchesCategory && searchable.includes(query);
  });

  if (!results.length) {
    $("servicesGrid").innerHTML = `
      <div class="empty">لم يتم العثور على روابط مطابقة لبحثك.</div>
    `;
    return;
  }

  $("servicesGrid").innerHTML = results.map(service => {
    const category = categories.find(
      item => String(item.id) === String(service.category)
    );

    let safeURL = "#";

    try {
      const parsedURL = new URL(service.url);
      if (["http:", "https:"].includes(parsedURL.protocol)) {
        safeURL = escapeHTML(parsedURL.href);
      }
    } catch (error) {}

    return `
      <article class="service">
        <div class="top">
          <div class="icon">${escapeHTML(category?.icon || "📌")}</div>
          <h3>${escapeHTML(service.name)}</h3>
        </div>

        <p>${escapeHTML(service.description)}</p>

        <div class="meta">
          📂 ${escapeHTML(category?.name || "خدمات عامة")}
          · المصدر: ${escapeHTML(service.source)}
        </div>

        <a href="${safeURL}" target="_blank"
           rel="noopener noreferrer">
          زيارة الموقع ↗
        </a>
      </article>
    `;
  }).join("");
}

function selectCategory(id) {
  selectedCategory = id;
  renderCategories();
  renderFilters();
  renderServices();
}

function searchServices() {
  renderServices();
  $("services").scrollIntoView({ behavior: "smooth" });
}

document.addEventListener("DOMContentLoaded", () => {
  $("year").textContent = new Date().getFullYear();

  $("searchInput").addEventListener("input", renderServices);
  $("searchBtn").addEventListener("click", searchServices);

  loadData();
});
