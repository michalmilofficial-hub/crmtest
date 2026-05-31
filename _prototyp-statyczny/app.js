/* =====================================================================
   Apliko CRM — aplikacja jednoplikowa (client-side, localStorage)
   ===================================================================== */
"use strict";

/* ---------- Stałe i konfiguracja ---------- */
const STAGES = [
  { id: "new", name: "Nowe", color: "gray" },
  { id: "qualified", name: "Zakwalifikowane", color: "blue" },
  { id: "proposal", name: "Oferta", color: "orange" },
  { id: "negotiation", name: "Negocjacje", color: "purple" },
  { id: "won", name: "Wygrane", color: "green" },
  { id: "lost", name: "Przegrane", color: "red" },
];

const LS_USERS = "apliko_users";
const LS_SESSION = "apliko_session";

/* ---------- Stan aplikacji ---------- */
let currentUser = null; // { name, email }
let db = null; // dane bieżącego użytkownika
let currentView = "dashboard";

/* =====================================================================
   POMOCNICZE
   ===================================================================== */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

function escapeHtml(str) {
  if (str == null) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function initials(name) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] || "") + (parts[1]?.[0] || "")).toUpperCase() || "?";
}

function formatMoney(value) {
  const n = Number(value) || 0;
  return n.toLocaleString("pl-PL", {
    style: "currency",
    currency: "PLN",
    maximumFractionDigits: 0,
  });
}

function formatDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d)) return "—";
  return d.toLocaleDateString("pl-PL", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function isOverdue(iso) {
  if (!iso) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(iso) < today;
}

/* Prosty (niekryptograficzny) hash hasła — wystarczający dla dema offline */
function hashPassword(pw) {
  let h = 5381;
  for (let i = 0; i < pw.length; i++) {
    h = (h * 33) ^ pw.charCodeAt(i);
  }
  return (h >>> 0).toString(16);
}

function toast(message, type = "") {
  const el = document.createElement("div");
  el.className = "toast " + type;
  el.textContent = message;
  $("#toast-container").appendChild(el);
  setTimeout(() => {
    el.style.transition = "opacity .3s, transform .3s";
    el.style.opacity = "0";
    el.style.transform = "translateY(10px)";
    setTimeout(() => el.remove(), 300);
  }, 2600);
}

/* =====================================================================
   WARSTWA DANYCH (localStorage)
   ===================================================================== */
function getUsers() {
  try {
    return JSON.parse(localStorage.getItem(LS_USERS)) || {};
  } catch {
    return {};
  }
}

function saveUsers(users) {
  localStorage.setItem(LS_USERS, JSON.stringify(users));
}

function dataKey(email) {
  return "apliko_data_" + email;
}

function loadData(email) {
  try {
    const raw = localStorage.getItem(dataKey(email));
    if (raw) return JSON.parse(raw);
  } catch {}
  return seedData();
}

function saveData() {
  if (currentUser) {
    localStorage.setItem(dataKey(currentUser.email), JSON.stringify(db));
  }
}

/* Dane startowe — przykładowe rekordy dla nowego konta */
function seedData() {
  const now = Date.now();
  const day = 86400000;
  const c1 = uid(),
    c2 = uid(),
    c3 = uid();
  const k1 = uid(),
    k2 = uid(),
    k3 = uid();
  return {
    companies: [
      { id: c1, name: "TechNova Sp. z o.o.", industry: "Technologia", website: "technova.pl", phone: "+48 22 100 20 30", city: "Warszawa", size: "50-200", createdAt: now },
      { id: c2, name: "GreenFood S.A.", industry: "Spożywczy", website: "greenfood.pl", phone: "+48 12 555 44 33", city: "Kraków", size: "200-500", createdAt: now },
      { id: c3, name: "BudMax", industry: "Budownictwo", website: "budmax.pl", phone: "+48 61 700 80 90", city: "Poznań", size: "10-50", createdAt: now },
    ],
    contacts: [
      { id: k1, name: "Anna Nowak", email: "anna.nowak@technova.pl", phone: "+48 600 100 200", position: "Dyrektor IT", companyId: c1, status: "klient", createdAt: now },
      { id: k2, name: "Piotr Wiśniewski", email: "p.wisniewski@greenfood.pl", phone: "+48 600 300 400", position: "Kierownik zakupów", companyId: c2, status: "lead", createdAt: now },
      { id: k3, name: "Marta Lewandowska", email: "marta@budmax.pl", phone: "+48 600 500 600", position: "Właściciel", companyId: c3, status: "lead", createdAt: now },
    ],
    deals: [
      { id: uid(), title: "Wdrożenie systemu ERP", value: 85000, stage: "negotiation", contactId: k1, companyId: c1, closeDate: new Date(now + 14 * day).toISOString(), createdAt: now },
      { id: uid(), title: "Dostawa opakowań eko", value: 32000, stage: "proposal", contactId: k2, companyId: c2, closeDate: new Date(now + 21 * day).toISOString(), createdAt: now },
      { id: uid(), title: "Modernizacja hali", value: 120000, stage: "qualified", contactId: k3, companyId: c3, closeDate: new Date(now + 40 * day).toISOString(), createdAt: now },
      { id: uid(), title: "Licencje oprogramowania", value: 18000, stage: "won", contactId: k1, companyId: c1, closeDate: new Date(now - 5 * day).toISOString(), createdAt: now },
      { id: uid(), title: "Audyt bezpieczeństwa", value: 24000, stage: "new", contactId: k1, companyId: c1, closeDate: new Date(now + 30 * day).toISOString(), createdAt: now },
    ],
    tasks: [
      { id: uid(), title: "Zadzwonić do Anny Nowak", due: new Date(now + 1 * day).toISOString(), done: false, contactId: k1, createdAt: now },
      { id: uid(), title: "Wysłać ofertę do GreenFood", due: new Date(now - 1 * day).toISOString(), done: false, contactId: k2, createdAt: now },
      { id: uid(), title: "Przygotować prezentację ERP", due: new Date(now + 3 * day).toISOString(), done: false, contactId: k1, createdAt: now },
      { id: uid(), title: "Spotkanie z BudMax", due: new Date(now + 7 * day).toISOString(), done: true, contactId: k3, createdAt: now },
    ],
  };
}

/* Skróty dostępu */
const findCompany = (id) => db.companies.find((c) => c.id === id);
const findContact = (id) => db.contacts.find((c) => c.id === id);

/* =====================================================================
   AUTORYZACJA
   ===================================================================== */
function initAuth() {
  $("#show-register").addEventListener("click", (e) => {
    e.preventDefault();
    $("#login-form").classList.add("hidden");
    $("#register-form").classList.remove("hidden");
  });
  $("#show-login").addEventListener("click", (e) => {
    e.preventDefault();
    $("#register-form").classList.add("hidden");
    $("#login-form").classList.remove("hidden");
  });

  $("#register-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("#reg-name").value.trim();
    const email = $("#reg-email").value.trim().toLowerCase();
    const pw = $("#reg-password").value;
    const errEl = $("#register-error");
    errEl.textContent = "";

    if (pw.length < 6) {
      errEl.textContent = "Hasło musi mieć co najmniej 6 znaków.";
      return;
    }
    const users = getUsers();
    if (users[email]) {
      errEl.textContent = "Konto z tym adresem e-mail już istnieje.";
      return;
    }
    users[email] = { name, email, password: hashPassword(pw) };
    saveUsers(users);
    toast("Konto utworzone — witamy!", "success");
    login(email, pw);
  });

  $("#login-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const email = $("#login-email").value.trim().toLowerCase();
    const pw = $("#login-password").value;
    const errEl = $("#login-error");
    errEl.textContent = "";

    const users = getUsers();
    const user = users[email];
    if (!user || user.password !== hashPassword(pw)) {
      errEl.textContent = "Nieprawidłowy e-mail lub hasło.";
      return;
    }
    login(email, pw);
  });

  $("#logout-btn").addEventListener("click", logout);
}

