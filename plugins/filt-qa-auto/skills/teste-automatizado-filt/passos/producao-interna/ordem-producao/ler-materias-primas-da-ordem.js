// Tela: Processos › Produção Interna › Ordem de Produção — subcard Matérias-primas do formulário aberto
const ap = require('./_apoio');

module.exports = {
  // Lê as linhas da tabela (números já convertidos). abrir: { id } abre form?id antes de ler.
  // → [{ codigo, descricao, itemFilial, unidade, local, composicao, baixar (Quantidade à baixar), custoMedio, custoTotal, saldo }]
  async lerMateriasPrimas(t, { id } = {}) {
    if (id) await ap.abrirForm(t, id);
    return ap.lerLinhas(t);
  },
};
