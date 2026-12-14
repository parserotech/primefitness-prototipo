// Visão geral, agenda, alunos, avaliações, nutrição, leads e retenção.

/* ---------- visão geral ---------- */
function heatmap() {
  const count = {};
  sessions(0).filter(holdsSpot).forEach((x) => (count[x.d + "-" + x.h] = (count[x.d + "-" + x.h] || 0) + 1));
  const ramp = ["#eef1fa", "#cfd7f1", "#9fadde", "#5f74c4", "#2c3f92"];
  const cell = (d, h) => {
    const cap_ = capacityAt(d, h);
    if (!cap_) return `<span class="heat off"></span>`;
    const used = count[d + "-" + h] || 0;
    const step = Math.min(4, Math.floor((used / cap_) * 5));
    return `<button type="button" class="heat" style="background:${ramp[step]}" data-tip="${DAY_NAMES[d]}, ${hh(h)}: ${used} de ${cap_} vagas (${pct(used, cap_)})" aria-label="${DAY_NAMES[d]} ${hh(h)}, ${used} de ${cap_} vagas" onclick="openDay(${d})"></button>`;
  };
  return `<div class="scroll"><div class="heatmap"><span></span>${HOURS.map((h) => `<small>${String(h).padStart(2, "0")}</small>`).join("")}${DAY_NAMES.map((n, d) => `<small class="dayname">${n.slice(0, 3)}</small>${HOURS.map((h) => cell(d, h)).join("")}`).join("")}</div></div>
  <div class="heatlegend"><span>Vazio</span>${ramp.map((c) => `<i style="background:${c}"></i>`).join("")}<span>Lotado</span></div>`;
}

function todayList() {
  const d = TODAY.getDay() === 0 ? 0 : TODAY.getDay() - 1;
  const hour = TODAY.getDay() === 0 ? 0 : NOW.getHours();
  const all = sessions(0).filter((x) => x.d === d && holdsSpot(x)).sort((a, b) => a.h - b.h);
  let next = all.filter((x) => x.h >= hour);
  if (!next.length) next = all.slice(-6);
  return `<div class="timeline">${next.slice(0, 7).map((x) => `<button type="button" onclick="openSession(${x.week},${x.d},${x.h},'${x.r}','${x.who}')"><time>${hh(x.h)}</time><span><b>${esc(x.name)}</b><small>${x.r === "pil" ? "Pilates" : "Individualizado"} · ${resourceName(x.r, x.h)}</small></span>${x.person?.restriction ? `<span class="warnicon" data-tip="${esc(x.person.restriction)}" tabindex="0">${icon("triangle-alert")}</span>` : ""}</button>`).join("")}</div>`;
}

function overview() {
  const f = monthFigures();
  const occ = occupancy(0);
  const act = actives();
  const byGroup = ["Individualizado", "Pilates", "Combinado"].map((g) => {
    const n = act.filter((s) => planOf(s).group === g).length;
    return { label: g, value: n, text: n + " alunos" };
  });
  const day = TODAY.getDay() === 0 ? 0 : TODAY.getDay() - 1;
  const today = sessions(0).filter((x) => x.d === day && holdsSpot(x));
  return `
  <section class="hero">
    <div>
      <span>Treinamento individualizado e Pilates</span>
      <h1>${NOW.getHours() < 12 ? "Bom dia" : NOW.getHours() < 18 ? "Boa tarde" : "Boa noite"}, Marina</h1>
      <p>${TODAY.getDay() === 0 ? "Amanhã" : "Hoje"} são ${today.length} atendimentos. Há ${alerts().length} pendências para resolver.</p>
      <div class="actions">
        ${btn(icon("user-plus") + "Novo aluno", "newStudent()", "btn primary")}
        ${btn(icon("message-circle") + "Novo contato", "newLead()", "btn ghost")}
        ${btn(icon("receipt-text") + "Lançar despesa", "newBill()", "btn ghost")}
        ${btn(icon("wrench") + "Abrir chamado", "newOrder()", "btn ghost")}
      </div>
    </div>
  </section>
  <div class="kpis">
    ${kpi("wallet", "Recebido no mês", money(f.received), `${pct(f.received, f.expected)} de ${money(f.expected)} previstos`, "", "openFinance('resumo')")}
    ${kpi("circle-alert", "Em atraso", money(f.overdue), `${lateInvoices().length} mensalidades vencidas`, "bad", "openFinance('mensalidades','atraso')")}
    ${kpi("users", "Alunos ativos", act.length, `${S.students.filter((s) => s.status === "Pausado").length} pausados · ${renewals().length} a renovar em 30 dias`, "", "go('alunos')")}
    ${kpi("gauge", "Ocupação da semana", Math.round(occ.rate * 100) + "%", `${occ.used} de ${occ.total} vagas`, "", "go('agenda')")}
  </div>
  <div class="cols">
    ${card("Precisa da sua atenção", alertList(alerts().slice(0, 6)), btn("Ver todas", "showAlerts()", "link"))}
    ${card(TODAY.getDay() === 0 ? "Segunda-feira" : "Próximos atendimentos", todayList(), btn("Abrir agenda", "go('agenda')", "link"))}
  </div>
  <div class="cols">
    ${card("Fluxo de caixa", barsChart(history(), CASH_SERIES) + `<p class="note">* Mês em andamento. Meses anteriores são ilustrativos.</p>`, btn("Financeiro", "openFinance('resumo')", "link"))}
    ${card("Alunos por modalidade", hbars(byGroup) + lines([["Ticket médio por aluno", money(sum(act, price) / act.length)], ["Com acompanhamento nutricional", act.filter((s) => s.nutri).length]]), btn("Planos", "go('planos')", "link"))}
  </div>
  ${card("Ocupação por horário nesta semana", heatmap(), "", "")}`;
}

