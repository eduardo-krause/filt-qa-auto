// Tela: Cadastros › Financeiro › Cartão (/financeiro/cartao/form?id=<ID_CARTAO>) — mexe na filial de um cartão EXISTENTE e salva.
// args: { cartao: id, filial: '1000',
//   adicionarFilial?: bool (adiciona a filial ao cartão; pode trazer conta, contaTaxa, contaReceber),
//   multiplas?: bool | undefined (undefined = não mexe no checkbox), taxa?: número (campo Taxa do Cartão),
//   faixas?: [{de,ate,taxa}] (adiciona linhas na ordem; a tela cria a linha com inicial=1: undefined deixa, null/'' apaga o campo, número digita),
//   removerFaixas?: [{de,ate}] (lixeira), limparFaixas?: bool (lixeira em todas as linhas),
//   taxaPadrao?: número (Taxa da linha padrão 999 que a tela cria ao marcar o checkbox; vale para totais de parcelas fora das faixas),
//   ativo?: bool, descricao?, dias?, salvar: true (padrão true; false só edita sem gravar) }
// devolve { salvou, status, mensagens, mensagensDeCampo, painelDeValidacao, errosApi, via, idNaUrl, tela:{faixasAntesDeSalvar} }
// NÃO esconde validação: salvou=false traz os textos exatos que a tela mostrou. Conferir o banco com faixasDoCartao.
const ap = require('./_apoio');

module.exports = {
  async configurarFilialCartao(t, { cartao, filial, adicionarFilial = false, multiplas, taxa, faixas = [], taxaPadrao, removerFaixas = [], limparFaixas = false, ativo, descricao, dias,
    conta, contaTaxa, contaReceber, salvar = true }) {
    const { p, tela } = t;
    await ap.abrirForm(t, cartao);
    if (descricao !== undefined) await tela.digitar(p, p.locator('#descricao'), descricao);
    if (dias !== undefined && dias !== null) await tela.digitar(p, p.locator('#diasRecebimento'), dias);

    let i;
    if (adicionarFilial) {
      const ja = await ap.indiceDaFilial(t, filial);
      if (ja !== null) throw new Error(`a filial ${filial} já está no cartão ${cartao}`);
      i = (await ap.cabecalhosDasFiliais(t)).length;
      await tela.botao(p, 'Adicionar', { qual: 0 });   // 1º "Adicionar" visível = o de "Dados por Filial"
      await tela.pronto(p, 600);
      await ap.preencherFilial(t, i, { filial, conta, contaTaxa, contaReceber });
    } else {
      i = await ap.indiceDaFilial(t, filial);
      if (i === null) throw new Error(`a filial ${filial} não está no cartão ${cartao} (tem: ${(await ap.cabecalhosDasFiliais(t)).join(' | ') || 'nenhuma'})`);
      await ap.expandir(t, i);
    }

    // ordem: checkbox primeiro (muda o que está habilitado), depois grade, taxa simples e ativo
    if (multiplas !== undefined) await ap.setarMultiplas(t, i, !!multiplas);
    if (limparFaixas) {
      let n = (await ap.linhasDeFaixas(t, i)).length;
      while (n > 0) { const l = (await ap.linhasDeFaixas(t, i))[0]; await ap.removerFaixa(t, i, { de: l.de, ate: l.ate }); n--; }
    }
    for (const f of removerFaixas) await ap.removerFaixa(t, i, f);
    for (const f of faixas) await ap.adicionarFaixa(t, i, f);
    if (taxaPadrao !== undefined && taxaPadrao !== null) await ap.definirTaxaPadrao(t, i, taxaPadrao);
    if (taxa !== undefined && taxa !== null) await ap.preencherFilial(t, i, { taxa });
    if (ativo !== undefined) await ap.setarAtivo(t, i, !!ativo);

    const faixasAntesDeSalvar = (await ap.linhasDeFaixas(t, i)).map((l) => l.texto);
    const padraoAntesDeSalvar = await ap.linhaPadrao(t, i, { tooltip: false });
    if (!salvar) return { salvou: false, status: 'nao_salvou (salvar:false)', mensagens: [], mensagensDeCampo: [], painelDeValidacao: await ap.painelDeValidacao(t), errosApi: [], tela: { faixasAntesDeSalvar, padraoAntesDeSalvar } };
    const s = await ap.salvarCartao(t);
    return { salvou: s.status === 'salvo' && !s.errosApi.length, status: s.status, mensagens: s.mensagens, mensagensDeCampo: s.mensagensDeCampo,
      painelDeValidacao: s.painelDeValidacao, errosApi: s.errosApi, via: s.via, idNaUrl: s.idNaUrl, tela: { faixasAntesDeSalvar, padraoAntesDeSalvar } };
  },
};
