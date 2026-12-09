# Briefing: verificar `05-convidar`, rodada 01

Você é o verificador desta unidade da spec `001-organizations-web`. Você não a implementou e julga só pelo que executar: este arquivo é tudo o que você recebe.

- Pasta de trabalho: `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/001-organizations-web/05-convidar`
- Commit a avaliar: `2a8efd5ba6f8ea2922b74f31e1a6b29a7b8a43c3` (o diff da unidade: `git diff 60073fc495a24286a9e411a34184b163dfdbc561 2a8efd5ba6f8ea2922b74f31e1a6b29a7b8a43c3`)
- Cenários: CA-21, CA-22, CA-23, CA-24, CA-25

## O que conferir

Para cada cenário:

1. Há um teste que exercita de fato o Dado / Quando / Então. Teste enfraquecido, trivial ou desviado reprova o cenário.
2. O teste passa, rodado por você.
3. O cenário também se comporta assim por fora do teste, quando dá para exercitá-lo (chamar o comando ou o endpoint, abrir a tela).

Para a unidade:

4. O **Contrato** foi respeitado: formatos, rotas, erros e cada exemplo. Se o contrato aponta um arquivo em formato de máquina, o gerado bate com ele.
5. Os **Limites** foram respeitados. No diff: os testes que existiam continuam lá, sem pular nem afirmar menos; toda ação ⚠️ está em **Ações ⚠️ previstas** ou em **Decisões e respostas**; nada fora do escopo.
6. As **Convenções** foram seguidas. Só a violação de uma regra escrita no repositório reprova; o resto vira observação.
7. Todos os comandos de **Checks** passam, rodados por você.


## O que escrever

Você escreve só em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/001-organizations-web/05-convidar/.mass-spec/001-organizations-web/tasks/05-convidar`: `reviews/`, `evidence/` e `report.md`. Código, testes e `state.json` ficam como estão, e o commit avaliado continua sendo o `HEAD`.

1. **Evidência**, uma ou mais por cenário, rodada de `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/001-organizations-web/05-convidar`:

   ```bash
   python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py evidence --task 05-convidar --scenario CA-NN -- <comando que mostra o cenário atendido>
   ```

   O comando vai como você o digitaria no terminal; se tiver pipe, `&&` ou redirecionamento, passe-o inteiro entre aspas, como um argumento só. Evidência é algo executado: o comando grava a saída, o commit e a data. Um cenário só é **atendido** com uma evidência de saída 0. O que só se vê (uma tela) entra com `--attach <arquivo> --note "<o que mostra>"`.

2. **Veredito**, em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/001-organizations-web/05-convidar/.mass-spec/001-organizations-web/tasks/05-convidar/reviews/round-01.md`, neste formato (as linhas de veredito são lidas por script; escolha um dos três valores em cada uma):

   ```markdown
   # Rodada 01 de 05-convidar

   ## Veredito

   - CA-21: atendido | não atendido | parcial
- CA-22: atendido | não atendido | parcial
- CA-23: atendido | não atendido | parcial
- CA-24: atendido | não atendido | parcial
- CA-25: atendido | não atendido | parcial

   ## Achados

   <para cada cenário não atendido ou parcial e cada falha dos itens 4 a 7: o esperado, o observado e a evidência da falha, completos o bastante para alguém corrigir sem falar com você. Uma falha dos itens 4 a 7 torna "não atendido" o cenário que ela afeta; se afeta todos, todos.>

   ## Observações de convenção

   <o que não reprova>
   ```

3. **Relatório**, só se todos os cenários ficaram atendidos: rode `python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py report --task 05-convidar` e preencha as colunas e seções vazias do `report.md` gerado. 

## Retorno

Três linhas: o veredito por cenário e o caminho do arquivo da rodada.

## Unidade

# 05-convidar: Convidar e ver os convites pendentes

## Entrega

`owner` e `admin` convidam um email com um papel e veem os convites pendentes, com o vencimento, página a página.

## Cenários

### CA-21: Convidar

```gherkin
Dado que ana@example.com é proprietária da Acme
Quando ela preenche o email "carla@example.com", escolhe "administrador" e clica em "Convidar"
Então a página mostra o alerta "Convite enviado para carla@example.com"
E a seção "Convites pendentes" lista carla@example.com com "administrador"
```

### CA-22: Recusar convite para quem já é membro

```gherkin
Dado que bia@example.com é membro da Acme
Quando ana@example.com convida "bia@example.com"
Então o campo Email mostra "Este email já é de um membro da organização"
E nenhum convite novo aparece em "Convites pendentes"
```

### CA-23: Falha no envio do convite

