# Plano de 03-regra-e-varreduras

## Desenho

Três partes, e o `src/` dos apps não muda.

**A regra das camadas (CA-11)**

- `docs/web/reference/testes.md` ganha, antes de Unidade, a seção **O que vai em cada camada**, com as duas listas do contrato e um link para `docs/api/explanation/estrategia-de-testes.md`, de onde a regra vem. O texto da API não é copiado.
- Na seção Server Actions, a frase "Toda Server Action é coberta pelo e2e" sai. No lugar: o e2e prova o caminho feliz e um erro por formulário, e o `actions.spec.ts` prova o resto. A tabela dos arquivos com teste fica como está: as limpezas acrescentam linhas.
- `apps/web/AGENTS.md`, Regras do app: uma linha que manda ler a seção nova antes de escrever um teste.

**As varreduras repetidas (CA-12)**

- O axe roda por `violationsOf()` e `violationsOnHover()`, de `apps/web/test/e2e/support.ts`, em 49 dos 56 arquivos de e2e.
- O inventário sai de uma execução da suíte com um registro temporário nas duas funções, que não vai para o commit: a cada chamada, uma linha com o arquivo e o título do teste, o caminho da página, o tema (a classe de `<html>`), a largura da janela e o estado. O estado é o que distingue duas leituras da mesma página: os diálogos e os menus abertos, pelo nome; os alertas e os erros de campo em vista; a aba ou o item marcado; o hover de `violationsOnHover()`.
- Duas chamadas são repetição só com página, estado, tema e largura iguais. Na dúvida sobre o estado, não são: "sem nome", "com foto" e "com erro no campo" são estados diferentes (`spec.md`, Domínio e armadilhas).
- De cada grupo repetido fica uma chamada, a do arquivo dono: o `*-a11y.e2e-spec.ts` da área, quando ele tem a combinação; se não, o arquivo da própria tela. Das outras sai só a linha do axe. Um teste que não fazia mais nada sai inteiro.
- Por decisão da task (`task.md`, Limites da task), o inventário é do implementador e fica em `evidence/`, na pasta da task: `axe-inventory-before.md`, `axe-inventory-after.md`, com as colunas do contrato e o teste de cada linha, e `axe-removed.md`, com cada chamada retirada e a dona que ficou. O script que gera as tabelas fica em `evidence/support/`. O verificador gera o inventário de novo e compara.

**O teste instável (CA-13 e CA-14)**

- O teste é o `CA-21 the shell has no violations in both themes: Escuro`, de `apps/web/test/e2e/shell-a11y.e2e-spec.ts`: a 390px, com o painel do menu aberto, o axe leu o avatar da organização com contraste de 1,01, a cor de um painel no começo do fade (`.mass-spec/context.md`, Descoberta, `specify` da spec 008).
- A correção é na espera de `violationsOf()`, o `animationsEnd()` de `support.ts`, depois de achar a causa: o que a espera de hoje não vê (uma transição em vez de uma animação, uma animação que ainda não começou, uma que recomeça). A correção vale para toda chamada do axe.
- Não servem: nova tentativa, tempo fixo de espera, tirar o avatar ou a regra `color-contrast` da leitura do axe (`spec.md`, Limites).
- Se a causa estiver na tela, e não na espera, a task trava e a dúvida vai ao orquestrador: mudar `src/` é ação ⚠️.

## Passos

