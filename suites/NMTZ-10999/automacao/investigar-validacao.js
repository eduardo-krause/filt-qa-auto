module.exports = async (p, args, lib, ctx) => {
  const base = new URL(p.url()).origin;
  await p.goto(base + '/vendas/relatorios/clientes', { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(7000);
  const out = [];
  const sb = p.locator('vs-filtro .p-sidebar').first();
  const dig = async (id, v) => { const i = p.locator('input#' + id).first(); await i.click(); await p.waitForTimeout(400); for (const ch of v) { await p.keyboard.type(ch); await p.waitForTimeout(250); } await p.keyboard.press('Tab'); await p.waitForTimeout(500); return i.inputValue(); };
  const estado = async (rot) => {
    const info = await p.evaluate(() => {
      const sidebar = document.querySelector('vs-filtro .p-sidebar');
      const vis = (e) => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && c.display !== 'none'; };
      const inv = [...sidebar.querySelectorAll('.ng-invalid[name], input.ng-invalid')].map((e) => `${e.getAttribute('name') || e.id} borda=${getComputedStyle(e).borderColor} cls=${[...e.classList].filter((c) => /invalid|error|danger/.test(c)).join(',')}`);
      const msgs = [...sidebar.querySelectorAll('.invalid-feedback, .text-danger, .p-error, .error, small, .mensagem-erro, [class*=error], [class*=invalid]')].filter(vis).map((e) => e.className.toString().slice(0, 40) + ': ' + e.innerText.trim().slice(0, 100)).filter((x) => !/: $/.test(x));
      const toasts = [...document.querySelectorAll('.toast, .p-toast-message, .vs-toast, [class*=toast]')].filter(vis).map((e) => e.innerText.trim().slice(0, 150));
      return { inv, msgs, toasts };
    });
    out.push(rot + ' → ' + JSON.stringify(info));
  };
  const filtrar = async () => { await sb.getByRole('button', { name: 'Filtrar', exact: true }).last().click(); await p.waitForTimeout(1200); };
  out.push('31/04 digitado: ' + await dig('diaMesAniversarioInicial', '3104'));
  await filtrar(); await estado('após Filtrar com 31/04');
  await p.keyboard.press('Control+A');
  const i1 = p.locator('input#diaMesAniversarioInicial').first(); await i1.click(); await p.keyboard.press('Control+A'); await p.keyboard.press('Backspace'); await p.waitForTimeout(400);
  out.push('inicial 10/08: ' + await dig('diaMesAniversarioInicial', '1008'));
  out.push('final 10/05: ' + await dig('diaMesAniversarioFinal', '1005'));
  await filtrar(); await estado('após Filtrar com 10/08 > 10/05');
  const antes = await p.locator('app-breadcrumb, vs-filtro').first().innerText().catch(() => '');
  return out;
};
