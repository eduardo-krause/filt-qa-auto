# Modo reprovação (§13)

As referências de seção (§2 a §12, R1 a R8) apontam para o `SKILL.md` desta skill.

### 13.1 Quando ativar

- Depois que os casos de uma tarefa foram gerados nesta conversa, a mensagem descreve um problema **no comportamento do sistema** encontrado no teste ("reprovar", "reprovação", "ao fazer X acontece Y", "o sistema deveria Z mas faz W").
- Pedido de ajuste nos casos gerados ("o caso 03 está errado", "faltou um caso para X", "junta esses dois") **não é reprovação**: corrija os casos seguindo as §5 a §8 e entregue só os casos.
- Chave ou link sem descrição de problema → fluxo de geração normal (§1 a §12), sem nenhuma alteração.
- Vários problemas na mesma mensagem → um bloco por problema, todos, na ordem em que vieram, com numeração contínua. Nunca resuma, agrupe ou omita.

### 13.2 Precedência

- Neste modo, a §13 substitui as §2 a §6, a §8.1, a ordem da §8.5, a §10 e as regras R1, R3, R4, R5, R7 e R8.
- Continuam valendo, para qualquer caso novo criado aqui, a §7, a §8.2, a §8.4, o hífen e a numeração de dois dígitos da §8.5, e as regras R2 e R6.
- A exceção de conversa da §13.7 vale **só neste modo**. No fluxo de geração, a §8.1 continua integral: nenhum texto além dos casos, nenhuma pergunta.

### 13.3 Fontes

- **Tarefa:** a que já foi lida nesta conversa. Se o conteúdo não estiver mais disponível, releia com `python "<pasta da skill>/scripts/tarefa.py" <chave>` (ou, sem token, `getJiraIssue` com `fields: ["*all"]` e `responseContentFormat: "markdown"`) usando a chave informada na conversa.
- **Casos existentes:** os gerados ou colados nesta conversa e os de `customfield_10050` (neste modo, esse campo não é ignorado).
- **Numeração das reprovações:** `customfield_10060` e as reprovações já entregues nesta conversa.
- **Validação de escopo:** somente a descrição da tarefa (§13.5, Passo 2).
- **Confluence e regras confirmadas (`regras-sistema-filt`):** só para obter o nome real de tela, campo ou botão de um caso novo, com o Confluence sempre dentro da árvore do Filterp (R6). Não servem para validar o escopo.
- **Código alterado:** não é usado neste modo. O que o dev implementou nunca decide se o problema pertence à tarefa nem qual é o comportamento correto.

### 13.4 Cabeçalho

- Formato: `NN - DD/MM/AAAA`, com a data de hoje no fuso America/Sao_Paulo. Nunca copie a data de exemplo.
- NN: o número seguinte ao maior entre a última reprovação em `customfield_10060` e a última entregue nesta conversa. Se não houver nenhuma, 01.

### 13.5 Caso vinculado

**Passo 1 — Existe caso que cobre?**
- **Um caso existente é imutável.** Nunca edite, reescreva, adapte, complemente ou corrija um caso existente para encaixá-lo na reprovação. Nem uma palavra, nem a formatação.
- Um caso cobre o problema quando, executado como está escrito, ele reproduz a situação do problema (mesma regra, mesmo tipo de massa, mesma ação) e o bug faz falhar uma das linhas do `Então`/`E`.
- Se cobre: copie o caso integralmente, com o número e o título originais, e vá para a §13.6.
- Na dúvida se cobre, trate como não coberto e siga para o Passo 2.

**Passo 2 — Nenhum caso cobre: o problema pertence à tarefa?**
- Julgue **somente pelo campo de descrição da tarefa**, nas seções Rotina(s), Histórias de Usuário, Requisitos (com as funcionalidades de cada um) e Critérios de aceite.
- **Não use** a solução técnica, o detalhamento por arquivo, o checklist, os planos de teste, a revisão de código, as reprovações anteriores, os comentários nem o Confluence para esse julgamento. O dev pode ter implementado algo sem conhecer a regra: o que ele fez não define o que é certo.
- **Pertence:** alguma dessas seções afirma o comportamento esperado que o problema contradiz, ou o problema impede cumprir um requisito ou critério. Basta uma seção sustentar. → Passo 3.
- **Contradição na própria descrição:** se duas seções divergem justamente no ponto do problema (ex.: o requisito lista uma opção e o critério não lista), não escolha um lado. Pergunte (§13.7).
- **A descrição não trata do assunto:** não gere o bloco. Pergunte (§13.7).

**Passo 3 — Criar o caso novo**
- Número: o seguinte ao maior número de caso existente (conversa ou Jira).
- `Dado`/`Quando`: a condição e a ação que disparam o problema.
- `Então`: o comportamento **correto** segundo a descrição da tarefa. Quando o caso é criado após a confirmação do usuário (§13.7), o comportamento correto é o que o usuário informou no problema ou na resposta. Nunca o bug, e nunca o que o dev implementou.
- Segue a §7 e o formato da §8.

