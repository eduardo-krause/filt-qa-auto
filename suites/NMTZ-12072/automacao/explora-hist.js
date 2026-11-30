const fs = require('fs');
const SAIDA = '/home/ana_cherobim/.claude/historico-validacoes/NMTZ-12072/automacao/explora-saida';
module.exports = {
  tarefa: 'NMTZ-12072', titulo: 'explora histórico', at: { url: 'https://erp-homologacao-nmtz-12072.viasoftcloud.com.br', base: 'AT: nmtz-12072' }, dados: {},
  casos: [{ id: 'h', titulo: 'fluxo histórico', telas: ['Pessoa'], async executar(t) {
    const { p, tela } = t;
    await tela.abrir(p, '/fiscal/pessoa');
    await tela.pronto(p, 1000);
    await p.locator('button:has(i.ph-funnel)').first().click(); await tela.pronto(p, 800);
    await tela.digitar(p, p.locator('input#filtro-id'), '16', { tab: false });
    await tela.botao(p, 'Filtrar', { noDialogo: false, qual: 'last' }); await tela.pronto(p, 1500);
    t.guardar('sidebarAberta', await p.locator('.p-sidebar:visible').count());
    await p.locator('.p-sidebar-close').first().click().catch(() => {}); await tela.pronto(p, 800);
    const linha = p.locator('tbody tr').first();
    t.guardar('linha', (await linha.innerText()).replace(/\s+/g, ' '));
    t.guardar('acoes', await linha.locator('td').last().evaluate((e) => e.innerHTML.replace(/ _ng[a-z0-9-]*=""/g, '')));
    await linha.locator('a[data-title="Gestão"] i').click(); await tela.pronto(p, 2500);
    t.guardar('url1', p.url());
    t.guardar('abas', await p.locator('a:visible, button:visible, li:visible').allInnerTexts().then((l) => l.map((x) => x.trim()).filter(Boolean).slice(0, 60)));
    await p.getByText('Dados Financeiros', { exact: true }).click(); await tela.pronto(p, 3000);
    t.guardar('url2', p.url());
    t.guardar('detalhes', await p.locator('button:visible, a:visible').evaluateAll((l) => l.filter((e) => /Detalhes/.test(e.innerText)).map((e) => e.tagName + '|' + e.className + '|' + e.outerHTML.slice(0, 200))));
    const det = p.getByText('Detalhes', { exact: true }).first();
    await det.click(); await p.waitForTimeout(1200);
    t.guardar('menu', await p.locator('.p-menu:visible, .p-overlaypanel:visible, .dropdown-menu.show, [role=menu]:visible').evaluateAll((l) => l.map((e) => e.outerHTML.replace(/ _ng[a-z0-9-]*=""/g, '').slice(0, 800))));
    await p.screenshot({ path: SAIDA + '/hist-1.png' });
    t.confere('ok', true, true);
  } }],
};
