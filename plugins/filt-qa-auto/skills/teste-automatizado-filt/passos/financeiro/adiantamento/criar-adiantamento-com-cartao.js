// Tela: Financeiro › Adiantamentos (/financeiro/adiantamentos/form) — adiantamento RECEBIDO com o acerto em CARTÃO (cobrança Manual)
// Fluxo: Pessoa, Valor › Salvar (abre o Acerto) › Cartão (Manual) › Adicionar [um por documento] › Salvar da forma › Concluir › Salvar do adiantamento.
// args: { pessoa, pessoaId, valor (total do adiantamento), cartoes: [{ cartao: 'QA CARTAO A' (descrição ou id), parcelas: N, valor?: parte do total (obrigatório com 2+ cartões) }],
//   operadora?, bandeira? (senão lidas do cadastro do cartão), observarSalvar?: true (amostra o estado do botão Salvar da barra durante o salvamento final) }
// NÃO esconde bloqueio: devolve as mensagens exatas (toast/diálogo, com a severidade) e erros de API.
// devolve { gravou, adiantamentos: [DOCUMENTO_FINANCEIRO do adiantamento criado], mensagens, etapas, errosApi, documentosNovos, orfaos, acertoFechou,
//   salvarObservado: { amostras, mudancas: [{ ms, desabilitado }], desabilitouDuranteOSalvamento, ms } | null }
const cartaoAcerto = require('../../_cartao-acerto');
const tef = require('../../_tef');
const rede = require('../../../motor/lib/rede');

const COLUNAS_DOC = `ID_DOCUMENTO_FINANCEIRO, NUMERO_DOCUMENTO, NUMERO_PARCELA, VALOR_DOCUMENTO_FINANCEIRO as VALOR, PERCENTUAL_TAXA_CARTAO, ID_TAXA_CARTAO_PARCELAS,
  ID_CARTAO, ID_FILIAL, ID_DOCUMENTO_FINANCEIRO_PAI, STATUS, TIPO_DOCUMENTO_FINANCEIRO, PAGAR_RECEBER, DATA_VENCIMENTO`;

// Liga uma amostragem (a cada ~5 ms) do botão Salvar da barra (fora de diálogo): guarda só as mudanças de estado.
async function ligarAmostra(p) {
  await p.evaluate(() => {
    const acha = () => [...document.querySelectorAll('button')].find((b) => /^\s*Salvar\s*$/.test(b.innerText) && !b.closest('.p-dialog') && b.offsetParent !== null);
    window.__salvarObs = { t0: performance.now(), amostras: 0, mudancas: [], ultimo: null, fim: null };
    window.__salvarInt = setInterval(() => {
      const o = window.__salvarObs; const b = acha(); o.amostras++;
      const est = b ? (b.disabled || b.getAttribute('aria-disabled') === 'true' ? 'desabilitado' : 'habilitado') : 'ausente';
      if (est !== o.ultimo) { o.mudancas.push({ ms: Math.round(performance.now() - o.t0), estado: est }); o.ultimo = est; }
    }, 5);
  });
}
async function lerAmostra(p) {
  return p.evaluate(() => { clearInterval(window.__salvarInt); const o = window.__salvarObs; return o ? { amostras: o.amostras, mudancas: o.mudancas, ms: Math.round(performance.now() - o.t0) } : null; }).catch(() => null);
}

