// Estrutura da tela, componentes, gráficos e regras compartilhadas.
const KEY = "primefitness-demo-v1";
let S;
function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    // Os dados são relativos à data: em outro dia, a demonstração recomeça.
    if (saved && saved.day === iso(TODAY)) return saved;
  } catch {}
  return buildState();
}
function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {}
}
function resetDemo() {
  try { localStorage.removeItem(KEY); } catch {}
  S = buildState();
  closeModal();
  render();
  toast("Dados de demonstração restaurados");
}

/* ---------- formatação ---------- */
const $ = (s) => document.querySelector(s);
const icon = (n) => `<i data-lucide="${n}"></i>`;
const esc = (s) => String(s ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
const money = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const cents = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const num = (v, d = 1) => v.toLocaleString("pt-BR", { maximumFractionDigits: d });
const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0) + "%";
const dm = (s) => (s ? fromISO(s).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) : "—");
const dmy = (s) => (s ? fromISO(s).toLocaleDateString("pt-BR") : "—");
const monthName = (shift) => new Date(TODAY.getFullYear(), TODAY.getMonth() + shift, 1).toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const hh = (h) => String(h).padStart(2, "0") + "h";
const initials = (n) => esc(n.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase());
const shortName = (n) => {
  const p = n.split(" ");
  return p.length > 1 ? p[0] + " " + p[p.length - 1][0] + "." : p[0];
};
const sum = (list, f) => list.reduce((a, x) => a + f(x), 0);

/* ---------- componentes ---------- */
const btn = (label, call, cls = "btn", extra = "") => `<button type="button" class="${cls}" onclick="${call}" ${extra}>${label}</button>`;
const iconBtn = (name, label, call, cls = "iconbtn") => btn(icon(name), call, cls, `aria-label="${label}" title="${label}"`);
const badge = (text, tone = "neutral") => `<span class="badge ${tone}">${esc(text)}</span>`;
const avatar = (name) => `<span class="avatar">${initials(name)}</span>`;
const pageHead = (title, text, actions = "") => `<div class="pagehead"><div><h1>${title}</h1><p>${text}</p></div><div class="actions">${actions}</div></div>`;
const card = (title, body, action = "", cls = "") => `<section class="box ${cls}"><div class="boxhead"><h2>${title}</h2>${action}</div>${body}</section>`;
const kpi = (ic, label, value, note, tone = "", call = "") => {
  const tag = call ? "button" : "div";
  return `<${tag} class="box kpi ${tone}" ${call ? `type="button" onclick="${call}"` : ""}><span class="kpilabel">${icon(ic)}${label}</span><strong>${value}</strong><small>${note}</small></${tag}>`;
};
const table = (head, rows, empty = "Nada para mostrar aqui.") =>
  rows.length
    ? `<div class="scroll"><table><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table></div>`
    : `<p class="empty">${empty}</p>`;
