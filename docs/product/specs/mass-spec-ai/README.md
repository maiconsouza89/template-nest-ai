# Skill `mass-spec-ai`

Spec em revisão, de 2026-12-08. Descreve uma skill de agente que conduz uma mudança da spec à entrega: escreve a spec com critérios de aceite em BDD, quebra em tasks que entregam algo concreto, planeja e implementa cada task (em paralelo, com worktrees, quando dá) e só aceita uma task com a verificação de um agente que não a implementou.

**Base:** o artigo [How to write a good spec for AI agents](https://addyosmani.com/blog/good-spec/), de Addy Osmani (2026-01-13), e duas sessões de perguntas com o mantenedor: a de 2026-12-08 e a de 2026-12-09, que comparou a spec com as recomendações do artigo (decisões 33 a 47).

## Objetivo

Com a skill, um agente consegue, em qualquer repositório:

- partir de um brief curto e chegar a uma spec sem ambiguidade, perguntando só o que o repositório não responde;
- quebrar a spec em tasks verticais, com o mapa do que depende do que, do que pode andar em paralelo e de como tudo se une no fim;
- implementar cada task, orquestrando subagentes em worktrees quando houver mais de uma por vez;
- entregar um relatório em que cada cenário de aceite tem uma evidência executada;
- retomar o trabalho numa sessão nova ou depois de uma compactação de contexto, de onde parou, sem refazer perguntas já respondidas e sem que a interrupção mude o resultado.

## Fora do escopo

- **Escolher a stack ou as convenções do repositório:** a skill descobre e segue as que existem.
- **Um runner de Gherkin próprio:** os cenários viram testes do framework que o repositório já usa (veja a decisão 9).
- **Fazer merge na branch principal sem o usuário:** o PR final é aprovado por ele.

## Vocabulário

- **Spec**: o documento do quê e do porquê de uma mudança: objetivo, escopo, premissas, limites e cenários de aceite.
- **Cenário**: um critério de aceite em Gherkin (Dado / Quando / Então), com um ID (`CA-01`). Pertence a exatamente uma task.
- **Task**: um corte vertical da spec que entrega algo concreto ao usuário, definido por um conjunto de cenários. Não é uma camada técnica.
- **Passo**: um item do plano de uma task.
- **Onda**: um grupo de tasks que podem ser implementadas ao mesmo tempo.
- **Contrato**: a fronteira de uma task, o que ela expõe e consome (endpoints, schemas, eventos, props, comandos).
- **Integração**: onde os arquivos da spec são escritos e para onde vão os merges das tasks: a branch da spec (destino A) ou a principal (destino B).
- **Orquestrador**: o agente principal, que cria worktrees, dispara subagentes, responde bloqueios e faz os merges.
- **Implementador**: o subagente que escreve o código e os testes de uma task.
- **Verificador**: o subagente, com contexto limpo, que confere se a task atende aos cenários e gera o relatório e as evidências.
- **Rodada**: um ciclo de implementação (ou correção) seguido de uma verificação.
- **Evidência**: o resultado de algo executado (comando, commit, data e saída) que mostra um cenário atendido.
- **Briefing**: o arquivo com tudo o que um subagente recebe para uma rodada.
- **Retomada**: o recomeço depois de uma compactação de contexto ou numa sessão nova, a partir só dos arquivos e do git.
- **Modo enxuto**: o fluxo de uma spec com uma task só, em que spec, contrato e plano são aprovados juntos e não há verificador de integração.
- **Autochecagem**: os testes dos cenários e os checks que o implementador roda antes do commit da rodada. Não é verificação nem evidência.
- **Decisão do orquestrador**: uma ação ⚠️ não prevista no plano que o orquestrador aprovou sem perguntar, porque a spec, os limites ou as decisões transversais a justificam; fica no `questions.md` e no relatório.
- **Lição**: o que gerou bloqueio, rodada extra ou mudança de cenário numa spec, registrado para a próxima.

## Princípios

1. **Agnóstica ao repositório.** Nada do repositório fica embutido na skill: nem pastas, nem comandos, nem skills de framework.
2. **Referenciar, depois inferir, depois perguntar.** O que o repositório documenta, a spec referencia; o que o código mostra, a skill infere; o resto, pergunta. O inferido entra numa seção **Premissas** da spec.
3. **O que sempre se pergunta:** objetivo, público, o que é sucesso, o que fica fora do escopo e o destino dos merges. **O que nunca se pergunta:** o que está escrito no repositório ou é inequívoco no código. **O que se pergunta se houver ambiguidade:** preferências técnicas, como dois padrões convivendo.
4. **Perguntas em lote**, uma rodada por fase, cada uma com uma opção recomendada. Uma rodada extra só se a revisão abrir dúvidas novas.
5. **Contexto pequeno por fase**: cada fase descobre e carrega só o que usa.
6. **Um escritor por arquivo**: cada arquivo tem um só lugar e um só papel que o escrevem.
7. **Os arquivos são a memória, a conversa é rascunho.** Toda decisão, resposta e instrução vai para o disco antes do passo que depende dela, e cada passo é decidido lendo os arquivos. Compactar o contexto ou abrir uma sessão nova não muda o resultado.
8. **Quem implementa não verifica**, e evidência é algo executado, preso a um commit. A autochecagem do implementador evita rodadas perdidas, mas não substitui a verificação.
9. **O repositório prevalece**: se ele tiver um fluxo de spec próprio ou regras que conflitem com a skill, valem as dele, e o conflito fica registrado na spec.
10. **Mecânico é script, julgamento é agente.** O que sempre deve dar o mesmo resultado (ler e reconciliar o estado, validar estrutura e transições, calcular ondas, criar worktrees, montar briefings, capturar evidências) é feito por scripts. O agente fica com o que exige julgamento.
11. **Proporcional à mudança.** Uma mudança pequena não paga a cerimônia de uma grande; o verificador separado, porém, nunca sai.
12. **Planejar não toca o código.** De discover até plan, o agente só lê o repositório e só escreve em `.mass-spec/`.

## Decisões

| # | Decisão | Por quê |
|---|---|---|
| 1 | Uma skill só, `mass-spec-ai`, com um `SKILL.md` roteador e uma referência por fase | Uma descrição ocupa contexto em toda sessão; a referência da fase carrega só quando ela roda |
| 2 | Artefatos em `.mass-spec/`, na raiz do repositório | Um lugar fixo e agnóstico, que não depende da estrutura de `docs/` |
| 3 | `.mass-spec/` versionada por padrão; a skill pergunta na primeira execução e, se não versionar, a acrescenta ao `.gitignore` | O estado e as respostas são o histórico do porquê do código, e permitem retomar em outra máquina |
| 4 | Ordem: spec → tasks → plano de cada task, só quando a onda dela chega | O plano de uma onda aproveita o que se aprendeu na anterior, e cada sessão carrega um plano pequeno |
| 5 | Os contratos de todas as tasks são escritos no breakdown | São eles que permitem as dependências do tipo `contract` e, com elas, o paralelismo |
| 6 | Decisões transversais (modelo de dados, contratos compartilhados, nomes) registradas no breakdown | Evitam que tasks planejadas em separado tomem decisões incompatíveis |
| 7 | Dependências de dois tipos: `contract` (começa com o contrato aprovado, contra um stub) e `merge` (começa depois da integração da outra) | Contrato primeiro transforma muitas dependências de merge em dependências de contrato |
| 8 | Critérios de aceite em BDD: cenários Gherkin com ID na spec, copiados no `task.md` de cada task | A sessão da task carrega só a pasta dela; a fonte continua sendo a spec, e a verificação confere que o texto bate |
| 9 | Cenários viram testes do framework do repositório, com o ID no nome; `.feature` e runner só se o repositório já usar | Não impõe ferramenta a um repositório que não a tem |
| 10 | Destino dos merges (A: branch da spec; B: direto na principal) perguntado em toda spec, ao iniciar a implementação, antes de criar qualquer branch; a resposta vai ao `questions.md` e ao `config.json`, e a última escolha vira a sugestão da próxima | É uma decisão de fluxo do usuário, não do código |
| 11 | O topo do `context.md` diz a spec ativa e lista todas com o status; uma spec entregue fica `done` e congelada | O estado atual do sistema fica na documentação do repositório, não na spec |
| 12 | Mudança de cenário no meio da entrega volta à fase `specify` só para aquele cenário, com aprovação do usuário, e reavalia as tasks afetadas | A spec segue a fonte da verdade sem travar o resto da entrega |
| 13 | Uma worktree só propõe mudança na spec (no `state.json` da task); quem aplica é a integração | Mantém a regra de um escritor por arquivo |
| 14 | Antes de uma onda, todos os arquivos de planejamento das tasks dela estão escritos e aprovados; a skill confere e não dispara a onda se faltar algo | Os subagentes só produzem o que nasce da implementação |
| 15 | O contrato e o plano de uma task são aprovados juntos, e os de uma onda de uma vez | Uma aprovação por onda, antes da implementação, em vez de subagentes parados à espera |
| 16 | Em uma onda, o agente principal orquestra: cria worktrees e branches, dispara um implementador por task, responde bloqueios e faz os merges | Paralelismo com um só ponto de decisão e de contato com o usuário |
| 17 | Um subagente travado registra a dúvida, marca `blocked` e devolve o controle; o orquestrador responde pela spec e pelo histórico ou pergunta ao usuário | Subagentes não conversam com o usuário |
| 18 | O verificador é um agente novo a cada rodada, sem as conclusões do implementador; o loop de correção segue até ele aceitar | Quem implementou tende a confirmar o que acredita; um juiz novo não fica ancorado na rodada anterior |
| 19 | O loop sai para o usuário ao atingir o limite de rodadas (3, configurável), quando um achado se repete em duas rodadas seguidas ou quando o achado é contra a spec | Evita loop sem fim e correção de código para um problema da spec |
| 20 | Cada rodada termina em commit, e a verificação e as evidências apontam para ele | O verificador avalia um estado exato, e a evidência é reproduzível |
| 21 | O verificador gera o `report.md` e as `evidence/` da task; um verificador de integração, depois dos merges, roda todos os cenários na branch integrada e gera o `report.md` da spec, com o mesmo loop | A evidência que vale é a do código integrado |
| 22 | Uma task única segue o mesmo fluxo; a skill pergunta se usa uma worktree ou a principal, e sugere a principal | Mesmas garantias com menos estrutura |
| 23 | Sem subagentes na ferramenta, a onda roda em sequência e a verificação acontece numa sessão nova aberta pelo usuário, com o briefing em arquivo; nunca há autoverificação | A skill funciona em qualquer agente sem abrir mão do verificador separado |
| 24 | Registrar antes de agir: respostas, aprovações e retornos de subagentes vão aos arquivos antes do passo seguinte; uma instrução do usuário dada fora de uma pergunta entra no `questions.md` como **instrução do usuário** | O que fica só na conversa se perde na compactação |
| 25 | O orquestrador não guarda estado entre passos: cada passo é ler o estado, decidir, agir e gravar; o resumo de uma compactação nunca decide nada | Compactar no meio da entrega ou começar uma sessão nova leva ao mesmo próximo passo |
| 26 | O `state.json` da spec traz `next` (o próximo passo, executável por outro agente) e `in_flight` (ações começadas e não concluídas: tipo, task, rodada, commit base, briefing, horário) | Saber de onde parou e para onde seguir não depende de memória |
| 27 | Cada subagente recebe um briefing em arquivo (`briefings/implement-round-NN.md`, `verify-round-NN.md`) | Um novo disparo depois da retomada é idêntico ao primeiro, e o caso sem subagentes usa o mesmo arquivo |
| 28 | Ao retomar, o estado é reconciliado com o git: os arquivos valem para decisões, aprovações e próximo passo; o git vale para o que aconteceu com o código. Divergência que a skill não resolve vai ao usuário | Uma ação interrompida no meio (worktree sem estado, merge pela metade, subagente sem retorno gravado) é detectada e retomada sem ser repetida às cegas |
| 29 | Scripts em Python 3, só com a biblioteca padrão, num CLI único com subcomandos; saída em JSON e código de saída significativo; nunca perguntam nada ao usuário. Sem Python 3, a descoberta avisa e a skill não improvisa o que o script faria | Roda em qualquer repositório sem instalar dependências, e quem fala com o usuário é sempre o agente |
| 30 | Os arquivos lidos por scripts são JSON (`config.json`, `state.json`, `breakdown.json`); o resto é Markdown. A tabela do grafo no `breakdown.md` é gerada do `breakdown.json` | JSON se lê com a biblioteca padrão, e uma fonte só evita divergência entre tabela e dados |
| 31 | Cenários e perguntas seguem formato rígido: cada cenário é `### CA-NN: <título>` seguido de um bloco `gherkin`; cada pergunta tem ID e campos fixos e é acrescentada pelo script | O script extrai IDs e textos sem ambiguidade |
| 32 | Onde a ferramenta oferecer um gancho depois da compactação ou no início da sessão, ele roda `status` e injeta `next` e `in_flight` no contexto; é um reforço opcional, documentado à parte | A garantia é a instrução do `SKILL.md`, que é agnóstica; o gancho só a reforça |
| 33 | **Modo enxuto**: quando a spec tem uma task só, o agente o propõe na fase specify e o usuário escolhe; a escolha vai ao `state.json`. O breakdown é gerado sem aprovação própria, spec, contrato e plano são aprovados juntos, e não há verificador de integração, porque o verificador da task já roda na branch final | O artigo pede não detalhar demais o que é simples; o verificador separado continua, porque é a garantia central |
| 34 | Se, no modo enxuto, o breakdown ou uma mudança de cenário levar a mais de uma task ou passar do teto de cenários, a skill avisa, sai do modo enxuto e retoma no gate do breakdown; spec e cenários aprovados continuam valendo | O modo enxuto é uma aposta feita antes do breakdown, e não pode esconder uma mudança que cresceu |
| 35 | Os briefings do implementador e do verificador levam os limites da spec e as decisões transversais que tocam a task | O artigo recomenda lembrar as regras globais a cada task, e o implementador é quem mais precisa delas |
| 36 | O `plan.md` lista as ações ⚠️ que a task já prevê, aprovadas junto com o plano. Uma ação ⚠️ não prevista vai ao orquestrador, que a aprova se a spec, os limites ou as decisões transversais a justificarem, registrando-a como **decisão do orquestrador** no `questions.md`; senão, pergunta ao usuário | O subagente não fala com o usuário, e parar a onda por toda ação ⚠️ custaria mais que revisar as decisões no relatório |
| 37 | **Autochecagem**: antes do commit da rodada, o implementador roda os testes dos cenários e os checks; só devolve para verificação com tudo passando, ou marca `blocked` dizendo o que não fecha. O resultado vai no resumo de retorno, nunca no `report.md` nem em `evidence/` | O artigo pede que o agente confira o próprio trabalho; corta rodadas de verificação perdidas sem virar autoverificação |
| 38 | O verificador confere também a aderência às convenções que o plano da task citou (documentação de agente, skills, docs). Só a violação de uma regra escrita no repositório reprova a rodada; o resto vira observação no `round-NN.md` | É o "LLM como juiz" do artigo para estilo e arquitetura, sem abrir loop de correção por gosto |
| 39 | O fluxo de entrega do repositório tem lugar fixo: os passos de qualidade de código rodam por task, na rodada do implementador; documentação e changelog rodam uma vez, na integração, antes do verificador de integração (no modo enxuto, no fim da task, antes do verificador); os checks, nos dois. O plano de integração registra onde cai cada passo | O artigo pede revisar diffs pequenos; documentação e changelog são pontos de conflito entre worktrees |
| 40 | O `spec.md` ganha a seção **Domínio e armadilhas**. Um requisito não funcional vira cenário com ID quando é verificável e limite ✅/🚫 quando não é | O artigo pede registrar o que não é óbvio; um requisito não funcional sem cenário fica sem evidência |
| 41 | O `contract.md` traz ao menos um exemplo concreto por item exposto (requisição e resposta, payload, props). Quando o repositório tem um contrato em formato de máquina (OpenAPI, schemas, tipos), o `contract.md` aponta para ele, e o verificador compara com o gerado | Um exemplo real vale mais que três parágrafos, e o formato de máquina é o que o agente lê sem ambiguidade |
| 42 | O breakdown sinaliza para quebrar uma task acima do teto de cenários (`config.json`, padrão 5); o usuário pode manter a task. O `report.md` da spec ganha **O que revisar**: caminhos críticos (auth, dados, segurança), desvios aceitos e decisões do orquestrador | Pedaços pequenos são revisáveis, e o usuário só aprova código que consegue explicar ("I won't commit code I couldn't explain") |
| 43 | `max_parallel` no `config.json` (padrão 3): o script `waves` divide a onda em lotes, sem mudar a ordem dos merges | O artigo recomenda começar com 2 ou 3 agentes ao mesmo tempo |
| 44 | De discover até plan, o agente só lê o código e só escreve em `.mass-spec/`. O `status` grava os arquivos já modificados ao começar a spec e acusa qualquer mudança nova fora de `.mass-spec/` nessas fases | É o "plan mode" do artigo de forma agnóstica, sem confundir o trabalho que já era do usuário |
| 45 | Cada spec tem um `log.jsonl` só de acréscimo, escrito só pelos scripts do orquestrador, junto dos arquivos da integração: transições, disparos, retornos, merges e decisões | O artigo pede registrar tudo; o log ajuda a reconciliar na retomada, a detectar achado repetido e a avaliar a skill, e as worktrees nunca o escrevem, para não gerar conflito |
| 46 | Ao ficar `done`, o `report.md` da spec ganha **Lições**, tiradas do `log.jsonl`; as que valem para o repositório sobem ao `context.md`, com a aprovação do usuário no gate final, e a fase specify da próxima spec as lê | O artigo pede levar adiante o que confundiu o agente |
| 47 | O `config.json` aceita um modelo por papel (implementador, verificador), opcional; o padrão é herdar o da sessão. A skill avisa se o verificador ficar com um modelo mais fraco que o do implementador | Modelos mais baratos servem ao trabalho repetitivo, mas um verificador mais fraco enfraquece a garantia central |

## Estrutura de `.mass-spec/`

```
.mass-spec/
├── config.json                   # [scripts] versionar, último destino A/B, padrão de nomes de branch e worktree,
│                                 # remover worktree após o merge (padrão: sim), limite de rodadas (3),
│                                 # teto de cenários por task (5), max_parallel (3), modelo por papel (opcional)
├── context.md                    # [integração] spec ativa, lista de specs com status, descoberta + commit, lições
└── 001-<slug>/
    ├── state.json                # [integração] fase, aprovações, onda atual, destino A/B, modo de execução,
    │                             # modo enxuto, arquivos já modificados no início, next, in_flight
    ├── log.jsonl                 # [scripts do orquestrador] eventos, só de acréscimo
    ├── questions.md              # [integração] perguntas, opções, respostas, fase e impacto
    ├── spec.md                   # [integração] objetivo, público, escopo, premissas, domínio e armadilhas,
    │                             # limites ✅⚠️🚫, cenários
    ├── breakdown.json            # [integração] grafo: tasks, cenários, dependências e tipo, áreas tocadas
    ├── breakdown.md              # [integração] tabela do grafo (gerada), ondas, conflitos, decisões transversais,
    │                             # plano de integração, evidências previstas
    ├── report.md                 # [verificador de integração] matriz de rastreabilidade, o que revisar, lições
    ├── reviews/                  # [verificador de integração] rodadas da integração
    └── tasks/
        └── 01-<slug>/
            ├── state.json        # [orquestrador] status, branch, worktree, base, propostas de mudança,
            │                     # rodada, resumo do último retorno, agentes disparados
            ├── briefings/        # [orquestrador] implement-round-NN.md, verify-round-NN.md
            ├── questions.md      # [planejamento, implementador] dúvidas da task
            ├── task.md           # entrega, cenários (cópia da spec), dependências, limites da task
            ├── contract.md       # sempre presente; "Sem contrato" e o motivo, quando for o caso
            ├── plan.md           # desenho interno e passos de fora para dentro
            ├── reviews/round-NN.md  # [verificador] análise de cada rodada
            ├── report.md         # [verificador] relatório da rodada aceita
            └── evidence/         # [verificador] logs, capturas, exemplos de requisição
```

### O que cada arquivo da spec guarda

- **`context.md`**: a spec ativa e a lista das specs com o status de cada uma; a descoberta do repositório (só links e inferências) e o commit em que foi feita. Se o repositório mudou desde então, a skill confere de novo só o que foi afetado. Com duas sessões em specs diferentes ao mesmo tempo, o marcador de spec ativa reflete a última; o `state.json` de cada spec continua correto. Guarda também as lições que valem para o repositório, acumuladas spec a spec e lidas pela fase specify da próxima.
- **`log.jsonl`**: um evento por linha (transição, disparo, retorno, merge, decisão do orquestrador), com horário, task, rodada e commit. Só os scripts do orquestrador o escrevem e nunca reescrevem uma linha.
- **`questions.md`**: cada pergunta com as opções oferecidas, a resposta, a fase e o artefato que ela mudou, e as instruções que o usuário deu fora de uma pergunta. Pergunta respondida não se repete; resposta nova que contradiz uma antiga é apontada.
- **`spec.md`**: objetivo, público, critérios de sucesso, fora do escopo, premissas, **domínio e armadilhas** (relações que não são óbvias, bibliotecas com comportamento traiçoeiro, casos de borda conhecidos), limites em três níveis (✅ sempre, ⚠️ pergunte antes, 🚫 nunca) desta mudança e os cenários BDD por funcionalidade. Um requisito não funcional (segurança, desempenho, acessibilidade) vira cenário com ID quando é verificável e limite ✅/🚫 quando não é. As seis áreas do artigo (comandos, testes, estrutura, estilo, git, limites) são referenciadas na documentação do repositório; a spec registra só o que muda nesta entrega.
- **`breakdown.md`**:
  - **Grafo**: para cada task, os cenários, as dependências e o tipo (`contract` ou `merge`), a onda, o lote dentro da onda (`max_parallel`) e as áreas que toca. Os dados ficam no `breakdown.json`; a tabela, as ondas e os lotes são gerados por script. Uma task acima do teto de cenários sai sinalizada para quebrar.
  - **Pontos de conflito**: arquivos que várias tasks tendem a tocar (migrations, registros de rotas ou módulos, arquivos gerados, lockfile, config), cada um com uma saída: serializar, eleger dona ou regra de regeneração no merge.
  - **Recursos isolados**: portas e bancos de dados por worktree, quando o repositório não resolve.
  - **Decisões transversais**, que viram ADR se valerem para o projeto inteiro e o repositório usar ADRs.
  - **Plano de integração**: ordem dos merges (topológica), destino A ou B (preenchido ao iniciar a implementação) e o que fazer a cada merge (atualizar com a base, regenerar arquivos gerados, renumerar migrations, trocar stubs pela implementação real, rodar os cenários da task e os de todas as já integradas, rodar os checks). Diz também onde cai cada passo do fluxo de entrega do repositório: os de qualidade de código, por task; documentação e changelog, uma vez, antes do verificador de integração.
  - **Evidências previstas**: como cada cenário será evidenciado; o que o repositório não tiver como evidenciar é perguntado aqui.
- **Cobertura**: todo cenário pertence a exatamente uma task. Um cenário que atravessa tasks fica com a que o completa, a que depende das outras.

### Os arquivos de cada task

| Arquivo | Conteúdo | Escrito em |
|---|---|---|
| `task.md` | O que a task entrega e por quê, os cenários (ID e texto), dependências e limites próprios | breakdown |
| `contract.md` | O que a task expõe e consome, com ao menos um exemplo concreto por item (requisição e resposta, payload, props); um contrato de outra task é referenciado, não copiado. Os compartilhados ficam na primeira task que os implementa. Quando o repositório tem um contrato em formato de máquina (OpenAPI, schemas, tipos), aponta para o trecho dele | breakdown |
| `plan.md` | Desenho interno, arquivos e passos de fora para dentro: o cenário vira um teste de aceitação que falha, depois testes unitários, depois implementação. Lista as convenções do repositório que se aplicam e as ações ⚠️ previstas | antes da onda |
| `report.md` | Por cenário: Gherkin, teste que o cobre, resultado e evidência; checks e resultados; desvios do contrato ou do plano; observações de convenção; decisões do orquestrador; pendências; número de rodadas e o que foi corrigido | verificação aceita |

## Fluxo

```mermaid
flowchart TD
    brief([Brief do usuário]) --> discover["discover: descobre o repositório"]
    discover --> specify["specify: spec e cenários BDD"]
    specify --> gateSpec{Usuário aprova a spec?}
    gateSpec -->|não| specify
    gateSpec -->|sim| breakdown["breakdown: tasks, grafo, ondas e contratos"]
    breakdown --> gateBreak{Usuário aprova o breakdown?}
    gateBreak -->|não| breakdown
    gateBreak -->|sim| plan

    subgraph wave["Cada onda"]
        plan["plan: plano de cada task da onda"] --> gatePlan{Usuário aprova contratos e planos?}
        gatePlan -->|não| plan
        gatePlan -->|sim| check{Arquivos de planejamento completos?}
        check -->|não| plan
        check -->|sim| destKnown{Destino dos merges definido?}
        destKnown -->|não, primeira onda| askDest[/"Pergunta o destino dos merges: A ou B"/]
        askDest --> many
        destKnown -->|sim| many{Mais de uma task na onda?}
        many -->|sim| worktrees["Uma worktree e uma branch por task"]
        many -->|não| askWt{Usuário quer worktree?}
        askWt -->|sim| worktrees
        askWt -->|não| mainWt["Worktree principal"]
        worktrees --> implement[["Implementar e verificar cada task"]]
        mainWt --> implement
        implement --> merges["Merges em ordem topológica, com regressão a cada merge"]
    end

    merges --> nextWave{Há outra onda?}
    nextWave -->|sim| plan
    nextWave -->|não| intVerify[["Verificador de integração: todos os cenários na branch integrada"]]
    intVerify --> specReport["report.md da spec"]
    specReport --> gateFinal{Usuário aprova a entrega?}
    gateFinal -->|não| intFix["Correção na branch integrada"]
    intFix --> intVerify
    gateFinal -->|sim| done([done])
```

Aprovações do usuário: a spec, o breakdown, os planos e contratos de cada onda (com as ações ⚠️ previstas), as mudanças de cenário, as saídas do loop de verificação e o relatório final.

### Modo enxuto

Quando a spec tem uma task só, o agente propõe o modo enxuto na fase specify, e o usuário escolhe. Nele:

- o breakdown é gerado, validado e não tem aprovação própria;
- spec, contrato e plano são aprovados juntos, numa aprovação só;
- a task segue o mesmo loop de implementação e verificação, com o verificador separado;
- documentação e changelog rodam no fim da task, antes do verificador, que os confere junto;
- não há verificador de integração: o verificador da task roda na branch final e gera também o `report.md` da spec.

Se o breakdown ou uma mudança de cenário levar a mais de uma task ou passar do teto de cenários, a skill avisa, sai do modo enxuto e retoma no gate do breakdown. A spec e os cenários aprovados continuam valendo.

### Implementar e verificar uma task

Cada task da onda passa por este loop. O verificador de integração segue o mesmo, na branch integrada.

```mermaid
flowchart TD
    dispatch["Orquestrador dispara o implementador"] --> implement["Implementador escreve código e testes"]
    implement --> stuck{"Travou ou precisa de ação ⚠️ não prevista?"}
    stuck -->|sim| blocked["Registra a dúvida no questions.md e marca blocked"]
    blocked --> known{"Spec, limites, decisões transversais, histórico ou contrato respondem?"}
    known -->|sim| resume["Orquestrador responde e retoma; ação ⚠️ vira decisão do orquestrador"]
    known -->|não| askUser[/"Orquestrador pergunta ao usuário"/]
    askUser --> resume
    resume --> implement
    stuck -->|não| selfcheck["Autochecagem: testes dos cenários, checks e passos de qualidade do repositório"]
    selfcheck --> passes{Tudo passa?}
    passes -->|não| implement
    passes -->|sim| commit["Commit da rodada"]
    commit --> verifier["Orquestrador dispara um verificador novo"]
    verifier --> round["Verificador escreve reviews/round-NN.md"]
    round --> verdict{Todos os cenários atendidos?}
    verdict -->|sim| evidence["Verificador gera report.md e evidence/"]
    evidence --> verified([verified])
    verdict -->|não| exits{"Limite de rodadas, achado repetido ou achado contra a spec?"}
    exits -->|não| fix["Orquestrador dispara um implementador de correção com os achados"]
    fix --> implement
    exits -->|sim| escalate[/"Orquestrador leva os achados ao usuário"/]
    escalate --> decision{Decisão do usuário}
    decision -->|seguir corrigindo| fix
    decision -->|mudar o cenário| specChange["Volta à fase specify só para o cenário"]
    specChange --> fix
    decision -->|aceitar como está| accepted["Aceitação registrada no questions.md"]
    accepted --> evidence
```

### Descoberta por fase

| Fase | O que descobre |
|---|---|
| specify | contexto de produto, glossário e termos do domínio, specs e ADRs relacionados |
| breakdown | estrutura do código, áreas compartilhadas, ferramentas de teste e de evidência, fluxo de git |
| plan | stack e versões, arquitetura, convenções, skills e documentação de agente que se aplicam à task |
| implement e verify | comandos de teste, lint e build; fluxo de entrega do repositório |

## Execução

### Papéis e o que cada um escreve

| Papel | Escreve | Nunca escreve |
|---|---|---|
| Orquestrador | `state.json` das tasks, arquivos da integração (com o `log.jsonl`, pelos scripts), decisões do orquestrador no `questions.md`, merges | código da task |
| Implementador | código, testes, entradas no `questions.md` da task | `report.md`, `evidence/`, `state.json` |
| Verificador | `reviews/round-NN.md`, `report.md`, `evidence/` | código, testes, `state.json` |

Implementador e verificador nunca rodam ao mesmo tempo na mesma pasta de trabalho.

### Onda com várias tasks e task única

| | Onda com várias tasks | Task única |
|---|---|---|
| Onde roda | uma worktree por task | pergunta; sugere a principal |
| Branch | uma por task, a partir da base da integração | A: a própria branch da spec; B: uma branch da task |
| Papéis | orquestrador, implementadores e verificadores | os mesmos |
| Merge | o orquestrador, em ordem, um de cada vez | o orquestrador |

Na worktree principal, enquanto um subagente roda, o orquestrador não mexe em nada fora do `state.json`, e o usuário não deveria editar a pasta até a task terminar.

No modo não versionado, o git não leva `.mass-spec/` às worktrees: todas usam a da worktree principal, encontrada por `git rev-parse --git-common-dir`. A regra de um escritor por arquivo evita escrita concorrente.

O andamento de todas as tasks sai de `git worktree list` e do `state.json` de cada task na worktree dela, sem esperar merge.

### Briefings

- **Implementador**: a pasta da task, o caminho da worktree, os limites da spec, as decisões transversais que tocam a task, a regra de dono dos arquivos, o que fazer ao travar ou diante de uma ação ⚠️ não prevista, os passos de qualidade de código do repositório, a autochecagem antes do commit, commitar ao fim de cada rodada e não fazer merge. Na correção, recebe também os achados da rodada.
- **Verificador**: `task.md`, `contract.md`, os limites da spec, as decisões transversais que tocam a task, as convenções que o plano citou, o caminho da worktree e o commit a avaliar (diff contra a base). Não recebe as conclusões, as anotações nem a autochecagem do implementador.

### O que o verificador confere

- Cada cenário tem um teste que exercita de fato o Dado / Quando / Então; teste enfraquecido, trivial ou desviado reprova.
- Os testes passam, rodados por ele.
- O cenário é exercitado também por fora do teste quando possível (chamar o endpoint, abrir a tela).
- O contrato foi respeitado: formatos, rotas, erros, e os exemplos do `contract.md`. Se o repositório tiver um contrato em formato de máquina, o gerado bate com ele.
- Os limites foram respeitados: nenhum teste removido ou pulado, nenhuma ação ⚠️ sem aprovação (no plano, do usuário ou do orquestrador), nada fora do escopo.
- As convenções que o plano citou foram seguidas. Só a violação de uma regra escrita no repositório reprova; o resto vira observação.
- Os checks do repositório passam.

O resultado é por cenário (**atendido**, **não atendido** ou **parcial**); para o que não é atendido, o esperado, o observado e a evidência da falha, que servem de briefing para a correção. As observações de convenção ficam à parte e não abrem correção.

O verificador de integração (ou, no modo enxuto, o da task) escreve no `report.md` da spec também:

- **O que revisar**: os caminhos críticos tocados (auth, dados, segurança), os desvios aceitos e as decisões do orquestrador, para o usuário revisar o diff onde importa;
- **Lições**: o que gerou bloqueios, rodadas extras ou mudanças de cenário, tirado do `log.jsonl` e do `questions.md`. As que valem para o repositório sobem ao `context.md` com a aprovação do usuário no gate final.

### Regras de evidência

- Evidência é algo executado, com comando, commit e data. Afirmação não conta, nem a autochecagem do implementador.
- Cenário sem evidência é não atendido.
- A spec só fica `done` com todos os cenários atendidos, ou com a aceitação explícita do usuário registrada no `questions.md`.
- A matriz do `report.md` da spec é gerada rodando os cenários de novo na branch integrada, não copiada dos relatórios das tasks.

### Estados

Task:

```mermaid
stateDiagram-v2
    state "in-progress" as in_progress
    [*] --> pending
    pending --> contracted : contrato aprovado no breakdown
    contracted --> planned : plano aprovado
    planned --> in_progress : onda disparada
    in_progress --> blocked : dúvida sem resposta
    blocked --> in_progress : dúvida respondida
    in_progress --> verifying : commit da rodada
    verifying --> fixing : verificador rejeita
    fixing --> blocked : dúvida sem resposta
    fixing --> verifying : commit da correção
    verifying --> verified : verificador aceita
    verified --> merged : merge na integração
    merged --> [*]
```

Spec: `discover → specify → breakdown → implement (onda N) → integrate → done`. No modo enxuto, `integrate` não tem verificador próprio: o merge da task leva direto ao gate final.

## Retomada e compactação

A retomada segue sempre o mesmo caminho, depois de uma compactação ou numa sessão nova:

```mermaid
flowchart TD
    start([Compactação ou sessão nova]) --> status["Script status: spec ativa, fase, next e in_flight"]
    status --> reconcile["Reconcilia cada ação em in_flight com o git"]
    reconcile --> diverge{Divergência que o script não resolve?}
    diverge -->|sim| askUser[/"Agente leva a divergência ao usuário"/]
    askUser --> record["Resposta registrada no questions.md"]
    record --> status
    diverge -->|não| tasks["Lê o state.json das tasks da onda"]
    tasks --> next["Executa next"]
    next --> save["Grava o resultado e o novo next"]
    save --> next
```

Exemplos de reconciliação de uma ação em `in_flight`:

| Ação interrompida | O git mostra | O que a skill faz |
|---|---|---|
| implementação da rodada N | o commit da rodada existe | grava o retorno e segue para a verificação |
| implementação da rodada N | não há commit da rodada | dispara de novo com o mesmo briefing |
| criação da worktree | a worktree e a branch existem | registra o caminho e o commit base |
| merge de uma task | merge em andamento ou com conflito | leva ao usuário, com o estado do merge |
| verificação da rodada N | o `round-NN.md` existe | lê o veredito e segue o loop |

Quando o `state.json` e o git não bastam para saber o que aconteceu, o `log.jsonl` mostra a sequência de eventos até a interrupção.

O orquestrador mantém o contexto enxuto para compactar menos: os subagentes devolvem um resumo curto e deixam o detalhe nos arquivos, e cada passo lê só o que usa.

## Scripts

Um CLI em Python 3, só com a biblioteca padrão, em `scripts/mass_spec.py`. Cada subcomando escreve JSON na saída e termina com código diferente de zero quando recusa ou encontra problema.

| Comando | O que faz |
|---|---|
| `init` | cria `.mass-spec/` e o `config.json`; acrescenta ao `.gitignore` se não versionar; numera a spec nova |
| `status` | spec ativa, fase, `next`, `in_flight` reconciliado com o git e divergências; de discover até plan, acusa mudanças fora de `.mass-spec/` além das que já existiam ao começar a spec. É o primeiro comando de toda retomada |
| `transition` | muda o status de uma task ou da spec; recusa transições inválidas e escrita fora do dono; atualiza `next` e `in_flight`. Ele e os demais comandos que mudam o estado acrescentam o evento ao `log.jsonl` |
| `question` | acrescenta uma pergunta, uma resposta, uma instrução do usuário ou uma decisão do orquestrador ao `questions.md`, no formato fixo |
| `validate` | arquivos obrigatórios presentes, IDs de cenário únicos, cada cenário em exatamente uma task, cópia do `task.md` igual à spec, grafo sem ciclos, contratos referenciados existentes, ao menos um exemplo por item de contrato; sinaliza task acima do teto de cenários e, no modo enxuto, mais de uma task |
| `gate` | a conferência antes de disparar uma onda: planejamento completo e aprovado |
| `waves` | ondas, lotes de até `max_parallel` tasks e ordem de merge a partir do `breakdown.json`; gera a tabela do `breakdown.md` |
| `worktree` | cria ou remove a worktree e a branch de uma task, com os nomes do `config.json`, e registra o commit base |
| `briefing` | gera o briefing do implementador ou do verificador a partir dos arquivos da task; o do verificador sai sem as anotações do implementador por construção |
| `evidence` | roda um comando e grava em `evidence/` o comando, o commit, a data, o código de saída e a saída |
| `report` | esqueleto da matriz cenário → task → teste → evidência, e das seções **O que revisar** e **Lições**, pré-preenchidas com as decisões do orquestrador e os eventos do `log.jsonl` |

O que fica com o agente: escrever spec, contratos e planos; decidir o que perguntar; quebrar a spec em tasks; julgar se um teste exercita o cenário e se o código segue as convenções; decidir uma ação ⚠️ não prevista; resolver conflitos fora das regras; perceber um achado repetido entre rodadas, com o `log.jsonl` como apoio; tirar as lições de uma spec.

## Organização da skill

```
mass-spec-ai/
├── SKILL.md                # roteador: roda status, escolhe a fase pelo next e carrega a referência
├── references/
│   ├── discovery.md        # onde procurar cada informação; referenciar → inferir → perguntar
│   ├── specify.md          # brief → spec, cenários BDD, perguntas da fase
│   ├── breakdown.md        # tasks, grafo, ondas, conflitos, contratos, integração, evidências previstas
│   ├── plan.md             # plano por task, de fora para dentro
│   ├── orchestrate.md      # worktrees, briefings, bloqueios, loop de verificação, merges
│   ├── verify.md           # briefing e critérios do verificador, evidências, relatórios
│   ├── state.md            # formatos de state.json, breakdown.json, questions.md, config.json e log.jsonl; transições
│   └── resume.md           # retomada, reconciliação e gancho opcional por ferramenta
├── scripts/
│   ├── mass_spec.py        # CLI com os subcomandos
│   └── tests/              # testes dos scripts, também só com a biblioteca padrão
└── templates/              # spec, breakdown, task, contract, plan, report, round, briefings, questions
```

## Pendências

- **Onde a skill vai morar**: em `.claude/skills/` deste repositório, num repositório próprio para ser instalada em outros, ou nos dois.
- **Convívio com o `AGENTS.md` deste repositório**: hoje as specs ficam em `docs/product/specs/` e são removidas depois da entrega. Adotar a skill aqui muda o fluxo de trabalho, e o `AGENTS.md` precisaria dizer qual dos dois vale.
- **Formato exato** de `state.json`, `breakdown.json`, `questions.md`, `config.json` e `log.jsonl`: fica para a escrita da skill, em `references/state.md`.
- **Modelo por papel em cada ferramenta**: verificar como cada ferramenta deixa escolher o modelo de um subagente, e como comparar a força de dois modelos para o aviso da decisão 47, na escrita de `references/orchestrate.md`.
- **Gancho pós-compactação por ferramenta**: verificar como cada ferramenta oferece um gancho depois da compactação ou no início da sessão, na escrita de `references/resume.md`.
- **Como avaliar a skill**: casos de teste para rodar com a `skill-creator`, por exemplo:
  - uma spec pequena com duas tasks paralelas e uma dependente;
  - a mesma spec interrompida em cada fase (sessão nova ou compactação forçada), que deve chegar ao mesmo resultado da execução sem interrupção.
