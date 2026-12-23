# Relatório da spec `008-performance-dos-testes`

<!-- Rígido: a matriz (uma linha por cenário, com o ID) e os títulos "## O que revisar" e "## Lições". Gerado por `report`; quem preenche é o verificador, com o resultado de cada cenário rodado de novo na integração. O teste que cobre o cenário e a rodada da task ficam no relatório da task, que a linha cita. -->

## Cenários

| Cenário | Task | Resultado | Evidência |
|---|---|---|---|
| CA-01 | [`01-shards`](tasks/01-shards/report.md) | atendido | `evidence/CA-01.md` |
| CA-02 | [`01-shards`](tasks/01-shards/report.md) | atendido | `evidence/CA-02.md` |
| CA-03 | [`01-shards`](tasks/01-shards/report.md) | atendido | `evidence/CA-03.md` |
| CA-04 | [`01-shards`](tasks/01-shards/report.md) | atendido | `evidence/CA-04.md` |
| CA-05 | [`01-shards`](tasks/01-shards/report.md) | atendido | `evidence/CA-05.md` |
| CA-06 | [`02-login-e-workers`](tasks/02-login-e-workers/report.md) | atendido | `evidence/CA-06.md` |
| CA-07 | [`02-login-e-workers`](tasks/02-login-e-workers/report.md) | atendido | `evidence/CA-07.md` |
| CA-08 | [`02-login-e-workers`](tasks/02-login-e-workers/report.md) | atendido | `evidence/CA-08.md` |
| CA-09 | [`02-login-e-workers`](tasks/02-login-e-workers/report.md) | atendido | `evidence/CA-09.md` |
| CA-10 | [`02-login-e-workers`](tasks/02-login-e-workers/report.md) | atendido | `evidence/CA-10.md` |
| CA-11 | [`03-regra-e-varreduras`](tasks/03-regra-e-varreduras/report.md) | atendido | `evidence/CA-11.md` |
| CA-12 | [`03-regra-e-varreduras`](tasks/03-regra-e-varreduras/report.md) | atendido | `evidence/CA-12.md` |
| CA-13 | [`03-regra-e-varreduras`](tasks/03-regra-e-varreduras/report.md) | atendido | `evidence/CA-13.md` |
| CA-14 | [`03-regra-e-varreduras`](tasks/03-regra-e-varreduras/report.md) | atendido | `evidence/CA-14.md` |
| CA-15 | [`04-limpar-conta`](tasks/04-limpar-conta/report.md) | atendido | `evidence/CA-15.md` |
| CA-16 | [`05-limpar-organizacoes`](tasks/05-limpar-organizacoes/report.md) | atendido | `evidence/CA-16.md` |
| CA-17 | [`05-limpar-organizacoes`](tasks/05-limpar-organizacoes/report.md) | atendido | `evidence/CA-17.md` |
| CA-18 | [`06-limpar-tarefas`](tasks/06-limpar-tarefas/report.md) | atendido | `evidence/CA-18.md` |
| CA-19 | [`06-limpar-tarefas`](tasks/06-limpar-tarefas/report.md) | atendido | `evidence/CA-19.md` |
| CA-20 | [`07-limpar-autenticacao`](tasks/07-limpar-autenticacao/report.md) | atendido | `evidence/CA-20.md` |
| CA-21 | [`07-limpar-autenticacao`](tasks/07-limpar-autenticacao/report.md) | atendido | `evidence/CA-21.md` |
| CA-22 | [`07-limpar-autenticacao`](tasks/07-limpar-autenticacao/report.md) | parcial: mediana de 305 s nas 3 primeiras tentativas do CI, 5 s acima da meta (aceito pelo usuário, Q-07-003 e Q-027) | `evidence/CA-22.md` |
| CA-23 | [`08-jornadas`](tasks/08-jornadas/report.md) | atendido | `evidence/CA-23.md` |
| CA-24 | [`08-jornadas`](tasks/08-jornadas/report.md) | atendido | `evidence/CA-24.md` |
| CA-25 | [`08-jornadas`](tasks/08-jornadas/report.md) | atendido | `evidence/CA-25.md` |
| CA-26 | [`08-jornadas`](tasks/08-jornadas/report.md) | atendido | `evidence/CA-26.md` |
| CA-27 | [`08-jornadas`](tasks/08-jornadas/report.md) | parcial: mediana de 305 s nas 3 primeiras tentativas do CI, 5 s acima da meta (aceito pelo usuário, Q-07-003 e Q-027) | `evidence/CA-27.md` |

