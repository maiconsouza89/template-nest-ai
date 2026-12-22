---
status: accepted
date: 2026-12-19
title: 'Usar o sonner nos toasts e o cmdk na paleta de comandos'
description: 'Por que o toast é o componente `sonner` do shadcn/ui e a paleta é o `command`, sobre o `cmdk` e os `@radix-ui/*` que ele traz, em vez do Toast e do Autocomplete do Base UI.'
supersedes:
superseded-by:
---

# 0026. Usar o sonner nos toasts e o cmdk na paleta de comandos

## Contexto e problema

A spec `007-layout-moderno` traz ao web o toast dos avisos de sucesso e a paleta de comandos (⌘K ou Ctrl+K). O ADR 0020 pôs os componentes do web sobre o shadcn/ui com Base UI. Mas os dois itens que o registro do shadcn/ui dá para o estilo `base-nova`, o `sonner` e o `command`, vêm de bibliotecas de fora do Base UI. O `cmdk` instala `@radix-ui/react-dialog`, `react-primitive`, `react-id` e `react-compose-refs`. As duas dependências foram aprovadas no gate da onda 3 (`.mass-spec/007-layout-moderno/questions.md`, Q-022), mas os planos não registraram as alternativas.

## Opções consideradas

- **`sonner` e `command` do registro do shadcn/ui**: entram pela CLI, como o ADR 0020 pede, e dependem do `sonner` 2.0.8 e do `cmdk` 1.1.1.
- **Toast do Base UI, pelo item `toast` do shadcn/ui**: fica dentro da base do ADR 0020, e é o que a documentação do shadcn/ui para Base UI mostra no lugar do Sonner. Perdeu porque os planos e o gate ficaram com o `sonner`, e a troca agora refaria o `NoticeToaster`, o `sonner.tsx` e os seletores `[data-sonner-toast]` dos e2e, sem mudar o que o usuário vê.
- **Paleta sobre o Autocomplete ou o Combobox do Base UI**: evita o `cmdk` e o Radix. Perdeu porque o registro não tem paleta sobre eles, e o componente seria escrito à mão, fora do shadcn/ui.

## Decisão

Escolhidos o **`sonner` e o `command` do registro do shadcn/ui**, porque o `command` é a paleta que o próprio shadcn/ui dá para Base UI, e o `sonner` já cumpre os cenários dos toasts. Os `@radix-ui/*` do `cmdk` são aceitos só como dependências dele: o web não os importa, e o `CommandDialog` abre no `Dialog` do Base UI, e não no `Command.Dialog` do `cmdk`.

## Consequências

- Bom: os dois componentes vêm pela CLI do shadcn/ui, e as mudanças à mão estão na tabela "O que o template mudou" de `docs/web/reference/componentes.md`.
- Ruim: o `cmdk` importa o `@radix-ui/react-dialog` no topo do módulo, e o código do Dialog do Radix entra no bundle do cliente junto com a paleta, sem uso.
- Ruim: o toast diverge da documentação do shadcn/ui para Base UI, em que a página do Sonner redireciona para a do Toast. Uma atualização pela CLI precisa conferir se o item `sonner` continua no registro `base-nova`.
- Ruim: o `sonner.tsx` da CLI traz o `next-themes`, que o web não usa. A cada atualização pela CLI, o `useTheme` do web volta à mão.

## Referências

Consultado em 2026-12-19.

- [Registro `base-nova`, item `command`](https://ui.shadcn.com/r/styles/base-nova/command.json): a paleta para Base UI depende do `cmdk` e do `dialog` do registro.
- [Registro `base-nova`, item `sonner`](https://ui.shadcn.com/r/styles/base-nova/sonner.json): depende do `sonner` e do `next-themes`.
- [Registro `base-nova`, item `toast`](https://ui.shadcn.com/r/styles/base-nova/toast.json): o toast sobre o `@base-ui/react/toast`, a alternativa que perdeu.
- [shadcn/ui, Toast para Base UI](https://ui.shadcn.com/docs/components/base/toast): `/docs/components/base/sonner` redireciona (HTTP 308) para esta página.
- [cmdk 1.1.1, `package.json`](https://github.com/dip/cmdk/blob/main/cmdk/package.json): as quatro dependências `@radix-ui/*`, conferidas também em `apps/web/node_modules/cmdk/package.json`.