```gherkin
Dado que a API responde 503 email_delivery_failed ao convite
Quando ana@example.com convida "carla@example.com"
Então a página mostra o alerta "Não foi possível enviar o convite. Tente de novo."
E o email continua preenchido no formulário
```

### CA-24: Listar os convites pendentes

```gherkin
Dado que a Acme tem um convite pendente para carla@example.com, como membro, que vence em 15/12/2026
Quando ana@example.com abre /organizations/<id da Acme>
Então a seção "Convites pendentes" lista carla@example.com com "membro" e "vence em 15/12/2026"
```

### CA-25: Paginar os convites

```gherkin
Dado que a Acme tem 21 convites pendentes
Quando ana@example.com abre /organizations/<id da Acme>
Então a seção "Convites pendentes" lista 20 e o link "Mais convites"
E o link leva a /organizations/<id da Acme>?invitationsCursor=<id do 20º>, que lista só o 21º
```

## Dependências

- `02-detalhe`, por `merge`: a seção entra na página de detalhe.
- `03-renomear`, por `contract`: estado da ação e mapa de problemas.

## Limites da task

- O formulário oferece só os papéis que o papel de quem vê pode convidar (owner: administrador e membro; admin: membro).
- A seção "Convites pendentes" só aparece para `owner` e `admin`.


## Contrato

# Contrato de 05-convidar

## Expõe

### Seção "Convites pendentes" e o formulário de convite

`<OrganizationInvitations organization searchParams />`, na feature `organizations` (fluxo `invite/`). Só para `owner` e `admin` (`canManageInvitations`). Lê `?invitationsCursor=` para `GET /api/v1/organizations/:organizationId/invitations?limit=20&cursor=`. Cada linha: email, `roleLabel(role)` e "vence em dd/mm/aaaa", e uma coluna de ações para `08-cancelar-convite`:

```tsx
<OrganizationInvitations
  organization={organization}
  searchParams={searchParams}
  invitationActions={(invitation) => null /* 08-cancelar-convite: <CancelInvitationAction ... /> */}
/>
```

`invitationActions?: (invitation: Invitation) => React.ReactNode` vira o `children` de cada `InvitationRow`, como `memberActions` de `04-remover`.

O formulário tem Email e Papel (só os de `invitableRoles(role)`), e o botão "Convidar". Sucesso: "Convite enviado para carla@example.com".

### API falsa

```http
POST /api/v1/organizations/:organizationId/invitations   { "email": "carla@example.com", "role": "admin" }
201 { "id": "...", "email": "carla@example.com", "role": "admin", "invitedBy": "<id de ana>", "expiresAt": "2026-12-16T12:00:00.000Z" }
409 already_member     o email já é de um membro
503 email_delivery_failed  depois de POST /__invitations/fail-next; o convite não fica
403 forbidden | email_unverified; 404 organization_not_found; 400 validation_error

GET /api/v1/organizations/:organizationId/invitations?limit=20&cursor=
200 { "items": [ { "id": "...", "email": "carla@example.com", "role": "member", "invitedBy": "...", "expiresAt": "2026-12-15T12:00:00.000Z" } ], "nextCursor": null }
```

Os convites deste estado são os mesmos do preview e do aceite (`/__invitations` de hoje): um convite pendente por organização e email; convidar de novo substitui. Controle para os testes:

```http
POST /__invitations  { "email": "carla@example.com", "organizationId": "...", "role": "member", "expiresAt": "2026-12-15T12:00:00.000Z" }
```

(`organizationId`, `role` e `expiresAt` opcionais: o padrão é o de hoje, ana convidando para a Acme como membro.)

## Consome

- `02-detalhe`: a página, o lugar da seção, `roleLabel` e `invitableRoles`/`canManageInvitations`.
- `03-renomear`: o estado da ação e `ORGANIZATION_PROBLEMS` (acrescenta `already_member` e `email_delivery_failed`).


## Limites

- ✅ Sempre: cada página nova chama `getCurrentUser()` ou usa `getAuthenticatedApi()` com o tratamento do 401 ([Sessão](../../docs/web/reference/sessao.md)); o e2e roda o axe em cada página nova, com e sem erro, sem violação; `pnpm generate` não muda nada (a API não muda).
- ⚠️ Pergunte antes: mudar uma rota, um schema ou uma resposta da API; mudar uma página ou um fluxo que já existe no web (cadastro, aceite de convite, `/account`), além de acrescentar o link no cabeçalho; adicionar uma dependência ou um componente shadcn novo.
- 🚫 Nunca: chamar a API do navegador; mostrar o `detail` em inglês de um problema; decidir uma permissão só no web sem a API decidir também.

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

## Convenções

