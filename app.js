"use strict";
/* App de estudos — Gabriel. Dados-driven: disciplinas/grade/rodízio vêm de dados.json;
   questões de questoes.json. Progresso em localStorage (chave versionada). */
const CHAVE = "gabriel-concursos-v1";
const GRAN_URL = "https://questoes.grancursosonline.com.br/aluno/filtro/concursos";
const GRAN_ATALHOS = {
  "Interpretação de texto": "403701",
  "Emprego do sinal indicativo de crase": "403682",
  "Concordância verbal": "403658",
  "Regência verbal": "403657",
  "Pontuação": "403666",
  "Acentuação gráfica": "403613",
  "Ortografia": "403613",
  "Sintaxe": "403652",
  "Classes de palavras": "419336",
  "Coesão textual": "409551",
  "Proposições e conectivos": "404259",
  "Tabela-verdade": "404261",
  "Equivalências": "404263",
  "Negações": "411072",
  "Diagramas lógicos": "406162",
  "Operações com conjuntos": "404270",
  "Sequências": "404279",
  "Porcentagem e regra de três": "425348",
  "Análise combinatória": "404273",
  "Probabilidade básica": "404275",
  "Estruturas lógicas e argumentação": "404259",
  "Direitos e garantias fundamentais (art. 5º)": "405219",
  "Princípios fundamentais": "405212",
  "Direitos sociais": "405227",
  "Organização do Estado": "405231",
  "Poder Legislativo": "405248",
  "Poder Executivo": "405260",
  "Segurança pública (art. 144)": "405289",
  "Direitos políticos e partidos": "405229",
  "Remédios constitucionais": "405220",
  "Teoria do crime — tentativa": "406256",
  "Teoria do crime — crime impossível": "406256",
  "Tipicidade": "418533",
  "Ilicitude e suas causas de exclusão": "418539",
  "Culpabilidade": "406273",
  "Concurso de pessoas": "406278",
  "Penas": "406284",
  "Crimes contra a pessoa": "418778",
  "Crimes contra o patrimônio": "406339",
  "Crimes contra a administração pública": "406349",
  "Inquérito policial": "406609",
  "Ação penal": "421151",
  "Prisão em flagrante": "406673",
  "Prisão e liberdade provisória": "406674,406677",
  "Provas": "406643",
  "Provas — busca e apreensão": "406643",
  "Provas — cadeia de custódia": "406643",
  "Provas — prova testemunhal": "406643",
  "Jurisdição e competência": "406626",
  "Sujeitos processuais": "406660",
  "Estatuto do Desarmamento": "406528",
  "ECA": "406376",
  "Estatuto da Pessoa Idosa": "406473",
  "Lei de Drogas": "406529",
  "Lei Maria da Penha": "406410",
  "Abuso de autoridade": "406521",
  "Crimes hediondos": "406524",
  "Tortura": "406526",
  "Organizações criminosas": "421165",
  "Juizados Especiais Criminais": "406711"
};
function granUrl(assunto) { const id = GRAN_ATALHOS[assunto];
  return id ? GRAN_URL + "?assunto=" + id + "&desatualizada=0&anulada=0" : GRAN_URL; }
const ICONES = { "portugues": "📖", "raciocinio-logico": "🧩", "direito-constitucional": "⚖️",
  "direito-penal": "🚔", "direito-processual-penal": "🕵️", "legislacao-especial": "📜",
  "informatica": "💻", "saude": "🏃" };
const DIAS = ["domingo", "segunda", "terca", "quarta", "quinta", "sexta", "sabado"];
const DIAS_NOME = { domingo: "Domingo", segunda: "Segunda", terca: "Terça", quarta: "Quarta",
  quinta: "Quinta", sexta: "Sexta", sabado: "Sábado" };
const ESPECIAIS = { "revisao-semana": "Revisão da semana (erros e resumos)",
  "simulado-curto": "Simulado curto (20–30 questões)", "correcao-erros": "Correção e anotação dos erros" };
const VOLTAS = { 1: "1ª volta — base", 2: "2ª volta — fixação", 3: "Foco em questões" };

let DADOS = null, QUESTOES = [], estado = carregarEstado();
let sessao = null; // {lista:[questoes], idx, acertos, respondida:bool, modo:'normal'|'erros'}

