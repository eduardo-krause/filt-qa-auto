// Tela: Processos › Produção Interna › Apontamento de Produção — leitura no BANCO (sem tela)
module.exports = {
  // Linha do apontamento: { id, ordem (id da OP ou null), quantidade, data (aaaa-mm-dd), setor, natureza, item (ID_ITEM_FILIAL), local } ou null.
  async consultarApontamento(t, { id }) {
    const l = await t.banco.linha('select ID_PRODUCAO_INTERNA_PONTAMENTO_PRODUCAO id, ID_PRODUCAO_INTERNA_ORDEM_PRODUCAO ordem, QUANTIDADE_PRODUZIDA quantidade, DATE_FORMAT(DATA_PRODUCAO, "%Y-%m-%d") data, ID_PRODUCAO_INTERNA_SETOR_PRODUCAO setor, ID_NATUREZA_OPERACAO_FILIAL natureza, ID_ITEM_FILIAL item, ID_LOCAL_ESTOQUE local from PRODUCAO_INTERNA_APONTAMENTO_PRODUCAO where ID_PRODUCAO_INTERNA_PONTAMENTO_PRODUCAO = ?', [id]);
    return l ? { id: l.id, ordem: l.ordem == null ? null : Number(l.ordem), quantidade: Number(l.quantidade), data: l.data, setor: l.setor, natureza: l.natureza, item: l.item, local: l.local } : null;
  },
  // Apontamentos de uma ordem, em ordem de código: [{ id, quantidade, data }]
  async consultarApontamentosDaOrdem(t, { ordem }) {
    const ls = await t.banco.consultar('select ID_PRODUCAO_INTERNA_PONTAMENTO_PRODUCAO id, QUANTIDADE_PRODUZIDA q, DATE_FORMAT(DATA_PRODUCAO, "%Y-%m-%d") d from PRODUCAO_INTERNA_APONTAMENTO_PRODUCAO where ID_PRODUCAO_INTERNA_ORDEM_PRODUCAO = ? order by 1', [ordem]);
    return ls.map((x) => ({ id: x.id, quantidade: Number(x.q), data: x.d }));
  },
};
