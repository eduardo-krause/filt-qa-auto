// NMTZ-12073 — Moeda indexadora no relatório Gestão de Títulos a Receber.
// O cenário foi montado por preparo.js; preparar(t) só CONFERE que ele existe (não recria nada).
// node <skill>/motor/executar.js suite.js --casos CT07
// hoje/amanhã no fuso de Brasília, formato dd/mm/aaaa
const dia = (n) => { const d = new Date(Date.now() - 3 * 3600e3 + n * 86400e3); return `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}`; };
const D = {
  pessoa: 'MOACIR ADAMCZESKI', pessoaId: 10, filialId: 1, periodoEmissao: ['01/10/2026', '12/11/2026'], hoje: dia(0), amanha: dia(1), emissao: '15/10/2026', vencimento: '31/12/2026',
  // títulos (DOCUMENTO_FINANCEIRO) — natureza 90 OUTROS RECEBIMENTOS
  tit: {
    A: { id: 33151, numero: '60-1/1', moeda: 1, valor: 1000, indexado: 200, cot: 5.00 },
    B: { id: 33152, numero: '61-1/1', moeda: 1, valor: 1000, indexado: 200, cot: 5.00 },
    C: { id: 33153, numero: '62-1/1', moeda: 1, valor: 1000, indexado: 200, cot: 5.00 },
    D: { id: 33156, numero: '65-1/1', moeda: null, valor: 500, indexado: 0, cot: null },
    E: { id: 33154, numero: '63-1/1', moeda: 5, valor: 710, indexado: 100, cot: 7.10 },
    B2: { id: 33155, numero: '64-1/1', moeda: 1, valor: 1000, indexado: 200, cot: 5.00 },
  },
  // cotações (MOEDA_DIARIA): [ID_MOEDA, data, valor] — as do cenário e as já existentes usadas nos casos
  cotacoes: [
    [1, '2026-10-15', 5.00], [1, '2026-10-20', 5.20], [1, '2026-10-22', 4.80], [1, '2026-10-24', 5.10], [1, '2026-10-26', 5.123456],
    [3, '2026-10-25', 6.00], [5, '2026-10-15', 7.10], [5, '2026-11-11', 7.05],
    [1, '2026-10-31', 4.50], [1, '2026-11-04', 6.00], [1, '2026-11-07', 5.30], [1, '2026-11-11', 5.50], [3, '2026-11-11', 7.05],
  ],
};

// Título da resposta da API pelo número (agrupamento Pessoa ou Geral).
function tituloNaApi(json, numero) {
  const dups = json.agrupamento === 'GERAL' ? json.duplicatas || [] : (json.pessoas || []).flatMap((x) => x.duplicatas || []);
  return dups.find((d) => d.numeroDocumento === numero) || null;
}

