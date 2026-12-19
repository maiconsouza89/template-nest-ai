# 01-design: o layout novo no Figma

## Entrega

O layout novo desenhado no arquivo Figma `andaime-ai`, no computador, no celular e no modo Dark: os componentes novos ou mudados e os frames de cada página do `spec.md`, Premissas, Design no Figma. É o que as tasks do web seguem, e você o aprova no gate da onda 2 antes de o código começar. O protótipo do canvas (brief) é a direção; os frames é que valem.

## Cenários

- CA-72: O design cobre os cenários e os estados

## Dependências

Nenhuma. Roda sozinha na onda 1.

## Limites da task

- Antes de editar, salva no histórico do arquivo a versão nomeada "antes do layout moderno".
- Segue a convenção "design no Figma" do `.mass-spec/context.md`, inclusive um frame Dark de cada página do shell e do login.
- Os textos dos frames são os do `spec.md` e os de hoje do web; um texto que nenhum dos dois dá vai na tabela do `report.md`, para você decidir no gate.
- Muda Fundamentos só no uso dos tokens no modo escuro que a Q-005 decidiu (moldura com o token de fundo, painel com o de card); não muda Marca nem E-mails.
- Cada página e estado tem um frame só no arquivo: o frame novo fica no lugar do antigo, e o antigo é removido. Não há seção "Layout moderno" (Q-01-001, em `questions.md` desta task).
- Todo frame de "Telas no computador" e de "Telas no celular" fica no layout novo, inclusive os de estado que o contrato não lista (Q-01-002).
- Cada frame fica numa seção de fluxo, dentro da seção da funcionalidade dele (Q-01-004; `contract.md`, Onde ficam os frames).
- No repositório, escreve só na pasta da spec (`report.md` e `evidence/` da task).
