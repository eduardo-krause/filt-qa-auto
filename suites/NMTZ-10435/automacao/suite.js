// Suíte NMTZ-10435 — Descontos por item (aba DESCONTOS no card "Preço e custo variáveis").
// AMBIENTE: homologação geral (pessoa confirmou; não existe AT da tarefa). Base SOLLO INSUMOS - 24/09/2026.
// Itens (filial 1): A=2 (UN) B=18 (KG, 3 casas) C=6 D=7 E=8 F=9 G=10 (UN) — nenhum tinha regra no início.
// Campo "Tipo de aplicação" foi RETIRADO (comentário do Jira de 17/11); os casos que o citam são conferidos sem ele.

const I = { A: 2, B: 18, C: 6, D: 7, E: 8, F: 9, G: 10 };
const pc = (v) => String(Math.round(v * 100));          // máscara do % é de centavos: 5 -> "500"
const M = (multiplo, percentual) => ({ tipo: 'MULTIPLOS', multiplo, percentual });
const Q = (de, ate, percentual) => ({ tipo: 'QUANTIDADE', de, ate, percentual });
const MSG_DUP = 'Já existe uma regra de desconto cadastrada para esta quantidade múltipla. Informe uma quantidade diferente.';
const MSG_SOBRE = 'Já existe uma regra de desconto cadastrada para parte ou para toda a faixa de quantidade informada.';
const MSG_FINAL = 'A quantidade final deve ser maior que a quantidade inicial.';
const j = (x) => JSON.stringify(x);
const it = (t) => t.passos.cadastros.item;
const campos = (v) => (v.tipo === 'MULTIPLOS'
  ? [{ id: 'quantidadeMultipla', digitar: String(v.multiplo) }, { id: 'percentualDescontoMultiplos', digitar: pc(v.percentual) }]
  : [{ id: 'quantidadeInicial', digitar: String(v.de) }, { id: 'quantidadeFinal', digitar: String(v.ate) }, { id: 'percentualDescontoQuantidade', digitar: pc(v.percentual) }]);

// deixa o item exatamente com as regras pedidas (pela tela, salvando) e confere o banco
async function definir(t, id, regras) {
  await it(t).definirDescontos({ id, regras });
  const b = await t.banco.consultar('select TIPO_DESCONTO, QUANTIDADE_MULTIPLA m, QUANTIDADE_INICIAL i, QUANTIDADE_FINAL f, PERCENTUAL_DESCONTO p from ITEM_FILIAL_DESCONTO where ID_ITEM_FILIAL = ?', [id]);
  C(t, `preparação: item ${id} com ${regras.length} regra(s) no banco`, b.length, regras.length);
}
// abre a modal para adicionar (com id: abre o item; sem id: usa o item já aberto) e preenche/confirma
async function adicionar(t, v, { id, confirmar = true } = {}) {
  await it(t).abrirModalDescontos({ id, tipo: v.tipo, acao: 'adicionar' });
  return it(t).preencherRegraDeDesconto({ campos: campos(v), confirmar });
}
async function editar(t, id, linha, camposEdicao, { confirmar = true, tipo } = {}) {
  await it(t).abrirModalDescontos({ id, acao: { editar: linha }, tipo });
  return it(t).preencherRegraDeDesconto({ campos: camposEdicao, confirmar });
}
const grade = async (t, id) => (await it(t).lerRegrasDoItem({ id })).grade;
const salvar = (t, id) => it(t).salvarItemComDescontos({ id });
const textosToast = (r) => ((r.confirmacao && r.confirmacao.toasts) || []).join(' | ');
const fecha = (r) => r.confirmacao && r.confirmacao.modalFechou;
const campo = (r, id) => (r.campos || []).find((c) => c.id === id) || {};
const ix = (g, f) => g.findIndex(f);
const esc = (m) => m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const has = (m) => new RegExp(esc(m));
// confere estrito: arrays comparados por inteiro (o motor só compara as chaves do esperado)
const C = (t, d, o, e, op) => t.confere(d, Array.isArray(o) || Array.isArray(e) ? JSON.stringify(o) : o, Array.isArray(e) ? JSON.stringify(e) : e, op);
const semMenu = (a) => (a || []).filter((e) => !/menu-acoes/.test(JSON.stringify(e)));
const sinal = (s) => /^\s*-/.test(String(s));

