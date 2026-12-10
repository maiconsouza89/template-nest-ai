# Contrato de 01-organizacao-ativa

## Expõe

### Cookie da organização ativa

`__Host-Http-organization`, com os atributos do cookie da sessão (`HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, sem `Domain`; veja `docs/web/reference/sessao.md`, seção Cookie) e `Max-Age` de 7 dias, o teto da sessão. O valor é o id (UUID) da organização escolhida. Só é escrito numa Server Action ou num Route Handler.

```http
Set-Cookie: __Host-Http-organization=0198c0de-0000-7000-8000-0000000000a1; Path=/; Max-Age=604800; Secure; HttpOnly; SameSite=lax
```

### `readActiveOrganization()`, de `apps/web/src/lib/session/active-organization.ts`

`server-only`. Lê o cookie e `GET /api/v1/organizations` (a primeira página, 20 organizações) com a sessão da requisição, e decide a organização ativa sem escrever cookie, porque roda em Server Components. A regra da organização única vale aqui também: é o que cobre a remoção feita por outra conta, que nenhuma ação desta conta vê. Ninguém mais lê o cookie direto.

| Organizações da conta | Cookie | Resultado |
|---|---|---|
| uma ou mais | id de uma delas | `active`, com ela |
| exatamente uma | ausente, inválido ou de outra organização | `active`, com a única |
| duas ou mais | ausente, inválido ou de outra organização | `choose` |
| nenhuma | qualquer | `none` |
| a API não responde | qualquer | `unavailable` |
| 401 | qualquer | `signed-out` |

```ts
type ActiveOrganization = { id: string; name: string };

type ActiveOrganizationState =
  | { status: 'active'; organization: ActiveOrganization; organizations: ActiveOrganization[] }
  | { status: 'choose'; organizations: ActiveOrganization[] }
  | { status: 'none' }
  | { status: 'unavailable' }
  | { status: 'signed-out' };

await readActiveOrganization();
// ana, membro só da Acme, sem cookie:
// { status: 'active',
//   organization: { id: '0198c0de-0000-7000-8000-000000000010', name: 'Acme' },
//   organizations: [{ id: '0198c0de-0000-7000-8000-000000000010', name: 'Acme' }] }
// ana, membro da Acme e da Globex, sem cookie:
// { status: 'choose', organizations: [{ id: '…0010', name: 'Acme' }, { id: '…00a1', name: 'Globex' }] }
```

### `syncActiveOrganization(preferredId?)`, do mesmo arquivo

Só numa Server Action ou num Route Handler. Grava o cookie sempre que há uma organização a gravar, como pede a decisão do breakdown: lê `GET /api/v1/organizations` e grava `preferredId`, se a conta é membro dela; senão, a ativa atual, se ainda vale; senão, a única organização; senão (várias ou nenhuma), apaga o cookie. Devolve o estado de `readActiveOrganization()` depois da escrita. É o que a criação, o aceite e a saída chamam (`02-acompanhar-mudancas`).

```ts
await syncActiveOrganization('…00a1');     // depois de criar ou aceitar: grava a nova
await syncActiveOrganization();            // depois de sair da ativa: com uma restante, grava; com várias, apaga
await syncActiveOrganization();            // depois de sair de outra que não a ativa: a ativa continua
```

### `resetActiveOrganization()`, do mesmo arquivo

Acrescentada pela `02-acompanhar-mudancas` (onda 2). Só numa Server Action ou num Route Handler. Refaz a escolha sem olhar o cookie que havia, que pode ser de outra sessão: lê `GET /api/v1/organizations`; com uma organização só, grava-a; com várias ou nenhuma, apaga o cookie. Devolve o estado depois da escrita. Quando a API não responde, o cookie fica como estava. É o que o login chama: a organização ativa é trocada a cada login (`spec.md`, Premissas, Organização ativa).

```ts
await resetActiveOrganization();           // depois do login: com uma só, grava a única; com várias, apaga (o modal abre)
```

### `writeActiveOrganization(id)` e `deleteActiveOrganization()`, do mesmo arquivo

Gravam e apagam o cookie, só numa Server Action ou num Route Handler. `writeActiveOrganization` não chama a API: quem a usa já sabe que a conta é membro.

```ts
await writeActiveOrganization('0198c0de-0000-7000-8000-0000000000a1');
await deleteActiveOrganization(); // regrava com Max-Age=0, como a sessão
```

### `chooseOrganizationAction`, de `apps/web/src/features/active-organization/actions.ts`

Server Action do modal, reusada pelo menu de troca. Lê `organizationId` do `FormData`; grava o cookie só se o id está entre as organizações da conta (`readActiveOrganization()`); senão não grava nada. Depois renderiza a página de novo (`refresh()`), ou redireciona para `redirectTo`, quando o campo vem e é um caminho do próprio web.

```ts
const form = new FormData();
form.set('organizationId', '0198c0de-0000-7000-8000-0000000000a1');
form.set('redirectTo', '/tasks'); // opcional
await chooseOrganizationAction(form);
```

### O cabeçalho

Para o e2e: o nome da organização ativa fica no `banner`, num botão com o nome acessível "Organização ativa: <nome>" e o texto `<nome>`. O modal é um `dialog` com o nome acessível "Escolha a organização" e um botão por organização, com o nome dela. O link **Tarefas** fica no `nav` "Conta", entre **Organizações** e **Conta**.

```ts
await expect(header(page).getByRole('button', { name: 'Organização ativa: Acme' })).toHaveText('Acme');
await page.getByRole('dialog', { name: 'Escolha a organização' }).getByRole('button', { name: 'Globex' }).click();
await expect(header(page).getByRole('link', { name: 'Tarefas' })).toHaveAttribute('href', '/tasks');
```

### Portas dos e2e, em `apps/web/playwright.config.ts`

O web e a API falsa dos e2e leem as portas de `E2E_WEB_PORT` e `E2E_FAKE_API_PORT`, com 3901 e 4901 como padrão. O resto da configuração fica igual.

```bash
E2E_WEB_PORT=3911 E2E_FAKE_API_PORT=4911 pnpm --filter web test:e2e
pnpm --filter web test:e2e   # 3901 e 4901, como hoje e no CI
```

## Consome

Nada de outra task. Usa `GET /api/v1/organizations`, que a API e a API falsa já respondem.
