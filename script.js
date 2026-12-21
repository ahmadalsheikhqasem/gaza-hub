
const categories = [
  { id: "aid", name: "المساعدات الإنسانية", icon: "🤝" },
  { id: "health", name: "الصحة والعلاج", icon: "🏥" },
  { id: "education", name: "التعليم والمنح", icon: "🎓" },
  { id: "jobs", name: "الوظائف والتشغيل", icon: "💼" },
  { id: "government", name: "الخدمات الحكومية", icon: "🏛️" },
  { id: "internet", name: "الاتصالات والإنترنت", icon: "📡" },
  { id: "market", name: "الأسواق والخدمات", icon: "🛒" },
  { id: "news", name: "الأخبار والإعلانات", icon: "📢" }
];

// روابط أولية تجريبية، ويمكن إضافة المزيد لاحقًا
const services = [
  {
    name: "وكالة الأونروا",
    category: "aid",
    description: "الموقع الرسمي للأخبار والخدمات والمعلومات.",
    url: "https://www.unrwa.org/",
    source: "الأونروا"
  },
  {
    name: "منظمة الصحة العالمية",
    category: "health",
    description: "المعلومات والإرشادات والخدمات الصحية.",
    url: "https://www.who.int/",
    source: "WHO"
  },
  {
    name: "وزارة الصحة الفلسطينية",
    category: "health",
    description: "المعلومات والإعلانات الصحية الرسمية.",
    url: "https://www.moh.gov.ps/",
    source: "وزارة الصحة"
  },
  {
    name: "جامعة الأقصى",
    category: "education",
    description: "الموقع الرسمي والخدمات التعليمية.",
    url: "https://www.alaqsa.edu.ps/",
    source: "جامعة الأقصى"
  },
  {
    name: "وزارة التربية والتعليم",
    category: "education",
    description: "المعلومات والخدمات التعليمية الرسمية.",
    url: "https://www.moe.edu.ps/",
    source: "وزارة التربية والتعليم"
  },
  {
    name: "منظمة العمل الدولية",
    category: "jobs",
    description: "معلومات العمل والتدريب والتطوير المهني.",
    url: "https://www.ilo.org/",
    source: "ILO"
  },
  {
    name: "وزارة الاتصالات",
    category: "internet",
    description: "معلومات وخدمات قطاع الاتصالات.",
    url: "https://mtde.gov.ps/",
    source: "وزارة الاتصالات"
  },
  {
    name: "بوابة الحكومة الفلسطينية",
    category: "government",
    description: "الوصول إلى الخدمات والمعلومات الحكومية.",
    url: "https://www.palestine.ps/",
    source: "البوابة الفلسطينية"
  }
];

let selectedCategory = "all";

function renderCategories() {
  const grid = document.getElementById("categoryGrid");

  grid.innerHTML = categories.map(category => `
    <div class="category ${
      selectedCategory === category.id ? "active" : ""
    }" onclick="selectCategory('${category.id}')">

      <div class="emoji">${category.icon}</div>
      <h3>${category.name}</h3>
      <small>استكشف الروابط ←</small>

    </div>
  `).join("");
}

function renderFilters() {
  const filters = document.getElementById("filters");

  filters.innerHTML = `
    <button class="${selectedCategory === "all" ? "active" : ""}"
      onclick="selectCategory('all')">
      الكل
    </button>
  ` + categories.map(category => `
    <button class="${
      selectedCategory === category.id ? "active" : ""
    }" onclick="selectCategory('${category.id}')">
      ${category.name}
    </button>
  `).join("");
}

function renderServices() {
  const query = document.getElementById("searchInput")
    .value.trim().toLowerCase();

  const results = services.filter(service => {
    const matchesCategory =
      selectedCategory === "all" ||
      service.category === selectedCategory;

    const matchesSearch = (
      service.name + " " +
      service.description + " " +
      service.source
    ).toLowerCase().includes(query);

    return matchesCategory && matchesSearch;
  });

  const grid = document.getElementById("servicesGrid");

  if (!results.length) {
    grid.innerHTML = `
      <div class="empty">
        لم يتم العثور على روابط مطابقة لبحثك.
      </div>
    `;
    return;
  }

  grid.innerHTML = results.map(service => {
    const category = categories.find(
      item => item.id === service.category
    );

    return `
      <article class="service">

        <div class="top">
          <div class="icon">${category.icon}</div>
          <h3>${service.name}</h3>
        </div>

        <p>${service.description}</p>

        <div class="meta">
          📂 ${category.name} · المصدر: ${service.source}
        </div>

        <a href="${service.url}"
          target="_blank"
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

  document.getElementById("services")
    .scrollIntoView({ behavior: "smooth" });
}

// تشغيل البحث أثناء الكتابة
document.getElementById("searchInput")
  .addEventListener("input", renderServices);

// زر البحث
document.getElementById("searchBtn")
  .addEventListener("click", searchServices);

// تحديث عدد الروابط
document.getElementById("serviceCount").textContent =
  services.length;

// تشغيل الموقع
renderCategories();
renderFilters();
renderServices();
