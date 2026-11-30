// NMTZ-9487 — Nota fiscal: campos "Pesquisa Receituário Padrão" e "Equipamento de Aplicação" do item só para defensivo que emite
// receituário (ITEM.ID_REAG_AGROTOXICO → VIASOFT.REAG_AGROTOXICO.EMITE_RECEITUARIO = 1).
// node <skill>/motor/executar.js suite.js --listar | --casos CT01 | (tudo)
//
// Cenário: nota de venda vinda de pedido (filial 1 = PR) para pessoa em RS. A linha do CFOP 6102 da tributação ICMS 490 só vale
// PR → RS; sem ela a tributação cai na linha seguinte (5102, PR → RS) e a Sefaz rejeita ("CFOP de operacao interna e idDest
// difere de 1"). A nota rejeitada continua editável — é nela que os campos do item são lidos.
// A linha 6102 é "desligada" pela tela com Data final = ontem (o backend ignora detalhe com DATA_FIM < data do documento) e
// religada limpando a Data final (mesmo ID_TRIBUTACAO_DETALHE). Backup completo da linha: ../backup-trib-490-6102.json.
// ORDEM DOS CASOS: desligar 6102 → nota rejeitada → leituras dos campos → religar 6102 → A01 (retransmitir) → CT05 (nota nova).

const D = {
  filial: 1,
  trib: { id: 490, ordem: 1, cfop: '6102', idDetalhe: 15932 },
  pessoa: { id: 192, nome: 'EMPRESA DE RS', complemento: 195, uf: 'RS' },
  natureza: 'PEDIDO DE VENDA - A PRAZO', forma: 'DINHEIRO', vendedor: 'DANIELA DA SILVA',
  casas: 3,
  // defensivo que NÃO emite receituário (EMITE_RECEITUARIO = 0), sem lote
  naoEmite: { id: 430, itemFilial: 857, reag: 2219, nome: 'ASDEFENSIVO 6 123', qtd: 1 },
  // defensivo que EMITE (EMITE_RECEITUARIO = 1), lote GERAL, múltiplo de 5; receituário padrão 46 ACROBAT MZ / BATATA
  emite: { id: 523, itemFilial: 1083, reag: 2002, nome: 'SIAGRO', qtd: 5, receituario: { busca: 'ACROBAT', contem: 'BATATA' }, equipamento: 'TRATORIZADO' },
  // nota manual (sem pedido) para a tela simplificada: natureza da nota e pessoa
  notaManual: { natureza: 'VENDA DE MERCADORIAS - A PRAZO', pessoa: 'EMPRESA DE RS' },
  campos: ['Pesquisa Receituário Padrão', 'Equipamento de Aplicação', 'Defensivo', 'Cultura', 'Diagnóstico'],
};

const sqlLinha6102 = `select d.ID_TRIBUTACAO_DETALHE, d.ORDEM, d.DATA_INICIO, d.DATA_FIM, o.OPERACAO_FISCAL CFOP
  from TRIBUTACAO_DETALHE d join TRIBUTACAO_DETALHE_ICMS i on i.ID_TRIBUTACAO_DETALHE = d.ID_TRIBUTACAO_DETALHE
  join OPERACAO_FISCAL o on o.ID_OPERACAO_FISCAL = i.ID_OPERACAO_FISCAL where d.ID_TRIBUTACAO = ? and o.OPERACAO_FISCAL = ?`;
const sqlRec = `select r.ID_REAG_RECEITUARIO_AGRONOMICO, r.NUMERO_RECEITUARIO, d.ID_REAG_AGROTOXICO, d.ID_REAG_RECEITUARIO_PADRAO, d.QUANTIDADE_AGROTOXICO
  from REAG_RECEITUARIO_AGRONOMICO r left join REAG_RECEITUARIO_AGRONOMICO_DETALHE d on d.ID_REAG_RECEITUARIO_AGRONOMICO = r.ID_REAG_RECEITUARIO_AGRONOMICO
  where r.ID_NOTA_FISCAL = ? order by 1`;
