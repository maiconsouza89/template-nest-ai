# Contrato de 02-seletor-de-organizacao

## Expõe

### `ActiveOrganizationName`, de `apps/web/src/features/active-organization/active-organization-name.tsx`

Mesmo nome e mesmo arquivo de hoje, que o layout da `01-shell` encaixa no topo do sidebar. Passa a renderizar algo também sem organização. Com a escolha pendente, a API fora do ar ou sem sessão, continua sem renderizar nada.

| Estado de `readActiveOrganization()` | Botão | Itens do menu |
|---|---|---|
| `active` | avatar com as duas primeiras letras do nome, em maiúsculas, e o nome (Q-021); nome acessível "Organização ativa: Acme" | as organizações (rádio, a ativa marcada), separador, **Criar organização**, **Gerenciar organizações** |
| `none` | avatar com "—" e "Sem organização"; nome acessível "Organização ativa: Sem organização" (Q-02-001) | **Criar organização**, **Gerenciar organizações** |
| `choose`, `unavailable`, `signed-out` | nada | — |

```html
<!-- active -->
<!-- o nome acessível vem do conteúdo, e não de aria-label: o axe reprova o aria-label com as letras do avatar visíveis -->
<button><span class="sr-only">Organização ativa: </span><span aria-hidden="true">AC</span>Acme</button>
<div role="menu">
  <div role="menuitemradio" aria-checked="true">Acme</div>
  <div role="menuitemradio" aria-checked="false">Beta</div>
  <a role="menuitem" href="/organizations/new">Criar organização</a>
  <a role="menuitem" href="/organizations">Gerenciar organizações</a>
</div>
```

## Consome

- `01-shell`, Encaixes do sidebar e Componentes shadcn adicionados.