## O que revisar

<!-- Caminhos críticos tocados (auth, dados, segurança), com o arquivo, para o usuário revisar o diff onde importa. -->

Resultado da rodada 1 da integração, em `reviews/round-01.md`, no commit `912d4231` (o código é o do `ea7e079f`). Checks sem cache, todos com saída 0: `pnpm lint`, `pnpm lint:docs`, `pnpm build`, `pnpm test` (223 da API e 1416 do web), `pnpm test:int` (108), `pnpm test:e2e` (309 da API e 459 do web) e `pnpm test:journey` (3).

Caminhos críticos. Nenhum código de produção mudou: em `apps/web/src` só arquivos `*.spec.*`, e em `apps/api` só o `AGENTS.md`.

- `.github/workflows/ci.yml`: a matriz com `e2e api`, `e2e web 1/4` a `4/4` e `journey`, e a dependência de `CI passed`. O passo "Install the browser of Playwright" não tem prazo próprio e parou três vezes (18 min, 4 min e 15 min 34 s).
- `apps/web/test/e2e/support.ts`: `signIn()` cria a sessão direto na API falsa e grava os dois cookies; `signInWithForm()` é o formulário; `animationsEnd()` espera a transição que ainda não começou.
- `apps/web/playwright.config.ts`: 3 workers locais, cada um com o seu par de servidores, `E2E_WORKERS` e as portas base.
- `apps/web/test/journey/` (`compose.yml`, `run.ts`, `support.ts`, `mailbox.ts`): sobe a pilha real em portas escolhidas pelo Docker e a derruba no fim; é o que garante o CA-26.
- As tabelas "teste retirado, regra, prova que fica" dos 149 e2e retirados: `evidence/removed.md` das tasks `04` a `07` e o corpo dos pull requests #111 a #114.

Pendências, sem mudança de código nesta spec:

