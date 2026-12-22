# Plano de 03-paginas-de-conta

## Desenho

Hoje as sete páginas ficam em `apps/web/src/app/(auth)/`, sob um layout só, que usa o `OutsideAppLayout` (o logo no canto e uma coluna `max-w-sm` no centro). Cada página põe o `AuthPage` (título e descrição centrados) e, abaixo do botão, os links do `AuthLinks`. Os nove campos de senha do web passam pelo `FormField` com `type="password"`.

| Arquivo | O que muda |
|---|---|
| `apps/web/src/features/shell/auth-frame.tsx` (novo) | O `AuthFrame` do contrato. A partir de 900px, duas metades: o painel da marca (cor primária, a grade fina, o logo, o título, a frase e a prévia decorativa, esta com `aria-hidden`) e a coluna do formulário, com `aside` no alto e o conteúdo no centro, em até 380px. Abaixo de 900px, ou com `brand={false}`, só a coluna, com o logo no alto. O título da marca não é um heading: o `<h1>` da página continua sendo o do `AuthPage`. |
| `apps/web/src/app/(auth)/layout.tsx` | Troca o `OutsideAppLayout` pelo `AuthFrame`, com `aside={<AuthAside />}`. |
| `apps/web/src/features/auth/auth-links.tsx` | Ganha o `AuthSwitch` do contrato (`question`, `href`, `label`) e o `AuthAside`, um componente de cliente que escolhe o `AuthSwitch` pela rota: no login, "Não tem conta? Criar conta"; no cadastro, "Já tem conta? Entrar"; nas outras, o que o frame da página mostrar. Fica dentro de `<Suspense>`, como o `SectionTitle` de hoje no shell. |
| `apps/web/src/app/(auth)/login/page.tsx`, `register/page.tsx` | Os dois links acima saem do `AuthLinks` de baixo do botão, porque passam para o alto. "Esqueci a senha" também sai dali. |
| `apps/web/src/components/form/field-frame.tsx`, `form-field.tsx` | O `FieldFrame` ganha `labelEnd`, opcional: um elemento na linha do rótulo, alinhado à direita. O `FormField` repassa. Com `type="password"`, o `FormField` renderiza o `PasswordInput` no lugar do `Input`: os nove campos de senha mudam sem mudar os formulários. |
| `apps/web/src/features/auth/login/login-form.tsx` | O campo Senha recebe `labelEnd` com o link "Esqueci a senha" para `/forgot-password`. |
| `apps/web/src/components/form/password-input.tsx` (novo) | O `PasswordInput` do contrato, sobre o `InputGroup` de `src/components/ui/input-group.tsx`: o campo e, no fim, um botão `type="button"`, sem `name`, com o ícone de olho, o nome "Mostrar senha" ou "Esconder senha" e `aria-pressed`. O botão só existe depois da hidratação: sem JavaScript, o HTML do servidor não o tem. |
| `apps/web/src/hooks/use-hydrated.ts` (novo) | O `useHydrated` que hoje é local em `src/components/image-upload/image-upload-block.tsx`; o `PasswordInput` e o bloco de upload passam a importá-lo daqui. |
| `apps/web/src/lib/form/use-field-checks.ts` | O `handleBlur` não confere o campo quando o foco vai para o botão de mostrar a senha do mesmo campo, como já faz com o botão de enviar e com um link. |
| `apps/web/src/features/auth/auth-page.tsx`, `apps/web/src/features/invitations/action-class.ts` | A classe do botão principal passa a 44px de altura, texto de 16px e a largura da coluna; os campos das sete páginas, a 44px e 16px. O título e a descrição seguem o frame. |
| Os formulários das sete páginas | Só o que os 44px e a largura da coluna pedirem; textos, campos, mensagens e destinos ficam (`task.md`, Limites). |
| `apps/web/src/features/account/password/change-password-form.tsx` | Nenhuma mudança além da que vem pelo `FormField`: os três campos ganham o botão. O layout em cards é da `07-organizacao-e-conta`. |
| `apps/web/src/features/shell/outside-app-layout.tsx` | Continua, para a página não encontrada, a de erro e `/health`; muda só se o `AuthFrame` dividir uma peça com ele. |
| `apps/web/test/e2e/auth-layout.e2e-spec.ts`, `password-visibility.e2e-spec.ts` (novos) | Os testes de aceitação desta task. |

**Altura dos campos.** Os frames das páginas de conta mostram os campos de texto com 36px (`tasks/01-design/report.md`, Observações de convenção, item 1). Vale o `spec.md`, Premissas, Páginas de conta em duas metades: 44px, como os botões e o campo de senha dos mesmos frames.

**O nono campo de senha.** A confirmação de excluir a conta (`apps/web/src/features/account/deletion/delete-account.tsx`) também usa o `FormField` com `type="password"` e ganha o botão, pelo contrato ("todo formulário do web"). O CA-34 lista os outros oito.

## Passos