function login(email) {
  const users = getUsers();
  const user = users[email];
  currentUser = { name: user.name, email: user.email };
  localStorage.setItem(LS_SESSION, email);
  db = loadData(email);
  saveData();
  startApp();
}

function logout() {
  localStorage.removeItem(LS_SESSION);
  currentUser = null;
  db = null;
  $("#app").classList.add("hidden");
  $("#auth-screen").classList.remove("hidden");
  $("#login-form").reset();
  $("#register-form").reset();
  $("#login-error").textContent = "";
}

function checkSession() {
  const email = localStorage.getItem(LS_SESSION);
  if (email && getUsers()[email]) {
    currentUser = { name: getUsers()[email].name, email };
    db = loadData(email);
    startApp();
  }
}

function startApp() {
  $("#auth-screen").classList.add("hidden");
  $("#app").classList.remove("hidden");
  $("#user-name").textContent = currentUser.name;
  $("#user-email").textContent = currentUser.email;
  $("#user-avatar").textContent = initials(currentUser.name);
  navigate("dashboard");
}

/* =====================================================================
   NAWIGACJA
   ===================================================================== */
const VIEW_TITLES = {
  dashboard: "Pulpit",
  contacts: "Kontakty",
  companies: "Firmy",
  deals: "Transakcje",
  tasks: "Zadania",
};

const ACTION_LABELS = {
  contacts: "+ Nowy kontakt",
  companies: "+ Nowa firma",
  deals: "+ Nowa transakcja",
  tasks: "+ Nowe zadanie",
  dashboard: "+ Dodaj",
};

function initNav() {
  $$(".nav-item").forEach((item) => {
    item.addEventListener("click", (e) => {
      e.preventDefault();
      navigate(item.dataset.view);
    });
  });

  $("#primary-action").addEventListener("click", () => {
    if (currentView === "contacts") openContactForm();
    else if (currentView === "companies") openCompanyForm();
    else if (currentView === "deals") openDealForm();
    else if (currentView === "tasks") openTaskForm();
    else openContactForm();
  });

  $("#global-search").addEventListener("input", () => render());
}

