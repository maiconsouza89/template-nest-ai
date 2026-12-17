# Autorização

Referência de como a aplicação decide se o usuário autenticado pode chamar uma rota. A autorização usa o pacote `@nestjs/authorization`; o porquê está no [ADR 0023](../../adr/0023-guardar-a-sessao-do-navegador-no-banco-da-api.md), que mantém a escolha dos pacotes do [ADR 0009](../../adr/0009-autenticar-com-os-pacotes-do-nest-jwt-bearer-e-refresh-rotativo-no-banco.md). Quem é o usuário é assunto de [Autenticação](autenticacao.md).

## Negada por padrão

O `AuthorizationModule`, registrado no `AppModule` depois do `AuthenticationModule`, instala um segundo guard global. Ele roda depois do guard de autenticação e exige que toda rota declare quem pode chamá-la:

| Declaração | Quem passa |
|---|---|
| `@Public()` | Qualquer um, com ou sem token. |
| `@Can.Anyone()` | Qualquer usuário autenticado. |
| `@Can(Policy, 'habilidade')` | O usuário para quem a habilidade da policy devolve `true`. |
| Nenhuma | Ninguém: 401 sem token e 403 com token. |

- A declaração vale no método ou no controller. No controller, aplica-se a todos os métodos; `@Can.Anyone()` ou `@Public()` num método substitui a do controller.
- Uma policy só existe onde há regra: uma rota que toda conta autenticada pode chamar leva `@Can.Anyone()`.
- Mais de um `@Can()` na mesma rota: todos precisam permitir.
- Ao subir, a aplicação registra no log as rotas sem declaração: `AuthorizationGuard denies every call to ...`.
- A ordem dos dois módulos no `AppModule` importa: com o `AuthorizationModule` antes, a aplicação não sobe.

## Rotas e quem pode chamá-las

