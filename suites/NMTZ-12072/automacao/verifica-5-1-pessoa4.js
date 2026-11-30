const g = (t) => t.passos.financeiro.relatorioContasReceber;
module.exports = {
  tarefa: 'NMTZ-12072', titulo: 'Verificação: 5-1/1 pessoa 4 filial 11', at: { url: 'https://erp-homologacao-nmtz-12072.viasoftcloud.com.br', base: 'AT: nmtz-12072' }, dados: {},
  casos: [{ id: 'v-5-1-pessoa4', titulo: '5-1/1 da pessoa 4 com NMTZ-12071 em 27/11', telas: ['Contas a Receber'], async executar(t) {
    const r = await g(t).filtrarRelatorio({ reabrir: true, estabelecimento: 'BARRACA MISSÕES - CD SB', pessoa: 'ADAO ACILIO', moedas: ['NMTZ-12071'], dataCotacao: '27/11/2026', emissao: ['27/11/2026', '27/11/2026'] });
    t.guardar('api', { status: r.api.status, erro: r.api.erro, msg: r.mensagens });
    const tl = await g(t).lerTela();
    const d = tl.grupos.flatMap((x) => x.documentos).filter((x) => x.numero === '5-1/1');
    t.guardar('docs', d.map((x) => ({ valor: x.valorDuplicataTxt, recebido: x.valorRecebidoTxt, saldo: x.saldoCorrigidoTxt, sit: x.situacaoTxt, baixas: x.baixas, moeda: x.moeda })));
    t.guardar('totais', tl.totais);
    t.confere('executou', true, true);
  } }],
};
