# Rodada 01 de 08-paleta

## Veredito

- CA-43: atendido
- CA-44: atendido
- CA-45: atendido
- CA-46: atendido
- CA-47: atendido
- CA-48: atendido
- CA-49: atendido
- CA-50: atendido
- CA-51: atendido
- CA-52: atendido
- CA-53: atendido
- CA-54: atendido

## Achados

Nenhum que reprove. Commit avaliado: `5b642e680dd50c8754abdae554ddbff040169c41` (HEAD da worktree).

**Cenários (itens 1 a 3).** Cada cenário tem teste em `apps/web/test/e2e/command-palette.e2e-spec.ts`, com o ID no nome, que exercita o Dado / Quando / Então sem enfraquecer:

- CA-43: Control+K e Meta+K abrem o `dialog` "Paleta de comandos" com o foco no `combobox` "Buscar tarefas, pessoas ou ações…"; também a partir do campo de busca de `/tasks`; axe sem violações nos temas claro e escuro.
- CA-44: clique em "Buscar ou executar…", Esc, `toBeFocused` no botão; aberta por Control+K a partir do campo, Esc devolve o foco ao campo.
- CA-45 e CA-46: as opções de "Ir para" e "Ações" na ordem exata, por `toHaveCount` e nome acessível; sem grupo "Tarefas" antes de digitar; setas e Enter em "Membros" abrem `/organizations/<id>/members`.
- CA-47: "contr" deixa uma opção no grupo "Tarefas", com o status "Em andamento", e nenhum grupo "Ir para"/"Ações"; Enter abre `/tasks/<id>` com o título no `<h1>`.
- CA-48: 7 tarefas "Relatório n" e uma sem; o grupo tem 5 opções (o resultado difere do que se veria sem o limite).
- CA-49: a lista "Trocar de organização" com "Acme, ativa" marcada; "Cliente Beta" troca, e o menu lateral mostra "Organização ativa: Cliente Beta"; a partir de `/tasks/<id>`, vai a `/tasks`. A API falsa chama a organização "Acme", e não "Acme Ltda", como o plano já registra.
- CA-50: tema claro gravado; "Tema: Escuro" põe `dark` no `<html>`, tira `light` e grava `localStorage.theme = 'dark'`.
- CA-51: conta sem organização; sem texto, só Início, Conta e os três temas; com "contr", "Nenhum resultado.", nenhum grupo "Tarefas" e nenhum pedido a `/api/v1/organizations/…/tasks` na API falsa.
- CA-52: Control+C e Alt+C não mudam a página (e o teste prova que as teclas seguintes ainda rodam); "c" com o foco no `<body>` abre `/tasks/new`.
- CA-53: "c?" no campo de busca de `/tasks` entra no campo (`c?`), sem diálogo e sem mudar a URL.
- CA-54: "?" abre "Atalhos do teclado" com as quatro linhas em `<dt>` e as teclas em `<kbd>`; axe sem violações.

Rodei cada cenário isolado (`playwright test command-palette.e2e-spec.ts -g 'CA-NN'`, portas 3938/4938, sobre o build de produção recém-forçado), todos com saída 0, gravados em `evidence/CA-NN.md`. Também rodei os unitários de `shortcut-keys.spec.ts` (CA-52, CA-53) e de `tasks/search` mais `command-palette.spec.tsx` (CA-47), com saída 0. Por fora do teste, um roteiro Playwright meu, numa pasta temporária, sobre o mesmo build com a API falsa, em 1440 e no tema escuro: abriu a paleta pelo botão, buscou "contr", abriu "Trocar de organização…" e a lista de atalhos. As capturas estão anexadas em CA-44, CA-45, CA-47, CA-49 e CA-54 e batem com os cenários.

**Contrato (item 4).** A task não tem contrato ("Sem contrato"). Nada a conferir.

