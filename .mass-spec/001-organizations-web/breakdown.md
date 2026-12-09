# Breakdown: Organizações no web

## Grafo

<!-- mass-spec:graph:start -->
| Task | Cenários | Depende de | Onda | Lote | Áreas |
|---|---|---|---|---|---|
| `01-lista` | CA-01, CA-02, CA-03, CA-04 | — | 1 | 1 | apps/web/src/app/organizations/page.tsx, apps/web/src/features/organizations/list/, apps/web/src/features/auth/user-menu/user-menu.tsx, apps/web/test/fake-api.ts, apps/web/test/e2e/organizations-list.e2e-spec.ts |
| `02-detalhe` | CA-05, CA-06, CA-07, CA-08 | 01-lista (contract) | 1 | 1 | apps/web/src/app/organizations/[organizationId]/, apps/web/src/features/organizations/detail/, apps/web/src/features/organizations/organization.ts, apps/web/test/fake-api.ts, apps/web/test/e2e/organization-detail.e2e-spec.ts |
| `03-renomear` | CA-09, CA-10, CA-27 | 02-detalhe (merge) | 2 | 1 | apps/web/src/features/organizations/rename/, apps/web/src/features/organizations/organization-problems.ts, apps/web/src/app/organizations/[organizationId]/page.tsx, apps/web/test/fake-api.ts, apps/web/test/e2e/organization-rename.e2e-spec.ts |
| `04-remover` | CA-16, CA-17, CA-18 | 02-detalhe (merge), 03-renomear (contract) | 2 | 1 | apps/web/src/features/organizations/remove-member/, apps/web/src/components/confirm/, apps/web/src/features/organizations/organization-problems.ts, apps/web/src/app/organizations/[organizationId]/page.tsx, apps/web/test/fake-api.ts, apps/web/test/e2e/organization-members.e2e-spec.ts |
| `05-convidar` | CA-21, CA-22, CA-23, CA-24, CA-25 | 02-detalhe (merge), 03-renomear (contract) | 2 | 1 | apps/web/src/features/organizations/invite/, apps/web/src/features/organizations/organization-problems.ts, apps/web/src/app/organizations/[organizationId]/page.tsx, apps/web/test/fake-api.ts, apps/web/test/e2e/organization-invitations.e2e-spec.ts |
| `06-papeis` | CA-13, CA-14, CA-15 | 04-remover (merge), 03-renomear (merge) | 3 | 1 | apps/web/src/features/organizations/change-role/, apps/web/src/features/organizations/detail/, apps/web/src/features/organizations/organization-problems.ts, apps/web/test/fake-api.ts, apps/web/test/e2e/organization-members.e2e-spec.ts |
| `07-sair` | CA-19, CA-20 | 01-lista (merge), 04-remover (merge) | 3 | 1 | apps/web/src/features/organizations/leave/, apps/web/src/features/organizations/list/, apps/web/src/lib/navigation.ts, apps/web/src/app/organizations/[organizationId]/page.tsx, apps/web/test/fake-api.ts, apps/web/test/e2e/organization-leave.e2e-spec.ts |
| `08-cancelar-convite` | CA-26 | 04-remover (merge), 05-convidar (merge) | 3 | 1 | apps/web/src/features/organizations/invite/, apps/web/test/fake-api.ts, apps/web/test/e2e/organization-invitations.e2e-spec.ts |
| `09-acoes-por-papel` | CA-11, CA-12, CA-28, CA-29, CA-30 | 03-renomear (merge), 05-convidar (merge), 06-papeis (merge), 07-sair (merge), 08-cancelar-convite (merge) | 4 | 1 | apps/web/src/features/organizations/, apps/web/test/fake-api.ts, apps/web/test/e2e/organization-roles.e2e-spec.ts, apps/web/src/app/organizations/ |

Ordem dos merges: `01-lista` → `02-detalhe` → `03-renomear` → `04-remover` → `05-convidar` → `06-papeis` → `07-sair` → `08-cancelar-convite` → `09-acoes-por-papel`
<!-- mass-spec:graph:end -->

## Pontos de conflito

