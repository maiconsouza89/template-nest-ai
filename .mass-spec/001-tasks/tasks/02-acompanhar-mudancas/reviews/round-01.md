# Rodada 01 de 02-acompanhar-mudancas

## Veredito

- CA-04: atendido
- CA-08: atendido
- CA-09: atendido
- CA-10: atendido
- CA-11: atendido

## Achados

Nenhum. Commit avaliado: `d68b582267e05ec6d077a64de96d9b745d7ac625`.

O que foi conferido, por item do briefing:

1. Teste por cenário: `apps/web/test/e2e/active-organization-changes.e2e-spec.ts` tem um teste com o ID de cada cenário, e cada um monta o Dado, faz o Quando pela tela e afirma o Então (CA-04: modal aberto e nenhuma ativa no cabeçalho depois do logout e do novo login; CA-08 e CA-09: cabeçalho com a organização nova e nenhum `dialog`; CA-10: cabeçalho "Globex", nenhum `dialog` e o cookie com o id da Globex; CA-11: modal em `/tasks` com exatamente "Globex" e "Initech"). Há ainda um teste sem ID para a sessão encerrada por fora, sem logout, que é o caso que só `resetActiveOrganization()` atende.
2. Os seis testes do arquivo passam (`6 passed`), rodados no build feito desta árvore (`apps/web/.next` apagado antes do `pnpm build`). Um por cenário está em `evidence/CA-NN.md`, execução 1.
3. Por fora do teste: um script meu (`probe.mjs`, fora do repositório, sem os helpers do `support.ts`) subiu a API falsa (4912) e o servidor standalone (3912) e repetiu cada cenário num Chromium, conferindo cabeçalho, modal e o cookie `__Host-Http-organization`. Todas as afirmações deram `ok`: execução 2 de cada `evidence/CA-NN.md`, com a captura de tela na execução 3.
4. Contrato: a task não tem contrato próprio. Do contrato de `01-organizacao-ativa`: `resetActiveOrganization()` existe em `apps/web/src/lib/session/active-organization.ts`, não lê o cookie, grava a única organização, apaga com várias ou nenhuma, devolve o estado e deixa o cookie como estava quando a API não responde (retorno antes da escrita); `syncActiveOrganization(preferredId?)` manteve o comportamento. Criação e aceite chamam `syncActiveOrganization(answer.data.id)`, a saída chama `syncActiveOrganization()` e o login chama `resetActiveOrganization()` (Q-030).
5. Limites: o diff de `apps/` só toca as quatro Server Actions, `active-organization.ts`, três specs e o e2e novo. Nenhum teste removido ou pulado; os specs de unidade que mudaram (`create/actions.spec.ts`, `leave/actions.spec.ts`, `active-organization-choice.spec.ts`) só ganharam afirmações. Nenhuma dependência nova, nenhuma mudança na API, no cabeçalho ou na página da organização; nenhuma ação ⚠️. O login usar `resetActiveOrganization()` em vez de `syncActiveOrganization()`, que o `task.md` cita, está coberto pela decisão Q-030.
6. Convenções: o cookie só é lido e gravado em `active-organization.ts`; as chamadas ficam nas Server Actions, antes do `redirect()`; o axe roda na confirmação do CA-08 e no `/tasks` do CA-11; commit em Conventional Commits, em inglês.
7. Checks, todos rodados por mim da raiz da worktree, com saída 0:
   - `pnpm lint` (as tasks do turbo repetidas com `--force`: 6 de 6, 0 em cache; prettier sem diferenças);
   - `pnpm build --force` (2 de 2);
   - `pnpm test --force` (api: 97 testes; web: 57 arquivos, 362 testes);
   - `pnpm test:int` (api: 61 testes);
   - `E2E_WEB_PORT=3912 E2E_FAKE_API_PORT=4912 pnpm test:e2e` (api: 172 testes; web: 192 testes do Playwright).

## Observações de convenção

- `docs/web/reference/testes.md` (Unidade) diz que as Server Actions são cobertas só pelo e2e, mas `create/actions.spec.ts` e `leave/actions.spec.ts` já existiam antes desta task e ela só os acompanhou, com `syncActiveOrganization` em mock. As chamadas reais são provadas no e2e. Não reprova.
- O CA-04, sozinho, já passava antes desta task (o logout apaga o cookie, da `01-organizacao-ativa`); quem falha sem a implementação é o teste sem ID da sessão encerrada por fora. O plano já diz isso.
- No log do `pnpm test:e2e` pelo turbo, parte das linhas do Playwright não aparece (a numeração salta), embora o total feche em `192 passed`, o mesmo número do `playwright test --list`. Por isso o arquivo da task foi rodado também direto, com `6 passed`.
