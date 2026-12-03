---
status: accepted
date: 2026-12-03
title: 'Propagar transações entre providers com nestjs-cls'
description: 'Por que a transação chega aos repositórios por AsyncLocalStorage, com o plugin transacional do nestjs-cls, em vez de compensar a escrita que falhou ou passar o tx como parâmetro.'
supersedes:
superseded-by:
---

# 0014. Propagar transações entre providers com nestjs-cls

## Contexto e problema

Cada repositório e store injetava o client do Drizzle e rodava as queries nele. Com um pool, uma query feita pelo client sai por outra conexão que não a de um `db.transaction()` aberto em outro lugar, então uma transação não atravessava dois providers, muito menos duas features. O roadmap de Organizações precisa disso: o cadastro vai gravar um usuário, uma organização e um vínculo de membro, e os três valem juntos ou nenhum vale. O `@nestjs/drizzle` não tem mecanismo first-party para propagar a transação.

## Opções consideradas

- **`nestjs-cls` com o plugin transacional**: `@Transactional()` abre a transação e a guarda num `AsyncLocalStorage`; os repositórios a leem em `txHost.tx`.
- **Compensar**: gravar o usuário e apagá-lo se a organização falhar; perde porque não é atômico (um processo que morre entre as duas escritas deixa o usuário órfão) e contraria as fontes do projeto.
- **Passar o `tx` como parâmetro**: o service abre `db.transaction()` e entrega o `tx` a cada método de repositório; perde porque põe um tipo do Drizzle na assinatura dos services, que a regra de arquitetura proíbe de conhecer o driver.

## Decisão

Escolhido o **`nestjs-cls` com o plugin transacional**, porque é o caminho que a documentação do Nest e a skill `nestjs-data` indicam para uma transação que atravessa providers, e mantém o Drizzle fora dos services. Repositórios e stores injetam `TransactionHost` e consultam por `txHost.tx`; só `src/database/` injeta o client. O pacote é de terceiros: a exceção à preferência por pacotes first-party é esta, porque não há equivalente do Nest.

## Consequências

- Bom: um método de service marcado com `@Transactional()` que chama repositórios de duas features não persiste nada quando uma escrita falha; `src/database/transactions.int-spec.ts` prova isso.
- Bom: fora de `@Transactional()`, `txHost.tx` é o próprio client e cada query é confirmada sozinha, numa requisição, num comando ou num job, sem middleware montado.
- Ruim: três dependências de terceiros (`nestjs-cls`, `@nestjs-cls/transactional`, `@nestjs-cls/transactional-adapter-drizzle-orm`), fora do ciclo de releases do Nest: uma versão maior do Nest ou do Drizzle espera o pacote acompanhar.
- Ruim: a transação é implícita. Um store ou repositório chamado dentro de `@Transactional()` entra nela sem que a assinatura diga, e uma escrita que deveria sobreviver à falha (gastar um token) é desfeita junto.
- Ruim: `@Transactional()` usa o `TransactionHost` da última aplicação criada no processo, e não o injetado: um arquivo de teste com duas aplicações vivas roda a transação no pool da mais nova.

## Referências

Consultado em 2026-12-03.

- [Drizzle, na documentação do Nest](https://docs.nestjs.com/data/drizzle): diz que um repositório consulta o banco injetado e fica fora de uma transação aberta em outro lugar, e indica o `nestjs-cls` com o adapter do Drizzle para propagá-la.
- [Async Local Storage, na documentação do Nest](https://docs.nestjs.com/recipes/async-local-storage): apresenta o `nestjs-cls` e avisa que o pacote é de terceiros, fora da equipe do Nest.
- [Adapter do Drizzle, na documentação do nestjs-cls](https://papooch.github.io/nestjs-cls/plugins/available-plugins/transactional/drizzle-orm-adapter): o registro com o token do client e a tipagem do `TransactionHost` usados aqui.
- [Plugin transacional, na documentação do nestjs-cls](https://github.com/Papooch/nestjs-cls/blob/main/docs/docs/06_plugins/01_available-plugins/01-transactional/index.md): `tx` devolve o client quando não há transação nem contexto ativos.
