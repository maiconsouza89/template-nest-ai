# Plano de 07-web-pessoas

## Desenho

O `Person` já existe em `apps/web/src/components/identity/person.tsx`, com uma linha só (a inicial e o email), e todas as telas de pessoas já passam por ele. A task o muda, em vez de criar outro, e leva o nome a quem ainda não usa o componente (o menu da conta, o Início e os dois seletores). A API falsa e o `schema.d.ts` já têm `name` em toda pessoa (`02-api-nome`); nenhuma rota nova é chamada.

**Antes de escrever uma tela, leia o quadro dela pelo MCP do Figma** (arquivo `andaime-ai`; node ids em `.mass-spec/005-conta-redesign/tasks/01-design/report.md`):

| O quê | Quadro | Node id |
|---|---|---|
| A pessoa: com nome, sem nome e excluída | componente `Person` (`state=named\|no-name\|deleted`) | `403:13465` |
| Membros | `organization-members / names / 1440` | `406:14595` |
| "Convidado por" | `organization-invitations / deleted-inviter / 1440` | `406:15504` |
| Menu da conta | `user-menu / named / 1440` e `user-menu / no-name / 1440` | `406:14409`, `406:14502` |
| Início | `home / named / 1440` | `406:14346` |

O `Person` do Figma só está nos dois quadros novos de organização; os quadros antigos de tarefas e de organizações ainda mostram só o email (`report.md` da `01-design`, Desvios). Nas telas sem quadro novo (tarefas, cartões do celular), vale o componente `403:13465` como está nos quadros novos. Os tamanhos, os espaços e as cores do texto saem do quadro, não deste plano.

**`src/components/identity/`** (o contrato da task, `contract.md`, Expõe)

- `person-initials.ts` (novo, sem `'use client'`, para um Server Component também chamar): `personInitials({ name, email })`, pelas regras do `spec.md`, Pessoas no web. Uma palavra, as duas primeiras letras; duas ou mais, a inicial da primeira e a da última; sem nome, as duas primeiras letras do email. Sempre em maiúsculas, por code point e com o nome aparado, como `organizationInitials` em `organization-avatar.tsx`. Exporta também o tipo `PersonAccount = { email: string; name: string | null }` (sai o `id`, que ninguém lê).
- `person-avatar.tsx` (novo): `PersonAvatar({ person, size })`, o `Avatar` redondo com `personInitials`, `aria-hidden`. Serve a quem não pode usar o `Person` inteiro: o botão do menu da conta, onde o texto com tooltip e `tabIndex` ficaria dentro de um botão.
- `person.tsx`: `Person({ person, empty = 'Conta excluída', size = 'default' })`.
  - Com pessoa: o `PersonAvatar` e duas linhas, o nome em cima e o email embaixo, menor. Sem nome, a linha de cima é "Sem nome", na cor do texto secundário.
  - As duas linhas cortam com reticências. Um tooltip só, no bloco das duas linhas, mostra o nome (quando há) e o email inteiros; o bloco continua com `tabIndex={0}` e o tooltip continua abrindo no `main`, como hoje.
  - `person={null}`: só o texto de `empty`, sem avatar e sem email. O padrão passa a ser "Conta excluída"; "Sem responsável" continua vindo de quem chama.
  - `size`: `'default'`, o das linhas de tabela, de cartão e de resumo, e `'lg'`, o do cabeçalho da área da conta (`08-web-perfil`). A task implementa os dois; o `'lg'` segue o cabeçalho do quadro `account-profile / default / 1440` (`403:13467`) e só é usado pela `08`.

**Quem já usa o `Person`**

- `features/organizations/members/member-person.tsx`: passa `{ email, name }` do membro; "(você)" continua ao lado.
- `features/organizations/invite/invitation-table.tsx` e `invitation-cards.tsx`: `<Person person={invitation.invitedBy} />`, que com `null` mostra "Conta excluída".
- `features/tasks/detail/task-summary.tsx`, `list/task-table.tsx` e `list/task-cards.tsx`: nada além de conferir a altura da linha e do cartão com duas linhas, e tirar o `empty="Conta excluída"`, que virou o padrão.

**Quem passa a mostrar o nome**

