# Briefing: verificar `integration`, rodada 01

Você é o verificador desta unidade da spec `006-upload-redesign`. Você não a implementou e julga só pelo que executar: você recebe este arquivo e os que ele manda ler, e nada mais.

- Pasta de trabalho: `/home/ubuntu/projects/pessoal/template-nest-ai`
- Commit a avaliar: `a3dbcfc99bf95ba10b3889191bcadc5a763c2e41` (o diff da unidade: `git diff 2228fe6aee5f8ddb1c9256f1dccb348b719d02bd a3dbcfc99bf95ba10b3889191bcadc5a763c2e41`)
- Cenários: CA-01, CA-02, CA-03, CA-04, CA-05, CA-06, CA-07, CA-08, CA-09, CA-10, CA-11, CA-12, CA-13, CA-14, CA-15, CA-16, CA-17, CA-18, CA-19, CA-20, CA-21, CA-22, CA-23, CA-24, CA-25, CA-26, CA-27, CA-28, CA-29, CA-30, CA-31, CA-32, CA-33, CA-34, CA-35, CA-36, CA-37, CA-38, CA-39, CA-40, CA-41, CA-42, CA-43, CA-44, CA-45, CA-46, CA-47, CA-48

## Leia antes de começar

Este briefing é um índice: o conteúdo mora nos arquivos abaixo e não está copiado aqui. Leia todos os itens antes de conferir. As fontes valem no commit `a3dbcfc99bf95ba10b3889191bcadc5a763c2e41` da integração.

- Pasta da spec: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/006-upload-redesign`
- Contexto do repositório: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/context.md`

`spec.md` e `breakdown.md` ficam na pasta da spec.

1. `spec.md`, seção **Cenários**: todos. A unidade é a integração inteira.
2. `tasks/<task>/contract.md`, na pasta da spec: os contratos que os cenários exercitam.
3. `tasks/<task>/plan.md`, na pasta da spec, seções **Convenções** e **Ações ⚠️ previstas** de cada task. A integração não tem plano próprio.
4. `spec.md`, seção **Limites**.
5. `breakdown.md`, seção **Decisões transversais**.
6. `context.md`: seção **Checks** e, na seção **Convenções**, as áreas que a unidade toca.

## O que conferir

Para cada cenário:

1. Há um teste que exercita de fato o Dado / Quando / Então. Teste enfraquecido, trivial ou desviado reprova o cenário.
2. O teste passa, rodado por você.
3. O cenário também se comporta assim por fora do teste, quando dá para exercitá-lo (chamar o comando ou o endpoint, abrir a tela).

Para a unidade:

4. O contrato foi respeitado: formatos, rotas, erros e cada exemplo. Se o contrato aponta um arquivo em formato de máquina, o gerado bate com ele.
5. Os Limites foram respeitados. No diff: os testes que existiam continuam lá, sem pular nem afirmar menos; toda ação ⚠️ está em **Ações ⚠️ previstas**, no plano, ou em **Decisões e respostas**, abaixo; nada fora do escopo.
6. As convenções foram seguidas: as da área, no `context.md`, e as da task, no plano. Só a violação de uma regra citada numa das duas listas e escrita no repositório reprova; o resto vira observação.
7. Todos os comandos de **Checks** passam, rodados por você.
- Documentação e changelog que o fluxo de entrega do repositório pede foram atualizados.

## O que escrever

Você escreve só em `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/006-upload-redesign`: `reviews/`, `evidence/` e `report.md`. Código, testes, os arquivos que você leu e `state.json` ficam como estão, e o commit avaliado continua sendo o `HEAD`.

1. **Evidência**, uma ou mais execuções por cenário, rodada de `/home/ubuntu/projects/pessoal/template-nest-ai`:

   ```bash
   python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py evidence --task integration --scenario CA-NN -- <comando que mostra o cenário atendido>
   ```

   O comando vai como você o digitaria no terminal; se tiver pipe, `&&` ou redirecionamento, passe-o inteiro entre aspas, como um argumento só. Evidência é algo executado: cada execução entra em `evidence/CA-NN.md`, com a saída, o commit e a data. Um cenário só é **atendido** com uma execução de saída 0. O que só se vê (uma tela) entra com `--attach <arquivo> --note "<o que mostra>"`.

