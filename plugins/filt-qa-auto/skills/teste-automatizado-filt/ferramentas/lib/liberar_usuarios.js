// Prepara os usuários da demanda no AT (Passo 0b): reserva 2 usuários, testa o login de cada um na base e,
// se algum não entrar, entra com o usuário "dono" (conta da pessoa) e libera pela tela:
//   - já existe na base (inativo/sem vínculo após gerar o AT) → abre o cadastro, Tipo = Administrador, Salvar;
//   - não existe → Novo, digita o CPF e sai do campo (o sistema preenche nome/e-mail), Tipo = Administrador, Salvar.
// Depois testa o login de novo. Nunca usa produção nem AT de outra demanda. Navegador próprio (headless), sem perfil.
const path = require('path');
const fs = require('fs');
const os = require('os');
const usuarios = require('../../motor/lib/usuarios');

const CFG_FILE = path.join(process.env.FILT_QA_HOME || path.join(os.homedir(), '.claude', 'filt-qa'), 'config.json');
const T = 60000; // homolog costuma ser lenta
const etapa = async (nome, fn) => { try { return await fn(); } catch (e) { e.message = `[${nome}] ` + e.message; throw e; } };

function conferirUrl(tarefa, url, demanda) {
  if (!url || !/^https?:\/\//i.test(url)) throw new Error('informe --url com a URL do AT (https://...)');
  if (/filterp\.com\.br/i.test(url)) throw new Error('BLOQUEADO: URL de produção. Usuários só são liberados no AT da demanda.');
  const n = (String(tarefa).match(/(\d+)/) || [])[1];
  const nUrl = (url.match(/nmtz-(\d+)/i) || [])[1];
  const nDem = (String(demanda || '').match(/(\d+)/) || [])[1];
  if (nUrl && nUrl !== n && nUrl !== nDem) throw new Error(`BLOQUEADO: a URL é do AT nmtz-${nUrl}, mas a demanda é NMTZ-${n}. Pedir a URL certa (AT do épico: passar --demanda NMTZ-${nUrl}).`);
  return new URL(url).origin;
}

async function entrar(b, origem, base, cred) {
  const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
  const p = await ctx.newPage();
  const fim = (r) => ({ ok: r === 'OK', motivo: r, p, ctx });
  await p.goto(origem + '/login', { waitUntil: 'domcontentloaded', timeout: T });
  await p.locator('#username').waitFor({ timeout: T });
  await p.fill('#username', cred.cpf); await p.fill('#password', cred.senha); await p.keyboard.press('Enter');
  await p.locator('.p-dropdown').first().waitFor({ state: 'visible', timeout: 20000 }).catch(() => {});
  if (!(await p.locator('.p-dropdown').count())) return fim(/\/login/.test(p.url()) ? 'não passou da senha (CPF/senha errados ou usuário sem acesso a nenhuma base)' : 'entrou direto sem escolher empresa');
  await p.click('.p-dropdown'); await p.waitForTimeout(500);
  const f = await p.$('.p-dropdown-filter'); if (f) { await f.fill(base); await p.waitForTimeout(500); }
  const esc = base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const opt = p.locator('li.p-dropdown-item').filter({ hasText: new RegExp(`^\\s*${esc}\\s*$`, 'i') });
  if (!(await opt.count())) return fim('a base não aparece na lista de empresas');
  await opt.first().click();
  await p.click('button:has-text("Entrar")');
  await p.waitForURL((x) => !/\/login/.test(x.pathname), { timeout: 30000 }).catch(() => {});
  return fim(/\/login/.test(p.url()) ? 'a base aparece, mas não entrou após Entrar (inativo ou sem permissão)' : 'OK');
}

async function testar(b, origem, base, cred) {
  let r;
  try { r = await entrar(b, origem, base, cred); } catch (e) { return { ok: false, motivo: 'erro: ' + e.message.split('\n')[0] }; }
  await r.ctx.close();
  return { ok: r.ok, motivo: r.motivo };
}

// Abre o dropdown Tipo de Usuário e escolhe a opção. Logo depois de carregar o cadastro o clique às vezes não abre a lista
// (formulário ainda re-renderizando): espera as opções e, se não vierem, clica de novo (até 3x) e avisa.
async function escolherTipo(p, tipo, avisos) {
  for (let n = 1; n <= 3; n++) {
    await etapa('abrir Tipo de Usuário', () => p.locator('#tipo').click({ timeout: T }));
    const op = p.locator('li.p-dropdown-item:visible').filter({ hasText: new RegExp('^\\s*' + tipo, 'i') }).first();
    if (await op.waitFor({ state: 'visible', timeout: 5000 }).then(() => true).catch(() => false)) {
      if (n > 1) avisos.push(`a lista Tipo de Usuário só abriu no ${n}º clique`);
      return etapa('escolher ' + tipo, () => op.click({ timeout: T }));
    }
    await p.keyboard.press('Escape').catch(() => {}); await p.waitForTimeout(1000);
  }
  throw new Error(`[abrir Tipo de Usuário] a lista não abriu em 3 cliques`);
}

// Salva e devolve o aviso da tela + o tipo que foi de fato enviado ao servidor (S = Administrador, N = Normal).
async function salvar(p) {
  const envio = p.waitForRequest((r) => /\/api\/master\/usuario(\?|$)/.test(r.url()) && ['PUT', 'POST'].includes(r.method()), { timeout: T }).catch(() => null);
  await etapa('clicar Salvar', () => p.locator('button:visible', { hasText: /^\s*Salvar\s*$/ }).first().click({ timeout: T }));
  const req = await envio; let tipoEnviado = null;
  try { tipoEnviado = JSON.parse(req.postData()).tipo; } catch (_) { /* sem envio */ }
  const t = await p.locator('.p-toast-message').first().innerText({ timeout: 20000 }).catch(() => '');
  return { aviso: t.replace(/\s+/g, ' ').trim(), tipoEnviado };
}

// Novo → digita o CPF → sai do campo: o sistema busca o CPF (by-cpf). Se o usuário já existe na base (inativo/sem vínculo
// depois de gerar o AT), o formulário vem com o cadastro dele e Salvar atualiza o mesmo registro (sem duplicar — conferido no banco).
async function liberar(p, origem, nome, cred, tipo = 'Administrador') {
  await p.goto(origem + '/master/usuario/form', { waitUntil: 'domcontentloaded', timeout: T });
  const c = p.locator('input[formcontrolname="cpf"]:visible, input[name="cpf"]:visible').first();
  await etapa('abrir o formulário', () => c.waitFor({ timeout: T }));
  await c.click(); await c.pressSequentially(cred.cpf, { delay: 30 });
  const r = p.waitForResponse((x) => /\/api\/master\/usuario\/by-cpf/.test(x.url()), { timeout: T }).catch(() => null);
  await p.keyboard.press('Tab');
  const resp = await r; let dados = null;
  try { dados = resp ? await resp.json() : null; } catch (_) { /* resposta vazia = CPF sem cadastro */ }
  await p.waitForFunction(() => { const n = document.querySelector('#nome'); return n && n.value; }, null, { timeout: 20000 }).catch(() => {});
  const nomeTela = await p.locator('#nome').inputValue();
  if (!nomeTela) return { acao: 'o CPF não trouxe nenhum dado (usuário não existe no sistema?) — não salvei', aviso: '' };
  const id = dados && (dados.id || dados.idUsuario);
  const tipoAntes = (await p.locator('#tipo').innerText().catch(() => '')).trim();
  const avisos = [];
  if (!new RegExp(tipo, 'i').test(tipoAntes)) await escolherTipo(p, tipo, avisos);
  const naTela = (await p.locator('#tipo').innerText().catch(() => '')).trim();
  if (!new RegExp(tipo, 'i').test(naTela)) { await p.waitForTimeout(1000); await escolherTipo(p, tipo, avisos); avisos.push('o Tipo escolhido não tinha ficado na tela; escolhi de novo'); }
  const sv = await salvar(p); const t = sv.aviso;
  const esperado = /^adm/i.test(tipo) ? 'S' : 'N';
  if (sv.tipoEnviado !== esperado) avisos.push(`o servidor recebeu tipo=${sv.tipoEnviado || 'nada'} (esperado ${esperado})`);
  return { ok: sv.tipoEnviado === esperado, acao: `${nomeTela}${id ? ` (já existia, código ${id})` : ''}: Tipo ${tipoAntes || '?'} → ${tipo}, Salvar${avisos.length ? ' (ATENÇÃO: ' + avisos.join('; ') + ')' : ''}`, aviso: t };
}

// devolve { ok, linhas[] } — ok = os 2 usuários da demanda entram na base
async function preparar({ tarefa, url, base, demanda }) {
  if (!tarefa || !base) throw new Error('uso: usuarios.js preparar NMTZ-XXXX --url <URL do AT> --base "<empresa do login>"');
  const origem = conferirUrl(tarefa, url, demanda);
  const cfg = JSON.parse(fs.readFileSync(CFG_FILE, 'utf8'));
  const res = usuarios.reservar(tarefa);
  const linhas = [`Reservados para ${String(tarefa).toUpperCase()}: principal = ${res.principal} | secundário = ${res.secundario}`];
  const quem = { principal: res.principal, secundario: res.secundario };
  const { chromium } = require(path.join(cfg.playwright.nodeModules, 'playwright'));
  const b = await chromium.launch({ executablePath: cfg.playwright.chrome, headless: true });
  try {
    const falhas = [];
    for (const [papel, nome] of Object.entries(quem)) {
      const r = await testar(b, origem, base, cfg.erp.usuarios[nome]);
      linhas.push(`login ${papel} (${nome}): ${r.motivo}`);
      if (!r.ok) falhas.push(nome);
    }
    if (!falhas.length) return { ok: true, linhas };
    const dono = cfg.erp.usuarios.dono;
    if (!dono) { linhas.push('SEM USUÁRIO "dono" no config.json (conta da pessoa, "pool": false) — não dá para liberar sozinho.'); return { ok: false, linhas }; }
    const d = await entrar(b, origem, base, dono);
    if (!d.ok) { linhas.push(`o dono não entrou na base: ${d.motivo} — avisar a pessoa.`); await d.ctx.close(); return { ok: false, linhas }; }
    for (const nome of falhas) {
      let r;
      for (let tent = 1; tent <= 2; tent++) { // homolog lenta: 1 nova tentativa só em erro de espera
        try { r = await liberar(d.p, origem, nome, cfg.erp.usuarios[nome]); break; } catch (e) { r = { acao: 'erro: ' + e.message.split('\n')[0], aviso: '' }; if (!/Timeout/i.test(e.message)) break; }
      }
      linhas.push(`liberar ${nome}: ${r.acao}${r.aviso ? ' | tela: ' + r.aviso : ''}`);
    }
    await d.ctx.close();
    let ok = true;
    for (const nome of falhas) {
      const r = await testar(b, origem, base, cfg.erp.usuarios[nome]);
      linhas.push(`login de novo (${nome}): ${r.motivo}`);
      if (!r.ok) ok = false;
    }
    return { ok, linhas };
  } finally { await b.close(); }
}

// Troca o Tipo de Usuário de um papel da demanda (ex.: secundário → Normal para teste de permissão), entrando com o dono.
async function alterarTipo({ tarefa, url, base, demanda, papel = 'secundario', tipo }) {
  if (!/^(Administrador|Normal)$/i.test(tipo || '')) throw new Error('uso: usuarios.js tipo NMTZ-XXXX <principal|secundario> <Administrador|Normal> --url <URL> --base "<empresa>"');
  const origem = conferirUrl(tarefa, url, demanda);
  const cfg = JSON.parse(fs.readFileSync(CFG_FILE, 'utf8'));
  const nome = usuarios.credencial(tarefa, papel).nome;
  const { chromium } = require(path.join(cfg.playwright.nodeModules, 'playwright'));
  const b = await chromium.launch({ executablePath: cfg.playwright.chrome, headless: true });
  try {
    const d = await entrar(b, origem, base, cfg.erp.usuarios.dono);
    if (!d.ok) throw new Error('o dono não entrou na base: ' + d.motivo);
    const r = await liberar(d.p, origem, nome, cfg.erp.usuarios[nome], tipo[0].toUpperCase() + tipo.slice(1).toLowerCase());
    const linha = `${papel} (${nome}): ${r.acao}${r.aviso ? ' | tela: ' + r.aviso : ''}`;
    if (!r.ok) throw new Error('NÃO TROCOU: ' + linha);
    return linha;
  } finally { await b.close(); }
}

module.exports = { preparar, alterarTipo };
