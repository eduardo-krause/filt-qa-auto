// Tela: Cadastros › Financeiro › Cartão (/financeiro/cartao/form)
// Cria um cartão novo pela tela (cabeçalho + filiais, com ou sem faixas de taxa por parcelamento) e devolve o que ficou no BANCO.
// args: { descricao, tipo:'CREDITO'|'DEBITO', dias, operadora, administradora, bandeira,
//         filiais:[{ filial:'1000', conta, contaTaxa, contaReceber, taxa?, multiplas?:bool, faixas?:[{de,ate,taxa}] }] }
// devolve { id, status, mensagens, mensagensDeCampo, errosApi, opcoes, banco:{cartao, filiais:[{...,faixas:[...]}]} }
const ap = require('./_apoio');

module.exports = {
  async criarCartao(t, { descricao, tipo = 'CREDITO', dias, operadora, administradora, bandeira, filiais = [] }) {
    const { p, tela } = t;
    await ap.abrirForm(t);
    await tela.digitar(p, p.locator('#descricao'), descricao);
    if (dias !== undefined && dias !== null) await tela.digitar(p, p.locator('#diasRecebimento'), dias);
    if (operadora) await ap.escolher(t, '#operadora', operadora);
    if (administradora) await ap.escolher(t, '#administradora', administradora);
    if (bandeira) await ap.escolher(t, '#bandeira', bandeira);
    await p.getByText(tipo === 'DEBITO' ? 'Débito' : 'Crédito', { exact: true }).last().click();
    await tela.pronto(p, 300);

    for (let k = 0; k < filiais.length; k++) {
      await tela.botao(p, 'Adicionar', { qual: 0 });   // 1º "Adicionar" visível = o de "Dados por Filial" (cabeçalho da seção)
      await tela.pronto(p, 600);
      await ap.preencherFilial(t, k, filiais[k]);
    }

    const opcoes = {
      operadora: await p.locator('#operadora').inputValue(), administradora: await p.locator('#administradora').inputValue(),
      bandeira: await p.locator('#bandeira').inputValue(), filiais: [],
    };
    for (let k = 0; k < filiais.length; k++) {
      opcoes.filiais.push({
        filial: await p.locator('#filial' + k).inputValue(), conta: await p.locator('#portadorRecebimento' + k).inputValue(),
        contaTaxa: await p.locator('#contaContabilTaxaCartao' + k).inputValue(), contaReceber: await p.locator('#contaContabilCartao' + k).inputValue(),
      });
    }

    const s = await ap.salvarCartao(t);
    const cartao = await t.banco.linha('select * from CARTAO where DESCRICAO = ? order by ID_CARTAO desc', [descricao]);
    const id = cartao ? cartao.ID_CARTAO : null;
    const bancoFiliais = id ? await t.banco.consultar('select * from CARTAO_FILIAL where ID_CARTAO = ? order by ID_CARTAO_FILIAL', [id]) : [];
    for (const f of bancoFiliais) {
      f.faixas = await t.banco.consultar('select PARCELA_INICIAL, PARCELA_FINAL, TAXA_CARTAO_PARCELAMENTO from TAXA_CARTAO_PARCELAS where ID_CARTAO_FILIAL = ? order by PARCELA_INICIAL', [f.ID_CARTAO_FILIAL]);
    }
    return { id, status: s.status, mensagens: s.mensagens, mensagensDeCampo: s.mensagensDeCampo, errosApi: s.errosApi, url: s.urlDepois, opcoes, banco: { cartao, filiais: bancoFiliais } };
  },
};
