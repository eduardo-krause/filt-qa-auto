// Tela: Processos › Produção Interna › Apontamento de Produção — só lê o formulário aberto (não clica em nada)
const ap = require('./_apoio');

module.exports = {
  // → { cards: [{ titulo, topo }] (ordem na tela), botaoBuscar: { visivel, habilitado }, dataEmissao, quantidadePlanejada (texto como na tela; null = não aparece),
  //     campos: { ordem, setor, natureza, item, local, quantidade, data } (cada um { valor, habilitado, link }), botaoCarregar: { habilitado }, botaoSalvar: { habilitado } }
  async lerCardVincularOrdem(t) {
    const { p } = t;
    const card = await ap.lerCardVinculo(t);
    const b = p.locator('button#buscarOrdemProducao'); const c = p.locator('form#form button:has-text("Carregar")').first(); const s = p.locator('button[title=Salvar]').first();
    return {
      cards: await ap.lerCards(t),
      botaoBuscar: { visivel: await b.isVisible().catch(() => false), habilitado: await b.isEnabled().catch(() => false) },
      dataEmissao: card.dataEmissao, quantidadePlanejada: card.quantidadePlanejada, linhasDoCard: card.linhas,
      campos: await ap.lerCampos(t),
      botaoCarregar: { habilitado: await c.isEnabled().catch(() => false) }, botaoSalvar: { habilitado: await s.isEnabled().catch(() => false) },
    };
  },
};
