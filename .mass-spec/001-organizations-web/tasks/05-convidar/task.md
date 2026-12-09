# 05-convidar: Convidar e ver os convites pendentes

## Entrega

`owner` e `admin` convidam um email com um papel e veem os convites pendentes, com o vencimento, página a página.

## Cenários

### CA-21: Convidar

```gherkin
Dado que ana@example.com é proprietária da Acme
Quando ela preenche o email "carla@example.com", escolhe "administrador" e clica em "Convidar"
Então a página mostra o alerta "Convite enviado para carla@example.com"
E a seção "Convites pendentes" lista carla@example.com com "administrador"
```

### CA-22: Recusar convite para quem já é membro

```gherkin
Dado que bia@example.com é membro da Acme
Quando ana@example.com convida "bia@example.com"
Então o campo Email mostra "Este email já é de um membro da organização"
E nenhum convite novo aparece em "Convites pendentes"
```

### CA-23: Falha no envio do convite

```gherkin
Dado que a API responde 503 email_delivery_failed ao convite
Quando ana@example.com convida "carla@example.com"
Então a página mostra o alerta "Não foi possível enviar o convite. Tente de novo."
E o email continua preenchido no formulário
```

### CA-24: Listar os convites pendentes

```gherkin
Dado que a Acme tem um convite pendente para carla@example.com, como membro, que vence em 15/12/2026
Quando ana@example.com abre /organizations/<id da Acme>
Então a seção "Convites pendentes" lista carla@example.com com "membro" e "vence em 15/12/2026"
```

### CA-25: Paginar os convites

```gherkin
Dado que a Acme tem 21 convites pendentes
Quando ana@example.com abre /organizations/<id da Acme>
Então a seção "Convites pendentes" lista 20 e o link "Mais convites"
E o link leva a /organizations/<id da Acme>?invitationsCursor=<id do 20º>, que lista só o 21º
```

## Dependências

- `02-detalhe`, por `merge`: a seção entra na página de detalhe.
- `03-renomear`, por `contract`: estado da ação e mapa de problemas.

## Limites da task

- O formulário oferece só os papéis que o papel de quem vê pode convidar (owner: administrador e membro; admin: membro).
- A seção "Convites pendentes" só aparece para `owner` e `admin`.
