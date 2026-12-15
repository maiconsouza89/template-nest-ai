# Rodada 01 de 02-seletor-de-organizacao

## Veredito

- CA-04: não atendido
- CA-05: atendido
- CA-06: não atendido

## Achados

### 1. O menu aberto diverge dos frames aprovados sem ter voltado ao usuário (Limites da spec): afeta CA-04 e CA-06

Regra: `spec.md`, Limites, "✅ Sempre: seguir os frames aprovados no Figma. Uma diferença que a implementação exija volta para você antes de entrar." O plano, passo 3, pede "Compare o botão e o menu com os frames, com e sem organização."

**Esperado**, pelos frames `home / organization-menu / 1440` (`342:2914`, seletor aberto `342:2973`) e `home / no-organization / 1440` (`342:3028`, seletor aberto `342:3094`), lidos com `get_metadata` e `get_screenshot`:

- cada `DropdownMenuRadioItem` e `DropdownMenuItem` com **32px** de altura (no `342:2914`: rótulo 24, Acme 32, Beta 32, separador 9, Criar 32, Gerenciar 32; conteúdo de 171px; no `342:3028`: dois itens de 32, conteúdo de 74px);
- o botão do seletor **sem destaque de fundo** com o menu aberto (o `trigger` dos dois frames abertos é igual ao fechado do `170:56`).

**Observado** no commit `a2faf8a`, com o build standalone na porta 3912 contra a API falsa na 4912, 1440px (`evidence/CA-04.md` e `evidence/CA-06.md`, anexos `ca-04-menu.png`, `ca-06-menu.png` e a referência `figma-switcher-open.png`):

- os quatro itens do menu com organização e os dois sem organização medem **28px** (`getBoundingClientRect().height`), a altura padrão do `DropdownMenuItem` instalado;
- o botão fica com `bg-sidebar-accent` enquanto o menu está aberto, pela classe `data-popup-open:bg-sidebar-accent data-popup-open:text-sidebar-accent-foreground` acrescentada em `apps/web/src/features/active-organization/organization-switcher.tsx` (linha 67), que o frame não tem.

O implementador registrou a diferença de altura só no `last_return` do `state.json` ("Itens do menu com 28px (frame 32px)"), sem pergunta ao usuário em `questions.md`; o destaque do botão aberto não foi registrado.

**Para corrigir**, uma das duas:

- A) alinhar ao frame dentro da feature, sem mexer em `src/components/ui/`: dar aos itens do menu do seletor a altura de 32px (por exemplo `className` com `py-1.5` ou `min-h-8` nos `DropdownMenuRadioItem` e `DropdownMenuItem`, conferindo também o rótulo "Organizações" com 24px) e tirar o destaque `data-popup-open:*` do `SidebarMenuButton`; depois comparar de novo com `342:2973` e `342:3094`;
- B) levar a diferença ao usuário por `question` (o que o frame pede, o que a implementação faz, por quê) e seguir a resposta.

Os testes e2e de CA-04 e CA-06 passam e o comportamento (itens, marcas, `href`, axe) está certo; o que reprova é só o visual do menu aberto contra os frames.

## Observações de convenção

- **Contrato, forma do rótulo acessível.** O exemplo do contrato põe `aria-label="Organização ativa: Acme"` no `<button>`; a implementação monta o mesmo nome pelo conteúdo (prefixo `sr-only` "Organização ativa: " + o nome visível; sem organização, `sr-only` "Organização ativa: nenhuma" e o texto visível `aria-hidden`). O nome acessível, os papéis, o avatar `aria-hidden`, os `menuitemradio` com `aria-checked` e os `<a role="menuitem" href>` batem com o contrato (snapshot de acessibilidade em `evidence/`). Conferi a justificativa: trocando, no navegador, o prefixo `sr-only` por `aria-label` no botão, o axe acusa `label-content-name-mismatch`, e o repositório exige e2e sem violação (`docs/web/reference/testes.md`, Acessibilidade). Não reprova, mas o contrato deveria ser atualizado para a forma implementada.
- **Q-02-001 pendente.** O rótulo "Organização ativa: nenhuma" com o texto visível "Sem organização" fere o WCAG 2.5.3 (Label in Name), como o próprio implementador registrou; segue o contrato e aguarda resposta do usuário.
- **Checagens trocadas nos e2e existentes.** Em `active-organization-switch.e2e-spec.ts` e duas linhas de `active-organization.e2e-spec.ts`, `toHaveText('<nome>')` virou `toContainText('<nome>')` sobre o botão achado por `name: 'Organização ativa: <nome>'`. É um pouco mais frouxo que o `toHaveText` exato (aceitaria "Acme Corp"), mas está no que o plano, passo 4, autoriza ("o nome dentro do botão") e ainda distingue as organizações dos testes. As demais trocas usam `toHaveAccessibleName`, que compara o nome inteiro. A checagem `toHaveCount(0)` do seletor para conta sem organização virou `toHaveAccessibleName('Organização ativa: nenhuma')`, mudança pedida pelo CA-06.
- **Dado do CA-06 vem da API falsa.** A conta sem organização sai do `signUp()` com nome de organização preenchido, porque a API falsa não cria a organização no cadastro comum; é o que o plano prevê.
- Limites da task respeitados: o diff só toca `src/features/active-organization/` e os e2e da área; a troca (`choose`, `switchDestination`, `chooseOrganizationAction`), o cookie e o modal **Escolha a organização** não mudaram; nenhum componente novo em `src/components/ui/`; a feature não importa `shell` nem `auth` (`lint:arch` passa).
- Checks, rodados por mim no commit `a2faf8a`: `pnpm lint` (e sem cache: `turbo run lint check-types lint:arch --force` e `prettier --check .`), `pnpm build --force`, `pnpm test --force` (API 97, web 514), `pnpm test:int` (61), `pnpm test:e2e` com `E2E_WEB_PORT=3912 E2E_FAKE_API_PORT=4912` (API 172, web 244): todos passam.
