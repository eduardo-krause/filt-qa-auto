// NMTZ-12288 — Relatório de controle de empréstimo/financiamento (Relatórios » Financeiro » Empréstimo).
// Suíte reescrita a partir de resultados/ultimo.json (rodada 1) + progresso-2026-11-16.md. O cenário foi montado por preparo.js (pela tela);
// a suíte NÃO cria nem altera cenário, só lê (exceção: CT17 estorna uma baixa do F2b pelo passo estornarBaixaPorValor — uma vez só).
// Esperados vêm do Jira/progresso: não ajustar para o sistema passar.
// Rodar:  node <skill>/motor/executar.js suite.js --listar   |   --casos CT15
const D = {
  empresa: 'NIMITZ', filialA: 'FILIAL 02', filialB: 'FILT TESTE', // A = FILIAL 02 (2000, ID_FILIAL 2); B = FILT TESTE (1000, ID_FILIAL 1)
  idFilialA: 2, idFilialB: 1, codigoFilialB: '1000', codigoEstabB: '1000 - FILT TESTE', qtdFiliaisAtivas: 7,
  pessoa: 'RAQUEL TROMBETA', conta: '0079168-7', taxa: '1,00%', jurosBaixa: 10, // juros da baixa da parcela 1 do F2/F2b/F2c
  // empréstimos do cenário (EMPRESTIMO.ID_EMPRESTIMO): F2=42 F2b=43 F3=44 F2c=45 | S1/S2/S3=46/47/48 | E1=24 E4=27 E4b=41 E7A/B/C=36/37/39 | 9/10/A15=28/29/30 | E6-*=31..34
  doc: { F2: 'Q12288-F2', F2b: 'Q12288-F2b', F3: 'Q12288-F3', F2c: 'Q12288-F2c', E1: 'Q12288-E1', E4: 'Q12288-E4', E4b: 'Q12288-E4b',
    E7A: 'Q12288-E7A', E7B: 'Q12288-E7B', E7C: 'Q12288-E7C', S1: 'Q12288-S1', S2: 'Q12288-S2', S3: 'Q12288-S3',
    E6ANT: 'Q12288-E6-ANT', E6INI: 'Q12288-E6-INI', E6FIM: 'Q12288-E6-FIM', E6DEP: 'Q12288-E6-DEP', inexistente: 'NAO-EXISTE-12288' },
  // F2/F2b/F2c: 1.000,00 em 3 parcelas, total 1.100,00 (parcelas 366,66 / 366,66 / 366,68), emissão 01/10 (F2c: 23/10), filial A
  f2: { valor: 1000, total: 1100, parcelas: 3, emissao: '01/10/2026' },
  e4: { total: 134400 }, e4b: { total: 2039.52 }, // E4 (filial A, 20/10, quitado) e E4b (filial B, 22/10)
  baixaF2b: { id: 384, titulo: '18-1/3', totalPago: 376.66 }, // baixa da parcela 1 do F2b (a tela de Estorno lista o total pago, com juros)
  f3: { parcela: 366.66, juros: 5, multa: 2, desconto: 3, p2Baixas: [100, 50], p2Estornada: 20 }, // CT25 (E3/F3: baixas no banco)
  periodo: { ct06: ['10/09/2026', '20/09/2026'], ct07: ['01/08/2026', '03/08/2026'], ct08: ['05/12/2026', '20/12/2026'], ct13: ['20/10/2026', '23/10/2026'],
    ct11: ['01/01/2026', '31/12/2026'], ct12: '01/11/2026', ct14: '15/05/2026', ct20: ['01/10/2026', '13/11/2026'], ct22: '07/11/2026' },
  campos: ['Número Documento', 'Tipo Empréstimo', 'Situação', 'Pessoa', 'Conta Bancária', 'Data de Emissão', 'Valor do Empréstimo', 'Prazo', 'Vencimento', 'Taxa Mensal de Juros'],
  colunasTabela: ['Parcela', 'Amortização', 'Juros', 'Previsto', 'Realizado', 'Saldo', 'Total'],
};

const r2 = (x) => Math.round(x * 100) / 100;
const lista = (a) => a.join(' | ');
const brl = (n) => n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const R = (t) => t.passos.financeiro.relatorioEmprestimo;
const ROTA = '/financeiro/relatorios/emprestimo';
// distribui `total` em n parcelas: n-1 iguais (arredondadas) e a última com a diferença
const distribuir = (total, n) => { const p = r2(total / n); const v = Array(n).fill(p); v[n - 1] = r2(total - p * (n - 1)); return v; };
const cardDe = (tela, doc) => { const c = tela.cards.find((x) => x.numeroDocumento === doc); if (!c) throw new Error('card ' + doc + ' não está na aba (tem: ' + lista(tela.cards.map((x) => x.numeroDocumento)) + ')'); return c; };
const docs = (tela) => lista(tela.cards.map((c) => c.numeroDocumento));
const docsOrd = (tela) => lista(tela.cards.map((c) => c.numeroDocumento).sort());
const totalTxt = (g) => (g ? [g.previsto, g.realizado, g.saldoDevedor, g.contratos].join('|') : null);
// "Número Documento: X   Tipo Empréstimo: ..." do texto do PDF, na ordem em que aparecem (o número pode ter espaço: "TESTE NMTZ-12347")
const docsDoPdf = (texto) => [...texto.matchAll(/Número Documento:\s*(.*?)\s{2,}Tipo Empréstimo:/g)].map((m) => m[1].trim());
// filtro padrão da suíte: abre do zero, limpa e filtra
const consulta = (t, a) => R(t).filtrar({ abrir: true, limpar: true, ...a });

