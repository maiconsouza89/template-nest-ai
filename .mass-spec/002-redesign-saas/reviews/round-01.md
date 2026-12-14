# Rodada 01 de integration

## Veredito

- CA-01: atendido
- CA-02: atendido
- CA-03: atendido
- CA-04: atendido
- CA-05: atendido
- CA-06: atendido
- CA-07: atendido
- CA-08: atendido
- CA-09: atendido
- CA-10: atendido
- CA-11: atendido
- CA-12: atendido
- CA-13: atendido
- CA-14: atendido
- CA-15: atendido
- CA-16: atendido
- CA-17: atendido
- CA-18: atendido
- CA-19: atendido
- CA-20: atendido
- CA-21: atendido
- CA-22: atendido

Commit avaliado: `239b995d4249e255610f76a8834d2b3e7fda8554` (diff desde `9baeba8`).

Cada cenário tem duas execuções de saída 0 em `evidence/CA-NN.md`:

1. O e2e do cenário, rodado sozinho (`pnpm exec playwright test <arquivo> -g 'CA-NN '`), contra a API falsa, nas portas padrão 3901/4901, com o `.next` do `turbo run build --force` desta rodada.
2. O cenário contra a pilha real: a API NestJS (`apps/api/dist/main.js`, PostgreSQL e Mailpit do `docker compose`, migrations aplicadas) em :4000 e o servidor standalone do build de produção do web em :3000. O script é `evidence/support/exercise.mjs`. As contas foram criadas pela API: uma só da Acme, uma da Acme e da Beta, e uma sem organização (entrou por convite e saiu).

O CA-13 e o CA-16 também têm uma captura de tela da pilha real anexada: a barra do celular a 390px e a primeira pintura de `/login` no escuro.

Mapa dos testes: `shell.e2e-spec.ts` (CA-01, 02, 03, 07, 20), `organization-switcher.e2e-spec.ts` (CA-04, 05, 06), `theme.e2e-spec.ts` (CA-08, 15, 16, 17), `auth.e2e-spec.ts` (CA-09), `shell-collapse.e2e-spec.ts` (CA-10, 11, 12), `shell-mobile.e2e-spec.ts` (CA-13, 14), `home.e2e-spec.ts` (CA-18, 19), `shell-a11y.e2e-spec.ts` (CA-21, nos dois temas) e `auth-links.e2e-spec.ts` (CA-22). Li cada um: todos exercitam o Dado / Quando / Então do cenário, e nenhum é trivial nem desviado. CA-12 e CA-16 registram o estado em todo `requestAnimationFrame` desde o primeiro quadro, com a rede lenta, em 3 carregamentos, como prevê o `breakdown.md` (Evidências previstas). O CA-17 troca o `colorScheme` com a página aberta e confere que não houve novo `load`.

Pela pilha real, nos pontos que o e2e não cobre do mesmo jeito:

- CA-09: depois de **Sair**, a URL é `/login?next=%2F`, o cookie `__Host-Http-session` sai, e `/account` leva ao login.
- CA-12: 82 a 98 quadros por recarga, todos `collapsed` e 48px, desde o primeiro.
- CA-16: 68 a 69 quadros por carga, todos com a classe `dark` e o fundo escuro, desde o primeiro.
- CA-19: `GET /` sem cookie responde `307 Location: /login?next=%2F`, como no contrato da 03.
- CA-21: o axe aponta zero violações nos seis estados.

### Unidade

- **Contratos (item 4):** foram respeitados.
  - 01: grupo `(app)` com as páginas movidas por renome (mesmo conteúdo, 0 linhas de diff); `/health`, `(auth)`, 404 e erro fora dele; encaixes do sidebar como no contrato; `nav aria-label="Navegação principal"` com os três links, os `href` e o `aria-current` descritos; `sidebar`, `header = sidebar` e `mainNav` em `support.ts`.
  - 02: estados `active`, `none` e os sem render; nome acessível vindo do conteúdo; itens `menuitemradio` e os dois `menuitem` com os `href` do contrato.
  - 03: o nome acessível do `UserMenu` é "Menu da conta: <email>" (vem do conteúdo `sr-only`, e não de `aria-label`; o nome é o mesmo); `/` fechada com `307 /login?next=%2F`.
  - Nenhum arquivo em formato de máquina: `apps/api/`, `openapi.json` e `schema.d.ts` sem diff.
