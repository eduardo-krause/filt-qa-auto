// roteiro de ponta a ponta dos passos de passos/financeiro/relatorio-emprestimo (uso: node run.js <este arquivo> '{}')
const { execFileSync } = require('child_process');
const rp = require('./rodar-passo.js');
const SK = '/home/ana_cherobim/.claude/plugins/cache/filt-qa-auto/filt-qa-auto/0.5.5/skills/teste-automatizado-filt';
const db = (sql) => execFileSync('python3', [SK + '/ferramentas/db.py', sql], { encoding: 'utf8', env: process.env }).trim().split('\n').map((l) => l.split('\t'));
const dif = [];
const eq = (d, a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) dif.push(`${d}: tela=${JSON.stringify(a)} esperado=${JSON.stringify(b)}`); };
module.exports = async (p) => {
  const t = rp.criarT(p); const P = t.passos.financeiro.relatorioEmprestimo; const saida = {};
  const conferir = async (nome, f, tela) => {
    // API x tela (cards da aba ativa)
    const api = f.api.find((x) => x.nomeFilial === tela.abaAtiva);
    eq(nome + ' nº cards', tela.cards.length, api.emprestimos.length);
    api.emprestimos.forEach((e, i) => {
      const c = tela.cards[i];
      eq(nome + ' doc ' + i, c.numeroDocumento, e.numeroDocumento.trim());
      eq(nome + ' valor ' + e.numeroDocumento, c.valor, e.valorEmprestimo);
      eq(nome + ' previsto ' + e.numeroDocumento, c.previsto, e.total.previsto);
      eq(nome + ' realizado ' + e.numeroDocumento, c.realizado, e.total.realizado);
      eq(nome + ' saldo ' + e.numeroDocumento, c.saldoDevedor, e.total.saldo);
      if (c.ficha) {
        eq(nome + ' parcelas ' + e.numeroDocumento, c.ficha.parcelas.map((x) => [x.parcela, x.vencimento, x.amortizacao, x.juros, x.previsto, x.realizado, x.saldo]), e.parcelas.map((x) => [x.parcela, x.vencimento, x.amortizacao, x.juros, x.previsto, x.realizado, x.saldo]));
        eq(nome + ' pessoa ' + e.numeroDocumento, c.ficha.pessoa, e.pessoa);
        eq(nome + ' emissão ' + e.numeroDocumento, c.ficha.dataEmissao, e.dataEmissao);
      }
    });
    // banco: nº de empréstimos da filial no período
    const d = db(`select count(*) from EMPRESTIMO e join LANCAMENTO l on l.ID_LANCAMENTO=e.ID_LANCAMENTO where l.ID_FILIAL=${api.idFilial} and l.DATA_DOCUMENTO_ORIGEM between '2026-10-20' and '2026-10-25'`);
    eq(nome + ' banco count filial ' + api.idFilial, Number(d[1][0]), api.emprestimos.length);
  };
  // 1) filial 2
  let f = await P.filtrar({ inicial: '20/10/2026', final: '25/10/2026', empresas: ['NIMITZ'], estabelecimentos: ['FILIAL 02'], situacoes: [] });
  saida.f2 = f;
  let tl = await P.lerTela({ expandir: true });
  await conferir('F2', f, tl); saida.f2tela = tl;
  // 2) filiais 1 e 2
  f = await P.filtrar({ abrir: false, estabelecimentos: 'todos' });
  saida.f12 = f;
  const abas = f.tela.abas;
  saida.f12abas = {};
  for (const a of abas) { await P.trocarAba({ nome: a }); tl = await P.lerTela({ expandir: true }); await conferir('F12/' + a, f, tl); saida.f12abas[a] = tl; }
  saida.dif = dif;
  return saida;
};