/* ---------- agenda ---------- */
let agenda = { week: 0, day: TODAY.getDay() === 0 ? 0 : TODAY.getDay() - 1, view: "dia", filter: "todos" };
function agendaView(v) { agenda.view = v; render(); }
function agendaFilter(v) { agenda.filter = v; render(); }
function agendaWeek(n) { agenda.week = n === 0 ? 0 : agenda.week + n; render(); }
function agendaDay(d) { agenda.day = d; agenda.view = "dia"; render(); }
function openDay(d) {
  agenda = { ...agenda, week: 0, day: d, view: "dia" };
  go("agenda");
}
const columnsFor = () => {
  const cols = [...TRAINERS.map((t) => t.id), "pil"];
  return agenda.filter === "todos" ? cols : agenda.filter === "treino" ? cols.slice(0, -1) : [agenda.filter];
};
const STATUS_LABEL = { agendado: "Agendado", presente: "Presente", falta: "Faltou", cancelado: "Cancelado" };
const STATUS_ICON = { agendado: "clock-3", presente: "check", falta: "x", cancelado: "ban" };

function dayGrid(all) {
  const d = agenda.day;
  const cols = columnsFor();
  const hours = HOURS.filter((h) => (d === 5 ? h >= 8 && h <= 11 : true));
  const head = cols.map((r) => `<div class="colhead">${r === "pil" ? "<b>Estúdio de Pilates</b><small>2 vagas por horário</small>" : `<b>${TRAINERS.find((t) => t.id === r).name}</b><small>1 aluno por vez</small>`}</div>`).join("");
  const rows = hours.map((h) => `<div class="hour">${hh(h)}</div>` + cols.map((r) => {
    const open = r === "pil" ? pilatesOpen(d, h) : trainerOnShift(TRAINERS.find((t) => t.id === r), d, h);
    const here = all.filter((x) => x.d === d && x.h === h && x.r === r);
    const free = open ? capacityOf(r) - here.filter(holdsSpot).length : 0;
    if (!open && !here.length) return `<div class="cell off"></div>`;
    return `<div class="cell">${here.map((x) => `<button type="button" class="session ${x.status}" onclick="openSession(${x.week},${x.d},${x.h},'${x.r}','${x.who}')" aria-label="${esc(x.name)}, ${STATUS_LABEL[x.status]}">${icon(STATUS_ICON[x.status])}<span>${esc(shortName(x.name))}</span>${x.kind !== "fixo" ? `<em>${x.kind === "teste" ? "teste" : "repos."}</em>` : ""}</button>`).join("")}${free > 0 && addDays(d, weekStart(agenda.week)) >= TODAY ? `<button type="button" class="free" onclick="newBooking(${d},${h},'${r}')">+ ${free > 1 ? free + " vagas" : "vaga"}</button>` : ""}</div>`;
  }).join("")).join("");
  return `<div class="scroll"><div class="daygrid" style="grid-template-columns:52px repeat(${cols.length},minmax(${cols.length > 1 ? 122 : 200}px,1fr))"><div></div>${head}${rows}</div></div>`;
}

function weekGrid(all) {
  const cols = columnsFor();
  const start = weekStart(agenda.week);
  const capFor = (d, h) => sum(cols, (r) => ((r === "pil" ? pilatesOpen(d, h) : trainerOnShift(TRAINERS.find((t) => t.id === r), d, h)) ? capacityOf(r) : 0));
  return `<div class="scroll"><div class="weekgrid"><div></div>${DAY_NAMES.map((n, d) => `<div class="colhead"><b>${n}</b><small>${dm(iso(addDays(d, start)))}</small></div>`).join("")}${HOURS.map((h) => `<div class="hour">${hh(h)}</div>` + DAY_NAMES.map((_, d) => {
    const total = capFor(d, h);
    const used = all.filter((x) => x.d === d && x.h === h && cols.includes(x.r) && holdsSpot(x)).length;
    if (!total) return `<div class="cell off"></div>`;
    return `<button type="button" class="cell weekcell ${used >= total ? "full" : ""}" onclick="agendaDay(${d})"><b>${used}/${total}</b><span class="meter"><i style="width:${Math.min(100, (100 * used) / total)}%"></i></span></button>`;
  }).join("")).join("")}</div></div>`;
}

function agendaPage() {
  const all = sessions(agenda.week);
  const start = weekStart(agenda.week);
  const dayList = all.filter((x) => x.d === agenda.day && columnsFor().includes(x.r));
  const count = (s) => dayList.filter((x) => x.status === s).length;
  return pageHead("Agenda", `Semana de ${dm(iso(start))} a ${dm(iso(addDays(5, start)))} · seg a sex 06h–21h, sáb 08h–12h`,
    `<div class="weeknav">${iconBtn("chevron-left", "Semana anterior", "agendaWeek(-1)")}${btn("Esta semana", "agendaWeek(0)")}${iconBtn("chevron-right", "Próxima semana", "agendaWeek(1)")}</div>`) +
  `<div class="toolbar">
    ${seg([["dia", "Dia"], ["semana", "Semana"]], agenda.view, "agendaView")}
    <select aria-label="Filtrar agenda" onchange="agendaFilter(this.value)">${options([["todos", "Professores e Pilates"], ["treino", "Só treino individualizado"], ["pil", "Só Pilates"], ...TRAINERS.map((t) => [t.id, t.name])], agenda.filter)}</select>
  </div>
  ${agenda.view === "dia" ? `<div class="daytabs">${DAY_NAMES.map((n, d) => btn(`${n.slice(0, 3)} <small>${dm(iso(addDays(d, start)))}</small>`, `agendaDay(${d})`, agenda.day === d ? "on" : "", `aria-pressed="${agenda.day === d}"`)).join("")}</div>
  <div class="statline">${["agendado", "presente", "falta", "cancelado"].map((s) => `<span class="session ${s}">${icon(STATUS_ICON[s])}${STATUS_LABEL[s]}: <b>${count(s)}</b></span>`).join("")}</div>
  <section class="box flush">${dayGrid(all)}</section>` : `<section class="box flush">${weekGrid(all)}</section>`}`;
}

