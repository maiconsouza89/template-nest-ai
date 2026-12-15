# Plano de 01-design

## Desenho

Tudo acontece no arquivo Figma `andaime-ai` (fileKey `8SjHWJkycDnfMhSkUfLpI2`), pelo MCP do Figma; nenhum arquivo do repositório muda.

| Página | O que muda |
|---|---|
| Componentes (`22:4`) | Só se faltar: o diálogo comum (Dialog, com título, descrição, conteúdo e rodapé) e o menu "⋯" (Dropdown Menu com um botão de ícone como gatilho), no padrão das seções que já existem. O Alert Dialog, a Table, as Tabs, o Badge, o Avatar, o Select, o InputGroup e o Empty já existem e são usados como instância. |
| Telas no computador (`22:5`) | Seção nova "Organização · lista, criação, área e diálogos", com os frames 1440 do contrato. |
| Telas no celular (`22:6`) | Seção nova com o mesmo nome, com os frames 390 do contrato. |
| E-mails | Os frames "removido da organização" e "propriedade transferida", desenhados na spec `002-redesign-saas`: só os textos mudam, para os do `spec.md`, Premissas, E-mails. |

As telas com sessão partem do shell aprovado (seção "Shell · menu lateral, Início, 404 e erro") com **Organização** marcado no menu lateral, como as telas de tarefas da spec `003-tarefas-redesign` (seção "Tarefas"), que são a referência de tabela, busca, vazio, **Carregar mais**, Skeleton, lista de duas linhas no celular e Alert Dialog.

Dados de exemplo, os dos cenários do `spec.md`: organização "Acme" (avatar "AC") e "Beta"; membros "ana@example.com" (owner, você), "bia@example.com" (owner), "caio@example.com" (admin) e "duda@example.com" (member), desde 01/12/2026; convite para "eva@example.com", como "Membro", enviado por "ana@example.com", que vence em 22/12/2026. Uma linha com um email longo, para o caso mais largo da célula.

## Passos

1. **Preparar.**
   - Carregar as skills `figma:figma-use`, obrigatória antes de todo `use_figma`, e `figma:figma-generate-design`; e `create_session` com o fileKey.
   - Ler o frame "Conventions" (`154:7`), a seção "Tarefas" das duas páginas de telas, a seção do shell e a página E-mails, com `get_metadata` e `get_screenshot`.

   Ao fim: a grafia dos nomes dos frames está confirmada contra o contrato, e uma diferença vai para o retorno. Os node ids dos dois frames de e-mail estão anotados.
2. **Versão nomeada.** Salvar no histórico do arquivo a versão "antes da fatia de organização" (`save_file_version`), antes de qualquer edição (`spec.md`, Limites). Ao fim: a versão existe, e o retorno traz o nome.
3. **Componentes que faltam.** Conferir na página Componentes se o Dialog e o Dropdown Menu com gatilho de ícone existem; criar só o que faltar, com as variáveis da coleção Semantic. Ao fim: o retorno diz o que foi criado, ou "nenhum".
4. **Lista e criação no computador.** Os 10 frames de `organizations / *` e `new-organization / *` do contrato.
   - A tabela com Organização (o avatar de duas letras e o nome), Seu papel (badge) e Membros.
   - O badge "Ativa" na linha de "Acme".
   - O aviso "Acme foi excluída" em `deleted`.
5. **Área no computador.** Os frames `organization-* / *` e `organization / not-found` do contrato.
   - **Cabeçalho comum:** o avatar "AC", "Acme", o badge do papel e as abas como links, com a da página marcada.
   - **Aba Geral:** com o campo e **Salvar**, e só leitura para o `member`.
   - **Aba Membros:** busca à esquerda, **Convidar** à direita e a tabela com "(você)", o badge do papel, "Desde" e o menu "⋯".
   - **Aba Convites:** com "Convidado por".
   - **Aba Zona de perigo:** os três cartões, com o botão de excluir destrutivo.
   - Os estados `member`, `admin`, `search-empty`, `loading-more`, `empty` e `no-eligible`, e o aviso sem JavaScript.
6. **Diálogos no computador.** Os 11 frames `dialog-* / *` do contrato, sobre a aba de onde cada um abre.
   - O de excluir tem o campo do nome, e **Excluir** desabilitado no estado `empty`.
   - O de sair como único `owner` não tem **Sair**.
7. **Celular.** Os 8 frames 390 do contrato, com o shell do celular. As abas rolam na horizontal se não couberem, e a tabela de membros vira uma lista de duas linhas com o "⋯" à direita.
8. **Tema escuro.** Os 5 frames escuros do contrato, como o "Conventions" manda montar o modo Dark.
9. **E-mails.** Nos dois frames da página E-mails, trocar o assunto e os textos pelos do `spec.md`, Premissas, E-mails, e o botão do link da transferência, sem mudar o layout.
10. **Conferir antes de devolver.** Para cada frame do contrato, conferir que:
    - existe, com o nome do contrato;
    - usa instâncias, sem desanexar;
    - não tem cor nem espaço solto fora das variáveis;
    - os textos estão em pt-BR, com os termos do `docs/glossario.md`, e os rótulos dos cenários estão escritos igual;
    - o texto mais largo de cada célula cabe nela.

    Nenhum frame fica fora do contrato. Ao fim: o retorno traz a tabela frame → node id, que o orquestrador grava no `report.md`.

## Convenções

- Os nomes, as larguras, a montagem de página e o tema escuro seguem o frame "Conventions" (`154:7`) da página "Telas no computador" (`.mass-spec/context.md`, Descoberta, `discover` da spec `003-tarefas-redesign`).
- Os papéis aparecem como "Proprietário", "Administrador" e "Membro" em badges e no Select; nas frases, em minúsculas, como hoje (`docs/glossario.md`, Papel na organização; `docs/web/reference/organizacoes.md`). As datas aparecem em `dd/mm/aaaa`.
- Os textos que o `spec.md` não muda são os de `docs/web/reference/organizacoes.md`: as confirmações, os avisos e as mensagens de erro.
- O erro de formulário aparece no alerta do topo e nos campos, nunca num toast (`docs/web/reference/componentes.md`, Erros de formulário). Nos diálogos, o alerta fica dentro do diálogo (`spec.md`, Área da organização no web).
- Fundamentos e Marca não mudam (`.mass-spec/002-redesign-saas/spec.md`, Premissas, Design no Figma).

## Ações ⚠️ previstas

Nenhuma.
