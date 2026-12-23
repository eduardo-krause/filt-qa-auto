// Tela: Processos › Financeiro › Recebimento Cartões (/financeiro/recebimento-cartao) — link "Documento Origem" da grade
const ap = require('./_apoio');
const tela = require('../../../motor/lib/tela');

module.exports = {
  // Filtra e clica no link da coluna Documento Origem da linha `linha` (1-based; ou o objeto lido por lerParcelasAcertarCartoes). O link abre OUTRA aba:
  // lê a URL, o tipo e o valor do documento e fecha a aba. args: { linha, cartao, administradora?, vencimentoInicial?, vencimentoFinal? }
  // devolve { linha (da grade), url, rota, id, tipo ('lancamento-financeiro'|'nota-fiscal'|...), valorNaTela (campo Valor Lançamento, quando é lançamento), banco (linha do documento no banco, quando conhecido) }
  async abrirDocumentoDeOrigem(t, a) {
    const { p } = t;
    await ap.filtrar(t, a);
    const linhas = await ap.lerGrade(t);
    const idx = typeof a.linha === 'object' ? a.linha.indice : Number(a.linha);
    const alvo = linhas.find((l) => l.indice === idx);
    if (!alvo) throw new Error(`linha ${idx} não existe na grade (tem ${linhas.length})`);
    const link = p.locator(ap.GRADE).nth(idx - 1).locator('td a').first();
    if (!(await link.count())) throw new Error(`a linha ${idx} não tem link em Documento Origem`);
    const [np] = await Promise.all([p.context().waitForEvent('page', { timeout: 20000 }), link.click()]);
    try {
      await np.waitForLoadState('domcontentloaded');
      await tela.pronto(np, 1500);
      const url = np.url();
      const m = url.match(/\/financeiro\/([^/?]+)\/form\?id=(\d+)|\/([^/?]+)\/form\?id=(\d+)/);
      const out = { linha: alvo, url, rota: url.replace(/^https?:\/\/[^/]+/, ''), id: m ? Number(m[2] || m[4]) : null, tipo: m ? (m[1] || m[3]) : null };
      if (out.tipo === 'lancamento-financeiro') {
        const cv = tela.campo(np, 'Valor Lançamento');
        await cv.waitFor({ state: 'visible', timeout: 20000 }).catch(() => {});   // a tela do lançamento carrega devagar: espera o campo aparecer (até 20 s) antes de ler
        for (let i = 0; i < 20 && !(await cv.inputValue().catch(() => '')); i++) await tela.esperar(np, 500);
        out.valorNaTela = await cv.inputValue().catch(() => null);
        out.textoDaTela = tela.limpo(await np.locator('body').innerText().catch(() => '')).slice(0, 600);   // evidência: o que a aba do lançamento mostra (para quando o campo não é lido)
        out.banco = await t.banco.linha('select ID_LANCAMENTO_OUTRA_NATUREZA, VALOR_LANCAMENTO, ID_FILIAL, ID_PESSOA, SITUACAO from LANCAMENTO_OUTRA_NATUREZA where ID_LANCAMENTO_OUTRA_NATUREZA = ?', [out.id]);
      }
      return out;
    } finally { await np.close().catch(() => {}); }
  },
};
