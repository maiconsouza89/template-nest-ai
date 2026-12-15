# Plano de 06-paginas-de-autenticacao

Os caminhos são relativos a `apps/web/`.

## Desenho

### Design de referência

Frames aprovados no Figma `andaime-ai` (fileKey `8SjHWJkycDnfMhSkUfLpI2`). Leia com o MCP do Figma, só para leitura. Não edite o arquivo. Cada frame `/ 1440` da página **Telas no computador** (`22:5`) tem o par `/ 390` na página **Telas no celular** (`22:6`), nas seções de mesmo nome; os estados que a tabela não lista (`invalid`, `submitting`, `failed` e os demais) estão nas mesmas seções.

| Página | Frame `/ 1440` | Frame `/ 390` |
|---|---|---|
| `/login` | `login / 1440` (`155:7`); com aviso, `login / registered / 1440` (`209:710`) | `157:6` |
| `/register` | `register / 1440` (`156:21`) | `157:44` |
| `/forgot-password` | `forgot-password / 1440` (`156:54`); enviado, `338:1840` | `157:73` |
| `/reset-password` | `reset-password / 1440` (`156:80`); link inválido, `246:1270` | `157:99` |
| `/verify-email` | `verify-email / 1440` (`209:628`); link vencido, `verify-email / invalid-link / 1440` (`209:690`); confirmado, `209:609` | `209:1000` |
| `/register?invitation=` | `register-invitation / 1440` (`357:1037`) | `357:1797` |
| `/accept-invitation` | `accept-invitation / signed-out / 1440` (`357:1072`); com a conta do convite, `357:1102`; com outra conta, `357:1117`; convite inválido, `357:1135` | `357:1832`, `357:1858`, `357:1873`, `357:1891` |

Os frames de convite (seção **Autenticação · convite**) foram desenhados na fase `plan` desta onda, a partir dos de `register` e `verify-email` (Q-023).

O que os frames têm em comum: uma coluna de 384px com 24px de margem interna, o que o layout de `(auth)` já dá na largura; título (`text-2xl font-semibold`) e descrição (`text-sm text-muted-foreground`) centralizados; 24px entre os blocos; o botão principal centralizado, com 40px de altura e 160px de largura mínima; os links abaixo dele, centralizados, um por linha. Sem cartão.

### Arquivos

- `src/features/auth/auth-page.tsx` (novo, na raiz da feature, porque os quatro fluxos o dividem): `AuthPage`, com `title`, `description` opcional e `children`. Renderiza o `<h1>`, a descrição e o conteúdo na coluna do frame.
- `src/features/auth/auth-links.tsx` (novo): `AuthLinks`, a lista centralizada, e `AuthLink`, um `Link` com o visual do botão `link` do shadcn.
- As sete páginas de `src/app/(auth)/`: trocam o `Card` pelo `AuthPage`, com o mesmo título e a mesma descrição de hoje. O `<Suspense>` e o `<noscript>` de cada uma ficam como estão.
  - `login/page.tsx`: `LoginNotice` (no `<Suspense>` de hoje) entre a descrição e o formulário, como no frame `209:710`; depois do formulário, `AuthLinks` com **Esqueci a senha** (`/forgot-password`) e "Não tem conta? Criar conta" (`/register`).
  - `register/page.tsx`: depois do formulário, `AuthLinks` com "Já tem conta? Entrar" (`/login`).
  - `forgot-password/page.tsx`: **Voltar para o login** passa do `CardFooter` para um `AuthLinks`.
  - `register/invitation/page.tsx` e `accept-invitation/page.tsx`: só o `AuthPage` no lugar do `Card`.