const sqlItensNota = `select i.ID_NOTA_FISCAL_ITEM, i.ID_ITEM_FILIAL, i.ID_PEDIDO_ITEM, o.OPERACAO_FISCAL CFOP from NOTA_FISCAL_ITEM i
  left join OPERACAO_FISCAL o on o.ID_OPERACAO_FISCAL = i.ID_OPERACAO_FISCAL where i.ID_NOTA_FISCAL = ? order by i.ID_NOTA_FISCAL_ITEM`;
const isoOntem = () => { const d = new Date(Date.now() - 86400000); return d.toISOString().slice(0, 10); };

// pedido (filial logada) com os dois defensivos → acerto Dinheiro → Concluir → ordem de entrega com lote → { pedido }
async function pedidoComDoisItens(t) {
  const pv = t.passos.vendas.pedidoVenda;
  const { pedido } = await pv.criar({ natureza: D.natureza, cliente: D.pessoa.nome, vendedor: D.vendedor, forma: D.forma,
    itens: [{ item: D.naoEmite.nome, qtd: D.naoEmite.qtd, casas: D.casas }], concluir: false });
  await pv.adicionar({ pedido, item: D.emite.nome, qtd: D.emite.qtd, casas: D.casas, receituario: D.emite.receituario, equipamento: D.emite.equipamento });
  await t.tela.botao(t.p, 'Carrinho', { noDialogo: false });
  await pv.acertoCarrinho({ pedido, forma: 'dinheiro' });
  const toasts = await pv.concluir({});
  t.anotar(`pedido ${pedido}: ${toasts.join(' | ')}`);
  await t.confereBanco('pedido aprovado', 'select STATUS_PEDIDO, ID_PESSOA_COMPLEMENTO from PEDIDO where ID_PEDIDO = ?', [pedido], { STATUS_PEDIDO: 'APROVADO', ID_PESSOA_COMPLEMENTO: D.pessoa.complemento });
  const itens = await t.banco.consultar('select ID_ITEM_FILIAL from PEDIDO_ITEM where ID_PEDIDO = ? order by ID_ITEM_FILIAL', [pedido]);
  t.confere('itens do pedido (ITEM_FILIAL)', itens.map((x) => x.ID_ITEM_FILIAL).join(','), [D.naoEmite.itemFilial, D.emite.itemFilial].sort((a, b) => a - b).join(','));
  const recPed = await t.banco.consultar(`select pi.ID_ITEM_FILIAL, r.ID_REAG_RECEITUARIO_PADRAO from PEDIDO_ITEM pi join PEDIDO_ITEM_RECEITUARIO r on r.ID_PEDIDO_ITEM = pi.ID_PEDIDO_ITEM where pi.ID_PEDIDO = ?`, [pedido]);
  t.anotar('receituário no pedido: ' + JSON.stringify(recPed));
  const ordem = await pv.ordemComLotes({ pedido, linhas: [{ item: D.emite.nome, qtd: D.emite.qtd }, { item: D.naoEmite.nome, qtd: D.naoEmite.qtd }] });
  t.anotar('ordem de entrega: ' + JSON.stringify(ordem));
  return { pedido };
}

