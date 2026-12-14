# Relatório de `06-paginas-de-autenticacao`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `63412814d63b366bfb6a31767bf88a5dd6903e9d`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-22 | O login e o cadastro levam um ao outro | `apps/web/test/e2e/auth-links.e2e-spec.ts`, `CA-22 the login and the sign-up lead to each other` | atendido | `evidence/CA-22.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Todos rodados pelo verificador, da raiz da worktree, no commit `63412814`, com código de saída 0:

- `pnpm lint`, e também `pnpm exec turbo run lint check-types lint:arch --force` com `pnpm exec prettier --check .`, sem cache.
- `pnpm build --force`.
- `pnpm test`: web com 523 testes, API com 97.
- `pnpm test:int`: API com 61 testes.
- `pnpm test:e2e`: API com 172 testes, web com 255.

## Desvios do contrato ou do plano

- Sem contrato.
- O plano não previa `src/features/invitations/action-class.ts` nem o `cn` no botão outline de `/accept-invitation`. O orquestrador aceitou os dois na Q-06-001 (1).
- O passo 4 do plano não foi registrado: não há capturas de todas as páginas da tabela na evidência. Só estão anexadas as de `/login` a 1440px e `/register` a 390px, feitas pelo verificador.

## Observações de convenção

- `ACTIONS_CLASS` deixa em `text-muted-foreground` todo `<p>` filho direto das páginas de convite, inclusive o texto do estado de outra conta. É só visual e não foi comparado com o frame `357:1117`.
- A classe `h-10 min-w-40 self-center` está repetida em `auth` e `invitations`. A Q-06-001 (3) aceitou a repetição.
- O `pnpm test:e2e` da raiz não repassa as portas `E2E_*` (o `turbo.json` está em modo estrito), então o web rodou em 3901/4901. É o mesmo ponto da Q-026.

## Pendências

- Conferir contra os frames aprovados, a 1440px e a 390px, as páginas que esta rodada não comparou: esqueci a senha, redefinir a senha, verificar o email (inclusive com o link vencido), cadastro a convite e aceitar convite. O `breakdown.md` já prevê essa conferência no merge da 06.
- O link "Criar conta" do login não repassa o `next`. Vai ao usuário no relatório final (Q-06-001 (2)).

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

- Rodada 01: atendida, sem correções (`reviews/round-01.md`).
