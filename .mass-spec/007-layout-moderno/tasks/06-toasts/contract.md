# Contrato de 06-toasts

## Expõe

### `NoticeToast`, o aviso de sucesso que vira toast

Um componente de `apps/web/src/components/feedback/`, que cada componente de aviso de sucesso das features usa no lugar do alerta. O servidor renderiza o alerta de hoje dentro dele; com JavaScript, ele esconde o alerta, mostra o toast e tira da URL os parâmetros do aviso.

```tsx
// apps/web/src/features/tasks/detail/task-notice.tsx
<NoticeToast message="Tarefa Agendar reunião criada" params={['notice', 'title']} />
```

```
GET /tasks/01a2…?notice=task-created&title=Agendar+reuni%C3%A3o
  com JavaScript: toast "Tarefa Agendar reunião criada", role="status"; a URL vira /tasks/01a2…

GET /account/profile?notice=profile-saved   (página que aparece sem JavaScript; CA-41)
  sem JavaScript: o alerta "Perfil salvo" no conteúdo, como hoje, e nenhum toast
```

- `params` são os parâmetros da query que o aviso usa e que saem da URL depois do toast; os outros parâmetros ficam.
- Os avisos `action-refused` e `task-gone` e os do login não usam o `NoticeToast`.
- O `Toaster` fica montado no layout do shell.

## Consome

- `01-design`: o componente Toast e o frame `tasks / toast / 1440`.
- `02-shell`: o layout do shell, onde o `Toaster` é montado.
