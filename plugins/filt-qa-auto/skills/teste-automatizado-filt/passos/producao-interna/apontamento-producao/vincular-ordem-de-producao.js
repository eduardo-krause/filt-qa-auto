// Tela: Processos › Produção Interna › Apontamento de Produção — card Vincular ordem de produção: campo Ordem de produção + Buscar
const ap = require('./_apoio');

module.exports = {
  // Abre um apontamento NOVO (novo: false = usa a tela aberta), informa a ordem e clica Buscar.
  // via: 'lista' = digita o número e escolhe a opção da lista; 'digitar' = só digita o número (não escolhe da lista).
  // buscar: false = não clica Buscar.
  // → { valorCampo, toasts (avisos logo depois do Buscar), dataEmissao, quantidadePlanejada, campos (ver lerCampos) }
  async vincularOrdem(t, { ordem, via = 'lista', buscar = true, novo = true }) {
    const { p, tela } = t;
    if (novo) await ap.abrirNovo(t);
    const o = p.locator('input#ordemProducao');
    await o.click(); await p.keyboard.press('Control+A'); await p.keyboard.press('Backspace');
    await p.keyboard.type(String(ordem), { delay: 40 }); await tela.pronto(p, 700);
    if (via === 'lista') {
      const op = p.locator('.p-autocomplete-panel:visible li').filter({ hasText: new RegExp('^\\s*' + ordem + '\\s*(\\d{2}/\\d{2}/\\d{4}(\\s*\\S.*)?)?\\s*$') }).first();
      await op.waitFor({ timeout: 8000 }).catch(() => {});
      if (!(await op.count())) throw new Error(`a ordem ${ordem} não aparece na lista do campo Ordem de produção (opções: ${(await p.locator('.p-autocomplete-panel:visible li').allInnerTexts()).map(tela.limpo).join(' | ') || 'nenhuma'})`);
      await op.click(); await tela.pronto(p, 400);
    }
    let toasts = [];
    if (buscar) {
      await tela.fecharToasts(p).catch(() => {});
      await tela.botao(p, 'Buscar', { noDialogo: false });
      toasts = await ap.juntarAvisos(t, 2500);
      await tela.pronto(p, 600);
    }
    const card = await ap.lerCardVinculo(t);
    return { valorCampo: await o.inputValue(), toasts, dataEmissao: card.dataEmissao, quantidadePlanejada: card.quantidadePlanejada, campos: await ap.lerCampos(t) };
  },
};