const tabs = (list, current, call) => `<div class="tabs" role="tablist">${list.map(([id, label, count]) => `<button type="button" role="tab" aria-selected="${current === id}" class="${current === id ? "on" : ""}" onclick="${call}('${id}')">${label}${count !== undefined ? ` <span class="count">${count}</span>` : ""}</button>`).join("")}</div>`;
const seg = (list, current, call) => `<div class="seg">${list.map(([id, label]) => btn(label, `${call}('${id}')`, current === id ? "on" : "", `aria-pressed="${current === id}"`)).join("")}</div>`;
const field = (label, control) => `<label class="field"><span>${label}</span>${control}</label>`;
const options = (list, selected) => list.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(selected) ? "selected" : ""}>${esc(l)}</option>`).join("");
const select = (name, list, selected, extra = "") => `<select name="${name}" ${extra}>${options(list, selected)}</select>`;
const form = (handler, body, submit) => `<form onsubmit="event.preventDefault();${handler}">${body}<div class="formfoot">${btn("Cancelar", "closeModal()")}<button class="btn primary">${submit}</button></div></form>`;
const values = () => Object.fromEntries(new FormData($("#modal form")));
const lines = (items) => `<dl class="lines">${items.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>`;

/* ---------- regras de negócio ---------- */
const student = (id) => S.students.find((s) => s.id === Number(id));
const actives = () => S.students.filter((s) => s.status === "Ativo");
const price = (s) => S.prices[s.plan] + (s.nutri ? NUTRI_PRICE : 0);
const isLate = (i) => !i.paid && fromISO(i.due) < TODAY;
const lateInvoices = () => S.invoices.filter(isLate);
const lateStudent = (s) => S.invoices.some((i) => i.student === s.id && isLate(i));
const resourceName = (r, h) => (r === "pil" ? pilatesTeacher(h).name : TRAINERS.find((t) => t.id === r).name);
const capacityOf = (r) => (r === "pil" ? 2 : 1);

const weekStart = (offset) => addDays(offset * 7, WEEK0);
const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const markKey = (week, d, h, r, who) => [iso(weekStart(week)), d, h, r, who].join("|");

function sessionStatus(week, d, h, r, who, person) {
  const key = markKey(week, d, h, r, who);
  if (S.marks[key]) return S.marks[key];
  const date = addDays(d, weekStart(week));
  const past = date < TODAY || (+date === +TODAY && h < NOW.getHours());
  if (!past) return "agendado";
  if (person && person.away && daysBetween(date, TODAY) < person.away) return "falta";
  return hash(key) % 100 < 6 ? "falta" : "presente";
}

// Sessões de uma semana: grade fixa dos alunos ativos mais encaixes (reposição e aula teste).
function sessions(week) {
  const list = [];
  actives().forEach((s) =>
    s.slots.forEach(({ d, h, r }) =>
      list.push({ week, d, h, r, who: String(s.id), name: s.name, person: s, kind: "fixo" }),
    ),
  );
  const start = iso(weekStart(week));
  S.extras.filter((x) => x.start === start).forEach((x) => {
    const person = x.sid ? student(x.sid) : null;
    list.push({ week, d: x.d, h: x.h, r: x.r, who: x.who, name: person ? person.name : x.name, person, kind: x.kind });
  });
  list.forEach((x) => (x.status = sessionStatus(week, x.d, x.h, x.r, x.who, x.person)));
  return list;
}
const holdsSpot = (x) => x.status !== "cancelado";

function capacityAt(d, h) {
  return TRAINERS.filter((t) => trainerOnShift(t, d, h)).length + (pilatesOpen(d, h) ? 2 : 0);
}
function occupancy(week = 0) {
  let total = 0;
  for (let d = 0; d < 6; d++) HOURS.forEach((h) => (total += capacityAt(d, h)));
  const used = sessions(week).filter(holdsSpot).length;
  return { used, total, rate: used / total };
}

const equipmentNext = (e) => iso(addDays(e.every, fromISO(e.last)));
const preventiveLate = () => S.equipment.filter((e) => fromISO(equipmentNext(e)) < TODAY);
const lastAssessment = (s) => s.assessments[s.assessments.length - 1];
const assessmentLate = (s) => daysBetween(fromISO(lastAssessment(s).date), TODAY) > 90;
const certificateLate = (s) => fromISO(s.certificate) < TODAY;
const sheetLate = (s) => daysBetween(fromISO(s.sheetDate), TODAY) > 45;
const stockLow = () => S.stock.filter((i) => i.qty < i.min);
const renewals = () => actives().filter((s) => daysBetween(TODAY, fromISO(s.contractEnd)) <= 30);

/* ---------- finanças ---------- */
const thisMonth = iso(TODAY).slice(0, 7);
function monthFigures() {
  const invoices = S.invoices.filter((i) => i.due.startsWith(thisMonth));
  const bills = S.bills.filter((b) => b.due.startsWith(thisMonth));
  const received = sum(S.invoices.filter((i) => i.paid.startsWith(thisMonth)), (i) => i.value);
  const paid = sum(S.bills.filter((b) => b.paid.startsWith(thisMonth)), (b) => b.value);
  return {
    expected: sum(invoices, (i) => i.value),
    received,
    toReceive: sum(invoices.filter((i) => !i.paid && !isLate(i)), (i) => i.value),
    overdue: sum(lateInvoices(), (i) => i.value),
    costs: sum(bills, (b) => b.value),
    paid,
  };
}
// Cinco meses anteriores estimados a partir da carteira atual, mais o mês corrente.
function history() {
  const f = monthFigures();
  const factors = [[0.89, 0.93], [0.92, 0.95], [0.94, 0.94], [0.97, 0.99], [0.99, 0.97]];
  return [
    ...factors.map(([a, b], i) => ({ label: monthName(i - 5), in: Math.round((f.expected * a) / 100) * 100, out: Math.round((f.costs * b) / 100) * 100 })),
    { label: monthName(0) + "*", in: f.received, out: f.paid },
  ];
}

/* ---------- gráficos ---------- */
function barsChart(data, series, height = 190) {
  const max = Math.max(1, ...data.flatMap((d) => series.map((s) => d[s.key])));
  const step = [1000, 2000, 5000, 10000, 20000, 25000, 40000, 50000].find((v) => v * 4 >= max) || 100000;
  const top = step * 4;
  return `<div class="legend">${series.map((s) => `<span><i style="background:${s.color}"></i>${s.name}</span>`).join("")}</div>
  <div class="chart" style="height:${height}px">
    <div class="yaxis">${[4, 3, 2, 1, 0].map((i) => `<span>${i ? (i * step) / 1000 + " mil" : "0"}</span>`).join("")}</div>
    <div class="bars">${data.map((d) => `<div class="group" tabindex="0" data-tip="${esc(cap(d.label.replace("*", " (até hoje)")) + " · " + series.map((s) => s.name + " " + money(d[s.key])).join(" · "))}"><div>${series.map((s) => `<i style="height:${(100 * d[s.key]) / top}%;background:${s.color}"></i>`).join("")}</div><small>${d.label}</small></div>`).join("")}</div>
  </div>
  <details class="numbers"><summary>Ver números</summary>${table(["Mês", ...series.map((s) => s.name), "Resultado"], data.map((d) => `<tr><td>${d.label}</td>${series.map((s) => `<td>${money(d[s.key])}</td>`).join("")}<td>${money(d.in - d.out)}</td></tr>`))}</details>`;
}
const CASH_SERIES = [
  { key: "in", name: "Entradas", color: "#3452b4" },
  { key: "out", name: "Saídas", color: "#c9861a" },
];
function hbars(items, color = "#3452b4") {
  const max = Math.max(1, ...items.map((i) => i.value));
  return `<div class="hbars">${items.map((i) => `<div class="hbar" data-tip="${esc(i.label + ": " + i.text)}"><span>${esc(i.label)}</span><div><i style="width:${(100 * i.value) / max}%;background:${color}"></i></div><b>${i.text}</b></div>`).join("")}</div>`;
}
function lineChart(points, unit, label) {
  const w = 300, h = 90, pad = 8;
  const vals = points.map((p) => p.v);
  const lo = Math.min(...vals), hi = Math.max(...vals), span = hi - lo || 1;
  const xy = points.map((p, i) => [points.length === 1 ? w / 2 : pad + (i * (w - 2 * pad)) / (points.length - 1), h - pad - ((p.v - lo) / span) * (h - 2 * pad)]);
  const first = points[0], last = points[points.length - 1];
  return `<figure class="linechart"><figcaption><span>${label}</span><b>${num(last.v)}${unit}</b></figcaption>
    <svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}: de ${num(first.v)}${unit} para ${num(last.v)}${unit}">
      <polyline points="${xy.map((c) => c.join(",")).join(" ")}" fill="none" stroke="#3452b4" stroke-width="2"/>
      ${xy.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="4.5" fill="#3452b4" stroke="#fff" stroke-width="2" tabindex="0" data-tip="${dmy(points[i].d)}: ${num(points[i].v)}${unit}"></circle>`).join("")}
    </svg><div class="xlabels"><span>${dm(first.d)}</span>${points.length > 1 ? `<span>${dm(last.d)}</span>` : ""}</div></figure>`;
}

