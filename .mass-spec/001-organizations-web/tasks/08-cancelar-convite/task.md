# 08-cancelar-convite: Cancelar um convite

## Entrega

`owner` e `admin` cancelam um convite pendente, depois de confirmar.

## Cenários

### CA-26: Cancelar um convite

```gherkin
Dado que a Acme tem um convite pendente para carla@example.com
Quando ana@example.com clica em "Cancelar" nele e confirma em "Cancelar o convite para carla@example.com?"
Então carla@example.com não está mais em "Convites pendentes"
E a página mostra o alerta "Convite para carla@example.com cancelado"
```

## Dependências

- `04-remover`, por `merge`: o passo de confirmação.
- `05-convidar`, por `merge`: a lista de convites pendentes.

## Limites da task

- O botão fica na linha de cada convite da seção "Convites pendentes".