// lê o bloco do defensivo e registra as conferências comuns. esperado: { [campo]: { visivel?, asterisco?, habilitado? } }
const resumoCampos = (r) => Object.entries(r.campos).map(([k, v]) => `${k}: ${v.visivel ? 'visível' : 'oculto'}${v.asterisco ? ' *' : ''}${v.visivel ? (v.habilitado ? ' habilitado' : ' desabilitado') : ''}${v.input && v.input.valor ? ' = ' + v.input.valor : ''}`).join(' | ');
async function conferirCampos(t, args, esperado) {
  const r = await t.passos.fiscal.notaFiscal.camposDefensivo(args);
  if (!r.aberta) {
    // a tela simplificada não abriu (Adicionar desabilitado): registra o motivo e, para não perder a leitura, lê numa nota manual nova
    t.anotar(`${args.tela} / ${args.item} na nota ${args.nota}: ${r.motivo}; NF-e ${JSON.stringify(r.nfe)}; NOTA_FISCAL_REFERENCIA ${JSON.stringify(r.referencias)}`);
    t.confere(`${args.tela} · tela simplificada abre para o item da nota ${args.nota} (vindo de pedido)`, r.aberta, true, { continuar: true });
    const m = await t.passos.fiscal.notaFiscal.camposDefensivo({ tela: 'simplificada', item: args.item, nova: D.notaManual });
    t.anotar(`(só leitura, sem conferência) simplificada numa nota MANUAL nova / ${args.item} (campo Item: "${m.item}"): ${resumoCampos(m)}${m.errosApi.length ? ' · erros API: ' + m.errosApi.join(' || ') : ''}`);
    return r;
  }
  const resumo = Object.entries(r.campos).map(([k, v]) => `${k}: ${v.visivel ? 'visível' : 'oculto'}${v.asterisco ? ' *' : ''}${v.visivel ? (v.habilitado ? ' habilitado' : ' desabilitado') : ''}${v.input && v.input.valor ? ' = ' + v.input.valor : ''}`).join(' | ');
  t.anotar(`${args.tela} / ${args.item} (campo Item na tela: "${r.item}"): ${resumo}`);
  t.confere(`${args.tela} · item aberto na tela`, String(r.item || ''), new RegExp(args.item.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), { continuar: true });
  if (r.toasts.length) t.anotar('avisos ao abrir o item: ' + r.toasts.join(' | '));
  for (const [campo, esp] of Object.entries(esperado)) {
    for (const [k, v] of Object.entries(esp)) t.confere(`${args.tela} · ${args.item} · ${campo} · ${k}`, r.campos[campo][k], v, { continuar: true });
  }
  t.confere(`${args.tela} · ${args.item} · chamadas de API com erro ao abrir o item`, r.errosApi.join(' || '), '', { continuar: true });
  return r;
}

// NOTA_REJEITADA=<ID_NOTA_FISCAL> reaproveita uma nota rejeitada já gerada (rodar só as leituras sem criar outro pedido/nota)
const NOTA_ENV = Number(process.env.NOTA_REJEITADA) || 0;
const notaDe = (t) => NOTA_ENV || t.de('nota-rejeitada-sem-6102').nota;
const DEP_NOTA = NOTA_ENV ? [] : 'nota-rejeitada-sem-6102';

