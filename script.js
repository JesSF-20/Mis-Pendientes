/* ============================================================
   JS Creative Studio — Mis Pendientes
   Sincronización multi-dispositivo mediante Supabase Auth + DB.
   ============================================================
*/
"use strict";

var SUPABASE_URL = "https://efvlzzxpxhkkipdqqpgx.supabase.co";
var SUPABASE_PUBLISHABLE_KEY = "sb_publishable_PlayD3ZOBifpCEz-nO-p0A_KbdZHWk2";
var STORAGE_KEY = "js-creative-studio-proyectos-v1";
var supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
var currentUser = null;
var cloudReady = false;
var savingQueue = Promise.resolve();
var syncTimer = null;

/* ---------- Iconos SVG en línea ---------- */
function svgIcon(paths, cls) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="' + (cls || "") + '" aria-hidden="true">' + paths + "</svg>";
}
var ICONS = {
  monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8"/><path d="M12 17v4"/>',
  palette: '<path d="M12 22a10 10 0 1 1 10-10c0 2.21-1.79 3-4 3h-2a2 2 0 0 0-1.51 3.31c.29.44.49.92.49 1.69 0 1.1-.9 2-3 2Z"/><circle cx="7.5" cy="10.5" r="0.6" fill="currentColor"/><circle cx="12" cy="7.5" r="0.6" fill="currentColor"/><circle cx="16.5" cy="10.5" r="0.6" fill="currentColor"/>',
  pen: '<path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><circle cx="11" cy="11" r="2"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.59 13.51 6.83 3.98"/><path d="m15.41 6.51-6.82 3.98"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"/>',
  code: '<path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
  rocket: '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>',
  alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
  folder: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  play: '<path d="m6 4 14 8-14 8V4z" fill="currentColor" stroke="none"/>',
  pencil: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>'
};
function icon(name, cls) { return svgIcon(ICONS[name] || ICONS.folder, cls); }

/* ---------- Datos por tipo, prioridad y estado ---------- */
var TYPE_META = {
  web: { label: "Página web", color: "#2F6FBA", soft: "#DCEBFA", icon: "monitor" },
  branding: { label: "Branding", color: "#7A5FD0", soft: "#E9E4FA", icon: "palette" },
  logo: { label: "Logo", color: "#9A6B00", soft: "#FEF3C7", icon: "pen" },
  invitacion: { label: "Invitación", color: "#C2255C", soft: "#FCE7F3", icon: "mail" },
  redes: { label: "Redes sociales", color: "#15803D", soft: "#DCFCE7", icon: "share" },
  otro: { label: "Otro", color: "#5B6B82", soft: "#E6EAF2", icon: "gear" }
};
var TYPE_ORDER = ["web", "branding", "logo", "invitacion", "redes", "otro"];
var SERVICES = [
  { label: "Diseño Web", desc: "Sitios modernos, responsivos y enfocados en la mejor experiencia de usuario.", color: "#2F6FBA", soft: "#DCEBFA", icon: "monitor" },
  { label: "Desarrollo Web", desc: "Páginas y aplicaciones web eficientes y escalables, con enfoque en calidad.", color: "#15803D", soft: "#DCFCE7", icon: "code" },
  { label: "Diseño Gráfico", desc: "Identidad visual, banners, flyers y diseños que comunican tu marca con impacto.", color: "#9A6B00", soft: "#FEF3C7", icon: "pen" },
  { label: "Programación", desc: "Soluciones a medida con tecnologías como Java, HTML, CSS, JavaScript y más.", color: "#7A5FD0", soft: "#E9E4FA", icon: "gear" }
];
var PRIORITY_META = {
  alta: { label: "Alta", color: "#DC2626" },
  media: { label: "Media", color: "#D97706" },
  baja: { label: "Baja", color: "#6F6486" }
};
var STATUS_META = {
  pendiente: { label: "Pendiente", bg: "#ECEAF6", fg: "#5B6B82" },
  en_proceso: { label: "En proceso", bg: "#DCEBFA", fg: "#2F6FBA" },
  entregado: { label: "Entregado", bg: "#DCFCE7", fg: "#15803D" }
};
var GROUP_META = {
  vencidos: { label: "Vencidos", color: "#DC2626", icon: "alert" },
  hoy: { label: "Para hoy", color: "#EA580C", icon: "clock" },
  semana: { label: "Esta semana", color: "#2F6FBA", icon: "calendar" },
  despues: { label: "Más adelante", color: "#7A5FD0", icon: "calendar" },
  sinFecha: { label: "Sin fecha de entrega", color: "#6B7A8F", icon: "folder" }
};
var GROUP_ORDER = ["vencidos", "hoy", "semana", "despues", "sinFecha"];

