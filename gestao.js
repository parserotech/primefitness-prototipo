// Financeiro, planos, equipe, equipamentos, rotinas, estoque e relatórios.

/* ---------- financeiro ---------- */
let finance = { tab: "resumo", filter: "todas", month: 0 };
function financeTab(t) { finance.tab = t; render(); }
function financeFilter(f) { finance.filter = f; render(); }
function openFinance(t, filter = "todas") { finance = { tab: t, filter, month: 0 }; go("financeiro"); }
const invoiceBadge = (i) => (i.paid ? badge("Paga " + dm(i.paid), "good") : isLate(i) ? badge(`Atrasada ${daysBetween(fromISO(i.due), TODAY)} d`, "bad") : badge("A vencer", "neutral"));

function financeSummary() {
  const f = monthFigures();
  const cats = {};
  S.bills.filter((b) => b.due.startsWith(thisMonth)).forEach((b) => (cats[b.category] = (cats[b.category] || 0) + b.value));
  const methods = ["Pix", "Cartão", "Boleto"].map((m) => {
    const v = sum(S.invoices.filter((i) => i.method === m && i.paid.startsWith(thisMonth)), (i) => i.value);
    return { label: m, value: v, text: money(v) };
  });
  return `<div class="kpis">
    ${kpi("arrow-down-to-line", "Recebido", money(f.received), "no mês, até hoje")}
    ${kpi("hourglass", "A receber", money(f.toReceive), "ainda não vencido")}
    ${kpi("circle-alert", "Em atraso", money(f.overdue), "inclui meses anteriores", "bad", "openFinance('mensalidades','atraso')")}
    ${kpi("arrow-up-from-line", "Pago", money(f.paid), "de " + money(f.costs) + " em contas do mês")}
    ${kpi("scale", "Resultado previsto", money(f.expected - f.costs), "se todos pagarem o mês")}
  </div>
  <div class="cols">
    ${card("Entradas e saídas", barsChart(history(), CASH_SERIES, 220) + `<p class="note">* Mês em andamento. Meses anteriores são ilustrativos.</p>`)}
    ${card("Despesas do mês por categoria", hbars(Object.entries(cats).sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value, text: money(value) })), "#c9861a"))}
  </div>
  ${card("Como os alunos pagaram", hbars(methods))}`;
}
function financeInvoices() {
  const filters = { todas: () => true, atraso: isLate, abertas: (i) => !i.paid && !isLate(i), pagas: (i) => i.paid };
  const list = S.invoices.filter(filters[finance.filter]).sort((a, b) => Number(isLate(b)) - Number(isLate(a)) || a.due.localeCompare(b.due));
  return `<section class="box flush">
    <div class="toolbar pad">${seg([["todas", "Todas"], ["atraso", "Em atraso"], ["abertas", "A vencer"], ["pagas", "Pagas"]], finance.filter, "financeFilter")}<span class="grow"></span><b>${list.length} cobranças · ${money(sum(list, (i) => i.value))}</b></div>
    ${table(["Aluno", "Vencimento", "Valor", "Forma", "Situação", ""], list.map((i) => {
      const s = student(i.student);
      return `<tr><td><button type="button" class="who" onclick="openStudent(${s.id},'financeiro')">${avatar(s.name)}<span><b>${esc(s.name)}</b><small>${planOf(s).name}</small></span></button></td><td>${dm(i.due)}</td><td>${cents(i.value)}</td><td>${i.method}</td><td>${invoiceBadge(i)}</td><td class="rowactions">${i.paid ? "" : btn("Dar baixa", `payInvoice(${i.id})`, "link") + btn("Cobrar", `contactStudent(${s.id})`, "link muted")}</td></tr>`;
    }))}
  </section>`;
}
function payInvoice(id, fromStudent) {
  S.invoices.find((i) => i.id === id).paid = iso(TODAY);
  persist();
  render();
  if (fromStudent) openStudent(fromStudent, "financeiro");
  toast("Pagamento registrado");
}
function financeBills() {
  const list = [...S.bills].sort((a, b) => Number(!!a.paid) - Number(!!b.paid) || a.due.localeCompare(b.due));
  return `<section class="box flush">
    <div class="toolbar pad"><b>Em aberto: ${money(sum(list.filter((b) => !b.paid), (b) => b.value))}</b><span class="grow"></span>${btn(icon("plus") + "Lançar despesa", "newBill()", "btn primary")}</div>
    ${table(["Conta", "Categoria", "Vencimento", "Valor", "Situação", ""], list.map((b) => `<tr><td>${esc(b.name)}</td><td>${esc(b.category)}</td><td>${dm(b.due)}</td><td>${cents(b.value)}</td><td>${b.paid ? badge("Paga " + dm(b.paid), "good") : fromISO(b.due) < TODAY ? badge("Vencida", "bad") : badge("A vencer", "neutral")}</td><td>${b.paid ? "" : btn("Marcar paga", `payBill(${b.id})`, "link")}</td></tr>`))}
  </section>`;
}
function payBill(id) {
  S.bills.find((b) => b.id === id).paid = iso(TODAY);
  done("Conta marcada como paga");
}
const BILL_CATEGORIES = ["Estrutura", "Pessoal", "Professores", "Utilidades", "Insumos", "Marketing", "Manutenção", "Impostos", "Administrativo"];
function newBill() {
  openModal("Lançar despesa", form("createBill()",
    field("Descrição", '<input name="name" required pattern=".*\\S.*" maxlength="60">') +
    field("Categoria", select("category", BILL_CATEGORIES.map((c) => [c, c]))) +
    `<div class="two">${field("Valor (R$)", '<input type="number" name="value" min="0.01" max="999999" step="0.01" required>')}${field("Vencimento", `<input type="date" name="due" required value="${iso(TODAY)}">`)}</div>`, "Lançar"));
}
function createBill() {
  const v = values();
  S.bills.push({ id: Date.now(), name: v.name.trim(), category: v.category, value: +v.value, due: v.due, paid: "" });
  done("Despesa lançada");
}
function financeDre() {
  const h = history();
  const f = monthFigures();
  const past = finance.month < 0 ? h[5 + finance.month] : null;
  const revenue = past ? past.in : f.expected;
  const bills = S.bills.filter((b) => b.due.startsWith(thisMonth));
  const scale = past ? past.out / f.costs : 1;
  const cat = (...names) => sum(bills.filter((b) => names.includes(b.category)), (b) => b.value) * scale;
  const rows = [
    ["Receita bruta de mensalidades", revenue, "total"],
    ["(−) Impostos", -cat("Impostos")],
    ["(−) Repasse de professores", -cat("Professores")],
    ["Margem de contribuição", revenue - cat("Impostos", "Professores"), "total"],
    ["(−) Folha administrativa", -cat("Pessoal")],
    ["(−) Aluguel", -cat("Estrutura")],
    ["(−) Utilidades e insumos", -cat("Utilidades", "Insumos")],
    ["(−) Manutenção", -cat("Manutenção")],
    ["(−) Marketing e administrativo", -cat("Marketing", "Administrativo")],
  ];
  const result = revenue - cat(...BILL_CATEGORIES);
  return `<section class="box">
    <div class="boxhead"><h2>Demonstrativo de resultado</h2><select aria-label="Mês" onchange="finance.month=Number(this.value);render()">${options([[0, cap(monthName(0)) + " (previsto)"], [-1, cap(monthName(-1))], [-2, cap(monthName(-2))]], finance.month)}</select></div>
    <table class="dre"><tbody>${rows.map(([label, v, cls]) => `<tr class="${cls || ""}"><td>${label}</td><td>${money(v)}</td><td>${revenue ? num((100 * v) / revenue) : 0}%</td></tr>`).join("")}<tr class="total final"><td>Resultado operacional</td><td>${money(result)}</td><td>${num((100 * result) / revenue)}%</td></tr></tbody></table>
    <p class="note">${past ? "Mês anterior ilustrativo, proporcional ao mês atual." : "Considera todas as cobranças e contas com vencimento no mês."} Não substitui a contabilidade.</p>
  </section>`;
}
function teamPay() {
  const all = sessions(0);
  const given = (x) => x.status === "presente" || x.status === "falta" || x.status === "agendado";
  const rows = TRAINERS.map((t) => {
    const n = all.filter((x) => x.r === t.id && given(x)).length;
    return { name: t.name, role: "Individualizado", n, unit: "sessões", rate: RATE_PERSONAL };
  });
  PILATES_TEAM.forEach((p) => {
    const slots = new Set(all.filter((x) => x.r === "pil" && given(x) && pilatesTeacher(x.h).id === p.id).map((x) => x.d + "-" + x.h));
    rows.push({ name: p.name, role: "Pilates", n: slots.size, unit: "aulas", rate: RATE_PILATES });
  });
  rows.forEach((r) => (r.month = Math.round(r.n * 4.33) * r.rate));
  return rows;
}
function financePay() {
  const rows = teamPay();
  return `<section class="box flush">${table(["Professor", "Modalidade", "Na semana", "Valor unitário", "Projeção do mês"], rows.map((r) => `<tr><td><span class="who">${avatar(r.name)}<b>${r.name}</b></span></td><td>${r.role}</td><td>${r.n} ${r.unit}</td><td>${cents(r.rate)}</td><td><b>${money(r.month)}</b></td></tr>`))}
  <p class="note pad">Total projetado: <b>${money(sum(rows, (r) => r.month))}</b>. Faltas sem aviso contam para o repasse; cancelamentos não. Valores e regra são exemplos a confirmar.</p></section>`;
}
function financePage() {
  const views = { resumo: financeSummary, mensalidades: financeInvoices, despesas: financeBills, dre: financeDre, repasse: financePay };
  return pageHead("Financeiro", cap(TODAY.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })) + " · valores de exemplo",
    btn(icon("download") + "Exportar cobranças", "exportInvoices()")) +
    tabs([["resumo", "Resumo"], ["mensalidades", "Mensalidades", lateInvoices().length + " em atraso"], ["despesas", "Contas a pagar"], ["dre", "DRE"], ["repasse", "Repasse"]], finance.tab, "financeTab") +
    views[finance.tab]();
}

