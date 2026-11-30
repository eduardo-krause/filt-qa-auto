// args: {de, ate, semTodos?, comEstornados?, espera?} -> filtra o Diário (Livro Diário) e devolve texto da grade
module.exports = async (p, a) => {
  const rs = []; const t0 = Date.now();
  p.on('response', (r) => { if (/livro-diario|existemLancamentos/i.test(r.url())) rs.push(Math.round((Date.now()-t0)/1000) + 's ' + r.request().method() + ' ' + r.status()); });
  if (!a.semTodos) { await p.getByText('Adicionar Todos', { exact: true }).first().click().catch(() => {}); await p.waitForTimeout(800); }
  for (const [id, v] of [['filtro-dataNotaInicial', a.de], ['filtro-dataNotaFinal', a.ate]]) {
    const el = p.locator('input#' + id); await el.click(); await p.keyboard.press('Control+A'); await p.keyboard.press('Delete'); await el.pressSequentially(v.replace(/\//g, ''), { delay: 40 }); await p.keyboard.press('Tab');
  }
  const box = p.locator('p-checkbox:has(input[name="naoExibirEstornados"]) .p-checkbox-box').first();
  const marcado = async () => (await box.evaluate((e) => e.classList.contains('p-highlight') || e.getAttribute('aria-checked') === 'true').catch(() => null));
  if (!!a.comEstornados === !!(await marcado())) { await box.click(); await p.waitForTimeout(400); }
  const estadoCheckbox = await marcado();
  const datasOk = await p.$$eval('input#filtro-dataNotaInicial, input#filtro-dataNotaFinal', x => x.map(i => i.value));
  await p.locator('button[type=submit]:has-text("Filtrar"), button:has-text("Filtrar")').last().click();
  await p.waitForTimeout(a.espera || 15000);
  const t = await p.evaluate(() => document.body.innerText.replace(/\n+/g, ' | '));
  return { estadoCheckbox, datasOk, rs, t };
};
