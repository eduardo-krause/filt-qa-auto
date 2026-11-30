const R = (t) => t.passos.vendas.relatorioClientes;
const imp = (t, o) => t.anotar(JSON.stringify(o).slice(0, 600));
const base = { limpar: true, endereco: 'Todos', tipoPessoa: 'Ambos', ordenar: 'Código', inativo: 0 };
module.exports = {
  tarefa: 'NMTZ-10999', titulo: 'investigação máscara dia/mês',
  at: { url: 'https://erp-homologacao-nmtz-10999.viasoftcloud.com.br', base: 'AT: nmtz-10999' }, dados: {},
  casos: [{ id: 'M1', titulo: 'sequência de filtros com dia/mês', origem: 'investigação', telas: ['Clientes'], esperado: 'valores digitados = valores enviados',
    async executar(t) {
      const p5 = ['TESTE NMTZ-10999 A', 'JOÃO ECKEL', 'Ademir Aduce Pereira'];
      for (const [i, a] of [
        { pessoas: p5, diaMesInicial: '01/02' },
        { pessoas: p5, diaMesInicial: '', diaMesFinal: '01/02' },
        { pessoas: p5, diaMesInicial: '01/02', diaMesFinal: '31/03' },
        { pessoas: p5, diaMesInicial: '14/01', diaMesFinal: '14/01' },
        { limpar: false, diaMesInicial: '20/01' },
      ].entries()) {
        const f = await R(t).filtrarRelatorioClientes({ ...base, ...a });
        const l = await R(t).lerResultadoRelatorioClientes();
        imp(t, { i, pedido: [a.diaMesInicial, a.diaMesFinal], enviado: f.enviado && [f.enviado.diaMesAniversarioInicial, f.enviado.diaMesAniversarioFinal], status: f.api && f.api.status, ids: l.clientes.map((c) => c.id), semChamada: f.semChamada });
      }
      t.confere('rodou', 1, 1);
    } }],
};
