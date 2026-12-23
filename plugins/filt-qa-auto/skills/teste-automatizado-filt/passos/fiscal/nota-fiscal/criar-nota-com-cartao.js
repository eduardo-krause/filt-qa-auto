// Tela: Movimentações Fiscais › Nota Fiscal (/nota/nota-fiscal)
const cartaoAcerto = require('../../_cartao-acerto');
const tef = require('../../_tef');
const rede = require('../../../motor/lib/rede');
const { limpo, observar, dropdown } = require('../../_comum');

const COLUNAS_DOC = `ID_DOCUMENTO_FINANCEIRO, NUMERO_DOCUMENTO, NUMERO_PARCELA, VALOR_DOCUMENTO_FINANCEIRO as VALOR, PERCENTUAL_TAXA_CARTAO, ID_TAXA_CARTAO_PARCELAS,
  ID_CARTAO, ID_FILIAL, ID_DOCUMENTO_FINANCEIRO_PAI, STATUS, TIPO_DOCUMENTO_FINANCEIRO, DATA_VENCIMENTO, NSU, CODIGO_AUTORIZACAO`;

module.exports = {
  // NF-e de venda própria (saída) com 1 item e acerto em CARTÃO (cobrança Manual), na filial logada (ou em `filial`).
  // args: { natureza, pessoa, pessoaId, item, qtd: 1, valorUnitario, local?: regex do local de estoque (padrão "PADR"),
  //   cartao: 'QA CARTAO A' (descrição ou id), parcelas: N (1 = à vista), filial?: '1000', operadora?, bandeira? (senão lidas do cadastro do cartão), nsu?, autorizacao?,
  //   soAteOAcerto?: true (preenche o Cartão no acerto e LÊ da tela o que ela exibe — taxa por parcela — sem Salvar/Concluir; sai do acerto sem gravar) }
  // NÃO esconde bloqueio: devolve as mensagens exatas (toast/diálogo, com a severidade) e erros de API.
  // devolve { gravou, nota ({ID_NOTA_FISCAL, NUMERO_DOCUMENTO, SERIE, ID_FILIAL, VALOR_TOTAL..., STATUS} | null), mensagens: [textos], etapas, errosApi, cartao,
  //   documentos (DOCUMENTO_FINANCEIRO da nota: ID, NUMERO_PARCELA, VALOR, PERCENTUAL_TAXA_CARTAO, ID_TAXA_CARTAO_PARCELAS...), documentosNovos, orfaos,
  //   exibidoNoAcerto: { textoAntesDeAdicionar, textoDepoisDeAdicionar, taxasExibidas: ['3,60%', ...] (todo "n,nn%" do texto do acerto) } }
  async criarNotaComCartao(t, a) {
    const { p, tela } = t;
    tela.exigirDfe();
    const ini = Date.now();
    if (a.filial) {
      const atual = tela.limpo(await p.evaluate(() => [...document.querySelectorAll('.toolbar-btn-empresa')].map((e) => e.textContent).join(' ')).catch(() => ''));
      if (!new RegExp('(^|\\s)' + a.filial + '(\\s|$)').test(atual)) await t.passos.geral.estabelecimento.trocar({ codigo: a.filial });
    }
    const cartao = await cartaoAcerto.resolverCartao(t, a);   // navega para o cadastro do cartão: antes de abrir a nota
    const nf0 = Number(await t.banco.valor('select coalesce(max(ID_NOTA_FISCAL),0) from NOTA_FISCAL')) || 0;
    const d0 = Number(await t.banco.valor('select coalesce(max(ID_DOCUMENTO_FINANCEIRO),0) from DOCUMENTO_FINANCEIRO')) || 0;
    await tela.abrir(p, '/nota/nota-fiscal');
    await tela.botao(p, 'Novo', { noDialogo: false, qual: 0 });
    await tef.observarMensagens(p);
    await tela.autocompleteRotulo(p, p, 'Natureza de Operação', a.natureza.slice(0, 12), a.natureza);
    const lab = p.locator('label:visible').filter({ hasText: /^\s*Pessoa\s*\*?\s*$/ }).first();
    await tela.autocomplete(p, lab.locator('xpath=following::input[1]'), a.pessoa.slice(0, 12), a.pessoa);
    await tela.botao(p, 'Adicionar', { noDialogo: false });
    const dlg = p.locator('.p-dialog:visible').last();
    await tela.autocomplete(p, dlg.locator('input#item'), a.item.slice(0, 12), a.item);
    await tela.pronto(p, 1500);
    await tela.digitar(p, dlg.locator('input#quantidadeComercial'), String(a.qtd || 1), { atraso: 120 });
    await tela.digitar(p, dlg.locator('input#valorUnitarioComercial'), tela.moeda(a.valorUnitario), { atraso: 120 });
    const box = dlg.locator('p-autocomplete#localEstoque');
    if ((await box.count()) && (await box.evaluate((e) => e.classList.contains('ng-invalid')))) {
      await box.locator('button').click(); await tela.pronto(p, 1000);
      const ops = p.locator('li[role=option]:visible'); const tx = (await ops.allInnerTexts()).map(tela.limpo);
      const i = tx.findIndex((x) => new RegExp(a.local || 'PADR').test(x)); await ops.nth(i < 0 ? 0 : i).click(); await tela.pronto(p, 800);
    }
    const add = dlg.getByRole('button', { name: 'Adicionar', exact: true });
    for (let k = 0; k < 20 && (await add.isDisabled()); k++) await tela.esperar(p, 1000);
    if (await add.isDisabled()) throw new Error(`botão Adicionar do item ${a.item} não habilitou`);
    await add.click(); await tela.pronto(p, 1500);
    const erroItem = (await tela.toasts(p)).join(' ');
    if (erroItem) t.anotar('aviso ao adicionar o item: ' + erroItem);
    if (await tela.temBotao(p, 'Cancelar', dlg)) await dlg.getByRole('button', { name: 'Cancelar', exact: true }).click();
    await tela.pronto(p);
    await dropdown(t, p, 'Tipo do Frete', 'Sem Ocorr');
    const out = { cartao, etapas: [], mensagens: [] };
    let m0 = (await tef.mensagens(p)).length;
    const s = await tela.salvar(p);
    out.etapas.push({ etapa: 'Salvar da nota (abre o Acerto)', mensagens: await cartaoAcerto.mensagensDesde(p, m0) });
    if (s.status !== 'acerto_financeiro') throw new Error(`o Salvar da nota não abriu o Acerto Financeiro (avisos: ${[...s.toasts, ...s.dialogos].join(' | ').slice(0, 300) || 'nenhum'})`);
    const ac = p.locator('.p-dialog:visible').filter({ hasText: 'Formas de Pagamento' }).last();
    const ad = await cartaoAcerto.adicionarCartaoManual(t, ac, { tipo: cartao.tipo, parcelas: a.parcelas, operadora: cartao.operadora, bandeira: cartao.bandeira, nsu: a.nsu, autorizacao: a.autorizacao });
    out.etapas.push({ etapa: 'Preencher Cartão (ao informar Número de Parcelas)', mensagens: ad.avisoAoInformarParcelas });
    out.etapas.push({ etapa: 'Adicionar (Cartão Manual)', mensagens: ad.mensagensAoAdicionar, adicionado: ad.adicionado, cartoesAdicionados: ad.cartoesAdicionados });
    const pcts = (x) => (x.match(/\d+(?:[.,]\d+)?\s*%/g) || []).map((v) => v.replace(/\s+/g, ''));
    out.exibidoNoAcerto = { textoAntesDeAdicionar: ad.textoAntesDeAdicionar, textoDepoisDeAdicionar: ad.textoDepoisDeAdicionar,
      taxasExibidas: pcts(ad.textoDepoisDeAdicionar), taxasExibidasAntesDeAdicionar: pcts(ad.textoAntesDeAdicionar) };
    if (a.soAteOAcerto) {
      out.gravou = false; out.soAteOAcerto = true;
      // 2º ponto de leitura: Salvar da forma Cartão (ainda dentro do acerto) → o Resumo e o lápis da forma Cartão podem exibir a taxa por parcela
      const sf = ac.getByRole('button', { name: 'Salvar', exact: true }).first();
      if ((await sf.count()) && (await sf.isEnabled())) {
        m0 = (await tef.mensagens(p)).length;
        await sf.click(); await tela.pronto(p, 1500);
        out.etapas.push({ etapa: 'Salvar da forma Cartão (sem Concluir)', mensagens: await cartaoAcerto.mensagensDesde(p, m0) });
        const resumo = limpo(await ac.innerText());
        const cab = ac.locator('.box-resumo p-header').filter({ hasText: /Cart[ãa]o/ }).first();
        let apoisLapis = null;
        if (await cab.count()) {
          const lapis = cab.locator('xpath=following-sibling::div[contains(@class,"content-resumo")][1]').locator('app-editar').first();
          if (await lapis.count()) { await lapis.click(); await tela.pronto(p, 1200); apoisLapis = limpo(await ac.innerText()); }
        }
        out.exibidoNoAcerto.depoisDeSalvarForma = resumo;
        out.exibidoNoAcerto.depoisDoLapisDaFormaCartao = apoisLapis;
        out.exibidoNoAcerto.taxasExibidasDepoisDeSalvarForma = pcts(resumo + ' ' + (apoisLapis || ''));
      } else out.exibidoNoAcerto.depoisDeSalvarForma = 'botão Salvar da forma Cartão desabilitado/ausente';
      out.mensagens = [...new Set(out.etapas.flatMap((e) => e.mensagens.map((m) => m.texto)))];
      // sai do acerto sem gravar
      const v = ac.getByRole('button', { name: /^(Voltar|Cancelar|Fechar)$/ }).first();
      if (await v.count()) { await v.click(); await tela.pronto(p, 800); }
      out.errosApi = rede.errosDesde(p, ini).slice(-10);
      out.notaGravadaNoBanco = Number(await t.banco.valor('select count(*) from NOTA_FISCAL where ID_NOTA_FISCAL > ?', [nf0]));
      return out;
    }
    const fim = await cartaoAcerto.salvarEConcluirCartao(t, ac);
    out.etapas.push(...fim.etapas);
    out.acertoFechou = fim.fechou;
    if (fim.fechou) {
      // Salvar da nota: o clique dispara a transmissão (homologação); observar junta os toasts/diálogos até as chamadas terminarem
      const obs = await observar(t, p.locator('button:has-text("Salvar")').first(), { minimo: 8000, limite: 240000 });
      if (obs.eventos.some((e) => /Transmiss/i.test(e) && /Produ[cç][aã]o/i.test(e) && !/Homologa/i.test(e))) throw new Error('ALERTA: transmissão em ambiente de PRODUÇÃO na tela — parar e avisar a pessoa.');
      out.etapas.push({ etapa: 'Salvar da nota (depois do Concluir)', mensagens: obs.eventos.map((e) => ({ tipo: /^TOAST/.test(e) ? 'toast' : 'dialogo', classe: '', texto: limpo(e).replace(/^(TOAST|DIALOGO): /, '').slice(0, 500) })) });
      for (const b of ['Fechar', 'Ok', 'OK', 'Não', 'Cancelar']) { const dd = await tela.dialogo(p); if (dd && (await tela.temBotao(p, b, dd))) await tela.botao(p, b, { escopo: dd }); }
    }
    if (!fim.fechou) { const v = ac.getByRole('button', { name: 'Voltar' }).first(); if (await v.count()) { await v.click(); await tela.pronto(p, 800); out.saiuDoAcertoPeloVoltar = true; } }   // não gravou: sai do acerto
    out.mensagens = [...new Set(out.etapas.flatMap((e) => e.mensagens.map((m) => m.texto)))];
    out.dialogosAbertosNoFim = await tela.textoDialogos(p);
    out.errosApi = rede.errosDesde(p, ini).slice(-10);
    // banco: o que foi gravado (a autorização na Sefaz é assíncrona: espera o STATUS por até 60 s)
    let nota = null;
    for (const t0 = Date.now(); Date.now() - t0 < 60000; await p.waitForTimeout(3000)) {
      nota = await t.banco.linha(`select n.ID_NOTA_FISCAL, n.ID_MODELO_DOCUMENTO, n.NUMERO_DOCUMENTO, n.SERIE, n.ID_PESSOA, n.ID_FILIAL, n.VALOR_TOTAL_CONTABIL, n.ID_SITUACAO_DOCUMENTO, e.STATUS
        from NOTA_FISCAL n left join NOTA_FISCAL_ELETRONICA e on e.ID_NOTA_FISCAL = n.ID_NOTA_FISCAL where n.ID_NOTA_FISCAL > ? order by n.ID_NOTA_FISCAL desc limit 1`, [nf0]);
      if (!nota || nota.STATUS) break;
    }
    out.gravou = !!nota; out.nota = nota;
    out.documentosNovos = await t.banco.consultar(`select ${COLUNAS_DOC} from DOCUMENTO_FINANCEIRO where ID_DOCUMENTO_FINANCEIRO > ? order by ID_DOCUMENTO_FINANCEIRO`, [d0]);
    const ligados = nota ? new Set((await t.banco.consultar('select ID_DOCUMENTO_FINANCEIRO from NOTA_FISCAL_DOCUMENTO_FINANCEIRO where ID_NOTA_FISCAL = ?', [nota.ID_NOTA_FISCAL])).map((x) => x.ID_DOCUMENTO_FINANCEIRO)) : new Set();
    const pais = new Set(out.documentosNovos.filter((d) => ligados.has(d.ID_DOCUMENTO_FINANCEIRO)).map((d) => d.ID_DOCUMENTO_FINANCEIRO));
    out.documentos = out.documentosNovos.filter((d) => ligados.has(d.ID_DOCUMENTO_FINANCEIRO) || pais.has(d.ID_DOCUMENTO_FINANCEIRO_PAI));
    out.orfaos = out.documentosNovos.filter((d) => !out.documentos.includes(d));
    return out;
  },
};
