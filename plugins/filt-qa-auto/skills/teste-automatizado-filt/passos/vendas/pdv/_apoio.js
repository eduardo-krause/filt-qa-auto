// Ajudantes do PDV (/ponto-de-venda/app/*). Não vira passo.
const BASE_PDV = '/ponto-de-venda/app';
const limpo = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const pagina = (t, args) => (args && args.pagina) || t.p;
const corpo = async (p) => limpo(await p.locator('body').innerText().catch(() => ''));
// texto do diálogo "Aviso" (vazio quando não há)
async function aviso(p) {
  const c = await p.locator('body').innerText().catch(() => '');
  const m = /Aviso\s*\n+([\s\S]*?)\n+(Fechar|Acessar Cadastro|OK)\b/.exec(c);
  return m ? limpo(m[1]) : '';
}
async function fecharAviso(p) {
  const b = p.getByText('Fechar', { exact: true });
  if (await b.count()) await b.first().click().catch(() => {});
  await p.waitForTimeout(400);
}
async function esperarCarregar(p, ms = 20000) {
  const fim = Date.now() + ms;
  while (Date.now() < fim) {
    const c = await p.locator('body').innerText().catch(() => '');
    if (!/Loading\.\.\.|Carregando/.test(c)) return;
    await p.waitForTimeout(300);
  }
}
const num = (s) => { const m = /-?\d+(?:[.,]\d+)?/.exec(String(s || '')); return m ? Number(m[0].replace(',', '.')) : null; };
const moeda = (s) => { const m = /R\$\s*(-?[\d.]+,\d{2})/.exec(String(s || '')); return m ? Number(m[1].replace(/\./g, '').replace(',', '.')) : null; };
module.exports = { BASE_PDV, limpo, pagina, corpo, aviso, fecharAviso, esperarCarregar, num, moeda };
