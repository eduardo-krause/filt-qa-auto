// Tela: Processos › Produção Interna › Apontamento de Produção — botão Carregar do card Configuração
const ap = require('./_apoio');

module.exports = {
  // Clica Carregar (quantidade/data, se vierem, são digitadas antes). → { toasts, formula, materiasPrimas, itemProduzido }
  async carregar(t, { quantidade, casas = 0, data } = {}) {
    const { p, tela } = t;
    if (quantidade != null && quantidade !== '') await tela.digitar(p, p.locator(ap.QTD), tela.qtd(quantidade, casas));
    if (data) await tela.data(p, p.locator(ap.DATA), data);
    await tela.fecharToasts(p).catch(() => {});
    await tela.botao(p, 'Carregar', { noDialogo: false });
    const toasts = await ap.juntarAvisos(t, 1800);
    await tela.pronto(p, 800);
    const mp = await ap.lerMP(t);
    return { toasts, formula: mp.formula, materiasPrimas: mp.linhas, itemProduzido: await p.locator('table.tabela-itens tbody tr').first().innerText().then((x) => tela.limpo(x)).catch(() => null) };
  },
};
