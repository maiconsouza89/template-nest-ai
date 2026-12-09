# 09-acoes-por-papel: Cada papel vê só o que pode, e a tela acompanha o estado de agora

## Entrega

Fecha a página: os cenários que provam a combinação de todas as ações por papel, e o que a tela faz quando o estado mudou entre abrir a página e enviar a ação.

## Cenários

### CA-11: O membro só vê e sai

```gherkin
Dado que bia@example.com é membro da Acme
Quando ela abre /organizations/<id da Acme>
Então a página mostra o nome, os membros e o botão "Sair da organização"
E não mostra o formulário de nome, o de convite, a seção "Convites pendentes", a mudança de papel nem o botão "Remover"
```

### CA-12: O admin gere só os membros

```gherkin
Dado que a Acme tem ana@example.com como proprietária, bia@example.com como administradora e caio@example.com como membro
Quando bia@example.com abre /organizations/<id da Acme>
Então o botão "Remover" aparece só na linha de caio@example.com
E nenhuma linha tem a mudança de papel
E o convite oferece só o papel "membro"
```

### CA-28: Ação negada por papel que mudou

```gherkin
Dado que bia@example.com abriu a Acme como administradora e depois foi rebaixada a membro
Quando ela clica em "Remover" na linha de caio@example.com e confirma
Então a página mostra o alerta "Você não tem mais permissão para isso."
E a página mostra a Acme como membro, sem o botão "Remover"
```

### CA-29: Alvo que não existe mais

```gherkin
Dado que ana@example.com está na confirmação "Remover bia@example.com da Acme?" e bia@example.com já saiu da Acme
Quando ana clica em "Remover"
Então a página mostra o alerta "bia@example.com não está mais na organização."
E a lista de membros não tem bia@example.com
```

### CA-30: Pedir JavaScript

```gherkin
Dado que o navegador está com o JavaScript desligado
E ana@example.com é proprietária da Acme
Quando ela abre /organizations e depois /organizations/<id da Acme>
Então cada página mostra "Para ver e gerir as organizações, ligue o JavaScript do navegador."
```

## Dependências

- `03-renomear`, `05-convidar`, `06-papeis`, `07-sair` e `08-cancelar-convite`, por `merge`: os cenários atravessam todas as ações.

## Limites da task

- Corrige o que as tasks anteriores deixaram fora da regra de visibilidade; não cria ação nova.
