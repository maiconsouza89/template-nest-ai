# Desenvolvimento com IA

Este template existe para que agentes de IA escrevam a maior parte do código de uma API em NestJS sem que cada projeto, ou cada tarefa, invente a própria forma. Este documento discute o que isso exige do repositório e por que ele tem a forma que tem. As regras em si estão no [`AGENTS.md`](../../AGENTS.md); aqui está o raciocínio por trás delas.

## O problema: um agente decide tudo de novo

Um agente diante de um repositório vazio, ou de um repositório sem padrão claro, toma a cada tarefa as mesmas decisões: onde fica a validação, como responder um erro, quem acessa o banco, como testar. Cada decisão é razoável sozinha. O problema é que nada garante que a tarefa seguinte decida igual. Depois de algumas dezenas de tarefas, o código tem três formatos de erro, dois jeitos de paginar e um service que fala SQL enquanto o vizinho não fala.

Um desenvolvedor humano resolve isso com memória e com o hábito de olhar o código ao lado antes de escrever. Um agente não tem a memória, mas tem o hábito, até mais forte que o humano: ele segue os padrões que encontra. O template aposta nisso. Em vez de descrever as regras e torcer para que sejam lembradas, ele deixa as decisões tomadas, aplicadas e visíveis no código, e verifica o que pode ser verificado.

## Decisões já tomadas

A stack é fixa: NestJS em ESM, Zod para toda validação, PostgreSQL com Drizzle, erros no formato da RFC 9457, Vitest. Nenhuma dessas escolhas é a única boa; o valor está em estarem feitas. Um agente que não precisa escolher a biblioteca de validação não escolhe errado, nem escolhe diferente da tarefa anterior.

Cada escolha cara de reverter tem um [ADR](../adr/index.md), com as alternativas recusadas e o motivo. Isso importa mais para um agente do que parece: sem o registro, a alternativa descartada volta à mesa sempre que alguém, humano ou agente, achar que ela resolveria um problema local. Com o registro, a pergunta "por que não X?" tem resposta antes de virar um pull request. E quando uma decisão muda, o ADR novo supersede o antigo, de modo que o histórico também explica a mudança. Os pares 0003→0013, 0004→0011, 0006→0012 e 0008→0010 são exemplos.

## Uma feature de referência, para copiar

Uma regra escrita ("o repositório grava campos nomeados") pede interpretação. Um exemplo funcionando pede só que se repita. Por isso o template não tem um guia de estilo longo: tem `apps/api/src/tasks/`, uma feature completa com controller, service, repositório, schemas, erros, mapper e os testes das três camadas, e o caminho para criar uma feature nova é copiá-la e trocar os nomes ([Criar uma feature](../api/how-to/criar-uma-feature.md)).

A feature de referência carrega decisões que seriam fáceis de esquecer numa descrição: a unicidade decidida pela constraint e não por uma consulta antes, o update numa operação condicional só, a tarefa de outra conta respondendo 404, o teste de duas criações simultâneas. Quem copia leva tudo junto, inclusive o que não sabia que precisava.

