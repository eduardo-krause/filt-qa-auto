// Reproduz: a cópia pela sugestão leva a Movimentação "Embalagem" e a embalagem do item de origem? NMTZ-12472
const GRUPOS = ['DESPESAS GERAIS', 'DESPESAS GERAIS', 'MANUTENÇÃO DE VEÍCULOS'];
const ORIGENS = [{ id: 'E1', desc: 'ABYSS (4X5L)', idOrig: 1621 }, { id: 'E2', desc: 'DIFERE (12X1L)', idOrig: 1690 }];
module.exports = {
  tarefa: 'NMTZ-12472', titulo: 'Embalagem na cópia', at: { url: 'https://erp-homologacao-nmtz-12472.viasoftcloud.com.br', base: 'frei nito' }, dados: {},
  async preparar(t) { await t.passos.geral.estabelecimento.trocar({ codigo: 1001 }); },
  casos: ORIGENS.map((o) => ({ id: o.id, titulo: 'cópia de ' + o.desc + ' leva a embalagem', telas: ['Item'], esperado: 'mesma embalagem do original',
    async executar(t) {
      const antes = await t.banco.consultar('select ID_EMBALAGEM, UTILIZA_PARA from ITEM_EMBALAGEM where ID_ITEM = ?', [o.idOrig]);
      const r = await t.passos.cadastros.item.utilizarSugestaoDeItem({ descricao: o.desc });
      t.anotar(o.desc + ' tela após Utilizar: ' + JSON.stringify({ embalagem: r.embalagem, url: r.url, linhasModal: r.linhasModal }));
      const s = await t.passos.cadastros.item.salvarItemComGrupoELocal({ descricao: o.desc, grupos: GRUPOS, localEntrada: 'FILIAL FREI BRUNO', localSaida: 'FILIAL FREI BRUNO', idFilial: 3 });
      t.anotar('salvar: ' + JSON.stringify({ status: s.status, toasts: s.toasts, item: s.item }));
      const novo = s.item && s.item.idItem;
      const dep = novo ? await t.banco.consultar('select ID_EMBALAGEM, UTILIZA_PARA from ITEM_EMBALAGEM where ID_ITEM = ?', [novo]) : [];
      t.anotar('original ' + o.idOrig + ': ' + JSON.stringify(antes) + ' | cópia ' + novo + ': ' + JSON.stringify(dep));
      t.confere('cópia salvou', s.status, 'salvo');
      t.confere('qtd de embalagens da cópia = original', dep.length, antes.length);
    } })),
};
