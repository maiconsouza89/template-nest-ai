# Rodada 01 de integration

Commit avaliado: `912d42310077073ee9d9424ba3e944e9fded119c`. Fora de `.mass-spec/`, o código é o mesmo do `ea7e079f`, que o CI mediu.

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
- CA-22: parcial
- CA-23: atendido
- CA-24: atendido
- CA-25: atendido
- CA-26: atendido
- CA-27: parcial

## Achados

### 1. CA-22 e CA-27: a mediana de 3 execuções do CI passa 5 s da meta

- **Esperado:** mediana de até 300 s em 3 execuções do mesmo commit, sem fila de jobs. A spec (Premissas) diz que "o valor que conta é a mediana de 3 execuções do mesmo commit" e só exclui a fila.
- **Observado:** no código integrado, as três primeiras tentativas da execução 51313395649 levaram 269, 305 e 1163 s. A mediana é **305 s**. Nenhum job esperou mais de 22 s por um executor.
- **O que depende da conta:** na 3ª tentativa, a instalação do navegador da parte 3/4 ficou parada (934 s no passo), e depois dela houve uma 4ª, de 280 s. Trocar a 3ª pela 4ª, ou somar as medidas, põe a mediana dentro da meta:

  | Medidas do código integrado | Mediana |
  |---|---|
  | Tentativas 1 a 3, a regra da spec | **305 s, 5 s acima** |
  | Tentativas 1, 2 e 4 | 280 s |
  | As quatro tentativas | 292,5 s |
  | As quatro e a execução 51324320609, do `9bb96328`, com o mesmo código (297 s) | 297 s |

- **Os outros commits com as quatro limpezas**, antes das jornadas: `81d9eb8d` com 295 s, dentro; `331fd730` com 315 s, acima; `7d99f61a` com uma medida só, 262 s. As 12 medidas juntas dão 296,5 s. O CI fica em torno de 5 min, sem folga.
- **O que está atendido no CA-27:** `Test (journey)` passa nas quatro tentativas (81 a 116 s), e `CI passed`, a única verificação exigida na `main`, depende dele. Ele nunca é o job mais longo.
- **Causa:** sem travamento, quem define o tempo é a parte 2/4 do e2e do web (242 a 271 s no código integrado). A instalação do navegador, que não tem prazo próprio, soma minutos quando para.
- **Aceitação registrada:** a Q-07-003 (`tasks/07-limpar-autenticacao/questions.md`) registra que o usuário aceitou a meta na borda, também para o CA-27. O veredito descreve a medida, e não essa aceitação. Encerrar com ela cabe ao orquestrador e ao usuário.
- **Se for para corrigir:** a spec pede para levar os tempos ao usuário e exige perguntar antes de mudar os shards. Os candidatos são uma quinta parte e um `timeout-minutes` no passo "Install the browser of Playwright".
- **Evidência:** a execução 2 de `evidence/CA-22.md` e de `evidence/CA-27.md`, as duas com saída 1. A execução 1 de cada uma saiu com 0 por erro do meu script: ele decidia pela conta com as quatro tentativas e pela conta sem a que parou. Corrigi `evidence/support/ci.py` para decidir pela regra da spec.

### 2. O que sustenta os outros vereditos