O custo é que a feature de referência precisa ser exemplar. Um atalho nela vira atalho em todas as cópias. Por isso ela muda com cuidado, e cada caso em que ela parece fugir de uma regra está registrado e justificado em [Casos aceitos](../api/reference/arquitetura.md#casos-aceitos).

## O lint como cerca

Uma convenção que depende de alguém lembrar é uma sugestão. O [ADR 0005](../adr/0005-verificar-regras-de-arquitetura-com-dependency-cruiser.md) diz isso com todas as letras: com agentes como desenvolvedores principais, as fronteiras da arquitetura precisam falhar o `pnpm lint`, e não esperar a revisão.

O template divide as regras em dois grupos. O que uma ferramenta consegue ver, ela verifica: imports entre features e camadas (dependency-cruiser), tipos (`tsc`), `any`, promise solta e leitura de `process.env` fora do lugar (oxlint), formatação (Prettier). O que exige julgamento fica no [`REVIEW.md`](../../REVIEW.md), um checklist curto em que cada item aponta para o antipattern e o motivo em [Arquitetura](../api/reference/arquitetura.md#antipatterns).

A fronteira entre os dois grupos não é fixa. Uma regra sai do lint quando deixa de pagar o que custa: foi o caso de `no-class-validator`, que saiu porque instalar uma biblioteca de validação é uma mudança visível no `package.json`, que a revisão já olha ([ADR 0013](../adr/0013-validar-tudo-com-zod-imposto-pela-revisao.md)). E um item do checklist que aparece de novo e de novo na revisão é candidato a virar regra.

## `docs/` como contexto

O agente lê antes de escrever, e o que ele lê molda o que escreve. Por isso a documentação segue o [Diátaxis](https://diataxis.fr/), que separa os documentos pelo que o leitor precisa naquele momento:

| Pasta | Para quando o leitor... |
|---|---|
| `tutorials/` | está chegando e quer aprender fazendo. |
| `how-to/` | tem uma tarefa concreta e quer a receita. |
| `reference/` | precisa de um fato exato: uma rota, uma variável, uma regra. |
| `explanation/` | quer entender por que algo é como é. |

A separação ajuda o agente tanto quanto ajuda uma pessoa. Uma tarefa que toca a autenticação começa pela [referência](../api/reference/autenticacao.md) dela, que diz o que existe sem misturar a discussão. Uma tarefa recorrente tem receita. E o porquê fica num lugar só, em vez de espalhado em parágrafos que o agente precisaria separar do que é regra.

A documentação também precisa estar certa, porque um agente confia nela. É por isso que o fluxo de entrega exige atualizar `docs/` em toda mudança: um documento desatualizado ensina o próximo agente a errar.

## A ordem das fontes

O agente conhece NestJS do treinamento, e esse conhecimento envelhece. O framework muda de versão, pacotes first-party novos aparecem, e uma recomendação de dois anos atrás pode ser o antipattern de hoje. O `AGENTS.md` fixa uma ordem de consulta: as skills oficiais do Nest, depois o Context7, depois a documentação na web.

A ordem vai da fonte mais específica e curada para a mais ampla. As skills são escritas pelo time do Nest para agentes, e dizem não só a API mas os erros que agentes cometem com ela. O Context7 traz a documentação atual das bibliotecas. A web cobre o resto. Quando divergem, vale a primeira, porque é a mais próxima de quem mantém o framework.

No web, a ordem é outra, e está no [`apps/web/AGENTS.md`](../../apps/web/AGENTS.md): primeiro a documentação empacotada na versão instalada do Next, em `node_modules/next/dist/docs/`, depois as skills do Next, o Context7 e a web. A documentação vem antes das skills porque é assim que o Next divide as duas: o conhecimento do framework vem da documentação da versão em uso, e as skills ensinam um modo de trabalhar. As três instaladas são a `next-dev-loop`, que verifica cada mudança contra o `next dev` e um navegador, e duas de otimização, para Cache Components e Partial Prefetching. A `next-dev-loop` precisa da CLI [`agent-browser`](https://github.com/vercel-labs/agent-browser), um pré-requisito opcional que o template não instala.

Cada app tem o seu `AGENTS.md`, na pasta do app, para que uma sessão no web não carregue as instruções do Nest, nem o contrário. As skills, não: todas ficam em `.claude/skills/`, na raiz. O Claude Code só encontra as skills de uma pasta de app depois que a sessão mexe num arquivo dela, e o planejamento de uma spec parte da raiz e costuma não tocar código, justo quando as skills do Nest (escritas concorrentes, autenticação, pacotes first-party) mais mudam o desenho. Na raiz, elas entram pela descrição em qualquer sessão. O custo é pouco: as descrições ocupam algum contexto em toda sessão, e as de um app aparecem numa tarefa do outro, o que o nome de cada uma (`nestjs-*`, `next-*`) e os `AGENTS.md` resolvem.

Duas peças do web são mantidas pelo próprio Next. O fim do `apps/web/AGENTS.md` tem um bloco que o `next dev` escreve e que acompanha cada upgrade; ele é versionado como vem, e o que é do repositório fica acima dele ([Configuração do web](../web/reference/configuracao.md#bloco-gerenciado-do-agentsmd)). E o `.mcp.json` da raiz declara o servidor MCP `next-devtools`, que dá ao agente os erros, as rotas e os logs do `next dev` em execução. O MCP envia telemetria ao Next, que se desliga com `NEXT_TELEMETRY_DISABLED=1` no ambiente.

Seguir as fontes não é dogma. Quando há um motivo concreto para divergir, a decisão vai ao usuário com o que a fonte recomenda, o que se propõe e o custo de cada caminho. O que se evita é a divergência silenciosa, que o próximo agente vai "corrigir" de volta.

## YAGNI

Um agente escreve código barato. Uma interface com token, uma opção de configuração, um ponto de extensão: cada um sai em segundos. O custo não está em escrever, está em tudo o que vem depois. Cada abstração é lida, copiada para a próxima feature, testada e mantida, e o próximo agente a trata como padrão a seguir.

O caso que ensinou isso ao template foi o repositório. O [ADR 0006](../adr/0006-usar-postgresql-19-com-drizzle-atras-de-repositorio-com-token.md) pôs cada repositório atrás de uma interface injetada por token. Nenhum ganhou segunda implementação, e cada feature nova copiava três declarações para uma. O [ADR 0012](../adr/0012-usar-postgresql-19-com-drizzle-em-repositorio-de-classe-concreta.md) trocou por uma classe concreta, e a abstração entra quando a segunda implementação aparecer. Daí a regra do `AGENTS.md`: escreva o que a tarefa pede hoje.

## O fluxo de entrega

Antes de dar uma entrega como pronta, o agente passa por quatro etapas, nesta ordem: `/simplify`, `/code-review`, a atualização de `docs/` e os checks.

A ordem segue o que cada etapa precisa da anterior. A simplificação vem primeiro porque muda o código: revisar antes seria revisar um código que ainda vai mudar. A revisão procura bugs no código já na forma final. A documentação descreve o que sobreviveu às duas. E os checks vêm por último porque cada etapa anterior pode ter quebrado alguma coisa; só a última rodada diz que o conjunto está de pé. Se um check falha, a correção é uma mudança nova, e os checks rodam todos de novo.

Os checks não se pulam. Uma etapa pode não se aplicar, e o agente diz qual e por quê, mas uma entrega que não passou pelo lint e pelas três camadas de teste não está pronta, mesmo que pareça.

## O que o template não resolve

- **O julgamento.** O lint verifica a forma, não a intenção. Um service pode respeitar todas as fronteiras e ainda pôr a regra de negócio no lugar errado; o checklist de revisão existe porque essa parte continua humana, ou de um agente revisor.
- **O domínio.** O template traz decisões de arquitetura e tecnologia. O que a API do seu projeto faz, para quem e sob que regras, é com você. Os ADRs nem registram regra de negócio.
- **O que está fora do stack.** Fila, cache distribuído, eventos, multi-tenancy: nada disso vem pronto, e alguns antipatterns da referência estão marcados como [fora do escopo](../api/reference/arquitetura.md#fora-do-escopo-do-template) até a peça entrar. Quando entrar, a decisão merece um ADR e a feature de referência pode precisar de um exemplo novo.

## Veja também

- [`AGENTS.md`](../../AGENTS.md): as instruções que os agentes seguem.
- [Arquitetura modular](../api/explanation/arquitetura-modular.md): por que o código se organiza por feature.
- [Estratégia de testes](../api/explanation/estrategia-de-testes.md): por que cada regra é testada uma vez.
- [Conhecer o template](../api/tutorials/conhecer-o-template.md): o template funcionando, passo a passo.
- [Arquitetura do web](../web/reference/arquitetura.md): as regras que o lint e o build do web verificam.
