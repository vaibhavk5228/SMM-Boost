"use strict";

/* =========================================
   BOOSTLY - DEMO APPLICATION
========================================= */

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const services = [
  { id: 101, platform: "Instagram", category: "Followers", name: "Instagram Followers · Standard", rate: 42, min: 100, max: 50000, desc: "A standard follower growth package for public Instagram profiles." },
  { id: 102, platform: "Instagram", category: "Likes", name: "Instagram Likes · Premium", rate: 18, min: 50, max: 100000, desc: "A sample likes package for eligible public posts." },
  { id: 103, platform: "Instagram", category: "Views", name: "Instagram Reel Views", rate: 7, min: 500, max: 500000, desc: "A demo reel views package with a broad quantity range." },
  { id: 104, platform: "Instagram", category: "Comments", name: "Instagram Custom Comments", rate: 95, min: 10, max: 5000, desc: "A sample custom comments package for public posts." },

  { id: 201, platform: "YouTube", category: "Subscribers", name: "YouTube Subscribers · Standard", rate: 390, min: 50, max: 10000, desc: "A sample channel subscriber package. Channel must be public." },
  { id: 202, platform: "YouTube", category: "Views", name: "YouTube Video Views", rate: 24, min: 500, max: 1000000, desc: "A demo video views package for public video URLs." },
  { id: 203, platform: "YouTube", category: "Likes", name: "YouTube Likes", rate: 55, min: 100, max: 50000, desc: "A sample engagement package for public videos." },

  { id: 301, platform: "Facebook", category: "Page Likes", name: "Facebook Page Likes", rate: 75, min: 100, max: 50000, desc: "A demo page likes package for public Facebook pages." },
  { id: 302, platform: "Facebook", category: "Video Views", name: "Facebook Video Views", rate: 12, min: 500, max: 500000, desc: "A sample view package for eligible public videos." },
  { id: 303, platform: "Facebook", category: "Followers", name: "Facebook Page Followers", rate: 90, min: 100, max: 30000, desc: "A sample follower package for public Facebook pages." },

  { id: 401, platform: "TikTok", category: "Followers", name: "TikTok Followers", rate: 115, min: 100, max: 50000, desc: "A sample follower package for public TikTok profiles." },
  { id: 402, platform: "TikTok", category: "Views", name: "TikTok Video Views", rate: 5, min: 1000, max: 1000000, desc: "A demo views package for public TikTok videos." },
  { id: 403, platform: "TikTok", category: "Likes", name: "TikTok Likes", rate: 25, min: 100, max: 100000, desc: "A sample likes package for public TikTok videos." },

  { id: 501, platform: "Telegram", category: "Members", name: "Telegram Channel Members", rate: 160, min: 100, max: 50000, desc: "A sample member package for public Telegram channels." },
  { id: 502, platform: "Telegram", category: "Views", name: "Telegram Post Views", rate: 35, min: 500, max: 100000, desc: "A demo views package for public Telegram posts." },

  { id: 601, platform: "X (Twitter)", category: "Followers", name: "X Profile Followers", rate: 210, min: 100, max: 25000, desc: "A demo follower package for public X profiles." },
  { id: 602, platform: "X (Twitter)", category: "Likes", name: "X Post Likes", rate: 65, min: 100, max: 50000, desc: "A sample engagement package for public X posts." }
];

/* =========================================
   STORAGE
========================================= */

function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem("boostly_" + key);
    return value === null ? fallback : JSON.parse(value);
  } catch (error) {
    console.warn("Storage read error:", error);
    return fallback;
  }
}

function saveStorage(key, value) {
  try {
    localStorage.setItem("boostly_" + key, JSON.stringify(value));
  } catch (error) {
    console.warn("Storage save error:", error);
    showToast("Could not save data in this browser.");
  }
}

let orders = readStorage("orders", []);
let balance = Number(readStorage("balance", 0)) || 0;
let transactions = readStorage("transactions", []);
let tickets = readStorage("tickets", []);

let pendingOrder = null;
let selectedAmount = 0;
let toastTimer = null;

/* =========================================
   HELPERS
========================================= */

