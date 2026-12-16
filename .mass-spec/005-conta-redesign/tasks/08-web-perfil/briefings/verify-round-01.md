# Briefing: verificar `08-web-perfil`, rodada 01

Você é o verificador desta unidade da spec `005-conta-redesign`. Você não a implementou e julga só pelo que executar: você recebe este arquivo e os que ele manda ler, e nada mais.

- Pasta de trabalho: `/home/ubuntu/projects/pessoal/template-nest-ai`
- Commit a avaliar: `8d944d430da76c2416bc85b142f6814222db0ad8` (o diff da unidade: `git diff f9f2b73685eb28812367bdee182c825563852f6e 8d944d430da76c2416bc85b142f6814222db0ad8`)
- Cenários: CA-24, CA-25, CA-26, CA-28

## Leia antes de começar

Este briefing é um índice: o conteúdo mora nos arquivos abaixo e não está copiado aqui. Leia todos os itens antes de conferir. As fontes valem no commit `8d944d430da76c2416bc85b142f6814222db0ad8` da integração.

- Pasta da spec: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/005-conta-redesign`
- Pasta da task: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/005-conta-redesign/tasks/08-web-perfil`
- Contexto do repositório: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/context.md`

`spec.md` e `breakdown.md` ficam na pasta da spec.

1. `task.md`, na pasta da task: a entrega, as dependências e os limites.
2. `spec.md`, seção **Cenários**, só os desta task: CA-24 (As abas da área da conta); CA-25 (Salvar o nome no Perfil); CA-26 (A conta sem nome); CA-28 (O papel no sistema no Perfil).
3. `contract.md`, na pasta da task: o que ela expõe e consome. O contrato de outra task citado ali está em `tasks/<task>/contract.md`, na pasta da spec.
4. `plan.md`, na pasta da task: seções **Convenções** e **Ações ⚠️ previstas**.
5. `spec.md`, seção **Limites**.
6. `breakdown.md`, seção **Decisões transversais**.
7. `context.md`: seção **Checks** e, na seção **Convenções**, as áreas que a unidade toca.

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


## O que escrever

Você escreve só em `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/005-conta-redesign/tasks/08-web-perfil`: `reviews/`, `evidence/` e `report.md`. Código, testes, os arquivos que você leu e `state.json` ficam como estão, e o commit avaliado continua sendo o `HEAD`.

1. **Evidência**, uma ou mais execuções por cenário, rodada de `/home/ubuntu/projects/pessoal/template-nest-ai`:

   ```bash
   python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py evidence --task 08-web-perfil --scenario CA-NN -- <comando que mostra o cenário atendido>
   ```

   O comando vai como você o digitaria no terminal; se tiver pipe, `&&` ou redirecionamento, passe-o inteiro entre aspas, como um argumento só. Evidência é algo executado: cada execução entra em `evidence/CA-NN.md`, com a saída, o commit e a data. Um cenário só é **atendido** com uma execução de saída 0. O que só se vê (uma tela) entra com `--attach <arquivo> --note "<o que mostra>"`.

2. **Veredito**, em `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/005-conta-redesign/tasks/08-web-perfil/reviews/round-01.md`, neste formato (as linhas de veredito são lidas por script; escolha um dos três valores em cada uma):

   ```markdown
   # Rodada 01 de 08-web-perfil

   ## Veredito

   - CA-24: atendido | não atendido | parcial
- CA-25: atendido | não atendido | parcial
- CA-26: atendido | não atendido | parcial
- CA-28: atendido | não atendido | parcial

   ## Achados

   <para cada cenário não atendido ou parcial e cada falha dos itens 4 a 7: o esperado, o observado e a evidência da falha, completos o bastante para alguém corrigir sem falar com você. Uma falha dos itens 4 a 7 torna "não atendido" o cenário que ela afeta; se afeta todos, todos.>

   ## Observações de convenção

   <o que não reprova>
   ```

3. **Relatório**, só se todos os cenários ficaram atendidos: rode `python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py report --task 08-web-perfil` e preencha as colunas e seções vazias do `report.md` gerado. 

## Retorno

Quatro linhas: o veredito por cenário, o caminho do arquivo da rodada e os arquivos de **Leia antes de começar** que você leu.

## Decisões e respostas

- Q-011 (instrucao): Destino dos merges: o usuário pediu 'crie branch da spec' ao aprovar o spec.md, e a branch spec/005-conta-redesign já existe; aprovou a onda 1 com a proposta 'o sugerido é a branch spec/005-conta-redesign, que vira um PR para a main'.
- Q-08-001 (pergunta): Textos do alerta do formulário do Perfil (plan.md, Desenho: texto que o quadro traz e nenhum documento dá → perguntar). (1) O quadro 'account-profile / invalid / 1440' (404:11158) traz o título 'Corrija o campo para salvar o perfil'; nem o spec.md (Aba Perfil, Área da conta no web) nem docs/web/reference/paginas-de-conta.md (Conta) dão esse texto (só o report.md da 01-design o lista). (2) O título do alerta de erro do formulário (API fora, erro não ligado ao campo) não aparece em quadro nem documento; usei 'Não foi possível salvar o perfil', no molde de 'Não foi possível salvar o nome' da organização (docs/web/reference/organizacoes.md). Já implementei com os dois textos e tudo passa; opções: A) aceitar os dois como estão (recomendado); B) dar outros textos. Também para registro (não bloqueia): o quadro põe o selo 'Email não verificado' e o badge 'Administrador do sistema' no cabeçalho da área (ao lado do email e do nome), e o campo Email só leitura dentro do formulário, antes do Salvar; segui o quadro, e por isso a view AccountProfile só compõe o formulário e a data, e o Person ganhou os slots opcionais nameEnd/emailEnd. → A (usuário): valem os dois textos, 'Corrija o campo para salvar o perfil' (o do quadro 404:11158) e 'Não foi possível salvar o perfil'. A posição dos selos no cabeçalho e do Email só leitura no formulário, seguindo o quadro, fica registrada sem objeção.
