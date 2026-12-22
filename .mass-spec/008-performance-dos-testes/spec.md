# Performance dos testes: CI em até 5 min, uma prova por regra no web e jornadas com a pilha real

## Objetivo

Baixar o CI de um pull request de 13 a 15 min para até 6 min, e depois para até 5 min, sem perder a prova de nenhuma regra. Quase todo o tempo está num job só, o e2e, que roda os 604 testes do web no navegador, um de cada vez. A suíte cresceu de 354 para 604 testes em uma semana porque o web não segue a regra da API de provar cada regra uma vez, na camada mais barata. Esta spec divide a suíte em partes paralelas, barateia o que cada teste repete, adota a regra no web, tira o que está provado em dois lugares e cria a camada que falta: poucos testes com o web, a API e o banco de verdade juntos.

## Público

- Quem abre um pull request, pessoa ou agente: espera menos pelo CI e vê no nome do job qual app falhou.
- Quem roda os checks da entrega na própria máquina: termina o e2e do web mais cedo.
- Quem escreve testes para uma feature nova do web: sabe o que vai para o navegador e o que vai para o Vitest.
- Quem parte do template: recebe a estratégia de testes dos dois apps e o CI já dividido.

## Critérios de sucesso

- O CI de um pull request que afeta os dois apps leva até 6 min depois dos shards e até 5 min no fim da spec.
- Toda regra que tinha prova antes desta spec continua com prova depois dela.
- A suíte inteira continua obrigatória em todo pull request que mexe em código.
- Nenhum teste do CI passa só na segunda tentativa.
- O e2e do web na máquina do desenvolvedor usa 3 workers sem configuração nenhuma.
- Três jornadas passam pelo web, pela API e pelo banco de verdade.

## Fora do escopo

- Rodar parte da suíte só na `main` ou à noite (Q-004).
- Equilibrar os shards por duração ou dividir os testes de um mesmo arquivo entre shards (Q-006).
- Mudar a configuração do Dependabot (Q-008).
- Deixar de conferir um dos dois temas ou uma das duas larguras (Q-009).
- Reduzir os testes da API: os e2e dela levam cerca de 40 s.
- Cache remoto do Turborepo e runners maiores.
- Limpar os e2e de shell, tema, paleta de comandos, toasts, Início e saúde: provam sobretudo o que só o navegador mostra.
- Qualquer mudança no comportamento do web ou da API para o usuário.

## Premissas

### Tempo do CI

