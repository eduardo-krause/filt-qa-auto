// Ajudantes da seção "Dados Adicionais" › aba ANEXOS do cadastro de Pessoa (app-pessoaDocumento-list) — não vira passo.
// Botão "Adicionar" do cabeçalho abre p-dialog "Anexar documentos" (Tipo Documento = autocomplete #tipoDocumento; input[type=file] múltiplo;
// botão Adicionar do rodapé grava na hora, sem precisar salvar a pessoa). Grade: Tipo, Descrição, Data inclusão e ações (Visualizar só p/ imagem,
// Duplicatas, Download = <a href=rowData.link target=_blank>, lixeira).
const { limpo } = require('../../_comum');

const lista = (p) => p.locator('app-pessoaDocumento-list');

async function linhas(p) {
  return lista(p).locator('table tbody tr').evaluateAll((trs) => trs.map((tr) => {
    const td = [...tr.querySelectorAll('td')].map((x) => x.innerText.replace(/\s+/g, ' ').trim());
    const a = tr.querySelector('a[href]');
    return { tipo: td[0], nome: td[1], dataInclusao: td[2], href: a ? a.getAttribute('href') : null, visualizar: !!tr.querySelector('i[title=Visualizar]') };
  }));
}

module.exports = { lista, linhas, limpo };
