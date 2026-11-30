// Mesma suíte da NMTZ-12318 apontando para o ambiente de homologação geral (indicado pela pessoa em 25/11/2026).
// O homologação geral usa o mesmo banco do AT (CLIENTE_100765): o cenário (itens E/F/G/H, TP2-TP11) é o mesmo.
const base = require('./suite.js');
module.exports = { ...base, titulo: base.titulo + ' (homologação geral)', at: { url: 'https://erp-homologacao.viasoftcloud.com.br', base: '100765 - REVENDA DE INSUMOS - PR, SC' } };
