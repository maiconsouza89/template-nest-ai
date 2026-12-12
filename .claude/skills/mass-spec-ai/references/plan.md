# Plan: o plano de cada task da onda

Só as tasks da onda atual ganham plano agora: o plano da onda seguinte aproveita o que esta ensinar. `ms status` lista a onda de cada task.

## Passos

1. Para cada task da onda, faça a descoberta desta fase nas áreas que ela toca: stack e versões, arquitetura, convenções, skills e documentação de agente que valem ali. Se o repositório manda carregar uma skill ou consultar uma fonte ao planejar, faça isso agora.
2. Para cada área tocada que ainda não tem subseção na seção **Convenções** do `context.md`, escreva-a (veja abaixo).
3. Escreva o `plan.md` de cada uma pelo template.
4. `ms ready wave`; leve contratos, planos e as convenções novas do `context.md` ao gate, de uma vez (`wave-N`; no modo enxuto, `lean`, junto com o `spec.md`). Se o `config.json` tem um modelo de verificador diferente do do implementador ou do da sessão, mostre os dois no gate e registre a confirmação.
5. `transition --to implement`.

## O que um bom plano tem

O implementador lê o plano a partir do briefing, junto com a task, o contrato e as seções do `spec.md`, do `breakdown.md` e do `context.md` que o briefing cita; não recebe esta conversa nem a skill. Escreva para ele, sem repetir o que esses arquivos já dizem.

- **Desenho**: os arquivos a criar ou mudar e como se encaixam, com os caminhos.
- **Passos**, de fora para dentro: primeiro o teste de aceitação de cada cenário, com o ID no nome, falhando pelo motivo certo; depois os unitários; depois a implementação. Cada passo diz o arquivo e o que passa a ser verdade ao fim dele.
- **Convenções**: só as regras do repositório que valem para esta task em particular, com o arquivo onde cada uma está escrita. As gerais da área não se repetem aqui. "Nenhuma além das da área." quando for o caso.
- **Ações ⚠️ previstas**: toda ação "pergunte antes" dos Limites que a task já sabe que fará. Ficam aprovadas junto com o plano; uma que faltar aqui para a onda.
- Para uma dependência `contract`: contra o que a task trabalha até o merge da outra (stub, dados no formato do contrato) e o que muda no merge.

## Convenções da área

Uma regra que vale para qualquer task de uma área (um app, um pacote, a raiz) mora uma vez no `context.md`, seção **Convenções**, numa subseção `### <área>`: "controller só HTTP, regra no service (`apps/api/AGENTS.md`, Arquitetura)". As specs seguintes a reaproveitam; confira só o que mudou desde o commit da descoberta.

- Cada regra traz o arquivo onde está escrita. O que não tem fonte escrita não entra.
- O verificador reprova só a violação de uma regra citada na área ou no plano. As duas listas juntas são o que ele confere.
- A subseção nova, ou a regra nova numa que já existe, é aprovada pelo usuário no gate da onda.
