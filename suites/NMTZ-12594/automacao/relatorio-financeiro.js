// args: {rota, de, ate, status:["Quitado","Pendente","Vencida"], espera}
module.exports = async (p, a) => {
  await p.goto(p.url().split('/financeiro')[0].split('/contabil')[0] + a.rota, { waitUntil: 'networkidle' }); await p.waitForTimeout(3000);
  const rs = []; const t0 = Date.now();
  p.on('response', (r) => { if (/relatorio/i.test(r.url()) && r.request().method() !== 'GET') rs.push(Math.round((Date.now()-t0)/1000) + 's ' + r.status() + ' ' + r.url().slice(-90)); });
  for (const [sel, v] of [['input[name="dataPagamentoInicial"]', a.de], ['input[name="dataPagamentoFinal"]', a.ate]]) {
    const el = p.locator(sel).first(); await el.click(); await el.pressSequentially(v.replace(/\//g, ''), { delay: 40 }); await p.keyboard.press('Tab');
  }
    let opcoes = [];
  for (const s of a.status || []) { await p.locator('input#status').click(); await p.locator('p-autocomplete#status button, p-autocomplete#status .p-autocomplete-dropdown').first().click().catch(() => {}); await p.waitForTimeout(800); if (!opcoes.length) opcoes = await p.$$eval('li.p-autocomplete-item, li[role=option]', x => x.map(i => i.innerText.trim())); await p.locator('li.p-autocomplete-item, li[role=option]').filter({ hasText: new RegExp('^\\s*' + s + '\\s*$', 'i') }).first().click().catch(() => {}); await p.waitForTimeout(400); }
  await p.keyboard.press('Escape');
  await p.locator('button[type=submit]:has-text("Filtrar")').first().click();
  await p.waitForTimeout(a.espera || 30000);
  const t = await p.evaluate(() => document.body.innerText.replace(/\n+/g, ' | '));
  return { opcoes, rs, tam: t.length, t };
};
