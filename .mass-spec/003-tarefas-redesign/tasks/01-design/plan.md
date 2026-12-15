# Plano de 01-design

## Desenho

Tudo acontece no arquivo Figma `andaime-ai` (fileKey `8SjHWJkycDnfMhSkUfLpI2`), pelo MCP do Figma; nenhum arquivo do repositório muda.

| Página | O que muda |
|---|---|
| Componentes (`22:4`) | Seção nova "DatePicker", com o campo de data, o Popover com o Calendar e o campo de hora (contrato, Componentes novos), no padrão das seções que já existem (Select, Input, Dropdown Menu). |
| Telas no computador (`22:5`) | Seção nova "Tarefas · lista, nova tarefa e página da tarefa", com os frames 1440 do contrato. |
| Telas no celular (`22:6`) | Seção nova com o mesmo nome, com os frames 390 do contrato. |

As telas com sessão partem do shell aprovado na spec `002-redesign-saas` (seção "Shell · menu lateral, Início, 404 e erro", frames `home / 1440` e `home / 390`): o menu lateral com **Tarefas** marcado, a barra do topo e o conteúdo. A referência de estados é o F09 Notas, na página Arquivo (seções `209:365` e `209:588`): lista, busca, vazia, carregando, nova, detalhe, edição e diálogo de exclusão. Ele é só lido.

Dados de exemplo, os dos cenários do `spec.md`, para os frames e os testes falarem a mesma língua: organização "Acme"; membros "ana@example.com" e "bia@example.com"; tarefas "Escrever o relatório", "Revisar relatório", "Pagar contas", com prazos em dezembro de 2026 e janeiro de 2027, uma delas vencida.

## Passos

1. **Preparar.** Carregar as skills `figma:figma-use` (obrigatória antes de todo `use_figma`), `figma:figma-generate-design` e `figma:figma-generate-library`. `create_session` com o fileKey. Ler o frame "Conventions" (`154:7`) inteiro: nomes, larguras e alturas, tema escuro, celular e montagem de página. Ler os frames do shell e as seções do F09 (`get_metadata`, `get_screenshot`). Ao fim: as regras do "Conventions" anotadas para o retorno, e a grafia dos nomes dos frames confirmada contra o contrato (uma diferença de grafia, como o sufixo do tema escuro, segue o "Conventions" e vai para o retorno).
2. **Versão nomeada.** Salvar no histórico do arquivo a versão "antes da fatia de tarefas" (`save_file_version`), antes de qualquer edição (`spec.md`, Limites). Ao fim: a versão existe, e o retorno traz o nome.
3. **Componentes novos.** Na página Componentes, a seção "DatePicker": o campo de data como variantes (vazio e preenchido × padrão, foco e inválido), o Popover com o Calendar de um mês aberto, e o campo de hora (vazio e preenchido). Montados com as variáveis da coleção Semantic e com o Input, o Button e o Popover/Card que já existem, nos tamanhos do Select. Ao fim: os componentes publicados na página, com as propriedades nomeadas como as das outras seções.
4. **Lista no computador.** Os 8 frames da lista do contrato, com a Table, as Tabs (com a contagem), o InputGroup de busca, o Dropdown Menu da ordenação, o Badge do status, o Avatar com a inicial do email, o Tooltip do email cortado, o Empty e o Skeleton. Uma linha da `tasks / default / 1440` com o prazo vencido em vermelho e "Vencido". Ao fim: cada frame atende ao cenário anotado no contrato.
5. **Nova tarefa no computador.** Os 8 frames do contrato: o formulário com Título, Descrição, Status (Select), Responsável (Select, "Sem responsável") e Prazo (DatePicker e campo de hora), e os estados da Q19 da spec 002 (inválido, enviando, erro do servidor), com o texto de erro "Escolha um membro da organização" no inválido, e o aviso sem JavaScript.
6. **Página da tarefa no computador.** Os 9 frames do contrato: a leitura com **Editar** e **Excluir**, o vencido, sem opcionais ("Sem responsável"), o aviso "Tarefa salva", a edição com **Salvar** e **Cancelar**, a edição inválida, o Alert Dialog "Excluir a tarefa Escrever o relatório?" e a não encontrada.
7. **Celular.** Os 7 frames 390 do contrato, com o shell do celular (barra do topo com **Abrir menu** e "Acme"); a lista com cada tarefa em duas linhas (título e status; responsável e prazo).
8. **Tema escuro.** Os 3 frames escuros do contrato, como o "Conventions" manda montar o modo Dark.
9. **Conferir antes de devolver.** Para cada frame do contrato: existe, com o nome do contrato; usa instâncias, sem desanexar; não tem cor nem espaço solto fora das variáveis; os textos estão em pt-BR, com os termos do `docs/glossario.md` e os rótulos dos cenários escritos igual. Nenhum frame fora do contrato. Ao fim: o retorno traz a tabela frame → node id, que o orquestrador grava no `report.md`.

## Convenções

- Os nomes, as larguras, a montagem de página e o tema escuro seguem o frame "Conventions" (`154:7`) da página "Telas no computador" (lido pelo `get_metadata` em 2026-12-14; `.mass-spec/context.md`, Descoberta, `discover` da spec `003-tarefas-redesign`).
- Os textos de status são os do web: "A fazer", "Em andamento", "Concluída" (`docs/web/reference/tarefas.md`, nota Status), e as datas, `dd/mm/aaaa` e `dd/mm/aaaa hh:mm` (`spec.md`, Premissas, Prazo).
- O erro de formulário aparece no alerta do topo e nos campos, nunca num toast (`docs/web/reference/componentes.md`, Erros de formulário).
- Fundamentos e Marca não mudam, e os tokens do web seguem os do Figma (`.mass-spec/002-redesign-saas/spec.md`, Premissas, Design no Figma).

## Ações ⚠️ previstas

Nenhuma.
