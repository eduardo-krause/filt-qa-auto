// Reprodução dos erros "Ocorreu um problema" ao salvar a cópia (A2 completo e combustível). NMTZ-12472
const GRUPOS = ['DESPESAS GERAIS', 'DESPESAS GERAIS', 'MANUTENÇÃO DE VEÍCULOS'];
async function tenta(t, descricao) {
  const falhas = [];
  const h = async (r) => { if (r.status() >= 400 && /\/api\//.test(r.url())) { let b = ''; try { b = (await r.text()).slice(0, 1500); } catch (e) {} falhas.push(r.status() + ' ' + r.request().method() + ' ' + r.url().replace(/^https?:\/\/[^/]+/, '') + ' ' + b); } };
  t.p.on('response', h);
  await t.passos.cadastros.item.utilizarSugestaoDeItem({ descricao });
  const s = await t.passos.cadastros.item.salvarItemComGrupoELocal({ descricao, grupos: GRUPOS, localEntrada: 'FILIAL FREI BRUNO', localSaida: 'FILIAL FREI BRUNO', idFilial: 3 });
  t.p.off('response', h);
  t.anotar(descricao + ' => ' + JSON.stringify({ status: s.status, toasts: s.toasts }) + ' FALHAS API: ' + JSON.stringify(falhas));
  return { s, falhas };
}
module.exports = {
  tarefa: 'NMTZ-12472', titulo: 'Repro', at: { url: 'https://erp-homologacao-nmtz-12472.viasoftcloud.com.br', base: 'frei nito' }, dados: {},
  casos: [
    { id: 'R1', titulo: 'cópia do item completo DOIS', telas: ['Item'], esperado: 'observar', async executar(t) { const r = await tenta(t, 'QA12472 BASE COMPLETO DOIS'); t.confere('observado', true, true); } },
    { id: 'R2', titulo: 'cópia do combustível', telas: ['Item'], esperado: 'observar', async executar(t) { const r = await tenta(t, 'QA12472 COMBUSTIVEL'); t.confere('observado', true, true); } },
  ],
};
