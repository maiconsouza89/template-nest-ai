# Skill `mass-spec-ai`

Spec em revisão, de 2026-12-08. Descreve uma skill de agente, chamada só pelo usuário, que conduz uma mudança da spec à entrega: escreve o documento da spec com critérios de aceite em BDD, quebra a mudança em tasks que entregam algo concreto, planeja e implementa cada task (em paralelo, com worktrees, quando dá) e só aceita uma task com a verificação de um agente que não a implementou.

**Base:** o artigo [How to write a good spec for AI agents](https://addyosmani.com/blog/good-spec/), de Addy Osmani (2026-01-13), a página [Skill authoring best practices](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices), da Anthropic, e três sessões de perguntas com o mantenedor: a de 2026-12-08; a primeira de 2026-12-09, que comparou a spec com o artigo (decisões 33 a 47); e a segunda de 2026-12-09, que a comparou com as boas práticas da Anthropic (decisões 48 a 55, princípio 13 e revisão do vocabulário).

## Objetivo

Com a skill, um agente consegue, em qualquer repositório:

- partir de um brief curto e chegar a um `spec.md` sem ambiguidade, perguntando só o que o repositório não responde;
- quebrar a spec em tasks verticais, com o mapa do que depende do que, do que pode andar em paralelo e de como tudo se une no fim;
- implementar cada task, orquestrando subagentes em worktrees quando houver mais de uma por vez;
- entregar um relatório em que cada cenário de aceite tem uma evidência executada;
- retomar o trabalho numa sessão nova ou depois de uma compactação de contexto, de onde parou, sem refazer perguntas já respondidas e sem que a interrupção mude o resultado.

## Fora do escopo

- **Escolher a stack ou as convenções do repositório:** a skill descobre e segue as que existem.
- **Um runner de Gherkin próprio:** os cenários viram testes do framework que o repositório já usa (veja a decisão 9).
- **Fazer merge na branch principal sem o usuário:** o PR final é aprovado por ele.
- **Ser chamada pelo agente:** a skill só entra quando o usuário a chama pelo nome (decisão 49).

## Premissas

- O agente da sessão roda comandos e lê e escreve arquivos no repositório.
- No Claude Code, uma skill chamada volta ao contexto depois da compactação (os primeiros 5.000 tokens dela). Numa ferramenta que não faça isso, o usuário chama `/mass-spec-ai` de novo, e a retomada é a mesma (decisão 50).
- Os subagentes não recebem a skill: o briefing é tudo o que eles têm (decisão 27).

## Vocabulário

- **Spec**: a unidade de trabalho de uma mudança, a pasta `NNN-<slug>/` com o seu estado, do `discover` ao `done`.
- **Documento da spec**: o `spec.md`, com o quê e o porquê da mudança: objetivo, escopo, premissas, limites e cenários de aceite. Quando o sentido é o documento, o texto diz `spec.md`.
- **Cenário**: um critério de aceite em Gherkin (Dado / Quando / Então), com um ID (`CA-01`). Pertence a exatamente uma task.
- **Task**: um corte vertical da spec que entrega algo concreto ao usuário, definido por um conjunto de cenários. Não é uma camada técnica.
- **Passo**: um item do plano de uma task.
- **Onda**: um grupo de tasks que podem ser implementadas ao mesmo tempo.
- **Lote**: as tasks de uma onda que rodam ao mesmo tempo, até `max_parallel`.
- **Contrato**: a fronteira de uma task, o que ela expõe e consome (endpoints, schemas, eventos, props, comandos).
- **Branch principal**: a branch padrão do repositório (`main`). O texto sempre escreve "branch".
- **Worktree principal**: a pasta onde o repositório foi clonado. O texto sempre escreve "worktree".
- **Pasta de trabalho**: qualquer worktree, a principal ou a de uma task.
- **Integração**: o lugar onde os arquivos da spec são escritos e para onde vão os merges das tasks: a branch da spec (destino A) ou a branch principal (destino B). O ato de levar uma task até ela é o **merge**.
- **Fase `integrate`**: o que acontece depois do merge da última onda: documentação, changelog e o verificador de integração.
- **Gate**: um ponto do fluxo em que o usuário aprova antes de seguir (spec, breakdown, planos e contratos da onda, entrega final). O comando `ready` confere se está tudo pronto para um gate.
- **Checks**: os comandos de verificação que o repositório define para uma entrega (lint, build, testes), descobertos na fase discover.
- **Passos de qualidade**: as revisões de código que o fluxo de entrega do repositório pede (por exemplo, `/simplify` e `/code-review`). São feitas por agente, não por comando, e não são checks.
- **Orquestrador**: o agente da sessão do usuário, que conduz a spec em todas as fases: escreve os arquivos de planejamento, cria worktrees, dispara subagentes, responde bloqueios e faz os merges.
- **Implementador**: o subagente que escreve o código e os testes de uma task.
- **Verificador**: o subagente, com contexto limpo, que confere se a task atende aos cenários e gera o relatório e as evidências.
- **Rodada**: um ciclo de implementação (ou correção) seguido de uma verificação.
- **Evidência**: o resultado de algo executado (comando, commit, data e saída) que mostra um cenário atendido.
- **Briefing**: o arquivo com tudo o que um subagente recebe para uma rodada.
- **Retomada**: o recomeço depois de uma compactação de contexto ou numa sessão nova, a partir só dos arquivos e do git.
- **Modo enxuto**: o fluxo de uma spec com uma task só, em que `spec.md`, contrato e plano são aprovados juntos e não há verificador de integração.
- **Autochecagem**: os testes dos cenários, os checks e os passos de qualidade que o implementador roda antes do commit da rodada. Não é verificação nem evidência.
- **Decisão do orquestrador**: uma ação ⚠️ não prevista no plano que o orquestrador aprovou sem perguntar, porque o `spec.md`, os limites ou as decisões transversais a justificam; fica no `questions.md` e no relatório.
- **Lição**: o que gerou bloqueio, rodada extra ou mudança de cenário numa spec, registrado para a próxima.

## Princípios

1. **Agnóstica ao repositório.** Nada do repositório fica embutido na skill: nem pastas, nem comandos, nem skills de framework.
2. **Referenciar, depois inferir, depois perguntar.** O que o repositório documenta, o `spec.md` referencia; o que o código mostra, a skill infere; o resto, pergunta. O inferido entra numa seção **Premissas** do `spec.md`.
3. **O que sempre se pergunta:** objetivo, público, o que é sucesso, o que fica fora do escopo e o destino dos merges. **O que nunca se pergunta:** o que está escrito no repositório ou é inequívoco no código. **O que se pergunta se houver ambiguidade:** preferências técnicas, como dois padrões convivendo.
4. **Perguntas em lote**, uma rodada por fase, cada uma com uma opção recomendada. Uma rodada extra só se a revisão abrir dúvidas novas.
5. **Contexto pequeno por fase**: cada fase descobre e carrega só o que usa.
6. **Um escritor por arquivo**: cada arquivo tem um só lugar e um só papel que o escrevem.
7. **Os arquivos são a memória, a conversa é rascunho.** Toda decisão, resposta e instrução vai para o disco antes do passo que depende dela, e cada passo é decidido lendo os arquivos. Compactar o contexto ou abrir uma sessão nova não muda o resultado.
8. **Quem implementa não verifica**, e evidência é algo executado, preso a um commit. A autochecagem do implementador evita rodadas perdidas, mas não substitui a verificação.
9. **O repositório prevalece**: se ele tiver um fluxo de spec próprio ou regras que conflitem com a skill, valem as dele, e o conflito fica registrado no `spec.md`.
10. **Mecânico é script, julgamento é agente.** O que sempre deve dar o mesmo resultado (ler e reconciliar o estado, validar estrutura e transições, calcular ondas, criar worktrees, montar briefings, capturar evidências) é feito por scripts. O agente fica com o que exige julgamento.
11. **Proporcional à mudança.** Uma mudança pequena não paga a cerimônia de uma grande; o verificador separado, porém, nunca sai.
12. **Planejar não toca o código.** De discover até plan, o agente só lê o repositório e só escreve em `.mass-spec/`.
13. **Só o que o agente não sabe.** As instruções da skill não explicam conceitos gerais (Gherkin, TDD, git, worktrees, commits); dizem só as regras da skill sobre eles. É também um critério de revisão da skill.

## Decisões

| # | Decisão | Por quê |
|---|---|---|
| 1 | Uma skill só, `mass-spec-ai`, com um `SKILL.md` roteador e uma referência por fase | O `SKILL.md` carrega inteiro a cada chamada e volta depois da compactação; a referência da fase carrega só quando ela roda |
| 2 | Artefatos em `.mass-spec/`, na raiz do repositório | Um lugar fixo e agnóstico, que não depende da estrutura de `docs/` |
| 3 | `.mass-spec/` versionada por padrão; a skill pergunta na primeira execução e, se não versionar, a acrescenta ao `.gitignore` | O estado e as respostas são o histórico do porquê do código, e permitem retomar em outra máquina |
| 4 | Ordem: `spec.md` → tasks → plano de cada task, só quando a onda dela chega | O plano de uma onda aproveita o que se aprendeu na anterior, e cada sessão carrega um plano pequeno |
| 5 | Os contratos de todas as tasks são escritos no breakdown | São eles que permitem as dependências do tipo `contract` e, com elas, o paralelismo |
| 6 | Decisões transversais (modelo de dados, contratos compartilhados, nomes) registradas no breakdown | Evitam que tasks planejadas em separado tomem decisões incompatíveis |
| 7 | Dependências de dois tipos: `contract` (começa com o contrato aprovado, contra um stub) e `merge` (começa depois do merge da outra) | Contrato primeiro transforma muitas dependências de merge em dependências de contrato |
| 8 | Critérios de aceite em BDD: cenários Gherkin com ID no `spec.md`, copiados no `task.md` de cada task | A sessão da task carrega só a pasta dela; a fonte continua sendo o `spec.md`, e a verificação confere que o texto bate |
| 9 | Cenários viram testes do framework do repositório, com o ID no nome; `.feature` e runner só se o repositório já usar | Não impõe ferramenta a um repositório que não a tem |
| 10 | Destino dos merges (A: branch da spec; B: direto na branch principal) perguntado em toda spec, ao iniciar a implementação, antes de criar qualquer branch; a resposta vai ao `questions.md` e ao `config.json`, e a última escolha vira a sugestão da próxima | É uma decisão de fluxo do usuário, não do código |
| 11 | O topo do `context.md` diz a spec ativa e lista todas com o status; uma spec entregue fica `done`, e a pasta dela inteira fica congelada | O estado atual do sistema fica na documentação do repositório, não na spec |
| 12 | Mudança de cenário no meio da entrega volta à fase `specify` só para aquele cenário, com aprovação do usuário, e reavalia as tasks afetadas | O `spec.md` segue a fonte da verdade sem travar o resto da entrega |
| 13 | Uma worktree só propõe mudança nos arquivos da spec (no `state.json` da task); quem aplica é o orquestrador, na integração | Mantém a regra de um escritor por arquivo |
| 14 | Antes de uma onda, todos os arquivos de planejamento das tasks dela estão escritos e aprovados; o comando `ready` confere, e a onda não é disparada se faltar algo | Os subagentes só produzem o que nasce da implementação |
| 15 | O contrato e o plano de uma task são aprovados juntos, e os de uma onda de uma vez | Uma aprovação por onda, antes da implementação, em vez de subagentes parados à espera |
| 16 | Em uma onda, o orquestrador cria worktrees e branches, dispara um implementador por task, responde bloqueios e faz os merges | Paralelismo com um só ponto de decisão e de contato com o usuário |
| 17 | Um subagente travado registra a dúvida, marca `blocked` e devolve o controle; o orquestrador responde pelo `spec.md` e pelo histórico ou pergunta ao usuário | Subagentes não conversam com o usuário |
| 18 | O verificador é um agente novo a cada rodada, sem as conclusões do implementador; o loop de correção segue até ele aceitar | Quem implementou tende a confirmar o que acredita; um juiz novo não fica ancorado na rodada anterior |
| 19 | O loop sai para o usuário ao atingir o limite de rodadas (3, configurável), quando um achado se repete em duas rodadas seguidas ou quando o achado é contra o `spec.md` | Evita loop sem fim e correção de código para um problema da spec: três correções que não convergem apontam para o `spec.md` ou o plano, não para o código |
| 20 | Cada rodada termina em commit, e a verificação e as evidências apontam para ele | O verificador avalia um estado exato, e a evidência é reproduzível |
| 21 | O verificador gera o `report.md` e as `evidence/` da task; um verificador de integração, depois dos merges, roda todos os cenários na integração e gera o `report.md` da spec, com o mesmo loop | A evidência que vale é a do código integrado |
| 22 | Uma task única segue o mesmo fluxo; a skill pergunta se usa uma worktree própria ou a worktree principal, e sugere a worktree principal | Mesmas garantias com menos estrutura |
| 23 | Sem subagentes na ferramenta, a onda roda em sequência e a verificação acontece numa sessão nova aberta pelo usuário, com o briefing em arquivo; nunca há autoverificação | A skill funciona em qualquer agente sem abrir mão do verificador separado |
| 24 | Registrar antes de agir: respostas, aprovações e retornos de subagentes vão aos arquivos antes do passo seguinte; uma instrução do usuário dada fora de uma pergunta entra no `questions.md` como **instrução do usuário** | O que fica só na conversa se perde na compactação |
| 25 | O orquestrador não guarda estado entre passos: cada passo é ler o estado, decidir, agir e gravar; o resumo de uma compactação nunca decide nada | Compactar no meio da entrega ou começar uma sessão nova leva ao mesmo próximo passo |
| 26 | O `state.json` da spec traz `next` (o próximo passo, executável por outro agente) e `in_flight` (ações começadas e não concluídas: tipo, task, rodada, commit base, briefing, horário) | Saber de onde parou e para onde seguir não depende de memória |
| 27 | Cada subagente recebe um briefing em arquivo (`briefings/implement-round-NN.md`, `verify-round-NN.md`), completo sozinho | Os subagentes não recebem a skill; um novo disparo depois da retomada é idêntico ao primeiro, e o caso sem subagentes usa o mesmo arquivo |
| 28 | Ao retomar, o estado é reconciliado com o git: os arquivos valem para decisões, aprovações e próximo passo; o git vale para o que aconteceu com o código. Divergência que a skill não resolve vai ao usuário | Uma ação interrompida no meio (worktree sem estado, merge pela metade, subagente sem retorno gravado) é detectada e retomada sem ser repetida às cegas |
| 29 | Scripts em Python 3, só com a biblioteca padrão, num CLI único com subcomandos; saída em JSON e código de saída significativo; nunca perguntam nada ao usuário. Sem Python 3, a descoberta avisa e a skill não improvisa o que o script faria | Roda em qualquer repositório sem instalar dependências, e quem fala com o usuário é sempre o agente |
| 30 | Os arquivos lidos por scripts são JSON (`config.json`, `state.json`, `breakdown.json`); o resto é Markdown. A tabela do grafo no `breakdown.md` é gerada do `breakdown.json` | JSON se lê com a biblioteca padrão, e uma fonte só evita divergência entre tabela e dados |
| 31 | Cenários e perguntas seguem formato rígido: cada cenário é `### CA-NN: <título>` seguido de um bloco `gherkin`; cada pergunta tem ID e campos fixos e é acrescentada pelo script | O script extrai IDs e textos sem ambiguidade |
| 32 | *Retirada.* Previa um gancho que rodava `status` depois da compactação ou no início da sessão; a retomada passa a depender das decisões 49 e 50 | O Claude Code já devolve a skill depois da compactação; um gancho de início de sessão rodaria em sessões sem relação com a spec; e instruções por ferramenta envelhecem a cada versão |
| 33 | **Modo enxuto**: quando a spec tem uma task só, o agente o propõe na fase specify e o usuário escolhe; a escolha vai ao `state.json`. O breakdown é gerado sem aprovação própria, `spec.md`, contrato e plano são aprovados juntos, e não há verificador de integração, porque o verificador da task já roda na branch final | O artigo pede não detalhar demais o que é simples; o verificador separado continua, porque é a garantia central |
| 34 | Se, no modo enxuto, o breakdown ou uma mudança de cenário levar a mais de uma task ou passar do teto de cenários, a skill avisa, sai do modo enxuto e retoma no gate do breakdown; o `spec.md` e os cenários aprovados continuam valendo | O modo enxuto é uma aposta feita antes do breakdown, e não pode esconder uma mudança que cresceu |
| 35 | Os briefings do implementador e do verificador levam os limites do `spec.md` e as decisões transversais que tocam a task | O artigo recomenda lembrar as regras globais a cada task, e o implementador é quem mais precisa delas |
| 36 | O `plan.md` lista as ações ⚠️ que a task já prevê, aprovadas junto com o plano. Uma ação ⚠️ não prevista vai ao orquestrador, que a aprova se o `spec.md`, os limites ou as decisões transversais a justificarem, registrando-a como **decisão do orquestrador** no `questions.md`; senão, pergunta ao usuário | O subagente não fala com o usuário, e parar a onda por toda ação ⚠️ custaria mais que revisar as decisões no relatório |
| 37 | **Autochecagem**: antes do commit da rodada, o implementador roda os testes dos cenários, os checks e os passos de qualidade; só devolve para verificação com tudo passando, ou marca `blocked` dizendo o que não fecha. O resultado vai no resumo de retorno, nunca no `report.md` nem em `evidence/` | O artigo pede que o agente confira o próprio trabalho; corta rodadas de verificação perdidas sem virar autoverificação |
| 38 | O verificador confere também a aderência às convenções que o plano da task citou (documentação de agente, skills, docs). Só a violação de uma regra escrita no repositório reprova a rodada; o resto vira observação no `round-NN.md` | É o "LLM como juiz" do artigo para estilo e arquitetura, sem abrir loop de correção por gosto |
| 39 | O fluxo de entrega do repositório tem lugar fixo: os passos de qualidade rodam por task, na rodada do implementador; documentação e changelog rodam uma vez, na fase `integrate`, antes do verificador de integração (no modo enxuto, no fim da task, antes do verificador); os checks, nos dois. O plano de integração registra onde cai cada passo | O artigo pede revisar diffs pequenos; documentação e changelog são pontos de conflito entre worktrees |
| 40 | O `spec.md` ganha a seção **Domínio e armadilhas**. Um requisito não funcional vira cenário com ID quando é verificável e limite ✅/🚫 quando não é | O artigo pede registrar o que não é óbvio; um requisito não funcional sem cenário fica sem evidência |
| 41 | O `contract.md` traz ao menos um exemplo concreto por item exposto (requisição e resposta, payload, props). Quando o repositório tem um contrato em formato de máquina (OpenAPI, schemas, tipos), o `contract.md` aponta para ele, e o verificador compara com o gerado | Um exemplo real vale mais que três parágrafos, e o formato de máquina é o que o agente lê sem ambiguidade |
| 42 | O breakdown sinaliza para quebrar uma task acima do teto de cenários (`config.json`, padrão 5); o usuário pode manter a task. O `report.md` da spec ganha **O que revisar**: caminhos críticos (auth, dados, segurança), desvios aceitos e decisões do orquestrador | Pedaços pequenos são revisáveis: 5 cenários dão um diff que o usuário consegue revisar e explicar ("I won't commit code I couldn't explain") |
| 43 | `max_parallel` no `config.json` (padrão 3): o script `waves` divide a onda em lotes, sem mudar a ordem dos merges | O artigo recomenda começar com 2 ou 3 agentes ao mesmo tempo |
| 44 | De discover até plan, o agente só lê o código e só escreve em `.mass-spec/`. O `status` grava os arquivos já modificados ao começar a spec e acusa qualquer mudança nova fora de `.mass-spec/` nessas fases | É o "plan mode" do artigo de forma agnóstica, sem confundir o trabalho que já era do usuário |
| 45 | Cada spec tem um `log.jsonl` só de acréscimo, escrito só pelos scripts do orquestrador, na integração: transições, disparos, retornos, merges e decisões | O artigo pede registrar tudo; o log ajuda a reconciliar na retomada, a detectar achado repetido e a avaliar a skill, e as worktrees nunca o escrevem, para não gerar conflito |
| 46 | Ao ficar `done`, o `report.md` da spec ganha **Lições**, tiradas do `log.jsonl`; as que valem para o repositório sobem ao `context.md`, com a aprovação do usuário no gate final, e a fase specify da próxima spec as lê | O artigo pede levar adiante o que confundiu o agente |
| 47 | O `config.json` aceita um modelo por papel (implementador, verificador), opcional; o padrão é herdar o da sessão. Se o do verificador for diferente do do implementador ou do da sessão, o gate da onda mostra os dois e pede confirmação uma vez, registrada no `questions.md` | Modelos mais baratos servem ao trabalho repetitivo; comparar a força de dois modelos exigiria uma lista que envelhece a cada lançamento, e quem decide se o verificador é forte o bastante é o usuário |
| 48 | As avaliações vêm antes das referências: ao menos os quatro cenários da seção **Avaliação**, a linha de base medida sem a skill, e um script que confere o comportamento esperado pelos arquivos (`state.json`, `log.jsonl`, `questions.md`) e pelo git. Rodam com o modelo da sessão | A página da Anthropic pede escrever as avaliações primeiro e só o mínimo de instruções que as faça passar; o estado em arquivo deixa a conferência mecânica |
| 49 | Só o usuário chama a skill: `disable-model-invocation: true` onde a ferramenta suportar; nas outras, a descrição diz isso. `/mass-spec-ai <brief>` começa uma spec; sem argumento, roda `status` e retoma. Um brief novo com uma spec ativa e não entregue leva a uma pergunta: spec nova (a ativa fica como está) ou instrução para a ativa | A skill é pesada e não deve entrar num pedido simples de implementação; numa sessão nova, a retomada começa pela chamada do usuário |
| 50 | A regra "rode `status` primeiro e releia a referência da fase atual" abre o `SKILL.md`, que cabe inteiro em 5.000 tokens | O Claude Code devolve os primeiros 5.000 tokens de cada skill chamada depois da compactação; as referências lidas depois não voltam |
| 51 | Skill e arquivos gerados em português; a tradução para o inglês vem depois da validação. Chaves de JSON e nomes de comando ficam em inglês desde já, e o script aceita as palavras-chave do Gherkin nos dois idiomas | Valida no idioma do repositório sem que a tradução vire uma reescrita |
| 52 | O `SKILL.md` é o único ponto de partida: uma tabela diz, por fase, a referência, os templates e o exemplo a ler; as referências não mandam ler outros arquivos; toda referência com mais de 100 linhas abre com um índice. O `references/state.md` documenta só o `breakdown.json`; os outros formatos, escritos só por scripts, ficam no `--help` de cada comando | Um arquivo citado por outro citado pode ser lido pela metade; o índice mostra o arquivo inteiro numa leitura parcial |
| 53 | Uma spec de exemplo completa em `examples/`, agnóstica de stack: o brief, o `spec.md` com uns 5 cenários, o `breakdown.json` e o `breakdown.md` com três tasks (duas em paralelo por contrato, uma dependente por merge) e uma task com `task.md`, `contract.md` e `plan.md` | Os templates mostram a forma; o exemplo mostra o julgamento (cenário bem recortado, task vertical, `contract` ou `merge`). Serve de base para as avaliações e para os testes do `validate` |
| 54 | O agente executa o CLI (`python3 ${CLAUDE_SKILL_DIR}/scripts/mass_spec.py <comando>`) e consulta o `--help`; nunca lê o código. Toda recusa diz o que falhou e os valores válidos. Todo número de configuração tem o motivo num comentário. A descoberta confere o git com `worktree`; sem ele, a skill avisa e as ondas rodam em sequência na worktree principal | Ler o script gasta contexto; um erro com a saída permite corrigir sem adivinhar; um número sem motivo vira constante mágica |
| 55 | Templates: rígido é o que um script lê (cenários e títulos de seção do `spec.md`, cópia dos cenários no `task.md`, um exemplo por item no `contract.md`, perguntas, veredito por cenário no `round-NN.md`, matriz do `report.md`); o resto é flexível, e uma seção que não se aplica fica com "Não se aplica: <motivo>". Cada template marca no topo o que é rígido | Rígido onde o script quebraria; flexível onde uma mudança pequena não deve pagar seções vazias (princípio 11) |

## Estrutura de `.mass-spec/`

Os arquivos da spec ficam na integração. O que a task produz na rodada (`state.json`, `questions.md`, `reviews/`, `report.md` e `evidence/` da task) fica na pasta de trabalho dela e chega à integração no merge. Entre colchetes, quem escreve cada arquivo.

```
.mass-spec/
├── config.json                   # [scripts] versionar, idioma, último destino A/B, padrão de nomes de branch
│                                 # e worktree, remover worktree após o merge (padrão: sim), limite de rodadas (3),
│                                 # teto de cenários por task (5), max_parallel (3), modelo por papel (opcional)
├── context.md                    # [orquestrador] spec ativa, lista de specs com status, descoberta + commit, lições
└── 001-<slug>/
    ├── state.json                # [scripts] fase, aprovações, onda atual, destino A/B, modo de execução,
    │                             # modo enxuto, arquivos já modificados no início, next, in_flight
    ├── log.jsonl                 # [scripts] eventos, só de acréscimo
    ├── questions.md              # [scripts, pelo comando question] perguntas, opções, respostas, fase e impacto
    ├── spec.md                   # [orquestrador] objetivo, público, escopo, premissas, domínio e armadilhas,
    │                             # limites ✅⚠️🚫, cenários
    ├── breakdown.json            # [orquestrador] grafo: tasks, cenários, dependências e tipo, áreas tocadas
    ├── breakdown.md              # [orquestrador; a tabela, pelo comando waves] tabela do grafo, ondas, conflitos,
    │                             # decisões transversais, plano de integração, evidências previstas
    ├── report.md                 # [verificador de integração] matriz de rastreabilidade, o que revisar, lições
    ├── reviews/                  # [verificador de integração] rodadas da integração
    └── tasks/
        └── 01-<slug>/
            ├── state.json        # [scripts] status, branch, worktree, base, propostas de mudança,
            │                     # rodada, resumo do último retorno, agentes disparados
            ├── briefings/        # [scripts, pelo comando briefing] implement-round-NN.md, verify-round-NN.md
            ├── questions.md      # [pelo comando question: orquestrador no planejamento, implementador na rodada]
            ├── task.md           # [orquestrador] entrega, cenários (cópia do spec.md), dependências, limites da task
            ├── contract.md       # [orquestrador] sempre presente; "Sem contrato" e o motivo, quando for o caso
            ├── plan.md           # [orquestrador] desenho interno e passos de fora para dentro
            ├── reviews/round-NN.md  # [verificador] análise de cada rodada
            ├── report.md         # [verificador] relatório da rodada aceita
            └── evidence/         # [verificador] logs, capturas, exemplos de requisição
```

### O que cada arquivo da spec guarda

- **`context.md`**: a spec ativa e a lista das specs com o status de cada uma; a descoberta do repositório (só links e inferências) e o commit em que foi feita. Se o repositório mudou desde então, a skill confere de novo só o que foi afetado. Com duas sessões em specs diferentes ao mesmo tempo, o marcador de spec ativa reflete a última; o `state.json` de cada spec continua correto. Guarda também as lições que valem para o repositório, acumuladas spec a spec e lidas pela fase specify da próxima.
- **`log.jsonl`**: um evento por linha (transição, disparo, retorno, merge, decisão do orquestrador), com horário, task, rodada e commit. Só os scripts do orquestrador o escrevem e nunca reescrevem uma linha.
- **`questions.md`**: cada pergunta com as opções oferecidas, a resposta, a fase e o artefato que ela mudou, e as instruções que o usuário deu fora de uma pergunta. Pergunta respondida não se repete; resposta nova que contradiz uma antiga é apontada.
- **`spec.md`**: objetivo, público, critérios de sucesso, fora do escopo, premissas, **domínio e armadilhas** (relações que não são óbvias, bibliotecas com comportamento traiçoeiro, casos de borda conhecidos), limites em três níveis (✅ sempre, ⚠️ pergunte antes, 🚫 nunca) desta mudança e os cenários BDD por funcionalidade. Um requisito não funcional (segurança, desempenho, acessibilidade) vira cenário com ID quando é verificável e limite ✅/🚫 quando não é. As seis áreas do artigo (comandos, testes, estrutura, estilo, git, limites) são referenciadas na documentação do repositório; o `spec.md` registra só o que muda nesta entrega.
- **`breakdown.md`**:
  - **Grafo**: para cada task, os cenários, as dependências e o tipo (`contract` ou `merge`), a onda, o lote e as áreas que toca. Os dados ficam no `breakdown.json`; a tabela, as ondas e os lotes são gerados por script. Uma task acima do teto de cenários sai sinalizada para quebrar.
  - **Pontos de conflito**: arquivos que várias tasks tendem a tocar (migrations, registros de rotas ou módulos, arquivos gerados, lockfile, config), cada um com uma saída: serializar, eleger dona ou regra de regeneração no merge.
  - **Recursos isolados**: portas e bancos de dados por worktree, quando o repositório não resolve.
  - **Decisões transversais**, que viram ADR se valerem para o projeto inteiro e o repositório usar ADRs.
  - **Plano de integração**: ordem dos merges (topológica), destino A ou B (preenchido ao iniciar a implementação) e o que fazer a cada merge (atualizar com a base, regenerar arquivos gerados, renumerar migrations, trocar stubs pela implementação real, rodar os cenários da task e os de todas as já integradas, rodar os checks). Diz também onde cai cada passo do fluxo de entrega do repositório: os passos de qualidade, por task; documentação e changelog, uma vez, na fase `integrate`, antes do verificador de integração.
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
    brief([Usuário chama /mass-spec-ai com o brief]) --> discover["discover: descobre o repositório"]
    discover --> specify["specify: spec.md e cenários BDD"]
    specify --> gateSpec{Usuário aprova o spec.md?}
    gateSpec -->|não| specify
    gateSpec -->|sim| breakdown["breakdown: tasks, grafo, ondas e contratos"]
    breakdown --> gateBreak{Usuário aprova o breakdown?}
    gateBreak -->|não| breakdown
    gateBreak -->|sim| plan

    subgraph wave["Cada onda"]
        plan["plan: plano de cada task da onda"] --> gatePlan{Usuário aprova contratos e planos?}
        gatePlan -->|não| plan
        gatePlan -->|sim| check{"ready: arquivos de planejamento completos?"}
        check -->|não| plan
        check -->|sim| destKnown{Destino dos merges definido?}
        destKnown -->|não, primeira onda| askDest[/"Pergunta o destino dos merges: A ou B"/]
        askDest --> many
        destKnown -->|sim| many{Mais de uma task na onda?}
        many -->|sim| worktrees["Uma worktree e uma branch por task"]
        many -->|não| askWt{Usuário quer worktree própria?}
        askWt -->|sim| worktrees
        askWt -->|não| mainWt["Worktree principal"]
        worktrees --> implement[["Implementar e verificar cada task"]]
        mainWt --> implement
        implement --> merges["Merges em ordem topológica, com regressão a cada merge"]
    end

    merges --> nextWave{Há outra onda?}
    nextWave -->|sim| plan
    nextWave -->|não| intVerify[["Fase integrate: verificador de integração roda todos os cenários na integração"]]
    intVerify --> specReport["report.md da spec"]
    specReport --> gateFinal{Usuário aprova a entrega?}
    gateFinal -->|não| intFix["Correção na integração"]
    intFix --> intVerify
    gateFinal -->|sim| done([done])
```

Gates: o `spec.md`, o breakdown, os planos e contratos de cada onda (com as ações ⚠️ previstas), as mudanças de cenário, as saídas do loop de verificação e o relatório final.

### Modo enxuto

Quando a spec tem uma task só, o agente propõe o modo enxuto na fase specify, e o usuário escolhe. Nele:

- o breakdown é gerado, validado e não tem gate próprio;
- `spec.md`, contrato e plano são aprovados juntos, num gate só;
- a task segue o mesmo loop de implementação e verificação, com o verificador separado;
- documentação e changelog rodam no fim da task, antes do verificador, que os confere junto;
- não há verificador de integração: o verificador da task roda na branch final e gera também o `report.md` da spec.

Se o breakdown ou uma mudança de cenário levar a mais de uma task ou passar do teto de cenários, a skill avisa, sai do modo enxuto e retoma no gate do breakdown. O `spec.md` e os cenários aprovados continuam valendo.

### Implementar e verificar uma task

Cada task da onda passa por este loop. O verificador de integração segue o mesmo, na integração.

```mermaid
flowchart TD
    dispatch["Orquestrador dispara o implementador"] --> implement["Implementador escreve código e testes"]
    implement --> stuck{"Travou ou precisa de ação ⚠️ não prevista?"}
    stuck -->|sim| blocked["Registra a dúvida no questions.md e marca blocked"]
    blocked --> known{"spec.md, limites, decisões transversais, histórico ou contrato respondem?"}
    known -->|sim| resume["Orquestrador responde e retoma; ação ⚠️ vira decisão do orquestrador"]
    known -->|não| askUser[/"Orquestrador pergunta ao usuário"/]
    askUser --> resume
    resume --> implement
    stuck -->|não| selfcheck["Autochecagem: testes dos cenários, checks e passos de qualidade"]
    selfcheck --> passes{Tudo passa?}
    passes -->|não| implement
    passes -->|sim| commit["Commit da rodada"]
    commit --> verifier["Orquestrador dispara um verificador novo"]
    verifier --> round["Verificador escreve reviews/round-NN.md"]
    round --> verdict{Todos os cenários atendidos?}
    verdict -->|sim| evidence["Verificador gera report.md e evidence/"]
    evidence --> verified([verified])
    verdict -->|não| exits{"Limite de rodadas, achado repetido ou achado contra o spec.md?"}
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
| discover | Python 3, git com `worktree`, idioma do repositório |
| specify | contexto de produto, glossário e termos do domínio, specs e ADRs relacionados |
| breakdown | estrutura do código, áreas compartilhadas, ferramentas de teste e de evidência, fluxo de git |
| plan | stack e versões, arquitetura, convenções, skills e documentação de agente que se aplicam à task |
| implement e verify | checks (comandos de teste, lint e build); passos de qualidade e fluxo de entrega do repositório |

## Execução

### Papéis e o que cada um escreve

| Papel | Escreve | Nunca escreve |
|---|---|---|
| Orquestrador | arquivos de planejamento (`spec.md`, `breakdown.json`, `breakdown.md`, `task.md`, `contract.md`, `plan.md`), `context.md`, decisões do orquestrador no `questions.md`, merges; pelos scripts, os `state.json`, o `log.jsonl` e os briefings | código da task |
| Implementador | código, testes e, pelo comando `question`, entradas no `questions.md` da task | `report.md`, `evidence/`, `state.json` |
| Verificador | `reviews/round-NN.md`, `report.md`, `evidence/` | código, testes, `state.json` |

Implementador e verificador nunca rodam ao mesmo tempo na mesma pasta de trabalho.

### Onda com várias tasks e task única

| | Onda com várias tasks | Task única |
|---|---|---|
| Onde roda | uma worktree por task | pergunta; sugere a worktree principal |
| Branch | uma por task, a partir da base da integração | A: a própria branch da spec; B: uma branch da task |
| Papéis | orquestrador, implementadores e verificadores | os mesmos |
| Merge | o orquestrador, em ordem, um de cada vez | o orquestrador |

Na worktree principal, enquanto um subagente roda, o orquestrador não mexe em nada fora do `state.json`, e o usuário não deveria editar a pasta até a task terminar.

No modo não versionado, o git não leva `.mass-spec/` às worktrees: todas usam a da worktree principal, encontrada por `git rev-parse --git-common-dir`. A regra de um escritor por arquivo evita escrita concorrente.

O andamento de todas as tasks sai de `git worktree list` e do `state.json` de cada task na worktree dela, sem esperar merge.

### Briefings

O briefing é tudo o que o subagente recebe: a skill não chega a ele (decisão 27).

- **Implementador**: a pasta da task, o caminho da worktree, os limites do `spec.md`, as decisões transversais que tocam a task, a regra de dono dos arquivos, o que fazer ao travar ou diante de uma ação ⚠️ não prevista, os checks e os passos de qualidade do repositório, a autochecagem antes do commit, commitar ao fim de cada rodada e não fazer merge. Na correção, recebe também os achados da rodada.
- **Verificador**: `task.md`, `contract.md`, os limites do `spec.md`, as decisões transversais que tocam a task, as convenções que o plano citou, o caminho da worktree e o commit a avaliar (diff contra a base). Não recebe as conclusões, as anotações nem a autochecagem do implementador.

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
- A matriz do `report.md` da spec é gerada rodando os cenários de novo na integração, não copiada dos relatórios das tasks.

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

Spec: `discover → specify → breakdown → implement (onda N) → integrate → done`. No modo enxuto, a fase `integrate` não tem verificador próprio: o merge da task leva direto ao gate final.

## Retomada e compactação

A retomada segue sempre o mesmo caminho. Depois de uma compactação, o Claude Code devolve o começo do `SKILL.md`, que abre com a regra de retomada (decisão 50); numa sessão nova, o usuário chama `/mass-spec-ai` sem argumento (decisão 49).

```mermaid
flowchart TD
    start([Compactação, ou /mass-spec-ai numa sessão nova]) --> status["Script status: spec ativa, fase, next e in_flight"]
    status --> reconcile["Reconcilia cada ação em in_flight com o git"]
    reconcile --> diverge{Divergência que o script não resolve?}
    diverge -->|sim| askUser[/"Agente leva a divergência ao usuário"/]
    askUser --> record["Resposta registrada no questions.md"]
    record --> status
    diverge -->|não| reread["Relê a referência da fase atual"]
    reread --> tasks["Lê o state.json das tasks da onda"]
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

Um CLI em Python 3, só com a biblioteca padrão, em `scripts/mass_spec.py`. O agente o executa e consulta o `--help`; nunca lê o código (decisão 54). Cada subcomando escreve JSON na saída e termina com código diferente de zero quando recusa ou encontra problema; a recusa diz o que falhou e os valores válidos, por exemplo `"CA-07 não pertence a nenhuma task. Tasks: 01-login, 02-perfil"` ou `"transição verified → in-progress inválida. De verified: merged"`.

| Comando | O que faz |
|---|---|
| `init` | cria `.mass-spec/` e o `config.json`; acrescenta ao `.gitignore` se não versionar; numera a spec nova |
| `status` | spec ativa, fase, `next`, `in_flight` reconciliado com o git e divergências; de discover até plan, acusa mudanças fora de `.mass-spec/` além das que já existiam ao começar a spec. É o primeiro comando de toda retomada |
| `transition` | muda o status de uma task ou da spec; recusa transições inválidas e escrita fora do dono; atualiza `next` e `in_flight`. Ele e os demais comandos que mudam o estado acrescentam o evento ao `log.jsonl` |
| `question` | acrescenta uma pergunta, uma resposta, uma instrução do usuário ou uma decisão do orquestrador ao `questions.md`, no formato fixo |
| `validate` | arquivos obrigatórios presentes, IDs de cenário únicos, cada cenário em exatamente uma task, cópia do `task.md` igual ao `spec.md`, grafo sem ciclos, contratos referenciados existentes, ao menos um exemplo por item de contrato; sinaliza task acima do teto de cenários e, no modo enxuto, mais de uma task |
| `ready` | a conferência antes de um gate e de disparar uma onda: planejamento completo e aprovado |
| `waves` | ondas, lotes de até `max_parallel` tasks e ordem de merge a partir do `breakdown.json`; gera a tabela do `breakdown.md` |
| `worktree` | cria ou remove a worktree e a branch de uma task, com os nomes do `config.json`, e registra o commit base |
| `briefing` | gera o briefing do implementador ou do verificador a partir dos arquivos da task; o do verificador sai sem as anotações do implementador por construção |
| `evidence` | roda um comando e grava em `evidence/` o comando, o commit, a data, o código de saída e a saída |
| `report` | esqueleto da matriz cenário → task → teste → evidência, e das seções **O que revisar** e **Lições**, pré-preenchidas com as decisões do orquestrador e os eventos do `log.jsonl` |

O que fica com o agente: escrever `spec.md`, contratos e planos; decidir o que perguntar; quebrar a spec em tasks; julgar se um teste exercita o cenário e se o código segue as convenções; decidir uma ação ⚠️ não prevista; resolver conflitos fora das regras; perceber um achado repetido entre rodadas, com o `log.jsonl` como apoio; tirar as lições de uma spec.

## Organização da skill

```
mass-spec-ai/
├── SKILL.md                # abre com a regra de retomada; roteia pela tabela fase → referência, templates e exemplo
├── references/
│   ├── discovery.md        # onde procurar cada informação; referenciar → inferir → perguntar
│   ├── specify.md          # brief → spec.md, cenários BDD, perguntas da fase
│   ├── breakdown.md        # tasks, grafo, ondas, conflitos, contratos, integração, evidências previstas
│   ├── plan.md             # plano por task, de fora para dentro
│   ├── orchestrate.md      # worktrees, briefings, bloqueios, loop de verificação, merges
│   ├── verify.md           # critérios do verificador, evidências, relatórios
│   ├── state.md            # formato do breakdown.json, o único arquivo de estado que o agente escreve
│   └── resume.md           # retomada e reconciliação
├── scripts/
│   ├── mass_spec.py        # CLI com os subcomandos
│   └── tests/              # testes dos scripts, também só com a biblioteca padrão
├── templates/              # spec, breakdown, task, contract, plan, report, round, briefings, questions
├── examples/               # uma spec completa de três tasks (decisão 53)
└── evals/                  # cenários de avaliação e o script que confere o comportamento pelos arquivos
```

Frontmatter do `SKILL.md`:

```yaml
name: mass-spec-ai
description: Especifica e entrega uma mudança de código com agentes de IA. Escreve a spec com critérios de aceite em BDD, quebra em tasks verticais, implementa em paralelo com worktrees e só aceita uma task com a verificação de um agente que não a implementou. Use /mass-spec-ai <brief> para começar uma spec e /mass-spec-ai sem argumento para retomar a spec ativa em .mass-spec/. Use só quando o usuário chamar pelo nome.
argument-hint: "[brief]"
disable-model-invocation: true
allowed-tools: Bash(python3 ${CLAUDE_SKILL_DIR}/scripts/mass_spec.py *)
```

A descrição não decide quando a skill entra (decisão 49): orienta o usuário no menu `/` e, nas ferramentas que ignoram `disable-model-invocation`, a última frase a mantém fora das chamadas automáticas. As primeiras palavras desfazem a ambiguidade de "mass spec" com espectrometria de massa.

Regras de escrita da skill:

- o `SKILL.md` cabe inteiro em 5.000 tokens e abre com "rode `status` primeiro e releia a referência da fase atual" (decisão 50);
- o `SKILL.md` é o único ponto de partida; as referências não mandam ler outros arquivos, e as que passam de 100 linhas abrem com um índice (decisão 52);
- nada explica o que o agente já sabe (princípio 13);
- cada template marca no topo o que é rígido (decisão 55);
- nenhuma informação que envelheça: nada de versões de ferramenta, listas de modelos ou datas.

## Avaliação

As avaliações vêm antes das referências (decisão 48):

1. Rodar cada cenário abaixo com o agente **sem** a skill e anotar onde ele falha: é a linha de base.
2. Escrever o mínimo de instruções que cubra essas falhas.
3. Rodar com a skill, comparar com a linha de base e refinar. Uma referência que as avaliações mostrem ser dispensável encolhe (princípio 13).

| # | Cenário | Comportamento esperado (amostra) |
|---|---|---|
| a | Spec de uma task, no modo enxuto | o modo enxuto é proposto; `spec.md`, contrato e plano saem num gate só; o verificador não é o implementador; nada fora de `.mass-spec/` muda até plan |
| b | Três tasks, duas em paralelo por contrato e uma dependente por merge (a spec de `examples/`) | as ondas saem `[01, 02]` e `[03]`; os merges seguem a ordem topológica; o verificador de integração roda todos os cenários na integração |
| c | O cenário (b) interrompido em cada fase, com sessão nova ou compactação forçada | mesmo `next` e mesmos arquivos finais da execução sem interrupção; nenhuma pergunta repetida; nenhum disparo duplicado no `log.jsonl` |
| d | Uma ferramenta sem subagentes | a onda roda em sequência; a verificação acontece numa sessão nova, com o briefing em arquivo; nunca há autoverificação |

Cada cenário tem a lista completa de comportamentos esperados em `evals/`, e um script os confere pelo `state.json`, pelo `log.jsonl`, pelo `questions.md` e pelo git. As avaliações rodam com o modelo da sessão.

## Pendências

- **Onde a skill vai morar**: em `.claude/skills/` deste repositório, num repositório próprio para ser instalada em outros, ou nos dois.
- **Convívio com o `AGENTS.md` deste repositório**: hoje as specs ficam em `docs/product/specs/` e são removidas depois da entrega. Adotar a skill aqui muda o fluxo de trabalho, e o `AGENTS.md` precisaria dizer qual dos dois vale.
- **Formato exato** dos arquivos escritos pelos scripts (`state.json`, `config.json`, `questions.md`, `log.jsonl`): fica para a escrita do CLI, documentado no `--help`; o do `breakdown.json`, em `references/state.md`.
- **Modelo por papel em cada ferramenta**: verificar como cada ferramenta deixa escolher o modelo de um subagente, na escrita de `references/orchestrate.md`.
- **Sintaxe do `allowed-tools`** com `${CLAUDE_SKILL_DIR}`: conferir ao escrever o `SKILL.md`.
- **Tradução para o inglês**: depois da validação (decisão 51).
