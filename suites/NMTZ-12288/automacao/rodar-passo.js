// Roda UM passo do plugin sem o motor de suíte. uso (a partir de ferramentas/):
//   node run.js <este arquivo> '{"passo":"financeiro.emprestimo.criar","args":{...}}'
const SK = '/home/ana_cherobim/.claude/plugins/cache/filt-qa-auto/filt-qa-auto/0.5.5/skills/teste-automatizado-filt';
// a sessão (banco CLIENTE_x) vem do login do validador (run.js login), não do motor de suíte
const mcfg = require(SK + '/motor/lib/config');
const vcfg = require(SK + '/ferramentas/lib/cfg');
mcfg.lerSessao = () => vcfg.lerSessao();
const contexto = require(SK + '/motor/lib/contexto');

const criarT = (p) => contexto.criar({ p, suite: { dados: {} }, caso: { id: 'preparo' }, guardadosDe: () => ({}), pastasPassos: [SK + '/passos', __dirname + '/passos'] });

module.exports = async (p, args) => {
  const t = criarT(p);
  const [area, tela, fn] = args.passo.split('.');
  const r = await t.passos[area][tela][fn](args.args || {});
  return { resultado: r, conferencias: t.registro.conferencias };
};
module.exports.criarT = criarT;
