# Rodada 01 de 06-paginas-de-autenticacao

## Veredito

- CA-22: atendido

## Achados

Nenhum. O que foi conferido, no commit `63412814d63b366bfb6a31767bf88a5dd6903e9d`:

1. **Teste do cenário.** `apps/web/test/e2e/auth-links.e2e-spec.ts`, teste `CA-22 the login and the sign-up lead to each other`. Ele cobre o Dado, o Quando e o Então: abre `/login` sem sessão (`resetAuth()` no `beforeEach`), clica no link "Criar conta" do `main`, confere a URL `/register`, confere que o link "Entrar" do `main` tem `href` `/login` e que o clique volta a `/login`. Os outros dois testes do arquivo cobrem o que o plano pediu: "Esqueci a senha" depois do botão Entrar, o axe em `/login`, `/register` e `/verify-email`, e o "Reenviar" fora do aviso de link vencido e depois dele.
2. **O teste passa.** Rodei o arquivo com as portas da task (3916/4916): 3 passaram (`evidence/CA-22.md`, execução 1).
3. **Por fora do teste.** Subi a API falsa (4916) e o servidor standalone do build (3916). O HTML pré-renderizado de `/login` tem `<a href="/register">Não tem conta? Criar conta</a>`, e o de `/register` tem `<a href="/login">Já tem conta? Entrar</a>`, então os links funcionam também sem JavaScript. Um script do Playwright, fora da suíte, fez o caminho login → cadastro → login a 1440px e a 390px (execução 2). As capturas `/login` a 1440px e `/register` a 390px (execuções 3 e 4) batem com os frames `155:7` e `156:21`/`157:44`, que li pelo MCP do Figma só para leitura: coluna sem cartão, título e descrição centralizados, botão centralizado com largura mínima e os links abaixo dele, um por linha.
4. **Contrato.** A task não tem contrato (`contract.md`: nenhuma task consome o que ela expõe). Nada a conferir.
5. **Limites.**
   - Nenhum teste existente mudou: o diff só acrescenta `auth-links.e2e-spec.ts`. Os seletores de `password-reset.e2e-spec.ts` ("Esqueci a senha" dentro do `main`) continuam válidos, e a suíte inteira passa.
   - `src/app/(auth)/layout.tsx`, `src/features/auth/user-menu/` e `src/components/ui/` não mudaram. Nenhum componente shadcn nem dependência entrou: o `cn` importado em `accept-invitation.tsx` é o mesmo pacote que `src/components/ui/*` já usa.
   - Textos, campos, mensagens e ações iguais aos de antes. Só o "Esqueci a senha" mudou de lugar (do formulário para o `AuthLinks`) e o "Reenviar" saiu de dentro do aviso, os dois como pedem as Premissas e a Q-012. O `ResendEmailVerification` sem a prop renderiza as mesmas classes de antes, e é o que `/account` usa.
   - Ações ⚠️: só mudanças visuais nas páginas de autenticação e de convite, previstas no plano. A `action-class.ts` nova e o `cn` no botão outline de `/accept-invitation` estão aceitos na Q-06-001 (1).
6. **Convenções.**
   - Os formulários de `/login`, `/register` e `/forgot-password` continuam fora de `<Suspense>`, e os erros continuam no aviso do topo.
   - `AuthPage` e `AuthLinks` ficam na raiz de `src/features/auth/`. Os fluxos importam `../auth-page`, que é a raiz da feature. As páginas de convite importam `AuthPage` em `src/app/`, e a feature `invitations` não importa `auth`.
   - Em `/accept-invitation`, "Criar conta" continua um `<a>`, com o comentário.
   - O e2e roda o axe nas páginas de formulário e com alerta.
   - Texto em pt-BR e código em inglês.
   - O `lint:arch` (dependency-cruiser) passa.
7. **Checks**, rodados da raiz da worktree, todos com código de saída 0:
   - `pnpm lint`, e também `pnpm exec turbo run lint check-types lint:arch --force` com `pnpm exec prettier --check .`, para não depender do cache.
   - `pnpm build --force`.
   - `pnpm test`: web com 523 testes, API com 97.
   - `pnpm test:int`: API com 61 testes.
   - `pnpm test:e2e`: API com 172 testes, web com 255.

## Observações de convenção

- O passo 4 do plano pedia capturas de cada página da tabela, a 1440px e a 390px, comparadas com os frames e anexadas à evidência do CA-22. Não havia nenhuma evidência da task antes desta rodada. As únicas capturas anexadas são as minhas, de `/login` e `/register`. Esta rodada não comparou as demais páginas (esqueci a senha, redefinir, verificar o email, convite) com os frames: isso fica para a conferência do merge, que o `breakdown.md` já prevê.
- `ACTIONS_CLASS` (`src/features/invitations/action-class.ts`) deixa em `text-muted-foreground` todo `<p>` filho direto, inclusive "Este convite é para …, e você entrou como …" no estado de outra conta. É só visual e não comparei com o frame `357:1117`.
- A classe `h-10 min-w-40 self-center` está repetida em `AUTH_ACTION_CLASS` e `ACTION_CLASS`. A Q-06-001 (3) aceitou a repetição.
- O `pnpm test:e2e` da raiz não repassa `E2E_WEB_PORT`/`E2E_FAKE_API_PORT` (o `turbo.json` está em modo estrito, com `passThroughEnv` só para `TESTCONTAINERS_*`), então o web rodou nas portas padrão 3901/4901. Nenhuma outra execução as usava. É o mesmo ponto da Q-026, de fora desta task.
- O link "Criar conta" do login não repassa o `next`. A Q-06-001 (2) levou isso ao relatório final.
