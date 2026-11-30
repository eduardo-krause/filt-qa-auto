module.exports = async (p, args, lib, ctx) => {
  const base = new URL(p.url()).origin;
  await p.goto(base + '/vendas/relatorios/clientes', { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(6000);
  const ini = () => p.locator('input#diaMesAniversarioInicial').first();
  const fim = () => p.locator('input#diaMesAniversarioFinal').first();
  const out = [];
  const digitar = async (loc, v, rot) => { await loc().click(); await p.keyboard.press('Control+A'); await p.keyboard.press('Backspace'); await p.keyboard.type(v, { delay: 150 }); await p.keyboard.press('Tab'); out.push(`${rot}: digitou ${v} → "${await loc().inputValue()}"`); };
  const limpar = async () => { await p.locator('vs-filtro .p-sidebar').getByRole('button', { name: 'Limpar', exact: true }).first().click(); await p.waitForTimeout(1200); out.push(`Limpar → ini "${await ini().inputValue()}" fim "${await fim().inputValue()}"`); };
  await digitar(ini, '0102', '1');
  await digitar(fim, '3103', '2');
  await limpar();
  await digitar(ini, '0102', '3 (após Limpar)');
  await digitar(fim, '3103', '4 (após Limpar)');
  await digitar(ini, '2001', '5 (sobrescrevendo sem Limpar)');
  await limpar();
  await digitar(ini, '1008', '6 (após 2º Limpar)');
  return out;
};
