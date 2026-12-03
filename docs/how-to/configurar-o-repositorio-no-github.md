# Configurar o repositório no GitHub

Como deixar o repositório no GitHub aceitar só merge por squash, apagar a branch do pull request depois do merge e impedir o merge na `main` de um pull request cujo CI falhou. Assim, cada pull request vira um commit na `main`, em Conventional Commits, e só entra com o CI verde. O workflow já reprova o pull request; é a regra da branch que bloqueia o botão de merge.

Antes de começar:

- O repositório está no GitHub, com o workflow `CI` na branch padrão.
- Você é administrador do repositório. Num repositório privado, as regras de branch exigem um plano pago do GitHub.
- Para os comandos, o [GitHub CLI](https://cli.github.com/) está autenticado como administrador e você está na pasta do repositório. O `gh` troca `{owner}` e `{repo}` pelos do repositório da pasta atual.

## Merge por squash

Pela interface do GitHub:

1. No repositório, abra **Settings → General** e desça até **Pull Requests**.
2. Desmarque **Allow merge commits** e **Allow rebase merging**.
3. Deixe **Allow squash merging** marcado e, em **Default commit message**, escolha **Pull request title and commit details**.
4. Marque **Automatically delete head branches**.

A página grava cada opção assim que você a muda.

Pela linha de comando:

```bash
gh api --method PATCH "repos/{owner}/{repo}" \
  -F allow_squash_merge=true \
  -F allow_merge_commit=false \
  -F allow_rebase_merge=false \
  -f squash_merge_commit_title=PR_TITLE \
  -f squash_merge_commit_message=COMMIT_MESSAGES \
  -F delete_branch_on_merge=true
```

## CI antes do merge

Pela interface do GitHub:

1. No repositório, abra **Settings → Rules → Rulesets** e clique em **New ruleset → New branch ruleset**.
2. Dê um nome à regra (`main`) e mude **Enforcement status** para **Active**.
3. Em **Target branches**, clique em **Add target → Include default branch**.
4. Marque **Require a pull request before merging**.
5. Marque **Require status checks to pass**. Em **Add checks**, digite `CI passed`, escolha a verificação e confirme.
6. Clique em **Create**.

A lista de sugestões só mostra verificações que já rodaram no repositório. Se o CI ainda não rodou, `CI passed` pode não aparecer como sugestão; digite o nome exato mesmo assim.

Pela linha de comando:

```bash
gh api --method POST "repos/{owner}/{repo}/rulesets" --input - <<'EOF'
{
  "name": "main",
  "target": "branch",
  "enforcement": "active",
  "conditions": { "ref_name": { "include": ["~DEFAULT_BRANCH"], "exclude": [] } },
  "rules": [
    {
      "type": "pull_request",
      "parameters": {
        "required_approving_review_count": 0,
        "dismiss_stale_reviews_on_push": false,
        "require_code_owner_review": false,
        "require_last_push_approval": false,
        "required_review_thread_resolution": false
      }
    },
    {
      "type": "required_status_checks",
      "parameters": {
        "strict_required_status_checks_policy": false,
        "required_status_checks": [{ "context": "CI passed" }]
      }
    }
  ]
}
EOF
```

Exija só `CI passed`, não os jobs um a um; o motivo está em [Entrega](../reference/entrega.md#jobs).

## Conferir

Abra um pull request com uma violação de propósito, por exemplo um controller que importa `drizzle-orm`. O passo `Architecture rules` falha, `CI passed` fica vermelho e o botão de merge fica bloqueado. Feche o pull request sem merge.

## O que muda para quem abre um pull request

| Antes | Depois |
|---|---|
| O título do pull request é só um rótulo. | O título do pull request vira o título do commit na `main`: escreva-o em Conventional Commits, como um commit. Veja [`CONTRIBUTING.md`](../../CONTRIBUTING.md#pull-requests). |
| A branch fica no GitHub até alguém apagá-la. | O GitHub apaga a branch do pull request no merge. |
| O merge acontece mesmo com o CI vermelho. | O merge na `main` só acontece por pull request e com `CI passed` verde. |

A cópia local da branch continua na sua máquina. Depois de um squash, o Git não a reconhece como mergeada, então `git branch -d` recusa; confira que o pull request entrou e apague com `git branch -D <branch>`. `git fetch --prune` remove a referência à branch remota apagada.

## Se o pull request ficar esperando `CI passed` para sempre

O nome exigido na regra não bate com o nome do job. Ele é o `name:` do job `ci-passed` em `.github/workflows/ci.yml`, `CI passed`, com o espaço e as maiúsculas. Se você renomear o job, troque o nome na regra também.
