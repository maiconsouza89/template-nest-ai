# Correções do gate final (Q-025)

O usuário não aprovou o gate final de primeira e decidiu, item a item, o que muda. As decisões estão em `questions.md`, Q-025. O `spec.md` já traz o texto novo, marcado com "(gate final, Q-025)". O CLI não reabre o loop de integração depois de `verified`; esta rodada roda fora dele, com um implementador e um verificador novo, e fica registrada como decisão em `questions.md`.

## Código (apps/web) e documentação

1. **Linha da tabela de tarefas** (`spec.md`, Lista de tarefas; CA-11, com o passo novo). No computador, clicar no nome do Responsável, no avatar do Responsável e no avatar do Autor abre a tarefa. O tooltip continua aparecendo ao passar o ponteiro e no foco do teclado. O e2e do CA-11 clica nos três pontos.
2. **Voltar às tarefas no celular** (`spec.md`, Barra do topo, item do celular; CA-75, novo). Link "Voltar às tarefas" no alto do conteúdo do detalhe da tarefa, antes de "Editar" e "Excluir", só abaixo do ponto de quebra em que o breadcrumb some; área de toque de 44px; leva a `/tasks`. O CA-03 continua valendo no computador (sem o link). E2e novo para o CA-75; evidência em `evidence/CA-75.md`.
3. **Botão da paleta no menu lateral**: a 1440px o texto aparece cortado ("Buscar ou execu…"). Confira contra o frame `442:1453` do arquivo Figma `8SjHWJkycDnfMhSkUfLpI2` e faça o texto do frame caber inteiro.
4. **Busca da paleta para leitor de tela**: "Buscando tarefas…" e o erro da busca são anunciados (região viva), sem anunciar a cada tecla.
5. **ADR 0024**: estender às três rotas bloqueantes de hoje (ou registrar a mudança num ADR que o substitua, pela skill `adr-writer`), com o índice.
6. **`apps/web/AGENTS.md`**: links para `docs/web/reference/primeiros-passos.md` e `docs/web/how-to/adicionar-um-item-a-paleta.md` nas listas dele.
7. **Documentação**: `docs/web/reference/tarefas.md` (clique na linha; link de voltar no celular), `docs/web/reference/primeiros-passos.md` (o cartão não aparece sem JavaScript), `docs/CHANGELOG.md`.

Fluxo de entrega do repositório (`AGENTS.md` da raiz): `/simplify`, `/code-review`, documentação, e todos os checks passando sem cache.

## Figma (arquivo `andaime-ai`, `8SjHWJkycDnfMhSkUfLpI2`)

8. **Detalhe da tarefa no celular (390)**: o frame ganha o link "Voltar às tarefas" no alto do conteúdo, antes das ações.
9. **Ações no celular**: nos frames de 390, "Editar", "Excluir" e "Convidar" ficam no alto do conteúdo, acima do título, e a barra do topo tem 48px, como o web entregue.
10. **`task-detail / no-description / 1440`**: o painel usa a cor fixa `#1b1916`; trocar pela variável que os outros frames do detalhe usam.

## Aceito como está (sem mudança de código)

- Cards de configuração sem descrição nem dica (spec ajustada).
- Cartão de primeiros passos não aparece sem JavaScript (spec ajustada; documentar no item 7).
- Validação ao sair de um campo para um link, em todos os formulários.

## Segunda rodada (Q-027)

O verificador aceitou a rodada 03 (`reviews/round-03.md`) e levantou pontos que o usuário decidiu um a um (Q-027). O `spec.md` já traz o texto novo.

### Código (apps/web) e documentação

11. **"Editar" e "Excluir" com 44px no celular** na página da tarefa (`edit-task-link.tsx`, `delete-task.tsx`; hoje `size: 'lg'`, 36px). No computador ficam como estão. Coberto pelo CA-75.
12. **Botão da paleta**: o rótulo passa a "Buscar…" e o atalho volta a "Ctrl+K" fora do macOS, no Kbd do estilo do Figma, como antes da rodada 03 ("⌘K" no macOS). Desfazer o Kbd estreito e o "Ctrl K". O nome acessível e os testes seguem o rótulo novo.
13. **Seta no link de voltar**: `chevron-left` antes do texto, como nos frames de 390.
14. **Link de voltar em todas as páginas com seção-mãe, no celular** (`spec.md`, Barra do topo, item do celular; CA-75). A regra sai do breadcrumb, num lugar só (o PageBar ou o que hoje rende as ações no celular), e não página a página: se o primeiro item do breadcrumb tem link e não é a página atual, o celular mostra "Voltar às tarefas" ou "Voltar às organizações" no alto do conteúdo, antes das ações. `/tasks/new`, `/tasks/<id>` (também em `?edit=1`), `/organizations/new`, as quatro abas da organização. Sem link em `/`, `/tasks`, `/organizations`, `/account` e abas. O `task-back-link.tsx` da rodada 03 dá lugar à regra geral.
15. **"Nenhum resultado."** da paleta entra na região viva que já anuncia a busca e o erro.
16. **Documentação**: `shell.md` (rótulo do botão, link de voltar no celular, anúncio), `tarefas.md`, `organizacoes.md`, `CHANGELOG.md`; onde a documentação cita "Buscar ou executar…" como o botão.

