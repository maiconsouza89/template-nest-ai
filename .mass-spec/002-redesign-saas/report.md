# Relatório da spec `002-redesign-saas`

<!-- Rígido: a matriz (uma linha por cenário, com o ID) e os títulos "## O que revisar" e "## Lições". Gerado por `report`; quem preenche é o verificador, com o resultado de cada cenário rodado de novo na integração. O teste que cobre o cenário e a rodada da task ficam no relatório da task, que a linha cita. -->

## Cenários

| Cenário | Task | Resultado | Evidência |
|---|---|---|---|
| CA-01 | [`01-shell`](tasks/01-shell/report.md) | atendido (e2e e pilha real, `239b995`) | `evidence/CA-01.md` |
| CA-02 | [`01-shell`](tasks/01-shell/report.md) | atendido (e2e e pilha real, `239b995`) | `evidence/CA-02.md` |
| CA-03 | [`01-shell`](tasks/01-shell/report.md) | atendido (e2e e pilha real, `239b995`) | `evidence/CA-03.md` |
| CA-04 | [`02-seletor-de-organizacao`](tasks/02-seletor-de-organizacao/report.md) | atendido (e2e e pilha real, `239b995`) | `evidence/CA-04.md` |
| CA-05 | [`02-seletor-de-organizacao`](tasks/02-seletor-de-organizacao/report.md) | atendido (e2e e pilha real, `239b995`) | `evidence/CA-05.md` |
| CA-06 | [`02-seletor-de-organizacao`](tasks/02-seletor-de-organizacao/report.md) | atendido (e2e e pilha real, `239b995`) | `evidence/CA-06.md` |
| CA-07 | [`01-shell`](tasks/01-shell/report.md) | atendido (e2e e pilha real, `239b995`) | `evidence/CA-07.md` |
| CA-08 | [`05-tema`](tasks/05-tema/report.md) | atendido (e2e e pilha real, `239b995`) | `evidence/CA-08.md` |
| CA-09 | [`03-conta-e-inicio`](tasks/03-conta-e-inicio/report.md) | atendido (e2e e pilha real, `239b995`) | `evidence/CA-09.md` |
| CA-10 | [`04-recolher-e-celular`](tasks/04-recolher-e-celular/report.md) | atendido (e2e e pilha real, `239b995`) | `evidence/CA-10.md` |
| CA-11 | [`04-recolher-e-celular`](tasks/04-recolher-e-celular/report.md) | atendido (e2e e pilha real, `239b995`) | `evidence/CA-11.md` |
| CA-12 | [`04-recolher-e-celular`](tasks/04-recolher-e-celular/report.md) | atendido (e2e e pilha real, `239b995`) | `evidence/CA-12.md` |
| CA-13 | [`04-recolher-e-celular`](tasks/04-recolher-e-celular/report.md) | atendido (e2e e pilha real, `239b995`) | `evidence/CA-13.md` |
| CA-14 | [`04-recolher-e-celular`](tasks/04-recolher-e-celular/report.md) | atendido (e2e e pilha real, `239b995`) | `evidence/CA-14.md` |
| CA-15 | [`05-tema`](tasks/05-tema/report.md) | atendido (e2e e pilha real, `239b995`) | `evidence/CA-15.md` |
| CA-16 | [`05-tema`](tasks/05-tema/report.md) | atendido (e2e e pilha real, `239b995`) | `evidence/CA-16.md` |
| CA-17 | [`05-tema`](tasks/05-tema/report.md) | atendido (e2e e pilha real, `239b995`) | `evidence/CA-17.md` |
| CA-18 | [`03-conta-e-inicio`](tasks/03-conta-e-inicio/report.md) | atendido (e2e e pilha real, `239b995`) | `evidence/CA-18.md` |
| CA-19 | [`03-conta-e-inicio`](tasks/03-conta-e-inicio/report.md) | atendido (e2e e pilha real, `239b995`) | `evidence/CA-19.md` |
| CA-20 | [`01-shell`](tasks/01-shell/report.md) | atendido (e2e e pilha real, `239b995`) | `evidence/CA-20.md` |
| CA-21 | [`05-tema`](tasks/05-tema/report.md) | atendido (e2e e pilha real, `239b995`) | `evidence/CA-21.md` |
| CA-22 | [`06-paginas-de-autenticacao`](tasks/06-paginas-de-autenticacao/report.md) | atendido (e2e e pilha real, `239b995`) | `evidence/CA-22.md` |

## O que revisar

<!-- Caminhos críticos tocados (auth, dados, segurança), com o arquivo, para o usuário revisar o diff onde importa. -->

Caminhos críticos:

- **Sessão e acesso.**
  - `apps/web/src/lib/session/route-access.ts`: `/` sai de `PUBLIC_ROUTES`. Toda página com sessão passa a depender do proxy para ir ao login.
  - `apps/web/src/features/auth/user-menu/actions.ts`: o logout redireciona a `loginPath('/')` (Q-03-001). Encerrar a sessão na API e apagar os cookies não mudou: conferido na pilha real.
