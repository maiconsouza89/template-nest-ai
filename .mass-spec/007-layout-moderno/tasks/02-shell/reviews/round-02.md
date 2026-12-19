# Rodada 02 de 02-shell

## Veredito

- CA-01: atendido
- CA-02: atendido
- CA-03: atendido
- CA-04: atendido
- CA-05: atendido
- CA-06: atendido
- CA-08: atendido
- CA-21: atendido
- CA-22: atendido

Commit avaliado: `ef3f871cf35ea3f634765b49b5ee20dbd83a008f` (HEAD da worktree). A rodada 01 reprovou só o CA-06. O commit `ef3f871c` corrige esse ponto. Cada cenário tem, sob `## Commit ef3f871c` em `evidence/CA-NN.md`, três registros:

- o teste de `apps/web/test/e2e/shell-layout.e2e-spec.ts`, filtrado pelo ID, com `1 passed` e saída 0;
- uma conferência por fora do teste, com saída 0: um script meu (`/tmp/claude-1000/s/995038686042/scratchpad/r2/shell-check.mjs`) abre no Chromium o servidor standalone de produção, ligado à API falsa nas portas 3932 e 4932, mede o cenário e salva uma captura;
- a captura anexada.

## Achados

Nenhum cenário reprovado e nenhuma falha nos itens 4 a 7.

### A correção do CA-06

- **Código.** `crumbWidth`, em `apps/web/src/components/layout/page-bar.tsx`, dá um tamanho a cada tipo de item:
  - o primeiro item, a seção, recebe `shrink-0`, sem `min-w-0`;
  - o último, a página, recebe `min-w-0` e `truncate`;
  - um item do meio recebe `min-w-0 max-w-60`.
- **Medida.** A 1280, com o título de 200 caracteres, o link "Tarefas" mede `scrollWidth` 49 e `clientWidth` 49, ou seja, não é cortado. Na rodada 01, o `clientWidth` era 27. O título continua numa linha, com `nowrap` e `ellipsis`, e o nome acessível dele é o texto inteiro. "Editar" e "Excluir" continuam visíveis na barra. A captura `CA-06-08-CA-06-long-title-1280.png` bate com o frame `task-detail / long-title / 1280` (`CA-06-05-long-title-1280.png`).
- **Testes.** O e2e `CA-06 a long title in the breadcrumb` passou a afirmar que "Tarefas" não é cortado (`cut: false`), o caso que faltava na rodada 01. O `page-bar.spec.tsx` também afirma as classes de cada item.

### Itens 4 a 7 da unidade

- **4. Contrato.** Respeitado, como na rodada 01. A rodada 02 só muda a largura dos itens do breadcrumb.
- **5. Limites.**
  - Nenhum teste foi apagado, pulado ou enfraquecido. O commit `ef3f871c` só acrescenta afirmações, uma no e2e e uma no unitário, e um teste unitário novo, o `CA-04 caps a crumb…`.
  - Nenhuma ação ⚠️ nova.
- **6. Convenções.** Nenhuma violação de regra escrita.
- **7. Checks.** Todos passam, rodados por mim na worktree, com `apps/web/.next` apagado antes e os comandos do Turborepo com `--force`, sem nada vindo do cache:

  | Check | Saída | Resultado |
  |---|---|---|
  | `pnpm exec turbo run lint check-types lint:arch --force` | 0 | 6 tasks, 0 do cache |
  | `pnpm exec prettier --check .` | 0 | |
  | `pnpm lint` | 0 | |
  | `pnpm exec turbo run build --force` | 0 | 0 do cache |
  | `pnpm exec turbo run test --force` | 0 | API com 223 testes; web com 1040 |
  | `pnpm test:int` | 0 | |
  | `E2E_WEB_PORT=3932 E2E_FAKE_API_PORT=4932 pnpm test:e2e` | 0 | API com 309 testes; web com 453 |

## Observações de convenção

- **O teto de 240px corta o nome de uma organização que caberia.** Este ponto veio com a correção e não reprova: o CA-04 usa "Acme Ltda", e nenhum frame nem regra escrita mostra nome longo. Mesmo assim, o desvio do texto da spec é concreto.
  - **Observado.** O item do meio tem `max-w-60`. Na aba Membros de "Associação Brasileira de Desenvolvimento de Software" (52 caracteres; a API aceita até 100), a 1440, o link sai "Associação Brasileira de Desenvol…", com `scrollWidth` 359 e `clientWidth` 240. A trilha tem 994px de largura e quase toda vazia (captura `CA-04-07-ORG-LONG-members.png`).
  - **O que diz a spec.** O `spec.md`, Premissas, Moldura e barra do topo, diz que "um item do breadcrumb que **não cabe** é cortado". Esse nome cabe.
  - **Sugestão.** Fazer o item do meio encolher antes do título só quando falta espaço, sem teto fixo: por exemplo, `min-w-0` com `shrink` maior que o do último item, ou um `max-w` relativo à trilha. Também dá para levar a decisão ao gate. A rodada 01 sugeriu um teto de segurança, e o valor de 240px é baixo para a barra de 1440.
- As observações da rodada 01 continuam valendo:
  - os layouts da organização e da conta foram apagados;
  - o viewport de um e2e de membros mudou;
  - o menu recolhido passou a ter 66px;
  - as diferenças dentro do painel são das ondas 3 e 4;
  - `link-tabs.tsx` virou `'use client'`.
- O último item do breadcrumb (`BreadcrumbPage`, do shadcn) sai na árvore de acessibilidade como `link` com `aria-disabled`, como no componente do CLI. O nome dele é o título inteiro e ele tem `aria-current="page"`, como o contrato pede.
