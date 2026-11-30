# Suítes do filt-qa-auto

Suítes por tarefa (`NMTZ-XXXX/automacao/suite.js`) usadas pela skill `teste-automatizado-filt` do plugin filt-qa-auto.
Rodam com o motor do plugin (Playwright + conferência no banco), não com o Cypress deste repositório.

- Rodar: `node motor/executar.js <suite.js>` (motor está no plugin; precisa de VPN para o banco).
- Credenciais e chaves de API ficam fora do repositório (variáveis de ambiente).
- Cada suíte aponta para o AT e a base da tarefa; ao reaproveitar, conferir `at.url` e `at.base`.
- Não estão aqui: resultados, PDFs, CSVs e saídas de execução.
