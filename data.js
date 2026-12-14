// Dados fictícios de demonstração. Tudo é relativo ao dia de hoje.
const NOW = new Date();
const TODAY = new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate());
const addDays = (n, from = TODAY) =>
  new Date(from.getFullYear(), from.getMonth(), from.getDate() + n);
const iso = (d) =>
  [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
const fromISO = (s) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const daysBetween = (a, b) => Math.round((b - a) / 864e5);
const inDays = (n) => iso(addDays(n));
const monthDay = (day, shift = 0) => iso(new Date(TODAY.getFullYear(), TODAY.getMonth() + shift, day));
// Semana exibida: a atual; no domingo, a que começa amanhã.
const WEEK0 = addDays(TODAY.getDay() === 0 ? 1 : -(TODAY.getDay() - 1));

const DAY_NAMES = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const HOURS = Array.from({ length: 15 }, (_, i) => i + 6);

const TRAINERS = [
  { id: "t1", name: "Diego Arruda", shift: "manha", sat: true },
  { id: "t2", name: "Larissa Prado", shift: "manha", sat: false },
  { id: "t3", name: "Thiago Nunes", shift: "manha", sat: false },
  { id: "t4", name: "Camila Torres", shift: "tarde", sat: true },
  { id: "t5", name: "André Bastos", shift: "tarde", sat: false },
  { id: "t6", name: "Juliana Reis", shift: "tarde", sat: false },
];
const PILATES_TEAM = [
  { id: "p1", name: "Patrícia Vidal", shift: "manha" },
  { id: "p2", name: "Renan Farias", shift: "tarde" },
];
const STAFF = [
  { name: "Marina Duarte", role: "Gestora", hours: "Seg a sex, 09h–18h", pay: 0 },
  { name: "Beatriz Amaral", role: "Nutricionista esportiva", hours: "Ter e qui, 08h–17h", reg: "CRN 00000 (exemplo)" },
  { name: "Sofia Lemos", role: "Recepção", hours: "Seg a sex, 06h–13h30" },
  { name: "Igor Paiva", role: "Recepção", hours: "Seg a sex, 13h30–21h" },
  { name: "Neide Souza", role: "Limpeza e conservação", hours: "Seg a sáb, 10h–16h" },
];
const RATE_PERSONAL = 42; // repasse por sessão individual
const RATE_PILATES = 40; // repasse por aula de Pilates (até 2 alunos)

const PLANS = [
  { id: "I1", group: "Individualizado", name: "Individualizado 1x", personal: 1, pilates: 0, price: 480 },
  { id: "I2", group: "Individualizado", name: "Individualizado 2x", personal: 2, pilates: 0, price: 890 },
  { id: "I3", group: "Individualizado", name: "Individualizado 3x", personal: 3, pilates: 0, price: 1250 },
  { id: "P1", group: "Pilates", name: "Pilates 1x", personal: 0, pilates: 1, price: 260 },
  { id: "P2", group: "Pilates", name: "Pilates 2x", personal: 0, pilates: 2, price: 420 },
  { id: "P3", group: "Pilates", name: "Pilates 3x", personal: 0, pilates: 3, price: 560 },
  { id: "C3", group: "Combinado", name: "Combinado 2x treino + 1x Pilates", personal: 2, pilates: 1, price: 1090 },
];
const NUTRI_PRICE = 220;

const FIRST = ["Ana", "Bruno", "Carla", "Daniel", "Eduarda", "Felipe", "Gabriela", "Henrique", "Isabela", "João", "Karina", "Leandro", "Mariana", "Nicolas", "Olívia", "Paulo", "Renata", "Samuel", "Tatiana", "Vinícius", "Amanda", "Caio", "Débora", "Enzo", "Fernanda", "Gustavo", "Helena", "Ígor", "Júlia", "Lucas", "Marcela", "Otávio", "Priscila", "Rafael", "Sabrina", "Márcio", "Vera", "Rogério", "Lúcia", "Sérgio"];
const LAST = ["Almeida", "Barros", "Cardoso", "Dias", "Esteves", "Fonseca", "Guimarães", "Lacerda", "Macedo", "Nogueira", "Oliveira", "Pacheco", "Queiroz", "Ramos", "Siqueira", "Teixeira", "Valente", "Xavier", "Moreira", "Cunha", "Freitas", "Lopes", "Matos", "Rezende"];
const GOALS = ["Hipertrofia", "Emagrecimento", "Postura e coluna", "Saúde e longevidade", "Força"];
const RESTRICTIONS = [
  "Hérnia de disco lombar: evitar carga axial",
  "Condromalácia patelar: limitar flexão profunda",
  "Hipertensão controlada: aferir pressão antes",
  "Tendinite no ombro direito",
  "Pós-parto (8 meses): liberação médica em ficha",
  "Cervicalgia: atenção à posição da cabeça",
];

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const slotKey = (d, h, r) => d + "-" + h + "-" + r;
const trainerOnShift = (t, d, h) =>
  d === 5 ? t.sat && h >= 8 && h <= 11 : t.shift === "manha" ? h >= 6 && h <= 13 : h >= 14 && h <= 20;
const pilatesOpen = (d, h) => (d === 5 ? h >= 8 && h <= 11 : h >= 6 && h <= 20);
const pilatesTeacher = (h) => PILATES_TEAM[h < 14 ? 0 : 1];

// Preenche a grade fixa do aluno respeitando 1:1 no treino e 2 vagas no Pilates.
function assignSlots(plan, busy, rand, trainer, early) {
  const slots = [];
  const used = new Set();
  const patterns = [[0, 2, 4], [1, 3, 0], [0, 3, 1], [2, 4, 0], [1, 4, 2], [0, 2, 4], [1, 3, 4], [5, 1, 3], [5, 2, 0]];
  const base = patterns[Math.floor(rand() * patterns.length)];
  const days = [...base, ...[0, 1, 2, 3, 4, 5].filter((d) => !base.includes(d))];
  const morning = [7, 6, 8, 9, 7, 6, 10, 11, 12, 8, 13];
  const evening = [18, 19, 17, 18, 19, 20, 16, 15, 14];
  const place = (kind) => {
    for (const d of days) {
      if (used.has(d)) continue;
      const pool = early ? morning : evening;
      const start = Math.floor(rand() * pool.length);
      for (let i = 0; i < pool.length; i++) {
        const h = d === 5 ? 8 + ((start + i) % 4) : pool[(start + i) % pool.length];
        const r = kind === "pil" ? "pil" : trainer;
        const open = kind === "pil" ? pilatesOpen(d, h) : trainerOnShift(TRAINERS.find((t) => t.id === r), d, h);
        const k = slotKey(d, h, r);
        if (open && (busy[k] || 0) < (kind === "pil" ? 2 : 1)) {
          busy[k] = (busy[k] || 0) + 1;
          used.add(d);
          slots.push({ d, h, r });
          return;
        }
      }
    }
  };
  for (let i = 0; i < plan.personal; i++) place("per");
  for (let i = 0; i < plan.pilates; i++) place("pil");
  return slots.sort((a, b) => a.d - b.d || a.h - b.h);
}

function buildStudents() {
  const rand = rng(41);
  const busy = {};
  const list = [];
  const names = new Set();
  const planIds = [];
  const push = (id, n) => { for (let i = 0; i < n; i++) planIds.push(id); };
  push("I1", 9); push("I2", 33); push("I3", 18);
  push("P1", 11); push("P2", 27); push("P3", 8);
  push("C3", 14);
  for (let i = planIds.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [planIds[i], planIds[j]] = [planIds[j], planIds[i]];
  }
  const extra = ["I2", "P2", "I2", "P1", "I1", "P2", "I2", "C3", "P1", "I1", "I2", "P2", "I3", "P1"];
  const load = { t1: 0, t2: 0, t3: 0, t4: 0, t5: 0, t6: 0 };
  [...planIds, ...extra].forEach((planId, i) => {
    let name;
    do name = FIRST[Math.floor(rand() * FIRST.length)] + " " + LAST[Math.floor(rand() * LAST.length)];
    while (names.has(name));
    names.add(name);
    const plan = PLANS.find((p) => p.id === planId);
    const status = i < planIds.length ? "Ativo" : i < planIds.length + 6 ? "Pausado" : "Cancelado";
    const early = rand() < 0.55;
    const trainer = TRAINERS.filter((t) => (t.shift === "manha") === early)
      .sort((a, b) => load[a.id] - load[b.id])[0].id;
    load[trainer] += plan.personal;
    const slots = status === "Ativo" ? assignSlots(plan, busy, rand, trainer, early) : [];
    const away = status === "Ativo" && i % 13 === 5 ? 11 + Math.floor(rand() * 18) : 0;
    const since = 40 + Math.floor(rand() * 1500);
    const goal = GOALS[Math.floor(rand() * GOALS.length)];
    const age = 22 + Math.floor(rand() * 48);
    const assessments = buildAssessments(rand, since, goal, i);
    list.push({
      id: i + 1,
      name,
      age,
      phone: "(13) 90000-" + String(1000 + i).padStart(4, "0"),
      plan: planId,
      nutri: i % 4 === 1,
      trainer,
      slots,
      status,
      goal,
      since: inDays(-since),
      attendance: away ? 25 + Math.floor(rand() * 30) : 70 + Math.floor(rand() * 31),
      away,
      credits: i % 9 === 2 ? 1 : 0,
      restriction: i % 6 === 3 ? RESTRICTIONS[Math.floor(rand() * RESTRICTIONS.length)] : "",
      certificate: inDays(i % 17 === 4 ? -3 - (i % 40) : 12 + Math.floor(rand() * 340)),
      contractEnd: inDays(i % 11 === 2 ? 3 + (i % 27) : 35 + Math.floor(rand() * 320)),
      due: [5, 10, 15, 20][i % 4],
      pay: ["Pix", "Cartão", "Boleto"][i % 7 < 3 ? 0 : i % 7 < 6 ? 1 : 2],
      assessments,
      sheetDate: inDays(-Math.floor(rand() * 62)),
      contacts: [],
    });
  });
  return list;
}

function buildAssessments(rand, since, goal, i) {
  const last = i % 8 === 6 ? 95 + Math.floor(rand() * 50) : 5 + Math.floor(rand() * 80);
  const n = Math.max(1, Math.min(4, 1 + Math.floor((since - last) / 90)));
  let weight = 58 + rand() * 38;
  let fat = 19 + rand() * 15;
  let waist = 70 + rand() * 30;
  let mobility = 45 + rand() * 25;
  const list = [];
  for (let k = n - 1; k >= 0; k--) {
    list.push({
      date: inDays(-(last + k * 90)),
      weight: +weight.toFixed(1),
      fat: +fat.toFixed(1),
      lean: +(weight * (1 - fat / 100)).toFixed(1),
      waist: Math.round(waist),
      mobility: Math.round(mobility),
    });
    weight += goal === "Hipertrofia" || goal === "Força" ? rand() * 1.4 : -rand() * 1.8;
    fat -= rand() * 1.9 - 0.3;
    waist -= rand() * 2.5 - 0.5;
    mobility += rand() * 7;
  }
  return list;
}

const planOf = (s) => PLANS.find((p) => p.id === s.plan);

function buildInvoices(students) {
  const list = [];
  let id = 1;
  students.filter((s) => s.status === "Ativo").forEach((s, i) => {
    const value = planOf(s).price + (s.nutri ? NUTRI_PRICE : 0);
    if (i % 31 === 7) {
      list.push({ id: id++, student: s.id, value, due: monthDay(s.due, -1), paid: "", method: s.pay });
    }
    const due = monthDay(s.due);
    const late = i % 14 === 3 || i % 31 === 7;
    let paid = "";
    if (fromISO(due) < TODAY && !late) paid = due;
    else if (fromISO(due) >= TODAY && i % 5 === 0) paid = inDays(-1);
    list.push({ id: id++, student: s.id, value, due, paid, method: s.pay });
  });
  return list;
}

function buildBills() {
  const rows = [
    ["Aluguel do imóvel", "Estrutura", 14000, 5],
    ["Folha administrativa", "Pessoal", 10400, 5],
    ["Repasse de professores (mês anterior)", "Professores", 40300, 5],
    ["Energia elétrica", "Utilidades", 3180, 10],
    ["Água e esgoto", "Utilidades", 620, 12],
    ["Material de limpeza", "Insumos", 890, 8],
    ["Internet e telefonia", "Utilidades", 390, 15],
    ["Anúncios no Instagram e Google", "Marketing", 2000, 15],
    ["Manutenção do ar-condicionado", "Manutenção", 680, 18],
    ["Simples Nacional", "Impostos", 5900, 20],
    ["Contabilidade", "Administrativo", 900, 20],
    ["Sistemas e assinaturas", "Administrativo", 420, 25],
  ];
  const list = rows.map(([name, category, value, day], i) => {
    const due = monthDay(day);
    return { id: i + 1, name, category, value, due, paid: fromISO(due) < TODAY ? due : "" };
  });
  list.push({ id: list.length + 1, name: "Lavanderia de toalhas", category: "Insumos", value: 540, due: inDays(-2), paid: "" });
  return list;
}

function buildEquipment() {
  // [nome, categoria, sala, intervalo preventivo (dias), dias desde a última, situação, observação]
  const rows = [
    ["Reformer 1", "Pilates", "Estúdio de Pilates", 90, 62, "Atenção", "Mola azul com folga"],
    ["Reformer 2", "Pilates", "Estúdio de Pilates", 90, 41],
    ["Cadillac", "Pilates", "Estúdio de Pilates", 120, 77],
    ["Step Chair", "Pilates", "Estúdio de Pilates", 120, 124],
    ["Barrel", "Pilates", "Estúdio de Pilates", 180, 90],
    ["Ladder Barrel", "Pilates", "Estúdio de Pilates", 180, 33],
    ["Leg press 45°", "Musculação", "Sala de musculação", 90, 86],
    ["Smith machine", "Musculação", "Sala de musculação", 90, 20],
    ["Crossover (polia dupla)", "Musculação", "Sala de musculação", 60, 71, "Atenção", "Cabo esquerdo desfiando"],
    ["Cadeira extensora", "Musculação", "Sala de musculação", 90, 45],
    ["Mesa flexora", "Musculação", "Sala de musculação", 90, 45],
    ["Puxador e remada", "Musculação", "Sala de musculação", 90, 58],
    ["Rack de agachamento", "Musculação", "Sala de musculação", 180, 110],
    ["Halteres 2–40 kg", "Pesos livres", "Sala de musculação", 180, 60],
    ["Bancos reguláveis (3)", "Pesos livres", "Sala de musculação", 120, 80],
    ["Kettlebells e medicine balls", "Funcional", "Sala funcional", 180, 70],
    ["Esteira 1", "Cardio", "Sala funcional", 60, 25],
    ["Esteira 2", "Cardio", "Sala funcional", 60, 68, "Parado", "Motor desarmando em uso"],
    ["Bicicleta ergométrica", "Cardio", "Sala funcional", 90, 52],
    ["Elíptico", "Cardio", "Sala funcional", 90, 83],
    ["Ar-condicionado: Pilates", "Climatização", "Estúdio de Pilates", 30, 34],
    ["Ar-condicionado: musculação", "Climatização", "Sala de musculação", 30, 12],
    ["Bebedouro", "Infraestrutura", "Recepção", 180, 150],
    ["Balança de bioimpedância", "Avaliação", "Sala de avaliação", 180, 95],
  ];
  return rows.map(([name, category, room, every, ago, status = "Operando", note = ""], i) => ({
    id: i + 1, name, category, room, every, last: inDays(-ago), status, note,
  }));
}

function buildOrders() {
  return [
    { id: 101, equip: 18, type: "Corretiva", text: "Motor desarma após 10 minutos", priority: "Alta", status: "Aguardando peça", supplier: 1, cost: 1150, opened: inDays(-6), eta: inDays(3), closed: "" },
    { id: 102, equip: 9, type: "Corretiva", text: "Trocar cabo de aço do lado esquerdo", priority: "Alta", status: "Aberta", supplier: 1, cost: 280, opened: inDays(-2), eta: inDays(1), closed: "" },
    { id: 103, equip: 1, type: "Corretiva", text: "Substituir jogo de molas", priority: "Média", status: "Em andamento", supplier: 2, cost: 620, opened: inDays(-4), eta: inDays(2), closed: "" },
    { id: 98, equip: 22, type: "Preventiva", text: "Limpeza de filtros e higienização", priority: "Baixa", status: "Concluída", supplier: 3, cost: 340, opened: inDays(-13), eta: inDays(-12), closed: inDays(-12) },
    { id: 95, equip: 8, type: "Preventiva", text: "Lubrificação das guias", priority: "Baixa", status: "Concluída", supplier: 1, cost: 180, opened: inDays(-22), eta: inDays(-20), closed: inDays(-20) },
    { id: 91, equip: 17, type: "Corretiva", text: "Troca da lona", priority: "Média", status: "Concluída", supplier: 1, cost: 890, opened: inDays(-31), eta: inDays(-26), closed: inDays(-25) },
  ];
}

const SUPPLIERS = [
  { id: 1, name: "Alfa Assistência Fitness", area: "Musculação e cardio", phone: "(13) 90000-2001", sla: "48 h" },
  { id: 2, name: "Studio Técnica Pilates", area: "Aparelhos de Pilates", phone: "(13) 90000-2002", sla: "72 h" },
  { id: 3, name: "Brisa Climatização", area: "Ar-condicionado", phone: "(13) 90000-2003", sla: "24 h" },
];

function buildLeads() {
  const rows = [
    ["Patrícia Lemos", "Pilates", "Instagram", "Novo contato", 0, "Pergunta sobre horário à noite"],
    ["Marcos Vilela", "Treino individualizado", "Site", "Novo contato", 0, "Dor lombar, quer treinar com segurança"],
    ["Aline Bragança", "Treino individualizado", "WhatsApp", "Novo contato", 2, "Volta após 2 anos parada"],
    ["Roberto Sales", "Pilates", "Indicação", "Aula teste marcada", 1, "Indicado por aluno"],
    ["Cíntia Moura", "Combinado", "Instagram", "Aula teste marcada", 3, "Prefere manhã"],
    ["Fábio Andrade", "Treino individualizado", "Passou na frente", "Aula teste feita", 2, "Gostou; vai ver o horário"],
    ["Luana Peixoto", "Pilates", "Google", "Aula teste feita", 6, "Gestante, pediu liberação médica"],
    ["Hugo Bernardes", "Combinado", "Site", "Proposta enviada", 4, "Aguardando retorno sobre 3x"],
    ["Selma Portela", "Pilates", "Indicação", "Proposta enviada", 9, "Comparando horários"],
    ["Danilo Couto", "Treino individualizado", "Instagram", "Matriculado", 8, ""],
    ["Elisa Munhoz", "Pilates", "WhatsApp", "Matriculado", 12, ""],
    ["Wagner Pires", "Treino individualizado", "Google", "Não fechou", 15, "Procurava plano de rede"],
  ];
  return rows.map(([name, interest, source, stage, ago, note], i) => ({
    id: i + 1, name, interest, source, stage, date: inDays(-ago), note, phone: "(13) 90000-" + (3000 + i),
  }));
}

function buildStock() {
  return [
    { id: 1, name: "Álcool 70% (litro)", qty: 6, min: 8, cost: 9 },
    { id: 2, name: "Papel toalha (fardo)", qty: 12, min: 6, cost: 62 },
    { id: 3, name: "Sabonete líquido (galão 5 L)", qty: 1, min: 2, cost: 38 },
    { id: 4, name: "Copos biodegradáveis (pacote)", qty: 14, min: 10, cost: 11 },
    { id: 5, name: "Meias antiderrapantes (par)", qty: 9, min: 10, cost: 14 },
    { id: 6, name: "Faixas elásticas", qty: 18, min: 8, cost: 22 },
    { id: 7, name: "Kit de primeiros socorros", qty: 1, min: 1, cost: 85 },
  ];
}

const CHECKLISTS = {
  "Abertura (06h)": ["Ligar climatização e conferir temperatura", "Conferir aparelhos e cabos", "Repor água, toalhas e álcool", "Conferir agenda do dia"],
  "Durante o dia": ["Higienizar aparelhos entre sessões", "Limpeza de banheiros (10h, 14h, 18h)", "Organizar pesos e acessórios"],
  "Fechamento (21h)": ["Desligar climatização e som", "Registrar ocorrências", "Fechar caixa da recepção", "Trancar e ativar o alarme"],
  "Semanal": ["Testar molas e tiras do Pilates", "Lubrificar esteiras e guias", "Conferir extintores e primeiros socorros"],
};

function buildState() {
  const students = buildStudents();
  return {
    day: iso(TODAY),
    students,
    invoices: buildInvoices(students),
    bills: buildBills(),
    equipment: buildEquipment(),
    orders: buildOrders(),
    leads: buildLeads(),
    stock: buildStock(),
    prices: Object.fromEntries(PLANS.map((p) => [p.id, p.price])),
    marks: {},
    extras: [],
    checks: { "0-0": true, "0-1": true, "0-2": true, "0-3": true, "1-0": true },
    consults: students.filter((s) => s.nutri && s.status === "Ativo").map((s, i) => ({
      student: s.id,
      last: inDays(-7 - ((i * 5) % 45)),
      next: i % 5 === 4 ? "" : inDays(1 + ((i * 3) % 28)),
      time: String(8 + (i % 8)).padStart(2, "0") + "h",
      adherence: ["Boa", "Boa", "Regular", "Boa", "Baixa"][i % 5],
    })),
  };
}