function openSession(week, d, h, r, who) {
  const x = sessions(week).find((s) => s.d === d && s.h === h && s.r === r && s.who === String(who));
  if (!x) return;
  const args = `${week},${d},${h},'${r}','${x.who}'`;
  const date = iso(addDays(d, weekStart(week)));
  const future = fromISO(date) > TODAY;
  openModal(x.name, `
    <div class="chips">${badge(r === "pil" ? "Pilates · 50 min" : "Individualizado · 60 min", "info")}${badge(STATUS_LABEL[x.status], x.status === "presente" ? "good" : x.status === "falta" ? "bad" : "neutral")}${x.kind === "teste" ? badge("Aula teste", "warn") : x.kind === "reposicao" ? badge("Reposição", "warn") : ""}</div>
    ${lines([["Quando", `${DAY_NAMES[d]}, ${dm(date)} às ${hh(h)}`], ["Com", resourceName(r, h)], ...(x.person ? [["Objetivo", x.person.goal], ["Reposições a usar", x.person.credits]] : [])])}
    ${x.person?.restriction ? `<p class="callout warn">${icon("triangle-alert")}${esc(x.person.restriction)}</p>` : ""}
    <div class="formfoot wrap">
      ${future ? "" : btn(icon("check") + "Presença", `markSession(${args},'presente')`, "btn primary") + btn(icon("x") + "Falta", `markSession(${args},'falta')`)}
      ${x.status === "cancelado" ? btn("Desfazer cancelamento", `markSession(${args},'agendado')`) : btn(icon("ban") + "Cancelar horário", `markSession(${args},'cancelado')`)}
      ${x.person ? btn("Ver ficha", `openStudent(${x.person.id})`) : ""}
    </div>
    <p class="note">Cancelamento de aluno com plano gera um crédito de reposição.</p>`);
}
function markSession(week, d, h, r, who, status) {
  const x = sessions(week).find((s) => s.d === d && s.h === h && s.r === r && s.who === who);
  if (status !== "cancelado" && x.status === "cancelado") {
    const taken = sessions(week).filter((s) => s.d === d && s.h === h && s.r === r && holdsSpot(s)).length;
    if (taken >= capacityOf(r)) return toast("Horário já ocupado. Não é possível desfazer.");
    if (x.person && x.person.credits > 0) x.person.credits--;
  }
  if (status === "cancelado" && x.status !== "cancelado" && x.person) x.person.credits++;
  S.marks[markKey(week, d, h, r, who)] = status;
  done({ presente: "Presença registrada", falta: "Falta registrada", cancelado: "Horário cancelado", agendado: "Cancelamento desfeito" }[status]);
}
function newBooking(d, h, r) {
  const list = actives()
    .filter((s) => (r === "pil" ? planOf(s).pilates : planOf(s).personal))
    .sort((a, b) => b.credits - a.credits || a.name.localeCompare(b.name));
  openModal("Encaixar no horário", `<p>${DAY_NAMES[d]}, ${dm(iso(addDays(d, weekStart(agenda.week))))} às ${hh(h)} · ${resourceName(r, h)}</p>` +
    form(`addBooking(${d},${h},'${r}')`,
      field("Tipo", select("kind", [["reposicao", "Reposição de aluno"], ["teste", "Aula teste"]], "reposicao", `onchange="document.querySelector('#who-student').hidden=this.value==='teste';document.querySelector('#who-lead').hidden=this.value!=='teste'"`)) +
      `<div id="who-student">${field("Aluno", select("sid", list.map((s) => [s.id, s.name + (s.credits ? ` (${s.credits} crédito)` : "")])))}</div>` +
      `<div id="who-lead" hidden>${field("Nome do interessado", '<input name="name" maxlength="50">')}</div>`,
      "Confirmar encaixe"));
}
function addBooking(d, h, r) {
  const v = values();
  const all = sessions(agenda.week);
  const here = all.filter((x) => x.d === d && x.h === h && x.r === r && holdsSpot(x));
  if (here.length >= capacityOf(r)) return toast("Horário lotado");
  const x = { start: iso(weekStart(agenda.week)), d, h, r, kind: v.kind };
  if (v.kind === "teste") {
    if (!v.name.trim()) return toast("Informe o nome do interessado");
    x.name = v.name.trim();
    x.who = "lead" + Date.now();
    S.leads.push({ id: Date.now(), name: x.name, interest: r === "pil" ? "Pilates" : "Treino individualizado", source: "Recepção", stage: "Aula teste marcada", date: iso(TODAY), note: `${DAY_NAMES[d]} às ${hh(h)}`, phone: "" });
  } else {
    const s = student(v.sid);
    if (all.some((y) => y.d === d && y.h === h && y.who === String(s.id) && holdsSpot(y))) return toast("O aluno já está neste horário");
    x.sid = s.id;
    x.who = String(s.id);
    delete S.marks[markKey(agenda.week, d, h, r, x.who)];
    if (s.credits > 0) s.credits--;
    if (all.some((y) => y.d === d && y.h === h && y.r === r && y.who === x.who)) return done("Horário reativado");
  }
  S.extras.push(x);
  done("Encaixe confirmado");
}

