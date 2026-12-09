# Plan: o plano de cada task da onda

Só as tasks da onda atual ganham plano agora: o plano da onda seguinte aproveita o que esta ensinar. `ms status` lista a onda de cada task.

## Passos

1. Para cada task da onda, faça a descoberta desta fase nas áreas que ela toca: stack e versões, arquitetura, convenções, skills e documentação de agente que valem ali. Se o repositório manda carregar uma skill ou consultar uma fonte ao planejar, faça isso agora.
2. Escreva o `plan.md` de cada uma pelo template.
3. `ms ready wave`; leve contratos e planos da onda ao gate, de uma vez (`wave-N`; no modo enxuto, `lean`, junto com o `spec.md`). Se o `config.json` tem um modelo de verificador diferente do do implementador ou do da sessão, mostre os dois no gate e registre a confirmação.
4. `transition --to implement`.

## O que um bom plano tem

O implementador recebe o plano num briefing e nada mais: nem esta conversa, nem a skill. Escreva para ele.

- **Desenho**: os arquivos a criar ou mudar e como se encaixam, com os caminhos.
- **Passos**, de fora para dentro: primeiro o teste de aceitação de cada cenário, com o ID no nome, falhando pelo motivo certo; depois os unitários; depois a implementação. Cada passo diz o arquivo e o que passa a ser verdade ao fim dele.
- **Convenções**: cada regra do repositório que vale para a task, com o arquivo onde está escrita. O verificador reprova só a violação de uma regra citada aqui e escrita lá; o que não tem fonte escrita não entra.
- **Ações ⚠️ previstas**: toda ação "pergunte antes" dos Limites que a task já sabe que fará. Ficam aprovadas junto com o plano; uma que faltar aqui para a onda.
- Para uma dependência `contract`: contra o que a task trabalha até o merge da outra (stub, dados no formato do contrato) e o que muda no merge.
