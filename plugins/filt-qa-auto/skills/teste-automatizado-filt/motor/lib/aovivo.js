// Eventos ao vivo + controle pelo painel (ferramentas/painel-ao-vivo.js). Nunca derruba o teste por falha de arquivo.
const fs = require('fs'), os = require('os'), path = require('path');
const dir = path.join(process.env.FILT_QA_HOME || path.join(os.homedir(), '.claude', 'filt-qa'), 'ao-vivo');
const base = (tarefa) => path.join(dir, String(tarefa || 'padrao').toUpperCase());
// Rodada iniciada pelo painel (FILT_QA_PAINEL) usa arquivos próprios: outro motor da mesma tarefa (outra sessão) não se mistura
// com o painel, e os botões do painel só valem para a rodada que ele mesmo iniciou.
const arqDe = (tarefa, painel) => base(tarefa) + (painel ? '.painel' : '') + '.jsonl';
const ctlDe = (tarefa, painel) => base(tarefa) + (painel ? '.painel' : '') + '.ctl.json';
const doPainel = !!process.env.FILT_QA_PAINEL;
const arq = arqDe(process.env.FILT_QA_TAREFA, doPainel), ctl = ctlDe(process.env.FILT_QA_TAREFA, doPainel);
function reiniciar(meta) { try { fs.mkdirSync(dir, { recursive: true }); if (!doPainel) fs.writeFileSync(arq, ''); emitir({ tipo: 'inicio', ...meta }); } catch (e) {} }
function emitir(ev) { try { fs.appendFileSync(arq, JSON.stringify({ t: Date.now(), ...ev }) + '\n'); } catch (e) {} }
const lerCtl = () => { try { return JSON.parse(fs.readFileSync(ctl, 'utf8')); } catch (e) { return {}; } };
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
let parado = false, ultimoToken = lerCtl().token, pausadoAviso = false;
// Chamado antes de cada passo: pausa, passo a passo e parada vindos do painel.
async function ponto(rotulo) {
  if (!doPainel || parado) return; // depois de parar, a limpeza do caso precisa rodar sem travar
  let c = lerCtl();
  if (c.parar) { parado = true; emitir({ tipo: 'parado' }); throw new Error('PARADO pelo painel'); }
  const espera = () => { c = lerCtl(); return c.pausado || (c.passoapasso && c.token === ultimoToken); };
  if (espera()) {
    emitir({ tipo: 'pausa', antes: rotulo });
    while (espera()) { if (c.parar) { parado = true; emitir({ tipo: 'parado' }); throw new Error('PARADO pelo painel'); } await dormir(300); }
    emitir({ tipo: 'retomou' });
  }
  if (c.passoapasso) ultimoToken = c.token;
}
module.exports = { emitir, reiniciar, ponto, foiParado: () => parado, arq, arqDe, ctl, ctlDe, dir };