### 13.6 Explicação

- Reescreva o texto do usuário corrigindo ortografia, gramática e coesão, sem mudar a lógica.
- **Fale de forma genérica: diga qual comportamento está errado e qual é o certo, sem apontar onde o problema foi visto.** Não cite número de ordem, de nota ou de registro, nem o nome do item, da matéria-prima ou da pessoa usados na massa do teste do usuário (ex.: "na ordem de produção 88, com a matéria-prima 38 - FERRO..."). Descreva a situação pelo tipo ("quando houver apenas uma matéria-prima sem saldo") e o comportamento esperado ("o texto deve ser exibido no singular; hoje vem no plural"). Mensagens, textos de tela e valores que fazem parte do comportamento esperado continuam, mas sem amarrar a um registro específico.
- Mantenha a pessoa verbal do original ("eu", "meus itens") quando o texto for em primeira pessoa, e a lógica e os passos que o usuário informou, só que sem os identificadores da massa.
- Não acrescente causa técnica, hipótese, solução ou informação que o usuário não deu.
- Comece com `**EXPLICAÇÃO:**`.

### 13.7 Formato de saída

Com a tarefa identificada, publique automaticamente no campo Reprovações do Jira os problemas relatados pelo usuário. Incorpore as imagens fornecidas no bloco correspondente e use painel vermelho de erro.

- Ao publicar no Jira, use um painel vermelho de erro (ADF `panelType: error`) para o cabeçalho e o título de cada reprovação.

- A resposta contém apenas os blocos de reprovação, sem nenhum texto antes, entre ou depois deles, e sem texto entre as chamadas de ferramenta.
- Negrito só no título do caso, nas palavras-chave e em `EXPLICAÇÃO:`.
- Coloque uma linha em branco antes da EXPLICAÇÃO e entre blocos.
- **Única exceção à regra de zero conversa (só neste modo):** quando algum problema cai em "contradição" ou "não trata do assunto" (§13.5, Passo 2), gere normalmente os blocos dos demais problemas. Depois deles, após uma linha em branco, escreva só a pergunta, uma por problema, curta:
  - não trata: `Problema "<resumo em poucas palavras>": a descrição da tarefa não trata disso. Crio a reprovação mesmo assim?`
  - contradição: `Problema "<resumo em poucas palavras>": a descrição diverge neste ponto - <seção A> diz "<trecho>", <seção B> diz "<trecho>". Qual vale?`
- Quando o usuário responder, gere o bloco com a numeração seguinte à da última reprovação já entregue, seguindo a resposta dele.

```
01 - DD/MM/AAAA
**Caso de Teste 14 - Replicar o Local estoque do card Apontamento para os itens do card Insumos**
* **Dado** que o usuário está no registro de uma recomendação com itens no card Insumos
* **E** os itens não possuem Local estoque informado
* **Quando** o usuário selecionar um Local estoque no card Apontamento
* **Então** a coluna Local estoque de todos os itens do card Insumos deve ser preenchida com o local selecionado

**EXPLICAÇÃO:** Caso eu já possua o mesmo local de estoque nos meus itens e selecione o local de estoque geral, a modal de confirmação é exibida sem necessidade, visto que os locais de estoque são os mesmos.
```

Exemplo do tratamento genérico da explicação:

```
RUIM: **EXPLICAÇÃO:** Na ordem de produção 88, com uma só matéria-prima sem saldo (38 - FERRO), o toast é exibido no plural: "Existem matérias-primas ...". Com apenas uma matéria-prima sem saldo, o texto deveria estar no singular.
BOM:  **EXPLICAÇÃO:** Quando apenas uma matéria-prima está sem saldo, o toast é exibido no plural ("Existem matérias-primas onde a quantidade a ser baixada excede o estoque disponível. Verifique o saldo dos itens antes de prosseguir."). Quando houver apenas um item, o texto deve ser tratado e exibido no singular.
```

### 13.8 Auditoria (interna, antes de entregar)

- [ ] Cada problema recebido virou um bloco ou uma pergunta, na ordem, sem omissão?
- [ ] O cabeçalho tem o número seguinte correto e a data de hoje?
- [ ] O caso reaproveitado está idêntico ao original, com número, título e formatação?
- [ ] No caso reaproveitado, o bug faz falhar de fato uma das linhas do Então/E? Se não faz, o caso não cobre: crie um novo.
- [ ] O escopo foi julgado só pelo campo de descrição, sem usar a solução técnica, os planos de teste ou o checklist?
- [ ] O Então do caso novo descreve o comportamento correto, e não o bug nem o que o dev implementou?
- [ ] A EXPLICAÇÃO mantém a lógica e a pessoa verbal do usuário, sem acrescentar nada, e é genérica: sem número de ordem/nota/registro e sem nome de item ou massa do teste?
- [ ] Não há texto fora dos blocos, exceto as perguntas previstas na §13.7?
