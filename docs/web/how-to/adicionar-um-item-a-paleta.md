# Adicionar um item à paleta

Como acrescentar uma opção à paleta de comandos, em "Ir para" ou em "Ações". O exemplo acrescenta **Relatórios**, que leva a `/reports`, em "Ir para", só com uma organização ativa; troque o nome pelo seu. O que a paleta faz está em [Shell](../reference/shell.md#paleta-de-comandos).

## Antes de começar

A página precisa existir: `apps/web/src/app/(app)/reports/page.tsx`. Veja [Criar uma página](criar-uma-pagina.md). A paleta não confere o destino contra as rotas, como o `<Link>`: um caminho errado só aparece ao escolher a opção.

## Passos

1. Se o ícone ainda não está na paleta, declare-o. O nome entra no tipo `PaletteIcon`, em `apps/web/src/features/command-palette/palette-items.ts`, e o componente do `lucide-react`, no mapa `ICONS`, de `command-palette.tsx`, na mesma pasta:

   ```ts
   // palette-items.ts
   export type PaletteIcon =
     | 'house'
     | 'list-todo'
     // …
     | 'chart-column';
   ```

   ```tsx
   // command-palette.tsx
   import { ChartColumn /* , … */ } from 'lucide-react';

   const ICONS: Record<PaletteIcon, LucideIcon> = {
     house: House,
     // …
     'chart-column': ChartColumn,
   };
   ```

   O `ICONS` é um `Record` de todo `PaletteIcon`: um nome sem componente reprova o `check-types`.

2. Acrescente a opção em `paletteItems()`, de `palette-items.ts`, no grupo e na posição em que ela deve aparecer, com o texto em pt-BR e o destino em `page()`:

   ```ts
   return {
     goTo: [
       home,
       { label: 'Tarefas', icon: 'list-todo', target: page('/tasks') },
       { label: 'Relatórios', icon: 'chart-column', target: page('/reports') },
       // …
     ],
     actions: [
       // …
     ],
   };
   ```

   Onde ela entra decide quando aparece:

   | A opção aparece | Onde entra |
   |---|---|
   | Sempre, também sem organização ativa | Nas listas do `return` antecipado de `organizationId === undefined`, e nas do `return` final. |
   | Só com uma organização ativa | Só no `return` final, como **Tarefas**. Um caminho da organização se monta com o `organization`, já codificado. |
   | Só para quem pode convidar | Atrás do `canInvite`, como **Convites** e **Convidar pessoa**. |

   O texto do campo filtra a opção pelo `label`, sem diferença de caixa nem de acentos: nada a fazer para ela ser achada.

3. Atualize os testes:
   - em `apps/web/src/features/command-palette/palette-items.spec.ts`, as listas exatas dos `label` e dos `target` de cada caso em que a opção aparece, e dos em que não aparece;
   - em `apps/web/test/e2e/command-palette.e2e-spec.ts`, as listas exatas de "Ir para" ou de "Ações" do CA-45 e do CA-46, e da paleta sem organização ativa, do CA-51, se a opção aparece ali.

4. Rode as verificações:

   ```bash
   pnpm lint
   pnpm test
   pnpm build
   pnpm test:e2e
   pnpm test:journey
   ```

## Uma ação que não é uma página

Uma opção que faz outra coisa que navegar, como trocar o tema, precisa de um tipo de destino. Acrescente-o à união `PaletteTarget`, de `palette-items.ts`, e trate-o na função `run()`, de `command-palette.tsx`:

```ts
// palette-items.ts
export type PaletteTarget =
  | { kind: 'page'; href: string }
  | { kind: 'theme'; theme: Theme }
  | { kind: 'organizations' }
  | { kind: 'shortcuts' };
```

```tsx
// command-palette.tsx
const run = ({ target }: PaletteItem) => {
  if (target.kind === 'page') return go(target.href);
  if (target.kind === 'organizations') return showOrganizations();
  if (target.kind === 'shortcuts') {
    closePalette();
    return openShortcuts();
  }
  setTheme(target.theme);
  closePalette();
};
```

- **Uma ação que chama o servidor** é uma Server Action. Se ela é de outra feature, a paleta não pode importá-la: o layout de `(app)/` a passa ao `ActiveCommandPalette`, numa prop nova de `CommandPaletteProps`, como a `searchTasks`, de `tasks`, e a `chooseOrganization`, de `active-organization`. Veja [Arquitetura](../reference/arquitetura.md#pastas).
- **Uma ação que depende do papel** recebe o que precisa em `PaletteOrganization`, que o `ActiveCommandPalette` monta da organização ativa, como o `canInvite`.
- **Fechar antes de navegar** é `closePalette({ restoreFocus: false })`, como faz o `go()`: o foco segue a página nova. Uma ação que fica na mesma página fecha com `closePalette()`, e o foco volta a quem abriu a paleta.

## Uma tecla de atalho

A prop `shortcut` de uma opção só desenha a tecla ao lado dela e a declara em `aria-keyshortcuts`. A tecla que funciona fora da paleta é outra coisa:

1. Acrescente o atalho ao tipo `Shortcut` e à `shortcutOf()`, de `shortcut-keys.ts`, depois das condições que valem para C e ?: sem Ctrl, ⌘ nem Alt, fora de um campo de texto, sem a tecla segurada e sem diálogo aberto.
2. Trate o atalho novo no `keydown` do `CommandPalette`, ao lado do `new-task`.
3. Acrescente a linha à lista `SHORTCUTS`, de `shortcuts-dialog.tsx`, que a tecla ? abre.
4. Cubra a tecla em `shortcut-keys.spec.ts`, também num campo de texto, onde ela não vale, e no e2e da paleta.

Antes de escolher a tecla, confira as do navegador e as do leitor de tela: uma letra sozinha só vale fora de um campo, mas um leitor de tela no modo de navegação também a usa.

## Se algo der errado

| Sintoma | Causa |
|---|---|
| `check-types` falha em `ICONS` | O nome entrou em `PaletteIcon` e ficou fora do mapa, ou o contrário. |
| A opção não aparece sem organização ativa | Ela entrou só no `return` final de `paletteItems()`. |
| Escolher a opção abre a página não encontrada | O `href` tem outra grafia: a paleta não confere o caminho contra as rotas. |
| Duas opções ficam marcadas juntas, ou uma some ao filtrar | Duas opções com o mesmo `label`: ele é a chave e o `value` do item do `cmdk`. |
| `lint:arch` falha com `feature-not-to-feature` | A paleta importou a Server Action de outra feature; passe-a pelo layout. |
