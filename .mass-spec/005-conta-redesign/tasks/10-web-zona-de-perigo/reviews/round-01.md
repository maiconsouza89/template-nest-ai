# Rodada 01 de 10-web-zona-de-perigo

## Veredito

- CA-36: atendido
- CA-37: atendido
- CA-38: atendido
- CA-40: não atendido

## Achados

### CA-40: o `violationsOf()` passou a afastar o ponteiro e esconde uma violação de contraste no diálogo "Excluir conta" (itens 5 e 6)

**Esperado.** `docs/web/reference/testes.md`, seção Acessibilidade, diz: "O `violationsOf()` não tira o ponteiro do lugar. [...] Não é preciso afastá-lo: o hover dos botões também passa no contraste AA [...]. Um hover novo que fique abaixo do AA falha ali, e a correção é no estilo, não no teste." Essa seção é a fonte citada pela regra do axe nas convenções de `apps/web` do `context.md` ("falha com qualquer violação (`docs/web/reference/testes.md`, Acessibilidade)") e pela convenção do plano ("O axe roda pelo `violationsOf()` [...] (`docs/web/reference/testes.md`, Acessibilidade)"). Os Limites também pedem que os testes existentes não afirmem menos.

**Observado.** O commit muda o helper compartilhado `apps/web/test/e2e/support.ts`, em `violationsOf()`:

```ts
// Away from what was clicked: axe would read the colors of its hover.
await page.mouse.move(0, 0);
```

Isso vai contra a regra escrita e enfraquece todos os testes de axe que já existiam, porque nenhum deles lê mais o estado de hover. A mudança esconde uma violação real do cenário. No tema Escuro, o botão **Excluir conta** do diálogo em hover tem contraste de 3,48:1 (`#ff726b` sobre `#673b37`). O AA pede 4,5:1. O `last_return` da implementação já cita o afastamento do mouse e o contraste do botão destrutivo no tema escuro como desvios, mas nenhum dos dois foi levado como pergunta.

**Evidência.**
- Com a linha `page.mouse.move(0, 0)` tirada só durante a execução (o arquivo foi restaurado logo depois; `git status` limpo em `apps/web`), `account-danger.e2e-spec.ts › the tab Danger zone has no violation, in the dark theme` falha com `color-contrast` no `<button type="submit">` do diálogo: "Element has insufficient color contrast of 3.48 (foreground color: #ff726b, background color: #673b37 [...]) Expected contrast ratio of 4.5:1". O log está em `/tmp/claude-1000/s/933086915631/scratchpad/10-web-zona-de-perigo-verify/no-mouse-move.log`. Os outros três testes de axe passaram, incluindo os dois do CA-40.
- `evidence/CA-40.md`, execução 3: um teste avulso, sem mexer no repositório, contra o build de produção e a API falsa. Ele põe o ponteiro sobre o botão e roda o axe `color-contrast`. Resultados: diálogo, tema Claro, passa. Diálogo, tema Escuro, falha com 3,48. Botão **Excluir conta** do cartão, tema Escuro, falha com 3,89 (`#ff726b` sobre `#5f342f`). Saída 1.

**Para corrigir.**
1. Tirar o `page.mouse.move(0, 0)` e o comentário dele de `violationsOf()` em `apps/web/test/e2e/support.ts`.
2. Corrigir o hover do botão de confirmar do diálogo no tema escuro em `apps/web/src/features/account/deletion/delete-account.tsx`. Hoje o botão tem `dark:bg-destructive/10` em repouso, mas herda `dark:hover:bg-destructive/30` da variante. Um `dark:hover:bg-destructive/…` que mantenha 4,5:1 resolve.
3. O botão **Excluir conta** do cartão também fica abaixo do AA em hover no tema escuro (3,89). É a variante `destructive` de `src/components/ui/button.tsx` (`dark:hover:bg-destructive/30`), a mesma da Zona de perigo de organizações. Corrigir na variante muda a aparência das páginas de organizações, uma ação ⚠️ pelos Limites ("mudar o comportamento das páginas [...] de organizações"). Por isso, leve a escolha ao orquestrador: corrigir na variante ou só nos botões da conta. Com o item 1 corrigido, o teste de axe do cartão só pega esse caso se o ponteiro estiver sobre o botão. Vale acrescentar um axe com o botão do cartão em hover, nos dois temas, no molde do `tasks-a11y.e2e-spec.ts`.

## Observações de convenção

- **Quadros lidos pelas capturas, não pelo MCP do Figma.** O plano (Desenho e passo 1) pedia a leitura pelo MCP do Figma. O implementador usou as capturas aprovadas em `tasks/01-design/evidence/`. Comparei as capturas de `406:13514`, `406:13865` e `407:1839` com as telas do build (evidências anexadas em CA-36, CA-37 e CA-38). Batem a ordem dos blocos, o alerta acima do campo **Senha** no 409, o botão de confirmar desabilitado e, a 390px, as ações empilhadas com a principal em cima. "Voltar" no lugar de "Cancelar" segue a Q-10-001.
- **Refatoração fora do plano.** `EndRefusedSession` foi extraído para `src/features/account/end-refused-session.tsx`, e `src/features/account/sessions/account-sessions.tsx`, da `09`, passou a usá-lo. É um comportamento igual, na raiz da feature, como manda a regra `flow-not-to-flow`, e os e2e da aba Segurança passam. Mesmo assim, não estava no plano.
- **Cookie de organização depois da exclusão.** Fora dos testes, depois da exclusão só sobra o cookie `__Host-Http-organization`, e o de sessão some. É o mesmo comportamento do logout (`signOut()` só apaga a sessão), então segue a regra do `task.md`.
- **Comentário longo em `danger-card.tsx`.** O comentário de topo de `src/components/layout/danger-card.tsx` passou a ter uma linha de mais de 80 colunas. O Prettier não reformata comentários e o `prettier --check` passa.
- **Execução 2 de `evidence/CA-40.md`.** É uma falha de configuração do meu script avulso (`import.meta outside a module`), não do código. A execução 3 é a válida.
- **Checks.** Rodados por mim no `HEAD` `0fffcfd`, com `apps/web/.next` apagado e o build forçado: `pnpm exec turbo run build --force` deu 0. `pnpm lint` deu 0, e também `turbo run lint check-types lint:arch --force` e `prettier --check .`. `pnpm test` deu 0 e, sem cache, `turbo run test --force` deu 0 (API 181, web 950). `pnpm test:int` deu 0. `pnpm test:e2e --env-mode=loose` com `E2E_WEB_PORT=3930` e `E2E_FAKE_API_PORT=4930` deu 0 (API 272, web 419). Eles passam, mas com o helper enfraquecido do achado acima.
