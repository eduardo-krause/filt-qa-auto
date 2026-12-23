// Tela: Processos › Produção Interna › Apontamento de Produção — abrir um apontamento salvo (form?id=)
const ap = require('./_apoio');

module.exports = {
  // → { campos (ver lerCampos), botaoSalvar: { habilitado }, botaoBuscar, dataEmissao, quantidadePlanejada, formula, materiasPrimas }
  async reabrir(t, { id }) {
    const { p } = t;
    await ap.abrirForm(t, id);
    const card = await ap.lerCardVinculo(t);
    const mp = await ap.lerMP(t);
    return {
      campos: await ap.lerCampos(t), dataEmissao: card.dataEmissao, quantidadePlanejada: card.quantidadePlanejada,
      botaoSalvar: { habilitado: await p.locator('button[title=Salvar]').first().isEnabled().catch(() => false) },
      botaoBuscar: { habilitado: await p.locator('button#buscarOrdemProducao').isEnabled().catch(() => false) },
      formula: mp.formula, materiasPrimas: mp.linhas,
    };
  },
};
