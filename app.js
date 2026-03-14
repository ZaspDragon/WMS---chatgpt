const DATA_FILES = [
  'inventory_items',
  'companies',
  'subscriptions',
  'employees',
  'freight_deliveries',
  'receiver_qrs',
  'notifications',
  'product_tracking',
  'performance_metrics',
  'containers',
  'deliveries',
  'activity_logs',
  'scan_logs',
  'asns'
];

const state = {
  inventory: [],
  companies: [],
  subscriptions: [],
  employees: [],
  freight: [],
  receiverQrs: [],
  notifications: [],
  productTracking: [],
  performance: [],
  raw: {}
};

function normalizeCollection(data, keyName = 'id') {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== 'object') return [];
  return Object.entries(data).flatMap(([key, value]) => {
    if (Array.isArray(value)) return value.map(v => (typeof v === 'object' ? { ...v, [keyName]: v[keyName] || key } : { value: v, [keyName]: key }));
    if (value && typeof value === 'object') return [{ ...value, [keyName]: value[keyName] || key }];
    return [{ value, [keyName]: key }];
  });
}

async function fetchJson(file) {
  const res = await fetch(`./data/${file}.json`);
  if (!res.ok) throw new Error(`Failed to load ${file}.json`);
  return res.json();
}

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

function statusBadge(status = 'unknown') {
  const text = String(status).replaceAll('_', ' ');
  const lower = String(status).toLowerCase();
  let cls = '';
  if (/(active|processed|complete|success|premium|paid|received)/.test(lower)) cls = 'green';
  else if (/(hold|pending|trial|warning)/.test(lower)) cls = 'amber';
  else if (/(error|failed|inactive|cancelled|blocked)/.test(lower)) cls = 'red';
  return `<span class="badge ${cls}">${text}</span>`;
}

function byText(value) {
  return String(value ?? '').toLowerCase();
}

function renderSummary() {
  const cards = [
    ['Inventory items', state.inventory.length],
    ['Companies', state.companies.length],
    ['Employees', state.employees.length],
    ['Freight records', state.freight.length],
    ['Receiver QRs', state.receiverQrs.length],
    ['Notifications', state.notifications.length]
  ];
  document.getElementById('summaryCards').innerHTML = cards.map(([label, value]) => `
    <article class="summary-card">
      <div class="label">${label}</div>
      <div class="value">${value}</div>
    </article>
  `).join('');
}

function fillFilters() {
  const companySelect = document.getElementById('companyFilter');
  const statusSelect = document.getElementById('statusFilter');
  const companyOptions = state.companies.map(c => `<option value="${c.id}">${c.name || c.id}</option>`).join('');
  companySelect.insertAdjacentHTML('beforeend', companyOptions);

  const statuses = [...new Set(state.inventory.map(item => item.status).filter(Boolean))].sort();
  statusSelect.insertAdjacentHTML('beforeend', statuses.map(status => `<option value="${status}">${status.replaceAll('_', ' ')}</option>`).join(''));
}

function getCompanyName(companyId) {
  return state.companies.find(c => c.id === companyId)?.name || companyId || '—';
}

function renderInventory() {
  const q = byText(document.getElementById('globalSearch').value);
  const companyId = document.getElementById('companyFilter').value;
  const status = document.getElementById('statusFilter').value;
  let rows = state.inventory.filter(item => {
    const searchBlob = [item.name, item.item_number, item.location, item.static_uid, item.status, item.notes, item.inspector, getCompanyName(item.company_id)].map(byText).join(' ');
    return (!q || searchBlob.includes(q)) && (!companyId || item.company_id === companyId) && (!status || item.status === status);
  });

  document.getElementById('inventoryCount').textContent = `${rows.length} visible`;
  const body = document.getElementById('inventoryBody');
  if (!rows.length) {
    body.innerHTML = '<tr><td colspan="7" class="empty">No matching inventory items.</td></tr>';
    return;
  }
  body.innerHTML = rows.slice(0, 250).map(item => `
    <tr>
      <td><strong>${item.name || 'Unnamed item'}</strong><br><span class="muted">${item.static_uid || item.id}</span></td>
      <td>${item.item_number || '—'}</td>
      <td>${getCompanyName(item.company_id)}</td>
      <td>${item.quantity ?? '—'}</td>
      <td>${statusBadge(item.status)}</td>
      <td>${item.location || '—'}</td>
      <td>${formatDate(item.last_updated || item.created_at)}</td>
    </tr>
  `).join('');
}

function renderCompanies() {
  const root = document.getElementById('companyCards');
  root.innerHTML = state.companies.map(company => {
    const sub = state.subscriptions.find(s => s.company_id === company.id) || {};
    return `
      <article class="company-card">
        <div class="note-title">${company.name || company.id}</div>
        <div class="muted">${company.email || 'No email'}</div>
        <p>${statusBadge(company.subscription_status || sub.status || 'unknown')} ${statusBadge(sub.plan || 'custom')}</p>
        <p><strong>Users:</strong> ${sub.users ?? '—'}<br>
        <strong>Monthly scans:</strong> ${sub.monthly_scans ?? '—'} / ${sub.monthly_limit ?? '—'}<br>
        <strong>Features:</strong> ${(company.features || sub.features_enabled || []).join(', ') || '—'}</p>
      </article>
    `;
  }).join('');
}

