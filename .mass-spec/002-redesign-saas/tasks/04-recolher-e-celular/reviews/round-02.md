# Rodada 02 de 04-recolher-e-celular

## Veredito

- CA-10: atendido
- CA-11: atendido
- CA-12: atendido
- CA-13: atendido
- CA-14: atendido

## Achados

Nenhum. O achado da rodada 01 (CA-12 numa rede lenta) foi corrigido:

- **A correção.** O script que recolhe o sidebar agora é o primeiro filho de `[data-slot="sidebar"]`, pela prop nova `stateScript` de `src/components/ui/sidebar.tsx`. Ele roda antes de o navegador analisar o `sidebar-gap` e o `sidebar-container`, então a largura nunca começa em 256px nem anima até 48px. A troca do `aria-label` do botão da barra do topo foi para um segundo script, logo depois do botão. Os dois leem o cookie pela mesma `isSidebarCollapsed`.
- **O e2e do CA-12 ficou mais forte.** Ele limita a rede a 400 kbps com 150 ms de latência, pelo CDP, e grava o sidebar em todo quadro (`requestAnimationFrame`). Depois faz 3 recargas e exige que nenhum quadro mostre `data-state` diferente de `collapsed` nem largura diferente de 48px. Também confere que o console não tem erro, aviso nem `pageerror`.
- **Por fora do teste, na build standalone** (`evidence/CA-12.md`, execuções 8 a 10, todas com saída 0):
  - `ca-12-all-frames.mjs` grava todo quadro desde o início do documento até a hidratação, e mais 30 quadros, sem limite antes dela. Resultado: 0 de 8 recargas com algum quadro fora de "recolhido a 48px", tanto a 400 kbps quanto a 100 kbps. O console ficou sem erro e sem aviso, o estado depois da hidratação continuou `collapsed`, e o botão se chama **Abrir menu**.
  - O mesmo `ca-12-slow-network.mjs` que reprovou a rodada 01 (5 de 6) agora dá 0 de 8 a 400 kbps. O script recolhe o sidebar de 0 a 2 ms depois de ele entrar no DOM, sempre antes do `first-paint`.

## Observações de convenção

- **O cabeçalho e o rodapé antigos transbordam o sidebar recolhido e o painel.** Continua o que a rodada 01 registrou. Nesta branch, a `02` e a `03` ainda não foram integradas: o botão "Acme" do cabeçalho e o menu da conta antigo, "ana@example.com Organizações Tarefas Conta Sair", passam da faixa de 48px. No celular, o painel mede 292,5px em vez dos 288 do frame `343:1126` (anexos `CA-12-11-*` e `CA-14-06-*`). Isso não reprova: tirar `[&>nav]:flex-wrap` está no plano, e esse conteúdo é da `02` e da `03`. No merge, confira o seletor e o menu novos com o sidebar recolhido e no painel (`breakdown.md`, Plano de integração).
- **Desvio do plano, a favor do cenário.** O `plan.md` pede o script "logo depois do sidebar". Agora ele é o primeiro filho do elemento do sidebar e está dividido em dois, como a rodada 01 sugeriu. O plano continua atendido em espírito, e nenhuma regra escrita foi violada.
- **O provider ainda usa `defaultOpen`, e não `open` com `onOpenChange`.** O efeito é o mesmo (rodada 01), e nenhuma regra escrita foi violada.
- **Componentes de `src/components/ui/` mudados à mão, todos com um comentário que diz o porquê** (convenção do plano). Liste-os na fase `integrate`:
  - `sidebar.tsx`:
    - validade do cookie de 1 ano;
    - `SameSite=Lax`;
    - `suppressHydrationWarning` no elemento `[data-slot="sidebar"]`;
    - **novo nesta rodada:** a prop `stateScript`, renderizada como primeiro filho do sidebar do computador. Um `shadcn add sidebar --overwrite` a apaga e traz o defeito da rodada 01 de volta.
  - `tooltip.tsx`: a prop `container` no `TooltipContent`.
- **Limites.**
  - Nenhum `cookies()` no layout nem em `src/features/shell/`.
  - O `pnpm build` mostra `/` e as demais páginas do shell como Partial Prerender.
  - Sem JavaScript, o sidebar fica aberto, e o link **Tarefas** navega.
  - Nenhuma dependência nova; a API e o `openapi.json` não mudaram.
  - Os testes que já existiam continuam iguais. O diff só acrescenta casos ao `main-nav-links.spec.tsx` e cria os dois arquivos e2e da task.
  - O `support.ts` não mudou. `use-mobile.ts` continua com `useSyncExternalStore` e só exporta `MOBILE_QUERY`.
- **Por fora dos testes**, na build standalone contra a API falsa (`manual-check.mjs`, saída 0 em CA-10, CA-11, CA-13 e CA-14):
  - **CA-10:** recolhido, o sidebar mede 48px, cada link 32px, e o texto fica com 0px visíveis; o tooltip "Tarefas" aparece no foco.
  - **CA-11:** Ctrl+B recolhe e abre, e Meta+B também alterna.
  - **CA-12:** o cookie dura 1 ano, com `SameSite=Lax`.
  - **CA-13:** a barra mostra **Abrir menu** e "Acme".
  - **CA-14:** tocar em **Tarefas** leva a `/tasks` e fecha o painel. Tocar no link da página aberta também o fecha.
  - **Celular, com `sidebar_state=false` e `true`:** o botão se chama **Abrir menu**, o painel abre com a navegação e fecha ao navegar, sem erro nem aviso no console. Esta verificação foi um script avulso, no scratchpad, e não está em `evidence/`.
- **Checks:** todos passaram, rodados por mim no commit `6a13425`:
  - `pnpm lint`, também `pnpm exec turbo run lint check-types lint:arch --force` sem cache;
  - `pnpm build`, também `turbo run build --force`;
  - `pnpm test`: API 97 e web 516;
  - `pnpm test:int`: 61;
  - `pnpm test:e2e` com `E2E_WEB_PORT=3914 E2E_FAKE_API_PORT=4914`: API 172 e web 246, todos passando, inclusive os 5 desta task. O CA-12 também passou com `--repeat-each 3` (`evidence/CA-12.md`, execução 7).
