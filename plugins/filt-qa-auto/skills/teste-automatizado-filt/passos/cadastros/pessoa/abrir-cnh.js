// Tela: Cadastros › Pessoa (/fiscal/pessoa/form?id=N) — card Motorista
const k = require('./_cnh');
const { c } = k;

module.exports = {
  // Abre a pessoa (recarrega a tela) e o diálogo "Imagem do documento" (botão Anexar CNH); lê o endereço da imagem e se ela carregou.
  // args: { id }  devolve { src, carregou, largura, semImagem (true quando é a figura padrão "no-image"), anexos: [linhas da grade Anexos], rede: [...] }
  async abrirCnh(t, { id }) {
    const { p } = t;
    if (!id) throw new Error('informe args.id');
    const obs = k.observarRede(p);
    try {
      await c.abrirPessoa(t, id);
      await k.abrirDialogo(t); await p.waitForTimeout(1500);
      const i = await k.lerDialogo(t);
      await k.fecharDialogo(t);
      const anexos = await p.locator('app-pessoaDocumento-list table tbody tr').evaluateAll((trs) => trs.map((tr) => tr.innerText.replace(/\s+/g, ' ').trim())).catch(() => []);
      return { src: i.src, carregou: i.carregou, largura: i.largura, semImagem: /no-image/.test(i.src || ''), anexos, rede: obs.lista };
    } finally { obs.parar(); }
  },
};