- `apps/web/test/fake-api.ts`: todas as tasks acrescentam rotas e controles. Saída: cada task acrescenta as rotas dela num bloco próprio, com um comentário `// <task>`, no fim do handler e no cabeçalho de comentários; no merge, mantêm-se as adições das duas. O estado das organizações é de `01-lista`: no merge de `02-detalhe`, a versão mínima dela sai e as rotas dela passam a ler o estado de `01-lista`.
- `apps/web/src/app/organizations/[organizationId]/page.tsx`: `03-renomear`, `04-remover` e `05-convidar`, na onda 2, e `07-sair`, na 3, acrescentam uma seção ou um parâmetro de confirmação. Saída: cada uma acrescenta só a sua linha, no lugar marcado no contrato de `02-detalhe`; no merge, mantêm-se as linhas das duas.
- `apps/web/src/features/organizations/organization-problems.ts`: dona `03-renomear`; `04-remover` e `05-convidar` acrescentam as chaves delas no fim do objeto; no merge, mantêm-se todas.
- `apps/web/src/lib/navigation.ts`: `04-remover` cria o grupo `/organizations/[organizationId]`; `07-sair` cria o grupo `/organizations`. Grupos diferentes, sem conflito.
- `apps/web/test/e2e/organization-members.e2e-spec.ts`: `04-remover` cria; `06-papeis` acrescenta, na onda seguinte.
- `apps/web/src/lib/api/schema.d.ts` e `apps/api/openapi.json`: nenhuma task muda; a API não muda.
- `docs/`: nenhuma task escreve documentação; ela é feita uma vez, na fase `integrate`.

## Recursos isolados

- O e2e do web usa portas fixas (3901 do web, 4901 da API falsa, em `apps/web/playwright.config.ts`) e, fora do CI, reusa um servidor que já está de pé (`reuseExistingServer`). Duas worktrees rodando `pnpm test:e2e` ao mesmo tempo usariam o servidor da outra. Regra: o e2e roda sob um lock de máquina, `flock /tmp/mass-spec-web-e2e.lock pnpm test:e2e`, e antes de rodar confere que nada escuta em 3901 e 4901 (`ss -ltn | grep -E ':(3901|4901) '` vazio).
- `pnpm test:int` e o e2e da API sobem PostgreSQL em container com porta aleatória: sem colisão.

## Decisões transversais

- **Uma feature, `organizations`, com um fluxo por pasta** (ADR 0022): `list/`, `detail/`, `rename/`, `remove-member/`, `invite/` (convidar e cancelar), `change-role/`, `leave/`. Na raiz da feature: `organization.ts` (`roleLabel`, tipos), `organization-abilities.ts` e `organization-problems.ts`. Não importa de `invitations` nem de `auth`; o rótulo "administrador"/"membro" se repete de propósito.
- **Páginas**: `src/app/organizations/page.tsx` e `src/app/organizations/[organizationId]/page.tsx`, só compondo o que a feature exporta. Ambas fechadas (fora de `route-access.ts`), com `getCurrentUser()`.
- **Rótulos dos papéis**: `owner` "proprietário", `admin` "administrador", `member` "membro". Datas com `Intl.DateTimeFormat('pt-BR')`, `dd/mm/aaaa`.
- **Paginação**: 20 por página; cursores na URL, `?cursor=` em `/organizations`, `?membersCursor=` e `?invitationsCursor=` no detalhe; links "Próxima página", "Mais membros" e "Mais convites".
- **Visibilidade por papel**: só por `organization-abilities.ts` (contrato de `02-detalhe`); nenhuma task decide o papel com `if` solto num componente.
- **Ações**: Server Actions com `getAuthenticatedApi()` e `endRefusedSession()` no 401; estado e mensagens pelo contrato de `03-renomear`; o `detail` da API nunca vai para a tela.
- **Confirmação**: `ConfirmCard` e os parâmetros do contrato de `04-remover`; "Voltar" é um link para a página sem parâmetros.
- **Avisos depois de redirecionar**: pelos caminhos de `src/lib/navigation.ts`; o email ou o nome do alvo vai na query e aparece só como texto. Uma query forjada só mostra um texto falso de sucesso, sem efeito: aceitável, como o "Você entrou na `<organização>`", que busca o nome na API, não daria para fazer aqui depois de o alvo sair.
- **Depois de um erro de estado** (`forbidden`, `member_not_found`, `invitation_not_found`): a página recarrega a organização e as listas da API antes de mostrar o alerta, para mostrar o estado de agora.
- **Contas dos testes**: ana e bia, de `FAKE_ACCOUNTS`; caio e carla entram como membros sem precisar de login, salvo onde o cenário pede.

