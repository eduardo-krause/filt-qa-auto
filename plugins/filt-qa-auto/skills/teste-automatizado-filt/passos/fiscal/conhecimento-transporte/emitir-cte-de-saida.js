// Tela: Movimentações Fiscais › Conhecimento de Transportes (/fiscal/conhecimento-de-transporte) — CT-e próprio (saída)
// Pré-condições da base: pessoa da filial com a atribuição Transportadora (+ RNTRC) e série padrão do modelo 57 na filial;
// sem elas a natureza CT-E SAÍDA é limpa ao ser escolhida.
const { limpo, observar, dropdown } = require('../../_comum');

module.exports = {
  // args: { natureza: 'CT-E SAÍDA', tomador: 'Destinatário', remetente, destinatario, recebedor? (padrão: destinatário), destinatarioId, nota (NUMERO_DOCUMENTO de venda do destinatário),
  //         cidade, itemPredominante, valorCarga, quantidade, tipoMedida, valor (frete), operacaoFiscal: '5353', cst: '00',
  //         duplicata?: { conta, parcelamento }, salvar?: false (só preenche e devolve o estado) }
  // devolve { id (ID_CONHECIMENTO_TRANSPORTE do banco), cte (linha do banco), eventos, errosApi, titulos, estado? }
  async saida(t, a) {
    const { p, tela } = t;
    tela.exigirDfe();
    const antes = Number(await t.banco.valor('select coalesce(max(ID_CONHECIMENTO_TRANSPORTE),0) from CONHECIMENTO_TRANSPORTE')) || 0;
    const desde = await t.passos.financeiro.lancamentosFinanceiros.ultimoTitulo();
    await tela.abrir(p, '/fiscal/conhecimento-de-transporte');
    await tela.botao(p, 'Novo', { noDialogo: false });
    await tela.semLoader(p);
    await tela.autocompleteRotulo(p, p, 'Natureza de Operação', 'CT-E SA', a.natureza || 'CT-E SAÍDA'); await tela.pronto(p, 2000);
    const nat = await p.locator('input#naturezaOperacaoFilial').inputValue();
    if (!nat) throw new Error('natureza CT-E SAÍDA foi limpa ao ser escolhida (avisos: ' + (await tela.toasts(p)).join(' | ') + ')');
    await dropdown(t, p, 'Tomador', a.tomador || 'Destinatário');
    // Remetente/Destinatário: digitar e escolher deixa vazio → abrir pela seta do campo e clicar a opção (como no CT-e de entrada)
    // Recebedor é obrigatório na tela (padrão: o destinatário)
    for (const [id, nome] of [['pessoaRemetente', a.remetente], ['pessoaDestinatario', a.destinatario], ['pessoaRecebedor', a.recebedor || a.destinatario]]) {
      const inp = p.locator(`input#${id}`).first();
      await inp.click(); await inp.fill(''); await p.keyboard.type(nome.slice(0, 12), { delay: 40 }); await tela.pronto(p, 1200);
      let op = p.locator('.p-autocomplete-panel:visible li').filter({ hasText: nome }).first();
      if (await op.count()) { await op.click(); await tela.pronto(p, 1200); }
      if (!(await inp.inputValue())) {
        t.anotar(`ATENÇÃO: ${id} — digitar e escolher a opção deixou o campo vazio; escolhido pela seta do campo`);
        await p.locator(`#${id} button, p-autocomplete[inputid=${id}] button`).first().click(); await tela.pronto(p, 1500);
        await p.locator('li[role=option]:visible', { hasText: nome }).first().click(); await tela.pronto(p, 1200);
      }
      if (!(await inp.inputValue())) throw new Error(`${id} ficou vazio`);
    }
    // documento referenciado (a pessoa do filtro já vem do destinatário)
    await tela.botao(p, 'Adicionar Documento', { noDialogo: false });
    const dlg = await tela.dialogo(p);
    await dlg.locator('button.btn-filtrar-default').first().click(); await tela.pronto(p, 2500);
    const row = dlg.locator('tbody tr', { hasText: String(a.nota) }).first();
    if (!(await row.count())) throw new Error(`nota ${a.nota} não aparece em Adicionar Documento (linhas: ${(await dlg.locator('tbody tr').allInnerTexts()).map(limpo).slice(0, 5).join(' | ')})`);
    await row.locator('.p-checkbox-box, .p-radiobutton-box').first().click(); await tela.esperar(p, 400);
    await tela.botao(p, 'Finalizar', { escopo: dlg }); await tela.pronto(p, 1500);
    for (const id of ['cidadeColeta', 'cidadeEntrega', 'cidadeServicos']) await tela.autocomplete(p, p.locator(`input#${id}`).first(), a.cidade.slice(0, 12), a.cidade);
    await tela.digitar(p, p.locator('input#itemPredominante'), a.itemPredominante);
    await tela.digitar(p, p.locator('input#valorTotalCarga'), tela.moeda(a.valorCarga));
    await tela.digitar(p, p.locator('input#quantidade'), String(Math.round(Number(a.quantidade) * 10000)));   // máscara de 4 casas: digita os dígitos
    await tela.digitar(p, p.locator('input#tipoMedida'), a.tipoMedida);
    const linhaFrete = p.locator('tr', { hasText: 'Frete' }).last();
    await tela.digitar(p, linhaFrete.locator('input').last(), tela.moeda(a.valor));
    // Tributação: botão Calcular (regra de tributação da base); operação fiscal e CST só são digitados se o Calcular não preencher
    if (a.calcular !== false) { await p.getByRole('button', { name: 'Calcular', exact: true }).first().click(); await tela.pronto(p, 2000); }
    if (!(await p.locator('input#operacaoFiscal').inputValue()) && a.operacaoFiscal) await tela.autocomplete(p, p.locator('input#operacaoFiscal').first(), a.operacaoFiscal, a.operacaoFiscal);
    if (!(await p.locator('input#cstIcms').inputValue()) && a.cst) await tela.autocomplete(p, p.locator('input#cstIcms').first(), a.cst, a.cst);
    const tributos = {}; for (const id of ['operacaoFiscal', 'cstIcms', 'valorBaseCalculoIcms', 'aliquotaIcms', 'valorIcms']) tributos[id] = await p.locator('input#' + id).first().inputValue().catch(() => '');
    t.anotar('tributação do CT-e: ' + JSON.stringify(tributos) + ' · avisos: ' + JSON.stringify(await tela.toasts(p)));
    if (a.salvar === false) {
      const invalidos = await p.locator('.ng-invalid:not(form):not(ng-form)').evaluateAll((es) => [...new Set(es.filter((e) => e.offsetParent).map((e) => e.id || e.getAttribute('name') || e.tagName.toLowerCase()))]);
      return { id: null, estado: { invalidos, toasts: await tela.toasts(p) } };
    }
    const s = await tela.salvar(p);
    if (s.status !== 'acerto_financeiro') {
      const corpo = limpo(await p.locator('body').innerText()); const i = corpo.indexOf('Campos obrigatórios');
      throw new Error(`o Salvar do CT-e não abriu o Acerto Financeiro (status ${s.status}; ${[...s.toasts, ...s.dialogos].join(' | ').slice(0, 400)}${i >= 0 ? '; ' + corpo.slice(i, i + 300) : ''})`);
    }
    if (a.duplicata) await t.passos.financeiro.acertoFinanceiro.duplicata({ conta: a.duplicata.conta, parcelamento: a.duplicata.parcelamento });
    if (a.salvar === 'ate-acerto') return { id: null, estado: { dialogos: await tela.textoDialogos(p), toasts: await tela.toasts(p), botoes: (await p.locator('button:visible').allInnerTexts()).map(limpo).filter(Boolean) } };
    const obs = await observar(t, p.locator('button:has-text("Salvar")').first(), { minimo: 8000, limite: 240000 });
    if (obs.eventos.some((e) => /Transmiss/i.test(e) && /Produ[cç][aã]o/i.test(e) && !/Homologa/i.test(e))) throw new Error('ALERTA: transmissão em ambiente de PRODUÇÃO na tela — parar e avisar a pessoa.');
    // a geração do boleto do CT-e roda depois da autorização: continua olhando os toasts (até 30 s antes e 8 s depois de fechar os diálogos)
    const extra = async (ms, parar) => {
      const ini = Date.now();
      while (Date.now() - ini < ms) {
        const r = await p.evaluate(() => [...document.querySelectorAll('.p-toast-message')].map((x) => ({ c: ((x.className.match(/p-toast-message-(success|info|warn|error)/) || [])[1] || ''), tx: x.innerText }))).catch(() => []);
        for (const x of r) {
          const tx = limpo(x.tx); t.severidades = t.severidades || [];
          if (!t.severidades.some((s) => s.texto === tx.slice(0, 300) && s.classe === x.c)) t.severidades.push({ classe: x.c, texto: tx.slice(0, 300) });
          const ev = 'TOAST: ' + tx; if (!obs.eventos.includes(ev)) obs.eventos.push(ev);
        }
        if (parar && obs.eventos.some((e) => parar.test(e))) return;
        await p.waitForTimeout(400);
      }
    };
    await extra(30000, /boleto/i);
    for (const b of ['Fechar', 'Ok', 'OK', 'Não']) { const d = await tela.dialogo(p); if (d && (await tela.temBotao(p, b, d))) await tela.botao(p, b, { escopo: d }); }
    await extra(8000);
    const id = await t.banco.valor('select max(ID_CONHECIMENTO_TRANSPORTE) from CONHECIMENTO_TRANSPORTE where ID_CONHECIMENTO_TRANSPORTE > ?', [antes]);
    if (!id) {
      const corpo = limpo(await p.locator('body').innerText()); const i = corpo.indexOf('Campos obrigatórios');
      const invalidos = await p.locator('.ng-invalid:not(form):not(ng-form)').evaluateAll((es) => [...new Set(es.filter((e) => e.offsetParent).map((e) => e.id || e.getAttribute('name') || e.tagName.toLowerCase()))]);
      if (a.print) await p.screenshot({ path: a.print });
      throw new Error('CT-e não foi gravado (eventos: ' + obs.eventos.join(' | ').slice(0, 400) + '; inválidos: ' + invalidos.join(',') + (i >= 0 ? '; ' + corpo.slice(i, i + 400) : '') + ')');
    }
    const cte = id ? await t.banco.linha('select ID_CONHECIMENTO_TRANSPORTE, NUMERO_DOCUMENTO, SERIE, ENTRADA_SAIDA, ID_SITUACAO_DOCUMENTO from CONHECIMENTO_TRANSPORTE where ID_CONHECIMENTO_TRANSPORTE = ?', [id]) : null;
    const titulos = a.destinatarioId ? await t.passos.financeiro.lancamentosFinanceiros.titulosDesde({ desde, pessoaId: a.destinatarioId }) : [];
    return { id: id ? Number(id) : null, cte, eventos: obs.eventos.map((e) => limpo(e).slice(0, 600)), errosApi: obs.errosApi, titulos };
  },
};
