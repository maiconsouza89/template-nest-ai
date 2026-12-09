# Briefing: verificar `02-detalhe`, rodada 01

Você é o verificador desta unidade da spec `001-organizations-web`. Você não a implementou e julga só pelo que executar: este arquivo é tudo o que você recebe.

- Pasta de trabalho: `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/001-organizations-web/02-detalhe`
- Commit a avaliar: `d49815a0280d9e90397f304a27fde37b7819f02e` (o diff da unidade: `git diff 7daa7781154d022af0f830d5cef8051a9156828b d49815a0280d9e90397f304a27fde37b7819f02e`)
- Cenários: CA-05, CA-06, CA-07, CA-08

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

Você escreve só em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/001-organizations-web/02-detalhe/.mass-spec/001-organizations-web/tasks/02-detalhe`: `reviews/`, `evidence/` e `report.md`. Código, testes e `state.json` ficam como estão, e o commit avaliado continua sendo o `HEAD`.

1. **Evidência**, uma ou mais por cenário, rodada de `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/001-organizations-web/02-detalhe`:

   ```bash
   python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py evidence --task 02-detalhe --scenario CA-NN -- <comando que mostra o cenário atendido>
   ```

   O comando vai como você o digitaria no terminal; se tiver pipe, `&&` ou redirecionamento, passe-o inteiro entre aspas, como um argumento só. Evidência é algo executado: o comando grava a saída, o commit e a data. Um cenário só é **atendido** com uma evidência de saída 0. O que só se vê (uma tela) entra com `--attach <arquivo> --note "<o que mostra>"`.

2. **Veredito**, em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/001-organizations-web/02-detalhe/.mass-spec/001-organizations-web/tasks/02-detalhe/reviews/round-01.md`, neste formato (as linhas de veredito são lidas por script; escolha um dos três valores em cada uma):

   ```markdown
   # Rodada 01 de 02-detalhe

   ## Veredito

   - CA-05: atendido | não atendido | parcial
- CA-06: atendido | não atendido | parcial
- CA-07: atendido | não atendido | parcial
- CA-08: atendido | não atendido | parcial

   ## Achados

   <para cada cenário não atendido ou parcial e cada falha dos itens 4 a 7: o esperado, o observado e a evidência da falha, completos o bastante para alguém corrigir sem falar com você. Uma falha dos itens 4 a 7 torna "não atendido" o cenário que ela afeta; se afeta todos, todos.>

   ## Observações de convenção

   <o que não reprova>
   ```

3. **Relatório**, só se todos os cenários ficaram atendidos: rode `python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py report --task 02-detalhe` e preencha as colunas e seções vazias do `report.md` gerado. 

## Retorno

Três linhas: o veredito por cenário e o caminho do arquivo da rodada.

## Unidade

# 02-detalhe: Ver uma organização e os membros dela

## Entrega

Quem é membro abre uma organização e vê o nome, o próprio papel e os membros, página a página; quem não é, vê "Organização não encontrada". É a página que as tasks seguintes enchem de ações.

## Cenários

### CA-05: Ver uma organização

```gherkin
Dado que ana@example.com é proprietária da Acme
Quando ela abre /organizations/<id da Acme>
Então a página tem o título "Acme" e mostra "Seu papel: proprietário"
```

### CA-06: Organização não encontrada

```gherkin
Dado que bia@example.com não é membro da Globex
Quando ela abre /organizations/<id da Globex>, ou /organizations/<um UUID que não existe>, ou /organizations/abc
Então a página mostra "Organização não encontrada" e tem a meta robots "noindex"
E não diz se a organização existe
```

### CA-07: Listar os membros

```gherkin
Dado que a Acme tem ana@example.com como proprietária, desde 01/12/2026, e bia@example.com como membro
Quando ana@example.com abre /organizations/<id da Acme>
Então a seção "Membros" lista ana@example.com com "proprietário" e "01/12/2026", e bia@example.com com "membro"
```

