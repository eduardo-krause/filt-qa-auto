// Pergunta ao banco da base escolhida o que a suíte precisa (só leitura): node motor/verificar.js <suite.js> '<params json>'
// Usa FILT_QA_BANCO (CLIENTE_x). Imprime uma linha "@@{verificacoes, opcoes}". Quem chama é o painel.
const path = require('path');
const suite = require(path.resolve(process.argv[2]));
process.env.FILT_QA_TAREFA = suite.tarefa;
const banco = require('./lib/banco');
const params = (() => { try { return JSON.parse(process.argv[3] || '{}'); } catch (e) { return {}; } })();
(async () => {
  const out = { verificacoes: [], opcoes: {} };
  if (typeof suite.opcoes === 'function') out.opcoes = (await suite.opcoes(banco, params)) || {};
  if (typeof suite.verificar === 'function') out.verificacoes = (await suite.verificar(banco, params)) || [];
  console.log('@@' + JSON.stringify(out));
  await banco.fechar();
})().catch(async (e) => { console.log('@@' + JSON.stringify({ erro: String(e.message).split('\n')[0] })); await banco.fechar().catch(() => {}); });