function estadoPadrao() {
  return { versao: 1, aulas: {}, voltas: {}, checklist: {}, rodizioInicio: dataISO(new Date()),
           respostas: {}, erros: {}, tempos: {}, timer: null };
}
function carregarEstado() {
  try {
    const bruto = localStorage.getItem(CHAVE);
    if (!bruto) return estadoPadrao();
    const e = JSON.parse(bruto);
    if (!e || typeof e !== "object") return estadoPadrao();
    return Object.assign(estadoPadrao(), e);
  } catch (_) { return estadoPadrao(); }
}
function salvar() { try { localStorage.setItem(CHAVE, JSON.stringify(estado)); } catch (_) {} }
function esc(s) { return String(s ?? "").replace(/[&<>"']/g, c =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
function $(sel, raiz) { return (raiz || document).querySelector(sel); }
function fmtMin(m) { if (!m) return "0min"; const h = Math.floor(m / 60), r = m % 60;
  return h ? (r ? `${h}h${String(r).padStart(2, "0")}` : `${h}h`) : `${r}min`; }
function dataISO(d) { const x = new Date(d); x.setHours(0,0,0,0);
  return x.getFullYear() + "-" + String(x.getMonth()+1).padStart(2,"0") + "-" + String(x.getDate()).padStart(2,"0"); }
function parseISO(s) { const [a,m,d] = String(s).split("-").map(Number); return new Date(a, (m||1)-1, d||1); }
function addDias(iso, n) { const d = parseISO(iso); d.setDate(d.getDate() + n); return dataISO(d); }
function segundaDaSemana(d) { const x = new Date(d); x.setHours(0,0,0,0);
  const dif = (x.getDay() + 6) % 7; x.setDate(x.getDate() - dif); return dataISO(x); }
function fmtData(iso) { return parseISO(iso).toLocaleDateString("pt-BR"); }

/* ---------- rodízio ---------- */
function semanaRodizio(hoje) {
  const ciclo = (DADOS.rodizio_legislacao_especial || []).length || 4;
  const inicio = parseISO(estado.rodizioInicio || segundaDaSemana(new Date()));
  const ref = hoje ? parseISO(dataISO(hoje)) : parseISO(dataISO(new Date()));
  const semanas = Math.floor((ref - inicio) / (7 * 864e5));
  return ((semanas % ciclo) + ciclo) % ciclo; // 0-based, funciona p/ datas passadas/futuras
}
function temaRodizio(hoje) {
  const r = DADOS.rodizio_legislacao_especial || [];
  return r[semanaRodizio(hoje)] || null;
}

/* ---------- aulas ---------- */
function todasAulas() {
  const out = [];
  for (const disc of DADOS.disciplinas)
    for (const mod of disc.modulos || [])
      for (const aula of mod.aulas || []) out.push({ disc, mod, aula });
  return out;
}
function statusAula(id) { return (estado.aulas[id] || {}).status || "pendente"; }
function progressoDisc(disc) {
  let total = 0, feitas = 0, minFeitos = 0, minTotal = 0;
  for (const mod of disc.modulos || []) for (const a of mod.aulas || []) {
    total++; minTotal += a.duracao_min || 0;
    if (statusAula(a.id) === "concluida") { feitas++; minFeitos += a.duracao_min || 0; }
  }
  return { total, feitas, minFeitos, minTotal, pct: total ? Math.round(100 * feitas / total) : 0 };
}
function proximaAula(discId) {
  const disc = DADOS.disciplinas.find(d => d.id === discId); if (!disc) return null;
  for (const mod of disc.modulos || []) for (const a of mod.aulas || [])
    if (statusAula(a.id) !== "concluida") return { mod, aula: a };
  return null;
}
function alternarStatus(id) {
  const ordem = ["pendente", "estudando", "concluida"];
  const atual = statusAula(id);
  const novo = ordem[(ordem.indexOf(atual) + 1) % ordem.length];
  const reg = estado.aulas[id] || {};
  reg.status = novo;
  if (novo === "concluida") { reg.concluidaEm = dataISO(new Date()); reg.revisoesFeitas = reg.revisoesFeitas || []; }
  if (novo === "pendente") { delete reg.concluidaEm; reg.revisoesFeitas = []; }
  estado.aulas[id] = reg; salvar();
}
function revisoesPendentes() {
  const hoje = dataISO(new Date()), out = [];
  for (const { disc, mod, aula } of todasAulas()) {
    const reg = estado.aulas[aula.id];
    if (!reg || reg.status !== "concluida" || !reg.concluidaEm) continue;
    for (const d of aula.revisoes_dias || (DADOS.regras && DADOS.regras.revisao_espacada_dias) || [1,7,30]) {
      if ((reg.revisoesFeitas || []).includes(d)) continue;
      const vence = addDias(reg.concluidaEm, d);
      if (vence <= hoje) out.push({ disc, mod, aula, dias: d, vence, atrasada: vence < hoje });
    }
  }
  return out.sort((a, b) => a.vence.localeCompare(b.vence));
}

/* ---------- questões ---------- */
function bancaDe(q) {
  const f = q.fonte || "";
  for (const b of ["Cebraspe","FCC","FGV","Vunesp","AOCP","IBFC","Idecan","Fundatec","Quadrix","Cespe"])
    if (f.toLowerCase().includes(b.toLowerCase())) return b === "Cespe" ? "Cebraspe" : b;
  return q.origem === "inedita" ? "Inédita" : "Outra";
}
function statsQuestao(id) { return estado.respostas[id] || { tentativas: 0, acertos: 0 }; }
function pctAcerto(lista) {
  let t = 0, a = 0;
  for (const q of lista) { const s = statsQuestao(q.id); t += s.tentativas; a += s.acertos; }
  return t ? Math.round(100 * a / t) : null;
}
function embaralhar(arr) { const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a; }
function registrarResposta(q, acertou) {
  const s = statsQuestao(q.id);
  s.tentativas++; if (acertou) s.acertos++;
  s.ultima = dataISO(new Date()); s.ultimoAcerto = acertou;
  estado.respostas[q.id] = s;
  if (!acertou && !estado.erros[q.id])
    estado.erros[q.id] = { motivo: "", desde: dataISO(new Date()), dominado: false };
  salvar();
}


/* ---------- cronômetro ---------- */
// estado.timer = { duracaoSeg (0 = livre/contagem crescente), fimEm (epoch ms|null),
//                  restanteSeg (quando pausado), decorridoSeg (livre, quando pausado) }
let timerIntervalo = null;
function fmtRelogio(seg) { seg = Math.max(0, Math.round(seg));
  const h = Math.floor(seg / 3600), m = Math.floor(seg % 3600 / 60), x = seg % 60;
  return (h ? h + ":" + String(m).padStart(2, "0") : String(m).padStart(2, "0")) + ":" + String(x).padStart(2, "0"); }
function timerSegundos() { const t = estado.timer; if (!t) return 0;
  if (t.fimEm) return t.duracaoSeg ? Math.max(0, (t.fimEm - Date.now()) / 1000)
                                     : t.decorridoSeg + (Date.now() - t.inicioEm) / 1000;
  return t.duracaoSeg ? t.restanteSeg : t.decorridoSeg; }
function registrarTempo(seg) { if (seg < 5) return;
  const hoje = dataISO(new Date());
  estado.tempos[hoje] = (estado.tempos[hoje] || 0) + Math.round(seg); }
function timerDefinir(min) { pararIntervalo();
  estado.timer = { duracaoSeg: min * 60, fimEm: null, inicioEm: null,
                   restanteSeg: min * 60, decorridoSeg: 0 };
  salvar(); atualizarTimerUI(); }
function timerIniciarPausar() { const t = estado.timer || (estado.timer =
    { duracaoSeg: 40 * 60, fimEm: null, inicioEm: null, restanteSeg: 40 * 60, decorridoSeg: 0 });
  if (t.fimEm) { // pausar: registra o trecho estudado
    const trecho = t.duracaoSeg ? t.restanteSeg - timerSegundos()
                                : (Date.now() - t.inicioEm) / 1000;
    registrarTempo(trecho);
    if (t.duracaoSeg) t.restanteSeg = timerSegundos(); else t.decorridoSeg = timerSegundos();
    t.fimEm = null; t.inicioEm = null; pararIntervalo();
  } else { // iniciar/retomar
    if (t.duracaoSeg && t.restanteSeg <= 0) t.restanteSeg = t.duracaoSeg;
    t.inicioEm = Date.now();
    t.fimEm = t.duracaoSeg ? Date.now() + t.restanteSeg * 1000 : Date.now();
    timerIntervalo = setInterval(tickTimer, 500);
  }
  salvar(); atualizarTimerUI(); }
function timerZerar() { pararIntervalo(); estado.timer = null; salvar(); atualizarTimerUI(); }
function pararIntervalo() { if (timerIntervalo) { clearInterval(timerIntervalo); timerIntervalo = null; } }
function tickTimer() { const t = estado.timer; if (!t || !t.fimEm) { pararIntervalo(); return; }
  if (t.duracaoSeg && Date.now() >= t.fimEm) { // terminou
    registrarTempo(t.restanteSeg);
    t.restanteSeg = 0; t.fimEm = null; t.inicioEm = null; pararIntervalo(); salvar();
    try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (_) {}
    try { const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.connect(g); g.connect(ctx.destination); o.frequency.value = 880;
      g.gain.setValueAtTime(0.15, ctx.currentTime); o.start(); o.stop(ctx.currentTime + 0.6); } catch (_) {}
    atualizarTimerUI(); const el = $("#timer-msg"); if (el) el.textContent = "⏰ Tempo cumprido! Bom trabalho.";
    return; }
  atualizarTimerUI(); }
function atualizarTimerUI() { const el = $("#timer-display"); if (!el) return;
  const t = estado.timer;
  el.textContent = fmtRelogio(t ? timerSegundos() : 40 * 60);
  const btn = $("#timer-iniciar"); if (btn) btn.textContent = t && t.fimEm ? "⏸ Pausar" : "▶ Iniciar";
  const hojeSeg = estado.tempos[dataISO(new Date())] || 0;
  const tot = $("#timer-hoje");
  if (tot) tot.textContent = "Estudado hoje: " + fmtRelogio(hojeSeg) +
    " de " + fmtMin(DADOS ? (DADOS.meta_minutos_dia || 150) : 150);
  document.querySelectorAll("[data-timer-min]").forEach(b =>
    b.classList.toggle("primario", !!t && t.duracaoSeg === Number(b.dataset.timerMin) * 60));
}
function cardTimer() {
  return `<div class="card timer-card"><h3 style="margin-top:0">⏱ Cronômetro de estudo</h3>
    <div id="timer-display" class="timer-display" aria-live="off">40:00</div>
    <div class="linha timer-presets">
      <button type="button" data-timer-min="40">40min teoria</button>
      <button type="button" data-timer-min="20">20min questões</button>
      <button type="button" data-timer-min="30">30min bloco C</button>
      <button type="button" data-timer-min="60">1h bloco</button>
      <button type="button" data-timer-min="0">Livre ↑</button>
    </div>
    <div class="linha" style="margin-top:.6rem">
      <button type="button" id="timer-iniciar" class="primario">▶ Iniciar</button>
      <button type="button" id="timer-zerar">Zerar</button>
    </div>
    <p class="muted pequeno" id="timer-hoje"></p>
    <p class="pequeno" id="timer-msg" role="status"></p></div>`;
}
function ligarTimer() {
  document.querySelectorAll("[data-timer-min]").forEach(b =>
    b.addEventListener("click", () => timerDefinir(Number(b.dataset.timerMin))));
  const ini = $("#timer-iniciar"); if (ini) ini.addEventListener("click", timerIniciarPausar);
  const zer = $("#timer-zerar"); if (zer) zer.addEventListener("click", timerZerar);
  if (estado.timer && estado.timer.fimEm && !timerIntervalo)
    timerIntervalo = setInterval(tickTimer, 500);
  atualizarTimerUI();
}

/* ---------- views ---------- */
function nomeDisc(id) { const d = DADOS.disciplinas.find(x => x.id === id); return d ? d.nome : id; }
function rotuloGrade(item) {
  if (ESPECIAIS[item]) return ESPECIAIS[item];
  if (item.startsWith("questoes:")) {
    const id = item.slice(9);
    return id === "legislacao-especial" ? "Questões da legislação do dia"
      : "Questões de " + nomeDisc(id).replace(/^Direito /, "");
  }
  return nomeDisc(item);
}
function viewHoje() {
  const hoje = new Date(), dia = DIAS[hoje.getDay()], grade = DADOS.grade_semanal[dia] || [];
  const tema = temaRodizio(hoje), hojeISO = dataISO(hoje);
  const check = estado.checklist[hojeISO] || {};
  const metodo = DADOS.metodo_bloco || { teoria_min: 40, questoes_min: 20 };
  let html = `<h2>${DIAS_NOME[dia]}, ${hoje.toLocaleDateString("pt-BR", { day: "numeric", month: "long" })}</h2>`;
  html += cardTimer();
  html += `<div class="card"><strong>Rodízio de Legislação Especial — semana ${tema ? tema.semana : "?"}</strong><br>` +
    (tema ? esc(tema.temas.join(" + ")) : "") +
    `<div class="linha" style="margin-top:.6rem"><label class="fixo" for="rodizio-inicio" style="margin:0">Ciclo começou em:</label>` +
    `<input type="date" id="rodizio-inicio" value="${esc(estado.rodizioInicio)}"></div>` +
    `<p class="muted pequeno">Escolha o dia em que a semana 1 (Desarmamento) começou; o tema troca sozinho a cada 7 dias.</p></div>`;
  grade.forEach((item, i) => {
    const bloco = (DADOS.blocos || [])[i] || { id: "ABC"[i], minutos: 60 };
    let extra = "", cursoUrl = "";
    if (!item.startsWith("questoes:") && !ESPECIAIS[item]) {
      const prox = proximaAula(item);
      if (prox) cursoUrl = prox.aula.curso_url;
      if (item === "legislacao-especial" && tema) extra += `<div>Tema da semana: <strong>${esc(tema.temas.join(" + "))}</strong></div>`;
      extra += prox
        ? `<div class="muted pequeno">Próxima aula: <a href="${esc(prox.aula.curso_url)}" target="_blank" rel="noopener">${esc(prox.aula.titulo)}</a> (${fmtMin(prox.aula.duracao_min)}) · ${esc(prox.mod.titulo)}</div>` +
          `<div style="margin-top:.5rem"><a class="btn primario" href="${esc(prox.aula.curso_url)}" target="_blank" rel="noopener">▶ Abrir na RB e estudar</a></div>`
        : `<div class="muted pequeno">Todas as aulas concluídas 🎉 — hora de questões.</div>`;
      if (bloco.minutos >= 60) extra += `<div class="chip">${metodo.teoria_min}min teoria + ${metodo.questoes_min}min questões</div>`;
    } else if (item.startsWith("questoes:")) {
      extra = `<div><button type="button" class="primario" data-ir-questoes="${esc(item.slice(9))}">Fazer questões agora</button></div>`;
    } else if (item === "simulado-curto") {
      extra = `<div><button type="button" class="primario" data-ir-questoes="">Montar sessão de questões</button></div>`;
    } else if (item === "correcao-erros" || item === "revisao-semana") {
      extra = `<div><button type="button" data-ir-aba="erros">Abrir caderno de erros</button></div>`;
    }
    html += `<div class="card bloco${cursoUrl ? " clicavel" : ""}"${cursoUrl ? ` data-curso="${esc(cursoUrl)}" title="Abrir na RB"` : ""}><div class="letra" aria-hidden="true">${esc(bloco.id)}</div><div class="corpo">` +
      `<h3>Bloco ${esc(bloco.id)} · ${fmtMin(bloco.minutos)} — ${esc(rotuloGrade(item))}</h3>${extra}` +
      `<label class="check"><input type="checkbox" data-check="${esc(bloco.id)}" ${check[bloco.id] ? "checked" : ""}> Feito</label>` +
      `</div></div>`;
  });
  html += `<h3>Grade da semana</h3><div class="grade-semana">` +
    DIAS.slice(1).concat("domingo").map(d =>
      `<div class="dia-grade ${d === dia ? "hoje" : ""}"><strong>${DIAS_NOME[d]}</strong><br>` +
      (DADOS.grade_semanal[d] || []).map(x => esc(rotuloGrade(x))).join("<br>") + `</div>`).join("") +
    `</div><p class="muted pequeno">Meta de ${fmtMin(DADOS.meta_minutos_dia || 150)}/dia — flexível, pode passar. Revisões em 1, 7 e 30 dias.</p>`;
  $("#view-hoje").innerHTML = html;
  $("#rodizio-inicio").addEventListener("change", e => {
    if (e.target.value) { estado.rodizioInicio = e.target.value; salvar(); renderTudo(); }
  });
  document.querySelectorAll("[data-check]").forEach(c => c.addEventListener("change", () => {
    estado.checklist[hojeISO] = estado.checklist[hojeISO] || {};
    estado.checklist[hojeISO][c.dataset.check] = c.checked; salvar();
  }));
  document.querySelectorAll("[data-curso]").forEach(card =>
    card.addEventListener("click", e => {
      if (e.target.closest("a,button,input,label")) return;
      window.open(card.dataset.curso, "_blank", "noopener");
    }));
  ligarAtalhos($("#view-hoje"));
  ligarTimer();
}
function ligarAtalhos(raiz) {
  raiz.querySelectorAll("[data-ir-aba]").forEach(b => b.addEventListener("click", () => mostrarAba(b.dataset.irAba)));
  raiz.querySelectorAll("[data-ir-questoes]").forEach(b => b.addEventListener("click", () => {
    mostrarAba("questoes");
    const sel = $("#q-disciplina"); if (sel && b.dataset.irQuestoes) { sel.value = b.dataset.irQuestoes; atualizarAssuntos(); }
  }));
}

function viewAulas() {
  const busca = (viewAulas._busca || "").toLowerCase();
  let html = `<h2>Disciplinas e aulas</h2>
    <label for="busca-aula">Buscar aula</label>
    <input id="busca-aula" type="search" placeholder="Ex.: crase, inquérito, art. 5º…" value="${esc(viewAulas._busca || "")}">`;
  for (const disc of DADOS.disciplinas) {
    const p = progressoDisc(disc), volta = estado.voltas[disc.id] || disc.volta_atual || 1;
    html += `<div class="card"><h3 style="margin-top:0">${ICONES[disc.id] || "📘"} ${esc(disc.nome)}</h3>
      <div class="barra" role="progressbar" aria-valuenow="${p.pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${p.pct}%"></i></div>
      <p class="muted pequeno">${p.feitas}/${p.total} aulas (${p.pct}%) · ${fmtMin(p.minFeitos)} de ${fmtMin(p.minTotal)} de vídeo</p>
      <div class="linha"><label class="fixo" for="volta-${esc(disc.id)}" style="margin:0">Volta atual:</label>
      <select id="volta-${esc(disc.id)}" data-volta="${esc(disc.id)}">` +
      Object.entries(VOLTAS).map(([v, nome]) =>
        `<option value="${v}" ${Number(v) === volta ? "selected" : ""}>${nome}</option>`).join("") +
      `</select></div>`;
    for (const mod of disc.modulos || []) {
      const aulas = (mod.aulas || []).filter(a => !busca ||
        (a.titulo + " " + mod.titulo).toLowerCase().includes(busca));
      if (busca && !aulas.length) continue;
      const feitasMod = (mod.aulas || []).filter(a => statusAula(a.id) === "concluida").length;
      html += `<details class="modulo" ${busca ? "open" : ""}><summary>${esc(mod.titulo)} ` +
        `<span class="muted pequeno">(${feitasMod}/${(mod.aulas || []).length})</span></summary>`;
      for (const a of aulas) {
        const st = statusAula(a.id);
        const rotulo = { pendente: "○ Pendente", estudando: "◐ Estudando", concluida: "● Concluída" }[st];
        html += `<div class="aula ${st}"><div class="info"><div class="titulo">${esc(a.titulo)}</div>
          <div class="muted pequeno">${fmtMin(a.duracao_min)} · ${esc(a.fonte || "")}` +
          (a.material_pdf ? ` · <span class="chip">PDF</span>` : "") +
          (a.mapa_mental ? `<span class="chip">Mapa mental</span>` : "") +
          (a.curso_url ? ` · <a href="${esc(a.curso_url)}" target="_blank" rel="noopener">Abrir na RB ↗</a>` : "") +
          `</div></div>
          <button type="button" class="status ${st}" data-status="${esc(a.id)}" aria-label="Alternar status de ${esc(a.titulo)}">${rotulo}</button></div>`;
      }
      html += `</details>`;
    }
    html += `</div>`;
  }
  if ((DADOS.lacunas_conhecidas || []).length)
    html += `<div class="card"><h3 style="margin-top:0">Lacunas conhecidas</h3><ul>` +
      DADOS.lacunas_conhecidas.map(l => `<li><strong>${esc(nomeDisc(l.disciplina))}:</strong> ${esc(l.topico)} — ${esc(l.observacao || "")}</li>`).join("") +
      `</ul><p class="muted pequeno">Cobrir por lei seca + questões quando chegar nelas.</p></div>`;
  $("#view-aulas").innerHTML = html;
  $("#busca-aula").addEventListener("input", e => { viewAulas._busca = e.target.value; viewAulas();
    const b = $("#busca-aula"); b.focus(); b.setSelectionRange(b.value.length, b.value.length); });
  document.querySelectorAll("[data-status]").forEach(b => b.addEventListener("click", () => {
    alternarStatus(b.dataset.status); renderTudo(false);
  }));
  document.querySelectorAll("[data-volta]").forEach(s => s.addEventListener("change", () => {
    estado.voltas[s.dataset.volta] = Number(s.value); salvar();
  }));
}

function viewRevisoes() {
  const lista = revisoesPendentes();
  let html = `<h2>Revisões (1 · 7 · 30 dias)</h2>`;
  if (!lista.length) html += `<div class="card">Nenhuma revisão vencendo. 🎉<br>
    <span class="muted">Ao concluir uma aula, as revisões de 1, 7 e 30 dias aparecem aqui automaticamente.</span></div>`;
  for (const r of lista) {
    html += `<div class="card"><strong>${esc(r.aula.titulo)}</strong>
      <div class="muted pequeno">${esc(r.disc.nome)} · ${esc(r.mod.titulo)} · revisão de ${r.dias} dia(s)</div>
      <div class="${r.atrasada ? "vencida" : "hoje-tag"}">${r.atrasada ? "Atrasada — venceu " : "Vence hoje — "}${fmtData(r.vence)}</div>
      <div class="linha" style="margin-top:.6rem">
        ${r.aula.curso_url ? `<a class="btn" href="${esc(r.aula.curso_url)}" target="_blank" rel="noopener">Abrir na RB ↗</a>` : ""}
        <button type="button" class="primario" data-revisado="${esc(r.aula.id)}:${r.dias}">Marcar como revisado</button>
      </div></div>`;
  }
  $("#view-revisoes").innerHTML = html;
  document.querySelectorAll("[data-revisado]").forEach(b => b.addEventListener("click", () => {
    const [id, dias] = b.dataset.revisado.split(":");
    const reg = estado.aulas[id]; if (!reg) return;
    reg.revisoesFeitas = reg.revisoesFeitas || [];
    if (!reg.revisoesFeitas.includes(Number(dias))) reg.revisoesFeitas.push(Number(dias));
    salvar(); renderTudo(false);
  }));
}

/* ---------- questões: UI ---------- */
function assuntosDe(discId) {
  const mapa = new Map();
  for (const q of QUESTOES) if (!discId || q.disciplina === discId) {
    if (!mapa.has(q.assunto)) mapa.set(q.assunto, []);
    mapa.get(q.assunto).push(q);
  }
  return [...mapa.entries()].sort((a, b) => a[0].localeCompare(b[0], "pt-BR"));
}
function atualizarAssuntos() {
  const disc = $("#q-disciplina").value, sel = $("#q-assunto");
  const atual = sel.value;
  sel.innerHTML = `<option value="">Todos os assuntos</option>` + assuntosDe(disc).map(([assunto, lista]) => {
    const pct = pctAcerto(lista);
    return `<option value="${esc(assunto)}">${esc(assunto)} (${lista.length}${pct === null ? "" : " · " + pct + "% acerto"})</option>`;
  }).join("");
  if ([...sel.options].some(o => o.value === atual)) sel.value = atual;
  atualizarContagem();
}
function questoesFiltradas() {
  const disc = $("#q-disciplina").value, assunto = $("#q-assunto").value,
        banca = $("#q-banca").value, origem = $("#q-origem").value;
  return QUESTOES.filter(q => (!disc || q.disciplina === disc) &&
    (!assunto || q.assunto === assunto) && (!banca || bancaDe(q) === banca) &&
    (!origem || q.origem === origem));
}
function atualizarContagem() {
  const n = questoesFiltradas().length, pct = pctAcerto(questoesFiltradas());
  $("#q-contagem").textContent = `${n} questão(ões) neste filtro` + (pct === null ? "" : ` · seu acerto: ${pct}%`);
  $("#q-iniciar").disabled = n === 0;
  const assunto = $("#q-assunto").value, link = $("#q-gran");
  if (link) { link.href = granUrl(assunto);
    link.textContent = assunto && GRAN_ATALHOS[assunto]
      ? "Mais questões de " + assunto + " no Gran ↗" : "Mais questões no Gran Questões ↗"; }
}
function viewQuestoes() {
  if (sessao) return viewSessao();
  const bancas = [...new Set(QUESTOES.map(bancaDe))].sort();
  $("#view-questoes").innerHTML = `<h2>Questões por assunto</h2>
    <p class="muted">Sessão rápida pro celular, fora do horário de estudo. Errou, vai pro caderno de erros.</p>
    <div class="card">
      <label for="q-disciplina">Disciplina</label>
      <select id="q-disciplina"><option value="">Todas</option>` +
      DADOS.disciplinas.map(d => `<option value="${esc(d.id)}">${ICONES[d.id] || "📘"} ${esc(d.nome)} (${QUESTOES.filter(q => q.disciplina === d.id).length})</option>`).join("") +
      `</select>
      <label for="q-assunto">Assunto</label><select id="q-assunto"></select>
      <div class="linha">
        <div><label for="q-banca">Banca</label><select id="q-banca"><option value="">Todas</option>` +
        bancas.map(b => `<option>${esc(b)}</option>`).join("") + `</select></div>
        <div><label for="q-origem">Origem</label><select id="q-origem">
          <option value="">Prova + inédita</option><option value="prova">Só prova</option>
          <option value="inedita">Só inédita</option></select></div>
        <div><label for="q-tamanho">Sessão</label><select id="q-tamanho">
          <option value="5">5 questões</option><option value="10" selected>10 questões</option>
          <option value="20">20 questões</option></select></div>
      </div>
      <p id="q-contagem" class="muted" aria-live="polite"></p>
      <button type="button" id="q-iniciar" class="primario" style="width:100%">Começar sessão</button>
      <p style="margin:.8rem 0 0"><a class="btn" id="q-gran" style="width:100%" href="${GRAN_URL}" target="_blank" rel="noopener">Mais questões no Gran Questões ↗</a></p>
      <p class="muted pequeno">Volume extra por assunto na sua conta gratuita do Gran.</p>
    </div>`;
  $("#q-disciplina").addEventListener("change", atualizarAssuntos);
  ["q-assunto", "q-banca", "q-origem"].forEach(id => $("#" + id).addEventListener("change", atualizarContagem));
  $("#q-iniciar").addEventListener("click", () => {
    const tamanho = Number($("#q-tamanho").value);
    iniciarSessao(questoesFiltradas(), tamanho, "normal");
  });
  atualizarAssuntos();
}
function iniciarSessao(pool, tamanho, modo) {
  // Prioriza não respondidas e erradas; evita repetir acertadas recentemente.
  const hoje = dataISO(new Date());
  const peso = q => { const s = statsQuestao(q.id);
    if (!s.tentativas) return 0;
    if (!s.ultimoAcerto) return 1;
    return (s.ultima && addDias(s.ultima, 7) > hoje) ? 3 : 2; };
  const ordenado = embaralhar(pool).sort((a, b) => peso(a) - peso(b));
  sessao = { lista: ordenado.slice(0, Math.min(tamanho, ordenado.length)), idx: 0,
             acertos: 0, respondida: false, modo };
  viewSessao();
}
function viewSessao() {
  const alvo = sessao.modo === "erros" ? $("#view-erros") : $("#view-questoes");
  if (sessao.idx >= sessao.lista.length) {
    const total = sessao.lista.length, pct = total ? Math.round(100 * sessao.acertos / total) : 0;
    alvo.innerHTML = `<div class="card" style="text-align:center">
      <h2>Sessão concluída ${pct >= 70 ? "🎉" : "💪"}</h2>
      <p style="font-size:1.4rem"><strong>${sessao.acertos}/${total}</strong> · ${pct}% de acerto</p>
      <p class="muted">${pct >= 70 ? "Assunto no caminho da consolidação (meta ~70%+)." :
        "Abaixo dos ~70%: os erros foram pro caderno — revise o motivo de cada um."}</p>
      <div class="linha"><button type="button" id="s-voltar" class="primario">Voltar</button>
      <button type="button" id="s-erros">Ver caderno de erros</button></div></div>`;
    $("#s-voltar").addEventListener("click", () => { sessao = null; renderTudo(false); });
    $("#s-erros").addEventListener("click", () => { sessao = null; mostrarAba("erros"); renderTudo(false); });
    atualizarBadges(); return;
  }
  const q = sessao.lista[sessao.idx], letras = "ABCDE";
  alvo.innerHTML = `<div class="card">
    <div class="linha"><span class="chip">${sessao.idx + 1}/${sessao.lista.length}</span>
      <span class="chip">${esc(nomeDisc(q.disciplina))}</span><span class="chip">${esc(q.assunto)}</span>
      <span class="chip">${esc(bancaDe(q))}</span></div>
    <p class="muted pequeno">${esc(q.fonte || "")}${q.dificuldade ? " · " + esc(q.dificuldade) : ""}</p>
    ${q.texto_apoio ? `<div class="texto-apoio">${esc(q.texto_apoio)}</div>` : ""}
    <p style="font-size:1.08rem">${esc(q.enunciado)}</p>
    <div id="s-alternativas">` +
    q.alternativas.map((alt, i) =>
      `<button type="button" class="alternativa" data-alt="${i}"><strong>${letras[i]})</strong>&nbsp;${esc(alt)}</button>`).join("") +
    `</div><div id="s-feedback" aria-live="polite"></div>
    <div class="linha" style="margin-top:.8rem">
      <button type="button" id="s-encerrar">Encerrar sessão</button>
      <button type="button" id="s-proxima" class="primario" disabled>${sessao.idx + 1 === sessao.lista.length ? "Ver resultado" : "Próxima"}</button>
    </div></div>`;
  alvo.querySelectorAll("[data-alt]").forEach(b => b.addEventListener("click", () => {
    if (sessao.respondida) return;
    sessao.respondida = true;
    const escolha = Number(b.dataset.alt), acertou = escolha === q.gabarito;
    if (acertou) sessao.acertos++;
    registrarResposta(q, acertou);
    if (sessao.modo === "erros" && acertou && estado.erros[q.id]) {
      estado.erros[q.id].dominado = true; salvar();
    }
    alvo.querySelectorAll("[data-alt]").forEach((x, i) => {
      x.disabled = true;
      if (i === q.gabarito) x.classList.add("certa");
      else if (i === escolha) x.classList.add("errada");
    });
    $("#s-feedback").innerHTML = `<div class="comentario"><strong>${acertou ? "✅ Acertou!" : "❌ Errou — foi pro caderno de erros."}</strong><br>${esc(q.comentario || "")}</div>`;
    $("#s-proxima").disabled = false; $("#s-proxima").focus();
    atualizarBadges();
  }));
  $("#s-proxima").addEventListener("click", () => { sessao.idx++; sessao.respondida = false; viewSessao(); });
  $("#s-encerrar").addEventListener("click", () => { sessao = null; renderTudo(false); });
}

function viewErros() {
  if (sessao && sessao.modo === "erros") return viewSessao();
  const ids = Object.keys(estado.erros).filter(id => !estado.erros[id].dominado);
  let html = `<h2>Caderno de erros (${ids.length})</h2>`;
  if (!ids.length) html += `<div class="card">Nenhum erro pendente. 🎉<br>
    <span class="muted">Questões erradas nas sessões caem aqui automaticamente, com espaço pro motivo.</span></div>`;
  else html += `<button type="button" id="e-refazer" class="primario" style="width:100%;margin-bottom:.8rem">Refazer só os erros (${Math.min(ids.length, 10)} por vez)</button>`;
  for (const id of ids) {
    const q = QUESTOES.find(x => x.id === id); if (!q) continue;
    const e = estado.erros[id];
    html += `<div class="card"><span class="chip">${esc(nomeDisc(q.disciplina))}</span>
      <span class="chip">${esc(q.assunto)}</span><span class="chip">${esc(bancaDe(q))}</span>
      <p>${esc(q.enunciado)}</p>
      <p class="pequeno"><strong>Gabarito:</strong> ${esc(q.alternativas[q.gabarito])}</p>
      <div class="comentario">${esc(q.comentario || "")}</div>
      <label for="motivo-${esc(id)}">Por que errei?</label>
      <textarea id="motivo-${esc(id)}" rows="2" placeholder="Ex.: confundi posse com porte; não li o 'exceto'…" data-motivo="${esc(id)}">${esc(e.motivo || "")}</textarea>
      <div class="linha" style="margin-top:.6rem">
        <button type="button" data-dominado="${esc(id)}">Já dominei ✓</button>
        <button type="button" data-remover-erro="${esc(id)}">Remover</button>
      </div></div>`;
  }
  const dominados = Object.keys(estado.erros).filter(id => estado.erros[id].dominado).length;
  if (dominados) html += `<p class="muted pequeno">${dominados} erro(s) já dominado(s) — fora da lista.</p>`;
  $("#view-erros").innerHTML = html;
  const btn = $("#e-refazer");
  if (btn) btn.addEventListener("click", () => {
    iniciarSessao(ids.map(id => QUESTOES.find(q => q.id === id)).filter(Boolean), 10, "erros");
  });
  document.querySelectorAll("[data-motivo]").forEach(t => t.addEventListener("change", () => {
    if (estado.erros[t.dataset.motivo]) { estado.erros[t.dataset.motivo].motivo = t.value; salvar(); }
  }));
  document.querySelectorAll("[data-dominado]").forEach(b => b.addEventListener("click", () => {
    estado.erros[b.dataset.dominado].dominado = true; salvar(); renderTudo(false);
  }));
  document.querySelectorAll("[data-remover-erro]").forEach(b => b.addEventListener("click", () => {
    delete estado.erros[b.dataset.removerErro]; salvar(); renderTudo(false);
  }));
}

function viewProgresso() {
  const aulas = todasAulas();
  const feitas = aulas.filter(({ aula }) => statusAula(aula.id) === "concluida");
  const minFeitos = feitas.reduce((s, { aula }) => s + (aula.duracao_min || 0), 0);
  const minTotal = aulas.reduce((s, { aula }) => s + (aula.duracao_min || 0), 0);
  let tent = 0, ac = 0;
  for (const s of Object.values(estado.respostas)) { tent += s.tentativas; ac += s.acertos; }
  let html = `<h2>Progresso</h2><div class="card">
    <p><strong>Aulas:</strong> ${feitas.length}/${aulas.length} (${aulas.length ? Math.round(100 * feitas.length / aulas.length) : 0}%)
       · <strong>Vídeo:</strong> ${fmtMin(minFeitos)} de ${fmtMin(minTotal)}</p>
    <p><strong>Questões respondidas:</strong> ${tent}${tent ? ` · <strong>Acerto:</strong> ${Math.round(100 * ac / tent)}%` : ""}</p>
    <p><strong>Erros pendentes:</strong> ${Object.values(estado.erros).filter(e => !e.dominado).length}
       · <strong>Revisões vencendo:</strong> ${revisoesPendentes().length}</p></div>`;
  html += `<h3>Por disciplina</h3><div class="card"><table><thead><tr>
    <th>Disciplina</th><th>Aulas</th><th>Volta</th><th>Questões</th><th>Acerto</th></tr></thead><tbody>` +
    DADOS.disciplinas.map(d => {
      const p = progressoDisc(d), qs = QUESTOES.filter(q => q.disciplina === d.id);
      const pct = pctAcerto(qs), volta = estado.voltas[d.id] || d.volta_atual || 1;
      return `<tr><td>${ICONES[d.id] || "📘"} ${esc(d.nome)}</td><td>${p.feitas}/${p.total} (${p.pct}%)</td>
        <td>${esc(VOLTAS[volta] || volta)}</td><td>${qs.length}</td><td>${pct === null ? "—" : pct + "%"}</td></tr>`;
    }).join("") + `</tbody></table></div>`;
  const assuntos = assuntosDe("").map(([assunto, lista]) => ({ assunto, lista, pct: pctAcerto(lista) }))
    .filter(x => x.pct !== null).sort((a, b) => a.pct - b.pct);
  if (assuntos.length) html += `<h3>Acerto por assunto (piores primeiro)</h3><div class="card"><table>
    <thead><tr><th>Assunto</th><th>Acerto</th></tr></thead><tbody>` +
    assuntos.map(x => `<tr><td>${esc(x.assunto)}</td><td>${x.pct}%</td></tr>`).join("") +
    `</tbody></table><p class="muted pequeno">Referência: ~70%+ para considerar o assunto consolidado.</p></div>`;
  html += `<h3>Seus dados</h3><div class="card">
    <p class="muted pequeno">O progresso fica só neste aparelho. Exporte para trocar de celular/computador ou fazer backup.</p>
    <div class="linha">
      <button type="button" id="p-exportar" class="primario">Exportar progresso (JSON)</button>
      <label class="btn" for="p-importar" style="margin:0">Importar progresso</label>
      <input type="file" id="p-importar" accept="application/json,.json" hidden>
    </div>
    <p id="p-msg" aria-live="polite"></p>
    <button type="button" id="p-zerar" class="perigo" style="width:100%">Zerar todo o progresso</button></div>`;
  $("#view-progresso").innerHTML = html;
  $("#p-exportar").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(estado, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `progresso-concursos-${dataISO(new Date())}.json`;
    a.click(); URL.revokeObjectURL(a.href);
  });
  $("#p-importar").addEventListener("change", e => {
    const arq = e.target.files[0]; if (!arq) return;
    arq.text().then(txt => {
      try {
        const novo = JSON.parse(txt);
        if (!novo || typeof novo !== "object" || !("aulas" in novo)) throw new Error("formato");
        if (!confirm("Importar substitui o progresso atual deste aparelho. Continuar?")) return;
        estado = Object.assign(estadoPadrao(), novo); salvar(); renderTudo(false);
        $("#p-msg").textContent = "Progresso importado ✓";
      } catch (_) { $("#p-msg").textContent = "Arquivo inválido — nada foi alterado."; }
    });
  });
  $("#p-zerar").addEventListener("click", () => {
    if (!confirm("Zerar aulas, questões, erros e revisões deste aparelho? Não dá para desfazer.")) return;
    estado = estadoPadrao(); salvar(); renderTudo(false);
  });
}

/* ---------- navegação / boot ---------- */
function atualizarBadges() {
  const r = revisoesPendentes().length, e = Object.values(estado.erros).filter(x => !x.dominado).length;
  const br = $("#badge-revisoes"), be = $("#badge-erros");
  br.hidden = !r; br.textContent = r; be.hidden = !e; be.textContent = e;
  const aulas = todasAulas(), feitas = aulas.filter(({ aula }) => statusAula(aula.id) === "concluida").length;
  $("#resumo-topo").textContent = `${feitas}/${aulas.length} aulas`;
}
function mostrarAba(nome) {
  document.querySelectorAll(".aba").forEach(b => b.classList.toggle("ativa", b.dataset.aba === nome));
  for (const v of ["hoje", "aulas", "revisoes", "questoes", "erros", "progresso"])
    $("#view-" + v).hidden = v !== nome;
  window.scrollTo({ top: 0 });
}
function renderTudo() {
  viewHoje(); viewAulas(); viewRevisoes();
  if (!sessao) { viewQuestoes(); viewErros(); } else if (sessao.modo === "erros") viewQuestoes();
  viewProgresso(); atualizarBadges();
}
document.querySelectorAll(".aba").forEach(b => b.addEventListener("click", () => mostrarAba(b.dataset.aba)));

Promise.all([
  fetch("dados.json").then(r => { if (!r.ok) throw new Error("dados.json " + r.status); return r.json(); }),
  fetch("questoes.json").then(r => { if (!r.ok) throw new Error("questoes.json " + r.status); return r.json(); })
]).then(([dados, questoes]) => {
  DADOS = dados;
  QUESTOES = Array.isArray(questoes) ? questoes : (questoes.questoes || []);
  $("#carregando").remove();
  renderTudo();
}).catch(err => {
  $("#carregando").textContent = "Não consegui carregar dados.json/questoes.json (" + err.message +
    "). Se abriu o arquivo direto do disco, sirva a pasta (ex.: python3 -m http.server) ou publique no GitHub Pages.";
});