### CA-08: Paginar os membros

```gherkin
Dado que a Acme tem 21 membros
Quando ana@example.com abre /organizations/<id da Acme>
Então a seção "Membros" lista 20 e o link "Mais membros"
E o link leva a /organizations/<id da Acme>?membersCursor=<userId do 20º>, que lista só o 21º
```

## Dependências

- `01-lista`, por `contract`: as organizações e os membros da API falsa (`organizations` do estado, `POST /__organizations`) no formato do contrato dela. Até o merge, esta task escreve uma versão mínima do mesmo estado; no merge, vale a de `01-lista`.

## Limites da task

- Só leitura: nenhuma Server Action nesta task.
- Cria a casca da página de detalhe com um lugar para cada seção que as tasks seguintes acrescentam (veja o contrato).


## Contrato

# Contrato de 02-detalhe

## Expõe

### Página `/organizations/[organizationId]`

Fechada. Pede `GET /api/v1/organizations/:organizationId`; com 404 ou 400, chama `notFound()` e mostra "Organização não encontrada". Lê `?membersCursor=` para a lista de membros (`GET /api/v1/organizations/:organizationId/members?limit=20&cursor=`).

A página compõe seções, cada uma um componente da feature `organizations`, na ordem abaixo. Esta task entrega o título, o papel e os membros; as outras acrescentam a sua seção numa linha da página, no lugar marcado.

```tsx
// apps/web/src/app/organizations/[organizationId]/page.tsx
<OrganizationHeader organization={organization} />       {/* 02: título e "Seu papel: proprietário" */}
{/* 03-renomear: <RenameOrganization organization={organization} /> */}
<OrganizationMembers organization={organization} searchParams={searchParams} /> {/* 02 */}
{/* 05-convidar: <OrganizationInvitations organization={organization} searchParams={searchParams} /> */}
{/* 07-sair: <LeaveOrganization organization={organization} searchParams={searchParams} /> */}
```

`organization` é o `OrganizationResponse` da API: `{ id, name, role, createdAt, updatedAt }`, com o `role` de quem vê.

### Linha de um membro e o lugar das ações

`OrganizationMembers` desenha cada membro numa linha com email, `roleLabel(role)` e `joinedAt` como `dd/mm/aaaa` (`Intl.DateTimeFormat('pt-BR')`), e uma coluna de ações que recebe o que as outras tasks põem por membro:

```tsx
<MemberRow member={member} viewer={organization}>
  {/* 04-remover: <RemoveMemberButton ... /> ; 06-papeis: <ChangeRoleForm ... /> */}
</MemberRow>
```

### Quem pode o quê: `organization-abilities.ts`

Em `apps/web/src/features/organizations/organization-abilities.ts`, o espelho da `OrganizationsPolicy` da API, só para decidir o que a tela mostra. A API continua decidindo.

```ts
canRename('owner') === true;   canRename('member') === false;
canChangeRoles('owner') === true; canChangeRoles('admin') === false;
canRemove('admin', 'member') === true; canRemove('admin', 'admin') === false; canRemove('owner', 'admin') === true;
invitableRoles('owner')  // ['admin', 'member']
invitableRoles('admin')  // ['member']
invitableRoles('member') // []
canManageInvitations('admin') === true;
```

### API falsa

Responde, a partir do estado de `01-lista`:

```http
GET /api/v1/organizations/0198c0de-0000-7000-8000-000000000010
200 { "id": "0198c0de-0000-7000-8000-000000000010", "name": "Acme", "role": "owner", "createdAt": "...", "updatedAt": "..." }
404 organization_not_found  (não membro ou id que não existe); 400 validation_error (id que não é UUID)

GET /api/v1/organizations/0198c0de-0000-7000-8000-000000000010/members?limit=20
200 { "items": [ { "userId": "...", "email": "ana@example.com", "role": "owner", "joinedAt": "2026-12-01T12:00:00.000Z" } ], "nextCursor": null }
```

