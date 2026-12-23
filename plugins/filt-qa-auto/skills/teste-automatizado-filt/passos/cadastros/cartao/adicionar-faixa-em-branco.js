// Tela: Cadastros › Financeiro › Cartão (/financeiro/cartao/form?id=<ID_CARTAO>) — abre o cartão, lê a linha padrão, clica em Adicionar (sem preencher nem salvar) e lê de novo.
// args: { cartao: id, filial: '1000' }
// devolve { padraoAntes, padraoDepois, linhasAntes:[{de,ate,taxa,texto}], linhasDepois, novaLinha ({de,ate,taxa,texto,_vals} | null), mensagens, errosApi }
// Não salva nada: ao sair da tela a alteração é descartada. Não esconde nada: devolve o que a tela mostrou.
const ap = require('./_apoio');

module.exports = {
  async adicionarFaixaEmBranco(t, { cartao, filial }) {
    const { p, tela } = t;
    await ap.abrirForm(t, cartao);
    const i = await ap.indiceDaFilial(t, filial);
    if (i === null) throw new Error(`a filial ${filial} não está no cartão ${cartao}`);
    await ap.expandir(t, i);
    const padraoAntes = await ap.linhaPadrao(t, i, { tooltip: false });
    const linhasAntes = await ap.linhasDeFaixas(t, i);
    await tela.botao(p, 'Adicionar', { escopo: ap.tabFilial(t, i) });
    await tela.pronto(p, 800);
    const padraoDepois = await ap.linhaPadrao(t, i, { tooltip: false });
    const linhasDepois = await ap.linhasDeFaixas(t, i);
    return { padraoAntes, padraoDepois, linhasAntes, linhasDepois, novaLinha: linhasDepois.length > linhasAntes.length ? linhasDepois[linhasDepois.length - 1] : null,
      mensagens: await tela.toasts(p), errosApi: [] };
  },
};