| Rota | Declaração |
|---|---|
| `POST /auth/register`, `POST /auth/login`, `POST /auth/email/verify`, `POST /auth/password/forgot`, `POST /auth/password/reset` | `@Public()` |
| `POST /auth/logout`, `POST /auth/email/verification` | `@Can.Anyone()` |
| `GET /users/me`, `PATCH /users/me` | `@Can.Anyone()` |
| `POST /users/me/password`, as três rotas de `/users/me/sessions`, `GET /users/me/deletion` e `DELETE /users/me` | `@Can.Anyone()`: são da própria conta, com o email verificado ou não. Veja [Conta](conta.md). |
| `GET /users` | `@Can(UsersPolicy, 'list')`: só `admin` |
| `POST`, `GET /organizations/:organizationId/tasks`, e `GET`, `PATCH`, `DELETE /organizations/:organizationId/tasks/:id` | `@Can.Anyone()`, no controller: toda conta autenticada; o service atende só membros da organização, de qualquer papel. O controller também exige email verificado; veja [Tarefas](tarefas.md#quem-pode-chamar). |
| `POST` e `GET /organizations`, as onze rotas de `/organizations/:organizationId` e `POST /organizations/invitations/accept` | `@Can.Anyone()`, no controller. O service confere o vínculo e as habilidades da `OrganizationsPolicy`; veja [Recursos de uma organização](#recursos-de-uma-organização). |
| `GET /health`, `GET /ready` | `@Public()` |

## Policies

Uma policy é uma classe `*.policy.ts` da feature, marcada com `@Policy()` e registrada nos `providers` do módulo da feature. Cada método é uma habilidade: recebe o usuário como primeiro parâmetro e devolve `boolean` (ou `Promise<boolean>`). Só o valor `true` permite.

```ts
// apps/api/src/users/users.policy.ts
@Policy()
export class UsersPolicy {
  list(user: UserAccount | null): boolean {
    return user?.role === 'admin';
  }
}
```

- Uma habilidade usada em `@Can()` aceita `null` no usuário: é o que ela recebe numa rota em que o token é opcional.
- `@Can()` é conferido pelo compilador: uma habilidade que não existe na policy não compila.
- O papel vem do usuário carregado do banco na requisição, nunca do token: promover ou rebaixar uma conta vale na requisição seguinte.
- A policy é privada da feature; outra feature não a importa. Veja [Regras de arquitetura](arquitetura.md#fronteiras).

| Policy | Habilidade | Permite |
|---|---|---|
| `UsersPolicy` | `list` | Usuário com o papel `admin`. |
| `OrganizationsPolicy` | `rename` | Membro com o papel na organização `owner` ou `admin`. |
| `OrganizationsPolicy` | `changeMemberRole` | Membro com o papel na organização `owner`. |
| `OrganizationsPolicy` | `removeMember` | `owner`, para qualquer membro; `admin`, para um membro com o papel `member`. |
| `OrganizationsPolicy` | `invite` | `owner`, convidando como `admin` ou `member`; `admin`, só como `member`. |
| `OrganizationsPolicy` | `manageInvitations` | Membro com o papel na organização `owner` ou `admin`: listar e cancelar convites. |
| `OrganizationsPolicy` | `transferOwnership` | Membro com o papel na organização `owner`: passar a propriedade a outro membro. |
| `OrganizationsPolicy` | `delete` | Membro com o papel na organização `owner`: excluir a organização. |

### Recursos com dono

A policy decide quem pode chamar a rota, não quais registros a conta alcança. Num recurso com dono (uma coluna `owner_id` para `users.id`), o limite está nas queries do repositório, todas filtradas pelo dono: o registro de outra conta responde 404, como se não existisse.

- Uma rota assim usa `@Can.Anyone()`, sem policy: não há regra de papel a declarar. O service não lê um registro para conferir o dono depois.
- Nenhuma policy tem `before()` que libere o `admin`: um administrador não alcança os registros de outra conta.

### Recursos de uma organização

Nas rotas de `/organizations`, quem pode o quê depende do papel na organização, que só se conhece depois de ler o vínculo de quem chama. A conferência fica no service, não na rota:

1. O controller declara `@Can.Anyone()`.
2. O service carrega o vínculo de quem chama. Sem vínculo, 404 `organization_not_found`, igual a uma organização que não existe.
3. O service chama `AuthorizationService.authorize(OrganizationsPolicy, 'habilidade', user, membership, ...)`. Negada, a chamada lança `AuthorizationError`, que sai do handler como 403 `forbidden`.

```ts
// apps/api/src/organizations/organizations.service.ts
const membership = await this.membership(user.id, organizationId); // 404 primeiro
await this.authorization.authorize(OrganizationsPolicy, 'rename', user, membership); // depois 403
```

- O papel do sistema não conta: as habilidades olham só `membership.role`, e um `admin` do sistema que não é membro recebe 404.
- Uma habilidade usada só pelo service recebe o usuário sem `null`, e os registros que o service carregou como argumentos seguintes.
- Os papéis e a ordem das respostas estão em [Organizações](organizacoes.md#quem-pode-chamar).

Num recurso que pertence a uma organização, como as tarefas, os dados ficam em outra feature. O service dela chama `OrganizationsService.membership(userId, organizationId)`, que rejeita com o mesmo 404 `organization_not_found`, e o repositório filtra toda query pela organização: o registro de outra organização responde 404. Quando todo membro pode tudo, como nas tarefas, não há policy; uma regra por papel passa o vínculo devolvido a uma policy da feature, como no passo 3.

## Respostas

Seguem o formato de [Erros](pipeline-http.md#erros).

| Situação | Status | `type` |
|---|---|---|
| Sem token, ou com token inválido | 401 | Os de [Autenticação](autenticacao.md#respostas-401) |
| Autenticado, e a policy nega | 403 | `/problems/forbidden` |
| Autenticado, e a rota não declara nada | 403 | `/problems/forbidden` |

A resposta 403 não diz qual policy negou.

Entre os dois guards roda o do [limite de requisições](pipeline-http.md#limite-de-requisições): uma requisição negada com 403 conta para o limite do usuário.

Os dois guards rodam antes da validação de entrada: uma query inválida de quem não pode chamar a rota recebe 403, e não 400.

## Nos testes

- Uma policy é uma classe comum: o teste unitário chama a habilidade direto (`new UsersPolicy().list(user)`), como em `apps/api/src/users/users.policy.spec.ts` e `apps/api/src/organizations/organizations.policy.spec.ts`.
- Nos testes e2e, cada regra tem um caso permitido e um negado, como em `apps/api/test/users.e2e-spec.ts` e `apps/api/test/organizations.e2e-spec.ts`.
- Um controller declarado dentro de um teste e2e que importa o `AppModule` também precisa de uma declaração em cada rota.

## Arquivos

| Arquivo | Papel |
|---|---|
| `apps/api/src/app.module.ts` | Registra o `AuthorizationModule`, depois do `AuthenticationModule`. |
| `apps/api/src/users/users.policy.ts` | `UsersPolicy`. |
| `apps/api/src/organizations/organizations.policy.ts` | `OrganizationsPolicy`, conferida em `apps/api/src/organizations/organizations.service.ts`. |

Para proteger uma rota passo a passo, veja [Restringir uma rota com uma policy](../how-to/restringir-rota-com-policy.md).
