// Tela: Processos › PDV › Abrir PDV (/pdv) › "Acessar PDV" da linha do caixa → /ponto-de-venda/app/venda
const { pagina, corpo, aviso, BASE_PDV } = require('./_apoio');
module.exports = {
  // args: { pagina?, caixa: 'CAIXA - STG' } → { url, aviso }. Se o estabelecimento logado não for o do caixa, a lista vem vazia: avisa.
  async abrir(t, { pagina: pg, caixa }) {
    const p = pagina(t, { pagina: pg });
    await t.tela.abrir(p, '/pdv');
    await p.waitForTimeout(2500);
    const linha = p.locator('tr', { hasText: caixa }).first();
    await linha.waitFor({ timeout: 20000 }).catch(() => {});
    if (!(await linha.count())) throw new Error(`caixa "${caixa}" não aparece em /pdv (estabelecimento logado errado?)`);
    await linha.getByText('Acessar PDV').first().click();
    await p.waitForURL('**' + BASE_PDV + '/venda', { timeout: 30000 }).catch(() => {});
    await p.waitForTimeout(2500);
    return { url: p.url(), aviso: await aviso(p) };
  },
};