/* ---------- alunos ---------- */
let people = { tab: "ativos", q: "", plan: "todos" };
const STUDENT_TABS = {
  ativos: (s) => s.status === "Ativo",
  atraso: (s) => lateStudent(s),
  atestado: (s) => s.status === "Ativo" && certificateLate(s),
  pausados: (s) => s.status === "Pausado",
  cancelados: (s) => s.status === "Cancelado",
  todos: () => true,
};
function peopleTab(t) { people.tab = t; render(); }
function openStudents(t) { people = { tab: t, q: "", plan: "todos" }; go("alunos"); }
function studentBadge(s) {
  if (s.status !== "Ativo") return badge(s.status, "neutral");
  if (lateStudent(s)) return badge("Em atraso", "bad");
  if (certificateLate(s)) return badge("Atestado vencido", "warn");
  return badge("Em dia", "good");
}
function studentRows() {
  const list = S.students
    .filter(STUDENT_TABS[people.tab])
    .filter((s) => s.name.toLowerCase().includes(people.q) && (people.plan === "todos" || planOf(s).group === people.plan))
    .sort((a, b) => a.name.localeCompare(b.name));
  return table(["Aluno", "Plano", "Professor", "Frequência 30 dias", "Situação"], list.map((s) => `
    <tr class="click" onclick="openStudent(${s.id})">
      <td><button type="button" class="who">${avatar(s.name)}<span><b>${esc(s.name)}</b><small>Aluno desde ${dmy(s.since)}</small></span></button></td>
      <td>${planOf(s).name}${s.nutri ? '<small>+ Nutrição</small>' : ""}</td>
      <td>${planOf(s).personal ? TRAINERS.find((t) => t.id === s.trainer).name : "Equipe de Pilates"}</td>
      <td>${s.status === "Ativo" ? `<span class="freq"><span class="meter"><i class="${s.attendance < 60 ? "low" : ""}" style="width:${s.attendance}%"></i></span>${s.attendance}%</span>` : "—"}</td>
      <td>${studentBadge(s)}</td>
    </tr>`), "Nenhum aluno neste filtro.") + `<p class="note pad">${list.length} aluno(s)</p>`;
}
function studentsPage() {
  const n = (t) => S.students.filter(STUDENT_TABS[t]).length;
  return pageHead("Alunos", "Cadastro, plano, frequência, saúde e pagamentos.", btn(icon("user-plus") + "Novo aluno", "newStudent()", "btn primary")) +
  `<section class="box flush">
    ${tabs([["ativos", "Ativos", n("ativos")], ["atraso", "Em atraso", n("atraso")], ["atestado", "Atestado vencido", n("atestado")], ["pausados", "Pausados", n("pausados")], ["cancelados", "Cancelados", n("cancelados")], ["todos", "Todos", n("todos")]], people.tab, "peopleTab")}
    <div class="toolbar pad">
      <input type="search" aria-label="Filtrar por nome" placeholder="Filtrar por nome" value="${esc(people.q)}" oninput="people.q=this.value.toLowerCase();document.querySelector('#studentlist').innerHTML=studentRows();icons()">
      <select aria-label="Modalidade" onchange="people.plan=this.value;render()">${options([["todos", "Todas as modalidades"], ["Individualizado", "Individualizado"], ["Pilates", "Pilates"], ["Combinado", "Combinado"]], people.plan)}</select>
    </div>
    <div id="studentlist">${studentRows()}</div>
  </section>`;
}