- `features/auth/user-menu/user-menu.tsx` e `user-menu-button.tsx`: o botão recebe `user?: { email, name }` no lugar de `email`. Mostra o `PersonAvatar`, o nome (ou "Sem nome") e o email embaixo, pelos quadros `406:14409` e `406:14502`. O nome acessível continua começando por "Menu da conta" e passa a dizer o nome e o email; com a barra recolhida, só o avatar. Sem resposta da API, o ícone e "Menu da conta", como hoje.
- `features/home/home-greeting.tsx` e `home-greeting-view.tsx`: a view recebe `name` e escreve "Olá, `<primeira palavra do nome>`!", ou "Olá!" sem nome ou sem resposta da API; o email continua embaixo (quadro `406:14346`).
- Os dois seletores, que não têm quadro (veja Ações ⚠️ previstas, item 1):
  - `components/form/field-select.tsx`: cada item aceita `description?: string`, a segunda linha da opção na lista, menor e na cor secundária. O valor escolhido, no gatilho, mostra o `label` e a `description` na mesma linha. Antes de mexer, consulte a API do `Select` do Base UI no Context7 (`/websites/base-ui_react`) e a skill `shadcn`; `src/components/ui/select.tsx` não muda.
  - `features/tasks/form/assignee-select.tsx` e `form/list-assignable-members.api.ts`: `AssigneeOption` ganha `name`; a opção é `{ label: name ?? 'Sem nome', description: email }`. "Sem responsável" continua sem segunda linha.
  - `features/organizations/transfer/list-transfer-candidates.api.ts` e `transfer-ownership-dialog.tsx`: `TransferCandidate` ganha `name`, com a mesma opção. A ordem, pelo email, e o campo escondido `candidateEmailField` não mudam.

**Testes e2e:** em `apps/web/test/e2e/support.ts`, no fim do arquivo, num bloco da task (`breakdown.md`, Pontos de conflito): `nameAccount(email, name)`, sobre o controle `PATCH /__accounts`, e a opção `invitedBy: null` em `InviteOptions`. As contas da API falsa começam sem nome, então todo e2e que não nomeia ninguém passa a ver "Sem nome" com o email embaixo.

**A dependência da `05-api-exclusao`, por `contract`.** Ao começar, veja se a integração já tem a `05` (`git log` da branch, e `invitedBy` anulável em `apps/web/src/lib/api/schema.d.ts`).

- **Já tem:** use o controle `POST /__invitations` com `"invitedBy": null` dela, e não escreva stub.
- **Ainda não tem:** escreva o stub em `apps/web/test/fake-api.ts`, só no controle `POST /__invitations`: com `"invitedBy": null` no corpo, o convite fica sem quem convidou. Marque o trecho e a linha do comentário do topo com `(07-web-pessoas, stub até a 05-api-exclusao)`. Como o `schema.d.ts` ainda não deixa `invitedBy` ser `null`, o stub usa um cast, com um comentário que diz por quê; o `schema.d.ts` não se edita à mão. As views recebem `invitedBy` pelo tipo do `Person` (`PersonAccount | null`), então já compilam dos dois jeitos.
- **No merge** (`breakdown.md`, Plano de integração, Stub da `07-web-pessoas`): fica o controle da `05`, saem o stub e o cast, e os e2e do CA-30 rodam de novo contra ele.

**Fica para a `integrate`:** `docs/web/reference/componentes.md` (a pessoa, o avatar de duas letras, `PersonAvatar`, o `description` do `FieldSelect`) e `docs/glossario.md`.

## Passos

1. **Ler os cinco quadros da tabela acima pelo MCP do Figma** e anotar, para cada um, os tamanhos do avatar e das duas linhas. Uma diferença que a implementação exija volta ao orquestrador antes de entrar (`spec.md`, Limites).
2. **Aceitação, um teste por cenário, com o ID e `(005-conta-redesign)` no nome.** Escreva os três antes da implementação e rode cada um para vê-lo falhar pelo motivo certo.
   - `CA-27 (005-conta-redesign)`, em `src/components/identity/person-initials.spec.ts`: as quatro pessoas do cenário dão "AN", "AS", "AS" e "BI". Falha porque a função não existe.
   - `CA-29 (005-conta-redesign)`, em `test/e2e/organization-members.e2e-spec.ts`, a 1440px: Ana nomeada "Ana Souza" por `nameAccount`, Bia membro da Acme sem nome. A linha de Ana mostra "Ana Souza" com "ana@example.com" e o avatar "AS"; a de Bia, "Sem nome" com "bia@example.com" e o avatar "BI". Falha porque a linha só tem o email.
   - `CA-30 (005-conta-redesign)`, em `test/e2e/organization-invitations.e2e-spec.ts`: um convite para "eva@example.com" com `invitedBy: null`; a linha dele mostra "Conta excluída" em "Convidado por", sem email de quem convidou. Falha porque o controle ainda não aceita `null` (sem a `05`) ou porque a célula fica vazia.
3. **Os outros e2e do que a task entrega,** também antes da implementação:
   - `home.e2e-spec.ts`: "Olá, Ana!" com o nome "Ana Souza" e "Olá!" sem nome, o email embaixo nos dois.
   - `home.e2e-spec.ts` ou `shell.e2e-spec.ts`: o menu da conta com nome e sem nome.
   - `task-create.e2e-spec.ts` ou `task-edit.e2e-spec.ts`: o campo Responsável com uma pessoa nomeada e uma sem nome.
   - `organization-transfer.e2e-spec.ts`: o seletor do novo proprietário, do mesmo jeito.
   - `tasks-list.e2e-spec.ts`: o autor e o responsável pelo nome.
