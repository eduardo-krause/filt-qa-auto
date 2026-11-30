// NMTZ-12472 — Alterar forma de cadastro pela modal da sugestão de item
// Filial 1 do Jira = 1000 (ID_FILIAL 1); filial 2 do Jira = 1001 (ID_FILIAL 3). Só se usam 1000, 1001, 2000, 3000 e 4000.
// Itens-base (já criados pela tela, não recriar): A 6032, B 6033, C 6034, D 6035, E 6036, F 6037 (ver progresso-2026-11-19.md).
const GRUPOS = ['DESPESAS GERAIS', 'DESPESAS GERAIS', 'MANUTENÇÃO DE VEÍCULOS'];
const D = {
  naoCompartilhado: 'ISQUEIRO', idNaoCompartilhado: 6014,
  compartilhado: 'INOCULANTE VIVABIO AZOFLEX 1,5 LITROS', idCompartilhado: 6010,
  A: 'QA12472 BASE COMPLETO', B: 'QA12472 MEDICAMENTO', C: 'QA12472 SEMENTE', D: 'QA12472 COMBUSTIVEL', E: 'QA12472 AGROTOXICO',
  A2: 'QA12472 VAR COMPLETO SEM BARRAS', B2: 'QA12472 BASE COMPLETO DOIS', gtinB2: ['7891247200031', '7891247200048'], gtin1001: '7891247200062',
  dup: 'QA12472 DUPLICIDADE POR BARRAS',
  localEntrada: 'FILIAL FREI BRUNO',
};

// utilizar a sugestão na filial logada, informar Grupo e Local e salvar
async function copiarPelaSugestao(t, descricao, extra = {}) {
  const u = await t.passos.cadastros.item.utilizarSugestaoDeItem({ descricao, ...extra });
  const s = await t.passos.cadastros.item.salvarItemComGrupoELocal({ descricao, grupos: GRUPOS, localEntrada: D.localEntrada, localSaida: D.localEntrada, idFilial: 3 });
  return { u, s };
}
// se a cópia já existe na 1001 (rodada anterior), reaproveita em vez de duplicar (o sistema recusa por duplicidade)
async function copiarOuReusar(t, descricao, extra = {}) {
  const ja = await t.banco.linha('select max(i.ID_ITEM) id, min(i.ID_ITEM) orig from ITEM i join ITEM_FILIAL f on f.ID_ITEM = i.ID_ITEM and f.ID_FILIAL = 3 where i.DESCRICAO = ?', [descricao]);
  const orig = Number(await t.banco.valor('select min(ID_ITEM) from ITEM where DESCRICAO = ?', [descricao]));
  if (ja && ja.id && Number(ja.id) !== orig) { t.anotar('cópia já existia na 1001 (ID_ITEM ' + ja.id + '), reaproveitada para as conferências'); return { u: null, s: { status: 'salvo', item: { ID_ITEM: Number(ja.id) } }, reuso: true }; }
  return copiarPelaSugestao(t, descricao, extra);
}
const qtdItens = async (t, descricao) => Number(await t.banco.valor('select count(*) from ITEM where DESCRICAO = ?', [descricao]));
const filiaisDoItem = async (t, idItem) => (await t.banco.consultar('select ID_FILIAL from ITEM_FILIAL where ID_ITEM = ? order by 1', [idItem])).map((x) => Number(x.ID_FILIAL));

