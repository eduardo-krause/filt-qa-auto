---
name: enviar-melhoria
description: Envia as melhorias locais do plugin filt-qa-auto (passos de tela, regras do sistema, ferramentas) como pull request para o dono aprovar.
disable-model-invocation: true
---

# Enviar melhoria

Quem roda este comando quer o PR aberto. Faça tudo sem pedir confirmação, exceto nos dois pontos marcados com **PARE**.

O repositório é **público**. Nada pessoal, de cliente ou de acesso pode ir no PR.

## 1. Juntar as mudanças

```
python "<pasta desta skill>/enviar.py" preparar
```

Se a pessoa edita um clone do repositório em vez do plugin instalado, acrescente `--origem "<pasta do clone>"`.

- `NADA`: diga que não há o que enviar e termine (veja antes o passo 2).
- `CONFLITO`: resolva no clone indicado, mantendo as duas mudanças, e rode `git add` + `git rebase --continue`. Se não der para saber o que manter, **PARE** e pergunte.

## 2. Regras novas do sistema

Se existir `~/.claude/filt-qa/fluxos-novos.md`, leve para o clone, em `plugins/filt-qa-auto/skills/regras-sistema-filt/referencias/`, o que for **regra ou fluxo do sistema confirmado** e ainda não estiver lá. Preferência pessoal, login, base de teste, número de registro e dado de cliente ficam de fora.

Se o passo 1 deu `NADA` mas há regra nova, edite o clone em `~/.claude/filt-qa-auto/envio/repo` e siga.

## 3. Revisar

Leia o diff completo indicado pelo script (o arquivo inteiro, em partes se for grande).

- Tire do clone o que for temporário, de depuração, de uma tarefa só (suíte, massa de teste) ou pessoal.
- Arquivo apagado (`D`) que a pessoa não quis apagar: restaure com `git checkout origin/master -- <arquivo>`.
- `AVISOS`: corrija no clone o que for dado real. Se achar que é falso positivo, **PARE**, mostre as linhas e pergunte. Só então use `--avisos-conferidos`.

Para cada `.js` e `.py` alterado, confira a sintaxe (`node --check`, `python -m py_compile`). Se falhar, corrija antes de enviar.

## 4. Abrir o PR

Escreva o corpo num arquivo temporário fora do clone:

```
## O que muda
- um item por mudança, em linguagem simples

## Por quê
o problema que cada uma resolve

## Como foi testado
só o que de fato foi testado; se nada, escreva "não testado"
```

```
python "<pasta desta skill>/enviar.py" enviar --titulo "<resumo curto>" --corpo "<arquivo>"
```

O script cria a branch, faz o fork se preciso e abre o PR. Não acrescente `version` ao `plugin.json` nem ao `marketplace.json` (cada commit já é uma versão) e **nunca faça merge**.

## 5. Responder

Só o link do PR, o que foi incluído e o que ficou de fora.
