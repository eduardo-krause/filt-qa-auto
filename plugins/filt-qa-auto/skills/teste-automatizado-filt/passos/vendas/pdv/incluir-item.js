// Tela: PDV › Venda — clicar no cartão do item inclui 1 unidade (cada clique = uma linha). Item com lote abre "Seleção de Lotes".
const { pagina, limpo, aviso, fecharAviso, esperarCarregar, num } = require('./_apoio');
module.exports = {
  // args: { pagina?, item (descrição exata), vezes = 1, lote? (ex.: '009/25', quantidade = 1) } → { incluidas, avisos: [], linhas: [{n, produto, qtd}] }
  async incluir(t, { pagina: pg, item, vezes = 1, lote, quantidadeLote = 1 }) {
    const p = pagina(t, { pagina: pg });
    const avisos = []; let incluidas = 0;
    for (let k = 0; k < vezes; k++) {
      const c = p.getByPlaceholder('Pesquisar item...').first();
      await c.click(); await c.fill(''); await c.fill(item); await p.waitForTimeout(2500);
      const card = p.locator('.card-item', { hasText: item }).first();
      if (!(await card.count())) throw new Error(`item "${item}" não aparece na pesquisa do PDV`);
      const antes = await p.locator('tbody tr').count();
      await card.click(); await esperarCarregar(p); await p.waitForTimeout(1200);
      if (lote) {
        const dlg = p.getByText('Seleção de Lotes').first();
        if (!(await dlg.count())) throw new Error('a seleção de lote não abriu');
        const lin = p.locator('tr', { hasText: lote }).first();
        const qi = lin.locator('input').last(); await qi.click(); await qi.press('Control+A'); await qi.pressSequentially(String(quantidadeLote), { delay: 120 }); await qi.press('Tab'); await p.waitForTimeout(500);
        await p.getByText('Confirmar', { exact: true }).first().click(); await p.waitForTimeout(1500); await esperarCarregar(p);
      }
      const av = await aviso(p);
      if (av) { avisos.push(av); await fecharAviso(p); }
      const depois = await p.locator('tbody tr').count();
      if (depois > antes) incluidas++;
    }
    const linhas = (await p.locator('tbody tr').allInnerTexts()).map((x) => limpo(x)).map((x) => { const m = /^(\d+)\s+(.*?)\s+\d{6,}.*?\s(\d+)\s+R\$/.exec(x); return { texto: x, n: m && Number(m[1]), produto: m && m[2], qtd: m && Number(m[3]) }; });
    return { incluidas, avisos, linhas };
  },
};