function navigate(view) {
  currentView = view;
  $$(".nav-item").forEach((i) => i.classList.toggle("active", i.dataset.view === view));
  $("#view-title").textContent = VIEW_TITLES[view];
  $("#primary-action").textContent = ACTION_LABELS[view] || "+ Dodaj";
  $("#global-search").value = "";
  render();
}

function render() {
  const c = $("#view-container");
  if (currentView === "dashboard") c.innerHTML = renderDashboard();
  else if (currentView === "contacts") renderContacts(c);
  else if (currentView === "companies") renderCompanies(c);
  else if (currentView === "deals") renderDeals(c);
  else if (currentView === "tasks") renderTasks(c);
}

function searchTerm() {
  return $("#global-search").value.trim().toLowerCase();
}

/* =====================================================================
   PULPIT
   ===================================================================== */
function renderDashboard() {
  const openDeals = db.deals.filter((d) => d.stage !== "won" && d.stage !== "lost");
  const openValue = openDeals.reduce((s, d) => s + Number(d.value || 0), 0);
  const wonValue = db.deals
    .filter((d) => d.stage === "won")
    .reduce((s, d) => s + Number(d.value || 0), 0);
  const pendingTasks = db.tasks.filter((t) => !t.done);
  const overdueTasks = pendingTasks.filter((t) => isOverdue(t.due));

  // Lejek sprzedaży
  const funnel = STAGES.filter((s) => s.id !== "lost").map((s) => {
    const list = db.deals.filter((d) => d.stage === s.id);
    return {
      ...s,
      count: list.length,
      value: list.reduce((sum, d) => sum + Number(d.value || 0), 0),
    };
  });
  const maxFunnel = Math.max(1, ...funnel.map((f) => f.value));

  const upcoming = [...pendingTasks]
    .sort((a, b) => new Date(a.due) - new Date(b.due))
    .slice(0, 5);

  return `
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-label">Otwarte transakcje</div>
        <div class="stat-value">${openDeals.length}</div>
        <div class="stat-meta">${formatMoney(openValue)} w toku</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Wygrana sprzedaż</div>
        <div class="stat-value">${formatMoney(wonValue)}</div>
        <div class="stat-meta up">Zamknięte transakcje</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Kontakty</div>
        <div class="stat-value">${db.contacts.length}</div>
        <div class="stat-meta">${db.companies.length} firm</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Zadania do zrobienia</div>
        <div class="stat-value">${pendingTasks.length}</div>
        <div class="stat-meta ${overdueTasks.length ? "" : "up"}">${
    overdueTasks.length ? overdueTasks.length + " po terminie" : "Wszystko na czas"
  }</div>
      </div>
    </div>

    <div class="two-col">
      <div class="card">
        <div class="card-header"><h3>Lejek sprzedaży</h3></div>
        <div style="padding:18px 22px;">
          ${funnel
            .map(
              (f) => `
            <div style="margin-bottom:14px;">
              <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:5px;">
                <span><span class="badge badge-${f.color}">${f.name}</span> · ${f.count}</span>
                <span style="font-weight:600;">${formatMoney(f.value)}</span>
              </div>
              <div style="background:var(--border-light);border-radius:6px;height:8px;overflow:hidden;">
                <div style="height:100%;width:${(f.value / maxFunnel) * 100}%;background:var(--accent);border-radius:6px;transition:width .4s;"></div>
              </div>
            </div>`
            )
            .join("")}
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3>Nadchodzące zadania</h3></div>
        <div class="task-list">
          ${
            upcoming.length
              ? upcoming
                  .map((t) => {
                    const contact = findContact(t.contactId);
                    const od = isOverdue(t.due);
                    return `
              <div class="task-item">
                <div class="task-body">
                  <div class="task-title">${escapeHtml(t.title)}</div>
                  <div class="task-meta ${od ? "overdue" : ""}">
                    ${formatDate(t.due)}${contact ? " · " + escapeHtml(contact.name) : ""}
                  </div>
                </div>
              </div>`;
                  })
                  .join("")
              : `<div class="empty-state"><div class="empty-icon">✓</div><p>Brak zaplanowanych zadań</p></div>`
          }
        </div>
      </div>
    </div>`;
}

/* =====================================================================
   KONTAKTY
   ===================================================================== */
