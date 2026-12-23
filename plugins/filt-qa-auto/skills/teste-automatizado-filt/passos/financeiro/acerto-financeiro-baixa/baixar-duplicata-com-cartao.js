// Tela: Financeiro › Acerto Financeiro/Baixa (/financeiro/acerto-financeiro-baixa) — Duplicatas a Receber
const cartaoAcerto = require('../../_cartao-acerto');
const tef = require('../../_tef');
const rede = require('../../../motor/lib/rede');

module.exports = {
  // Baixa de UMA duplicata a receber com o acerto em Cartão (cobrança Manual): filtra (Pessoa opcional + input#numeroDuplicata) › marca a linha › Baixar ›
  // Cartão (Manual, Crédito/Débito conforme o cartão, À Vista/Parcelado N) › Adicionar › Salvar › Concluir › recibo "Não".
  // args: { duplicata: '1-1/1' (NUMERO_DOCUMENTO completo), cartao: 'QA CARTAO A' (descrição ou id), parcelas: N (1 = à vista), pessoa?: 'CLIENTE QA' (filtro), pessoaId?, filialId?,
  //   operadora?, bandeira? (senão lidas do cadastro do cartão), nsu?, autorizacao? }
  // NÃO esconde bloqueio nem aviso: devolve cada mensagem (toast/diálogo, com a severidade: warn = o aviso amarelo "Atenção") por etapa.
  // devolve { baixou, mensagens: [textos], etapas: [{etapa, mensagens:[{tipo, classe, texto}]}], errosApi, cartao, duplicata: {antes, depois: {ID_DOCUMENTO_FINANCEIRO, STATUS, SITUACAO_DOCUMENTO, VALOR_DOCUMENTO_FINANCEIRO, VALOR_BAIXADO}},
  //   baixas: [DOCUMENTO_FINANCEIRO_BAIXA da duplicata], documentosNovos: [DOCUMENTO_FINANCEIRO criados na operação: pai do cartão + parcelas com % taxa], acertoFechou }
  async baixarDuplicataComCartao(t, a) {
    const { p, tela } = t;
    const ini = Date.now();
    const cartao = await cartaoAcerto.resolverCartao(t, a);
    const sel = `select ID_DOCUMENTO_FINANCEIRO, NUMERO_DOCUMENTO, STATUS, SITUACAO_DOCUMENTO, VALOR_DOCUMENTO_FINANCEIRO, VALOR_BAIXADO, ID_FILIAL from DOCUMENTO_FINANCEIRO
      where PAGAR_RECEBER = 'RECEBER' and NUMERO_DOCUMENTO = ? ${a.pessoaId ? 'and ID_PESSOA = ?' : ''} ${a.filialId ? 'and ID_FILIAL = ?' : ''} order by ID_DOCUMENTO_FINANCEIRO desc limit 1`;
    const par = [a.duplicata, ...(a.pessoaId ? [a.pessoaId] : []), ...(a.filialId ? [a.filialId] : [])];
    const antes = await t.banco.linha(sel, par);
    if (!antes) throw new Error(`duplicata ${a.duplicata} não existe no banco`);
    const d0 = Number(await t.banco.valor('select coalesce(max(ID_DOCUMENTO_FINANCEIRO),0) from DOCUMENTO_FINANCEIRO')) || 0;
    const b0 = Number(await t.banco.valor('select coalesce(max(ID_DOCUMENTO_FINANCEIRO_BAIXA),0) from DOCUMENTO_FINANCEIRO_BAIXA')) || 0;

    await tela.abrir(p, '/financeiro/acerto-financeiro-baixa');
    await tela.semLoader(p);
    await tef.observarMensagens(p);
    if (a.pessoa) await tela.autocompleteRotulo(p, p, 'Pessoa', a.pessoa.slice(0, 12), a.pessoa);
    await tela.digitar(p, p.locator('input#numeroDuplicata'), a.duplicata.split('-')[0], { tab: false });
    const filtrar = p.locator('.p-sidebar:visible button:has-text("Filtrar")').last();
    if (await filtrar.count()) { await filtrar.click(); await tela.pronto(p, 800); } else await tela.botao(p, 'Filtrar', { noDialogo: false, qual: 'last' });
    await tela.confirmar(p, ['Sim']);   // sem datas pede confirmação
    await tela.pronto(p, 1500);
    if (await p.locator('.p-sidebar:visible').count()) { await p.keyboard.press('Escape'); await tela.pronto(p, 500); }
    // o filtro por número é por prefixo/contém ('1' traz 1181-1/1...): a linha certa é a que tem uma célula EXATAMENTE igual ao número
    const linha = p.locator('tbody tr').filter({ has: p.locator('td', { hasText: new RegExp('^\\s*' + a.duplicata.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&') + '\\s*$') }) }).first();
    await linha.waitFor({ timeout: 20000 }).catch(() => {});
    if (!(await linha.count())) throw new Error(`duplicata ${a.duplicata} não aparece na Baixa de Duplicatas (linhas: ${(await p.locator('tbody tr').allInnerTexts()).map(tela.limpo).slice(0, 4).join(' | ')})`);
    await linha.scrollIntoViewIfNeeded(); await linha.locator('.p-checkbox-box').first().click(); await tela.pronto(p, 500);

    const out = { cartao, etapas: [], acertoFechou: false };
    let m0 = (await tef.mensagens(p)).length;
    await tela.botao(p, 'Baixar', { noDialogo: false, qual: 'last' }); await tela.pronto(p, 1500);
    out.etapas.push({ etapa: 'Baixar (abre o Acerto)', mensagens: await cartaoAcerto.mensagensDesde(p, m0) });
    const dlg = p.locator('.p-dialog:visible').filter({ hasText: 'Formas de Pagamento' }).last();
    await dlg.waitFor({ timeout: 30000 });
    const ad = await cartaoAcerto.adicionarCartaoManual(t, dlg, { tipo: cartao.tipo, parcelas: a.parcelas, operadora: cartao.operadora, bandeira: cartao.bandeira, nsu: a.nsu, autorizacao: a.autorizacao });
    out.etapas.push({ etapa: 'Preencher Cartão (ao informar Número de Parcelas)', mensagens: ad.avisoAoInformarParcelas });
    out.etapas.push({ etapa: 'Adicionar (Cartão Manual)', mensagens: ad.mensagensAoAdicionar, adicionado: ad.adicionado, cartoesAdicionados: ad.cartoesAdicionados });
    const fim = await cartaoAcerto.salvarEConcluirCartao(t, dlg);
    out.etapas.push(...fim.etapas);
    out.acertoFechou = fim.fechou;
    if (fim.fechou) {
      m0 = (await tef.mensagens(p)).length;
      const r = await tef.responderRecibo(p, 'Não');
      if (r) out.etapas.push({ etapa: 'Diálogo do recibo (respondido Não)', mensagens: await cartaoAcerto.mensagensDesde(p, m0) });
      await tela.pronto(p, 1500);
    }
    out.mensagens = [...new Set(out.etapas.flatMap((e) => e.mensagens.map((m) => m.texto)))];
    out.dialogosAbertosNoFim = await tela.textoDialogos(p);
    out.errosApi = rede.errosDesde(p, ini).slice(-10);
    const depois = await t.banco.linha(sel, par);
    out.duplicata = { antes, depois };
    out.baixas = await t.banco.consultar('select * from DOCUMENTO_FINANCEIRO_BAIXA where ID_DOCUMENTO_FINANCEIRO = ? and ID_DOCUMENTO_FINANCEIRO_BAIXA > ? order by 1', [antes.ID_DOCUMENTO_FINANCEIRO, b0]);
    out.documentosNovos = await t.banco.consultar(`select ID_DOCUMENTO_FINANCEIRO, NUMERO_DOCUMENTO, NUMERO_PARCELA, VALOR_DOCUMENTO_FINANCEIRO as VALOR, PERCENTUAL_TAXA_CARTAO, ID_TAXA_CARTAO_PARCELAS, ID_CARTAO, ID_FILIAL,
      ID_DOCUMENTO_FINANCEIRO_PAI, STATUS, DATA_VENCIMENTO, NSU, CODIGO_AUTORIZACAO from DOCUMENTO_FINANCEIRO where ID_DOCUMENTO_FINANCEIRO > ? order by ID_DOCUMENTO_FINANCEIRO`, [d0]);
    out.baixou = depois.STATUS === 'QUITADO' && out.baixas.length > 0;
    return out;
  },
};
