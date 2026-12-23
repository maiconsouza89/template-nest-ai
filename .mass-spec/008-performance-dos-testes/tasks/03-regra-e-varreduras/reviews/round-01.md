# Rodada 01 de 03-regra-e-varreduras

Commit avaliado: `372051eb072f8e1b63dbdc711659dd3aa3c8fc87`.

## Veredito

- CA-11: atendido
- CA-12: atendido
- CA-13: atendido
- CA-14: atendido

## Achados

Nenhum. O que sustenta o veredito, além da evidência de cada cenário:

- **CA-11.** As duas listas do contrato estão em `docs/web/reference/testes.md`, O que vai em cada camada, e a frase antiga não aparece mais na documentação em vigor nem em `apps/web/`.
- **CA-12.** O verificador gerou os dois inventários de novo, com a suíte inteira: os testes do commit `5edc6981` (375 leituras, 332 combinações) e os do commit avaliado (332 leituras, 332 combinações, mais a do CA-14). As combinações são as mesmas, cada uma lida uma vez, com os temas claro e escuro e as larguras de 1440px e 390px. A Execução 1 de `evidence/CA-12.md` saiu com 1 por erro do comando do verificador: ele comparou também o "depois" gravado com o "depois" novo, e o `compare` só separa a leitura do CA-14 do segundo argumento. A comparação do cenário, na mesma execução, passou; as Execuções 2 e 3 têm só ela. O teste que saiu inteiro tem dona que falha: com o botão **Entrar** sem contraste, numa cópia do build, "the login has no violations: Claro" falhou com `color-contrast` 1,47.
- **CA-13.** 30 em 30 sozinho e 30 em 30 ao lado da suíte com 2 workers, sem novas tentativas. Numa cópia dos testes com a espera do commit anterior, o teste novo do CA-13 falhou 5 vezes em 5, e a sonda do quadro atrasado achou `color-contrast` em 8 de 26; com a espera nova, 0 em 26.
- **CA-14.** O teste novo passou 5 em 5. Por fora dele, o CA-21 no tema Escuro, contra uma cópia do build com o texto do avatar do painel em `#555`, falhou com `color-contrast` 1,63.
- **Checks**, rodados pelo verificador, todos com saída 0: `pnpm lint` (também sem cache), `pnpm build` (sem cache), `pnpm test` (223 na API e 1211 no web, sem cache), `pnpm test:int` (108) e `pnpm test:e2e` (309 na API e 608 no web).
- **Limites.** O `src/` dos apps não muda. Dos 606 testes do web, um saiu inteiro, e a dona dele está em `axe-removed.md`; seis mudaram de nome; os dois da lista e da página da tarefa viraram três; dois são novos. Nenhum foi pulado, e as tentativas do Playwright são as mesmas.

## Observações de convenção

- **A conta do menu lateral não entra na combinação.** Em `/organizations/:id` e em `/organizations/:id/danger`, a 1440px, nos dois temas, a leitura retirada de `organization-account-layout.e2e-spec.ts` tinha no menu uma conta com nome e foto, e a dona que ficou, uma conta sem nome e sem foto. O conteúdo da página é o mesmo, e o menu com nome e foto continua lido no mesmo tema e largura, em outras páginas. O critério está escrito em `axe_inventory.py` e em `axe-removed.md`, mas não na definição de combinação de `docs/web/reference/testes.md`.
- **Leituras parecidas que ficaram.** Pelo estado visível, sem o hash do conteúdo, 13 grupos ainda têm mais de uma leitura. O conteúdo difere em todos, e o plano manda não tratar a dúvida como repetição. O mais próximo de uma repetição é `/tasks` com tabela, no Escuro, a 1440px: tudo o que `shell-layout.e2e-spec.ts` ("the list has no violations: Escuro") lê fora do menu também está na leitura de `tasks-a11y.e2e-spec.ts`. Cabe às tasks de limpeza.
- **"Cada página, com os seus estados, é conferida por um arquivo só"**, no contrato, vale por combinação, como na tabela dele, e não por página: `/organizations/:id/danger`, por exemplo, é lida por `organization-a11y`, `organization-transfer` e outros. As tasks de limpeza devem consultar `axe-inventory-after.md`.

## Ambiente

Depois dos checks e das Execuções 1 e 2 de CA-12, CA-13 e CA-14, um `pnpm run` do verificador numa cópia dos testes fora da worktree disparou uma instalação automática e trocou o `apps/web/node_modules` da worktree. O verificador o apagou e o refez com `pnpm install --frozen-lockfile`. Com ele refeito, `build`, `lint` e `test` passaram de novo sem cache, e também a Execução 3 do CA-13, a suíte do commit `5edc6981` (606) e 51 testes de e2e do commit avaliado (`shell-*` e `auth*`). Nenhum arquivo versionado mudou.
