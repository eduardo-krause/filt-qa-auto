// Tela: Processos › Produção Interna › Ordem de Produção — Salvar no formulário aberto (nova ou em edição)
const ap = require('./_apoio');

module.exports = {
  // Clica Salvar. Ordem nova: o id é o registro novo lido do BANCO (o id que não existia antes do clique); em edição: o id da URL.
  // → { status: 'salvo'|'recusado'|'desabilitado', id, toasts, dialogos, ordem (linha do banco ou null) }
  async salvar(t) {
    const { p } = t;
    const idUrl = Number((p.url().match(/[?&]id=(\d+)/) || [])[1]) || null;
    const ids = async () => (await t.banco.consultar('select ID_PRODUCAO_INTERNA_ORDEM_PRODUCAO i from PRODUCAO_INTERNA_ORDEM_PRODUCAO')).map((x) => Number(x.i));
    const antes = await ids();
    const r = await ap.clicarSalvar(t);
    let id = idUrl;
    if (!id) { const novos = (await ids()).filter((x) => !antes.includes(x)); id = novos.length ? Math.max(...novos) : null; }   // id novo = o que não existia antes do clique (não depende de ser o maior)
    const ordem = id ? await t.banco.linha('select ID_PRODUCAO_INTERNA_ORDEM_PRODUCAO id, STATUS, QUANTIDADE, ID_ITEM_FILIAL, ID_LOCAL_ESTOQUE, ID_NATUREZA_OPERACAO_FILIAL from PRODUCAO_INTERNA_ORDEM_PRODUCAO where ID_PRODUCAO_INTERNA_ORDEM_PRODUCAO = ?', [id]) : null;
    return { status: r.status, id, toasts: r.toasts, dialogos: r.dialogos, ordem };
  },
};