- CA-22 e CA-27 na borda: a parte 2/4 do e2e do web (242 a 271 s) define o tempo do CI. As 12 medidas dos commits com as quatro limpezas têm mediana de 296,5 s. Os candidatos são uma quinta parte e um `timeout-minutes` no passo do navegador.
- Dois comentários dizem que o login escolhe a primeira organização, e agora é o atalho: `task-edit.e2e-spec.ts` e `active-organization-switch.e2e-spec.ts`.
- Os mocks de cookies, headers e redirect se repetem nos seis `actions.spec.ts` da autenticação.
- A regra das camadas não cita "o que um componente síncrono mostra em cada estado".
- Os oito pull requests (#106, #109, #110, #111, #112, #113, #114 e #115) estão empilhados, cada um sobre a branch do anterior, e o plano previa a `main` como base. O merge é do usuário, nessa ordem.
- Os gates das ondas 3 a 6 foram aprovados pelo orquestrador com a Q-021 ("Prossiga até concluir a spec"), sem nova consulta. A Q-027 aplica a resposta da Q-07-003 à medida da integração, também sem nova consulta.
- Na onda 4, a ordem dos merges foi `06`, `04`, `05`.

Decisões do orquestrador:

- Q-002: Entrevista 1, meta de tempo: 4 shards do e2e do web, com o CI de um PR em até 6 min agora e até 5 min depois da limpeza (hoje, 13 a 15 min). Resposta do usuário: b.
- Q-003: Entrevista 2, o que merece um e2e no web: adotar no web a regra "uma regra, uma prova". No navegador ficam o caminho feliz de cada ação, um erro por formulário e o que só existe ali (foco, layout, acessibilidade, sem JavaScript, Server Components assíncronos); as outras variações vão para o Vitest. Um e2e só sai depois que outro teste provar a mesma regra. Resposta: sim.
- Q-004: Entrevista 3, o que roda em cada PR: a suíte inteira continua obrigatória em todo PR; nada passa a rodar só na main. Resposta: a.
- Q-005: Entrevista 4, login: o signIn() de apps/web/test/e2e/support.ts cria a sessão direto na API falsa e grava também o cookie da organização ativa; os testes de login, cadastro, sessão e escolha de organização continuam pela tela, por uma função separada. Resposta: sim.
- Q-006: Entrevista 5, equilíbrio: divisão padrão do Playwright (--shard=N/4), sem lista por duração e sem fullyParallel; rever com os tempos reais do CI. Resposta: a.
- Q-007: Entrevista 6, e2e da API: job próprio, separado dos shards do web; CI passed continua o único check obrigatório. Resposta: a.
- Q-008: Entrevista 7, Dependabot: a configuração fica como está. Resposta: a.
- Q-009: Entrevista 8, varreduras de acessibilidade e mobile: tirar só as repetições (mesma página, estado, tema e largura conferidos mais de uma vez); os dois temas e as duas larguras ficam. Resposta: a.
- Q-010: Entrevista 9, jornadas: 3 testes com web, API e banco reais, num job próprio, como última entrega: cadastro com confirmação de email; convite enviado e aceito; criação e conclusão de uma tarefa. Resposta: a.
- Q-011: Entrevista 10, execução local: 3 workers por padrão, cada um com o seu servidor do web e a sua API falsa, em portas próprias, só pelo playwright.config.ts, com o número ajustável por variável de ambiente; no CI, 1 worker por shard. Resposta: sim.
- Q-012: Entrevista 11, ordem das entregas, em PRs pequenos: (1) shards e job da API; (2) login direto e workers locais; (3) a regra na documentação do web, as varreduras repetidas e a correção do teste instável shell-a11y no tema Escuro; (4 em diante) limpeza por área: conta, organizações, tarefas, autenticação; (último) as jornadas. Resposta: sim.
- Q-026: Fase integrate, documentação e changelog: nada a escrever. Cada uma das oito entregas trouxe os documentos e a entrada do changelog dela (docs/CHANGELOG.md tem as oito, de 'E2e do CI em quatro partes' a 'Três jornadas'), e pnpm lint:docs passa na branch da spec. O orquestrador acrescentou pnpm test:journey à seção Checks do .mass-spec/context.md. Ficam como pendência, sem mudança de código nesta fase: dois comentários desatualizados sobre a escolha de organização no login (task-edit.e2e-spec.ts e active-organization-switch.e2e-spec.ts), os mocks repetidos nos seis actions.spec.ts da autenticação, e o passo de instalar o navegador no CI sem prazo próprio (travou 18, 4 e 15 min em três execuções).
- Q-01-003 (01-shards): Passos 6 e 8 do plano, feitos pelo orquestrador: push da branch da task e PR da entrega em rascunho para a main (#106), pela branch da task, como o plano aprovado na Q-016 e a Q-018 pedem (o breakdown.md, Plano de integração, fala em abrir pela branch da spec; vale o plano, mais recente). PRs temporários em rascunho com a branch da task como destino: #107 (CA-03, branch temp/008-ca-03-failing-shard, commit 5b039b6c, teste apps/web/test/e2e/zz-ca-03-temporary.e2e-spec.ts que falha sempre) e #108 (CA-04, branch temp/008-ca-04-api-only, commit c41a40ea, comentário em apps/api/src/main.ts). A fechar sem merge e apagar as branches depois da leitura do verificador.
- Q-01-004 (01-shards): Passo 7 do plano, feito pelo orquestrador: execução 51194796707 do PR #106 (commit be603ebb) com 3 tentativas, uma por vez, todas success: tentativa 1 de 23:12:02Z a 23:17:02Z (5 min 00 s), tentativa 2 de 23:17:15Z a 23:22:36Z (5 min 21 s), tentativa 3 de 23:22:55Z a 23:28:22Z (5 min 27 s); mediana 5 min 21 s, abaixo dos 6 min do CA-05. Ler com 'gh run view 51194796707 --attempt N'. CA-03: execução 51194884626 do PR #107, failure só em 'Test (e2e web 4/4)' e em 'CI passed'. CA-04: execução 51194889537 do PR #108, success.
- Q-02-001 (02-login-e-workers): Passo 8 do plano (push, PR em rascunho e 3 execuções do CI) adiado: o PR #106 da 01-shards ainda está aberto em 2026-12-23, e o plano só abre o PR desta task depois do merge dele, que é do usuário. A verificação da rodada 1 segue sem as medidas do CI: CA-06 a CA-10 são provados na máquina local. As medidas do CI entram no relatório quando o PR existir.
- Q-02-002 (02-login-e-workers): Passo 8 do plano: execução 51244611046 do PR #109 (commit bfa4a557, árvore de código do d79f0fd5), 3 tentativas, uma por vez, todas success: 5 min 14 s (04:11:38Z a 04:16:52Z), 5 min 31 s (04:16:58Z a 04:22:29Z) e 5 min 01 s (04:22:48Z a 04:27:49Z); mediana 5 min 14 s, contra 5 min 21 s da 01-shards e a meta de 6 min. A parte 2/4 segue a mais lenta (276, 302 e 271 s) e define o CI; as outras ficam entre 161 e 264 s. A meta de 5 min (CA-22) depende das limpezas.
- Q-03-001 (03-regra-e-varreduras): Passo 9 do plano: PR #110 em rascunho, empilhado sobre a branch da 02-login-e-workers porque os PRs #106 e #109 seguem abertos (desvio do plano, que previa base main). Execução 51257793907 (commit 372051eb), 3 tentativas, uma por vez, todas success: 5 min 23 s, 5 min 17 s e 5 min 24 s; mediana 5 min 23 s, contra 5 min 14 s da 02 e a meta de 6 min. A parte 2/4 segue a mais lenta (276, 286 e 293 s) e define o CI; as outras ficam entre 193 e 233 s. Tirar 43 leituras do axe não reduziu o CI; a meta de 5 min (CA-22) depende das limpezas e, pelo visto, do peso da parte 2/4.
- Q-04-001 (04-limpar-conta): Passo do orquestrador: PR #112 em rascunho, empilhado sobre a branch da 06. Execução 51277771794 (árvore com 06 e 04), 3 tentativas, todas success: 5 min 10 s, 4 min 48 s e 4 min 48 s; mediana 4 min 48 s, contra 5 min 19 s da 06 e a meta de 6 min. Parte 2/4: 271, 256 e 244 s, ainda a mais lenta.
- Q-05-001 (05-limpar-organizacoes): Passo do orquestrador: PR #113 em rascunho, empilhado sobre a branch da 04. Execução 51278857592 (árvore com 06, 04 e 05), 4 tentativas. A 1ª foi cancelada pelo limite de 20 min do job: o passo 'Install the browser of Playwright' da parte 2/4 ficou parado 18 min (07:44:40Z a 08:02:54Z), antes de qualquer teste; não conta como medida. As três válidas, todas success: 4 min 46 s, 4 min 37 s e 5 min 05 s; mediana 4 min 46 s, contra 4 min 48 s da 04 e a meta de 6 min. Parte 2/4: 255, 245 e 272 s, a mais lenta.
- Q-06-001 (06-limpar-tarefas): Passo do orquestrador: PR #111 em rascunho, empilhado sobre a branch da 03. Execução 51274492653, 3 tentativas, todas success: 5 min 19 s, 8 min 02 s e 5 min 07 s; mediana 5 min 19 s, contra 5 min 23 s da 03. Na 2ª tentativa a parte 4/4 levou 437 s (186 a 198 s nas outras duas): atraso do executor, não do teste. A parte 2/4 segue a mais lenta nas outras (262 a 284 s).
- Q-07-001 (07-limpar-autenticacao): Passo 9 do plano (CA-22): PR #114 em rascunho, empilhado sobre a branch da 05 (a main ainda não recebeu os PRs anteriores). Execução 51290722716 do commit 81d9eb8d (árvore com as quatro limpezas), 3 tentativas, uma por vez, todas success: 4 min 24 s, 4 min 55 s e 4 min 56 s; mediana 4 min 55 s, dentro da meta de 5 min, contra 4 min 46 s da 05. Jobs: parte 2/4 232, 237 e 251 s (a mais lenta); 1/4 188 a 214 s; 3/4 155 a 190 s; 4/4 177 a 217 s; e2e api 51 a 69 s; lint e build 65 a 77 s. Folga pequena: 4 a 5 s em duas das três medidas. Ver com: gh run view 51290722716 --attempt N.
- Q-07-002 (07-limpar-autenticacao): CA-22 no commit corrigido 331fd730 (só acrescenta 6 testes unitários ao 81d9eb8d): execução 51299120879, 3 tentativas, todas success: 5 min 14 s, 5 min 15 s e 7 min 44 s; mediana 5 min 15 s, acima da meta de 5 min. Na 3ª, o passo 'Install the browser of Playwright' da parte 4/4 levou 3 min 56 s (15 a 23 s nas outras). O passo dos testes da parte 2/4 levou 222, 226 e 196 s; o job dela, 264, 279 e 237 s. As seis medidas das duas execuções da 07: 4:24, 4:55, 4:56, 5:14, 5:15 e 7:44. A meta fica na borda do ruído do executor; pelo task.md, a task não muda os shards e o orquestrador leva os tempos ao usuário.
- Q-08-001 (08-jornadas): Passo 10 do plano (CA-27): PR #115 em rascunho, empilhado sobre a branch da 07. Execução 51313395649 do commit ea7e079f, 4 tentativas, uma por vez, todas success. Três válidas: 4 min 29 s (269 s), 5 min 05 s (305 s) e 4 min 40 s (280 s); mediana 4 min 40 s, dentro de 5 min. Job Test (journey): 93, 85, 81 e 116 s. Parte 2/4: 242, 271, 254 e 247 s, a mais lenta. A 3ª tentativa levou 19 min 23 s e não conta como medida: o passo 'Install the browser of Playwright' da parte 3/4 ficou parado 15 min 34 s (11:00:05Z a 11:15:39Z) e os testes dela rodaram em 138 s. É a terceira vez nesta spec que esse passo trava (18 min no PR #113, 4 min no #114): atraso do executor na instalação do navegador, anterior a esta spec. Ver com: gh run view 51313395649 --attempt N.

Desvios aceitos:

- `07-limpar-autenticacao`: aceita pelo usuário em Q-07-003

## Lições

<!-- O que gerou bloqueio, rodada extra ou mudança de cenário, e o que fazer diferente. Marque as que valem para o repositório inteiro: sobem ao context.md no gate final. -->

- `07-limpar-autenticacao` precisou de 2 rodadas.
- Mudança de cenário na entrega, Q-027: Integração, rodada 1: CA-22 e CA-27 parciais. Pela regra da spec, as 3 primeiras tentativas do CI no código integrado (ea7e079f, execução 51313395649) deram 269, 305 e 1163 s, mediana de 305 s, 5 s acima da meta; na 3ª a instalação do navegador da parte 3/4 parou 934 s. Trocando a 3ª pela 4ª, 280 s. O resto está atendido. A integração fecha com a aceitação que o usuário já deu na Q-07-003 da task 07-limpar-autenticacao?
- Mudança de cenário na entrega, Q-07-003: CA-22 na borda: no PR #114 a mediana do CI foi 4 min 55 s no commit 81d9eb8d e 5 min 15 s no commit corrigido 331fd730 (Q-07-001 e Q-07-002). Como seguimos?

Candidatas ao `context.md`, a decidir pelo usuário no gate final:

- **Meta de tempo de CI se escreve com folga e com a regra do que não conta.** A meta de 5 min ficou na borda do ruído do executor (medianas de 4 min 40 s a 5 min 15 s com o mesmo código), e a spec só excluía a fila. Ao escrever uma meta de tempo, diga o que fazer com uma tentativa em que um passo de infraestrutura para, e meça o ruído antes de fixar o número.
- **Com `--shard`, o tempo é o da parte mais lenta, e não o do número de testes.** A parte 2/4 tinha menos testes (106) e os arquivos mais lentos; tirar 149 e2e baixou o CI de 5 min 21 s para cerca de 4 min 50 s. Antes de prometer um ganho com limpeza, veja em que parte caem os testes retirados.
- **Subagentes em paralelo não dividem a pasta de rascunho.** Na onda 4, o `breaks.py` de uma task foi sobrescrito pelo de outra e quebrou código na worktree errada. Cada plano dá à task uma subpasta própria do scratchpad e portas próprias.
- **Quebra temporária como prova de cobertura pega teste vazio.** Antes de retirar um e2e, quebrar a regra e ver falhar a prova que fica achou um teste que passava sem conferir nada (`getByText` não acha texto em `noscript`) e a regra sem prova que reprovou a rodada 1 da `07`.
- **Medida de CI que é passo do orquestrador entra no relatório da task antes do merge.** Com os pull requests empilhados, a medida só existe depois do push; o verificador da task julga sem ela, e o cenário de tempo fica para a integração.