- **CA-01 e CA-02:** nas quatro tentativas, 130 + 106 + 111 + 112 = 459 testes, a suíte inteira, cada um numa parte só, sem instável nem pulado. `Test (e2e api)` passa com 309 testes e não instala o navegador.
- **CA-03 e CA-04:** os pull requests de prova (execuções 51194884626 e 51194889537) são do commit da `01-shards`, e não do integrado. No `HEAD`, conferi no `ci.yml` o `fail-fast` desligado e a dependência de `CI passed`; num clone, com só `apps/api` mudado, `--affected` não escolhe nenhum e2e do web.
- **CA-05:** 300, 321 e 327 s no commit da `01-shards`; mediana de 321 s para a meta de 360 s.
- **CA-06 e CA-07:** o atalho faz 0 chamadas de login e o formulário faz 1, e os dois deixam os mesmos cookies. Seis quebras do atalho fazem o teste do cenário falhar.
- **CA-08:** com o login do formulário sem gravar a sessão, a suíte inteira tem 22 falhas, entre elas uma em cada arquivo de login, sessão e organização ativa. Sem o modo serial, falham 9 dos 10 testes de `session`, 4 dos 6 de `active-organization`, 2 dos 3 de `active-organization-changes` e 2 dos 8 de `auth`.
- **CA-09 e CA-10:** 459 testes com 3 workers em 4,7 min, cada worker só com o próprio par de servidores. Com essa execução em andamento, uma segunda, noutro clone, com 1 worker e as portas 3911 e 4911, também passa.
- **CA-11:** a seção "O que vai em cada camada" está em `docs/web/reference/testes.md`, e o `AGENTS.md` do web manda lê-la.
- **CA-12:** as mesmas 332 combinações de tela, tema e largura de antes, agora com 332 leituras do axe (eram 375).
- **CA-13:** 30 de 30 repetições passam, e outras 30 de 30 com a CPU ocupada.
- **CA-14:** com um contraste baixo posto no `globals.css` de um clone, o teste do tema escuro falha e aponta 1,63.
- **CA-15, CA-16, CA-18 e CA-20:** os e2e que saíram são os das tabelas (26, 42, 26 e 55), iguais às dos pull requests. Refiz as quebras em clones, unitárias e de e2e, e nenhuma prova apontada deixou de falhar.
- **CA-17, CA-19 e CA-21:** quebrei os ramos das Server Actions um por vez, e todos fizeram um teste falhar.
- **CA-23 a CA-25:** as três jornadas passam. Uma sonda minha repete cada fluxo e lê o banco, e cada jornada falha com a regra dela quebrada na API de um clone.
- **CA-26:** os dados do banco, o bucket, os volumes e o total de emails do ambiente de desenvolvimento são os mesmos antes e depois, também depois de um `SIGINT`. Nenhum container, rede ou processo das jornadas sobra.

### 3. Itens 4 a 7: nenhuma falha

- **Contrato:** nomes dos jobs, comandos, variáveis e portas são os dos contratos.
- **Limites:** em `apps/web/src` só mudaram arquivos `*.spec.*`; em `apps/api`, só o `AGENTS.md`. `pnpm-lock.yaml` e `turbo.json` não mudaram. Não há `skip`, `only` nem `fixme` novos, e os retries são os mesmos. O e2e do web foi de 604 para 459 testes: saíram os 149 das tabelas e 1 leitura repetida do axe, e entraram 5. Os que ficaram só perderam leituras do axe que o inventário do CA-12 cobre.
- **Checks**, no `HEAD` e sem o cache do Turborepo, todos com saída 0: `pnpm lint`, `pnpm lint:docs`, `pnpm build`, `pnpm test` (223 da API e 1416 do web), `pnpm test:int` (108), `pnpm test:e2e` (309 da API e 459 do web) e `pnpm test:journey` (3).
- **Documentação:** cada uma das oito entregas tem a entrada dela no changelog, e `testes.md`, `entrega.md`, `monorepo.md` e `glossario.md` descrevem o estado atual.

## Observações de convenção

- Dois comentários dizem que o login escolhe a primeira organização, mas quem escolhe agora é o atalho dos testes: `apps/web/test/e2e/active-organization-switch.e2e-spec.ts` ("the login chooses the first") e `apps/web/test/e2e/task-edit.e2e-spec.ts` ("The dialog of the login chooses the first"). A Q-026 já os lista.
- As imagens dos containers se repetem em `apps/web/test/journey/compose.yml` e no `docker-compose.yml`. Hoje são iguais, e a regra está escrita em `testes.md`, mas nenhum check a confere.
- Os seis `actions.spec.ts` da autenticação e dos primeiros passos repetem os mesmos mocks (Q-026).
- O Mailpit de desenvolvimento estava vazio na conferência do CA-26: a prova é que nenhum email chegou lá, e não que um email existente foi preservado.
- A execução 2 de `evidence/CA-06.md` e a de `evidence/CA-07.md`, com saída 2, são erro meu: o clone tinha um arquivo sobrando. Vale a execução 3 de cada uma.
- `evidence/CA-12.md` termina com um `BrokenPipeError`: o meu comando cortou a tabela do inventário com um `head`. A comparação das combinações roda antes disso, e passou.
