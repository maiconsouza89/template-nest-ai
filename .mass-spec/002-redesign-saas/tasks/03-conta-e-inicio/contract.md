# Contrato de 03-conta-e-inicio

## Expõe

### `UserMenu`, de `apps/web/src/features/auth/user-menu/user-menu.tsx`

Mesmo nome e mesmo arquivo de hoje, que o layout da `01-shell` encaixa no rodapé do sidebar. Com sessão, um `SidebarMenuButton` com o avatar (a inicial do email, maiúscula) e o email, que abre um menu. A `05-tema` acrescenta o item **Tema** entre **Conta** e **Sair**, no ponto marcado abaixo.

```html
<button aria-label="Menu da conta: ana@example.com"><span>A</span>ana@example.com</button>
<div role="menu">
  <a role="menuitem" href="/account">Conta</a>
  <!-- 05-tema: item "Tema" aqui -->
  <button role="menuitem" type="submit">Sair</button>   <!-- dentro do <form action={logout}> de hoje -->
</div>
```

### Rota `/` fechada

`/` sai das rotas públicas de `apps/web/src/lib/session/route-access.ts`: sem sessão, o proxy leva ao login, como qualquer rota fechada.

```
GET /   (sem cookie)   →   307 Location: /login?next=%2F
```

## Consome

- `01-shell`, Encaixes do sidebar e Componentes shadcn adicionados.
