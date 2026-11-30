// NMTZ-12318 — Replicação de desconto entre item, tabelas de preço e filiais
// Cenário montado pela tela no AT (base 100765). IDs: ver D abaixo.
// Cada caso confere no banco o estado de que precisa e só refaz (pela tela) o que estiver diferente.

const D = {
  filialA: 1000, filialB: 1001,
  itemE: 1119, itemEfB: 1120, itemF: 1121, itemFfB: 1122, itemG: 1123, itemH: 1125,
  tabela: { 2: 74, 3: 75, 4: 76, 5: 77, 6: 78, 7: 79, 8: 80, 9: 82, 10: 83, 11: 84 },
  sufixo: ' 12318',
  avisoParametro: /N[ãa]o [ée] poss[ií]vel incluir o item em tabelas vinculadas ao mesmo par[âa]metro de pre[çc]o/i,
};

// ---------- regras: 'M10=6' (múltiplo de 10 com 6%) / 'Q1-10=5' (faixa 1 a 10 com 5%) ----------
const num = (x) => Number(x);
const fmt = (r) => (r.TIPO_DESCONTO === 'MULTIPLOS'
  ? `M${num(r.QUANTIDADE_MULTIPLA)}=${num(r.PERCENTUAL_DESCONTO)}`
  : `Q${num(r.QUANTIDADE_INICIAL)}-${num(r.QUANTIDADE_FINAL)}=${num(r.PERCENTUAL_DESCONTO)}`);
const chave = (a) => [...a].sort().join(' | ') || '(sem regras)';
const paraPasso = (strs) => strs.map((s) => {
  let m = /^M(\d+)=([\d.]+)$/.exec(s);
  if (m) return { tipo: 'MULTIPLOS', multiplo: +m[1], percentual: +m[2] };
  m = /^Q(\d+)-(\d+)=([\d.]+)$/.exec(s);
  if (m) return { tipo: 'QUANTIDADE', de: +m[1], ate: +m[2], percentual: +m[3] };
  throw new Error('regra inválida ' + s);
});
const regrasItem = async (t, id) => (await t.banco.consultar('select * from ITEM_FILIAL_DESCONTO where ID_ITEM_FILIAL = ?', [id])).map(fmt);
const regrasTab = async (t, tab, itf) => (await t.banco.consultar(
  'select d.* from TABELA_PRECO_ITEM_FILIAL_DESCONTO d join TABELA_PRECO_ITEM_FILIAL i using (ID_TABELA_PRECO_ITEM_FILIAL) where i.ID_TABELA_PRECO = ? and i.ID_ITEM_FILIAL = ?', [D.tabela[tab], itf])).map(fmt);
const itemNaTabela = async (t, tab, itf) => +(await t.banco.valor('select count(*) from TABELA_PRECO_ITEM_FILIAL where ID_TABELA_PRECO = ? and ID_ITEM_FILIAL = ?', [D.tabela[tab], itf]));

// ---------- pré-condições (só mexem na tela se o banco estiver diferente) ----------
async function garantirItem(t, id, strs, filial = D.filialA) {
  const atual = await regrasItem(t, id);
  if (chave(atual) === chave(strs)) return;
  t.anotar(`preparo: item ${id} estava [${chave(atual)}] → [${chave(strs)}]`);
  await t.passos.cadastros.item.definirDescontos({ id, filial, regras: paraPasso(strs), replicar: false });
}
async function garantirTab(t, tab, itf, strs, filial = D.filialA) {
  const atual = await regrasTab(t, tab, itf);
  if (chave(atual) === chave(strs)) return;
  t.anotar(`preparo: TP${tab} item ${itf} estava [${chave(atual)}] → [${chave(strs)}]`);
  await t.passos.precificacao.tabelaPreco.definirDescontosDoItemNaTabela({ id: D.tabela[tab], idItemFilial: itf, filial, regras: paraPasso(strs) });
}
async function garantirAusente(t, tab, itf) {
  if (!(await itemNaTabela(t, tab, itf))) return;
  t.anotar(`preparo: removendo item ${itf} da TP${tab}`);
  await t.passos.precificacao.tabelaPreco.removerItemDaTabela({ id: D.tabela[tab], idItemFilial: itf, filial: D.filialA });
}
const tp = (s) => (/TP\s?(\d+)/.exec(s) || [])[1] ? 'TP' + /TP\s?(\d+)/.exec(s)[1] : s;
const siglas = (a) => [...new Set((a || []).map(tp))].sort().join(',');
// tabelas vigentes em que o Item E está (do banco): além de TP3/4/5/7/8, a cópia do item caiu nas tabelas 70-72 (cenário, não é da tarefa)
const padraoE = async (t) => siglas((await t.banco.consultar(
  `select t.DESCRICAO from TABELA_PRECO_ITEM_FILIAL i join TABELA_PRECO t using (ID_TABELA_PRECO)
    where i.ID_ITEM_FILIAL = ? and i.ID_TABELA_PRECO not in (select ID_TABELA_PRECO from TABELA_PRECO_ITEM_FILIAL where 1=0) and i.ID_TABELA_PRECO <> ?`, [D.itemE, D.tabela[11]])).map((r) => r.DESCRICAO));
const sem = (lista, x) => lista.split(',').filter((y) => y !== x).sort().join(',');
const com = (lista, x) => [...new Set([...lista.split(','), x])].sort().join(',');
const modal = (t, acoes, extra = {}) => t.passos.cadastros.item.replicarDescontosParaTabelas({ id: D.itemE, filial: D.filialA, acoes, ...extra });
const so = (n) => [{ ac: 'desmarcarTodas' }, { ac: 'selecionar', tabela: `TP${n}${D.sufixo}` }];
const texto = (x) => JSON.stringify(x || '');
// tudo o que o Confirmar mostrou (toast curto some antes da leitura): toasts, vistos durante, diálogos e respostas de API
const saidaConfirmar = (c) => texto(c.toasts) + texto(c.vistosDuranteConfirmar) + texto(c.dialogos) + texto(c.respostasDaApi);