/* ---------- Fechas (día local) ---------- */
function toKey(d) {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function todayKey() { return toKey(new Date()); }
function addDays(key, n) { var d = new Date(key + "T00:00:00"); d.setDate(d.getDate() + n); return toKey(d); }
function daysBetween(from, to) {
  return Math.round((new Date(to + "T00:00:00") - new Date(from + "T00:00:00")) / 86400000);
}
function formatDue(key) {
  var s = new Date(key + "T00:00:00").toLocaleDateString("es-MX", { weekday: "short", day: "numeric", month: "short" });
  return s.charAt(0).toUpperCase() + s.slice(1);
}
function dueText(due, today) {
  var diff = daysBetween(today, due), base = formatDue(due);
  if (diff < -1) return base + " · venció hace " + (-diff) + " días";
  if (diff === -1) return base + " · venció ayer";
  if (diff === 0) return base + " · ¡vence hoy!";
  if (diff === 1) return base + " · vence mañana";
  return base + " · en " + diff + " días";
}
function esc(s) {
  return String(s || "").replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

/* ---------- Estado y guardado ---------- */
var projects = [];
var localProjects = [];
try {
  var saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  if (Array.isArray(saved)) localProjects = saved;
} catch (e) { localProjects = []; }
var nextId = Math.max(Date.now(), localProjects.reduce(function (m, p) { return Math.max(m, Number(p.id) || 0); }, 0) + 1);
var tab = "activos", typeFilter = "todos", search = "";
var editingId = null, formType = "web", formPriority = "media", formStatus = "pendiente";
var confirmingId = null;

function saveLocal() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(projects)); } catch (e) { } }
function save() {
  saveLocal();
  if (!cloudReady || !currentUser) return Promise.resolve();
  var snapshot = projects.slice();
  savingQueue = savingQueue.catch(function () {}).then(async function () {
    var rows = snapshot.map(toDbProject);
    if (!rows.length) return;
    var result = await supabase.from("projects").upsert(rows, { onConflict: "user_id,id" });
    if (result.error) throw result.error;
  });
  return savingQueue.catch(function (err) { showMessage("No se pudo sincronizar: " + err.message, true); throw err; });
}
function $(id) { return document.getElementById(id); }
function showMessage(message, isError) {
  var el = $("authMessage");
  if (el) { el.textContent = message || ""; el.classList.toggle("is-error", !!isError); }
}
function toDbProject(p) {
  return { id: Number(p.id), user_id: currentUser.id, title: p.title, client: p.client || "", type: p.type,
    due_date: p.dueDate || null, priority: p.priority || "media", status: p.status || "pendiente", notes: p.notes || "" };
}
function fromDbProject(p) {
  return { id: Number(p.id), title: p.title, client: p.client || "", type: p.type,
    dueDate: p.due_date || null, priority: p.priority || "media", status: p.status || "pendiente", notes: p.notes || "" };
}
async function loadCloudProjects() {
  var result = await supabase.from("projects").select("id,title,client,type,due_date,priority,status,notes").eq("user_id", currentUser.id).order("id", { ascending: true });
  if (result.error) throw result.error;
  var cloudProjects = (result.data || []).map(fromDbProject);
  // Primera migración: conserva los registros locales y evita duplicar IDs existentes.
  var migratedKey = "mis-pendientes-local-migrated";
  if (localProjects.length && localStorage.getItem(migratedKey) !== "yes") {
    var existingIds = new Set(cloudProjects.map(function (p) { return String(p.id); }));
    var toMigrate = localProjects.map(function (p) {
      var copy = Object.assign({}, p);
      if (existingIds.has(String(copy.id))) copy.id = Date.now() + Math.floor(Math.random() * 100000);
      existingIds.add(String(copy.id));
      return copy;
    });
    if (toMigrate.length) {
      var inserted = await supabase.from("projects").insert(toMigrate.map(toDbProject));
      if (inserted.error) throw inserted.error;
      cloudProjects = cloudProjects.concat(toMigrate);
    }
    localStorage.setItem(migratedKey, "yes");
  }
  projects = cloudProjects;
  nextId = Math.max(Date.now(), projects.reduce(function (m, p) { return Math.max(m, Number(p.id) || 0); }, 0) + 1);
  saveLocal();
  cloudReady = true;
  render();
}
async function refreshCloudProjects() {
  if (!currentUser || !cloudReady || document.hidden || !$("modal").hidden) return;
  var result = await supabase.from("projects").select("id,title,client,type,due_date,priority,status,notes").eq("user_id", currentUser.id).order("id", { ascending: true });
  if (result.error) return;
  projects = (result.data || []).map(fromDbProject);
  saveLocal();
  render();
}
async function enterApp(user) {
  currentUser = user;
  $("authScreen").hidden = true;
  $("appShell").hidden = false;
  showMessage("");
  try {
    await loadCloudProjects();
    if (syncTimer) clearInterval(syncTimer);
    syncTimer = setInterval(refreshCloudProjects, 10000);
  }
  catch (err) {
    cloudReady = false;
    $("appShell").hidden = true;
    $("authScreen").hidden = false;
    showMessage("No se pudieron cargar tus proyectos: " + err.message, true);
  }
}
async function initializeAuth() {
  var sessionResult = await supabase.auth.getSession();
  if (sessionResult.error) { showMessage(sessionResult.error.message, true); return; }
  if (sessionResult.data.session) await enterApp(sessionResult.data.session.user);
  supabase.auth.onAuthStateChange(function (event, session) {
    if (session && !currentUser) setTimeout(function () { enterApp(session.user); }, 0);
    if (!session) {
      if (syncTimer) clearInterval(syncTimer);
      syncTimer = null; currentUser = null; cloudReady = false; projects = [];
      $("appShell").hidden = true; $("authScreen").hidden = false;
    }
  });
}


