// Controle de usuários do ERP entre sessões/tarefas (o sistema aceita 1 login por usuário: dois usos ao mesmo tempo derrubam um ao outro).
//  - Cada DEMANDA reserva 2 usuários de uma vez: "principal" (validação normal) e "secundario" (permissões/comparação).
//  - A reserva fica em ~/.claude/filt-qa/usuarios-em-uso.json, lida/gravada por todas as sessões (com trava de arquivo).
//  - O conjunto de usuários vem de config.json → erp.usuarios (todos, exceto os marcados com "pool": false, ex.: o do Codex).
//  - Reserva sem sinal há EXPIRA_MIN minutos é considerada abandonada e some sozinha. Todo comando da skill renova o sinal.
//  - Não depende de nenhum pacote; usado pelo motor, pelas ferramentas, pelo app (adb) e pelo CLI ferramentas/usuarios.js.
const fs = require('fs');
const path = require('path');
const os = require('os');

const HOME = process.env.FILT_QA_HOME || path.join(os.homedir(), '.claude', 'filt-qa');
const CFG_FILE = path.join(HOME, 'config.json');
const REG = path.join(HOME, 'usuarios-em-uso.json');
const LOCK = REG + '.lock';
const EXPIRA_MIN = Number(process.env.FILT_QA_USUARIO_EXPIRA_MIN || 120);
const PAPEIS = ['principal', 'secundario'];

const dorme = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const lerCfg = () => JSON.parse(fs.readFileSync(CFG_FILE, 'utf8'));
const chave = (t) => String(t || 'PADRAO').toUpperCase();

function pool(cfg = lerCfg()) {
  const u = (cfg.erp && cfg.erp.usuarios) || {};
  return Object.keys(u).filter((n) => u[n] && u[n].cpf && u[n].senha && u[n].pool !== false);
}

function comTrava(fn) {
  const ini = Date.now();
  for (;;) {
    try { fs.mkdirSync(LOCK); break; } catch (e) {
      if (e.code !== 'EEXIST') throw e;
      try { if (Date.now() - fs.statSync(LOCK).mtimeMs > 30000) { fs.rmdirSync(LOCK); continue; } } catch (_) { /* outra sessão liberou */ }
      if (Date.now() - ini > 15000) throw new Error('não consegui a trava do registro de usuários (usuarios-em-uso.json.lock) em 15 s');
      dorme(100);
    }
  }
  try { return fn(); } finally { try { fs.rmdirSync(LOCK); } catch (_) { /* já liberada */ } }
}

function lerReg() {
  let r = {};
  try { r = JSON.parse(fs.readFileSync(REG, 'utf8')); } catch (_) { /* primeiro uso */ }
  if (!r.tarefas) r.tarefas = {};
  const agora = Date.now();
  for (const t of Object.keys(r.tarefas)) {
    if (agora - new Date(r.tarefas[t].ultimoSinal).getTime() > EXPIRA_MIN * 60000) delete r.tarefas[t]; // abandonada
  }
  return r;
}
const gravarReg = (r) => fs.writeFileSync(REG, JSON.stringify(r, null, 2));
const minutos = (iso) => Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));

function emUso(r) {
  const m = {};
  for (const [t, e] of Object.entries(r.tarefas)) for (const p of PAPEIS) if (e[p]) m[e[p]] = { tarefa: t, papel: p, desdeMin: minutos(e.desde), sinalMin: minutos(e.ultimoSinal) };
  return m;
}

function resumo(r, cfg) {
  const todos = pool(cfg); const uso = emUso(r);
  const livres = todos.filter((n) => !uso[n]);
  const ocupados = todos.filter((n) => uso[n]).map((n) => `${n} (${uso[n].tarefa}, ${uso[n].papel}, sem sinal há ${uso[n].sinalMin} min)`);
  return { todos, livres, ocupados };
}

// Reserva os 2 usuários da demanda (idempotente: se já tem reserva, só renova o sinal). Lança erro se faltar usuário livre.
function reservar(tarefa) {
  const t = chave(tarefa);
  return comTrava(() => {
    const cfg = lerCfg(); const r = lerReg();
    if (r.tarefas[t]) { r.tarefas[t].ultimoSinal = new Date().toISOString(); gravarReg(r); return { ...r.tarefas[t], jaTinha: true }; }
    const s = resumo(r, cfg);
    if (s.livres.length < PAPEIS.length) {
      const e = new Error(`SEM USUÁRIOS DISPONÍVEIS para ${t}: cada demanda precisa de ${PAPEIS.length} (principal + secundário) e só há ${s.livres.length} livre(s) de ${s.todos.length}. ` +
        `Em uso: ${s.ocupados.join('; ') || 'nenhum'}. Aguardar uma demanda terminar (node ferramentas/usuarios.js liberar <NMTZ>) ou cadastrar mais usuários em ~/.claude/filt-qa/config.json (erp.usuarios).`);
      e.semUsuario = true; throw e;
    }
    const agora = new Date().toISOString();
    const e = { principal: s.livres[0], secundario: s.livres[1], desde: agora, ultimoSinal: agora };
    r.tarefas[t] = e; gravarReg(r);
    return { ...e, jaTinha: false };
  });
}