function money(amount) {
  return "₹" + Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function dateText(date) {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function showToast(message) {
  const toast = $("#toast");
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2800);
}

function statusClass(status) {
  return String(status).toLowerCase().replace(/\s+/g, "-");
}

/* =========================================
   NAVIGATION - ALL 7 PAGES
========================================= */

const pageLabels = {
  dashboard: "Overview",
  "new-order": "New Order",
  services: "Services",
  orders: "Order History",
  wallet: "Add Funds",
  support: "Support Center",
  faq: "FAQ"
};

function navigateTo(pageName) {
  const page = pageLabels[pageName] ? pageName : "dashboard";

  $$(".page").forEach(section => {
    section.classList.toggle("active", section.id === "page-" + page);
  });

  $$(".nav-link").forEach(link => {
    link.classList.toggle("active", link.dataset.page === page);
  });

  $("#crumb").textContent = pageLabels[page];
  $("#pageHeading").textContent =
    page === "dashboard" ? "Dashboard Overview" : pageLabels[page];

  $("#sidebar").classList.remove("open");

  if (page === "dashboard") renderDashboard();
  if (page === "orders") renderOrders();
  if (page === "wallet") renderWallet();
  if (page === "services") renderCatalog();
  if (page === "support") renderTickets();

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function handleNavigation() {
  const page = (window.location.hash || "#dashboard").slice(1);
  navigateTo(page);
}

window.addEventListener("hashchange", handleNavigation);

/*
  Event delegation makes sidebar links, quick actions,
  hero buttons and support links work consistently.
*/
document.addEventListener("click", event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link) return;

  const page = link.getAttribute("href").slice(1);
  if (!pageLabels[page]) return;

  event.preventDefault();

  if (window.location.hash === "#" + page) {
    navigateTo(page);
  } else {
    window.location.hash = page;
  }
});

$("#menuToggle").addEventListener("click", () => {
  $("#sidebar").classList.toggle("open");
});

$("#notificationBtn").addEventListener("click", () => {
  showToast("You're all caught up!");
});

/* Close mobile sidebar when clicking outside it */
document.addEventListener("click", event => {
  const sidebar = $("#sidebar");
  const menuButton = $("#menuToggle");

  if (
    window.innerWidth <= 760 &&
    sidebar.classList.contains("open") &&
    !sidebar.contains(event.target) &&
    !menuButton.contains(event.target)
  ) {
    sidebar.classList.remove("open");
  }
});

/* =========================================
   DASHBOARD
========================================= */

function updateStats() {
  const progress = orders.filter(order => order.status === "In progress").length;
  const completed = orders.filter(order => order.status === "Completed").length;

  $("#statOrders").textContent = orders.length;
  $("#statProgress").textContent = progress;
  $("#statCompleted").textContent = completed;
  $("#statBalance").textContent = money(balance);
}

function renderDashboard() {
  updateStats();

  const recent = [...orders].reverse().slice(0, 4);

  $("#recentOrders").innerHTML = recent.length
    ? recent.map(order => `
      <div class="recent-order">
        <strong>${escapeHTML(order.service)}</strong>
        <span class="status ${statusClass(order.status)}">${escapeHTML(order.status)}</span>
        <small>#${escapeHTML(order.id)} · ${Number(order.quantity).toLocaleString("en-IN")} units · ${money(order.charge)}</small>
      </div>
    `).join("")
    : `
      <div class="empty-state">
        <strong>No orders yet</strong>
        <p>Your orders will show up here once you place one.</p>
        <a href="#new-order" class="small-btn">Create your first order</a>
      </div>
    `;
}

/* =========================================
   NEW ORDER - PLATFORM / CATEGORY / SERVICE
========================================= */

function fillCategories() {
  const platform = $("#platformSelect").value;

  const categories = [
    ...new Set(
      services
        .filter(service => service.platform === platform)
        .map(service => service.category)
    )
  ];

  $("#categorySelect").innerHTML =
    '<option value="">Choose a category</option>' +
    categories.map(category =>
      `<option value="${escapeHTML(category)}">${escapeHTML(category)}</option>`
    ).join("");

  $("#serviceSelect").innerHTML =
    '<option value="">Select a service</option>';

  resetServiceInfo();
}

function fillServices() {
  const platform = $("#platformSelect").value;
  const category = $("#categorySelect").value;

  const matchingServices = services.filter(service =>
    service.platform === platform && service.category === category
  );

  $("#serviceSelect").innerHTML =
    '<option value="">Select a service</option>' +
    matchingServices.map(service =>
      `<option value="${service.id}">${escapeHTML(service.name)}</option>`
    ).join("");

  resetServiceInfo();
}

function getSelectedService() {
  return services.find(
    service => service.id === Number($("#serviceSelect").value)
  );
}