/* ---------- planos ---------- */
function plansPage() {
  const act = actives();
  return pageHead("Planos", "Combinações por frequência semanal e modalidade. Atendimento 100% particular.") +
  `<p class="callout warn">${icon("info")}Os preços são exemplos para o protótipo. O site não publica valores.</p>` +
  ["Individualizado", "Pilates", "Combinado"].map((g) => `<h2 class="section">${g}</h2><div class="plans">${PLANS.filter((p) => p.group === g).map((p) => {
    const n = act.filter((s) => s.plan === p.id).length;
    return `<section class="box plan"><h3>${p.name}</h3><strong>${money(S.prices[p.id])}<small>/mês</small></strong>
      <p>${[p.personal ? `${p.personal}x treino de 60 min, 1 aluno` : "", p.pilates ? `${p.pilates}x Pilates de 50 min, até 2 alunos` : ""].filter(Boolean).join(" + ")}</p>
      ${lines([["Alunos ativos", n], ["Receita mensal", money(n * S.prices[p.id])]])}
      ${btn(icon("pencil") + "Editar preço", `editPrice('${p.id}')`)}</section>`;
  }).join("")}</div>`).join("") +
  `<h2 class="section">Adicional</h2><div class="plans"><section class="box plan"><h3>Nutrição esportiva</h3><strong>${money(NUTRI_PRICE)}<small>/mês</small></strong><p>Consultas integradas ao treino.</p>${lines([["Alunos ativos", act.filter((s) => s.nutri).length]])}</section></div>`;
}
function editPrice(id) {
  openModal("Preço · " + PLANS.find((p) => p.id === id).name, form(`savePrice('${id}')`,
    field("Mensalidade (R$)", `<input type="number" name="price" min="1" max="99999" required value="${S.prices[id]}">`) +
    '<p class="note">Vale para novas cobranças. As já emitidas não mudam.</p>', "Salvar"));
}
function savePrice(id) {
  S.prices[id] = +values().price;
  done("Preço atualizado");
}

