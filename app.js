
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const services = [
  {id:101,platform:'Instagram',category:'Followers',name:'Instagram Followers · Standard',rate:42,min:100,max:50000,desc:'A standard follower growth package for public Instagram profiles.'},
  {id:102,platform:'Instagram',category:'Likes',name:'Instagram Likes · Premium',rate:18,min:50,max:100000,desc:'A sample likes package for eligible public posts.'},
  {id:103,platform:'Instagram',category:'Views',name:'Instagram Reel Views',rate:7,min:500,max:500000,desc:'A demo reel views package with a broad quantity range.'},
  {id:201,platform:'YouTube',category:'Subscribers',name:'YouTube Subscribers · Standard',rate:390,min:50,max:10000,desc:'A sample channel subscriber package. Channel must be public.'},
  {id:202,platform:'YouTube',category:'Views',name:'YouTube Video Views',rate:24,min:500,max:1000000,desc:'A demo video views package for public video URLs.'},
  {id:203,platform:'YouTube',category:'Likes',name:'YouTube Likes',rate:55,min:100,max:50000,desc:'A sample engagement package for public videos.'},
  {id:301,platform:'Facebook',category:'Page Likes',name:'Facebook Page Likes',rate:75,min:100,max:50000,desc:'A demo page likes package for public Facebook pages.'},
  {id:302,platform:'Facebook',category:'Video Views',name:'Facebook Video Views',rate:12,min:500,max:500000,desc:'A sample view package for eligible public videos.'},
  {id:401,platform:'TikTok',category:'Followers',name:'TikTok Followers',rate:115,min:100,max:50000,desc:'A sample follower package for public TikTok profiles.'},
  {id:402,platform:'TikTok',category:'Views',name:'TikTok Video Views',rate:5,min:1000,max:1000000,desc:'A demo views package for public TikTok videos.'},
  {id:501,platform:'Telegram',category:'Members',name:'Telegram Channel Members',rate:160,min:100,max:50000,desc:'A sample member package for public Telegram channels.'},
  {id:601,platform:'X (Twitter)',category:'Followers',name:'X Profile Followers',rate:210,min:100,max:25000,desc:'A demo follower package for public X profiles.'}
];

const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem('boostly_' + key)) ?? fallback;
  } catch {
    return fallback;
  }
};

const save = (key, value) => {
  localStorage.setItem('boostly_' + key, JSON.stringify(value));
};

const money = n => '₹' + Number(n || 0).toLocaleString('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

const dateText = d => new Date(d).toLocaleDateString('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric'
});

