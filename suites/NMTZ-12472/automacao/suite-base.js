const fs = require('fs');
const S = '/tmp/claude-1001/-home-ana-cherobim/e6601fc8-ea48-4b29-b672-5e6e570e9e3e/scratchpad/';
const snap = (p) => p.evaluate(() => {
  const vis = (e) => !!(e.offsetParent || e.getClientRects().length);
  const dlg = [...document.querySelectorAll('.p-dialog')].filter(vis).pop();
  const sc = dlg || document;
  return { dlg: dlg ? dlg.innerText.replace(/\s+/g, ' ').slice(0, 1200) : null,
    acc: [...document.querySelectorAll('.p-accordion-header-link')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()),
    inputs: [...sc.querySelectorAll('input,textarea,p-dropdown,p-calendar')].filter(vis).map((e) => e.tagName.toLowerCase() + '#' + (e.id || e.name || '') + (e.type ? ':' + e.type : '')),
    btns: [...sc.querySelectorAll('button')].filter(vis).map((e) => e.innerText.trim() || e.title).filter(Boolean),
    tabs: [...sc.querySelectorAll('.p-tabview-nav li')].filter(vis).map((e) => e.innerText.trim()),
    labels: [...sc.querySelectorAll('label')].filter(vis).map((e) => e.innerText.trim()) };
});
const diff = (a, b) => { const o = {}; for (const k of Object.keys(b)) { if (Array.isArray(b[k])) { const n = b[k].filter((x) => !a[k].includes(x)); if (n.length) o[k] = n; } else if (b[k] !== a[k]) o[k] = b[k]; } return o; };
module.exports = {
  tarefa: 'NMTZ-12472', titulo: 'Dados-base de item', at: { url: 'https://erp-homologacao-nmtz-12472.viasoftcloud.com.br', base: 'frei nito' },
  dados: {},
  casos: [
    { id: 'A', titulo: 'QA12472 BASE COMPLETO (filial 1000)', telas: ['Item'], esperado: 'item gravado só na filial 1',
      async executar(t) {
        const r = await t.passos.cadastros.item.cadastrarItem({ descricao: 'QA12472 BASE COMPLETO', idFilial: 1, categoria: 'QA12472 CAT',
          codigosBarras: [{ gtin: '7891247200017' }, { gtin: '7891247200024' }], multiplicador: 6,
          similar: { item: 'AGR OLEO 5 LITROS', tipo: 'Multiplicação', fator: 2 }, composicao: [{ item: 'AGR OLEO 1 LITRO', quantidade: 3 }],
          naoSalvar: !!process.env.DRY });
        t.anotar('A ' + JSON.stringify(r));
        if (r.naoSalvou) { t.confere('dry', true, true); return; }
        t.confere('gravou item na filial 1', !!r.item, true);
        t.confere('só na filial 1', r.filiais, [1]);
      } },
    { id: 'B', titulo: 'QA12472 MEDICAMENTO', telas: ['Item'], esperado: 'item gravado só na filial 1 e na 5, não na 3',
      async executar(t) {
        const r = await t.passos.cadastros.item.cadastrarItem({ descricao: 'QA12472 MEDICAMENTO', idFilial: 1, categoria: 'QA12472 CAT', medicamento: { registro: '1234567890123', preco: 25.5 } });
        t.anotar('B ' + JSON.stringify(r));
        t.confere('gravou item na filial 1', !!r.item, true);
        t.confere('não está na filial 3 (1001)', r.filiais.includes(3), false);
      } },
    { id: 'C', titulo: 'QA12472 SEMENTE', telas: ['Item'], esperado: 'item gravado só na filial 1 e na 5, não na 3',
      async executar(t) {
        const r = await t.passos.cadastros.item.cadastrarItem({ descricao: 'QA12472 SEMENTE', idFilial: 1, categoria: 'QA12472 CAT', semente: { embalagem: 'KG / 2 KG PACOTE', multiplicador: 2 } });
        t.anotar('C ' + JSON.stringify(r));
        t.confere('gravou item na filial 1', !!r.item, true);
        t.confere('não está na filial 3 (1001)', r.filiais.includes(3), false);
      } },
    { id: 'D', titulo: 'QA12472 COMBUSTIVEL', telas: ['Item'], esperado: 'item gravado só na filial 1 e na 5, não na 3',
      async executar(t) {
        const r = await t.passos.cadastros.item.cadastrarItem({ descricao: 'QA12472 COMBUSTIVEL', idFilial: 1, categoria: 'QA12472 CAT', genero: ['27', 'Combustíveis minerais'], combustivel: { produto: 'GASOLINA C COMUM', mistura: 27, indicador: 'Nacional', uf: 'SC', percentual: 100 } });
        t.anotar('D ' + JSON.stringify(r));
        t.confere('gravou item na filial 1', !!r.item, true);
        t.confere('não está na filial 3 (1001)', r.filiais.includes(3), false);
      } },
    { id: 'E', titulo: 'QA12472 AGROTOXICO', telas: ['Item'], esperado: 'item gravado só na filial 1 e na 5, não na 3',
      async executar(t) {
        const r = await t.passos.cadastros.item.cadastrarItem({ descricao: 'QA12472 AGROTOXICO', idFilial: 1, categoria: 'QA12472 CAT', defensivo: { registro: 'ABAMECTIN NORTOX', embalagem: ['BALDE', '20 LT BALDE'], multiplicador: 1, siccaEmbalagem: '12472' } });
        t.anotar('E ' + JSON.stringify(r));
        t.confere('gravou item na filial 1', !!r.item, true);
        t.confere('não está na filial 3 (1001)', r.filiais.includes(3), false);
      } },
    { id: 'F', titulo: 'QA12472 COD BARRAS DUPLICADO (filial 1001)', telas: ['Item'], esperado: 'item na 1001 com o mesmo código de barras do item A',
      async executar(t) {
        await t.passos.geral.estabelecimento.trocar({ codigo: 1001 });
        let r = null; let erro = null;
        try { r = await t.passos.cadastros.item.cadastrarItem({ descricao: 'QA12472 COD BARRAS DUPLICADO', idFilial: 3, local: 'FILIAL FREI BRUNO', codigosBarras: [{ gtin: '7891247200017' }] }); } catch (e) { erro = e.message; }
        t.anotar('F ' + JSON.stringify({ r, erro, toasts: await t.tela.toasts(t.p), dialogos: await t.tela.textoDialogos(t.p) }));
        const linhas = await t.banco.consultar('SELECT i.ID_ITEM, f.ID_ITEM_FILIAL, f.ID_FILIAL FROM ITEM i JOIN ITEM_FILIAL f ON f.ID_ITEM=i.ID_ITEM WHERE i.DESCRICAO = ?', ['QA12472 COD BARRAS DUPLICADO']);
        t.confere('item F existe na filial 3 (1001)', linhas.some((l) => Number(l.ID_FILIAL) === 3), true);
      } },
  ],
};