### Figma

17. **Botão da paleta**: no componente do menu lateral e nos frames, o rótulo do botão passa a "Buscar…"; desenhar a variante de fora do macOS com "Ctrl+K" na página Componentes.
18. **Link de voltar a 390**: os frames de 390 de nova tarefa, nova organização e das abas da organização ganham o link ("Voltar às tarefas" / "Voltar às organizações"), com a seta, no alto do conteúdo, antes das ações, como já está nos frames do detalhe da tarefa. O frame `task-detail / edit / 390` fica com o link.
19. **"Editar" e "Excluir" a 390** com 44px de altura nos frames do detalhe da tarefa, se ainda não tiverem.

## Terceira rodada (Q-028)

O verificador aceitou a rodada 04 (`reviews/round-04.md`) e trouxe dois achados de antes dela, que o usuário mandou corrigir agora (Q-028). O CA-23 ganhou um passo no `spec.md`.

20. **Formulários com 44px no celular** (`spec.md`, seção Celular; CA-23, passo novo). A 390, cada campo e cada botão dos formulários de `/tasks/new`, da edição da tarefa (`?edit=1`) e de `/organizations/new` tem pelo menos 44px; no computador ficam como estão. Antes de corrigir, meça a 390 os controles de TODOS os formulários do shell (abas da conta e da organização, diálogos, convites, primeiros passos) e corrija com a mesma regra, num lugar só se der, o que estiver abaixo de 44px; liste no retorno o que mediu e o que mudou. E2e do CA-23 com o passo novo; evidência em `evidence/CA-23.md`.
21. **Borda dos botões `outline` no tema claro**: `buttonVariants({variant:'outline'})` sem `cn()` em `features/tasks/detail/edit-task-link.tsx`, `edit-task-form.tsx` ("Cancelar") e `app/(app)/organizations/not-found.tsx` perde a borda. Corrija esses e todo outro uso do mesmo padrão em `apps/web/src` (procure), com um teste que falharia sem a correção.
22. **Miúdos**: a linha em branco a mais em `docs/web/reference/shell.md` (82–83); o unitário do CA-03 em `task-header.spec.tsx:34`, que passa sem afirmar o cenário (faça-o afirmar ou remova a referência ao CA-03); `docs/CHANGELOG.md` e a documentação que citar as alturas.

Figma: nada nesta rodada (os frames já desenham 44px).

## Quarta rodada (Q-029)

O verificador reprovou o item 20 por um ponto (`reviews/round-05.md`, achado 1) e trouxe dois de antes, que o usuário mandou corrigir (Q-029).

23. **"Reenviar" do aviso "Confirme seu email"** (aba Perfil, conta com o email não confirmado): 28px a 390; passa a 44px no celular (`features/auth/email-verification/resend-email-verification.tsx`, `placement` `in-alert`). E2e com a conta de email não confirmado.
24. **Lista de organizações no celular** (`/organizations`): "Criar organização" com 44px; o item inteiro da lista vira o alvo de toque que abre a organização, como o item da lista de tarefas (CA-24), sem link dentro de link e sem mudar o computador. E2e a 390.
25. **Organização não encontrada**: "Ver suas organizações" com 44px no celular.
26. **Varredura final a 390**: com uma conta de email confirmado e outra de email não confirmado, como owner e como member, meça TODO controle interativo de TODAS as páginas do shell e dos seus estados (vazio, erro, avisos, não encontrado, diálogos, menus) e liste os que ficam abaixo de 44px. Corrija os que a seção Celular do `spec.md` cobre (botões, links de lista, campos, abas, chips, itens de menu); os que ela isenta ou não cobre (link em texto corrido, por exemplo), só liste, com o motivo. O objetivo é esta ser a última rodada de altura.

Figma: conferir se os frames de 390 de `organizations` e de organização não encontrada desenham esses controles com 44px; corrigir o frame se não.

## Quinta rodada (Q-030)

O verificador reprovou o item 26 por um controle (`reviews/round-06.md`, achado 1); o usuário mandou corrigir (Q-030).

27. **Controle deslizante de zoom do recorte** ("Recortar a foto", "Recortar o logo"): área de toque de 44px no celular, no polegar e no trilho, sem mudar o desenho (`components/ui/slider.tsx`, `image-crop-dialog.tsx`); o teclado e o arrasto continuam funcionando. No computador não muda.
28. **Varredura**: o `mobile-sweep.e2e-spec.ts` abre os dois diálogos de recorte e também a lista de atalhos, "Carregar mais", o menu com o cartão de primeiros passos e os estados com a API fora do ar que ainda não abrir (`round-06.md` lista o que a medição independente cobriu a mais). Sem `mode: 'serial'` escondendo as falhas dos testes seguintes, se der sem deixar o teste frágil. `shell.md` e o CHANGELOG dizem só o que a varredura abre de fato.
