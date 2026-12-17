# 01-design: o fluxo da conta no Figma, no computador e no celular

## Entrega

O arquivo `andaime-ai` passa a ter o fluxo da conta: a área `/account` com as três abas e os diálogos, o cadastro com o Nome, o login com o aviso da conta excluída, as pessoas com nome, "Sem nome" e "Conta excluída", e os emails "Sua conta foi excluída" e do convite com o nome. Tudo no computador (1440) e no celular (390), com os estados da Q19 da spec 002. Depois do seu gate, é o design que as tasks do web e o email da `05-api-exclusao` seguem, pela convenção "design no Figma" do `.mass-spec/context.md`.

## Cenários

- CA-41: O design cobre os cenários e os estados

## Dependências

Nenhuma. Roda na onda 1, ao lado das tasks da API `02-api-nome` e `03-api-senha`, sem tocar o repositório.

## Limites da task

- Trabalha só no Figma, pelo MCP (skills `figma:figma-use` e `figma:figma-generate-design`). Não muda nenhum arquivo do repositório; as capturas e o relatório vão para a pasta da spec.
- Antes da primeira edição, salva uma versão nomeada no histórico do arquivo (`spec.md`, Limites).
- Desenha os frames listados no `contract.md`, nem mais nem menos; um frame que falte ou sobre volta ao orquestrador.
- Usa os componentes da página Componentes como instância, sem desanexar. A pessoa com nome e email em duas linhas e o avatar de duas letras mudam no componente que já existe, e as telas de tarefas e de organização que o usam passam a mostrar o nome sozinhas, sem frame novo além dos do contrato.
- Desenha o texto mais largo de cada célula: o nome longo cortado com reticências, o email longo, "Dispositivo desconhecido", "há 59 minutos" (Lições, "Desenhar e conferir o caso mais largo de cada célula").
- Não muda Fundamentos, Marca, a página Arquivo nem as telas de outras seções além do que o componente da pessoa muda nelas.