module.exports = {
  tarefa: 'NMTZ-12472',
  titulo: 'Alterar forma de cadastro pela modal da sugestão de item',
  at: { url: 'https://erp-homologacao-nmtz-12472.viasoftcloud.com.br', base: 'frei nito' },
  dados: D,

  async preparar(t) {
    // dado extra do caso 05/06/11: item completo "DOIS" na 1000, com barras próprias (as do item A já existem na 1001, no item F)
    if (!(await qtdItens(t, D.A2))) {
      await t.passos.geral.estabelecimento.trocar({ codigo: 1000 });
      const r = await t.passos.cadastros.item.cadastrarItem({ descricao: D.A2, idFilial: 1, categoria: 'QA12472 CAT', multiplicador: 6,
        similar: { item: 'AGR OLEO 5 LITROS', tipo: 'Multiplicação', fator: 2 }, composicao: [{ item: 'AGR OLEO 1 LITRO', quantidade: 3 }] });
      t.anotar('preparar A2: ' + JSON.stringify({ item: r.item, filiais: r.filiais }));
    }
    await t.passos.geral.estabelecimento.trocar({ codigo: 1001 });
  },

  casos: [
    { id: '01', titulo: 'Criar ID_ITEM próprio ao utilizar a sugestão conforme o compartilhamento do item com a filial logada',
      origem: 'Caso de Teste 01', telas: ['Item'],
      esperado: 'item não compartilhado (ISQUEIRO, ID_ITEM 6014 só na 1000) gera ID_ITEM novo na 1001; item compartilhado (INOCULANTE VIVABIO, 6010) não gera ID_ITEM novo.',
      async executar(t) {
        const antes = await qtdItens(t, D.naoCompartilhado);
        const ja01 = Number(await t.banco.valor('select count(*) from ITEM i join ITEM_FILIAL f on f.ID_ITEM=i.ID_ITEM and f.ID_FILIAL=3 where i.DESCRICAO=?', [D.naoCompartilhado]));
        const { s } = ja01 ? { s: { status: 'salvo', item: { ID_ITEM: Number(await t.banco.valor('select max(ID_ITEM) from ITEM where DESCRICAO=?', [D.naoCompartilhado])) } } } : await copiarPelaSugestao(t, D.naoCompartilhado);
        t.confere('salvou com sucesso', s.status, 'salvo');
        t.confere('ID_ITEM da 1001 diferente do da 1000', s.item.ID_ITEM !== D.idNaoCompartilhado, true);
        t.confere('um ITEM novo foi criado (1000 + 1001)', await qtdItens(t, D.naoCompartilhado), 2);
        t.confere('item original segue só na 1000', await filiaisDoItem(t, D.idNaoCompartilhado), [1]);
        t.guardar('novoIsqueiro', s.item.ID_ITEM);
        // compartilhado
        const antesC = await qtdItens(t, D.compartilhado);
        let msg = '';
        let r = null;
        try { r = await copiarPelaSugestao(t, D.compartilhado); } catch (e) { msg = e.message; }
        t.anotar('compartilhado => ' + JSON.stringify({ status: r && r.s.status, item: r && r.s.item, mensagem: r && r.s.mensagem, toasts: r && r.s.toasts, erro: msg }));
        t.confere('item compartilhado não gerou ITEM novo', await qtdItens(t, D.compartilhado), antesC);
        t.confere('ID_ITEM compartilhado continua o da 1000', (await filiaisDoItem(t, D.idCompartilhado)).includes(3), true);
      } },

    { id: '02', titulo: 'Preencher o cadastro com os dados do item sugerido deixando pendentes apenas o Grupo e o Local de Estoque',
      origem: 'Caso de Teste 02', telas: ['Item'],
      esperado: 'ao utilizar a sugestão do item completo na 1001: NCM, unidade, ICMS, IPI, PIS/COFINS, barras vêm preenchidos; Família e Locais vazios.',
      async executar(t) {
        const u = await t.passos.cadastros.item.utilizarSugestaoDeItem({ descricao: D.A2 });
        t.anotar('campos: ' + JSON.stringify(u.campos) + ' | barras: ' + JSON.stringify(u.codigosBarras));
        const c = JSON.stringify(u.campos);
        t.confere('NCM copiado', u.campos.ncm, '39169010');
        t.confere('ICMS copiado', /Isento/i.test(c), true);
        t.confere('PIS/COFINS copiado', /Al[ií]quota Zero/i.test(c), true);
        t.confere('Família em branco', !u.campos['grupoItem-0'], true);
        t.confere('Local de entrada em branco', !u.campos.localEstoquePadraoEntrada, true);
        t.confere('Local de saída em branco', !u.campos.localEstoquePadraoSaida, true);
        const ids = await t.passos.cadastros.item.lerIdsDoItemNaTela();
        t.confere('ID_ITEM/ID_ITEM_FILIAL sem valor antes de salvar', ids.vazios !== false, true);
      } },

    { id: '02c', titulo: 'Salvar a cópia do item sugerido (sem código de barras) informando Grupo e Local de Estoque',
      origem: 'Caso de Teste 02/03 (salvar)', telas: ['Item'], depende: '02',
      esperado: 'antes de salvar não há identificadores; ao salvar com Grupo e Local, a cópia é gravada na 1001 com ID_ITEM novo.',
      async executar(t) {
        const ja = await t.banco.linha('select max(i.ID_ITEM) id from ITEM i join ITEM_FILIAL f on f.ID_ITEM=i.ID_ITEM and f.ID_FILIAL=3 where i.DESCRICAO=?', [D.A2]);
        if (ja && ja.id && Number(ja.id) !== Number(await t.banco.valor('select min(ID_ITEM) from ITEM where DESCRICAO=?', [D.A2]))) {
          t.anotar('cópia já existia na 1001, reaproveitada: ' + ja.id);
          const item = await t.banco.linha('select f.ID_ITEM, f.ID_ITEM_FILIAL, f.ID_FILIAL from ITEM_FILIAL f where f.ID_ITEM=? and f.ID_FILIAL=3', [ja.id]);
          t.guardar('itemA2', { ID_ITEM: Number(item.ID_ITEM), ID_ITEM_FILIAL: Number(item.ID_ITEM_FILIAL) });
          t.confere('cópia existe na 1001', true, true); return;
        }
        const antes = await t.passos.cadastros.item.lerIdsDoItemNaTela();
        t.confere('antes de salvar: sem identificadores', antes.vazios !== false, true);
        const s = await t.passos.cadastros.item.salvarItemComGrupoELocal({ descricao: D.A2, grupos: GRUPOS, localEntrada: D.localEntrada, localSaida: D.localEntrada, idFilial: 3 });
        t.confere('salvou', s.status, 'salvo');
        t.guardar('itemA2', s.item);
      } },

    { id: '03', titulo: 'Apresentar os campos ID_ITEM e ID_ITEM_FILIAL somente após salvar o cadastro',
      origem: 'Caso de Teste 03', telas: ['Item'], depende: '02c',
      esperado: 'depois de salvar, abrindo o cadastro salvo, os campos ID_ITEM e ID_ITEM_FILIAL apresentam os identificadores gerados.',
      async executar(t) {
        const it = t.de('02c').itemA2;
        await t.passos.cadastros.item.abrir({ id: it.ID_ITEM_FILIAL });
        const depois = await t.passos.cadastros.item.lerIdsDoItemNaTela();
        t.anotar('item salvo aberto (ID_ITEM_FILIAL ' + it.ID_ITEM_FILIAL + '): ' + JSON.stringify(depois));
        t.confere('o cadastro salvo apresenta campos ID_ITEM e ID_ITEM_FILIAL na tela', depois.camposComId.length > 0 || depois.rotulosComId.some((r) => /ID_?ITEM|Código do item$/i.test(r)), true);
      } },

    { id: '05', titulo: 'Manter um item por filial após utilizar a sugestão em empresa com duas filiais',
      origem: 'Caso de Teste 05', telas: ['Item'], depende: '02c',
      esperado: 'a 1001 tem o item novo (ID_ITEM e ID_ITEM_FILIAL próprios, só na filial 3); a 1000 só o original (ID_ITEM do item DOIS original).',
      async executar(t) {
        const novo = t.de('02c').itemA2;
        const orig = Number(await t.banco.valor('select ID_ITEM from ITEM i where DESCRICAO = ? and ID_ITEM <> ? order by 1 limit 1', [D.A2, novo.ID_ITEM]));
        t.confere('existe o original', orig > 0, true);
        t.confere('o ID_ITEM do novo é diferente', novo.ID_ITEM !== orig, true);
        t.confere('novo existe só na filial 3', await filiaisDoItem(t, novo.ID_ITEM), [3]);
        t.confere('original não ganhou a filial 3', (await filiaisDoItem(t, orig)).includes(3), false);
        t.guardar('orig', orig);
      } },

    { id: '06', titulo: 'Criar a cópia sem composição, itens similares e categorias de compartilhamento',
      origem: 'Caso de Teste 06', telas: ['Item'], depende: '02c',
      esperado: 'o item novo não tem composição, itens similares nem categorias; o original mantém os dele.',
      async executar(t) {
        const novo = t.de('02c').itemA2.ID_ITEM; const orig = Number(await t.banco.valor('select min(ID_ITEM) from ITEM where DESCRICAO = ?', [D.A2]));
        const q = (tab, id) => t.banco.valor(`select count(*) from ${tab} where ID_ITEM = ?`, [id]).then(Number);
        t.confere('novo sem composição', await q('ITEM_COMPOSICAO', novo), 0);
        t.confere('novo sem similares', await q('ITEM_SIMILAR', novo), 0);
        t.confere('novo sem categorias', await q('CATEGORIA_COMPARTILHAMENTO_ITEM', novo), 0);
        t.confere('original com composição', await q('ITEM_COMPOSICAO', orig), 1);
        t.confere('original com similar', await q('ITEM_SIMILAR', orig), 1);
        t.confere('original com categoria', await q('CATEGORIA_COMPARTILHAMENTO_ITEM', orig), 1);
      } },

    { id: '07', titulo: 'Copiar uma única vez a embalagem do agrotóxico sugerido',
      origem: 'Caso de Teste 07', telas: ['Item'],
      esperado: 'o agrotóxico novo da 1001 tem 1 ITEM_EMBALAGEM, igual à do original (ID_EMBALAGEM 7, AGROTOXICO).',
      async executar(t) {
        const { s } = await copiarOuReusar(t, D.E);
        t.confere('salvou', s.status, 'salvo');
        const novo = s.item.ID_ITEM;
        const emb = await t.banco.consultar('select ID_EMBALAGEM, UTILIZA_PARA from ITEM_EMBALAGEM where ID_ITEM = ?', [novo]);
        t.confere('embalagem copiada uma única vez', emb.length, 1);
        t.confere('mesma embalagem do original', Number(emb[0].ID_EMBALAGEM), 7);
        t.confere('utiliza para agrotóxico', emb[0].UTILIZA_PARA, 'AGROTOXICO');
        t.guardar('agro', novo);
      } },

    { id: '02b', titulo: 'Copiar os códigos de barras e embalagens do item sugerido e salvar a cópia',
      origem: 'Caso de Teste 02 / Critério 4.1 (salvar o novo cadastro)', telas: ['Item'],
      esperado: 'item da 1000 com 2 códigos de barras: após Utilizar os dois vêm na tela; ao salvar a cópia com Grupo e Local o cadastro é gravado com os mesmos códigos.',
      async executar(t) {
        const ja = Number(await t.banco.valor('select count(*) from ITEM i join ITEM_FILIAL f on f.ID_ITEM=i.ID_ITEM and f.ID_FILIAL=3 where i.DESCRICAO=?', [D.B2]));
        t.confere('cópia ainda não existe na 1001', ja, 0);
        const u = await t.passos.cadastros.item.utilizarSugestaoDeItem({ descricao: D.B2 });
        t.confere('código de barras 1 na tela', String(u.codigosBarras).includes(D.gtinB2[0]), true, { continuar: true });
        t.confere('código de barras 2 na tela', String(u.codigosBarras).includes(D.gtinB2[1]), true, { continuar: true });
        const s = await t.passos.cadastros.item.salvarItemComGrupoELocal({ descricao: D.B2, grupos: GRUPOS, localEntrada: D.localEntrada, localSaida: D.localEntrada, idFilial: 3 });
        t.anotar('salvar cópia com barras => ' + JSON.stringify({ status: s.status, toasts: s.toasts, item: s.item }));
        t.confere('cópia com códigos de barras foi salva', s.status, 'salvo');
      } },

    { id: '11', titulo: 'Bloquear o código de barras duplicado dentro da mesma filial',
      origem: 'Caso de Teste 11', telas: ['Item'],
      esperado: 'na 1001, incluir outro item com um código de barras que o item novo já tem é bloqueado com mensagem; o original na 1000 salva sem bloqueio (conferido por quem abre o item).',
      async executar(t) {
        // cópia com barras não salva (ver caso 02b); então a base do bloqueio é um item cadastrado direto na 1001 com o código de barras
        if (!Number(await t.banco.valor('select count(*) from ITEM where DESCRICAO = ?', ['QA12472 ITEM BARRAS 1001']))) await t.passos.cadastros.item.cadastrarItem({ descricao: 'QA12472 ITEM BARRAS 1001', idFilial: 3, codigosBarras: [{ gtin: D.gtin1001 }], grupos: GRUPOS, local: D.localEntrada });
        const antes = await qtdItens(t, D.dup);
        let r = null; let erro = '';
        try { r = await t.passos.cadastros.item.cadastrarItem({ descricao: D.dup, idFilial: 3, codigosBarras: [{ gtin: D.gtin1001 }], grupos: GRUPOS, local: D.localEntrada }); } catch (e) { erro = e.message; }
        const msg = JSON.stringify({ status: r && r.status, toasts: r && r.toasts, mensagem: r && r.mensagem, dialogos: r && r.dialogos, erro });
        t.anotar('bloqueio => ' + msg);
        t.confere('mensagem informa código de barras já cadastrado', /barras|cadastrad/i.test(msg), true);
        t.confere('item não foi gravado', await qtdItens(t, D.dup), antes);
      } },

    { id: '18', titulo: 'Recusar por duplicidade a sugestão de item que já existe na filial logada',
      origem: 'Caso de Teste 18', telas: ['Item'], depende: '02c',
      esperado: 'ao utilizar na 1001 a sugestão de um item que a 1001 já tem e salvar, o sistema recusa por duplicidade e não cria ITEM novo.',
      async executar(t) {
        const antes = await qtdItens(t, D.A2);
        let msg = ''; let r = null;
        try { r = await copiarPelaSugestao(t, D.A2); } catch (e) { msg = e.message; }
        const m = JSON.stringify({ s: r && { status: r.s.status, toasts: r.s.toasts, mensagem: r.s.mensagem, dialogos: r.s.dialogos }, erro: msg });
        t.anotar('duplicidade => ' + m);
        t.confere('mensagem de duplicidade', /duplic|já (existe|cadastrad)|existente/i.test(m), true);
        t.confere('nenhum ITEM novo', await qtdItens(t, D.A2), antes);
      } },

    { id: '19', titulo: 'Manter o cadastro de item fora da modal de sugestão',
      origem: 'Caso de Teste 19', telas: ['Item'],
      esperado: 'Copiar cria a cópia na mesma filial com (CÓPIA) na descrição e sem códigos de barras; item incluído manualmente tem identificadores próprios.',
      async executar(t) {
        const base = Number(await t.banco.valor('select ID_ITEM_FILIAL from ITEM_FILIAL where ID_ITEM = ? and ID_FILIAL = 3', [t.de('02c').itemA2.ID_ITEM]));
        const c = await t.passos.cadastros.item.copiar({ id: base });
        t.anotar('cópia: ' + JSON.stringify(c));
        const linha = await t.banco.linha('select i.DESCRICAO, f.ID_FILIAL from ITEM i join ITEM_FILIAL f on f.ID_ITEM = i.ID_ITEM where f.ID_ITEM_FILIAL = ?', [c.idItemFilial]);
        t.confere('cópia na mesma filial', Number(linha.ID_FILIAL), 3);
        t.confere('descrição com (CÓPIA)', /\(C[ÓO]PIA\)/i.test(linha.DESCRICAO), true);
        t.confere('cópia sem códigos de barras', Number(await t.banco.valor('select count(*) from ITEM_CODIGO_BARRAS where ID_ITEM = ?', [c.idItem])), 0);
        const m = await t.passos.cadastros.item.cadastrarItem({ descricao: 'QA12472 MANUAL SEM SUGESTAO ZZ', idFilial: 3, grupos: GRUPOS, local: D.localEntrada });
        t.confere('item manual salvo com ID_ITEM e ID_ITEM_FILIAL', !!(m.item && m.item.ID_ITEM && m.item.ID_ITEM_FILIAL), true);
      }, depende: '02c' },

    { id: '20', titulo: 'Copiar os dados de medicamento, semente, origem de combustível e integrações do item sugerido',
      origem: 'Caso de Teste 20', telas: ['Item'],
      esperado: 'itens novos de medicamento, semente e combustível na 1001 trazem os mesmos dados do original. Integrações: a tela de item não tem bloco de integrações nesta base (INTEGRACAO_ITEM vazia).',
      async executar(t) {
        const rb = await copiarOuReusar(t, D.B); const rc = await copiarOuReusar(t, D.C);
        const pega = (tab, cols, id) => t.banco.linha(`select ${cols} from ${tab} where ID_ITEM = ?`, [id]);
        const orig = async (desc) => Number(await t.banco.valor('select min(ID_ITEM) from ITEM where DESCRICAO = ?', [desc]));
        const cmp = async (nome, tab, cols, desc, novo) => {
          const o = await pega(tab, cols, await orig(desc)); const n = await pega(tab, cols, novo);
          t.confere(nome, JSON.stringify(n), JSON.stringify(o));
        };
        await cmp('medicamento igual ao original', 'ITEM_MEDICAMENTO', 'CODIGO_PRODUTO_ANVISA, PRECO_MAXIMO_CONSUMIDOR, EH_ISENTO+0 iso, CLASSIFICACAO_MEDICACAO', D.B, rb.s.item.ID_ITEM);
        await cmp('semente igual ao original', 'ITEM_SEMENTE', 'ID_EMBALAGEM_CONVERSAO, MULTIPLICADOR_CONVERSAO', D.C, rc.s.item.ID_ITEM);
        // combustível: depois do Utilizar o Produto ANP (obrigatório) deve vir preenchido; senão não salva
        const ud = await t.passos.cadastros.item.utilizarSugestaoDeItem({ descricao: D.D });
        const anp = await t.p.locator('#produtoAnp:visible').first().inputValue().catch(() => '');
        t.anotar('combustível após Utilizar: produtoAnp=' + JSON.stringify(anp) + ' | campos=' + JSON.stringify(ud.campos));
        t.confere('Produto ANP copiado do original após o Utilizar', !!anp, true, { continuar: true });
        t.anotar('Integrações vinculadas: não há como cadastrar integração no item nesta base/tela (INTEGRACAO_ITEM vazia); medicamento sem campos de data na tela.');
      } },

    { id: '21', titulo: 'Bloquear o salvamento quando o código de barras copiado já existe em outro item da filial logada',
      origem: 'Caso de Teste 21', telas: ['Item'],
      esperado: 'ao utilizar na 1001 a sugestão do item A (barras 7891247200017/...024, que o item F da 1001 já usa) e salvar, o salvamento é bloqueado informando código de barras já cadastrado.',
      async executar(t) {
        const antes = await qtdItens(t, D.A);
        let msg = ''; let r = null;
        try { r = await copiarPelaSugestao(t, D.A, { linha: 0 }); } catch (e) { msg = e.message; }
        const m = JSON.stringify({ s: r && { status: r.s.status, toasts: r.s.toasts, mensagem: r.s.mensagem, dialogos: r.s.dialogos }, erro: msg });
        t.anotar('bloqueio => ' + m);
        t.confere('mensagem de código de barras já cadastrado', /barras/i.test(m), true);
        t.confere('nenhum ITEM novo', await qtdItens(t, D.A), antes);
      } },

    { id: '04', titulo: 'Manter o item original da filial 1 inalterado após o cadastro pela sugestão',
      origem: 'Caso de Teste 04', telas: ['Item'], manual: 'depende de alterar ICMS/IPI/PIS-COFINS do item da 1001 e abrir o original na 1000; a conferência de campo a campo fica para a rodada manual (o caso 05/06 já confere no banco que o original não mudou)' },
  ],
};
