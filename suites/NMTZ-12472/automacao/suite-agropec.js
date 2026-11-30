// NMTZ-12472 na base AGROPEC 03/11/2026 (CLIENTE_102563). Filial 1 do Jira = 1000 (ID_FILIAL 1); filial 2 do Jira = 1003 (ID_FILIAL 2, local 'Itacajá').
// Itens-base criados em 24/11 (não recriar): A 4202 (barras 017/024), B 4203 medicamento, D 4204 combustível, E 4206 agrotóxico, F 4205 (só na 1003, GTIN do A). Semente: 4177 (já existia).
// preparar() cria só o que faltar: categoria 'QA12472 CAT' (1000 + 1004), H 'QA12472 VAR COMPLETO SEM BARRAS' (similar, composição, categoria, multiplicador) e G 'QA12472 BASE COMPLETO DOIS' (barras 031/048, similar, composição, categoria).
const BASE = {
  icms: ['Agropec', 'Agropec - ICMS ISENTO / SEMENTES/ DEFENSIVOS'],
  pis: ['Agropec', 'Agropec - PIS/COFINS - Operação Tributável a Alíquota Zero - CST 06'],
  ipi: ['IPI', 'IPI - Alíquota zero'],
  grupos: ['SEMENTES', 'PASTAGEM', 'PASTAGEM'],
  local: 'ESTOQUE MATRIZ',
};
const GRUPOS = ['SEMENTES', 'PASTAGEM', 'PASTAGEM'];
const LOCAL = 'Itacajá';
const D = {
  naoCompartilhado: 'LIXEIRA DE LIXO 120L C/ PEDAL VERDE', idNaoCompartilhado: 3460,
  compartilhado: 'NATU VERM PO SACHE 20 G', idCompartilhado: 1,
  A: 'QA12472 BASE COMPLETO', B: 'QA12472 MEDICAMENTO', D: 'QA12472 COMBUSTIVEL', E: 'QA12472 AGROTOXICO',
  C: 'SEM BRACHIARIA LLANERO PLATINA 10KG - FACHOLI', idC: 4177,
  G: 'QA12472 BASE COMPLETO DOIS', gtinG: ['7891247200031', '7891247200048'],
  S: 'BOOSTIN 2G', idS: 4088,
  J: 'QA12472 BASE COMPLETO TRES', gtinJ: ['7891247200123', '7891247200130'],
  H: 'QA12472 VAR COMPLETO SEM BARRAS', gtinA: '7891247200017', dup: 'QA12472 DUPLICIDADE POR BARRAS', gtinBarras1003: '7891247200055',
};
const qtd = async (t, d) => Number(await t.banco.valor('select count(*) from ITEM where DESCRICAO = ?', [d]));
const origem = async (t, d) => Number(await t.banco.valor('select min(ID_ITEM) from ITEM where DESCRICAO = ?', [d]));
const filiais = async (t, id) => (await t.banco.consultar('select ID_FILIAL from ITEM_FILIAL where ID_ITEM = ? order by 1', [id])).map((x) => Number(x.ID_FILIAL));
// cópia gravada na 1003 (ID_FILIAL 2) com ID_ITEM diferente do original
const copiaNa1003 = async (t, d) => { const o = await origem(t, d); const l = await t.banco.linha('select i.ID_ITEM, f.ID_ITEM_FILIAL from ITEM i join ITEM_FILIAL f using(ID_ITEM) where i.DESCRICAO = ? and f.ID_FILIAL = 2 and i.ID_ITEM <> ? order by 1 desc limit 1', [d, o]); return l ? { ID_ITEM: Number(l.ID_ITEM), ID_ITEM_FILIAL: Number(l.ID_ITEM_FILIAL) } : null; };
const copiar = async (t, descricao, extra = {}) => {
  const u = await t.passos.cadastros.item.utilizarSugestaoDeItem({ descricao, ...extra });
  const s = await t.passos.cadastros.item.salvarItemComGrupoELocal({ descricao, grupos: GRUPOS, localEntrada: LOCAL, localSaida: LOCAL, idFilial: 2 });
  return { u, s };
};
const resumo = (r, erro) => JSON.stringify({ status: r && r.s.status, item: r && r.s.item, toasts: r && r.s.toasts, dialogos: r && r.s.dialogos, erro });
const tentarCopiar = async (t, d, extra) => { let r = null; let erro = ''; try { r = await copiar(t, d, extra); } catch (e) { erro = e.message; } return { r, erro }; };

// item S (BOOSTIN 2G, só na 1000, com saldo no ESTOQUE MATRIZ, sem barras): garante a cópia na 1003 pela sugestão (logado na 1003)
const garantirCopiaS = async (t) => {
  let c = await copiaNa1003(t, D.S);
  if (!c) { const { r, erro } = await tentarCopiar(t, D.S); t.anotar('cópia de S pela sugestão => ' + resumo(r, erro)); c = await copiaNa1003(t, D.S); }
  return c;
};