function liberar(tarefa) {
  return comTrava(() => {
    const r = lerReg();
    if (tarefa === '--todos') { const n = Object.keys(r.tarefas).length; r.tarefas = {}; gravarReg(r); return n; }
    const t = chave(tarefa); const tinha = !!r.tarefas[t];
    delete r.tarefas[t]; gravarReg(r); return tinha ? 1 : 0;
  });
}

// Renova o sinal de vida (sem erro se não houver reserva). Chamado a cada comando da skill.
function sinal(tarefa) {
  try {
    comTrava(() => {
      const r = lerReg(); const t = chave(tarefa);
      if (r.tarefas[t]) { r.tarefas[t].ultimoSinal = new Date().toISOString(); gravarReg(r); }
    });
  } catch (_) { /* nunca derruba o comando por causa do sinal */ }
}

// Devolve { nome, cpf, senha, ... } do usuário a usar. "principal"/"secundario" = papéis da demanda (reserva sozinho se ainda não houver);
// qualquer outro nome do config.json (ex.: "paralelo") é usado como está.
function credencial(tarefa, quem = 'principal') {
  const cfg = lerCfg(); const mapa = cfg.erp.usuarios;
  if (!PAPEIS.includes(quem)) {
    if (!mapa[quem]) throw new Error(`usuário "${quem}" não existe no config.json`);
    return { nome: quem, ...mapa[quem] };
  }
  const e = reservar(tarefa);
  const nome = e[quem];
  if (!mapa[nome]) throw new Error(`usuário reservado "${nome}" não existe mais no config.json — rodar: node ferramentas/usuarios.js liberar ${chave(tarefa)}`);
  return { nome, ...mapa[nome] };
}

function status() {
  const cfg = lerCfg(); const r = lerReg(); const s = resumo(r, cfg);
  return { expiraMin: EXPIRA_MIN, usuarios: s.todos.length, livres: s.livres, tarefas: r.tarefas, ocupados: s.ocupados };
}

// Troca quem é o "principal" (ou "secundario") da demanda por outro usuário do pool. Só aceita usuário livre ou o outro papel da própria demanda (troca os dois).
function definirPapel(tarefa, papel, nome) {
  if (!PAPEIS.includes(papel)) throw new Error('papel inválido: ' + papel);
  return comTrava(() => {
    const cfg = lerCfg(); const r = lerReg(); const t = chave(tarefa);
    if (!pool(cfg).includes(nome)) throw new Error(`usuário "${nome}" não faz parte do conjunto de validação`);
    const e = r.tarefas[t]; if (!e) throw new Error(`a demanda ${t} ainda não tem usuários reservados`);
    const uso = emUso(r); const outro = PAPEIS.find((x) => x !== papel);
    if (e[papel] === nome) return e;
    if (uso[nome] && uso[nome].tarefa !== t) throw new Error(`o usuário ${nome} está em uso pela demanda ${uso[nome].tarefa}`);
    if (e[outro] === nome) e[outro] = e[papel];
    e[papel] = nome; e.ultimoSinal = new Date().toISOString(); gravarReg(r); return e;
  });
}
// Visão para o painel: nome, rótulo e quem está usando (nunca devolve CPF nem senha).
function listarParaPainel(extras = []) {
  const cfg = lerCfg(); const r = lerReg(); const uso = emUso(r); const mapa = cfg.erp.usuarios || {};
  const lista = pool(cfg).map((n) => ({ nome: n, uso: (mapa[n] || {}).uso || '', emUso: uso[n] || null }));
  for (const n of extras) if (mapa[n] && mapa[n].cpf && mapa[n].senha && !lista.some((x) => x.nome === n)) lista.push({ nome: n, uso: mapa[n].uso || '', emUso: null, pessoal: true }); // conta fora do pool (ex.: a da própria pessoa)
  return lista;
}

module.exports = { reservar, liberar, sinal, credencial, status, pool, PAPEIS, definirPapel, listarParaPainel };
