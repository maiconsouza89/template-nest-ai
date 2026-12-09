# 01-lista: Ver a lista das minhas organizações

## Entrega

Quem está logado abre **Organizações** no cabeçalho e vê as organizações de que é membro, com o papel em cada uma, página a página. É a porta de entrada de tudo o que vem depois.

## Cenários

### CA-01: Link de organizações no cabeçalho

```gherkin
Dado que ana@example.com está logada
Quando ela abre a página inicial
Então o cabeçalho tem o link "Organizações", que leva a /organizations
```

### CA-02: Listar as organizações com o papel

```gherkin
Dado que ana@example.com é proprietária da Acme e membro da Globex
Quando ela abre /organizations
Então a página lista "Acme" com o papel "proprietário" e "Globex" com o papel "membro"
E cada nome é um link para /organizations/<id da organização>
```

### CA-03: Paginar a lista de organizações

```gherkin
Dado que ana@example.com é membro de 21 organizações
Quando ela abre /organizations
Então a página lista 20 organizações e o link "Próxima página"
E o link leva a /organizations?cursor=<id da 20ª>, que lista só a 21ª e não tem o link "Próxima página"
```

### CA-04: Nenhuma organização

```gherkin
Dado que carla@example.com não é membro de nenhuma organização
Quando ela abre /organizations
Então a página mostra "Você não é membro de nenhuma organização."
```

## Dependências

Nenhuma.

## Limites da task

- Não toca em `/organizations/[organizationId]`: o link de cada nome só aponta para lá (`02-detalhe`).
- O aviso "Você saiu da `<organização>`" é de `07-sair`; esta task não o cria.
