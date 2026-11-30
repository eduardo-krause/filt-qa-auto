// Suíte da NMTZ-10999 — Relatório de Clientes com Nome, Endereço e Contato (ERP » Relatórios » Clientes » Clientes)
// Rota real: /vendas/relatorios/clientes · AT: nmtz-10999 · base "AT: nmtz-10999"
const path = require('path');
const { execFileSync } = require('child_process');
const SK = '/home/ana_cherobim/.claude/plugins/cache/filt-qa-auto/filt-qa-auto/0.5.5/skills/teste-automatizado-filt';
const ap = require(SK + '/passos/vendas/relatorio-clientes/_apoio');
const PASTA = path.join(__dirname, 'arquivos', 'rodada');

const D = {
  A: 'TESTE NMTZ-10999 A', idA: 5059,                 // PF criada pela tela: comp.4969 (IE 251234568, CEREALISTA, P+A), comp.4968 (P, sem IE/tipo), comp.4970 INATIVO (P)
  B: 'JOÃO ECKEL', idB: 4595, nascB: '14/01/1948',     // PF ativa, só Principal, nasce em janeiro
  B2: 'Ademir Aduce Pereira', idB2: 4416,              // PF ativa, só Principal, nasce 03/02/1956
  G: 'GERSON MATEUS GULICZ', idG: 4949,                // PF ativa, 2 complementos, nasce 05/07/2000
  C: 'HS AGROVETERINARIA LTDA', idC: 1782,             // PJ ativa, Principal + Cobrança
  Dn: 'DAIANE SCHEID', idD: 4865,                      // PF INATIVA, só Principal (nome único; "ADELDATO BILESKI" existe duas vezes: 4936 inativa e 5026 ativa)
  semNasc: 'MOACIR ADAMCZESKI', idSemNasc: 10,         // PF ativa sem data de nascimento
  semCliente: 'ROBERTO MARQUES', idSemCliente: 4217,   // PF ativa SEM marcação de cliente, Principal
  altInativo: 'NELSON ANTONOVICZ', idAltInativo: 108,  // PF ativa: endereço Alternativo INATIVO + Principal ativo
  fone: { aP: '4733334444', aA: '47988887777', aP2: '4733335555', aInativo: '4733336666' },
};
const TODOS_EXIBIR = ['CPF/CNPJ', 'Data aniversário', 'Endereço', 'Cidade', 'UF', 'Inscrição estadual', 'Telefone', 'Tipo de pessoa', 'Coordenadas geográficas'];
const exibir = (...desligar) => Object.fromEntries(TODOS_EXIBIR.map((k) => [k, !desligar.includes(k)]));
const PADRAO = { limpar: true, endereco: 'Todos', tipoPessoa: 'Ambos', ordenar: 'Código', inativo: 0, exibir: exibir() };

const R = (t) => t.passos.vendas.relatorioClientes;
const dig = (s) => String(s || '').replace(/\D/g, '');
const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();
const ids = (l) => l.clientes.map((c) => Number(c.id));
const ci = (c, re) => (c.enderecos ? c.enderecos.cabecalhos.findIndex((h) => re.test(h)) : -1);
const celula = (c, linha, re) => { const i = ci(c, re); return i < 0 ? undefined : linha[i]; };
const cli = (l, id) => l.clientes.find((c) => Number(c.id) === Number(id));
const textoPdf = (r) => (r.textoPorPagina || []).join('\n');
const textoXlsx = (r) => ((r.planilhas || [])[0] ? r.planilhas[0].linhas.flatMap((l) => l.celulas.map((c) => String(c.valor))).join('\n') : '');
const celulasXlsx = (r) => ((r.planilhas || [])[0] ? r.planilhas[0].linhas.flatMap((l) => l.celulas.map((c) => ({ ...c, linha: l.linha }))) : []);
const posicoes = (txt, nomes) => nomes.map((n) => txt.toLowerCase().indexOf(n.toLowerCase()));
const crescente = (arr) => arr.every((v, i) => v >= 0 && (i === 0 || v > arr[i - 1]));
const py = (arquivo, codigo) => execFileSync('python3', ['-W', 'ignore', '-c', codigo, arquivo], { encoding: 'utf8', cwd: '/' }).trim();
async function filtrar(t, a) { return R(t).filtrarRelatorioClientes({ ...PADRAO, ...a }); }
async function consulta(t, a) { const f = await filtrar(t, a); const l = await R(t).lerResultadoRelatorioClientes(); return { f, l }; }
async function fecharFiltro(t) { const x = t.p.locator('.p-sidebar-active .p-sidebar-close').first(); if (await x.isVisible().catch(() => false)) { await x.click(); await t.tela.pronto(t.p, 500); } }
async function pdf(t, nome) { return R(t).baixarPdfRelatorioClientes({ pasta: PASTA, nome }); }
async function xlsx(t, nome) { return R(t).baixarXlsxRelatorioClientes({ pasta: PASTA, nome }); }

