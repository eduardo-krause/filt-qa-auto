// Tela: Processos › Financeiro › Recebimento Cartões (/financeiro/recebimento-cartao) — só LÊ a grade (não baixa nada)
const ap = require('./_apoio');

module.exports = {
  // Acertar Cartões › Administradora › Data Vencimento (final antes da inicial) › marca o cartão › Filtrar e lê as linhas da grade na TELA.
  // args: { cartao: 'QA CARTAO A' (descrição ou id), administradora? (padrão: a pessoa do cartão), vencimentoInicial?, vencimentoFinal? ('dd/mm/aaaa'; padrão: ano passado até daqui a 2 anos), dataBaixa? }
  // devolve { cartao, mensagens (toasts/diálogos do Filtrar), linhas: [{ indice (1-based), idDocumento, cartao, tipoCartao, dataVenda, documentoOrigem, nsu, codigoAutorizacao,
  //   vencimento, parcela, valorBruto, percentualTaxaTexto (como a tela mostra), percentualTaxa, valorTaxa, valorLiquido, desconto, acrescimo, linkDocumentoOrigem }] }
  async lerParcelasAcertarCartoes(t, a) {
    const f = await ap.filtrar(t, a);
    return { cartao: f.cartao, mensagens: f.mensagens, linhas: await ap.lerGrade(t) };
  },
};
