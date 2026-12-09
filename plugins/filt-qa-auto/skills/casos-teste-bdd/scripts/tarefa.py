"""Lê uma tarefa do Jira pela API REST para a skill casos-teste-bdd — SOMENTE LEITURA (só GET).
Gasta bem menos contexto que o getJiraIssue do conector MCP: texto limpo, só o que a skill usa.

  python tarefa.py NMTZ-XXXX         -> descrição, todos os campos customizados com texto
                                        (solução técnica, detalhamento, checklist/planos, reprovações,
                                        revisão de código, casos antigos...) e todos os comentários
  python tarefa.py NMTZ-XXXX codigo  -> repos/PRs da tarefa e, para cada repo presente em \\10.251.15.14\filt,
                                        os arquivos alterados e o comando para ver o diff de cada um
                                        (só leitura: nunca fetch/checkout no repositório compartilhado)

Credenciais: ~/.claude/filt-qa/config.json -> jira: { email, token } (o mesmo do filt-qa-auto).
Sem token: sai com "SEM TOKEN" e a skill usa o conector MCP.
"""
import base64, json, os, subprocess, sys, urllib.request

HOME = os.environ.get('FILT_QA_HOME') or os.path.join(os.path.expanduser('~'), '.claude', 'filt-qa')
try:
    CFG = json.load(open(os.path.join(HOME, 'config.json'), encoding='utf8')).get('jira') or {}
except (OSError, ValueError):
    CFG = {}
BASE = (CFG.get('url') or 'https://nimitz.atlassian.net').rstrip('/')

# Ordem e rótulo dos campos que a skill conhece; os demais customizados com texto saem depois, pelo nome.
CONHECIDOS = [
    ('customfield_10068', 'RESUMO DA SOLUÇÃO'),
    ('customfield_10051', 'SOLUÇÃO TÉCNICA'),
    ('customfield_10059', 'DETALHAMENTO TÉCNICO'),
    ('customfield_10049', 'CHECKLIST E PLANOS DE TESTE'),
    ('customfield_10060', 'REPROVAÇÕES'),
    ('customfield_10082', 'REVISÃO DE CÓDIGO'),
    ('customfield_10050', 'CASOS DE TESTE ANTIGOS'),
]


def auth():
    email, tok = CFG.get('email'), CFG.get('token')
    if not email or not tok or '<' in tok:
        raise SystemExit('SEM TOKEN: usar o conector MCP (getJiraIssue).')
    return 'Basic ' + base64.b64encode(f'{email}:{tok}'.encode()).decode()


def get(path):
    req = urllib.request.Request(BASE + path, headers={'Authorization': auth(), 'Accept': 'application/json'}, method='GET')
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)


def adf(n, nivel=0):
    """Documento ADF do Jira -> texto (markdown leve), preservando listas aninhadas, tabelas e painéis."""
    if n is None: return ''
    if isinstance(n, str): return n
    if isinstance(n, list): return ''.join(adf(x, nivel) for x in n)
    t = n.get('type'); filhos = n.get('content', []) or []
    if t in ('bulletList', 'orderedList'):
        out = []
        for i, item in enumerate(filhos, 1):
            marca = f'{i}.' if t == 'orderedList' else '-'
            partes = [adf(x, nivel + 1) for x in item.get('content', []) or []]
            texto = ''.join(partes).rstrip('\n')
            out.append('  ' * nivel + marca + ' ' + texto.lstrip())
        return '\n'.join(out) + '\n'
    c = ''.join(adf(x, nivel) for x in filhos)
    if t == 'text':
        s = n.get('text', '')
        marcas = [m.get('type') for m in n.get('marks', []) or []]
        if 'link' in marcas:
            href = next(m['attrs'].get('href') for m in n['marks'] if m.get('type') == 'link')
            s = f'{s} ({href})' if href and href != s else s
        return f'**{s}**' if 'strong' in marcas else s
    if t == 'hardBreak': return '\n'
    if t == 'heading': return '\n' + '#' * n.get('attrs', {}).get('level', 2) + ' ' + c.strip() + '\n'
    if t == 'paragraph': return c + '\n'
    if t in ('tableCell', 'tableHeader'): return c.strip().replace('\n', ' / ') + ' | '
    if t == 'tableRow': return '| ' + c + '\n'
    if t in ('mention', 'emoji'): return n.get('attrs', {}).get('text', '')
    if t in ('inlineCard', 'blockCard', 'embedCard'): return n.get('attrs', {}).get('url', '')
    if t in ('media', 'mediaSingle', 'mediaGroup', 'mediaInline'): return c or '[imagem]\n'
    if t == 'codeBlock': return '```\n' + c + '\n```\n'
    if t in ('expand', 'nestedExpand'): return f"\n[{n.get('attrs', {}).get('title') or 'expandir'}]\n" + c
    if t == 'status': return '[' + n.get('attrs', {}).get('text', '') + ']'
    if t == 'date': return n.get('attrs', {}).get('timestamp', '')
    if t == 'rule': return '---\n'
    return c