/* ---------- equipe ---------- */
function teamPage() {
  const all = sessions(0).filter(holdsSpot);
  const teacher = (t, pilates) => {
    let used, total;
    if (pilates) {
      used = all.filter((x) => x.r === "pil" && pilatesTeacher(x.h).id === t.id).length;
      total = 0;
      for (let d = 0; d < 6; d++) HOURS.forEach((h) => (total += pilatesOpen(d, h) && pilatesTeacher(h).id === t.id ? 2 : 0));
    } else {
      used = all.filter((x) => x.r === t.id).length;
      total = 0;
      for (let d = 0; d < 6; d++) HOURS.forEach((h) => (total += trainerOnShift(t, d, h) ? 1 : 0));
    }
    const students = pilates ? new Set(all.filter((x) => x.r === "pil" && pilatesTeacher(x.h).id === t.id).map((x) => x.who)).size : actives().filter((s) => s.trainer === t.id && planOf(s).personal).length;
    return `<section class="box member"><div class="who">${avatar(t.name)}<span><b>${t.name}</b><small>${pilates ? "Pilates" : "Treino individualizado"} · ${t.shift === "manha" ? "manhã" : "tarde e noite"}${t.sat ? " e sábado" : ""}</small></span></div>
      <div class="occupancy"><span>Ocupação da semana</span><b>${pct(used, total)}</b></div><span class="meter"><i style="width:${(100 * used) / total}%"></i></span>
      ${lines([["Atendimentos", `${used} de ${total} vagas`], ["Alunos", students], ["Registro", "CREF (a informar)"]])}
      ${pilates ? "" : btn("Ver agenda", `agendaOf('${t.id}')`)}</section>`;
  };
  return pageHead("Equipe", "Professores, nutrição, recepção e apoio.") +
  `<h2 class="section">Professores</h2><div class="team">${TRAINERS.map((t) => teacher(t, false)).join("")}${PILATES_TEAM.map((p) => teacher(p, true)).join("")}</div>
  <h2 class="section">Administrativo e apoio</h2>
  <section class="box flush">${table(["Nome", "Função", "Horário"], STAFF.map((p) => `<tr><td><span class="who">${avatar(p.name)}<b>${p.name}</b></span></td><td>${p.role}</td><td>${p.hours}</td></tr>`))}</section>`;
}
function agendaOf(id) {
  agenda.filter = id;
  agenda.view = "semana";
  agenda.week = 0;
  go("agenda");
}

