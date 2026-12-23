# Rodada 02 de 07-limpar-autenticacao

## Veredito

- CA-20: atendido
- CA-21: atendido
- CA-22: parcial

## Achados

### 1. CA-22: a meta foi atingida num commit e passou 15 s no commit avaliado

- **Esperado:** mediana de até 300 s em 3 execuções do CI no mesmo commit, depois das quatro limpezas.
- **Observado:**

| Execução | Commit | Três tentativas | Mediana |
|---|---|---|---|
| 51290722716 | `81d9eb8d`, com as quatro limpezas | 264, 295 e 296 s | 295 s, dentro da meta |
| 51299120879 | `331fd730`, o avaliado | 314, 315 e 464 s | 315 s, 15 s acima |

- As seis tentativas terminaram com sucesso. No commit avaliado, nenhum job esperou mais de 22 s por um executor. Nas duas primeiras tentativas dele, a parte 2/4 do e2e do web é o job mais longo, com 264 e 279 s; na terceira, é a 4/4, com 431 s.
- Os dois commits só diferem em 6 testes unitários, na documentação e em `.mass-spec/`. A diferença não vem dos e2e, que são os mesmos. O ruído do executor é a explicação provável, mas não foi provada.
- **Decisão do usuário:** a Q-07-003 registra que o usuário aceitou o resultado como está. O veredito fica **parcial** porque descreve a medida, e não a aceitação.
- **Correção:** nenhuma. O `task.md` proíbe mudar os shards para chegar à meta, e a aceitação da Q-07-003 cobre o achado.
- **Evidência:** `evidence/CA-22.md`, no commit `331fd730`: a execução 2 (saída 0) e a execução 3 (saída 1). A execução 4 repete a 2 por engano.

### 2. Os achados da rodada 01 estão corrigidos

- **CA-20, o nome que fica depois da recusa:** "keeps the name after a refusal of the API", em `invitation-register-form.spec.tsx`, falha sem o `defaultValue`. A regra e a prova estão no `removed.md`, na quebra `56` e no corpo do PR #114.
- **CA-21, as três recusas sem teste:** o 400 de um email, o 401 na criação da tarefa e o 404 da organização têm teste, e cada quebra faz falhar o seu.
- **Observação da rodada 01:** o motivo da primeira recusa em Convites também ganhou teste.

### 3. Conferidos sem falha

- **CA-20:** os 55 testes que saíram são os 55 da tabela, e a tabela do PR é igual à do `removed.md`. Refiz num clone as 60 quebras, 56 com provas do Vitest e 4 com provas do e2e, e toda prova apontada falhou com a sua. Nenhum teste retirado era prova das tasks `04`, `05` ou `06`.
- **CA-21:** os 98 testes `CA-21` dos seis `actions.spec.ts` passam. Quebrei 49 pontos das ações, dos textos e dos formulários, um por vez, e todos fizeram um teste falhar (`evidence/support/mutants.py`).
- **Contrato:** a task não tem contrato.
- **Limites:** em `apps/`, o diff só toca testes e o `support.ts` dos e2e. Não há `skip`, retry nem asserção afrouxada nos testes que ficam, e os shards não mudam. As cinco funções que saíram do `support.ts` não têm mais uso.
- **Checks**, rodados sem o cache do Turborepo, todos com saída 0: `pnpm lint`, `pnpm lint:docs`, `pnpm build`, `pnpm test` (223 da API e 1416 do web), `pnpm test:int` (108) e `pnpm test:e2e` (309 da API e 459 do web, com 3 workers).

## Observações de convenção

- A `08-jornadas` acrescenta um job e tem a mesma meta de 5 min (CA-27), sem folga hoje.