const SHEETS = {
  Hipertrofia: [["Agachamento livre", "4 × 8", 40], ["Supino reto", "4 × 8", 30], ["Remada baixa", "4 × 10", 35], ["Leg press 45°", "3 × 12", 120], ["Desenvolvimento", "3 × 10", 12]],
  Emagrecimento: [["Agachamento com halteres", "3 × 15", 12], ["Puxada frontal", "3 × 15", 30], ["Kettlebell swing", "4 × 20", 12], ["Afundo", "3 × 12", 8], ["Esteira intervalada", "15 min", 0]],
  "Postura e coluna": [["Ponte de glúteos", "3 × 15", 0], ["Remada unilateral", "3 × 12", 12], ["Bird dog", "3 × 10", 0], ["Face pull", "3 × 15", 15], ["Prancha", "3 × 30 s", 0]],
  "Saúde e longevidade": [["Sentar e levantar", "3 × 12", 8], ["Supino com halteres", "3 × 12", 10], ["Puxada frontal", "3 × 12", 25], ["Caminhada com carga", "4 × 40 m", 14], ["Equilíbrio unipodal", "3 × 30 s", 0]],
  Força: [["Levantamento terra", "5 × 5", 60], ["Agachamento livre", "5 × 5", 55], ["Supino reto", "5 × 5", 40], ["Barra fixa assistida", "4 × 6", 0], ["Prancha lateral", "3 × 30 s", 0]],
};
let studentTab = "resumo";
function studentView(id, t) { studentTab = t; openStudent(id, t); }
function openStudent(id, t = "resumo") {
  studentTab = t;
  const s = student(id);
  const plan = planOf(s);
  const invoices = S.invoices.filter((i) => i.student === s.id);
  const a = s.assessments;
  const series = (k) => a.map((x) => ({ d: x.date, v: x[k] }));
  const views = {
    resumo: () => `
      ${s.restriction ? `<p class="callout warn">${icon("triangle-alert")}${esc(s.restriction)}</p>` : ""}
      ${lines([["Plano", plan.name + (s.nutri ? " + Nutrição" : "")], ["Mensalidade", money(price(s)) + ` · dia ${s.due} · ${s.pay}`], ["Objetivo", s.goal], ["Idade", s.age + " anos"], ["WhatsApp", s.phone], ["Contrato até", dmy(s.contractEnd)], ["Atestado médico", `${dmy(s.certificate)} ${certificateLate(s) ? badge("Vencido", "bad") : ""}`], ["Frequência em 30 dias", s.status === "Ativo" ? s.attendance + "%" : "—"], ["Reposições a usar", s.credits]])}
      <h3>Horários fixos</h3>
      <div class="chips">${s.slots.length ? s.slots.map((x) => badge(`${DAY_NAMES[x.d].slice(0, 3)} ${hh(x.h)} · ${x.r === "pil" ? "Pilates" : "Treino"}`, "info")).join("") : "<p>Sem horários reservados.</p>"}</div>
      ${s.contacts.length ? `<h3>Contatos registrados</h3>${s.contacts.map((c) => `<p class="callout">${dm(c.date)} · ${esc(c.text)}</p>`).join("")}` : ""}
      <div class="formfoot wrap">
        ${btn(icon("message-circle") + "Mensagem", `contactStudent(${s.id})`, "btn primary")}
        ${s.status === "Ativo" ? btn("Pausar", `setStatus(${s.id},'Pausado')`) + btn("Cancelar matrícula", `confirmCancel(${s.id})`) : btn("Reativar", `setStatus(${s.id},'Ativo')`)}
        ${certificateLate(s) ? btn("Atestado recebido", `renewCertificate(${s.id})`) : ""}
      </div>`,
    treino: () => `
      <p>Ficha atualizada em ${dmy(s.sheetDate)} ${sheetLate(s) ? badge("Revisar", "warn") : ""}</p>
      ${table(["Exercício", "Séries", "Carga"], SHEETS[s.goal].map(([n, r, kg]) => `<tr><td>${n}</td><td>${r}</td><td>${kg ? kg + " kg" : "Peso corporal"}</td></tr>`))}
      <div class="formfoot">${btn("Marcar como revisada", `reviewSheet(${s.id})`, "btn primary")}</div>`,
    avaliacoes: () => `
      <div class="linecharts">${lineChart(series("weight"), " kg", "Peso")}${lineChart(series("fat"), "%", "Gordura corporal")}${lineChart(series("lean"), " kg", "Massa magra")}${lineChart(series("mobility"), "", "Mobilidade (0–100)")}</div>
      ${table(["Data", "Peso", "Gordura", "Massa magra", "Cintura", "Mobilidade"], [...a].reverse().map((x) => `<tr><td>${dmy(x.date)}</td><td>${num(x.weight)} kg</td><td>${num(x.fat)}%</td><td>${num(x.lean)} kg</td><td>${x.waist} cm</td><td>${x.mobility}</td></tr>`))}
      <div class="formfoot">${btn(icon("plus") + "Nova avaliação", `newAssessment(${s.id})`, "btn primary")}</div>`,
    financeiro: () => table(["Vencimento", "Valor", "Forma", "Situação", ""], invoices.map((i) => `<tr><td>${dmy(i.due)}</td><td>${cents(i.value)}</td><td>${i.method}</td><td>${invoiceBadge(i)}</td><td>${i.paid ? "" : btn("Dar baixa", `payInvoice(${i.id},${s.id})`, "link")}</td></tr>`), "Sem cobranças neste período."),
  };
  openModal(s.name, `<div class="chips">${studentBadge(s)}${badge(plan.group, "info")}</div>
    <div class="tabs">${[["resumo", "Resumo"], ["treino", "Treino"], ["avaliacoes", "Avaliações"], ["financeiro", "Financeiro"]].map(([k, l]) => btn(l, `studentView(${s.id},'${k}')`, k === t ? "on" : "")).join("")}</div>
    ${views[t]()}`, true);
}
function contactStudent(id) {
  const s = student(id);
  const first = esc(s.name.split(" ")[0]);
  const text = lateStudent(s)
    ? `Oi, ${first}! Tudo bem? Vimos que a mensalidade ainda está em aberto. Posso te enviar o Pix?`
    : s.away
      ? `Oi, ${first}! Sentimos sua falta na PrimeFitness. Vamos remarcar seu horário desta semana?`
      : `Oi, ${first}! Aqui é da PrimeFitness.`;
  openModal("Mensagem para " + s.name, form(`sendMessage(${s.id})`, field("Mensagem", `<textarea name="text" rows="4" required>${text}</textarea>`) + `<p class="note">Demonstração: nada é enviado. O contato fica registrado na ficha.</p>`, "Simular envio"));
}
function sendMessage(id) {
  student(id).contacts.unshift({ date: iso(TODAY), text: values().text });
  done("Contato registrado. Nenhuma mensagem foi enviada.");
}
function setStatus(id, status) {
  const s = student(id);
  s.status = status;
  if (status === "Ativo") {
    const busy = {};
    actives().filter((o) => o !== s).forEach((o) => o.slots.forEach((x) => (busy[slotKey(x.d, x.h, x.r)] = (busy[slotKey(x.d, x.h, x.r)] || 0) + 1)));
    s.slots = assignSlots(planOf(s), busy, rng(s.id), s.trainer, TRAINERS.find((t) => t.id === s.trainer).shift === "manha");
  } else {
    s.slots = [];
  }
  persist();
  render();
  openStudent(id);
  toast(status === "Ativo" ? "Matrícula reativada e horários reservados" : status === "Pausado" ? "Matrícula pausada. Horários liberados." : "Matrícula cancelada");
}
function confirmCancel(id) {
  openModal("Cancelar matrícula", `<p>Os horários fixos de ${esc(student(id).name)} serão liberados. As cobranças em aberto continuam no financeiro.</p><div class="formfoot">${btn("Voltar", `openStudent(${id})`)}${btn("Cancelar matrícula", `setStatus(${id},'Cancelado')`, "btn primary")}</div>`);
}
function renewCertificate(id) {
  student(id).certificate = inDays(365);
  persist(); render(); openStudent(id); toast("Atestado renovado por 12 meses");
}
function reviewSheet(id) {
  student(id).sheetDate = iso(TODAY);
  persist(); render(); openStudent(id, "treino"); toast("Ficha revisada");
}
function newStudent(lead) {
  const l = lead ? S.leads.find((x) => x.id === lead) : null;
  const guess = l?.interest === "Pilates" ? "P2" : l?.interest === "Combinado" ? "C3" : "I2";
  openModal("Novo aluno", form(`createStudent(${lead || 0})`,
    field("Nome completo", `<input name="name" required pattern=".*\\S.*" maxlength="60" value="${esc(l?.name || "")}">`) +
    field("WhatsApp", `<input name="phone" required maxlength="20" value="${esc(l?.phone || "")}" placeholder="(13) 90000-0000">`) +
    field("Plano", select("plan", PLANS.map((p) => [p.id, `${p.name} · ${money(S.prices[p.id])}`]), guess)) +
    field("Professor do treino", select("trainer", TRAINERS.map((t) => [t.id, `${t.name} (${t.shift === "manha" ? "manhã" : "tarde e noite"})`]))) +
    field("Objetivo", select("goal", GOALS.map((g) => [g, g]))) +
    field("Restrição de saúde (opcional)", '<input name="restriction" maxlength="90">') +
    `<label class="check"><input type="checkbox" name="nutri"> Incluir nutrição esportiva (+ ${money(NUTRI_PRICE)})</label>` +
    `<p class="note">Os horários livres são reservados automaticamente no turno do professor.</p>`,
    "Matricular"));
}
function createStudent(leadId) {
  const v = values();
  const id = Math.max(...S.students.map((s) => s.id)) + 1;
  const s = {
    id, name: v.name.trim(), age: 30, phone: v.phone, plan: v.plan, nutri: !!v.nutri, trainer: v.trainer, slots: [], status: "Ativo",
    goal: v.goal, since: iso(TODAY), attendance: 100, away: 0, credits: 0, restriction: v.restriction.trim(),
    certificate: inDays(-1), contractEnd: inDays(365), due: 10, pay: "Pix", sheetDate: iso(TODAY), contacts: [],
    assessments: [{ date: iso(TODAY), weight: 70, fat: 24, lean: 53.2, waist: 82, mobility: 55 }],
  };
  const busy = {};
  actives().forEach((o) => o.slots.forEach((x) => (busy[slotKey(x.d, x.h, x.r)] = (busy[slotKey(x.d, x.h, x.r)] || 0) + 1)));
  s.slots = assignSlots(planOf(s), busy, rng(id), v.trainer, TRAINERS.find((t) => t.id === v.trainer).shift === "manha");
  S.students.push(s);
  S.invoices.push({ id: Date.now(), student: id, value: price(s), due: inDays(5), paid: "", method: "Pix" });
  if (s.nutri) S.consults.push({ student: id, last: "", next: inDays(7), time: "10h", adherence: "—" });
  const lead = S.leads.find((x) => x.id === leadId);
  if (lead) lead.stage = "Matriculado";
  persist();
  render();
  openStudent(id);
  toast("Aluno matriculado. Falta o atestado e a primeira avaliação.");
}