module.exports = {
  tarefa: 'NMTZ-9487',
  titulo: 'Nota fiscal: receituário padrão e equipamento de aplicação só para defensivo que emite receituário',
  at: { url: 'https://erp-homologacao-nmtz-9487.viasoftcloud.com.br', base: '100765 - REVENDA DE INSUMOS - PR, SC' },
  dados: D,

  // só confere (não muda nada): pessoa em RS, itens, preço, saldo, configuração do REAG e a linha 6102
  async preparar(t) {
    const pes = await t.banco.linha(`select c.ID_PESSOA_COMPLEMENTO, u.UF from PESSOA_COMPLEMENTO c join PESSOA_ENDERECO e on e.ID_PESSOA_COMPLEMENTO = c.ID_PESSOA_COMPLEMENTO and e.TIPO_ENDERECO = 'P' and e.INATIVO = 0
      join VIASOFT.CIDADE ci on ci.ID_CIDADE = e.ID_CIDADE join VIASOFT.UF u on u.ID_UF = ci.ID_UF where c.ID_PESSOA = ? and c.ID_PESSOA_COMPLEMENTO = ?`, [D.pessoa.id, D.pessoa.complemento]);
    if (!pes || pes.UF !== D.pessoa.uf) throw new Error(`cenário: complemento ${D.pessoa.complemento} da pessoa ${D.pessoa.id} não está em ${D.pessoa.uf} (${JSON.stringify(pes)})`);
    for (const [it, emite] of [[D.naoEmite, 0], [D.emite, 1]]) {
      const l = await t.banco.linha(`select i.EH_AGROTOXICO, i.ID_REAG_AGROTOXICO, r.EMITE_RECEITUARIO, i.ID_TRIBUTACAO_ICMS, f.ID_ITEM_FILIAL,
          (select max(VALOR_PRECO_VENDA) from ITEM_FILIAL_VALORES v where v.ID_ITEM_FILIAL = f.ID_ITEM_FILIAL) PRECO
        from ITEM i join ITEM_FILIAL f on f.ID_ITEM = i.ID_ITEM and f.ID_FILIAL = ? left join VIASOFT.REAG_AGROTOXICO r on r.ID_REAG_AGROTOXICO = i.ID_REAG_AGROTOXICO where i.ID_ITEM = ?`, [D.filial, it.id]);
      if (!l || Number(l.EH_AGROTOXICO) !== 1 || Number(l.EMITE_RECEITUARIO) !== emite || l.ID_ITEM_FILIAL !== it.itemFilial || l.ID_REAG_AGROTOXICO !== it.reag || !(Number(l.PRECO) > 0) || l.ID_TRIBUTACAO_ICMS !== D.trib.id) {
        throw new Error(`cenário: item ${it.id} ${it.nome} fora do esperado ${JSON.stringify(l)}`);
      }
    }
    const obriga = await t.banco.valor('select OBRIGA_EQUIPAMENTO_APLICACAO from CONFIGURACAO_REAG where ID_FILIAL = ?', [D.filial]);
    t.anotar(`CONFIGURACAO_REAG filial ${D.filial}: OBRIGA_EQUIPAMENTO_APLICACAO = ${obriga}`);
    const linha = await t.banco.consultar(sqlLinha6102, [D.trib.id, D.trib.cfop]);
    t.anotar('linha 6102 no início: ' + JSON.stringify(linha));
    if (linha.length !== 1) throw new Error(`cenário: tributação ${D.trib.id} tem ${linha.length} linhas do CFOP ${D.trib.cfop}`);
  },

  casos: [
    // ───────── pré-condição: desligar a linha do 6102 ─────────
    {
      id: 'tributacao-6102-desligar',
      titulo: 'Pré-condição: desligar a linha do CFOP 6102 (PR → RS) da tributação ICMS 490 com Data final = ontem',
      origem: 'Preparação (nota rejeitada editável)',
      telas: ['Tributação'],
      esperado: 'Linha # 1 (CFOP 6102) com DATA_FIM = ontem; mesmo ID_TRIBUTACAO_DETALHE.',
      async executar(t) {
        const r = await t.passos.cadastros.tributacao.dataFinalDetalhe({ tributacao: D.trib.id, ordem: D.trib.ordem, cfop: D.trib.cfop, dataFinal: t.hoje(-1) });
        t.anotar('salvar: ' + JSON.stringify({ toasts: r.toasts, dialogos: r.dialogos }));
        t.confere('uma linha 6102', r.depois.length, 1);
        t.guardar('idDetalhe', r.depois[0].ID_TRIBUTACAO_DETALHE);
        t.confere('DATA_FIM da linha 6102', r.depois[0].DATA_FIM, isoOntem());
        t.confere('ID da linha 6102 (antes → depois)', r.depois[0].ID_TRIBUTACAO_DETALHE, r.antes[0].ID_TRIBUTACAO_DETALHE, { continuar: true });
      },
    },
    {
      id: 'nota-rejeitada-sem-6102',
      titulo: 'Pré-condição: pedido com defensivo que emite e que não emite faturado sem o 6102 gera NF-e não autorizada',
      origem: 'Preparação (CT01–CT04, CT07, CT08, A01)',
      telas: ['Pedido Venda', 'Nota Fiscal'],
      depende: 'tributacao-6102-desligar',
      esperado: 'Nota gerada com os 2 itens do pedido e NF-e NÃO autorizada (STATUS ≠ 100), mensagem da Sefaz registrada.',
      async executar(t) {
        const { pedido } = await pedidoComDoisItens(t);
        t.guardar('pedido', pedido);
        const f = await t.passos.vendas.pedidoVenda.faturar({ pedido, cliente: D.pessoa.nome, aceitarNaoAutorizada: true });
        t.anotar('faturar: ' + JSON.stringify({ toasts: f.toasts, dialogos: f.dialogos, acerto: f.acerto }));
        t.confere('uma nota gerada', f.notas.length, 1);
        const n = f.notas[0];
        t.guardar('nota', n.id);
        t.anotar(`nota ${n.id} nº ${n.numero}: NF-e STATUS ${n.nfe && n.nfe.STATUS} — ${n.nfe && n.nfe.DESCRICAO_STATUS}`);
        const itens = await t.banco.consultar(sqlItensNota, [n.id]);
        t.anotar('itens da nota: ' + JSON.stringify(itens));
        t.guardar('itens', itens);
        t.confere('2 itens na nota, vindos do pedido', itens.filter((x) => x.ID_PEDIDO_ITEM).length, 2);
        t.confere('NF-e não autorizada', String(n.nfe && n.nfe.STATUS) !== '100', true);
        t.anotar('receituários da nota rejeitada: ' + JSON.stringify(await t.banco.consultar(sqlRec, [n.id])));
      },
    },

    // ───────── Casos de testes do Jira ─────────
    {
      id: 'CT01',
      titulo: 'Ocultar campos na edição completa — defensivo não emite',
      origem: 'Caso de Teste 01',
      telas: ['Nota Fiscal'],
      depende: DEP_NOTA,
      esperado: 'Item que não emite (edição completa): sem #receituario-padrao e #equipamento-aplicacao; Defensivo/Cultura/Diagnóstico visíveis.',
      async executar(t) {
        await conferirCampos(t, { nota: notaDe(t), item: D.naoEmite.nome, tela: 'completa' }, {
          'Pesquisa Receituário Padrão': { visivel: false }, 'Equipamento de Aplicação': { visivel: false },
          Defensivo: { visivel: true }, Cultura: { visivel: true }, 'Diagnóstico': { visivel: true },
        });
      },
    },
    {
      id: 'CT02',
      titulo: 'Ocultar campos na tela simplificada — não emite',
      origem: 'Caso de Teste 02',
      telas: ['Nota Fiscal'],
      depende: DEP_NOTA,
      esperado: 'Item que não emite (tela simplificada): sem #receituario-padrao e #equipamento-aplicacao; Defensivo/Cultura/Diagnóstico visíveis. '
        + 'OBS: a simplificada só abre pelo "Adicionar" do card Item (item novo, sem pedido).',
      async executar(t) {
        await conferirCampos(t, { nota: notaDe(t), item: D.naoEmite.nome, tela: 'simplificada' }, {
          'Pesquisa Receituário Padrão': { visivel: false }, 'Equipamento de Aplicação': { visivel: false },
          Defensivo: { visivel: true }, Cultura: { visivel: true }, 'Diagnóstico': { visivel: true },
        });
      },
    },
    {
      id: 'CT03',
      titulo: 'Exibir + obrigatoriedade na edição completa — emite',
      origem: 'Caso de Teste 03',
      telas: ['Nota Fiscal'],
      depende: DEP_NOTA,
      esperado: 'Item que emite (edição completa): campos visíveis; * no Receituário Padrão quando não há cultura; * no Equipamento com Obriga ativo (filial 1 = 1).',
      async executar(t) {
        const r = await conferirCampos(t, { nota: notaDe(t), item: D.emite.nome, tela: 'completa' }, {
          'Pesquisa Receituário Padrão': { visivel: true }, 'Equipamento de Aplicação': { visivel: true, asterisco: true },
          Defensivo: { visivel: true }, Cultura: { visivel: true }, 'Diagnóstico': { visivel: true },
        });
        if (!r.aberta) return;
        const semCultura = !(r.campos.Cultura.input && r.campos.Cultura.input.valor);
        t.confere(`* no Receituário Padrão (${semCultura ? 'sem' : 'com'} cultura)`, r.campos['Pesquisa Receituário Padrão'].asterisco, semCultura, { continuar: true });
      },
    },
    {
      id: 'CT04',
      titulo: 'Exibir + obrigatoriedade na simplificada — emite',
      origem: 'Caso de Teste 04',
      telas: ['Nota Fiscal'],
      depende: DEP_NOTA,
      esperado: 'Item que emite (tela simplificada): campos visíveis; * no Receituário Padrão sem cultura; * no Equipamento com Obriga ativo. '
        + 'OBS: a simplificada só abre pelo "Adicionar" do card Item (item novo, sem pedido).',
      async executar(t) {
        const r = await conferirCampos(t, { nota: notaDe(t), item: D.emite.nome, tela: 'simplificada' }, {
          'Pesquisa Receituário Padrão': { visivel: true }, 'Equipamento de Aplicação': { visivel: true, asterisco: true },
          Defensivo: { visivel: true }, Cultura: { visivel: true }, 'Diagnóstico': { visivel: true },
        });
        if (!r.aberta) return;
        const semCultura = !(r.campos.Cultura.input && r.campos.Cultura.input.valor);
        t.confere(`* no Receituário Padrão (${semCultura ? 'sem' : 'com'} cultura)`, r.campos['Pesquisa Receituário Padrão'].asterisco, semCultura, { continuar: true });
      },
    },
    {
      id: 'CT06',
      titulo: 'Edição de item com defensivo que emite, usuário só com NOTA_FISCAL',
      origem: 'Caso de Teste 06',
      telas: ['Nota Fiscal', 'Grupo de Usuários'],
      esperado: 'Bloco do defensivo carrega, sem 401/403 nem redirecionamento para /401.',
      manual: 'aguardando grupo restrito',
    },
    {
      id: 'CT07',
      titulo: 'Defensivo/Cultura/Diagnóstico na completa (emite e não emite)',
      origem: 'Caso de Teste 07',
      telas: ['Nota Fiscal'],
      depende: DEP_NOTA,
      esperado: 'Na edição completa, Defensivo, Cultura e Diagnóstico visíveis para o item que emite e para o que não emite.',
      async executar(t) {
        for (const it of [D.emite, D.naoEmite]) {
          await conferirCampos(t, { nota: notaDe(t), item: it.nome, tela: 'completa' }, { Defensivo: { visivel: true }, Cultura: { visivel: true }, 'Diagnóstico': { visivel: true } });
        }
      },
    },
    {
      id: 'CT08',
      titulo: 'Defensivo/Cultura/Diagnóstico na simplificada',
      origem: 'Caso de Teste 08',
      telas: ['Nota Fiscal'],
      depende: DEP_NOTA,
      esperado: 'Na tela simplificada, Defensivo, Cultura e Diagnóstico visíveis (emite e não emite). OBS: a simplificada só abre pelo "Adicionar" (item novo, sem pedido).',
      async executar(t) {
        for (const it of [D.emite, D.naoEmite]) {
          await conferirCampos(t, { nota: notaDe(t), item: it.nome, tela: 'simplificada' }, { Defensivo: { visivel: true }, Cultura: { visivel: true }, 'Diagnóstico': { visivel: true } });
        }
      },
    },

    // ───────── ADICIONADOS ─────────
    {
      id: 'A02',
      titulo: 'Defensivo que emite com Obriga Equipamento desligado (outra filial/config)',
      origem: 'ADICIONADO — configuração',
      telas: ['Nota Fiscal', 'Receituário Agronômico'],
      esperado: 'Sem * no Equipamento de Aplicação.',
      manual: 'as duas filiais têm CONFIGURACAO_REAG.OBRIGA_EQUIPAMENTO_APLICACAO = 1; desligar a configuração não foi autorizado',
    },
    {
      id: 'A03',
      titulo: 'Item sem pedido (nota manual) com defensivo que emite: campos não aparecem',
      origem: 'ADICIONADO — regra antiga idPedidoItem > 0',
      telas: ['Nota Fiscal'],
      esperado: 'Nota manual nova (Novo, natureza + pessoa, sem salvar) → Adicionar → tela simplificada com o defensivo que emite: Pesquisa Receituário Padrão e Equipamento de Aplicação não aparecem.',
      async executar(t) {
        await conferirCampos(t, { item: D.emite.nome, tela: 'simplificada', nova: D.notaManual }, {
          'Pesquisa Receituário Padrão': { visivel: false }, 'Equipamento de Aplicação': { visivel: false },
        });
      },
    },
    {
      id: 'A04',
      titulo: 'Salvar o item que emite sem preencher padrão/equipamento',
      origem: 'ADICIONADO — limite/negativo',
      telas: ['Nota Fiscal'],
      esperado: 'Barra com obrigatório antes de gravar.',
      manual: 'passo de limpar receituário/equipamento e salvar o item não criado nesta rodada (o campo Receituário Padrão fica bloqueado quando algum item da nota já tem receituário — blockFormReceituario)',
    },
    {
      id: 'A05',
      titulo: 'Pedido de venda: itens que não emitem continuam sem os campos',
      origem: 'ADICIONADO — tela citada na descrição',
      telas: ['Pedido Venda'],
      esperado: 'Lateral "Adicionar Item ao carrinho" do defensivo que não emite sem "Equipamento de Aplicação" e sem "Busca de Receituário Padrão".',
      async executar(t) {
        const pv = t.passos.vendas.pedidoVenda;
        const { pedido } = await pv.criar({ natureza: D.natureza, cliente: D.pessoa.nome, vendedor: D.vendedor, forma: D.forma, itens: [], concluir: false });
        t.anotar(`pedido ${pedido} (fica pendente, só para ler a lateral)`);
        const r = await pv.adicionarLendoPainel({ pedido, item: D.naoEmite.nome, qtd: D.naoEmite.qtd, casas: D.casas });
        t.anotar('lateral: ' + r.rotulos.map((x) => x.rotulo + (x.asterisco ? '*' : '')).join(' | '));
        const nomes = r.rotulos.map((x) => x.rotulo).join(' | ');
        t.confere('sem Equipamento de Aplicação na lateral', /Equipamento de Aplica/.test(nomes), false, { continuar: true });
        t.confere('sem Busca de Receituário Padrão na lateral', /Receitu[aá]rio Padr/.test(nomes), false, { continuar: true });
      },
    },

    // ───────── religar o 6102 (sempre roda) ─────────
    {
      id: 'tributacao-6102-religar',
      titulo: 'Restaurar a linha do CFOP 6102 da tributação ICMS 490 (limpar a Data final)',
      origem: 'Preparação (CT05, A01) e restauração do AT',
      telas: ['Tributação'],
      esperado: 'Linha # 1 (CFOP 6102) com DATA_FIM vazia, mesmo ID_TRIBUTACAO_DETALHE do backup (15932).',
      async executar(t) {
        const r = await t.passos.cadastros.tributacao.dataFinalDetalhe({ tributacao: D.trib.id, ordem: D.trib.ordem, cfop: D.trib.cfop, dataFinal: '' });
        t.anotar('salvar: ' + JSON.stringify({ toasts: r.toasts, dialogos: r.dialogos }));
        t.confere('uma linha 6102', r.depois.length, 1);
        t.confere('DATA_FIM da linha 6102 vazia', r.depois[0].DATA_FIM, null);
        t.confere('DATA_INICIO da linha 6102 vazia', r.depois[0].DATA_INICIO, null, { continuar: true });
        t.confere('ID da linha 6102 = backup', r.depois[0].ID_TRIBUTACAO_DETALHE, D.trib.idDetalhe, { continuar: true });
      },
    },
    {
      id: 'A01',
      titulo: 'Nota rejeitada com 2 itens (emite + não emite): corrigir CFOP e retransmitir sem preencher campos do não-emite',
      origem: 'ADICIONADO — fluxo vizinho',
      telas: ['Nota Fiscal'],
      depende: [].concat(DEP_NOTA, 'tributacao-6102-religar'),
      esperado: 'NF-e autorizada; receituário só do item que emite.',
      async executar(t) {
        const nota = notaDe(t);
        const r = await t.passos.fiscal.notaFiscal.retransmitir({ nota, editarItens: true, cfop: D.trib.cfop });
        t.anotar('retransmitir: ' + JSON.stringify({ antes: r.antes, depois: r.depois, itensEditados: r.itensEditados, salvar: r.salvar, errosApi: r.errosApi }));
        t.anotar('receituários: ' + JSON.stringify(r.receituarios));
        t.confere('NF-e autorizada', r.depois.nfe && String(r.depois.nfe.STATUS), '100', { continuar: true });
        t.confere('CFOP dos itens depois', r.depois.itens.map((x) => x.CFOP).join(','), '6102,6102', { continuar: true });
        t.confere('receituário com o defensivo que emite', r.receituarios.some((x) => x.ID_REAG_AGROTOXICO === D.emite.reag), true, { continuar: true });
        t.confere('nenhum receituário do defensivo que não emite', r.receituarios.some((x) => x.ID_REAG_AGROTOXICO === D.naoEmite.reag), false, { continuar: true });
        t.confere('chamadas de API com erro', r.errosApi.join(' || '), '', { continuar: true });
      },
    },
    {
      id: 'CT05',
      titulo: 'Emissão e receituário sem impacto',
      origem: 'Caso de Teste 05',
      telas: ['Pedido Venda', 'Nota Fiscal'],
      depende: 'tributacao-6102-religar',
      esperado: 'Com o 6102 restaurado, pedido com os 2 itens faturado: NF-e autorizada, sem aviso de obrigatório; REAG_RECEITUARIO_AGRONOMICO_DETALHE só do item que emite.',
      async executar(t) {
        const { pedido } = await pedidoComDoisItens(t);
        const f = await t.passos.vendas.pedidoVenda.faturar({ pedido, cliente: D.pessoa.nome, aceitarNaoAutorizada: true });
        t.anotar('faturar: ' + JSON.stringify({ toasts: f.toasts, dialogos: f.dialogos, acerto: f.acerto, notas: f.notas.map((n) => ({ id: n.id, numero: n.numero, nfe: n.nfe })) }));
        t.confere('uma nota gerada', f.notas.length, 1);
        const n = f.notas[0];
        t.guardar('nota', n.id);
        t.confere('NF-e autorizada', n.nfe && String(n.nfe.STATUS), '100', { continuar: true });
        t.confere('sem aviso de obrigatório', [...f.toasts, ...(f.dialogos || [])].filter((x) => /obrigat/i.test(x)).join(' | '), '', { continuar: true });
        const itens = await t.banco.consultar(sqlItensNota, [n.id]);
        t.anotar('itens da nota: ' + JSON.stringify(itens));
        const rec = await t.banco.consultar(sqlRec, [n.id]);
        t.anotar('receituários: ' + JSON.stringify(rec));
        t.confere('receituário com o defensivo que emite', rec.some((x) => x.ID_REAG_AGROTOXICO === D.emite.reag), true, { continuar: true });
        t.confere('nenhum receituário do defensivo que não emite', rec.some((x) => x.ID_REAG_AGROTOXICO === D.naoEmite.reag), false, { continuar: true });
      },
    },
  ],
};
