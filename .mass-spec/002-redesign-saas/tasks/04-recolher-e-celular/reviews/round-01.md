# Rodada 01 de 04-recolher-e-celular

## Veredito

- CA-10: atendido
- CA-11: atendido
- CA-12: não atendido
- CA-13: atendido
- CA-14: atendido

## Achados

### CA-12: numa rede lenta, o sidebar aparece aberto e anima até recolhido

**Esperado** (`spec.md`, CA-12 e Premissas, Sidebar recolhido): depois de recolher e recarregar, o sidebar aparece recolhido "desde o primeiro quadro, sem passar pelo aberto", "sem animar a partir do outro".

**Observado:** quando o HTML chega aos poucos, o navegador pinta o sidebar aberto (256px, com o skeleton do seletor) antes de o script inline rodar. Depois o script recolhe o sidebar, e a transição `transition-[left,right,width]` do `sidebar-container` anima a largura de 256px até 48px. Em rede rápida, sem limite de banda ou a 800 e 1600 kbps, isso não acontece: 0 de 6 recargas em cada caso. A 400 kbps com 150 ms de latência, perto do perfil "Slow 3G" do Chrome, acontece em 4 ou 5 de cada 6 recargas da build standalone, conforme a rodada.

**Evidência** (`evidence/CA-12.md`):
- Execução 4: `node .mass-spec/.../evidence/ca-12-slow-network.mjs http://localhost:3916 400 6` sai com 1 e registra `5/6 loads painted the sidebar expanded before collapsing it`. Por recarga, o script grava em que momento o sidebar entra no DOM, em que momento o script inline troca o `data-state` para `collapsed` (por MutationObserver) e o `first-paint`. Na recarga 0, por exemplo: sidebar no DOM aos 207 ms, `first-paint` aos 232 ms e recolhido só aos 236 ms.
- Execução 3: o mesmo script a 1600 kbps sai com 0, `0/6`.
- Anexos `CA-12-05-slow-400-run0-frame1.png` (quadro pintado com o sidebar aberto, a 256px) e `CA-12-06-slow-400-run0-frame4.png` (quadro seguinte: já recolhido, só com os ícones, mas ainda com ~238px, no meio da animação).
- Para reproduzir: a build standalone (`node .next/standalone/apps/web/server.js` com `PORT=3916 API_URL=http://127.0.0.1:4915`) e a API falsa (`PORT=4915 node test/fake-api.ts`), as duas rodando em `apps/web/`.

**Causa:** no HTML, o script fica longe do sidebar. `SidebarStateScript` é renderizado dentro do `SidebarToggle`, na barra do topo. No HTML de `/`, `data-slot="sidebar"` está no byte ~1.950, e o script (`sidebar_state=false`) só no byte ~10.500, depois de todo o sidebar e do começo do `<header>`. Quando esses ~8,5 KB chegam em mais de um pedaço, o parser cede, e o Chrome pinta um quadro com o sidebar aberto. O `plan.md`, seção Lembrar o estado desde o primeiro quadro, pede o script "logo depois do sidebar". A implementação o pôs depois do botão da barra do topo, porque o mesmo script também troca o nome do botão.

**Para corrigir:** a parte que recolhe o sidebar precisa rodar antes que qualquer conteúdo do sidebar seja analisado. Um caminho é pôr o script logo depois da tag de abertura do elemento `[data-slot="sidebar"]`, como primeiro filho dele, ou logo depois do `<Sidebar>`, no máximo. Com isso, só a troca do `aria-label` do botão continua depois do botão, num segundo script ou no mesmo esquema, e as duas partes leem o estado pela mesma `isSidebarCollapsed`. Também é preciso endurecer o e2e do CA-12. Hoje ele só olha o primeiro `requestAnimationFrame` depois de o sidebar existir e passa com o defeito. Ele deveria:
- limitar a rede com `context.newCDPSession(page)` e `Network.emulateNetworkConditions`, a 400 kbps e 150 ms;
- registrar todo quadro até a hidratação, ou comparar o `first-paint` com o momento em que o `data-state` vira `collapsed`;
- exigir que nenhum quadro tenha o sidebar aberto nem a largura diferente de 48px.

