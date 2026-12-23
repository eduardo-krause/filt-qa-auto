// Contabilidade da baixa — só BANCO. Vínculo: DOCUMENTO_FINANCEIRO_BAIXA.GRUPO_BAIXA = LANCAMENTO.GRUPO_BAIXA_FINANCEIRO;
// os débitos/créditos ficam em LANCAMENTO_DETALHE (ID_LANCAMENTO_ORIGEM = LANCAMENTO.ID_LANCAMENTO), contas em PLANO_CONTA_ANALITICA.
module.exports = {
  // args: { documentos: [ID_DOCUMENTO_FINANCEIRO baixados], incluirEstornadas?: false }
  // devolve [{ documento, baixa: {id, grupo, data, valorBaixado, tipo, estornada}, lancamentos: [{ idLancamento, filial, filialCodigo, numero, valorTotal, origem,
  //   detalhes: [{ id, seq, tipoFinanceiro, valor, filial, contaDebito: {id, codigo, descricao}|null, contaCredito: {...}|null, historico }] }] }]
  async consultarLancamentosContabeisDaBaixa(t, { documentos, incluirEstornadas = false }) {
    const out = [];
    for (const doc of documentos) {
      const baixas = await t.banco.consultar(`select ID_DOCUMENTO_FINANCEIRO_BAIXA, GRUPO_BAIXA, DATA_BAIXA, VALOR_DOCUMENTO_FINANCEIRO_BAIXADO, TIPO_BAIXA, DATA_ESTORNO
        from DOCUMENTO_FINANCEIRO_BAIXA where ID_DOCUMENTO_FINANCEIRO = ? ${incluirEstornadas ? '' : 'and DATA_ESTORNO is null'} order by 1`, [doc]);
      for (const b of baixas) {
        const ls = await t.banco.consultar(`select l.ID_LANCAMENTO, l.ID_FILIAL, f.FILIAL as FILIAL_CODIGO, l.NUMERO_LANCAMENTO, l.VALOR_TOTAL_LANCAMENTO, l.ID_ORIGEM_LANCAMENTO_CONTABIL
          from LANCAMENTO l left join FILIAL f on f.ID_FILIAL = l.ID_FILIAL where l.GRUPO_BAIXA_FINANCEIRO = ? order by l.ID_LANCAMENTO`, [b.GRUPO_BAIXA]);
        const lancamentos = [];
        for (const l of ls) {
          const ds = await t.banco.consultar(`select d.ID_LANCAMENTO_DETALHE, d.SEQUENCIA, d.TIPO_FINANCEIRO, d.VALOR_LANCAMENTO, d.ID_FILIAL, d.COMPLEMENTO,
              d.ID_PLANO_CONTA_ANALITICA_DEBITO as DEB, deb.CODIGO_CONTABIL as DEB_COD, deb.DESCRICAO as DEB_DESC,
              d.ID_PLANO_CONTA_ANALITICA_CREDITO as CRE, cre.CODIGO_CONTABIL as CRE_COD, cre.DESCRICAO as CRE_DESC
            from LANCAMENTO_DETALHE d
            left join PLANO_CONTA_ANALITICA deb on deb.ID_PLANO_CONTA_ANALITICA = d.ID_PLANO_CONTA_ANALITICA_DEBITO
            left join PLANO_CONTA_ANALITICA cre on cre.ID_PLANO_CONTA_ANALITICA = d.ID_PLANO_CONTA_ANALITICA_CREDITO
            where d.ID_LANCAMENTO_ORIGEM = ? order by d.SEQUENCIA`, [l.ID_LANCAMENTO]);
          lancamentos.push({
            idLancamento: l.ID_LANCAMENTO, filial: l.ID_FILIAL, filialCodigo: l.FILIAL_CODIGO, numero: l.NUMERO_LANCAMENTO, valorTotal: l.VALOR_TOTAL_LANCAMENTO, origem: l.ID_ORIGEM_LANCAMENTO_CONTABIL,
            detalhes: ds.map((d) => ({ id: d.ID_LANCAMENTO_DETALHE, seq: d.SEQUENCIA, tipoFinanceiro: d.TIPO_FINANCEIRO, valor: d.VALOR_LANCAMENTO, filial: d.ID_FILIAL, historico: d.COMPLEMENTO,
              contaDebito: d.DEB ? { id: d.DEB, codigo: d.DEB_COD, descricao: d.DEB_DESC } : null, contaCredito: d.CRE ? { id: d.CRE, codigo: d.CRE_COD, descricao: d.CRE_DESC } : null })),
          });
        }
        out.push({ documento: doc, baixa: { id: b.ID_DOCUMENTO_FINANCEIRO_BAIXA, grupo: b.GRUPO_BAIXA, data: b.DATA_BAIXA, valorBaixado: b.VALOR_DOCUMENTO_FINANCEIRO_BAIXADO, tipo: b.TIPO_BAIXA, estornada: !!b.DATA_ESTORNO }, lancamentos });
      }
    }
    return out;
  },
};
