# Configurar o merge por squash

Como deixar o repositório no GitHub aceitar só merge por squash, com o título do pull request como título do commit, e apagar a branch do pull request depois do merge. Assim, cada pull request vira um commit na `main`, em Conventional Commits.

Antes de começar, você é administrador do repositório.

## Pela interface do GitHub

1. No repositório, abra **Settings → General** e desça até **Pull Requests**.
2. Desmarque **Allow merge commits** e **Allow rebase merging**.
3. Deixe **Allow squash merging** marcado e, em **Default commit message**, escolha **Pull request title and commit details**.
4. Marque **Automatically delete head branches**.

A página grava cada opção assim que você a muda.

## Pela linha de comando

Com o [GitHub CLI](https://cli.github.com/) autenticado como administrador, na pasta do repositório:

```bash
gh api --method PATCH "repos/{owner}/{repo}" \
  -F allow_squash_merge=true \
  -F allow_merge_commit=false \
  -F allow_rebase_merge=false \
  -f squash_merge_commit_title=PR_TITLE \
  -f squash_merge_commit_message=COMMIT_MESSAGES \
  -F delete_branch_on_merge=true
```

## O que muda para quem abre um pull request

| Antes | Depois |
|---|---|
| O título do pull request é só um rótulo. | O título do pull request vira o título do commit na `main`: escreva-o em Conventional Commits, como um commit. Veja [`CONTRIBUTING.md`](../../CONTRIBUTING.md#pull-requests). |
| A branch fica no GitHub até alguém apagá-la. | O GitHub apaga a branch do pull request no merge. |

A cópia local da branch continua na sua máquina. Depois de um squash, o Git não a reconhece como mergeada, então `git branch -d` recusa; confira que o pull request entrou e apague com `git branch -D <branch>`. `git fetch --prune` remove a referência à branch remota apagada.