module.exports = {
  tarefa: 'NMTZ-10999',
  titulo: 'Relatório de Clientes com Nome, Endereço e Contato',
  at: { url: 'https://erp-homologacao-nmtz-10999.viasoftcloud.com.br', base: 'AT: nmtz-10999' },
  dados: D,

  casos: [
    {
      id: '01', titulo: 'Apresentar o menu Clientes na seção Relatórios com os submenus Clientes e Carteira de clientes', origem: 'Caso de Teste 01',
      telas: ['Clientes', 'Carteira de Clientes'],
      esperado: 'Menu Clientes acima de Fiscal, com os submenus Clientes e Carteira de clientes; Carteira de clientes não aparece mais em Vendas e continua abrindo a rotina.',
      async executar(t) {
        const r = await t.passos.geral.menu.lerMenuRelatorios({ grupoProcurar: 'Vendas', linkProcurar: 'Carteira de Clientes' });
        t.anotar('ordem dos grupos: ' + r.ordem.join(' > '));
        t.confere('menu Clientes acima do menu Fiscal', r.ordem.indexOf('Clientes') >= 0 && r.ordem.indexOf('Clientes') < r.ordem.indexOf('Fiscal'), true);
        const g = r.grupos.find((x) => x.nome === 'Clientes');
        const links = ((g || {}).links || []).map((x) => norm(x.texto));
        t.confere('submenu Clientes presente', links.includes('clientes'), true);
        t.confere('submenu Carteira de clientes presente em Clientes', links.includes('carteira de clientes'), true);
        t.confere('Carteira de clientes não aparece mais em Vendas', r.procurado && r.procurado.aparece, false);
        const rotaCarteira = (r.rotas || []).find((x) => /carteira/i.test(x.link));
        t.confere('Carteira de clientes continua abrindo a rotina', !!rotaCarteira && /carteira-cliente/.test(rotaCarteira.rota), true);
      },
    },
    {
      id: '02', titulo: 'Abrir a tela Clientes com o filtro lateral aberto, empty state e os valores padrão dos filtros', origem: 'Caso de Teste 02',
      telas: ['Clientes'],
      esperado: 'Filtro lateral abre sozinho; empty state "Nenhum registro / Preencha os campos do filtro para exibir as informações aqui." com botão Filtrar; padrões Endereço=Todos, Tipo de pessoa=Ambos, Ordenar por=Código e todo o Exibir marcado; asterisco na mesma linha do rótulo; Download PDF/XLSX desabilitados.',
      async executar(t) {
        const r = await R(t).abrirRelatorioClientes();
        t.confere('filtro lateral abre automaticamente', r.filtroAberto, true);
        t.confere('mensagem do empty state', norm(r.emptyState.texto), /nenhum registro.*preencha os campos do filtro para exibir as informações aqui/);
        t.confere('empty state tem o botão Filtrar', r.emptyState.temBotaoFiltrar, true);
        t.confere('padrão Endereço', norm(r.padroes.endereco), 'todos');
        t.confere('padrão Tipo de pessoa', norm(r.padroes.tipoPessoa), 'ambos');
        t.confere('padrão Ordenar por', norm(r.padroes.ordenarPor), 'código');
        t.confere('Exibir com as 9 opções marcadas', r.padroes.exibirMarcados.length, 9);
        for (const a of r.asteriscos) t.confere(`asterisco do grupo ${a.grupo} na mesma linha do rótulo`, a.naMesmaLinha, true, { continuar: true });
        t.confere('quantidade de grupos obrigatórios com asterisco', r.asteriscos.length, 4);
        t.confere('Download PDF e XLSX desabilitados antes de filtrar', r.downloads.length >= 2 && r.downloads.every((d) => d.desabilitado), true);
        t.anotar(`alturas: janela ${r.alturas.janela}, resultado ${r.alturas.resultado}, main ${r.alturas.main}`);
      },
    },
    {
      id: '03', titulo: 'Manter em cache o último filtro aplicado ao retornar à tela Clientes', origem: 'Caso de Teste 03',
      telas: ['Clientes'],
      esperado: 'Ao voltar, o filtro vem com as pessoas e opções da última filtragem (Pessoa, Inativo=Desconsidera, Endereço=Principal, Tipo=Física, Ordenar=Nome, Telefone desmarcado).',
      async executar(t) {
        await filtrar(t, { pessoas: [D.B], inativo: 2, endereco: 'Principal', tipoPessoa: 'Física', ordenar: 'Nome', exibir: exibir('Telefone') });
        await t.tela.abrir(t.p, '/vendas/relatorios/carteira-cliente');
        await R(t).abrirRelatorioClientes();
        const f = await R(t).lerFiltroRelatorioClientes();
        t.confere('pessoa selecionada mantida', f.pessoas.map(norm).join('|'), new RegExp(norm(D.B)));
        t.confere('Inativo mantido (Desconsidera)', norm(f.inativo.rotulo), 'desconsidera');
        t.confere('Endereço mantido', norm(f.grupos['Endereço'].marcado), 'principal');
        t.confere('Tipo de pessoa mantido', norm(f.grupos['Tipo de pessoa'].marcado), 'física');
        t.confere('Ordenar por mantido', norm(f.grupos['Ordenar por'].marcado), 'nome');
        t.confere('Telefone continua desmarcado', f.grupos['Exibir'].marcados.includes('Telefone'), false);
        t.confere('demais opções de Exibir continuam marcadas', f.grupos['Exibir'].marcados.length, 8);
      },
    },
    {
      id: '04', titulo: 'Listar as pessoas conforme a opção selecionada no filtro Inativo', origem: 'Caso de Teste 04',
      telas: ['Clientes'],
      esperado: 'Sem informar Pessoa: Todos lista ativas e as 2 inativas (4865 e 4936); Somente lista só as 2 inativas; Desconsidera lista só as ativas (Todos − 2). Com a pessoa ativa 4595: Todos e Desconsidera listam; Somente não lista nada.',
      async executar(t) {
        const api = async (a) => (await filtrar(t, { exibir: exibir('Endereço', 'Cidade', 'UF', 'Inscrição estadual', 'Telefone', 'Tipo de pessoa', 'Coordenadas geográficas'), ...a })).api;
        await t.confereBanco('no banco existem exatamente 2 pessoas inativas (4865 e 4936)', 'select count(*) n, sum(ID_PESSOA in (4865,4936)) alvo from PESSOA where INATIVO=1', [], { n: 2, alvo: 2 });
        const todos = await api({ inativo: 0 }), som = await api({ inativo: 1 }), desc = await api({ inativo: 2 });
        t.anotar(`sem Pessoa: Todos=${todos.total}, Somente=${som.total}, Desconsidera=${desc.total}`);
        t.confere('Todos lista as inativas e uma ativa', [4865, 4936, D.idB].every((i) => todos.ids.includes(i)), true);
        t.confere('Somente lista apenas as 2 inativas', som.ids.slice().sort(), [4865, 4936]);
        t.confere('Desconsidera não lista as inativas', desc.ids.includes(4865) || desc.ids.includes(4936), false);
        t.confere('Desconsidera lista as ativas', desc.ids.includes(D.idB), true);
        t.confere('Todos = Desconsidera + Somente', todos.total, desc.total + som.total);
        let { l } = await consulta(t, { pessoas: [D.B], inativo: 0 });
        t.confere('pessoa ativa + Todos lista a pessoa', ids(l), [D.idB]);
        ({ l } = await consulta(t, { pessoas: [D.B], inativo: 2 }));
        t.confere('pessoa ativa + Desconsidera lista a pessoa', ids(l), [D.idB]);
        ({ l } = await consulta(t, { pessoas: [D.B], inativo: 1 }));
        t.confere('pessoa ativa + Somente não lista nada', l.total, 0);
      },
    },
    {
      id: '05', titulo: 'Desconsiderar os complementos e os endereços inativos da pessoa', origem: 'Caso de Teste 05',
      telas: ['Clientes', 'Pessoa'],
      esperado: 'Pessoa A: lista os 3 endereços dos complementos ativos (P e A do 4969, P do 4968) e nenhum do complemento inativo 4970. Endereço inativo: o AT não permite criar Cobrança inativa pela tela; conferido com um endereço Alternativo inativo existente (pessoa 108).',
      async executar(t) {
        await t.confereBanco('pessoa A montada: complemento 4970 inativo', 'select (select INATIVO from PESSOA_COMPLEMENTO where ID_PESSOA_COMPLEMENTO=4970)+0 inativo, (select count(*) from PESSOA_COMPLEMENTO where ID_PESSOA=?) comps', [D.idA], { inativo: 1, comps: 3 });
        const { l } = await consulta(t, { pessoas: [D.A] });
        const c = cli(l, D.idA);
        t.confere('pessoa A listada', !!c, true);
        const fones = c.enderecos.linhas.map((r) => dig(celula(c, r, /telefone/i)));
        t.confere('3 endereços (dos complementos ativos)', c.enderecos.linhas.length, 3);
        t.confere('endereços do complemento ativo 4969 listados', fones.includes(D.fone.aP) && fones.includes(D.fone.aA), true);
        t.confere('endereço do outro complemento ativo (4968) listado', fones.includes(D.fone.aP2), true);
        t.confere('endereços do complemento inativo (4970) NÃO listados', fones.includes(D.fone.aInativo), false);
        // substituto do Cobrança inativo: Alternativo inativo existente na base (a tela não permite inativar endereço)
        t.anotar('LIMITAÇÃO: o endereço de Cobrança INATIVO do plano não pôde ser criado (a tela de Pessoa não tem "Inativo" no endereço); usado o Alternativo inativo da pessoa 108.');
        const r2 = await consulta(t, { pessoas: [D.altInativo] });
        const c2 = cli(r2.l, D.idAltInativo);
        t.confere('pessoa 108 listada só com o endereço Principal ativo', c2 && c2.enderecos.linhas.map((r) => norm(celula(c2, r, /tipo endere/i))), ['principal']);
        const r3 = await consulta(t, { pessoas: [D.altInativo], endereco: 'Alternativo' });
        const c3 = cli(r3.l, D.idAltInativo);
        t.confere('Endereço=Alternativo não lista o Alternativo inativo', !c3 || !c3.enderecos || c3.enderecos.linhas.length === 0, true);
      },
    },
    {
      id: '06', titulo: 'Listar as pessoas conforme a opção selecionada no filtro Tipo de pessoa', origem: 'Caso de Teste 06',
      telas: ['Clientes'],
      esperado: 'Física: 4416 e 4595; Jurídica: 1782; Ambos: os três; pessoa física + Jurídica: nenhum registro.',
      async executar(t) {
        const pessoas = [D.B, D.B2, D.C];
        let { l } = await consulta(t, { pessoas, tipoPessoa: 'Física' });
        t.confere('Física lista só as físicas', ids(l), [D.idB2, D.idB]);
        ({ l } = await consulta(t, { pessoas, tipoPessoa: 'Jurídica' }));
        t.confere('Jurídica lista só a jurídica', ids(l), [D.idC]);
        ({ l } = await consulta(t, { pessoas, tipoPessoa: 'Ambos' }));
        t.confere('Ambos lista as três', ids(l), [D.idC, D.idB2, D.idB].sort((a, b) => a - b));
        ({ l } = await consulta(t, { pessoas: [D.B], tipoPessoa: 'Jurídica' }));
        t.confere('pessoa física + Jurídica não lista nada', l.total, 0);
      },
    },
    {
      id: '07', titulo: 'Apresentar o rótulo do documento como CPF ou CNPJ conforme o tipo da pessoa listada', origem: 'Caso de Teste 07',
      telas: ['Clientes'],
      esperado: 'Na tela, no PDF e no xlsx, a PF mostra o rótulo CPF e a PJ o rótulo CNPJ; no filtro a opção continua "CPF/CNPJ".',
      async executar(t) {
        const { l } = await consulta(t, { pessoas: [D.B, D.C], tipoPessoa: 'Ambos' });
        const b = cli(l, D.idB), c = cli(l, D.idC);
        t.confere('tela: PF com rótulo CPF', b.documentos.map((d) => d.rotulo.replace(/:/, '').trim()), ['CPF']);
        t.confere('tela: PJ com rótulo CNPJ', c.documentos.map((d) => d.rotulo.replace(/:/, '').trim()), ['CNPJ']);
        const p = await pdf(t); const txt = textoPdf(p);
        t.confere('PDF: CPF da pessoa física', txt, new RegExp('CPF:?\\s*' + b.documentos[0].valor.replace(/[.\-/]/g, '\\$&')));
        t.confere('PDF: CNPJ da pessoa jurídica', txt, new RegExp('CNPJ:?\\s*' + c.documentos[0].valor.replace(/[.\-/]/g, '\\$&')));
        const x = await xlsx(t); const cel = celulasXlsx(x).map((k) => String(k.valor));
        t.confere('xlsx: CPF da pessoa física', cel.some((v) => v.startsWith('CPF:') && v.includes(b.documentos[0].valor)), true);
        t.confere('xlsx: CNPJ da pessoa jurídica', cel.some((v) => v.startsWith('CNPJ:') && v.includes(c.documentos[0].valor)), true);
        const f = await R(t).lerFiltroRelatorioClientes();
        t.confere('opção do filtro continua CPF/CNPJ', f.grupos['Exibir'].todos.includes('CPF/CNPJ'), true);
      },
    },
    {
      id: '08', titulo: 'Listar os endereços conforme a opção selecionada no filtro Endereço', origem: 'Caso de Teste 08',
      telas: ['Clientes'],
      esperado: 'Principal: P do 4969, P do 4968 e P da PJ; Alternativo: só o A da PF (PJ listada sem o card Endereços); Cobrança: só o C da PJ (PF sem card); Todos: 3 da PF (P,A,P) e 2 da PJ (P,C).',
      async executar(t) {
        const pessoas = [D.A, D.C];
        const tipos = (c) => (c && c.enderecos ? c.enderecos.linhas.map((r) => norm(celula(c, r, /tipo endere/i))).sort() : []);
        let { l } = await consulta(t, { pessoas, endereco: 'Principal' });
        t.confere('Principal: PF com os 2 principais dos complementos ativos', tipos(cli(l, D.idA)), ['principal', 'principal']);
        t.confere('Principal: PJ com o principal', tipos(cli(l, D.idC)), ['principal']);
        ({ l } = await consulta(t, { pessoas, endereco: 'Alternativo' }));
        t.confere('Alternativo: PF com só o alternativo', tipos(cli(l, D.idA)), ['alternativo']);
        t.confere('Alternativo: PJ listada sem o card Endereços', !!cli(l, D.idC) && !cli(l, D.idC).enderecos, true);
        ({ l } = await consulta(t, { pessoas, endereco: 'Cobrança' }));
        t.confere('Cobrança: PJ com o endereço de cobrança', tipos(cli(l, D.idC)), ['cobrança']);
        t.confere('Cobrança: PF listada sem o card Endereços', !!cli(l, D.idA) && !cli(l, D.idA).enderecos, true);
        ({ l } = await consulta(t, { pessoas, endereco: 'Todos' }));
        t.confere('Todos: PF com P, A e P', tipos(cli(l, D.idA)), ['alternativo', 'principal', 'principal']);
        t.confere('Todos: PJ com P e C', tipos(cli(l, D.idC)), ['cobrança', 'principal']);
      },
    },
    {
      id: '09', titulo: 'Listar as pessoas conforme o período informado nos campos de dia/mês de aniversário', origem: 'Caso de Teste 09',
      telas: ['Clientes'],
      esperado: 'Pessoas: A (10/05), 4595 (14/01), 4416 (03/02), sem nascimento (10) e PJ. Só inicial 01/02: 4416 e A; só final 01/02: 4595; intervalo 01/02–31/03: só 4416. PJ e PF sem nascimento nunca listadas.',
      async executar(t) {
        const pessoas = [D.A, D.B, D.B2, D.semNasc, D.C];
        let { l } = await consulta(t, { pessoas, diaMesInicial: '01/02' });
        t.confere('só inicial 01/02', ids(l), [D.idB2, D.idA].sort((a, b) => a - b));
        ({ l } = await consulta(t, { pessoas, diaMesInicial: '', diaMesFinal: '01/02' }));
        t.confere('só final 01/02', ids(l), [D.idB]);
        ({ l } = await consulta(t, { pessoas, diaMesInicial: '01/02', diaMesFinal: '31/03' }));
        t.confere('intervalo 01/02 a 31/03', ids(l), [D.idB2]);
        t.confere('PJ e PF sem nascimento não listadas no intervalo', ids(l).includes(D.idC) || ids(l).includes(D.idSemNasc), false);
      },
    },
    {
      id: '10', titulo: 'Apresentar e limpar os campos de dia/mês conforme a opção Data aniversário do campo Exibir', origem: 'Caso de Teste 10',
      telas: ['Clientes'],
      esperado: 'Com Data aniversário marcado os campos aparecem; ao desmarcar somem; ao marcar de novo aparecem sem conteúdo.',
      async executar(t) {
        await filtrar(t, { pessoas: [D.B], diaMesInicial: '01/01', diaMesFinal: '31/12' });
        let f = await R(t).lerFiltroRelatorioClientes();
        t.confere('campos visíveis e preenchidos com a opção marcada', [f.diaMes.inicial.visivel, f.diaMes.final.visivel, f.diaMes.inicial.valor, f.diaMes.final.valor], [true, true, '01/01', '31/12']);
        await filtrar(t, { limpar: false, exibir: { 'Data aniversário': false } });
        f = await R(t).lerFiltroRelatorioClientes();
        t.confere('ao desmarcar, campos não são apresentados', [f.diaMes.inicial.visivel, f.diaMes.final.visivel], [false, false]);
        await filtrar(t, { limpar: false, exibir: { 'Data aniversário': true } });
        f = await R(t).lerFiltroRelatorioClientes();
        t.confere('ao marcar de novo, campos apresentados', [f.diaMes.inicial.visivel, f.diaMes.final.visivel], [true, true]);
        t.confere('ao marcar de novo, campos sem conteúdo', [f.diaMes.inicial.valor, f.diaMes.final.valor], ['', '']);
      },
    },
    {
      id: '11', titulo: 'Impedir a filtragem com dia/mês inválido, dia/mês inicial maior que o final ou nenhuma opção do campo Exibir marcada', origem: 'Caso de Teste 11',
      telas: ['Clientes'],
      esperado: '31/04 → não filtra e mostra validação; inicial 10/08 > final 10/05 → não filtra e mostra validação; Exibir todo desmarcado → não filtra e pede ao menos uma opção.',
      async executar(t) {
        const barrou = (f) => f.semChamada === true || !f.api || !f.api.status;
        // texto realmente apresentado ao usuário (não conta só o campo ficar inválido): tela do filtro, toasts, diálogos
        const texto = (f) => [f.textoFiltro, ...(f.mensagens || []), ...(f.toasts || []), ...(f.dialogos || [])].join(' | ');
        let f = await filtrar(t, { pessoas: [D.B], diaMesInicial: '31/04' });
        t.anotar('31/04 → ' + JSON.stringify({ semChamada: f.semChamada, api: f.api && f.api.status, invalidos: f.invalidos, enviado: f.enviado && f.enviado.diaMesAniversarioInicial }));
        t.confere('31/04: filtragem não executada', barrou(f), true, { continuar: true });
        t.confere('31/04: mensagem "Data inválida" apresentada', texto(f), /Data inv[áa]lida/i, { continuar: true });
        f = await filtrar(t, { pessoas: [D.B], diaMesInicial: '10/08', diaMesFinal: '10/05' });
        t.anotar('10/08 > 10/05 → ' + JSON.stringify({ semChamada: f.semChamada, api: f.api && f.api.status, invalidos: f.invalidos, toasts: f.toasts, mensagens: f.mensagens }));
        t.confere('inicial maior que o final: filtragem não executada', barrou(f), true, { continuar: true });
        t.confere('inicial maior que o final: mensagem de validação apresentada (texto)', texto(f), /(inicial.*(maior|superior)|final.*(menor|anterior)|per[ií]odo|intervalo|inv[áa]lid)/i, { continuar: true });
        const nada = Object.fromEntries(TODOS_EXIBIR.map((k) => [k, false]));
        f = await filtrar(t, { pessoas: [D.B], exibir: nada });
        t.anotar('Exibir vazio → ' + JSON.stringify({ semChamada: f.semChamada, api: f.api && f.api.status, invalidos: f.invalidos, toasts: f.toasts, botaoDesabilitado: f.botaoFiltrarDesabilitado }));
        t.confere('Exibir vazio: filtragem não executada', barrou(f), true, { continuar: true });
        t.confere('Exibir vazio: solicita a seleção de ao menos uma opção (texto)', texto(f), /(ao menos|pelo menos|ao m[ií]nimo|obrigat)/i);
      },
    },
    {
      id: '12', titulo: 'Apresentar somente as colunas marcadas no campo Exibir, na tela, no PDF e no xlsx', origem: 'Caso de Teste 12',
      telas: ['Clientes'],
      esperado: '1ª filtragem (sem Inscrição estadual e Coordenadas): sem as colunas Insc. estadual, Latitude e Longitude na tela/PDF/xlsx e com as demais; 2ª (sem Endereço, Cidade, UF, IE, Telefone, Tipo de pessoa, Coordenadas): sem o card Endereços na tela/PDF/xlsx.',
      async executar(t) {
        let { l } = await consulta(t, { pessoas: [D.A], exibir: exibir('Inscrição estadual', 'Coordenadas geográficas') });
        let c = cli(l, D.idA); const cab = c.enderecos.cabecalhos.map(norm).join('|');
        t.confere('tela sem Inscrição estadual / Latitude / Longitude', /inscri|latitude|longitude/.test(cab), false);
        t.confere('tela com as demais colunas', ['tipo de pessoa', 'tipo endere', 'logradouro', 'cidade', 'uf', 'telefone'].every((k) => cab.includes(k)), true);
        let p = await pdf(t, 'Clientes-12a.pdf'); let tp = textoPdf(p);
        t.confere('PDF sem Insc. estadual / Latitude / Longitude', /Insc\. estadual|Latitude|Longitude/i.test(tp), false);
        t.confere('PDF com as demais colunas', /Tipo pessoa/.test(tp) && /Tipo end\./.test(tp) && /Logradouro/i.test(tp) && /Telefone/i.test(tp), true);
        let x = await xlsx(t, 'Clientes-12a.xlsx'); let tx = textoXlsx(x);
        t.confere('xlsx sem Insc. estadual / Latitude / Longitude', /Insc\. estadual|Latitude|Longitude/i.test(tx), false);
        t.confere('xlsx com as demais colunas', /Tipo pessoa/.test(tx) && /Tipo end\./.test(tx) && /Logradouro/i.test(tx) && /Telefone/i.test(tx), true);
        ({ l } = await consulta(t, { pessoas: [D.A], exibir: exibir('Endereço', 'Cidade', 'UF', 'Inscrição estadual', 'Telefone', 'Tipo de pessoa', 'Coordenadas geográficas') }));
        c = cli(l, D.idA);
        t.confere('tela sem o card Endereços', !c.enderecos, true);
        p = await pdf(t, 'Clientes-12b.pdf'); tp = textoPdf(p);
        t.confere('PDF sem o card Endereços', /Endere[çc]os/.test(tp), false);
        x = await xlsx(t, 'Clientes-12b.xlsx'); tx = textoXlsx(x);
        t.confere('xlsx sem o card Endereços', /Endere[çc]os/.test(tx), false);
      },
    },
    {
      id: '13', titulo: 'Apresentar o Nascimento somente para pessoa física', origem: 'Caso de Teste 13',
      telas: ['Clientes'],
      esperado: 'PF com nascimento: preenchido (14/01/1948); PF sem nascimento: campo em branco; PJ: sem o campo Nascimento.',
      async executar(t) {
        const { l } = await consulta(t, { pessoas: [D.B, D.semNasc, D.C] });
        const b = cli(l, D.idB), s = cli(l, D.idSemNasc), c = cli(l, D.idC);
        t.anotar('nascimento lido: ' + JSON.stringify({ B: b.nascimento, semNasc: s.nascimento, PJ: c.nascimento }));
        t.confere('PF com data de nascimento: preenchido', String(b.nascimento || '').replace(/^Nascimento:?\s*/i, ''), D.nascB);
        t.confere('PF sem data de nascimento: campo em branco (presente e vazio)', s.nascimento !== null && String(s.nascimento).replace(/^Nascimento:?\s*/i, '').trim(), '');
        t.confere('PJ: sem o campo Nascimento', c.nascimento, null);
      },
    },
    {
      id: '14', titulo: 'Repetir a inscrição estadual e o tipo de pessoa do complemento em cada endereço e apresentar em branco as informações não cadastradas', origem: 'Caso de Teste 14',
      telas: ['Clientes'],
      esperado: 'Os 2 endereços do complemento 4969 repetem IE 251234568 e tipo CEREALISTA; o endereço do 4968 fica com IE e Tipo em branco; Latitude e Longitude em branco em todos.',
      async executar(t) {
        const { l } = await consulta(t, { pessoas: [D.A] });
        const c = cli(l, D.idA);
        const linha = (fone) => c.enderecos.linhas.find((r) => dig(celula(c, r, /telefone/i)) === fone);
        for (const [rot, fone] of [['Principal 4969', D.fone.aP], ['Alternativo 4969', D.fone.aA]]) {
          const r = linha(fone);
          t.confere(`${rot}: Inscrição estadual repetida`, dig(celula(c, r, /inscri/i)), '251234568');
          t.confere(`${rot}: Tipo de pessoa repetido`, norm(celula(c, r, /tipo de pessoa|tipo pessoa/i)), 'cerealista');
        }
        const r2 = linha(D.fone.aP2);
        t.confere('complemento 4968: Insc. estadual em branco', celula(c, r2, /inscri/i), '');
        t.confere('complemento 4968: Tipo de pessoa em branco', celula(c, r2, /tipo de pessoa|tipo pessoa/i), '');
        for (const r of c.enderecos.linhas) {
          t.confere('Latitude em branco', celula(c, r, /latitude/i), '');
          t.confere('Longitude em branco', celula(c, r, /longitude/i), '');
        }
        await t.confereBanco('latitude gravada no banco ainda é 0 (campo novo vem em outra tarefa)', 'select sum(e.LATITUDE<>0) lat from PESSOA_ENDERECO e join PESSOA_COMPLEMENTO c using(ID_PESSOA_COMPLEMENTO) where c.ID_PESSOA=?', [D.idA], { lat: 0 });
      },
    },
    {
      id: '15', titulo: 'Ordenar os clientes conforme a opção do campo Ordenar por, na tela, no PDF e no xlsx', origem: 'Caso de Teste 15',
      telas: ['Clientes'],
      esperado: 'Nome: Ademir (4416), GERSON (4949), JOÃO (4595) em ordem alfabética; Código: 4416, 4595, 4949 — na tela, no PDF e no xlsx.',
      async executar(t) {
        const pessoas = [D.B, D.B2, D.G];
        const nomes = ['Ademir Aduce', 'GERSON MATEUS', 'JOÃO ECKEL'];
        const porCodigo = ['Ademir Aduce', 'JOÃO ECKEL', 'GERSON MATEUS'];
        let { l } = await consulta(t, { pessoas, ordenar: 'Nome' });
        t.confere('Nome: tela em ordem alfabética', ids(l), [D.idB2, D.idG, D.idB]);
        let p = await pdf(t, 'Clientes-15n.pdf');
        t.confere('Nome: PDF em ordem alfabética', crescente(posicoes(textoPdf(p), nomes)), true);
        let x = await xlsx(t, 'Clientes-15n.xlsx');
        t.confere('Nome: xlsx em ordem alfabética', crescente(posicoes(textoXlsx(x), nomes)), true);
        ({ l } = await consulta(t, { pessoas, ordenar: 'Código' }));
        t.confere('Código: tela do menor para o maior ID', ids(l), [D.idB2, D.idB, D.idG]);
        p = await pdf(t, 'Clientes-15c.pdf');
        t.confere('Código: PDF do menor para o maior ID', crescente(posicoes(textoPdf(p), porCodigo)), true);
        x = await xlsx(t, 'Clientes-15c.xlsx');
        t.confere('Código: xlsx do menor para o maior ID', crescente(posicoes(textoXlsx(x), porCodigo)), true);
      },
    },
    {
      id: '16', titulo: 'Apresentar o resultado em accordion por cliente com o layout da tela Clientes', origem: 'Caso de Teste 16',
      telas: ['Clientes'],
      esperado: 'Um accordion por cliente com ID e nome; card Endereços com uma linha por endereço (tipo, logradouro, número, bairro); linhas mantêm a cor ao passar o mouse; título Endereços com o mesmo fundo do card, separado pela borda inferior; área de resultado na altura da tela.',
      async executar(t) {
        const { l } = await consulta(t, { pessoas: [D.A] });
        const c = cli(l, D.idA);
        t.confere('accordion com ID e nome completo', norm(c.titulo), new RegExp(`${D.idA}.*teste nmtz-10999 a`));
        t.confere('uma linha por endereço', c.enderecos.linhas.length, 3);
        const lg = c.enderecos.linhas.map((r) => celula(c, r, /logradouro/i));
        t.confere('logradouro apresentado com número e bairro (3 partes)', lg.every((v) => String(v).split(',').length >= 3), true, { continuar: true });
        t.confere('tipos de endereço apresentados', c.enderecos.linhas.map((r) => norm(celula(c, r, /tipo endere/i))).sort(), ['alternativo', 'principal', 'principal']);
        const e = await R(t).lerEstilosRelatorioClientes();
        t.anotar('estilos: ' + JSON.stringify(e));
        t.confere('linhas da tabela mantêm a cor ao passar o mouse', e.linhaEndereco.fundoDepois, e.linhaEndereco.fundoAntes);
        t.confere('título Endereços com o mesmo fundo do card', e.tituloEnderecos.fundo, e.card.fundo);
        t.confere('título separado por linha divisória inferior', /^[1-9]/.test(e.tituloEnderecos.borderBottomWidth || ''), true, { continuar: true });
        const prop = e.alturas.resultado / e.alturas.janela;
        t.anotar(`altura da área de resultado ${e.alturas.resultado} / janela ${e.alturas.janela} = ${prop.toFixed(2)}`);
        t.confere('área de resultado ocupa a altura da tela (≥ 85% da janela)', prop >= 0.85, true);
      },
    },
    {
      id: '17', titulo: 'Baixar o relatório Clientes.pdf com cabeçalho, corpo e rodapé', origem: 'Caso de Teste 17',
      telas: ['Clientes'],
      esperado: 'Arquivo Clientes.pdf; cabeçalho com logo, razão social, endereço, CNPJ, IE e telefone da filial 1000; corpo com ID e nome e os dados da tela; rodapé com data/hora de emissão, usuário e paginação.',
      async executar(t) {
        const logoCad = await t.banco.valor("select (URL_LOGO is not null and URL_LOGO<>'') from FILIAL where FILIAL=1000", []);
        t.anotar('logo cadastrada na filial 1000 (URL_LOGO) agora: ' + (Number(logoCad) ? 'sim' : 'NÃO'));
        const f = await t.banco.linha('select RAZAO_SOCIAL, CNPJ_CPF, INSCRICAO_ESTADUAL ie, TELEFONE fone, ENDERECO, NUMERO from FILIAL where FILIAL=1000', []);
        const { l } = await consulta(t, { pessoas: [D.A] });
        const r = await pdf(t);
        t.confere('arquivo baixado com o nome Clientes.pdf', path.basename(r.arquivo || ''), 'Clientes.pdf');
        const txt = textoPdf(r); const n = norm(txt);
        t.confere('cabeçalho: razão social', n.includes(norm(f.RAZAO_SOCIAL)), true);
        t.confere('cabeçalho: endereço', n.includes(norm(f.ENDERECO)), true);
        t.confere('cabeçalho: CNPJ', dig(txt).includes(String(f.CNPJ_CPF).replace(/\D/g, '')), true);
        t.confere('cabeçalho: inscrição estadual', dig(txt).includes(String(f.ie).replace(/\D/g, '')), true);
        t.confere('cabeçalho: telefone', dig(txt).includes(String(f.fone).replace(/\D/g, '')), true);
        let imgs = '';
        try { imgs = execFileSync('pdfimages', ['-list', r.arquivo], { encoding: 'utf8' }); } catch (e) { imgs = ''; }
        if (Number(logoCad)) t.confere('cabeçalho: logo (imagem no PDF)', imgs.split('\n').slice(2).filter((x) => x.trim()).length >= 1, true);
        else t.anotar('logo não conferida: a filial 1000 está sem logo cadastrada neste momento (removida por terceiros do AT depois da 1ª rodada)');
        t.confere('corpo: ID e nome do cliente', txt, new RegExp(`${D.idA}\\s*-\\s*TESTE NMTZ-10999 A`));
        const c = cli(l, D.idA);
        t.confere('corpo: mesmo CPF da tela', txt.includes(c.documentos[0].valor), true);
        for (const row of c.enderecos.linhas) t.confere('corpo: telefone do endereço da tela', dig(txt).includes(dig(celula(c, row, /telefone/i))), true);
        t.confere('rodapé: data e hora de emissão', txt, /Emiss[ãa]o:\s*\d{2}\/\d{2}\/\d{4}\s+\d{2}:\d{2}:\d{2}/);
        t.confere('rodapé: usuário que gerou', txt, /Usu[áa]rio:\s*\S+/);
        t.confere('rodapé: paginação', txt, /1\s*(de|\/)\s*1/);
        t.anotar('Conferência visual do destaque (ID/nome) e do layout do PDF fica na validação manual.');
      },
    },
    {
      id: '18', titulo: 'Exportar o arquivo Clientes.xlsx no layout do protótipo', origem: 'Caso de Teste 18',
      telas: ['Clientes'],
      esperado: 'Clientes.xlsx; por cliente: ID e nome em negrito com fundo cinza em toda a largura; documento e nascimento na mesma linha (Rótulo: valor, rótulo em negrito, nascimento na 4ª coluna); linha em branco antes do bloco; Endereços e cabeçalho em faixa cinza contínua; títulos Insc. estadual, Tipo pessoa e Tipo end.; Latitude e Longitude à direita.',
      async executar(t) {
        await consulta(t, { pessoas: [D.A] });
        const r = await xlsx(t);
        t.confere('arquivo com o nome Clientes.xlsx', path.basename(r.arquivo || ''), 'Clientes.xlsx');
        const cel = celulasXlsx(r);
        const l1 = cel.filter((c) => c.linha === 1);
        t.confere('linha 1: ID e nome', String((l1[0] || {}).valor), `${D.idA} - ${D.A}`);
        t.confere('linha 1: negrito', !!(l1[0] || {}).negrito, true);
        t.confere('linha 1: fundo cinza', !!(l1[0] || {}).preenchimento && !/^0+$/.test(String(l1[0].preenchimento)), true);
        const colMax = Math.max(...cel.map((c) => Number(c.col) || 0));
        const fundoLinha1 = l1.filter((c) => c.preenchimento && !/^0+$/.test(String(c.preenchimento))).length;
        t.anotar(`linha 1: ${fundoLinha1} células com fundo (colunas até ${colMax})`);
        const l2 = cel.filter((c) => c.linha === 2);
        t.confere('linha 2: CPF e Nascimento na mesma linha', l2.some((c) => /^CPF:/.test(c.valor)) && l2.some((c) => /^Nascimento:/.test(c.valor)), true);
        const nasc = l2.find((c) => /^Nascimento:/.test(c.valor));
        t.confere('Nascimento na quarta coluna', nasc && Number(nasc.col) === 4 || (nasc && String(nasc.col).toUpperCase() === 'D'), true);
        t.confere('linha 3 em branco (antes do bloco de endereços)', cel.filter((c) => c.linha === 3 && String(c.valor).trim() !== '').length, 0);
        const rowEnd = cel.find((c) => /^Endere[çc]os/.test(c.valor));
        t.confere('linha "Endereços" com fundo cinza e negrito', !!rowEnd && !!rowEnd.negrito && !!rowEnd.preenchimento, true);
        const cab = cel.filter((c) => c.linha === (rowEnd ? rowEnd.linha + 1 : -1));
        const titulos = cab.map((c) => String(c.valor));
        t.confere('cabeçalho: Insc. estadual, Tipo pessoa e Tipo end.', ['Insc. estadual', 'Tipo pessoa', 'Tipo end.'].every((k) => titulos.includes(k)), true);
        const faixa = (linha) => cel.filter((c) => c.linha === linha && c.preenchimento && !/^0+$/.test(String(c.preenchimento))).length;
        t.confere('faixa cinza contínua: Endereços e cabeçalho com o mesmo nº de colunas pintadas', faixa(rowEnd.linha), faixa(rowEnd.linha + 1));
        // negrito só no rótulo (rich text) e alinhamento à direita das colunas Latitude/Longitude
        const rico = py(r.arquivo, "import sys,zipfile,re;z=zipfile.ZipFile(sys.argv[1]);s=z.read('xl/sharedStrings.xml').decode();m=re.findall(r'<si>(.*?)</si>',s,re.S);o=[x for x in m if 'CPF: ' in re.sub('<[^>]+>','',x)];print('RICH' if o and '<b' in o[0] and '<r>' in o[0] else 'PLAIN')");
        t.confere('rótulo CPF em negrito (rich text) e valor normal', rico, 'RICH', { continuar: true });
        const alin = py(r.arquivo, "import sys,openpyxl;wb=openpyxl.load_workbook(sys.argv[1]);ws=wb.active;o=[]\nfor row in ws.iter_rows():\n  for c in row:\n    if c.value in ('Latitude','Longitude'): o.append((c.value,c.alignment.horizontal))\nprint(o)");
        t.anotar('alinhamento dos títulos Latitude/Longitude: ' + alin);
        const dados = py(r.arquivo, "import sys,openpyxl;wb=openpyxl.load_workbook(sys.argv[1]);ws=wb.active;col={c.value:c.column for c in ws[5] if c.value in ('Latitude','Longitude')};print([ws.cell(row=ln,column=cc).alignment.horizontal for ln in range(6,ws.max_row+1) for cc in col.values()])");
        t.anotar('alinhamento das células de dados de Latitude/Longitude: ' + dados);
        t.confere('células de dados de Latitude e Longitude alinhadas à direita', JSON.parse(dados.replace(/'/g, '"').replace(/None/g, 'null')).every((v) => v === 'right'), true);
        t.anotar('OBSERVAÇÃO: os títulos Latitude/Longitude ficam sem alinhamento à direita (só as células de dados); confirmar com o protótipo.');
      },
    },
    {
      id: '19', titulo: 'Gerar os downloads com o filtro da última filtragem aplicada', origem: 'Caso de Teste 19',
      telas: ['Clientes'],
      esperado: 'Após filtrar com Ambos e alterar para Jurídica sem Filtrar, PDF e xlsx trazem os mesmos clientes da tela (incluindo as pessoas físicas).',
      async executar(t) {
        const { l } = await consulta(t, { pessoas: [D.B, D.C], tipoPessoa: 'Ambos' });
        t.confere('tela com PF e PJ', ids(l), [D.idC, D.idB]);
        const sb = await ap.abrirFiltro(t);
        await ap.clicarOpcao(sb, 'Tipo de pessoa', 'Jurídica');
        const f = await R(t).lerFiltroRelatorioClientes();
        t.confere('filtro alterado para Jurídica sem acionar Filtrar', norm(f.grupos['Tipo de pessoa'].marcado), 'jurídica');
        await fecharFiltro(t);
        const p = await pdf(t, 'Clientes-19.pdf');
        t.confere('PDF traz a pessoa física e a jurídica', /JOÃO ECKEL/i.test(textoPdf(p)) && /HS AGROVETERINARIA/i.test(textoPdf(p)), true);
        const x = await xlsx(t, 'Clientes-19.xlsx');
        t.confere('xlsx traz a pessoa física e a jurídica', /JOÃO ECKEL/i.test(textoXlsx(x)) && /HS AGROVETERINARIA/i.test(textoXlsx(x)), true);
      },
    },
    {
      id: '20', titulo: 'Listar no relatório a pessoa cadastrada sem a marcação de cliente', origem: 'Caso de Teste 20 (risco)',
      telas: ['Clientes', 'Pessoa'],
      esperado: 'Pessoa ativa sem EH_CLIENTE (4217) é listada com o endereço Principal, tanto filtrando-a quanto sem informar o campo Pessoa.',
      async executar(t) {
        await t.confereBanco('4217 está ativa e sem marcação de cliente', 'select EH_CLIENTE+0 cli, INATIVO+0 ina from PESSOA where ID_PESSOA=?', [D.idSemCliente], { cli: 0, ina: 0 });
        const { l } = await consulta(t, { pessoas: [D.semCliente] });
        t.confere('filtrando a pessoa: é listada', ids(l), [D.idSemCliente]);
        const c = cli(l, D.idSemCliente);
        t.confere('com o endereço Principal', c.enderecos.linhas.map((r) => norm(celula(c, r, /tipo endere/i))), ['principal']);
        // sem informar o campo Pessoa (a chamada traz todas): conferir pela resposta da API
        const f = await filtrar(t, { pessoas: [], exibir: exibir() });
        t.confere('sem Pessoa: API respondeu 200', f.api && f.api.status, 200);
        t.anotar(`sem Pessoa: ${f.api.total} clientes na resposta`);
        t.confere('sem Pessoa: a pessoa sem marcação de cliente está entre os listados', f.api.ids.includes(D.idSemCliente), true);
      },
    },
    {
      id: '21', titulo: 'Paginar o PDF sem partir os dados de um cliente entre páginas', origem: 'Caso de Teste 21 (risco)',
      telas: ['Clientes'],
      esperado: 'PDF com várias páginas: nenhum cliente com dados partidos entre páginas, colunas marcadas ocupando a largura, rodapé (emissão, usuário, paginação) em todas as páginas.',
      async executar(t) {
        const { l } = await consulta(t, { tipoPessoa: 'Jurídica', endereco: 'Cobrança', exibir: exibir('Inscrição estadual', 'Telefone', 'Coordenadas geográficas') });
        t.anotar(`clientes na tela: ${l.total}`);
        const r = await pdf(t, 'Clientes-21.pdf');
        t.confere('PDF com mais de uma página', r.paginas > 1, true);
        t.confere('rodapé de emissão em todas as páginas', r.textoPorPagina.every((p) => /Emiss[ãa]o:\s*\d{2}\/\d{2}\/\d{4}/.test(p)), true);
        t.confere('rodapé de usuário em todas as páginas', r.textoPorPagina.every((p) => /Usu[áa]rio:/.test(p)), true);
        t.confere('rodapé de paginação em todas as páginas', r.textoPorPagina.every((p, i) => new RegExp(`${i + 1}\\s*(de|/)\\s*${r.paginas}`).test(p)), true);
        // nenhum cliente partido: o cabeçalho do cliente e o seu último logradouro ficam na mesma página
        const partidos = [];
        for (const c of l.clientes) {
          const pg = r.textoPorPagina.findIndex((p) => new RegExp(`${c.id}\\s*-`).test(p));
          if (pg < 0) { partidos.push(`${c.id} (cabeçalho não encontrado)`); continue; }
          for (const row of (c.enderecos || { linhas: [] }).linhas) {
            const lg = String(celula(c, row, /logradouro/i) || '').split(',')[0].trim().slice(0, 18);
            if (lg && !norm(r.textoPorPagina[pg]).includes(norm(lg))) partidos.push(`${c.id} (${lg})`);
          }
        }
        t.anotar(`clientes possivelmente partidos: ${partidos.length}`);
        t.confere('nenhum cliente com dados partidos entre páginas', partidos.slice(0, 10), []);
        t.anotar('Ocupação da largura da página pelas colunas é conferência visual (validação manual).');
      },
    },
    {
      id: '22', titulo: 'Manter o filtro salvo separado por filial', origem: 'Caso de Teste 22 (risco)',
      telas: ['Clientes'],
      esperado: 'Filtro X aplicado na filial 1000; ao trocar para a 1001 o filtro NÃO vem com X (vem com o que a própria 1001 tinha); na 1001 aplica-se um filtro Y; ao voltar à 1000 vem X (não Y); ao voltar à 1001 vem Y.',
      async executar(t) {
        const X = { pessoas: [D.G], tipoPessoa: 'Física', endereco: 'Principal', ordenar: 'Nome' };
        const Y = { pessoas: [D.semNasc], tipoPessoa: 'Física', endereco: 'Alternativo', ordenar: 'Código', inativo: 2 };
        const trocar = async (codigo) => { await t.tela.abrir(t.p, '/fiscal/configuracao-dfe'); await t.passos.geral.estabelecimento.trocar({ codigo }); };   // tela sem painel lateral cobrindo o topo (só leitura)
        const le = async () => { await R(t).abrirRelatorioClientes(); return R(t).lerFiltroRelatorioClientes(); };
        const eh = (f, y) => ({ pessoa: f.pessoas.map(norm).join('|'), endereco: norm(f.grupos['Endereço'].marcado), ordenar: norm(f.grupos['Ordenar por'].marcado), inativo: norm(f.inativo.rotulo), tipo: norm(f.grupos['Tipo de pessoa'].marcado) });
        const esperado = (o, nomePessoa) => ({ pessoa: norm(nomePessoa), endereco: norm(o.endereco), ordenar: norm(o.ordenar), inativo: norm(['todos', 'somente', 'desconsidera'][o.inativo || 0]), tipo: norm(o.tipoPessoa) });
        await filtrar(t, X);
        try {
          await trocar(1001);
          const s1 = eh(await le());
          t.anotar('filial 1001 ao abrir: ' + JSON.stringify(s1));
          t.confere('filial 1001: o filtro da 1000 (pessoa X) não veio preenchido', s1.pessoa.includes(norm(D.G)), false);
          await filtrar(t, Y);
          await trocar(1000);
          const f1000 = eh(await le());
          t.confere('de volta à 1000: vem o filtro da 1000 (X), não o da 1001', f1000, esperado(X, D.G));
          await trocar(1001);
          const f1001 = eh(await le());
          t.confere('de volta à 1001: vem o filtro da 1001 (Y)', f1001, esperado(Y, D.semNasc));
        } finally {
          await trocar(1000);
        }
        t.anotar('filial logada ao final: ' + (await t.p.locator('.toolbar-btn-empresa').first().innerText()).replace(/\s+/g, ' '));
      },
    },

    // ---------- ADICIONADO — limites/negativos e fluxos vizinhos ----------
    {
      id: 'A1', titulo: 'Dia/mês inicial igual ao final inclui as duas pontas e o intervalo invertido não lista nada', origem: 'ADICIONADO (limite do intervalo de aniversário)',
      telas: ['Clientes'],
      esperado: 'Inicial=final=14/01: lista 4595 (14/01) e não lista 4416/A; intervalo 13/01–15/01 idem; 15/01 a 13/01 (invertido) barrado sem listar.',
      async executar(t) {
        const pessoas = [D.A, D.B, D.B2];
        let { l } = await consulta(t, { pessoas, diaMesInicial: '14/01', diaMesFinal: '14/01' });
        t.confere('inicial = final = 14/01 lista só quem nasce no dia', ids(l), [D.idB]);
        ({ l } = await consulta(t, { pessoas, diaMesInicial: '13/01', diaMesFinal: '15/01' }));
        t.confere('13/01 a 15/01 lista só 4595', ids(l), [D.idB]);
        const f = await filtrar(t, { pessoas, diaMesInicial: '15/01', diaMesFinal: '13/01' });
        t.confere('intervalo invertido não chamou a API', f.semChamada === true || !f.api || !f.api.status, true);
      },
    },
    {
      id: 'A2', titulo: 'Filtros cumulativos: pessoa inativa com Inativo=Desconsidera e com Tipo de pessoa conflitante não lista nada', origem: 'ADICIONADO (critério 3.3 — filtros cumulativos)',
      telas: ['Clientes'],
      esperado: 'Somente + Jurídica: nenhum registro (as 2 inativas são físicas); Somente + Física: as 2 inativas; Somente + Física + Cobrança: 4936 com o endereço de cobrança e 4865 sem o card Endereços. O campo Pessoa não oferece pessoa inativa (observação).',
      async executar(t) {
        await t.confereBanco('as pessoas inativas são todas físicas', 'select count(*) n, sum(EH_PESSOA_FISICA) fis from PESSOA where INATIVO=1', [], { n: 2, fis: 2 });
        let f = await filtrar(t, { inativo: 1, tipoPessoa: 'Jurídica', exibir: exibir('Endereço', 'Cidade', 'UF', 'Inscrição estadual', 'Telefone', 'Tipo de pessoa', 'Coordenadas geográficas') });
        t.confere('inativo Somente + Jurídica não lista nada', f.api.total, 0);
        f = await filtrar(t, { inativo: 1, tipoPessoa: 'Física', exibir: exibir('Endereço', 'Cidade', 'UF', 'Inscrição estadual', 'Telefone', 'Tipo de pessoa', 'Coordenadas geográficas') });
        t.confere('inativo Somente + Física lista as 2 inativas', f.api.ids.slice().sort(), [4865, 4936]);
        const { l } = await consulta(t, { inativo: 1, tipoPessoa: 'Física', endereco: 'Cobrança' });
        const c36 = cli(l, 4936), c65 = cli(l, 4865);
        t.confere('Cobrança: 4936 com o endereço de cobrança', c36 && c36.enderecos && c36.enderecos.linhas.map((r) => norm(celula(c36, r, /tipo endere/i))), ['cobrança']);
        t.confere('Cobrança: 4865 listada sem o card Endereços', !!c65 && !c65.enderecos, true);
        let msg = '';
        try { await filtrar(t, { pessoas: [D.Dn], inativo: 1 }); msg = 'selecionou'; } catch (e) { msg = e.message; }
        t.anotar('OBSERVAÇÃO: tentar selecionar a pessoa inativa 4865 no campo Pessoa → ' + msg.slice(0, 120));
      },
    },
    {
      id: 'A3', titulo: 'Limpar restaura os padrões do filtro', origem: 'ADICIONADO (botão Limpar)',
      telas: ['Clientes'],
      esperado: 'Após Limpar: sem pessoas, Inativo=Todos, Endereço=Todos, Tipo=Ambos, Ordenar=Código, os 9 Exibir marcados, dia/mês vazios.',
      async executar(t) {
        await filtrar(t, { pessoas: [D.B], inativo: 2, endereco: 'Principal', tipoPessoa: 'Física', ordenar: 'Nome', exibir: exibir('Telefone', 'Cidade'), diaMesInicial: '01/01' });
        const sb = await ap.abrirFiltro(t);
        await t.tela.botao(t.p, 'Limpar', { escopo: sb }); await t.tela.pronto(t.p, 800);
        const f = await R(t).lerFiltroRelatorioClientes();
        t.confere('sem pessoas', f.pessoas.length, 0);
        t.confere('Inativo = Todos', norm(f.inativo.rotulo), 'todos');
        t.confere('Endereço = Todos', norm(f.grupos['Endereço'].marcado), 'todos');
        t.confere('Tipo de pessoa = Ambos', norm(f.grupos['Tipo de pessoa'].marcado), 'ambos');
        t.confere('Ordenar por = Código', norm(f.grupos['Ordenar por'].marcado), 'código');
        t.confere('os 9 Exibir marcados', f.grupos['Exibir'].marcados.length, 9);
        t.confere('dia/mês vazios', [f.diaMes.inicial.valor || '', f.diaMes.final.valor || ''], ['', '']);
      },
    },
    {
      id: 'R01', titulo: 'Apresentar o CPF e o Nascimento da pessoa na cor 3D4E5C conforme o protótipo', origem: 'Reprovação 02 (Motivo Reprovação)',
      telas: ['Clientes'],
      esperado: 'No accordion do cliente, o rótulo e o valor do CPF/CNPJ e do Nascimento usam a cor #3D4E5C (rgb 61, 78, 92); vale para pessoa física e jurídica.',
      async executar(t) {
        const COR = '3D4E5C';
        for (const [quem, nome, id] of [['física', D.B, D.idB], ['jurídica', D.C, D.idC]]) {
          const { l } = await consulta(t, { pessoas: [nome] });
          const c = cli(l, id);
          t.confere(`pessoa ${quem} ${id} listada`, !!c, true);
          const r = await R(t).lerCoresDadosPessoaRelatorioClientes();
          t.anotar(`cores (${quem}): ` + JSON.stringify(r.dados.map((d) => [d.rotulo, d.valor, d.hexRotulo, d.hexValor])));
          const docs = r.dados.filter((d) => /^(CPF|CNPJ|Nascimento)$/i.test(d.rotulo));
          t.confere(`${quem}: informações encontradas (CPF/CNPJ${quem === 'física' ? ' e Nascimento' : ''})`, docs.length, quem === 'física' ? 2 : 1);
          for (const d of docs) {
            t.confere(`${quem}: cor do rótulo ${d.rotulo}`, d.hexRotulo, COR, { continuar: true });
            t.confere(`${quem}: cor do valor de ${d.rotulo}`, d.hexValor, COR, { continuar: true });
          }
        }
      },
    },
    {
      id: 'R02', titulo: 'Filtrar por pessoa inativa (IDs 4865 e 4936) no campo Pessoa', origem: 'Reprovação 03 (Motivo Reprovação)',
      telas: ['Clientes'],
      esperado: 'O campo Pessoa permite selecionar as pessoas inativas 4865 e 4936; com Inativo=Todos o relatório lista as duas; com Inativo=Desconsidera não lista nenhuma; com Inativo=Somente lista só elas.',
      async executar(t) {
        await t.confereBanco('4865 e 4936 estão inativas no banco', 'select count(*) n from PESSOA where INATIVO=1 and ID_PESSOA in (4865,4936)', [], { n: 2 });
        const tentar = async (id, nome) => {
          try { const { l } = await consulta(t, { pessoas: [nome], inativo: 0 }); return ids(l); }
          catch (e) { return 'não selecionável no campo Pessoa: ' + String(e.message).split('[passo')[0].trim().slice(0, 140); }
        };
        const r1 = await tentar(4865, D.Dn), r2 = await tentar(4936, 'ADELDATO BILESKI');
        t.confere('4865 selecionada no campo Pessoa e listada (Inativo=Todos)', r1, [4865], { continuar: true });
        t.confere('4936 selecionada no campo Pessoa e listada (Inativo=Todos; o nome também existe na ativa 5026)', Array.isArray(r2) ? r2.slice().sort() : r2, [4936], { continuar: true });
        if (Array.isArray(r1) && Array.isArray(r2)) {
          const r3 = await consulta(t, { pessoas: [D.Dn, 'ADELDATO BILESKI'], inativo: 1 });
          t.confere('Somente: lista as 2 inativas', ids(r3.l).slice().sort(), [4865, 4936], { continuar: true });
          const r4 = await consulta(t, { pessoas: [D.Dn, 'ADELDATO BILESKI'], inativo: 2 });
          t.confere('Desconsidera: não lista as inativas', ids(r4.l), [], { continuar: true });
        }
      },
    },
  ],
};
