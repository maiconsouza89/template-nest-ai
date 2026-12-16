# Plano de 06-web-cadastro

## Desenho

Tudo em `apps/web/`. Nenhuma rota, página ou chamada à API nova: mudam os dois formulários de `src/features/auth/register/`, as ações deles e os e2e.

**Antes de escrever a tela**, leia pelo MCP do Figma (arquivo andaime-ai, `fileKey` `8SjHWJkycDnfMhSkUfLpI2`) os quadros da tabela quadro → node id de `tasks/01-design/report.md`: `register / default / 1440` (`406:14177`), `register / invalid / 1440` (`406:14215`), `register-invitation / default / 1440` (`406:14268`) e `register / default / 390` (`407:2035`). Um desvio do quadro volta ao orquestrador (`spec.md`, Limites).

**O campo Nome, uma vez para os dois formulários**

- `src/features/auth/account-fields.ts`: `NAME_LIMITS = { maxLength: 100 }` e `NAME_MESSAGES = { missing: 'Informe o seu nome', invalid: 'Use um nome de 1 a 100 caracteres' }`, ao lado das do email e da senha. A regra é a da API (`tasks/02-api-nome/contract.md`); o `invalid` é o texto que o nome da organização já usa (`docs/web/reference/paginas-de-conta.md`, Cadastro).
- `src/features/auth/register/register-form-state.ts`:
  - `REGISTER_FIELDS` passa a `['name', 'email', 'password']`, a ordem da tela; sai `organizationName` do tipo, de `REGISTER_LABELS` (entra `name: 'Nome'`), de `REGISTER_LIMITS` e de `REGISTER_MESSAGES`.
  - `RegisterFormState` e `INITIAL_REGISTER_STATE` guardam `{ name, email }`.
  - `INVITATION_REGISTER_FIELDS` passa a `['name', 'email', 'password']`; `InvitationRegisterFormState` guarda `{ name }`, para o nome voltar preenchido depois de uma recusa do servidor.

**As ações** (`src/features/auth/register/actions.ts`)

- `registerSchema`: sai `organizationName`, entra `name`, só com `min(1, NAME_MESSAGES.missing)`, sem aparar. Vale o que o comentário do schema já diz: a ação só confere a forma, e o nome só de espaços ou longo demais chega à API, cujo 400 em `name` vira o erro do campo (`refusedSignUp` já faz isso pelos `fields`).
- `register`: `values` com `name` e `email`; o body é o `parsed.data`, sem `organizationName`. Sai o bloco `Provisional until 06-web-cadastro`.
- `registerFromInvitation`: `values` com `name` nos retornos de erro; o body é o `parsed.data`. Sai o outro bloco provisório.
- `create-account.api.ts` não muda de forma: `SignUpBody` vem do `schema.d.ts`, que já tem `name` obrigatório e `organizationName` opcional.

**Os formulários**

- `register-form.tsx`: o `FormField` do Nome primeiro (`autoComplete="name"`, `NAME_LIMITS`, `defaultValue={state.values.name}`), depois Email e Senha; sai o campo "Nome da organização" e a descrição dele.
- `invitation-register-form.tsx`: Nome, depois o email fixo do convite e a Senha; o comentário do componente passa a citar o nome.
- A descrição da página (`src/app/(auth)/register/page.tsx`) e os demais textos ficam como estão, salvo o que o quadro mostrar diferente; nesse caso, vale Textos em `breakdown.md`, Decisões transversais.

**API falsa e os e2e que dependem dela**

Hoje o cadastro pelo formulário manda `organizationName`, e a API falsa, nesse caso, não cria organização: sete testes usam `signUp(page)` para ter uma conta sem nenhuma (`grep -rn "The plain sign-up of the fake API makes no organization" apps/web/test/e2e`). Com o formulário sem o campo, todo cadastro passa a nascer com "Minha organização", o que o CA-22 exige e esses testes não esperam.

- `test/fake-api.ts`, no `POST /api/v1/auth/register`: a exceção some, e a API falsa passa a fazer o que a real faz, a organização com o `organizationName` enviado ou "Minha organização". O comentário do bloco e a linha do topo ganham `(06-web-cadastro)`; nenhum outro bloco muda (`breakdown.md`, Pontos de conflito).
- `test/e2e/support.ts`:
  - `fillSignUp` troca `organization` por `name` (padrão `'Carla Dias'`) e preenche Nome, Email e Senha; sai o localizador `organizationName`, entra `accountName` (o campo "Nome").
  - No fim do arquivo, um bloco `// 06-web-cadastro` com `signUpWithoutOrganization(page, account?)`: `signUp`, depois tira a conta da "Minha organização" dela com os controles que já existem (`readAuth().memberships` dá o id, `dropMember` tira) e recarrega `/account`. Os sete testes passam a chamá-lo, sem mudar o que afirmam. Se o cookie da organização ativa atrapalhar algum deles, o implementador pode trocar o miolo do helper por um controle novo da API falsa que cria a conta sem organização, com a linha `(06-web-cadastro)` no topo; o que os testes afirmam não muda nos dois caminhos.