- A API só se chama do servidor, por um `*.api.ts` da feature que recebe o cliente e devolve `ApiAnswer`; quem cria o cliente é a Server Action (`apps/web/AGENTS.md`, Regras do app; `docs/web/reference/arquitetura.md`, A divisão dentro de uma feature).
- Server Action fechada: `getAuthenticatedApi()` e, no 401, `endRefusedSession(<caminho da página>)` (`apps/web/AGENTS.md`; `docs/web/how-to/proteger-uma-pagina.md`, passo 3; `apps/web/src/features/auth/email-verification/actions.ts`).
- Feature com fluxos em subpastas, cada um com o seu `actions.ts`; um fluxo não importa outro; o que dois dividem fica na raiz da feature; uma feature não importa outra; sem barril (`docs/web/reference/arquitetura.md`, Fluxos de uma feature; ADR 0022). A página compõe os fluxos (Q-02-001).
- Erros de formulário: `useFieldChecks`, `FormField`, `FormAlert`, estado em `*-form-state.ts`, `noValidate`, foco no alerta; o `detail` da API nunca vai para a tela; mensagens por `problemMessage`/`problemFieldErrors` (`docs/web/reference/componentes.md`, Erros de formulário; `apps/web/src/lib/api/problems.ts`).
- Ação que fica na página chama `refresh()` de `next/cache` depois do sucesso (`node_modules/next/dist/docs/app/api-reference/functions/refresh.md`).
- Arquivos de dados testados no Vitest contra a API falsa, em cada resposta que quem usa distingue; views síncronas com o Testing Library (`docs/web/reference/testes.md`, Unidade).
- e2e em série, seletores visíveis, `test.describe.configure({ mode: "serial" })`, axe na página com e sem erro (`docs/web/reference/testes.md`, e2e e Acessibilidade). A API falsa só importa tipos do schema e responde com eles (`docs/web/reference/testes.md`, API falsa).
- Interface em pt-BR, código em inglês (`apps/web/AGENTS.md`).
- Decisões transversais do `breakdown.md` e os contratos citados.
- Um email é guardado em minúsculas pela API; o web não normaliza (`docs/api/reference/organizacoes.md`, Campos).
- Timeout maior para a chamada que envia email (`docs/web/reference/paginas-de-conta.md`, Cadastro).

## Ações ⚠️ previstas

Nenhuma.

## Decisões e respostas

- Q-003 (decisao): O repositório guarda as specs de mudança grande em docs/product/specs/ (AGENTS.md, seção Documentação), e a skill as guarda em .mass-spec/. Como o repositório prevalece: a spec é escrita e conduzida em .mass-spec/ e, na fase integrate, o spec.md aprovado é copiado para docs/product/specs/organizations-web/README.md junto com a documentação da entrega. O fluxo de entrega do AGENTS.md (/simplify, /code-review, /documentation-writer e checks) vale para cada task.
- Q-004 (instrucao): Resposta do usuário a Q-003: a spec fica só em .mass-spec/ (versionada); nada vai para docs/product/specs/. O fluxo de entrega do AGENTS.md (/simplify, /code-review, /documentation-writer e checks) continua valendo em cada task.
- Q-013 (pergunta): Destino dos merges das tasks: A, uma branch da spec (spec/001-organizations-web), que vira um PR para o usuário aprovar; B, direto na branch principal. → A: branch da spec, criada a partir da branch atual
- Q-015 (decisao): Com Q-014, CA-30 deixa de ser de 04-remover (remover sem JavaScript) e passa a 09-acoes-por-papel (o aviso de JavaScript em /organizations e /organizations/<id>), que fecha as páginas; 04-remover fica com CA-16 a CA-18 e 09 com 5 cenários, no teto.
- Q-017 (instrucao): O usuário aprovou a onda 2 e pediu para não implementar ainda: não criar worktree, não disparar implementador nem fazer transition --to implement até ele pedir.

## Checks

<!-- Os comandos de verificação de uma entrega (lint, build, testes), um por linha, como o repositório os define. Preenchido ao iniciar a implementação. Vai inteiro para os briefings. -->

Da raiz do repositório (`AGENTS.md`, Comandos; `CONTRIBUTING.md`). O e2e roda sob o lock de máquina do `breakdown.md` (Recursos isolados), porque as portas 3901 e 4901 são fixas:

```bash
pnpm lint
pnpm build
pnpm test
pnpm test:int
flock /tmp/mass-spec-web-e2e.lock pnpm test:e2e
```

`pnpm test:int` e o e2e da API precisam de Docker. Antes do primeiro e2e do web numa máquina: `pnpm --filter web exec playwright install --only-shell chromium`. Numa worktree nova: `pnpm install` antes de tudo.
