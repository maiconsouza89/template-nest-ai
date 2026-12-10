# Briefing: implementar `{{task}}`, rodada {{round}}

Você é o implementador desta task da spec `{{spec}}`. Você recebe este arquivo e os que ele manda ler, e nada mais. Trabalhe só em `{{cwd}}`.

## Leia antes de começar

Este briefing é um índice: o conteúdo mora nos arquivos abaixo e não está copiado aqui. Leia todos os itens, na ordem, antes de escrever código. As fontes valem no commit `{{sources_commit}}` da integração.

{{reading}}

## Quando a rodada está pronta

- Cada cenário ({{scenarios}}) tem um teste que exercita o Dado / Quando / Então dele, com o ID do cenário no nome do teste.
- Os achados da seção **Achados a corrigir** estão resolvidos.
- A autochecagem passa inteira: os testes dos cenários, todos os comandos de **Checks** e todos os **Passos de qualidade**.
- Existe um commit com tudo, na branch em que a pasta já está, na convenção de commits do repositório. O commit inclui `.mass-spec/` quando o git a rastreia.

## Regras

- Você escreve código e testes. Os arquivos de planejamento que você leu, `state.json`, `report.md`, `reviews/` e `evidence/` pertencem a outros papéis; o merge, ao orquestrador.
- Siga o plano, de fora para dentro: o teste de aceitação do cenário primeiro, falhando; depois os unitários; depois a implementação.
- Os testes que já existem continuam rodando e afirmando o que afirmavam.
- {{docs_rule}}
- Uma ação marcada ⚠️ nos Limites só é sua se estiver em **Ações ⚠️ previstas**, no plano, ou em **Decisões e respostas**, abaixo.
- Ao travar (dúvida que as fontes não respondem, ação ⚠️ não prevista, autochecagem que não fecha), registre e devolva o controle, sem commit:

  ```bash
  {{cli}} question add --task {{task}} --blocking --text "<a dúvida, o que você já tentou e as opções que vê>"
  ```

  A resposta chega em **Decisões e respostas** quando você for disparado de novo; o trabalho já feito na pasta continua lá.

## Retorno

Até dez linhas: o commit, o que foi feito, o resultado de cada item da autochecagem, os desvios do plano ou do contrato e os arquivos de **Leia antes de começar** que você leu. Ou: "travado", com o ID da pergunta.

## Achados a corrigir

{{findings}}

## Decisões e respostas

{{decisions}}
