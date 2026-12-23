// Tela: Processos › Produção Interna › Apontamento de Produção — subseção Matérias-primas do card Produção (só lê)
const ap = require('./_apoio');

module.exports = {
  // abrir: { id } abre form?id antes de ler.
  // → { formula: { nome, tipo } | null, linhas: [{ codigo, descricao, itemFilial, unidade, local, localHabilitado, perdas, composicao, baixar, totalBaixar, custo, custoTotal, saldo1, saldo2 }], cabecalhos, itemProduzido (texto) }
  async lerMateriasPrimas(t, { id } = {}) {
    if (id) await ap.abrirForm(t, id);
    const r = await ap.lerMP(t);
    r.itemProduzido = await t.p.locator('table.tabela-itens tbody tr').first().innerText().then((x) => t.tela.limpo(x)).catch(() => null);
    return r;
  },
};
