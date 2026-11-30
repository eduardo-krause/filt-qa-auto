module.exports = async (p) => {
  const out = [];
  const v = async (m) => out.push(m + ': ' + JSON.stringify(await p.$$eval('input#filtro-dataNotaInicial, input#filtro-dataNotaFinal', x => x.map(i => i.value))));
  await v('inicial (antes)');
  for (const [id, val] of [['filtro-dataNotaInicial','01/10/2026'],['filtro-dataNotaFinal','02/10/2026']]) {
    const el = p.locator('input#' + id); await el.click(); await p.keyboard.press('Control+A'); await p.keyboard.press('Delete'); await el.pressSequentially(val.replace(/\//g,''), { delay: 40 }); await p.keyboard.press('Tab'); await p.waitForTimeout(300); await v('após ' + id);
  }
  return out;
};
