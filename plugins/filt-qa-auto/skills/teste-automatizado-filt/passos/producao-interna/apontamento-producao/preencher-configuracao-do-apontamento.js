// Tela: Processos › Produção Interna › Apontamento de Produção — card Configuração (Setor, Natureza, Item, Local, Quantidade, Data)
const ap = require('./_apoio');

module.exports = {
  // Preenche só o que vier em args, na tela aberta (campo desabilitado é recusado com erro claro — não força).
  // args: { setor, natureza, item, local, quantidade, casas = 0, data }
  // → { campos (ver lerCampos) }
  async preencherConfiguracao(t, { setor, natureza, item, local, quantidade, casas = 0, data }) {
    const { p, tela } = t; const f = p.locator(ap.FORM);
    const auto = async (id, texto) => {
      if (!(await f.locator('input#' + id).isEnabled())) throw new Error(`o campo ${id} está desabilitado: não dá para preencher "${texto}"`);
      await tela.autocomplete(p, f.locator('input#' + id), texto, texto);
    };
    if (setor) await auto('setor', setor);
    if (natureza) await auto('naturezaOperacaoFilial', natureza);
    if (item) await auto('itemProduzido', item);
    if (local) await auto('localEstoque', local);
    if (quantidade != null && quantidade !== '') {
      if (!(await p.locator(ap.QTD).isEnabled())) throw new Error('o campo Quantidade produzida está desabilitado');
      // as casas da máscara do campo são lidas da tela (digita 1 e vê quantas casas aparecem); se diferirem das do item, anota (ATENÇÃO) e digita pelas casas reais do campo
      await tela.digitar(p, p.locator(ap.QTD), '1', { tab: false });
      const casasCampo = (((await p.locator(ap.QTD).inputValue()).split(',')[1]) || '').length;
      if (casasCampo !== casas) t.anotar(`ATENÇÃO: o campo Quantidade produzida do Apontamento tem máscara de ${casasCampo} casa(s) decimal(is) e o item produzido espera ${casas}`);
      await tela.digitar(p, p.locator(ap.QTD), tela.qtd(quantidade, casasCampo));
    }
    if (data) {
      if (!(await p.locator(ap.DATA).isEnabled())) throw new Error('o campo Data está desabilitado');
      await tela.data(p, p.locator(ap.DATA), data);
    }
    return { campos: await ap.lerCampos(t) };
  },
};
