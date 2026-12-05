# Arquitetura modular

O código do template se organiza por feature: cada recurso da API é um módulo Nest em `apps/api/src/<feature>/`, com controller, service, repositório, schemas e testes juntos, e uma feature só usa o que a outra exporta. Este documento discute por que essa forma, por que as fronteiras são verificadas no lint e o que ela custa. As regras exatas estão em [Arquitetura](../reference/arquitetura.md).

## Por feature, não por camada técnica

A alternativa mais conhecida é organizar por camada: uma pasta `controllers/`, uma `services/`, uma `repositories/`. Ela parece arrumada no começo e piora com o tempo. Uma mudança em tarefas toca três pastas distantes; o que pertence a tarefas só se descobre pelo nome do arquivo; e nada impede o service de tarefas de importar o repositório de usuários, porque estão lado a lado na mesma pasta.

Por feature, o que muda junto fica junto. Uma mudança em tarefas fica em `apps/api/src/tasks/`, e o diff de um pull request mostra uma pasta. Apagar uma feature é apagar uma pasta e uma linha do `AppModule`. Copiar uma feature, que é como o template cria recursos novos, é copiar uma pasta. E é o próprio Nest que sugere a forma: um módulo por domínio, que declara o que oferece em `exports`.

O que não é de nenhuma feature fica em módulos de infraestrutura: `config`, `database`, `http`, `mail` e `health`. Eles servem às features sem conhecê-las. A direção é uma só: a feature depende da infraestrutura, nunca o contrário.

## Cada camada com um assunto

Dentro da feature, a divisão é por assunto, não por gosto:

- O **controller** cuida de HTTP: lê os parâmetros já validados pelos schemas, chama o service e passa o resultado pelo mapper. Não decide nada de negócio.
- O **service** cuida da regra de negócio. Não sabe que existe HTTP nem SQL; quando uma expectativa de negócio é quebrada, lança um erro de domínio com `errorCode`, e o filtro global o traduz em resposta.
- O **repositório** cuida do acesso a dados. É o único que fala com o Drizzle, e cada método faz uma operação que o banco resolve: uma query filtrada por organização, um update condicional, uma constraint que decide a unicidade.

A divisão paga onde se testa. A regra de negócio, isolada no service, tem teste unitário com o repositório trocado; a query, isolada no repositório, tem teste de integração com o banco de verdade; e o controller, que só repassa, fica coberto pelo e2e. Uma regra que só se consegue testar por HTTP é sinal de que está no lugar errado. Veja [Estratégia de testes](estrategia-de-testes.md).

## A fronteira entre features

Features precisam umas das outras. `auth` cria contas e responde com o mesmo formato de `GET /users/me`; `tasks` referencia `organizations` e `users` nas chaves estrangeiras e pergunta ao `OrganizationsService` se quem chama é membro. A questão é por onde passa essa dependência.

O template responde em dois níveis. No do Nest, um módulo só injeta o que outro declarou em `exports`. No dos imports, uma feature só importa de outra os **arquivos públicos**: o módulo, o service, a tabela, os erros e o mapper. O repositório, o controller, os schemas e as policies são da feature.

A diferença importa. Se `users` importasse o repositório de `tasks` para contar as tarefas de alguém, passaria a depender da forma das queries de `tasks`, e a regra de que toda leitura filtra pela organização de quem chama ficaria a cargo de quem chama. Pelo service, `tasks` continua decidindo o que mostra e para quem. A fronteira mantém cada regra num lugar só.

## Por que verificar no lint

Tudo isso poderia ficar escrito e confiado à revisão. Por muito tempo, em muitos projetos, é o que se faz, e a fronteira se perde aos poucos: um import que fura uma camada compila, passa nos testes e só aparece se o revisor notar. Com agentes escrevendo a maior parte do código, a escala é outra. O [ADR 0005](../../adr/0005-verificar-regras-de-arquitetura-com-dependency-cruiser.md) registra a escolha: as fronteiras viram regras do dependency-cruiser, todas com severidade `error`, sem lista de violações toleradas, rodando no `pnpm lint`.

Ligar as regras desde o começo é o que as torna baratas. Num projeto que já tem violações, ligar uma regra exige corrigi-las todas ou criar uma lista de exceções, que tende a só crescer. Num template sem violações, cada regra custa nada até alguém tentar furá-la, e aí ela falha com o nome da regra e o import culpado.

O custo é que as regras reconhecem a camada pelo nome do arquivo. Um arquivo `tasks.helpers.ts` escapa das regras de camada, e uma pasta nova de infraestrutura é tratada como feature até entrar na lista `INFRA` do `apps/api/.dependency-cruiser.cjs`. A convenção de nomes deixa de ser estética: é o que as regras leem.

## Repositório de classe concreta

O princípio da inversão de dependência sugere que o service dependa de uma abstração, não do repositório concreto. O [ADR 0006](../../adr/0006-usar-postgresql-19-com-drizzle-atras-de-repositorio-com-token.md) seguiu isso à risca: cada repositório era uma interface, um token e uma classe `Drizzle*Repository`.

Na prática, nenhum repositório ganhou segunda implementação. Cada feature nova copiava três declarações para ter uma, e o isolamento que a interface prometia já era garantido de outro jeito: a regra `data-access-only-in-data-files` reprova `drizzle-orm` fora dos arquivos de dados, e o Nest troca um provider de classe nos testes tão bem quanto um de token. O [ADR 0012](../../adr/0012-usar-postgresql-19-com-drizzle-em-repositorio-de-classe-concreta.md) trocou a interface pela classe concreta, seguindo a skill oficial do Nest, que reserva o token para quando há segunda implementação ou costura de teste.

É YAGNI aplicado: a abstração entra quando o segundo uso aparecer, e o custo de introduzi-la nesse dia é pequeno, porque o service já depende de um único tipo e os testes já trocam o provider.

## Exceções registradas

Algum código do template parece contrariar uma regra: um store que grava o objeto recebido inteiro, um service que devolve `undefined`, uma classe que estende outra. Cada caso foi avaliado e ficou, e cada um está em [Casos aceitos](../reference/arquitetura.md#casos-aceitos), com onde está, por que é aceito e quando volta a ser problema.

A alternativa seria afrouxar a regra até ela acomodar as exceções, e uma regra frouxa deixa passar o caso que não foi avaliado. Registrar a exceção mantém a regra firme para todo o resto, e diz ao revisor, humano ou agente, o que não reportar e por quê. Quando a condição muda, o caso sai da lista e volta a ser reportado.

## Veja também

- [Arquitetura](../reference/arquitetura.md): as regras, os antipatterns e os casos aceitos.
- [Criar uma feature](../how-to/criar-uma-feature.md): a forma de uma feature, na prática.
- [Desenvolvimento com IA](../../explanation/desenvolvimento-com-ia.md): por que as decisões já vêm tomadas.