/* ---------- avaliações e treinos ---------- */
let training = "avaliacao";
function trainingTab(t) { training = t; render(); }
function newAssessment(id) {
  const x = lastAssessment(student(id));
  const input = (name, label, val, step = 0.1) => field(label, `<input type="number" name="${name}" step="${step}" min="0" max="300" required value="${val}">`);
  openModal("Nova avaliação · " + student(id).name, form(`saveAssessment(${id})`,
    `<div class="two">${input("weight", "Peso (kg)", x.weight)}${input("fat", "Gordura corporal (%)", x.fat)}${input("waist", "Cintura (cm)", x.waist, 1)}${input("mobility", "Mobilidade (0–100)", x.mobility, 1)}</div>`, "Salvar avaliação"));
}
function saveAssessment(id) {
  const v = values();
  const s = student(id);
  const weight = +v.weight, fat = +v.fat;
  s.assessments = s.assessments.filter((a) => a.date !== iso(TODAY));
  s.assessments.push({ date: iso(TODAY), weight, fat, lean: +(weight * (1 - fat / 100)).toFixed(1), waist: +v.waist, mobility: +v.mobility });
  persist(); render(); openStudent(id, "avaliacoes"); toast("Avaliação registrada");
}
function trainingPage() {
  const act = actives();
  const due = act.filter(assessmentLate).sort((a, b) => lastAssessment(a).date.localeCompare(lastAssessment(b).date));
  const sheets = act.filter((s) => planOf(s).personal && sheetLate(s)).sort((a, b) => a.sheetDate.localeCompare(b.sheetDate));
  const cert = act.filter(certificateLate);
  const restricted = act.filter((s) => s.restriction);
  const person = (s) => `<td><button type="button" class="who" onclick="openStudent(${s.id})">${avatar(s.name)}<span><b>${esc(s.name)}</b><small>${s.goal}</small></span></button></td>`;
  const views = {
    avaliacao: () => table(["Aluno", "Última avaliação", "Há", ""], due.map((s) => `<tr>${person(s)}<td>${dmy(lastAssessment(s).date)}</td><td>${daysBetween(fromISO(lastAssessment(s).date), TODAY)} dias</td><td>${btn("Registrar", `newAssessment(${s.id})`, "link")}</td></tr>`), "Todas as avaliações estão em dia."),
    ficha: () => table(["Aluno", "Professor", "Ficha de", ""], sheets.map((s) => `<tr>${person(s)}<td>${TRAINERS.find((t) => t.id === s.trainer).name}</td><td>${dmy(s.sheetDate)}</td><td>${btn("Abrir ficha", `openStudent(${s.id},'treino')`, "link")}</td></tr>`), "Todas as fichas estão em dia."),
    saude: () => table(["Aluno", "Restrição registrada", "Atestado"], restricted.map((s) => `<tr>${person(s)}<td class="wraptext">${esc(s.restriction)}</td><td>${certificateLate(s) ? badge("Vencido", "bad") : "até " + dmy(s.certificate)}</td></tr>`)),
  };
  return pageHead("Avaliações e treinos", "Reavaliação a cada 90 dias e revisão de ficha a cada 45 dias.") +
  `<div class="kpis">
    ${kpi("ruler", "Reavaliações atrasadas", due.length, "mais de 90 dias")}
    ${kpi("clipboard-list", "Fichas para revisar", sheets.length, "mais de 45 dias")}
    ${kpi("file-heart", "Atestados vencidos", cert.length, "pedir renovação", cert.length ? "warn" : "")}
    ${kpi("triangle-alert", "Com restrição de saúde", restricted.length, "aparece na agenda do professor")}
  </div>
  <section class="box flush">${tabs([["avaliacao", "Reavaliações", due.length], ["ficha", "Fichas de treino", sheets.length], ["saude", "Saúde e restrições", restricted.length]], training, "trainingTab")}${views[training]()}</section>
  <p class="note">Dados de saúde são sensíveis pela LGPD. No sistema real, o acesso é restrito por perfil.</p>`;
}

