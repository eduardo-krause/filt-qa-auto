// Tela: Processos › Produção Interna › Ordem de Produção — ícone de lápis da subseção Matérias-primas (trocar a fórmula)
const ap = require('./_apoio');

module.exports = {
  // Na tela da ordem já gerada/aberta em edição: clica o lápis, escolhe a fórmula na lista do modal e Confirma.
  // args: { formula (descrição) } → { formula: { nome, tipo }, materiasPrimas (lidas depois), toasts, dialogos }
  async trocarFormula(t, { formula }) {
    const { p, tela } = t;
    const lapis = p.locator(ap.FORM + ' .editar-fomula').first();
    if (!(await lapis.count())) throw new Error('o ícone de lápis (Editar fórmula) não existe na tela');
    if (/disabled/.test((await lapis.getAttribute('class')) || '')) throw new Error('o ícone de lápis está desabilitado');
    await lapis.click();
    const d = p.locator('.p-dialog:visible').last(); await d.waitFor({ timeout: 15000 });
    await tela.autocomplete(p, d.locator('input#formula'), formula, formula);
    await tela.confirmar(p, ['Confirmar', 'Salvar']);   // o botão do modal chama-se Salvar na ordem e pode chamar-se Confirmar em outra tela
    await tela.pronto(p, 1000);
    const nome = await p.locator(ap.FORM + ' .formula').first().innerText().catch(() => '');
    const tipo = await p.locator(ap.FORM + ' .tipo-formula').first().innerText().catch(() => '');
    return { formula: { nome: tela.limpo(nome), tipo: tela.limpo(tipo) }, materiasPrimas: await ap.lerLinhas(t), toasts: await tela.toasts(p), dialogos: await tela.textoDialogos(p) };
  },
};
