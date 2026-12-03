# Exigir o CI antes do merge

Como impedir o merge na `main` de um pull request cujo CI falhou. O workflow já reprova o pull request; é a regra da branch que bloqueia o botão de merge.

Antes de começar:

- O repositório está no GitHub, com o workflow `CI` na branch padrão.
- Você é administrador do repositório. Num repositório privado, as regras de branch exigem um plano pago do GitHub.

## Pela interface do GitHub

1. No repositório, abra **Settings → Rules → Rulesets** e clique em **New ruleset → New branch ruleset**.
2. Dê um nome à regra (`main`) e mude **Enforcement status** para **Active**.
3. Em **Target branches**, clique em **Add target → Include default branch**.
4. Marque **Require a pull request before merging**.
5. Marque **Require status checks to pass**. Em **Add checks**, digite `CI passed`, escolha a verificação e confirme.
6. Clique em **Create**.

A lista de sugestões só mostra verificações que já rodaram no repositório. Se o CI ainda não rodou, `CI passed` pode não aparecer como sugestão; digite o nome exato mesmo assim.

Exija só `CI passed`, não os jobs um a um: ele falha quando qualquer job falha, e continua valendo quando um job novo entra no `needs` dele. Os outros jobs são pulados num pull request só de documentação, e o da imagem Docker, fora de uma tag de versão, e um deles exigido na regra deixaria esse pull request bloqueado. Veja [Integração contínua](../reference/integracao-continua.md#jobs).

## Pela linha de comando

Com o [GitHub CLI](https://cli.github.com/) autenticado como administrador, na pasta do repositório:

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

O `gh` troca `{owner}` e `{repo}` pelos do repositório da pasta atual.

## Conferir

Abra um pull request com uma violação de propósito, por exemplo um controller que importa `drizzle-orm`. O passo `Architecture rules` falha, `CI passed` fica vermelho e o botão de merge fica bloqueado. Feche o pull request sem merge.

## Se o pull request ficar esperando `CI passed` para sempre

O nome exigido na regra não bate com o nome do job. Ele é o `name:` do job `ci-passed` em `.github/workflows/ci.yml`, `CI passed`, com o espaço e as maiúsculas. Se você renomear o job, troque o nome na regra também.
