// Tela: Movimentações Fiscais › Conhecimento de Transportes (/fiscal/conhecimento-de-transporte) — CT-e próprio (saída) com o acerto em CARTÃO
// Reaproveita emitir-cte-de-saida.js (salvar: 'ate-acerto') para preencher o CT-e e abrir o Acerto Financeiro; daí em diante é o Cartão Manual de _cartao-acerto.js.
const cartaoAcerto = require('../../_cartao-acerto');
const tef = require('../../_tef');
const rede = require('../../../motor/lib/rede');
const { limpo, observar } = require('../../_comum');

const COLUNAS_DOC = `ID_DOCUMENTO_FINANCEIRO, NUMERO_DOCUMENTO, NUMERO_PARCELA, VALOR_DOCUMENTO_FINANCEIRO as VALOR, PERCENTUAL_TAXA_CARTAO, ID_TAXA_CARTAO_PARCELAS,
  ID_CARTAO, ID_FILIAL, ID_DOCUMENTO_FINANCEIRO_PAI, STATUS, TIPO_DOCUMENTO_FINANCEIRO, DATA_VENCIMENTO, NSU, CODIGO_AUTORIZACAO`;

module.exports = {
  // args: os de `conhecimentoTransporte.saida` (natureza, tomador, remetente, destinatario, destinatarioId, nota, cidade, itemPredominante, valorCarga, quantidade, tipoMedida,
  //   valor (frete), operacaoFiscal, cst) + { cartao: 'QA CARTAO A', parcelas: N, operadora?, bandeira?, nsu?, autorizacao? }
  //   Pré-condições da base: as de emitir-cte-de-saida.js (emitente transportadora + série padrão do modelo 57 na filial logada + NF-e de venda do destinatário para referenciar).
  // NÃO esconde bloqueio: devolve as mensagens exatas e erros de API.
  // devolve { gravou, cte ({ID_CONHECIMENTO_TRANSPORTE, NUMERO_DOCUMENTO, SERIE, ID_SITUACAO_DOCUMENTO} | null), mensagens, etapas, errosApi, cartao, acertoFechou,
  //   documentos (DOCUMENTO_FINANCEIRO do CT-e: ID, NUMERO_PARCELA, VALOR, PERCENTUAL_TAXA_CARTAO, ID_TAXA_CARTAO_PARCELAS...), documentosNovos, orfaos, dialogosAbertosNoFim }
  async criarCteComCartao(t, a) {
    const { p, tela } = t;
    tela.exigirDfe();
    const ini = Date.now();
    const cartao = await cartaoAcerto.resolverCartao(t, a);   // navega para o cadastro do cartão: antes de abrir o CT-e
    const antes = Number(await t.banco.valor('select coalesce(max(ID_CONHECIMENTO_TRANSPORTE),0) from CONHECIMENTO_TRANSPORTE')) || 0;
    const d0 = Number(await t.banco.valor('select coalesce(max(ID_DOCUMENTO_FINANCEIRO),0) from DOCUMENTO_FINANCEIRO')) || 0;
    await t.passos.fiscal.conhecimentoTransporte.saida({ ...a, salvar: 'ate-acerto', duplicata: undefined });
    await tef.observarMensagens(p);
    const out = { cartao, etapas: [], mensagens: [] };
    const ac = p.locator('.p-dialog:visible').filter({ hasText: 'Formas de Pagamento' }).last();
    if (!(await ac.count())) throw new Error('o Salvar do CT-e não abriu o Acerto Financeiro');
    const ad = await cartaoAcerto.adicionarCartaoManual(t, ac, { tipo: cartao.tipo, parcelas: a.parcelas, operadora: cartao.operadora, bandeira: cartao.bandeira, nsu: a.nsu, autorizacao: a.autorizacao });
    out.etapas.push({ etapa: 'Preencher Cartão (ao informar Número de Parcelas)', mensagens: ad.avisoAoInformarParcelas });
    out.etapas.push({ etapa: 'Adicionar (Cartão Manual)', mensagens: ad.mensagensAoAdicionar, adicionado: ad.adicionado, cartoesAdicionados: ad.cartoesAdicionados });
    const fim = await cartaoAcerto.salvarEConcluirCartao(t, ac);
    out.etapas.push(...fim.etapas);
    out.acertoFechou = fim.fechou;
    if (fim.fechou) {
      const obs = await observar(t, p.locator('button:has-text("Salvar")').first(), { minimo: 8000, limite: 240000 });
      if (obs.eventos.some((e) => /Transmiss/i.test(e) && /Produ[cç][aã]o/i.test(e) && !/Homologa/i.test(e))) throw new Error('ALERTA: transmissão em ambiente de PRODUÇÃO na tela — parar e avisar a pessoa.');
      out.etapas.push({ etapa: 'Salvar do CT-e (depois do Concluir)', mensagens: obs.eventos.map((e) => ({ tipo: /^TOAST/.test(e) ? 'toast' : 'dialogo', classe: '', texto: limpo(e).replace(/^(TOAST|DIALOGO): /, '').slice(0, 500) })) });
      for (const b of ['Fechar', 'Ok', 'OK', 'Não', 'Cancelar']) { const dd = await tela.dialogo(p); if (dd && (await tela.temBotao(p, b, dd))) await tela.botao(p, b, { escopo: dd }); }
    } else {
      const v = ac.getByRole('button', { name: 'Voltar' }).first();
      if (await v.count()) { await v.click(); await tela.pronto(p, 800); out.saiuDoAcertoPeloVoltar = true; }   // não gravou: sai do acerto
    }
    out.mensagens = [...new Set(out.etapas.flatMap((e) => e.mensagens.map((m) => m.texto)))];
    out.dialogosAbertosNoFim = await tela.textoDialogos(p);
    out.errosApi = rede.errosDesde(p, ini).slice(-10);
    const id = await t.banco.valor('select max(ID_CONHECIMENTO_TRANSPORTE) from CONHECIMENTO_TRANSPORTE where ID_CONHECIMENTO_TRANSPORTE > ?', [antes]);
    out.cte = id ? await t.banco.linha('select ID_CONHECIMENTO_TRANSPORTE, NUMERO_DOCUMENTO, SERIE, ENTRADA_SAIDA, ID_SITUACAO_DOCUMENTO, ID_FILIAL from CONHECIMENTO_TRANSPORTE where ID_CONHECIMENTO_TRANSPORTE = ?', [id]) : null;
    out.gravou = !!id;
    out.documentosNovos = await t.banco.consultar(`select ${COLUNAS_DOC} from DOCUMENTO_FINANCEIRO where ID_DOCUMENTO_FINANCEIRO > ? order by ID_DOCUMENTO_FINANCEIRO`, [d0]);
    const ligados = id ? new Set((await t.banco.consultar('select ID_DOCUMENTO_FINANCEIRO from CONHECIMENTO_TRANSPORTE_DOCUMENTO_FINANCEIRO where ID_CONHECIMENTO_TRANSPORTE = ?', [id])).map((x) => x.ID_DOCUMENTO_FINANCEIRO)) : new Set();
    const pais = new Set(out.documentosNovos.filter((d) => ligados.has(d.ID_DOCUMENTO_FINANCEIRO)).map((d) => d.ID_DOCUMENTO_FINANCEIRO));
    out.documentos = out.documentosNovos.filter((d) => ligados.has(d.ID_DOCUMENTO_FINANCEIRO) || pais.has(d.ID_DOCUMENTO_FINANCEIRO_PAI));
    out.orfaos = out.documentosNovos.filter((d) => !out.documentos.includes(d));
    return out;
  },
};