**Fica para a `integrate`:** `docs/web/reference/paginas-de-conta.md`, seções Cadastro e Cadastro a convite (a tabela de campos, "Email e nome da organização continuam preenchidos", "com `invitationToken` no lugar de `organizationName`"), e `docs/web/reference/testes.md` (API falsa).

## Passos

1. **Aceitação, um teste por cenário, com o ID e o sufixo no nome**, escritos antes da tela e vistos falhar:
   - `test/e2e/sign-up.e2e-spec.ts`: `CA-22 (005-conta-redesign)`. Em `/register`, não há o campo "Nome da organização"; preenche Nome com "Ana Souza", o email e a senha, clica em **Criar conta**; a URL é `/account` e o seletor de organização mostra "Minha organização" (o localizador do seletor já existe em `support.ts`). O menu da conta, ou o que a tela mostrar da conta nesta onda, e `readAuth()` confirmam a conta criada; a API falsa não guarda o body das chamadas, então o nome da organização no seletor é a prova de que `organizationName` não foi enviado.
   - `test/e2e/sign-up-from-invitation.e2e-spec.ts`: `CA-23 (005-conta-redesign)`. No cadastro do convite para `eva@example.com` (pela URL `/register?invitation=<token>`, o `invitationRegisterPath` do `support.ts`), há os campos "Nome" e "Senha" e o email fixo, não editável; enviar sem o nome mostra "Informe o seu nome" no campo, sem chamada ao cadastro.

   Ao fim: o CA-22 falha porque o campo "Nome" não existe, e o CA-23, pelo mesmo motivo. Rode só esses dois e confira a mensagem da falha antes de seguir.
2. **Os outros e2e do cadastro**, ainda antes da implementação:
   - `sign-up.e2e-spec.ts`: o 409 mantém Nome e Email preenchidos e a senha vazia; a lista de campos inválidos traz "Nome: Informe o seu nome" no lugar do nome da organização; sem JavaScript, o nome só de espaços vira o erro do campo "Nome" ("Use um nome de 1 a 100 caracteres"), com o link no alerta e uma chamada à API. Os três testes de acessibilidade continuam, agora com o campo novo.
   - `sign-up-from-invitation.e2e-spec.ts`: os testes que criam a conta preenchem o Nome; o que confere `organizationName(page)` passa a conferir pelo rótulo "Nome da organização" direto; depois de uma recusa do servidor, o Nome volta preenchido.
3. **Unitários** (`pnpm --filter web test`): `create-account.api.spec.ts` com o body novo (`name`, sem `organizationName`); o que mais cite `organizationName` do cadastro em `src/features/auth/` (`grep -rn organizationName apps/web/src/features/auth`).
4. **Implementação, na ordem:** `account-fields.ts`; `register-form-state.ts`; `actions.ts`; os dois formulários. Ao fim: `pnpm lint` passa e não sobra `Provisional until 06-web-cadastro` em `apps/web/`.
5. **API falsa e `support.ts`**, como no Desenho; os sete testes da conta sem organização passam a usar `signUpWithoutOrganization`, e o comentário "The plain sign-up of the fake API makes no organization" some deles.
6. **Os e2e, todos**, com `E2E_WEB_PORT=3926 E2E_FAKE_API_PORT=4926` (`breakdown.md`, Recursos isolados), as portas livres, depois de apagar `apps/web/.next` e forçar o build (`.mass-spec/context.md`, Lições). Ao fim: os passos 1 e 2 passam e nenhum outro e2e quebra. Um e2e que mudou de resultado por causa da "Minha organização" (por exemplo, um que conta as organizações de quem se cadastrou) é ajustado no dado de entrada, não no que afirma; se a afirmação precisar mudar, pare e pergunte.
7. Checks e passos de qualidade (`.mass-spec/context.md`, Checks e Passos de qualidade).

## Convenções

- **Mensagens e limites de um campo num arquivo sem Zod.** O que o formulário importa no navegador fica em `account-fields.ts` e em `register-form-state.ts`; o schema, só na Server Action (`apps/web/src/features/auth/account-schemas.ts`, comentário do topo).
- **A ação confere a forma, a API confere a regra.** O nome só de espaços ou longo demais não é barrado no web: o 400 da API vira o erro do campo (`docs/web/reference/paginas-de-conta.md`, Cadastro).
- **Helper novo de e2e no fim do `support.ts`, num bloco da task** (`breakdown.md`, Pontos de conflito).
- **Formulário:** a skill `shadcn` e `docs/web/reference/componentes.md` antes de mexer nos campos (`apps/web/AGENTS.md`, Fontes de consulta e Regras do app).

## Ações ⚠️ previstas

Nenhuma. A mudança na API falsa não é rota da API real, e nenhuma dependência entra.
