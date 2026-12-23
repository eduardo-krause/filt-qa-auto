// Tela: Cadastros › Pessoa (/fiscal/pessoa/form?id=N) — Dados Adicionais › ANEXOS
const c = require('./_complemento');
const d = require('./_documentos');
const semExt = (n) => String(n || '').replace(/\.[a-z0-9]{2,5}$/i, '').trim().toLowerCase(); // a grade mostra a Descrição sem a extensão

module.exports = {
  // Abre a pessoa e clica no Download (ícone da linha) do anexo pelo nome; lê a aba nova (URL, resposta, tipo do conteúdo).
  // args: { id, nome: 'comprovante.pdf' }  devolve { linha, href, abaNova: { url, status, contentType }, anexos }
  async abrirDocumentoDaPessoa(t, { id, nome }) {
    const { p, tela } = t;
    if (!id || !nome) throw new Error('informe args.id e args.nome');
    await c.abrirPessoa(t, id);
    const todas = await d.linhas(p);
    const i = todas.findIndex((l) => semExt(l.nome) === semExt(nome));
    if (i < 0) return { linha: null, anexos: todas };
    const a = d.lista(p).locator('table tbody tr').nth(i).locator('a[href]').first();
    await a.scrollIntoViewIfNeeded();
    const ctx = p.context();
    const resp = {};
    const onResp = (r) => { if (r.request().isNavigationRequest()) { resp.status = r.status(); resp.contentType = r.headers()['content-type']; resp.url = r.url(); } };
    ctx.on('response', onResp);
    const [nova] = await Promise.all([ctx.waitForEvent('page', { timeout: 15000 }).catch(() => null), a.click()]);
    let abaNova = null;
    if (nova) { await nova.waitForLoadState('domcontentloaded').catch(() => {}); await p.waitForTimeout(1500); abaNova = { url: nova.url(), status: resp.status, contentType: resp.contentType, titulo: await nova.title().catch(() => '') }; await nova.close().catch(() => {}); }
    ctx.off('response', onResp);
    await p.bringToFront();
    return { linha: todas[i], href: todas[i].href, abaNova, anexos: todas };
  },
};
