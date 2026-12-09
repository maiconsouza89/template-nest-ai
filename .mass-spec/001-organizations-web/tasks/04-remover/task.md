# 04-remover: Remover um membro, com confirmação

## Entrega

`owner` e `admin` removem um membro, depois de confirmar num passo que funciona sem JavaScript. O passo de confirmação é desta task e as outras ações destrutivas o reusam.

## Cenários

### CA-16: Remover pede confirmação

```gherkin
Dado que ana@example.com é proprietária da Acme e bia@example.com é membro
Quando ana clica em "Remover" na linha de bia@example.com
Então a página mostra "Remover bia@example.com da Acme?" com os botões "Remover" e "Voltar"
E bia@example.com continua na lista de membros
```

### CA-17: Remover um membro

```gherkin
Dado que ana@example.com está na confirmação "Remover bia@example.com da Acme?"
Quando ela clica em "Remover"
Então bia@example.com não está mais na lista de membros
E a página mostra o alerta "bia@example.com foi removido da organização"
```

### CA-18: Voltar da confirmação não muda nada

```gherkin
Dado que ana@example.com está na confirmação "Remover bia@example.com da Acme?"
Quando ela clica em "Voltar"
Então a página volta a /organizations/<id da Acme> sem alerta
E bia@example.com continua na lista de membros
```

### CA-30: Funciona sem JavaScript

```gherkin
Dado que o navegador está com o JavaScript desligado
E ana@example.com é proprietária da Acme e bia@example.com é membro
Quando ana clica em "Remover" na linha de bia@example.com e depois em "Remover" na confirmação
Então bia@example.com não está mais na lista de membros
E a página mostra o alerta "bia@example.com foi removido da organização"
```

## Dependências

- `02-detalhe`, por `merge`: a ação entra nas linhas da lista de membros.
- `03-renomear`, por `contract`: usa o formato do estado da ação e o mapa de problemas do contrato dela.

## Limites da task

- O componente de confirmação não conhece o domínio e fica em `src/components/confirm/`.
- O botão aparece só para quem a `OrganizationsPolicy` deixa remover aquele membro (owner: qualquer outro; admin: só `member`), e nunca na linha de quem vê.