function renderContacts(container) {
  const term = searchTerm();
  let list = [...db.contacts].sort((a, b) => b.createdAt - a.createdAt);
  if (term) {
    list = list.filter((c) => {
      const comp = findCompany(c.companyId);
      return (
        c.name.toLowerCase().includes(term) ||
        (c.email || "").toLowerCase().includes(term) ||
        (c.position || "").toLowerCase().includes(term) ||
        (comp && comp.name.toLowerCase().includes(term))
      );
    });
  }

  container.innerHTML = `
    <div class="card">
      ${
        list.length
          ? `<table class="table">
        <thead><tr>
          <th>Imię i nazwisko</th><th>Firma</th><th>Stanowisko</th>
          <th>E-mail</th><th>Status</th><th></th>
        </tr></thead>
        <tbody>
          ${list
            .map((c) => {
              const comp = findCompany(c.companyId);
              const badge = c.status === "klient" ? "green" : c.status === "lead" ? "blue" : "gray";
              return `<tr data-id="${c.id}">
              <td><div class="cell-name"><div class="avatar">${initials(c.name)}</div><span class="cell-strong">${escapeHtml(c.name)}</span></div></td>
              <td>${comp ? escapeHtml(comp.name) : "—"}</td>
              <td>${escapeHtml(c.position) || "—"}</td>
              <td>${escapeHtml(c.email) || "—"}</td>
              <td><span class="badge badge-${badge}">${escapeHtml(c.status || "—")}</span></td>
              <td><div class="row-actions">
                <button class="icon-btn" data-edit="${c.id}" title="Edytuj">✎</button>
                <button class="icon-btn danger" data-del="${c.id}" title="Usuń">🗑</button>
              </div></td>
            </tr>`;
            })
            .join("")}
        </tbody>
      </table>`
          : emptyState("○", "Brak kontaktów", "Dodaj pierwszy kontakt, aby rozpocząć.")
      }
    </div>`;

  $$("tr[data-id]", container).forEach((tr) =>
    tr.addEventListener("click", (e) => {
      if (e.target.closest("[data-edit],[data-del]")) return;
      showContactDetail(tr.dataset.id);
    })
  );
  bindRowActions(container, openContactForm, "kontakt", "contacts");
}

function openContactForm(id) {
  const c = id ? findContact(id) : null;
  const companyOptions = db.companies
    .map((co) => `<option value="${co.id}" ${c && c.companyId === co.id ? "selected" : ""}>${escapeHtml(co.name)}</option>`)
    .join("");

  openModal(c ? "Edytuj kontakt" : "Nowy kontakt", `
    <form id="entity-form">
      <div class="field"><label>Imię i nazwisko *</label><input name="name" required value="${c ? escapeHtml(c.name) : ""}" /></div>
      <div class="form-row">
        <div class="field"><label>E-mail</label><input name="email" type="email" value="${c ? escapeHtml(c.email) : ""}" /></div>
        <div class="field"><label>Telefon</label><input name="phone" value="${c ? escapeHtml(c.phone) : ""}" /></div>
      </div>
      <div class="form-row">
        <div class="field"><label>Stanowisko</label><input name="position" value="${c ? escapeHtml(c.position) : ""}" /></div>
        <div class="field"><label>Status</label>
          <select name="status">
            <option value="lead" ${c && c.status === "lead" ? "selected" : ""}>Lead</option>
            <option value="klient" ${c && c.status === "klient" ? "selected" : ""}>Klient</option>
            <option value="nieaktywny" ${c && c.status === "nieaktywny" ? "selected" : ""}>Nieaktywny</option>
          </select>
        </div>
      </div>
      <div class="field"><label>Firma</label><select name="companyId"><option value="">— brak —</option>${companyOptions}</select></div>
      <div class="modal-actions">
        <button type="button" class="btn btn-secondary" data-close>Anuluj</button>
        <button type="submit" class="btn btn-primary">Zapisz</button>
      </div>
    </form>`);

  $("#entity-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const data = {
      name: f.get("name").trim(),
      email: f.get("email").trim(),
      phone: f.get("phone").trim(),
      position: f.get("position").trim(),
      status: f.get("status"),
      companyId: f.get("companyId") || null,
    };
    if (c) Object.assign(c, data);
    else db.contacts.push({ id: uid(), createdAt: Date.now(), ...data });
    saveData();
    closeModal();
    render();
    toast(c ? "Kontakt zaktualizowany" : "Kontakt dodany", "success");
  });
}

