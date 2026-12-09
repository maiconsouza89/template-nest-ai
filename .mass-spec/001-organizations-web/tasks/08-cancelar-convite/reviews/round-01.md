# Rodada 01 de 08-cancelar-convite

## Veredito

- CA-26: atendido

## Achados

Nenhum. O que se conferiu no commit `6bb8481`:

1. **Teste do cenário.** `apps/web/test/e2e/organization-invitations.e2e-spec.ts`, `CA-26: cancels an invitation`, segue o Dado / Quando / Então inteiro:
   - Dado: `invite(CARLA)` cria um convite pendente na Acme.
   - Quando: ana clica no link "Cancelar" na linha de carla, vê "Cancelar o convite para carla@example.com?" e confirma em "Cancelar convite".
   - Então: o `status` mostra exatamente "Convite para carla@example.com cancelado"; a linha de carla some de "Convites pendentes", que mostra "Nenhum convite pendente."; `invitationsOf` confirma que a API falsa não tem mais o convite; o axe passa com a confirmação aberta e com o alerta de sucesso.
   - Testes vizinhos: "Voltar" mantém o convite e a URL sem parâmetros; um convite cancelado por fora mostra "O convite não existe mais." e a lista de agora, com o axe. No Vitest, `cancel-invitation.api.spec.ts` cobre 204 (com a lista vazia depois), 404 `invitation_not_found`, 403 `forbidden` para `member` (o convite fica), 403 `email_unverified`, 401 e a API sem resposta. `organization-notice.spec.tsx` cobre `invitation-cancelled` com e sem email, e a recusa `invitation_not_found`.
2. **Os testes passam, rodados por mim.** Os 11 testes do arquivo e2e passam (`evidence/CA-26-01.md`). Os 19 testes do Vitest dos dois arquivos passam (`evidence/CA-26-02.md`).
3. **Fora do teste.** Subi a API falsa (4901) e o servidor standalone do build (3901) e guiei um Chromium por um script próprio, fora da suíte (`evidence/CA-26-03.md`). Entrei como ana e cliquei em "Cancelar" na linha de carla: a URL ganhou `?cancelInvitation=<id>` e apareceu a confirmação. Ao confirmar, a URL virou `?notice=invitation-cancelled&email=carla%40example.com`, o alerta mostrou "Convite para carla@example.com cancelado" e a seção, "Nenhum convite pendente.". O `DELETE` sem sessão na API falsa responde 401. As capturas estão em `evidence/CA-26-04.md` (a confirmação na linha do convite) e `evidence/CA-26-05.md` (o alerta e a lista vazia).
4. **Contrato.** Sem contrato próprio. O que a unidade consome bate com o de `04-remover`:
   - `ConfirmCard` com o texto montado de `invitation.email`, que vem da API, nunca da query.
   - "Voltar" é um link para a página com os cursores.
   - O parâmetro é `?cancelInvitation=<invitationId>`, na linha do convite.
   - O aviso usa um caminho novo de `navigation.ts` no grupo `/organizations/[organizationId]`.

   A rota da API falsa responde 204 e 404 `invitation_not_found`, na ordem do controller e do service da API real: `@Authenticate({ verifiedEmail: true })`, ids, membership, `manageInvitations`, convite. `pnpm generate` não muda nada: o `git status` fica limpo depois dele.
5. **Limites.**
   - Nenhum teste existente foi removido, pulado ou enfraquecido. `invitationRows` passou a contar só os itens da lista `Convites`, que ganhou `aria-label`, como o plano pedia, e os testes de `05-convidar` afirmam o mesmo e passam.
   - Nenhuma ação ⚠️: a API não muda e não entra dependência nem componente shadcn. As páginas mudadas são desta spec.
   - Os arquivos fora das áreas do breakdown (`navigation.ts`, `organization-notice.tsx`, `organization-problems.ts`, `page.tsx`, `organization-invitations-view.tsx`) são os previstos no plano e em Q-019.
   - Nada fora do escopo.
6. **Convenções.**
   - O `*.api.ts` recebe o cliente e devolve `ApiAnswer`.
   - A Server Action segue `remove-member/actions.ts`: `getAuthenticatedApi()` e, no 401, `endRefusedSession(page)`.
   - O cancelamento fica no fluxo `invite/`, sem importar outro fluxo, e a página compõe.
   - A visibilidade vem só de `canManageInvitations`.
   - A mensagem passa por `ORGANIZATION_PROBLEMS`, e o `detail` nunca vai para a tela.
   - O e2e roda em série, com seletores visíveis e o axe.
   - O bloco `// 08-cancelar-convite` fica no fim do handler e no cabeçalho da API falsa.
   - Interface em pt-BR, código em inglês.
7. **Checks, rodados por mim na worktree, no commit `6bb8481`:**
   - `pnpm lint` ok.
   - `pnpm build` ok.
   - `pnpm test` ok: web 266, api 97.
   - `pnpm test:int` ok: 59.
   - `flock /tmp/mass-spec-web-e2e.lock pnpm test:e2e` ok: api 164, web 150. Antes dele, rodei `pnpm turbo run build --filter web --force`, por Q-018.

## Observações de convenção

- O e2e do cenário exercita só a proprietária (ana). O caminho de `admin` fica coberto pela habilidade `canManageInvitations` e pela API falsa (`invitableRoles`), sem teste de tela próprio. O cenário não o pede.
- `CancelInvitationAction` lê `membersCursor` e `invitationsCursor` no próprio arquivo, como as outras ações. O helper único fica para `09-acoes-por-papel` (Q-019, item 3).
- A documentação e o `docs/CHANGELOG.md` não mudaram. O `breakdown.md` os deixa para a fase `integrate`.
- Na primeira tentativa da evidência por fora do teste, o meu script errou ao importar `playwright` em vez de `@playwright/test`. Era um defeito do script, não do código, e apaguei essa evidência antes de rodar de novo.
