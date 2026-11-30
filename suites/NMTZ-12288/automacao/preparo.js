// NMTZ-12288 — monta (pela TELA) o cenário de dados do relatório Empréstimo. Idempotente: só cria o que não existe
// (confere pelo Número Documento / pelas baixas gravadas). Banco só leitura; tudo que muda dado é feito pela tela.
// uso (a partir de ferramentas/, FILT_QA_TAREFA=NMTZ-12288):
//   node run.js <este arquivo> '{"etapas":["criar","baixas","estorno","cancelar"],"so":["Q12288-E1"]}'   (so = filtra por Número Documento; omitido = tudo)
const { criarT } = require('./rodar-passo');

const CONTA = '0079168-7', CC_CAPTADO = 'EMPRESTIMOS BANCARIOS', RAQUEL = 'RAQUEL TROMBETA';
const base = { conta: CONTA, tipo: 'captado', contaContabil: CC_CAPTADO, pessoa: RAQUEL, provisao: 'sem', taxa: 1, carencia: 30, diasEntre: 30 };
const mensal = (d0, n) => { const v = []; let [d, m, y] = d0.split('/').map(Number); for (let i = 0; i < n; i++) { m++; if (m > 12) { m = 1; y++; } v.push(`${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`); } return v; };
const f2 = { ...base, emissao: '01/10/2026', valor: 1000, parcelas: 3, total: 1100, valoresParcelas: [366.66, 366.66, 366.68] };
const e2 = { ...base, emissao: '01/10/2026', valor: 1000, parcelas: 3, total: 1100, valoresParcelas: [366.66, 366.67, 366.67] };

