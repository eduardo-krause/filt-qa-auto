// Tela: Cadastros › Pessoa (/fiscal/pessoa/form?id=N) — card Motorista
const k = require('./_cnh');
const { c } = k;

module.exports = {
  // Abre a pessoa, Anexar CNH › clica no x da imagem (limpa) › Fechar › Salvar a pessoa › reabre a imagem.
  // args: { id }  devolve { salvar: { toasts, dialogos, errosApi }, imagem: { src, semImagem }, rede: [...] }
  async removerCnh(t, { id }) {
    const { p, tela } = t;
    if (!id) throw new Error('informe args.id');
    const obs = k.observarRede(p);
    try {
      await c.abrirPessoa(t, id);
      const d = await k.abrirDialogo(t); await p.waitForTimeout(1200);
      await d.locator('img.close').first().click(); await tela.pronto(p, 800);
      await k.fecharDialogo(t);
      const salvar = await c.salvar(t, { espera: 3000 });
      await k.abrirDialogo(t); await p.waitForTimeout(1500);
      const i = await k.lerDialogo(t);
      await k.fecharDialogo(t);
      return { salvar: { toasts: salvar.toasts, dialogos: salvar.dialogos, errosApi: salvar.errosApi }, imagem: { src: i.src, semImagem: /no-image/.test(i.src || '') }, rede: obs.lista };
    } finally { obs.parar(); }
  },
};
