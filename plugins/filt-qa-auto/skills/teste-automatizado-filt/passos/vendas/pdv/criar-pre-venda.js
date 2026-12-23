// Tela: PDV › Pré-venda (/ponto-de-venda/app/pre-venda) › Novo (Shift+N): Pessoa/Vendedor já vêm; item em p-autocomplete#pesquisaItem; quantidade em p-inputnumber (+/−, digitável, limitada ao saldo)
const { pagina, limpo, esperarCarregar } = require('./_apoio');
module.exports = {
  // args: { pagina?, itens: [{ item (descrição exata), qtd = 1 }] } → { numero (PRE_VENDA), linhas: [{ item, qtd }], toasts }
  async criarPreVenda(t, { pagina: pg, itens }) {
    const p = pagina(t, { pagina: pg });
    await p.locator('.menu-item:has(img[alt="Pré-venda"])').first().click(); await p.waitForTimeout(2500);
    await p.getByText('Novo').first().click(); await p.waitForTimeout(2500);
    const cab = limpo(await p.locator('body').innerText());
    const numero = Number((/Pré-venda - (\d+)/.exec(cab) || [])[1]);
    const toasts = [];
    const maxAntes = Number((await t.banco.linha('select coalesce(max(ID_PRE_VENDA),0) m from PRE_VENDA', [])).m);
    for (const it of itens) {
      const c = p.locator('p-autocomplete#pesquisaItem input').first();
      await c.click(); await c.fill(''); await c.fill(it.item); await p.waitForTimeout(2500);
      await p.getByText(it.item, { exact: true }).first().click(); await p.waitForTimeout(2000); await esperarCarregar(p);
      if ((it.qtd || 1) > 1) {
        const q = p.locator('tbody tr', { hasText: it.item }).first().locator('input').first();
        await q.click(); await q.fill(String(it.qtd)); await q.press('Tab'); await p.waitForTimeout(1500);
      }
    }
    const linhas = (await p.locator('tbody tr').filter({ has: p.locator('input') }).evaluateAll((els) => els.map((e) => ({ texto: e.innerText.replace(/\s+/g, ' ').trim(), qtd: Number(String((e.querySelector('input') || {}).value).replace(',', '.')) })))).map((l) => ({ item: l.texto, qtd: l.qtd }));
    await p.getByText('Salvar', { exact: true }).first().click(); await p.waitForTimeout(3000); await esperarCarregar(p);
    let salvo = null;
    for (let k = 0; k < 20 && !salvo; k++) {
      const r = await t.banco.linha('select ID_PRE_VENDA, STATUS from PRE_VENDA where ID_PRE_VENDA > ? order by ID_PRE_VENDA limit 1', [maxAntes]);
      if (r) salvo = r; else await p.waitForTimeout(1000);
    }
    if (!salvo) throw new Error('a pré-venda não foi gravada após Salvar');
    return { numero: Number(salvo.ID_PRE_VENDA), status: salvo.STATUS, linhas, toasts };
  },
};