const escapeHTML = s => String(s).replace(/[&<>"']/g, c => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}[c]));

let orders = read('orders', []);
let balance = read('balance', 0);
let transactions = read('transactions', []);
let tickets = read('tickets', []);
let pendingOrder = null;
let selectedAmount = 0;

function toast(message) {
  const el = $('#toast');
  if (!el) return;

  el.textContent = message;
  el.classList.add('show');

  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => {
    el.classList.remove('show');
  }, 2600);
}

/* ---------------- NAVIGATION ---------------- */

function navigate() {
  let page = (location.hash || '#dashboard').slice(1);

  if (!$('#page-' + page)) {
    page = 'dashboard';
  }

  $$('.page').forEach(p => {
    p.classList.toggle('active', p.id === 'page-' + page);
  });

  $$('.nav-link').forEach(a => {
    a.classList.toggle('active', a.dataset.page === page);
  });

  const labels = {
    dashboard: 'Overview',
    'new-order': 'New Order',
    services: 'Services',
    orders: 'Order History',
    wallet: 'Add Funds',
    support: 'Support Center',
    faq: 'FAQ'
  };

  $('#crumb').textContent = labels[page] || 'Overview';
  $('#pageHeading').textContent =
    page === 'dashboard' ? 'Dashboard Overview' : labels[page];

  $('#sidebar').classList.remove('open');

  if (page === 'dashboard') renderDashboard();
  if (page === 'orders') renderOrders();
  if (page === 'wallet') renderWallet();
  if (page === 'services') renderCatalog();
  if (page === 'support') renderTickets();

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

window.addEventListener('hashchange', navigate);

$('#menuToggle').addEventListener('click', () => {
  $('#sidebar').classList.toggle('open');
});

$('#notificationBtn').addEventListener('click', () => {
  toast('You’re all caught up!');
});

/* Close mobile sidebar when clicking outside it */
document.addEventListener('click', event => {
  const sidebar = $('#sidebar');
  const toggle = $('#menuToggle');

  if (
    window.innerWidth <= 760 &&
    sidebar.classList.contains('open') &&
    !sidebar.contains(event.target) &&
    !toggle.contains(event.target)
  ) {
    sidebar.classList.remove('open');
  }
});

/* ---------------- DASHBOARD ---------------- */

function updateStats() {
  const progress = orders.filter(o => o.status === 'In progress').length;
  const completed = orders.filter(o => o.status === 'Completed').length;

  $('#statOrders').textContent = orders.length;
  $('#statProgress').textContent = progress;
  $('#statCompleted').textContent = completed;
  $('#statBalance').textContent = money(balance);
}

function renderDashboard() {
  updateStats();

  const recent = [...orders].reverse().slice(0, 4);

  $('#recentOrders').innerHTML = recent.length
    ? recent.map(o => `
      <div class="recent-order">
        <strong>${escapeHTML(o.service)}</strong>
        <span class="status ${o.status.toLowerCase().replace(' ', '-')}">${escapeHTML(o.status)}</span>
        <small>#${escapeHTML(o.id)} · ${Number(o.quantity).toLocaleString('en-IN')} units · ${money(o.charge)}</small>
      </div>
    `).join('')
    : `
      <div class="empty-state">
        <span>▤</span>
        <strong>No orders yet</strong>
        <p>Your orders will show up here once you place one.</p>
        <a href="#new-order" class="small-btn">Create your first order</a>
      </div>
    `;
}

/* ---------------- NEW ORDER ---------------- */

function fillCategories() {
  const platform = $('#platformSelect').value;

  const categories = [
    ...new Set(
      services
        .filter(s => s.platform === platform)
        .map(s => s.category)
    )
  ];

  $('#categorySelect').innerHTML =
    '<option value="">Choose a category</option>' +
    categories.map(c => `<option>${escapeHTML(c)}</option>`).join('');

  $('#serviceSelect').innerHTML =
    '<option value="">Select a service</option>';

  $('#quantity').value = '';
  resetServiceInfo();
}

function fillServices() {
  const platform = $('#platformSelect').value;
  const category = $('#categorySelect').value;

  const list = services.filter(s =>
    s.platform === platform && s.category === category
  );

  $('#serviceSelect').innerHTML =
    '<option value="">Select a service</option>' +
    list.map(s => `<option value="${s.id}">${escapeHTML(s.name)}</option>`).join('');

  $('#quantity').value = '';
  resetServiceInfo();
}

function resetServiceInfo() {
  const service = services.find(
    s => s.id === Number($('#serviceSelect').value)
  );

  if (!service) {
    $('#serviceDescription').textContent =
      'Service details, delivery limits and rate will appear here.';

    $('#quantityHint').textContent =
      'Select a service to view limits.';

    $('#quantity').removeAttribute('min');
    $('#quantity').removeAttribute('max');

    $('#charge').textContent = '₹0.00';
    $('#summaryService').textContent = '—';
    $('#summaryQty').textContent = '—';
    $('#summaryRate').textContent = '—';
    $('#summaryCharge').textContent = '₹0.00';

    return;
  }

  $('#serviceDescription').textContent = service.desc;

  $('#quantityHint').textContent =
    `Minimum: ${service.min.toLocaleString('en-IN')} · Maximum: ${service.max.toLocaleString('en-IN')}`;

  $('#quantity').min = service.min;
  $('#quantity').max = service.max;

  updateCharge();
}

function updateCharge() {
  const service = services.find(
    s => s.id === Number($('#serviceSelect').value)
  );

  const quantity = Number($('#quantity').value);

  const charge =
    service && quantity > 0
      ? service.rate * quantity / 1000
      : 0;

  $('#charge').textContent = money(charge);

  $('#summaryService').textContent =
    service ? service.name : '—';

  $('#summaryQty').textContent =
    quantity ? quantity.toLocaleString('en-IN') : '—';

  $('#summaryRate').textContent =
    service ? money(service.rate) + ' / 1K' : '—';

  $('#summaryCharge').textContent = money(charge);
}

$('#platformSelect').addEventListener('change', fillCategories);
$('#categorySelect').addEventListener('change', fillServices);
$('#serviceSelect').addEventListener('change', () => {
  $('#quantity').value = '';
  resetServiceInfo();
});
$('#quantity').addEventListener('input', updateCharge);

$('#orderForm').addEventListener('submit', event => {
  event.preventDefault();

  const service = services.find(
    s => s.id === Number($('#serviceSelect').value)
  );

  const quantity = Number($('#quantity').value);
  const link = $('#orderLink').value.trim();

  if (!service) {
    return toast('Please select a service.');
  }

  if (quantity < service.min || quantity > service.max) {
    return toast(
      `Quantity must be between ${service.min} and ${service.max}.`
    );
  }

  const charge = service.rate * quantity / 1000;

  if (charge > balance) {
    return toast('Insufficient demo wallet balance. Please add funds.');
  }

  pendingOrder = {
    service: service.name,
    platform: service.platform,
    quantity,
    link,
    charge,
    status: 'Pending'
  };

  $('#modalDetails').innerHTML = `
    <div><strong>Service:</strong> ${escapeHTML(service.name)}</div>
    <div><strong>Quantity:</strong> ${quantity.toLocaleString('en-IN')}</div>
    <div><strong>Target:</strong> ${escapeHTML(link)}</div>
    <div><strong>Charge:</strong> ${money(charge)}</div>
  `;

  $('#confirmModal').classList.add('open');
});

function closeModal() {
  $('#confirmModal').classList.remove('open');
  pendingOrder = null;
}

$('#modalClose').addEventListener('click', closeModal);
$('#cancelOrder').addEventListener('click', closeModal);

$('#confirmModal').addEventListener('click', event => {
  if (event.target.id === 'confirmModal') {
    closeModal();
  }
});

$('#confirmOrder').addEventListener('click', () => {
  if (!pendingOrder) return;

  if (pendingOrder.charge > balance) {
    closeModal();
    return toast('Insufficient demo wallet balance.');
  }

  const order = {
    ...pendingOrder,
    id: Date.now().toString().slice(-8),
    date: new Date().toISOString()
  };

  orders.push(order);
  balance -= order.charge;

  transactions.push({
    type: 'Order payment',
    amount: -order.charge,
    date: new Date().toISOString()
  });

  save('orders', orders);
  save('balance', balance);
  save('transactions', transactions);

  closeModal();

  $('#orderForm').reset();
  resetServiceInfo();

  renderDashboard();
  toast('Your demo order has been created!');

  location.hash = '#orders';
});

/* ---------------- ORDER HISTORY ---------------- */

function renderOrders() {
  const filter = $('#orderStatusFilter').value;

  const list = orders
    .filter(o => !filter || o.status === filter)
    .slice()
    .reverse();

  $('#orderCount').textContent = `${list.length} orders found`;

  $('#ordersTable').innerHTML = list.length
    ? list.map(o => `
      <tr>
        <td>#${escapeHTML(o.id)}</td>
        <td>${escapeHTML(o.service)}</td>
        <td>${Number(o.quantity).toLocaleString('en-IN')}</td>
        <td>${money(o.charge)}</td>
        <td>
          <span class="status ${o.status.toLowerCase().replace(' ', '-')}">
            ${escapeHTML(o.status)}
          </span>
        </td>
        <td>${dateText(o.date)}</td>
      </tr>
    `).join('')
    : `<tr><td colspan="6"><div class="empty-state">No orders found.</div></td></tr>`;
}

$('#orderStatusFilter').addEventListener('change', renderOrders);

/* ---------------- SERVICES CATALOG ---------------- */

function renderCatalog() {
  const search = $('#serviceSearch').value.toLowerCase();
  const platform = $('#serviceFilter').value;

  const list = services.filter(s =>
    (!platform || s.platform === platform) &&
    (
      s.name.toLowerCase().includes(search) ||
      s.category.toLowerCase().includes(search)
    )
  );

  $('#serviceCatalog').innerHTML = list.length
    ? list.map(s => `
      <article class="service-card">
        <div class="service-card-top">
          <span class="platform-tag">${escapeHTML(s.platform)}</span>
          <span class="platform-tag">${escapeHTML(s.category)}</span>
        </div>

        <h3>${escapeHTML(s.name)}</h3>
        <p>${escapeHTML(s.desc)}</p>

        <div class="service-card-bottom">
          <strong>${money(s.rate)} <small>/ 1K</small></strong>
          <button class="small-btn" data-order-service="${s.id}">
            Order now →
          </button>
        </div>
      </article>
    `).join('')
    : `<div class="empty-state">No matching services found.</div>`;
}

$('#serviceSearch').addEventListener('input', renderCatalog);
$('#serviceFilter').addEventListener('change', renderCatalog);

/* Event delegation keeps catalog buttons working after re-render */
$('#serviceCatalog').addEventListener('click', event => {
  const button = event.target.closest('[data-order-service]');
  if (!button) return;

  const service = services.find(
    s => s.id === Number(button.dataset.orderService)
  );

  if (!service) return;

  location.hash = '#new-order';

  $('#platformSelect').value = service.platform;
  fillCategories();

  $('#categorySelect').value = service.category;
  fillServices();

  $('#serviceSelect').value = String(service.id);
  resetServiceInfo();

  window.scrollTo({ top: 0, behavior: 'smooth' });
});

/* ---------------- WALLET ---------------- */

function renderWallet() {
  $('#walletBalance').textContent = money(balance);
  $('#statBalance').textContent = money(balance);

  $('#transactionsList').innerHTML = transactions.length
    ? [...transactions].reverse().map(t => `
      <div class="transaction-row">
        <span>
          ${escapeHTML(t.type)}
          <small>${dateText(t.date)}</small>
        </span>

        <strong style="color:${t.amount >= 0 ? '#70dcb0' : '#ff9292'}">
          ${t.amount >= 0 ? '+' : ''}${money(t.amount)}
        </strong>
      </div>
    `).join('')
    : `<div class="empty-state">No transactions yet.</div>`;
}

$$('[data-amount]').forEach(button => {
  button.addEventListener('click', () => {
    selectedAmount = Number(button.dataset.amount);

    $('#customAmount').value = selectedAmount;

    $$('[data-amount]').forEach(b => {
      b.classList.toggle('selected', b === button);
    });
  });
});

$('#customAmount').addEventListener('input', () => {
  selectedAmount = Number($('#customAmount').value);

  $$('[data-amount]').forEach(button => {
    button.classList.toggle(
      'selected',
      Number(button.dataset.amount) === selectedAmount
    );
  });
});

$('#addFundsBtn').addEventListener('click', () => {
  const amount = Number($('#customAmount').value || selectedAmount);

  if (!Number.isFinite(amount) || amount < 1) {
    return toast('Enter a valid amount.');
  }

  balance += amount;

  transactions.push({
    type: 'Demo wallet credit',
    amount,
    date: new Date().toISOString()
  });

  save('balance', balance);
  save('transactions', transactions);

  $('#customAmount').value = '';
  selectedAmount = 0;

  $$('[data-amount]').forEach(b => {
    b.classList.remove('selected');
  });

  renderWallet();
  updateStats();

  toast(`${money(amount)} added to your demo wallet.`);
});

/* ---------------- SUPPORT TICKETS ---------------- */

function renderTickets() {
  $('#ticketsList').innerHTML = tickets.length
    ? [...tickets].reverse().map(t => `
      <div class="ticket-item">
        <strong>${escapeHTML(t.subject)}</strong>
        <small>
          ${escapeHTML(t.topic)} · ${dateText(t.date)} · ${escapeHTML(t.status)}
        </small>
        <p>${escapeHTML(t.message)}</p>
      </div>
    `).join('')
    : `<div class="empty-state">You haven't created any tickets yet.</div>`;
}

$('#supportForm').addEventListener('submit', event => {
  event.preventDefault();

  tickets.push({
    subject: $('#ticketSubject').value.trim(),
    topic: $('#ticketTopic').value,
    message: $('#ticketMessage').value.trim(),
    status: 'Open',
    date: new Date().toISOString()
  });

  save('tickets', tickets);

  $('#supportForm').reset();

  renderTickets();
  toast('Support ticket submitted successfully!');
});

/* ---------------- WINTER STAR ANIMATION ---------------- */

function initSnow() {
  const canvas = $('#boostly-snow');
  const ctx = canvas.getContext('2d');

  let width;
  let height;
  let flakes = [];

  function resize() {
    const ratio = window.devicePixelRatio || 1;

    canvas.width = window.innerWidth * ratio;
    canvas.height = window.innerHeight * ratio;

    canvas.style.width = window.innerWidth + 'px';
    canvas.style.height = window.innerHeight + 'px';

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    width = window.innerWidth;
    height = window.innerHeight;

    flakes = Array.from({ length: 75 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() * 2.2 + 0.7,
      speed: Math.random() * 0.8 + 0.35,
      drift: Math.random() * 0.5 - 0.25,
      opacity: Math.random() * 0.65 + 0.2,
      rotation: Math.random() * Math.PI
    }));
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);

    flakes.forEach(f => {
      f.y += f.speed;
      f.x += f.drift + Math.sin(f.y * 0.012) * 0.25;
      f.rotation += 0.006;

      if (f.y > height + 10) {
        f.y = -10;
        f.x = Math.random() * width;
      }

      if (f.x > width + 10) f.x = -10;
      if (f.x < -10) f.x = width + 10;

      ctx.save();

      ctx.translate(f.x, f.y);
      ctx.rotate(f.rotation);
      ctx.globalAlpha = f.opacity;

      ctx.strokeStyle = '#dceaff';
      ctx.lineWidth = f.size * 0.65;
      ctx.shadowColor = '#9fcaff';
      ctx.shadowBlur = 7;

      /* Four-armed winter star */
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 4);
        ctx.beginPath();
        ctx.moveTo(-f.size * 2, 0);
        ctx.lineTo(f.size * 2, 0);
        ctx.stroke();
      }

      ctx.restore();
    });

    requestAnimationFrame(draw);
  }

  window.addEventListener('resize', resize);

  resize();
  draw();
}

/* ---------------- INITIALIZE APP ---------------- */

fillCategories();
renderDashboard();
renderCatalog();
renderWallet();
renderTickets();
navigate();
initSnow();