function resetServiceInfo() {
  const service = getSelectedService();

  if (!service) {
    $("#serviceDescription").textContent =
      "Service details, delivery limits and rate will appear here.";

    $("#quantityHint").textContent = "Select a service to view limits.";
    $("#quantity").removeAttribute("min");
    $("#quantity").removeAttribute("max");
    $("#charge").textContent = money(0);
    $("#summaryService").textContent = "—";
    $("#summaryQty").textContent = "—";
    $("#summaryRate").textContent = "—";
    $("#summaryCharge").textContent = money(0);
    return;
  }

  $("#serviceDescription").textContent = service.desc;

  $("#quantityHint").textContent =
    `Minimum: ${service.min.toLocaleString("en-IN")} · Maximum: ${service.max.toLocaleString("en-IN")}`;

  $("#quantity").min = service.min;
  $("#quantity").max = service.max;

  updateCharge();
}

function updateCharge() {
  const service = getSelectedService();
  const quantity = Number($("#quantity").value);

  const validQuantity = Number.isFinite(quantity) && quantity > 0;
  const charge = service && validQuantity
    ? service.rate * quantity / 1000
    : 0;

  $("#charge").textContent = money(charge);
  $("#summaryService").textContent = service ? service.name : "—";
  $("#summaryQty").textContent = validQuantity
    ? quantity.toLocaleString("en-IN")
    : "—";
  $("#summaryRate").textContent = service
    ? money(service.rate) + " / 1K"
    : "—";
  $("#summaryCharge").textContent = money(charge);
}

$("#platformSelect").addEventListener("change", fillCategories);
$("#categorySelect").addEventListener("change", fillServices);
$("#serviceSelect").addEventListener("change", resetServiceInfo);
$("#quantity").addEventListener("input", updateCharge);

/* =========================================
   ORDER REVIEW AND CONFIRMATION
========================================= */

$("#orderForm").addEventListener("submit", event => {
  event.preventDefault();

  const service = getSelectedService();
  const quantity = Number($("#quantity").value);
  const link = $("#orderLink").value.trim();

  if (!service) {
    showToast("Please select a service.");
    return;
  }

  if (!Number.isInteger(quantity) || quantity < service.min || quantity > service.max) {
    showToast(`Quantity must be between ${service.min} and ${service.max}.`);
    return;
  }

  if (!link) {
    showToast("Please enter your target link.");
    return;
  }

  const charge = service.rate * quantity / 1000;

  if (charge > balance) {
    showToast("Insufficient demo wallet balance. Please add funds.");
    return;
  }

  pendingOrder = {
    service: service.name,
    platform: service.platform,
    quantity,
    link,
    charge,
    status: "Pending"
  };

  $("#modalDetails").innerHTML = `
    <div><strong>Platform:</strong> ${escapeHTML(service.platform)}</div>
    <div><strong>Service:</strong> ${escapeHTML(service.name)}</div>
    <div><strong>Quantity:</strong> ${quantity.toLocaleString("en-IN")}</div>
    <div><strong>Target:</strong> ${escapeHTML(link)}</div>
    <div><strong>Charge:</strong> ${money(charge)}</div>
  `;

  $("#confirmModal").classList.add("open");
});

function closeModal() {
  $("#confirmModal").classList.remove("open");
  pendingOrder = null;
}

$("#modalClose").addEventListener("click", closeModal);
$("#cancelOrder").addEventListener("click", closeModal);

$("#confirmModal").addEventListener("click", event => {
  if (event.target.id === "confirmModal") closeModal();
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") closeModal();
});

$("#confirmOrder").addEventListener("click", () => {
  if (!pendingOrder) return;

  if (pendingOrder.charge > balance) {
    closeModal();
    showToast("Insufficient demo wallet balance.");
    return;
  }

  const order = {
    ...pendingOrder,
    id: Date.now().toString().slice(-8),
    date: new Date().toISOString()
  };

  orders.push(order);
  balance -= order.charge;

  transactions.push({
    type: "Order payment",
    amount: -order.charge,
    date: new Date().toISOString()
  });

  saveStorage("orders", orders);
  saveStorage("balance", balance);
  saveStorage("transactions", transactions);

  closeModal();

  $("#orderForm").reset();
  resetServiceInfo();

  renderDashboard();
  updateStats();

  showToast("Your demo order has been created!");

  window.location.hash = "#orders";
});

/* =========================================
   ORDER HISTORY
========================================= */

