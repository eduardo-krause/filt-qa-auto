// Tela: PDV › Consultar item (/ponto-de-venda/app/consulta-item) — tabela "Saldos de Estoque": Local de estoque | Físico | Disponível | A Entregar | A Receber
const { pagina, limpo, num, BASE_PDV } = require('./_apoio');
module.exports = {
  // args: { pagina?, item (descrição exata) } → { saldos: [{ local, fisico, disponivel, aEntregar, aReceber }] }
  async consultarItem(t, { pagina: pg, item }) {
    const p = pagina(t, { pagina: pg });
    await p.locator('.menu-item:has(img[alt="Consultar item"])').first().click(); await p.waitForTimeout(2000);
    await p.locator('input[placeholder*="esquise Item"]').first().fill(item); await p.waitForTimeout(3000);
    await p.getByText(item, { exact: false }).first().click(); await p.waitForTimeout(3000);
    const linhas = await p.locator('table').filter({ hasText: 'Local de estoque' }).locator('tbody tr').allInnerTexts();
    const saldos = linhas.map((x) => x.split('\t').map(limpo).filter((v) => v !== '')).filter((c) => c.length >= 5 && /\D/.test(c[0]))
      .map((c) => ({ local: c[0], fisico: num(c[1]), disponivel: num(c[2]), aEntregar: num(c[3]), aReceber: num(c[4]) }));
    return { saldos, linhas: linhas.map(limpo) };
  },
};
