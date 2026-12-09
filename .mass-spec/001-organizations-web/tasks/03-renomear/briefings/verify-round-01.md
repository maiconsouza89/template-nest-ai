# Briefing: verificar `03-renomear`, rodada 01

Você é o verificador desta unidade da spec `001-organizations-web`. Você não a implementou e julga só pelo que executar: este arquivo é tudo o que você recebe.

- Pasta de trabalho: `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/001-organizations-web/03-renomear`
- Commit a avaliar: `a842cb6a235d91b32d98a71e3f7e6db85fc49ff2` (o diff da unidade: `git diff bb1ad925fdab9c41c281a45d86c4290ad23a1fab a842cb6a235d91b32d98a71e3f7e6db85fc49ff2`)
- Cenários: CA-09, CA-10, CA-27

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

Você escreve só em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/001-organizations-web/03-renomear/.mass-spec/001-organizations-web/tasks/03-renomear`: `reviews/`, `evidence/` e `report.md`. Código, testes e `state.json` ficam como estão, e o commit avaliado continua sendo o `HEAD`.

1. **Evidência**, uma ou mais por cenário, rodada de `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/001-organizations-web/03-renomear`:

   ```bash
   python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py evidence --task 03-renomear --scenario CA-NN -- <comando que mostra o cenário atendido>
   ```

   O comando vai como você o digitaria no terminal; se tiver pipe, `&&` ou redirecionamento, passe-o inteiro entre aspas, como um argumento só. Evidência é algo executado: o comando grava a saída, o commit e a data. Um cenário só é **atendido** com uma evidência de saída 0. O que só se vê (uma tela) entra com `--attach <arquivo> --note "<o que mostra>"`.

2. **Veredito**, em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/001-organizations-web/03-renomear/.mass-spec/001-organizations-web/tasks/03-renomear/reviews/round-01.md`, neste formato (as linhas de veredito são lidas por script; escolha um dos três valores em cada uma):

   ```markdown
   # Rodada 01 de 03-renomear

   ## Veredito

   - CA-09: atendido | não atendido | parcial
- CA-10: atendido | não atendido | parcial
- CA-27: atendido | não atendido | parcial

   ## Achados

   <para cada cenário não atendido ou parcial e cada falha dos itens 4 a 7: o esperado, o observado e a evidência da falha, completos o bastante para alguém corrigir sem falar com você. Uma falha dos itens 4 a 7 torna "não atendido" o cenário que ela afeta; se afeta todos, todos.>

   ## Observações de convenção

   <o que não reprova>
   ```

3. **Relatório**, só se todos os cenários ficaram atendidos: rode `python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py report --task 03-renomear` e preencha as colunas e seções vazias do `report.md` gerado. 

## Retorno

Três linhas: o veredito por cenário e o caminho do arquivo da rodada.

## Unidade

# 03-renomear: Renomear a organização

## Entrega

`owner` e `admin` renomeiam a organização. É também a task que estabelece como uma ação da página mostra o sucesso e os erros da API, inclusive o email não verificado, que as outras ações repetem.

## Cenários

### CA-09: Renomear a organização

```gherkin
Dado que ana@example.com é proprietária da Acme
Quando ela troca o nome para "Acme Brasil" e clica em "Salvar nome"
Então a página mostra o título "Acme Brasil" e o alerta "Nome da organização alterado"
```

### CA-10: Recusar nome vazio

```gherkin
Dado que ana@example.com é proprietária da Acme
Quando ela apaga o nome e clica em "Salvar nome"
Então o campo Nome mostra "Informe o nome da organização"
E a organização continua "Acme"
```

### CA-27: Exigir email verificado

```gherkin
Dado que ana@example.com é proprietária da Acme e o email dela não está verificado
Quando ela troca o nome e clica em "Salvar nome"
Então a página mostra o alerta "Confirme seu email para mudar a organização.", com o link "Ir para a conta" para /account
E a organização continua "Acme"
```

## Dependências

- `02-detalhe`, por `merge`: o formulário entra na página de detalhe.

## Limites da task

- O mapa de mensagens dos problemas (`organization-problems.ts`) e o alerta do email não verificado são desta task; as outras da onda 2 trabalham contra o contrato e acrescentam os códigos delas.


## Contrato

# Contrato de 03-renomear

## Expõe

### Estado de uma ação da página de detalhe

Toda Server Action de `organizations` devolve o `FormState` de `src/lib/form/form-state.ts`, acrescido de `success`, o texto do alerta de sucesso. Quem fica na página mostra o sucesso num `Alert` de `role="status"` e o erro no `FormAlert`; quem sai da página (confirmação, saída) redireciona com `?notice=`.

```ts
type OrganizationActionState<Field extends string, Values> =
  FormState<Field, Values> & { success?: string; unverified?: boolean };

// renomear com sucesso:
{ values: { name: 'Acme Brasil' }, success: 'Nome da organização alterado' }
// email não verificado:
{ values: { name: 'Acme Brasil' }, formError: 'Confirme seu email para mudar a organização.', unverified: true }
```

`unverified: true` faz o `FormAlert` mostrar também o link "Ir para a conta", para `/account`.

Uma ação que fica na página chama `refresh()`, de `next/cache`, depois do sucesso, para a página mostrar o estado novo; a que sai dela redireciona. O formulário é um componente do navegador com `useActionState` e `useFieldChecks`, como `register-form.tsx`.

### Seção `RenameOrganization`

```tsx
// no children de <OrganizationDetail>, logo depois de <OrganizationHeader>
{canRename(organization.role) && <RenameOrganization organization={organization} />}
```

### Mapa de problemas: `organization-problems.ts`

Em `apps/web/src/features/organizations/organization-problems.ts`, para `problemMessage()` de `src/lib/api/problems.ts`. Cada task acrescenta os códigos dela; os comuns são desta.

```ts
export const ORGANIZATION_PROBLEMS = {
  email_unverified: 'Confirme seu email para mudar a organização.',
  forbidden: 'Você não tem mais permissão para isso.',
  organization_not_found: 'Organização não encontrada',
  last_owner: 'A organização precisa de outro proprietário. Promova outro membro antes.',
};
// 05-convidar acrescenta: already_member, email_delivery_failed
// 04-remover acrescenta: member_not_found (o texto leva o email do alvo, montado na ação)
// 08-cancelar-convite acrescenta: invitation_not_found
```

### API falsa

```http
PATCH /api/v1/organizations/:organizationId   { "name": "Acme Brasil" }
200 a organização renomeada
400 validation_error   name vazio depois do trim ou com mais de 100 caracteres
403 forbidden          papel member
403 email_unverified   conta não verificada (o `POST /__auth/unverify` que já existe)
404 organization_not_found
```

## Consome

- `02-detalhe`: a página de detalhe, o lugar da seção e `canRename`.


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
- O web confere só a forma (o nome vazio); as regras do nome são da API, cujo 400 vira o erro do campo (`docs/web/reference/componentes.md`, De onde vêm as regras).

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
