// Isolar o que faz a cópia do item completo dar NullPointerException, e ver por que o combustível não salva. NMTZ-12472
const GRUPOS = ['DESPESAS GERAIS', 'DESPESAS GERAIS', 'MANUTENÇÃO DE VEÍCULOS'];
const V = [
  { id: 'V1', desc: 'QA12472 VAR SO BARRAS', extra: { codigosBarras: [{ gtin: '7891247200055' }] } },
  { id: 'V2', desc: 'QA12472 VAR SO MULTIPLICADOR', extra: { multiplicador: 6 } },
  { id: 'V3', desc: 'QA12472 VAR SIMILAR E COMPOSICAO', extra: { similar: { item: 'AGR OLEO 5 LITROS', tipo: 'Multiplicação', fator: 2 }, composicao: [{ item: 'AGR OLEO 1 LITRO', quantidade: 3 }] } },
];
async function copia(t, descricao) {
  const falhas = [];
  const h = async (r) => { if (r.status() >= 400 && /\/api\//.test(r.url())) { let b = ''; try { b = (await r.text()).slice(0, 400); } catch (e) {} falhas.push(r.status() + ' ' + r.url().replace(/^https?:\/\/[^/]+/, '') + ' ' + b); } };
  t.p.on('response', h);
  await t.passos.cadastros.item.utilizarSugestaoDeItem({ descricao });
  const s = await t.passos.cadastros.item.salvarItemComGrupoELocal({ descricao, grupos: GRUPOS, localEntrada: 'FILIAL FREI BRUNO', localSaida: 'FILIAL FREI BRUNO', idFilial: 3 });
  t.p.off('response', h);
  const invalidos = await t.p.locator('.ng-invalid:visible').evaluateAll((a) => a.slice(0, 12).map((x) => (x.id || x.getAttribute('formcontrolname') || x.tagName) + ':' + (x.closest('div')?.innerText || '').replace(/\s+/g, ' ').slice(0, 40))).catch(() => []);
  return { status: s.status, toasts: s.toasts, item: s.item, falhas, invalidos };
}
module.exports = {
  tarefa: 'NMTZ-12472', titulo: 'Repro 2', at: { url: 'https://erp-homologacao-nmtz-12472.viasoftcloud.com.br', base: 'frei nito' }, dados: {},
  async preparar(t) {
    await t.passos.geral.estabelecimento.trocar({ codigo: 1000 });
    for (const v of V) {
      const ja = Number(await t.banco.valor('select count(*) from ITEM where DESCRICAO = ?', [v.desc]));
      if (!ja) { const r = await t.passos.cadastros.item.cadastrarItem({ descricao: v.desc, idFilial: 1, categoria: 'QA12472 CAT', ...v.extra }); t.anotar('criado ' + v.desc + ' ' + JSON.stringify(r.item)); }
    }
    await t.passos.geral.estabelecimento.trocar({ codigo: 1001 });
  },
  casos: [
    ...V.map((v) => ({ id: v.id, titulo: 'cópia de ' + v.desc, telas: ['Item'], esperado: 'observar',
      async executar(t) { const r = await copia(t, v.desc); t.anotar(v.desc + ' => ' + JSON.stringify(r)); t.confere('observado', true, true); } })),
    { id: 'R2', titulo: 'cópia do combustível: campos inválidos', telas: ['Item'], esperado: 'observar',
      async executar(t) { const r = await copia(t, 'QA12472 COMBUSTIVEL'); t.anotar('COMB => ' + JSON.stringify(r)); t.confere('observado', true, true); } },
  ],
};
