// Tela: Processos › Produção Interna › Apontamento de Produção — digitar texto no campo Ordem de produção (sem Buscar)
const ap = require('./_apoio');

module.exports = {
  // Abre apontamento novo (novo: false = usa a tela aberta) e digita o texto no campo. → { digitado, valorCampo }
  async digitarNoCampoOrdem(t, { texto, novo = true }) {
    const { p, tela } = t;
    if (novo) await ap.abrirNovo(t);
    const o = p.locator('input#ordemProducao');
    await o.click(); await p.keyboard.press('Control+A'); await p.keyboard.press('Backspace');
    await p.keyboard.type(String(texto), { delay: 50 }); await tela.pronto(p, 600);
    return { digitado: String(texto), valorCampo: await o.inputValue() };
  },
};
