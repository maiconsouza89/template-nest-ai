# Relatório de `03-paginas-de-conta`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `335e439779f0d45d8f5b559a76b7ee2dab477b2b`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-27 | Login em duas metades | `apps/web/test/e2e/auth-layout.e2e-spec.ts` › "CA-27 the login in two halves…" | atendido | `evidence/CA-27.md` |
| CA-28 | Login numa janela estreita | `apps/web/test/e2e/auth-layout.e2e-spec.ts` › "CA-28 the login with no brand panel…" | atendido | `evidence/CA-28.md` |
| CA-29 | As sete páginas de conta no molde | `apps/web/test/e2e/auth-layout.e2e-spec.ts` › "CA-29 each of the seven account pages…" | atendido | `evidence/CA-29.md` |
| CA-30 | Esqueci a senha ao lado do rótulo | `apps/web/test/e2e/auth-layout.e2e-spec.ts` › "CA-30 "Esqueci a senha" on the line of the label Senha…" | atendido | `evidence/CA-30.md` |
| CA-31 | Botão principal na largura da coluna | `apps/web/test/e2e/auth-layout.e2e-spec.ts` › "CA-31 "Entrar" 44px tall and as wide as the fields" | atendido | `evidence/CA-31.md` |
| CA-32 | Mostrar a senha | `apps/web/test/e2e/password-visibility.e2e-spec.ts` › "CA-32 "Mostrar senha" shows the password in text"; unitário `password-input.spec.tsx` | atendido | `evidence/CA-32.md` |
| CA-33 | Esconder a senha de novo | `apps/web/test/e2e/password-visibility.e2e-spec.ts` › "CA-33 "Esconder senha" hides the password again"; unitário `password-input.spec.tsx` | atendido | `evidence/CA-33.md` |
| CA-34 | Mostrar senha em todo campo de senha | `apps/web/test/e2e/password-visibility.e2e-spec.ts` › "CA-34 every password field of the web has "Mostrar senha"" | atendido | `evidence/CA-34.md` |
| CA-35 | Sem JavaScript, sem o botão de mostrar a senha | `apps/web/test/e2e/password-visibility.e2e-spec.ts` › "CA-35 no "Mostrar senha", and the login works as before"; unitário `password-input.spec.tsx` (HTML do servidor) | atendido | `evidence/CA-35.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador, na raiz da worktree, com `TURBO_FORCE=true` (sem cache), todos com saída 0:

- `pnpm lint`: 6/6 tarefas; Prettier ok.
- `pnpm build`: 2/2.
- `pnpm test`: API 21 arquivos; web 144 arquivos (inclui `password-input.spec.tsx`, 7 testes, e `use-field-checks.spec.tsx`, 2).
- `pnpm test:int`: 9 arquivos.
- `pnpm test:e2e` (`E2E_WEB_PORT=3933 E2E_FAKE_API_PORT=4933`): API 309 testes; web 453 passando.

## Desvios do contrato ou do plano

- **`AuthFrame` sem o layout do grupo.** O contrato diz que as páginas de `(auth)/` usam o `AuthFrame` "pelo layout do grupo", e o plano previa o `AuthAside`, um componente de cliente que escolheria o link do alto pela rota. A implementação apagou `apps/web/src/app/(auth)/layout.tsx`: cada uma das sete páginas envolve o próprio conteúdo no `AuthFrame` e passa o `aside` dela (`AuthSwitch`), e o `AuthAside` não existe. A API exposta (`aside`, `brand`) e os exemplos do contrato continuam valendo.
- **`use-field-checks` resolvido de outro jeito.** O plano dizia que o `handleBlur` não conferiria o campo quando o foco fosse ao botão de mostrar a senha. Na implementação, o botão cancela o `mousedown` e o clique deixa o foco no campo; chegar ao botão com Tab confere o campo. Um link também só evita a conferência quando está sob o ponteiro (`:hover`); antes, qualquer link evitava. Isso vale para todos os formulários do web: as mensagens não mudam, só o momento em que aparecem quando se sai de um campo com Tab para um link.
- **"Voltar para o login" no alto.** Na página Esqueci a senha, o link saiu de baixo do botão e foi para o alto da metade direita, como no frame `461:21102`. A mudança é coberta pela tabela de textos sem fonte do plano ("o que o frame de cada página mostrar"), mas não está em **Ações ⚠️ previstas**.

## Observações de convenção

Nenhuma violação das convenções da área (`context.md`) ou da task (plano). As features continuam sem importar umas às outras (`lint:arch` ok), o `PasswordInput` é um controle dentro do `FieldFrame` pelo `FormField`, o axe roda nas sete páginas em 1440 e em 800, e os e2e usam as portas 3933/4933.

## Pendências

- Registrar na integração o primeiro desvio acima, que contradiz o texto do contrato (o layout do grupo), e a mudança de comportamento do `use-field-checks` com links. A documentação desta mudança cai na fase `integrate`.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

Uma rodada (01), aceita sem correções.
