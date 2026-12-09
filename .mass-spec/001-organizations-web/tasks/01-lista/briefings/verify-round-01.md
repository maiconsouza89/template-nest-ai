# Briefing: verificar `01-lista`, rodada 01

Você é o verificador desta unidade da spec `001-organizations-web`. Você não a implementou e julga só pelo que executar: este arquivo é tudo o que você recebe.

- Pasta de trabalho: `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/001-organizations-web/01-lista`
- Commit a avaliar: `f1d65235824b66f0bb4e33872a1a70821297545e` (o diff da unidade: `git diff 20871635def0dfc0a3b43b2c85ee12a34d6bfb35 f1d65235824b66f0bb4e33872a1a70821297545e`)
- Cenários: CA-01, CA-02, CA-03, CA-04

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

Você escreve só em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/001-organizations-web/01-lista/.mass-spec/001-organizations-web/tasks/01-lista`: `reviews/`, `evidence/` e `report.md`. Código, testes e `state.json` ficam como estão, e o commit avaliado continua sendo o `HEAD`.

1. **Evidência**, uma ou mais por cenário, rodada de `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/001-organizations-web/01-lista`:

   ```bash
   python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py evidence --task 01-lista --scenario CA-NN -- <comando que mostra o cenário atendido>
   ```

   O comando vai como você o digitaria no terminal; se tiver pipe, `&&` ou redirecionamento, passe-o inteiro entre aspas, como um argumento só. Evidência é algo executado: o comando grava a saída, o commit e a data. Um cenário só é **atendido** com uma evidência de saída 0. O que só se vê (uma tela) entra com `--attach <arquivo> --note "<o que mostra>"`.

2. **Veredito**, em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/001-organizations-web/01-lista/.mass-spec/001-organizations-web/tasks/01-lista/reviews/round-01.md`, neste formato (as linhas de veredito são lidas por script; escolha um dos três valores em cada uma):

   ```markdown
   # Rodada 01 de 01-lista

   ## Veredito

   - CA-01: atendido | não atendido | parcial
- CA-02: atendido | não atendido | parcial
- CA-03: atendido | não atendido | parcial
- CA-04: atendido | não atendido | parcial

   ## Achados

   <para cada cenário não atendido ou parcial e cada falha dos itens 4 a 7: o esperado, o observado e a evidência da falha, completos o bastante para alguém corrigir sem falar com você. Uma falha dos itens 4 a 7 torna "não atendido" o cenário que ela afeta; se afeta todos, todos.>

   ## Observações de convenção

   <o que não reprova>
   ```

3. **Relatório**, só se todos os cenários ficaram atendidos: rode `python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py report --task 01-lista` e preencha as colunas e seções vazias do `report.md` gerado. 

## Retorno

Três linhas: o veredito por cenário e o caminho do arquivo da rodada.

## Unidade

# 01-lista: Ver a lista das minhas organizações

## Entrega

Quem está logado abre **Organizações** no cabeçalho e vê as organizações de que é membro, com o papel em cada uma, página a página. É a porta de entrada de tudo o que vem depois.

## Cenários

### CA-01: Link de organizações no cabeçalho

```gherkin
Dado que ana@example.com está logada
Quando ela abre a página inicial
Então o cabeçalho tem o link "Organizações", que leva a /organizations
```

### CA-02: Listar as organizações com o papel

```gherkin
Dado que ana@example.com é proprietária da Acme e membro da Globex
Quando ela abre /organizations
Então a página lista "Acme" com o papel "proprietário" e "Globex" com o papel "membro"
E cada nome é um link para /organizations/<id da organização>
```

### CA-03: Paginar a lista de organizações

```gherkin
Dado que ana@example.com é membro de 21 organizações
Quando ela abre /organizations
Então a página lista 20 organizações e o link "Próxima página"
E o link leva a /organizations?cursor=<id da 20ª>, que lista só a 21ª e não tem o link "Próxima página"
```

### CA-04: Nenhuma organização

```gherkin
Dado que carla@example.com não é membro de nenhuma organização
Quando ela abre /organizations
Então a página mostra "Você não é membro de nenhuma organização."
```

## Dependências

Nenhuma.

## Limites da task

- Não toca em `/organizations/[organizationId]`: o link de cada nome só aponta para lá (`02-detalhe`).
- O aviso "Você saiu da `<organização>`" é de `07-sair`; esta task não o cria.


## Contrato

# Contrato de 01-lista

## Expõe

### Página `/organizations`

Fechada (exige sessão). Lê `?cursor=` e pede `GET /api/v1/organizations?limit=20&cursor=<cursor>`. Cada item é um link para `/organizations/<id>`; o link "Próxima página" aparece só com `nextCursor`.

```
GET /organizations                → Acme (proprietário), Globex (membro); sem "Próxima página"
GET /organizations?cursor=0198c0de-0000-7000-8000-000000000020  → a página seguinte
```

### Rótulo dos papéis: `roleLabel(role)`

Em `apps/web/src/features/organizations/organization.ts`, na raiz da feature, para todos os fluxos de `organizations`. Fica na feature `organizations` (uma feature não importa outra: não reusa o de `invitations`).

