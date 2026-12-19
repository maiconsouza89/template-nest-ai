# Rodada 01 de integration

## Veredito

- CA-01: atendido
- CA-02: atendido
- CA-03: atendido
- CA-04: atendido
- CA-05: atendido
- CA-06: atendido
- CA-07: atendido
- CA-08: atendido
- CA-09: atendido
- CA-10: atendido
- CA-11: atendido
- CA-12: atendido
- CA-13: atendido
- CA-14: atendido
- CA-15: atendido
- CA-16: atendido
- CA-17: atendido
- CA-18: atendido
- CA-19: atendido
- CA-20: atendido
- CA-21: atendido
- CA-22: atendido
- CA-23: atendido
- CA-24: atendido
- CA-25: atendido
- CA-26: atendido
- CA-27: atendido
- CA-28: atendido
- CA-29: atendido
- CA-30: atendido
- CA-31: atendido
- CA-32: atendido
- CA-33: atendido
- CA-34: atendido
- CA-35: atendido
- CA-36: atendido
- CA-37: atendido
- CA-38: parcial
- CA-39: parcial
- CA-40: parcial
- CA-41: parcial
- CA-42: parcial
- CA-43: parcial
- CA-44: parcial
- CA-45: parcial
- CA-46: parcial
- CA-47: parcial
- CA-48: parcial
- CA-49: parcial
- CA-50: parcial
- CA-51: parcial
- CA-52: parcial
- CA-53: parcial
- CA-54: parcial
- CA-55: parcial
- CA-56: atendido
- CA-57: parcial
- CA-58: parcial
- CA-59: parcial
- CA-60: parcial
- CA-61: parcial
- CA-62: parcial
- CA-63: parcial
- CA-64: parcial
- CA-65: parcial
- CA-66: parcial
- CA-67: atendido
- CA-68: atendido
- CA-69: atendido
- CA-70: atendido
- CA-71: atendido
- CA-72: atendido
- CA-73: atendido
- CA-74: atendido

O comportamento de todos os 74 cenários está certo. Cada um tem um teste que exercita o Dado / Quando / Então, e esse teste passa, rodado por mim no commit `71a6bb1` (`evidence/CA-NN.md`). Também conferi por fora do teste:

- CA-55, CA-59 e CA-63 na pilha real: API NestJS do build, PostgreSQL, Mailpit e o web do build de produção (`evidence/support/exercise.mjs`).
- Capturas da pilha real anexadas a CA-01, 10, 15, 20, 21, 22, 25, 27, 28, 47 e 73.

Os parciais não vêm de defeito de código. Vêm de duas pendências de documentação que os planos aprovados deixaram para a fase `integrate` e que ela não fez (Achados 1 e 2). Depois de corrigi-las, basta rodar `pnpm lint` (o Prettier lê os `.md`). Não precisa repetir os testes.

## Achados

### 1. Falta o ADR das dependências novas `sonner` e `cmdk` (CA-38 a CA-54)

- **Esperado:**
  - `breakdown.md`, Plano de integração, "Documentação, uma vez, na fase `integrate`": "um ADR, se o toast e a paleta trouxerem dependências novas (skill `adr-writer`)".
  - `tasks/08-paleta/plan.md`, Ações ⚠️ previstas, na ação que acrescenta o `cmdk`: "O ADR da dependência cai na fase `integrate` (`breakdown.md`, Plano de integração)".
  - As duas condições se cumpriram:
    - `apps/web/package.json` ganhou `sonner` `^2.0.8` e `cmdk` `^1.1.1`.
    - O `cmdk` traz `@radix-ui/react-dialog`, `react-primitive`, `react-id` e `react-compose-refs`. Isso num web que o ADR 0020 pôs sobre o Base UI, e não o Radix.
  - É a decisão que "alguém perguntaria por quê" e em que "houve escolha real", testes da skill `adr-writer`. Outra opção seria a paleta sobre o Combobox/Autocomplete do Base UI.
- **Observado:**
  - `git diff --stat 38c8f8a 71a6bb1 -- docs/adr` sai vazio, e o último ADR continua sendo o `0025`.
  - O CHANGELOG (entrada de 2026-12-19) e `docs/web/reference/componentes.md` (linha do `Command`) só citam as dependências. Não registram a decisão nem as alternativas.
  - Nenhuma pergunta de `questions.md` nem evento de `log.jsonl` registra a decisão de não escrever o ADR. A Q-022 aprovou as bibliotecas, mas não dispensou o registro.
- **Correção:**
  - Um ADR novo, `docs/adr/0026-…`, pela skill `adr-writer`. Ele diz:
    - por que o toast é o `sonner` do shadcn/ui e a paleta é o `command`, com `cmdk`;
    - por que se aceitam os `@radix-ui/*` transitivos, ao lado do ADR 0020;
    - as alternativas que perderam.
  - A linha nova vai em `docs/adr/index.md`, e o link do ADR vai na entrada do CHANGELOG.
  - Afeta os cenários que usam as duas dependências: os toasts (CA-38 a CA-42) e a paleta e os atalhos (CA-43 a CA-54).

### 2. `apps/web/AGENTS.md` ainda diz que a rota bloqueante é "hoje, só a área da organização" (CA-55, CA-57 a CA-66)

- **Esperado:**
  - `tasks/09-primeiros-passos/plan.md`, Ações ⚠️ previstas, na ação que faz de `/getting-started` a terceira rota bloqueante: "Fica aprovada com o plano; o `docs/` e o `AGENTS.md` do web ('hoje, só a área da organização') se atualizam na fase `integrate`".