- **Limites (item 5):** foram respeitados.
  - A API, o `apps/web/package.json` e o `pnpm-lock.yaml` não têm diff: nenhuma dependência nova; tema sem biblioteca.
  - Os testes que existiam continuam, com troca equivalente onde o cabeçalho sumiu (`signOut()`, `signedOutView()`, `mainNav`, `toHaveAccessibleName`). Duas exceções, ambas autorizadas:
    - O teste `organizations-list` "CA-01: the header links to the organizations" saiu. Está previsto no plano da 03 e na Q-024, coberto pelo CA-04.
    - O clique em **Criar conta** do cabeçalho virou `goto('/register')` em `sign-up.e2e-spec.ts`. Está no plano da 01, e o caminho pelo login é o CA-22.
  - A única ação ⚠️, o visual das páginas de autenticação e de convite, está nas Ações ⚠️ previstas da 06.
  - O `logout` com `redirect(loginPath('/'))` diverge do plano da 03. Está registrado na Q-03-001, e o destino final é o que a Q-024 aprovou: confirmado na pilha real.
- **Convenções (item 6):** nenhuma violação de regra citada nas listas do `context.md` (área `apps/web`) ou dos planos.
  - Nenhum `cookies()` no layout, no `shell` ou em `lib/theme`.
  - Nenhum import entre features nem de `lib/theme` ou `components/theme` para `features`; o `pnpm lint:arch` passa.
  - As mudanças à mão da 04 e da 05 em `ui/` (`sidebar.tsx`, `tooltip.tsx`) têm o comentário que explica o porquê.
  - O `container` está nos menus e nos tooltips.
- **Checks (item 7):** passaram, rodados por mim nesta ordem, cada um com o código de saída gravado à parte:

  | Comando | Saída | Resultado |
  |---|---|---|
  | `pnpm lint` | 0 | — |
  | `pnpm exec turbo run lint check-types lint:arch --force` | 0 | Sem cache, pela lição da spec 001 |
  | `rm -rf apps/web/.next && pnpm exec turbo run build --force` | 0 | — |
  | `pnpm exec turbo run test --force` | 0 | API: 97 testes; web: 536 |
  | `pnpm test:int` | 0 | 61 testes |
  | `pnpm test:e2e` | 0 | API: 172 testes; web: 265 passaram, nenhum falhou nem foi pulado |

  Também rodei o `pnpm lint:docs`, com saída 0.
- **Documentação:** foi atualizada.
  - `docs/CHANGELOG.md` tem a entrada `### 2026-12-14 — Bases do redesign: o shell do web e o tema`, sob `## Não lançado`, com os links.
  - O `docs/glossario.md` ganhou os termos novos.
  - Documentos novos em `docs/web/`: `reference/shell.md`, `reference/tema.md`, `how-to/adicionar-um-item-a-navegacao.md` e `explanation/por-que-o-tema-e-o-menu-lateral-nao-sao-lidos-no-servidor.md`.
  - Os documentos afetados foram revistos, e o índice de `apps/web/AGENTS.md` inclui os novos.

## Achados

Nenhum.

## Observações de convenção

- `apps/web/test/e2e/sign-up.e2e-spec.ts`, teste "has its page": o comentário "Until the login links to it again: the header that did is gone." ficou velho. Desde a 06, o login liga ao cadastro, e o caminho é coberto pelo CA-22, em `auth-links.e2e-spec.ts`. Pode sair, ou o teste pode voltar a partir do link do login.
- `docs/glossario.md`: "Menu da conta" e "Menu lateral" entraram antes de "Membro", fora da ordem alfabética que o arquivo declara ("Membro" < "Menu").
- `apps/web/src/components/ui/sheet.tsx` ("Fechar") e `sidebar.tsx` ("Menu lateral", "A navegação do app.", "Recolher ou abrir o menu lateral"): as traduções feitas à mão pela 01 não têm comentário no código, ao contrário do que `docs/web/reference/componentes.md` passou a dizer: "As mudanças nos arquivos de `ui/` têm um comentário que diz o porquê". Estão na tabela do documento e seguem o precedente do `dialog.tsx`. A regra não está nas convenções do plano da 01 nem do `context.md`, por isso não reprova.
- O plano da 05 previa acrescentar a prop `container` ao `DropdownMenuSubContent`. Não foi preciso: ele já repassa as props ao `DropdownMenuContent`, que tem a prop, e o documento de componentes registra isso.
- O plano da 03 previa o nome acessível do menu da conta por `aria-label`. Saiu pelo conteúdo `sr-only`, o mesmo padrão do seletor da 02, pelo motivo do axe. O nome final é o do contrato.
- O `pnpm test:e2e` do web reaproveita um servidor que já esteja nas portas 3901/4901 fora do CI, e o `.next` restaurado do cache pode não ser o do commit (Q-06-002). Rodei com o `.next` apagado e o build forçado, sem servidor nas portas.