1. **CA-13, reproduzido.** Com o build do commit, rodar `pnpm --filter web exec playwright test shell-a11y -g "CA-21.*Escuro" --repeat-each=30 --retries=0`, sozinho e com a suíte rodando ao lado em outras portas, até ver a falha. Ao fim: o relatório traz a taxa de falha de antes e a causa, com o que a mostrou (trace, estilos lidos no momento da leitura). Se em 300 repetições não falhar, registrar isso e seguir pela causa lida no código e nos logs do CI (execuções 50306163693 e 51068848887).
2. **CA-14, o teste.** Em `shell-a11y.e2e-spec.ts`, o teste `CA-14 ...`: tema Escuro, 390px, painel do menu aberto, e um estilo injetado com `page.addStyleTag()` que deixa o texto do avatar do menu abaixo de 4,5:1; `violationsOf(page)` tem de trazer a regra `color-contrast` nesse elemento. Ao fim: passa hoje, e continua passando depois do passo 3. É ele que prova que a espera nova não esconde um contraste ruim de verdade.
3. **A espera**, em `support.ts`. Ao fim: o comando do passo 1 passa nas 30, três vezes seguidas, uma delas com a suíte rodando ao lado; o CA-14 passa; a suíte inteira passa.
4. **Inventário de antes.** Com o registro temporário, rodar a suíte inteira e gerar `axe-inventory-before.md`. Ao fim: toda chamada do axe da suíte está numa linha, e os grupos repetidos estão marcados.
5. **Tirar as repetições**, grupo a grupo, como no Desenho, e preencher `axe-removed.md`. Para um teste que sai inteiro, a linha segue a tabela de `breakdown.md`, Decisões transversais: a dona que fica e a quebra temporária que a fez falhar. Ao fim: nenhuma asserção que não seja do axe mudou, e uma função de `support.ts` que ficou sem uso sai.
6. **Inventário de depois.** Rodar de novo com o registro e gerar `axe-inventory-after.md`. Ao fim: as combinações são as mesmas de antes, cada uma em exatamente uma linha; os dois temas e as larguras de 1440px e 390px continuam nele; o registro temporário saiu do código.
7. **A regra**, com `/documentation-writer`: `docs/web/reference/testes.md` e `apps/web/AGENTS.md`, como no Desenho; a seção Acessibilidade de `testes.md` passa a dizer que cada combinação tem um arquivo dono e cita os donos, sem a lista arquivo a arquivo do que saiu; `docs/CHANGELOG.md`, a entrada da entrega, no alto de Não lançado. Ao fim: `pnpm lint:docs` passa, e a busca por "Toda Server Action é coberta pelo e2e" em `docs/` e em `apps/web/` não acha nada.
8. **Passos de qualidade e checks**, os do `context.md`. Ao fim: todos passam, e o commit está na branch da task. O relatório traz o número de testes e de chamadas do axe antes e depois, e o tempo da suíte do web com 3 workers antes e depois.
9. **Pull request da entrega e tempo do CI** (orquestrador): push da branch da task, pull request em rascunho e 3 execuções do mesmo commit, uma por vez. A base é a `main`, ou a branch da entrega anterior enquanto o pull request dela não for mesclado (Q-02-003). Ao fim: o relatório traz as três medidas, a mediana e o tempo de cada parte, ao lado dos da entrega anterior.

## Convenções

- O e2e roda o axe em cada página de formulário, nas páginas com alerta ou confirmação e com um modal ou um menu aberto: a regra continua valendo, e o que muda é que cada combinação é lida uma vez (`docs/web/reference/testes.md`, Acessibilidade).
- Um hover abaixo do AA se corrige no estilo, não no teste (`docs/web/reference/testes.md`, Acessibilidade).
- Função de `support.ts` nova, mudada ou retirada atualiza a lista de `docs/web/reference/testes.md`, e2e.
- Um teste com o ID de um cenário de spec antiga (`CA-xx`) mantém o ID no nome (`breakdown.md`, Decisões transversais).
- Documentação e changelog são desta task, e não da fase `integrate` (`breakdown.md`, Plano de integração).
- Portas desta task ao rodar com outra em andamento: de 3930 e de 4930 (`breakdown.md`, Recursos isolados).

## Ações ⚠️ previstas

- Push da branch da task e abertura do pull request da entrega, em rascunho, no repositório público.
- Repetir a execução do CI no mesmo commit, até 3 vezes, para medir o tempo.
- Quebras temporárias em `apps/web/src/` para mostrar que a varredura dona falha, desfeitas antes do commit.