function showContactDetail(id) {
  const c = findContact(id);
  if (!c) return;
  const comp = findCompany(c.companyId);
  const deals = db.deals.filter((d) => d.contactId === id);
  const tasks = db.tasks.filter((t) => t.contactId === id);

  openModal(c.name, `
    <div class="detail-section">
      <h4>Dane kontaktowe</h4>
      <div class="detail-row"><span class="label">E-mail</span><span>${escapeHtml(c.email) || "—"}</span></div>
      <div class="detail-row"><span class="label">Telefon</span><span>${escapeHtml(c.phone) || "—"}</span></div>
      <div class="detail-row"><span class="label">Stanowisko</span><span>${escapeHtml(c.position) || "—"}</span></div>
      <div class="detail-row"><span class="label">Firma</span><span>${comp ? escapeHtml(comp.name) : "—"}</span></div>
      <div class="detail-row"><span class="label">Status</span><span>${escapeHtml(c.status)}</span></div>
    </div>
    <div class="detail-section">
      <h4>Transakcje (${deals.length})</h4>
      ${deals.length ? deals.map((d) => `<div class="detail-row"><span>${escapeHtml(d.title)}</span><span>${formatMoney(d.value)}</span></div>`).join("") : '<p style="color:var(--text-tertiary);font-size:14px;">Brak transakcji</p>'}
    </div>
    <div class="detail-section">
      <h4>Zadania (${tasks.length})</h4>
      ${tasks.length ? tasks.map((t) => `<div class="detail-row"><span>${escapeHtml(t.title)}</span><span>${t.done ? "✓ wykonane" : formatDate(t.due)}</span></div>`).join("") : '<p style="color:var(--text-tertiary);font-size:14px;">Brak zadań</p>'}
    </div>
    <div class="modal-actions">
      <button type="button" class="btn btn-secondary" data-close>Zamknij</button>
      <button type="button" class="btn btn-primary" id="detail-edit">Edytuj</button>
    </div>`);
  $("#detail-edit").addEventListener("click", () => openContactForm(id));
}

/* =====================================================================
   FIRMY
   ===================================================================== */
function renderCompanies(container) {
  const term = searchTerm();
  let list = [...db.companies].sort((a, b) => b.createdAt - a.createdAt);
  if (term) {
    list = list.filter(
      (c) =>
        c.name.toLowerCase().includes(term) ||
        (c.industry || "").toLowerCase().includes(term) ||
        (c.city || "").toLowerCase().includes(term)
    );
  }

  container.innerHTML = `
    <div class="card">
      ${
        list.length
          ? `<table class="table">
        <thead><tr><th>Nazwa</th><th>Branża</th><th>Miasto</th><th>Kontakty</th><th>Wielkość</th><th></th></tr></thead>
        <tbody>
          ${list
            .map((c) => {
              const contacts = db.contacts.filter((k) => k.companyId === c.id).length;
              return `<tr data-id="${c.id}">
              <td><div class="cell-name"><div class="avatar" style="background:linear-gradient(135deg,var(--teal),var(--accent));">${initials(c.name)}</div><span class="cell-strong">${escapeHtml(c.name)}</span></div></td>
              <td>${escapeHtml(c.industry) || "—"}</td>
              <td>${escapeHtml(c.city) || "—"}</td>
              <td>${contacts}</td>
              <td>${escapeHtml(c.size) || "—"}</td>
              <td><div class="row-actions">
                <button class="icon-btn" data-edit="${c.id}" title="Edytuj">✎</button>
                <button class="icon-btn danger" data-del="${c.id}" title="Usuń">🗑</button>
              </div></td>
            </tr>`;
            })
            .join("")}
        </tbody></table>`
          : emptyState("▢", "Brak firm", "Dodaj pierwszą firmę.")
      }
    </div>`;

  $$("tr[data-id]", container).forEach((tr) =>
    tr.addEventListener("click", (e) => {
      if (e.target.closest("[data-edit],[data-del]")) return;
      showCompanyDetail(tr.dataset.id);
    })
  );
  bindRowActions(container, openCompanyForm, "firmę", "companies");
}

function openCompanyForm(id) {
  const c = id ? findCompany(id) : null;
  openModal(c ? "Edytuj firmę" : "Nowa firma", `
    <form id="entity-form">
      <div class="field"><label>Nazwa firmy *</label><input name="name" required value="${c ? escapeHtml(c.name) : ""}" /></div>
      <div class="form-row">
        <div class="field"><label>Branża</label><input name="industry" value="${c ? escapeHtml(c.industry) : ""}" /></div>
        <div class="field"><label>Miasto</label><input name="city" value="${c ? escapeHtml(c.city) : ""}" /></div>
      </div>
      <div class="form-row">
        <div class="field"><label>Strona www</label><input name="website" value="${c ? escapeHtml(c.website) : ""}" /></div>
        <div class="field"><label>Telefon</label><input name="phone" value="${c ? escapeHtml(c.phone) : ""}" /></div>
      </div>
      <div class="field"><label>Wielkość (liczba pracowników)</label>
        <select name="size">
          ${["1-10", "10-50", "50-200", "200-500", "500+"].map((s) => `<option ${c && c.size === s ? "selected" : ""}>${s}</option>`).join("")}
        </select>
      </div>
      <div class="modal-actions">
        <button type="button" class="btn btn-secondary" data-close>Anuluj</button>
        <button type="submit" class="btn btn-primary">Zapisz</button>
      </div>
    </form>`);

  $("#entity-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const data = {
      name: f.get("name").trim(),
      industry: f.get("industry").trim(),
      city: f.get("city").trim(),
      website: f.get("website").trim(),
      phone: f.get("phone").trim(),
      size: f.get("size"),
    };
    if (c) Object.assign(c, data);
    else db.companies.push({ id: uid(), createdAt: Date.now(), ...data });
    saveData();
    closeModal();
    render();
    toast(c ? "Firma zaktualizowana" : "Firma dodana", "success");
  });
}