/* ---------- janela, aviso e dica ---------- */
function openModal(title, body, drawer = false) {
  const m = $("#modal");
  const scroll = m.open && m.dataset.title === title ? m.scrollTop : 0;
  m.className = drawer ? "drawer" : "";
  m.dataset.title = title;
  m.innerHTML = `<div class="modalhead"><h2>${esc(title)}</h2>${iconBtn("x", "Fechar", "closeModal()")}</div>${body}`;
  if (!m.open) m.showModal();
  m.scrollTop = scroll;
  icons();
}
function closeModal() {
  $("#modal").close();
}
let toastTimer;
function toast(text) {
  const t = $("#toast");
  t.textContent = text;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), 3000);
}
function done(text, keepModal = false) {
  persist();
  if (!keepModal) closeModal();
  render();
  toast(text);
}
function showTip(e) {
  const el = e.target.closest?.("[data-tip]");
  const tip = $("#tip");
  if (!el) return (tip.hidden = true);
  tip.textContent = el.dataset.tip;
  const host = $("#modal").open ? $("#modal") : document.body;
  if (tip.parentElement !== host) host.appendChild(tip);
  tip.hidden = false;
  const r = el.getBoundingClientRect();
  const x = e.clientX || r.left + r.width / 2;
  const y = e.clientY || r.top;
  tip.style.left = Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, x - tip.offsetWidth / 2)) + "px";
  tip.style.top = Math.max(8, y - tip.offsetHeight - 12) + "px";
}

