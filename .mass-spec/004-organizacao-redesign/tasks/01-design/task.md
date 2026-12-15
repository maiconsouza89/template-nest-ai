# 01-design: o fluxo da organização no Figma, no computador e no celular

## Entrega

O arquivo `andaime-ai` passa a ter o fluxo da organização: `/organizations`, `/organizations/new`, a área com as quatro abas, os diálogos e os ajustes dos dois e-mails, no computador (1440) e no celular (390), com os estados da Q19 da spec 002. Depois do seu gate, é o design que as tasks do web seguem, pela convenção "design no Figma" do `.mass-spec/context.md`.

## Cenários

- CA-36: O design cobre os cenários e os estados

## Dependências

Nenhuma. Roda na onda 1, ao lado das tasks da API e da `04-web-convite-indisponivel`, sem tocar o repositório.

## Limites da task

- Trabalha só no Figma, pelo MCP (skills `figma:figma-use` e `figma:figma-generate-design`). Não muda nenhum arquivo do repositório; as capturas e o relatório vão para a pasta da spec.
- Antes da primeira edição, salva uma versão nomeada no histórico do arquivo (`spec.md`, Limites).
- Desenha os frames listados no `contract.md`, nem mais nem menos; um frame que falte ou sobre volta ao orquestrador.
- Usa os componentes da página Componentes como instância, sem desanexar. Um componente que falte (o diálogo comum ou o menu "⋯") entra na página Componentes, no padrão das seções que já existem.
- Desenha o texto mais largo de cada célula das tabelas: o email longo, a data, o badge "Administrador" (Lições, "Desenhar e conferir o caso mais largo de cada célula").
- Não muda Fundamentos, Marca, a página Arquivo nem as telas de outras seções; os frames dos e-mails mudam só nos textos.