function showCompanyDetail(id) {
  const c = findCompany(id);
  if (!c) return;
  const contacts = db.contacts.filter((k) => k.companyId === id);
  const deals = db.deals.filter((d) => d.companyId === id);
  openModal(c.name, `
    <div class="detail-section">
      <h4>Informacje</h4>
      <div class="detail-row"><span class="label">Branża</span><span>${escapeHtml(c.industry) || "—"}</span></div>
      <div class="detail-row"><span class="label">Miasto</span><span>${escapeHtml(c.city) || "—"}</span></div>
      <div class="detail-row"><span class="label">Strona www</span><span>${escapeHtml(c.website) || "—"}</span></div>
      <div class="detail-row"><span class="label">Telefon</span><span>${escapeHtml(c.phone) || "—"}</span></div>
      <div class="detail-row"><span class="label">Wielkość</span><span>${escapeHtml(c.size) || "—"}</span></div>
    </div>
    <div class="detail-section">
      <h4>Kontakty (${contacts.length})</h4>
      ${contacts.length ? contacts.map((k) => `<div class="detail-row"><span>${escapeHtml(k.name)}</span><span>${escapeHtml(k.position) || ""}</span></div>`).join("") : '<p style="color:var(--text-tertiary);font-size:14px;">Brak kontaktów</p>'}
    </div>
    <div class="detail-section">
      <h4>Transakcje (${deals.length})</h4>
      ${deals.length ? deals.map((d) => `<div class="detail-row"><span>${escapeHtml(d.title)}</span><span>${formatMoney(d.value)}</span></div>`).join("") : '<p style="color:var(--text-tertiary);font-size:14px;">Brak transakcji</p>'}
    </div>
    <div class="modal-actions">
      <button type="button" class="btn btn-secondary" data-close>Zamknij</button>
      <button type="button" class="btn btn-primary" id="detail-edit">Edytuj</button>
    </div>`);
  $("#detail-edit").addEventListener("click", () => openCompanyForm(id));
}

/* =====================================================================
   TRANSAKCJE (pipeline z przeciąganiem)
   ===================================================================== */
function renderDeals(container) {
  const term = searchTerm();
  let deals = db.deals;
  if (term) {
    deals = deals.filter((d) => {
      const comp = findCompany(d.companyId);
      return d.title.toLowerCase().includes(term) || (comp && comp.name.toLowerCase().includes(term));
    });
  }

  container.innerHTML = `<div class="pipeline">
    ${STAGES.map((s) => {
      const list = deals.filter((d) => d.stage === s.id);
      const sum = list.reduce((t, d) => t + Number(d.value || 0), 0);
      return `<div class="pipeline-col" data-stage="${s.id}">
        <div class="pipeline-col-head">
          <span><span class="badge badge-${s.color}">${s.name}</span></span>
          <span class="count">${list.length}</span>
        </div>
        <div class="pipeline-col-sum">${formatMoney(sum)}</div>
        <div class="pipeline-cards" data-stage="${s.id}">
          ${list
            .map((d) => {
              const comp = findCompany(d.companyId);
              return `<div class="deal-card" draggable="true" data-id="${d.id}">
              <div class="deal-title">${escapeHtml(d.title)}</div>
              <div class="deal-company">${comp ? escapeHtml(comp.name) : "—"}</div>
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span class="deal-value">${formatMoney(d.value)}</span>
                <span style="font-size:12px;color:var(--text-tertiary);">${formatDate(d.closeDate)}</span>
              </div>
            </div>`;
            })
            .join("")}
        </div>
      </div>`;
    }).join("")}
  </div>`;

  // Klik karty -> edycja
  $$(".deal-card", container).forEach((card) => {
    card.addEventListener("click", () => openDealForm(card.dataset.id));
    card.addEventListener("dragstart", (e) => {
      card.classList.add("dragging");
      e.dataTransfer.setData("text/plain", card.dataset.id);
    });
    card.addEventListener("dragend", () => card.classList.remove("dragging"));
  });

  // Strefy upuszczania
  $$(".pipeline-cards", container).forEach((zone) => {
    zone.addEventListener("dragover", (e) => {
      e.preventDefault();
      zone.closest(".pipeline-col").classList.add("drag-over");
    });
    zone.addEventListener("dragleave", () => zone.closest(".pipeline-col").classList.remove("drag-over"));
    zone.addEventListener("drop", (e) => {
      e.preventDefault();
      zone.closest(".pipeline-col").classList.remove("drag-over");
      const id = e.dataTransfer.getData("text/plain");
      const deal = db.deals.find((d) => d.id === id);
      const newStage = zone.dataset.stage;
      if (deal && deal.stage !== newStage) {
        deal.stage = newStage;
        saveData();
        render();
        const st = STAGES.find((s) => s.id === newStage);
        toast(`Przeniesiono do: ${st.name}`, "success");
      }
    });
  });
}

