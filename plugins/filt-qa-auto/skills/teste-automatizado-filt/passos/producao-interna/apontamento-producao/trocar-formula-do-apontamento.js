// Tela: Processos › Produção Interna › Apontamento de Produção — ícone de lápis da subseção Matérias-primas (trocar a fórmula)
const ap = require('./_apoio');

module.exports = {
  // Depois do Carregar: clica o lápis, escolhe a fórmula na lista do modal e Confirma. Lápis ausente/desabilitado = erro claro (não força).
  // args: { formula (descrição) } → { formula: { nome, tipo }, materiasPrimas, toasts, dialogos }
  async trocarFormula(t, { formula }) {
    const { p, tela } = t;
    const lapis = p.locator(ap.FORM + ' .editar-fomula').first();
    if (!(await lapis.count())) throw new Error('o ícone de lápis (Editar fórmula) não existe na tela');
    if (/disabled/.test((await lapis.getAttribute('class')) || '')) throw new Error('o ícone de lápis está desabilitado');
    await tela.fecharToasts(p).catch(() => {});
    await lapis.click();
    const d = p.locator('.p-dialog:visible').last(); await d.waitFor({ timeout: 15000 });
    await tela.autocomplete(p, d.locator('input#formula'), formula, formula);
    await tela.confirmar(p, ['Confirmar', 'Salvar']);   // o botão do modal chama-se Salvar na ordem e pode chamar-se Confirmar em outra tela
    const toasts = await ap.juntarAvisos(t, 1500); await tela.pronto(p, 1000);
    const mp = await ap.lerMP(t);
    return { formula: mp.formula, materiasPrimas: mp.linhas, toasts, dialogos: await tela.textoDialogos(p) };
  },
};