/* ---------- nutrição ---------- */
function nutritionPage() {
  const list = S.consults.filter((c) => student(c.student)?.status === "Ativo").sort((a, b) => (a.next || "9999").localeCompare(b.next || "9999"));
  const unscheduled = list.filter((c) => !c.next).length;
  const week = list.filter((c) => c.next && daysBetween(TODAY, fromISO(c.next)) <= 7).length;
  return pageHead("Nutrição", "Acompanhamento integrado ao treino, com a nutricionista Beatriz Amaral.") +
  `<div class="kpis">
    ${kpi("users", "Em acompanhamento", list.length, money(list.length * NUTRI_PRICE) + " por mês")}
    ${kpi("calendar-check", "Consultas em 7 dias", week, "terças e quintas")}
    ${kpi("calendar-x", "Sem retorno marcado", unscheduled, "agendar", unscheduled ? "warn" : "")}
  </div>
  <section class="box flush">${table(["Aluno", "Objetivo", "Última consulta", "Próxima", "Adesão ao plano", ""], list.map((c) => {
    const s = student(c.student);
    return `<tr><td><button type="button" class="who" onclick="openStudent(${s.id})">${avatar(s.name)}<span><b>${esc(s.name)}</b><small>${planOf(s).name}</small></span></button></td><td>${s.goal}</td><td>${dm(c.last)}</td><td>${c.next ? `${dm(c.next)} · ${c.time}` : badge("Marcar", "warn")}</td><td>${badge(c.adherence, c.adherence === "Boa" ? "good" : c.adherence === "Baixa" ? "warn" : "neutral")}</td><td>${btn(c.next ? "Remarcar" : "Agendar", `scheduleConsult(${s.id})`, "link")}</td></tr>`;
  }))}</section>`;
}
function scheduleConsult(id) {
  openModal("Consulta · " + student(id).name, form(`saveConsult(${id})`,
    field("Data", `<input type="date" name="date" required min="${iso(TODAY)}" value="${inDays(7)}">`) +
    field("Horário", select("time", ["08h", "09h", "10h", "11h", "14h", "15h", "16h"].map((t) => [t, t]))), "Agendar"));
}
function saveConsult(id) {
  const v = values();
  const day = fromISO(v.date).getDay();
  if (day !== 2 && day !== 4) return toast("A nutricionista atende às terças e quintas");
  if (S.consults.some((c) => c.student !== id && c.next === v.date && c.time === v.time)) return toast("Horário já ocupado");
  Object.assign(S.consults.find((c) => c.student === id), { next: v.date, time: v.time });
  done("Consulta agendada");
}

