// Lista as bases (empresas) que um usuário enxerga no login de um AT, SEM escolher nenhuma e sem entrar no sistema.
// uso: node listar-bases.js <url do AT> <usuário do config.json>   →  imprime "@@{bases:[...]}" ou "@@{erro:'...'}"
process.env.FILT_QA_TAREFA = process.env.FILT_QA_TAREFA || 'NMTZ-0';
const cfg = require('../motor/lib/config');
const usuarios = require('../motor/lib/usuarios');
const [url, nome] = process.argv.slice(2);
const saida = (o) => console.log('@@' + JSON.stringify(o));
(async () => {
  if (!url || !nome) return saida({ erro: 'informe a URL e o usuário' });
  if (/filterp\.com\.br/i.test(url)) return saida({ erro: 'URL de produção bloqueada' });
  const u = usuarios.credencial(process.env.FILT_QA_TAREFA, nome); // nome do config (não reserva nada)
  const { chromium } = cfg.playwrightModulo();
  const b = await chromium.launch({ executablePath: cfg.playwright.chrome, headless: true });
  try {
    const p = await (await b.newContext({ viewport: { width: 1400, height: 900 } })).newPage();
    const origem = new URL(url).origin;
    const r = await p.goto(origem + '/login', { waitUntil: 'networkidle', timeout: 40000 }).catch((e) => { throw new Error('o ambiente não abre (' + e.message.split('\n')[0] + ')'); });
    if (r && r.status() >= 400) throw new Error('o ambiente respondeu HTTP ' + r.status());
    await p.fill('#username', u.cpf); await p.fill('#password', u.senha); await p.keyboard.press('Enter');
    await p.locator('.p-dropdown').first().waitFor({ state: 'visible', timeout: 20000 }).catch(() => {});
    if (!(await p.locator('.p-dropdown').count())) throw new Error(/\/login/.test(p.url()) ? 'o login não passou da senha (usuário sem acesso neste AT?)' : 'o sistema entrou direto, só há uma base para este usuário');
    await p.click('.p-dropdown'); await p.waitForTimeout(600);
    const lista = new Set(); let parado = 0;
    for (let i = 0; i < 60 && parado < 3; i++) {
      const antes = lista.size;
      for (const t of await p.locator('li.p-dropdown-item').allInnerTexts()) { const x = t.trim(); if (x) lista.add(x); }
      await p.evaluate(() => { const w = document.querySelector('.p-dropdown-items-wrapper'); if (w) w.scrollTop = w.scrollHeight; });
      await p.waitForTimeout(250); parado = lista.size === antes ? parado + 1 : 0;
    }
    saida({ bases: [...lista] });
  } catch (e) { saida({ erro: String(e.message).split('\n')[0] }); } finally { await b.close().catch(() => {}); }
})();