/* ---------- equipamentos e manutenção ---------- */
let equip = { tab: "inventario", category: "todas" };
function equipTab(t) { equip.tab = t; render(); }
function openEquipment(t) { equip = { tab: t, category: "todas" }; go("equipamentos"); }
const equipById = (id) => S.equipment.find((e) => e.id === Number(id));
const equipTone = { Operando: "good", "Atenção": "warn", Parado: "bad" };
const openOrders = () => S.orders.filter((o) => o.status !== "Concluída");
const nextBadge = (e) => {
  const left = daysBetween(TODAY, fromISO(equipmentNext(e)));
  return left < 0 ? badge(`Atrasada ${-left} d`, "bad") : left <= 14 ? badge(`Em ${left} d`, "warn") : dm(equipmentNext(e));
};
function inventory() {
  const list = S.equipment.filter((e) => equip.category === "todas" || e.category === equip.category);
  const cats = [...new Set(S.equipment.map((e) => e.category))];
  return `<section class="box flush">
    <div class="toolbar pad"><select aria-label="Categoria" onchange="equip.category=this.value;render()">${options([["todas", "Todas as categorias"], ...cats.map((c) => [c, c])], equip.category)}</select><span class="grow"></span>${btn(icon("plus") + "Cadastrar equipamento", "newEquipment()")}</div>
    ${table(["Equipamento", "Local", "Situação", "Última preventiva", "Próxima", ""], list.map((e) => `<tr><td><b>${esc(e.name)}</b><small>${esc(e.category)}${e.note ? " · " + esc(e.note) : ""}</small></td><td>${esc(e.room)}</td><td>${badge(e.status, equipTone[e.status])}</td><td>${dm(e.last)}</td><td>${nextBadge(e)}</td><td>${btn("Histórico", `equipDetail(${e.id})`, "link")}${btn("Abrir chamado", `newOrder(${e.id})`, "link muted")}</td></tr>`))}
  </section>`;
}
function equipDetail(id) {
  const e = equipById(id);
  const orders = S.orders.filter((o) => o.equip === id).sort((a, b) => b.opened.localeCompare(a.opened));
  openModal(e.name, `<div class="chips">${badge(e.status, equipTone[e.status])}${badge(e.category, "info")}</div>
    ${lines([["Local", esc(e.room)], ["Preventiva a cada", e.every + " dias"], ["Última", dmy(e.last)], ["Próxima", dmy(equipmentNext(e))], ["Custo registrado", money(sum(orders.filter((o) => o.status === "Concluída"), (o) => o.cost))]])}
    <h3>Chamados</h3>${table(["Aberto", "Serviço", "Situação", "Custo"], orders.map((o) => `<tr><td>${dm(o.opened)}</td><td class="wraptext">${esc(o.text)}</td><td>${o.status}</td><td>${money(o.cost)}</td></tr>`), "Nenhum chamado para este equipamento.")}
    <div class="formfoot">${btn("Registrar preventiva feita hoje", `donePreventive(${id})`, "btn primary")}</div>`, true);
}
function donePreventive(id) {
  equipById(id).last = iso(TODAY);
  done("Preventiva registrada");
}
function ordersBoard() {
  const columns = ["Aberta", "Em andamento", "Aguardando peça", "Concluída"];
  return `<div class="kanban four">${columns.map((c) => {
    const list = S.orders.filter((o) => o.status === c).sort((a, b) => b.opened.localeCompare(a.opened));
    return `<section class="column"><h2>${c} <span class="count">${list.length}</span></h2>${list.map((o) => `<div class="leadcard">
      <b>${esc(equipById(o.equip).name)}</b><small>#${o.id} · ${o.type} · ${SUPPLIERS.find((s) => s.id === o.supplier).name}</small>
      <p>${esc(o.text)}</p>
      <div class="chips">${badge(o.priority, o.priority === "Alta" ? "bad" : o.priority === "Média" ? "warn" : "neutral")}<span>${money(o.cost)} · ${c === "Concluída" ? "feito " + dm(o.closed) : "prazo " + dm(o.eta)}</span></div>
      ${c === "Concluída" ? "" : `<div>${c === "Aberta" ? btn("Iniciar", `moveOrder(${o.id},'Em andamento')`, "link") : c === "Em andamento" ? btn("Aguardar peça", `moveOrder(${o.id},'Aguardando peça')`, "link muted") : btn("Retomar", `moveOrder(${o.id},'Em andamento')`, "link muted")}${btn("Concluir", `closeOrder(${o.id})`, "link")}</div>`}
    </div>`).join("") || '<p class="empty">Vazio</p>'}</section>`;
  }).join("")}</div>`;
}
function moveOrder(id, status) {
  S.orders.find((o) => o.id === id).status = status;
  done("Chamado atualizado");
}
function newOrder(id) {
  openModal("Abrir chamado de manutenção", form("createOrder()",
    field("Equipamento", select("equip", S.equipment.map((e) => [e.id, e.name]), id)) +
    `<div class="two">${field("Tipo", select("type", [["Corretiva", "Corretiva"], ["Preventiva", "Preventiva"]]))}${field("Prioridade", select("priority", ["Alta", "Média", "Baixa"].map((x) => [x, x]), "Média"))}</div>` +
    field("Problema ou serviço", '<textarea name="text" rows="2" required maxlength="120"></textarea>') +
    field("Fornecedor", select("supplier", SUPPLIERS.map((s) => [s.id, `${s.name} · ${s.area}`]))) +
    `<div class="two">${field("Custo previsto (R$)", '<input type="number" name="cost" min="0" max="999999" value="0" required>')}${field("Prazo", `<input type="date" name="eta" required min="${iso(TODAY)}" value="${inDays(3)}">`)}</div>` +
    '<label class="check"><input type="checkbox" name="stop"> Equipamento fora de uso</label>', "Abrir chamado"));
}
function createOrder() {
  const v = values();
  const e = equipById(v.equip);
  S.orders.push({ id: Math.max(...S.orders.map((o) => o.id)) + 1, equip: e.id, type: v.type, text: v.text.trim(), priority: v.priority, status: "Aberta", supplier: +v.supplier, cost: +v.cost, opened: iso(TODAY), eta: v.eta, closed: "" });
  if (v.stop) e.status = "Parado";
  else if (v.type === "Corretiva" && e.status === "Operando") e.status = "Atenção";
  if (v.stop || v.type === "Corretiva") e.note = v.text.trim();
  done("Chamado aberto");
}
function closeOrder(id) {
  const o = S.orders.find((x) => x.id === id);
  openModal("Concluir chamado #" + id, `<p>${esc(equipById(o.equip).name)} · ${esc(o.text)}</p>` + form(`finishOrder(${id})`,
    field("Custo final (R$)", `<input type="number" name="cost" min="0" max="999999" step="0.01" value="${o.cost}" required>`) +
    '<p class="note">O custo entra em Contas a pagar, na categoria Manutenção.</p>', "Concluir"));
}
function finishOrder(id) {
  const o = S.orders.find((x) => x.id === id);
  Object.assign(o, { status: "Concluída", closed: iso(TODAY), cost: +values().cost });
  const e = equipById(o.equip);
  if (!openOrders().some((x) => x.equip === e.id)) Object.assign(e, { status: "Operando", note: "" });
  if (o.type === "Preventiva") e.last = iso(TODAY);
  if (o.cost) S.bills.push({ id: Date.now(), name: `Chamado #${o.id}: ${e.name}`, category: "Manutenção", value: o.cost, due: inDays(7), paid: "" });
  done("Chamado concluído e despesa lançada");
}
function preventive() {
  const list = [...S.equipment].sort((a, b) => equipmentNext(a).localeCompare(equipmentNext(b)));
  return `<section class="box flush">${table(["Próxima", "Equipamento", "Local", "Frequência", ""], list.map((e) => `<tr><td>${nextBadge(e)}</td><td><b>${esc(e.name)}</b></td><td>${esc(e.room)}</td><td>a cada ${e.every} dias</td><td>${btn("Registrar feita", `donePreventive(${e.id})`, "link")}</td></tr>`))}</section>`;
}
function suppliers() {
  return `<section class="box flush">${table(["Fornecedor", "Atende", "Telefone", "Prazo de resposta", "Chamados abertos"], SUPPLIERS.map((s) => `<tr><td><b>${s.name}</b></td><td>${s.area}</td><td>${s.phone}</td><td>${s.sla}</td><td>${openOrders().filter((o) => o.supplier === s.id).length}</td></tr>`))}</section>`;
}
function newEquipment() {
  openModal("Cadastrar equipamento", form("createEquipment()",
    field("Nome", '<input name="name" required pattern=".*\\S.*" maxlength="50">') +
    field("Categoria", select("category", ["Pilates", "Musculação", "Pesos livres", "Funcional", "Cardio", "Climatização", "Infraestrutura", "Avaliação"].map((x) => [x, x]))) +
    field("Local", select("room", ["Sala de musculação", "Sala funcional", "Estúdio de Pilates", "Sala de avaliação", "Recepção"].map((x) => [x, x]))) +
    field("Preventiva a cada (dias)", '<input type="number" name="every" min="7" max="730" value="90" required>'), "Cadastrar"));
}
function createEquipment() {
  const v = values();
  S.equipment.push({ id: Math.max(...S.equipment.map((e) => e.id)) + 1, name: v.name.trim(), category: v.category, room: v.room, every: +v.every, last: iso(TODAY), status: "Operando", note: "" });
  done("Equipamento cadastrado");
}
function equipmentPage() {
  const stopped = S.equipment.filter((e) => e.status === "Parado").length;
  const cost = sum(S.orders.filter((o) => o.status === "Concluída"), (o) => o.cost);
  const photos = [["sala-musculacao", "Sala de musculação"], ["sala-funcional", "Sala funcional"], ["pilates-estudio-amplo", "Estúdio de Pilates"]];
  const views = { inventario: inventory, ordens: ordersBoard, preventiva: preventive, fornecedores: suppliers };
  return pageHead("Equipamentos e manutenção", "Inventário, preventivas, chamados e fornecedores.", btn(icon("wrench") + "Abrir chamado", "newOrder()", "btn primary")) +
  `<div class="rooms">${photos.map(([file, room]) => {
    const list = S.equipment.filter((e) => e.room === room);
    const bad = list.filter((e) => e.status !== "Operando").length;
    return `<figure class="box room"><img src="img/${file}.jpg" alt="${room}" loading="lazy"><figcaption><b>${room}</b><span>${list.length} itens</span>${bad ? badge(bad + " com problema", "warn") : badge("Tudo operando", "good")}</figcaption></figure>`;
  }).join("")}</div>
  <div class="kpis">
    ${kpi("package", "Itens cadastrados", S.equipment.length, `${S.equipment.filter((e) => e.status === "Operando").length} operando`)}
    ${kpi("octagon-alert", "Parados", stopped, stopped ? "fora de uso" : "nenhum", stopped ? "bad" : "")}
    ${kpi("calendar-clock", "Preventivas atrasadas", preventiveLate().length, "programar visita", preventiveLate().length ? "warn" : "")}
    ${kpi("wrench", "Chamados abertos", openOrders().length, money(sum(openOrders(), (o) => o.cost)) + " previstos")}
    ${kpi("receipt-text", "Gasto concluído", money(cost), "chamados recentes")}
  </div>` +
  tabs([["inventario", "Inventário"], ["ordens", "Chamados", openOrders().length], ["preventiva", "Preventivas", preventiveLate().length + " atrasadas"], ["fornecedores", "Fornecedores"]], equip.tab, "equipTab") +
  views[equip.tab]();
}

