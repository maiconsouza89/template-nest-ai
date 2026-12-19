# Rodada 01 de 07-organizacao-e-conta

## Veredito

- CA-09: atendido
- CA-14: atendido
- CA-18: atendido
- CA-19: atendido
- CA-20: atendido
- CA-23: atendido
- CA-73: atendido
- CA-74: atendido

## Achados

Nenhum que reprove. O que foi conferido, no commit `30393eadcd4f01963149af6497aa3b3148aa2820` (o `HEAD` da worktree):

- **Testes dos cenários.** Cada cenário tem um teste e2e com o ID no nome, em `apps/web/test/e2e/organization-account-layout.e2e-spec.ts` (CA-09, CA-14, CA-18, CA-19, CA-20, CA-73, CA-74) e `apps/web/test/e2e/mobile-targets.e2e-spec.ts` (CA-23). Eles exercitam o Dado / Quando / Então de fato:
  - CA-09 compara a cor da borda com uma sonda `var(--primary)` e a largura com 2px, e confere fundo e linha transparentes nas outras abas.
  - CA-14 confere o selo `[data-slot="badge"]` "Você" à direita do nome, e que não há "(você)" nem selo na linha de bia.
  - CA-18 e CA-19 procuram os botões dentro do `[data-slot="settings-card-footer"]` da região do card.
  - CA-19 e CA-73 medem o botão sobre o canto inferior direito do avatar do cabeçalho.
  - CA-20 compara a borda com uma sonda `var(--destructive)` e mede o botão à direita do título, a até 25px da borda da caixa.
  - CA-73 espera o `filechooser`.
  - CA-74 abre o menu, confere os dois itens em ordem, remove e confere as iniciais e o "Enviar foto"; depois "Trocar foto" abre o `filechooser`.
  - CA-23 mede a altura (≥ 44) de cada controle visível de `/tasks` e da aba Membros a 390×844.

  Rodado por cena: `evidence/CA-NN.md`, todos com `passed` e saída 0.
- **Por fora do teste.** Um roteiro Playwright à parte, fora do repositório, contra o build de produção e a API falsa nas portas 3937/4937, capturou as telas de cada cenário, anexadas em `evidence/`. Elas mostram:
  - a aba sublinhada;
  - o selo "Você";
  - os cards Senha e Sessões ativas com os botões no rodapé;
  - o card Nome da Geral e o botão de câmera sobre o logo;
  - a caixa única de borda vermelha;
  - o menu do avatar e o estado depois de "Remover";
  - as telas de 390px.
- **Contrato.** A task não expõe contrato (`contract.md`: "Sem contrato"). Nada a conferir além dos frames.
- **Limites.**
  - Nenhum arquivo de teste foi apagado, e nenhum teste ficou com `skip` ou `only`.
  - Os testes trocados afirmam o mesmo ou mais: `account-photo`, `organization-logo`, `upload-a11y`, `organization-members` e os unitários do `ImageUploadBlock`, dos cabeçalhos, da tabela e dos cards de membros.
  - Nenhuma dependência nova (`package.json` sem mudança), nenhuma URL mudou, e a API e o `openapi.json` não foram tocados.
  - As ações ⚠️ do diff estão todas no plano: os botões Enviar/Trocar/Remover viram o botão do avatar com o menu, "(você)" vira o selo, "Encerrar as outras" vai para o rodapé e o Email sai do form para o card "Email".
- **Checks**, rodados da raiz da worktree, depois de apagar `apps/web/.next`, com as portas 3937/4937 livres e sem cache:

  | Comando | Resultado |
  |---|---|
  | `pnpm exec turbo run lint check-types lint:arch --force` | 6 tasks ok, `Cached: 0 cached` |
  | `pnpm exec prettier --check .` | ok |
  | `pnpm exec turbo run build --force` | ok |
  | `pnpm exec turbo run test --force` | api 223 e web 1184 testes passando, `Cached: 0` |
  | `pnpm test:int` | 108 passando |
  | `E2E_WEB_PORT=3937 E2E_FAKE_API_PORT=4937 pnpm exec turbo run test:e2e --force` | api 309 passando; web 559 passando, sem falha nem flaky |

## Observações de convenção

- `apps/web/test/e2e/support.ts`: os helpers novos estão no fim, como o plano pede. Mas a task também mexeu no meio do arquivo:
  - mudou o `field` existente (`.and(page.locator(':not(section)'))`), para o rótulo "Nome" não casar com a região do card;
  - trocou o corpo de `violationsOf` pela chamada ao helper novo `animationsEnd`.

  Não é helper novo, então não fere a regra ao pé da letra. Mas é uma edição fora do fim do arquivo, que pode dar conflito no merge com outra task que toque o `support.ts`.
- `apps/web/src/components/layout/area-header.tsx` é um arquivo novo que o plano não lista. O plano punha `AVATAR_CELL` e `LINE_CELL` exportados pelo `image-upload-block.tsx`. O arquivo novo guarda as classes e o `AreaHeader` comum aos dois cabeçalhos, e respeita `components-not-to-features-or-app` (o `lint:arch` passa).
- O plano (passo 9) listava ajustes em `account-security`, `account-profile`, `account-danger`, `organization-*` e outros e2e, e em unitários como `account-profile.spec.tsx`. A maioria não mudou, e todos passam como estão.
- Na captura do menu do avatar (CA-74), o menu aparece no meio da animação de entrada, translúcido. O teste do celular espera o fim da animação antes de medir os itens. Não é defeito, só o momento da captura.
- O comentário de `sidebar-toggle.tsx` ganhou uma linha acima de 80 colunas. O Prettier não quebra comentários e o check passa.