- **Observado:**
  - O `docs/` foi atualizado: `docs/web/reference/arquitetura.md`, seção Rota bloqueante, e `.mass-spec/context.md`, Convenções de `apps/web`, já falam em três rotas.
  - `apps/web/AGENTS.md`, linha 56, não mudou desde `38c8f8a`: "A exceção é a rota bloqueante … hoje, só a área da organização (…). Uma página nova fica com o `<Suspense>`."
  - A regra agora contradiz o código: `apps/web/src/app/(onboarding)/getting-started/page.tsx` exporta `instant = false`, e a área da conta também é bloqueante.
  - Um agente que leia o `AGENTS.md` do web vai tomar os primeiros passos por violação da regra.
- **Correção:**
  - Trocar "hoje, só a área da organização" pelas três rotas: a área da organização, a área da conta e `/getting-started`, com o link para a seção Rota bloqueante.
  - Opcional: atualizar o ADR 0024 ("Servir a área da organização como rota bloqueante"), que o plano da `09` cita, ou registrar a extensão no ADR do Achado 1.
  - Afeta os cenários servidos pela página `/getting-started`. O CA-56 não passa por ela.

## Observações de convenção

1. **Checks, todos rodados por mim no `71a6bb1`, com `apps/web/.next` apagado antes, as portas 3901/4901 livres e o código de saída gravado à parte.** Todos saíram com 0.
   - Lint sem cache: `pnpm exec turbo run lint check-types lint:arch --force`, 6 tasks, e `pnpm exec prettier --check .`. Também `pnpm lint`.
   - Build: `pnpm exec turbo run build --force`, 0 cached.
   - Unitários: `pnpm exec turbo run test --force`, 0 cached. Na API, 223 testes; no web, 1204.
   - Integração: `pnpm test:int`, 108 testes da API.
   - E2e: `pnpm test:e2e`, 309 testes da API e 571 do web, nenhum pulado nem instável.
   - Os logs ficaram fora do repositório, em `/tmp/claude-1000/s/995038686042/scratchpad/checks/`.
2. **Exemplo do contrato da `06-toasts` com uma rota que não existe.** O exemplo dá `GET /account/profile?notice=profile-saved`, mas a aba Perfil é `/account`, como o CA-41 e a Q-021(3) dizem. O comportamento do exemplo vale em `/account`: sem JavaScript, o alerta "Perfil salvo" no conteúdo e nenhum toast (`toasts.e2e-spec.ts`, CA-41). Só o texto do contrato está errado.
3. **Mudança na hora de conferir um campo, fora da lista do plano.** `src/lib/form/use-field-checks.ts`: sair de um campo com Tab para um link agora confere o campo. Só um link sob o ponteiro evita a conferência.
   - O plano da `03` previa outra exceção: não conferir quando o foco vai para o botão de mostrar a senha.
   - A mudança acompanha a ida de "Esqueci a senha" para entre o Email e a Senha, e está no CHANGELOG.
   - É uma mudança pequena de comportamento de validação, que não está nas Ações ⚠️ nem nos cenários.
4. **Testes que usam outros dados que os do cenário, sem perder o que ele pede:**
   - O CA-59 do e2e não escolhe "Membro" no campo Papel, usa o padrão. Na pilha real eu escolhi "Membro" na lista, que oferece Administrador e Membro.
   - O CA-15 do e2e usa "Ana Souza"; o unitário `task-summary.spec.tsx` usa "Bruno Lima em 02/12/2026".
   - O CA-67 e o CA-68 usam "Acme" no lugar de "Acme Ltda", um nome que também não é "Minha organização".
5. **Testes antigos mudados, conferidos um a um, sem enfraquecimento:**
   - As afirmações de `?notice=` na URL e de `role="status"` no conteúdo viraram afirmações do toast, porque o aviso agora sai da URL.
   - As abas de status viraram chips com `aria-current`.
   - "Voltar às tarefas" e o email visível na célula da pessoa saíram, ambos em Ações ⚠️ previstas.
   - O teste do nome longo de membro passou de 1440 para 900px, para ainda haver corte na lista larga.
   - O teste "shows the actions next to the title" saiu de `task-header.spec.tsx`, porque as ações foram para o `PageBar`. O CA-03 do `shell-layout` as confere na barra.
   - Nenhum `test.skip`, `.only` nem `.fixme`.
6. **Limites.**
   - Nada muda em `apps/api`, no `openapi.json` nem em `docs/adr` (diff vazio).
   - Os textos removidos do diff continuam no código, salvo os que as Ações ⚠️ previstas tiram.
   - `prefers-reduced-motion`: o Sonner o respeita no próprio CSS, e a paleta e a lista de atalhos têm `motion-reduce:animate-none!`.
   - O cookie dos primeiros passos guarda só os ids das organizações.
7. **CA-72.**
   - O design foi aceito pelas rodadas `01-design/reviews/round-02.md`, `gate-fix-2.md`, `flows-2.md` e `avatar-button-2.md`.
   - Reexecutei o `check_ca72_r02.py` (saída 0).
   - Pelo MCP do Figma, só leitura, confirmei que as páginas `22:5` e `22:6` existem. O nó `551:32976` (menu "Trocar foto"/"Remover" de `account-profile / photo-menu / 1440`) também existe.
   - Não reli todos os quadros ao vivo.
8. **Pilha real sem estado na pasta da spec.**
   - O `exercise.mjs` cria contas com uma marca por execução num banco próprio, `verify007`, que apaguei no fim.
   - O script não grava cookie nem conta em `evidence/support/`.
   - A API (:4950) e o web (:3950) que subi foram parados.
