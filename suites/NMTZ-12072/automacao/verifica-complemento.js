const g = (t) => t.passos.financeiro.relatorioContasReceber;
const P = 'ADOLFO DE MARTINS';
const EM = { 1: ['01/10/2026','31/10/2026'], 2: ['01/10/2026','31/10/2026'], 3: ['01/10/2026','31/10/2026'], 4: ['01/01/2026','31/12/2026'] };
module.exports = {
  tarefa: 'NMTZ-12072', titulo: 'Verificação: CSV agrupado por Complemento (com e sem moeda)',
  at: { url: 'https://erp-homologacao-nmtz-12072.viasoftcloud.com.br', base: 'AT: nmtz-12072' },
  dados: {},
  casos: [1, 2, 3, 4].map((n) => ({
    id: ['v-sem-moeda-complemento', 'v-com-moeda-complemento', 'v-sem-moeda-pessoa-p2-complemento', 'v-sem-moeda-sicredi-complemento-nomeado'][n - 1],
    titulo: ['Complemento sem moeda (P1)', 'Complemento com Dólar+Libra@02/11 (P1)', 'Complemento sem moeda (P2 41)', 'Complemento sem moeda (SICREDI 8444, complemento com nome)'][n - 1], telas: ['Contas a Receber'],
    async executar(t) {
      const a = { reabrir: true, emissao: EM[n], pessoa: n === 3 ? 'TELMO JOSE' : n === 4 ? 'SICREDI' : P, agrupamento: 'Complemento' };
      if (n === 2) { a.moedas = ['Dólar', 'Libra']; a.dataCotacao = '02/11/2026'; }
      const r = await g(t).filtrarRelatorio(a);
      const j = r.api.json || {};
      const csv = await g(t).baixarCsv({ nome: `v${n}-complemento.csv`, pasta: '/home/ana_cherobim/.claude/historico-validacoes/NMTZ-12072/exports' });
      const tela = await g(t).lerTela();
      const linhas = (csv.texto || '').split(/\r?\n/).filter((l) => l.trim());
      t.guardar('api', { status: r.api.status, qtd: j.quantidade, porComplemento: (j.duplicatasList || []).map((x) => (x.duplicatasPorComplementoList || []).length) });
      t.guardar('tela', { grupos: tela.grupos.length, docs: tela.grupos.reduce((s, x) => s + x.documentos.length, 0) });
      t.guardar('csv', { linhas: linhas.length, amostra: linhas.slice(0, 4) });
      t.confere('tela com documentos', tela.grupos.reduce((s, x) => s + x.documentos.length, 0) > 0, true, { continuar: true });
      t.confere('CSV com linhas de dados', linhas.filter((l) => /^1000;/.test(l)).length > 0, true, { continuar: true });
    },
  })),
};