function renderOrders() {
  const filter = $("#orderStatusFilter").value;

  const list = orders
    .filter(order => !filter || order.status === filter)
    .slice()
    .reverse();

  $("#orderCount").textContent = `${list.length} orders found`;

  $("#ordersTable").innerHTML = list.length
    ? list.map(order => `
      <tr>
        <td>#${escapeHTML(order.id)}</td>
        <td>${escapeHTML(order.service)}</td>
        <td>${Number(order.quantity).toLocaleString("en-IN")}</td>
        <td>${money(order.charge)}</td>
        <td><span class="status ${statusClass(order.status)}">${escapeHTML(order.status)}</span></td>
        <td>${dateText(order.date)}</td>
      </tr>
    `).join("")
    : `<tr><td colspan="6"><div class="empty-state">No orders found.</div></td></tr>`;
}

$("#orderStatusFilter").addEventListener("change", renderOrders);

/* =========================================
   SERVICES CATALOG
========================================= */

function renderCatalog() {
  const search = $("#serviceSearch").value.trim().toLowerCase();
  const platform = $("#serviceFilter").value;

  const list = services.filter(service => {
    const matchesPlatform = !platform || service.platform === platform;

    const searchableText = [
      service.name,
      service.category,
      service.platform,
      service.desc
    ].join(" ").toLowerCase();

    return matchesPlatform && searchableText.includes(search);
  });

  $("#serviceCatalog").innerHTML = list.length
    ? list.map(service => `
      <article class="service-card">
        <div class="service-card-top">
          <span class="platform-tag">${escapeHTML(service.platform)}</span>
          <span class="platform-tag">${escapeHTML(service.category)}</span>
        </div>
        <h3>${escapeHTML(service.name)}</h3>
        <p>${escapeHTML(service.desc)}</p>
        <div class="service-card-bottom">
          <strong>${money(service.rate)} <small>/ 1K</small></strong>
          <button class="small-btn" type="button" data-order-service="${service.id}">Order now →</button>
        </div>
      </article>
    `).join("")
    : `<div class="empty-state">No matching services found.</div>`;
}

$("#serviceSearch").addEventListener("input", renderCatalog);
$("#serviceFilter").addEventListener("change", renderCatalog);

/* Order Now button inside service catalog */
$("#serviceCatalog").addEventListener("click", event => {
  const button = event.target.closest("[data-order-service]");
  if (!button) return;

  const service = services.find(
    item => item.id === Number(button.dataset.orderService)
  );

  if (!service) return;

  window.location.hash = "#new-order";

  $("#platformSelect").value = service.platform;
  fillCategories();

  $("#categorySelect").value = service.category;
  fillServices();

  $("#serviceSelect").value = String(service.id);
  resetServiceInfo();

  showToast("Service selected. Enter your order details.");
});

/* =========================================
   WALLET AND DEMO TRANSACTIONS
========================================= */

function renderWallet() {
  $("#walletBalance").textContent = money(balance);
  $("#statBalance").textContent = money(balance);

  $("#transactionsList").innerHTML = transactions.length
    ? [...transactions].reverse().map(transaction => `
      <div class="transaction-row">
        <span>
          ${escapeHTML(transaction.type)}
          <small>${dateText(transaction.date)}</small>
        </span>
        <strong style="color:${transaction.amount >= 0 ? "#70dcb0" : "#ff9292"}">
          ${transaction.amount >= 0 ? "+" : "-"}${money(Math.abs(transaction.amount))}
        </strong>
      </div>
    `).join("")
    : `<div class="empty-state">No transactions yet.</div>`;
}

$$("[data-amount]").forEach(button => {
  button.addEventListener("click", () => {
    selectedAmount = Number(button.dataset.amount);
    $("#customAmount").value = selectedAmount;

    $$("[data-amount]").forEach(item => {
      item.classList.toggle("selected", item === button);
    });
  });
});

$("#customAmount").addEventListener("input", () => {
  selectedAmount = Number($("#customAmount").value);

  $$("[data-amount]").forEach(button => {
    button.classList.toggle(
      "selected",
      Number(button.dataset.amount) === selectedAmount
    );
  });
});

$("#addFundsBtn").addEventListener("click", () => {
  const amount = Number($("#customAmount").value || selectedAmount);

  if (!Number.isFinite(amount) || amount <= 0) {
    showToast("Enter a valid amount.");
    return;
  }

  if (amount > 1000000) {
    showToast("Maximum demo recharge is ₹10,00,000.");
    return;
  }

  balance += amount;

  transactions.push({
    type: "Demo wallet credit",
    amount,
    date: new Date().toISOString()
  });

  saveStorage("balance", balance);
  saveStorage("transactions", transactions);

  $("#customAmount").value = "";
  selectedAmount = 0;

  $$("[data-amount]").forEach(button => {
    button.classList.remove("selected");
  });

  renderWallet();
  updateStats();

  showToast(`${money(amount)} added to your demo wallet.`);
});