// filial = ID_FILIAL (1 = código 1000; 2 = código 2000)
const EMPRESTIMOS = [
  { cen: 'E1 (CT14)', filial: 1, a: { ...base, numeroDocumento: 'Q12288-E1', emissao: '15/05/2026', valor: 8400, parcelas: 84, vencimentos: mensal('15/05/2026', 84) } },
  { cen: 'E2 (CT15/16/17)', filial: 2, a: { ...e2, numeroDocumento: 'Q12288-E2' } },
  { cen: 'E2c (CT18)', filial: 2, a: { ...e2, numeroDocumento: 'Q12288-E2c', emissao: '25/10/2026' } },
  { cen: 'E2b (CT17 estorno)', filial: 2, a: { ...e2, numeroDocumento: 'Q12288-E2b' } },
  { cen: 'E3 (CT25)', filial: 2, a: { ...e2, numeroDocumento: 'Q12288-E3' } },
  { cen: 'E4 (CT18 quitado)', filial: 2, a: { ...base, numeroDocumento: 'Q12288-E4', emissao: '20/10/2026', valor: 120000, parcelas: 2, total: 134400, valoresParcelas: [67200, 67200] } },
  // E5 (CT08): ordem por Documento 9,10,A15 | Emissão 10,A15,9 | Pessoa A15,9,10 | Vencimento 9,A15,10
  { cen: 'E5 (CT08)', filial: 2, a: { ...base, numeroDocumento: '9', pessoa: 'MICHEL RESPONSAVEL', emissao: '20/12/2026', valor: 1000, parcelas: 2, carencia: 0, diasEntre: 10 } },
  { cen: 'E5 (CT08)', filial: 2, a: { ...base, numeroDocumento: '10', pessoa: 'VMS SOLUCOES', emissao: '05/12/2026', valor: 1000, parcelas: 2, carencia: 90 } },
  { cen: 'E5 (CT08)', filial: 2, a: { ...base, numeroDocumento: 'A15', pessoa: 'DANTE FELIPE', emissao: '12/12/2026', valor: 1000, parcelas: 2, carencia: 30 } },
  // E6 (CT06): período 10/09/2026–20/09/2026; um dia antes, na inicial, na final, um dia depois (pessoas e contas diferentes)
  { cen: 'E6 (CT06) 1 dia antes', filial: 2, a: { ...base, numeroDocumento: 'Q12288-E6-ANT', pessoa: 'MICHEL RESPONSAVEL', conta: '0079168-7', emissao: '09/09/2026', valor: 500, parcelas: 2 } },
  { cen: 'E6 (CT06) na inicial', filial: 2, a: { ...base, numeroDocumento: 'Q12288-E6-INI', pessoa: 'DANTE FELIPE', conta: '2222-2', emissao: '10/09/2026', valor: 500, parcelas: 2 } },
  { cen: 'E6 (CT06) na final', filial: 2, a: { ...base, numeroDocumento: 'Q12288-E6-FIM', pessoa: 'VMS SOLUCOES', conta: '5561-1', emissao: '20/09/2026', valor: 500, parcelas: 2 } },
  { cen: 'E6 (CT06) 1 dia depois', filial: 2, a: { ...base, numeroDocumento: 'Q12288-E6-DEP', pessoa: 'PESSOA DE MONTEVIDEU', conta: '123412-3', emissao: '21/09/2026', valor: 500, parcelas: 2 } },
  // E7 (CT22): filial A (id 1) com um de 3 e um de 4 parcelas no mesmo dia (07/11/2026)
  { cen: 'E7 (CT22) 3 parcelas', filial: 1, a: { ...base, numeroDocumento: 'Q12288-E7A', emissao: '07/11/2026', valor: 900, parcelas: 3 } },
  { cen: 'E7 (CT22) 4 parcelas', filial: 1, a: { ...base, numeroDocumento: 'Q12288-E7B', emissao: '07/11/2026', valor: 1200, parcelas: 4 } },
  // (E8 foi criado e excluído em 16/11; reexecutar 'criar' recriaria um novo — não rodar sem decisão)
  { cen: 'E4b (CT18 outra filial)', filial: 1, a: { ...base, numeroDocumento: 'Q12288-E4b', emissao: '22/10/2026', valor: 2000, parcelas: 2 } },
  { cen: 'E7C (CT22 filial 2)', filial: 2, a: { ...base, numeroDocumento: 'Q12288-E7C', emissao: '07/11/2026', valor: 700, parcelas: 2 } },
  // E8 (CT24): cancelar as duplicatas em Duplicatas a Pagar (o Excluir do empréstimo APAGA o registro)
  { cen: 'E8 (CT24)', filial: 2, a: { ...base, numeroDocumento: 'Q12288-E8', emissao: '03/11/2026', valor: 600, parcelas: 2 } },
  // Versões F (parcelas 366,66 / 366,66 / 366,68, como o Jira espera) — substituem E2/E2b/E3/E2c nos casos; os E antigos ficam
  { cen: 'F2 (CT15/16)', filial: 2, a: { ...f2, numeroDocumento: 'Q12288-F2' } },
  { cen: 'F2b (CT17)', filial: 2, a: { ...f2, numeroDocumento: 'Q12288-F2b' } },
  { cen: 'F3 (CT25)', filial: 2, a: { ...f2, numeroDocumento: 'Q12288-F3' } },
  { cen: 'F2c (CT18)', filial: 2, a: { ...f2, numeroDocumento: 'Q12288-F2c', emissao: '23/10/2026' } },
  // Trio do CT07 (emissão 01/08 a 03/08/2026, filial 2): Aberto / Vencida / Quitado
  { cen: 'S1 (CT07 aberto)', filial: 2, a: { ...base, numeroDocumento: 'Q12288-S1', emissao: '01/08/2026', valor: 300, parcelas: 2, carencia: 200 } },
  { cen: 'S2 (CT07 vencida)', filial: 2, a: { ...base, numeroDocumento: 'Q12288-S2', emissao: '02/08/2026', valor: 300, parcelas: 2 } },
  { cen: 'S3 (CT07 quitado)', filial: 2, a: { ...base, numeroDocumento: 'Q12288-S3', emissao: '03/08/2026', valor: 300, parcelas: 1 } },
];

