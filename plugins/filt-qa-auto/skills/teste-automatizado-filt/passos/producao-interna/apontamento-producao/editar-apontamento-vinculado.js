// Tela: Processos › Produção Interna › Apontamento de Produção — editar a Quantidade produzida de um apontamento salvo
const ap = require('./_apoio');

module.exports = {
  // Abre form?id e tenta alterar a Quantidade produzida SEM forçar: campo desabilitado = editavel:false (não digita, não salva).
  // args: { id, quantidade, casas = 0 }
  // → { editavel, salvarHabilitado, status ('salvo'|'recusado'|'desabilitado'|'nao-tentou'), toasts, dialogos, quantidadeNaTela, quantidadeGravada (banco) }
  async editar(t, { id, quantidade, casas = 0 }) {
    const { p, tela } = t;
    await ap.abrirForm(t, id);
    const q = p.locator(ap.QTD);
    const editavel = await q.isEnabled().catch(() => false);
    const salvarHabilitado = await p.locator('button[title=Salvar]').first().isEnabled().catch(() => false);
    const lerBanco = async () => Number(await t.banco.valor('select QUANTIDADE_PRODUZIDA from PRODUCAO_INTERNA_APONTAMENTO_PRODUCAO where ID_PRODUCAO_INTERNA_PONTAMENTO_PRODUCAO = ?', [id]));
    if (!editavel) return { editavel, salvarHabilitado, status: 'nao-tentou', toasts: [], dialogos: [], quantidadeNaTela: await q.inputValue(), quantidadeGravada: await lerBanco() };
    await tela.digitar(p, q, tela.qtd(quantidade, casas));
    const s = await ap.clicarSalvar(t);
    return { editavel, salvarHabilitado, status: s.status, toasts: s.toasts, dialogos: s.dialogos, quantidadeNaTela: await q.inputValue(), quantidadeGravada: await lerBanco() };
  },
};
