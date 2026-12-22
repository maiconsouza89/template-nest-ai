# Rodada 02 de integration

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
- CA-38: atendido
- CA-39: atendido
- CA-40: atendido
- CA-41: atendido
- CA-42: atendido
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
- CA-55: atendido
- CA-56: atendido
- CA-57: atendido
- CA-58: atendido
- CA-59: atendido
- CA-60: atendido
- CA-61: atendido
- CA-62: atendido
- CA-63: atendido
- CA-64: atendido
- CA-65: atendido
- CA-66: atendido
- CA-67: atendido
- CA-68: atendido
- CA-69: atendido
- CA-70: atendido
- CA-71: atendido
- CA-72: atendido
- CA-73: atendido
- CA-74: atendido

Avaliei o commit `6ea6705e`. Depois da rodada 01 (`71a6bb1`), ele só muda documentação: `apps/web/AGENTS.md`, `docs/CHANGELOG.md`, `docs/adr/0026-…` e `docs/adr/index.md`, além dos arquivos da própria pasta `.mass-spec/`. Nenhum arquivo de código, teste ou configuração mudou (`git diff --stat 71a6bb1 6ea6705e`). Mesmo assim, rodei tudo de novo neste commit:

- Os testes de cada cenário, um a um: 90 execuções, todas com saída 0 e pelo menos um teste passando (`evidence/CA-NN.md`, seção do commit `6ea6705e`). Usei o `evidence/support/record.sh`, com a API falsa em :4901 e o web standalone do build em :3901.
- CA-55, CA-59 e CA-63 também na pilha real, com o `evidence/support/exercise.mjs`: a API NestJS do build em :4950, `TRUST_PROXY=loopback`, o banco próprio `verify007` (migrado e apagado no fim) e o Mailpit; e o web standalone em :3950. Os três saíram com 0.
- CA-72: reexecutei o `check_ca72_r02.py` da `01-design`, rodada 02. Saiu com 0.

## Achados

Nenhum. Os dois achados da rodada 01 estão resolvidos.

1. **ADR das dependências `sonner` e `cmdk`.**
   - `docs/adr/0026-usar-sonner-nos-toasts-e-cmdk-na-paleta-de-comandos.md` está no formato dos outros ADRs, com o mesmo front-matter e as mesmas seções.
   - Ele registra a decisão e as duas alternativas que perderam: o Toast do Base UI e a paleta sobre o Autocomplete ou o Combobox do Base UI.
   - Registra também o aceite dos quatro `@radix-ui/*` transitivos, ao lado do ADR 0020.
   - Conferi as afirmações dele no código:
     - `apps/web/node_modules/cmdk/package.json` lista os quatro `@radix-ui/*`.
     - `apps/web/src/components/ui/command.tsx` abre o `CommandDialog` no `Dialog` de `@/components/ui/dialog`, o do Base UI.
     - Nada em `apps/web/src` importa `@radix-ui`.
   - A linha nova está em `docs/adr/index.md`, e o link está na entrada do CHANGELOG, no parágrafo das dependências e na lista de documentos.
   - O `pnpm lint:docs` (remark-validate-links) passa.
2. **Rota bloqueante no `apps/web/AGENTS.md`.** A linha 56 agora diz "hoje, a área da organização, a área da conta e `/getting-started`", com o link para a seção Rota bloqueante. Isso bate com `docs/web/reference/arquitetura.md` ("Há três hoje") e com o `.mass-spec/context.md`.

## Observações de convenção

1. **Checks, todos rodados por mim no `6ea6705e`.** Antes, apaguei `apps/web/.next`, menos `.next/dev`, que é de um `next dev` do usuário em :3000. As portas 3901/4901 estavam livres, e gravei o código de saída de cada check à parte. Todos saíram com 0. Os logs ficaram em `/tmp/claude-1000/s/995038686042/scratchpad/checks-r02/`.
   - **Lint sem cache:** `pnpm exec turbo run lint check-types lint:arch --force` (6 tasks, 0 cached) e `pnpm exec prettier --check .`. Também `pnpm lint` e, a mais, `pnpm lint:docs`.
   - **Build:** `pnpm exec turbo run build --force`, 0 cached.
   - **Unitários:** `pnpm exec turbo run test --force`, 0 cached. Na API, 223 testes; no web, 1204.
   - **Integração:** `pnpm exec turbo run test:int --force`, 108 testes da API.
   - **E2e:** `pnpm exec turbo run test:e2e --force`. Na API, 309 testes; no web, 571, nenhum pulado nem instável.
2. **ADR 0024 sem a extensão.** O ADR 0024 continua a dizer "rota bloqueante só na área da organização". A rodada 01 deixou essa atualização como opcional. O estado atual, com as três rotas, está em `docs/web/reference/arquitetura.md` e no `AGENTS.md` do web, e um ADR registra a decisão do seu momento. Não reprova. Uma linha no ADR 0026, ou um ADR que estenda o 0024, deixaria a cadeia mais fácil de seguir.
3. **Sem capturas novas.** Não tirei capturas de tela novas para CA-01, 21, 22, 27, 29 e os outros: o código da tela não mudou desde o `71a6bb1`, e as capturas da rodada 01 continuam em `evidence/`. Os e2e desses cenários rodaram de novo neste commit.
4. **O que segue da rodada 01, porque o código e os testes não mudaram.** As observações 2 a 7 dela continuam válidas:
   - o exemplo do contrato da `06-toasts` com `/account/profile`;
   - a mudança em `use-field-checks.ts`;
   - os dados dos testes diferentes dos do cenário, sem perder o que ele pede;
   - os testes antigos mudados, sem enfraquecimento;
   - os Limites respeitados;
   - o CA-72.

   Conferi de novo alguns testes por amostragem, com afirmações substantivas: o CA-39 (o toast ainda visível aos 4 s e fora aos 6,5 s), o CA-48 (5 de 7 tarefas) e o CA-53 ("c?" no campo e a URL igual).
5. **Pilha real sem estado na pasta da spec.**
   - O banco `verify007` foi apagado no fim.
   - Os servidores que subi (:3901, :4901, :3950 e :4950) foram parados.
   - O `next dev` (:3000) e a API (:4000), que já rodavam, não foram tocados.
   - `evidence/support/` só tem `exercise.mjs` e `record.sh`.
