# 02-web: Criar organização pelo web

## Entrega

A página `/organizations/new` e o link **Criar organização** em `/organizations`, inclusive na lista vazia: quem não tem organização cria uma pelo web e cai na página dela, como proprietário.

## Cenários

### CA-06: Link para criar na lista vazia

```gherkin
Dado que carla@example.com está logada e não é membro de nenhuma organização
Quando ela abre /organizations
Então a página mostra "Você não é membro de nenhuma organização."
E tem o link "Criar organização", que leva a /organizations/new
```

### CA-07: Criar uma organização pelo web

```gherkin
Dado que ana@example.com está logada, com o email verificado, em /organizations/new
Quando ela preenche "Nome" com "Globex" e clica em "Criar organização"
Então ela está em /organizations/<id da Globex>, com o alerta "Organização Globex criada"
```

### CA-08: Nome em branco no web

```gherkin
Dado que ana@example.com está em /organizations/new
Quando ela envia o formulário com "Nome" só com espaços
Então o campo "Nome" mostra "Informe o nome da organização"
E ela continua em /organizations/new
```

### CA-09: Email não verificado no web

```gherkin
Dado que carla@example.com está logada, com o email não verificado, em /organizations/new
Quando ela preenche "Nome" com "Globex" e clica em "Criar organização"
Então a página mostra o alerta "Confirme seu email para criar uma organização." com um link para /account
E ela continua em /organizations/new
```

### CA-10: Limite de criações no web

```gherkin
Dado que a API responde 429 too_many_requests à criação
Quando ana@example.com envia o formulário de /organizations/new
Então a página mostra o alerta "Muitas tentativas. Aguarde um minuto e tente de novo."
E ela continua em /organizations/new
```

## Dependências

- `01-api`, do tipo `merge`: usa o cliente gerado com a rota nova (`apps/web/src/lib/api/schema.d.ts`), que só existe depois do merge dela.

## Limites da task

- Não muda a API nem os arquivos gerados; se a rota precisar mudar, leve ao orquestrador.
- A API falsa (`apps/web/test/fake-api.ts`) ganha `POST /organizations` com as respostas do contrato de `01-api`, e um controle para responder 429 na próxima criação.
- Não muda o texto "Você não é membro de nenhuma organização." nem as outras páginas de organizações além do link.
