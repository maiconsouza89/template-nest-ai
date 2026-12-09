# 03-renomear: Renomear a organização

## Entrega

`owner` e `admin` renomeiam a organização. É também a task que estabelece como uma ação da página mostra o sucesso e os erros da API, inclusive o email não verificado, que as outras ações repetem.

## Cenários

### CA-09: Renomear a organização

```gherkin
Dado que ana@example.com é proprietária da Acme
Quando ela troca o nome para "Acme Brasil" e clica em "Salvar nome"
Então a página mostra o título "Acme Brasil" e o alerta "Nome da organização alterado"
```

### CA-10: Recusar nome vazio

```gherkin
Dado que ana@example.com é proprietária da Acme
Quando ela apaga o nome e clica em "Salvar nome"
Então o campo Nome mostra "Informe o nome da organização"
E a organização continua "Acme"
```

### CA-27: Exigir email verificado

```gherkin
Dado que ana@example.com é proprietária da Acme e o email dela não está verificado
Quando ela troca o nome e clica em "Salvar nome"
Então a página mostra o alerta "Confirme seu email para mudar a organização.", com o link "Ir para a conta" para /account
E a organização continua "Acme"
```

## Dependências

- `02-detalhe`, por `merge`: o formulário entra na página de detalhe.

## Limites da task

- O mapa de mensagens dos problemas (`organization-problems.ts`) e o alerta do email não verificado são desta task; as outras da onda 2 trabalham contra o contrato e acrescentam os códigos delas.