**Limites (item 5).**
- Nenhum teste existente foi tocado: o diff só acrescenta arquivos de teste e move `switch-destination.spec.ts` sem mudança (rename 100%).
- A dependência `cmdk` ^1.1.1, com as `@radix-ui/*` transitivas, está em Ações ⚠️ previstas. Os textos sem fonte usados ("Paleta de comandos", a descrição, "Ctrl+K", "Buscando tarefas…", "Não foi possível buscar as tarefas.", "Nenhum resultado.", ", ativa") são os da tabela do plano.
- A busca vai por Server Action (`searchTasksAction`), com a organização ativa lida no servidor e `from` validado por `safeNext`. O navegador não chama a API, e o `openapi.json` e a API não mudaram.
- O teste "without JavaScript" confirma que não há botão "Buscar ou executar…" sem JavaScript. O teste de movimento reduzido confirma `animation-name: none` na paleta e na lista de atalhos.
- Nada fora do escopo: o único arquivo de outra feature tocado é o import de `organization-switcher.tsx`, previsto no plano.

**Convenções (item 6).**
- A paleta não importa outra feature: as actions chegam pelo `(app)/layout.tsx`, e `canInvite` vem de `@/lib/organization-roles`. O dependency-cruiser passou no `lint:arch`.
- O fluxo `tasks/search/` não importa `tasks/list/`.
- Cada mudança à mão em `src/components/ui/` tem o comentário do porquê. A linha na tabela "O que o template mudou" é da fase `integrate`, como diz o plano.
- O botão usa `useHydrated`, e o tooltip usa `container` dentro do menu lateral.
- `ActiveCommandPalette` chama `await connection()` e fica dentro de `<Suspense>`; o layout continua prerenderizado (o build passou).

**Checks (item 7).** Todos rodados por mim na worktree, com `apps/web/.next` apagado e `E2E_WEB_PORT=3938 E2E_FAKE_API_PORT=4938`, cada código de saída gravado à parte:

| Comando | Saída | Observação |
|---|---|---|
| `pnpm exec turbo run lint check-types lint:arch --force` | 0 | `Cached: 0 cached, 6 total` |
| `pnpm exec prettier --check .` | 0 | |
| `pnpm lint` | 0 | do cache, logo depois do forçado acima |
| `pnpm exec turbo run build --force` | 0 | `0 cached, 2 total` |
| `pnpm exec turbo run test --force` | 0 | API 223 testes; web 1122 testes em 156 arquivos |
| `pnpm test:int` | 0 | |
| `pnpm test:e2e` | 0 | API 309 passed; web 510 passed |

## Observações de convenção

Nada aqui reprova.

- **Mudanças à mão em `command.tsx` além das que o plano previa.** O plano previa só os padrões em pt-BR. O commit também põe o título e a descrição dentro do popup, para não ficarem fora de landmark, e troca o `InputGroup` pela linha de 56px do Figma. Tira ainda o ícone de check de cada item e acrescenta a prop `finalFocus` ao `CommandDialog`. Todas têm o comentário do porquê. O implementador já declarou o desvio. A tabela "O que o template mudou" precisa registrar as cinco, na fase `integrate`.
- **Movimento reduzido.** Os popups ficam sem animação (`motion-reduce:animate-none!`), mas a camada de fundo do `dialog.tsx` mantém o fade de opacidade de 100ms. O passo 7 do plano previa `motion-reduce` também no fundo. Fade de opacidade não é movimento, e o teste confere só o popup. Decidir na integração se o fundo dos diálogos também deve parar.
- **Estados da busca como `<div>`.** "Buscando tarefas…" e "Não foi possível buscar as tarefas." são `<div>`, sem `Command.Loading` (que o plano citava) e sem região viva. Um leitor de tela não ouve a mudança.
- **Duas chamadas à API por busca.** `readActiveOrganization()` (`GET /api/v1/organizations`) mais a busca de tarefas, o mesmo padrão da `loadMoreTasksAction`. O debounce de 200 ms limita o volume.
- **Rótulo do botão cortado.** No menu lateral aberto, em 1440, o botão mostra "Buscar ou execu…" com "Ctrl+K" (captura em `evidence/CA-44-02-1-sidebar-button.png`). Não conferi contra o `CommandTrigger` do Figma (`442:1453`): o MCP do Figma não foi usado nesta verificação. Vale olhar no passo de conferir contra os frames.
- **Documentação de testes.** `docs/web/reference/testes.md`, seção Server Actions, lista as ações que têm `actions.spec.ts` ("Hoje têm:"). A nova `tasks/search/actions.spec.ts` entra nessa lista na fase `integrate`.
- **Pilha real.** Não exercitei os cenários contra a API NestJS com PostgreSQL: rodaram contra a API falsa, sobre o build de produção. A lição "Exercitar os cenários também contra a pilha real" fica para o verificador da integração.
