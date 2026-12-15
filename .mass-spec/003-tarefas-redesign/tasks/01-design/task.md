# 01-design: o fluxo de tarefas no Figma, no computador e no celular

## Entrega

O arquivo `andaime-ai` passa a ter o fluxo de tarefas (lista, nova tarefa e página da tarefa) no computador (1440) e no celular (390), com os estados da Q19 da spec 002 e o seletor de data entre os componentes. Depois do seu gate, é o design que as tasks de código seguem. É a primeira task da spec com o design como task, pela convenção "design no Figma" do `.mass-spec/context.md`.

## Cenários

- CA-27: O design cobre os cenários e os estados

## Dependências

Nenhuma. Roda na onda 1, ao lado da `02-api`, sem tocar o repositório.

## Limites da task

- Trabalha só no Figma, pelo MCP (skills `figma:figma-use` e `figma:figma-generate-design`). Não muda nenhum arquivo do repositório; as capturas e o relatório vão para a pasta da spec pelo fluxo do CLI.
- Antes da primeira edição, salva uma versão nomeada no histórico do arquivo (`spec.md`, Limites).
- Desenha os frames listados no `contract.md`, nem mais nem menos; um frame que falte ou sobre volta ao orquestrador.
- Componentes novos (seletor de data: Popover, Calendar e o campo de hora) entram na página Componentes, no padrão das seções que já existem. Os que já existem são usados como instância, sem desanexar.
- Não muda Fundamentos, Marca, a página Arquivo nem as telas de outras seções.
