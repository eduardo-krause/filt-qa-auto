// Suíte mínima só para a primeira execução dos passos novos de item (NMTZ-12472).
module.exports = {
  tarefa: 'NMTZ-12472',
  titulo: 'Teste dos passos de Item (sugestão de descrição)',
  at: { url: 'https://erp-homologacao-nmtz-12472.viasoftcloud.com.br', base: 'frei nito' },
  dados: { itemNaoCompartilhado: 'TERMOSTATO' },
  casos: [
    {
      id: 'P1', titulo: 'digitar-descricao-e-ler-sugestoes', telas: ['Item'], esperado: 'modal abre com a linha TERMOSTATO',
      async executar(t) {
        const r = await t.passos.cadastros.item.digitarDescricaoELerSugestoes({ descricao: t.dados.itemNaoCompartilhado, acao: 'cancelar' });
        t.anotar('P1 ' + JSON.stringify(r));
        t.confere('modal apareceu', r.apareceu, true);
        t.confere('lista tem o item', r.linhas.map((l) => l.item), [t.dados.itemNaoCompartilhado]);
        t.confere('Cancelar fechou a modal', r.fechouDepois, true);
      },
    },
    {
      id: 'P2', titulo: 'utilizar-sugestao-de-item', telas: ['Item'], esperado: 'campos preenchidos',
      async executar(t) {
        const r = await t.passos.cadastros.item.utilizarSugestaoDeItem({ descricao: t.dados.itemNaoCompartilhado });
        t.anotar('P2 ' + JSON.stringify(r));
        t.confere('modal fechou', r.modalFechou, true);
        t.confere('descrição ficou', r.campos.descricao, t.dados.itemNaoCompartilhado);
      },
    },
    {
      id: 'P3', titulo: 'salvar-item-com-grupo-e-local', telas: ['Item'], esperado: 'ITEM novo na filial 1001',
      async executar(t) {
        await t.passos.cadastros.item.utilizarSugestaoDeItem({ descricao: t.dados.itemNaoCompartilhado });
        const r = await t.passos.cadastros.item.salvarItemComGrupoELocal({ descricao: t.dados.itemNaoCompartilhado, grupos: ['DESPESAS GERAIS', 'DESPESAS GERAIS', 'MANUTENÇÃO DE VEÍCULOS'], localEntrada: 'FILIAL FREI BRUNO', localSaida: 'FILIAL FREI BRUNO', idFilial: 3 });
        t.anotar('P3 ' + JSON.stringify(r));
        t.confere('gravou item na filial 3', !!r.item, true);
      },
    },
    {
      id: 'P4', titulo: 'ler-ids-do-item-na-tela', telas: ['Item'], esperado: 'IDs lidos', depende: undefined,
      async executar(t) {
        await t.passos.cadastros.item.utilizarSugestaoDeItem({ descricao: t.dados.itemNaoCompartilhado });
        const r = await t.passos.cadastros.item.lerIdsDoItemNaTela({});
        t.anotar('P4 ' + JSON.stringify(r));
        t.confere('chaves devolvidas', Object.keys(r).includes('vazios'), true);
      },
    },
  ],
};