def valor(v):
    if isinstance(v, dict) and v.get('type') == 'doc': return adf(v).strip()
    if isinstance(v, dict): return v.get('value') or v.get('name') or ''
    if isinstance(v, list): return ', '.join(x for x in (valor(i) for i in v) if x)
    return '' if v is None else str(v)


def eh_texto(v):
    return (isinstance(v, dict) and v.get('type') == 'doc') or (isinstance(v, str) and len(v) > 40)


FONTES = r'\\10.251.15.14\filt'


def git(repo, *args):
    r = subprocess.run(['git', '-C', repo, *args], capture_output=True, text=True, encoding='utf-8', errors='replace')
    return r.stdout.strip()


def codigo(k):
    """Repos e branches da tarefa (painel Desenvolvimento do Jira) + o diff de cada repo que existe no Z:.
    Só leitura: nunca faz fetch, checkout ou qualquer escrita no repositório compartilhado."""
    iid = get(f'/rest/api/3/issue/{k}?fields=summary')['id']
    d = get(f'/rest/dev-status/latest/issue/detail?issueId={iid}&applicationType=bitbucket&dataType=branch')
    repos = {}
    for det in d.get('detail', []):
        for b in det.get('branches', []):
            repos.setdefault(b['repository']['name'].split('/')[-1], set()).add(b['name'])
        for p in det.get('pullRequests', []):
            print('PR', p.get('repositoryName'), p.get('status'), '-', p.get('name'))
    if not repos:
        print('Nenhuma branch vinculada à tarefa.'); return
    for nome, branches in sorted(repos.items()):
        print(f'\n===== REPO {nome} (branch {", ".join(sorted(branches))}) =====')
        caminho = os.path.join(FONTES, nome)
        if not os.path.isdir(os.path.join(caminho, '.git')):
            print(f'Não está em {FONTES} — usar só a solução técnica e o detalhamento da tarefa.'); continue
        merge = git(caminho, 'log', 'origin/master', '--merges', '-1', '--format=%H', f'--grep=Merged in {k} (')
        if merge:
            faixa = [f'{merge}^1', merge]
            print(f'Já mergeada no master ({merge[:10]}). Diff = o que o PR levou ao master.')
        elif git(caminho, 'rev-parse', '--verify', '-q', f'origin/{k}'):
            faixa = [f'origin/master...origin/{k}']
            print(f'Ainda não mergeada. Diff = origin/{k} contra o ponto onde saiu do master.')
        else:
            print(f'Branch origin/{k} não está na cópia do Z: (pode estar desatualizada). Sem diff.'); continue
        print('Último commit da branch:', git(caminho, 'log', '-1', '--format=%cd %s', '--date=short',
                                              merge or f'origin/{k}'))
        print('\nArquivos alterados:\n' + git(caminho, 'diff', '--stat=200', *faixa))
        print(f'\nVer o diff de um arquivo: git -C "{caminho}" diff {" ".join(faixa)} -- <arquivo>')


def main():
    if len(sys.argv) < 2: print(__doc__); return
    sys.stdout.reconfigure(encoding='utf-8')
    k = sys.argv[1].upper().rstrip('/').split('/')[-1]
    if len(sys.argv) > 2 and sys.argv[2] == 'codigo':
        codigo(k); return
    d = get(f'/rest/api/3/issue/{k}?fields=*all&expand=names')
    f, nomes = d['fields'], d.get('names', {})
    print('#', k, '-', f.get('summary')); print('Status:', (f.get('status') or {}).get('name'))
    print('\n===== DESCRIÇÃO =====\n' + (adf(f.get('description')).strip() or '(vazio)'))
    usados = set()
    for cid, rot in CONHECIDOS:
        usados.add(cid)
        print(f'\n===== {rot} ({cid}) =====\n' + (valor(f.get(cid)) or '(vazio)'))
    ruido = lambda cid: cid == 'customfield_10000' or nomes.get(cid, '').startswith('[CHART]')  # Development, Time in Status
    extras = [(cid, v) for cid, v in f.items()
              if cid.startswith('customfield_') and cid not in usados and not ruido(cid) and eh_texto(v)]
    for cid, v in extras:
        print(f'\n===== {nomes.get(cid, cid).upper()} ({cid}) =====\n' + valor(v))
    com = f.get('comment') or {}
    lista = com.get('comments', [])
    if com.get('total', 0) > len(lista):
        lista = get(f'/rest/api/3/issue/{k}/comment?maxResults=1000').get('comments', [])
    print(f'\n===== COMENTÁRIOS ({len(lista)}) =====')
    for c in lista:
        print(f"[{c['created'][:16]}] {c['author']['displayName']}: {adf(c['body']).strip()}\n")
    links = f.get('issuelinks') or []
    if links:
        print('===== LINKS =====')
        for l in links:
            o = l.get('outwardIssue') or l.get('inwardIssue')
            print(l['type']['name'], o['key'], o['fields']['summary'])


if __name__ == '__main__':
    main()
