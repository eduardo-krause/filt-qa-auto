// Tela: Movimentações Fiscais › Nota Fiscal (/nota/nota-fiscal/form?id=<ID_NOTA_FISCAL>) — abre uma nota JÁ gravada e grava de novo sem alterar nada.
// Fluxo: abre a nota (lê o que a tela mostrou) › Salvar › se abrir o Acerto Financeiro: Concluir › fecha confirmações (Fechar/Ok/Não).
// args: { nota: ID_NOTA_FISCAL }
// NÃO esconde erro: devolve toasts/diálogos de cada etapa, erros de API e exceções JS da página.
// devolve { abriu (a rota abriu a nota sem cair em /401 nem erro), aoAbrir: { toasts, dialogos, url }, temSalvar, etapas: [{ etapa, eventos }], mensagens, errosApi, errosPagina, acertoAbriu, notaDepois (linha do banco) }
const rede = require('../../../motor/lib/rede');
const { limpo, observar } = require('../../_comum');

module.exports = {
  async regravarNota(t, { nota }) {
    const { p, tela } = t;
    tela.exigirDfe();
    const ini = Date.now();
    const errosPagina = [];
    const onErr = (e) => errosPagina.push('pageerror: ' + String(e && e.message || e).slice(0, 400));
    const onCons = (m) => { if (m.type() === 'error') errosPagina.push('console.error: ' + m.text().slice(0, 300)); };
    p.on('pageerror', onErr); p.on('console', onCons);
    const out = { etapas: [], mensagens: [], acertoAbriu: false };
    try {
      await tela.abrir(p, '/nota/nota-fiscal/form?id=' + nota);
      await tela.semLoader(p);
      await tela.pronto(p, 2000);
      out.aoAbrir = { toasts: await tela.toasts(p), dialogos: await tela.textoDialogos(p), url: p.url() };
      out.abriu = !/\/401/.test(p.url()) && !out.aoAbrir.toasts.some((x) => /erro/i.test(x));
      const salvar = p.getByRole('button', { name: 'Salvar', exact: true }).first();
      out.temSalvar = (await salvar.count()) > 0 && (await salvar.isVisible().catch(() => false));
      if (out.temSalvar) {
        const o = await observar(t, salvar, { minimo: 6000, limite: 240000 });
        if (o.eventos.some((e) => /Transmiss/i.test(e) && /Produ[cç][aã]o/i.test(e) && !/Homologa/i.test(e))) throw new Error('ALERTA: transmissão em ambiente de PRODUÇÃO na tela — parar e avisar a pessoa.');
        out.etapas.push({ etapa: 'Salvar da nota', eventos: o.eventos });
        for (let k = 0; k < 3; k++) {
          const ac = p.locator('.p-dialog:visible').filter({ hasText: 'Formas de Pagamento' }).last();
          if (!(await ac.count())) break;
          out.acertoAbriu = true;
          const conc = ac.getByRole('button', { name: 'Concluir', exact: true }).first();
          out.etapas.push({ etapa: 'Acerto Financeiro aberto', eventos: [limpo(await ac.innerText()).slice(0, 700)], concluirHabilitado: await conc.isEnabled().catch(() => false) });
          if (!(await conc.isEnabled().catch(() => false))) break;
          const o2 = await observar(t, conc, { minimo: 5000, limite: 240000 });
          out.etapas.push({ etapa: 'Concluir do acerto', eventos: o2.eventos });
          const s2 = p.getByRole('button', { name: 'Salvar', exact: true }).first();
          if (await s2.isVisible().catch(() => false)) { const o3 = await observar(t, s2, { minimo: 6000, limite: 240000 }); out.etapas.push({ etapa: 'Salvar da nota (depois do Concluir)', eventos: o3.eventos }); }
        }
        for (const b of ['Fechar', 'Ok', 'OK', 'Não', 'Cancelar']) { const dd = await tela.dialogo(p); if (dd && (await tela.temBotao(p, b, dd))) await tela.botao(p, b, { escopo: dd }); }
      }
      out.mensagens = [...new Set(out.etapas.flatMap((e) => e.eventos.map((x) => limpo(x).replace(/^(TOAST|DIALOGO): /, '').slice(0, 400))))];
      out.errosApi = rede.errosDesde(p, ini).slice(-10);
      out.errosPagina = errosPagina;
      out.notaDepois = await t.banco.linha('select ID_NOTA_FISCAL, NUMERO_DOCUMENTO, ID_SITUACAO_DOCUMENTO, VALOR_TOTAL_CONTABIL from NOTA_FISCAL where ID_NOTA_FISCAL = ?', [nota]);
      return out;
    } finally { p.off('pageerror', onErr); p.off('console', onCons); }
  },
};
