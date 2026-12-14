# Rodada 02 de 02-seletor-de-organizacao

## Veredito

- CA-04: atendido
- CA-05: atendido
- CA-06: atendido

## Achados

Nenhum. Os dois achados da rodada 01 foram corrigidos no commit `456db22`:

- **Altura dos itens.** `organization-switcher.tsx` dá `h-8` aos `DropdownMenuRadioItem` e `DropdownMenuItem`. Medido fora do teste (build standalone na 3912, API falsa na 4912, 1440px): rótulo "Organizações" 24px, Acme 32, Beta 32, Criar 32, Gerenciar 32; sem organização, os dois atalhos com 32. Bate com `get_metadata` de `342:2973` (24/32/32/9/32/32) e `342:3094` (32/32). O e2e de CA-04 e CA-06 passou a conferir os 32px (`expectItemsOfTheFrameHeight`, pelo `offsetHeight`).
- **Destaque do botão aberto.** As classes `data-popup-open:*` saíram do `SidebarMenuButton`; com o menu aberto, o fundo do botão continua `rgba(0, 0, 0, 0)`, como em `342:2973` e `342:3094`.
- **Q-02-001 (B) aplicada.** O nome acessível sem organização é "Organização ativa: Sem organização" (o prefixo `sr-only` mais o texto visível, sem `aria-hidden`). O contrato, o e2e do CA-06 (`exact: true` no nome) e a checagem de `active-organization.e2e-spec.ts` mudaram juntos.

Itens 1 a 7:

1. Testes: `test/e2e/organization-switcher.e2e-spec.ts` exercita o Dado / Quando / Então dos três cenários (CA-04: radios Acme `aria-checked="true"` e Beta `"false"`, atalhos com `href` `/organizations/new` e `/organizations`, axe sem violação; CA-05: troca em `/tasks`, botão "Organização ativa: Beta", URL `/tasks`, só a tarefa de Beta; CA-06: conta sem organização, "Sem organização", exatamente os dois `menuitem` e nenhum `menuitemradio`, axe sem violação).
2. Rodados por mim no commit `456db22`, com `E2E_WEB_PORT=3912 E2E_FAKE_API_PORT=4912`: os três passam (`evidence/CA-04.md`, `CA-05.md`, `CA-06.md`).
3. Fora do teste, por um script do Playwright contra o build standalone e a API falsa (sem os helpers do e2e): os três cenários se comportam como a spec, e "Criar organização" leva a `/organizations/new`. Capturas anexadas, ao lado das referências do Figma.
4. Contrato: nome, arquivo e estados de `ActiveOrganizationName` batem com a tabela (com `none`, o seletor sem lista; com `choose`, `unavailable` e `signed-out`, `null`); papéis, `aria-checked`, `<a role="menuitem" href>` e o nome acessível pelo conteúdo, como o exemplo atualizado.
5. Limites: o diff só toca `src/features/active-organization/` e os e2e da área; a troca (`choose`, `switchDestination`, `chooseOrganizationAction`), o cookie e o modal **Escolha a organização** não mudam; nada em `src/components/ui/`, na API ou no `openapi.json`. Nenhum teste removido nem pulado; as 15 linhas de `expect` trocadas têm substituta equivalente (passo 4 do plano). Nenhuma ação ⚠️.
6. Convenções: a feature não importa `shell` nem `auth`; `DropdownMenuContent` com `container`; textos em pt-BR; axe com o menu aberto; portas do e2e pelas variáveis.
7. Checks, rodados por mim no commit `456db22`: `pnpm lint` (e sem cache: `turbo run lint check-types lint:arch --force`, 6 tarefas, e `prettier --check .`), `pnpm build --force`, `pnpm test` (API 97, web 514), `pnpm test:int` (61), `pnpm test:e2e` com as portas da task (API 172, web 244): todos passam.

## Observações de convenção

- **Diferenças de 1 a 2px no menu.** O menu mede 239×169 (com organização) e 239×72 (sem), contra 240×171 e 240×74 nos frames. A diferença vem do preenchimento do `DropdownMenuContent` instalado (`p-1`, 4px, com o anel como sombra) contra 5px no frame, que parece contar o contorno; e da largura, que segue a do botão. No olho, as capturas batem com os frames. Não reprova.
- **Checagens com `toContainText`** em `active-organization-switch.e2e-spec.ts` e duas de `active-organization.e2e-spec.ts` continuam um pouco mais frouxas que o `toHaveText` exato, mas o botão é achado pelo nome acessível completo e o plano, passo 4, as autoriza (já anotado na rodada 01).
- **Script fora do teste.** O script da evidência fora do teste ficou em `/tmp/claude-1000/s/590930015432/scratchpad/verify02/manual.mjs`, uma pasta temporária; a saída e as capturas estão em `evidence/`.
- O implementador registrou no `last_return` que não comparou de novo com os frames pelo MCP; a comparação foi feita nesta rodada (acima).
