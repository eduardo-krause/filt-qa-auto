// Tela: Processos › Financeiro › Lançamentos Financeiros (/financeiro/lancamento-financeiro) — lançamento recebido com o acerto em Dinheiro ou PIX (sem cartão).
// Fluxo: Natureza, Pessoa, Conta Contábil, Valor › Salvar (abre o Acerto) › aba da forma (Dinheiro | PIX) › [Conta Bancária/Caixa] › Salvar (da forma) › Concluir › Salvar do lançamento.
// args: { natureza, pessoa, pessoaId, contaContabil, valor, forma: 'Dinheiro' | 'PIX', conta?: 'CAIXA PADR' (Conta Bancária/Caixa, se o acerto pedir), filial?: '1000' }
// NÃO esconde bloqueio: devolve as mensagens exatas (toast/diálogo, com a severidade) e erros de API.
// devolve { gravou, lancamento (id do banco ou null), mensagens, etapas, errosApi, textoDaForma (texto do acerto com a forma escolhida), documentos, documentosNovos, orfaos }
const cartaoAcerto = require('../../_cartao-acerto');
const tef = require('../../_tef');
const rede = require('../../../motor/lib/rede');

const COLUNAS_DOC = `ID_DOCUMENTO_FINANCEIRO, NUMERO_DOCUMENTO, NUMERO_PARCELA, VALOR_DOCUMENTO_FINANCEIRO as VALOR, PERCENTUAL_TAXA_CARTAO, ID_CARTAO,
  ID_DOCUMENTO_FINANCEIRO_PAI, STATUS, TIPO_DOCUMENTO_FINANCEIRO, DATA_VENCIMENTO`;

module.exports = {
  async criarLancamentoComForma(t, a) {
    const { p, tela } = t;
    const ini = Date.now();
    if (a.filial) {
      const atual = tela.limpo(await p.evaluate(() => [...document.querySelectorAll('.toolbar-btn-empresa')].map((e) => e.textContent).join(' ')).catch(() => ''));
      if (!new RegExp('(^|\\s)' + a.filial + '(\\s|$)').test(atual)) await t.passos.geral.estabelecimento.trocar({ codigo: a.filial });
    }
    const l0 = Number(await t.banco.valor('select coalesce(max(ID_LANCAMENTO_OUTRA_NATUREZA),0) from LANCAMENTO_OUTRA_NATUREZA')) || 0;
    const d0 = Number(await t.banco.valor('select coalesce(max(ID_DOCUMENTO_FINANCEIRO),0) from DOCUMENTO_FINANCEIRO')) || 0;
    await tela.abrir(p, '/financeiro/lancamento-financeiro');
    await tela.botao(p, 'Novo', { noDialogo: false });
    await tef.observarMensagens(p);
    await tela.autocompleteRotulo(p, p, 'Natureza Operação', a.natureza.slice(0, 12), a.natureza);
    await tela.autocompleteRotulo(p, p, 'Pessoa', a.pessoa.slice(0, 12), a.pessoaOpcao || a.pessoa);
    await tela.confirmar(p, ['Sim']);   // "Limite de crédito", quando a pessoa tem
    await tela.autocompleteRotulo(p, p, 'Conta Contábil', a.contaContabil.slice(0, 12), a.contaContabil);
    await tela.digitar(p, tela.campo(p, 'Valor Lançamento'), tela.moeda(a.valor));
    const out = { etapas: [], mensagens: [] };
    let m0 = (await tef.mensagens(p)).length;
    const s = await tela.salvar(p);
    out.etapas.push({ etapa: 'Salvar do lançamento (abre o Acerto)', mensagens: await cartaoAcerto.mensagensDesde(p, m0) });
    if (s.status !== 'acerto_financeiro') throw new Error(`o Salvar não abriu o Acerto Financeiro (avisos: ${[...s.toasts, ...s.dialogos].join(' | ').slice(0, 300) || 'nenhum'})`);
    const dlg = p.locator('.p-dialog:visible').filter({ hasText: 'Formas de Pagamento' }).last();
    m0 = (await tef.mensagens(p)).length;
    if (!(await dlg.getByText(a.forma, { exact: true }).count())) {
      const abas = cartaoAcerto.limpo(await dlg.innerText()).slice(0, 400);
      const v = dlg.getByRole('button', { name: 'Voltar' }).first();
      if (await v.count()) { await v.click(); await tela.pronto(p, 800); }   // sai do acerto sem gravar
      throw new Error(`a forma "${a.forma}" não existe no Acerto Financeiro deste lançamento (acerto mostra: ${abas})`);
    }
    await dlg.getByText(a.forma, { exact: true }).first().click(); await tela.pronto(p, 1200);
    out.textoDaForma = cartaoAcerto.limpo(await dlg.innerText());
    if (a.conta) await tela.autocompleteRotulo(p, dlg, 'Conta Bancária/Caixa', a.conta);
    out.etapas.push({ etapa: `Escolher ${a.forma}`, mensagens: await cartaoAcerto.mensagensDesde(p, m0) });
    const fim = await cartaoAcerto.salvarEConcluirCartao(t, dlg);
    out.etapas.push(...fim.etapas);
    out.acertoFechou = fim.fechou;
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
    const lanc = await t.banco.linha('select * from LANCAMENTO_OUTRA_NATUREZA where ID_LANCAMENTO_OUTRA_NATUREZA > ? and ID_PESSOA = ? order by 1 desc limit 1', [l0, a.pessoaId]);
    out.gravou = !!lanc; out.lancamento = lanc ? lanc.ID_LANCAMENTO_OUTRA_NATUREZA : null;
    out.documentosNovos = await t.banco.consultar(`select ${COLUNAS_DOC} from DOCUMENTO_FINANCEIRO where ID_DOCUMENTO_FINANCEIRO > ? order by ID_DOCUMENTO_FINANCEIRO`, [d0]);
    const lig = (await t.banco.consultar('select ID_DOCUMENTO_FINANCEIRO from LANCAMENTO_OUTRA_NATUREZA_DOCUMENTO_FINANCEIRO where ID_LANCAMENTO_OUTRA_NATUREZA > ?', [l0])).map((x) => x.ID_DOCUMENTO_FINANCEIRO);
    out.documentos = out.documentosNovos.filter((d) => lig.includes(d.ID_DOCUMENTO_FINANCEIRO) || lig.includes(d.ID_DOCUMENTO_FINANCEIRO_PAI));
    out.orfaos = out.documentosNovos.filter((d) => !out.documentos.includes(d));
    return out;
  },
};