```ts
roleLabel('owner')  // 'proprietário'
roleLabel('admin')  // 'administrador'
roleLabel('member') // 'membro'
```

### Estado das organizações na API falsa (`apps/web/test/fake-api.ts`)

As memberships de hoje (só a Acme) viram um estado de várias organizações, cada uma com membros. A Acme (`FAKE_ORGANIZATION`) continua existindo no começo, com ana como `owner`, e o aceite de convite e o cadastro a convite continuam pondo o convidado nela. `DELETE /__auth` volta a esse começo.

```ts
interface FakeOrganization {
  id: string;            // UUID
  name: string;
  createdAt: string;     // ISO 8601
  updatedAt: string;
  members: { email: string; role: 'owner' | 'admin' | 'member'; joinedAt: string }[];
}
```

`GET /api/v1/organizations?limit=&cursor=` responde as organizações da conta da sessão, em ordem de `id`, paginadas como a API (`limit` padrão 20, `nextCursor` = `id` da última quando há mais).

Controle para os testes:

```http
POST /__organizations
{ "name": "Globex", "members": [ { "email": "ana@example.com", "role": "member" } ] }

201
{ "id": "0198c0de-0000-7000-8000-0000000000a1" }
```

`joinedAt` é opcional em cada membro (padrão `2026-12-01T12:00:00.000Z`). Os ids gerados crescem na ordem de criação, para que a ordem por `id` seja a de criação. `GET /__auth` continua com `memberships`, agora `{ organizationId, email, role }[]`.

## Consome

Nada de outra task.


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

- A API só se chama do servidor, por um arquivo `*.api.ts` da feature, que recebe o cliente e devolve `ApiAnswer`; quem cria o cliente é o Server Component (`apps/web/AGENTS.md`, Regras do app; `docs/web/reference/arquitetura.md`, A divisão dentro de uma feature).
- Página nasce fechada; o Server Component chama `getCurrentUser()`; 401 da API vai para `endSessionPath()` (`apps/web/AGENTS.md`; `docs/web/how-to/proteger-uma-pagina.md`).
- Componente que lê a API chama `await connection()` e fica dentro de `<Suspense>`; nada de `'use cache'` com cookie ou API (`apps/web/AGENTS.md`).
- `src/app/` só tem os arquivos especiais; a lógica fica em `src/features/organizations/` (`apps/web/AGENTS.md`).
- Feature com fluxos em subpastas; o que os fluxos dividem fica na raiz da feature e não importa de um fluxo; uma feature não importa outra (`docs/web/reference/arquitetura.md`, Fluxos de uma feature; ADR 0022).
- Sem arquivo barril; imports com `@/` (`docs/web/reference/arquitetura.md`).
- Server Component assíncrono separado de uma view síncrona, testada no Vitest com o Testing Library (`docs/web/reference/testes.md`, O que o Vitest não cobre).
- Arquivo de dados testado contra a API falsa em cada resposta que quem o usa distingue (`docs/web/reference/testes.md`, Unidade).
- e2e em série, seletores visíveis, axe em cada página nova (`docs/web/reference/testes.md`, e2e e Acessibilidade).
- A API falsa só importa tipos do `schema.d.ts` e responde com os tipos do schema (`docs/web/reference/testes.md`, API falsa).
- Interface em pt-BR, código em inglês (`apps/web/AGENTS.md`, Projeto).
- Decisões transversais do `breakdown.md` (rótulos, paginação de 20 com `?cursor=`, estrutura da feature).

## Ações ⚠️ previstas

- Mudar uma página que já existe além do link no cabeçalho: nenhuma. O link "Organizações" no `user-menu.tsx` é a exceção já prevista nos Limites.

## Decisões e respostas

- Q-003 (decisao): O repositório guarda as specs de mudança grande em docs/product/specs/ (AGENTS.md, seção Documentação), e a skill as guarda em .mass-spec/. Como o repositório prevalece: a spec é escrita e conduzida em .mass-spec/ e, na fase integrate, o spec.md aprovado é copiado para docs/product/specs/organizations-web/README.md junto com a documentação da entrega. O fluxo de entrega do AGENTS.md (/simplify, /code-review, /documentation-writer e checks) vale para cada task.
- Q-004 (instrucao): Resposta do usuário a Q-003: a spec fica só em .mass-spec/ (versionada); nada vai para docs/product/specs/. O fluxo de entrega do AGENTS.md (/simplify, /code-review, /documentation-writer e checks) continua valendo em cada task.
- Q-013 (pergunta): Destino dos merges das tasks: A, uma branch da spec (spec/001-organizations-web), que vira um PR para o usuário aprovar; B, direto na branch principal. → A: branch da spec, criada a partir da branch atual
- Q-01-001 (decisao): Aceito: .mass-spec/ no .prettierignore. Os arquivos de .mass-spec/ são do CLI (breakdown.json com json.dumps) e quebravam o pnpm lint do repositório em toda branch de task. Fonte: Limites não cobrem a configuração de lint; o arquivo não é código do produto. No merge, se 02-detalhe acrescentar a mesma linha, fica uma.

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