2. **Veredito**, em `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/006-upload-redesign/reviews/round-01.md`, neste formato (as linhas de veredito são lidas por script; escolha um dos três valores em cada uma):

   ```markdown
   # Rodada 01 de integration

   ## Veredito

   - CA-01: atendido | não atendido | parcial
- CA-02: atendido | não atendido | parcial
- CA-03: atendido | não atendido | parcial
- CA-04: atendido | não atendido | parcial
- CA-05: atendido | não atendido | parcial
- CA-06: atendido | não atendido | parcial
- CA-07: atendido | não atendido | parcial
- CA-08: atendido | não atendido | parcial
- CA-09: atendido | não atendido | parcial
- CA-10: atendido | não atendido | parcial
- CA-11: atendido | não atendido | parcial
- CA-12: atendido | não atendido | parcial
- CA-13: atendido | não atendido | parcial
- CA-14: atendido | não atendido | parcial
- CA-15: atendido | não atendido | parcial
- CA-16: atendido | não atendido | parcial
- CA-17: atendido | não atendido | parcial
- CA-18: atendido | não atendido | parcial
- CA-19: atendido | não atendido | parcial
- CA-20: atendido | não atendido | parcial
- CA-21: atendido | não atendido | parcial
- CA-22: atendido | não atendido | parcial
- CA-23: atendido | não atendido | parcial
- CA-24: atendido | não atendido | parcial
- CA-25: atendido | não atendido | parcial
- CA-26: atendido | não atendido | parcial
- CA-27: atendido | não atendido | parcial
- CA-28: atendido | não atendido | parcial
- CA-29: atendido | não atendido | parcial
- CA-30: atendido | não atendido | parcial
- CA-31: atendido | não atendido | parcial
- CA-32: atendido | não atendido | parcial
- CA-33: atendido | não atendido | parcial
- CA-34: atendido | não atendido | parcial
- CA-35: atendido | não atendido | parcial
- CA-36: atendido | não atendido | parcial
- CA-37: atendido | não atendido | parcial
- CA-38: atendido | não atendido | parcial
- CA-39: atendido | não atendido | parcial
- CA-40: atendido | não atendido | parcial
- CA-41: atendido | não atendido | parcial
- CA-42: atendido | não atendido | parcial
- CA-43: atendido | não atendido | parcial
- CA-44: atendido | não atendido | parcial
- CA-45: atendido | não atendido | parcial
- CA-46: atendido | não atendido | parcial
- CA-47: atendido | não atendido | parcial
- CA-48: atendido | não atendido | parcial

   ## Achados

   <para cada cenário não atendido ou parcial e cada falha dos itens 4 a 7: o esperado, o observado e a evidência da falha, completos o bastante para alguém corrigir sem falar com você. Uma falha dos itens 4 a 7 torna "não atendido" o cenário que ela afeta; se afeta todos, todos.>

   ## Observações de convenção

   <o que não reprova>
   ```

3. **Relatório**, só se todos os cenários ficaram atendidos: rode `python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py report` e preencha as colunas e seções vazias do `report.md` gerado. Preencha também **O que revisar** e **Lições**.

## Retorno

Quatro linhas: o veredito por cenário, o caminho do arquivo da rodada e os arquivos de **Leia antes de começar** que você leu.

## Decisões e respostas

- Q-008 (instrucao): Parar depois do gate da onda 1: não iniciar a implementação; só criar a branch spec/006-upload-redesign e commitar o planejamento.
- Q-009 (pergunta): Destino dos merges da 006-upload-redesign: (A) a branch da spec spec/006-upload-redesign, já criada, que vira um PR para aprovar; (B) direto na branch principal. → A: branch da spec
- Q-021 (pergunta): Fase integrate: achado ao documentar, conferido no código. Com o bucket mudo, a API espera até 15 s (3 tentativas de 5 s, storage.module.ts). No web, a remoção da foto e do logo corta a chamada em 5 s (remove-photo.api.ts, remove-logo.api.ts) e mostra erro para uma remoção que valeu (CA-14 pelo web); o envio corta em 15 s (upload-photo.api.ts, upload-logo.api.ts), o mesmo tempo da API, e pode mostrar a mensagem genérica no lugar da do 503 (CA-36). Corrigir antes da verificação da integração? → (a) subir os quatro timeouts do web para 20 s, com um implementador de correção, antes do verificador
- Q-022 (decisao): Correção na integração, antes do verificador (Q-021): os timeouts de upload-photo.api.ts, upload-logo.api.ts, remove-photo.api.ts e remove-logo.api.ts passam a 20 s, acima do pior caso da API com o bucket mudo (15 s), e o comentário do docker compose no README.md da raiz passa a citar o RustFS. Feita por um implementador de correção, com os docs que citam esses tempos ajustados.
