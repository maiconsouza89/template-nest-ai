# Rodada 01 de 10-cartao-primeiros-passos

## Veredito

- CA-67: atendido
- CA-68: atendido
- CA-69: atendido
- CA-70: atendido
- CA-71: atendido

## Achados

Nenhum que reprove. Commit avaliado: `914e474bdcf901e0460cc9753530657ab36b41a5` (HEAD da worktree).

**Cenários (itens 1 a 3).** Cada cenário tem um teste em `apps/web/test/e2e/getting-started-card.e2e-spec.ts`, com o ID no nome, que exercita o Dado / Quando / Então sem atalhos:

- CA-67: ana, `owner` da Acme sem membros, convites nem tarefas, vê o link "Primeiros passos" com a descrição acessível e o texto "1 de 3 Falta: convidar o time", `href` `/getting-started?step=invitations`, acima do menu da conta (`expectBelow`), e o clique leva à URL da etapa Convites.
- CA-68: tem o "antes" (com o convite pendente, "2 de 3", "Falta: criar a primeira tarefa", `?step=task`) e o "depois" (com a tarefa criada e a página recarregada, a ausência afirmada depois de ver a tarefa na lista e o menu da conta).
- CA-69: fechar com JavaScript tira o cartão sem recarregar (marcador em `window` conferido depois), e depois do `reload` o cartão continua fora; o cookie `__Host-Http-getting-started-closed` tem só o id da Acme, `httpOnly`, `secure`, `sameSite: Lax`, `path: /`. Um segundo teste do CA-69 fecha antes da hidratação (bundles do React bloqueados): o formulário faz POST e a página volta sem o cartão.
- CA-70: fechado na Acme, aparece na Pessoal ("1 de 3"), e some de novo ao voltar à Acme.
- CA-71: o "antes" com ana vendo o cartão, e bia, `admin` da Acme, em outro contexto, sem o cartão em `/tasks` com a lista carregada.

Os cinco passam rodados por mim (`evidence/CA-NN.md`, execução 1) e se comportam igual fora do teste: `evidence/support/exercise.mjs`, um script Playwright próprio contra o build de produção (standalone) e a API falsa nas portas 3940/4940, rodado como execução 2 de cada cenário, todas com saída 0. No CA-71 o script confere também que a organização ativa de bia é a Acme ("Tarefas da Acme") e que a lista está vazia. As capturas de 1440 e 390 (tema escuro) estão anexadas ao CA-67, ao lado do frame `463:22141` pelo MCP do Figma: posição, textos, barra e botão de fechar batem com o frame; as diferenças de nome da organização e do usuário vêm da API falsa.

**Contrato (item 4).** A task não tem contrato (`contract.md`). Consome sem mudar o `readGettingStartedProgress`, o `GettingStartedStep`/`gettingStartedPath()` da `09` e o `role` do `ActiveOrganization` da `04`; nenhum desses arquivos mudou no diff.

**Limites (item 5).**
- Os testes existentes continuam: a única mudança num teste antigo é em `command-palette.e2e-spec.ts`, o `taskRequests` passou de `/tasks…` (prefixo) a `/tasks$`, para não contar o `/tasks/counts` que o cartão lê. A busca da paleta chama `GET /api/v1/organizations/{id}/tasks` e a API falsa registra o `path` sem a query (`apps/web/test/fake-api.ts`, linha 1216), então a afirmação "a paleta não buscou tarefas" continua cobrindo a busca da paleta. Não é enfraquecimento.
- Única ação ⚠️: o texto "Falta: nomear a organização", previsto em **Ações ⚠️ previstas** do plano (e no gate da onda 4).
- 🚫: a API e o `openapi.json` não mudaram; o cartão e a ação chamam a API só pelo servidor; o cookie guarda só ids de organização (UUIDs validados com `z.uuid()`, no máximo 50), conferido no unitário e no e2e.
- Nenhuma dependência nova (`zod` já era do web). Nada fora do escopo: os arquivos tocados são os do plano, mais `features/onboarding/actions.spec.ts`, unitário da Server Action na mesma feature, no padrão dos outros `actions.spec.ts` do web (`docs/web/reference/testes.md`, Server Actions).

**Convenções (item 6).** Portas 3940/4940; cookie gravado só na Server Action, com o prefixo `__Host-Http-`, `SESSION_COOKIE_OPTIONS` e o nome e a duração em `src/lib/session/cookie.ts`; `getting-started-card.tsx` começa com `import 'server-only'` e chama `await connection()`; o cartão fica em `<Suspense fallback={null}>`; papel por `role === 'owner'`, não `canInvite`; a raiz de `onboarding` não importa `steps/` e o layout compõe o cartão (o `lint:arch` passou); ausências afirmadas depois do carregamento além do esqueleto; axe sem violações em 1440 nos dois temas e na gaveta em 390.

**Checks (item 7)**, rodados por mim da raiz da worktree, `apps/web/.next` apagado antes, cada código de saída gravado à parte:

| Comando | Saída | Observação |
|---|---|---|
| `pnpm exec turbo run lint check-types lint:arch --force` e `pnpm exec prettier --check .` | 0 e 0 | `Cached: 0 cached, 6 total`; `pnpm lint` também 0 |
| `pnpm exec turbo run build --force` | 0 | `Cached: 0 cached, 2 total` |
| `pnpm exec turbo run test --force` | 0 | API 223 testes, web 1188 testes; `0 cached` |
| `pnpm test:int` | 0 | 108 testes; `0 cached` |
| `E2E_WEB_PORT=3940 E2E_FAKE_API_PORT=4940 pnpm exec turbo run test:e2e --force` | 0 | API 309 testes; web 551 passed; `0 cached`; portas livres antes |

## Observações de convenção

- **Sem JavaScript, o cartão não aparece**, ao contrário da tabela "Estados e larguras" do plano ("O cartão e o link aparecem; Fechar envia o formulário…"). O cartão é transmitido dentro de `<Suspense>`, como o menu da conta, e sem JavaScript o navegador não troca o fallback pelo conteúdo; o teste "the page works without the card, as without the account menu" afirma isso. O formulário de fechar continua valendo antes da hidratação (segundo teste do CA-69). Não reprova: nenhum cenário nem limite da spec pede o cartão sem JavaScript, e a página continua funcionando como hoje (`breakdown.md`, "Sem JavaScript, nada se perde"). Mas é uma diferença do plano que o implementador não levou ao orquestrador; vale registrá-la no relatório final, junto com a decisão 2 do plano ("Fechar sem JavaScript funciona por formulário"), que na prática só vale antes da hidratação.
- `features/onboarding/actions.ts` lê o cookie (`cookies().get`) sem `import 'server-only'`. A regra escrita (`docs/web/reference/arquitetura.md`, Código só de servidor) cobre os arquivos de `src/lib/session/` que leem o cookie, e um módulo `'use server'` não vai ao bundle do navegador, então não reprova; mas é o único arquivo de `src/` que chama `cookies()` sem `server-only`, e a frase do `context.md` ("Só `import 'server-only'` nos arquivos que leem cookie…") pode ser lida como cobrindo ele.
- O comentário JSDoc de `getting-started-card-view.tsx` tem uma linha longa ("…(WCAG 2.5.3). The close button cannot be in the link, so its form lies over the") fora da quebra dos outros comentários; o Prettier não reformata comentários.
