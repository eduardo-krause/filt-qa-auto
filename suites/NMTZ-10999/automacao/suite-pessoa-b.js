// DESCARTÁVEL: ajusta a pessoa A (NMTZ-10999) — IE vazia nos complementos 2/3 e inativa o 3.
const P = (t) => t.passos.cadastros.pessoa;
const imp = (t, o) => t.anotar(JSON.stringify(o).slice(0, 2500));
const iesTela = (t) => t.p.locator('p-tabview[id^="dadosAdicionais-"]').evaluateAll((l) => l.map((tv) => ({ ie: (tv.querySelector('input#inscricaoEstadual') || {}).value, tipo: (tv.querySelector('input#tipoPessoa') || {}).value, ind: ((tv.querySelector('p-dropdown#indicadorInscricaoEstadual .p-dropdown-label') || {}).innerText || '').trim(), end: [...tv.querySelectorAll('table tbody tr')].map((r) => r.innerText.replace(/\s+/g, ' ').slice(0, 60)) })));
module.exports = {
  tarefa: 'NMTZ-10999', titulo: 'Ajustar pessoa A', at: { url: 'https://erp-homologacao-nmtz-10999.viasoftcloud.com.br', base: 'AT: nmtz-10999' }, dados: {},
  casos: [{
    id: 'PB', titulo: 'ajustar pessoa A', origem: 'preparo CT05/14', telas: ['Pessoa'], esperado: 'ajustada',
    async executar(t) {
      const id = Number(process.env.PA_ID);
      imp(t, await P(t).abrirPessoa({ id }));
      imp(t, { antes: await iesTela(t) });
      for (const n of [2, 3]) imp(t, await P(t).editarComplementoProdutorRural({ complemento: n, indicador: process.env.PA_IND || 'Não Contribuinte' }));
      imp(t, { depoisIndicador: await iesTela(t) });
      if (process.env.PA_INATIVAR) imp(t, await P(t).inativarComplemento({ complemento: Number(process.env.PA_INATIVAR) }));
      imp(t, { depoisInativar: await iesTela(t) });
      t.confere('montado', true, true);
      if (!process.env.PA_SALVAR) return;
      imp(t, await P(t).salvarPessoa({}));
    },
  }],
};
