# 06-papeis: Mudar o papel de um membro

## Entrega

O `owner` muda o papel de qualquer membro, inclusive o próprio, com confirmação quando deixa de ser proprietário; o último proprietário não consegue se rebaixar.

## Cenários

### CA-13: Mudar o papel de um membro

```gherkin
Dado que ana@example.com é proprietária da Acme e bia@example.com é membro
Quando ana escolhe "administrador" na linha de bia@example.com e clica em "Mudar papel"
Então a linha de bia@example.com mostra "administrador"
E a página mostra o alerta "Papel de bia@example.com alterado"
```

### CA-14: Deixar de ser proprietário com confirmação

```gherkin
Dado que a Acme tem ana@example.com e caio@example.com como proprietários
Quando ana escolhe "membro" na própria linha, clica em "Mudar papel" e confirma em "Deixar de ser proprietário da Acme?"
Então a linha de ana@example.com mostra "membro"
E a página não mostra mais a mudança de papel nem o formulário de convite
```

### CA-15: Recusar o rebaixamento do último proprietário

```gherkin
Dado que ana@example.com é a única proprietária da Acme
Quando ela escolhe "administrador" na própria linha, clica em "Mudar papel" e confirma
Então a página mostra o alerta "A organização precisa de outro proprietário. Promova outro membro antes."
E a linha de ana@example.com continua "proprietário"
```

## Dependências

- `04-remover`, por `merge`: o passo de confirmação.
- `03-renomear`, por `merge`: estado da ação e mapa de problemas.

## Limites da task

- A mudança de papel aparece só para o `owner`.