- Formulários das features `auth/login`, `auth/register`, `auth/password-reset` e `auth/email-verification`: o botão de envio fica centralizado com a largura mínima do frame. Campos, rótulos, mensagens, ações e estados não mudam.
  - `login/login-form.tsx`: o link **Esqueci a senha** sai do formulário e vai para o `AuthLinks` da página.
  - `register/invitation-register-form.tsx`: o parágrafo "Crie sua conta para entrar na **Acme**" continua no formulário, que é quem recebe o nome da organização, e ganha o visual de descrição do frame `357:1037`.
  - `email-verification/verify-email-form.tsx`: com o link vencido e a conta sem o email confirmado, o `ResendEmailVerification` sai de dentro do `Alert` e fica abaixo dele, centralizado, como no frame `209:690`.
  - `email-verification/resend-email-verification.tsx`: ganha uma prop para esse segundo lugar (botão `outline` no tamanho do frame, centralizado). Sem a prop, renderiza exatamente o de hoje, que a página `/account` usa dentro do aviso e que não muda.
- `src/features/invitations/` (`accept-invitation.tsx`, `accept-invitation-form.tsx`): só o visual dos frames de convite: os textos centralizados, com o de apoio em `text-muted-foreground`, e os botões centralizados com a largura mínima, um por linha. Textos, links, ações e a ordem não mudam. O `invitation-unavailable.tsx` já é o aviso do frame `357:1135`.

O layout `src/app/(auth)/layout.tsx` e o menu da conta não mudam (`task.md`, Limites).

## Passos

Portas dos e2e desta task: `E2E_WEB_PORT=3916` e `E2E_FAKE_API_PORT=4916` (`breakdown.md`, Recursos isolados).

1. `test/e2e/auth-links.e2e-spec.ts` (novo). Falha porque o login não tem link para o cadastro:
   - `CA-22 the login and the sign-up lead to each other`: sem sessão, em `/login`, clica no link de nome "Criar conta" dentro do `main(page)`; a URL é `/register`; o link "Entrar" do `main(page)` tem `href` `/login`, e o clique volta a `/login`.
   - Mais um teste: em `/login`, o link **Esqueci a senha** vem depois do botão **Entrar** na ordem do documento, e o axe não aponta violação em `/login` nem em `/register`.
   - Mais um teste: em `/verify-email` com o link vencido e a conta sem o email confirmado (como o teste de `sign-up.e2e-spec.ts` que usa `resend`), o botão **Reenviar** está fora do aviso "Este link não vale mais" e depois dele; o clique mostra "Enviamos um novo link para o seu email."; o axe não aponta violação.
2. A implementação, até o passo 1 passar: primeiro `AuthPage` e `AuthLinks`, depois uma página por vez.
3. A suíte e2e inteira. Os arquivos `password-reset`, `sign-up-from-invitation` e `invitations` mudam só onde a saída do cartão ou a posição nova de um link quebrar um seletor, com a checagem equivalente. Um seletor quebrado num arquivo de e2e fora das áreas da task (`breakdown.md`, Grafo) não se corrige aqui: pare e devolva a dúvida.
4. Capturas de tela de cada página da tabela, no estado inicial, a 1440px e a 390px, comparadas com o frame e anexadas à evidência do CA-22; mais `/verify-email` com o link vencido e `/accept-invitation` sem sessão.
5. Os passos de qualidade e os checks do `context.md`.

Sem teste de unidade novo: a task não cria lógica, e os componentes novos são só marcação, cobertos pelos e2e.

## Convenções

- O formulário continua fora de `<Suspense>` nas páginas em que está hoje (`/login`, `/register`, `/forgot-password`), e os erros continuam no aviso do topo do formulário (`apps/web/AGENTS.md`, Regras do app; `docs/web/reference/componentes.md`, Erros de formulário).
- `AuthPage` e `AuthLinks` ficam na raiz de `src/features/auth/`, porque um fluxo não importa outro. As páginas de convite os importam em `src/app/`, que compõe `auth` e `invitations`; a feature `invitations` não importa `auth` (`docs/web/reference/arquitetura.md`, Fluxos de uma feature).
- Em `/accept-invitation`, **Criar conta** continua um `<a>`, e não um `Link`, pelo motivo do comentário em `src/features/invitations/accept-invitation.tsx`.

## Ações ⚠️ previstas

- Mudar o visual das páginas de autenticação e das de convite, dentro de `spec.md`, Premissas, Páginas de autenticação, e dos frames da tabela. Fora disso, nenhuma: nenhum texto, campo, mensagem ou comportamento muda, e nenhum componente shadcn é adicionado.
