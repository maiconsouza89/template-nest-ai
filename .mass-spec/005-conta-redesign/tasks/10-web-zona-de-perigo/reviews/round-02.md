# Rodada 02 de 10-web-zona-de-perigo

## Veredito

- CA-36: atendido
- CA-37: atendido
- CA-38: atendido
- CA-40: atendido

## Achados

Nenhum que reprove. O achado da rodada 01 foi corrigido como a Q-10-002 pede:

- `violationsOf()` em `apps/web/test/e2e/support.ts` voltou a ser igual ao da base `55f4ac0`. Não tem mais o `page.mouse.move(0, 0)` e segue `docs/web/reference/testes.md`, Acessibilidade. O `git diff 55f4ac0 82e8ed4 -- apps/web/test/e2e/support.ts` só acrescenta o `violationsOnHover()`, no bloco `10-web-zona-de-perigo` no fim do arquivo.
- A variante `destructive` compartilhada de `apps/web/src/components/ui/button.tsx` ganhou `dark:hover:text-[color-mix(in_oklch,var(--destructive),var(--foreground)_35%)]`. Os novos testes `"Excluir conta" under the pointer keeps the contrast` (nos dois temas) rodam o axe com o ponteiro sobre o botão do cartão e sobre o do diálogo, e passam (`evidence/CA-40.md`, execução do commit `82e8ed4`).
- As sobrescritas locais do diálogo de excluir a conta (`bg-transparent` no rodapé e `dark:bg-destructive/10` no botão) ainda são necessárias, e por isso ficaram como a Q-10-002 permite. Num teste avulso, no tema Escuro, troquei pelo DOM as classes pelas dos componentes (`dark:bg-destructive/20` e `bg-muted/50`). Sem elas, o botão em repouso cai para 4,17:1 (só o botão) e 3,79:1 (botão e rodapé). Com elas, passa em repouso e em hover (`evidence/CA-40.md`, execução do `hover-check2 -g 'overrides'`, saída 0).
- O `tasks-a11y.e2e-spec.ts` só trocou o código do teste de hover pelo helper `violationsOnHover()`. Ele faz as mesmas três coisas de antes (espera a cor do hover, roda o `violationsOf()`, espera `[]`), e a asserção continua a mesma.

## Observações de convenção

- **Fora do escopo, já existia na área de organizações: o botão "Excluir" do diálogo "Excluir a Acme?" fica abaixo do AA no tema Escuro.** Achei com o teste avulso `/tmp/claude-1000/s/933086915631/scratchpad/hover-check2/hover.check.ts`, contra o build de produção do `82e8ed4`. Com o nome da organização digitado, o botão fica habilitado e dá 3,79:1 em repouso (`#ff726b` sobre `#583a37`) e 4,46:1 em hover (`#ffa49c` sobre `#6d413d`). O AA pede 4,5:1. A causa é o rodapé `bg-muted/50` do `DialogFooter` com o `dark:bg-destructive/20` da variante, a mesma combinação que o diálogo da conta contorna com as sobrescritas locais. O `organization-a11y.e2e-spec.ts` não pega o caso porque roda o axe com o botão ainda desabilitado. Esta unidade não criou o problema: antes do `82e8ed4`, o hover ficava em cerca de 3,18:1 (`#ff726b` sobre `#6d413d`), e a correção da variante o melhorou. O resto confere: o hover passa no AA nos dois temas no botão do cartão "Excluir a organização" e nos botões de confirmar de "Encerrar a sessão…" e "Encerrar as outras sessões?". Fica para o orquestrador levar ao usuário, numa task de organizações ou na integração. Também vale corrigir a frase de `docs/web/reference/testes.md` que diz "o hover dos botões também passa no contraste AA", porque ela não vale para esse diálogo.
- **Q-10-003.** A mudança da variante também muda o hover escuro do botão destrutivo de tarefas (`delete-task.tsx`). Os e2e de tarefas e de organizações passaram sem mudar asserção (`pnpm test:e2e` completo, web 421 passados).
- **Componente shadcn editado à mão.** `button.tsx` traz um comentário dizendo que a mudança foi feita à mão, não pelo CLI, como já acontece em `alert-dialog.tsx`. Um `shadcn add --overwrite` desfaria a mudança. O comentário avisa, mas não está em `docs/web/reference/componentes.md`, como está a prop `container` do `DropdownMenuContent`. Isso cabe na documentação da fase `integrate`, assim como citar o `violationsOnHover()` em `docs/web/reference/testes.md`, Acessibilidade.
- **Observações da rodada 01 que continuam valendo:** os quadros foram lidos pelas capturas aprovadas, não pelo MCP do Figma; o `EndRefusedSession` foi extraído para a raiz de `account`, fora do plano mas sem mudar comportamento; depois da exclusão só sobra o cookie `__Host-Http-organization`, como no logout (o teste avulso desta rodada confirma); a linha longa no comentário de `danger-card.tsx`.
- **Checks.** Rodei todos no `HEAD` `82e8ed4`, com `apps/web/.next` apagado e o build forçado (`pnpm exec turbo run build --force`: 0). Resultados: `pnpm lint` 0; `pnpm build` 0; `pnpm test` 0 (API 181, web 950); `pnpm test:int` 0; `pnpm test:e2e --env-mode=loose` com `E2E_WEB_PORT=3930` e `E2E_FAKE_API_PORT=4930`: 0 (API 272, web 421). Os logs e os códigos de saída estão em `/tmp/claude-1000/s/933086915631/scratchpad/10-web-zona-de-perigo-verify2/`.
