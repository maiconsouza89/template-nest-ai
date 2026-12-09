# Rodada 01 de 07-sair

## Veredito

- CA-19: atendido
- CA-20: atendido

## Achados

Nenhum. Conferido no commit `d196de0`:

- **CA-19**: `test/e2e/organization-leave.e2e-spec.ts` ("CA-19: leaves the organization") entra como bia (membro, posta pelo `beforeEach`), clica em "Sair da organização" na seção da página, vê "Sair da Acme?", clica em "Sair" e confere o caminho `/organizations`, o alerta `role=status` com o texto exato "Você saiu da Acme", nenhum link "Acme" na lista, bia fora dos membros na API falsa e o axe sem violação na confirmação e na lista com o aviso. Passa (evidências CA-19-01 e CA-19-02). Fora do teste, um script do Playwright contra o build standalone e a API falsa refez o fluxo: `/organizations`, "Você saiu da Acme" e "Você não é membro de nenhuma organização." (CA-19-03 e a captura CA-19-04).
- **CA-20**: o e2e "CA-20: the last owner cannot leave" entra como ana, única proprietária (bia é só membro), confirma e confere o alerta com "A organização precisa de outro proprietário. Promova outro membro antes.", o caminho `/organizations/<id da Acme>`, "Seu papel: proprietário", ana ainda membro e o axe sem violação na página com o erro. Passa (CA-20-01). Fora do teste, o mesmo script mostrou a página com o alerta e o papel (captura CA-20-03). A API real responde 409 `last_owner` a essa chamada (e2e da API, CA-20-04).
- **Contrato**: `leftOrganizationPath('Acme')` devolve `/organizations?notice=left-organization&name=Acme` (`src/lib/navigation.spec.ts`), no grupo `/organizations` de `navigation.ts`. A API falsa responde `DELETE /api/v1/organizations/:id/membership` com 204, 404 `organization_not_found` e 409 `last_owner`, na ordem da API real (sessão, id, membro, último proprietário), sem exigir email verificado (`leave-organization.api.spec.ts`). A rota e os códigos batem com `apps/api/openapi.json` e com `apps/api/test/organizations.e2e-spec.ts`. `pnpm generate` não mudou nada.
- **Limites**: o diff só acrescenta testes, sem apagar, pular ou enfraquecer nenhum. Os arquivos que já existiam e mudaram são `fake-api.ts` (o bloco `// 07-sair` no fim do handler e a linha no cabeçalho), `organization-list.tsx` (o aviso que o contrato expõe, pela dependência de `01-lista`), `[organizationId]/page.tsx` (troca o comentário reservado pela seção) e `navigation.ts`. Nenhuma dependência nova nem componente shadcn novo. Nenhuma chamada à API do navegador, e o `detail` não aparece na tela: a recusa leva só o código, pelo `actionRefusedPath`, e o texto vem de `ORGANIZATION_PROBLEMS`.
- **Checks**, rodados nesta worktree: `pnpm lint`, `pnpm build` e `pnpm test` passam, também com `--force` (web 272 testes, API 97). `pnpm test:int` passa (9 arquivos). Na primeira vez falhou por "Failed to connect to Reaper" do Testcontainers, um problema do ambiente, porque o Ryuk estava subindo ao mesmo tempo; passou na segunda, sem mudar nada. `flock /tmp/mass-spec-web-e2e.lock pnpm test:e2e` passa: API 164, web 150, com o build do web refeito antes por `turbo run build --force` (Q-018).

## Observações de convenção

- `leave/actions.ts` trata o 404 `organization_not_found` como saída já feita (por exemplo, por outra aba) e redireciona para a lista com "Você saiu da <nome>". O contrato não diz para onde vai o 404, e a decisão transversal "Depois de um erro de estado" não lista esse código, então não reprova. Mas o desvio não tem teste: nem a Server Action nem o e2e exercitam o 404.
- A API falsa não revoga os convites enviados por quem sai, e a API real revoga (`OrganizationsService.leave`, `revokeInvitationsSentBy`). Nenhum cenário desta task depende disso. Fica para quem testar convites depois de uma saída.
- `leave-organization.tsx` lê os dois cursores da página por conta própria, como as outras tasks da onda 3. A extração para um helper na raiz da feature está prevista para a 09 (Q-019).
- Documentação e changelog ficam para a fase `integrate`, como o plano prevê.
