# Estratégia de testes

O template testa cada regra uma vez, na camada mais barata que a prova, e testa contra o PostgreSQL de verdade tudo o que toca o banco. Este documento discute as duas escolhas: o que se ganha, o que se paga e como o template chegou nelas. As camadas, os comandos e as funções de apoio estão em [Testes](../reference/testes.md).

## Uma regra, uma prova

É tentador testar tudo em todo lugar: o 409 do título repetido no teste unitário do service, no de integração do repositório e no e2e. Cada teste a mais parece segurança a mais. Não é. Três testes da mesma regra quebram juntos quando ela muda, e quem a muda conserta três arquivos para mudar um comportamento. Pior: a suíte fica lenta e grande, e um teste que ninguém sabe dizer o que prova acaba apagado ou ignorado quando falha.

A pergunta que o template faz para cada regra é: **qual é a camada mais barata em que ela pode falhar?** É ali que ela é testada, e só ali.

| A regra | Onde pode falhar | A camada |
|---|---|---|
| A tarefa que a organização não tem vira `TaskNotFoundError` | No service, que decide o erro | Unitária, com o repositório trocado |
| A tarefa de outra organização é invisível | Na query, que filtra por organização | Integração, com SQL real |
| Duas criações simultâneas do mesmo título dão uma tarefa só | Na constraint do banco | Integração, com chamadas simultâneas |
| A API responde 404 em `application/problem+json` | No caminho inteiro da requisição | E2E |

O e2e não repete as variações já provadas embaixo. Ele confere o que o cliente vê de cada rota (o caminho feliz e o erro principal, com status, corpo e headers) e o que só existe por HTTP, como o 401 e o 403. Não testa qual método do repositório foi chamado, nem cada combinação de campos inválidos.

A consequência aparece quando uma regra muda: um teste quebra, na camada em que a regra mora, e diz o que mudou. E quando um teste é difícil de escrever na camada barata, é sinal de que a regra está no lugar errado. Uma regra de negócio que só se testa por HTTP está no controller, ou num guard, quando deveria estar no service.

## O teste compara o objeto inteiro

Os testes que provam a forma de um registro ou de uma resposta comparam o objeto inteiro com `toEqual`, e não só os campos que o caso cobre. O e2e do `POST /organizations/:organizationId/tasks` confere o corpo completo da resposta, e o teste de integração do `create` confere a linha completa, com os padrões do banco.

Parece excesso, mas é o que torna a cobertura do mapper e dos padrões gratuita. Um campo novo na tabela que não aparece na resposta, ou aparece sem querer, quebra o e2e. Um padrão de coluna que muda quebra a integração. O [tutorial](../tutorials/conhecer-o-template.md#os-testes) mostra isso acontecendo: acrescentar `priority` às tarefas faz os testes das três camadas cobrarem o campo, sem que nenhum teste novo tenha sido escrito para isso.

## Por que PostgreSQL de verdade

Um repositório testado com o driver mockado prova que o código chama o mock, e nada sobre o SQL. As constraints, os tipos, os códigos de erro e as migrations só existem no banco. Por isso as camadas de integração e e2e sempre rodaram contra o PostgreSQL 19 de produção. A pergunta foi *qual* PostgreSQL.

O [ADR 0008](../../adr/0008-testar-com-pglite-e-reservar-postgresql-real-para-concorrencia.md) escolheu o PGlite, o PostgreSQL compilado para WebAssembly, rodando dentro do processo de teste. A promessa era boa: o mesmo banco de produção, sem Docker e sem rede. Os poucos testes que precisavam de várias conexões ao mesmo tempo iriam para uma quarta camada, de concorrência, com um servidor real em container.

Na prática, a conta não fechou. O PGlite pediu um adaptador próprio para o driver `pg`, um banco modelo gravado em arquivo e testes da própria infraestrutura de teste. E a conexão única tinha dois efeitos ruins. Primeiro, escondia as corridas justo nas camadas que mais rodam: duas chamadas "simultâneas" numa conexão só viram duas chamadas em fila. Segundo, travava código que consulta fora de uma transação aberta, que em produção funcionava. Eram dois bancos com comportamentos diferentes, e o que só o real fazia só aparecia na camada que menos rodava.

O [ADR 0010](../../adr/0010-testar-com-postgresql-real-em-container.md) trocou tudo pelo PostgreSQL em container, com um banco por arquivo de teste clonado de um banco modelo. A infraestrutura encolheu para um global setup e um helper, a camada de concorrência deixou de existir, e as corridas passaram para o teste de integração do repositório, onde a regra mora. Na máquina em que a troca foi medida, `pnpm test:int` caiu de 24,9 s para 8,3 s.

O preço é o Docker: sem ele, só a camada unitária roda, na máquina e no CI. O template paga esse preço porque um banco só, com o comportamento de produção, vale mais que rodar sem Docker.

## Concorrência

Algumas regras não podem falhar numa chamada só. "Um título por organização" passa em qualquer teste sequencial, e quebra quando duas requisições chegam juntas, se o código conferir o título antes de gravar. As duas conferências passam, as duas gravam.

O template resolve isso de dois jeitos que andam juntos. No código, a regra fica com o banco: a unicidade é decidida pela constraint, e não por uma consulta antes da escrita; o update é uma operação condicional só, e não uma leitura seguida de uma gravação. No teste, a regra é provada do jeito que quebraria: duas chamadas ao mesmo tempo, com `Promise.allSettled`, conferindo que uma passou, a outra recebeu o erro de domínio e o banco ficou com um registro só.

Esse teste só tem valor com várias conexões de verdade. É mais um motivo do PostgreSQL em container: o pool de cada arquivo de teste tem até 10 conexões, e as queries de fato se cruzam.

## Antes de apagar um teste

Um teste que parece redundante pode ser a única prova de uma regra. A pergunta antes de apagá-lo é a mesma de antes de escrevê-lo: que regra ele prova? Se a regra saiu, o teste sai junto. Se a regra fica e outro teste a prova, ele é duplicação e pode sair. Se a regra fica e nenhum outro teste a prova, ele fica, ou desce para a camada mais barata que a prova.

Pela mesma lógica, a cobertura serve para achar código que nenhum teste exercita, não como meta. O template não tem meta mínima (`pnpm --filter api test:cov` só gera o relatório): uma meta incentiva testes que executam linhas sem provar regra nenhuma, que é o tipo de teste que esta estratégia tenta evitar.

## Veja também

- [Testes](../reference/testes.md): as camadas, o banco dos testes e as funções de apoio.
- [Testar código que usa o banco](../how-to/testar-codigo-que-usa-o-banco.md): a receita.
- [Arquitetura modular](arquitetura-modular.md): por que cada regra tem uma camada onde morar.
