# App de Pedido de Venda (mobile)

## Acesso e dados
- Para importar dados, o usuário precisa de pessoa vinculada com atribuição Vendedor e de grupo com filiais (senão "Usuário sem vínculo com pessoa" / "sem filiais vinculadas").
- Login pede a base (lista "Empresa", com rolagem); depois podem aparecer "VER BACKUPS", "IGNORAR", "Importação concluída › Continuar" e "Acessar Filial".
- Clientes do app = pessoas com `PESSOA_COMPLEMENTO.ID_PESSOA_VENDEDOR` igual ao vendedor do usuário; parâmetro de preço só aparece se o vendedor estiver em `PARAMETRO_VENDA_PESSOA_VENDEDOR`. Pedido agronômico exige cliente com atribuição Consulente.
- Instalado por cima de versão antiga, a importação pode falhar ("table PESSOA_ENDERECO has no column named LATITUDE"): limpar os dados do app.

## Sincronização
- Pedido aberto: ⋮ › Sincronizar; em lote, ícone de nuvem › Sincronizar Pedidos › ENVIAR. "Atualizar dados" só baixa.
- Sair pergunta "Sincronização Pendente" e "Deseja fazer backup e SAIR".
- Pedido já enviado e restaurado de backup: "Este pedido já foi sincronizado anteriormente." e vira Sincronizado com o número do ERP. O hash fica em `PEDIDO.HASH_PEDIDO_MOBILE`; a cópia feita no ERP não o herda.

## Receituário
- Item defensivo pede "Receituário padrão", "Equipamento de aplicação" (conforme a configuração do receituário) e "Aplicações"; na edição para PJ esses cards não aparecem.

## Automação (emulador)
- Flutter: os textos vêm no content-desc; campos do cabeçalho do pedido não aparecem na árvore (tocar pela posição). Em campo com máscara, digitar tecla a tecla; acentos não são digitáveis por adb.
- O botão NOVO só abriu com o fuso GMT; trocar o fuso apenas para conferir horários.
