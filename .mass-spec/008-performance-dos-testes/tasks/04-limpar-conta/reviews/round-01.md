# Rodada 01 de 04-limpar-conta

## Veredito

- CA-15: atendido

## Achados

Nenhum que reprove.

O que foi conferido, no commit `a9efbbe9`:

- **A tabela.** Pelo `playwright test --list` da base e do commit, a área vai de 70 para 44 testes. Os 26 retirados são as 26 linhas de `evidence/removed.md`; nenhum e2e novo (`evidence/CA-15.md`, execução 2).
- **As quebras.** As 39 quebras de `evidence/breaks/` foram repetidas numa cópia do commit: cada prova passa sem a quebra e falha com ela, 29 no Vitest (execução 3) e 10 no Playwright, com um build por quebra (execução 1). Outras 17 quebras, escolhidas pelo verificador nas regras que os e2e retirados afirmavam, também derrubam a prova que fica (execução 4).
- **Limites.** Em `apps/` só mudam arquivos de teste (execução 5). Os testes que ficaram não perderam asserção, `skip` nem retry entrou, e cada formulário mantém um erro no e2e. Nenhuma ação ⚠️.
- **Contrato.** A task não tem contrato.
- **Checks.** `pnpm lint`, `pnpm lint:docs`, `pnpm build`, `pnpm test`, `pnpm test:int` e `pnpm test:e2e` saem com 0. Lint, build e unitários foram repetidos sem o cache do Turborepo.

## Observações de convenção

- **Duas funções de `apps/web/test/e2e/support.ts` ficaram sem uso:** `setSystemRole()` e `endSessionBehind()`. Só os e2e retirados as chamavam, e `docs/web/reference/testes.md`, seção e2e, ainda as lista. As fontes divergem: o `task.md` manda tirar ("Uma função de apoio que ficou sem uso sai"), e o `breakdown.md` (linha de `support.ts`) deixa cada limpeza tirar a função que ninguém mais usa; o `plan.md`, passo 4, manda não mudar o `support.ts`. O implementador seguiu o plano, por isso não reprova. Falta decidir quem as tira, com os nomes delas na lista do `testes.md`: aqui ou depois do merge das três limpezas da onda.
- **As quebras 26 e 27 são só na página da Zona de perigo.** A linha da aba Segurança em `removed.md` se apoia nelas porque é o mesmo teste com outro parâmetro, e a tabela diz isso.
- **A tabela ainda não está num pull request:** o plano, passo 8, deixa o pull request e as 3 execuções do CI para o orquestrador.