## Plano de integração

- Destino dos merges: preenchido ao iniciar a implementação.
- A cada merge: atualizar a branch da task com a integração; resolver os pontos de conflito pela regra acima; rodar os cenários da task e os das já integradas (`pnpm --filter web test:e2e` sob o lock); rodar os checks da seção Checks do `context.md`.
- No merge de `02-detalhe`: trocar a versão mínima do estado das organizações pela de `01-lista` e rodar os e2e das duas.
- No merge de `04-remover` e `05-convidar`: juntar as chaves de `organization-problems.ts` às de `03-renomear`.
- Passos de qualidade (`AGENTS.md`, Fluxo de entrega): `/simplify` e `/code-review` por task, na rodada do implementador. `/documentation-writer` e a entrada do `docs/CHANGELOG.md`, uma vez, na fase `integrate`: `docs/web/reference/` (uma referência nova de organizações no web, `arquitetura.md` com a feature nova, `testes.md` com as rotas novas da API falsa), `docs/glossario.md` ("proprietário" como rótulo de `owner`) e `docs/web/tutorials/conhecer-o-web.md` se ele listar as páginas.

## Evidências previstas

| Cenário | Evidência |
|---|---|
| CA-01 | e2e: o link "Organizações" no cabeçalho e o `href` |
| CA-02 | e2e: a lista com os papéis e os `href` |
| CA-03 | e2e: 21 organizações criadas por `POST /__organizations`, as duas páginas |
| CA-04 | e2e: carla sem organização |
| CA-05 | e2e: título e papel |
| CA-06 | e2e: os três caminhos, com a meta `robots` `noindex` (o status fica 200: Cache Components, Q-011) |
| CA-07 | e2e: a seção de membros, com a data |
| CA-08 | e2e: 21 membros, as duas páginas |
| CA-09 | e2e: renomear e o alerta |
| CA-10 | e2e: nome vazio e a organização intacta (`GET /__auth` ou a página de novo) |
| CA-11 | e2e: bia como membro, a ausência de cada controle |
| CA-12 | e2e: bia como administradora |
| CA-13 | e2e: mudar o papel e o alerta |
| CA-14 | e2e: a confirmação e a página depois |
| CA-15 | e2e: o 409 e o papel intacto |
| CA-16 | e2e: a confirmação e bia ainda na lista |
| CA-17 | e2e: a remoção e o alerta |
| CA-18 | e2e: "Voltar" e a lista intacta |
| CA-19 | e2e: a confirmação, a URL e o alerta em `/organizations` |
| CA-20 | e2e: o 409 e a URL |
| CA-21 | e2e: o convite, o alerta e a lista |
| CA-22 | e2e: o erro no campo e a lista |
| CA-23 | e2e: `POST /__invitations/fail-next` e o alerta |
| CA-24 | e2e: a linha do convite com o vencimento |
| CA-25 | e2e: 21 convites, as duas páginas |
| CA-26 | e2e: a confirmação, o alerta e a lista |
| CA-27 | e2e: `POST /__auth/unverify`, o alerta e o link |
| CA-28 | e2e: o papel mudado por fora antes do envio, o alerta e a página |
| CA-29 | e2e: o membro removido por fora antes do envio, o alerta e a lista |
| CA-30 | e2e com `javaScriptEnabled: false`: o aviso nas duas páginas |

Toda página nova passa também no axe (`@axe-core/playwright`), com e sem erro, como pede `docs/web/reference/testes.md`. Os arquivos de dados (`*.api.ts`) têm teste no Vitest contra a API falsa.