function groupOf(p, today, weekEnd) {
  if (!p.dueDate) return "sinFecha";
  if (p.dueDate < today) return "vencidos";
  if (p.dueDate === today) return "hoy";
  if (p.dueDate <= weekEnd) return "semana";
  return "despues";
}
var PRIORITY_WEIGHT = { alta: 0, media: 1, baja: 2 };
function sortProjects(list) {
  return list.slice().sort(function (a, b) {
    if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) return a.dueDate < b.dueDate ? -1 : 1;
    if (a.dueDate && !b.dueDate) return -1;
    if (!a.dueDate && b.dueDate) return 1;
    var pw = PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
    return pw !== 0 ? pw : b.id - a.id;
  });
}

/* ---------- Tarjeta de proyecto ---------- */
function cardHtml(p, today) {
  var meta = TYPE_META[p.type] || TYPE_META.otro;
  var prio = PRIORITY_META[p.priority] || PRIORITY_META.media;
  var st = STATUS_META[p.status] || STATUS_META.pendiente;
  var overdue = p.status !== "entregado" && p.dueDate && p.dueDate < today;
  var dueToday = p.status !== "entregado" && p.dueDate === today;
  var dueStyle = overdue ? "background:#FDE8E8;color:#B91C1C" : dueToday ? "background:#FFF1D6;color:#9A6206" : "background:var(--surface-alt);color:var(--text)";
  var duePill = p.dueDate
    ? '<span class="pill" style="' + dueStyle + '">' + icon("calendar") + esc(p.status === "entregado" ? formatDue(p.dueDate) : dueText(p.dueDate, today)) + "</span>"
    : '<span class="pill" style="background:var(--surface-alt);color:var(--dim)">' + icon("calendar") + "Sin fecha</span>";

  var actionBtn = "";
  if (p.status === "pendiente") actionBtn = '<button type="button" class="btn-action btn-start" data-act="advance" data-id="' + p.id + '">' + icon("play") + "Empezar</button>";
  else if (p.status === "en_proceso") actionBtn = '<button type="button" class="btn-action btn-done" data-act="advance" data-id="' + p.id + '">' + icon("check") + "Marcar entregado</button>";
  else actionBtn = '<button type="button" class="btn-action btn-reopen" data-act="advance" data-id="' + p.id + '">' + icon("undo") + "Reabrir</button>";

  var actions = confirmingId === p.id
    ? '<div class="confirm-row"><span>¿Borrar este proyecto?</span>'
    + '<button type="button" class="btn-delete-yes" data-act="delete" data-id="' + p.id + '">Sí, borrar</button>'
    + '<button type="button" class="btn-cancel" data-act="cancel-delete">Cancelar</button></div>'
    : '<div class="card-actions">' + actionBtn
    + '<button type="button" class="btn-icon" data-act="edit" data-id="' + p.id + '" aria-label="Editar ' + esc(p.title) + '">' + icon("pencil") + "</button>"
    + '<button type="button" class="btn-icon danger" data-act="confirm-delete" data-id="' + p.id + '" aria-label="Borrar ' + esc(p.title) + '">' + icon("trash") + "</button></div>";

  return '<article class="card">'
    + '<div class="card-icon" style="background:' + meta.soft + ";color:" + meta.color + '">' + icon(meta.icon) + "</div>"
    + '<div class="card-body"><div class="card-top"><h3 class="card-title">' + esc(p.title) + "</h3>"
    + '<span class="pill status-pill" style="background:' + st.bg + ";color:" + st.fg + '">' + st.label + "</span></div>"
    + (p.client ? '<p class="card-client">Cliente: ' + esc(p.client) + "</p>" : "")
    + '<div class="card-tags"><span class="pill" style="background:' + meta.soft + ";color:" + meta.color + '">' + meta.label + "</span>"
    + duePill
    + '<span class="pill" style="background:var(--surface-alt)"><span class="dot" style="background:' + prio.color + '"></span>Prioridad ' + prio.label.toLowerCase() + "</span></div>"
    + (p.notes ? '<p class="card-notes">' + esc(p.notes) + "</p>" : "")
    + actions + "</div></article>";
}

