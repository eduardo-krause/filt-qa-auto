// Tela: PDV › Histórico de cupom (/ponto-de-venda/app/historico-cupom)
const { pagina, limpo } = require('./_apoio');
module.exports = {
  // args: { pagina? } → { cupons: [{ texto }] } (filtro padrão da tela; "Nenhum cupom encontrado" → [])
  async historicoCupom(t, { pagina: pg }) {
    const p = pagina(t, { pagina: pg });
    await p.locator('.menu-item:has(img[alt="Histórico de cupom"])').first().click(); await p.waitForTimeout(2000);
    await p.getByText('Pesquisar').first().click(); await p.waitForTimeout(3000);
    const linhas = (await p.locator('tbody tr').allInnerTexts()).map(limpo).filter((x) => x && !/Nenhum cupom/.test(x));
    return { cupons: linhas.map((texto) => ({ texto })) };
  },
};
