// Tela: Processos › Financeiro › Lançamentos Financeiros (/financeiro/lancamento-financeiro)
const cartaoAcerto = require('../../_cartao-acerto');
const tef = require('../../_tef');
const rede = require('../../../motor/lib/rede');

const COLUNAS_DOC = `ID_DOCUMENTO_FINANCEIRO, NUMERO_DOCUMENTO, NUMERO_PARCELA, VALOR_DOCUMENTO_FINANCEIRO as VALOR, PERCENTUAL_TAXA_CARTAO, ID_TAXA_CARTAO_PARCELAS,
  ID_CARTAO, ID_FILIAL, ID_DOCUMENTO_FINANCEIRO_PAI, STATUS, DATA_VENCIMENTO, ID_PLANO_CONTA_ANALITICA, NSU, CODIGO_AUTORIZACAO`;

module.exports = {
  // Novo lançamento com o acerto em Cartão (cobrança Manual): [troca a filial] › Natureza, Pessoa, Conta Contábil, Valor › Salvar › Acerto ›
  // Cartão (Manual, Crédito/Débito conforme o cartão, À Vista/Parcelado N) › Adicionar › Salvar › Concluir › Salvar do lançamento.
  // args: { natureza, pessoa, pessoaId, contaContabil, valor, cartao: 'QA CARTAO A' (descrição ou id), parcelas: N (1 = à vista),
  //   filial?: '1000' (troca a filial logada se for outra), dataLancamento?: 'dd/mm/aaaa', operadora?, bandeira? (senão lidas do cadastro do cartão), nsu?, autorizacao? }
  // NÃO esconde bloqueio: se não gravar devolve as mensagens exatas (inclusive 'Não existe faixa de taxa cadastrada para N parcela(s)...') e erros de API.
  // devolve { gravou, lancamento (id do banco ou null), mensagens: [textos], etapas: [{etapa, mensagens:[{tipo, classe, texto}]}], errosApi, filialLogada,
  //   cartao: {id, descricao, tipo, operadora, bandeira}, documentos: [DOCUMENTO_FINANCEIRO ligados ao lançamento], documentosNovos: [todos os criados no período],
  //   orfaos: [documentos novos sem vínculo com lançamento], ligacoes: [ids em LANCAMENTO_OUTRA_NATUREZA_DOCUMENTO_FINANCEIRO], lancamentoLinha }
  async criarLancamentoComCartao(t, a) {
    const { p, tela } = t;
    const ini = Date.now();
    if (a.filial) {
      const atual = tela.limpo(await p.evaluate(() => [...document.querySelectorAll('.toolbar-btn-empresa')].map((e) => e.textContent).join(' ')).catch(() => ''));
      if (!new RegExp('(^|\\s)' + a.filial + '(\\s|$)').test(atual)) await t.passos.geral.estabelecimento.trocar({ codigo: a.filial });
    }
    const cartao = await cartaoAcerto.resolverCartao(t, a);
    const l0 = Number(await t.banco.valor('select coalesce(max(ID_LANCAMENTO_OUTRA_NATUREZA),0) from LANCAMENTO_OUTRA_NATUREZA')) || 0;
    const d0 = Number(await t.banco.valor('select coalesce(max(ID_DOCUMENTO_FINANCEIRO),0) from DOCUMENTO_FINANCEIRO')) || 0;
    await tela.abrir(p, '/financeiro/lancamento-financeiro');
    await tela.botao(p, 'Novo', { noDialogo: false });
    await tef.observarMensagens(p);
    const filialLogada = tela.limpo(await p.locator('body').innerText().then((x) => (x.match(/BASE[^\n]*\n\s*\d{4}|\d{4}\s*-\s*[^\n]+/) || [''])[0]).catch(() => ''));
    if (a.dataLancamento) await tela.data(p, p.locator('p-calendar#dataLancamento input').first(), a.dataLancamento);
    await tela.autocompleteRotulo(p, p, 'Natureza Operação', a.natureza.slice(0, 12), a.natureza);
    await tela.autocompleteRotulo(p, p, 'Pessoa', a.pessoa.slice(0, 12), a.pessoaOpcao || a.pessoa);
    await tela.confirmar(p, ['Sim']);   // "Limite de crédito", quando a pessoa tem
    await tela.autocompleteRotulo(p, p, 'Conta Contábil', a.contaContabil.slice(0, 12), a.contaContabil);
    await tela.digitar(p, tela.campo(p, 'Valor Lançamento'), tela.moeda(a.valor));
    const out = { cartao, filialLogada, etapas: [], mensagens: [] };
    let m0 = (await tef.mensagens(p)).length;
    const s = await tela.salvar(p);
    out.etapas.push({ etapa: 'Salvar do lançamento (abre o Acerto)', mensagens: await cartaoAcerto.mensagensDesde(p, m0) });
    if (s.status !== 'acerto_financeiro') throw new Error(`o Salvar não abriu o Acerto Financeiro (avisos: ${[...s.toasts, ...s.dialogos].join(' | ').slice(0, 300) || 'nenhum'})`);
    const dlg = p.locator('.p-dialog:visible').filter({ hasText: 'Formas de Pagamento' }).last();
    const ad = await cartaoAcerto.adicionarCartaoManual(t, dlg, { tipo: cartao.tipo, parcelas: a.parcelas, operadora: cartao.operadora, bandeira: cartao.bandeira, nsu: a.nsu, autorizacao: a.autorizacao });
    out.etapas.push({ etapa: 'Preencher Cartão (ao informar Número de Parcelas)', mensagens: ad.avisoAoInformarParcelas });
    out.etapas.push({ etapa: 'Adicionar (Cartão Manual)', mensagens: ad.mensagensAoAdicionar, adicionado: ad.adicionado, cartoesAdicionados: ad.cartoesAdicionados });
    const fim = await cartaoAcerto.salvarEConcluirCartao(t, dlg);
    out.etapas.push(...fim.etapas);
    out.acertoFechou = fim.fechou;
    // Salvar do lançamento (se o Concluir fechou o acerto e o lançamento ainda não está no banco)
    const existe = async () => Number(await t.banco.valor('select count(*) from LANCAMENTO_OUTRA_NATUREZA where ID_LANCAMENTO_OUTRA_NATUREZA > ? and ID_PESSOA = ?', [l0, a.pessoaId])) > 0;
    if (fim.fechou) {
      if (!(await existe()) && (await p.locator('button:has-text("Salvar"):visible').count())) {
        m0 = (await tef.mensagens(p)).length;
        await p.getByRole('button', { name: 'Salvar', exact: true }).last().click(); await tela.pronto(p, 2500, { limite: 180000 });
        out.etapas.push({ etapa: 'Salvar do lançamento (depois do Concluir)', mensagens: await cartaoAcerto.mensagensDesde(p, m0) });
      }
      m0 = (await tef.mensagens(p)).length;
      const r = await tef.responderRecibo(p, 'Não');
      if (r) out.etapas.push({ etapa: 'Diálogo do recibo (respondido Não)', mensagens: await cartaoAcerto.mensagensDesde(p, m0) });
    }
    out.mensagens = [...new Set(out.etapas.flatMap((e) => e.mensagens.map((m) => m.texto)))];
    out.dialogosAbertosNoFim = await tela.textoDialogos(p);
    out.errosApi = rede.errosDesde(p, ini).slice(-10);
    // banco: o que foi gravado
    const lanc = await t.banco.linha('select * from LANCAMENTO_OUTRA_NATUREZA where ID_LANCAMENTO_OUTRA_NATUREZA > ? and ID_PESSOA = ? order by 1 desc limit 1', [l0, a.pessoaId]);
    out.gravou = !!lanc; out.lancamento = lanc ? lanc.ID_LANCAMENTO_OUTRA_NATUREZA : null; out.lancamentoLinha = lanc;
    out.ligacoes = (await t.banco.consultar('select ID_DOCUMENTO_FINANCEIRO from LANCAMENTO_OUTRA_NATUREZA_DOCUMENTO_FINANCEIRO where ID_LANCAMENTO_OUTRA_NATUREZA > ?', [l0])).map((x) => x.ID_DOCUMENTO_FINANCEIRO);
    out.documentosNovos = await t.banco.consultar(`select ${COLUNAS_DOC} from DOCUMENTO_FINANCEIRO where ID_DOCUMENTO_FINANCEIRO > ? order by ID_DOCUMENTO_FINANCEIRO`, [d0]);
    const ligados = new Set(out.ligacoes);
    const pais = new Set(out.documentosNovos.filter((d) => ligados.has(d.ID_DOCUMENTO_FINANCEIRO)).map((d) => d.ID_DOCUMENTO_FINANCEIRO));
    out.documentos = out.documentosNovos.filter((d) => ligados.has(d.ID_DOCUMENTO_FINANCEIRO) || pais.has(d.ID_DOCUMENTO_FINANCEIRO_PAI));
    out.orfaos = out.documentosNovos.filter((d) => !out.documentos.includes(d));
    return out;
  },
};
