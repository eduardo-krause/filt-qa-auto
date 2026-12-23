// Tela: Processos › Financeiro › Recebimento Cartões (/financeiro/recebimento-cartao)
const ap = require('./_apoio');
const tela = require('../../../motor/lib/tela');
const tef = require('../../_tef');
const rede = require('../../../motor/lib/rede');

module.exports = {
  // Filtra, marca as linhas, Baixar › confirmação "Sim". args: { cartao, linhas: [1, 2] (posição 1-based na grade) | documentos: [4981, 4982] (ID_DOCUMENTO_FINANCEIRO),
  //   administradora?, vencimentoInicial?, vencimentoFinal?, dataBaixa? ('dd/mm/aaaa'), desconto?/acrescimo? não suportados }
  // NÃO esconde bloqueio: devolve toasts/diálogos exatos (sucesso ou erro) e erros de API. Se a baixa não for aceita, baixou=false.
  // devolve { baixou, mensagens: [{tipo, classe, texto}], errosApi, selecionadas: [linhas da grade], confirmacao (texto do diálogo), 
  //   documentos: [{ ID_DOCUMENTO_FINANCEIRO, NUMERO_DOCUMENTO, STATUS antes/depois, VALOR_BAIXADO }], baixas: [DOCUMENTO_FINANCEIRO_BAIXA gerados], gruposBaixa: [...], marcos: { baixaDesde, lancamentoDesde } }
  async baixarParcelasCartao(t, a) {
    const { p } = t;
    const ini = Date.now();
    const f = await ap.filtrar(t, a);
    const grade = await ap.lerGrade(t);
    const alvo = (a.documentos ? grade.filter((l) => a.documentos.includes(l.idDocumento)) : (a.linhas || []).map((i) => grade.find((l) => l.indice === i))).filter(Boolean);
    const pedidas = a.documentos ? a.documentos.length : (a.linhas || []).length;
    if (!alvo.length || alvo.length !== pedidas) throw new Error(`não achei as linhas pedidas na grade (pedi ${JSON.stringify(a.documentos || a.linhas)}; grade tem ${grade.map((l) => l.indice + ':' + l.idDocumento).join(', ') || 'nada'})`);
    const antes = await t.banco.consultar(`select ID_DOCUMENTO_FINANCEIRO, NUMERO_DOCUMENTO, STATUS, VALOR_BAIXADO from DOCUMENTO_FINANCEIRO where ID_DOCUMENTO_FINANCEIRO in (${alvo.map(() => '?').join(',')})`, alvo.map((l) => l.idDocumento));
    const marcos = {
      baixaDesde: Number(await t.banco.valor('select coalesce(max(ID_DOCUMENTO_FINANCEIRO_BAIXA),0) from DOCUMENTO_FINANCEIRO_BAIXA')) || 0,
      lancamentoDesde: Number(await t.banco.valor('select coalesce(max(ID_LANCAMENTO),0) from LANCAMENTO')) || 0,
    };
    for (const l of alvo) { await p.locator(ap.GRADE).nth(l.indice - 1).locator('.p-checkbox-box').first().click(); await tela.pronto(p, 400); }
    const m0 = (await tef.mensagens(p)).length;
    await tela.botao(p, 'Baixar', { noDialogo: false });
    await tela.pronto(p, 800);
    const dlg = await tela.dialogo(p);
    const confirmacao = dlg ? tela.limpo(await dlg.innerText()) : null;
    if (dlg) await tela.confirmar(p, ['Sim']);
    await tela.pronto(p, 3000, { limite: 180000 });
    await p.waitForTimeout(1500);
    const mensagens = (await tef.mensagens(p)).slice(m0).map((m) => ({ tipo: m.tipo, classe: m.classe, texto: m.texto }));
    const depois = await t.banco.consultar(`select ID_DOCUMENTO_FINANCEIRO, NUMERO_DOCUMENTO, STATUS, VALOR_BAIXADO from DOCUMENTO_FINANCEIRO where ID_DOCUMENTO_FINANCEIRO in (${alvo.map(() => '?').join(',')})`, alvo.map((l) => l.idDocumento));
    const baixas = await t.banco.consultar('select * from DOCUMENTO_FINANCEIRO_BAIXA where ID_DOCUMENTO_FINANCEIRO_BAIXA > ? order by 1', [marcos.baixaDesde]);
    return {
      baixou: baixas.length > 0 && depois.every((d) => d.STATUS === 'QUITADO'),
      mensagens, errosApi: rede.errosDesde(p, ini).slice(-10), selecionadas: alvo, confirmacao,
      documentos: depois.map((d) => ({ ...d, STATUS_ANTES: (antes.find((x) => x.ID_DOCUMENTO_FINANCEIRO === d.ID_DOCUMENTO_FINANCEIRO) || {}).STATUS })),
      baixas, gruposBaixa: [...new Set(baixas.map((b) => b.GRUPO_BAIXA))], marcos,
    };
  },
};