/* ---------- rotinas e estoque ---------- */
function routinesPage() {
  const groups = Object.entries(CHECKLISTS);
  const total = sum(groups, ([, items]) => items.length);
  const checked = Object.values(S.checks).filter(Boolean).length;
  return pageHead("Rotinas e estoque", `${checked} de ${total} tarefas concluídas · ${stockLow().length} itens para repor`) +
  `<div class="checklists">${groups.map(([name, items], g) => card(name, items.map((item, i) => `<label class="check task"><input type="checkbox" ${S.checks[g + "-" + i] ? "checked" : ""} onchange="S.checks['${g}-${i}']=this.checked;persist();render()"><span>${item}</span></label>`).join(""), badge(`${items.filter((_, i) => S.checks[g + "-" + i]).length}/${items.length}`, items.every((_, i) => S.checks[g + "-" + i]) ? "good" : "neutral"))).join("")}</div>
  <h2 class="section">Estoque de insumos</h2>
  <section class="box flush">${table(["Item", "Em estoque", "Mínimo", "Situação", "Ajustar", ""], S.stock.map((i) => `<tr><td>${i.name}</td><td><b>${i.qty}</b></td><td>${i.min}</td><td>${i.qty < i.min ? badge("Repor", "warn") : badge("Ok", "good")}</td><td class="stepper">${iconBtn("minus", "Dar saída em " + i.name, `stock(${i.id},-1)`)}${iconBtn("plus", "Dar entrada em " + i.name, `stock(${i.id},1)`)}</td><td>${i.qty < i.min ? btn("Gerar compra", `buy(${i.id})`, "link") : ""}</td></tr>`))}</section>`;
}
function stock(id, delta) {
  const item = S.stock.find((i) => i.id === id);
  item.qty = Math.max(0, item.qty + delta);
  persist();
  render();
}
function buy(id) {
  const item = S.stock.find((i) => i.id === id);
  const amount = item.min * 2 - item.qty;
  S.bills.push({ id: Date.now(), name: `Compra: ${amount} × ${item.name}`, category: "Insumos", value: amount * item.cost, due: inDays(10), paid: "" });
  item.qty += amount;
  done(`Compra lançada: ${money(amount * item.cost)}. Estoque atualizado.`);
}

