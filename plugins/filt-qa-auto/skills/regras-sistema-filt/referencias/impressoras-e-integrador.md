# Impressoras e Integrador

## Cadastro de impressora (`/fiscal/impressora/form[?id=]`, Configurações › Impressoras)
- Campos: `#descricao` (única por filial), `p-dropdown#perfil` (só Etiqueta), `#tipoIntegracao` (Rede TCP/IP / Fila de impressão), `p-dropdown#linguagem` (ZPL, DPL/PPLA, EPL/PPLB, TSPL; obrigatória), `#ip`, `#porta` (9100), `#dpi` (203), `#timeoutMs` (30000; 1000 a 600000), `#larguraFolhaMm`/`#alturaFolhaMm`. Máscaras numéricas preenchem da direita (10000 = 100,00); preencher digitando.
- Não há campo Inativo na tela. Excluir impressora vinculada a configuração de etiqueta é bloqueado. Botão Testar: `POST /api/fiscal/impressora/{id}/teste`.
- Permissões (Visualizar, Incluir, Alterar, Excluir): sem Visualizar a rota vai para /401; sem Alterar some o Salvar.
- Banco: `IMPRESSORA` (LINGUAGEM, DPI, TIPO_INTEGRACAO TCP/SPOOLER, TIMEOUT_MS), `IMPRESSORA_STATUS` (DATA_HORA em UTC, ~30 s), `IMPRESSAO_JOB` (FORMATO ETIQUETA/TESTE; SITUACAO PUBLICADO/IMPRESSO/ERRO_CONEXAO/ERRO_RENDER; MENSAGEM).

## Integrador local (`http://localhost:9095/integrador/`)
- Abas Início, Configurações (ID do Cliente, da Filial, das Balanças e das Impressoras; Chave de API em branco mantém), Balanças, Impressoras, Logs. Salvar configurações pede reinício.
- API local: `api/status`, `api/acessos`, `api/impressoras`, `api/impressoras/filas`, `api/balancas`; `POST api/impressoras/recarregar` = botão Atualizar; `POST api/impressoras/teste?id=<id>` = Testar.
- Alteração no cadastro do ERP só vale depois de Atualizar ou reiniciar. Resolução divergente: toast na tela e job `ERRO_RENDER`.
- Cópia do último envio em `<instalação>\logs\impressao\ultima-impressao-<id>.prn`.
- A tarefa agendada `IntegradorUpdater` roda de hora em hora e instala qualquer versão diferente da atual, inclusive menor: desativá-la para testar uma versão específica.

## Renderização por linguagem (feita no agente)
- PPLA sem acento, modo métrico, Code 128 'e' com prefixo B quando o dado começa com A/B/C; PPLB `I8,1` (CP850); TSPL `CODEPAGE 850`; ZPL `^CI28` (UTF-8).
- Negrito = texto impresso duas vezes deslocado um ponto; itálico, sublinhado, tachado e cor são ignorados.