/* ---------- Pintar la pantalla ---------- */
function render() {
  var today = todayKey(), weekEnd = addDays(today, 7);
  var active = projects.filter(function (p) { return p.status !== "entregado"; });
  var delivered = projects.filter(function (p) { return p.status === "entregado"; });

  /* Cabecera */
  $("activeCount").textContent = active.length;
  $("activeLabel").textContent = active.length === 1 ? "proyecto por entregar" : "proyectos por entregar";
  var overdueCount = active.filter(function (p) { return p.dueDate && p.dueDate < today; }).length;
  var todayCount = active.filter(function (p) { return p.dueDate === today; }).length;
  var badges = "";
  if (overdueCount) badges += '<span class="badge-pill badge-red">' + icon("alert") + overdueCount + (overdueCount === 1 ? " vencido" : " vencidos") + "</span>";
  if (todayCount) badges += '<span class="badge-pill badge-amber">' + icon("clock") + todayCount + " para hoy</span>";
  if (active.length && !overdueCount && !todayCount) badges += '<span class="badge-pill badge-green">' + icon("check") + "Nada vencido</span>";
  if (delivered.length) badges += '<span class="badge-plain">' + delivered.length + (delivered.length === 1 ? " entregado" : " entregados") + " en total</span>";
  $("summaryBadges").innerHTML = badges;

  var withDate = active.filter(function (p) { return p.dueDate; }).sort(function (a, b) { return a.dueDate < b.dueDate ? -1 : 1; });
  var next = withDate[0];
  if (next) {
    $("nextDue").hidden = false;
    $("nextDue").innerHTML = '<span class="pink">Próxima entrega: </span><strong>' + esc(next.title) + "</strong>"
      + (next.client ? " · " + esc(next.client) : "") + " — " + esc(dueText(next.dueDate, today));
  } else { $("nextDue").hidden = true; }

  /* Pestañas */
  $("tabActivos").textContent = "Pendientes (" + active.length + ")";
  $("tabEntregados").textContent = "Entregados (" + delivered.length + ")";
  $("tabActivos").classList.toggle("active", tab === "activos");
  $("tabEntregados").classList.toggle("active", tab === "entregados");
  $("tabActivos").setAttribute("aria-selected", tab === "activos");
  $("tabEntregados").setAttribute("aria-selected", tab === "entregados");

  /* Filtro */
  function matches(p) {
    if (typeFilter !== "todos" && p.type !== typeFilter) return false;
    var q = search.trim().toLowerCase();
    if (!q) return true;
    return (p.title + " " + p.client + " " + p.notes).toLowerCase().indexOf(q) >= 0;
  }
  var filtering = typeFilter !== "todos" || search.trim() !== "";
  var content = $("content");

  if (projects.length === 0) {
    var icons = TYPE_ORDER.slice(0, 5).map(function (t) {
      var m = TYPE_META[t];
      return '<span class="card-icon" style="background:' + m.soft + ";color:" + m.color + '">' + icon(m.icon) + "</span>";
    }).join("");
    content.innerHTML = '<div class="empty"><img src="img/logo.png" alt="Logo circular de JS Creative Studio" class="empty-logo" />'
      + '<div class="empty-icons">' + icons + "</div>"
      + "<h2>Aún no tienes proyectos registrados</h2>"
      + "<p>Agrega tu primer trabajo — página web, branding, logo, invitación o redes — y quedará guardado aquí para verlo en este equipo o teléfono.</p>"
      + '<button type="button" class="btn-primary" data-act="new">＋ Agregar mi primer proyecto</button></div>';
    return;
  }

  if (tab === "activos") {
    var visible = sortProjects(active.filter(matches));
    if (!visible.length) {
      content.innerHTML = '<div class="center-msg"><p class="big">' + (filtering ? "Nada coincide con esa búsqueda o filtro" : "¡Todo entregado! No tienes nada pendiente") + "</p>"
        + (filtering ? '<button type="button" class="btn-soft" data-act="clear">Limpiar búsqueda y filtros</button>' : "") + "</div>";
      return;
    }
    var byGroup = {};
    visible.forEach(function (p) { var g = groupOf(p, today, weekEnd); (byGroup[g] = byGroup[g] || []).push(p); });
    content.innerHTML = GROUP_ORDER.filter(function (g) { return byGroup[g]; }).map(function (g) {
      var gm = GROUP_META[g];
      return '<section class="group"><h2 class="group-title" style="color:' + gm.color + '">' + icon(gm.icon) + gm.label
        + '<span class="group-count" style="background:' + gm.color + '">' + byGroup[g].length + "</span></h2>"
        + '<div class="cards">' + sortProjects(byGroup[g]).map(function (p) { return cardHtml(p, today); }).join("") + "</div></section>";
    }).join("");
  } else {
    var visDel = sortProjects(delivered.filter(matches));
    if (!visDel.length) {
      content.innerHTML = '<div class="center-msg"><p class="big">' + (filtering ? "Nada coincide con esa búsqueda o filtro" : "Todavía no marcas ningún proyecto como entregado") + "</p>"
        + (filtering ? '<button type="button" class="btn-soft" data-act="clear">Limpiar búsqueda y filtros</button>' : "") + "</div>";
      return;
    }
    content.innerHTML = '<div class="cards" style="margin-top:1.5rem">' + visDel.map(function (p) { return cardHtml(p, today); }).join("") + "</div>";
  }
}

