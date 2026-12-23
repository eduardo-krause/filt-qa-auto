// Tela: PDV › Pré-venda — marca a linha e Faturar (Shift+Enter) → abre a Venda com os itens da pré-venda
const { pagina, esperarCarregar, aviso, fecharAviso } = require('./_apoio');
module.exports = {
  // args: { pagina?, numero } → { url, aviso, linhas }
  async faturarPreVenda(t, { pagina: pg, numero }) {
    const p = pagina(t, { pagina: pg });
    if (!/pre-venda/.test(p.url())) { await p.locator('.menu-item:has(img[alt="Pré-venda"])').first().click(); await p.waitForTimeout(2500); }
    const linha = p.locator('tr', { hasText: String(numero) }).first();
    await linha.locator('input[type=checkbox], .p-checkbox').first().click().catch(async () => { await linha.click(); });
    await p.keyboard.press('Shift+Enter'); await p.waitForTimeout(3500); await esperarCarregar(p);
    const av = await aviso(p); if (av) await fecharAviso(p);
    const linhas = (await p.locator('tbody tr').allInnerTexts()).map((x) => x.replace(/\s+/g, ' ').trim());
    return { url: p.url(), aviso: av, linhas };
  },
};
