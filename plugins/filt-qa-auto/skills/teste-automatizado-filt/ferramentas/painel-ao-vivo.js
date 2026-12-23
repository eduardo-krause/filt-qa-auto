// Painel de controle das rodadas: node painel-ao-vivo.js [porta] [suite.js inicial]   →  http://localhost:<porta>
// Escolhe a tarefa (qualquer uma com automacao/suite.js), mostra os casos de teste do Jira e controla o motor ao vivo.
// Só escuta em 127.0.0.1.
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { spawn, execFileSync } = require('child_process');
const av = require('../motor/lib/aovivo');
const porta = Number(process.argv[2] || 8791);
const HIST = path.join(os.homedir(), '.claude', 'historico-validacoes');
const executar = path.join(__dirname, '..', 'motor', 'executar.js'), usuariosJs = path.join(__dirname, 'usuarios.js'), jiraPy = path.join(__dirname, 'jira.py');
fs.mkdirSync(av.dir, { recursive: true });
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const lerJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return {}; } };

// ---- última seleção (restaurada ao abrir): tarefa atual + dados de cada tarefa ----
const arqEstado = path.join(av.dir, 'painel-estado.json');
const lerEstado = () => { const e = lerJson(arqEstado); if (!e.tarefas) e.tarefas = {}; return e; };
const gravarEstado = (e) => { try { fs.writeFileSync(arqEstado, JSON.stringify(e)); } catch (x) {} };
const lembrarUltima = () => { if (!cur) return; const e = lerEstado(); e.ultima = cur.pasta; gravarEstado(e); };