/* ---------- Servicios, filtros y formulario ---------- */
function renderServices() {
  $("servicesGrid").innerHTML = SERVICES.map(function (s) {
    return '<div class="service-card"><span class="icon-circle" style="background:' + s.soft + ";color:" + s.color + '">' + icon(s.icon) + "</span>"
      + '<p class="service-name">' + s.label + '</p><p class="service-desc">' + s.desc + "</p></div>";
  }).join("");
  $("rocketIcon").innerHTML = icon("rocket");
  $("globeIcon").innerHTML = icon("globe");
}
function renderTypeFilters() {
  var html = '<button type="button" class="chip" data-filter="todos" aria-pressed="' + (typeFilter === "todos") + '" style="'
    + (typeFilter === "todos" ? "background:var(--ink-band);color:var(--ink-band-text)" : "background:var(--surface);color:var(--text);border-color:var(--border)") + '">Todos</button>';
  html += TYPE_ORDER.map(function (t) {
    var m = TYPE_META[t], sel = typeFilter === t;
    return '<button type="button" class="chip" data-filter="' + t + '" aria-pressed="' + sel + '" style="'
      + (sel ? "background:" + m.color + ";color:#fff" : "background:" + m.soft + ";color:" + m.color) + '">' + icon(m.icon) + m.label + "</button>";
  }).join("");
  $("typeFilters").innerHTML = html;
}
function renderFormSelectors() {
  $("typeGrid").innerHTML = TYPE_ORDER.map(function (t) {
    var m = TYPE_META[t], sel = formType === t;
    return '<button type="button" class="type-btn" data-type="' + t + '" aria-pressed="' + sel + '" style="'
      + (sel ? "background:" + m.color + ";color:#fff" : "background:" + m.soft + ";color:" + m.color) + '">' + icon(m.icon) + m.label + "</button>";
  }).join("");
  $("priorityRow").innerHTML = Object.keys(PRIORITY_META).map(function (k) {
    var m = PRIORITY_META[k], sel = formPriority === k;
    return '<button type="button" class="pill-btn" data-priority="' + k + '" aria-pressed="' + sel + '" style="'
      + (sel ? "background:" + m.color + ";color:#fff" : "background:var(--surface-alt);color:var(--text)")
      + '"><span class="dot" style="background:' + (sel ? "#fff" : m.color) + '"></span>' + m.label + "</button>";
  }).join("");
  $("statusRow").innerHTML = Object.keys(STATUS_META).map(function (k) {
    var m = STATUS_META[k], sel = formStatus === k;
    return '<button type="button" class="pill-btn" data-status="' + k + '" aria-pressed="' + sel + '" style="'
      + (sel ? "background:" + m.fg + ";color:#fff" : "background:" + m.bg + ";color:" + m.fg) + '">' + m.label + "</button>";
  }).join("");
}
function openForm(project) {
  editingId = project ? project.id : null;
  formType = project ? project.type : "web";
  formPriority = project ? project.priority : "media";
  formStatus = project ? project.status : "pendiente";
  $("formTitle").textContent = project ? "Editar proyecto" : "Nuevo proyecto";
  $("submitBtn").textContent = project ? "Guardar cambios" : "Agregar proyecto";
  $("fTitle").value = project ? project.title : "";
  $("fClient").value = project ? project.client : "";
  $("fDue").value = project && project.dueDate ? project.dueDate : "";
  $("fNotes").value = project ? project.notes : "";
  $("statusBlock").hidden = !project;
  $("titleError").hidden = true;
  renderFormSelectors();
  $("modal").hidden = false;
  $("fTitle").focus();
}
function closeForm() { $("modal").hidden = true; editingId = null; }