O `userId` de um membro é o id da conta, quando ela existe; senão, um UUID estável por email. A lista é em ordem de `userId`, e o `nextCursor` é o `userId` do último.

## Consome

- `01-lista`: o estado das organizações da API falsa, `POST /__organizations` e `roleLabel`.


## Limites

- ✅ Sempre: cada página nova chama `getCurrentUser()` ou usa `getAuthenticatedApi()` com o tratamento do 401 ([Sessão](../../docs/web/reference/sessao.md)); o e2e roda o axe em cada página nova, com e sem erro, sem violação; `pnpm generate` não muda nada (a API não muda).
- ⚠️ Pergunte antes: mudar uma rota, um schema ou uma resposta da API; mudar uma página ou um fluxo que já existe no web (cadastro, aceite de convite, `/account`), além de acrescentar o link no cabeçalho; adicionar uma dependência ou um componente shadcn novo que exija JavaScript para funcionar.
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

- As mesmas de `01-lista` sobre arquivos de dados, sessão, `connection()`/`<Suspense>`, `src/app/`, fluxos da feature, imports, views síncronas, testes de unidade e e2e, API falsa e idioma (`apps/web/AGENTS.md`; `docs/web/reference/arquitetura.md`; `docs/web/reference/testes.md`; `docs/web/how-to/proteger-uma-pagina.md`).
- `notFound()` com o `not-found.tsx` do segmento; com Cache Components, a resposta fica 200 e o Next põe a meta `noindex` (`node_modules/next/dist/docs/app/api-reference/functions/not-found.md`; Q-011).
- O 404 não distingue não membro de id inexistente (`docs/api/reference/organizacoes.md`, Quem pode chamar).
- `organization-abilities.ts` espelha a `OrganizationsPolicy` e não a substitui (`spec.md`, Limites: nunca decidir uma permissão só no web).
- Decisões transversais do `breakdown.md` (rótulos, datas, paginação com `?membersCursor=`, lugar das seções).

## Ações ⚠️ previstas

Nenhuma.

## Decisões e respostas

- Q-003 (decisao): O repositório guarda as specs de mudança grande em docs/product/specs/ (AGENTS.md, seção Documentação), e a skill as guarda em .mass-spec/. Como o repositório prevalece: a spec é escrita e conduzida em .mass-spec/ e, na fase integrate, o spec.md aprovado é copiado para docs/product/specs/organizations-web/README.md junto com a documentação da entrega. O fluxo de entrega do AGENTS.md (/simplify, /code-review, /documentation-writer e checks) vale para cada task.
- Q-004 (instrucao): Resposta do usuário a Q-003: a spec fica só em .mass-spec/ (versionada); nada vai para docs/product/specs/. O fluxo de entrega do AGENTS.md (/simplify, /code-review, /documentation-writer e checks) continua valendo em cada task.
- Q-013 (pergunta): Destino dos merges das tasks: A, uma branch da spec (spec/001-organizations-web), que vira um PR para o usuário aprovar; B, direto na branch principal. → A: branch da spec, criada a partir da branch atual
- Q-02-001 (decisao): Aceito: OrganizationDetail recebe children como função da organização, e cada seção das outras tasks entra no page.tsx chamando essa função, em vez de OrganizationDetail desenhar as seções. Mantém o lugar das seções do contrato de 02-detalhe sem um fluxo importar outro (docs/web/reference/arquitetura.md, Fluxos de uma feature). Os planos da onda 2 usam essa forma.
- Q-02-002 (decisao): Aceito: OrganizationDetail faz a checagem real com getAuthenticatedApi() e o 401 da chamada (redirect para endSessionPath), sem getCurrentUser(). É o padrão do passo 2 de docs/web/how-to/proteger-uma-pagina.md para um componente que chama uma rota fechada.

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
