---
status: proposed
date: 2026-12-07
title: 'Usar shadcn/ui com Base UI nos componentes do web'
description: 'Por que os componentes do web vêm do shadcn/ui sobre Base UI, copiados para o app, em vez de componentes próprios com Tailwind ou do shadcn/ui sobre Radix.'
supersedes:
superseded-by:
---

# 0020. Usar shadcn/ui com Base UI nos componentes do web

## Contexto e problema

A autenticação no web traz os primeiros formulários: campos, botões, alertas de erro e selos, com os requisitos de acessibilidade de uma mensagem de erro (texto ligado ao campo, `aria-invalid`, foco no alerta). A spec do web tinha deixado a biblioteca de componentes de fora até haver um design a seguir. A escolha fixa como todo projeto derivado monta a interface, e trocá-la depois exige refazer cada tela.

## Opções consideradas

- **shadcn/ui com Base UI**: componentes copiados para `apps/web/src/components/ui/` pela CLI, sobre o Base UI, o padrão atual da CLI e da documentação.
- **shadcn/ui com Radix**: os mesmos componentes sobre Radix; perdeu porque a CLI e a documentação passaram a abrir no Base UI, e o Radix virou a opção que se pede com `-b radix`.
- **Componentes próprios com Tailwind**: perdeu porque cada formulário reimplementaria a ligação de acessibilidade que o `Field` do shadcn já traz, e o agente não teria uma fonte oficial para seguir.

## Decisão

Escolhido o **shadcn/ui com Base UI**, porque entrega o `Field` com `FieldError`, `data-invalid` e `aria-invalid` que o guia de formulários com Server Actions do próprio shadcn usa, e o código fica no app, editável. Os componentes entram conforme as telas pedem, e a skill e o MCP do shadcn entram nas fontes de consulta do web.

## Consequências

- Bom: um formulário novo segue o guia `forms/next` do shadcn, com `useActionState`, e a ligação entre o campo e a mensagem de erro vem pronta.
- Bom: os componentes são código do app, e o lint, o Prettier e as regras do dependency-cruiser valem para eles.
- Ruim: uma atualização do shadcn não chega sozinha: o componente copiado só muda quando alguém roda a CLI de novo e revisa o diff.
- Ruim: o `apps/web` ganha um `components.json` e as dependências que a CLI instala, que o Dependabot passa a acompanhar.

## Referências

Consultado em 2026-12-07.

- [Base UI is now the default](https://ui.shadcn.com/docs/changelog/2026-07-base-ui-default): a CLI e a documentação abrem no Base UI; o Radix fica atrás de `-b radix`.
- [Forms: Next.js](https://ui.shadcn.com/docs/forms/next): o padrão de formulário com Server Actions, `useActionState` e `Field`.
- [Monorepo](https://ui.shadcn.com/docs/monorepo): um `components.json` por workspace e a chave `tailwind.config` vazia com Tailwind 4.
- [Skills](https://ui.shadcn.com/docs/skills) e [MCP](https://ui.shadcn.com/docs/mcp): a skill e o servidor MCP para agentes.