function openDealForm(id) {
  const d = id ? db.deals.find((x) => x.id === id) : null;
  const companyOptions = db.companies
    .map((co) => `<option value="${co.id}" ${d && d.companyId === co.id ? "selected" : ""}>${escapeHtml(co.name)}</option>`)
    .join("");
  const contactOptions = db.contacts
    .map((k) => `<option value="${k.id}" ${d && d.contactId === k.id ? "selected" : ""}>${escapeHtml(k.name)}</option>`)
    .join("");
  const stageOptions = STAGES.map(
    (s) => `<option value="${s.id}" ${d && d.stage === s.id ? "selected" : ""}>${s.name}</option>`
  ).join("");
  const closeVal = d && d.closeDate ? new Date(d.closeDate).toISOString().slice(0, 10) : "";

  openModal(d ? "Edytuj transakcję" : "Nowa transakcja", `
    <form id="entity-form">
      <div class="field"><label>Nazwa transakcji *</label><input name="title" required value="${d ? escapeHtml(d.title) : ""}" /></div>
      <div class="form-row">
        <div class="field"><label>Wartość (PLN)</label><input name="value" type="number" min="0" step="any" value="${d ? d.value : ""}" /></div>
        <div class="field"><label>Etap</label><select name="stage">${stageOptions}</select></div>
      </div>
      <div class="form-row">
        <div class="field"><label>Firma</label><select name="companyId"><option value="">— brak —</option>${companyOptions}</select></div>
        <div class="field"><label>Kontakt</label><select name="contactId"><option value="">— brak —</option>${contactOptions}</select></div>
      </div>
      <div class="field"><label>Przewidywana data zamknięcia</label><input name="closeDate" type="date" value="${closeVal}" /></div>
      <div class="modal-actions">
        ${d ? '<button type="button" class="btn btn-danger" id="deal-delete" style="margin-right:auto;">Usuń</button>' : ""}
        <button type="button" class="btn btn-secondary" data-close>Anuluj</button>
        <button type="submit" class="btn btn-primary">Zapisz</button>
      </div>
    </form>`);

  $("#entity-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const data = {
      title: f.get("title").trim(),
      value: Number(f.get("value")) || 0,
      stage: f.get("stage"),
      companyId: f.get("companyId") || null,
      contactId: f.get("contactId") || null,
      closeDate: f.get("closeDate") ? new Date(f.get("closeDate")).toISOString() : null,
    };
    if (d) Object.assign(d, data);
    else db.deals.push({ id: uid(), createdAt: Date.now(), ...data });
    saveData();
    closeModal();
    render();
    toast(d ? "Transakcja zaktualizowana" : "Transakcja dodana", "success");
  });

  if (d) {
    $("#deal-delete").addEventListener("click", () => {
      if (confirm(`Usunąć transakcję „${d.title}”?`)) {
        db.deals = db.deals.filter((x) => x.id !== id);
        saveData();
        closeModal();
        render();
        toast("Transakcja usunięta");
      }
    });
  }
}

/* =====================================================================
   ZADANIA
   ===================================================================== */
let taskFilter = "all";

function renderTasks(container) {
  const term = searchTerm();
  let list = [...db.tasks];
  if (taskFilter === "open") list = list.filter((t) => !t.done);
  else if (taskFilter === "done") list = list.filter((t) => t.done);
  else if (taskFilter === "overdue") list = list.filter((t) => !t.done && isOverdue(t.due));
  if (term) list = list.filter((t) => t.title.toLowerCase().includes(term));
  list.sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    return new Date(a.due || 0) - new Date(b.due || 0);
  });

  container.innerHTML = `
    <div class="section-bar">
      <div class="filter-tabs">
        ${[
          ["all", "Wszystkie"],
          ["open", "Do zrobienia"],
          ["overdue", "Po terminie"],
          ["done", "Wykonane"],
        ]
          .map(([k, l]) => `<button class="filter-tab ${taskFilter === k ? "active" : ""}" data-filter="${k}">${l}</button>`)
          .join("")}
      </div>
    </div>
    <div class="card">
      ${
        list.length
          ? `<div class="task-list">${list
              .map((t) => {
                const contact = findContact(t.contactId);
                const od = !t.done && isOverdue(t.due);
                return `<div class="task-item ${t.done ? "completed" : ""}" data-id="${t.id}">
                <div class="task-check ${t.done ? "done" : ""}" data-toggle="${t.id}">${t.done ? "✓" : ""}</div>
                <div class="task-body" data-edit="${t.id}" style="cursor:pointer;">
                  <div class="task-title">${escapeHtml(t.title)}</div>
                  <div class="task-meta ${od ? "overdue" : ""}">${formatDate(t.due)}${contact ? " · " + escapeHtml(contact.name) : ""}</div>
                </div>
                <button class="icon-btn danger" data-del="${t.id}" title="Usuń">🗑</button>
              </div>`;
              })
              .join("")}</div>`
          : emptyState("✓", "Brak zadań", "Dodaj zadanie, aby zaplanować pracę.")
      }
    </div>`;

  $$(".filter-tab", container).forEach((b) =>
    b.addEventListener("click", () => {
      taskFilter = b.dataset.filter;
      renderTasks(container);
    })
  );
  $$("[data-toggle]", container).forEach((el) =>
    el.addEventListener("click", () => {
      const t = db.tasks.find((x) => x.id === el.dataset.toggle);
      t.done = !t.done;
      saveData();
      renderTasks(container);
    })
  );
  $$("[data-edit]", container).forEach((el) =>
    el.addEventListener("click", () => openTaskForm(el.dataset.edit))
  );
  $$("[data-del]", container).forEach((el) =>
    el.addEventListener("click", (e) => {
      e.stopPropagation();
      db.tasks = db.tasks.filter((x) => x.id !== el.dataset.del);
      saveData();
      renderTasks(container);
      toast("Zadanie usunięte");
    })
  );
}

