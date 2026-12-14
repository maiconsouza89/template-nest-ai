# Relatório de `02-seletor-de-organizacao`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 2, commit `456db222c8ce569861e85b135cecafa55f7565fc`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-04 | O seletor lista as organizações e os atalhos | `apps/web/test/e2e/organization-switcher.e2e-spec.ts`, "CA-04 the switcher lists the organizations and the shortcuts" | atendido | `evidence/CA-04.md` |
| CA-05 | Trocar a organização pelo seletor | `apps/web/test/e2e/organization-switcher.e2e-spec.ts`, "CA-05 switches the organization by the switcher" | atendido | `evidence/CA-05.md` |
| CA-06 | Conta sem organização | `apps/web/test/e2e/organization-switcher.e2e-spec.ts`, "CA-06 account without an organization" | atendido | `evidence/CA-06.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador no commit `456db22`, da raiz da worktree:

- `pnpm lint`: passa; também sem cache (`turbo run lint check-types lint:arch --force`, 6 tarefas, e `prettier --check .`).
- `pnpm build` e `pnpm build --force`: passam.
- `pnpm test`: passa (API 97, web 514).
- `pnpm test:int`: passa (61).
- `pnpm test:e2e` com `E2E_WEB_PORT=3912 E2E_FAKE_API_PORT=4912`: passa (API 172, web 244).

## Desvios do contrato ou do plano

- O nome acessível do botão vem do conteúdo (prefixo `sr-only` "Organização ativa: " mais o nome visível), e não de `aria-label`, porque o axe reprova o `aria-label` com as letras do avatar visíveis (`label-content-name-mismatch`). O contrato foi atualizado para essa forma.
- Sem organização, o nome acessível é "Organização ativa: Sem organização", e não "Organização ativa: nenhuma" (Q-02-001, opção B, resposta do usuário): o texto visível entra no nome (WCAG 2.5.3). Contrato e e2e atualizados.

## Observações de convenção

- O menu mede 239×169 e 239×72 contra 240×171 e 240×74 nos frames `342:2973` e `342:3094`: o `DropdownMenuContent` instalado tem 4px de preenchimento, com o anel como sombra, e o frame conta 5px; os itens (32px), o rótulo (24px) e o separador batem. No olho, igual aos frames.
- Em `active-organization-switch.e2e-spec.ts` e duas linhas de `active-organization.e2e-spec.ts`, `toHaveText('<nome>')` virou `toContainText('<nome>')` sobre o botão achado pelo nome acessível completo, como o plano, passo 4, autoriza.
- A conta sem organização do CA-06 vem do `signUp()` da API falsa, que não cria a organização no cadastro comum (previsto no plano).

## Pendências

Nenhuma.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

- Rodada 01 (`a2faf8a`): CA-05 atendido; CA-04 e CA-06 não atendidos, porque o menu aberto divergia dos frames aprovados sem ter voltado ao usuário (itens de 28px contra 32px; botão com destaque de fundo com o menu aberto).
- Rodada 02 (`456db22`): itens do menu com `h-8` (32px), sem o destaque `data-popup-open:*` no botão, e o e2e de CA-04 e CA-06 passou a conferir os 32px; Q-02-001 (B) aplicada ao componente, ao contrato e aos e2e. Os três cenários atendidos.