/* ---------- navegação ---------- */
const ROUTES = {
  inicio: ["Visão geral", "layout-dashboard", () => overview()],
  agenda: ["Agenda", "calendar-days", () => agendaPage()],
  alunos: ["Alunos", "users", () => studentsPage()],
  treinos: ["Avaliações e treinos", "clipboard-list", () => trainingPage()],
  nutricao: ["Nutrição", "apple", () => nutritionPage()],
  leads: ["Aula teste e leads", "user-round-plus", () => leadsPage()],
  retencao: ["Retenção", "heart-handshake", () => retentionPage()],
  financeiro: ["Financeiro", "wallet", () => financePage()],
  planos: ["Planos", "ticket", () => plansPage()],
  equipe: ["Equipe", "id-card", () => teamPage()],
  equipamentos: ["Equipamentos", "wrench", () => equipmentPage()],
  rotinas: ["Rotinas e estoque", "list-checks", () => routinesPage()],
  relatorios: ["Relatórios", "chart-no-axes-combined", () => reportsPage()],
};
const GROUPS = [
  ["", ["inicio"]],
  ["Operação", ["agenda", "alunos", "treinos", "nutricao"]],
  ["Comercial", ["leads", "retencao"]],
  ["Gestão", ["financeiro", "planos", "equipe", "equipamentos", "rotinas", "relatorios"]],
];
const route = () => (ROUTES[location.hash.slice(1)] ? location.hash.slice(1) : "inicio");
function go(id) {
  closeModal();
  closeMenu();
  if (route() === id) render();
  else location.hash = id;
}
function openMenu() { document.body.classList.add("menu-open"); }
function closeMenu() { document.body.classList.remove("menu-open"); }

function alerts() {
  const list = [];
  const late = lateInvoices();
  if (late.length) list.push({ tone: "bad", icon: "circle-dollar-sign", title: `${late.length} mensalidades em atraso`, text: money(sum(late, (i) => i.value)) + " a recuperar", call: "openFinance('mensalidades','atraso')" });
  const stopped = S.equipment.filter((e) => e.status === "Parado");
  if (stopped.length) list.push({ tone: "bad", icon: "wrench", title: `${stopped.length} equipamento parado`, text: stopped.map((e) => e.name).join(", "), call: "openEquipment('ordens')" });
  const bills = S.bills.filter((b) => !b.paid && daysBetween(TODAY, fromISO(b.due)) <= 3);
  if (bills.length) list.push({ tone: bills.some((b) => fromISO(b.due) < TODAY) ? "bad" : "warn", icon: "receipt-text", title: `${bills.length} conta(s) vencida(s) ou a vencer`, text: money(sum(bills, (b) => b.value)) + " em até 3 dias", call: "openFinance('despesas')" });
  const prev = preventiveLate();
  if (prev.length) list.push({ tone: "warn", icon: "calendar-clock", title: `${prev.length} manutenções preventivas atrasadas`, text: prev.slice(0, 3).map((e) => e.name).join(", ") + (prev.length > 3 ? "…" : ""), call: "openEquipment('preventiva')" });
  const cert = actives().filter(certificateLate);
  if (cert.length) list.push({ tone: "warn", icon: "file-heart", title: `${cert.length} atestados médicos vencidos`, text: "Pedir renovação antes do próximo treino", call: "openStudents('atestado')" });
  const away = actives().filter((s) => s.away >= 10);
  if (away.length) list.push({ tone: "warn", icon: "user-round-x", title: `${away.length} alunos sem vir há 10 dias ou mais`, text: "Entrar em contato antes que cancelem", call: "go('retencao')" });
  const fresh = S.leads.filter((l) => l.stage === "Novo contato");
  if (fresh.length) list.push({ tone: "info", icon: "message-circle", title: `${fresh.length} contatos novos sem resposta`, text: "Responder e oferecer a aula teste", call: "go('leads')" });
  const low = stockLow();
  if (low.length) list.push({ tone: "info", icon: "package", title: `${low.length} itens abaixo do estoque mínimo`, text: low.map((i) => i.name.split(" (")[0]).join(", "), call: "go('rotinas')" });
  return list;
}
const alertList = (list) =>
  list.length
    ? `<div class="alerts">${list.map((a) => `<button type="button" class="alert ${a.tone}" onclick="${a.call}"><span class="alerticon">${icon(a.icon)}</span><span><b>${a.title}</b><small>${esc(a.text)}</small></span>${icon("chevron-right")}</button>`).join("")}</div>`
    : `<p class="empty">Nenhuma pendência.</p>`;