// Baixas (duplicata a pagar). doc = Número Documento do empréstimo; parcela = 1..N; cada item é UMA baixa, na ordem do array
// (a de uma mesma parcela vale na ordem). Idempotente: confere quantas baixas a parcela já tem (estornadas contam).
const BAIXAS = [
  { doc: 'Q12288-E2', parcela: 1, args: { juros: 10 } },
  { doc: 'Q12288-E2b', parcela: 1, args: { juros: 10 } },
  { doc: 'Q12288-E2c', parcela: 1, args: { juros: 10 } },
  // E3 (CT25): p1 integral com juros 5, multa 2, desconto 3 (Realizado 370,66); p2 parciais 100 + 50 + 20 (a de 20 é estornada na etapa "estorno")
  { doc: 'Q12288-E3', parcela: 1, args: { juros: 5, multa: 2, desconto: 3 } },
  { doc: 'Q12288-E3', parcela: 2, args: { valor: 100 } },
  { doc: 'Q12288-E3', parcela: 2, args: { valor: 50 } },
  { doc: 'Q12288-E3', parcela: 2, args: { valor: 20 } },
  { doc: 'Q12288-F2', parcela: 1, args: { juros: 10 } },
  { doc: 'Q12288-F2b', parcela: 1, args: { juros: 10 } },
  { doc: 'Q12288-F3', parcela: 1, args: { juros: 5, multa: 2, desconto: 3 } },
  { doc: 'Q12288-F3', parcela: 2, args: { valor: 100 } },
  { doc: 'Q12288-F3', parcela: 2, args: { valor: 50 } },
  { doc: 'Q12288-F3', parcela: 2, args: { valor: 20 } },
  { doc: 'Q12288-F2c', parcela: 1, args: { juros: 10 } },
  { doc: 'Q12288-S3', parcela: 1, args: {} },
  // E4 (CT18): quitado, todas as parcelas pagas
  { doc: 'Q12288-E4', parcela: 1, args: {} },
  { doc: 'Q12288-E4', parcela: 2, args: {} },
];
// Estornos: a ÚLTIMA baixa não estornada da parcela (E3 p2 = a de 20,00). E2b NÃO é estornado aqui (é o CT17 que estorna).
const ESTORNOS = [{ doc: 'Q12288-E3', parcela: 2, valor: 20 }, { doc: 'Q12288-F3', parcela: 2, valor: 20 }];
// Cancelamento pela tela de Empréstimos (⋮ do empréstimo aberto → Excluir)
const CANCELAR = [];   // E8 (Q12288-E8): o Excluir APAGOU o registro (ver relatório) — aguardando decisão; sem passo `cancelar`


const parcelasDe = (t, doc) => t.banco.consultar(
  `select d.ID_DOCUMENTO_FINANCEIRO id, d.NUMERO_DOCUMENTO titulo, d.ID_PESSOA, p.NOME pessoa, d.STATUS status
     from EMPRESTIMO e join EMPRESTIMO_DOCUMENTO_FINANCEIRO x on x.ID_EMPRESTIMO = e.ID_EMPRESTIMO
     join DOCUMENTO_FINANCEIRO d on d.ID_DOCUMENTO_FINANCEIRO = x.ID_DOCUMENTO_FINANCEIRO join PESSOA p on p.ID_PESSOA = d.ID_PESSOA
    where e.NUMERO_DOCUMENTO = ? order by d.ID_DOCUMENTO_FINANCEIRO`, [doc]);
const nBaixas = async (t, id) => Number(await t.banco.valor('select count(*) from DOCUMENTO_FINANCEIRO_BAIXA where ID_DOCUMENTO_FINANCEIRO = ?', [id]));

const FILIAL_CODIGO = { 1: 1000, 2: 2000 };

