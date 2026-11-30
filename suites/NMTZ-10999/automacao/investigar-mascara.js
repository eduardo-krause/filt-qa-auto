module.exports = async (p, args, lib, ctx) => {
  const base = new URL(p.url()).origin;
  await p.goto(base + '/vendas/relatorios/clientes', { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(6000);
  const ini = p.locator('input#diaMesAniversarioInicial').first();
  const out = [];
  const ler = async () => ini.inputValue();
  const tentar = async (rotulo, fn) => { try { await fn(); } catch (e) { out.push(rotulo + ' ERRO ' + e.message.slice(0, 80)); return; } out.push(rotulo + ' → "' + (await ler()) + '"'); };
  out.push('visivel: ' + await ini.isVisible());
  for (const [v, delay] of [['0102', 0], ['0102', 120], ['3104', 120], ['1008', 120]]) {
    await tentar(`click + type ${v} delay ${delay}`, async () => { await ini.click(); await ini.press('Control+A'); await ini.press('Backspace'); await p.keyboard.type(v, { delay }); });
    await tentar('  (limpando)', async () => { await ini.click(); await ini.press('Control+A'); await ini.press('Backspace'); });
  }
  await tentar('fill("01/02")', async () => { await ini.fill('01/02'); });
  await tentar('fill("") ', async () => { await ini.fill(''); });
  await tentar('pressSequentially 01/02 delay 120', async () => { await ini.click(); await ini.pressSequentially('01/02', { delay: 120 }); });
  return out;
};