1. **Ler os frames.** Pelo MCP do Figma, com os node ids de `tasks/01-design/report.md`: os sete `… / default / 1440` das páginas de conta, `login / error / 1440`, `login / password-shown / 1440`, `login / default / 390`, `account-security / default / 1440`, e os componentes Auth Split e Password Input. Ao fim: o que cada página mostra no alto da metade direita está anotado, e uma diferença entre o frame e este plano voltou ao orquestrador.
2. **Testes de aceitação, falhando.** Com o ID no nome de cada teste.
   - `apps/web/test/e2e/auth-layout.e2e-spec.ts`:
     - `CA-27`: em 1440, o painel da marca visível, com o logo e "O que o time precisa fazer, num lugar só."; à direita, "Não tem conta? Criar conta" acima do formulário "Entrar".
     - `CA-28`: em 800, o painel da marca fora da tela e da árvore de acessibilidade; o logo e o formulário visíveis.
     - `CA-29`: as sete páginas, cada uma com o painel à esquerda e o conteúdo dela à direita. As páginas de token usam os helpers de `test/e2e/support.ts` que os specs de hoje usam.
     - `CA-30`: "Esqueci a senha" na linha do rótulo "Senha" (as duas caixas se cruzam na vertical), com a borda direita na do campo, e `href="/forgot-password"`.
     - `CA-31`: "Entrar" com 44px de altura e a largura do campo Email.
     - o axe sem violações nas sete páginas, em 1440 e em 800.
   - `apps/web/test/e2e/password-visibility.e2e-spec.ts`:
     - `CA-32` e `CA-33`: o `type` do campo, o valor, o nome do botão e o `aria-pressed`, na ida e na volta.
     - `CA-34`: o botão "Mostrar senha" em cada um dos oito campos do cenário.
     - `CA-35`: com `javaScriptEnabled: false`, nenhum botão "Mostrar senha" em `/login`, e o login chega ao shell.

   Ao fim: os testes existem e falham porque o molde e o botão não existem.
3. **Unitários.** `password-input.spec.tsx` (o botão alterna o `type`, o nome e o `aria-pressed`; as props chegam ao campo; o botão não tem `name`) e o caso novo em `use-field-checks`: sair do campo para o botão de mostrar não mostra erro.
4. **`PasswordInput`.** O componente, o `useHydrated`, o `FormField` e o `use-field-checks`. Ao fim: CA-32 a CA-35 passam, e os e2e de senha de hoje (`auth`, `sign-up`, `sign-up-from-invitation`, `password-reset`, `account-security`, `account-danger`) continuam passando. Conferir o helper `fieldError` de `support.ts`: o `InputGroup` também é um `role="group"`, dentro do `Field`.
5. **`AuthFrame`.** O molde, o layout do grupo e o `AuthAside`. Ao fim: CA-27 a CA-29 passam.
6. **As sete páginas.** Os 44px, a largura do botão e "Esqueci a senha" no rótulo. Ao fim: CA-30 e CA-31 passam.
7. **Os e2e de hoje.** Corrigir, no mesmo commit, os que a mudança quebra: a ordem dos links do login em `auth-links.e2e-spec.ts`, e os que acham "Criar conta", "Entrar" ou "Esqueci a senha" pelo lugar antigo. Ao fim: os e2e do web passam inteiros.
8. **Conferir contra os frames.** No build de produção, nos dois temas, em 1440, em 800 e em 390: a tela ao lado do frame, e o texto de cada rótulo igual ao do frame (Lições, "Texto de um quadro do Figma…").

## Convenções

- As portas dos e2e desta task são 3933 e 4933 (`breakdown.md`, Recursos isolados).
- Um controle novo de formulário é um controle dentro do `FieldFrame`, como o `FormTextarea` ([Componentes](../../../../docs/web/reference/componentes.md), seção dos campos de formulário).
- Os erros continuam no formulário, com o resumo no topo ([Componentes](../../../../docs/web/reference/componentes.md#erros-de-formulário)).
- `features/invitations` não importa `features/auth`: o que as duas dividem fica em `src/components/` ou se repete, como hoje em `action-class.ts` (`apps/web/.dependency-cruiser.cjs`, `feature-not-to-feature`).
- A página não encontrada, a de erro e `/health` não entram no molde (`spec.md`, Domínio e armadilhas).

## Textos sem fonte

| Texto | Onde | Proposta |
|---|---|---|
| "Tarefas com responsável e prazo, organizações com papéis e convites. Tudo em português, do celular ao computador." | A frase do painel da marca | A do protótipo, como no frame |
| "Tarefas da Acme Ltda", "12", "Revisar contrato do fornecedor", "Preparar relatório mensal", "Configurar o domínio de email" | A prévia decorativa do painel, escondida dos leitores de tela | As do frame |
| O que aparece no alto da metade direita nas páginas que não são login nem cadastro | `AuthAside` | O que o frame de cada página mostrar; sem nada no frame, nada |

## Ações ⚠️ previstas

- Mudar de lugar, sem renomear: "Esqueci a senha" (para a linha do rótulo), "Não tem conta? Criar conta" e "Já tem conta? Entrar" (para o alto da metade direita) (`spec.md`, Premissas, Páginas de conta em duas metades).
- Os textos do painel da marca, da tabela acima.