module.exports = async (p, args) => {
  const t = criarT(p);
  const etapas = args.etapas || ['criar', 'baixas', 'estorno', 'cancelar'];
  const so = args.so;
  const saida = { criados: [], pulados: [], erros: [] };
  let filialAtual = args.filialInicial || null;
  const irParaFilial = async (id) => {
    if (filialAtual === id) return;
    await t.passos.geral.estabelecimento.trocar({ codigo: FILIAL_CODIGO[id] });
    filialAtual = id;
  };
  if (etapas.includes('criar')) {
    // agrupa por filial para trocar o mínimo possível (começa pela filial em que o usuário já está: 2)
    const ordem = [...EMPRESTIMOS].sort((x, y) => (x.filial === 2 ? 0 : 1) - (y.filial === 2 ? 0 : 1));
    for (const it of ordem) {
      if (so && !so.includes(it.a.numeroDocumento)) continue;
      const ja = await t.banco.linha('select e.ID_EMPRESTIMO id, l.ID_FILIAL filial from EMPRESTIMO e join LANCAMENTO l on l.ID_LANCAMENTO = e.ID_LANCAMENTO where e.NUMERO_DOCUMENTO = ?', [it.a.numeroDocumento]);
      if (ja) { saida.pulados.push({ doc: it.a.numeroDocumento, id: ja.id, filial: ja.filial }); continue; }
      await irParaFilial(it.filial);
      const r = await t.passos.financeiro.emprestimo.criar(it.a);
      saida.criados.push({ cen: it.cen, id: r.id, doc: r.numero, filial: r.filial, emissao: r.emissao, valor: r.valorLanc, parcelas: r.parcelas.map((x) => x.id), avisos: [...r.toasts, ...r.dialogos] });
    }
  }
  const filialDoc = async (doc) => Number(await t.banco.valor('select l.ID_FILIAL from EMPRESTIMO e join LANCAMENTO l on l.ID_LANCAMENTO = e.ID_LANCAMENTO where e.NUMERO_DOCUMENTO = ?', [doc]));
  if (etapas.includes('baixas')) {
    const feitas = {};
    for (const b of BAIXAS) {
      if (so && !so.includes(b.doc)) continue;
      const ps = await parcelasDe(t, b.doc);
      const par = ps[b.parcela - 1];
      if (!par) throw new Error(`empréstimo ${b.doc} não tem parcela ${b.parcela} (rode a etapa criar)`);
      const chave = par.id; feitas[chave] = (feitas[chave] || 0) + 1;     // quantas baixas esta parcela deve ter até este item
      if ((await nBaixas(t, par.id)) >= feitas[chave]) { saida.pulados.push({ baixa: b.doc, parcela: b.parcela, n: feitas[chave] }); continue; }
      await irParaFilial(await filialDoc(b.doc));
      const r = await t.passos.financeiro.acertoFinanceiroBaixa.baixarComEncargos({ tipo: 'pagar', pessoa: par.pessoa, titulo: par.titulo, ...b.args });
      saida.criados.push({ baixa: b.doc, parcela: b.parcela, titulo: par.titulo, doc_fin: par.id, status: r.status, baixa_id: r.baixa.id, valorBaixado: r.baixa.valorBaixado, juro: r.baixa.juro, multa: r.baixa.multa, desconto: r.baixa.desconto, toasts: r.toasts });
    }
  }
  if (etapas.includes('estorno')) {
    for (const e of ESTORNOS) {
      if (so && !so.includes(e.doc)) continue;
      const par = (await parcelasDe(t, e.doc))[e.parcela - 1];
      const ativas = await t.banco.consultar('select ID_DOCUMENTO_FINANCEIRO_BAIXA id, VALOR_DOCUMENTO_FINANCEIRO_BAIXADO v, DATA_ESTORNO est from DOCUMENTO_FINANCEIRO_BAIXA where ID_DOCUMENTO_FINANCEIRO = ? order by 1', [par.id]);
      const alvo = ativas.filter((x) => x.v === e.valor)[0];
      if (!alvo) throw new Error(`E3: não achei baixa de ${e.valor} na parcela ${e.parcela} de ${e.doc}`);
      if (alvo.est) { saida.pulados.push({ estorno: e.doc, parcela: e.parcela, baixa: alvo.id }); continue; }
      await irParaFilial(await filialDoc(e.doc));
      const r = await t.passos.financeiro.estorno.estornarBaixaPorValor({ pessoa: par.pessoa, titulo: par.titulo, valor: e.valor, baixaId: alvo.id });
      saida.criados.push({ estorno: e.doc, parcela: e.parcela, ...r });
    }
  }
  if (etapas.includes('cancelar')) {
    for (const doc of CANCELAR) {
      if (so && !so.includes(doc)) continue;
      await irParaFilial(await filialDoc(doc));
      const r = await t.passos.financeiro.emprestimo.cancelar({ numeroDocumento: doc });
      saida.criados.push({ cancelar: doc, ...r });
    }
  }
  if (filialAtual && filialAtual !== 2) await irParaFilial(2);
  return saida;
};
module.exports.EMPRESTIMOS = EMPRESTIMOS;
