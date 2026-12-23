// Tela: Processos › Produção Interna › Ordem de Produção — alterar a Quantidade no card Gerenciamento (formulário já em edição ou novo)
const ap = require('./_apoio');

module.exports = {
  // Digita a nova Quantidade (+ Tab). gerar: true clica Gerar em seguida (o Salvar da tela pede Gerar quando a quantidade muda).
  // → { quantidadeNaTela, materiasPrimas (lidas logo depois), toasts }
  async alterarQuantidade(t, { quantidade, casas = 0, gerar = false }) {
    const { p, tela } = t;
    await tela.digitar(p, p.locator(ap.FORM + ' input#quantidade'), tela.qtd(quantidade, casas));
    await tela.pronto(p, 800);
    if (gerar) await tela.botao(p, 'Gerar', { noDialogo: false });
    return { quantidadeNaTela: await p.locator(ap.FORM + ' input#quantidade').inputValue(), materiasPrimas: await ap.lerLinhas(t), toasts: await tela.toasts(p) };
  },
};