/* ---------- relatórios ---------- */
function reportsPage() {
  const act = actives();
  const cancelled = S.students.filter((s) => s.status === "Cancelado").length;
  const all = sessions(0).filter((x) => x.status === "presente" || x.status === "falta");
  const missed = all.filter((x) => x.status === "falta").length;
  const revenue = ["Individualizado", "Pilates", "Combinado"].map((g) => {
    const v = sum(act.filter((s) => planOf(s).group === g), (s) => S.prices[s.plan]);
    return { label: g, value: v, text: money(v) };
  });
  revenue.push({ label: "Nutrição", value: act.filter((s) => s.nutri).length * NUTRI_PRICE, text: money(act.filter((s) => s.nutri).length * NUTRI_PRICE) });
  const byHour = [["Manhã (06h–12h)", 6, 11], ["Almoço (12h–14h)", 12, 13], ["Tarde (14h–17h)", 14, 16], ["Noite (17h–21h)", 17, 20]].map(([label, a, b]) => {
    let total = 0;
    for (let d = 0; d < 6; d++) HOURS.filter((h) => h >= a && h <= b).forEach((h) => (total += capacityAt(d, h)));
    const used = sessions(0).filter((x) => holdsSpot(x) && x.h >= a && x.h <= b).length;
    return { label, value: total ? used / total : 0, text: pct(used, total) };
  });
  const goals = GOALS.map((g) => ({ label: g, value: act.filter((s) => s.goal === g).length, text: String(act.filter((s) => s.goal === g).length) }));
  return pageHead("Relatórios", "Indicadores para decidir, com exportação em CSV.",
    btn(icon("download") + "Alunos", "exportStudents()") + btn(icon("download") + "Cobranças", "exportInvoices()") + btn(icon("download") + "Equipamentos", "exportEquipment()")) +
  `<div class="kpis">
    ${kpi("users", "Alunos ativos", act.length, cancelled + " cancelamentos no histórico")}
    ${kpi("ticket", "Ticket médio", money(sum(act, price) / act.length), "por aluno ao mês")}
    ${kpi("calendar-x", "Faltas na semana", pct(missed, all.length), `${missed} de ${all.length} atendimentos`)}
    ${kpi("circle-alert", "Inadimplência", pct(lateInvoices().length, S.invoices.length), "das cobranças emitidas")}
    ${kpi("clock-3", "Tempo de casa", num(sum(act, (s) => daysBetween(fromISO(s.since), TODAY)) / act.length / 30, 0) + " meses", "média dos ativos")}
  </div>
  <div class="cols even">
    ${card("Receita mensal por modalidade", hbars(revenue))}
    ${card("Ocupação por período", hbars(byHour))}
    ${card("Objetivos dos alunos", hbars(goals))}
    ${card("Repasse projetado por professor", hbars(teamPay().map((r) => ({ label: r.name, value: r.month, text: money(r.month) }))))}
  </div>`;
}
function download(name, rows) {
  const csv = "﻿" + rows.map((r) => r.map((v) => {
    let t = String(v ?? "");
    if (/^[=+\-@]/.test(t)) t = "'" + t;
    return '"' + t.replaceAll('"', '""') + '"';
  }).join(";")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  URL.revokeObjectURL(url);
  toast("Arquivo " + name + " gerado");
}
function exportStudents() {
  download("alunos.csv", [["Nome", "Plano", "Situação", "Mensalidade", "Frequência", "Desde"], ...S.students.map((s) => [s.name, planOf(s).name, s.status, price(s), s.attendance + "%", dmy(s.since)])]);
}
function exportInvoices() {
  download("cobrancas.csv", [["Aluno", "Vencimento", "Valor", "Forma", "Pago em"], ...S.invoices.map((i) => [student(i.student).name, dmy(i.due), i.value, i.method, i.paid ? dmy(i.paid) : ""])]);
}
function exportEquipment() {
  download("equipamentos.csv", [["Equipamento", "Categoria", "Local", "Situação", "Última preventiva", "Próxima"], ...S.equipment.map((e) => [e.name, e.category, e.room, e.status, dmy(e.last), dmy(equipmentNext(e))])]);
}
