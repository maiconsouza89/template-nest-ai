# Contrato de 01-design

O que a task expõe são frames do arquivo Figma `andaime-ai` (fileKey `8SjHWJkycDnfMhSkUfLpI2`), numa seção "Tarefas" de "Telas no computador" e outra de "Telas no celular". Os nomes seguem o frame "Conventions" (`154:7`): `página / estado / largura`. Se o "Conventions" pedir outra grafia (por exemplo, o sufixo do tema escuro), vale a dele, e o relatório diz a diferença. O `report.md` da task registra o node id de cada frame; as tasks de código abrem os frames por ele.

## Expõe

### Lista, no computador

```
tasks / default / 1440          CA-08, CA-09, CA-15: tabela com as cinco colunas, abas com contagem, busca, ordenação, uma linha vencida, "Carregar mais"
tasks / loading / 1440          Q19: Skeleton no lugar das linhas; abas sem a contagem enquanto carrega (Q-01-001)
tasks / empty / 1440            CA-12: "Nenhuma tarefa ainda" e "Nova tarefa"
tasks / search / 1440           CA-10: busca "relat" aplicada, abas com a contagem da busca
tasks / search-empty / 1440     CA-11: "Nenhuma tarefa encontrada" e "Limpar busca"
tasks / sort-menu / 1440        CA-13: o menu de ordenação aberto, "Prazo mais próximo" escolhida
tasks / loading-more / 1440     CA-14: "Carregar mais" enviando, as linhas já carregadas acima
tasks / default / 1440 / dark   tema escuro, por amostragem
```

### Nova tarefa, no computador

```
new-task / default / 1440            CA-17, CA-19: Título, Descrição, Status, Responsável ("Sem responsável"), Prazo (data e hora vazias)
new-task / assignee-open / 1440      CA-19: o Select de responsável aberto, "Sem responsável" e os emails
new-task / date-picker-open / 1440   CA-17, CA-18: o Calendar aberto sob o campo de data, o campo de hora ao lado
new-task / invalid / 1440            Q19: erros de campo, inclusive "Escolha um membro da organização"
new-task / submitting / 1440         Q19: botão enviando
new-task / failed / 1440             Q19: o alerta de erro do servidor
new-task / no-javascript / 1440      CA-20: "Para criar uma tarefa, ligue o JavaScript do navegador."
new-task / default / 1440 / dark     tema escuro, por amostragem
```

### Página da tarefa, no computador

```
task / default / 1440          CA-21: leitura com título, status, responsável, prazo, descrição, autor, criada em, "Editar" e "Excluir"
task / overdue / 1440          CA-15: o prazo vencido em vermelho, com "Vencido"
task / no-optionals / 1440     Q19: "Sem responsável", sem prazo, sem descrição
task / saved / 1440            CA-22: leitura com o aviso "Tarefa salva"
task / edit / 1440             CA-22, CA-23, CA-24: o formulário com "Salvar" e "Cancelar"
task / edit-invalid / 1440     Q19: erros de campo na edição
task / delete-dialog / 1440    CA-25: "Excluir a tarefa Escrever o relatório?", "Excluir" e "Cancelar"
task / not-found / 1440        Q19: "Tarefa não encontrada"
task / default / 1440 / dark   tema escuro, por amostragem
```

### Celular

```
tasks / default / 390            CA-16: itens em duas linhas, abas, busca e ordenação no layout do celular
tasks / empty / 390              CA-12 no celular
new-task / default / 390         o formulário em uma coluna
new-task / date-picker-open / 390  o Calendar no celular
task / default / 390             CA-21 no celular
task / edit / 390                o formulário de edição no celular
task / delete-dialog / 390       CA-25 no celular
```

### Componentes novos

```
DatePicker   na página Componentes: o campo de data (vazio e preenchido, padrão, foco, inválido) e o Popover com o Calendar aberto
TimeInput    o campo de hora ao lado do DatePicker (vazio e preenchido)
```

## Consome

Nada de outra task. Os cenários são os do `spec.md`; os estados, os da Q19 do brief da spec `002-redesign-saas`.