- **Início sem `getCurrentUser()`.** `apps/web/src/features/home/home-greeting.tsx` faz a checagem de sessão à mão (`getSessionToken()` + `fetchUser()`), para abrir com a API fora do ar. É a exceção da Q-022 à regra "toda página nasce fechada"; vale revisar se uma sessão recusada sempre cai no `endSessionPath`.
- **Scripts inline antes da hidratação, com `dangerouslySetInnerHTML`.**
  - `apps/web/src/lib/theme/theme-script.tsx` e `apps/web/src/features/shell/sidebar-state.tsx` montam o script a partir do `toString()` de funções do próprio código, com o único valor externo passado por `JSON.stringify`.
  - Nada vem do usuário nem da URL. Mesmo assim, é o ponto a olhar se a CSP do web ficar mais estrita (exigiria nonce ou hash).
- **Componentes do shadcn mudados à mão**, que um `--overwrite` desfaz: `apps/web/src/components/ui/sidebar.tsx` (cookie de 1 ano com `SameSite=Lax`, `stateScript`, `suppressHydrationWarning`) e `tooltip.tsx` (`container`). A lista completa está em `docs/web/reference/componentes.md`, "O que o template mudou".
- **Pendente para o usuário (Q-06-001 (2)).** O link "Criar conta" do login não repassa o `next`.
- **Pequenas pendências da rodada de integração** (observações, não reprovam; `reviews/round-01.md`):
  - O comentário velho em `sign-up.e2e-spec.ts` ("Until the login links to it again").
  - A ordem alfabética de "Menu da conta" e "Menu lateral" no glossário.
  - As traduções pt-BR à mão em `sheet.tsx` e `sidebar.tsx`, sem o comentário que o documento de componentes passou a exigir.

Decisões do orquestrador:

- Q-002: Conflito com a skill: o repositório não tem fluxo de spec próprio (vale a skill), mas esta spec tem trabalho que não é código: o design no Figma. Pela Q21 do brief, o orquestrador executa o Figma pelo MCP, em etapas revisadas pelo usuário; esse trabalho não vira task de implementador nem passa pelo verificador. O código (API e web) segue o fluxo normal da skill.
- Q-024: Planos da onda 2, decisões do orquestrador que vão ao gate: (1) Q-023: desenhei no Figma a seção 'Autenticação · convite' nas páginas Telas no computador (357:1036) e Telas no celular (357:1796), com register-invitation e accept-invitation (signed-out, com a conta do convite, other-account, invalid), clonados dos frames aprovados de register e verify-email; (2) áreas do breakdown: a 03 ganha organizations-list.e2e-spec.ts e session.e2e-spec.ts; a 06 ganha src/features/auth/auth-page.tsx, auth-links.tsx e src/features/invitations/ (só visual); (3) 04: o estado do sidebar fica no cookie sidebar_state que o componente do shadcn já grava, lido só por script inline, com validade de 1 ano em vez de 7 dias; (4) 03: o logout não muda e, com '/' fechada, a URL depois de Sair é /login?next=%2F; o teste do link Organizações do menu antigo sai, coberto pelo CA-04 da 02; a descrição 'Mostra se a API está no ar e responde.' do link do Início vem do frame 170:56.
- Q-026: Regressão dos merges da 02 e da 03: a primeira execução de pnpm test:e2e depois do merge da 02 falhou no web (24 falharam, 6 passaram: o primeiro teste de 24 arquivos falhou no login, e o resto de cada arquivo foi pulado). O orquestrador não viu a falha (o comando terminava em tail e devolveu 0), marcou a 02 como merged, removeu a worktree e integrou a 03. Refeita com 02 e 03 integradas, com o código de saída gravado à parte: pnpm lint, build, test e test:int passam; pnpm test:e2e passa (API 172, web 247). Causa da primeira falha não confirmada; hipótese: outra execução usando a API falsa das portas padrão 3901/4901 ao mesmo tempo (o turbo.json em modo estrito não repassa E2E_WEB_PORT/E2E_FAKE_API_PORT a pnpm test:e2e da raiz, como o verificador da 03 observou). O verificador de integração roda tudo de novo.
- Q-030: Fase integrate, documentação: escrita por um subagente com a skill documentation-writer, só em docs/ (quatro documentos novos em docs/web: reference/shell.md, reference/tema.md, how-to/adicionar-um-item-a-navegacao.md, explanation/por-que-o-tema-e-o-menu-lateral-nao-sao-lidos-no-servidor.md; CHANGELOG, glossário e os documentos do web afetados). O orquestrador acrescentou os quatro documentos ao índice de apps/web/AGENTS.md e corrigiu a linha do web no README.md ('/' pede login). Sem ADR: a decisão de tema e sidebar só no cliente é barata de reverter (fica na explanation). Correção da hipótese de Q-026: apps/web/turbo.json já repassa E2E_* (passThroughEnv), então pnpm test:e2e da raiz repassa as portas; a causa confirmada das falhas é o .next restaurado do cache sobre outro build (Q-06-002), registrada em docs/web/reference/testes.md.
- Q-01-001 (01-shell): Regressão da 01-shell falhou em pnpm test:e2e (web), de forma intermitente: task-edit.e2e-spec.ts CA-28 (4 de 7 execuções do arquivo) abre com o diálogo 'Escolha a organização', e CA-27 falhou uma vez no axe (document-title). Hipótese: signIn de support.ts espera header(page) conter a conta, e header agora é o sidebar, que mostra a conta antes de a escolha da organização terminar. O CLI não reabre verified para fixing; disparo um implementador de correção na task, fora do loop de rodadas (orchestrate.md, Merges, passo 3), e só marco merged com todos os checks passando. A correção não passa pelo verificador da task: o verificador de integração a confere.
- Q-03-001 (03-conta-e-inicio): Desvio aceito pelo orquestrador: o logout passa a redirect(loginPath('/')) em vez de redirect('/'). Com '/' fechada, o redirect da Server Action para '/' mostrava o login com a URL ainda em '/'; o destino final é o mesmo que o usuário aprovou na Q-024 (/login?next=%2F) e o que o CA-09 pede (spec.md, CA-09). Encerrar a sessão e apagar os cookies não muda. O verificador de integração confere.
- Q-06-001 (06-paginas-de-autenticacao): Retorno da rodada 1 da 06, decisões do orquestrador: (1) aceito o conserto fora do plano em src/features/invitations: o botão outline 'Criar conta' de /accept-invitation recebia classes sem cn e ficava sem borda; é visual, dentro da área da task e do frame 357:1072. (2) O link 'Criar conta' do login vai a /register sem repassar o next: fica como está, porque é o que o CA-22 e as Premissas de Páginas de autenticação pedem (spec.md) e repassar mudaria o comportamento do cadastro, fora do escopo; vai ao usuário no relatório final. (3) A classe duplicada entre auth e invitations fica: compartilhar exigiria arquivo fora das áreas.
- Q-06-002 (06-paginas-de-autenticacao): Conferência do plano de integração depois do merge da 06 (build standalone, API falsa, capturas a 1440px e a 390px): /login, /register, /forgot-password, /reset-password, /verify-email, /register?invitation= e /accept-invitation (sem sessão, com outra conta, com a conta do convite) seguem a estrutura dos frames aprovados: coluna sem cartão, título e descrição centralizados, botão principal centralizado, links abaixo. O texto do estado 'outra conta' fica em cinza, como a descrição do frame 357:1117. Sem diferença a levar ao usuário.
- Q-05-001 (05-tema): Regressão da 05: a task rodou na própria branch de integração (sem merge), e o verificador da rodada 2 rodou os cinco checks no commit f221198 dessa branch (lint, build, test, test:int, test:e2e: API 172, web 265, todos com saída 0). O código integrado é o mesmo commit; o orquestrador não repetiu os checks, e o verificador de integração roda tudo de novo.

