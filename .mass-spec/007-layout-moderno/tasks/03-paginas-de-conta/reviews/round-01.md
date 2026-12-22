# Rodada 01 de 03-paginas-de-conta

## Veredito

- CA-27: atendido
- CA-28: atendido
- CA-29: atendido
- CA-30: atendido
- CA-31: atendido
- CA-32: atendido
- CA-33: atendido
- CA-34: atendido
- CA-35: atendido

## Achados

Nenhum. Commit avaliado: `335e439779f0d45d8f5b559a76b7ee2dab477b2b`. As fontes usadas são as do commit `2b883dc0`.

**Cenários.** Cada cenário tem um teste Playwright com o ID no nome: CA-27 a CA-31 em `apps/web/test/e2e/auth-layout.e2e-spec.ts`, CA-32 a CA-35 em `apps/web/test/e2e/password-visibility.e2e-spec.ts`. Cada teste cobre o Dado / Quando / Então inteiro:

- CA-27: o painel `complementary` com o título, `x=0` e largura 720. "Não tem conta? Criar conta" no `banner`, com `href=/register`, acima do heading "Entrar", e os dois a partir de x=720.
- CA-28: em 800, o painel fora da árvore de acessibilidade. Aparecem o logo no `banner`, o heading, os campos e o botão.
- CA-29: as sete páginas, cada uma com o painel em x=0 e o `h1` dela à direita do painel, e o axe sem violações.
- CA-30: as caixas do rótulo e do link se cruzam na vertical. O link fica à direita do rótulo, com a borda direita na do campo, e tem `href=/forgot-password`.
- CA-31: o botão com 44px de altura, a largura e o x do campo Email.
- CA-32 e CA-33: o `type`, o valor, o nome e o `aria-pressed` na ida e na volta.
- CA-34: os oito campos do cenário, todos com `type=password` e o botão "Mostrar senha" com `aria-pressed=false`.
- CA-35: com `javaScriptEnabled: false`, nenhum botão "Mostrar senha", e o login chega a `/account`.

Rodei cada teste sozinho com `mass_spec.py evidence`, nas portas 3933/4933, e todos saíram com 0 (`evidence/CA-NN.md`, execução 1).

**Fora do teste.** Abri o build de produção (servidor standalone com a API falsa, nas portas 3933/4933) e conferi as telas com um script Playwright, com capturas anexadas às evidências:

- Login em 1440: o painel aparece e o banner tem "Não tem conta? Criar conta". O Entrar mede 380×44 em x=890, igual ao Email (380×44 em x=890).
- Login em 800: sem o painel, com o logo no alto.
- Mostrar senha: o clique mostra "senha-da-ana" em texto, com "Esconder senha" e `aria-pressed=true`. O segundo clique volta a `type=password` e a "Mostrar senha".
- Sem JavaScript: nenhum botão de senha no DOM.
- Esqueci a senha: confere com o frame `461:21102`, que abri pelo MCP do Figma.

**Contrato.** Conferi cada ponto do contrato no código e nos testes:

- O `PasswordInput` (`apps/web/src/components/form/password-input.tsx`) repassa as props ao campo, inclusive `name`, `autoComplete` e `aria-*` (teste unitário). Os nomes e o `aria-pressed` são os do contrato. O botão é `type="button"`, sem `name`, e não existe no HTML do servidor (`renderToString` no teste unitário e o CA-35).
- O `AuthFrame` (`apps/web/src/features/shell/auth-frame.tsx`) recebe `aside` e `brand`, com `brand=true` por padrão. Com `brand={false}`, a página tem só a coluna, com o logo no alto. Abaixo de 900px (`min-[900px]:flex`), o painel some.
- Os dois exemplos do contrato compilam com a API exposta.

**Limites.** Nenhum teste que já existia foi apagado ou pulado. A única mudança neles está em `auth-links.e2e-spec.ts`: o CA-22 agora procura os links no `banner`, e o teste da ordem passou a afirmar "Esqueci a senha" entre o Email e a Senha. As duas mudanças vêm das mudanças de lugar previstas em **Ações ⚠️ previstas**. Os textos, os campos, as mensagens e os destinos ficam como estavam. O diff não mexe em dependência, token, URL nem na API.

**Checks.** Rodei os cinco, na raiz da worktree, com `TURBO_FORCE=true` para não reaproveitar o cache, e todos saíram com 0:

- `pnpm lint`: 6/6 tarefas, Prettier ok.
- `pnpm build`: 2/2.
- `pnpm test`: API com 21 arquivos; web com 144 arquivos, entre eles `password-input.spec.tsx` (7 testes) e `use-field-checks.spec.tsx` (2).
- `pnpm test:int`: 9 arquivos.
- `pnpm test:e2e` com `E2E_WEB_PORT=3933 E2E_FAKE_API_PORT=4933`: API com 309 testes, web com 453 passando.

## Observações de convenção

Nenhuma destas observações reprova.

1. **`AuthFrame` página a página, sem o layout do grupo.** O contrato diz que as páginas de `(auth)/` usam o `AuthFrame` "pelo layout do grupo", e o plano previa o `AuthAside`, um componente de cliente que escolheria o link do alto pela rota. A implementação apagou `apps/web/src/app/(auth)/layout.tsx`. Cada uma das sete páginas envolve o próprio conteúdo no `AuthFrame` e passa o `aside` dela (`AuthSwitch`), sem `AuthAside`. A API exposta e os exemplos do contrato continuam valendo, e o resultado é o mesmo, sem um componente de cliente a mais. Ainda assim é um desvio do texto do contrato e do plano, e convém registrá-lo na integração.
2. **`use-field-checks` resolvido de outro jeito.** O plano dizia: "o `handleBlur` não confere o campo quando o foco vai para o botão de mostrar a senha". A implementação faz outra coisa:
   - O botão cancela o `mousedown`, e o clique deixa o foco no campo.
   - Chegar ao botão com Tab confere o campo.
   - Um link só evita a conferência quando está sob o ponteiro (`:hover`). Antes, qualquer link evitava.
   
   O motivo: "Esqueci a senha" agora fica entre o Email e a Senha na ordem do Tab. As mensagens não mudam, só o momento em que aparecem quando se sai de um campo com Tab para um link, em qualquer formulário do web. Os testes cobrem esse comportamento, em `use-field-checks.spec.tsx` e em "a click on 'Mostrar senha' keeps the user in the field".
3. **"Voltar para o login" no alto.** Na página Esqueci a senha, o link saiu de baixo do botão e foi para o alto da metade direita. Ele não aparece em **Ações ⚠️ previstas**, mas a tabela de textos sem fonte do plano manda mostrar no alto "o que o frame de cada página mostrar", e o frame `forgot-password / default / 1440` (`461:21102`) o põe ali. O texto e o destino não mudam.
