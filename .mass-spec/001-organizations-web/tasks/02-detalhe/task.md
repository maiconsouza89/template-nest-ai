# 02-detalhe: Ver uma organização e os membros dela

## Entrega

Quem é membro abre uma organização e vê o nome, o próprio papel e os membros, página a página; quem não é, vê "Organização não encontrada". É a página que as tasks seguintes enchem de ações.

## Cenários

### CA-05: Ver uma organização

```gherkin
Dado que ana@example.com é proprietária da Acme
Quando ela abre /organizations/<id da Acme>
Então a página tem o título "Acme" e mostra "Seu papel: proprietário"
```

### CA-06: Organização não encontrada

```gherkin
Dado que bia@example.com não é membro da Globex
Quando ela abre /organizations/<id da Globex>, ou /organizations/<um UUID que não existe>, ou /organizations/abc
Então a página mostra "Organização não encontrada" e tem a meta robots "noindex"
E não diz se a organização existe
```

### CA-07: Listar os membros

```gherkin
Dado que a Acme tem ana@example.com como proprietária, desde 01/12/2026, e bia@example.com como membro
Quando ana@example.com abre /organizations/<id da Acme>
Então a seção "Membros" lista ana@example.com com "proprietário" e "01/12/2026", e bia@example.com com "membro"
```

### CA-08: Paginar os membros

```gherkin
Dado que a Acme tem 21 membros
Quando ana@example.com abre /organizations/<id da Acme>
Então a seção "Membros" lista 20 e o link "Mais membros"
E o link leva a /organizations/<id da Acme>?membersCursor=<userId do 20º>, que lista só o 21º
```

## Dependências

- `01-lista`, por `contract`: as organizações e os membros da API falsa (`organizations` do estado, `POST /__organizations`) no formato do contrato dela. Até o merge, esta task escreve uma versão mínima do mesmo estado; no merge, vale a de `01-lista`.

## Limites da task

- Só leitura: nenhuma Server Action nesta task.
- Cria a casca da página de detalhe com um lugar para cada seção que as tasks seguintes acrescentam (veja o contrato).
