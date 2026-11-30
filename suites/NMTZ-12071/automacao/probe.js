const fs = require('fs');
const SAIDA = '/home/ana_cherobim/.claude/historico-validacoes/NMTZ-12071/automacao/explora-saida';
const g = (t) => t.passos.financeiro.relatorioContasPagar;
module.exports = {
  tarefa: 'NMTZ-12071', titulo: 'sonda dos dados do AT',
  at: { url: 'https://erp-homologacao-nmtz-12071.viasoftcloud.com.br', base: 'AGROGARRA  24-09' },
  dados: {},
  casos: [
    { id: 'sonda-dolar-09-11', titulo: 'sonda dólar e euro em 09/11', telas: ['Contas a Pagar'], async executar(t) {
      const r = await g(t).filtrarRelatorio({ reabrir: true, entrada: ['01/09/2026', '28/11/2026'], moedas: ['Dólar', 'Euro'], dataCotacao: '09/11/2026', agrupamento: 'Pessoa' });
      const tela = await g(t).lerTela();
      fs.writeFileSync(SAIDA + '/sonda.json', JSON.stringify({ r: { ...r, api: { ...r.api, json: undefined } }, tela }, null, 1));
      t.guardar('r', { status: r.api.status, toasts: r.toasts, msgs: r.mensagens });
      t.confere('api 200', r.api.status, 200);
    } },
  ],
};