Desvios aceitos:

Nenhum desvio aceito.

## Lições

<!-- O que gerou bloqueio, rodada extra ou mudança de cenário, e o que fazer diferente. Marque as que valem para o repositório inteiro: sobem ao context.md no gate final. -->

- `01-shell` precisou de 2 rodadas.
- `02-seletor-de-organizacao` precisou de 2 rodadas.
- `04-recolher-e-celular` precisou de 2 rodadas.
- `05-tema` precisou de 2 rodadas.
- **Rodadas extras.** Três das quatro rodadas extras vieram de um teste que media a coisa errada ou media de menos. A da 01 apagou um teste em vez de trocá-lo. A da 04 media o CA-12 sem limitar a rede, e o sidebar piscava aberto. A da 05 media o CA-16 numa página que redirecionava. A da 02 veio de outra causa: o visual divergia do frame sem ter voltado ao usuário.
- **Primeira pintura.** Para provar a primeira pintura, registre o estado em todo `requestAnimationFrame` desde o primeiro quadro, com a rede limitada pelo CDP, e confira o caminho da página medida.
- **(Repositório) Os checks de e2e exigem o build do commit e as portas livres.** Antes de rodar os e2e do web, apague `apps/web/.next` e force o build (`pnpm exec turbo run build --force`). Confira também que nada escuta em 3901/4901: o Playwright reaproveita, fora do CI, um servidor que já esteja nas portas. Um `.next` restaurado do cache sobre outro build derrubou o `pnpm test:e2e` (Q-026, Q-06-002). E grave o código de saída de cada check à parte: um `| tail` escondeu uma falha (Q-026).
- **(Repositório) Regra escrita na documentação durante a fase `integrate` só vale para o código já existente se for conferida ali.** O `docs/web/reference/componentes.md` passou a dizer que toda mudança à mão em `ui/` tem comentário, mas as traduções da 01 não têm. Ao escrever uma regra nova num documento, confira o código que ela já cobre, ou ponha a regra no `context.md`, Convenções, para valer a partir da spec seguinte.