/* ---------- aula teste e leads ---------- */
const STAGES = ["Novo contato", "Aula teste marcada", "Aula teste feita", "Proposta enviada", "Matriculado", "Não fechou"];
function leadsPage() {
  const total = S.leads.length;
  const won = S.leads.filter((l) => l.stage === "Matriculado").length;
  const tried = S.leads.filter((l) => ["Aula teste feita", "Proposta enviada", "Matriculado", "Não fechou"].includes(l.stage)).length;
  const sources = [...new Set(S.leads.map((l) => l.source))].map((src) => {
    const n = S.leads.filter((l) => l.source === src).length;
    return { label: src, value: n, text: String(n) };
  }).sort((a, b) => b.value - a.value);
  return pageHead("Aula teste e leads", "Do primeiro contato à matrícula. A aula teste é gratuita, com agendamento.", btn(icon("plus") + "Novo contato", "newLead()", "btn primary")) +
  `<div class="kpis">
    ${kpi("message-circle", "Contatos no funil", total, "últimos 30 dias")}
    ${kpi("dumbbell", "Fizeram aula teste", tried, pct(tried, total) + " dos contatos")}
    ${kpi("user-check", "Matriculados", won, pct(won, tried) + " de quem fez a aula")}
  </div>
  <div class="kanban">${STAGES.map((stage, i) => {
    const list = S.leads.filter((l) => l.stage === stage);
    return `<section class="column"><h2>${stage} <span class="count">${list.length}</span></h2>${list.map((l) => `<div class="leadcard">
      <b>${esc(l.name)}</b><small>${esc(l.interest)} · ${esc(l.source)} · ${dm(l.date)}</small>${l.note ? `<p>${esc(l.note)}</p>` : ""}
      ${i < 4 ? `<div>${btn(i === 3 ? "Matricular" : "Avançar", i === 3 ? `newStudent(${l.id})` : `moveLead(${l.id},${i + 1})`, "link")}${btn("Não fechou", `moveLead(${l.id},5)`, "link muted")}</div>` : ""}
      ${i === 5 ? `<div>${btn("Reabrir", `moveLead(${l.id},0)`, "link")}</div>` : ""}
    </div>`).join("") || '<p class="empty">Vazio</p>'}</section>`;
  }).join("")}</div>
  ${card("De onde vêm os contatos", hbars(sources))}`;
}
function moveLead(id, stage) {
  Object.assign(S.leads.find((l) => l.id === id), { stage: STAGES[stage], date: iso(TODAY) });
  done("Movido para " + STAGES[stage]);
}
function newLead() {
  openModal("Novo contato", form("createLead()",
    field("Nome", '<input name="name" required pattern=".*\\S.*" maxlength="50">') +
    field("WhatsApp", '<input name="phone" maxlength="20" placeholder="(13) 90000-0000">') +
    field("Interesse", select("interest", ["Treino individualizado", "Pilates", "Combinado", "Nutrição"].map((x) => [x, x]))) +
    field("Origem", select("source", ["WhatsApp", "Instagram", "Site", "Google", "Indicação", "Passou na frente"].map((x) => [x, x]))) +
    field("Observação", '<textarea name="note" rows="2" maxlength="120"></textarea>'), "Salvar contato"));
}
function createLead() {
  const v = values();
  S.leads.unshift({ id: Date.now(), name: v.name.trim(), phone: v.phone, interest: v.interest, source: v.source, note: v.note.trim(), stage: "Novo contato", date: iso(TODAY) });
  done("Contato registrado no funil");
}

/* ---------- retenção ---------- */
function retentionPage() {
  const risk = actives().map((s) => {
    const why = [];
    let score = 0;
    if (s.away >= 10) { why.push(`sem vir há ${s.away} dias`); score += 3; }
    else if (s.attendance < 75) { why.push(`frequência de ${s.attendance}%`); score += 1; }
    if (lateStudent(s)) { why.push("mensalidade em atraso"); score += 2; }
    const left = daysBetween(TODAY, fromISO(s.contractEnd));
    if (left <= 30) { why.push(`contrato termina em ${left} dias`); score += 1; }
    return { s, why, score };
  }).filter((x) => x.score).sort((a, b) => b.score - a.score || a.s.name.localeCompare(b.s.name));
  const high = risk.filter((x) => x.score >= 3).length;
  return pageHead("Retenção", "Quem precisa de contato antes de cancelar.") +
  `<div class="kpis">
    ${kpi("user-round-x", "Risco alto", high, "falar esta semana", high ? "bad" : "")}
    ${kpi("eye", "Em observação", risk.length - high, "acompanhar")}
    ${kpi("repeat", "Renovações em 30 dias", renewals().length, money(sum(renewals(), price)) + " por mês em jogo")}
    ${kpi("wallet", "Receita em risco", money(sum(risk.filter((x) => x.score >= 3), (x) => price(x.s))), "mensalidades de risco alto")}
  </div>
  <section class="box flush">${table(["Aluno", "Sinais", "Risco", "Último contato", ""], risk.map(({ s, why, score }) => `<tr>
    <td><button type="button" class="who" onclick="openStudent(${s.id})">${avatar(s.name)}<span><b>${esc(s.name)}</b><small>${planOf(s).name} · ${money(price(s))}</small></span></button></td>
    <td class="wraptext">${cap(why.join(" · "))}</td>
    <td>${badge(score >= 3 ? "Alto" : "Atenção", score >= 3 ? "bad" : "warn")}</td>
    <td>${s.contacts[0] ? dm(s.contacts[0].date) : "—"}</td>
    <td>${btn(icon("message-circle") + "Contatar", `contactStudent(${s.id})`, "link")}</td></tr>`), "Nenhum aluno em risco.")}</section>`;
}