// ---- tarefas com suíte ----
function listarTarefas() {
  const out = [];
  for (const d of fs.existsSync(HIST) ? fs.readdirSync(HIST) : []) {
    const f = path.join(HIST, d, 'automacao', 'suite.js'); if (!fs.existsSync(f)) continue;
    let titulo = ''; try { const m = fs.readFileSync(f, 'utf8').match(/module\.exports\s*=\s*\{[\s\S]*?titulo:\s*(['"`])(.*?)\1/); if (m) titulo = m[2]; } catch (e) {}
    let at = null; try { const m = fs.readFileSync(f, 'utf8').match(/at:\s*\{\s*url:\s*(['"])(.*?)\1\s*,\s*base:\s*(['"])(.*?)\3/); if (m) at = { url: m[2], base: m[4] }; } catch (e) {}
    out.push({ pasta: d, titulo, at, mtime: fs.statSync(f).mtimeMs, suite: f });
  }
  return out.sort((a, b) => b.mtime - a.mtime);
}
const infoCache = {};
function carregarInfo(suite) {
  const m = fs.statSync(suite).mtimeMs; if (infoCache[suite] && infoCache[suite].m === m) return infoCache[suite].v;
  const cod = "const s=require(process.argv[1]);console.log('@@'+JSON.stringify({tarefa:s.tarefa,titulo:s.titulo,at:s.at,parametros:s.parametros||[],temRoteiro:typeof s.roteiro==='function',casos:s.casos.map(c=>({id:String(c.id),nome:c.nome||'',titulo:c.titulo,origem:c.origem||'',esperado:c.esperado||'',manual:!!c.manual||typeof c.executar!=='function'}))}))";
  const txt = execFileSync(process.execPath, ['-e', cod, suite], { encoding: 'utf8', cwd: path.dirname(suite), maxBuffer: 1 << 24 });
  const v = JSON.parse(txt.split('\n').filter((l) => l.startsWith('@@')).pop().slice(2));
  for (const c of v.casos) c.jira = numerosJira(c.titulo, c.origem);
  infoCache[suite] = { m, v }; return v;
}
function roteiro(suite, params) {
  try {
    const cod = "const s=require(process.argv[1]);const r=typeof s.roteiro==='function'?s.roteiro(JSON.parse(process.argv[2])):[];console.log('@@'+JSON.stringify(r))";
    const txt = execFileSync(process.execPath, ['-e', cod, suite, JSON.stringify(params || {})], { encoding: 'utf8', cwd: path.dirname(suite), maxBuffer: 1 << 24, timeout: 15000 });
    return JSON.parse(txt.split('\n').filter((l) => l.startsWith('@@')).pop().slice(2));
  } catch (e) { return []; }
}
// "Jira 01,02,05-07: título" → [1,2,5,6,7]
function numerosJira(titulo, origem) {
  const ach = new Set(); for (const fonte of [String(titulo || '').split(':')[0], String(origem || '')]) {
    const m = fonte.match(/Jira\s+([\d,\s\-e]+)/i) || (/Jira/i.test(fonte) ? fonte.match(/(\d[\d,\s\-e]*)/) : null);
    if (!m) continue; for (const parte of m[1].split(/[,e]/)) { const r = parte.trim().match(/^(\d+)\s*-\s*(\d+)$/); if (r) for (let i = +r[1]; i <= +r[2]; i++) ach.add(i); else if (/^\d+$/.test(parte.trim())) ach.add(+parte.trim()); }
    if (ach.size) break;
  }
  return [...ach];
}
// ---- casos de teste do Jira (BDD) ----
function casosJira(pasta) {
  const dir = path.join(HIST, pasta); const arq = path.join(dir, 'jira.txt'); let txt = '';
  try { txt = fs.readFileSync(arq, 'utf8'); } catch (e) {}
  if (!/CASOS DE TESTES/.test(txt) && /^NMTZ-\d+$/.test(pasta)) {
    try { txt = execFileSync('python', [jiraPy, pasta], { encoding: 'utf8', maxBuffer: 1 << 25, timeout: 60000 }); fs.writeFileSync(arq, txt); } catch (e) {}
  }
  const ini = txt.indexOf('===== CASOS DE TESTES ====='); if (ini < 0) return [];
  let bloco = txt.slice(ini + 27); const fim = bloco.search(/\n=====/); if (fim >= 0) bloco = bloco.slice(0, fim);
  const casos = []; let risco = false, cur = null;
  for (const l of bloco.split('\n').map((x) => x.trim())) {
    if (/^\*\*Casos? de risco/i.test(l)) { risco = true; continue; }
    const h = l.match(/^\*\*Caso de Teste\s+(\d+)\s*-\s*(.*?)\*\*$/i); if (h) { cur = { n: +h[1], titulo: h[2], risco, passos: [] }; casos.push(cur); continue; }
    const p = l.match(/^-\s*\*\*(Dado|Quando|Então|E|Mas)\*\*\s*(.*)$/); if (p && cur) cur.passos.push({ kw: p[1], texto: p[2] });
  }
  return casos;
}

// ---- banco da base escolhida (CLIENTE_x): aprendido nas sessões de login já feitas (cada tarefa grava a sua) ----
const SESS = path.join(os.homedir(), '.claude', 'filt-qa', 'sessoes');
const chaveAt = (url, base) => String(url || '').trim().replace(/\/+$/, '').toLowerCase() + '|' + String(base || '').trim().toLowerCase();
function bancosConhecidos() {
  const m = {}; let arqs = []; try { arqs = fs.readdirSync(SESS).filter((f) => /^NMTZ-\d+\.json$/.test(f)); } catch (e) {}
  for (const f of arqs.map((n) => ({ n, t: fs.statSync(path.join(SESS, n)).mtimeMs })).sort((a, b) => a.t - b.t)) {
    const j = lerJson(path.join(SESS, f.n)); const url = j.base && /^http/.test(j.base) ? j.base : (j.at && j.at.base), emp = j.empresa || (j.at && j.at.empresa), banco = j.banco || (j.at && j.at.banco);
    if (url && emp && banco) m[chaveAt(url, emp)] = banco;
  }
  return { ...m, ...lerJson(path.join(av.dir, 'bancos-descobertos.json')) };
}
const verCache = {};
function verificar(url, base, params) {
  const banco = bancosConhecidos()[chaveAt(url, base)];
  if (!banco) return { banco: null, msg: 'Ainda não conheço o banco desta base. Clique em "Buscar dados desta base" para carregar os itens e as verificações.' };
  if (!cur || !cur.suite) return { banco, msg: 'Tarefa sem suíte.' };
  const k = banco + '|' + JSON.stringify(params || {}); if (verCache[k] && Date.now() - verCache[k].t < 15000) return verCache[k].v;
  let v; try {
    const txt = execFileSync(process.execPath, [path.join(__dirname, '..', 'motor', 'verificar.js'), cur.suite, JSON.stringify(params || {})], { encoding: 'utf8', env: { ...process.env, FILT_QA_BANCO: banco }, timeout: 40000, maxBuffer: 1 << 24 });
    v = { banco, ...JSON.parse(txt.split('\n').filter((l) => l.startsWith('@@')).pop().slice(2)) };
  } catch (e) { v = { banco, erro: 'não consegui consultar o banco: ' + String(e.message).split('\n')[0] }; }
  verCache[k] = { t: Date.now(), v }; return v;
}

// ---- usuários e bases ----
const usuariosLib = require('../motor/lib/usuarios');
function usuariosDoPainel(banco) {
  const reg = (() => { try { return usuariosLib.status().tarefas; } catch (e) { return {}; } })(); const minha = cur && reg[cur.tarefa];
  const nomes = nomesUsuarios(banco);
  return usuariosLib.listarParaPainel(['dono']).map((u) => {
    const papel = minha ? (minha.principal === u.nome ? 'principal' : (minha.secundario === u.nome ? 'secundario' : null)) : null;
    const outra = u.emUso && (!cur || u.emUso.tarefa !== cur.tarefa) ? u.emUso.tarefa : null;
    return { nome: u.nome, nomeReal: nomes[u.nome] || null, semCadastro: !!banco && nomes[u.nome] === null, descricao: u.uso, papel, emUsoPor: outra, livre: !u.emUso, pessoal: !!u.pessoal };
  });
}
// nome real de cada usuário NA BASE escolhida (tabela USUARIO do banco, achado pelo CPF; muda de base para base). Guardado em disco por banco.
const arqNomes = path.join(av.dir, 'nomes-usuarios.json');
function nomesUsuarios(banco) {
  if (!banco) return {};
  const todos = lerJson(arqNomes); const falta = usuariosLib.listarParaPainel().some((u) => todos[banco] && todos[banco][u.nome] === undefined);
  if (todos[banco] && !falta) return todos[banco];
  try {
    const txt = execFileSync(process.execPath, [path.join(__dirname, 'nomes-usuarios.js')], { encoding: 'utf8', timeout: 25000, env: { ...process.env, FILT_QA_BANCO: banco } });
    const n = JSON.parse(txt.split('\n').filter((l) => l.startsWith('@@')).pop().slice(2));
    for (const u of usuariosLib.listarParaPainel()) if (n[u.nome] === undefined) n[u.nome] = null; // sem cadastro nesta base
    todos[banco] = n; fs.writeFileSync(arqNomes, JSON.stringify(todos)); return n;
  } catch (e) { return todos[banco] || {}; }
}
// banco da URL/base informadas; sem isso, o da sessão da tarefa atual
function bancoDe(url, base) {
  const m = bancosConhecidos(); if (url && base && m[chaveAt(url, base)]) return m[chaveAt(url, base)];
  const sess = cur ? lerJson(path.join(SESS, cur.tarefa + '.json')) : {}; return sess.banco || (sess.at && sess.at.banco) || null;
}
const basesCache = {};
function guardaUsuario(nome, url, base) {
  const us = usuariosDoPainel(bancoDe(url, base)).find((x) => x.nome === nome);
  if (!us) return 'usuário desconhecido';
  if (us.emUsoPor) return 'o usuário ' + (us.nomeReal || nome) + ' está em uso pela demanda ' + us.emUsoPor + ' — escolha outro ou espere ela terminar.';
  if (us.papel && (filho || outrosMotores().length)) return 'o usuário ' + (us.nomeReal || nome) + ' está logado em um teste desta tarefa agora; entrar com ele de novo derrubaria a sessão. Espere o teste terminar ou escolha outro usuário.';
  return null;
}
// Descobre (e guarda) o banco da base escolhida. Entra uma vez na base com o usuário escolhido.
function descobrirBanco(url, base, nome, outroAt) {
  if (!cur) return { erro: 'nenhuma tarefa aberta' };
  const amb = ambiente({ url, base }, outroAt); if (amb.erro) return { erro: amb.erro };
  const conhecido = bancosConhecidos()[chaveAt(amb.url, amb.base)]; if (conhecido) return { banco: conhecido, cache: true };
  const g = guardaUsuario(nome, amb.url, amb.base); if (g) return { erro: g };
  let v; try {
    const txt = execFileSync(process.execPath, [path.join(__dirname, 'descobrir-banco.js'), amb.url, nome, amb.base], { encoding: 'utf8', timeout: 90000, env: { ...process.env, FILT_QA_TAREFA: 'NMTZ-0' } });
    v = JSON.parse(txt.split('\n').filter((l) => l.startsWith('@@')).pop().slice(2));
  } catch (e) { v = { erro: 'não consegui entrar na base: ' + String(e.message).split('\n')[0] }; }
  if (v.banco) { const f = path.join(av.dir, 'bancos-descobertos.json'); fs.writeFileSync(f, JSON.stringify({ ...lerJson(f), [chaveAt(amb.url, amb.base)]: v.banco })); }
  return v;
}
function listarBases(url, nome, base) {
  const g = guardaUsuario(nome, url, base); if (g) return { erro: g };
  const k = String(url).toLowerCase().replace(/\/+$/, '') + '|' + nome; if (basesCache[k] && Date.now() - basesCache[k].t < 10 * 60000) return { ...basesCache[k].v, cache: true };
  let v; try {
    const txt = execFileSync(process.execPath, [path.join(__dirname, 'listar-bases.js'), url, nome], { encoding: 'utf8', timeout: 70000, env: { ...process.env, FILT_QA_TAREFA: 'NMTZ-0' } });
    v = JSON.parse(txt.split('\n').filter((l) => l.startsWith('@@')).pop().slice(2));
  } catch (e) { v = { erro: 'não consegui listar as bases: ' + String(e.message).split('\n')[0] }; }
  if (v.bases) basesCache[k] = { t: Date.now(), v }; return v;
}

// ---- tarefa atual e motor ----
// Google Chrome instalado (se existir); senão o motor usa o Chromium do Playwright
const CHROME_INSTALADO = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', (process.env.LOCALAPPDATA || '') + '/Google/Chrome/Application/chrome.exe'].find((f) => { try { return fs.existsSync(f); } catch (e) { return false; } });
const arqPid = (t) => path.join(av.dir, t + '.painel.pid.json');
const gravarPid = (t, pid, f) => { try { fs.writeFileSync(arqPid(t), JSON.stringify({ pid, fase: f, t: Date.now() })); } catch (e) {} };
const limparPid = (t) => { try { fs.unlinkSync(arqPid(t)); } catch (e) {} };
const vivo = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
// Depois de reiniciar o painel: reassume o teste que ele mesmo tinha lançado (senão Parar/Pausar ficam desativados com o teste ainda rodando)
function adotar() {
  if (!cur || filho) return;
  const r = lerJson(arqPid(cur.tarefa)); if (!r.pid) return;
  let ok = false; try {
    const txt = execFileSync('powershell', ['-NoProfile', '-Command', "(Get-CimInstance Win32_Process -Filter \"ProcessId=" + Number(r.pid) + "\").CommandLine"], { encoding: 'utf8', timeout: 8000 });
    ok = /executar\.js|usuarios\.js/.test(txt);
  } catch (e) {}
  if (!ok || !vivo(r.pid)) return limparPid(cur.tarefa);
  filho = { pid: r.pid, adotado: true }; fase = r.fase || 'rodando';
}
setInterval(() => { // processo adotado: acompanha até sumir
  if (filho && filho.adotado && !vivo(filho.pid)) {
    const t = cur && cur.tarefa; filho = null; fase = ''; if (!t) return; limparPid(t);
    let ev = ''; try { ev = fs.readFileSync(av.arqDe(t, true), 'utf8'); } catch (e) {}
    if (!/"tipo":"fim"/.test(ev)) fs.appendFileSync(av.arqDe(t, true), JSON.stringify({ t: Date.now(), tipo: 'fim', interrompido: null }) + '\n');
  }
}, 1500).unref();
let cur = null, filho = null, fase = ''; // fase: '', 'preparando', 'rodando'
function escolherChave(chave) { // tarefa sem suíte: mostra só os casos do Jira
  chave = String(chave || '').toUpperCase().trim(); if (!/^NMTZ-\d+$/.test(chave)) return false;
  fs.mkdirSync(path.join(HIST, chave), { recursive: true });
  lembrarUltima.pendente = true;
  cur = { pasta: chave, suite: null, info: { tarefa: chave, titulo: '(sem suíte ainda)', at: null, casos: [] }, tarefa: chave, jira: casosJira(chave) }; lembrarUltima(); return true;
}
// outro motor já rodando a mesma tarefa (outra sessão do Claude/Codex): mesma porta de Chrome e mesmo usuário — não dá para rodar junto
let outrosCache = { t: 0, v: [] };
function outrosMotores() {
  if (!cur || Date.now() - outrosCache.t < 4000) return outrosCache.v;
  let v = []; try {
    const txt = execFileSync('powershell', ['-NoProfile', '-Command', "Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | ? { $_.CommandLine -match 'executar\\.js' } | % { $_.ProcessId.ToString() + '|' + $_.CommandLine }"], { encoding: 'utf8', timeout: 8000 });
    v = txt.split(/\r?\n/).filter(Boolean).map((l) => ({ pid: +l.split('|')[0], cmd: l.split('|').slice(1).join('|') })).filter((x) => x.cmd.replace(/\//g, '\\').toLowerCase().includes('\\' + cur.pasta.toLowerCase() + '\\') && !(filho && x.pid === filho.pid));
  } catch (e) {}
  outrosCache = { t: Date.now(), v }; return v;
}
function escolher(suite) { const info = carregarInfo(suite); cur = { pasta: path.basename(path.dirname(path.dirname(suite))), suite, info, tarefa: String(info.tarefa).toUpperCase() }; cur.jira = casosJira(cur.pasta); adotar(); lembrarUltima(); }
const arqEv = () => av.arqDe(cur.tarefa, true), arqCtl = () => av.ctlDe(cur.tarefa, true), arqLog = () => path.join(av.dir, cur.tarefa + '.log');
const lerCtl = () => lerJson(arqCtl());
const gravarCtl = (o) => fs.writeFileSync(arqCtl(), JSON.stringify({ ...lerCtl(), ...o }));
const emitir = (ev) => { try { fs.appendFileSync(arqEv(), JSON.stringify({ t: Date.now(), ...ev }) + '\n'); } catch (e) {} };
const matar = (f) => { try { execFileSync('taskkill', ['/PID', String(f.pid), '/T', '/F'], { stdio: 'ignore' }); } catch (e) { try { f.kill('SIGKILL'); } catch (e2) {} } };
const fecharChrome = () => { try { execFileSync(process.execPath, ['-e', "require(process.argv[1]).parar()", path.join(__dirname, '..', 'motor', 'lib', 'navegador.js')], { env: { ...process.env, FILT_QA_TAREFA: cur.tarefa, FILT_QA_PAINEL: '1' }, stdio: 'ignore' }); } catch (e) {} };

async function parar() {
  if (!filho) return; gravarCtl({ parar: true, pausado: false });
  if (fase === 'preparando') { matar(filho); return; }
  for (let i = 0; i < 120 && filho; i++) await espera(500); // até 60 s para o caso desfazer o que criou
  if (filho) { matar(filho); emitir({ tipo: 'fim', interrompido: 'PARADO pelo painel (forçado — pode ter sobrado dado no AT)' }); await espera(800); }
}
const num = (x) => (String(x || '').match(/nmtz-(\d+)/i) || [])[1];
// URL/base escolhidas no painel. Produção nunca; AT de outra tarefa só com a confirmação marcada.
function ambiente(at, outroAt) {
  const padrao = cur.info.at || {}; const url = String((at && at.url) || padrao.url || '').trim().replace(/\/+$/, ''), base = String((at && at.base) || padrao.base || '').trim();
  if (!/^https?:\/\/[^\s/]+/i.test(url)) return { erro: 'URL inválida' };
  if (!base) return { erro: 'informe a base (empresa do login)' };
  if (/filterp\.com\.br/i.test(url)) return { erro: 'URL de produção bloqueada: o painel só roda em AT/homologação.' };
  const nu = num(url), nt = num(cur.tarefa), nd = num(padrao.demanda), r = { url, base };
  if (padrao.demanda) r.demanda = padrao.demanda;
  if (nu && nu !== nt && nu !== nd) { if (!outroAt) return { erro: 'este AT é da tarefa NMTZ-' + nu + ', não da ' + cur.tarefa + '. Marque "Sei que é o AT de outra tarefa" para usar mesmo assim.' }; r.demanda = 'NMTZ-' + nu; }
  return r;
}
function iniciar({ caso, passoapasso, fechar, params, at: atEsc, outroAt, usuario }) {
  if (filho || !cur) return { ok: false, erro: 'já há rodada em andamento' };
  if (!cur.suite) return { ok: false, erro: 'esta tarefa ainda não tem suíte automatizada — peça ao Claude: /teste-tarefa ' + cur.pasta };
  const amb = ambiente(atEsc, outroAt); if (amb.erro) return { ok: false, erro: amb.erro };
  outrosCache.t = 0; const outros = outrosMotores();
  if (outros.length) return { ok: false, erro: 'já existe outro motor rodando esta tarefa (PID ' + outros.map((o) => o.pid).join(', ') + ') — provavelmente outra sessão do Claude/Codex. Rodar junto derruba o login e usa o mesmo Chrome (invisível). Espere ele terminar.' };
  if (usuario === 'dono') amb.usuario = 'dono'; // conta pessoal: fora do pool, entra direto (sem reserva)
  else if (usuario) { // usuário escolhido no painel vira o "principal" da demanda (precisa estar livre)
    try { usuariosLib.reservar(cur.tarefa); usuariosLib.definirPapel(cur.tarefa, 'principal', usuario); } catch (e) { return { ok: false, erro: String(e.message).split('\n')[0] }; }
  }
  fs.writeFileSync(arqEv(), ''); gravarCtl({ parar: false, pausado: false, passoapasso: !!passoapasso, token: String(Date.now()) });
  emitir({ tipo: 'preparando' });
  const fd = fs.openSync(arqLog(), 'w'), at = amb, tarefa = cur.tarefa, cx = cur, parametros = params;
  const encerra = (msg) => { filho = null; fase = ''; limparPid(tarefa); emitir({ tipo: 'fim', interrompido: msg }); };
  fase = 'preparando';
  const rodarMotor = () => {
    const args = [executar, cx.suite]; if (caso && caso !== 'todos') args.push('--casos', caso); if (fechar) args.push('--fechar');
    fase = 'rodando';
    const m = spawn(process.execPath, args, { env: { ...process.env, FILT_QA_VISIVEL: '1', FILT_QA_PAINEL: '1', ...(CHROME_INSTALADO ? { FILT_QA_CHROME: CHROME_INSTALADO } : {}), FILT_QA_PARAMS: JSON.stringify(parametros || {}), FILT_QA_AT: JSON.stringify(amb) }, stdio: ['ignore', fd, fd], windowsHide: true });
    filho = m; gravarPid(tarefa, m.pid, 'rodando');
    m.on('exit', () => { if (filho === m) { filho = null; fase = ''; limparPid(tarefa); } let ev = ''; try { ev = fs.readFileSync(av.arqDe(tarefa, true), 'utf8'); } catch (e) {} if (!/"tipo":"fim"/.test(ev)) fs.appendFileSync(av.arqDe(tarefa, true), JSON.stringify({ t: Date.now(), tipo: 'fim', interrompido: 'o motor terminou sem avisar (veja o terminal)' }) + '\n'); });
  };
  if (amb.usuario === 'dono') { fs.writeSync(fd, 'Entrando com o seu usuário pessoal: não há reserva de usuários da tarefa.\n'); setTimeout(rodarMotor, 50); return { ok: true }; }
  const pr = spawn(process.execPath, [usuariosJs, 'preparar', tarefa, '--url', at.url, '--base', at.base, ...(at.demanda ? ['--demanda', at.demanda] : [])], { stdio: ['ignore', fd, fd], windowsHide: true });
  filho = pr; gravarPid(tarefa, pr.pid, 'preparando');
  pr.on('exit', (cod) => {
    if (filho !== pr) return;
    if (lerJson(av.ctlDe(tarefa, true)).parar) return encerra('PARADO pelo painel');
    if (cod !== 0) { const l = cauda().split('\n').map((x) => x.trim()).filter(Boolean); return encerra('não consegui reservar/logar os usuários: ' + (l[l.length - 1] || 'veja o terminal').slice(0, 400)); }
    const args = [executar, cx.suite]; if (caso && caso !== 'todos') args.push('--casos', caso); if (fechar) args.push('--fechar');
    fase = 'rodando';
    const m = spawn(process.execPath, args, { env: { ...process.env, FILT_QA_VISIVEL: '1', FILT_QA_PAINEL: '1', ...(CHROME_INSTALADO ? { FILT_QA_CHROME: CHROME_INSTALADO } : {}), FILT_QA_PARAMS: JSON.stringify(parametros || {}), FILT_QA_AT: JSON.stringify(amb) }, stdio: ['ignore', fd, fd], windowsHide: true });
    filho = m; gravarPid(tarefa, m.pid, 'rodando');
    m.on('exit', (c2) => { if (filho === m) { filho = null; fase = ''; limparPid(tarefa); } let ev = ''; try { ev = fs.readFileSync(av.arqDe(tarefa, true), 'utf8'); } catch (e) {} if (!/"tipo":"fim"/.test(ev)) fs.appendFileSync(av.arqDe(tarefa, true), JSON.stringify({ t: Date.now(), tipo: 'fim', interrompido: c2 ? 'o motor terminou com erro (veja o terminal abaixo)' : null }) + '\n'); });
  });
  return { ok: true };
}
const cauda = () => { try { return fs.readFileSync(arqLog(), 'utf8').slice(-2500); } catch (e) { return ''; } };

// controle de rodada antiga não vale: começa sem pausa nem passo a passo
try { for (const f of fs.readdirSync(av.dir)) if (f.endsWith('.painel.ctl.json')) fs.unlinkSync(path.join(av.dir, f)); } catch (e) {}
const lista = listarTarefas();
const ultimaSalva = lerEstado().ultima, daUltima = lista.find((t) => t.pasta === ultimaSalva);
const inicial = daUltima ? daUltima.suite : (process.argv[3] ? path.resolve(process.argv[3]) : (lista[0] && lista[0].suite));
if (!daUltima && /^NMTZ-\d+$/.test(ultimaSalva || '') && !process.argv[3]) { try { escolherChave(ultimaSalva); } catch (e) {} }
else if (inicial) { try { escolher(inicial); } catch (e) { console.log('não consegui carregar ' + inicial + ': ' + e.message.split('\n')[0]); } }

http.createServer(async (rq, rs) => {
  const url = new URL(rq.url, 'http://x');
  const json = (o) => { rs.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }); rs.end(JSON.stringify(o)); };
  try {
    if (url.pathname === '/tarefas') return json(listarTarefas().map((t) => ({ pasta: t.pasta, titulo: t.titulo, at: t.at, mtime: t.mtime })));
    if (url.pathname === '/eventos') {
      if (!cur) return json({ tam: 0, texto: '', reinicio: false, tarefa: null });
      const de = Number(url.searchParams.get('de') || 0); let buf = Buffer.alloc(0); try { buf = fs.readFileSync(arqEv()); } catch (e) {}
      return json({ tarefa: cur.tarefa, tam: buf.length, texto: buf.length < de ? '' : buf.subarray(de).toString('utf8'), reinicio: buf.length < de });
    }
    if (url.pathname === '/verificar') { const q = JSON.parse(url.searchParams.get('q') || '{}'); return json(verificar(q.url, q.base, q.params)); }
    if (url.pathname === '/descobrir') return json(descobrirBanco(url.searchParams.get('url'), url.searchParams.get('base'), url.searchParams.get('usuario'), url.searchParams.get('outro') === '1'));
    if (url.pathname === '/usuarios') return json(usuariosDoPainel(bancoDe(url.searchParams.get('url'), url.searchParams.get('base'))));
    if (url.pathname === '/bases') return json(listarBases(url.searchParams.get('url'), url.searchParams.get('usuario'), url.searchParams.get('base')));
    if (url.pathname === '/roteiro') return json(cur && cur.suite ? roteiro(cur.suite, JSON.parse(url.searchParams.get('p') || '{}')) : []);
    if (url.pathname === '/estado') { const c = cur ? lerCtl() : {}; return json({ atual: cur && cur.pasta, tarefa: cur && cur.tarefa, titulo: cur && cur.info.titulo, at: cur && cur.info.at, casos: cur ? cur.info.casos : [], parametros: cur ? (cur.info.parametros || []) : [], jira: cur ? cur.jira : [], rodando: !!filho, fase, pausado: !!c.pausado, passoapasso: !!c.passoapasso, parando: !!c.parar && !!filho, terminal: cur ? cauda() : '', salvo: cur ? (lerEstado().tarefas[cur.pasta] || null) : null, semSuite: !!cur && !cur.suite, outros: outrosMotores().map((o) => ({ pid: o.pid, suite: (o.cmd.match(/([^\\\/\s"]+\.js)\b(?!.*\.js)/) || [])[1] || '' })) }); }
    if (url.pathname === '/cmd' && rq.method === 'POST') {
      let corpo = ''; for await (const d of rq) corpo += d; let q = {}; try { q = JSON.parse(corpo); } catch (e) {}
      if (q.acao === 'chave') { if (filho) return json({ ok: false, erro: 'há uma rodada em andamento' }); const t = listarTarefas().find((x) => x.pasta === String(q.chave || '').toUpperCase().trim()); if (t) escolher(t.suite); else if (!escolherChave(q.chave)) return json({ ok: false, erro: 'use o formato NMTZ-1234' }); return json({ ok: true }); }
      if (q.acao === 'salvarEstado') { if (cur && q.pasta === cur.pasta) { const e = lerEstado(); e.tarefas[cur.pasta] = q.estado || {}; gravarEstado(e); } return json({ ok: true }); }
      if (q.acao === 'limparTudo') {
        if (filho) return json({ ok: false, erro: 'há uma rodada em andamento: pare antes de limpar' });
        gravarEstado({ ultima: cur ? cur.pasta : null, tarefas: {} });
        if (cur) for (const sufixo of ['.painel.jsonl', '.painel.ctl.json', '.painel.pid.json', '.log']) { try { fs.unlinkSync(path.join(av.dir, cur.tarefa + sufixo)); } catch (e) {} }
        for (const k of Object.keys(basesCache)) delete basesCache[k]; for (const k of Object.keys(verCache)) delete verCache[k];
        return json({ ok: true });
      }
      if (q.acao === 'tarefa') { if (filho) return json({ ok: false, erro: 'há uma rodada em andamento' }); const t = listarTarefas().find((x) => x.pasta === q.pasta); if (!t) return json({ ok: false }); escolher(t.suite); return json({ ok: true }); }
      if (!cur) return json({ ok: false });
      if (q.acao === 'forcar') { if (!filho) return json({ ok: false, erro: 'não há teste rodando' }); const f = filho; matar(f); emitir({ tipo: 'fim', interrompido: 'PARADO pelo painel (forçado — pode ter sobrado dado no AT)' }); setTimeout(() => { if (filho === f) { filho = null; fase = ''; limparPid(cur.tarefa); } fecharChrome(); }, 800); return json({ ok: true }); }
      if (q.acao === 'pararOutro') { const alvo = outrosMotores().find((o) => o.pid === Number(q.pid)); if (!alvo) return json({ ok: false, erro: 'esse processo não é mais um teste desta tarefa' }); matar({ pid: alvo.pid }); outrosCache.t = 0; return json({ ok: true }); }
      if (q.acao === 'iniciar') return json(iniciar(q));
      if (q.acao === 'pausar') { gravarCtl({ pausado: true }); return json({ ok: true }); }
      if (q.acao === 'continuar') { gravarCtl({ pausado: false }); return json({ ok: true }); }
      if (q.acao === 'passoapasso') { gravarCtl({ passoapasso: !!q.valor, token: String(Date.now()) }); return json({ ok: true }); }
      if (q.acao === 'avancar') { gravarCtl({ token: String(Date.now()), pausado: false }); return json({ ok: true }); }
      if (q.acao === 'parar') { parar().then(() => fecharChrome()); return json({ ok: true }); }
      if (q.acao === 'reiniciar') { parar().then(async () => { fecharChrome(); await espera(1500); const r = iniciar(q); if (!r.ok) emitir({ tipo: 'erro-painel', texto: r.erro }); }); return json({ ok: true }); }
      return json({ ok: false });
    }
    rs.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); rs.end(fs.readFileSync(path.join(__dirname, 'painel-ao-vivo.html')));
  } catch (e) { rs.writeHead(500); rs.end(String(e.message)); }
}).listen(porta, '127.0.0.1', () => console.log('Painel de controle: http://localhost:' + porta + (cur ? '  (' + cur.tarefa + ', ' + cur.info.casos.length + ' caso(s), ' + cur.jira.length + ' do Jira)' : '')));