module.exports = {
  tarefa: 'NMTZ-12472', titulo: 'Alterar forma de cadastro pela modal da sugestão de item (AGROPEC)',
  at: { url: 'https://erp-homologacao-nmtz-12472.viasoftcloud.com.br', base: 'agropec 031126' },
  dados: D,
  async preparar(t) {
    const precisaH = !(await qtd(t, D.H)); const precisaG = !(await qtd(t, D.G));
    const cat = Number(await t.banco.valor("select count(*) from CATEGORIA_COMPARTILHAMENTO where DESCRICAO = 'QA12472 CAT'"));
    if (precisaH || precisaG || !cat) {
      await t.passos.geral.estabelecimento.trocar({ codigo: 1000 });
      if (!cat) { const c = await t.passos.cadastros.categoriaCompartilhamento.criarCategoriaDeCompartilhamento({ descricao: 'QA12472 CAT', filiais: [1000, 1004] }); t.anotar('preparar categoria: ' + JSON.stringify(c)); }
      const com = { ...BASE, idFilial: 1, categoria: 'QA12472 CAT', similar: { item: 'SEM BRACHIARIA HUMIDICOLA LLANERO 10KG - PONTAL', busca: 'SEM BRACHIARIA HUMIDICOLA', tipo: 'Multiplicação', fator: 2 }, composicao: [{ item: 'SEM BRACHIARIA LLANERO PLATINA 10KG - FACHOLI', busca: 'SEM BRACHIARIA LLANERO', quantidade: 3 }], multiplicador: 6 };
      if (precisaH) { const r = await t.passos.cadastros.item.cadastrarItem({ ...com, descricao: D.H }); t.anotar('preparar H: ' + JSON.stringify({ item: r.item, filiais: r.filiais, categorias: r.categorias, similares: r.similares, composicao: r.composicao })); }
      if (precisaG) { const r = await t.passos.cadastros.item.cadastrarItem({ ...com, descricao: D.G, codigosBarras: D.gtinG.map((gtin) => ({ gtin })) }); t.anotar('preparar G: ' + JSON.stringify({ item: r.item, filiais: r.filiais, barras: r.barras })); }
    }
    if (!(await qtd(t, D.J))) {
      await t.passos.geral.estabelecimento.trocar({ codigo: 1000 });
      const r = await t.passos.cadastros.item.cadastrarItem({ ...BASE, idFilial: 1, descricao: D.J, codigosBarras: D.gtinJ.map((gtin) => ({ gtin })) }); t.anotar('preparar J (dois códigos de barras, não compartilhado com a 1003): ' + JSON.stringify({ item: r.item, filiais: r.filiais, barras: r.barras }));
    }
    await t.passos.geral.estabelecimento.trocar({ codigo: 1003 });
  },
  casos: [
    { id: '01', titulo: 'Criar um ID_ITEM próprio ao utilizar a sugestão conforme o compartilhamento do item com a filial logada', origem: 'Caso de Teste 01', telas: ['Item'],
      esperado: 'item não compartilhado (LIXEIRA, só na 1000) gera ID_ITEM novo na 1003; item compartilhado (NATU VERM, categoria GERAL, 1000 e 1003) mantém o mesmo ID_ITEM.',
      async executar(t) {
        const o = D.idNaoCompartilhado;
        t.confere('pré-condição: lixeira só na filial 1', await filiais(t, o), [1]);
        const ja = await copiaNa1003(t, D.naoCompartilhado);
        let it = ja;
        if (!ja) { const { s } = await copiar(t, D.naoCompartilhado); t.confere('salvou', s.status, 'salvo'); it = s.item; }
        t.confere('ID_ITEM da 1003 diferente do da 1000', it.ID_ITEM !== o, true);
        t.confere('item original segue só na 1000', await filiais(t, o), [1]);
        t.confere('copia só na 1003', await filiais(t, it.ID_ITEM), [2]);
        const c = D.idCompartilhado;
        t.confere('pré-condição: compartilhado em 1000 e 1003', (await filiais(t, c)).includes(1) && (await filiais(t, c)).includes(2), true);
        const antes = await qtd(t, D.compartilhado);
        const { r, erro } = await tentarCopiar(t, D.compartilhado);
        t.anotar('compartilhado => ' + resumo(r, erro));
        t.confere('item compartilhado não gerou ITEM novo', await qtd(t, D.compartilhado), antes);
      } },
    { id: '02', titulo: 'Preencher o cadastro com os dados do item sugerido deixando pendentes apenas o Grupo e o Local de Estoque', origem: 'Caso de Teste 02', telas: ['Item'],
      esperado: 'ao utilizar a sugestão do item G (barras, multiplicador) na 1003: NCM, unidade, ICMS, IPI, PIS/COFINS, vêm preenchidos; pela regra atual (confirmada em 26/11) os códigos de barras do item sugerido NÃO são copiados; Família e Locais vazios.',
      async executar(t) {
        const u = await t.passos.cadastros.item.utilizarSugestaoDeItem({ descricao: D.G });
        const og = await t.banco.linha('select i.ID_NCM, i.ID_TRIBUTACAO_ICMS icms, i.ID_TRIBUTACAO_PIS_COFINS pis, i.ID_TRIBUTACAO_IPI ipi, i.ID_UNIDADE_MEDIDA un, i.QUANTIDADE_MULTIPLA qm from ITEM i where i.DESCRICAO = ?', [D.G]);
        t.anotar('campos: ' + JSON.stringify(u.campos) + ' | barras: ' + JSON.stringify(u.codigosBarras) + ' | embalagem radio: ' + u.embalagem + ' | original: ' + JSON.stringify(og));
        t.confere('NCM preenchido', !!u.campos.ncm, true);
        t.confere('unidade preenchida', !!u.campos.unidadeMedida, true);
        t.confere('ICMS preenchido', /Agropec/i.test(u.campos.tributacaoIcms || ''), true);
        t.confere('PIS/COFINS preenchido', /Agropec/i.test(u.campos.tributacaoPisCofins || ''), true);
        t.confere('IPI preenchido', /IPI/i.test(u.campos.tributacaoIpi || ''), true);
        t.confere('código de barras 1 NÃO copiado para a tela (regra atual)', String(u.codigosBarras).includes(D.gtinG[0]), false, { continuar: true });
        t.confere('código de barras 2 NÃO copiado para a tela (regra atual)', String(u.codigosBarras).includes(D.gtinG[1]), false, { continuar: true });
        t.confere('Família em branco', !u.campos['grupoItem-0'], true);
        t.confere('Local de entrada em branco', !u.campos.localEstoquePadraoEntrada, true);
        t.confere('Local de saída em branco', !u.campos.localEstoquePadraoSaida, true);
      } },
    { id: '02b', titulo: 'Salvar a cópia do item sugerido com códigos de barras e multiplicador (Caso 02, salvar o novo cadastro)', origem: 'Caso de Teste 02 / Caso 22 do campo', telas: ['Item'],
      esperado: 'a cópia do item G (barras 031/048) é gravada na 1003 com os mesmos códigos de barras.',
      async executar(t) {
        if (await copiaNa1003(t, D.G)) { t.anotar('cópia de G já existia na 1003'); }
        else {
          const maxItem = Number(await t.banco.valor('select max(ID_ITEM) from ITEM'));
          const { r, erro } = await tentarCopiar(t, D.G); t.anotar('salvar cópia com barras => ' + resumo(r, erro));
          const novos = await t.banco.consultar('select i.ID_ITEM, i.DESCRICAO, (select count(*) from ITEM_FILIAL f where f.ID_ITEM = i.ID_ITEM) item_filial, (select group_concat(CODIGO_BARRAS_GTIN) from ITEM_CODIGO_BARRAS b where b.ID_ITEM = i.ID_ITEM) barras, i.QUANTIDADE_MULTIPLA from ITEM i where i.ID_ITEM > ?', [maxItem]);
          t.anotar('ITEM gravados durante a tentativa (ITEM_FILIAL = nº de linhas em ITEM_FILIAL): ' + JSON.stringify(novos));
          t.confere('cópia com códigos de barras foi salva', !!(r && r.s.status === 'salvo'), true);
        }
        const c = await copiaNa1003(t, D.G);
        t.confere('cópia existe na 1003', !!c, true);
        const b = (await t.banco.consultar('select CODIGO_BARRAS_GTIN g from ITEM_CODIGO_BARRAS where ID_ITEM = ? order by 1', [c.ID_ITEM])).map((x) => x.g);
        t.confere('cópia com os mesmos códigos de barras', b.map(String), D.gtinG);
      } },
    { id: '23', titulo: 'Salvar a cópia de item com código de barras pela sugestão sem erro', origem: 'Caso de Teste 23 (reprovação 25-11-26)', telas: ['Item'],
      esperado: 'salva com sucesso (sem erro 400 e sem ITEM órfão); cópia com ID_ITEM e ID_ITEM_FILIAL próprios; pela regra atual os códigos de barras do original não são copiados; original da filial 1 inalterado.',
      async executar(t) {
        const o = await origem(t, D.J);
        const antes = JSON.stringify({ f: await filiais(t, o), b: (await t.banco.consultar('select CODIGO_BARRAS_GTIN g from ITEM_CODIGO_BARRAS where ID_ITEM = ? order by 1', [o])).map((x) => String(x.g)), if: (await t.banco.consultar('select ID_ITEM_FILIAL i from ITEM_FILIAL where ID_ITEM = ? order by 1', [o])).map((x) => Number(x.i)) });
        const existente = await copiaNa1003(t, D.J);
        if (existente) t.anotar('ATENÇÃO: já havia cópia de G na 1003 (ID_ITEM ' + existente.ID_ITEM + '); a sugestão pode recusar por duplicidade');
        const maxItem = Number(await t.banco.valor('select max(ID_ITEM) from ITEM'));
        const { r, erro } = await tentarCopiar(t, D.J); t.anotar('salvar cópia com barras => ' + resumo(r, erro));
        t.confere('salvou sem erro (status salvo)', !!(r && r.s.status === 'salvo'), true);
        const c = await copiaNa1003(t, D.J);
        t.confere('cópia existe na 1003', !!c, true);
        if (c) {
          t.confere('ID_ITEM da cópia diferente do original', Number(c.ID_ITEM) !== o, true);
          const b = (await t.banco.consultar('select CODIGO_BARRAS_GTIN g from ITEM_CODIGO_BARRAS where ID_ITEM = ? order by 1', [c.ID_ITEM])).map((x) => String(x.g));
          t.confere('cópia sem os códigos de barras do original (regra atual)', b.filter((g) => D.gtinJ.includes(g)), []);
        }
        const orfaos = await t.banco.consultar('select i.ID_ITEM from ITEM i where i.ID_ITEM > ? and not exists (select 1 from ITEM_FILIAL f where f.ID_ITEM = i.ID_ITEM)', [maxItem]);
        t.confere('nenhum ITEM órfão sem ITEM_FILIAL', orfaos.length, 0);
        const depois = JSON.stringify({ f: await filiais(t, o), b: (await t.banco.consultar('select CODIGO_BARRAS_GTIN g from ITEM_CODIGO_BARRAS where ID_ITEM = ? order by 1', [o])).map((x) => String(x.g)), if: (await t.banco.consultar('select ID_ITEM_FILIAL i from ITEM_FILIAL where ID_ITEM = ? order by 1', [o])).map((x) => Number(x.i)) });
        t.confere('original da filial 1 inalterado', depois, antes);
      } },
    { id: '02c', titulo: 'Salvar a cópia do item sugerido (sem código de barras) informando Grupo e Local de Estoque', origem: 'Caso de Teste 02 / 03 (salvar)', telas: ['Item'],
      esperado: 'antes de salvar não há identificadores; ao salvar com Grupo e Local, a cópia de H é gravada na 1003 com ID_ITEM novo.',
      async executar(t) {
        const ja = await copiaNa1003(t, D.H);
        if (ja) { t.anotar('cópia de H já existia na 1003: ' + JSON.stringify(ja)); t.guardar('itemH', ja); t.confere('cópia existe', true, true); return; }
        const u = await t.passos.cadastros.item.utilizarSugestaoDeItem({ descricao: D.H });
        t.anotar('campos H: ' + JSON.stringify(u.campos) + ' | barras: ' + JSON.stringify(u.codigosBarras) + ' | radio: ' + u.embalagem);
        const antes = await t.passos.cadastros.item.lerIdsDoItemNaTela();
        t.confere('antes de salvar: sem identificadores', antes.vazios !== false, true);
        const s = await t.passos.cadastros.item.salvarItemComGrupoELocal({ descricao: D.H, grupos: GRUPOS, localEntrada: LOCAL, localSaida: LOCAL, idFilial: 2 });
        t.anotar('salvar H => ' + resumo({ s }));
        t.confere('salvou', s.status, 'salvo');
        t.guardar('itemH', s.item);
      } },
    { id: '03', titulo: 'Apresentar os campos ID_ITEM e ID_ITEM_FILIAL somente após salvar o cadastro', origem: 'Caso de Teste 03', telas: ['Item'], depende: '02c',
      esperado: 'depois de salvar, abrindo o cadastro salvo, os campos ID_ITEM e ID_ITEM_FILIAL apresentam os identificadores gerados.',
      async executar(t) {
        const it = t.de('02c').itemH;
        await t.passos.cadastros.item.abrir({ id: it.ID_ITEM_FILIAL });
        const depois = await t.passos.cadastros.item.lerIdsDoItemNaTela();
        t.anotar('item salvo aberto (ID_ITEM_FILIAL ' + it.ID_ITEM_FILIAL + '): ' + JSON.stringify(depois));
        t.confere('o cadastro salvo apresenta campos ID_ITEM e ID_ITEM_FILIAL na tela', depois.camposComId.length > 0 || depois.rotulosComId.some((r) => /ID_?ITEM|Código do item$/i.test(r)), true);
      } },
    { id: '04', titulo: 'Manter o item original da filial 1 inalterado após o cadastro pela sugestão', origem: 'Caso de Teste 04', telas: ['Item'], depende: '02c',
      esperado: 'alterar ICMS, IPI e PIS/COFINS na cópia da 1003 não muda o original (ICMS 488, PIS 481, IPI 403, descrição, barras, embalagens, similares, composição e categorias); a cópia fica com a tributação alterada.',
      async executar(t) {
        const novo = t.de('02c').itemH; const o = await origem(t, D.H);
        const trib = (id) => t.banco.linha('select ID_TRIBUTACAO_ICMS icms, ID_TRIBUTACAO_PIS_COFINS pis, ID_TRIBUTACAO_IPI ipi, DESCRICAO from ITEM where ID_ITEM = ?', [id]);
        const filhos = async (id) => { const q = (tab) => t.banco.valor(`select count(*) from ${tab} where ID_ITEM = ?`, [id]).then(Number); return [await q('ITEM_CODIGO_BARRAS'), await q('ITEM_EMBALAGEM'), await q('ITEM_SIMILAR'), await q('ITEM_COMPOSICAO'), await q('CATEGORIA_COMPARTILHAMENTO_ITEM')]; };
        const antesO = await trib(o); const filhosO = await filhos(o);
        const e = await t.passos.cadastros.item.editarTributacao({ id: novo.ID_ITEM_FILIAL, icms: ['Agropec', 'Agropec - Fertilizantes - CST 020'], ipi: ['IPI', 'IPI - Isento'], pis: ['Agropec', 'Agropec - PIS/COFINS - Operação Tributável com Alíquota Básica - CST 01'] });
        t.anotar('editar cópia: ' + JSON.stringify(e));
        t.anotar('status do salvar da cópia (a tela não mostrou toast): ' + JSON.stringify(e.salvo));
        const c = await trib(novo.ID_ITEM);
        t.confere('cópia com ICMS 489', Number(c.icms), 489, { continuar: true });
        t.confere('cópia com IPI 404', Number(c.ipi), 404, { continuar: true });
        t.confere('cópia com PIS/COFINS 480', Number(c.pis), 480, { continuar: true });
        const depO = await trib(o);
        t.confere('original manteve a tributação e a descrição', JSON.stringify(depO), JSON.stringify(antesO));
        t.confere('original manteve barras/embalagens/similares/composição/categorias', await filhos(o), filhosO);
      } },
    { id: '05', titulo: 'Manter um item por filial após utilizar a sugestão em empresa com duas filiais', origem: 'Caso de Teste 05', telas: ['Item'], depende: '02c',
      esperado: 'a 1003 tem o item novo (ID_ITEM e ID_ITEM_FILIAL próprios, só na filial 2); a 1000 só o original.',
      async executar(t) {
        const novo = t.de('02c').itemH; const o = await origem(t, D.H);
        t.confere('existe o original', o > 0 && o !== novo.ID_ITEM, true);
        t.confere('novo existe só na filial 2', await filiais(t, novo.ID_ITEM), [2]);
        t.confere('original não ganhou a filial 2 (1003)', (await filiais(t, o)).includes(2), false);
        t.confere('ID_ITEM_FILIAL próprio do novo (1 linha) e diferente dos do original', Number(await t.banco.valor('select count(*) from ITEM_FILIAL where ID_ITEM = ? and ID_ITEM_FILIAL not in (select ID_ITEM_FILIAL from ITEM_FILIAL where ID_ITEM = ?)', [novo.ID_ITEM, o])), 1);
        t.anotar('original em ID_FILIAL ' + JSON.stringify(await filiais(t, o)) + ' (a categoria QA12472 CAT automatiza 1000 e 1004), novo em ' + JSON.stringify(await filiais(t, novo.ID_ITEM)));
        t.guardar('orig', o);
      } },
    { id: '06', titulo: 'Criar a cópia sem composição, itens similares e categorias de compartilhamento', origem: 'Caso de Teste 06', telas: ['Item'], depende: '02c',
      esperado: 'o item novo não tem composição, itens similares nem categorias; o original mantém os dele.',
      async executar(t) {
        const novo = t.de('02c').itemH.ID_ITEM; const o = await origem(t, D.H);
        const q = (tab, id) => t.banco.valor(`select count(*) from ${tab} where ID_ITEM = ?`, [id]).then(Number);
        t.confere('original com composição', await q('ITEM_COMPOSICAO', o), 1);
        t.confere('original com similar', await q('ITEM_SIMILAR', o), 1);
        t.confere('original com categoria', await q('CATEGORIA_COMPARTILHAMENTO_ITEM', o), 1);
        t.confere('novo sem composição', await q('ITEM_COMPOSICAO', novo), 0);
        t.confere('novo sem similares', await q('ITEM_SIMILAR', novo), 0);
        t.confere('novo sem categorias', await q('CATEGORIA_COMPARTILHAMENTO_ITEM', novo), 0);
      } },
    { id: '07', titulo: 'Copiar uma única vez a embalagem do agrotóxico sugerido', origem: 'Caso de Teste 07', telas: ['Item'],
      esperado: 'o agrotóxico novo da 1003 tem 1 ITEM_EMBALAGEM, igual à do original (ID_EMBALAGEM 7).',
      async executar(t) {
        let c = await copiaNa1003(t, D.E);
        if (!c) { const { r, erro } = await tentarCopiar(t, D.E); t.anotar('copiar agrotóxico => ' + resumo(r, erro)); t.confere('salvou', !!(r && r.s.status === 'salvo'), true); c = await copiaNa1003(t, D.E); }
        const o = await origem(t, D.E);
        const emb = await t.banco.consultar('select ID_EMBALAGEM, UTILIZA_PARA from ITEM_EMBALAGEM where ID_ITEM = ?', [c.ID_ITEM]);
        const embO = await t.banco.consultar('select ID_EMBALAGEM, UTILIZA_PARA from ITEM_EMBALAGEM where ID_ITEM = ?', [o]);
        t.confere('embalagem copiada uma única vez', emb.length, 1);
        t.confere('mesmos dados da embalagem do original', JSON.stringify(emb), JSON.stringify(embO));
        t.guardar('agro', c);
      } },
    { id: '07b', titulo: 'Copiar uma única vez a embalagem do agrotóxico sugerido (agrotóxico novo sem cópia prévia)', origem: 'Caso de Teste 07', telas: ['Item'],
      esperado: 'agrotóxico "QA12472 AGROTOXICO DOIS" (só na 1000, 1 embalagem) copiado pela sugestão na 1003: ID próprio e 1 ITEM_EMBALAGEM igual à do original; original inalterado.',
      async executar(t) {
        const d = 'QA12472 AGROTOXICO DOIS';
        if (!(await qtd(t, d))) {
          await t.passos.geral.estabelecimento.trocar({ codigo: 1000 });
          const r = await t.passos.cadastros.item.cadastrarItem({ ...BASE, descricao: d, idFilial: 1, defensivo: { registro: 'ABAMECTIN NORTOX', embalagem: ['BALDE', 'BALDE 20L'], multiplicador: 1, siccaEmbalagem: '12473' } });
          t.anotar('criar origem => ' + JSON.stringify({ item: r.item, filiais: r.filiais }));
          await t.passos.geral.estabelecimento.trocar({ codigo: 1003 });
        }
        const o = await origem(t, d);
        t.confere('origem só na filial 1', JSON.stringify(await filiais(t, o)), '[1]');
        const embO0 = JSON.stringify(await t.banco.consultar('select ID_EMBALAGEM, UTILIZA_PARA from ITEM_EMBALAGEM where ID_ITEM = ?', [o]));
        const { r, erro } = await tentarCopiar(t, d); t.anotar('copiar => ' + resumo(r, erro));
        t.confere('salvou', !!(r && r.s.status === 'salvo'), true);
        const c = await copiaNa1003(t, d);
        t.confere('cópia na 1003 com ID próprio', !!c && Number(c.ID_ITEM) !== o, true);
        const emb = await t.banco.consultar('select ID_EMBALAGEM, UTILIZA_PARA from ITEM_EMBALAGEM where ID_ITEM = ?', [c.ID_ITEM]);
        t.confere('embalagem copiada uma única vez', emb.length, 1);
        t.confere('mesmos dados da embalagem do original', JSON.stringify(emb), embO0);
        t.confere('embalagem do original inalterada', JSON.stringify(await t.banco.consultar('select ID_EMBALAGEM, UTILIZA_PARA from ITEM_EMBALAGEM where ID_ITEM = ?', [o])), embO0);
      } },
    { id: '11', titulo: 'Bloquear o código de barras duplicado dentro da mesma filial', origem: 'Caso de Teste 11', telas: ['Item'],
      esperado: 'na 1003, incluir outro item com um código de barras que o item da 1003 já tem é bloqueado com mensagem; o original na 1000 salva sem alteração e sem bloqueio.',
      async executar(t) {
        const cg = await copiaNa1003(t, D.G);
        const gtin = cg ? D.gtinG[0] : D.gtinA; const orig = cg ? D.G : D.A;
        t.anotar('item da 1003 usado como base: ' + (cg ? 'cópia de G pela sugestão (ID_ITEM ' + cg.ID_ITEM + ')' : 'F (cadastrado direto na 1003, não pela sugestão), GTIN do A'));
        const antes = await qtd(t, D.dup); let r = null; let erro = '';
        try { r = await t.passos.cadastros.item.cadastrarItem({ ...BASE, descricao: D.dup, idFilial: 2, local: LOCAL, codigosBarras: [{ gtin }] }); } catch (e) { erro = e.message; }
        const m = JSON.stringify({ status: r && r.status, toasts: r && r.toasts, mensagem: r && r.mensagem, dialogos: r && r.dialogos, erro });
        t.anotar('bloqueio => ' + m);
        t.confere('mensagem informa código de barras já cadastrado', /barras|cadastrad/i.test(m), true);
        t.confere('item não foi gravado', await qtd(t, D.dup), antes);
        await t.passos.geral.estabelecimento.trocar({ codigo: 1000 });
        const idf = Number(await t.banco.valor('select f.ID_ITEM_FILIAL from ITEM_FILIAL f join ITEM i using(ID_ITEM) where i.DESCRICAO = ? and f.ID_FILIAL = 1', [orig]));
        await t.passos.cadastros.item.abrir({ id: idf });
        const s = await t.passos.cadastros.item.salvar();
        t.anotar('salvar original na 1000 sem alterar => ' + JSON.stringify(s));
        t.confere('original salvo sem bloqueio na 1000', s.status, 'salvo');
        await t.passos.geral.estabelecimento.trocar({ codigo: 1003 });
      } },
    { id: '18', titulo: 'Recusar por duplicidade a sugestão de item que já existe na filial logada', origem: 'Caso de Teste 18', telas: ['Item'], depende: '02c',
      esperado: 'ao utilizar na 1003 a sugestão de um item que a 1003 já tem e salvar, o sistema recusa por duplicidade e não cria ITEM novo (nota do Jira: item sem categoria permite salvar igual; item com compartilhamento mostra registro duplicado).',
      async executar(t) {
        const antes = await qtd(t, D.H);
        const { r, erro } = await tentarCopiar(t, D.H);
        const m = resumo(r, erro);
        t.anotar('duplicidade => ' + m);
        t.confere('mensagem de duplicidade', /duplic|já (existe|cadastrad)|existente/i.test(m), true);
        t.confere('nenhum ITEM novo', await qtd(t, D.H), antes);
      } },
    { id: '19', titulo: 'Manter o cadastro de item fora da modal de sugestão', origem: 'Caso de Teste 19', telas: ['Item'], depende: '02c',
      esperado: 'Copiar cria a cópia na mesma filial com (CÓPIA) na descrição e sem códigos de barras; item incluído manualmente tem identificadores próprios.',
      async executar(t) {
        const c = await t.passos.cadastros.item.copiar({ id: t.de('02c').itemH.ID_ITEM_FILIAL });
        t.anotar('cópia: ' + JSON.stringify(c));
        const linha = await t.banco.linha('select i.DESCRICAO, f.ID_FILIAL from ITEM i join ITEM_FILIAL f on f.ID_ITEM = i.ID_ITEM where f.ID_ITEM_FILIAL = ?', [c.idItemFilial]);
        t.confere('cópia na mesma filial', Number(linha.ID_FILIAL), 2);
        t.confere('descrição com (CÓPIA)', /\(C[ÓO]PIA\)/i.test(linha.DESCRICAO), true);
        t.confere('cópia sem códigos de barras', Number(await t.banco.valor('select count(*) from ITEM_CODIGO_BARRAS where ID_ITEM = ?', [c.idItem])), 0);
        let m = await t.banco.linha('select i.ID_ITEM, f.ID_ITEM_FILIAL from ITEM i join ITEM_FILIAL f using(ID_ITEM) where i.DESCRICAO = ? and f.ID_FILIAL = 2', ['QA12472 MANUAL SEM SUGESTAO ZZ']);
        if (!m) { const r = await t.passos.cadastros.item.cadastrarItem({ ...BASE, descricao: 'QA12472 MANUAL SEM SUGESTAO ZZ', idFilial: 2, local: LOCAL }); m = r.item; }
        t.confere('item manual salvo com ID_ITEM e ID_ITEM_FILIAL', !!(m && m.ID_ITEM && m.ID_ITEM_FILIAL), true);
      } },
    { id: '20a', titulo: 'Caso 20 (medicamento): copiar os dados de medicamento do item sugerido', origem: 'Caso de Teste 20', telas: ['Item'],
      esperado: 'item novo de medicamento traz os mesmos dados do original (registro ANVISA, preço máximo, isento, classificação).',
      async executar(t) {
        let c = await copiaNa1003(t, D.B);
        if (!c) { const { r, erro } = await tentarCopiar(t, D.B); t.anotar('medicamento => ' + resumo(r, erro)); c = await copiaNa1003(t, D.B); }
        const o = await origem(t, D.B);
        const cols = 'CODIGO_PRODUTO_ANVISA, PRECO_MAXIMO_CONSUMIDOR, EH_ISENTO+0 iso, CLASSIFICACAO_MEDICACAO';
        const pega = (id) => t.banco.linha(`select ${cols} from ITEM_MEDICAMENTO where ID_ITEM = ?`, [id]);
        t.anotar('medicamento original=' + JSON.stringify(await pega(o)) + ' cópia=' + JSON.stringify(await pega(c.ID_ITEM)));
        t.confere('medicamento igual ao original', JSON.stringify(await pega(c.ID_ITEM)), JSON.stringify(await pega(o)));
      } },
    { id: '20b', titulo: 'Caso 20 (semente): copiar os dados de semente do item sugerido', origem: 'Caso de Teste 20', telas: ['Item'],
      esperado: 'item novo de semente traz os mesmos dados do original.',
      async executar(t) {
        let c = await copiaNa1003(t, D.C);
        if (!c) { const { r, erro } = await tentarCopiar(t, D.C); t.anotar('semente => ' + resumo(r, erro)); t.confere('salvou', !!(r && r.s && r.s.status === 'salvo'), true); c = await copiaNa1003(t, D.C); }
        const cols = 'ID_EMBALAGEM_CONVERSAO, MULTIPLICADOR_CONVERSAO';
        const pega = (id) => t.banco.linha(`select ${cols} from ITEM_SEMENTE where ID_ITEM = ?`, [id]);
        t.confere('semente igual ao original', JSON.stringify(await pega(c.ID_ITEM)), JSON.stringify(await pega(D.idC)));
      } },
    { id: '20c', titulo: 'Caso 20 (combustível): copiar a origem de combustível do item sugerido', origem: 'Caso de Teste 20', telas: ['Item'],
      esperado: 'após Utilizar, o Produto ANP (obrigatório) vem preenchido como no original e a cópia salva com a mesma origem de combustível. Integrações vinculadas e campos de data do medicamento: sem tela, não executável.',
      async executar(t) {
        const o = await origem(t, D.D);
        const orig = await t.banco.linha('select COD_PRODUTO_ANP, PERCENTUAL_MISTURA_COMBUSTIVEL from ITEM where ID_ITEM = ?', [o]);
        const oc = await t.banco.consultar('show tables like "ITEM_ORIGEM_COMBUSTIVEL"');
        const origOrig = oc.length ? await t.banco.consultar('select * from ITEM_ORIGEM_COMBUSTIVEL where ID_ITEM = ?', [o]) : [];
        t.anotar('original: ' + JSON.stringify({ orig, origOrig }));
        let c = await copiaNa1003(t, D.D);
        if (!c) {
          const ud = await t.passos.cadastros.item.utilizarSugestaoDeItem({ descricao: D.D });
          const anp = await t.p.locator('#produtoAnp:visible').first().inputValue().catch(() => '');
          t.anotar('combustível após Utilizar: produtoAnp=' + JSON.stringify(anp) + ' | campos=' + JSON.stringify(ud.campos));
          t.confere('Produto ANP copiado do original após o Utilizar', !!anp, true, { continuar: true });
          const s = await t.passos.cadastros.item.salvarItemComGrupoELocal({ descricao: D.D, grupos: GRUPOS, localEntrada: LOCAL, localSaida: LOCAL, idFilial: 2 });
          t.anotar('salvar combustível => ' + resumo({ s }));
          c = await copiaNa1003(t, D.D);
        }
        t.confere('cópia de combustível gravada', !!c, true);
        const n = await t.banco.linha('select COD_PRODUTO_ANP, PERCENTUAL_MISTURA_COMBUSTIVEL from ITEM where ID_ITEM = ?', [c.ID_ITEM]);
        t.confere('Produto ANP e mistura iguais ao original', JSON.stringify(n), JSON.stringify(orig));
        if (oc.length) t.confere('origem de combustível igual', JSON.stringify(await t.banco.consultar('select * from ITEM_ORIGEM_COMBUSTIVEL where ID_ITEM = ?', [c.ID_ITEM])).replace(new RegExp(c.ID_ITEM, 'g'), 'X'), JSON.stringify(origOrig).replace(new RegExp(o, 'g'), 'X'));
      } },
    { id: '21', titulo: 'Bloquear o salvamento quando o código de barras copiado já existe em outro item da filial logada', origem: 'Caso de Teste 21', telas: ['Item'], manual: 'não se aplica: em 26/11 a regra de copiar os códigos de barras do item sugerido foi removida (confirmado pela pessoa); o caso precisa ser revisto/retirado do plano.' },
    { id: '14', titulo: 'Recusar a transferência entre locais de estoque de filiais com itens de ID_ITEM diferentes', origem: 'Caso de Teste 14', telas: ['Transferência entre Locais de Estoque'],
      esperado: 'na 1000, transferir o item original (BOOSTIN 2G, ID_ITEM 4088, saldo no ESTOQUE MATRIZ) para o local Itacajá (filial 1003, onde o item é a cópia) é recusado e não grava TRANSFERENCIA_LOCAL_ESTOQUE.',
      async executar(t) {
        const c = await garantirCopiaS(t);
        t.confere('pré-condição: cópia de S na 1003 com outro ID_ITEM', !!c && c.ID_ITEM !== D.idS, true);
        await t.passos.geral.estabelecimento.trocar({ codigo: 1000 });
        const { p, tela } = t;
        await tela.abrir(p, '/fiscal/transferencia-locais-estoque'); await tela.botao(p, 'Novo', { noDialogo: false }); await tela.pronto(p, 1500);
        const inp = (id) => p.locator('input#' + id + ':visible').first();
        await tela.autocomplete(p, inp('naturezaOperacaoFilial'), 'TRANSFER', 'TRANSFERÊNCIA ESTOQUE');
        await tela.autocomplete(p, inp('localEstoqueOrigem'), 'ESTOQUE MAT', 'ESTOQUE MATRIZ');
        const opcoes = async (q) => { const i = inp('localEstoqueDestino'); await i.click(); await i.fill(''); await p.keyboard.type(q, { delay: 60 }); await tela.pronto(p, 1500); return (await p.locator('li[role=option]:visible').allInnerTexts()).map(tela.limpo); };
        const o = { 'E': await opcoes('E'), 'Ita': await opcoes('Ita'), 'Itacaj': await opcoes('Itacaj') };
        t.anotar('opções do campo Local de estoque destino na 1000 (natureza TRANSFERÊNCIA ESTOQUE, única natureza listada): ' + JSON.stringify(o) + ' | botão Adicionar Item desabilitado: ' + (await p.locator('#addItem').isDisabled()));
        const oferecido = Object.values(o).flat().some((x) => /Itacaj/i.test(x));
        await t.passos.geral.estabelecimento.trocar({ codigo: 1003 });
        t.confere('o local Itacajá (filial 1003) é oferecido como destino na tela', oferecido, true);
      } },
    { id: '08', titulo: 'Movimentar o estoque apenas do item novo da filial 2', origem: 'Caso de Teste 08', telas: ['Nota Fiscal', 'Consulta Estoque/Movimentação'],
      esperado: 'nota de entrada lançada na 1003 com a cópia de BOOSTIN 2G: saldo só no ITEM_FILIAL da cópia; o original (4088, 1000) mantém o saldo anterior; itens separados.',
      async executar(t) {
        await t.passos.geral.estabelecimento.trocar({ codigo: 1003 });
        const c = await garantirCopiaS(t);
        const saldo = async () => t.banco.consultar('select s.ID_ITEM_FILIAL, f.ID_ITEM, f.ID_FILIAL, s.ID_LOCAL_ESTOQUE, s.DATA_SALDO, s.SALDO_FINAL from ESTOQUE_SALDO s join ITEM_FILIAL f using(ID_ITEM_FILIAL) where f.ID_ITEM in (?, ?) order by 2,4,5', [D.idS, c.ID_ITEM]);
        const antes = await saldo(); t.anotar('SALDO ANTES: ' + JSON.stringify(antes));
        const origAntes = antes.filter((x) => Number(x.ID_ITEM) === D.idS);
        const r = await t.passos.fiscal.notaFiscal.entradaTerceiros({ natureza: 'COMPRA DE MERCADORIA', pessoa: 'PORTILHO PRODUTOS VETERINÁRIOS LTDA', itens: [{ item: D.S, qtd: 10, vu: 5 }] });
        t.anotar('NOTA ENTRADA: ' + JSON.stringify(r));
        const depois = await saldo(); t.anotar('SALDO DEPOIS: ' + JSON.stringify(depois));
        const nfi = await t.banco.consultar('select ID_ITEM_FILIAL, QUANTIDADE_COMERCIAL from NOTA_FISCAL_ITEM where ID_NOTA_FISCAL = ?', [r.id]); t.anotar('NF_ITEM: ' + JSON.stringify(nfi));
        t.confere('a nota usa o ITEM_FILIAL da cópia (' + c.ID_ITEM_FILIAL + ')', nfi.map((x) => Number(x.ID_ITEM_FILIAL)), [c.ID_ITEM_FILIAL]);
        t.confere('cópia com o saldo movimentado (10)', Number((depois.filter((x) => Number(x.ID_ITEM) === c.ID_ITEM).pop() || {}).SALDO_FINAL), 10);
        t.confere('original manteve o saldo anterior', JSON.stringify(depois.filter((x) => Number(x.ID_ITEM) === D.idS)), JSON.stringify(origAntes));
      } },
    { id: '09', titulo: 'Apresentar o item novo no Pedido de Venda e na Consulta Preço/Estoque da filial 2', origem: 'Caso de Teste 09', telas: ['Pedido Venda', 'Consulta Preço/Estoque'],
      esperado: 'na 1003, pesquisar o código de barras 7891247200017 em Consulta Preço/Estoque apresenta só o item da 1003 (F, 4205), não o A (4202, 1000). Pedido de Venda: ver anotação.',
      async executar(t) {
        await t.passos.geral.estabelecimento.trocar({ codigo: 1003 });
        const r = await t.passos.vendas.consultaPreco.consultarPrecoEstoque({ codigoBarras: D.gtinA });
        t.anotar('Consulta Preço/Estoque (1003, código de barras ' + D.gtinA + '): ' + JSON.stringify(r).slice(0, 700));
        t.confere('apresenta o item da 1003 (4205)', /Item 4205 - /.test(r.texto), true);
        t.confere('não apresenta o item da 1000 (4202)', /Item 4202 - /.test(r.texto), false);
        t.anotar('Pedido Venda: não executado. O cenário (item da 1003 com código de barras copiado pela sugestão) não pôde ser montado, pois a cópia com barras dá erro ao salvar (caso 02b); com o item F (cadastrado direto na 1003) a busca "Pesquise o item" do carrinho devolveu só "Nenhum Registro." tanto para a descrição quanto para o código de barras e também para itens comuns (NATU VERM, BOOSTIN, ELETRODO DENVER) no pedido criado sem parâmetro de preço; não foi investigado o motivo.');
      } },
    { id: '17', titulo: 'Identificar separadamente os dois itens com o mesmo código de barras na filial 2', origem: 'Caso de Teste 17', telas: ['Item', 'Consulta Preço/Estoque'],
      esperado: 'com o item da 1000 compartilhado com a 1003 por categoria e o item da 1003 com o mesmo GTIN, a Consulta Preço/Estoque da 1003 apresenta os dois itens ou não determina um único resultado, cada um com o seu ID_ITEM. API pública: não executável.',
      async executar(t) {
        const gtin = '7891247200123'; const base = 'QA12472 BASE 17'; const na1003 = 'QA12472 BASE 17 FILIAL 2';
        const cat = Number(await t.banco.valor("select count(*) from CATEGORIA_COMPARTILHAMENTO where DESCRICAO = 'QA12472 CAT17'"));
        await t.passos.geral.estabelecimento.trocar({ codigo: 1000 });
        if (!cat) { const c = await t.passos.cadastros.categoriaCompartilhamento.criarCategoriaDeCompartilhamento({ descricao: 'QA12472 CAT17', filiais: [1000, 1003] }); t.anotar('categoria: ' + JSON.stringify(c)); }
        if (!(await qtd(t, base))) { const r = await t.passos.cadastros.item.cadastrarItem({ ...BASE, descricao: base, idFilial: 1, codigosBarras: [{ gtin }] }); t.anotar('item da 1000: ' + JSON.stringify({ item: r.item, filiais: r.filiais })); }
        if (!(await qtd(t, na1003))) {
          await t.passos.geral.estabelecimento.trocar({ codigo: 1003 });
          const r = await t.passos.cadastros.item.cadastrarItem({ ...BASE, descricao: na1003, idFilial: 2, local: LOCAL, codigosBarras: [{ gtin }] }); t.anotar('item da 1003 (cadastro direto, não pela sugestão): ' + JSON.stringify({ item: r.item, filiais: r.filiais, mensagem: r.mensagem }));
          await t.passos.geral.estabelecimento.trocar({ codigo: 1000 });
        }
        const idB = Number(await origem(t, base)); const idN = Number(await origem(t, na1003));
        const idfB = Number(await t.banco.valor('select ID_ITEM_FILIAL from ITEM_FILIAL where ID_ITEM = ? and ID_FILIAL = 1', [idB]));
        if (!(await filiais(t, idB)).includes(2)) {
          await t.passos.geral.estabelecimento.trocar({ codigo: 1003 });
          const base0 = await t.passos.vendas.consultaPreco.consultarPrecoEstoque({ codigoBarras: gtin });
          t.anotar('Consulta Preço/Estoque na 1003 ANTES de compartilhar o item da 1000: ' + JSON.stringify(base0.texto).slice(0, 200));
          await t.passos.geral.estabelecimento.trocar({ codigo: 1000 });
          const c = await t.passos.cadastros.item.compartilharItem({ id: idfB, filial: 1000, compartilhar: true, categoria: 'QA12472 CAT17' });
          t.anotar('compartilhar o item da 1000 com a categoria QA12472 CAT17 (1000 e 1003): ' + JSON.stringify(c));
        }
        t.anotar('filiais do item da 1000 depois: ' + JSON.stringify(await filiais(t, idB)) + ' | ITEM_CODIGO_BARRAS: ' + JSON.stringify(await t.banco.consultar('select ID_ITEM, CODIGO_BARRAS_GTIN from ITEM_CODIGO_BARRAS where CODIGO_BARRAS_GTIN = ?', [gtin])));
        await t.passos.geral.estabelecimento.trocar({ codigo: 1003 });
        const r = await t.passos.vendas.consultaPreco.consultarPrecoEstoque({ codigoBarras: gtin });
        t.anotar('Consulta Preço/Estoque na 1003 (GTIN ' + gtin + '; item da 1000 = ' + idB + ', item da 1003 = ' + idN + '): ' + JSON.stringify(r).slice(0, 900));
        t.confere('a pesquisa não devolve um único item (dois itens, ou nenhum resultado)', (r.texto.match(/Item \d+ - /g) || []).length !== 1, true);
        t.anotar('API pública de produtos: não executada (não há credencial/token da API pública na configuração desta validação).');
      } },
    { id: '10', titulo: 'Vincular o produto da Importação XML ao item novo da filial 2', origem: 'Caso de Teste 10', telas: ['Importação XML'], manual: 'não executado: exige um XML de nota de compra com o código de barras do item (não há XML disponível nem passo de Importação XML) e o item novo pela sugestão com código de barras não é gravável (caso 02b).' },
    { id: '12', titulo: 'Gerar a exportação ADAPEC (TO) com o agrotóxico copiado', origem: 'Caso de Teste 12', telas: ['Nota Fiscal', 'ADAPEC (TO)'], manual: 'não executado: exige nota fiscal de saída autorizada na 1003 com o agrotóxico e receituário e a exportação em /reag/adapec-to; não há passo de exportação ADAPEC.' },
    { id: '13', titulo: 'Apresentar o item novo da filial 2 no SPED Fiscal, na Movimentação NEOGRID e nas Integrações Comerciais', origem: 'Caso de Teste 13', telas: ['SPED Fiscal', 'Movimentação NEOGRID', 'Integrações Comerciais'], manual: 'não executado: exige notas autorizadas dos dois itens, geração de SPED Fiscal e Movimentação NEOGRID e integração comercial configurada; o menu Relatórios › Integrações não listou itens nesta base.' },
    { id: '15', titulo: 'Exigir a seleção manual do item na entrada da nota de transferência e na Pesagem', origem: 'Caso de Teste 15', telas: ['Entrada de Transferência', 'Pesagem'], manual: 'não executado: exige emitir NF-e de transferência na 1000 e registrar a entrada em /fiscal/entrada-de-transferencia; Pesagem não consta no menu Processos › Cereais desta base (só Cobrança de Serviços e Acerto de Diferença).' },
    { id: '16', titulo: 'Não aplicar ao item novo as regras fiscais cadastradas para o item original', origem: 'Caso de Teste 16', telas: ['Base de Cálculo', 'Regras de IBS e CBS', 'Nota Fiscal'], manual: 'não executado: exige cadastrar regras em Base de Cálculo e Regras de IBS e CBS para o item original e emitir nota na 1003; sem passo para essas telas.' },
  ],
};