module.exports = {
  tarefa: 'NMTZ-12288',
  titulo: 'Relatório de controle de empréstimo/financiamento (Relatórios » Financeiro » Empréstimo)',
  at: { url: 'https://erp-homologacao-nmtz-12347.viasoftcloud.com.br', base: 'AT: nmtz-12347', demanda: 'NMTZ-12347' },
  dados: D,

  casos: [
    {
      id: 'CT01',
      titulo: 'Rotina Empréstimo entre Adiantamento e Fluxo de Caixa, abre para usuário sem acesso ao processo Empréstimos e fica verde ao reabrir o menu',
      origem: 'Caso de Teste 01 - Disponibilizar a rotina Empréstimo no menu Relatórios » Financeiro para todos os usuários',
      telas: ['Empréstimo (relatório)'],
      esperado: 'Menu Financeiro: ... Adiantamento, Empréstimo, Fluxo de Caixa ...; tela segue aberta e "Empréstimo" destacada em verde. Para o usuário de grupo sem acesso: o mesmo.',
      async executar(t) {
        t.anotar('CT01: a parte do usuário de grupo restrito (sem acesso ao processo Empréstimos) é MANUAL (grupo restrito autorizado pela Ana; restaurar no fim). Aqui só o usuário atual.');
        await t.tela.abrir(t.p, ROTA); await t.tela.pronto(t.p, 800);
        const m = await R(t).lerMenuRotinas();
        const i = m.rotinas.indexOf('Empréstimo');
        t.confere('Empréstimo logo depois de Adiantamento', m.rotinas[i - 1], 'Adiantamento');
        t.confere('Empréstimo logo antes de Fluxo de Caixa', m.rotinas[i + 1], 'Fluxo de Caixa');
        t.confere('rotina destacada', m.destacada, 'Empréstimo');
        t.confere('tela segue aberta depois de reabrir o menu', String(m.telaAindaAberta), 'true');
        t.confere('destaque verde', String(m.corDestaque === 'rgb(142, 194, 0)' && m.corNormal !== m.corDestaque), 'true');
      },
    },
    {
      id: 'CT02',
      titulo: 'Tela inicial com título Empréstimo, botão de filtro, "Nenhum Registro." e sem impressora nem Expandir/Retrair Todos',
      origem: 'Caso de Teste 02 - Exibir a tela inicial do relatório Empréstimo antes da primeira consulta',
      telas: ['Empréstimo (relatório)'],
      esperado: 'Título Empréstimo; botão de filtro; bloco Empréstimos com "Nenhum Registro."; sem ícone de impressora e sem botão Expandir Todos / Retrair Todos. Layout igual ao Adiantamento: conferência visual.',
      async executar(t) {
        t.anotar('CT02: layout igual ao Adiantamento é conferência visual (manual).');
        await t.tela.abrir(t.p, ROTA); await t.tela.pronto(t.p, 800);
        const tela = await R(t).lerTela();
        t.confere('título', tela.tituloPagina, 'Empréstimo'); // breadcrumb; "titulo" é o do bloco ("Empréstimos")
        t.confere('bloco Empréstimos', tela.titulo, 'Empréstimos');
        t.confere('botão de filtro', String(tela.botoes.filtro), 'true');
        t.confere('"Nenhum Registro."', String(tela.vazio), 'true');
        t.confere('sem impressora', String(tela.botoes.impressora), 'false');
        t.confere('sem Expandir/Retrair Todos', String(tela.botoes.alternarTodos), 'null');
      },
    },
    {
      id: 'CT03',
      titulo: 'Painel Filtros com Limpar e Filtrar; Pessoa e Número Documento seguem preenchidos depois de fechar pelo X, fora e Esc',
      origem: 'Caso de Teste 03 - Manter os dados informados ao fechar o painel lateral Filtros',
      telas: ['Empréstimo (relatório)'],
      esperado: 'Painel com os botões Limpar e Filtrar; após cada fechamento (X, clique fora, Esc) e reabertura, Pessoa e Número Documento continuam preenchidos.',
      async executar(t) {
        const P = R(t);
        await P.preencherFiltro({ abrir: true, limpar: true, pessoa: 'RAQUEL', pessoaOpcao: D.pessoa, documento: D.doc.F2 });
        const ini = await P.lerFiltros();
        t.confere('botões Limpar e Filtrar', String(ini.botoes.includes('Limpar') && ini.botoes.includes('Filtrar')), 'true');
        for (const como of ['x', 'fora', 'esc']) {
          const f = await P.fecharFiltro({ como });
          t.confere('painel fechou (' + como + ')', String(f.aberto), 'false');
          await P.abrirFiltro();
          const c = (await P.lerFiltros()).campos;
          t.confere('Pessoa mantida (' + como + ')', c.pessoa, D.pessoa);
          t.confere('Número Documento mantido (' + como + ')', c.documento, D.doc.F2);
        }
      },
    },
    {
      id: 'CT04',
      titulo: 'Filtrar sem Empresa, Estabelecimento e datas bloqueia com "Campo obrigatório"; datas só numéricas dd/mm/aaaa, calendário em português; final antes da inicial não consulta',
      origem: 'Caso de Teste 04 - Bloquear a consulta com os campos obrigatórios e o período de emissão inválidos',
      telas: ['Empréstimo (relatório)'],
      esperado: 'Com os quatro campos vazios: consulta bloqueada e os quatro em vermelho com a mensagem "Campo obrigatório"; datas aceitam só números dd/mm/aaaa, calendário em português; Emissão Final 05/01/2026 anterior à Inicial 10/01/2026 não consulta.',
      async executar(t) {
        const P = R(t); const { p } = t;
        await P.preencherFiltro({ abrir: true, limpar: true });
        // datas: só números e calendário em português
        const ini = p.locator('.p-sidebar:visible p-calendar#dataEmissaoInicial input').first();
        await ini.click(); await ini.press('Control+A'); await p.keyboard.type('ab/cd/efgh', { delay: 30 });
        const digitado = await ini.inputValue();
        t.confere('data aceita só números (digitado "ab/cd/efgh")', String(/^[\d/_ ]*$/.test(digitado)), 'true');
        await ini.press('Control+A'); await p.keyboard.press('Backspace');
        await ini.click(); await t.tela.pronto(p, 400);
        const cal = (await p.locator('.p-datepicker:visible').first().innerText().catch(() => '')).replace(/\s+/g, ' ');
        t.confere('calendário em português', String(/(janeiro|fevereiro|mar[çc]o|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)/i.test(cal) && /\b(dom|seg|ter|qua|qui|sex|s[áa]b)/i.test(cal)), 'true');
        await p.locator('.p-sidebar:visible h2.title').first().click(); await t.tela.pronto(p, 400);
        await P.abrirFiltro();
        // esvazia Empresa e Estabelecimento (ao remover a Empresa o Estabelecimento já pode ficar vazio: tolera)
        await P.removerChip({ campo: 'empresa', nome: D.empresa });
        let c = (await P.lerFiltros()).campos;
        if (c.estabelecimento.includes(D.filialA)) await P.removerChip({ campo: 'estabelecimento', nome: D.filialA });
        c = (await P.lerFiltros()).campos;
        t.confere('Empresa e Estabelecimento vazios', lista(c.empresa) + '/' + lista(c.estabelecimento), '/');
        t.confere('datas vazias', c.inicial + '|' + c.final, '|');
        const r = await P.filtrar({ abrir: false });
        t.confere('consulta bloqueada (nenhuma chamada)', String(r.requisicao === null && r.api === null), 'true');
        const msgDe = (re) => lista(r.obrigatorios.filter((o) => re.test(o.campo || '')).flatMap((o) => o.mensagens));
        t.anotar('CT04 obrigatórios na tela: ' + JSON.stringify(r.obrigatorios));
        for (const [nome, re] of [['Empresa', /^Empresa/], ['Estabelecimento', /^Estabelecimento/], ['Emissão Inicial', /Inicial/], ['Emissão Final', /Final/]]) {
          t.confere(nome + ' em vermelho com "Campo obrigatório"', msgDe(re), /^Campo obrigat[óo]rio$/, { continuar: true });
        }
        // final anterior à inicial: não consulta
        const r2b = await R(t).filtrar({ abrir: false, empresas: [D.empresa], estabelecimentos: [D.filialA], inicial: '10/01/2026', final: '05/01/2026' });
        t.confere('Emissão Final 05/01/2026 antes da Inicial 10/01/2026: não consulta', String(r2b.requisicao === null && r2b.api === null), 'true');
      },
    },
    {
      id: 'CT05',
      titulo: 'Empresa e Estabelecimento vêm com a empresa/filial logadas; Adicionar Todos seleciona todos; remover tira só o item removido',
      origem: 'Caso de Teste 05 - Selecionar Empresa e Estabelecimento com seleção múltipla e Adicionar Todos',
      telas: ['Empréstimo (relatório)'],
      esperado: 'Ao abrir: Empresa NIMITZ e Estabelecimento FILIAL 02. Adicionar Todos: todas as empresas (1, NIMITZ — só existe uma) e todas as filiais ativas; remover um item tira só ele.',
      async executar(t) {
        const P = R(t);
        await P.preencherFiltro({ abrir: true, limpar: true }); // Limpar mantém Empresa/Estabelecimento logados
        const ini = (await P.lerFiltros()).campos;
        t.confere('Empresa logada', lista(ini.empresa), D.empresa);
        t.confere('Estabelecimento logado', lista(ini.estabelecimento), D.filialA);
        const c = (await P.preencherFiltro({ abrir: false, empresas: 'todas', estabelecimentos: 'todos' })).campos.campos;
        t.confere('Adicionar Todos em Empresa não repete a empresa', lista(c.empresa), D.empresa, { continuar: true });
        t.confere('Adicionar Todos em Estabelecimento: todas as filiais', String(c.estabelecimento.length), String(D.qtdFiliaisAtivas));
        const alvo = D.filialB;
        const depois = (await P.removerChip({ campo: 'estabelecimento', nome: alvo })).chips;
        t.confere('remover estabelecimento tira só ele', String(depois.length), String(D.qtdFiliaisAtivas - 1));
        t.confere('o removido saiu', String(depois.includes(alvo)), 'false');
      },
    },
    {
      id: 'CT06',
      titulo: 'Período inclui as datas inicial e final e exclui o dia anterior/seguinte; Pessoa, Conta, parte do Número Documento e inexistente',
      origem: 'Caso de Teste 06 - Restringir o resultado pelos filtros de emissão, Pessoa, Conta Bancária e Número Documento',
      telas: ['Empréstimo (relatório)'],
      esperado: '10/09 a 20/09/2026: INI (10/09) e FIM (20/09) entram; ANT (09/09) e DEP (21/09) não. Pessoa DANTE → só INI; Conta 2222-2 → só INI; "E6-F" → só FIM; documento inexistente → Nenhum Registro.',
      async executar(t) {
        const base = { inicial: D.periodo.ct06[0], final: D.periodo.ct06[1], estabelecimentos: [D.filialA] };
        let r = await consulta(t, base);
        t.confere('período 10/09–20/09 (datas inicial e final incluídas)', docsOrd(r.tela), lista([D.doc.E6FIM, D.doc.E6INI].sort()));
        r = await consulta(t, { ...base, pessoa: 'DANTE', pessoaOpcao: 'DANTE FELIPE' });
        t.confere('Pessoa DANTE', docs(r.tela), D.doc.E6INI);
        r = await consulta(t, { ...base, conta: '2222-2', contaOpcao: '2222-2' });
        t.confere('Conta Bancária 2222-2', docs(r.tela), D.doc.E6INI);
        r = await consulta(t, { ...base, documento: 'E6-F' });
        t.confere('parte do Número Documento "E6-F"', docs(r.tela), D.doc.E6FIM);
        r = await consulta(t, { ...base, documento: D.doc.inexistente });
        t.confere('Número Documento inexistente: Nenhum Registro.', String(r.tela.vazio), 'true');
      },
    },
    {
      id: 'CT07',
      titulo: 'Situações: inicia vazio; Aberto, Duplicata(s) Vencida(s), Quitado, Aberto+Quitado e nenhuma',
      origem: 'Caso de Teste 07 - Filtrar os empréstimos pelo campo Situações',
      telas: ['Empréstimo (relatório)'],
      esperado: 'Janela 01/08 a 03/08/2026 (S1 Aberto, S2 com parcela vencida, S3 Quitado): Aberto → S1; Duplicata(s) Vencida(s) → S2; Quitado → S3; Aberto+Quitado → S1 e S3; sem opção → S1, S2 e S3.',
      async executar(t) {
        const P = R(t);
        await P.preencherFiltro({ abrir: true, limpar: true });
        const f = await P.lerFiltros({ opcoesSituacao: true });
        t.confere('Situações inicia sem opção selecionada', String(f.campos.situacoes.length), '0');
        t.confere('opções de Situações', lista(f.opcoesSituacao), /Aberto.*Duplicata\(s\) Vencida\(s\).*Quitado/);
        const base = { inicial: D.periodo.ct07[0], final: D.periodo.ct07[1], estabelecimentos: [D.filialA] };
        const por = async (situacoes) => docs((await consulta(t, { ...base, situacoes })).tela);
        t.confere('Aberto', await por(['Aberto']), D.doc.S1);
        t.confere('Duplicata(s) Vencida(s)', await por(['Duplicata(s) Vencida(s)']), D.doc.S2);
        t.confere('Quitado', await por(['Quitado']), D.doc.S3);
        t.confere('Aberto e Quitado', await por(['Aberto', 'Quitado']), lista([D.doc.S1, D.doc.S3]));
        t.confere('sem nenhuma opção', await por([]), lista([D.doc.S1, D.doc.S2, D.doc.S3]));
      },
    },
    {
      id: 'CT08',
      titulo: 'Ordenar por: Documento (padrão) 9, 10, A15; Data de Emissão, Pessoa e Vencimento crescentes',
      origem: 'Caso de Teste 08 - Ordenar os empréstimos conforme o campo Ordenar por',
      telas: ['Empréstimo (relatório)'],
      esperado: 'Janela 05/12 a 20/12/2026: Documento 9, 10, A15; Data de Emissão 10 (05/12), A15 (12/12), 9 (20/12); Pessoa A15 (DANTE), 9 (MICHEL), 10 (VMS); Vencimento 9 (30/12/26), A15 (10/02/27), 10 (04/04/27).',
      async executar(t) {
        const P = R(t);
        await P.preencherFiltro({ abrir: true, limpar: true });
        t.confere('Ordenar por inicia em Documento', (await P.lerFiltros()).campos.ordenarPor, 'Documento');
        const base = { inicial: D.periodo.ct08[0], final: D.periodo.ct08[1], estabelecimentos: [D.filialA] };
        const por = async (ordenarPor) => docs((await consulta(t, { ...base, ordenarPor })).tela);
        t.confere('Documento', await por('Documento'), '9 | 10 | A15');
        t.confere('Data de Emissão', await por('Data de Emissão'), '10 | A15 | 9');
        t.confere('Pessoa', await por('Pessoa'), 'A15 | 9 | 10');
        t.confere('Vencimento', await por('Vencimento'), '9 | A15 | 10');
      },
    },
    {
      id: 'CT09',
      titulo: 'Limpar volta os campos ao inicial e a tela a "Nenhum Registro." sem impressora nem Expandir/Retrair Todos',
      origem: 'Caso de Teste 09 - Limpar os filtros retornando a tela ao estado inicial',
      telas: ['Empréstimo (relatório)'],
      esperado: 'Depois do Limpar: campos nos valores iniciais; bloco Empréstimos com "Nenhum Registro."; sem impressora e sem Expandir/Retrair Todos.',
      async executar(t) {
        const P = R(t);
        const r = await consulta(t, { inicial: D.periodo.ct13[0], final: D.periodo.ct13[1], estabelecimentos: [D.filialA], situacoes: ['Quitado'], ordenarPor: 'Pessoa' });
        t.confere('havia resultado antes do Limpar', String(!r.tela.vazio && r.tela.cards.length > 0), 'true');
        await P.abrirFiltro();
        await P.preencherFiltro({ abrir: false, limpar: true });
        const c = (await P.lerFiltros()).campos;
        t.confere('datas vazias', c.inicial + '|' + c.final, '|');
        t.confere('Situações vazio', String(c.situacoes.length), '0');
        t.confere('Ordenar por Documento', c.ordenarPor, 'Documento');
        t.confere('Pessoa/Conta/Número Documento vazios', [c.pessoa, c.conta, c.documento].join('|'), '||');
        await P.fecharFiltro({ como: 'x' });
        const tela = await P.lerTela();
        t.confere('"Nenhum Registro."', String(tela.vazio), 'true', { continuar: true });
        t.confere('sem impressora', String(tela.botoes.impressora), 'false', { continuar: true });
        t.confere('sem Expandir/Retrair Todos', String(tela.botoes.alternarTodos), 'null', { continuar: true });
      },
    },
    {
      id: 'CT10',
      titulo: 'Último filtro (Pessoa, Número Documento, Ordenar por Pessoa) volta preenchido depois de sair da tela e retornar',
      origem: 'Caso de Teste 10 - Restaurar o último filtro utilizado ao reabrir a tela',
      telas: ['Empréstimo (relatório)'],
      esperado: 'Depois de sair e voltar, o painel Filtros traz a Pessoa, o Número Documento e Ordenar por Pessoa do último filtro aplicado.',
      async executar(t) {
        const P = R(t);
        await consulta(t, { inicial: '01/10/2026', final: '31/10/2026', estabelecimentos: [D.filialA], pessoa: 'RAQUEL', pessoaOpcao: D.pessoa, documento: D.doc.F2, ordenarPor: 'Pessoa' });
        await t.tela.abrir(t.p, '/home'); await t.tela.pronto(t.p, 800);
        await t.tela.abrir(t.p, ROTA); await t.tela.pronto(t.p, 800);
        await P.abrirFiltro(); // reabre a rota do relatório e o painel
        const c = (await P.lerFiltros()).campos;
        t.confere('Pessoa restaurada', c.pessoa, D.pessoa);
        t.confere('Número Documento restaurado', c.documento, D.doc.F2);
        t.confere('Ordenar por restaurado', c.ordenarPor, 'Pessoa');
      },
    },
    {
      id: 'CT11',
      titulo: 'Uma aba por estabelecimento, cada uma só com os seus empréstimos; a lista do estabelecimento com muitos empréstimos rola no bloco',
      origem: 'Caso de Teste 11 - Agrupar os empréstimos em abas por estabelecimento',
      telas: ['Empréstimo (relatório)'],
      esperado: 'Filtro com FILIAL 02 e FILT TESTE no ano de 2026: duas abas; cada aba com exatamente os empréstimos da filial (conferido no banco); a aba FILT TESTE (mais de 15 empréstimos) rola dentro do bloco.',
      async executar(t) {
        const [ini, fim] = D.periodo.ct11; const iso = (d) => d.split('/').reverse().join('-');
        const r = await consulta(t, { inicial: ini, final: fim, estabelecimentos: [D.filialA, D.filialB] });
        t.confere('uma aba por estabelecimento', lista([...r.tela.abas].sort()), lista([D.filialA, D.filialB].sort()));
        const doBanco = async (idFilial) => lista((await t.banco.consultar(
          'select e.NUMERO_DOCUMENTO d from EMPRESTIMO e join LANCAMENTO l on l.ID_LANCAMENTO = e.ID_LANCAMENTO where l.ID_FILIAL = ? and l.DATA_DOCUMENTO_ORIGEM between ? and ?',
          [idFilial, iso(ini), iso(fim)])).map((x) => String(x.d).trim()).sort());
        const A = await R(t).trocarAba({ nome: D.filialA });
        t.confere('aba ' + D.filialA + ': só os empréstimos dela', docsOrd(A), await doBanco(D.idFilialA));
        const B = await R(t).trocarAba({ nome: D.filialB });
        t.confere('aba ' + D.filialB + ': só os empréstimos dela', docsOrd(B), await doBanco(D.idFilialB));
        t.confere('mais de uma tela de empréstimos na aba ' + D.filialB, String(B.cards.length > 15), 'true');
        t.confere('a lista rola dentro do bloco Empréstimos', String(B.rolagemNoBloco), 'true');
      },
    },
    {
      id: 'CT12',
      titulo: 'Card fechado com os 8 campos, conta no formato número - banco, tipo Captado/Concedido e Valor e Situação iguais à tela de Empréstimos',
      origem: 'Caso de Teste 12 - Exibir o resumo de cada empréstimo no card fechado',
      telas: ['Empréstimo (relatório)', 'Empréstimos'],
      esperado: 'Janela 01/11/2026 na FILT TESTE (Captado com provisão #15, Captado sem provisão #16/#12/#21, Concedido #14): cada card com os 8 campos sem sobreposição; Conta "0079168-7 - Banco ..."; Tipo conforme cadastro; Valor e Situação iguais aos da tela Empréstimos.',
      async executar(t) {
        const dia = D.periodo.ct12;
        const r = await consulta(t, { inicial: dia, final: dia, estabelecimentos: [D.filialB] });
        const tela = r.tela;
        t.confere('empréstimos do dia 01/11 na FILT TESTE', docsOrd(tela), lista(['111203', '131101', '131102', '131103', '131105']));
        await t.passos.geral.estabelecimento.trocar({ codigo: '2000' }); // garante a filial original do usuário (FILIAL 02) antes de ler
        t.anotar('CT12: a leitura da tela Empréstimos (lerListagem) loga na filial ' + D.codigoFilialB + ' e depois volta para a filial original (muda a filial do usuário durante o caso).');
        const l = await t.passos.financeiro.emprestimo.lerListagem({ filial: D.codigoFilialB, documentos: tela.cards.map((c) => c.numeroDocumento) });
        for (const c of tela.cards) {
          const rot = c.numeroDocumento;
          t.confere(rot + ': 8 campos preenchidos', String([c.numeroDocumento, c.contaBancaria, c.tipo, c.valor, c.previsto, c.realizado, c.saldoDevedor, c.situacao].every((x) => x !== null && x !== undefined && x !== '')), 'true');
          t.confere(rot + ': sem sobreposição', String(c.sobreposto), 'false');
          t.confere(rot + ': conta "número - banco"', c.contaBancaria, new RegExp('^' + D.conta + ' - \\S'));
          t.confere(rot + ': tipo Captado/Concedido', c.tipo, /^(Captado|Concedido)$/);
          const linhas = l.linhas.filter((x) => x.documento === rot && x.emissao === dia);
          t.confere(rot + ': uma linha na tela Empréstimos (emissão ' + dia + ')', String(linhas.length), '1');
          t.confere(rot + ': Valor igual ao da tela Empréstimos', String(c.valor), String(linhas[0].valor));
          t.confere(rot + ': Situação igual à da tela Empréstimos', c.situacao, linhas[0].situacao);
          t.confere(rot + ': Tipo igual ao da tela Empréstimos', c.tipo, linhas[0].tipo, { continuar: true });
        }
      },
    },
    {
      id: 'CT13',
      titulo: 'Cards iniciam fechados; clique expande só o card; botão alterna entre Expandir Todos e Retrair Todos',
      origem: 'Caso de Teste 13 - Expandir e retrair os cards individualmente e pelo botão Expandir Todos / Retrair Todos',
      telas: ['Empréstimo (relatório)'],
      esperado: 'Dois cards (E4 e F2c): iniciam fechados com "Expandir Todos"; expandir um não mexe no outro; com os dois abertos o botão vira "Retrair Todos"; ao recolher os dois volta "Expandir Todos"; Expandir Todos abre tudo e Retrair Todos fecha tudo.',
      async executar(t) {
        const P = R(t); const [a, b] = [D.doc.E4, D.doc.F2c];
        const exp = (tela) => [cardDe(tela, a).expandido, cardDe(tela, b).expandido];
        const r = await consulta(t, { inicial: D.periodo.ct13[0], final: D.periodo.ct13[1], estabelecimentos: [D.filialA] });
        t.confere('dois empréstimos', docs(r.tela), lista([a, b]));
        t.confere('iniciam fechados', String(exp(r.tela).every((x) => !x)), 'true');
        t.confere('botão inicial', r.tela.botoes.alternarTodos, 'Expandir Todos');
        let tl = await P.alternarCard({ documento: a });
        t.confere('expande só o ' + a, exp(tl).join('|'), 'true|false');
        tl = await P.alternarCard({ documento: b });
        t.confere('os dois expandidos', String(exp(tl).every((x) => x)), 'true');
        t.confere('botão passa a Retrair Todos', tl.botoes.alternarTodos, 'Retrair Todos');
        tl = await P.alternarCard({ documento: a }); tl = await P.alternarCard({ documento: b });
        t.confere('os dois recolhidos', String(exp(tl).every((x) => !x)), 'true');
        t.confere('botão volta a Expandir Todos', tl.botoes.alternarTodos, 'Expandir Todos');
        tl = await P.alternarTodos();
        t.confere('Expandir Todos abre todos', String(exp(tl).every((x) => x)), 'true');
        t.confere('botão Retrair Todos', tl.botoes.alternarTodos, 'Retrair Todos');
        tl = await P.alternarTodos();
        t.confere('Retrair Todos fecha todos', String(exp(tl).every((x) => !x)), 'true');
        t.confere('botão Expandir Todos', tl.botoes.alternarTodos, 'Expandir Todos');
      },
    },
    {
      id: 'CT14',
      titulo: 'Ficha com Pessoa, Data de Emissão, Prazo 84 meses, Vencimento e Taxa Mensal de Juros (data adaptada: 15/05/2026 → 15/05/2033)',
      origem: 'Caso de Teste 14 - Exibir os dados do contrato na ficha do empréstimo',
      telas: ['Empréstimo (relatório)'],
      esperado: 'Empréstimo Q12288-E1 (emissão 15/05/2026, última parcela 15/05/2033): Pessoa RAQUEL TROMBETA; Emissão 15/05/2026; Prazo 84 meses; Vencimento 15/05/2033; Taxa = cadastrada (1,00%). OBS: o Jira usa 15/05/2022 → 15/05/2029, mas o período contábil 05/2022 está fechado (tela bloqueia).',
      async executar(t) {
        t.anotar('CT14: data ADAPTADA (Jira: 15/05/2022 → 15/05/2029; período contábil 05/2022 fechado) — mesma regra, 84 meses; levar à PO.');
        await consulta(t, { inicial: D.periodo.ct14, final: D.periodo.ct14, estabelecimentos: [D.filialB], documento: D.doc.E1 });
        const f = cardDe(await R(t).lerTela({ expandir: true }), D.doc.E1).ficha;
        t.confere('Pessoa', f.pessoa, D.pessoa);
        t.confere('Data de Emissão', f.dataEmissao, D.periodo.ct14);
        t.confere('Prazo', f.prazo, /^84 meses$/);
        t.confere('Vencimento (última parcela)', f.vencimento, '15/05/2033');
        t.confere('Taxa Mensal de Juros igual à cadastrada', f.taxa, D.taxa);
      },
    },
    {
      id: 'CT15',
      titulo: 'Tabela de parcelas: Amortização 333,33/333,33/333,34, Juros 33,33/33,33/33,34, Previsto 366,66/366,66/366,68, Realizado 376,66/0/0, Saldo 0/366,66/366,68',
      origem: 'Caso de Teste 15 - Calcular as colunas da tabela de parcelas da ficha',
      telas: ['Empréstimo (relatório)'],
      esperado: 'Empréstimo Captado de 1.000,00 em 3 parcelas, total 1.100,00, parcela 1 baixada com juros 10,00: colunas Parcela, Vencimento, Amortização, Juros, Previsto, Realizado, Saldo; parcela 1/3, 2/3, 3/3; Amortização 333,33/333,33/333,34; Juros 33,33/33,33/33,34; Previsto 366,66/366,66/366,68; Realizado 376,66/0,00/0,00; Saldo 0,00/366,66/366,68.',
      async executar(t) {
        const { valor, total, parcelas: n, emissao } = D.f2;
        const amort = distribuir(valor, n); const juros = distribuir(total - valor, n);
        const prev = amort.map((a, i) => r2(a + juros[i]));
        const real = prev.map((p, i) => (i === 0 ? r2(p + D.jurosBaixa) : 0));
        const saldo = prev.map((p, i) => (i === 0 ? 0 : p));
        await consulta(t, { inicial: emissao, final: emissao, estabelecimentos: [D.filialA], documento: D.doc.F2 });
        const c = cardDe(await R(t).lerTela({ expandir: true }), D.doc.F2);
        const col = (k) => lista(c.ficha.parcelas.map((x) => x[k]));
        t.confere('colunas', lista(c.ficha.cabecalho || []), 'Parcela | Vencimento | Amortização | Juros | Previsto | Realizado | Saldo');
        t.confere('coluna Parcela', col('parcela'), lista(Array.from({ length: n }, (_, i) => (i + 1) + '/' + n)));
        t.confere('Amortização', col('amortizacao'), lista(amort));
        t.confere('Juros', col('juros'), lista(juros));
        t.confere('Previsto', col('previsto'), lista(prev));
        t.confere('Realizado', col('realizado'), lista(real));
        t.confere('Saldo', col('saldo'), lista(saldo));
        const cel = await t.p.locator('app-relatorio-abas .p-tabview-panel:visible div.card-emprestimo tbody tr').allInnerTexts();
        t.confere('valores sem o símbolo R$ na tabela', String(cel.some((x) => x.includes('R$'))), 'false');
      },
    },
    {
      id: 'CT16',
      titulo: 'Linha Total (1.000,00 / 100,00 / 1.100,00 / 376,66 / 733,34) igual ao card fechado',
      origem: 'Caso de Teste 16 - Somar as colunas na linha Total da ficha e conferir com o card fechado',
      telas: ['Empréstimo (relatório)'],
      esperado: 'Linha Total: Amortização 1.000,00, Juros 100,00, Previsto 1.100,00, Realizado 376,66, Saldo 733,34; card fechado: Previsto 1.100,00, Realizado 376,66, Saldo devedor 733,34.',
      async executar(t) {
        const { valor, total, parcelas: n, emissao } = D.f2;
        const real = r2(distribuir(valor, n)[0] + distribuir(total - valor, n)[0] + D.jurosBaixa); // parcela 1 + juros da baixa
        const saldo = r2(total - (distribuir(valor, n)[0] + distribuir(total - valor, n)[0])); // saldo = parcelas em aberto (2 e 3), sem os juros da baixa
        await consulta(t, { inicial: emissao, final: emissao, estabelecimentos: [D.filialA], documento: D.doc.F2 });
        const c = cardDe(await R(t).lerTela({ expandir: true }), D.doc.F2);
        const T = c.ficha.total;
        t.confere('Total Amortização', String(T.amortizacao), String(valor));
        t.confere('Total Juros', String(T.juros), String(r2(total - valor)));
        t.confere('Total Previsto', String(T.previsto), String(total));
        t.confere('Total Realizado', String(T.realizado), String(real));
        t.confere('Total Saldo', String(T.saldo), String(saldo));
        t.confere('card: Previsto', String(c.previsto), String(total));
        t.confere('card: Realizado', String(c.realizado), String(real));
        t.confere('card: Saldo devedor', String(c.saldoDevedor), String(saldo));
        t.confere('soma da Amortização = Valor do Empréstimo', String(r2(c.ficha.parcelas.reduce((s, x) => s + x.amortizacao, 0))), String(c.valor));
        t.confere('soma dos Juros = Total a pagar − Valor', String(r2(c.ficha.parcelas.reduce((s, x) => s + x.juros, 0))), String(r2(total - c.valor)));
      },
    },
    {
      id: 'CT17',
      titulo: 'Depois de estornar a baixa da parcela 1, Realizado 0,00 e Saldo 366,66 (card: Saldo devedor 1.100,00)',
      origem: 'Caso de Teste 17 - Zerar o Realizado da parcela após o estorno da baixa',
      telas: ['Empréstimo (relatório)', 'Estorno'],
      esperado: 'Estornada a baixa da parcela 1: parcela 1 com Realizado 0,00 e Saldo 366,66; Total Realizado 0,00 e Saldo 1.100,00; card fechado Realizado 0,00 e Saldo devedor 1.100,00.',
      async executar(t) {
        const { total, emissao } = D.f2; const prev1 = distribuir(D.f2.valor, D.f2.parcelas)[0] + distribuir(total - D.f2.valor, D.f2.parcelas)[0];
        const filtro = { inicial: emissao, final: emissao, estabelecimentos: [D.filialA], documento: D.doc.F2b };
        await consulta(t, filtro);
        const antes = cardDe(await R(t).lerTela({ expandir: true }), D.doc.F2b);
        t.confere('antes do estorno: Realizado ' + brl(r2(prev1 + D.jurosBaixa)), String(antes.realizado), String(r2(prev1 + D.jurosBaixa)));
        // a tela de Estorno lista o total pago da baixa (parcela + juros), não só a parcela
        await t.passos.financeiro.estorno.estornarBaixaPorValor({ pessoa: D.pessoa, titulo: D.baixaF2b.titulo, valor: D.baixaF2b.totalPago, tipo: 'pagar', baixaId: D.baixaF2b.id });
        await consulta(t, filtro);
        const c = cardDe(await R(t).lerTela({ expandir: true }), D.doc.F2b);
        const p1 = c.ficha.parcelas[0]; const T = c.ficha.total;
        t.confere('parcela 1: Realizado 0,00', String(p1.realizado), '0');
        t.confere('parcela 1: Saldo 366,66', String(p1.saldo), String(r2(prev1)));
        t.confere('Total Realizado 0,00', String(T.realizado), '0');
        t.confere('Total Saldo 1.100,00', String(T.saldo), String(total));
        t.confere('card: Realizado 0,00', String(c.realizado), '0');
        t.confere('card: Saldo devedor 1.100,00', String(c.saldoDevedor), String(total));
      },
    },
    {
      id: 'CT18',
      titulo: 'Total Geral por aba soma só os empréstimos da aba; não muda ao expandir/recolher; recalcula com Situação Quitado',
      origem: 'Caso de Teste 18 - Exibir o Total Geral da aba com a soma dos empréstimos listados',
      telas: ['Empréstimo (relatório)'],
      esperado: 'Janela 20/10 a 23/10/2026: aba FILIAL 02 (E4 quitado 134.400 + F2c 1.100): Total Geral Previsto 135.500,00, Realizado 134.776,66, Saldo devedor 733,34, Contratos 2; aba FILT TESTE (só E4b): Previsto 2.039,52, Realizado 0,00, Saldo 2.039,52, Contratos 1. Com Situação Quitado: aba FILIAL 02 = 134.400,00 / 134.400,00 / 0,00 / 1.',
      async executar(t) {
        const P = R(t); const { total, valor, parcelas: n } = D.f2;
        const realF2c = r2(distribuir(valor, n)[0] + distribuir(total - valor, n)[0] + D.jurosBaixa);
        const totA = [r2(D.e4.total + total), r2(D.e4.total + realF2c), r2(total - (distribuir(valor, n)[0] + distribuir(total - valor, n)[0])), 2].join('|');
        const totB = [D.e4b.total, 0, D.e4b.total, 1].join('|');
        const totQ = [D.e4.total, D.e4.total, 0, 1].join('|');
        const base = { inicial: D.periodo.ct13[0], final: D.periodo.ct13[1], estabelecimentos: [D.filialA, D.filialB] };
        await consulta(t, base);
        let tl = await P.trocarAba({ nome: D.filialA });
        t.confere('aba ' + D.filialA + ': empréstimos', docsOrd(tl), lista([D.doc.E4, D.doc.F2c].sort()));
        t.confere('aba ' + D.filialA + ': Total Geral', totalTxt(tl.totalGeral), totA);
        tl = await P.alternarTodos();
        t.confere('Total Geral da aba A não muda ao expandir', totalTxt(tl.totalGeral), totA);
        tl = await P.alternarTodos();
        t.confere('Total Geral da aba A não muda ao recolher', totalTxt(tl.totalGeral), totA);
        tl = await P.trocarAba({ nome: D.filialB });
        t.confere('aba ' + D.filialB + ': empréstimos', docs(tl), D.doc.E4b);
        t.confere('aba ' + D.filialB + ': Total Geral soma só a aba B', totalTxt(tl.totalGeral), totB, { continuar: true });
        await consulta(t, { ...base, situacoes: ['Quitado'] });
        tl = await P.trocarAba({ nome: D.filialA });
        t.confere('Quitado: aba ' + D.filialA + ' só o E4', docs(tl), D.doc.E4);
        t.confere('Quitado: Total Geral da aba A', totalTxt(tl.totalGeral), totQ, { continuar: true });
      },
    },
    {
      id: 'CT19',
      titulo: 'Impressora ao lado do filtro com Download em PDF e Download em CSV só quando há resultado',
      origem: 'Caso de Teste 19 - Exibir o ícone de impressora com as opções de download somente quando houver resultado',
      telas: ['Empréstimo (relatório)'],
      esperado: 'Com resultado: ícone de impressora e as opções "Download em PDF" e "Download em CSV"; sem resultado: sem ícone.',
      async executar(t) {
        const base = { inicial: D.periodo.ct13[0], final: D.periodo.ct13[1], estabelecimentos: [D.filialA] };
        let r = await consulta(t, base);
        t.confere('com resultado: impressora visível', String(r.tela.botoes.impressora), 'true');
        const pdf = await R(t).baixarPdf();
        t.confere('opções do menu', lista(pdf.opcoes), 'Download em PDF | Download em CSV');
        r = await consulta(t, { ...base, documento: D.doc.inexistente });
        t.confere('sem resultado: "Nenhum Registro."', String(r.tela.vazio), 'true');
        t.confere('sem resultado: sem impressora', String(r.tela.botoes.impressora), 'false');
      },
    },
    {
      id: 'CT20',
      titulo: 'PDF da aba aberta (cards recolhidos), na ordem da tela por Data de Emissão; trocar de aba muda o PDF',
      origem: 'Caso de Teste 20 - Gerar o PDF com os empréstimos da aba aberta na ordem da tela',
      telas: ['Empréstimo (relatório)'],
      esperado: 'PDF da aba FILIAL 02 com todos os empréstimos da aba, na ordem da tela, mesmo com os cards recolhidos; PDF da aba FILT TESTE só com os da FILT TESTE; cada empréstimo com os 10 campos, tabela de parcelas e Total; valores e nomes iguais à tela.',
      async executar(t) {
        t.anotar('CT20: conferência visual do PDF (layout) fica manual; aqui só o texto extraído (pdftotext -layout).');
        const P = R(t);
        const r = await consulta(t, { inicial: D.periodo.ct20[0], final: D.periodo.ct20[1], estabelecimentos: [D.filialA, D.filialB], ordenarPor: 'Data de Emissão' });
        const A = await P.trocarAba({ nome: D.filialA });
        t.confere('cards da aba A recolhidos', String(A.cards.every((c) => !c.expandido)), 'true');
        const pdfA = await P.baixarPdf();
        const B = await P.trocarAba({ nome: D.filialB });
        const pdfB = await P.baixarPdf({ nome: 'RelatorioEmprestimos_' + D.filialB + '_ct20.pdf' });
        const seqA = docsDoPdf(pdfA.texto); const seqB = docsDoPdf(pdfB.texto);
        const telaA = A.cards.map((c) => c.numeroDocumento); const telaB = B.cards.map((c) => c.numeroDocumento);
        // a ordem vem da sequência dos "Número Documento:" no PDF (indexOf erra com documentos repetidos/prefixos como 131102)
        t.confere('PDF A: todos os empréstimos da aba', String(telaA.every((d) => seqA.includes(d)) && seqA.length === telaA.length), 'true');
        t.confere('PDF A: na ordem da tela', lista(seqA), lista(telaA));
        t.confere('PDF A não traz empréstimo da aba B que não existe na A', String(telaB.filter((d) => !telaA.includes(d)).some((d) => seqA.includes(d))), 'false');
        for (const campo of D.campos.concat(D.colunasTabela)) t.confere('PDF A: campo "' + campo + '"', String(pdfA.texto.includes(campo)), 'true');
        t.confere('PDF B (aba ' + D.filialB + '): todos os da aba, na ordem da tela', String(lista(seqB) === lista(telaB)), 'true', { continuar: true });
        t.confere('PDF B não traz empréstimo da aba A que não existe na B', String(telaA.filter((d) => !telaB.includes(d)).some((d) => seqB.includes(d))), 'false', { continuar: true });
        t.confere('trocar de aba muda o PDF', String(lista(seqA) !== lista(seqB)), 'true');
      },
    },
    {
      id: 'CT21',
      titulo: 'PDF multipágina: cabeçalho só na 1ª página, Total Geral no fim igual ao da aba e rodapé com data/hora, usuário e página',
      origem: 'Caso de Teste 21 - Exibir o cabeçalho, o Total Geral e o rodapé do PDF',
      telas: ['Empréstimo (relatório)'],
      esperado: 'PDF da FILT TESTE (mais de uma página): 1ª página com logotipo FILT, código e razão social do estabelecimento, endereço e CNPJ; título "Relatório de empréstimos" e linha "Estabelecimento"; páginas seguintes sem cabeçalho; Total Geral ao final igual ao da aba; rodapé com data/hora de emissão, usuário e página.',
      async executar(t) {
        t.anotar('CT21: o logotipo FILT e o layout são conferência visual (manual); aqui só o texto do PDF.');
        await consulta(t, { inicial: D.periodo.ct11[0], final: D.periodo.ct11[1], estabelecimentos: [D.filialB] });
        const tela = await R(t).lerTela();
        const pdf = await R(t).baixarPdf();
        const p1 = pdf.textoPorPagina[0]; const resto = pdf.textoPorPagina.slice(1).join('\n');
        const tem = (txt, re) => String(re.test(txt));
        t.confere('PDF com mais de uma página', String(pdf.paginas > 1), 'true');
        t.confere('1ª página: título', tem(p1, /Relat[óo]rio de empr[ée]stimos/), 'true');
        t.confere('1ª página: linha Estabelecimento', tem(p1, /Estabelecimento/), 'true');
        t.confere('1ª página: código e razão social', tem(p1, new RegExp(D.codigoEstabB.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))), 'true', { continuar: true });
        t.confere('1ª página: código sem ".0"', tem(p1, /\d+\.0 - /), 'false', { continuar: true });
        t.confere('1ª página: CNPJ', tem(p1, /\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}/), 'true');
        t.confere('páginas seguintes sem cabeçalho', tem(resto, /Relat[óo]rio de empr[ée]stimos/), 'false');
        const fim = pdf.texto.lastIndexOf('Total Geral');
        t.confere('Total Geral ao final do PDF', String(fim >= 0 && !/Número Documento:/.test(pdf.texto.slice(fim))), 'true');
        const g = tela.totalGeral; const cauda = fim >= 0 ? pdf.texto.slice(fim) : '';
        t.confere('Total Geral do PDF: Previsto igual ao da aba', String(cauda.includes(brl(g.previsto))), 'true');
        t.confere('Total Geral do PDF: Saldo devedor igual ao da aba', String(cauda.includes(brl(g.saldoDevedor))), 'true');
        t.confere('rodapé: data e hora de emissão', tem(p1, /\d{2}\/\d{2}\/\d{4}\s+\d{2}:\d{2}/), 'true');
        t.confere('rodapé: usuário', tem(p1, /Usu[áa]rio:/), 'true');
        t.confere('rodapé: página', tem(p1, /P[áa]gina\s+1\s+de\s+\d+/), 'true');
      },
    },
    {
      id: 'CT22',
      titulo: 'CSV da aba aberta com uma linha por parcela (7), na ordem da tela, colunas alinhadas, R$ 1.234,56 e sem a outra aba',
      origem: 'Caso de Teste 22 - Gerar o CSV com uma linha por parcela',
      telas: ['Empréstimo (relatório)'],
      esperado: 'Janela 07/11/2026: aba FILT TESTE com E7A (3 parcelas) e E7B (4); CSV com 7 linhas de parcelas, dados do empréstimo repetidos, na ordem da tela, mesmas colunas em todas as linhas, valores em R$ 1.234,56, sem parcela do E7C (FILIAL 02).',
      async executar(t) {
        const P = R(t); const nA = 3; const nB = 4; const dia = D.periodo.ct22;
        await consulta(t, { inicial: dia, final: dia, estabelecimentos: [D.filialA, D.filialB] });
        const tl = await P.trocarAba({ nome: D.filialB });
        t.confere('aba ' + D.filialB + ' (empréstimos na ordem da tela)', docs(tl), lista([D.doc.E7A, D.doc.E7B]));
        t.confere('cards recolhidos', String(tl.cards.every((c) => !c.expandido)), 'true');
        const csv = await P.baixarCsv();
        const ic = (re) => csv.cabecalho.findIndex((h) => re.test(h));
        const iDoc = ic(/N[úu]mero Documento/i);
        t.confere('coluna Número Documento no CSV', String(iDoc >= 0), 'true');
        const seq = csv.linhas.map((l) => l[iDoc]);
        const ordem = seq.filter((d, i) => i === 0 || d !== seq[i - 1]);
        t.confere(nA + nB + ' linhas de parcelas', String(csv.linhas.length), String(nA + nB));
        t.confere('colunas alinhadas (mesma quantidade em todas as linhas)', String(csv.linhas.every((l) => l.length === csv.cabecalho.length)), 'true');
        t.confere('ordem igual à da tela', lista(ordem), docs(tl));
        t.confere('A: ' + nA + ' linhas do E7A e ' + nB + ' do E7B', seq.filter((d) => d === D.doc.E7A).length + '|' + seq.filter((d) => d === D.doc.E7B).length, nA + '|' + nB);
        t.confere('sem parcela do E7C (outra aba)', String(seq.includes(D.doc.E7C)), 'false');
        const monet = csv.linhas.flat().filter((c) => c.includes('R$'));
        t.confere('valores monetários no formato R$ 1.234,56', String(monet.length > 0 && monet.every((c) => /^R\$ \d{1,3}(\.\d{3})*,\d{2}$/.test(c.trim()))), 'true');
        const fixas = csv.cabecalho.map((h, i) => (/Documento|Tipo|Situa|Pessoa|Conta|Emiss|Valor do Empr|Prazo|Taxa/i.test(h) ? i : -1)).filter((i) => i >= 0);
        const distintos = new Set(csv.linhas.filter((l) => l[iDoc] === D.doc.E7A).map((l) => fixas.map((i) => l[i]).join('¦')));
        t.confere('dados do empréstimo repetidos em cada linha', String(distintos.size), '1');
      },
    },
    {
      id: 'CT23',
      titulo: 'Demais rotinas de Relatórios » Financeiro e a tela de Empréstimos (filtrar, ordenar, abrir, salvar, baixar e estornar) seguem funcionando',
      origem: 'Caso de Teste 23 - Manter o funcionamento das demais rotinas financeiras após a inclusão do relatório',
      telas: ['Relatórios Financeiro', 'Empréstimos'],
      esperado: 'Adiantamento, Fluxo de Caixa, Demonstrativo de Fluxo de Caixa e Cartões abrem e mantêm a ordem do menu; a tela de Empréstimos filtra, ordena, abre e salva como antes; baixa e estorno da parcela concluídos.',
      manual: 'Regressão executada manualmente pela tela (rotinas de Relatórios » Financeiro + tela Empréstimos incl. salvar sem alterar). Baixa e estorno da parcela já são feitos pelos passos do cenário (E2/F3) e pelo CT17, conferidos no banco.',
    },
    {
      id: 'CT24',
      titulo: 'Empréstimo cancelado aparece com a mesma Situação da tela de Empréstimos e some com a Situação Aberto',
      origem: 'Caso de Teste 24 - Exibir o empréstimo cancelado com a mesma Situação da tela de Empréstimos',
      telas: ['Empréstimo (relatório)', 'Empréstimos'],
      esperado: 'Sem Situação: o empréstimo cancelado aparece com a mesma Situação da tela de Empréstimos; com Aberto, não aparece.',
      manual: 'BLOQUEADO: não há como cancelar empréstimo pela tela (Excluir apaga o registro; a duplicata de empréstimo não tem ação de cancelar; as 32 duplicatas CANCELADO da base não pertencem a empréstimo). Pergunta aberta à Ana: como se chega ao empréstimo cancelado.',
    },
    {
      id: 'CT25',
      titulo: 'Realizado = parcela + juros + multa − desconto (370,66), baixas parciais 100+50 = 150,00 sem a estornada de 20,00, Saldo 216,66',
      origem: 'Caso de Teste 25 - Compor o Realizado da parcela com os acréscimos da baixa e desconsiderar a baixa estornada',
      telas: ['Empréstimo (relatório)'],
      esperado: 'Parcela 1 baixada com juros 5,00, multa 2,00 e desconto 3,00: Realizado 370,66 (366,66 + 5 + 2 − 3); parcela 2 com baixas de 100,00 e 50,00 e uma de 20,00 estornada: Realizado 150,00 e Saldo 216,66.',
      async executar(t) {
        const f = D.f3;
        const real1 = r2(f.parcela + f.juros + f.multa - f.desconto); // Jira: 370,66
        const real2 = r2(f.p2Baixas.reduce((s, x) => s + x, 0)); // a baixa estornada não conta
        await consulta(t, { inicial: D.f2.emissao, final: D.f2.emissao, estabelecimentos: [D.filialA], documento: D.doc.F3 });
        const c = cardDe(await R(t).lerTela({ expandir: true }), D.doc.F3);
        const [p1, p2] = c.ficha.parcelas;
        t.confere('parcela 1: Realizado = 366,66 + 5,00 + 2,00 − 3,00', String(p1.realizado), String(real1), { continuar: true });
        t.confere('parcela 2: Realizado = 100,00 + 50,00 (sem a baixa estornada de 20,00)', String(p2.realizado), String(real2), { continuar: true });
        t.confere('parcela 2: Saldo = 366,66 − 150,00', String(p2.saldo), String(r2(f.parcela - real2)), { continuar: true });
      },
    },
  ],
};