4. **Unitários e de view:**
   - `person-initials.spec.ts`: além do CA-27, o nome com espaços nas pontas e entre as palavras, de uma letra só, com emoji, e o email sem nome de duas letras.
   - `person.spec.tsx`: com nome, sem nome ("Sem nome" e o email), `null` com o padrão "Conta excluída" e com `empty`, o avatar fora do que é lido, o tooltip com o nome e o email, e o tamanho `lg`.
   - `home-greeting-view.spec.tsx`: a primeira palavra do nome, sem nome e sem resposta.
   - Os testes de view que afirmam o email como a única linha da pessoa (`member-table`, `member-cards`, `invitation-table`, `invitation-cards`, `organization-members-view`, `organization-invitations-view`, `transfer-ownership-card` e os de tarefas) passam a afirmar as duas linhas, com uma pessoa nomeada e uma sem nome. Nenhum afirma menos do que antes.
   - `list-assignable-members.api.spec.ts` e `list-transfer-candidates.api.spec.ts`: o `name` de cada opção.
5. **Implementação, na ordem:** `person-initials.ts`; `person-avatar.tsx`; `person.tsx`; `member-person.tsx` e as views de convites e de tarefas; o stub da API falsa, se a `05` não estiver na integração; `support.ts`; o Início; o menu da conta; o `FieldSelect` e os dois seletores. Ao fim, os passos 2 a 4 passam.
6. **Os e2e que já existiam.** Rode todos; os que afirmam o nome acessível "Menu da conta: `<email>`" (`home.e2e-spec.ts`, `theme.e2e-spec.ts`) ou o texto exato de uma linha de pessoa passam a afirmar o novo. O axe continua sem violação nas páginas de membros, convites, tarefas e com o menu da conta aberto (`shell-a11y`, `organization-a11y`, `tasks-a11y`).
7. **O caso mais largo** (`.mass-spec/context.md`, Lições, "Desenhar e conferir o caso mais largo de cada célula"): um nome de 100 caracteres e um email longo, na tabela a 1440px e no cartão a 390px, cortam com reticências, sem transbordar a célula nem empurrar o menu "⋯". Um e2e de membros afirma isso.
8. **Checks e passos de qualidade** (`.mass-spec/context.md`, Checks e Passos de qualidade), com `E2E_WEB_PORT=3927` e `E2E_FAKE_API_PORT=4927`. Antes dos e2e, apague `apps/web/.next` e force o build (`pnpm exec turbo run build --force`), e grave o código de saída de cada check à parte (Lições, "Os e2e do web exigem o build do commit e as portas livres").

## Convenções

- **As peças da pessoa ficam em `src/components/identity/`** e não importam nenhuma feature; as features as mostram sem se importarem (`docs/web/reference/componentes.md`, Pessoas e organizações; `breakdown.md`, Decisões transversais, "Pessoas no web").
- **O avatar é decorativo** (`aria-hidden`): repete o que está ao lado, e o leitor de tela lê o nome e o email (`docs/web/reference/componentes.md`, Pessoas e organizações).
- **O tooltip abre dentro de um landmark,** pelo `container`, como o `Person` de hoje e o `DropdownMenuContent` (`docs/web/reference/componentes.md`, shadcn/ui).
- **"Sem nome" nunca é trocado pelo email** na linha do nome, e o email aparece sempre embaixo (`spec.md`, Domínio e armadilhas).
- **Nenhum texto novo para um estado que já tem texto:** "Sem nome", "Conta excluída", "Sem responsável" e "Olá!" são os do `spec.md` (`breakdown.md`, Decisões transversais, Textos).
- **Helpers novos no fim de `test/e2e/support.ts`,** num bloco da task (`breakdown.md`, Pontos de conflito).
- **O stub na API falsa** só toca o controle `POST /__invitations` e leva o id da task no comentário (`breakdown.md`, Pontos de conflito e Plano de integração).

## Ações ⚠️ previstas

1. **Os dois seletores sem quadro no Figma** (`spec.md`, Limites, "seguir os frames aprovados"). O `spec.md`, Pessoas no web, pede o nome em cima e o email embaixo no campo Responsável e no seletor de "Transferir a propriedade", mas a `01-design` não desenhou nenhum dos dois com o nome. O plano os faz assim: na lista, cada opção com o nome e, embaixo, o email, menor; no gatilho, o nome e o email da escolha na mesma linha, para duas contas "Sem nome" não ficarem iguais. Fica aprovado com o plano; se o Base UI não permitir a segunda linha sem mudar `src/components/ui/select.tsx`, a task para e pergunta.
2. **Mudança no que as páginas de tarefas e de organizações mostram** (`spec.md`, Limites, "mudar o comportamento das páginas... além do que está em Premissas"): as linhas de pessoa passam de uma para duas linhas em toda tabela, cartão e resumo, o que as Premissas preveem (Pessoas no web). Nenhum outro comportamento dessas páginas muda.