/* ---------- Eventos ---------- */
document.addEventListener("click", async function (e) {
  var chip = e.target.closest("[data-filter]");
  if (chip) { var f = chip.getAttribute("data-filter"); typeFilter = typeFilter === f && f !== "todos" ? "todos" : f; renderTypeFilters(); render(); return; }
  var tb = e.target.closest("[data-type]"); if (tb) { formType = tb.getAttribute("data-type"); renderFormSelectors(); return; }
  var pb = e.target.closest("[data-priority]"); if (pb) { formPriority = pb.getAttribute("data-priority"); renderFormSelectors(); return; }
  var sb = e.target.closest("[data-status]"); if (sb) { formStatus = sb.getAttribute("data-status"); renderFormSelectors(); return; }

  var btn = e.target.closest("[data-act]"); if (!btn) return;
  var act = btn.getAttribute("data-act"), id = Number(btn.getAttribute("data-id"));
  var proj = projects.filter(function (p) { return p.id === id; })[0];
  if (act === "new") openForm(null);
  if (act === "clear") { search = ""; $("searchInput").value = ""; typeFilter = "todos"; renderTypeFilters(); render(); }
  if (act === "advance" && proj) {
    proj.status = proj.status === "pendiente" ? "en_proceso" : proj.status === "en_proceso" ? "entregado" : "pendiente";
    try { await save(); } catch (err) { /* mensaje visible */ } render();
  }
  if (act === "edit" && proj) openForm(proj);
  if (act === "confirm-delete") { confirmingId = id; render(); }
  if (act === "cancel-delete") { confirmingId = null; render(); }
  if (act === "delete") {
    projects = projects.filter(function (p) { return p.id !== id; }); confirmingId = null;
    if (cloudReady && currentUser) {
      var removed = await supabase.from("projects").delete().eq("user_id", currentUser.id).eq("id", id);
      if (removed.error) { showMessage("No se pudo borrar: " + removed.error.message, true); await loadCloudProjects(); return; }
    }
    saveLocal(); render();
  }
});
$("signOutBtn").addEventListener("click", async function () {
  await supabase.auth.signOut();
});
$("searchInput").addEventListener("input", function (e) { search = e.target.value; render(); });
$("tabActivos").addEventListener("click", function () { tab = "activos"; render(); });
$("tabEntregados").addEventListener("click", function () { tab = "entregados"; render(); });
$("newProjectBtn").addEventListener("click", function () { openForm(null); });
$("closeFormBtn").addEventListener("click", closeForm);
$("modalBackdrop").addEventListener("click", closeForm);
$("projectForm").addEventListener("submit", async function (e) {
  e.preventDefault();
  var title = $("fTitle").value.trim();
  if (!title) { $("titleError").hidden = false; return; }
  var fields = {
    title: title, client: $("fClient").value.trim(), type: formType,
    dueDate: $("fDue").value ? $("fDue").value : null,
    priority: formPriority, status: formStatus, notes: $("fNotes").value.trim()
  };
  if (editingId != null) {
    projects = projects.map(function (p) { return p.id === editingId ? Object.assign({}, p, fields) : p; });
  } else {
    fields.status = "pendiente";
    projects.push(Object.assign({ id: nextId++ }, fields));
  }
  try { await save(); closeForm(); render(); }
  catch (err) { /* el error de sincronización ya se muestra */ }
});

/* ---------- Acceso ---------- */
$("authForm").addEventListener("submit", async function (e) {
  e.preventDefault();
  var email = $("authEmail").value.trim(), password = $("authPassword").value;
  $("authSubmit").disabled = true;
  showMessage("Conectando...");
  var result = await supabase.auth.signInWithPassword({ email: email, password: password });
  $("authSubmit").disabled = false;
  if (result.error) { showMessage(result.error.message, true); return; }
  await enterApp(result.data.user);
});
$("createAccountBtn").addEventListener("click", async function () {
  var email = $("authEmail").value.trim(), password = $("authPassword").value;
  if (!email || password.length < 6) { showMessage("Escribe tu correo y una contraseña de al menos 6 caracteres.", true); return; }
  showMessage("Creando cuenta...");
  var result = await supabase.auth.signUp({ email: email, password: password });
  if (result.error) { showMessage(result.error.message, true); return; }
  if (result.data.session) await enterApp(result.data.user);
  else showMessage("Cuenta creada. Revisa tu correo para confirmar el registro y después inicia sesión.");
});

/* ---------- Arranque ---------- */
renderServices();
renderTypeFilters();
render();
initializeAuth();
