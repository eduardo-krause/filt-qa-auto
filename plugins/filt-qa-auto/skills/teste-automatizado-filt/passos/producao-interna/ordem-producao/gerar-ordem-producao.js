// Tela: Processos › Produção Interna › Ordem de Produção (/producao-interna/ordem-producao/form)
const ap = require('./_apoio');

module.exports = {
  // Abre uma ordem NOVA, preenche o card Gerenciamento e clica Gerar (não salva).
  // args: { setor, item, quantidade (null/'' = não digita), casas = 0, local, dataInicial = hoje, dataFinal = hoje+1, gerar = true, itemOpcao?, setorOpcao?, localOpcao? }
  // → { natureza, quantidadeNaTela, materiasPrimas: [{codigo, descricao, composicao, baixar, saldo...}], toasts, dialogos, obrigatorios }
  async gerar(t, { setor, item, quantidade, casas = 0, local, dataInicial, dataFinal, gerar = true, itemOpcao, setorOpcao, localOpcao }) {
    const { p, tela } = t;
    await ap.abrirNova(t);
    const f = p.locator(ap.FORM);
    await tela.autocomplete(p, f.locator('input#setor'), setor, setorOpcao || setor);
    await tela.autocomplete(p, f.locator('input#itemProduzido'), item, itemOpcao || item);
    if (quantidade != null && quantidade !== '') await tela.digitar(p, f.locator('input#quantidade'), tela.qtd(quantidade, casas));
    if (local) await tela.autocomplete(p, f.locator('input#localEstoque'), local, localOpcao || local);
    await tela.data(p, f.locator('input[name=dataInicial]'), dataInicial || ap.dataBr(0));
    await tela.data(p, f.locator('input[name=dataFinal]'), dataFinal || ap.dataBr(1));
    const natureza = await f.locator('input#naturezaOperacaoFilial').inputValue();
    if (gerar) await tela.botao(p, 'Gerar', { noDialogo: false });
    const obrigatorios = (await p.locator(ap.FORM + ' .invalid-feedback, ' + ap.FORM + ' [class*=error-message]').allInnerTexts().catch(() => [])).map(tela.limpo).filter(Boolean);
    return {
      natureza, quantidadeNaTela: await f.locator('input#quantidade').inputValue(), materiasPrimas: gerar ? await ap.lerLinhas(t) : [],
      toasts: await tela.toasts(p), dialogos: await tela.textoDialogos(p), obrigatorios,
    };
  },
};