module.exports = {
  async criarAdiantamentoComCartao(t, a) {
    const { p, tela } = t;
    const ini = Date.now();
    const cartoes = a.cartoes || [{ cartao: a.cartao, parcelas: a.parcelas }];
    const infos = [];
    for (const c of cartoes) infos.push(await cartaoAcerto.resolverCartao(t, { cartao: c.cartao, operadora: a.operadora, bandeira: a.bandeira }));   // navega ao cadastro: antes de abrir o adiantamento
    const d0 = Number(await t.banco.valor('select coalesce(max(ID_DOCUMENTO_FINANCEIRO),0) from DOCUMENTO_FINANCEIRO')) || 0;
    await tela.abrir(p, '/financeiro/adiantamentos/form');
    await p.locator('input#pessoa').waitFor({ timeout: 60000 });
    await tef.observarMensagens(p);
    await tela.autocomplete(p, p.locator('input#pessoa'), a.pessoa);
    await tela.digitar(p, p.locator('input#valor'), tela.moeda(a.valor));
    const out = { etapas: [], mensagens: [], salvarObservado: null };
    let m0 = (await tef.mensagens(p)).length;
    const s = await tela.salvar(p);
    out.etapas.push({ etapa: 'Salvar do adiantamento (abre o Acerto)', mensagens: await cartaoAcerto.mensagensDesde(p, m0) });
    if (s.status !== 'acerto_financeiro') throw new Error(`o Salvar não abriu o Acerto Financeiro (avisos: ${[...s.toasts, ...s.dialogos].join(' | ').slice(0, 300) || 'nenhum'})`);
    const dlg = p.locator('.p-dialog:visible').filter({ hasText: 'Formas de Pagamento' }).last();
    for (let i = 0; i < cartoes.length; i++) {
      const c = cartoes[i];
      const ad = await cartaoAcerto.adicionarCartaoManual(t, dlg, { tipo: infos[i].tipo, parcelas: c.parcelas, operadora: infos[i].operadora, bandeira: infos[i].bandeira,
        valor: c.valor !== undefined ? c.valor : undefined, nsu: c.nsu, autorizacao: c.autorizacao });
      out.etapas.push({ etapa: `Preencher Cartão ${i + 1} (ao informar Número de Parcelas)`, mensagens: ad.avisoAoInformarParcelas });
      out.etapas.push({ etapa: `Adicionar (Cartão Manual ${i + 1})`, mensagens: ad.mensagensAoAdicionar, adicionado: ad.adicionado, cartoesAdicionados: ad.cartoesAdicionados });
    }
    const fim = await cartaoAcerto.salvarEConcluirCartao(t, dlg);
    out.etapas.push(...fim.etapas);
    out.acertoFechou = fim.fechou;
    if (fim.fechou) {
      if (await p.locator('button:has-text("Salvar"):visible').count()) {
        m0 = (await tef.mensagens(p)).length;
        if (a.observarSalvar) await ligarAmostra(p);
        const t0 = Date.now();
        await p.getByRole('button', { name: 'Salvar', exact: true }).last().click();
        await tela.pronto(p, 2500, { limite: 180000 });
        if (a.observarSalvar) {
          out.salvarObservado = await lerAmostra(p);
          if (out.salvarObservado) out.salvarObservado.desabilitouDuranteOSalvamento = out.salvarObservado.mudancas.some((m) => m.estado === 'desabilitado');
        }
        out.etapas.push({ etapa: 'Salvar do adiantamento (depois do Concluir)', mensagens: await cartaoAcerto.mensagensDesde(p, m0), ms: Date.now() - t0 });
      }
      m0 = (await tef.mensagens(p)).length;
      const r = await tef.responderRecibo(p, 'Não');
      if (r) out.etapas.push({ etapa: 'Diálogo do recibo (respondido Não)', mensagens: await cartaoAcerto.mensagensDesde(p, m0) });
    }
    out.mensagens = [...new Set(out.etapas.flatMap((e) => e.mensagens.map((m) => m.texto)))];
    out.dialogosAbertosNoFim = await tela.textoDialogos(p);
    out.errosApi = rede.errosDesde(p, ini).slice(-10);
    out.documentosNovos = await t.banco.consultar(`select ${COLUNAS_DOC} from DOCUMENTO_FINANCEIRO where ID_DOCUMENTO_FINANCEIRO > ? order by ID_DOCUMENTO_FINANCEIRO`, [d0]);
    out.adiantamentos = out.documentosNovos.filter((d) => !d.ID_DOCUMENTO_FINANCEIRO_PAI && !d.ID_CARTAO && d.PAGAR_RECEBER === 'RECEBER' && /^\d+$/.test(String(d.NUMERO_DOCUMENTO)) && Number(d.VALOR) === Number(a.valor));
    out.gravou = out.adiantamentos.length > 0;
    out.orfaos = out.gravou ? [] : out.documentosNovos;
    return out;
  },
};
