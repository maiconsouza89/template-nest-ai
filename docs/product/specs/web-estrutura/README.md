# Estrutura do web

Spec aprovada em 2026-12-08. Reorganiza `apps/web/src/` sem mudar nada que o usuário vê. O ponto principal é dividir `features/auth/`, que guarda sete fluxos num `actions.ts` de 595 linhas, e juntar num lugar só os caminhos e avisos que hoje estão em dois. É entregue em quatro pull requests, e o primeiro leva esta spec.

**Base:** uma sessão de perguntas com o mantenedor em 2026-12-08, apoiada nas fontes listadas em [Fontes](#fontes). O porquê da forma geral está no [ADR 0022](../../../adr/0022-organizar-o-web-por-feature-de-dominio-com-fluxos-isolados.md).

## Objetivo

Ao fim do quarto passo:

- cada fluxo de `auth` tem uma pasta própria, com as Server Actions dele num `actions.ts` próprio, e o lint reprova um fluxo que importa outro;
- o que não conhece o domínio (campos e alertas de formulário, o estado de um formulário) está em `components/` e `lib/`, pronto para a próxima feature;
- todo caminho com aviso (`?notice=`) ou com token está em `lib/navigation.ts`;
- toda chamada à API de uma feature está numa função sem React nem Next, que recebe o `ApiClient` e tem teste no Vitest;
- as páginas de conta dividem um layout, no route group `(auth)`.

## Escopo

**Fica idêntico:** as URLs, os textos, o comportamento com e sem JavaScript, os redirecionamentos e os cookies. Os e2e de `apps/web/test/e2e/` passam **sem nenhuma alteração** em cada passo, e essa é a prova de que nada mudou para o usuário.

**Pode mudar:** os imports, o DOM do invólucro das páginas de conta (passo 4) e as regras do dependency-cruiser. Podem entrar testes de unidade novos.

**Fora:** correção de bug, mudança de texto, componente novo do shadcn/ui e o `signUp()` interno virar `register` além do nome do arquivo. Um bug encontrado no caminho vira issue.

## Vocabulário

Entra no [glossário](../../../glossario.md) no passo 2, quando as pastas existirem.

- **Fluxo**: caminho do usuário com começo e fim, como o login, o cadastro, a verificação de email ou a redefinição de senha. No web, uma feature com dois ou mais fluxos com Server Actions próprias tem uma subpasta para cada um (`features/auth/login/`), que não importa as irmãs; o que os fluxos dividem fica na raiz da feature. _Não confundir_ com **Fatia**, a entrega que leva um fluxo do começo ao fim, nem com **Feature**, que agrupa os fluxos de um domínio.

## Decisões

| # | Decisão | Por quê |
|---|---|---|
| 1 | O código fica fora de `app/`, em features por domínio que espelham a API. O sentido dos imports continua `app` → `features` → `components`/`lib`, sem barrels | É a estratégia que o Next chama de "projeto fora de `app`" e a do bulletproof-react. As alternativas estão no ADR 0022 |
| 2 | Uma feature com dois ou mais fluxos com Server Actions próprias tem uma subpasta por fluxo. Hoje só `auth` tem: `login/`, `register/`, `email-verification/`, `password-reset/` e `user-menu/` | O critério nasce do problema, o `actions.ts` que acumulava fluxos, e se confere olhando o código. `invitations` tem um fluxo só e fica plana |
| 3 | Um fluxo não importa outro. O que dois fluxos dividem fica num arquivo na raiz da feature, sem pasta `shared/` | É a regra que já vale entre features, um nível abaixo. Uma pasta `shared/` tende a virar `utils/` |
| 4 | O que não conhece o domínio vai para `components/` ou `lib/` desde o primeiro uso. Substitui "vai para `components/` quando a segunda feature precisar" | É um template: a próxima feature precisa de formulário no primeiro dia e não pode importar de `auth/` |
| 5 | Todo caminho com aviso ou com token que uma feature monta fica em `lib/navigation.ts`, ordenado pela página de destino. Um link simples (`'/login'`) continua escrito no lugar | Os avisos de `/account` vêm de duas features. Juntos, mostram o que cada página precisa saber mostrar |
| 6 | `lib/session/` fica onde está, como a exceção documentada de `lib/` que chama a API. `safe-next.ts` fica nela | O exemplo de autenticação do Next põe a sessão e a DAL em `lib/`. Uma camada `entities/` teria hoje um único morador |
| 7 | A Server Action fica fina: lê o `FormData`, valida, chama a função de dados, monta o estado do formulário e redireciona. A função de dados recebe o `ApiClient`, chama a API e devolve um resultado simples, sem React, Next nem `FormData`. Quem cria o cliente é a ação ou o Server Component | É o padrão de `get-health.ts` levado às mutações, e o que a doc do Next chama de DAL para mutações. Testa no Vitest o que a API responde em cada caso |
| 8 | Os arquivos têm o nome completo (`login/login-form.tsx`). Só o `actions.ts` fica curto | Nomes únicos no app mantêm abas, busca, stack traces e a leitura de um agente sem ambiguidade |
| 9 | As páginas de conta ficam no route group `(auth)`, com um `layout.tsx` que dá o invólucro estreito. `/`, `/health`, `/account` e `session/refresh` ficam fora | É o uso que a doc do Next dá aos route groups. O grupo não substitui a lista de rotas públicas de `route-access.ts`: o proxy não vê grupos |
| 10 | `/account` continua compondo três features, e `account` continua uma feature | É a composição na página que a regra exige |

## Estrutura

```text
src/
  app/
    (auth)/
      layout.tsx                 o invólucro estreito das páginas de conta
      login/  register/  register/invitation/  forgot-password/
      reset-password/  verify-email/  accept-invitation/
    account/  health/  session/refresh/
    layout.tsx  page.tsx  error.tsx  not-found.tsx  globals.css  favicon.ico
  features/
    auth/
      account-fields.ts          EMAIL_MESSAGES, NEW_PASSWORD_LIMITS, NEW_PASSWORD_MESSAGES, o schema do email
      link-request-problems.ts   LINK_REQUEST_PROBLEMS e isRefusedLinkToken()
      login/
      register/
      email-verification/
      password-reset/
      user-menu/
    invitations/                 plana
    account/
    health/
  components/
    ui/                          shadcn/ui, como hoje
    form/                        form-field, form-alert, next-input
  lib/
    api/  env.ts  search-params.ts  session/
    form/                        form-state, use-field-checks, form-data
    navigation.ts
  instrumentation.ts  proxy.ts
```

## Para onde vai cada arquivo

Só os que mudam. Os nomes dos arquivos de dados novos são sugestões, e o pull request do passo 3 os fixa.

**De `features/auth/` para o compartilhado (passo 1)**

| Hoje | Depois |
|---|---|
| `form-field.tsx`, `form-alert.tsx`, `next-input.tsx` | `components/form/` |
| `form-state.ts`, sem `EMAIL_MESSAGES` e `NEW_PASSWORD_*` | `lib/form/form-state.ts` |
| `use-field-checks.ts` | `lib/form/use-field-checks.ts` |
| `lib/form-data.ts` | `lib/form/form-data.ts` |
| `notices.ts` e `lib/invitation-paths.ts` | `lib/navigation.ts` |

**Dentro de `features/auth/` (passos 2 e 3)**

| Hoje | Depois |
|---|---|
| `EMAIL_MESSAGES`, `NEW_PASSWORD_*` (de `form-state.ts`) e `emailSchema` (de `actions.ts`) | `account-fields.ts` |
| `LINK_REQUEST_PROBLEMS` (de `problem-messages.ts`) e `isRefusedLinkToken` (de `actions.ts`) | `link-request-problems.ts` |
| `login-form.tsx`, `login-form-state.ts`, `login-notice.tsx`, `email-from-query.tsx`, `LOGIN_PROBLEMS`, `login()` | `login/`. Dados: `login/request-tokens.ts` |
| `register-form.tsx`, `invitation-register-form.tsx`, `register-form-state.ts`, `REGISTER_PROBLEMS`, `INVITATION_REGISTER_PROBLEMS`, `register()`, `registerFromInvitation()` | `register/`. Dados: `register/create-account.ts` e `register/find-only-organization.ts` |
| `verify-email.tsx`, `verify-email-form.tsx`, `resend-email-verification.tsx`, `email-verification-status.tsx`, `email-verification-state.ts`, `verifyEmail()`, `resendEmailVerification()` | `email-verification/`. Dados: `email-verification/confirm-email.ts`, `email-verification/request-email-verification.ts` e `email-verification/read-email-verified.ts` |
| `forgot-password-form.tsx`, `reset-password.tsx`, `reset-password-form.tsx`, `password-reset-form-state.ts`, `requestPasswordReset()`, `resetPassword()` | `password-reset/`. Dados: `password-reset/send-reset-link.ts` e `password-reset/set-new-password.ts` |
| `user-menu.tsx`, `session-renewer.tsx`, `logout()`, `renew()` | `user-menu/` |
| `problem-messages.spec.ts` | um spec por arquivo de mensagens que ele cobre |

Cada arquivo de dados declara o próprio timeout, como `get-health.ts`.

**`features/invitations/` (passo 3)**

| Hoje | Depois |
|---|---|
| A chamada de `acceptInvitation()` em `actions.ts` | `join-organization.ts`, e a ação fica fina |
| `preview-invitation.ts`, que cria o cliente sozinho | Recebe o `ApiClient`, como `getHealth()`. Quem o chama cria o cliente |

**`app/` (passo 4):** as sete páginas de conta entram em `(auth)/`, sem o `mx-auto max-w-sm` do `Card`, que passa para o `layout.tsx`.

## Regras do dependency-cruiser

| Regra | Mudança | Passo |
|---|---|---|
| `flow-not-to-flow` | Nova. Um arquivo de `src/features/<feature>/<fluxo>/` não importa de outra subpasta de `src/features/<feature>/` | 2 |
| `feature-root-not-to-flow` | Nova. Um arquivo na raiz de uma feature não importa de um fluxo dela: o compartilhado não depende de quem o usa | 2 |
| `api-client-only-in-features` | Sem mudança no que permite. Os comentários passam a citar `lib/navigation.ts` e os arquivos de dados | 3 |
| As demais | Sem mudança | |

As duas regras novas usam os grupos de captura do dependency-cruiser (`$1`, `$2`), como `feature-not-to-feature` já usa `$1`. O passo 2 confere na doc da versão instalada se a captura de dois grupos funciona do jeito esperado.

## Passos

Um pull request por passo, nesta ordem. Cada passo termina com os checks do `AGENTS.md` passando e os e2e sem alteração.

| # | Passo | Decisões | Documentos |
|---|---|---|---|
| 1 | **Compartilhado:** `components/form/`, `lib/form/` e `lib/navigation.ts`. Leva esta spec e o ADR 0022 | 4, 5 | `arquitetura.md` (pastas e a regra do compartilhado), `componentes.md` |
| 2 | **Fluxos de `auth`:** as subpastas, os arquivos da raiz, o `actions.ts` dividido por fluxo (ainda chamando a API direto) e as duas regras novas | 2, 3, 8 | `arquitetura.md` (fluxos e regras), `paginas-de-conta.md`, glossário (**Fluxo**) |
| 3 | **Ações finas:** os arquivos de dados de `auth` e `invitations`, com os testes de unidade contra a API falsa | 7 | `arquitetura.md` (a divisão dentro de uma feature), `chamar-uma-rota-da-api.md`, `cliente-da-api.md`, `testes.md` |
| 4 | **`(auth)/`:** o route group e o layout | 9 | `criar-uma-pagina.md`, `proteger-uma-pagina.md`, `paginas-de-conta.md`, `sessao.md` |

Todo passo também atualiza:
- as "Regras do app" de `apps/web/AGENTS.md` que citam um caminho que mudou;
- o `CHANGELOG`.

As specs de `docs/product/specs/web-autenticacao/` não são atualizadas: registram a decisão do momento delas.

## Pendências

- **Como reconhecer um arquivo de dados.** A decisão 7 é uma convenção, e o lint não a verifica: nada impede um arquivo de dados de importar `next/navigation`. Para verificar, os arquivos de dados precisam de um sufixo, como `login/request-tokens.api.ts`, e entra uma regra que proíbe `react`, `next` e `lib/session` neles. A decidir no passo 3: sufixo com regra, ou convenção sem regra.

## Fontes

Consultadas em 2026-12-08.

- [Project structure](https://nextjs.org/docs/app/getting-started/project-structure), Next.js: as três estratégias, os route groups e as pastas privadas.
- [Data security](https://nextjs.org/docs/app/guides/data-security) e [Authentication](https://nextjs.org/docs/app/guides/authentication), Next.js, lidas na cópia empacotada com o `next` 16.5.1: a Data Access Layer, as Server Actions finas e o exemplo com `app/lib/session.ts` e `app/lib/dal.ts`.
- [Project structure](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md), bulletproof-react: features por domínio, composição na aplicação e sem barrels.
- [Layers](https://feature-sliced.design/docs/reference/layers) e [Usage with Next.js](https://feature-sliced.design/docs/guides/tech/with-nextjs), Feature-Sliced Design 2.1: slices isoladas, `shared` sem domínio e a camada `entities`.
- [Next.js project structure for full-stack apps](https://www.groovyweb.co/blog/nextjs-project-structure-full-stack), Groovy Web: o layout por tipo de arquivo.
