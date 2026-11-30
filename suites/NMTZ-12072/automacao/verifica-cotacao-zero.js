const g = (t) => t.passos.financeiro.relatorioContasReceber;
const casos = [
  ['v-e-libra-hoje', 'E (4-1/1, £100) Libra, Data de Cotação = hoje', { pessoa: 'ADOLFO DE MARTINS', moedas: ['Libra'], emissao: ['01/10/2026', '31/10/2026'] }],
  ['v-dolar-hoje', 'Dólar sem data (cotação de hoje existe)', { pessoa: 'ADOLFO DE MARTINS', moedas: ['Dólar'], emissao: ['01/10/2026', '31/10/2026'] }],
  ['v-e-libra-0211', 'E Libra em 02/11', { pessoa: 'ADOLFO DE MARTINS', moedas: ['Libra'], dataCotacao: '02/11/2026', emissao: ['01/10/2026', '31/10/2026'] }],
  ['v-e-libra-1011', 'E Libra em 10/11 (entre 09/11 e 11/11)', { pessoa: 'ADOLFO DE MARTINS', moedas: ['Libra'], dataCotacao: '10/11/2026', emissao: ['01/10/2026', '31/10/2026'] }],
  ['v-e-libra-1410', 'E Libra em 14/10 (antes da emissão, sem cotação)', { pessoa: 'ADOLFO DE MARTINS', moedas: ['Libra'], dataCotacao: '14/10/2026', emissao: ['01/10/2026', '31/10/2026'] }],
];
module.exports = {
  tarefa: 'NMTZ-12072', titulo: 'Verificação: 4-1/1 com cotação zerada', at: { url: 'https://erp-homologacao-nmtz-12072.viasoftcloud.com.br', base: 'AT: nmtz-12072' }, dados: {},
  casos: casos.map(([id, titulo, a]) => ({ id, titulo, telas: ['Contas a Receber'], async executar(t) {
    const r = await g(t).filtrarRelatorio({ reabrir: true, ...a });
    const j = r.api.json || {};
    const docs = []; for (const x of j.duplicatasList || []) for (const c of x.duplicatasPorComplementoList || []) for (const d of c.duplicatasList || c.documentos || []) docs.push(d);
    t.guardar('extra', { msg: r.mensagens, inv: r.invalidos, dlg: r.dialogos, prev: r.preenchido, chamadas: r.chamadas });
    t.guardar('api', { status: r.api.status, erro: r.api.erro, qtd: j.quantidade, toasts: r.toasts, doc: docs.filter((d) => /4-1\/1/.test(JSON.stringify(d))).map((d) => JSON.stringify(d).slice(0, 900)) });
    const tl = await g(t).lerTela(); t.guardar('tela', JSON.stringify(tl).slice(0, 1500));
    t.confere('executou', true, true);
  } })),
};
