// Tela: Cadastros › Pessoa (/fiscal/pessoa/form?id=N) — card Certificado digital (responsável técnico)
const c = require('./_complemento');
const k = require('./_cnh');
const cert = require('./_certificado');
const { limpo } = require('../../_comum');

module.exports = {
  // Abre a pessoa (responsável técnico sem certificado), Adicionar › Documentos › Estabelecimentos › Upload do .pfx › Senha › Salvar (diálogo) › Salvar a pessoa.
  // args: { id, arquivo: 'C:/.../cert.pfx', senha, documentos: ['RECEITUARIO'], estabelecimentos: 'todos' | ['BASE KRAUSE'] }
  // devolve { avisosDialogo, dialogoFechou, salvar: { toasts, dialogos, errosApi }, depois (card), rede }
  async adicionarCertificadoDigital(t, { id, arquivo, senha, documentos = ['RECEITUARIO'], estabelecimentos = 'todos' }) {
    const { p, tela } = t;
    if (!id || !arquivo || !senha) throw new Error('informe args.id, args.arquivo e args.senha');
    const obs = k.observarRede(p, /certificado|\.amazonaws\.com|storage\.googleapis/i);
    try {
      await c.abrirPessoa(t, id);
      await cert.card(p).waitFor({ timeout: 15000 });
      await cert.card(p).getByRole('button', { name: 'Adicionar', exact: true }).first().click(); await tela.pronto(p, 600);
      const d = cert.dlg(p); await d.waitFor({ timeout: 10000 });
      for (const doc of documentos) {
        const inp = d.locator('input#atribuicao').first(); await inp.click(); await inp.fill('');
        await p.keyboard.type(doc.slice(0, 5), { delay: 60 }); await tela.pronto(p, 600);
        const ops = p.locator('.p-autocomplete-panel:visible li'); await ops.first().waitFor({ timeout: 8000 }).catch(() => {});
        const tx = (await ops.allInnerTexts()).map(limpo); const sa = (x) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); const i = tx.findIndex((x) => sa(x) === sa(doc));
        if (i < 0) throw new Error(`documento "${doc}" não está na lista (tem: ${tx.join(' | ') || 'nenhum'})`);
        await ops.nth(i).click(); await tela.pronto(p, 400);
      }
      if (estabelecimentos === 'todos') { await d.getByRole('button', { name: 'Adicionar Todos', exact: true }).click(); await tela.pronto(p, 500); }
      else for (const e of estabelecimentos) await tela.autocomplete(p, d.locator('input#filial').first(), e);
      await d.locator('p-fileupload input[type=file], .p-fileupload input[type=file]').first().setInputFiles(arquivo); await tela.pronto(p, 800);
      await tela.digitar(p, d.locator('input#senhaCertificado').first(), senha, { tab: true });
      await tela.pronto(p, 800);
      const avisosAntes = await tela.toasts(p);
      await tela.fecharToasts(p);
      await d.getByRole('button', { name: 'Salvar', exact: true }).click();
      let avisosDialogo = [];
      for (let i = 0; i < 16; i++) { await p.waitForTimeout(500); avisosDialogo = [...new Set([...avisosDialogo, ...(await tela.toasts(p))])]; if (!(await d.count())) break; }
      const dialogoFechou = !(await d.count());
      await tela.pronto(p, 800);
      const mensagensNoDialogo = dialogoFechou ? [] : [limpo(await d.innerText()).slice(0, 600)];
      const s = await c.salvar(t, { espera: 2500 });
      return { avisosAntesDeSalvar: avisosAntes, avisosDialogo, dialogoFechou, mensagensNoDialogo, salvar: { toasts: s.toasts, dialogos: s.dialogos, errosApi: s.errosApi }, depois: await cert.ler(p), rede: obs.lista };
    } finally { obs.parar(); }
  },
};
