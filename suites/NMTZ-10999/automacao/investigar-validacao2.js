module.exports = async (p, args, lib, ctx) => {
  const base = new URL(p.url()).origin;
  await p.goto(base + '/vendas/relatorios/clientes', { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(7000);
  const out = [];
  const sb = p.locator('vs-filtro .p-sidebar').first();
  const dig = async (id, v) => { const i = p.locator('input#' + id).first(); await i.click(); await p.waitForTimeout(400); await p.keyboard.press('Control+A'); await p.keyboard.press('Backspace'); await p.waitForTimeout(400); for (const ch of v) { await p.keyboard.type(ch); await p.waitForTimeout(250); } await p.keyboard.press('Tab'); await p.waitForTimeout(500); return i.inputValue(); };
  const apiChamada = []; p.on('request', (r) => { if (r.method() === 'POST' && /api\/relatorio\/clientes/.test(r.url())) apiChamada.push(r.postData()); });
  const texto = async () => (await sb.innerText()).replace(/\s+/g, ' ');
  for (let k = 0; k < 3; k++) { const a = await dig('diaMesAniversarioInicial', '1008'); const b = await dig('diaMesAniversarioFinal', '1005'); if (a === '10/08' && b === '10/05') { out.push('valores ok ' + a + ' ' + b); break; } out.push(`tentativa ${k}: ${a} ${b}`); }
  await sb.getByRole('button', { name: 'Filtrar', exact: true }).last().click(); await p.waitForTimeout(1500);
  const t = await texto();
  out.push('API chamada: ' + apiChamada.length);
  out.push('mensagens no filtro: ' + JSON.stringify(t.match(/[^.]*(inválid|maior|menor|não pode|deve)[^.]*/gi)));
  out.push('trecho dia/mês: ' + t.slice(t.indexOf('Dia/mês aniversário inicial'), t.indexOf('Dia/mês aniversário inicial') + 200));
  out.push('invalidos: ' + JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('vs-filtro .ng-invalid[name]')].map((e) => e.getAttribute('name')))));
  // Exibir vazio
  for (const rot of ['CPF/CNPJ', 'Data aniversário', 'Endereço', 'Cidade', 'UF', 'Inscrição estadual', 'Telefone', 'Tipo de pessoa', 'Coordenadas geográficas']) {
    const l = sb.locator('label', { hasText: new RegExp('^\\s*' + rot.replace(/[/]/g, '\\/') + '\\s*$') }).first();
    const marcado = await l.locator('xpath=preceding::*[contains(@class,"p-checkbox")][1]//div[contains(@class,"p-highlight")]').count().catch(() => 0);
    if (marcado) { await l.click(); await p.waitForTimeout(200); }
  }
  await p.waitForTimeout(500);
  const antes = apiChamada.length;
  await sb.getByRole('button', { name: 'Filtrar', exact: true }).last().click(); await p.waitForTimeout(2000);
  const t2 = await texto();
  const exibirTxt = t2.slice(t2.indexOf('Exibir'), t2.indexOf('Exibir') + 260);
  out.push('Exibir vazio → chamadas novas: ' + (apiChamada.length - antes) + ' | texto Exibir: ' + exibirTxt);
  out.push('toasts: ' + JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('.p-toast-message, .toast')].map((e) => e.innerText.trim().slice(0, 120)))));
  out.push('invalidos: ' + JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('vs-filtro .ng-invalid[name]')].map((e) => e.getAttribute('name')))));
  return out;
};