function showAlerts() {
  openModal("Pendências", alertList(alerts()), true);
}

function searchStudents(q) {
  const box = $("#found");
  q = q.trim().toLowerCase();
  const list = q ? S.students.filter((s) => s.name.toLowerCase().includes(q)).slice(0, 6) : [];
  box.hidden = !q;
  box.innerHTML = list.length
    ? list.map((s) => btn(`${avatar(s.name)}<span><b>${esc(s.name)}</b><small>${planOf(s).name} · ${s.status}</small></span>`, `document.querySelector('#found').hidden=true;openStudent(${s.id})`, "result")).join("")
    : `<p class="empty">Nenhum aluno encontrado.</p>`;
}

function renderShell() {
  const here = route();
  const late = lateInvoices().length;
  $("#menu").innerHTML = `
    <div class="brand"><img src="img/logo-primefitness.png" alt="PrimeFitness">${iconBtn("x", "Fechar menu", "closeMenu()", "iconbtn mobile")}</div>
    <p class="tagline">Gestão · Praia Grande</p>
    <nav aria-label="Principal">${GROUPS.map(([label, ids]) => (label ? `<span class="navlabel">${label}</span>` : "") + ids.map((id) => btn(`${icon(ROUTES[id][1])}<span>${ROUTES[id][0]}</span>${id === "financeiro" && late ? `<em>${late}</em>` : ""}`, `go('${id}')`, here === id ? "on" : "", here === id ? 'aria-current="page"' : "")).join("")).join("")}</nav>
    <div class="user">${avatar("Marina Duarte")}<div><b>Marina Duarte</b><small>Gestora</small></div></div>
    <div class="parsero"><span>Protótipo · Dados fictícios</span><img src="parsero-logo.svg" alt="Parsero">${btn("Restaurar demonstração", "resetDemo()", "reset")}</div>`;
  $("#top").innerHTML = `
    ${iconBtn("menu", "Abrir menu", "openMenu()", "iconbtn mobile")}
    <b class="crumb">${ROUTES[here][0]}</b>
    <div class="search">${icon("search")}<input type="search" placeholder="Buscar aluno" aria-label="Buscar aluno" oninput="searchStudents(this.value)"><div id="found" hidden></div></div>
    <span class="date">${cap(NOW.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }))}</span>
    ${btn(icon("bell") + (alerts().length ? `<em>${alerts().length}</em>` : ""), "showAlerts()", "iconbtn bell", 'aria-label="Pendências" title="Pendências"')}`;
}
const icons = () => lucide.createIcons();
function render() {
  renderShell();
  $("#page").innerHTML = ROUTES[route()][2]();
  $("#tip").hidden = true;
  icons();
}
function start() {
  S = load();
  addEventListener("hashchange", () => { closeMenu(); render(); scrollTo(0, 0); });
  document.addEventListener("mousemove", showTip);
  document.addEventListener("focusin", showTip);
  document.addEventListener("click", (e) => {
    const found = $("#found");
    if (found && !e.target.closest(".search")) found.hidden = true;
  });
  render();
}
