"""Envia casos de teste BDD para o campo Casos de testes (customfield_10050) de uma tarefa do Jira.

Uso: python enviar_jira.py NMTZ-XXXX casos.md [--adicionar]

- casos.md: os casos no formato da skill (titulo **Caso de Teste NN - ...**, passos "* **Dado** ...").
- Cada titulo vai num painel AZUL (panelType info). Sempre azul, a pedido do usuario (nao usar o verde/success).
- Os passos viram lista com a palavra-chave em negrito.
- A linha "Casos de risco - fora do plano de teste do desenvolvedor" vira paragrafo em negrito.
- Antes de gravar, salva o conteudo atual do campo em backup_<CHAVE>_<data>.json ao lado do casos.md.
- Campo ja preenchido: NAO grava (sai com codigo 2). So grava com --substituir ou --adicionar.
- --verificar: so diz se o campo esta VAZIO ou PREENCHIDO (codigo 0 vazio, 2 preenchido), sem gravar nada.
"""
import json, os, re, sys, time, urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tarefa as t  # reaproveita BASE e auth()

CAMPO = 'customfield_10050'
PALAVRAS = ('Dado', 'Quando', 'Então', 'E')


def texto(s, negrito=False):
    n = {'type': 'text', 'text': s}
    if negrito:
        n['marks'] = [{'type': 'strong'}]
    return n


def montar(md):
    blocos, itens = [], []

    def fecha_lista():
        if itens:
            blocos.append({'type': 'bulletList', 'content': list(itens)})
            itens.clear()

    for linha in md.splitlines():
        linha = linha.strip()
        if not linha:
            continue
        m = re.match(r'^\*\*(Caso de Teste .+?)\*\*$', linha)
        if m:
            fecha_lista()
            blocos.append({'type': 'panel', 'attrs': {'panelType': 'info'},
                           'content': [{'type': 'paragraph', 'content': [texto(m.group(1), True)]}]})
            continue
        m = re.match(r'^\*\s+\*\*(\w+)\*\*\s*(.*)$', linha)
        if m and m.group(1) in PALAVRAS:
            resto = m.group(2)
            conteudo = [texto(m.group(1), True)] + ([texto(' ' + resto)] if resto else [])
            itens.append({'type': 'listItem', 'content': [{'type': 'paragraph', 'content': conteudo}]})
            continue
        fecha_lista()
        blocos.append({'type': 'paragraph', 'content': [texto(linha, True)]})
    fecha_lista()
    return blocos


def requisicao(metodo, caminho, corpo=None):
    dados = json.dumps(corpo).encode('utf8') if corpo is not None else None
    req = urllib.request.Request(t.BASE + caminho, data=dados, method=metodo,
                                 headers={'Authorization': t.auth(), 'Accept': 'application/json',
                                          'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=60) as r:
        txt = r.read().decode('utf8')
        return json.loads(txt) if txt else None


def tem_texto(no):
    if isinstance(no, dict):
        return bool(no.get('text', '').strip()) or any(tem_texto(c) for c in no.get('content') or [])
    return False


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    if len(sys.argv) < 3:
        print(__doc__)
        sys.exit(1)
    chave, arquivo = sys.argv[1], sys.argv[2]
    adicionar = '--adicionar' in sys.argv
    substituir = '--substituir' in sys.argv
    if '--verificar' in sys.argv:
        ja = tem_texto(requisicao('GET', f'/rest/api/3/issue/{chave}?fields={CAMPO}')['fields'].get(CAMPO))
        print('PREENCHIDO' if ja else 'VAZIO')
        sys.exit(2 if ja else 0)
    novos = montar(open(arquivo, encoding='utf8').read())
    if not novos:
        print('Nenhum caso encontrado no arquivo.')
        sys.exit(1)

    atual = requisicao('GET', f'/rest/api/3/issue/{chave}?fields={CAMPO}')['fields'].get(CAMPO)
    if tem_texto(atual) and not (adicionar or substituir):
        print(f'{chave}: o campo Casos de testes ja esta preenchido. Nada foi gravado.')
        sys.exit(2)
    backup = os.path.join(os.path.dirname(os.path.abspath(arquivo)),
                          f'backup_{chave}_{time.strftime("%Y%m%d_%H%M%S")}.json')
    json.dump(atual, open(backup, 'w', encoding='utf8'), ensure_ascii=False)
    print('Backup do campo atual:', backup)

    conteudo = ((atual or {}).get('content') or []) + novos if adicionar else novos
    requisicao('PUT', f'/rest/api/3/issue/{chave}',
               {'fields': {CAMPO: {'type': 'doc', 'version': 1, 'content': conteudo}}})

    conferido = requisicao('GET', f'/rest/api/3/issue/{chave}?fields={CAMPO}')['fields'][CAMPO]['content']
    paineis = sum(1 for b in conferido if b.get('type') == 'panel')
    casos = len(re.findall(r'^\*\*Caso de Teste', open(arquivo, encoding='utf8').read(), re.M))
    print(f'Gravado em {chave}: {paineis} titulos em painel no campo (casos no arquivo: {casos}).')


if __name__ == '__main__':
    main()
