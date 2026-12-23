// Descobre o banco (CLIENTE_x) de uma base: entra no AT com o usuário, escolhe a empresa e lê o "cliente" da chamada /oauth/token.
// uso: node descobrir-banco.js <url do AT> <usuário do config.json> <base>   →  "@@{banco:'CLIENTE_x'}" ou "@@{erro:'...'}"
process.env.FILT_QA_TAREFA = process.env.FILT_QA_TAREFA || 'NMTZ-0';
const cfg = require('../motor/lib/config');
const usuarios = require('../motor/lib/usuarios');
const [url, nome, base] = process.argv.slice(2);
const saida = (o) => console.log('@@' + JSON.stringify(o));
(async () => {
  if (!url || !nome || !base) return saida({ erro: 'informe URL, usuário e base' });
  if (/filterp\.com\.br/i.test(url)) return saida({ erro: 'URL de produção bloqueada' });
  const u = usuarios.credencial(process.env.FILT_QA_TAREFA, nome);
  const { chromium } = cfg.playwrightModulo();
  const b = await chromium.launch({ executablePath: cfg.playwright.chrome, headless: true });
  try {
    const p = await (await b.newContext({ viewport: { width: 1400, height: 900 } })).newPage();
    let cliente = null;
    p.on('request', (r) => { if (r.url().includes('/oauth/token')) { const m = decodeURIComponent(r.postData() || '').match(/"cliente":"(\d+)"/); if (m) cliente = m[1]; } });
    const origem = new URL(url).origin;
    const r = await p.goto(origem + '/login', { waitUntil: 'networkidle', timeout: 40000 }).catch((e) => { throw new Error('o ambiente não abre (' + e.message.split('\n')[0] + ')'); });
    if (r && r.status() >= 400) throw new Error('o ambiente respondeu HTTP ' + r.status());
    await p.fill('#username', u.cpf); await p.fill('#password', u.senha); await p.keyboard.press('Enter');
    await p.locator('.p-dropdown').first().waitFor({ state: 'visible', timeout: 20000 }).catch(() => {});
    if (!(await p.locator('.p-dropdown').count())) throw new Error(/\/login/.test(p.url()) ? 'o login não passou da senha (usuário sem acesso neste AT?)' : 'o sistema entrou direto, sem escolher base');
    await p.click('.p-dropdown'); await p.waitForTimeout(500);
    const f = await p.$('.p-dropdown-filter'); if (f) { await f.fill(base); await p.waitForTimeout(500); }
    const esc = base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const opt = p.locator('li.p-dropdown-item').filter({ hasText: new RegExp('^\\s*' + esc + '\\s*$', 'i') });
    if (!(await opt.count())) throw new Error('a base "' + base + '" não aparece para este usuário neste AT');
    await opt.first().click(); await p.click('button:has-text("Entrar")');
    await p.waitForURL((x) => !/\/login/.test(x.pathname), { timeout: 30000 }).catch(() => {});
    if (/\/login/.test(p.url())) throw new Error('não entrou no sistema após escolher a base');
    if (!cliente) throw new Error('não consegui identificar o banco desta base');
    saida({ banco: 'CLIENTE_' + cliente });
  } catch (e) { saida({ erro: String(e.message).split('\n')[0] }); } finally { await b.close().catch(() => {}); }
})();