`evidence/ca-12-slow-network.mjs` serve de base.

## Observações de convenção

- **O menu da conta antigo transborda o sidebar e o painel.** O plano manda tirar a classe `[&>nav]:flex-wrap` do item do rodapé, "que só servia ao menu da conta antigo". Nesta branch, porém, o menu antigo ainda está lá, porque a `03-conta-e-inicio` não foi integrada. Sem a classe, os links ficam numa linha só e passam da largura do sidebar:
  - no computador aberto, o rodapé tem `scrollWidth` 401 para 255px de largura, e "Organizações Tarefas Conta Sair" fica por cima do conteúdo;
  - recolhido, o mesmo acontece;
  - no celular, o painel vai a 292,5px em vez dos 288 do frame `343:1126`, e o **Sair** sai da tela (anexo `CA-14-03-phone-panel.png`).

  Não reprova, porque a ação está no plano e o menu é da `03`. Mas, se a `04` for integrada antes da `03`, a branch da spec fica assim até a `03` entrar. Vale integrar a `03` antes da `04`, ou conferir isso no merge.
- **O provider não segue o plano à letra.** O plano pede que o `ShellSidebarProvider` controle o `SidebarProvider` (`open` e `onOpenChange`) com um estado de inicializador preguiçoso. A implementação passa `defaultOpen={typeof window === 'undefined' || !isSidebarCollapsed(document.cookie)}`, que o `useState(defaultOpen)` do componente lê só na primeira renderização. O efeito é o mesmo, e a guia do Next é seguida em espírito. Não há violação de regra escrita.
- **Componentes de `src/components/ui/` mudados à mão, todos com um comentário que explica o porquê** (convenção do plano). Liste-os na fase `integrate`:
  - `sidebar.tsx`: validade do cookie de 1 ano; `SameSite=Lax`; `suppressHydrationWarning` no elemento `[data-slot="sidebar"]`.
  - `tooltip.tsx`: prop `container` no `TooltipContent`, no mesmo padrão do `dropdown-menu.tsx`.
- **`src/hooks/use-mobile.ts`** continua na versão com `useSyncExternalStore`. Só passou a exportar `MOBILE_QUERY`.
- **Os helpers novos de e2e ficam nos dois arquivos desta task.** O `support.ts` não mudou.
- **O estado do sidebar não é lido no servidor.** Não há `cookies()` no layout nem em `src/features/shell/`. O `MobileOrganizationName` lê a sessão por `src/lib/session/`, depois de `await connection()`, dentro de `<Suspense>`.
- **Por fora dos testes**, na build standalone e no `next dev` (`evidence/manual-check.mjs`, exit 0 em CA-10, CA-11, CA-12, CA-13 e CA-14):
  - recolhido, cada link mede 32px e mostra 0px do texto (`overflow: hidden`);
  - Ctrl+B e Meta+B alternam o estado;
  - o cookie `sidebar_state` dura 1 ano, com `SameSite=Lax`;
  - em rede rápida, os 30 primeiros quadros da recarga ficam recolhidos, a 48px, sem aviso nem erro no console, inclusive no `next dev`;
  - sem JavaScript, o sidebar fica aberto, e o link **Tarefas** navega;
  - no celular, tocar no link da própria página também fecha o painel.
- **Uma ocorrência isolada no `next dev`.** Na primeira execução do `manual-check.mjs` contra o `next dev`, recém-compilado, o primeiro quadro gravado veio aberto. Não se repetiu em 25 recargas seguintes, nem com o servidor de dev reiniciado. É coerente com o achado do CA-12: o HTML chegou em pedaços durante a compilação.
- **Checks:** todos passaram, rodados por mim no commit `a41b2f2`:
  - `pnpm lint`, inclusive `turbo run lint check-types lint:arch --force` sem cache;
  - `pnpm build`, também com `--force`;
  - `pnpm test`: API 97 e web 516;
  - `pnpm test:int`: 61;
  - `pnpm test:e2e` com `E2E_WEB_PORT=3914 E2E_FAKE_API_PORT=4914`: API 172 e web 246, todos passando, inclusive os 5 desta task.
