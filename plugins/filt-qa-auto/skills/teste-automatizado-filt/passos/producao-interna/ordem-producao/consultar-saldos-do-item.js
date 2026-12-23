// Tela: Processos › Produção Interna › Ordem de Produção — leitura de todos os saldos do item no BANCO
const ap = require('./_apoio');

module.exports = {
  // Última linha de cada local/tipo de saldo do item. args: { itemFilial, filial = 1 } → { 'local/tipo': saldo }
  async saldosDoItem(t, args) { return ap.saldosDoItem(t, args); },
};