function openTaskForm(id) {
  const t = id ? db.tasks.find((x) => x.id === id) : null;
  const contactOptions = db.contacts
    .map((k) => `<option value="${k.id}" ${t && t.contactId === k.id ? "selected" : ""}>${escapeHtml(k.name)}</option>`)
    .join("");
  const dueVal = t && t.due ? new Date(t.due).toISOString().slice(0, 10) : "";

  openModal(t ? "Edytuj zadanie" : "Nowe zadanie", `
    <form id="entity-form">
      <div class="field"><label>Treść zadania *</label><input name="title" required value="${t ? escapeHtml(t.title) : ""}" /></div>
      <div class="form-row">
        <div class="field"><label>Termin</label><input name="due" type="date" value="${dueVal}" /></div>
        <div class="field"><label>Powiązany kontakt</label><select name="contactId"><option value="">— brak —</option>${contactOptions}</select></div>
      </div>
      <div class="modal-actions">
        <button type="button" class="btn btn-secondary" data-close>Anuluj</button>
        <button type="submit" class="btn btn-primary">Zapisz</button>
      </div>
    </form>`);

  $("#entity-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const data = {
      title: f.get("title").trim(),
      due: f.get("due") ? new Date(f.get("due")).toISOString() : null,
      contactId: f.get("contactId") || null,
    };
    if (t) Object.assign(t, data);
    else db.tasks.push({ id: uid(), done: false, createdAt: Date.now(), ...data });
    saveData();
    closeModal();
    render();
    toast(t ? "Zadanie zaktualizowane" : "Zadanie dodane", "success");
  });
}

/* =====================================================================
   WSPÓLNE: stan pusty, akcje wierszy, modal
   ===================================================================== */
function emptyState(icon, title, text) {
  return `<div class="empty-state"><div class="empty-icon">${icon}</div><h3>${title}</h3><p>${text}</p></div>`;
}

function bindRowActions(container, editFn, label, collection) {
  $$("[data-edit]", container).forEach((b) =>
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      editFn(b.dataset.edit);
    })
  );
  $$("[data-del]", container).forEach((b) =>
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      const id = b.dataset.del;
      if (confirm(`Czy na pewno usunąć ${label}?`)) {
        db[collection] = db[collection].filter((x) => x.id !== id);
        // Czyszczenie powiązań przy usuwaniu firmy/kontaktu
        if (collection === "companies") {
          db.contacts.forEach((c) => c.companyId === id && (c.companyId = null));
          db.deals.forEach((d) => d.companyId === id && (d.companyId = null));
        }
        if (collection === "contacts") {
          db.deals.forEach((d) => d.contactId === id && (d.contactId = null));
          db.tasks.forEach((t) => t.contactId === id && (t.contactId = null));
        }
        saveData();
        render();
        toast("Usunięto");
      }
    })
  );
}

/* ---------- Modal ---------- */
function openModal(title, bodyHtml) {
  $("#modal-title").textContent = title;
  $("#modal-body").innerHTML = bodyHtml;
  $("#modal-overlay").classList.remove("hidden");
  $$("[data-close]", $("#modal-body")).forEach((b) => b.addEventListener("click", closeModal));
  // Autofocus na pierwsze pole
  const first = $("#modal-body input, #modal-body select, #modal-body textarea");
  if (first) setTimeout(() => first.focus(), 50);
}

function closeModal() {
  $("#modal-overlay").classList.add("hidden");
  $("#modal-body").innerHTML = "";
}

function initModal() {
  $("#modal-close").addEventListener("click", closeModal);
  $("#modal-overlay").addEventListener("click", (e) => {
    if (e.target === $("#modal-overlay")) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !$("#modal-overlay").classList.contains("hidden")) closeModal();
  });
}

/* =====================================================================
   START
   ===================================================================== */
document.addEventListener("DOMContentLoaded", () => {
  initAuth();
  initNav();
  initModal();
  checkSession();
});
