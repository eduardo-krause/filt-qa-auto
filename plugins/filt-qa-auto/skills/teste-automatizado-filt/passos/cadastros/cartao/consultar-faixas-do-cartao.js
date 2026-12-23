// Tela: Cadastros › Financeiro › Cartão — só BANCO (CARTAO_FILIAL → TAXA_CARTAO_PARCELAS).
// args: { cartao: ID_CARTAO, filial: código da filial ('1000') ou ID_FILIAL (opcional: sem filial devolve todas) }
// devolve [{ filial (código), idFilial, idCartaoFilial, multiplas, inativo, taxa, faixas:[{ de, ate, taxa }] }]  (uma entrada por filial do cartão)
module.exports = {
  async faixasDoCartao(t, { cartao, filial }) {
    const fs = await t.banco.consultar(
      `select cf.ID_CARTAO_FILIAL, cf.ID_FILIAL, f.FILIAL as CODIGO, cf.HABILITAR_MULTIPLAS_TAXAS as MULT, cf.INATIVO, cf.PERCENTUAL_TAXA
         from CARTAO_FILIAL cf left join FILIAL f on f.ID_FILIAL = cf.ID_FILIAL where cf.ID_CARTAO = ? order by cf.ID_CARTAO_FILIAL`, [cartao]);
    const out = [];
    for (const f of fs) {
      if (filial !== undefined && filial !== null && String(filial) !== String(f.CODIGO) && String(filial) !== String(f.ID_FILIAL)) continue;
      const faixas = await t.banco.consultar('select PARCELA_INICIAL, PARCELA_FINAL, TAXA_CARTAO_PARCELAMENTO from TAXA_CARTAO_PARCELAS where ID_CARTAO_FILIAL = ? order by PARCELA_INICIAL, PARCELA_FINAL', [f.ID_CARTAO_FILIAL]);
      out.push({ filial: String(f.CODIGO), idFilial: f.ID_FILIAL, idCartaoFilial: f.ID_CARTAO_FILIAL, multiplas: !!f.MULT, inativo: !!f.INATIVO, taxa: f.PERCENTUAL_TAXA,
        faixas: faixas.map((x) => ({ de: x.PARCELA_INICIAL, ate: x.PARCELA_FINAL, taxa: x.TAXA_CARTAO_PARCELAMENTO })) });
    }
    return out;
  },
};
