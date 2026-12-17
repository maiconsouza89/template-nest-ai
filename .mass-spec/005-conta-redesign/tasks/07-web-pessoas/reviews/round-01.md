# Rodada 01 de 07-web-pessoas

Commit avaliado: `533a7adadef240eb975393cd400de29466b7dea4` (diff desde `74b2382`).

## Veredito

- CA-27: atendido
- CA-29: atendido
- CA-30: atendido

## Achados

Nenhum cenário reprovado e nenhuma falha nos itens 4 a 7.

- **CA-27.** `src/components/identity/person-initials.spec.ts`, teste `CA-27 (005-conta-redesign)`: as quatro pessoas do cenário dão `['AN', 'AS', 'AS', 'BI']`. O avatar desenhado também é afirmado em `person.spec.tsx` ("AS", "BI") e nos e2e (CA-29, menu da conta, lista de tarefas). Passa (`evidence/CA-27.md`, execuções 1 e 2).
- **CA-29.** `test/e2e/organization-members.e2e-spec.ts`, teste `CA-29 (005-conta-redesign)`, a 1440px: Ana nomeada por `nameAccount` e Bia membro sem nome. Ele afirma, em cada linha, o avatar, a linha do nome, a do email e a posição do email abaixo do nome, e o axe passa sem violação. Passa (execução 1). Fora da suíte, o web standalone na 3927 e a API falsa na 4927 dão o mesmo resultado (execução 2, `evidence/support/exercise.mjs`) e a captura (execução 3), que bate com o quadro `406:14595`. O caso mais largo (nome de 100 caracteres, email longo, a 1440px e a 390px) também passa.
- **CA-30.** `test/e2e/organization-invitations.e2e-spec.ts`, teste `CA-30 (005-conta-redesign)`: o convite para eva@example.com tem `invitedBy: null`. Ana, owner, abre os convites, e a célula "Convidado por" (3ª coluna, conferida no cabeçalho pelo CA-23) mostra só "Conta excluída", sem avatar; o axe passa sem violação. Passa (execução 1). Fora da suíte também passa (execução 2), e a captura (execução 3) bate com o quadro `406:15504`. O controle usado é o **stub** previsto no plano, porque a base da task (`74b2382`) ainda não tinha a `05-api-exclusao`. O formato é o do contrato da `05` (`POST /__invitations` com `"invitedBy": null`), igual ao que a integração `0849f1e` já tem.

Contrato (item 4):
- `personInitials` dá os quatro exemplos.
- `Person` funciona com nome, sem nome ("Sem nome" com `text-muted-foreground`) e com `null` ("Conta excluída", sem avatar nem email).
- O nome e o email cortam com reticências, e o tooltip traz o nome e o email inteiros.
- `size` aceita `'default' | 'lg'`.
- O que a task consome: `{ id, email, name }` da `02` e `invitedBy: null` da `05`, pelo stub.

Limites (item 5):
- Nenhum teste foi apagado, pulado ou enfraquecido: os 10 `it(` removidos voltam renomeados com asserções iguais ou mais fortes, como `toContainText(BIA)` → `toHaveText('BISem nome …')`. Não há `.skip`, `.only` nem `.fixme`.
- Ficaram intactos `package.json`, o lockfile, `src/components/ui/` e `schema.d.ts`.
- As duas ações ⚠️ (os seletores sem quadro, aprovados em Q-07-001, e as linhas de pessoa com duas linhas) estão previstas no plano.
- A busca de membros continua só pelo email.

Convenções (item 6):
- As peças ficam em `components/identity/`, sem importar feature.
- O avatar tem `aria-hidden`.
- O tooltip abre no `main`.
- "Sem nome" nunca dá lugar ao email.
- Não há texto novo.
- Os helpers ficam no fim de `support.ts`, num bloco da task.
- O stub só toca `POST /__invitations` e leva o id da task no código e no comentário do topo.
- A dependência é a mesma do `pnpm lint:arch`.

Checks (item 7), rodados por mim na worktree, cada código de saída gravado à parte:
- `pnpm exec turbo run lint check-types lint:arch --force`: 0.
- `pnpm exec prettier --check .`: 0.
- `rm -rf apps/web/.next && pnpm exec turbo run build --force`: 0.
- `pnpm exec turbo run test --force`: 0. API com 150 testes, web com 851.
- `pnpm test:int`: 0, com 94 testes.
- `E2E_WEB_PORT=3927 E2E_FAKE_API_PORT=4927 pnpm test:e2e --env-mode=loose`: 0. API com 250 testes, web com 361.

## Observações de convenção

1. **"Sem nome" não fica cinza nos seletores.** No campo Responsável e no seletor de "Transferir a propriedade", a opção sem nome mostra "Sem nome" na cor normal; o `spec.md` (Pessoas no web) pede cinza em toda pessoa. No gatilho, o email da escolha também usa a cor normal, e não a secundária que o plano pedia. Segundo o implementador, a cor secundária reprovou no contraste do axe no tema escuro. Os seletores não têm quadro e nenhum cenário desta task os cobre. O implementador declarou o desvio no retorno, mas ele não está em Ações ⚠️ previstas nem em Q-07-001: cabe ao orquestrador levá-lo ao usuário.
2. **`PersonAccount` ficou num arquivo próprio,** `person-account.ts`, junto com `personName`, e não em `person-initials.ts`, como o plano dizia. Nada muda para quem consome, e a `08-web-perfil` importa de `person-account`.
3. **O stub e o cast saem no merge.** Em `apps/web/test/fake-api.ts`, o `null as unknown as Person` e as duas marcas `(07-web-pessoas, stub até a 05-api-exclusao)` saem no merge, e fica o controle da `05`. Ao atualizar a branch, o conflito com o bloco da `05`, que já está na integração, se resolve mantendo o da `05`. Depois, o e2e do CA-30 roda de novo (`breakdown.md`, Plano de integração).
4. **O Turborepo engole as portas dos e2e.** `turbo.json` está em modo de ambiente estrito, e `E2E_WEB_PORT` e `E2E_FAKE_API_PORT` não estão em `passThroughEnv`. Pela leitura do `turbo.json`, e sem eu ter confirmado rodando, `pnpm test:e2e` com as portas da task cairia em 3901/4901, que estavam ocupadas por outra worktree, e o Playwright reaproveitaria aquele servidor. Rodei com `--env-mode=loose`. Vale virar lição no `context.md` ou entrar em `passThroughEnv`.
5. **A célula "Convidado por" com `null` só tem teste no CA-30 e no `person.spec`.** Os testes de view de `invitation-table` e `invitation-cards` não têm um caso com `null`. O comportamento está coberto, então fica só como observação.
6. **O cartão a 390px não tem captura nesta rodada.** O caso mais largo, a 390px, está coberto pelo e2e "the longest name and email are cut…".
