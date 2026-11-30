// Suíte DESCARTÁVEL para testar os passos de passos/vendas/relatorio-clientes e passos/geral/menu
const PASTA = require('path').join(__dirname, 'arquivos', 'teste-passos');
const R = (t) => t.passos.vendas.relatorioClientes;
const imp = (t, o) => t.anotar(JSON.stringify(o).slice(0, 3500));
module.exports = {
  tarefa: 'NMTZ-10999', titulo: 'Teste dos passos do relatório de clientes',
  at: { url: 'https://erp-homologacao-nmtz-10999.viasoftcloud.com.br', base: 'AT: nmtz-10999' },
  dados: {},
  casos: [
    { id: 'A', titulo: 'abrir', origem: 'passos', telas: ['Clientes'], esperado: 'estado inicial',
      async executar(t) { const r = await R(t).abrirRelatorioClientes(); imp(t, r); t.confere('rota', r.url, /relatorios\/clientes/); } },
    { id: 'B', titulo: 'filtrar+ler PF 4595', origem: 'passos', telas: ['Clientes'], esperado: 'um cliente',
      async executar(t) {
        const f = await R(t).filtrarRelatorioClientes({ limpar: true, pessoas: ['JOÃO ECKEL'] }); imp(t, f);
        const l = await R(t).lerResultadoRelatorioClientes(); imp(t, l);
        t.confere('1 cliente', l.total, 1); t.confere('id', l.clientes[0].id, 4595);
        imp(t, await R(t).lerFiltroRelatorioClientes());
      } },
    { id: 'C', titulo: 'estilos', origem: 'passos', telas: ['Clientes'], esperado: 'estilos',
      async executar(t) {
        await R(t).filtrarRelatorioClientes({ limpar: true, pessoas: ['JOÃO ECKEL'] });
        const e = await R(t).lerEstilosRelatorioClientes(); imp(t, e); t.confere('tem estilo', typeof e.linhaEndereco.fundoAntes, 'string');
      } },
    { id: 'D', titulo: 'pdf', origem: 'passos', telas: ['Clientes'], esperado: 'pdf',
      async executar(t) {
        await R(t).filtrarRelatorioClientes({ limpar: true, pessoas: ['JOÃO ECKEL'] });
        const r = await R(t).baixarPdfRelatorioClientes({ pasta: PASTA }); imp(t, r); t.confere('baixou', !!r.arquivo, true);
      } },
    { id: 'E', titulo: 'xlsx', origem: 'passos', telas: ['Clientes'], esperado: 'xlsx',
      async executar(t) {
        await R(t).filtrarRelatorioClientes({ limpar: true, pessoas: ['JOÃO ECKEL'] });
        const r = await R(t).baixarXlsxRelatorioClientes({ pasta: PASTA }); imp(t, r); t.confere('baixou', !!r.arquivo, true);
      } },
    { id: 'F', titulo: 'menu', origem: 'passos', telas: ['Clientes'], esperado: 'menu',
      async executar(t) {
        const r = await t.passos.geral.menu.lerMenuRelatorios({ grupoProcurar: 'Vendas', linkProcurar: 'Carteira de Clientes' }); imp(t, { ordem: r.ordem, procurado: r.procurado, rotas: r.rotas, vendas: (r.grupos.find((g) => g.nome === 'Vendas') || {}).links });
        t.confere('Clientes antes de Fiscal', r.ordem.indexOf('Clientes') < r.ordem.indexOf('Fiscal'), true);
      } },
    { id: 'G', titulo: 'filtros variados', origem: 'passos', telas: ['Clientes'], esperado: 'filtros',
      async executar(t) {
        const f = await R(t).filtrarRelatorioClientes({ limpar: true, pessoas: ['GERSON MATEUS GULICZ'], endereco: 'Alternativo', tipoPessoa: 'Física', inativo: 2, ordenar: 'Código', exibir: { 'Data aniversário': true, 'Telefone': false }, diaMesInicial: '05/07', diaMesFinal: '05/07' }); imp(t, f);
        imp(t, await R(t).lerFiltroRelatorioClientes());
        t.confere('status', f.api.status, 200);
      } },
    { id: 'H', titulo: 'validação sem Exibir', origem: 'passos', telas: ['Clientes'], esperado: 'barra',
      async executar(t) {
        const ex = {}; for (const k of ['CPF/CNPJ', 'Data aniversário', 'Endereço', 'Cidade', 'UF', 'Inscrição estadual', 'Telefone', 'Tipo de pessoa', 'Coordenadas geográficas']) ex[k] = false;
        const f = await R(t).filtrarRelatorioClientes({ limpar: true, pessoas: ['JOÃO ECKEL'], exibir: ex }); imp(t, f);
        t.confere('chamou ou barrou (registrado)', typeof f.semChamada, 'boolean');
      } },
  ],
};
