# Relatório de `04-recolher-e-celular`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 2, commit `6a1342553b372fdd34cfcfa59ceabf51e2e2f38c`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-10 | Recolher o sidebar pelo botão | `apps/web/test/e2e/shell-collapse.e2e-spec.ts` › `CA-10 collapses the sidebar by the button`; `src/features/shell/main-nav-links.spec.tsx` (tooltip de cada item) | atendido | `evidence/CA-10.md` |
| CA-11 | Recolher e abrir pelo atalho | `apps/web/test/e2e/shell-collapse.e2e-spec.ts` › `CA-11 collapses and opens by the shortcut` | atendido | `evidence/CA-11.md` |
| CA-12 | O sidebar recolhido é lembrado | `apps/web/test/e2e/shell-collapse.e2e-spec.ts` › `CA-12 the collapsed sidebar is remembered` (rede a 400 kbps, todo quadro de 3 recargas); `src/features/shell/sidebar-cookie.spec.ts` | atendido | `evidence/CA-12.md` |
| CA-13 | Barra do celular | `apps/web/test/e2e/shell-mobile.e2e-spec.ts` › `CA-13 the bar of the phone` | atendido | `evidence/CA-13.md` |
| CA-14 | Painel do menu no celular | `apps/web/test/e2e/shell-mobile.e2e-spec.ts` › `CA-14 the panel of the menu on the phone` | atendido | `evidence/CA-14.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador no commit `6a13425`, da raiz da worktree:

- `pnpm lint`: passou. `pnpm exec turbo run lint check-types lint:arch --force`, sem cache, também passou.
- `pnpm build`: passou. `pnpm exec turbo run build --force` também passou.
- `pnpm test`: passou, com API 97 e web 516.
- `pnpm test:int`: passou, com 61.
- `pnpm test:e2e`, com `E2E_WEB_PORT=3914 E2E_FAKE_API_PORT=4914`: passou, com API 172 e web 246.

## Desvios do contrato ou do plano

- **Sem contrato:** nenhuma task consome o que esta expõe.
- **Script inline:** o plano o põe "logo depois do sidebar". Ele virou o primeiro filho de `[data-slot="sidebar"]`, pela prop nova `stateScript` de `src/components/ui/sidebar.tsx`, e foi dividido em dois: um recolhe o sidebar, e o outro dá o nome ao botão da barra do topo, logo depois dele. Foi a correção do achado da rodada 01: numa rede lenta, o sidebar era pintado aberto e animava até recolhido.
- **Provider:** o `ShellSidebarProvider` passa `defaultOpen` a partir do cookie, em vez de controlar `open` e `onOpenChange` com um inicializador preguiçoso. O efeito é o mesmo.
- **Acréscimos:** o `CloseMenuOnNavigation` fecha o painel em qualquer navegação, além do clique no link. `use-mobile.ts` passou a exportar `MOBILE_QUERY`.

## Observações de convenção

- **Componentes de `src/components/ui/` mudados à mão, todos com um comentário que diz o porquê.** Documente-os na fase `integrate`, porque um `shadcn add ... --overwrite` os desfaz:
  - `sidebar.tsx`:
    - validade do cookie de 1 ano;
    - `SameSite=Lax`;
    - `suppressHydrationWarning` no elemento `[data-slot="sidebar"]`;
    - a prop `stateScript`. Perdê-la traz o defeito da rodada 01 de volta.
  - `tooltip.tsx`: a prop `container` no `TooltipContent`.
- **O estado do sidebar não é lido no servidor:** nenhum `cookies()` no layout nem em `src/features/shell/`, e as páginas do shell continuam Partial Prerender.
- **Sem JavaScript,** o sidebar fica aberto, e os links navegam.
- **Os helpers de e2e** ficam nos dois arquivos desta task; o `support.ts` não mudou.

## Pendências

- **No merge com a `02` e a `03`:** confira o seletor de organização e o menu da conta novos com o sidebar recolhido, numa faixa de 48px, e no painel do celular, de 288px. Nesta branch, o cabeçalho e o menu da conta antigos transbordam a faixa e o painel, que vai a 292,5px. A classe `[&>nav]:flex-wrap` saiu, como o plano manda.
- **Documentação (fase `integrate`):** registre o cookie `sidebar_state`, o script inline e as mudanças à mão em `ui/`.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

1. **Rodada 01, commit `a41b2f2`.** CA-10, CA-11, CA-13 e CA-14 atendidos; CA-12 não atendido. A 400 kbps, o sidebar era pintado aberto e animava até recolhido em 5 de 6 recargas. O script inline ficava depois do botão da barra do topo, cerca de 8,5 KB depois do sidebar no HTML.
2. **Rodada 02, commit `6a13425`.** O script que recolhe o sidebar passou a ser o primeiro filho do sidebar, e o nome do botão foi para um segundo script. O e2e do CA-12 passou a limitar a rede e a conferir todo quadro. Resultado: todos os cenários atendidos, com 0 de 8 recargas com algum quadro errado, a 400 e a 100 kbps.