module.exports = {
  tarefa: 'NMTZ-12318',
  titulo: 'Replicação de desconto entre tabela de preços e filiais',
  at: { url: 'https://erp-homologacao-nmtz-12318.viasoftcloud.com.br', base: '100765 - REVENDA DE INSUMOS - PR, SC' },
  dados: D,

  casos: [
    {
      id: 'caso-01-botao-replicar-aba-descontos-por-estado-do-item', titulo: 'Exibir o botão Replicar para Tabelas de Preço na aba DESCONTOS conforme o estado do item',
      origem: 'Caso de Teste 01', telas: ['Item'],
      esperado: 'Item E (com regra): botão habilitado, 8 px ao lado do Adicionar. Item G (sem regra): desabilitado. Item novo: não existe. Aba CUSTOS: não existe.',
      async executar(t) {
        await garantirItem(t, D.itemE, ['M10=6']);
        const e = await t.passos.cadastros.item.lerBotaoReplicar({ id: D.itemE, filial: D.filialA, abas: ['DESCONTOS', 'CUSTOS'] });
        const ed = e.abas.find((a) => /DESCONTOS/i.test(a.aba)), ec = e.abas.find((a) => /CUSTOS/i.test(a.aba));
        t.confere('Item E aba DESCONTOS: botão existe e habilitado', `${ed.existe}/${ed.habilitado}`, 'true/true', { continuar: true });
        t.confere('Item E: espaço até o botão Adicionar (px)', ed.margemAteAdicionar, 8, { continuar: true });
        t.confere('Item E aba CUSTOS: botão não existe', !!ec.existe, false, { continuar: true });
        await garantirItem(t, D.itemG, []);
        const g = await t.passos.cadastros.item.lerBotaoReplicar({ id: D.itemG, filial: D.filialA, abas: ['DESCONTOS'] });
        t.confere('Item G (sem regras): botão existe e fica desabilitado', `${g.abas[0].existe}/${g.abas[0].habilitado}`, 'true/false', { continuar: true });
        const n = await t.passos.cadastros.item.lerBotaoReplicar({ novo: true, filial: D.filialA, abas: ['DESCONTOS'] });
        t.confere('Item novo: botão não existe', !!n.abas[0].existe, false);
      },
    },
    {
      id: 'caso-02-modal-pre-seleciona-tabelas-do-item-e-busca-vigentes', titulo: 'Apresentar na modal as Tabelas de Preço vigentes, com as tabelas do item pré-selecionadas',
      origem: 'Caso de Teste 02', telas: ['Item'],
      esperado: 'Pré-selecionadas as tabelas vigentes que já têm o Item E (TP3, TP4, TP5, TP7 e TP8 + as do cenário); TP11 (parâmetro fora da vigência) não aparece; pela regra confirmada em 25/11 (só tabelas em que o item já está cadastrado), a busca NÃO oferece TP2 nem TP6 (o item não está nelas). O texto do Jira esperava TP2/TP6 na busca.',
      async executar(t) {
        await garantirItem(t, D.itemE, ['M10=6']); await garantirAusente(t, 2, D.itemE);
        const r = await modal(t, [{ ac: 'ler' }, { ac: 'buscar', texto: 'TP2' }, { ac: 'buscar', texto: 'TP6' }, { ac: 'buscar', texto: 'TP1' }, { ac: 'cancelar' }]);
        const [ler, b2, b6, b1] = r.retornos;
        const base = await padraoE(t);
        t.anotar('cenário: o Item E está também em tabelas fora do plano (70-72); esperado calculado do banco = ' + base);
        t.confere('tabelas pré-selecionadas (= tabelas vigentes com o Item E no banco; plano: TP3,TP4,TP5,TP7,TP8 + as de cenário)', siglas(ler.selecionadas), base, { continuar: true });
        t.confere('TP3, TP4, TP5, TP7 e TP8 estão pré-selecionadas', ['TP3', 'TP4', 'TP5', 'TP7', 'TP8'].every((x) => siglas(ler.selecionadas).split(',').includes(x)), true, { continuar: true });
        t.confere('TP11 não aparece nas opções nem selecionada', siglas([...(ler.opcoes || []), ...(ler.selecionadas || []), ...(b1.opcoes || [])]).includes('TP11'), false, { continuar: true });
        t.confere('busca TP2 não oferece a TP2 (item não está nela)', siglas(b2.opcoes).includes('TP2'), false, { continuar: true });
        t.confere('busca TP6 não oferece a TP6 (item não está nela)', siglas(b6.opcoes).includes('TP6'), false, { continuar: true });
        t.confere('busca não repete tabelas já selecionadas', siglas([...(b2.opcoes || []), ...(b6.opcoes || [])]).split(',').some((x) => base.split(',').includes(x)), false);
      },
    },
    {
      id: 'caso-03-adicionar-todos-e-selecao-individual', titulo: 'Marcar e desmarcar tabelas individualmente e pela opção Adicionar Todos',
      origem: 'Caso de Teste 03', telas: ['Item'],
      esperado: 'Após Adicionar Todos a seleção volta às tabelas do item (TP3, TP4, TP5, TP7 e TP8 + cenário), sem marcar tabela que não o tem; depois de desmarcar TP5 fica sem a TP5; a TP2 (sem o item) não é oferecida. O Jira esperava marcar a TP2.',
      async executar(t) {
        await garantirItem(t, D.itemE, ['M10=6']); await garantirAusente(t, 2, D.itemE);
        const r = await modal(t, [{ ac: 'ler' }, { ac: 'desmarcar', tabela: 'TP4' + D.sufixo }, { ac: 'adicionarTodos' }, { ac: 'desmarcar', tabela: 'TP5' + D.sufixo }, { ac: 'buscar', texto: 'TP2' }, { ac: 'cancelar' }]);
        const [ler, d4, todos, d5, s2] = r.retornos;
        const base = await padraoE(t);
        t.anotar('cenário: seleção padrão do Item E no banco = ' + base + ' (inclui tabelas 70-72 fora do plano)');
        t.confere('ao abrir', siglas(ler.selecionadas), base, { continuar: true });
        t.confere('após desmarcar TP4', siglas(d4.selecionadas), sem(base, 'TP4'), { continuar: true });
        t.confere('após Adicionar Todos volta à seleção padrão do item', siglas(todos.selecionadas), base, { continuar: true });
        t.confere('após desmarcar TP5 a seleção fica sem a TP5', siglas(d5.selecionadas), sem(base, 'TP5'), { continuar: true });
        t.confere('TP2 (item não está nela) não é oferecida na busca', siglas(s2.opcoes).includes('TP2'), false);
      },
    },
    {
      id: 'caso-04-modal-sem-tabelas-selecionadas-item-fora-de-tabelas', titulo: 'Apresentar a modal sem tabelas selecionadas quando o item não está em nenhuma Tabela de Preço',
      origem: 'Caso de Teste 04', telas: ['Item'],
      esperado: 'Item H (com regras, fora de todas as tabelas): pela regra confirmada em 25/11 o botão Replicar fica desabilitado (a modal não abre, logo não há tabela selecionada). O Jira esperava a modal aberta sem seleção.',
      async executar(t) {
        const n = +(await t.banco.valor('select count(*) from TABELA_PRECO_ITEM_FILIAL where ID_ITEM_FILIAL in (1125, 1126)'));
        t.confere('Item H não está em nenhuma tabela', n, 0, { continuar: true });
        const b = await t.passos.cadastros.item.lerBotaoReplicar({ id: D.itemH, filial: D.filialA, abas: ['DESCONTOS'] });
        t.confere('botão Replicar habilitado? (modal não abre, sem tabelas selecionadas)', b.abas[0].habilitado, false);
      },
    },
    {
      id: 'caso-25-nao-habilitar-botao-replicar-item-fora-de-tabelas', titulo: 'Não habilitar o botão replicar para tabela de preço',
      origem: 'Caso de Teste 25 (pedido da validação 25/11; regra da descrição: item fora de qualquer tabela → botão sem a opção de seleção)', telas: ['Item'],
      esperado: 'Item H (com regras, fora de todas as tabelas): o botão Replicar para Tabelas de Preço não fica habilitado e, se a modal abrir, não oferece seleção de tabelas (Adicionar Todos não marca nada).',
      async executar(t) {
        const n = +(await t.banco.valor('select count(*) from TABELA_PRECO_ITEM_FILIAL where ID_ITEM_FILIAL in (1125, 1126)'));
        t.confere('Item H não está em nenhuma tabela', n, 0, { continuar: true });
        const b = await t.passos.cadastros.item.lerBotaoReplicar({ id: D.itemH, filial: D.filialA, abas: ['DESCONTOS'] });
        t.confere('botão Replicar para Tabelas de Preço habilitado?', b.abas[0].habilitado, false, { continuar: true });
        let oferece;
        try {
          const r = await t.passos.cadastros.item.replicarDescontosParaTabelas({ id: D.itemH, filial: D.filialA, acoes: [{ ac: 'adicionarTodos' }, { ac: 'cancelar' }] });
          const marcadas = r.retornos[0].selecionadas || [];
          oferece = marcadas.length ? `a modal abre e Adicionar Todos marcou ${marcadas.length} tabelas` : 'sem seleção';
        } catch (e) { oferece = /desabilitado|n[ãa]o abriu/i.test(String(e.message)) ? 'sem seleção' : 'erro: ' + String(e.message).slice(0, 200); }
        t.confere('modal não oferece seleção de tabelas', oferece, 'sem seleção');
      },
    },
    {
      id: 'r02-replicar-com-alteracao-nao-salva-avisa-e-nao-abre-modal', titulo: 'Bloquear a replicação quando o desconto do item foi alterado e ainda não foi salvo',
      origem: 'Reprovação de 23/11 (Caso de Teste 06) + Plano de Testes caso 5', telas: ['Item', 'Tabela de Preço'],
      esperado: 'Com M10 alterado de 6% para 8% sem salvar: aviso "Salve o item antes de replicar." e a modal não abre. Depois de salvar, replicar para TP8 grava 8% (não 6%) e mostra só a mensagem de replicação, sem "Salvo com sucesso".',
      async executar(t) {
        await garantirItem(t, D.itemE, ['M10=6']); await garantirTab(t, 8, D.itemE, ['M10=6']);
        // 1) alteração pendente: o passo avisa pela mensagem de erro quando o modal não abre (diálogos e avisos vêm no texto)
        let msg = '';
        try {
          await t.passos.cadastros.item.replicarDescontosParaTabelas({ id: D.itemE, filial: D.filialA, regrasNaoSalvas: [{ tipo: 'MULTIPLOS', multiplo: 20, percentual: 3 }], acoes: [{ ac: 'ler' }, { ac: 'cancelar' }] });
          msg = 'MODAL ABRIU (sem aviso)';
        } catch (e) { msg = String(e.message || e); }
        t.anotar('retorno ao clicar com alteração pendente: ' + msg.slice(0, 400));
        t.confere('aviso "Salve o item antes de replicar." apareceu', /salve o item antes de replicar/i.test(msg), true, { continuar: true });
        t.confere('a modal não abriu', /o modal n[ãa]o abriu/i.test(msg), true, { continuar: true });
        t.confere('nada foi salvo no item nem na TP8 pela tentativa', `${chave(await regrasItem(t, D.itemE))} / ${chave(await regrasTab(t, 8, D.itemE))}`, 'M10=6 / M10=6', { continuar: true });
        // 2) item salvo com 8%, replica para a TP8
        await t.passos.cadastros.item.definirDescontos({ id: D.itemE, filial: D.filialA, regras: paraPasso(['M10=8']), replicar: false });
        const r = await modal(t, [...so(8), { ac: 'confirmar' }]);
        const c = r.retornos[r.retornos.length - 1];
        t.anotar('mensagens do Confirmar: ' + saidaConfirmar(c).slice(0, 500));
        t.confere('TP8 recebeu 8% (e não 6%)', chave(await regrasTab(t, 8, D.itemE)), 'M10=8', { continuar: true });
        t.confere('mensagem de replicação apareceu', /replica/i.test(saidaConfirmar(c) + texto(c.toastsDepois)), true, { continuar: true });
        t.confere('sem "Salvo com sucesso" na replicação', /salvo com sucesso/i.test(saidaConfirmar(c) + texto(c.toastsDepois)), false);
      },
    },
    {
      id: 'caso-05-confirmar-sem-tabela-selecionada-nao-replica', titulo: 'Não executar a replicação ao confirmar sem nenhuma tabela selecionada',
      origem: 'Caso de Teste 05', telas: ['Item', 'Tabela de Preço'],
      esperado: 'Modal fecha sem erro; TP3 continua com 1 a 10 com 5% e 11 a 20 com 8% para o Item E.',
      async executar(t) {
        await garantirItem(t, D.itemE, ['M10=6']); await garantirTab(t, 3, D.itemE, ['Q1-10=5', 'Q11-20=8']);
        const r = await modal(t, [{ ac: 'desmarcarTodas' }, { ac: 'confirmar' }]);
        const c = r.retornos[1];
        t.confere('modal fechou', c.modalFechou, true, { continuar: true });
        t.confere('sem mensagem de erro', /erro|n[ãa]o foi poss/i.test(texto(c.toasts) + texto(c.dialogos)), false, { continuar: true });
        t.confere('TP3 do Item E no banco', chave(await regrasTab(t, 3, D.itemE)), chave(['Q1-10=5', 'Q11-20=8']));
      },
    },
    {
      id: 'caso-08-bloqueia-tabela-com-mesmo-parametro-de-preco', titulo: 'Bloquear a replicação para tabela que divide o parâmetro de venda com outra tabela que já possui o item',
      origem: 'Caso de Teste 08', telas: ['Item', 'Tabela de Preço'],
      esperado: 'Pela regra de 25/11 a TP6 (parâmetro igual ao da TP7, onde o Item E está) não é oferecida na modal, pois o item não está nela; Item E não entra na TP6; TP7 continua com o item sem regras. O aviso de parâmetro duplicado deixa de ser alcançável pela replicação (ponto para a PO).',
      async executar(t) {
        await garantirItem(t, D.itemE, ['M10=6']); await garantirTab(t, 7, D.itemE, []);
        const r = await modal(t, [{ ac: 'desmarcarTodas' }, { ac: 'buscar', texto: 'TP6' }, { ac: 'confirmar' }]);
        const c = r.retornos[r.retornos.length - 1];
        t.confere('TP6 não é oferecida na busca', siglas(r.retornos[1].opcoes).includes('TP6'), false, { continuar: true });
        t.confere('sem a mensagem "Salvo com sucesso" no confirmar (R03)', /salvo com sucesso/i.test(saidaConfirmar(c) + texto(c.toastsDepois)), false, { continuar: true });
        t.confere('Item E não está na TP6', await itemNaTabela(t, 6, D.itemE), 0, { continuar: true });
        t.confere('TP7 mantém o Item E sem regras', `${await itemNaTabela(t, 7, D.itemE)} / ${chave(await regrasTab(t, 7, D.itemE))}`, '1 / (sem regras)');
      },
    },
    {
      id: 'caso-22-bloqueio-de-uma-tabela-nao-grava-nenhuma', titulo: 'Não gravar nenhuma tabela quando uma das tabelas selecionadas for bloqueada na validação',
      origem: 'Caso de Teste 22 (risco)', telas: ['Item', 'Tabela de Preço'],
      esperado: 'Pela regra de 25/11 TP2 e TP6 (sem o item) não são oferecidas; Item E não entra na TP2 nem na TP6. O cenário de bloqueio parcial deixa de ser alcançável pela replicação (ponto para a PO).',
      async executar(t) {
        await garantirItem(t, D.itemE, ['M10=6']); await garantirTab(t, 7, D.itemE, []); await garantirAusente(t, 2, D.itemE);
        const r = await modal(t, [{ ac: 'desmarcarTodas' }, { ac: 'buscar', texto: 'TP2' }, { ac: 'buscar', texto: 'TP6' }, { ac: 'confirmar' }]);
        t.confere('TP2 e TP6 não são oferecidas na busca', siglas([...(r.retornos[1].opcoes || []), ...(r.retornos[2].opcoes || [])]).split(',').some((x) => ['TP2', 'TP6'].includes(x)), false, { continuar: true });
        t.confere('Item E não entrou na TP2', await itemNaTabela(t, 2, D.itemE), 0, { continuar: true });
        t.confere('Item E não entrou na TP6', await itemNaTabela(t, 6, D.itemE), 0);
      },
    },
    {
      id: 'caso-07-inclui-item-em-tabela-que-ainda-nao-o-possui', titulo: 'Incluir o item na Tabela de Preço selecionada que ainda não o possui',
      origem: 'Caso de Teste 07', telas: ['Item', 'Tabela de Preço'],
      esperado: 'Pela regra do caso 26 (o item não deve ser incluído em tabela de preço pela replicação): Item E NÃO passa a existir na TP2. O texto original do Jira (caso 07) esperava a inclusão com preço R$ 10,00 e múltiplos de 10 com 6%; os dois se contradizem.',
      async executar(t) {
        await garantirItem(t, D.itemE, ['M10=6']); await garantirAusente(t, 2, D.itemE);
        const r = await modal(t, [{ ac: 'desmarcarTodas' }, { ac: 'buscar', texto: 'TP2' }, { ac: 'confirmar' }]);
        const c = r.retornos[r.retornos.length - 1];
        t.confere('TP2 não é oferecida na busca', siglas(r.retornos[1].opcoes).includes('TP2'), false, { continuar: true });
        t.anotar('mensagens do Confirmar: ' + saidaConfirmar(c).slice(0, 300));
        t.confere('Item E na TP2 (0 = não incluído, regra do caso 26; o Jira original esperava 1)', await itemNaTabela(t, 2, D.itemE), 0);
      },
    },
    {
      id: 'caso-26-nao-replicar-o-item-na-tabela-de-preco', titulo: 'Não replicar o item na tabela de preço',
      origem: 'Caso de Teste 26 (pedido da validação 25/11)', telas: ['Item', 'Tabela de Preço'],
      esperado: 'O item não deve ser replicado de forma alguma em uma tabela de preço ao usar o botão Replicar para Tabelas de Preço: com TP2 (sem o Item E) e TP3 (com o item) selecionadas, o Item E não entra na TP2; a TP3 recebe a regra de múltiplos de 10 com 6%.',
      async executar(t) {
        await garantirItem(t, D.itemE, ['M10=6']); await garantirTab(t, 3, D.itemE, ['Q1-10=5', 'Q11-20=8']); await garantirAusente(t, 2, D.itemE);
        const r = await modal(t, [{ ac: 'desmarcarTodas' }, { ac: 'buscar', texto: 'TP2' }, { ac: 'selecionar', tabela: 'TP3' + D.sufixo }, { ac: 'confirmar' }]);
        const c = r.retornos[r.retornos.length - 1];
        t.confere('TP2 (sem o item) não é oferecida na busca', siglas(r.retornos[1].opcoes).includes('TP2'), false, { continuar: true });
        t.anotar('mensagens do Confirmar: ' + saidaConfirmar(c).slice(0, 300));
        t.confere('Item E não foi incluído na TP2 (0 = não incluído)', await itemNaTabela(t, 2, D.itemE), 0, { continuar: true });
        t.confere('TP3 (que já tinha o item) recebeu a regra do item', chave(await regrasTab(t, 3, D.itemE)), 'M10=6');
      },
    },
    {
      id: 'caso-06-replicacao-so-apos-salvar-o-item', titulo: 'Executar a replicação somente após a conclusão do salvamento do cadastro do item',
      origem: 'Caso de Teste 06', telas: ['Item', 'Tabela de Preço'],
      esperado: 'Item E salvo com múltiplos de 10 com 8% e TP8 com 8% (não 6%).',
      async executar(t) {
        await garantirItem(t, D.itemE, ['M10=6']); await garantirTab(t, 8, D.itemE, ['M10=6']);
        await t.passos.cadastros.item.definirDescontos({ id: D.itemE, filial: D.filialA, regras: paraPasso(['M10=8']), replicar: false });
        t.anotar('o percentual 6%→8% foi salvo pelo passo antes de abrir a modal; o Confirmar também salva o item (ver caso 5/7)');
        await modal(t, [...so(8), { ac: 'confirmar' }]);
        t.confere('Item E no banco', chave(await regrasItem(t, D.itemE)), 'M10=8', { continuar: true });
        t.confere('TP8 no banco', chave(await regrasTab(t, 8, D.itemE)), 'M10=8');
      },
    },
    {
      id: 'caso-09-substitui-faixas-sobrepostas', titulo: 'Substituir na Tabela de Preço as faixas de quantidade sobrepostas à faixa replicada do item',
      origem: 'Caso de Teste 09', telas: ['Item', 'Tabela de Preço'],
      esperado: 'TP3 fica somente com a faixa 8 a 15 com 10%.',
      async executar(t) {
        await garantirTab(t, 3, D.itemE, ['Q1-10=5', 'Q11-20=8']); await garantirItem(t, D.itemE, ['Q8-15=10']);
        await modal(t, [...so(3), { ac: 'confirmar' }]);
        t.confere('TP3 no banco', chave(await regrasTab(t, 3, D.itemE)), 'Q8-15=10');
      },
    },
    {
      id: 'caso-10-mantem-faixas-sem-sobreposicao', titulo: 'Incluir a faixa de quantidade replicada mantendo as faixas existentes sem sobreposição',
      origem: 'Caso de Teste 10', telas: ['Item', 'Tabela de Preço'],
      esperado: 'TP3 com 1 a 10 com 5%, 11 a 20 com 8% e 21 a 30 com 6%.',
      async executar(t) {
        await garantirTab(t, 3, D.itemE, ['Q1-10=5', 'Q11-20=8']); await garantirItem(t, D.itemE, ['Q21-30=6']);
        await modal(t, [...so(3), { ac: 'confirmar' }]);
        t.confere('TP3 no banco', chave(await regrasTab(t, 3, D.itemE)), chave(['Q1-10=5', 'Q11-20=8', 'Q21-30=6']));
      },
    },
    {
      id: 'caso-11-substitui-multiplo-coincidente', titulo: 'Substituir na Tabela de Preço a regra de múltiplo coincidente com a regra replicada',
      origem: 'Caso de Teste 11', telas: ['Item', 'Tabela de Preço'],
      esperado: 'TP4: múltiplo de 10 com 2% vira 6% e o múltiplo de 7 com 4% permanece.',
      async executar(t) {
        await garantirTab(t, 4, D.itemE, ['M10=2', 'M7=4']); await garantirItem(t, D.itemE, ['M10=6']);
        await modal(t, [...so(4), { ac: 'confirmar' }]);
        t.confere('TP4 no banco', chave(await regrasTab(t, 4, D.itemE)), chave(['M10=6', 'M7=4']));
      },
    },
    {
      id: 'caso-12-inclui-multiplo-nao-coincidente', titulo: 'Incluir a regra de múltiplo não coincidente mantendo as regras existentes',
      origem: 'Caso de Teste 12', telas: ['Item', 'Tabela de Preço'],
      esperado: 'TP4 com múltiplos de 10 com 2%, de 7 com 4% e de 20 com 10%.',
      async executar(t) {
        await garantirTab(t, 4, D.itemE, ['M10=2', 'M7=4']); await garantirItem(t, D.itemE, ['M20=10']);
        await modal(t, [...so(4), { ac: 'confirmar' }]);
        t.confere('TP4 no banco', chave(await regrasTab(t, 4, D.itemE)), chave(['M10=2', 'M7=4', 'M20=10']));
      },
    },
    {
      id: 'caso-13-remove-regras-de-tipo-diferente', titulo: 'Remover da Tabela de Preço as regras do tipo diferente do tipo replicado',
      origem: 'Caso de Teste 13', telas: ['Item', 'Tabela de Preço'],
      esperado: 'TP5: a faixa 1 a 50 com 3% sai e fica somente múltiplos de 10 com 6%.',
      async executar(t) {
        await garantirTab(t, 5, D.itemE, ['Q1-50=3']); await garantirItem(t, D.itemE, ['M10=6']);
        await modal(t, [...so(5), { ac: 'confirmar' }]);
        t.confere('TP5 no banco', chave(await regrasTab(t, 5, D.itemE)), 'M10=6');
      },
    },
    {
      id: 'caso-14-remove-regra-excluida-do-item', titulo: 'Remover da Tabela de Preço a regra que foi excluída do cadastro do item',
      origem: 'Caso de Teste 14', telas: ['Item', 'Tabela de Preço'],
      esperado: 'TP8 fica somente com a faixa 100 a 200 com 1%.',
      async executar(t) {
        await garantirTab(t, 8, D.itemE, ['M10=6']); await garantirItem(t, D.itemE, ['M10=6']);
        await garantirItem(t, D.itemE, ['Q100-200=1']);
        await modal(t, [...so(8), { ac: 'confirmar' }]);
        t.confere('TP8 no banco', chave(await regrasTab(t, 8, D.itemE)), 'Q100-200=1');
      },
    },
    {
      id: 'caso-15-tabelas-nao-selecionadas-ficam-inalteradas', titulo: 'Manter inalteradas as Tabelas de Preço não selecionadas na modal',
      origem: 'Caso de Teste 15', telas: ['Item', 'Tabela de Preço'],
      esperado: 'TP7 recebe múltiplos de 10 com 6%; TP4 continua com 10 com 2% e 7 com 4%; TP5 com 1 a 50 com 3%.',
      async executar(t) {
        await garantirItem(t, D.itemE, ['M10=6']); await garantirTab(t, 7, D.itemE, []);
        await garantirTab(t, 4, D.itemE, ['M10=2', 'M7=4']); await garantirTab(t, 5, D.itemE, ['Q1-50=3']);
        await modal(t, [...so(7), { ac: 'confirmar' }]);
        t.confere('TP7 no banco', chave(await regrasTab(t, 7, D.itemE)), 'M10=6', { continuar: true });
        t.confere('TP4 no banco', chave(await regrasTab(t, 4, D.itemE)), chave(['M10=2', 'M7=4']), { continuar: true });
        t.confere('TP5 no banco', chave(await regrasTab(t, 5, D.itemE)), 'Q1-50=3');
      },
    },
    {
      id: 'caso-16-item-sem-compartilhamento-salva-sem-dialogo', titulo: 'Salvar o item sem compartilhamento entre filiais sem apresentar o diálogo de replicação',
      origem: 'Caso de Teste 16', telas: ['Item'],
      esperado: 'Item E salvo com 8% sem o diálogo "Replicar alterações" e sem modal de filiais; na filial B nada muda.',
      async executar(t) {
        await garantirItem(t, D.itemE, ['M10=6']);
        const r = await t.passos.cadastros.item.definirDescontos({ id: D.itemE, filial: D.filialA, regras: paraPasso(['M10=8']), replicar: false });
        t.confere('diálogo Replicar alterações não apareceu', !!r.replicarDialogo, false, { continuar: true });
        t.confere('percentual gravado na filial logada', chave(await regrasItem(t, D.itemE)), 'M10=8', { continuar: true });
        t.confere('filial B do Item E sem regras', chave(await regrasItem(t, D.itemEfB)), '(sem regras)');
      },
    },
    {
      id: 'caso-23-excluir-todas-regras-do-item-mantem-tabelas', titulo: 'Manter as regras das Tabelas de Preço quando todas as regras do item são excluídas',
      origem: 'Caso de Teste 23 (risco)', telas: ['Item', 'Tabela de Preço'],
      esperado: 'Botão Replicar para Tabelas de Preço desabilitado e TP8 permanece com múltiplos de 10 com 6%.',
      async executar(t) {
        await garantirItem(t, D.itemE, ['M10=6']); await garantirTab(t, 8, D.itemE, ['M10=6']);
        await t.passos.cadastros.item.definirDescontos({ id: D.itemE, filial: D.filialA, regras: [], replicar: false });
        const b = await t.passos.cadastros.item.lerBotaoReplicar({ id: D.itemE, filial: D.filialA, abas: ['DESCONTOS'] });
        t.confere('botão existe e fica desabilitado', `${b.abas[0].existe}/${b.abas[0].habilitado}`, 'true/false', { continuar: true });
        t.confere('TP8 no banco', chave(await regrasTab(t, 8, D.itemE)), 'M10=6');
      },
    },
    {
      id: 'caso-17-nao-replicar-mantem-so-na-filial-atual', titulo: 'Manter a alteração dos descontos somente na filial atual ao recusar a replicação',
      origem: 'Caso de Teste 17', telas: ['Item'],
      esperado: 'Diálogo "Replicar alterações" lista Descontos; ao Não replicar, Item F na filial A fica com 1 a 5 com 3% e na filial B sem regras.',
      async executar(t) {
        await garantirItem(t, D.itemF, [], D.filialA); await garantirItem(t, D.itemFfB, [], D.filialB);
        const r = await t.passos.cadastros.item.definirDescontos({ id: D.itemF, filial: D.filialA, regras: paraPasso(['Q1-5=3']), replicar: false });
        t.confere('diálogo lista Descontos', /Descontos/i.test(texto(r.replicarDialogo)), true, { continuar: true });
        t.confere('Item F filial A', chave(await regrasItem(t, D.itemF)), 'Q1-5=3', { continuar: true });
        t.confere('Item F filial B', chave(await regrasItem(t, D.itemFfB)), '(sem regras)');
      },
    },
    {
      id: 'caso-18-replica-filial-b-e-aplica-na-tabela-compartilhada', titulo: 'Replicar os descontos para a filial compartilhada aplicando as regras nas Tabelas de Preço compartilhadas',
      origem: 'Caso de Teste 18', telas: ['Item', 'Tabela de Preço'],
      esperado: 'Item F na B com 1 a 5 com 3%; TP9 da B com 1 a 5 com 3% e 50 a 60 com 9%; A sem alteração na TP9.',
      async executar(t) {
        await garantirItem(t, D.itemF, [], D.filialA); await garantirItem(t, D.itemFfB, [], D.filialB);
        await garantirTab(t, 9, D.itemFfB, ['Q50-60=9'], D.filialB); await garantirTab(t, 9, D.itemF, []);
        const r = await t.passos.cadastros.item.definirDescontos({ id: D.itemF, filial: D.filialA, regras: paraPasso(['Q1-5=3']), replicar: true });
        t.confere('diálogo de replicação apareceu', !!r.replicarDialogo, true, { continuar: true });
        t.confere('Item F filial B', chave(await regrasItem(t, D.itemFfB)), 'Q1-5=3', { continuar: true });
        t.confere('TP9 filial B', chave(await regrasTab(t, 9, D.itemFfB)), chave(['Q1-5=3', 'Q50-60=9']), { continuar: true });
        // reprovação de 23/11: ao abrir a TP9 pela tela na filial B o item não aparecia
        const tb = await t.passos.precificacao.tabelaPreco.lerItensDaTabela({ id: D.tabela[9], filial: D.filialB });
        t.confere('R04 (reprovação): TP9 aberta na filial B mostra o Item F na grade', JSON.stringify(tb.grid || []).includes('ITEM F'), true, { continuar: true });
        // a leitura deixa a tela da tabela aberta na filial B (botão da filial fica coberto pelo menu): sai da tela antes do próximo caso
        await t.p.goto(new URL(t.p.url()).origin + '/fiscal/item'); await t.tela.pronto(t.p, 1500);
        t.confere('TP9 filial A sem alteração', chave(await regrasTab(t, 9, D.itemF)), '(sem regras)');
      },
    },
    {
      id: 'caso-19-substitui-regra-conflitante-da-tabela-compartilhada', titulo: 'Substituir a regra conflitante da Tabela de Preço compartilhada na replicação entre filiais',
      origem: 'Caso de Teste 19', telas: ['Item', 'Tabela de Preço'],
      esperado: 'TP9 da filial B fica somente com 1 a 5 com 3% (a 1 a 10 com 4% sai).',
      async executar(t) {
        await garantirItem(t, D.itemF, [], D.filialA); await garantirItem(t, D.itemFfB, [], D.filialB);
        await garantirTab(t, 9, D.itemFfB, ['Q1-10=4'], D.filialB);
        await t.passos.cadastros.item.definirDescontos({ id: D.itemF, filial: D.filialA, regras: paraPasso(['Q1-5=3']), replicar: true });
        t.confere('TP9 filial B', chave(await regrasTab(t, 9, D.itemFfB)), 'Q1-5=3');
      },
    },
    {
      id: 'caso-20-nao-inclui-item-na-filial-destino-em-tabela-so-da-origem', titulo: 'Não incluir o item na filial de destino em Tabela de Preço que só o possui na filial de origem',
      origem: 'Caso de Teste 20', telas: ['Item', 'Tabela de Preço'],
      esperado: 'Item F não aparece na TP10 da filial B; na filial A permanece como estava.',
      async executar(t) {
        await garantirItem(t, D.itemF, [], D.filialA); await garantirItem(t, D.itemFfB, [], D.filialB);
        const antes = chave(await regrasTab(t, 10, D.itemF));
        await t.passos.cadastros.item.definirDescontos({ id: D.itemF, filial: D.filialA, regras: paraPasso(['Q1-5=3']), replicar: true });
        t.confere('Item F não está na TP10 da filial B', await itemNaTabela(t, 10, D.itemFfB), 0, { continuar: true });
        t.confere('TP10 da filial A como antes', `${await itemNaTabela(t, 10, D.itemF)} / ${chave(await regrasTab(t, 10, D.itemF))}`, `1 / ${antes}`);
      },
    },
    {
      id: 'caso-24-remove-na-filial-destino-regras-que-nao-existem-na-origem', titulo: 'Remover na filial de destino as regras de desconto que não existem na filial de origem',
      origem: 'Caso de Teste 24 (risco)', telas: ['Item', 'Tabela de Preço'],
      esperado: 'Item F na filial B fica somente com 1 a 5 com 3%; a faixa 70 a 80 com 2% sai da TP9 da B.',
      async executar(t) {
        await garantirItem(t, D.itemF, [], D.filialA);
        await garantirItem(t, D.itemFfB, ['Q70-80=2'], D.filialB); await garantirTab(t, 9, D.itemFfB, ['Q70-80=2'], D.filialB);
        await t.passos.cadastros.item.definirDescontos({ id: D.itemF, filial: D.filialA, regras: paraPasso(['Q1-5=3']), replicar: true });
        t.confere('Item F filial B', chave(await regrasItem(t, D.itemFfB)), 'Q1-5=3', { continuar: true });
        t.confere('TP9 filial B sem a faixa 70 a 80', (await regrasTab(t, 9, D.itemFfB)).includes('Q70-80=2'), false);
      },
    },
    {
      id: 'caso-21-pedido-de-venda-usa-desconto-replicado', titulo: 'Aplicar no Pedido de Venda o desconto por quantidade replicado',
      origem: 'Caso de Teste 21', telas: ['Pedido Venda'],
      esperado: 'Filial B, sem parâmetro: qtd 5 → 3%, Desc. Quant. R$ 1,50, total R$ 48,50; qtd 2 → sem desconto e sem aviso de conflito.',
      async executar(t) {
        t.confere('pré-condição: faixa 1 a 5 com 3% replicada no Item F da filial B', chave(await regrasItem(t, D.itemFfB)), 'Q1-5=3', { continuar: true });
        const r = await t.passos.vendas.pedidoVenda.adicionarItemELerDesconto({ item: 'ITEM F' + D.sufixo, quantidades: [5, 2], casas: 3, filial: D.filialB, voltarFilial: D.filialA, equipamento: 'TRATORIZADO', receituario: { busca: 'BULLDOCK', contem: 'AMENDOIM' } });
        t.anotar('leituras: ' + JSON.stringify(r.leituras).slice(0, 1500));
        const l5 = JSON.stringify(r.leituras[0]), l2 = JSON.stringify(r.leituras[1]);
        t.confere('qtd 5: Desc. Quant. R$ 1,50', /1,50/.test(l5), true, { continuar: true });
        t.confere('qtd 5: total do item R$ 48,50', /48,50/.test(l5), true, { continuar: true });
        t.confere('qtd 2: sem desconto de quantidade', /Desc\. Quant/i.test(l2) && !/temDescQuant":false/.test(l2), false, { continuar: true });
        t.confere('sem aviso de conflito', /conflit/i.test(l5 + l2), false);
      },
    },
    {
      id: 'caso-27-replicar-descontos-pela-tabela-de-preco', titulo: 'Replicar descontos por meio da tabela de preço',
      origem: 'Caso de Teste 27 (título no Jira; descrição da validação: ao adicionar descontos direto na tabela de preço, salvar e replicar para outras filiais, os descontos não são replicados)', telas: ['Tabela de Preço'],
      esperado: 'Na TP9 (compartilhada), filial A: incluir a faixa 1 a 5 com 3% no Item F direto na tabela, salvar e replicar para a filial B. A linha do Item F na TP9 da filial B passa a ter a faixa 1 a 5 com 3%; a linha da filial A fica com a faixa; o cadastro do item (ITEM_FILIAL_DESCONTO) não muda.',
      async executar(t) {
        await garantirTab(t, 9, D.itemFfB, [], D.filialB); await garantirTab(t, 9, D.itemF, [], D.filialA);
        const itemA = chave(await regrasItem(t, D.itemF)), itemB = chave(await regrasItem(t, D.itemFfB));
        const r = await t.passos.precificacao.tabelaPreco.definirDescontosDoItemNaTabela({ id: D.tabela[9], idItemFilial: D.itemF, filial: D.filialA, regras: paraPasso(['Q1-5=3']), replicarFiliais: true });
        t.anotar('diálogo/toasts: ' + JSON.stringify({ d: r.replicarDialogo, t: r.toasts }).slice(0, 600));
        t.confere('diálogo "Replicar alterações" apareceu ao salvar a tabela', !!r.replicarDialogo, true, { continuar: true });
        t.confere('TP9 filial A (Item F)', chave(await regrasTab(t, 9, D.itemF)), 'Q1-5=3', { continuar: true });
        // a replicação da tabela é assíncrona ("em segundo plano"): lê o banco até 60 s e anota quanto levou
        const ini = Date.now(); let b = chave(await regrasTab(t, 9, D.itemFfB));
        while (b !== 'Q1-5=3' && Date.now() - ini < 60000) { await new Promise((ok) => setTimeout(ok, 3000)); b = chave(await regrasTab(t, 9, D.itemFfB)); }
        t.anotar(`TP9 filial B: ${b} após ${Math.round((Date.now() - ini) / 1000)} s de espera pelo banco; requisições: ${JSON.stringify(r.requisicoes || []).slice(0, 700)}`);
        t.confere('TP9 filial B (Item F) recebeu o desconto replicado', b, 'Q1-5=3', { continuar: true });
        t.confere('cadastro do Item F na filial A não mudou', chave(await regrasItem(t, D.itemF)), itemA, { continuar: true });
        t.confere('cadastro do Item F na filial B não mudou', chave(await regrasItem(t, D.itemFfB)), itemB);
      },
    },
  ],
};
