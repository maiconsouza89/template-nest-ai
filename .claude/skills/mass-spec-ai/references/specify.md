# Specify: do brief ao `spec.md`

O `spec.md` diz o quê e o porquê, sem ambiguidade, para quem não leu a conversa. O como fica para o breakdown e os planos.

## Passos

1. Leia o brief (`question list`, a entrada `brief`), as lições do `context.md` e faça a descoberta desta fase (`references/discovery.md` já foi lida em `discover`; a linha `specify` da tabela dela é: contexto de produto, glossário, specs e ADRs relacionados).
2. Rascunhe o `spec.md` pelo template com tudo o que o brief, a documentação e o código respondem. O que foi inferido vai em **Premissas** (veja abaixo).
3. Liste o que ficou sem resposta e pergunte em um lote só.
4. Complete o `spec.md`, rode `ready spec` e leve ao gate.

## O que perguntar

- **Sempre**, se o brief não disser: objetivo, público, o que é sucesso, o que fica fora do escopo.
- **Nunca**: o que está escrito no repositório ou é inequívoco no código.
- **Só com ambiguidade**: preferência técnica, quando dois padrões convivem no código.

Cada pergunta tem opções e uma recomendada, com o motivo. Uma segunda rodada só se as respostas abrirem dúvida nova.

## Premissas

Uma premissa é uma decisão de produto ou um comportamento observável: "o nome tem de 1 a 100 caracteres", "a criação tem limite próprio, de 10 a cada 10 minutos por usuário". O nome da função, do decorator ou da constante que implementa isso é o como: vai para as Decisões transversais do breakdown ou para o plano. Uma spec que cita a peça envelhece no primeiro rename.

- Inferida do código: descreva o comportamento e cite o arquivo como prova ("o nome segue a regra do rename: 1 a 100 caracteres (`src/organizations/organizations.schemas.ts`)").
- Documentada no repositório: o link, sem cópia.
- `ready spec` avisa quando uma premissa traz identificador de código entre crases. Mantenha só o que o usuário observa, como o nome de um campo da resposta.

## Cenários

- Um cenário, um comportamento observável. Se o Então tem dois resultados independentes, são dois cenários.
- O Então traz o valor exato que um teste vai afirmar: a mensagem, o código de saída, o estado gravado. "Funciona corretamente" não é verificável.
- Cubra o caminho feliz, cada erro que o brief ou o domínio pedem e as bordas do domínio.
- Requisito não funcional (segurança, desempenho, acessibilidade): verificável vira cenário com ID; não verificável vira limite ✅ ou 🚫.
- IDs em sequência (`CA-01`, `CA-02`...). Depois do gate, um ID não muda de sentido.

## Domínio e armadilhas

A seção guarda o porquê que o código não mostra e que não é ordem nem é verificável: "o nome não é único", "prazo igual a hoje não é atraso". Uma armadilha que virou cenário ou limite fica só lá: se você escreveu o limite "🚫 criar a organização sem o vínculo na mesma transação", não repita a regra aqui. Sem nada a dizer, a seção fica com "Não se aplica: <motivo>".

## Limites

Três níveis, só para o que muda nesta entrega: ✅ sempre, ⚠️ pergunte antes, 🚫 nunca. As regras gerais do repositório são referenciadas, não repetidas. Um limite ⚠️ é uma ação que um implementador só faz com aprovação; escreva-o como ação ("mudar o formato de um campo existente"), para que ele a reconheça quando esbarrar nela.

## Modo enxuto

Se a mudança cabe em uma task (um corte vertical, até o teto de cenários do `config.json`), proponha o modo enxuto junto com as perguntas da fase, recomendando-o. Se o usuário aceitar: `question answer <id> --answer "..." --set lean=true`.

No modo enxuto o `spec.md` não tem gate próprio: siga para `transition --to breakdown`, escreva breakdown, contrato e plano, e leve os três ao gate `lean`. Se o breakdown der mais de uma task ou passar do teto, `validate` acusa: avise o usuário, registre `question add --kind decisao --text "<por que saiu>" --set lean=false` e retome no gate do breakdown; o que já foi aprovado continua valendo.

## Mudança de cenário depois do gate

Um cenário muda só com a aprovação do usuário, e só ele: registre a pergunta com `--impact "spec.md CA-NN"`, edite o cenário no `spec.md` e rode `validate`. O `task.md` da task dona só muda se o título mudou. As tasks que não tocam o cenário seguem.
