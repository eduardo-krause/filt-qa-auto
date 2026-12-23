// Tela: Processos › Produção Interna › Apontamento de Produção — Salvar no formulário aberto (apontamento novo)
const ap = require('./_apoio');

module.exports = {
  // Clica Salvar (sem preencher nada). → { id (lido do BANCO: o id novo; null se não gravou), status: 'salvo'|'recusado'|'desabilitado', toasts, dialogos }
  async salvar(t) {
    const ids = async () => (await t.banco.consultar('select ID_PRODUCAO_INTERNA_PONTAMENTO_PRODUCAO i from PRODUCAO_INTERNA_APONTAMENTO_PRODUCAO')).map((x) => Number(x.i));
    const antes = await ids();
    const s = await ap.clicarSalvar(t);
    const novos = (await ids()).filter((x) => !antes.includes(x));
    return { id: s.status === 'salvo' && novos.length ? Math.max(...novos) : null, status: s.status, toasts: s.toasts, dialogos: s.dialogos };
  },
};