- O tempo do CI é a duração do workflow inteiro, do início ao `CI passed`, num pull request que afeta os dois apps, sem fila de jobs. O valor que conta é a mediana de 3 execuções do mesmo commit.
- A estimativa para 4 shards é de cerca de 5,9 min com os testes de hoje e 5,2 min com o login direto. Saiu de uma simulação com as durações medidas, não de uma execução do CI.
- Se a meta de uma entrega não for atingida, a diferença e os tempos por shard vão ao usuário antes da entrega seguinte. O equilíbrio dos shards é o primeiro candidato (Q-006).
- Os nomes dos jobs são `Test (e2e api)`, `Test (e2e web 1/4)` a `Test (e2e web 4/4)` e `Test (journey)`. `CI passed` continua a única verificação exigida para o merge ([Entrega](../../docs/reference/entrega.md#jobs)).

### Login nos testes

- O atalho só existe nos testes: a API falsa abre a sessão, e o navegador recebe os mesmos cookies que o formulário de login deixaria, o da sessão e o da organização ativa.
- Continuam pelo formulário os testes que provam o login, o cadastro, a sessão, a redefinição de senha e a escolha da organização ativa, e os que rodam sem JavaScript.

### Execução local

- O número de workers locais é 3 e muda pela variável `E2E_WORKERS`. No CI é sempre 1 por shard, como o [Playwright recomenda](https://playwright.dev/docs/ci).
- As variáveis `E2E_WEB_PORT` e `E2E_FAKE_API_PORT` continuam valendo e passam a dar a primeira porta de cada faixa: o worker seguinte usa a porta seguinte.

### O que fica no navegador

- A regra é a da API ([Estratégia de testes](../../docs/api/explanation/estrategia-de-testes.md)), aplicada às duas camadas do web. No e2e ficam: o caminho feliz de cada ação; um erro por formulário, que prova que a mensagem chega ao campo ou ao alerta; e o que só o navegador mostra, que é foco, teclado, layout, acessibilidade, funcionamento sem JavaScript e Server Components assíncronos.
- As outras mensagens de erro, validações, redirecionamentos e avisos que uma Server Action decide são provados no Vitest, contra a API falsa, como já fazem os testes de ação existentes ([Testes do web](../../docs/web/reference/testes.md#server-actions)).
- A limpeza tem quatro áreas, pelos arquivos de `apps/web/test/e2e/`: **conta** (`account-*`, 70 testes); **organizações** (`organization-*`, `organizations-list`, `active-organization*` e `invitations`, 174); **tarefas** (`task-*` e `tasks-*`, 93); **autenticação** (`auth*`, `sign-up*`, `password-*`, `session` e `getting-started*`, 156).
- Não há meta de quantos testes saem: sai o que tem outra prova.

### Jornadas

- São três: cadastro com confirmação do email, convite enviado e aceito, e criação e conclusão de uma tarefa (Q-010).
- Rodam o build de produção dos dois apps contra um PostgreSQL, um servidor de email e um bucket em container, só delas. Leem o email enviado para seguir o link, como o usuário faria.
- Têm comando próprio, `pnpm test:journey`, que entra na lista de checks da entrega.

### Entregas

- A ordem é a da Q-012, com um pull request por entrega, e um por área na limpeza (Q-013). A entrega seguinte parte da `main` já com a anterior. Cada entrega passa pelo Fluxo de entrega do `AGENTS.md` inteiro, com a documentação e o changelog dela.

## Domínio e armadilhas

- A API falsa guarda um estado só por processo, e cada teste o apaga antes de começar. Por isso dois workers não podem dividir a mesma API falsa, e o isolamento é por processo, e não por conta de usuário.
- O login pelo formulário deixa dois cookies. Um atalho que grave só o da sessão abre a página num estado que nenhum usuário tem, e o teste passa ou falha pelo motivo errado.
- Uma conta com várias organizações vê o diálogo de escolha depois do login. Hoje a função de login dos testes escolhe a mais antiga, e os testes contam com isso.
- A documentação sugere o par de portas 3902 e 4902 para uma segunda worktree. Com 3 workers, a primeira execução já ocupa de 3901 a 3903 e de 4901 a 4903.
- Fora do CI, o Playwright reaproveita um servidor que já esteja na porta. Um servidor esquecido de outro build faz a suíte testar o código errado.
- Dois testes com o mesmo título podem provar regras diferentes, e dois com títulos diferentes, a mesma. O que decide a saída de um teste é a regra que quebra quando ele falha.
- "Sem nome", "com foto" e "com erro no campo" são estados diferentes da mesma página: conferir um não prova o outro.
- O teste instável não aponta defeito na tela: o axe lê as cores do menu no começo da animação de entrada. Repetir o teste até passar esconde o problema.
- A API de verdade limita logins e cadastros por IP. As jornadas somam poucos, mas repeti-las em sequência pode esbarrar no limite.

## Limites

- ✅ Sempre: antes de tirar um e2e, apontar o teste que fica e mostrar que ele falha quando a regra é quebrada.
- ✅ Sempre: registrar no pull request de cada limpeza a tabela "teste retirado, regra, prova que fica".
- ✅ Sempre: comparar o tempo real do CI com a meta antes de começar a entrega seguinte.
- ⚠️ Pergunte antes: tirar um e2e cuja regra não tem outra prova, mesmo que ela pareça sem valor.
- ⚠️ Pergunte antes: adicionar uma dependência, ou mudar código de `src/` dos apps para facilitar um teste.
- ⚠️ Pergunte antes: mudar o número de shards ou a forma de dividi-los.
- 🚫 Nunca: aumentar as tentativas do Playwright, pular um teste ou afrouxar uma asserção para o CI passar.
- 🚫 Nunca: abrir no web ou na API de produção um caminho de login que só exista para os testes.
- 🚫 Nunca: usar nas jornadas o banco, o servidor de email ou o bucket do ambiente de desenvolvimento.

## Cenários

### CA-01: Dividir o e2e do web em quatro partes sem perder teste

```gherkin
Dado um pull request que afeta o web
Quando o CI roda
Então os jobs "Test (e2e web 1/4)", "Test (e2e web 2/4)", "Test (e2e web 3/4)" e "Test (e2e web 4/4)" passam, cada um com 1 worker
E a soma dos testes executados nos quatro é igual ao total que o Playwright lista para a suíte
```

### CA-02: Rodar o e2e da API num job próprio

```gherkin
Dado um pull request que afeta os dois apps
Quando o CI roda
Então o job "Test (e2e api)" roda os e2e da API sem instalar navegador
E nenhum job "Test (e2e web N/4)" roda os e2e da API
```

### CA-03: Reprovar o pull request quando uma parte falha

```gherkin
Dado um pull request em que um único teste e2e do web falha
Quando o CI roda
Então só o job da parte desse teste falha
E as outras três partes terminam e mostram o próprio resultado
E "CI passed" falha
```

### CA-04: Rodar só o e2e do app afetado

```gherkin
Dado um pull request que só muda arquivos de "apps/api/"
Quando o CI roda
Então os e2e da API rodam
E nenhum teste e2e do web é executado
E "CI passed" passa
```

### CA-05: Terminar o CI em até 6 minutos

```gherkin
Dado um pull request que afeta os dois apps, com os quatro shards
Quando o CI roda 3 vezes no mesmo commit, sem fila de jobs
Então a mediana da duração do workflow é de no máximo 6 minutos
```

### CA-06: Começar um teste já autenticado

```gherkin
Dado que ana@example.com é membro só da Acme
Quando um teste entra com a conta dela pelo atalho e abre "/account"
Então o menu lateral mostra "ana@example.com"
E a API falsa não recebeu o formulário de login do web
E os cookies da sessão e da organização ativa têm os mesmos nomes e atributos que o login pelo formulário deixa
```

### CA-07: Entrar com uma conta de várias organizações

```gherkin
Dado que ana@example.com é membro da Acme e da Globex, e a Acme é a mais antiga
Quando um teste entra com a conta dela pelo atalho e abre "/tasks"
Então o menu lateral mostra "Acme" como a organização ativa
E o diálogo "Escolha a organização" não aparece
```

### CA-08: Continuar provando o login pelo formulário

```gherkin
Dado que o formulário de login do web deixa de abrir a sessão
Quando a suíte e2e do web roda
Então os testes de login, de sessão e de escolha da organização ativa falham
```

### CA-09: Rodar o e2e do web com três workers na máquina local

```gherkin
Dado que nenhuma variável "E2E_*" está definida e as portas de 3901 a 3903 e de 4901 a 4903 estão livres
Quando o desenvolvedor roda o e2e do web
Então o Playwright informa 3 workers e todos os testes passam
E cada worker usa o próprio servidor do web e a própria API falsa
E as seis portas ficam livres no fim
```

### CA-10: Ajustar os workers e as portas

```gherkin
Dado uma execução do e2e do web em andamento com os valores padrão
Quando outra worktree roda o e2e do web com E2E_WORKERS=1, E2E_WEB_PORT=3911 e E2E_FAKE_API_PORT=4911
Então a segunda execução informa 1 worker e usa as portas 3911 e 4911
E as duas execuções passam
```

### CA-11: Documentar a regra das camadas do web

```gherkin
Dado alguém que vai testar uma Server Action nova do web
Quando lê a referência de testes do web
Então encontra a lista do que fica no e2e e do que vai para o Vitest
E a frase "Toda Server Action é coberta pelo e2e" não está mais lá
```

### CA-12: Conferir cada combinação de acessibilidade uma vez

```gherkin
Dado o inventário das combinações de página, estado, tema e largura que o axe confere antes da mudança
Quando as varreduras repetidas saem
Então cada combinação do inventário continua conferida por exatamente um teste
E os temas claro e escuro e as larguras de 1440px e 390px continuam no inventário
```

### CA-13: Estabilizar a acessibilidade do menu no tema Escuro

```gherkin
Dado o teste do shell sem violações no tema Escuro, sem novas tentativas
Quando ele roda 30 vezes seguidas
Então passa nas 30
```

### CA-14: Continuar reprovando um contraste ruim de verdade

```gherkin
Dado que o texto do avatar do menu lateral, no tema Escuro, fica com contraste abaixo de 4,5:1 depois da animação
Quando o teste do shell sem violações roda
Então ele falha com a regra "color-contrast"
```

### CA-15: Limpar os e2e da conta

```gherkin
Dado os 70 testes e2e da área conta
Quando os repetidos saem
Então cada teste retirado aparece na tabela do pull request com a prova que fica
E essa prova falha quando a regra é quebrada no código
```

### CA-16: Limpar os e2e das organizações

```gherkin
Dado os 174 testes e2e da área organizações
Quando os repetidos saem
Então cada teste retirado aparece na tabela do pull request com a prova que fica
E essa prova falha quando a regra é quebrada no código
```

### CA-17: Provar no Vitest as ações de convite aceito e de organização ativa

```gherkin
Dado que as ações de aceitar um convite e de trocar a organização ativa não têm teste no Vitest
Quando a limpeza das organizações termina
Então os testes unitários do web provam o sucesso e cada recusa da API dessas ações
```

### CA-18: Limpar os e2e das tarefas

```gherkin
Dado os 93 testes e2e da área tarefas
Quando os repetidos saem
Então cada teste retirado aparece na tabela do pull request com a prova que fica
E essa prova falha quando a regra é quebrada no código
```

### CA-19: Provar no Vitest as ações de criar e excluir tarefa

```gherkin
Dado que as ações de criar e de excluir uma tarefa não têm teste no Vitest
Quando a limpeza das tarefas termina
Então os testes unitários do web provam o sucesso, cada recusa da API e a sessão recusada dessas ações
```

### CA-20: Limpar os e2e da autenticação

```gherkin
Dado os 156 testes e2e da área autenticação
Quando os repetidos saem
Então cada teste retirado aparece na tabela do pull request com a prova que fica
E essa prova falha quando a regra é quebrada no código
```

### CA-21: Provar no Vitest as ações de autenticação e dos primeiros passos

```gherkin
Dado que as ações de login, saída, cadastro, redefinição de senha, verificação de email e primeiros passos não têm teste no Vitest
Quando a limpeza da autenticação termina
Então os testes unitários do web provam o sucesso e cada recusa da API dessas ações
```

### CA-22: Terminar o CI em até 5 minutos

```gherkin
Dado um pull request que afeta os dois apps, depois das quatro limpezas
Quando o CI roda 3 vezes no mesmo commit, sem fila de jobs
Então a mediana da duração do workflow é de no máximo 5 minutos
```

### CA-23: Cadastrar e confirmar o email na pilha real

```gherkin
Dado o web, a API, o banco e o servidor de email de verdade, sem nenhuma conta
Quando carla@example.com cria a conta pelo formulário, abre o link do email recebido e escolhe "Confirmar email"
Então a página é a etapa "Organização" dos primeiros passos, com "Minha organização" no campo do nome
E "/account" não mostra "Email não verificado"
```

### CA-24: Convidar e aceitar o convite na pilha real

```gherkin
Dado ana@example.com, owner da Acme, na pilha real
Quando ela convida edu@example.com pela aba Membros e ele cria a conta pelo link do email recebido
Então ele vê "Você entrou na Acme"
E a aba Membros da Ana mostra "edu@example.com"
```

### CA-25: Criar e concluir uma tarefa na pilha real

```gherkin
Dado ana@example.com, com o email verificado, na pilha real
Quando ela cria a tarefa "Escrever o relatório" e depois a edita com o status "Concluída"
Então a página da tarefa mostra "Tarefa salva" e o status "Concluída"
E a lista de tarefas, recarregada, mostra "Escrever o relatório" como "Concluída"
```

### CA-26: Rodar as jornadas sem tocar o ambiente de desenvolvimento

```gherkin
Dado o ambiente de desenvolvimento de pé, com dados no banco
Quando o desenvolvedor roda `pnpm test:journey`
Então as 3 jornadas passam
E o banco e a caixa de email de desenvolvimento ficam como estavam
E nenhum container das jornadas continua rodando no fim
```

### CA-27: Exigir as jornadas no CI dentro da meta

```gherkin
Dado um pull request que afeta os dois apps
Quando o CI roda 3 vezes no mesmo commit, sem fila de jobs
Então o job "Test (journey)" passa e "CI passed" depende dele
E a mediana da duração do workflow continua em no máximo 5 minutos
```