module.exports = {
  tarefa: 'NMTZ-10435',
  titulo: 'Implementar cadastro e configuração de descontos por item',
  at: { url: 'https://erp-homologacao.viasoftcloud.com.br', base: 'SOLLO INSUMOS - 24/09/2026' },
  dados: I,

  casos: [
    // ───────────── 4.1 aba e modal ─────────────
    { id: 'ct01-aba-descontos-ao-lado-de-custos', titulo: 'Exibir a aba Descontos ao lado da aba Custos', origem: 'Caso de Teste 01', telas: ['Item'],
      esperado: 'Abas do card na ordem VALORES, CUSTOS, DESCONTOS (Descontos logo depois de Custos).',
      async executar(t) {
        await definir(t, I.A, []);
        const r = await it(t).lerRegrasDoItem({ id: I.A });
        const a = r.card.abas.map((x) => x.toUpperCase());
        C(t, 'aba Descontos existe', a.includes('DESCONTOS'), true);
        C(t, 'Descontos logo depois de Custos', a.indexOf('DESCONTOS') - a.indexOf('CUSTOS'), 1);
      } },
    { id: 'ct02-estado-vazio-nenhum-registro', titulo: 'Exibir "Nenhum Registro" na aba Descontos de item sem regra', origem: 'Caso de Teste 02', telas: ['Item'],
      esperado: 'Item sem regra: grade vazia com o texto "Nenhum Registro".',
      async executar(t) {
        await definir(t, I.A, []);
        const r = await it(t).lerRegrasDoItem({ id: I.A });
        C(t, 'texto do estado vazio', r.card.textoCard, /Nenhum Registro/i);
        C(t, 'sem linhas de regra', r.grade.length, 0);
      } },
    { id: 'ct03-botao-adicionar-na-aba', titulo: 'Disponibilizar o botão Adicionar na aba Descontos', origem: 'Caso de Teste 03', telas: ['Item'],
      esperado: 'Botão Adicionar visível e habilitado.',
      async executar(t) {
        const r = await it(t).lerRegrasDoItem({ id: I.A });
        C(t, 'Adicionar existe e visível', [r.card.adicionar.existe, r.card.adicionar.visivel], [true, true]);
        C(t, 'Adicionar habilitado', r.card.adicionar.habilitado, true);
      } },
    { id: 'ct04-adicionar-abre-modal-descontos', titulo: 'Abrir a modal Descontos ao acionar Adicionar', origem: 'Caso de Teste 04', telas: ['Item'],
      esperado: 'Modal "Descontos" aberta.',
      async executar(t) {
        const r = await it(t).abrirModalDescontos({ id: I.A, acao: 'adicionar' });
        C(t, 'modal aberta', r.modal.aberta, true);
        C(t, 'título da modal', r.modal.titulo, /Descontos/);
      } },
    { id: 'ct05-tipo-de-desconto-dropdown-obrigatorio', titulo: 'Tipo de desconto é dropdown obrigatório (Salvar sem escolher é bloqueado)', origem: 'Caso de Teste 05', telas: ['Item'],
      esperado: 'Dropdown "Tipo de desconto"; Salvar sem escolher não fecha a modal e indica o campo obrigatório; nada gravado.',
      async executar(t) {
        await definir(t, I.A, []);
        const a = await it(t).abrirModalDescontos({ id: I.A, acao: 'adicionar', listarOpcoes: true });
        C(t, 'campo de tipo é dropdown com opções', (a.modal.tipo.opcoes || []).length >= 2, true);
        const r = await it(t).preencherRegraDeDesconto({ campos: [], confirmar: true });
        C(t, 'modal continua aberta', fecha(r), false);
        C(t, 'campo indicado como obrigatório', j(r.confirmacao.mensagensInline) + j(r.confirmacao.modalDepois), /Obrigat/i);
        await it(t).fecharModalDeDescontos({ como: 'botao' });
        C(t, 'nada gravado', (await t.banco.valor('select count(*) from ITEM_FILIAL_DESCONTO where ID_ITEM_FILIAL = ?', [I.A])), 0);
      } },
    { id: 'ct06-opcoes-do-tipo-de-desconto', titulo: 'Opções do Tipo de desconto: múltiplos e quantidade', origem: 'Caso de Teste 06', telas: ['Item'],
      esperado: 'Opções "Desconto por múltiplos" e "Desconto por quantidade".',
      async executar(t) {
        const r = await it(t).abrirModalDescontos({ id: I.A, acao: 'adicionar', listarOpcoes: true });
        const o = r.modal.tipo.opcoes.map((x) => x.toLowerCase()).join('|');
        C(t, 'opção múltiplos', o, /desconto por múltiplos/);
        C(t, 'opção quantidade', o, /desconto por quantidade/);
      } },
    { id: 'ct07-botoes-fechar-e-salvar-da-modal', titulo: 'Botões Fechar e Salvar na modal Descontos', origem: 'Caso de Teste 07', telas: ['Item'],
      esperado: 'Rodapé da modal com Fechar e Salvar.',
      async executar(t) {
        const r = await it(t).abrirModalDescontos({ id: I.A, acao: 'adicionar' });
        C(t, 'botões da modal', r.modal.botoes.join('|'), /Fechar/);
        C(t, 'botões da modal', r.modal.botoes.join('|'), /Salvar/);
      } },
    { id: 'ct08-fechar-modal-sem-salvar', titulo: 'Fechar a modal sem aplicar inclusão nem edição', origem: 'Caso de Teste 08', telas: ['Item'],
      esperado: 'Incluir 20/8 e Fechar: grade só com a regra 10/5. Editar a 10 para 9% e Fechar: continua 5,00%. Nada novo no banco.',
      async executar(t) {
        await definir(t, I.C, [M(10, 5)]);
        await it(t).abrirModalDescontos({ id: I.C, acao: 'adicionar' });
        await it(t).preencherRegraDeDesconto({ campos: campos(M(20, 8)), confirmar: false });
        const f1 = await it(t).fecharModalDeDescontos({ como: 'botao' });
        C(t, 'modal fechou (inclusão)', f1.modalFechou, true);
        C(t, 'grade sem a regra 20', f1.grade.map((r) => r.multiplo), [10]);
        await it(t).abrirModalDescontos({ acao: { editar: 0 } });
        await it(t).preencherRegraDeDesconto({ campos: [{ id: 'percentualDescontoMultiplos', digitar: pc(9) }], confirmar: false });
        const f2 = await it(t).fecharModalDeDescontos({ como: 'botao' });
        C(t, 'modal fechou (edição)', f2.modalFechou, true);
        C(t, 'regra 10 continua com 5%', f2.grade.map((r) => [r.multiplo, r.percentual]), [[10, 5]]);
        C(t, 'banco inalterado', (await grade(t, I.C)).length, 1);
      } },
    { id: 'ct09-salvar-regra-fecha-modal-e-grava', titulo: 'Salvar a regra fecha a modal, entra na grade e grava ao salvar o item', origem: 'Caso de Teste 09', telas: ['Item'],
      esperado: 'Modal fecha; regra 10/5% na grade; só ao salvar o item aparece em ITEM_FILIAL_DESCONTO; reabrindo, continua.',
      async executar(t) {
        await definir(t, I.A, []);
        const r = await adicionar(t, M(10, 5), { id: I.A });
        C(t, 'modal fechou ao salvar', fecha(r), true);
        C(t, 'regra na grade', r.grade.map((x) => [x.multiplo, x.percentual]), [[10, 5]]);
        C(t, 'banco ainda vazio antes de salvar o item', (await t.banco.valor('select count(*) from ITEM_FILIAL_DESCONTO where ID_ITEM_FILIAL = ?', [I.A])), 0);
        const s = await salvar(t, I.A);
        C(t, 'item salvo', s.status, 'salvo');
        C(t, 'banco', s.banco.map((x) => [x.tipo, x.multiplo, x.percentual]), [['MULTIPLOS', 10, 5]]);
        C(t, 'após reabrir a regra continua', (await grade(t, I.A)).map((x) => [x.multiplo, x.percentual]), [[10, 5]]);
      } },
    // ───────────── 4.2 múltiplos ─────────────
    { id: 'ct10-campos-do-desconto-por-multiplos', titulo: 'Campos exibidos ao escolher Desconto por múltiplos', origem: 'Caso de Teste 10 + comentário de 17/11 (Tipo de aplicação retirado)', telas: ['Item'],
      esperado: 'Quantidade múltipla e % Desconto. "Tipo de aplicação" não existe mais (retirado a pedido do cliente, comentário de 17/11).',
      async executar(t) {
        await definir(t, I.A, []);
        const r = await it(t).abrirModalDescontos({ id: I.A, tipo: 'MULTIPLOS', acao: 'adicionar' });
        const ids = r.modal.campos.map((c) => c.id);
        C(t, 'campos', ids.includes('quantidadeMultipla') && ids.includes('percentualDescontoMultiplos'), true);
        t.anotar('Tipo de aplicação presente na modal: ' + (j(r.modal).match(/aplica/i) ? 'SIM' : 'não (conforme comentário de 17/11)'));
      } },
    { id: 'ct11-quantidade-multipla-so-inteiros', titulo: 'Quantidade múltipla aceita só inteiros digitados', origem: 'Caso de Teste 11', telas: ['Item'],
      esperado: 'abc → vazio; 2,5 → sem vírgula/decimal; 10 → 10.',
      async executar(t) {
        await it(t).abrirModalDescontos({ id: I.A, tipo: 'MULTIPLOS', acao: 'adicionar' });
        const r = await it(t).preencherRegraDeDesconto({ campos: ['abc', '2,5', '10'].map((d) => ({ id: 'quantidadeMultipla', digitar: d })), confirmar: false });
        C(t, 'abc', r.campos[0].exibidoAoSair, '');
        C(t, '2,5 sem decimal', r.campos[1].exibidoAoSair, /^[0-9]*$/);
        t.anotar('2,5 digitado ficou "' + r.campos[1].exibidoAoSair + '" (vírgula descartada, dígitos concatenados)');
        C(t, '10', r.campos[2].exibidoAoSair, '10');
        await it(t).fecharModalDeDescontos({ como: 'botao' });
      } },
    { id: 'ct12-quantidade-multipla-zero-ou-negativa', titulo: 'Bloquear Quantidade múltipla zero ou negativa', origem: 'Caso de Teste 12', telas: ['Item'],
      esperado: '0: Salvar bloqueado (Valor inválido). -5: o sinal não é aceito (valor nunca fica negativo).',
      async executar(t) {
        await it(t).abrirModalDescontos({ id: I.A, tipo: 'MULTIPLOS', acao: 'adicionar' });
        const r = await it(t).preencherRegraDeDesconto({ campos: [{ id: 'quantidadeMultipla', digitar: '0' }, { id: 'percentualDescontoMultiplos', digitar: pc(5) }], confirmar: true });
        C(t, '0: modal não fechou', fecha(r), false);
        C(t, '0: mensagem', j(r.confirmacao.mensagensInline) + j(r.campos), /inv[aá]lido/i);
        const n = await it(t).preencherRegraDeDesconto({ campos: [{ id: 'quantidadeMultipla', digitar: '-5' }], confirmar: false });
        C(t, '-5: sem sinal negativo', sinal(n.campos[0].exibidoAoSair), false);
        t.anotar('-5 digitado ficou "' + n.campos[0].exibidoAoSair + '"');
        await it(t).fecharModalDeDescontos({ como: 'botao' });
      } },
    { id: 'ct13-percentual-multiplos-digitacao', titulo: '% Desconto (múltiplos): só números, até 2 casas, com símbolo %', origem: 'Caso de Teste 13', telas: ['Item'],
      esperado: 'abc → vazio; 5,555 → no máximo 2 casas; 5,50 → "5,50%".',
      async executar(t) {
        await it(t).abrirModalDescontos({ id: I.A, tipo: 'MULTIPLOS', acao: 'adicionar' });
        const r = await it(t).preencherRegraDeDesconto({ campos: ['abc', '5,555', '550'].map((d) => ({ id: 'percentualDescontoMultiplos', digitar: d })), confirmar: false });
        C(t, 'abc', r.campos[0].exibidoAoSair, '');
        C(t, '5,555 com no máximo 2 casas', r.campos[1].exibidoAoSair, /^\d+,\d{2}%$/);
        t.anotar('5,555 digitado ficou "' + r.campos[1].exibidoAoSair + '" (máscara de centavos: dígitos deslocam)');
        C(t, '550 mostra 5,50%', r.campos[2].exibidoAoSair, '5,50%');
        await it(t).fecharModalDeDescontos({ como: 'botao' });
      } },
    { id: 'ct14-percentual-multiplos-limites-5-50-100-0', titulo: 'Salvar regra por múltiplos com % 5,50, 100 e 0', origem: 'Caso de Teste 14', telas: ['Item'],
      esperado: 'Três regras (5→5,50%, 10→100%, 20→0%) salvas, listadas e gravadas no banco.',
      async executar(t) {
        await definir(t, I.A, []);
        await adicionar(t, M(5, 5.5), { id: I.A });
        await adicionar(t, M(10, 100));
        await adicionar(t, M(20, 0));
        const g = await it(t).lerRegrasDoItem({ id: I.A, reabrir: false });
        C(t, 'grade antes de salvar', g.grade.map((x) => [x.multiplo, x.percentual]), [[5, 5.5], [10, 100], [20, 0]]);
        const s = await salvar(t, I.A);
        C(t, 'banco', s.banco.map((x) => [x.multiplo, x.percentual]), [[5, 5.5], [10, 100], [20, 0]]);
      } },
    { id: 'ct15-percentual-multiplos-negativo-ou-acima-de-100', titulo: 'Bloquear % negativo ou acima de 100 (múltiplos)', origem: 'Caso de Teste 15', telas: ['Item'],
      esperado: '100,01 bloqueado (Valor inválido). -1: sinal descartado, nunca negativo.',
      async executar(t) {
        await it(t).abrirModalDescontos({ id: I.A, tipo: 'MULTIPLOS', acao: 'adicionar' });
        const r = await it(t).preencherRegraDeDesconto({ campos: [{ id: 'quantidadeMultipla', digitar: '10' }, { id: 'percentualDescontoMultiplos', digitar: '10001' }], confirmar: true });
        C(t, '100,01 exibido', r.campos[1].exibidoAoSair, '100,01%');
        C(t, '100,01: modal não fechou', fecha(r), false);
        C(t, '100,01: mensagem', j(r.confirmacao.mensagensInline) + j(r.campos), /inv[aá]lido/i);
        const n = await it(t).preencherRegraDeDesconto({ campos: [{ id: 'percentualDescontoMultiplos', digitar: '-1' }], confirmar: false });
        C(t, '-1 sem sinal negativo', sinal(n.campos[0].exibidoAoSair), false);
        t.anotar('-1 digitado ficou "' + n.campos[0].exibidoAoSair + '"');
        await it(t).fecharModalDeDescontos({ como: 'botao' });
      } },
    { id: 'ct16-tipo-de-aplicacao-retirado', titulo: 'Tipo de aplicação (múltiplos): campo retirado pelo cliente — conferir que não existe', origem: 'Caso de Teste 16 + comentário Jira de 17/11', telas: ['Item'],
      esperado: 'CASO OBSOLETO: o comentário de 17/11 diz que o campo foi retirado e pode ser desconsiderado. Conferido apenas que a modal não tem o campo (decisão formal: PO).',
      async executar(t) {
        const r = await it(t).abrirModalDescontos({ id: I.A, tipo: 'MULTIPLOS', acao: 'adicionar' });
        C(t, 'modal não tem Tipo de aplicação', j(r.modal.campos) + r.modal.textoForm, /^(?!.*aplica[cç][aã]o)/is);
        t.anotar('CT16 (e a parte de aplicação de CT10/14/18/20/21/24) depende da PO confirmar a retirada do campo.');
        await it(t).fecharModalDeDescontos({ como: 'botao' });
      } },
    { id: 'ct17-varias-regras-multiplos-quantidades-diferentes', titulo: 'Várias regras por múltiplos (5, 10 e 20) no mesmo item', origem: 'Caso de Teste 17', telas: ['Item'],
      esperado: 'Três regras listadas e gravadas.',
      async executar(t) {
        await definir(t, I.A, []);
        await adicionar(t, M(5, 5), { id: I.A });
        await adicionar(t, M(10, 5));
        await adicionar(t, M(20, 5));
        const s = await salvar(t, I.A);
        C(t, 'banco', s.banco.map((x) => x.multiplo), [5, 10, 20]);
        C(t, 'grade após reabrir', (await grade(t, I.A)).map((x) => x.multiplo), [5, 10, 20]);
      } },
    { id: 'ct18-multiplos-quantidade-repetida-independe-do-percentual', titulo: 'Bloquear regra por múltiplos com quantidade já cadastrada, com outro percentual', origem: 'Caso de Teste 18', telas: ['Item'],
      esperado: 'Quantidade 10 já existe: com 8% e com 5% o salvamento é bloqueado; continua uma única regra 10.',
      async executar(t) {
        await definir(t, I.C, [M(10, 5)]);
        const r1 = await adicionar(t, M(10, 8), { id: I.C });
        C(t, '10/8%: modal não fechou', fecha(r1), false);
        C(t, '10/8%: mensagem de duplicidade', textosToast(r1), /J[aá] existe uma regra/);
        await it(t).fecharModalDeDescontos({ como: 'botao' });
        const r2 = await adicionar(t, M(10, 5));
        C(t, '10/5%: modal não fechou', fecha(r2), false);
        const f = await it(t).fecharModalDeDescontos({ como: 'botao' });
        C(t, 'grade com uma regra 10', f.grade.map((x) => x.multiplo), [10]);
      } },
    { id: 'ct19-mensagem-exata-de-duplicidade-multiplos', titulo: 'Mensagem de duplicidade de quantidade múltipla', origem: 'Caso de Teste 19', telas: ['Item'],
      esperado: `Mensagem "${MSG_DUP}" e regra não incluída.`,
      async executar(t) {
        await definir(t, I.C, [M(10, 5)]);
        const r = await adicionar(t, M(10, 7), { id: I.C });
        C(t, 'mensagem exata', textosToast(r), has(MSG_DUP));
        const f = await it(t).fecharModalDeDescontos({ como: 'botao' });
        C(t, 'regra não incluída', f.grade.length, 1);
      } },
    { id: 'ct20-multiplos-campos-obrigatorios-em-branco', titulo: 'Bloquear regra por múltiplos com campos em branco', origem: 'Caso de Teste 20', telas: ['Item'],
      esperado: 'Salvar sem preencher: modal aberta e Quantidade múltipla e % Desconto marcados como Obrigatório.',
      async executar(t) {
        await it(t).abrirModalDescontos({ id: I.A, tipo: 'MULTIPLOS', acao: 'adicionar' });
        const r = await it(t).preencherRegraDeDesconto({ campos: [], confirmar: true });
        C(t, 'modal aberta', fecha(r), false);
        const m = j(r.confirmacao.mensagensInline) + j(r.confirmacao.modalDepois);
        C(t, 'pendências indicadas (2 campos)', (m.match(/Obrigat[oó]rio/gi) || []).length >= 2, true);
        await it(t).fecharModalDeDescontos({ como: 'botao' });
      } },
    { id: 'ct21-grade-multiplos-colunas-e-linha', titulo: 'Grade de múltiplos: colunas e linha', origem: 'Caso de Teste 21 (sem Tipo de aplicação)', telas: ['Item'],
      esperado: 'Colunas Tipo de desconto, Quantidade múltipla, % Desconto, Ações; linha "Desconto por múltiplos | 10 | 5,00%".',
      async executar(t) {
        await definir(t, I.A, []);
        const r = await adicionar(t, M(10, 5), { id: I.A });
        C(t, 'colunas', r.card.colunas.slice(0, 3), ['Tipo de desconto', 'Quantidade múltipla', '% Desconto']);
        C(t, 'linha', r.card.linhasBrutas[0].slice(0, 3), ['Desconto por múltiplos', '10', '5,00%']);
        t.anotar('Jira CT21 espera também "Volume total" na linha (Tipo de aplicação retirado).');
      } },
    { id: 'ct22-icones-editar-e-excluir-multiplos', titulo: 'Ícones de lápis e lixeira na regra por múltiplos', origem: 'Caso de Teste 22', telas: ['Item'],
      esperado: 'Coluna Ações com lápis (Editar) e lixeira (Remover).',
      async executar(t) {
        await definir(t, I.F, [M(10, 5)]);
        const r = await it(t).lerRegrasDoItem({ id: I.F });
        const h = r.card.acoesPorLinha[0].htmlAcoes;
        C(t, 'lápis', h, /pencil/i);
        C(t, 'lixeira', h, /trash/i);
      } },
    { id: 'ct23-lapis-carrega-valores-multiplos', titulo: 'Lápis reabre a modal com os valores salvos (múltiplos)', origem: 'Caso de Teste 23', telas: ['Item'],
      esperado: 'Tipo "Desconto por múltiplos", Quantidade múltipla 10, % 5,00%.',
      async executar(t) {
        await definir(t, I.F, [M(10, 5)]);
        const r = await it(t).abrirModalDescontos({ id: I.F, acao: { editar: 0 } });
        C(t, 'tipo', r.modal.tipo.selecionado, /m[uú]ltiplos/i);
        const v = (id) => r.modal.campos.find((c) => c.id === id).valor;
        C(t, 'quantidade múltipla', v('quantidadeMultipla'), '10');
        C(t, 'percentual', v('percentualDescontoMultiplos'), '5,00%');
        await it(t).fecharModalDeDescontos({ como: 'botao' });
      } },
    { id: 'ct24-editar-multiplos-mantendo-quantidade', titulo: 'Editar regra por múltiplos mantendo a quantidade, sem acusar duplicidade', origem: 'Caso de Teste 24 / plano "Bloquear quantidade múltipla repetida" passo 3', telas: ['Item'],
      esperado: 'Item com 5, 10 e 20: editar a 10 só mudando % salva sem mensagem de duplicidade.',
      async executar(t) {
        await definir(t, I.D, [M(5, 5), M(10, 5), M(20, 5)]);
        const g = await grade(t, I.D);
        const r = await editar(t, I.D, ix(g, (x) => x.multiplo === 10), [{ id: 'percentualDescontoMultiplos', digitar: pc(7) }]);
        C(t, 'modal fechou', fecha(r), true);
        C(t, 'sem mensagem de duplicidade', textosToast(r), /^(?!.*J[aá] existe uma regra)/s);
      } },
    { id: 'ct25-editar-multiplos-para-quantidade-ja-usada', titulo: 'Bloquear edição de múltiplos para quantidade já usada em outra regra', origem: 'Caso de Teste 25 / plano passo 4', telas: ['Item'],
      esperado: 'Editar 10 para 20: bloqueado com a mensagem de duplicidade; regras 5, 10 e 20 intactas.',
      async executar(t) {
        await definir(t, I.D, [M(5, 5), M(10, 5), M(20, 5)]);
        const g = await grade(t, I.D);
        const r = await editar(t, I.D, ix(g, (x) => x.multiplo === 10), [{ id: 'quantidadeMultipla', digitar: '20' }]);
        C(t, 'modal não fechou', fecha(r), false);
        C(t, 'mensagem exata', textosToast(r), has(MSG_DUP));
        const f = await it(t).fecharModalDeDescontos({ como: 'botao' });
        C(t, 'grade intacta', f.grade.map((x) => x.multiplo), [5, 10, 20]);
      } },
    { id: 'ct26-grade-reflete-edicao-multiplos', titulo: 'Grade reflete a edição de % da regra por múltiplos', origem: 'Caso de Teste 26', telas: ['Item'],
      esperado: 'Regra 10 com 6%; regras 5 e 20 com 5%; gravado ao salvar o item.',
      async executar(t) {
        await definir(t, I.D, [M(5, 5), M(10, 5), M(20, 5)]);
        const g = await grade(t, I.D);
        const r = await editar(t, I.D, ix(g, (x) => x.multiplo === 10), [{ id: 'percentualDescontoMultiplos', digitar: pc(6) }]);
        C(t, 'modal fechou', fecha(r), true);
        C(t, 'grade', r.grade.map((x) => [x.multiplo, x.percentual]), [[5, 5], [10, 6], [20, 5]]);
        const s = await salvar(t, I.D);
        C(t, 'banco', s.banco.map((x) => [x.multiplo, x.percentual]), [[5, 5], [10, 6], [20, 5]]);
      } },
    { id: 'ct27-excluir-regra-multiplos-pela-lixeira', titulo: 'Excluir regra por múltiplos pela lixeira', origem: 'Caso de Teste 27', telas: ['Item'],
      esperado: 'Confirma a exclusão; sobram 5 e 20; Adicionar continua habilitado; gravado ao salvar.',
      async executar(t) {
        await definir(t, I.D, [M(5, 5), M(10, 5), M(20, 5)]);
        const g = await grade(t, I.D);
        const r = await it(t).excluirRegraDeDesconto({ linha: ix(g, (x) => x.multiplo === 10), confirmar: true });
        t.anotar('Diálogo da exclusão: ' + j(r.dialogoConfirmacao));
        C(t, 'grade', r.grade.map((x) => x.multiplo), [5, 20]);
        C(t, 'Adicionar habilitado', r.card.adicionar.habilitado, true);
        const s = await salvar(t, I.D);
        C(t, 'banco', s.banco.map((x) => x.multiplo), [5, 20]);
      } },
    { id: 'ct28-quantidade-multipla-liberada-apos-exclusao', titulo: 'Quantidade múltipla liberada para novo cadastro depois da exclusão', origem: 'Caso de Teste 28', telas: ['Item'],
      esperado: 'Excluir a regra 10 e cadastrar de novo a 10 com outro %: sem duplicidade; grade e banco com a 10.',
      async executar(t) {
        await definir(t, I.D, [M(5, 5), M(10, 5), M(20, 5)]);
        const g = await grade(t, I.D);
        await it(t).excluirRegraDeDesconto({ id: I.D, linha: ix(g, (x) => x.multiplo === 10), confirmar: true });
        const r = await adicionar(t, M(10, 7));
        C(t, 'modal fechou', fecha(r), true);
        C(t, 'sem duplicidade', textosToast(r), /^(?!.*J[aá] existe uma regra)/s);
        const s = await salvar(t, I.D);
        C(t, 'banco', s.banco.map((x) => [x.multiplo, x.percentual]), [[5, 5], [10, 7], [20, 5]]);
      } },
    // ───────────── 4.3 quantidade ─────────────
    { id: 'ct29-campos-do-desconto-por-quantidade', titulo: 'Campos exibidos ao escolher Desconto por quantidade', origem: 'Caso de Teste 29', telas: ['Item'],
      esperado: 'Qtd inicial, Qtd final e % Desconto.',
      async executar(t) {
        await definir(t, I.A, []);
        const r = await it(t).abrirModalDescontos({ id: I.A, tipo: 'QUANTIDADE', acao: 'adicionar' });
        const ids = r.modal.campos.map((c) => c.id);
        C(t, 'campos', ['quantidadeInicial', 'quantidadeFinal', 'percentualDescontoQuantidade'].every((x) => ids.includes(x)), true);
        await it(t).fecharModalDeDescontos({ como: 'botao' });
      } },
    { id: 'ct30-qtd-inicial-somente-numerica', titulo: 'Qtd inicial aceita só valores numéricos', origem: 'Caso de Teste 30', telas: ['Item'],
      esperado: 'abc → vazio; 12 → 12 (item A, unidade sem casas).',
      async executar(t) {
        await it(t).abrirModalDescontos({ id: I.A, tipo: 'QUANTIDADE', acao: 'adicionar' });
        const r = await it(t).preencherRegraDeDesconto({ campos: ['abc', '12'].map((d) => ({ id: 'quantidadeInicial', digitar: d })), confirmar: false });
        C(t, 'abc', r.campos[0].exibidoAoSair, '');
        C(t, '12', r.campos[1].exibidoAoSair, '12');
        await it(t).fecharModalDeDescontos({ como: 'botao' });
      } },
    { id: 'ct31-qtd-inicial-zero-ou-negativa', titulo: 'Bloquear Qtd inicial zero ou negativa', origem: 'Caso de Teste 31', telas: ['Item'],
      esperado: '0 bloqueado (Valor inválido); -1: sinal descartado.',
      async executar(t) {
        await it(t).abrirModalDescontos({ id: I.A, tipo: 'QUANTIDADE', acao: 'adicionar' });
        const r = await it(t).preencherRegraDeDesconto({ campos: [{ id: 'quantidadeInicial', digitar: '0' }, { id: 'quantidadeFinal', digitar: '5' }, { id: 'percentualDescontoQuantidade', digitar: pc(5) }], confirmar: true });
        C(t, '0: modal não fechou', fecha(r), false);
        C(t, '0: mensagem', j(r.confirmacao.mensagensInline) + j(r.campos), /inv[aá]lido/i);
        const n = await it(t).preencherRegraDeDesconto({ campos: [{ id: 'quantidadeInicial', digitar: '-1' }], confirmar: false });
        C(t, '-1 sem sinal negativo', sinal(n.campos[0].exibidoAoSair), false);
        await it(t).fecharModalDeDescontos({ como: 'botao' });
      } },
    { id: 'ct32-qtd-final-somente-numerica', titulo: 'Qtd final aceita só valores numéricos', origem: 'Caso de Teste 32', telas: ['Item'],
      esperado: 'abc → vazio; 20 → 20.',
      async executar(t) {
        await it(t).abrirModalDescontos({ id: I.A, tipo: 'QUANTIDADE', acao: 'adicionar' });
        const r = await it(t).preencherRegraDeDesconto({ campos: ['abc', '20'].map((d) => ({ id: 'quantidadeFinal', digitar: d })), confirmar: false });
        C(t, 'abc', r.campos[0].exibidoAoSair, '');
        C(t, '20', r.campos[1].exibidoAoSair, '20');
        await it(t).fecharModalDeDescontos({ como: 'botao' });
      } },
    { id: 'ct33-qtd-final-menor-ou-igual-a-inicial', titulo: 'Bloquear Qtd final menor ou igual à inicial', origem: 'Caso de Teste 33', telas: ['Item'],
      esperado: `5/5 e 10/5: aviso "${MSG_FINAL}"; nada incluído.`,
      async executar(t) {
        await definir(t, I.A, []);
        for (const [de, ate] of [[5, 5], [10, 5]]) {
          const r = await adicionar(t, Q(de, ate, 5), { id: de === 5 ? I.A : undefined });
          C(t, `${de}/${ate}: modal não fechou`, fecha(r), false);
          C(t, `${de}/${ate}: aviso`, textosToast(r), has(MSG_FINAL));
          await it(t).fecharModalDeDescontos({ como: 'botao' });
        }
        C(t, 'grade vazia', (await it(t).lerRegrasDoItem({ id: I.A, reabrir: false })).grade.length, 0);
      } },
    { id: 'ct34-percentual-faixa-digitacao', titulo: '% Desconto (faixa): só números, até 2 casas, com %', origem: 'Caso de Teste 34', telas: ['Item'],
      esperado: 'abc → vazio; 5,555 → no máximo 2 casas; 5,50 → "5,50%".',
      async executar(t) {
        await it(t).abrirModalDescontos({ id: I.A, tipo: 'QUANTIDADE', acao: 'adicionar' });
        const r = await it(t).preencherRegraDeDesconto({ campos: ['abc', '5,555', '550'].map((d) => ({ id: 'percentualDescontoQuantidade', digitar: d })), confirmar: false });
        C(t, 'abc', r.campos[0].exibidoAoSair, '');
        C(t, '5,555 com no máximo 2 casas', r.campos[1].exibidoAoSair, /^\d+,\d{2}%$/);
        C(t, '550 mostra 5,50%', r.campos[2].exibidoAoSair, '5,50%');
        await it(t).fecharModalDeDescontos({ como: 'botao' });
      } },
    { id: 'ct35-faixa-percentual-limites-5-50-100-0', titulo: 'Salvar faixa com % 5,50, 100 e 0', origem: 'Caso de Teste 35', telas: ['Item'],
      esperado: 'Faixas 1-5@5,50, 6-10@100 e 11-15@0 salvas e gravadas.',
      async executar(t) {
        await definir(t, I.A, []);
        await adicionar(t, Q(1, 5, 5.5), { id: I.A });
        await adicionar(t, Q(6, 10, 100));
        await adicionar(t, Q(11, 15, 0));
        const s = await salvar(t, I.A);
        C(t, 'banco', s.banco.map((x) => [x.de, x.ate, x.percentual]), [[1, 5, 5.5], [6, 10, 100], [11, 15, 0]]);
      } },
    { id: 'ct36-faixa-percentual-negativo-ou-acima-de-100', titulo: 'Bloquear % da faixa negativo ou acima de 100', origem: 'Caso de Teste 36', telas: ['Item'],
      esperado: '100,01 bloqueado; -1 sem sinal negativo.',
      async executar(t) {
        await it(t).abrirModalDescontos({ id: I.A, tipo: 'QUANTIDADE', acao: 'adicionar' });
        const r = await it(t).preencherRegraDeDesconto({ campos: [{ id: 'quantidadeInicial', digitar: '1' }, { id: 'quantidadeFinal', digitar: '5' }, { id: 'percentualDescontoQuantidade', digitar: '10001' }], confirmar: true });
        C(t, '100,01: modal não fechou', fecha(r), false);
        C(t, '100,01: mensagem', j(r.confirmacao.mensagensInline) + j(r.campos), /inv[aá]lido/i);
        const n = await it(t).preencherRegraDeDesconto({ campos: [{ id: 'percentualDescontoQuantidade', digitar: '-1' }], confirmar: false });
        C(t, '-1 sem sinal negativo', sinal(n.campos[0].exibidoAoSair), false);
        await it(t).fecharModalDeDescontos({ como: 'botao' });
      } },
    { id: 'ct37-varias-faixas-sem-sobreposicao', titulo: 'Várias faixas sem sobreposição no mesmo item', origem: 'Caso de Teste 37', telas: ['Item'],
      esperado: 'Faixas 1-5, 6-10 e 11-15 salvas.',
      async executar(t) {
        await definir(t, I.A, []);
        await adicionar(t, Q(1, 5, 2), { id: I.A });
        await adicionar(t, Q(6, 10, 5));
        await adicionar(t, Q(11, 15, 8));
        const s = await salvar(t, I.A);
        C(t, 'banco', s.banco.map((x) => [x.de, x.ate, x.percentual]), [[1, 5, 2], [6, 10, 5], [11, 15, 8]]);
      } },
    { id: 'ct38-faixa-sobreposta-bloqueada', titulo: 'Bloquear faixa sobreposta (limite, duplicada, parcial, que engloba)', origem: 'Caso de Teste 38 / plano "Bloquear faixa de quantidade sobreposta"', telas: ['Item'],
      esperado: `Com 1-5 e 6-10: 5-10, 1-5, 4-8 e 1-10 bloqueadas com "${MSG_SOBRE}"; grade segue com 2 faixas.`,
      async executar(t) {
        await definir(t, I.E, [Q(1, 5, 2), Q(6, 10, 5)]);
        let primeira = true;
        for (const [de, ate] of [[5, 10], [1, 5], [4, 8], [1, 10]]) {
          const r = await adicionar(t, Q(de, ate, 3), { id: primeira ? I.E : undefined }); primeira = false;
          C(t, `${de}-${ate}: modal não fechou`, fecha(r), false);
          C(t, `${de}-${ate}: mensagem`, textosToast(r), has(MSG_SOBRE));
          await it(t).fecharModalDeDescontos({ como: 'botao' });
        }
        C(t, 'grade com 2 faixas', (await it(t).lerRegrasDoItem({ id: I.E, reabrir: false })).grade.map((x) => [x.de, x.ate]), [[1, 5], [6, 10]]);
      } },
    { id: 'ct39-faixa-posterior-permitida', titulo: 'Permitir faixa posterior 11-15', origem: 'Caso de Teste 39', telas: ['Item'],
      esperado: 'Com 1-5 e 6-10, a faixa 11-15 entra e é gravada.',
      async executar(t) {
        await definir(t, I.E, [Q(1, 5, 2), Q(6, 10, 5)]);
        const r = await adicionar(t, Q(11, 15, 8), { id: I.E });
        C(t, 'modal fechou', fecha(r), true);
        const s = await salvar(t, I.E);
        C(t, 'banco', s.banco.map((x) => [x.de, x.ate]), [[1, 5], [6, 10], [11, 15]]);
      } },
    { id: 'ct40-faixa-campos-obrigatorios-em-branco', titulo: 'Bloquear faixa com campos em branco', origem: 'Caso de Teste 40', telas: ['Item'],
      esperado: 'Salvar sem preencher: modal aberta e Qtd inicial, Qtd final e % Desconto como Obrigatório.',
      async executar(t) {
        await it(t).abrirModalDescontos({ id: I.A, tipo: 'QUANTIDADE', acao: 'adicionar' });
        const r = await it(t).preencherRegraDeDesconto({ campos: [], confirmar: true });
        C(t, 'modal aberta', fecha(r), false);
        const m = j(r.confirmacao.mensagensInline) + j(r.confirmacao.modalDepois);
        C(t, '3 pendências indicadas', (m.match(/Obrigat[oó]rio/gi) || []).length >= 3, true);
        await it(t).fecharModalDeDescontos({ como: 'botao' });
      } },
    { id: 'ct41-grade-faixa-colunas-e-linha', titulo: 'Grade de faixas: colunas e linha', origem: 'Caso de Teste 41', telas: ['Item'],
      esperado: 'Colunas Tipo de desconto, Qtd inicial, Qtd final, % Desconto; linha "Desconto por quantidade | 1 | 5 | 2,00%".',
      async executar(t) {
        await definir(t, I.A, []);
        const r = await adicionar(t, Q(1, 5, 2), { id: I.A });
        C(t, 'colunas', r.card.colunas.slice(0, 4), ['Tipo de desconto', 'Qtd inicial', 'Qtd final', '% Desconto']);
        C(t, 'linha', r.card.linhasBrutas[0].slice(0, 4), ['Desconto por quantidade', '1', '5', '2,00%']);
      } },
    { id: 'ct42-icones-editar-e-excluir-faixa', titulo: 'Ícones de lápis e lixeira na faixa', origem: 'Caso de Teste 42', telas: ['Item'],
      esperado: 'Coluna Ações com lápis e lixeira.',
      async executar(t) {
        await definir(t, I.E, [Q(1, 5, 2)]);
        const h = (await it(t).lerRegrasDoItem({ id: I.E })).card.acoesPorLinha[0].htmlAcoes;
        C(t, 'lápis', h, /pencil/i);
        C(t, 'lixeira', h, /trash/i);
      } },
    { id: 'ct43-lapis-carrega-valores-faixa', titulo: 'Lápis reabre a modal com os valores da faixa', origem: 'Caso de Teste 43', telas: ['Item'],
      esperado: 'Tipo quantidade, Qtd inicial 1, Qtd final 5, % 2,00%.',
      async executar(t) {
        await definir(t, I.E, [Q(1, 5, 2)]);
        const r = await it(t).abrirModalDescontos({ id: I.E, acao: { editar: 0 } });
        const v = (id) => r.modal.campos.find((c) => c.id === id).valor;
        C(t, 'tipo', r.modal.tipo.selecionado, /quantidade/i);
        C(t, 'valores', [v('quantidadeInicial'), v('quantidadeFinal'), v('percentualDescontoQuantidade')], ['1', '5', '2,00%']);
        await it(t).fecharModalDeDescontos({ como: 'botao' });
      } },
    { id: 'ct44-editar-faixa-desconsidera-a-propria', titulo: 'Editar faixa sem acusar sobreposição com ela mesma', origem: 'Caso de Teste 44', telas: ['Item'],
      esperado: 'Com 1-5 e 6-10, editar a 1-5 para 1-4 salva (sem conflito).',
      async executar(t) {
        await definir(t, I.E, [Q(1, 5, 2), Q(6, 10, 5)]);
        const r = await editar(t, I.E, 0, [{ id: 'quantidadeFinal', digitar: '4' }]);
        C(t, 'modal fechou', fecha(r), true);
        C(t, 'sem aviso de sobreposição', textosToast(r), /^(?!.*J[aá] existe uma regra)/s);
        C(t, 'grade', r.grade.map((x) => [x.de, x.ate]), [[1, 4], [6, 10]]);
      } },
    { id: 'ct45-editar-faixa-que-passa-a-sobrepor', titulo: 'Bloquear edição que faz a faixa sobrepor outra', origem: 'Caso de Teste 45', telas: ['Item'],
      esperado: `Editar 6-10 para 5-10 (invade 1-5): bloqueado com "${MSG_SOBRE}".`,
      async executar(t) {
        await definir(t, I.E, [Q(1, 5, 2), Q(6, 10, 5)]);
        const r = await editar(t, I.E, 1, [{ id: 'quantidadeInicial', digitar: '5' }]);
        C(t, 'modal não fechou', fecha(r), false);
        C(t, 'mensagem', textosToast(r), has(MSG_SOBRE));
        const f = await it(t).fecharModalDeDescontos({ como: 'botao' });
        C(t, 'grade intacta', f.grade.map((x) => [x.de, x.ate]), [[1, 5], [6, 10]]);
      } },
    { id: 'ct46-grade-reflete-edicao-da-faixa', titulo: 'Grade reflete a edição da faixa', origem: 'Caso de Teste 46', telas: ['Item'],
      esperado: 'Editar 1-5 de 2% para 3%: grade e banco com 3%; 6-10 segue 5%.',
      async executar(t) {
        await definir(t, I.E, [Q(1, 5, 2), Q(6, 10, 5)]);
        const r = await editar(t, I.E, 0, [{ id: 'percentualDescontoQuantidade', digitar: pc(3) }]);
        C(t, 'grade', r.grade.map((x) => [x.de, x.ate, x.percentual]), [[1, 5, 3], [6, 10, 5]]);
        const s = await salvar(t, I.E);
        C(t, 'banco', s.banco.map((x) => [x.de, x.ate, x.percentual]), [[1, 5, 3], [6, 10, 5]]);
      } },
    { id: 'ct47-excluir-faixa-mantendo-as-demais', titulo: 'Excluir faixa pela lixeira mantendo as demais', origem: 'Caso de Teste 47', telas: ['Item'],
      esperado: 'Excluir 1-5: sobra 6-10; gravado ao salvar.',
      async executar(t) {
        await definir(t, I.E, [Q(1, 5, 2), Q(6, 10, 5)]);
        const r = await it(t).excluirRegraDeDesconto({ id: I.E, linha: 0, confirmar: true });
        C(t, 'grade', r.grade.map((x) => [x.de, x.ate]), [[6, 10]]);
        const s = await salvar(t, I.E);
        C(t, 'banco', s.banco.map((x) => [x.de, x.ate]), [[6, 10]]);
      } },
    { id: 'ct50-faixa-liberada-apos-exclusao', titulo: 'Faixa liberada para novo cadastro depois da exclusão', origem: 'Caso de Teste 50 / plano "Excluir regra e liberar"', telas: ['Item'],
      esperado: 'Excluir 1-5 e cadastrar 1-5 de novo (9%): aceito; após salvar e reabrir ficam 1-5@9 e 6-10.',
      async executar(t) {
        await definir(t, I.E, [Q(1, 5, 2), Q(6, 10, 5)]);
        await it(t).excluirRegraDeDesconto({ id: I.E, linha: 0, confirmar: true });
        const r = await adicionar(t, Q(1, 5, 9));
        C(t, 'modal fechou', fecha(r), true);
        const s = await salvar(t, I.E);
        C(t, 'banco', s.banco.map((x) => [x.de, x.ate, x.percentual]), [[1, 5, 9], [6, 10, 5]]);
        C(t, 'após reabrir', (await grade(t, I.E)).map((x) => [x.de, x.ate, x.percentual]), [[1, 5, 9], [6, 10, 5]]);
      } },
    // ───────────── plano de testes (comportamentos além dos casos) ─────────────
    { id: 'plano-tipo-bloqueado-com-regra-de-quantidade', titulo: 'Tipo de desconto pré-selecionado e bloqueado com regra de quantidade', origem: 'Plano de Testes', telas: ['Item'],
      esperado: 'Item E (faixas): Adicionar abre com "Desconto por quantidade" já escolhido e bloqueado; não troca para múltiplos.',
      async executar(t) {
        await definir(t, I.E, [Q(1, 5, 2), Q(6, 10, 5)]);
        const r = await it(t).abrirModalDescontos({ id: I.E, tipo: 'MULTIPLOS', acao: 'adicionar' });
        C(t, 'tipo selecionado', r.modal.tipo.selecionado, /quantidade/i);
        C(t, 'tipo bloqueado', r.modal.tipo.bloqueado, true);
        C(t, 'tentativa de escolher múltiplos não foi aplicada', r.tipoEscolhido.escolhido, false);
        await it(t).fecharModalDeDescontos({ como: 'botao' });
      } },
    { id: 'plano-tipo-bloqueado-com-regra-de-multiplos', titulo: 'Tipo de desconto pré-selecionado e bloqueado com regra de múltiplos', origem: 'Plano de Testes', telas: ['Item'],
      esperado: 'Item F (múltiplos): Adicionar abre com "Desconto por múltiplos" bloqueado; não troca para quantidade.',
      async executar(t) {
        await definir(t, I.F, [M(10, 5)]);
        const r = await it(t).abrirModalDescontos({ id: I.F, tipo: 'QUANTIDADE', acao: 'adicionar' });
        C(t, 'tipo selecionado', r.modal.tipo.selecionado, /m[uú]ltiplos/i);
        C(t, 'tipo bloqueado', r.modal.tipo.bloqueado, true);
        C(t, 'tentativa de escolher quantidade não foi aplicada', r.tipoEscolhido.escolhido, false);
        await it(t).fecharModalDeDescontos({ como: 'botao' });
      } },
    { id: 'plano-tipo-bloqueado-na-edicao-com-duas-regras', titulo: 'Tipo de desconto bloqueado ao editar com 2 ou mais regras', origem: 'Plano de Testes', telas: ['Item'],
      esperado: 'Item D (5 e 10): editar a regra 5 mostra "Desconto por múltiplos" bloqueado.',
      async executar(t) {
        await definir(t, I.D, [M(5, 5), M(10, 5)]);
        const r = await it(t).abrirModalDescontos({ id: I.D, tipo: 'QUANTIDADE', acao: { editar: 0 } });
        C(t, 'tipo selecionado', r.modal.tipo.selecionado, /m[uú]ltiplos/i);
        C(t, 'tipo bloqueado', r.modal.tipo.bloqueado, true);
        await it(t).fecharModalDeDescontos({ como: 'botao' });
      } },
    { id: 'plano-editar-unica-regra-trocando-o-tipo', titulo: 'Editar a única regra trocando o tipo de desconto', origem: 'Plano de Testes', telas: ['Item'],
      esperado: 'Item F com 1 regra de múltiplos: tipo liberado na edição; trocar para quantidade 1-5 @3% e salvar; banco só com a faixa.',
      async executar(t) {
        await definir(t, I.F, [M(10, 5)]);
        const a = await it(t).abrirModalDescontos({ id: I.F, acao: { editar: 0 } });
        C(t, 'tipo liberado', a.modal.tipo.bloqueado, false);
        await it(t).abrirModalDescontos({ acao: { editar: 0 }, tipo: 'QUANTIDADE' }).catch(() => {});
        const r = await it(t).preencherRegraDeDesconto({ tipo: 'QUANTIDADE', campos: [{ id: 'quantidadeInicial', digitar: '1' }, { id: 'quantidadeFinal', digitar: '5' }, { id: 'percentualDescontoQuantidade', digitar: pc(3) }], confirmar: true });
        C(t, 'modal fechou', fecha(r), true);
        const s = await salvar(t, I.F);
        C(t, 'banco só com a faixa', s.banco.map((x) => [x.tipo, x.de, x.ate, x.percentual]), [['QUANTIDADE', 1, 5, 3]]);
        C(t, 'após reabrir', (await grade(t, I.F)).map((x) => [x.tipo, x.de, x.ate, x.percentual]), [['QUANTIDADE', 1, 5, 3]]);
      } },
    { id: 'plano-quantidade-segue-casas-decimais-da-unidade', titulo: 'Qtd inicial/final seguem as casas decimais da unidade de medida', origem: 'Plano de Testes', telas: ['Item'],
      esperado: 'Item B (3 casas): 0,001 e 0,002 aceitos. Item G (0 casas): 0,5 não vira decimal.',
      async executar(t) {
        await it(t).abrirModalDescontos({ id: I.B, tipo: 'QUANTIDADE', acao: 'adicionar' });
        const b = await it(t).preencherRegraDeDesconto({ campos: [{ id: 'quantidadeInicial', digitar: '0,001' }, { id: 'quantidadeFinal', digitar: '0,002' }], confirmar: false });
        C(t, 'B inicial', b.campos[0].exibidoAoSair, '0,001');
        C(t, 'B final', b.campos[1].exibidoAoSair, '0,002');
        await it(t).fecharModalDeDescontos({ como: 'botao' });
        await it(t).abrirModalDescontos({ id: I.G, tipo: 'QUANTIDADE', acao: 'adicionar' });
        const g = await it(t).preencherRegraDeDesconto({ campos: [{ id: 'quantidadeInicial', digitar: '0,5' }], confirmar: false });
        C(t, 'G sem decimais', g.campos[0].exibidoAoSair, /^[0-9]*$/);
        t.anotar('G (0 casas) 0,5 digitado ficou "' + g.campos[0].exibidoAoSair + '"');
        await it(t).fecharModalDeDescontos({ como: 'botao' });
      } },
    { id: 'plano-regressao-abrir-item-com-descontos', titulo: 'Regressão: abrir item com descontos cadastrados', origem: 'Plano de Testes', telas: ['Item'],
      esperado: 'Item F abre sem erro e a regra aparece na grade.',
      async executar(t) {
        await definir(t, I.F, [M(10, 5)]);
        const r = await it(t).lerRegrasDoItem({ id: I.F });
        C(t, 'grade', r.grade.map((x) => [x.multiplo, x.percentual]), [[10, 5]]);
      } },
    { id: 'plano-regressao-salvar-item-sem-mexer-na-aba', titulo: 'Regressão: salvar o item alterando outro campo mantém as regras', origem: 'Plano de Testes', telas: ['Item'],
      esperado: 'Alterar o preço de venda do item F e salvar: regra continua, sem duplicar nem perder (preço restaurado depois).',
      async executar(t) {
        await definir(t, I.F, [M(10, 5)]);
        const antes = Number(await t.banco.valor('select VALOR_PRECO_VENDA from ITEM_FILIAL_VALORES where ID_ITEM_FILIAL = ?', [I.F])) || 0;
        try {
          await it(t).alterarPrecoVenda({ id: I.F, preco: antes + 1 });
          const r = await it(t).lerRegrasDoItem({ id: I.F });
          C(t, 'regra continua sem duplicar', r.banco.map((x) => [x.multiplo, x.percentual]), [[10, 5]]);
          C(t, 'grade', r.grade.map((x) => [x.multiplo, x.percentual]), [[10, 5]]);
        } finally { await it(t).alterarPrecoVenda({ id: I.F, preco: antes }).catch(() => {}); }
      } },
    { id: 'plano-regressao-copiar-item-nao-leva-descontos', titulo: 'Regressão: copiar item não copia as regras de desconto', origem: 'Plano de Testes', telas: ['Item'],
      esperado: 'Cópia do item F salva sem erro e sem regras; item F continua com a sua.',
      async executar(t) {
        await definir(t, I.F, [M(10, 5)]);
        const c = await it(t).copiar({ id: I.F });
        t.anotar('Cópia criada na base (ITEM_FILIAL ' + c.idItemFilial + ', "' + c.descricao + '") — não há como excluir pelo banco (somente leitura).');
        const rc = await it(t).lerRegrasDoItem({ id: c.idItemFilial });
        C(t, 'cópia sem regras (grade)', rc.grade.length, 0);
        C(t, 'cópia sem regras (banco)', rc.banco.length, 0);
        C(t, 'original mantém a regra', (await it(t).lerRegrasDoItem({ id: I.F })).banco.map((x) => [x.multiplo, x.percentual]), [[10, 5]]);
      } },
    { id: 'plano-regressao-utilizar-item-existente', titulo: 'Regressão: "Utilizar" item existente em novo cadastro', origem: 'Plano de Testes', telas: ['Item'],
      esperado: 'Novo item salvo sem erro e aba Descontos "Nenhum Registro."; regras do original intactas.',
      manual: 'passo ainda não criado (novo item + modal Validação Descrição › Utilizar); fazer pela tela com run.js depois da rodada' },
    { id: 'plano-regressao-aba-custos', titulo: 'Regressão: aba Custos continua funcionando', origem: 'Plano de Testes', telas: ['Item'],
      esperado: 'Adicionar abre o cadastro de custo, custo 0 aceito, item salva e reabre sem erro.',
      manual: 'passo ainda não criado (aba Custos); fazer pela tela com run.js depois da rodada' },
    // ───────────── ADICIONADO — limites / negativos ─────────────
    { id: 'add-fechar-pelo-x-e-esc-nao-salva', titulo: 'Fechar a modal pelo X e pela tecla Esc não aplica o que foi digitado', origem: 'ADICIONADO — limites', telas: ['Item'],
      esperado: 'X e Esc fecham a modal sem incluir a regra digitada.',
      async executar(t) {
        await definir(t, I.A, []);
        for (const como of ['x', 'esc']) {
          await it(t).abrirModalDescontos({ id: como === 'x' ? I.A : undefined, tipo: 'MULTIPLOS', acao: 'adicionar' });
          await it(t).preencherRegraDeDesconto({ campos: campos(M(7, 5)), confirmar: false });
          const f = await it(t).fecharModalDeDescontos({ como });
          if (como === 'x') { C(t, 'x: modal fechou', f.modalFechou, true); C(t, 'x: grade sem a regra', f.grade.length, 0); }
          else {
            // Esc não é requisito da tarefa: só registra o comportamento (com foco em campo digitado)
            t.anotar('Esc com valor digitado: modal fechou = ' + f.modalFechou);
            if (!f.modalFechou) await it(t).fecharModalDeDescontos({ como: 'botao' }).catch(() => {});
            C(t, 'esc: nenhuma regra incluída', (await it(t).lerRegrasDoItem({ id: I.A, reabrir: false })).grade.length, 0);
          }
        }
      } },
    { id: 'add-quantidade-multipla-muito-grande', titulo: 'Quantidade múltipla muito grande (estouro de inteiro) não derruba o salvamento', origem: 'ADICIONADO — limites', telas: ['Item'],
      esperado: 'Valor 99999999999 em Quantidade múltipla: o sistema barra ou grava corretamente, sem erro 500 e sem valor truncado no banco.',
      async executar(t) {
        await definir(t, I.A, []);
        const r = await adicionar(t, M('99999999999', 5), { id: I.A });
        t.anotar('Quantidade múltipla 99999999999: exibido "' + campo(r, 'quantidadeMultipla').exibidoAoSair + '"; modal fechou: ' + fecha(r) + '; avisos: ' + textosToast(r));
        C(t, 'sem erro de API ao confirmar', semMenu(r.confirmacao.respostasComErro).length, 0);
        if (fecha(r)) {
          const s = await salvar(t, I.A);
          C(t, 'sem erro de API ao salvar', semMenu(s.respostasComErro).length, 0);
          C(t, 'valor gravado igual ao digitado', s.banco.map((x) => x.multiplo), [99999999999]);
        }
        await definir(t, I.A, []);
      } },
    { id: 'zz-limpeza-itens-sem-regras', titulo: 'Limpeza: itens A a G voltam a ficar sem regras', origem: 'Limpeza', telas: ['Item'],
      esperado: 'ITEM_FILIAL_DESCONTO vazia para os itens de teste.',
      async executar(t) {
        for (const id of Object.values(I)) await it(t).definirDescontos({ id, regras: [] });
        C(t, 'sem regras', Number(await t.banco.valor('select count(*) from ITEM_FILIAL_DESCONTO where ID_ITEM_FILIAL in (2,18,6,7,8,9,10)')), 0);
      } },
  ],
};
