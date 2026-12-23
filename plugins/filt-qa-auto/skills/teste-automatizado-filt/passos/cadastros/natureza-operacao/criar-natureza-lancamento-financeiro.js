// Tela: Cadastros › Fiscal › Natureza de Operação (/fiscal/natureza-operacao/form) — cria uma natureza do tipo "Lançamento Financeiro" na filial LOGADA.
// args: { descricao: 'OUTROS RECEBIMENTOS 1001', tipoOperacao: 'OR - Outros Recebimentos', filial?: '1001' (troca a filial logada antes, se for outra) }
// devolve { criou: bool (false se já existia na filial), id (ID_NATUREZA_OPERACAO), toasts, filialLogada }
// Banco: NATUREZA_OPERACAO (+ NATUREZA_OPERACAO_FILIAL por filial). Não esconde bloqueio: se a tela recusar, devolve os toasts e criou=false.
const { dropdown } = require('../../_comum');

module.exports = {
  async criarNaturezaLancamentoFinanceiro(t, { descricao, tipoOperacao = 'OR - Outros Recebimentos', filial }) {
    const { p, tela } = t;
    if (filial) {
      const atual = tela.limpo(await p.locator('.toolbar-btn-empresa').first().innerText().catch(() => ''));
      if (!new RegExp('(^|\\s)' + filial + '(\\s|$)').test(atual)) await t.passos.geral.estabelecimento.trocar({ codigo: filial });
    }
    const filialLogada = tela.limpo(await p.locator('.toolbar-btn-empresa').first().innerText().catch(() => ''));
    const q = 'select n.ID_NATUREZA_OPERACAO id from NATUREZA_OPERACAO n join NATUREZA_OPERACAO_FILIAL nf on nf.ID_NATUREZA_OPERACAO = n.ID_NATUREZA_OPERACAO join FILIAL f on f.ID_FILIAL = nf.ID_FILIAL where n.DESCRICAO = ? and f.FILIAL = ?';
    const ja = await t.banco.linha(q, [descricao, filial || String(filialLogada).replace(/\D+.*$/, '')]);
    if (ja) return { criou: false, id: Number(ja.id), toasts: [], filialLogada };
    await tela.abrir(p, '/fiscal/natureza-operacao/form');
    await tela.semLoader(p);
    await tela.pronto(p, 1000);
    await tela.botao(p, 'Lançamento Financeiro', { noDialogo: false });
    await tela.pronto(p, 600);
    await tela.digitar(p, p.locator('#descricao'), descricao, { tab: true });
    // com descrição parecida a tela abre "Sugestão de Natureza de Operação já Cadastrada": clicar na linha da natureza igual carrega o cadastro existente (e o Salvar a vincula à filial logada)
    const sug = p.locator('.p-dialog:visible', { hasText: 'Sugestão de Natureza de Operação' });
    let viaSugestao = false;
    if (await sug.count()) {
      const linha = sug.locator('tr', { hasText: new RegExp('^\\s*' + descricao.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s') }).first();
      if (await linha.count()) { await linha.click(); await tela.pronto(p, 1500); viaSugestao = true; }
      else { await sug.getByRole('button', { name: 'CADASTRAR NOVA' }).click(); await tela.pronto(p, 800); }
    }
    if (!viaSugestao) await dropdown(t, p, 'Tipo de operação', tipoOperacao);
    await tela.botao(p, 'Salvar', { noDialogo: false });
    await tela.pronto(p, 2000);
    const toasts = await tela.toasts(p);
    const novo = await t.banco.linha(q, [descricao, filial || String(filialLogada).replace(/\D+.*$/, '')]);
    return { criou: !!novo, id: novo ? Number(novo.id) : null, toasts, filialLogada, viaSugestao };
  },
};
