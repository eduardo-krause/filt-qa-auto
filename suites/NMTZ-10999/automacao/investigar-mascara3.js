module.exports = async (p, args, lib, ctx) => {
  const base = new URL(p.url()).origin;
  await p.goto(base + '/vendas/relatorios/clientes', { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(6000);
  const ini = () => p.locator('input#diaMesAniversarioInicial').first();
  const out = [];
  const caixa = await ini().boundingBox(); out.push('caixa ' + JSON.stringify(caixa));
  const limpar = async () => { await p.locator('vs-filtro .p-sidebar').getByRole('button', { name: 'Limpar', exact: true }).first().click(); await p.waitForTimeout(1000); };
  const caso = async (rot, acao) => { await limpar(); await acao(); await p.keyboard.type('0102', { delay: 150 }); const v1 = await ini().inputValue(); await p.keyboard.press('Tab'); out.push(`${rot}: 0102 → "${v1}" (após Tab "${await ini().inputValue()}")`); };
  await caso('clique na borda esquerda (x=4)', async () => { await ini().click({ position: { x: 4, y: caixa.height / 2 } }); });
  await caso('clique no centro', async () => { await ini().click(); });
  await caso('clique na borda direita', async () => { await ini().click({ position: { x: caixa.width - 4, y: caixa.height / 2 } }); });
  await caso('foco por focus() do elemento', async () => { await ini().focus(); });
  await caso('clique no centro + Ctrl+A + Backspace', async () => { await ini().click(); await p.keyboard.press('Control+A'); await p.keyboard.press('Backspace'); });
  await caso('clique no centro + Home', async () => { await ini().click(); await p.keyboard.press('Home'); });
  return out;
};
