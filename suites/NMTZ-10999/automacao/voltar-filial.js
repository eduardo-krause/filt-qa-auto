module.exports = async (p, args, lib, ctx) => {
  const base = new URL(p.url()).origin;
  await p.goto(base + '/fiscal/configuracao-dfe', { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(6000);
  const antes = (await p.locator('.toolbar-btn-empresa').first().innerText()).replace(/\s+/g, ' ');
  await p.locator('.toolbar-btn-empresa').first().click(); await p.waitForTimeout(1500);
  const dlg = p.locator('.p-dialog:visible, [role=dialog]:visible').first();
  const busca = dlg.locator('input.search-input');
  if (await busca.count()) { await busca.fill('1000'); await p.waitForTimeout(1000); }
  await dlg.locator('tr', { hasText: '1000' }).first().click(); await p.waitForTimeout(4000);
  const depois = (await p.locator('.toolbar-btn-empresa').first().innerText()).replace(/\s+/g, ' ');
  return { antes, depois };
};
