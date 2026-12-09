# 07-sair: Sair da organização

## Entrega

Qualquer membro sai da organização, depois de confirmar, e volta à lista com o aviso; o último proprietário não consegue sair.

## Cenários

### CA-19: Sair da organização

```gherkin
Dado que bia@example.com é membro da Acme
Quando ela clica em "Sair da organização" e confirma em "Sair da Acme?"
Então ela está em /organizations, com o alerta "Você saiu da Acme"
E a Acme não está na lista
```

### CA-20: Recusar a saída do último proprietário

```gherkin
Dado que ana@example.com é a única proprietária da Acme
Quando ela clica em "Sair da organização" e confirma
Então a página mostra o alerta "A organização precisa de outro proprietário. Promova outro membro antes."
E ela continua em /organizations/<id da Acme>, como proprietária
```

## Dependências

- `01-lista`, por `merge`: o aviso aparece na lista.
- `04-remover`, por `merge`: o passo de confirmação.

## Limites da task

- Sair não exige email verificado: não há alerta de email aqui.
