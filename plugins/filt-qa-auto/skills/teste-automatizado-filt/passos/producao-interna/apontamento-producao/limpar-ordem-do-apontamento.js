// Tela: Processos › Produção Interna › Apontamento de Produção — limpar o campo Ordem de produção (apontamento ainda não salvo)
const ap = require('./_apoio');

module.exports = {
  // Apaga o texto do campo (Ctrl+A, Backspace) e sai dele (Tab). → { valorCampo, campos, cards (títulos), materiasPrimas (o que ficou no card Produção), cardVinculo }
  async limparOrdem(t) {
    const { p, tela } = t;
    const o = p.locator('input#ordemProducao');
    await o.click(); await p.keyboard.press('Control+A'); await p.keyboard.press('Backspace'); await p.keyboard.press('Tab');
    await tela.pronto(p, 900);
    const card = await ap.lerCardVinculo(t);
    return { valorCampo: await o.inputValue(), campos: await ap.lerCampos(t), dataEmissao: card.dataEmissao, quantidadePlanejada: card.quantidadePlanejada, materiasPrimas: (await ap.lerMP(t)).linhas };
  },
};
