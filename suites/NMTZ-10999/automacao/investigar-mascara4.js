module.exports = async (p, args, lib, ctx) => {
  const base = new URL(p.url()).origin;
  await p.goto(base + '/vendas/relatorios/clientes', { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(6000);
  const ini = () => p.locator('input#diaMesAniversarioInicial').first();
  const out = [];
  const passo = async (rot, v, antes) => {
    if (antes) await antes();
    const tr = [];
    for (const ch of v) { await p.keyboard.type(ch, { delay: 0 }); await p.waitForTimeout(250); tr.push(`${ch}→"${await ini().inputValue()}" caret=${await ini().evaluate((e) => e.selectionStart)}`); }
    out.push(rot + ': ' + tr.join('  '));
  };
  await ini().click();
  out.push('inicial ao clicar: "' + await ini().inputValue() + '" caret=' + await ini().evaluate((e) => e.selectionStart) + ' placeholder=' + await ini().getAttribute('placeholder'));
  await passo('0102 (1ª vez)', '0102');
  await passo('0102 após apagar tudo', '0102', async () => { await p.keyboard.press('Control+A'); await p.keyboard.press('Backspace'); await p.waitForTimeout(300); out.push('  após apagar: "' + await ini().inputValue() + '" caret=' + await ini().evaluate((e) => e.selectionStart)); });
  await passo('3104 após apagar', '3104', async () => { await p.keyboard.press('Control+A'); await p.keyboard.press('Backspace'); await p.waitForTimeout(300); });
  await passo('1401 após apagar', '1401', async () => { await p.keyboard.press('Control+A'); await p.keyboard.press('Backspace'); await p.waitForTimeout(300); });
  return out;
};
