// NMTZ-12472 — casos extras (04, 14, 08). Dados prontos: ver suite.js.
const D = { nome: 'QA12472 VAR COMPLETO SEM BARRAS', orig: 6051, copia: 6052, ifCopia: 7741 };
const TRIB = `select i.ID_ITEM, i.ID_TRIBUTACAO_ICMS icms, i.ID_TRIBUTACAO_IPI ipi, i.ID_TRIBUTACAO_PIS_COFINS pis, i.ALIQUOTA_ICMS, i.DATA_HORA_ULTIMA_ALTERACAO alt, i.VERSAO_REGISTRO ver from ITEM i where i.ID_ITEM = ?`;
const foto = async (t, id) => ({
  item: await t.banco.linha(TRIB, [id]),
  icmsUF: await t.banco.consultar('select * from ITEM_TRIBUTACAO_ICMS where ID_ITEM = ?', [id]),
  pisOp: await t.banco.consultar('select * from ITEM_TRIBUTACAO_PIS_COFINS where ID_ITEM = ?', [id]),
});

module.exports = {
  tarefa: 'NMTZ-12472',
  titulo: 'Casos extras NMTZ-12472',
  at: { url: 'https://erp-homologacao-nmtz-12472.viasoftcloud.com.br', base: 'frei nito' },
  dados: D,
  casos: [
    { id: 'X08b', titulo: 'Sonda (sem salvar): valores do item 6052 no diálogo da nota de entrada', origem: 'apoio ao caso 08', telas: ['Nota Fiscal'], esperado: 'qtd 10 x 5,00',
      async executar(t) { const { p, tela } = t; await tela.abrir(p, '/nota/nota-fiscal'); await tela.botao(p, 'Novo', { noDialogo: false }); await tela.semLoader(p);
        await tela.autocompleteRotulo(p, p, 'Natureza de Operação', 'COMPRA DE ME', 'COMPRA DE MERCADORIA');
        await tela.autocomplete(p, p.locator('input#pessoa:visible').first(), 'ADELMO', 'ADELMO LEHMKUHL CIA LTDA EPP');
        await tela.botao(p, 'Adicionar', { noDialogo: false }); const d = await tela.dialogo(p);
        await tela.autocomplete(p, d.locator('input#item'), '6052', '6052'); await tela.pronto(p, 1500);
        const ler = async () => d.evaluate((e) => [...e.querySelectorAll('input')].filter((x) => x.offsetParent).map((x) => x.id + '=' + x.value));
        const antes = await ler();
        const q = d.locator('input#quantidadeComercial'); await tela.digitar(p, q, '1', { atraso: 120 }); const casas = ((await q.inputValue()).split(',')[1] || '').length; await tela.digitar(p, q, tela.qtd(10, casas), { atraso: 120 });
        await tela.digitar(p, d.locator('input#valorUnitarioComercial'), tela.moeda(5), { atraso: 120 }); await tela.pronto(p, 800);
        t.anotar('SONDA casas=' + casas + ' antes=' + JSON.stringify(antes) + ' depois=' + JSON.stringify(await ler()) + ' textoDlg=' + tela.limpo(await d.innerText()).slice(0, 700)); t.confere('leu', true, true); } },
    { id: '08e', titulo: 'Nota de entrada do 6052 na 1001 e fotos de estoque antes/depois', origem: 'Caso de Teste 08', telas: ['Nota Fiscal'],
      esperado: 'saldo só no ITEM_FILIAL 7741 (6052/1001); 7738/7739 (6051) sem linhas de saldo.',
      async executar(t) {
        const f = (t2) => t2.banco.consultar('select ID_ITEM_FILIAL,ID_LOCAL_ESTOQUE,DATA_SALDO,SALDO_INICIAL,QUANTIDADE_ENTRADA,QUANTIDADE_SAIDA,SALDO_FINAL from ESTOQUE_SALDO where ID_ITEM_FILIAL in (7738,7739,7741,7743) order by 1,3', []);
        const a = await f(t); t.anotar('SALDO ANTES: ' + JSON.stringify(a)); t.confere('sem saldo antes', a.length, 0);
        const r = await t.passos.fiscal.notaFiscal.entradaTerceiros({ natureza: 'COMPRA DE MERCADORIA', pessoa: 'ADELMO LEHMKUHL CIA LTDA EPP', itens: [{ item: 'QA12472 VAR COMPLETO SEM BARRAS', qtd: 10, vu: 5 }] });
        t.anotar('NOTA ENTRADA: ' + JSON.stringify(r));
        const d = await f(t); t.anotar('SALDO DEPOIS: ' + JSON.stringify(d));
        const it = await t.banco.consultar('select * from NOTA_FISCAL_ITEM where ID_NOTA_FISCAL = ?', [r.id]); t.anotar('NF_ITEM: ' + JSON.stringify(it));
        const nf = await t.banco.linha('select ID_FILIAL, ENTRADA_SAIDA, ID_SITUACAO_DOCUMENTO, VALOR_TOTAL_ITEM from NOTA_FISCAL where ID_NOTA_FISCAL = ?', [r.id]); t.anotar('NF: ' + JSON.stringify(nf));
        t.confere('nota na filial 3', Number(nf.ID_FILIAL), 3);
        t.confere('saldo 7741 = 10', Number((d.find((x) => Number(x.ID_ITEM_FILIAL) === 7741) || {}).SALDO_FINAL), 10);
        t.confere('6051 sem saldo', d.filter((x) => [7738, 7739].includes(Number(x.ID_ITEM_FILIAL))).length, 0);
        t.confere('6055 sem saldo', d.filter((x) => Number(x.ID_ITEM_FILIAL) === 7743).length, 0);
      } },
    { id: 'X08a', titulo: 'Explorar opções do item 6052 na nota (1001)', origem: 'apoio ao caso 08', telas: ['Nota Fiscal'], esperado: 'opções do autocomplete',
      async executar(t) { const { p, tela } = t; await t.passos.geral.estabelecimento.trocar({ codigo: 1001 }); await tela.abrir(p, '/nota/nota-fiscal'); await tela.botao(p, 'Novo', { noDialogo: false }); await tela.semLoader(p);
        await tela.autocompleteRotulo(p, p, 'Natureza de Operação', 'COMPRA DE ME', 'COMPRA DE MERCADORIA');
        await tela.autocomplete(p, p.locator('input#pessoa:visible').first(), 'ADELMO', 'ADELMO LEHMKUHL CIA LTDA EPP');
        await tela.botao(p, 'Adicionar', { noDialogo: false }); const d = await tela.dialogo(p); const i = d.locator('input#item'); await i.click(); await i.fill(''); const o = {}; for (const q of ['6052', '6051', '6055', 'QA12472 VAR COMPLETO SEM']) { await i.click(); await i.fill(''); await p.keyboard.type(q, { delay: 50 }); await tela.pronto(p, 1500); o[q] = (await p.locator('li[role=option]:visible').allInnerTexts()).map(tela.limpo); }
        t.anotar('ITEM OPC: ' + JSON.stringify(o) + ' | HEADER: ' + tela.limpo(await p.locator('body').innerText()).slice(0, 70)); t.confere('leu', true, true); } },
    { id: 'X14e', titulo: 'Listar opções de local origem/destino na transferência interna', origem: 'apoio', telas: ['Transferência'], esperado: 'opções',
      async executar(t) { const { p, tela } = t; await t.passos.geral.estabelecimento.trocar({ codigo: 1000 });
        await tela.abrir(p, '/fiscal/transferencia-locais-estoque'); await tela.botao(p, 'Novo', { noDialogo: false }); await tela.pronto(p, 1500);
        const inp = (id) => p.locator('input#' + id + ':visible').first();
        const nat = {}; for (const q of ['T', 'Trans', 'Sa', 'Ent', 'Filial']) { const i = inp('naturezaOperacaoFilial'); await i.click(); await i.fill(''); await p.keyboard.type(q, { delay: 60 }); await tela.pronto(p, 1500); nat[q] = (await p.locator('li[role=option]:visible').allInnerTexts()).map(tela.limpo); }
        t.anotar('NAT: ' + JSON.stringify(nat));
        await tela.autocomplete(p, inp('naturezaOperacaoFilial'), 'Transfer', 'TRANSFERÊNCIA DE LOCAL DE ESTOQUE (INTERNO)');
        const lista = async (id, q) => { const i = inp(id); await i.click(); await i.fill(''); await p.keyboard.type(q, { delay: 60 }); await tela.pronto(p, 1500); const o = (await p.locator('li[role=option]:visible').allInnerTexts()).map(tela.limpo); return o; };
        const o = await lista('localEstoqueOrigem', 'E'); await tela.autocomplete(p, inp('localEstoqueOrigem'), 'ESTOQUE PAD', 'ESTOQUE PADRÃO');
        const d = await lista('localEstoqueDestino', 'F');
        t.anotar('OPC origem: ' + JSON.stringify(o) + ' | destino: ' + JSON.stringify(d) + ' | campos visíveis: ' + JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('label')].filter((e) => e.offsetParent).map((e) => e.innerText.trim()))));
        t.confere('leu', true, true); } },
    { id: 'X14d', titulo: 'Explorar autocomplete natureza', origem: 'apoio', telas: ['Transferência'], esperado: 'opções',
      async executar(t) { const { p, tela } = t; await tela.abrir(p, '/fiscal/transferencia-locais-estoque'); await tela.botao(p, 'Novo', { noDialogo: false }); await tela.pronto(p, 1500);
        const filial = tela.limpo(await p.locator('body').innerText()).slice(0, 80);
        await p.locator('p-autocomplete#naturezaOperacaoFilial button').first().click(); await tela.pronto(p, 1500);
        const ops = (await p.locator('li[role=option]:visible').allInnerTexts()).map(tela.limpo);
        t.anotar('FILIAL: ' + filial + ' | OPCOES: ' + JSON.stringify(ops)); t.confere('leu', true, true); } },
    { id: 'X14c', titulo: 'Explorar diálogo do item na transferência', origem: 'apoio ao caso 14', telas: ['Transferência entre Locais de Estoque'], esperado: 'ler campos do item',
      async executar(t) { await t.passos.geral.estabelecimento.trocar({ codigo: 1000 });
        const r = await t.passos.estoque.transferenciaLocaisEstoque.lancar({ buscaNatureza: 'Transfer', natureza: 'TRANSFERÊNCIA DE LOCAL DE ESTOQUE (INTERNO)', origem: 'ESTOQUE PADRÃO', destino: 'FILIAL FREI BRUNO', explorar: true });
        t.anotar('DLG: ' + JSON.stringify(r)); t.confere('diálogo do item abriu', !!r.dialogoItem, true); } },
    { id: 'X14b', titulo: 'Explorar tela de transferência', origem: 'apoio ao caso 14', telas: ['Transferência entre Locais de Estoque'], esperado: 'ler campos',
      async executar(t) { const r = await t.passos.estoque.transferenciaLocaisEstoque.lerTela(); t.anotar('TELA: ' + JSON.stringify(r)); t.confere('abriu', /transfer/i.test(r.url), true); } },
    { id: 'X14a', titulo: 'Explorar menu Processos > Estoque', origem: 'apoio ao caso 14', telas: ['Menu'], esperado: 'achar a rota da Transferência entre Locais de Estoque',
      async executar(t) { const r = await t.passos.geral.menu.lerMenuProcessosEstoque(); t.anotar('MENU: ' + JSON.stringify(r)); t.confere('leu o menu', !!r.grupos.length, true); } },
    { id: '04', titulo: 'Manter o item original da filial 1 inalterado após o cadastro pela sugestão',
      origem: 'Caso de Teste 04', telas: ['Item'],
      esperado: 'alterar ICMS/IPI/PIS-COFINS da cópia 6052 (1001) muda só o 6052; o 6051 mantém 480/403/481.',
      async executar(t) {
        const a6051 = await foto(t, D.orig), a6052 = await foto(t, D.copia);
        t.anotar('ANTES 6051: ' + JSON.stringify(a6051)); t.anotar('ANTES 6052: ' + JSON.stringify(a6052));
        const r = await t.passos.cadastros.item.editarTributacao({ id: D.ifCopia,
          icms: ['Tributado', 'Frei Bruno - ICMS - Tributado 100% - Aliquota 17 % CST 00'],
          ipi: ['Tributado', 'IPI - Tributado - 9.75%'] });
        t.anotar('PIS/COFINS não alterado: o autocomplete de PIS/COFINS do item não devolve opções para nenhuma busca testada (CST 01, Frei Bruno - PIS) — limitação a investigar fora da tarefa');
        t.anotar('TELA: ' + JSON.stringify(r));
        const d6051 = await foto(t, D.orig), d6052 = await foto(t, D.copia);
        t.anotar('DEPOIS 6051: ' + JSON.stringify(d6051)); t.anotar('DEPOIS 6052: ' + JSON.stringify(d6052));
        t.confere('salvou', r.salvo.status, 'salvo');
        t.confere('6052 ICMS mudou', Number(d6052.item.icms), 483);
        t.confere('6052 IPI mudou', Number(d6052.item.ipi), 400);
        t.confere('6051 ICMS inalterado', Number(d6051.item.icms), Number(a6051.item.icms));
        t.confere('6051 IPI inalterado', Number(d6051.item.ipi), Number(a6051.item.ipi));
        t.confere('6051 PIS/COFINS inalterado', Number(d6051.item.pis), Number(a6051.item.pis));
        t.confere('6051 tabelas por UF inalteradas', d6051.icmsUF.length + '/' + d6051.pisOp.length, a6051.icmsUF.length + '/' + a6051.pisOp.length);
        t.confere('6051 versão/data de alteração inalteradas', String(d6051.item.ver) + String(d6051.item.alt), String(a6051.item.ver) + String(a6051.item.alt));
      } },
  ],
};
