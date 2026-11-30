const fs = require('fs');
const SAIDA = '/home/ana_cherobim/.claude/historico-validacoes/NMTZ-12072/automacao/explora-saida';
module.exports = {
  tarefa: 'NMTZ-12072', titulo: 'explora 2', at: { url: 'https://erp-homologacao-nmtz-12072.viasoftcloud.com.br', base: 'AT: nmtz-12072' }, dados: {},
  casos: [{ id: 'y', titulo: 'pagar dom expandido', telas: ['x'], async executar(t) {
    const { p, tela } = t;
    const pg = t.passos.financeiro.relatorioContasPagar;
    await pg.filtrarRelatorio({ reabrir: true, entrada: ['01/01/2025', '31/12/2026'], agrupamento: 'Pessoa' });
    const n = await p.locator('a.faixa-toggle').count();
    t.guardar('toggles', n);
    t.guardar('botoes', (await p.locator('.adjust-container button:visible, app-breadcrumb button:visible').allInnerTexts()).map((x) => x.trim()));
    await p.locator('a.faixa-toggle').first().click(); await tela.pronto(p, 800);
    fs.writeFileSync(SAIDA + '/pagar-exp.html', await p.content());
    t.guardar('texto', (await p.locator('.card-listagem').first().innerText()).slice(0, 2500));
    t.confere('ok', true, true);
  } }],
};
