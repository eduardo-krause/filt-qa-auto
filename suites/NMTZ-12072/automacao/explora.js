module.exports = { tarefa: 'NMTZ-12072', titulo: 'explora moeda diária', at: { url: 'https://erp-homologacao-nmtz-12072.viasoftcloud.com.br', base: 'AT: nmtz-12072' }, dados: {},
 casos: [{ id: 'lista', titulo: 'olhar listagem', telas: ['Moeda diária'], async executar(t) {
   const { p, tela } = t;
   await tela.abrir(p, '/fiscal/moeda-diaria');
   const ids = await p.locator('input:visible').evaluateAll((l) => l.map((i) => i.id + '|' + i.name));
   await p.locator('button:visible').nth(4).click().catch(() => {});
   await tela.pronto(p, 500);
   await tela.digitar(p, p.locator('input#filtro-id'), '123', { tab: false });
   await tela.botao(p, 'Filtrar', { noDialogo: false, qual: 'last' }); await tela.pronto(p, 1500);
   t.guardar('linhas', await p.locator('tbody tr').allInnerTexts());
   await p.locator('tbody tr').first().locator('td').nth(2).click(); await tela.pronto(p, 2000);
   t.guardar('url', p.url());
   await p.screenshot({ path: '/home/ana_cherobim/.claude/historico-validacoes/NMTZ-12072/moeda-linha.png' });
   t.guardar('campos', await p.locator('input:visible').evaluateAll((l) => l.map((i) => i.id + '|' + i.value + '|' + i.disabled + '|' + i.readOnly)));
   t.guardar('botoes', await p.locator('button:visible').allInnerTexts());
   t.confere('ok', true, true);
 } }] };
