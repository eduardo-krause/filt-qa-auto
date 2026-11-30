// Exploração (sem gravar): o que a modal mostra para item já compartilhado com a 1001. NMTZ-12472
module.exports = {
  tarefa: 'NMTZ-12472',
  titulo: 'Exploração modal',
  at: { url: 'https://erp-homologacao-nmtz-12472.viasoftcloud.com.br', base: 'frei nito' },
  dados: {},
  casos: [
    {
      id: 'X1', titulo: 'modal para item compartilhado e para item só da 1000', telas: ['Item'], esperado: 'só observar',
      async executar(t) {
        const top = (await t.p.locator('.toolbar-btn-empresa').first().innerText()).replace(/\s+/g, ' ');
        t.anotar('filial no topo: ' + top);
        for (const d of ['INOCULANTE VIVABIO AZOFLEX 1,5 LITROS', 'ISQUEIRO', 'QA12472 BASE COMPLETO']) {
          const r = await t.passos.cadastros.item.digitarDescricaoELerSugestoes({ descricao: d, acao: 'cancelar' });
          t.anotar(d + ' => ' + JSON.stringify(r.linhas) + ' apareceu=' + r.apareceu);
        }
        t.confere('exploração concluída', true, true);
      },
    },
  ],
};