function renderEmployees() {
  const q = byText(document.getElementById('globalSearch').value);
  const rows = state.employees.filter(emp => [emp.first_name, emp.last_name, emp.email, emp.role, emp.department, emp.username, getCompanyName(emp.company_id)].map(byText).join(' ').includes(q));
  document.getElementById('employeeCount').textContent = `${rows.length} visible`;
  document.getElementById('employeeBody').innerHTML = rows.map(emp => `
    <tr>
      <td><strong>${[emp.first_name, emp.last_name].filter(Boolean).join(' ') || emp.username || 'Unknown'}</strong></td>
      <td>${statusBadge(emp.role || 'user')}</td>
      <td>${emp.department || '—'}</td>
      <td>${getCompanyName(emp.company_id)}</td>
      <td>${emp.email || '—'}</td>
      <td>${emp.employee_id || emp.id}</td>
    </tr>
  `).join('') || '<tr><td colspan="6" class="empty">No matching employees.</td></tr>';
}

function renderFreight() {
  document.getElementById('freightBody').innerHTML = state.freight.map(item => `
    <tr>
      <td>${item.delivery_id || item.id || '—'}</td>
      <td>${item.po_number || '—'}</td>
      <td>${statusBadge(item.status)}</td>
      <td>${item.received_by || item.signed_by || '—'}</td>
      <td>${formatDate(item.arrival_time || item.processed_at)}</td>
    </tr>
  `).join('') || '<tr><td colspan="5" class="empty">No freight records found.</td></tr>';

  document.getElementById('receiverBody').innerHTML = state.receiverQrs.map(item => `
    <tr>
      <td>${item.receiver_name || '—'}</td>
      <td>${item.department || '—'}</td>
      <td>${item.can_receive_freight ? statusBadge('yes') : statusBadge('no')}</td>
      <td>${formatDate(item.created_at)}</td>
    </tr>
  `).join('') || '<tr><td colspan="4" class="empty">No receiver QR records found.</td></tr>';
}

function renderActivity() {
  document.getElementById('notificationList').innerHTML = state.notifications.map(item => `
    <article class="note">
      <div class="note-title">${item.title || item.type || 'Notification'}</div>
      <div class="muted">${item.message || item.details || JSON.stringify(item).slice(0, 120)}</div>
    </article>
  `).join('') || '<div class="muted">No notifications.</div>';

  document.getElementById('metricCards').innerHTML = state.performance.flatMap(metric => Object.entries(metric).filter(([k]) => !['company_id','id'].includes(k)).map(([label, value]) => `
    <article class="mini-card">
      <div class="label">${label.replaceAll('_', ' ')}</div>
      <div class="value">${value}</div>
    </article>
  `)).join('') || '<div class="muted">No performance metrics.</div>';

  document.getElementById('trackingBody').innerHTML = state.productTracking.slice(0, 50).map(item => `
    <tr>
      <td>${statusBadge(item.activity_type || 'event')}</td>
      <td>${item.product_id || '—'}</td>
      <td>${item.user_id || '—'}</td>
      <td>${formatDate(item.timestamp)}</td>
      <td>${item.details ? JSON.stringify(item.details).slice(0, 90) : '—'}</td>
    </tr>
  `).join('') || '<tr><td colspan="5" class="empty">No tracking events.</td></tr>';
}

function renderRawData() {
  document.getElementById('rawDataGrid').innerHTML = Object.entries(state.raw).map(([name, data]) => {
    const count = Array.isArray(data) ? data.length : (data && typeof data === 'object' ? Object.keys(data).length : 0);
    return `
      <article class="mini-card">
        <div class="note-title">${name}.json</div>
        <div class="muted">Records: ${count}</div>
        <pre class="muted" style="white-space: pre-wrap; margin: 10px 0 0; font-size: .78rem;">${escapeHtml(JSON.stringify(Array.isArray(data) ? data[0] ?? [] : Object.values(data || {})[0] ?? data, null, 2).slice(0, 260))}</pre>
      </article>
    `;
  }).join('');
}

function escapeHtml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function wireFilters() {
  ['globalSearch', 'companyFilter', 'statusFilter'].forEach(id => {
    document.getElementById(id).addEventListener('input', () => {
      renderInventory();
      renderEmployees();
    });
    document.getElementById(id).addEventListener('change', () => {
      renderInventory();
      renderEmployees();
    });
  });

  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
    });
  });
}

async function init() {
  try {
    const loaded = await Promise.all(DATA_FILES.map(async name => [name, await fetchJson(name)]));
    state.raw = Object.fromEntries(loaded);
    state.inventory = normalizeCollection(state.raw.inventory_items);
    state.companies = normalizeCollection(state.raw.companies);
    state.subscriptions = normalizeCollection(state.raw.subscriptions, 'company_id');
    state.employees = normalizeCollection(state.raw.employees);
    state.freight = normalizeCollection(state.raw.freight_deliveries, 'delivery_id');
    state.receiverQrs = normalizeCollection(state.raw.receiver_qrs);
    state.notifications = normalizeCollection(state.raw.notifications, 'owner_id');
    state.productTracking = normalizeCollection(state.raw.product_tracking, 'owner_id');
    state.performance = normalizeCollection(state.raw.performance_metrics, 'company_id');

    renderSummary();
    fillFilters();
    renderInventory();
    renderCompanies();
    renderEmployees();
    renderFreight();
    renderActivity();
    renderRawData();
    wireFilters();
  } catch (error) {
    document.getElementById('summaryCards').innerHTML = `<article class="summary-card"><div class="label">Load error</div><div class="value" style="font-size:1rem">${error.message}</div></article>`;
    console.error(error);
  }
}

init();
