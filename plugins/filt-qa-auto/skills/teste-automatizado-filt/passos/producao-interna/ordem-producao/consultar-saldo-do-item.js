// Tela: Processos › Produção Interna › Ordem de Produção — leitura do saldo no BANCO (ESTOQUE_SALDO), sem tela
const ap = require('./_apoio');

module.exports = {
  // Saldo atual do item no local e tipo de saldo: SALDO_FINAL da última linha (DATA_SALDO desc, ID desc); 0 se não há linha.
  // args: { itemFilial, local, tipo, filial = 1 } → número
  async saldoDoItem(t, args) { return ap.saldoAtual(t, args); },
};