/* =========================================
   SUPPORT TICKETS
========================================= */

function renderTickets() {
  $("#ticketsList").innerHTML = tickets.length
    ? [...tickets].reverse().map(ticket => `
      <div class="ticket-item">
        <strong>${escapeHTML(ticket.subject)}</strong>
        <small>
          ${escapeHTML(ticket.topic)} · ${dateText(ticket.date)} · ${escapeHTML(ticket.status)}
        </small>
        <p>${escapeHTML(ticket.message)}</p>
      </div>
    `).join("")
    : `<div class="empty-state">You haven't created any tickets yet.</div>`;
}

$("#supportForm").addEventListener("submit", event => {
  event.preventDefault();

  const subject = $("#ticketSubject").value.trim();
  const topic = $("#ticketTopic").value;
  const message = $("#ticketMessage").value.trim();

  if (!subject || !topic || !message) {
    showToast("Please complete all ticket fields.");
    return;
  }

  tickets.push({
    subject,
    topic,
    message,
    status: "Open",
    date: new Date().toISOString()
  });

  saveStorage("tickets", tickets);

  $("#supportForm").reset();
  renderTickets();

  showToast("Support ticket submitted successfully!");
});

/* =========================================
   WINTER STAR ANIMATION
========================================= */

function initSnow() {
  const canvas = $("#boostly-snow");
  if (!canvas) return;

  const context = canvas.getContext("2d");
  if (!context) return;

  let width = 0;
  let height = 0;
  let stars = [];
  let animationFrame = null;

  const starCount = window.innerWidth < 700 ? 35 : 75;

  function createStar(randomY = true) {
    return {
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -15,
      size: Math.random() * 2 + 0.8,
      speed: Math.random() * 0.65 + 0.25,
      drift: Math.random() * 0.5 - 0.25,
      opacity: Math.random() * 0.65 + 0.25,
      rotation: Math.random() * Math.PI,
      rotationSpeed: (Math.random() - 0.5) * 0.018
    };
  }

  function resizeCanvas() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);

    width = window.innerWidth;
    height = window.innerHeight;

    canvas.width = width * ratio;
    canvas.height = height * ratio;

    canvas.style.width = width + "px";
    canvas.style.height = height + "px";

    context.setTransform(ratio, 0, 0, ratio, 0, 0);

    stars = Array.from(
      { length: window.innerWidth < 700 ? 35 : 75 },
      () => createStar(true)
    );
  }

  function drawStar(star) {
    context.save();

    context.translate(star.x, star.y);
    context.rotate(star.rotation);
    context.globalAlpha = star.opacity;
    context.strokeStyle = "#dceaff";
    context.lineWidth = Math.max(0.7, star.size * 0.55);
    context.shadowColor = "#9fcaff";
    context.shadowBlur = 8;
    context.lineCap = "round";

    for (let arm = 0; arm < 4; arm++) {
      context.beginPath();
      context.moveTo(-star.size * 2.1, 0);
      context.lineTo(star.size * 2.1, 0);
      context.stroke();
      context.rotate(Math.PI / 4);
    }

    context.restore();
  }

  function animate() {
    context.clearRect(0, 0, width, height);

    stars.forEach(star => {
      star.y += star.speed;
      star.x += star.drift + Math.sin(star.y * 0.012) * 0.22;
      star.rotation += star.rotationSpeed;

      if (star.y > height + 15) {
        Object.assign(star, createStar(false));
      }

      if (star.x > width + 15) star.x = -10;
      if (star.x < -15) star.x = width + 10;

      drawStar(star);
    });

    animationFrame = requestAnimationFrame(animate);
  }

  window.addEventListener("resize", resizeCanvas);

  resizeCanvas();
  animate();

  window.addEventListener("pagehide", () => {
    if (animationFrame) cancelAnimationFrame(animationFrame);
  });
}

/* =========================================
   INITIALIZE APPLICATION
========================================= */

function initializeApp() {
  fillCategories();
  renderDashboard();
  renderCatalog();
  renderWallet();
  renderTickets();

  const initialPage = (window.location.hash || "#dashboard").slice(1);
  navigateTo(initialPage);

  initSnow();
}

initializeApp();