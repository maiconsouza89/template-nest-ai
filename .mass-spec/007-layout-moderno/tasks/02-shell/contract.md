# Contrato de 02-shell

## Expõe

### `PageBar`, a barra do topo de cada página do shell

Um componente de `apps/web/src/components/layout/`, que toda página do shell põe antes do conteúdo. No computador, é a barra de 52px dentro do painel, com o botão de recolher, o breadcrumb e as ações. Abaixo de `md`, não mostra o breadcrumb, e as ações ficam numa linha no topo do conteúdo, abaixo da barra do celular do layout.

```tsx
<PageBar
  crumbs={[
    { label: 'Tarefas', href: '/tasks' },
    { label: 'Revisar contrato do fornecedor de logística' },
  ]}
  actions={
    <>
      <EditTaskLink taskId={task.id} />
      <DeleteTask task={{ id: task.id, title: task.title }} />
    </>
  }
/>
```

- O último item de `crumbs` não tem `href` e sai com `aria-current="page"`. Um item que não cabe é cortado com reticências e tem o texto inteiro no nome acessível.
- `actions` é opcional; a página sem ação principal (Início, Conta) passa só `crumbs`.
- O breadcrumb de cada página é o da tabela do `spec.md`, Premissas, Moldura e barra do topo.

### `PageBody`, a largura do conteúdo

```tsx
<PageBody width="list">…</PageBody>      // até 1240px: /tasks, /organizations, Membros, Convites
<PageBody width="detail">…</PageBody>    // até 1240px: /tasks/<id>
<PageBody width="form">…</PageBody>      // até 760px: formulários, configurações, Conta, Início
```

### As cores da moldura e do painel

Dois tokens novos em `apps/web/src/app/globals.css`, espelho das variáveis `shell/frame` e `shell/panel` da `01-design`, que só apontam para os que existem:

```
--shell-frame   claro: var(--sidebar)      escuro: var(--background)
--shell-panel   claro: var(--background)   escuro: var(--card)
```

As tasks da onda 3 e 4 pintam o que fica dentro do painel com os tokens de sempre; nenhuma redefine as cores da moldura.

## Consome

- `01-design`: os frames do shell, da barra do topo e do Dark (contrato dela, Shell, no computador; Celular e Dark).