module.exports = {
  tarefa: 'NMTZ-12073',
  titulo: 'Moeda indexadora no relatório Gestão de Títulos a Receber',
  at: { url: 'https://erp-homologacao-nmtz-12073.viasoftcloud.com.br', base: 'AGROGARRA  24-09' },
  dados: D,

  async preparar(t) {
    for (const [moeda, data, valor] of D.cotacoes) {
      const v = await t.banco.valor('select VALOR_COTACAO from MOEDA_DIARIA where ID_MOEDA = ? and DATA_COTACAO = ? order by ID_MOEDA_DIARIA limit 1', [moeda, data]);
      if (v === null || Math.abs(Number(v) - valor) > 0.0000005) throw new Error(`cenário: cotação da moeda ${moeda} em ${data} = ${v} (esperado ${valor})`);
    }
    for (const [nome, x] of Object.entries(D.tit)) {
      const l = await t.banco.linha(`select d.NUMERO_DOCUMENTO, d.ID_PESSOA, d.ID_FILIAL, d.DATA_DOCUMENTO, d.DATA_VENCIMENTO, d.VALOR_DOCUMENTO_FINANCEIRO v,
          d.VALOR_DOCUMENTO_FINANCEIRO_INDEXADO vi, m.ID_MOEDA, m.VALOR_COTACAO
        from DOCUMENTO_FINANCEIRO d left join DOCUMENTO_FINANCEIRO_MOEDA_INDEXADORA m on m.ID_DOCUMENTO_FINANCEIRO = d.ID_DOCUMENTO_FINANCEIRO
        where d.ID_DOCUMENTO_FINANCEIRO = ?`, [x.id]);
      const erro = !l ? 'não existe'
        : l.NUMERO_DOCUMENTO !== x.numero ? `número ${l.NUMERO_DOCUMENTO}`
        : l.ID_PESSOA !== D.pessoaId || l.ID_FILIAL !== D.filialId ? `pessoa/filial ${l.ID_PESSOA}/${l.ID_FILIAL}`
        : l.DATA_DOCUMENTO !== '2026-10-15' || l.DATA_VENCIMENTO !== '2026-12-31' ? `datas ${l.DATA_DOCUMENTO} ${l.DATA_VENCIMENTO}`
        : Math.abs(Number(l.v) - x.valor) > 0.005 || Math.abs(Number(l.vi || 0) - x.indexado) > 0.005 ? `valores ${l.v}/${l.vi}`
        : (l.ID_MOEDA || null) !== x.moeda || (x.cot !== null && Math.abs(Number(l.VALOR_COTACAO) - x.cot) > 0.005) ? `moeda/cotação ${l.ID_MOEDA}/${l.VALOR_COTACAO}` : null;
      if (erro) throw new Error(`cenário: título ${nome} (${x.id}) ${erro}`);
    }
    // A, D e E ficam em aberto, sem baixa
    // A, D e E sem baixa; B com 20/10 e 22/10; C quitado em 07/11; B2 só com 20/10 ativa (22/10 estornada)
    const bx = await t.banco.consultar(`select ID_DOCUMENTO_FINANCEIRO id, DATA_BAIXA d, VALOR_DOCUMENTO_FINANCEIRO_BAIXADO_INDEXADO vi from DOCUMENTO_FINANCEIRO_BAIXA
      where ID_DOCUMENTO_FINANCEIRO in (33151,33152,33153,33154,33155,33156) and DATA_ESTORNO is null order by 1, 2`);
    const txt = bx.map((x) => `${x.id}:${x.d}:${Number(x.vi)}`).join(' ');
    const esp = '33152:2026-10-20:50 33152:2026-10-22:50 33153:2026-11-07:188.68 33155:2026-10-20:50';
    if (txt !== esp) throw new Error(`cenário: baixas ativas = ${txt} (esperado ${esp})`);
  },


  casos: [
    // ---------- Filtros (tela) ----------
    {
      id: 'CT01', origem: 'Caso de Teste 01 - Exibir o campo Moeda Indexadora com seleção múltipla e sem o Real', telas: ['Gestão de Títulos a Receber'],
      titulo: 'Moeda Indexadora entre Posição retroativa e Situação, sem Real, com Dólar e Libra selecionados ao mesmo tempo como chips',
      esperado: 'Ordem dos rótulos: Posição retroativa → Moeda Indexadora → Data de Cotação → Situação; lista sem Real; chips "Dólar" e "Libra" juntos.',
      async executar(t) {
        const g = t.passos.financeiro.gestaoTitulosReceber;
        const f = await g.lerFiltros({ reabrir: true });
        t.guardar('rotulos', f.rotulos); t.guardar('opcoes', f.opcoesMoeda);
        const ix = (r) => f.rotulos.indexOf(r);
        t.confere('ordem Posição retroativa < Moeda Indexadora < Data de Cotação < Situação',
          ix('Posição retroativa') >= 0 && ix('Posição retroativa') < ix('Moeda Indexadora') && ix('Moeda Indexadora') + 1 === ix('Data de Cotação') && ix('Data de Cotação') < ix('Situação'), true, { continuar: true });
        t.confere('lista sem Real', (f.opcoesMoeda || []).some((o) => /real/i.test(o)), false, { continuar: true });
        const sb = await ap.abrirFiltro(t);
        for (const m of ['Dólar', 'Libra']) await t.tela.autocomplete(t.p, ap.inp(sb, 'moedaIndexadora'), m.slice(0, 3), m);
        const ch = await ap.chips(sb, 'moedaIndexadora');
        t.guardar('chips', ch);
        t.confere('chips', ch.join(','), 'Dólar,Libra');
      },
    },
    {
      id: 'CT02', origem: 'Caso de Teste 02 - Bloquear e liberar o campo Data de Cotação conforme a Moeda Indexadora', telas: ['Gestão de Títulos a Receber'],
      titulo: 'Data de Cotação bloqueada com a data de hoje sem moeda, liberada com Dólar e de volta para hoje depois do Limpar',
      esperado: `Sem moeda: ${D.hoje}, bloqueada, um único campo de data. Com Dólar: habilitada. Limpar: sem chips e ${D.hoje}. (Observação: ao remover o chip, a data também deveria voltar para hoje.)`,
      async executar(t) {
        const { p, tela } = t;
        const f0 = await t.passos.financeiro.gestaoTitulosReceber.lerFiltros({ reabrir: true, opcoesMoeda: false });
        let sb = await ap.abrirFiltro(t);
        const qtdDatas = await sb.locator('p-calendar#dataCotacao input').count();
        t.guardar('inicial', f0.dataCotacao);
        t.confere('sem moeda: data de hoje', f0.dataCotacao.valor, D.hoje, { continuar: true });
        t.confere('sem moeda: bloqueada', f0.dataCotacao.desabilitada, true, { continuar: true });
        t.confere('um único campo de data', qtdDatas, 1, { continuar: true });
        await tela.autocomplete(p, ap.inp(sb, 'moedaIndexadora'), 'Dól', 'Dólar');
        const dc = ap.inp(sb, 'dataCotacao');
        t.confere('com Dólar: habilitada', await dc.isDisabled(), false, { continuar: true });
        await tela.data(p, dc, '04/11/2026'); if (!(await ap.filtroAberto(p))) sb = await ap.abrirFiltro(t);
        // remover o chip (explicação do caso)
        await sb.locator('#moedaIndexadora .p-autocomplete-token-icon').first().click(); await tela.pronto(p, 500);
        const aposRemover = { chips: await ap.chips(sb, 'moedaIndexadora'), valor: await ap.inp(sb, 'dataCotacao').inputValue(), desabilitada: await ap.inp(sb, 'dataCotacao').isDisabled() };
        t.guardar('aposRemoverChip', aposRemover);
        t.confere('ao remover o chip: data volta para hoje', aposRemover.valor, D.hoje, { continuar: true });
        await tela.autocomplete(p, ap.inp(sb, 'moedaIndexadora'), 'Dól', 'Dólar');
        await tela.data(p, ap.inp(sb, 'dataCotacao'), '04/11/2026'); if (!(await ap.filtroAberto(p))) sb = await ap.abrirFiltro(t);
        await tela.botao(p, 'Limpar', { escopo: sb }); await tela.pronto(p, 600); sb = await ap.abrirFiltro(t);
        const aposLimpar = { chips: await ap.chips(sb, 'moedaIndexadora'), valor: await ap.inp(sb, 'dataCotacao').inputValue(), desabilitada: await ap.inp(sb, 'dataCotacao').isDisabled() };
        t.guardar('aposLimpar', aposLimpar);
        t.confere('Limpar: sem moedas', aposLimpar.chips.length, 0, { continuar: true });
        t.confere('Limpar: data de hoje', aposLimpar.valor, D.hoje, { continuar: true });
        t.confere('Limpar: bloqueada', aposLimpar.desabilitada, true, { continuar: true });
      },
    },
    {
      id: 'CT03', origem: 'Caso de Teste 03 - Impedir a geração do relatório com Data de Cotação futura ou vazia', telas: ['Gestão de Títulos a Receber'],
      titulo: 'Data de Cotação de amanhã não é aceita e, vazia, o Filtrar não gera o relatório e marca o campo como obrigatório',
      esperado: `Digitando ${D.amanha} o campo não fica com essa data; vazio → sem chamada à API, filtro aberto, dataCotacao inválido/obrigatório.`,
      async executar(t) {
        const { p, tela } = t;
        await t.passos.financeiro.gestaoTitulosReceber.lerFiltros({ reabrir: true, opcoesMoeda: false });
        let sb = await ap.abrirFiltro(t);
        await tela.autocomplete(p, ap.inp(sb, 'moedaIndexadora'), 'Dól', 'Dólar');
        const dc = ap.inp(sb, 'dataCotacao');
        await dc.click(); await p.keyboard.press('Control+A'); await p.keyboard.type(D.amanha, { delay: 40 }); await p.keyboard.press('Tab'); await tela.pronto(p, 500);
        if (!(await ap.filtroAberto(p))) sb = await ap.abrirFiltro(t);
        const futura = await ap.inp(sb, 'dataCotacao').inputValue();
        const diaDesab = await p.locator('.p-datepicker:visible td span.p-disabled').count().catch(() => null);
        t.guardar('valorAposDigitarFutura', futura);
        t.confere('data futura não aceita', futura === D.amanha, false, { continuar: true });
        const r = await t.passos.financeiro.gestaoTitulosReceber.filtrarRelatorio({ emissao: D.periodoEmissao, pessoa: D.pessoa, moedas: ['Dólar'], dataCotacao: '', limpar: true, esperaApi: 8000 });
        t.guardar('r', { status: r.api.status, invalidos: r.invalidos, mensagens: r.mensagens, toasts: r.toasts, filtroAberto: r.filtroAberto, preenchido: r.preenchido, erro: r.api.erro });
        t.confere('vazia: relatório não gerado (sem chamada ou recusada)', !r.api.status || r.api.status >= 400, true, { continuar: true });
        t.confere('vazia: continua no filtro', r.filtroAberto, true, { continuar: true });
        t.confere('vazia: Data de Cotação sinalizada', (r.invalidos || []).includes('dataCotacao'), true, { continuar: true });
      },
    },
    // ---------- Seleção e validação ----------
    {
      id: 'CT04', origem: 'Caso de Teste 04 - Listar somente os títulos indexados às moedas selecionadas no filtro', telas: ['Gestão de Títulos a Receber'],
      titulo: 'Com Dólar só os títulos em Dólar, com Dólar e Libra também o em Libra, e sem moeda todos, inclusive o em Real',
      esperado: 'Dólar: 60,61,62,64 (A,B,C,B2). Dólar+Libra: +63 (E). D (65) só sem moeda; sem moeda: os 6, sem dados de moeda e sem Total por Moeda.',
      async executar(t) {
        const nums = (j) => (j.agrupamento === 'GERAL' ? j.duplicatas || [] : (j.pessoas || []).flatMap((x) => x.duplicatas || [])).map((d) => d.numeroDocumento.split('-')[0]).sort().join(',');
        const r1 = await filtrar(t, { moedas: ['Dólar'], dataCotacao: '11/11/2026', reabrir: true });
        const r2 = await filtrar(t, { moedas: ['Dólar', 'Libra'], dataCotacao: '11/11/2026' });
        const r3 = await filtrar(t, {});
        t.guardar('dolar', nums(r1.api.json)); t.guardar('dolarLibra', nums(r2.api.json)); t.guardar('semMoeda', nums(r3.api.json));
        t.guardar('semMoedaTopo', { exibeMoedaIndexadora: r3.api.json.exibeMoedaIndexadora, totalMoeda: r3.api.json.totalMoeda });
        t.confere('Dólar', nums(r1.api.json), '60,61,62,64', { continuar: true });
        t.confere('Dólar e Libra', nums(r2.api.json), '60,61,62,63,64', { continuar: true });
        t.confere('sem moeda', nums(r3.api.json), '60,61,62,63,64,65', { continuar: true });
        t.confere('sem moeda: exibeMoedaIndexadora', !!r3.api.json.exibeMoedaIndexadora, false, { continuar: true });
        t.confere('sem moeda: sem Total por Moeda', (r3.api.json.totalMoeda || []).length, 0, { continuar: true });
        t.confere('sem moeda: tela sem "Total por Moeda"', /total por moeda/i.test(r3.texto), false, { continuar: true });
        t.confere('sem moeda: tela sem "Saldo Indexado"', /saldo indexado/i.test(r3.texto), false, { continuar: true });
      },
    },
    {
      id: 'CT05', origem: 'Caso de Teste 05 - Bloquear o relatório quando alguma moeda selecionada não tem cotação na data informada', telas: ['Gestão de Títulos a Receber'],
      titulo: 'Em 25/10/2026 (só Euro com cotação; Dólar tem em 24/10) Libra e Dólar bloqueiam com mensagem única e Euro sozinho gera',
      esperado: 'Libra → "Não há cotação cadastrada para Libra em 25/10/2026." e filtro aberto; Dólar+Euro+Libra → uma mensagem "…para Dólar e Libra em 25/10/2026."; Euro → 200; Dólar → bloqueado ("…para Dólar em 25/10/2026.").',
      async executar(t) {
        const msg = (r) => [r.api.erro, ...(r.toasts || [])].filter(Boolean).join(' | ');
        const casos = [[['Libra'], 'Não há cotação cadastrada para Libra em 25/10/2026'], [['Dólar', 'Euro', 'Libra'], 'Não há cotação cadastrada para Dólar e Libra em 25/10/2026'], [['Euro'], null], [['Dólar'], 'Não há cotação cadastrada para Dólar em 25/10/2026']];
        let primeiro = true;
        for (const [moedas, esperado] of casos) {
          const r = await filtrar(t, { moedas, dataCotacao: '25/10/2026', reabrir: primeiro }); primeiro = false;
          const k = moedas.join('+');
          t.guardar(k, { status: r.api.status, mensagem: msg(r), filtroAberto: r.filtroAberto });
          if (esperado) {
            t.confere(`${k}: relatório não gerado`, r.api.status === 200, false, { continuar: true });
            t.confere(`${k}: mensagem`, msg(r).includes(esperado), true, { continuar: true });
            t.confere(`${k}: uma única mensagem`, ((r.api.erro || '').match(/Não há cotação/g) || []).length, 1, { continuar: true });
            t.confere(`${k}: continua no filtro`, r.filtroAberto, true, { continuar: true });
          } else t.confere(`${k}: gerado`, r.api.status, 200, { continuar: true });
        }
      },
    },
    // ---------- Dados e cálculo ----------
    {
      id: 'CT06', origem: 'Caso de Teste 06 - Exibir as informações da moeda indexadora na tabela de documentos e na faixa da Pessoa', telas: ['Gestão de Títulos a Receber'],
      titulo: 'Linha da moeda abaixo de cada título com o nome da moeda, £ no título em Libra e Saldo Indexado/Variação na faixa da Pessoa',
      esperado: 'Colunas Documento, Emissão, Vencimento, Valor Total, Juros+Multa, Desconto, Valor Recebido, Saldo, Situação mantidas; linha com Moeda, Valor na Moeda, Cotação Emissão, Cotação Utilizada, Saldo Indexado, Variação; A = Dólar, E = Libra com £ 100,00; faixa da Pessoa com Saldo Indexado e Variação; nenhum título com moeda vazia.',
      async executar(t) {
        const r = await filtrar(t, { moedas: ['Dólar', 'Libra'], dataCotacao: '11/11/2026', reabrir: true, expandir: true });
        const j = r.api.json; const dups = (j.pessoas || []).flatMap((x) => x.duplicatas || []);
        t.guardar('texto', r.texto.slice(0, 3000));
        for (const c of ['Documento', 'Emissão', 'Vencimento', 'Valor Total', 'Juros+Multa', 'Desconto', 'Valor Recebido', 'Saldo', 'Situação', 'Moeda', 'Valor na Moeda', 'Cotação Emissão', 'Cotação Utilizada', 'Saldo Indexado', 'Variação'])
          t.confere(`tela tem "${c}"`, r.texto.toLowerCase().includes(c.toLowerCase()), true, { continuar: true });
        t.confere('A: nome da moeda', tituloNaApi(j, '60-1/1').nomeMoeda, 'Dólar', { continuar: true });
        t.confere('E: nome da moeda', tituloNaApi(j, '63-1/1').nomeMoeda, 'Libra', { continuar: true });
        t.confere('E: símbolo', tituloNaApi(j, '63-1/1').simboloMoeda, '£', { continuar: true });
        t.confere('tela mostra "Libra"', r.texto.includes('Libra'), true, { continuar: true });
        t.confere('tela mostra "£ 100,00"', /£\s?100,00/.test(r.texto), true, { continuar: true });
        const pes = (j.pessoas || [])[0] || {};
        t.confere('faixa da Pessoa tem saldoIndexado e variacao', pes.saldoIndexado != null && pes.variacao != null, true, { continuar: true });
        t.confere('títulos sem dados da moeda', dups.filter((d) => !d.idMoeda || d.cotacaoUtilizada == null || d.saldoIndexado == null).map((d) => d.numeroDocumento).join(','), '', { continuar: true });
      },
    },
    {
      id: 'CT07', origem: 'Caso de Teste 07 - Calcular o Saldo Indexado e a Variação do título em aberto pela Data de Cotação informada', telas: ['Gestão de Títulos a Receber'],
      titulo: 'Título A em aberto (US$ 200, emissão 5,00) com cotações 5,50, 6,00 e 4,50',
      esperado: '11/11 (5,50): 1.100 / +100 · 04/11 (6,00): 1.200 / +200 · 31/10 (4,50): 900 / −100 · Valor Total 1.000 nas três.',
      async executar(t) {
        for (const [dt, cot, si, v] of [['11/11/2026', 5.5, 1100, 100], ['04/11/2026', 6, 1200, 200], ['31/10/2026', 4.5, 900, -100]]) {
          const a = await titulo(t, { moedas: ['Dólar'], dataCotacao: dt, reabrir: dt === '11/11/2026' }, '60-1/1');
          t.guardar(dt, resumo(a));
          t.confere(`${dt} valorTotal`, a.valorTotal, 1000, { continuar: true });
          t.confere(`${dt} cotacaoEmissao`, a.cotacaoEmissao, 5, { continuar: true });
          t.confere(`${dt} cotacaoUtilizada`, a.cotacaoUtilizada, cot, { continuar: true });
          t.confere(`${dt} saldoIndexado`, a.saldoIndexado, si, { continuar: true });
          t.confere(`${dt} variacao`, a.variacao, v, { continuar: true });
        }
      },
    },
    {
      id: 'CT08', origem: 'Caso de Teste 08 - Utilizar a cotação do dia da baixa no título quitado com uma única baixa', telas: ['Gestão de Títulos a Receber'],
      titulo: 'Título C quitado em 07/11/2026 (5,30) pela proposta da Baixa: cotação 5,30, saldo indexado 0 e variação +60',
      esperado: 'Com 11/11 e 04/11: cotacaoUtilizada 5,3, saldoIndexado 0, variacao +60 (US$ 200 × 5,30 − 1.000).',
      async executar(t) {
        for (const dt of ['11/11/2026', '04/11/2026']) {
          const c = await titulo(t, { moedas: ['Dólar'], dataCotacao: dt, reabrir: dt === '11/11/2026' }, '62-1/1');
          t.guardar(dt, resumo(c));
          t.confere(`${dt} cotacaoUtilizada`, c.cotacaoUtilizada, 5.3, { continuar: true });
          t.confere(`${dt} saldoIndexado`, c.saldoIndexado, 0, { continuar: true });
          t.confere(`${dt} variacao`, c.variacao, 60, { continuar: true });
        }
      },
    },
    {
      id: 'CT09', origem: 'Caso de Teste 09 - Converter cada baixa pela cotação do seu dia no título parcialmente recebido', telas: ['Gestão de Títulos a Receber'],
      titulo: 'Título B com baixas de US$ 50 em 20/10 (5,20) e 22/10 (4,80) nas cotações 5,50 e 6,00',
      esperado: '11/11: 550 / +50 · 04/11: 600 / +100 · Valor Recebido 500 e Saldo 500 nas duas.',
      async executar(t) {
        for (const [dt, si, v] of [['11/11/2026', 550, 50], ['04/11/2026', 600, 100]]) {
          const b = await titulo(t, { moedas: ['Dólar'], dataCotacao: dt, reabrir: dt === '11/11/2026' }, '61-1/1');
          t.guardar(dt, resumo(b));
          t.confere(`${dt} saldoIndexado`, b.saldoIndexado, si, { continuar: true });
          t.confere(`${dt} variacao`, b.variacao, v, { continuar: true });
          t.confere(`${dt} valorRecebido`, b.valorRecebido, 500, { continuar: true });
          t.confere(`${dt} saldo`, b.saldo, 500, { continuar: true });
        }
      },
    },
    {
      id: 'CT10', origem: 'Caso de Teste 10 - Detalhar a Cotação Utilizada de cada baixa conforme o filtro Detalhar recebimento?', telas: ['Gestão de Títulos a Receber'],
      titulo: 'Detalhar recebimento marcado mostra as baixas de B com 5,20 e 4,80; desmarcado, uma linha por título e C com 5,30',
      esperado: 'Marcado: B com 2 baixas, cotacaoUtilizada 5,2 e 4,8 (tela mostra 5,200000 e 4,800000). Desmarcado: sem linhas de baixa; C com 5,3.',
      async executar(t) {
        const r1 = await filtrar(t, { moedas: ['Dólar'], dataCotacao: '11/11/2026', detalhar: true, reabrir: true, expandir: true });
        const b = tituloNaApi(r1.api.json, '61-1/1');
        t.guardar('baixasB', b.baixas); t.guardar('texto', r1.texto.slice(0, 2500));
        t.confere('B: cotações das baixas', (b.baixas || []).map((x) => x.cotacaoUtilizada).join(','), '5.2,4.8', { continuar: true });
        t.confere('tela: 5,200000 e 4,800000', r1.texto.includes('5,200000') && r1.texto.includes('4,800000'), true, { continuar: true });
        const r2 = await filtrar(t, { moedas: ['Dólar'], dataCotacao: '11/11/2026', detalhar: false, expandir: true });
        const b2 = tituloNaApi(r2.api.json, '61-1/1'); const c = tituloNaApi(r2.api.json, '62-1/1');
        t.guardar('desmarcado', { detalhar: r2.api.json.detalharRecebimento, baixasB: (b2.baixas || []).length, C: resumo(c) });
        t.confere('desmarcado: tela sem linhas de baixa', r2.texto.includes('4,800000'), false, { continuar: true });
        t.confere('desmarcado: C cotacaoUtilizada', c.cotacaoUtilizada, 5.3, { continuar: true });
      },
    },
    {
      id: 'CT11', origem: 'Caso de Teste 11 - Considerar somente as baixas até a data da Posição retroativa no cálculo indexado', telas: ['Gestão de Títulos a Receber'],
      titulo: 'Posição retroativa em 21/10/2026 (entre as baixas de B) com cotação 5,50',
      esperado: 'B: saldoIndexado 825 (US$ 150 × 5,50), variacao +85 (260 + 825 − 1.000).',
      async executar(t) {
        const b = await titulo(t, { moedas: ['Dólar'], dataCotacao: '11/11/2026', posicaoRetroativa: '21/10/2026', reabrir: true }, '61-1/1');
        t.guardar('B', resumo(b));
        t.confere('saldoIndexado', b.saldoIndexado, 825, { continuar: true });
        t.confere('variacao', b.variacao, 85, { continuar: true });
      },
    },
    {
      id: 'CT12', origem: 'Caso de Teste 12 - Totalizar Saldo Indexado e Variação no bloco Total Geral', telas: ['Gestão de Títulos a Receber'],
      titulo: 'Total Geral com Dólar em 11/11/2026 agrupado por Pessoa (A, B, C e o B2 do caso 17)',
      esperado: 'Total Geral = soma dos títulos: A 1.100/+100 + B 550/+50 + C 0/+60 (= 1.650/+210 do caso) + B2 825/+85 → 2.475 / +295. Total por Situação só com pendente, vencida, quitado e renegociado.',
      async executar(t) {
        const r = await filtrar(t, { moedas: ['Dólar'], dataCotacao: '11/11/2026', reabrir: true });
        const j = r.api.json; const dups = (j.pessoas || []).flatMap((x) => x.duplicatas || []);
        const soma = (k) => Math.round(dups.reduce((s, d) => s + (d[k] || 0), 0) * 100) / 100;
        t.guardar('totalGeral', j.totalGeral); t.guardar('totalSituacao', j.totalSituacao); t.guardar('pessoa', (j.pessoas || [])[0] && { saldoIndexado: j.pessoas[0].saldoIndexado, variacao: j.pessoas[0].variacao });
        t.confere('ABC saldoIndexado (1.650 do caso)', ['60-1/1', '61-1/1', '62-1/1'].reduce((s, n) => s + tituloNaApi(j, n).saldoIndexado, 0), 1650, { continuar: true });
        t.confere('ABC variacao (+210 do caso)', ['60-1/1', '61-1/1', '62-1/1'].reduce((s, n) => s + tituloNaApi(j, n).variacao, 0), 210, { continuar: true });
        t.confere('Total Geral saldoIndexado', j.totalGeral.saldoIndexado, 2475, { continuar: true });
        t.confere('Total Geral variacao', j.totalGeral.variacao, 295, { continuar: true });
        t.confere('Total Geral = soma das linhas', `${j.totalGeral.saldoIndexado}/${j.totalGeral.variacao}`, `${soma('saldoIndexado')}/${soma('variacao')}`, { continuar: true });
        t.confere('faixa da Pessoa = Total Geral', `${j.pessoas[0].saldoIndexado}/${j.pessoas[0].variacao}`, `${j.totalGeral.saldoIndexado}/${j.totalGeral.variacao}`, { continuar: true });
        t.confere('Total por Situação sem colunas novas', Object.keys(j.totalSituacao || {}).sort().join(','), 'pendente,quitado,renegociado,vencida', { continuar: true });
      },
    },
    {
      id: 'CT13', origem: 'Caso de Teste 13 - Exibir o bloco Total por Moeda com uma linha por moeda presente no resultado', telas: ['Gestão de Títulos a Receber'],
      titulo: 'Total por Moeda com Dólar, Libra e Euro em 11/11/2026: linha do Dólar e da Libra, sem Euro',
      esperado: 'Dólar: qtd 4 (A, B, C, B2), US$ 800, saldo US$ 450 (200+100+0+150), saldo indexado 2.475 (caso, só A/B/C: 3, 600, 300, 1.650). Libra: 1, £ 100, £ 100, 705. Sem Euro.',
      async executar(t) {
        const r = await filtrar(t, { moedas: ['Dólar', 'Libra', 'Euro'], dataCotacao: '11/11/2026', reabrir: true });
        const tm = r.api.json.totalMoeda || [];
        t.guardar('totalMoeda', tm);
        const l = (n) => tm.find((x) => x.nomeMoeda === n) || {};
        t.confere('Dólar', [l('Dólar').quantidade, l('Dólar').valorNaMoeda, l('Dólar').saldoNaMoeda, l('Dólar').saldoIndexado].join('/'), '4/800/450/2475', { continuar: true });
        t.confere('Libra', [l('Libra').quantidade, l('Libra').valorNaMoeda, l('Libra').saldoNaMoeda, l('Libra').saldoIndexado].join('/'), '1/100/100/705', { continuar: true });
        t.confere('sem Euro', tm.some((x) => x.nomeMoeda === 'Euro'), false, { continuar: true });
        t.confere('tela tem "Total por Moeda"', /total por moeda/i.test(r.texto), true, { continuar: true });
      },
    },
    {
      id: 'CT14', origem: 'Caso de Teste 14 - Replicar as informações da moeda indexadora no relatório impresso em PDF', telas: ['Gestão de Títulos a Receber'],
      titulo: 'PDF com Dólar e Libra e Detalhar recebimento marcado',
      esperado: 'PDF com linha da moeda, Cotação utilizada nas baixas, Saldo indexado e Variação na Pessoa e no Total geral, bloco Total por moeda e, nos Filtros, Moeda indexadora: Dólar, Libra e Data de cotação: 11/11/2026 (mantendo Empresa, Estabelecimento, Data de emissão, Ordenação, Agrupamento); valores iguais à tela.',
      async executar(t) {
        await filtrar(t, { moedas: ['Dólar', 'Libra'], dataCotacao: '11/11/2026', detalhar: true, reabrir: true });
        const pdf = await t.passos.financeiro.gestaoTitulosReceber.baixarPdf({ nome: 'CT14-moeda.pdf' });
        const tx = (pdf.arquivo ? require('child_process').execFileSync('pdftotext', ['-layout', pdf.arquivo, '-']).toString() : '').replace(/\s+/g, ' ');
        t.guardar('arquivo', pdf.arquivo); t.guardar('texto', tx.slice(0, 4000));
        t.confere('PDF baixado', !!pdf.arquivo, true);
        for (const s of ['Moeda indexadora: Dólar, Libra', 'Data de cotação: 11/11/2026', 'Empresa:', 'Estabelecimento:', 'Data de emissão:', 'Total por moeda', 'Saldo indexado', 'Variação', 'Cotação utilizada', '5,200000', '4,800000', '5,300000', '1.100,00', '705,00', '2.475,00'])
          t.confere(`PDF tem "${s}"`, tx.toLowerCase().includes(s.toLowerCase()), true, { continuar: true });
        t.confere('PDF tem Ordenação/Ordenar', /ordena/i.test(tx), true, { continuar: true });
        t.confere('PDF tem Agrupamento/Agrupar', /agrupa/i.test(tx), true, { continuar: true });
      },
    },
    {
      id: 'CT15', origem: 'Caso de Teste 15 - Acrescentar as colunas da moeda indexadora ao final de cada linha do CSV', telas: ['Gestão de Títulos a Receber'],
      titulo: 'CSV com Dólar e Libra: 6 colunas da moeda no fim de cada linha, com os valores da tela',
      esperado: 'Cabeçalho termina em Moeda, Valor na Moeda, Cotação Emissão, Cotação Utilizada, Saldo Indexado, Variação; linha do A com Dólar, 200, 5, 5,5, 1.100, 100; linha do E com Libra, 100, 7,1, 7,05, 705, −5.',
      async executar(t) {
        await filtrar(t, { moedas: ['Dólar', 'Libra'], dataCotacao: '11/11/2026', reabrir: true });
        const csv = await t.passos.financeiro.gestaoTitulosReceber.baixarCsv({ nome: 'CT15-moeda.csv' });
        const linhas = (csv.texto || '').split(/\r?\n/).filter(Boolean);
        const sep = (linhas[0] || '').includes(';') ? ';' : ',';
        t.guardar('arquivo', csv.arquivo); t.guardar('linhas', linhas.slice(0, 10));
        t.confere('CSV baixado', !!csv.arquivo, true);
        const cab = (linhas[0] || '').split(sep).map((x) => x.replace(/"/g, '').trim());
        t.confere('6 últimas colunas', cab.slice(-6).join('|').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/_/g, ' '), 'moeda|valor na moeda|cotacao emissao|cotacao utilizada|saldo indexado|variacao', { continuar: true });
        const la = linhas.find((l) => l.includes('60-1/1')) || ''; const le = linhas.find((l) => l.includes('63-1/1')) || '';
        t.guardar('A', la.split(sep).slice(-6)); t.guardar('E', le.split(sep).slice(-6));
        t.confere('A: moeda Dólar', /D[óo]lar/.test(la.split(sep).slice(-6)[0] || ''), true, { continuar: true });
        t.confere('A: 1.100 e 100 no fim', /1\.?100([,.]00)?/.test(la.split(sep).slice(-2)[0] || '') && /^"?\+?(R\$)?\s?100([,.]00)?"?$/.test((la.split(sep).slice(-1)[0] || '').trim()), true, { continuar: true });
        t.confere('E: moeda Libra', /Libra/.test(le.split(sep).slice(-6)[0] || ''), true, { continuar: true });
        t.confere('E: 705 no saldo indexado', /705/.test(le.split(sep).slice(-2)[0] || ''), true, { continuar: true });
      },
    },
    {
      id: 'CT16', origem: 'Caso de Teste 16 - Manter o relatório, o PDF e o CSV sem alteração quando não há moeda no filtro', telas: ['Gestão de Títulos a Receber'],
      titulo: 'Sem moeda (Pessoa com Detalhar; Geral sem Detalhar e com Posição retroativa): sem dados de moeda na tela, no PDF e no CSV',
      esperado: 'Os 6 títulos com os valores em R$ do banco (saldo A 1.000, B 500, C 0, D 500, E 710, B2 740); sem colunas de moeda e sem Total por Moeda; PDF sem linha da moeda, sem Total por moeda e sem Moeda indexadora/Data de cotação nos Filtros; CSV sem as 6 colunas.',
      async executar(t) {
        const r1 = await filtrar(t, { detalhar: true, reabrir: true });
        const j = r1.api.json;
        const saldos = ['60', '61', '62', '63', '64', '65'].map((n) => (tituloNaApi(j, n + '-1/1') || {}).saldo).join(',');
        t.guardar('saldos', saldos); t.guardar('totalGeral', j.totalGeral);
        t.confere('saldos R$ (A,B,C,E,B2,D)', saldos, '1000,500,0,710,740,500', { continuar: true });
        t.confere('Pessoa: sem moeda no topo', !!j.exibeMoedaIndexadora || (j.totalMoeda || []).length > 0, false, { continuar: true });
        t.confere('Pessoa: tela sem colunas de moeda', /saldo indexado|cotação utilizada|total por moeda/i.test(r1.texto), false, { continuar: true });
        const pdf = await t.passos.financeiro.gestaoTitulosReceber.baixarPdf({ nome: 'CT16-sem-moeda.pdf' });
        const csv = await t.passos.financeiro.gestaoTitulosReceber.baixarCsv({ nome: 'CT16-sem-moeda.csv' });
        const tx = (pdf.texto || '').replace(/\s+/g, ' ');
        t.guardar('pdf', tx.slice(0, 2000)); t.guardar('csvCabecalho', (csv.texto || '').split(/\r?\n/)[0]);
        t.confere('PDF sem dados de moeda', /moeda indexadora|data de cotação|total por moeda|saldo indexado|cotação utilizada/i.test(tx), false, { continuar: true });
        t.confere('CSV sem colunas de moeda', /saldo indexado|cotação utilizada|valor na moeda/i.test((csv.texto || '').split(/\r?\n/)[0]), false, { continuar: true });
        const r2 = await filtrar(t, { agrupamento: 'Geral', detalhar: false, posicaoRetroativa: '21/10/2026' });
        const j2 = r2.api.json;
        t.guardar('geralRetro', { agrupamento: j2.agrupamento, qtd: (j2.duplicatas || []).length, totalGeral: j2.totalGeral, B: resumo(tituloNaApi(j2, '61-1/1')), C: resumo(tituloNaApi(j2, '62-1/1')) });
        t.confere('Geral: 200', r2.api.status, 200, { continuar: true });
        t.confere('Geral retro: B com 1 baixa até 21/10 (saldo 740)', (tituloNaApi(j2, '61-1/1') || {}).saldo, 740, { continuar: true });
        t.confere('Geral retro: C em aberto (saldo 1.000)', (tituloNaApi(j2, '62-1/1') || {}).saldo, 1000, { continuar: true });
        t.confere('Geral: sem moeda', !!j2.exibeMoedaIndexadora || (j2.totalMoeda || []).length > 0 || /saldo indexado/i.test(r2.texto), false, { continuar: true });
      },
    },
    {
      id: 'CT17', origem: 'Caso de Teste 17 - Recompor o Saldo Indexado após o estorno de uma das baixas do título', telas: ['Gestão de Títulos a Receber', 'Estorno'],
      titulo: 'Título B2 com a 2ª baixa (22/10) estornada, cotação 5,50',
      esperado: 'B2: saldoIndexado 825 (US$ 150 × 5,50), variacao +85 (260 + 825 − 1.000).',
      async executar(t) {
        const b = await titulo(t, { moedas: ['Dólar'], dataCotacao: '11/11/2026', detalhar: true, reabrir: true }, '64-1/1');
        t.guardar('B2', resumo(b)); t.guardar('baixas', b.baixas);
        t.confere('saldoIndexado', b.saldoIndexado, 825, { continuar: true });
        t.confere('variacao', b.variacao, 85, { continuar: true });
        t.confere('só a baixa ativa listada', (b.baixas || []).length, 1, { continuar: true });
      },
    },
    {
      id: 'CT18', origem: 'Caso de Teste 18 - Calcular o Saldo Indexado com cotação de mais de duas casas decimais', telas: ['Gestão de Títulos a Receber'],
      titulo: 'Cotação do Dólar 5,123456 em 26/10/2026 no título A',
      esperado: 'cotacaoUtilizada 5,123456 (tela 5,123456), saldoIndexado 1.024,69 (200 × 5,123456).',
      async executar(t) {
        const r = await filtrar(t, { moedas: ['Dólar'], dataCotacao: '26/10/2026', reabrir: true, expandir: true });
        const a = tituloNaApi(r.api.json, '60-1/1');
        t.guardar('A', resumo(a));
        t.confere('cotacaoUtilizada', a.cotacaoUtilizada, 5.123456, { continuar: true });
        t.confere('saldoIndexado', a.saldoIndexado, 1024.69, { continuar: true });
        t.confere('variacao', a.variacao, 24.69, { continuar: true });
        t.confere('tela 5,123456', r.texto.includes('5,123456'), true, { continuar: true });
        t.confere('tela 1.024,69', r.texto.includes('1.024,69'), true, { continuar: true });
      },
    },
    {
      id: 'CT19', origem: 'Caso de Teste 19 - Exibir os dados da moeda indexadora no agrupamento Geral', telas: ['Gestão de Títulos a Receber'],
      titulo: 'Agrupamento Geral com Dólar em 11/11/2026',
      esperado: 'Cada título com a linha da moeda; Total Geral 2.475 / +295 (1.650 / +210 de A, B, C + B2 825 / +85); Total por Moeda com o Dólar.',
      async executar(t) {
        const r = await filtrar(t, { moedas: ['Dólar'], dataCotacao: '11/11/2026', agrupamento: 'Geral', reabrir: true });
        const j = r.api.json;
        t.guardar('agrupamento', j.agrupamento); t.guardar('totalGeral', j.totalGeral); t.guardar('totalMoeda', j.totalMoeda);
        t.confere('agrupamento GERAL', j.agrupamento, 'GERAL', { continuar: true });
        t.confere('títulos com a linha da moeda', (j.duplicatas || []).every((d) => d.idMoeda && d.saldoIndexado != null), true, { continuar: true });
        t.confere('Total Geral', `${j.totalGeral.saldoIndexado}/${j.totalGeral.variacao}`, '2475/295', { continuar: true });
        t.confere('Total por Moeda: Dólar', (j.totalMoeda || []).map((x) => x.nomeMoeda).join(','), 'Dólar', { continuar: true });
        t.confere('tela: Saldo Indexado e Total por Moeda', /saldo indexado/i.test(r.texto) && /total por moeda/i.test(r.texto), true, { continuar: true });
      },
    },
  ],
};

// ---------- ajudantes ----------
const ap = require(require('path').join(require('os').homedir(), '.claude/plugins/cache/filt-qa-auto/filt-qa-auto/0.5.5/skills/teste-automatizado-filt/passos/financeiro/gestao-titulos-receber/_apoio.js'));
async function filtrar(t, a) {
  const r = await t.passos.financeiro.gestaoTitulosReceber.filtrarRelatorio({ emissao: D.periodoEmissao, pessoa: D.pessoa, agrupamento: 'Pessoa', ...a });
  if (a.moedas === undefined || a.dataCotacao !== '25/10/2026') {
    if (r.api.status !== 200) throw new Error(`relatório não gerado: status ${r.api.status} ${r.api.erro || ''} ${(r.toasts || []).join(' | ')} inválidos=${(r.invalidos || []).join(',')}`);
  }
  if (a.expandir && r.api.status === 200) {
    const { p, tela } = t;
    const tg = p.locator('.adjust-container [class*=toggler], .adjust-container .pi-chevron-right, .adjust-container .ph-caret-right');
    for (let i = 0; i < Math.min(await tg.count(), 20); i++) { await tg.nth(i).click().catch(() => {}); await tela.pronto(p, 300); }
    r.texto = (await p.locator('.adjust-container').first().innerText()).replace(/\s+/g, ' ');
  }
  return r;
}
async function titulo(t, a, numero) {
  const r = await filtrar(t, a);
  const x = tituloNaApi(r.api.json, numero);
  if (!x) throw new Error(`título ${numero} não veio no relatório`);
  return x;
}
function resumo(d) {
  if (!d) return null;
  const k = ['numeroDocumento', 'valorTotal', 'valorRecebido', 'saldo', 'nomeMoeda', 'valorNaMoeda', 'saldoNaMoeda', 'cotacaoEmissao', 'cotacaoUtilizada', 'valorRecebidoConvertido', 'saldoIndexado', 'variacao'];
  return Object.fromEntries(k.map((x) => [x, d[x]]));
}
