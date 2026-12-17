# Plano de 01-design

## Desenho

Tudo acontece no arquivo Figma `andaime-ai` (fileKey `8SjHWJkycDnfMhSkUfLpI2`), pelo MCP do Figma; nenhum arquivo do repositório muda.

| Página | O que muda |
|---|---|
| Componentes (`22:4`) | O componente da pessoa (o avatar com o email das telas de tarefas e de organização) passa a ter o nome em cima e o email embaixo, com as variantes "Sem nome" e "Conta excluída"; o Avatar passa a mostrar duas letras. As telas que já usam as instâncias mudam sozinhas. |
| Telas no computador (`22:5`) | Seção nova "Conta · área, cadastro e pessoas", com os frames 1440 do contrato. |
| Telas no celular (`22:6`) | Seção nova com o mesmo nome, com os frames 390 do contrato. |
| E-mails | Frame novo "Sua conta foi excluída", nas duas variantes do contrato, no molde dos frames "removido da organização" e "propriedade transferida"; e o frame do convite, só com o nome de quem convida. |

As telas com sessão partem do shell aprovado (seção "Shell · menu lateral, Início, 404 e erro"), com **Conta** aberto no menu da conta. A área da conta segue a área da organização da spec `004-organizacao-redesign` (seção "Organização"): o mesmo cabeçalho com avatar, título e abas, os cartões da Zona de perigo e os diálogos. As páginas de cadastro e login partem da seção "Autenticação".

Dados de exemplo, os dos cenários do `spec.md`: "Ana Souza", `ana@example.com` (avatar "AS"); a conta sem nome `ana.souza@example.com` (avatar "AN"); "Bia" sem nome, `bia@example.com` (avatar "BI"); "Eva", `eva@example.com`, do convite; as organizações "Acme" (bloqueia) e "Solo" (vai junto); as sessões "Chrome no Windows", há 5 minutos, e "Dispositivo desconhecido", há 2 dias. Para o caso mais largo: um nome de 100 caracteres cortado com reticências, um email longo e "Safari no iPhone" com "há 59 minutos".

## Passos

1. **Preparar.**
   - Carregar as skills `figma:figma-use`, obrigatória antes de todo `use_figma`, e `figma:figma-generate-design`; e `create_session` com o fileKey.
   - Ler o frame "Conventions" (`154:7`), as seções "Organização", "Shell · menu lateral, Início, 404 e erro" e "Autenticação" das duas páginas de telas, o componente da pessoa e a página E-mails, com `get_metadata` e `get_screenshot`.

   Ao fim: a grafia dos nomes dos frames está confirmada contra o contrato, e uma diferença vai para o retorno. O node id do componente da pessoa e dos frames de e-mail estão anotados.
2. **Versão nomeada.** Salvar no histórico do arquivo a versão "antes da fatia da conta" (`save_file_version`), antes de qualquer edição (`spec.md`, Limites). Ao fim: a versão existe, e o retorno traz o nome.
3. **Componentes.** Ajustar o componente da pessoa e o Avatar, com as variáveis da coleção Semantic. Conferir, por amostragem, que as telas de tarefas e de organização que usam o componente continuam inteiras. Ao fim: o retorno lista as variantes e os frames conferidos.
4. **Área da conta no computador.** Os frames `account-profile / *`, `account-security / *` e `account-danger / *` do contrato.
   - **Cabeçalho comum:** o avatar grande, o nome ou "Sem nome", o email e as abas como links, com a da página marcada.
   - **Perfil:** o campo e **Salvar**; o Email desabilitado com a nota; "Conta criada em"; o selo e o alerta de email não verificado; o badge "Administrador do sistema".
   - **Segurança:** o formulário da senha em cima, a lista das sessões embaixo, com "Esta sessão" no topo e **Encerrar as outras** acima da lista.
   - **Zona de perigo:** o cartão com o botão destrutivo; o alerta do bloqueio com os links; o diálogo com a Senha e a lista das organizações que vão junto.
   - O aviso sem JavaScript na Segurança.
5. **Fora da área no computador.** Os frames `register`, `register-invitation`, `login / account-deleted`, `home / named`, `user-menu / *`, `organization-members / names` e `organization-invitations / deleted-inviter`.
6. **Celular.** Os 5 frames 390 do contrato, com o shell do celular. As abas rolam na horizontal se não couberem, e cada sessão vira um item empilhado, com **Encerrar** embaixo.
7. **Tema escuro.** Os 3 frames escuros do contrato, como o "Conventions" manda montar o modo Dark.
8. **E-mails.** O frame "Sua conta foi excluída", nas duas variantes, com o assunto e o texto do `spec.md`, Premissas, Email "Sua conta foi excluída"; e o frame do convite, com "Ana Souza (ana@example.com)" no lugar do email de quem convida.
9. **Conferir antes de devolver.** Para cada frame do contrato, conferir que:
   - existe, com o nome do contrato;
   - usa instâncias, sem desanexar;
   - não tem cor nem espaço solto fora das variáveis;
   - os textos estão em pt-BR, com os termos do `docs/glossario.md`, e os rótulos dos cenários estão escritos igual;
   - o texto mais largo de cada célula cabe nela.

   Nenhum frame fica fora do contrato. Ao fim: o retorno traz a tabela frame → node id, que o orquestrador grava no `report.md`.

## Convenções

- Os nomes, as larguras, a montagem de página e o tema escuro seguem o frame "Conventions" (`154:7`) da página "Telas no computador" (`.mass-spec/context.md`, Descoberta, `discover` da spec `003-tarefas-redesign`).
- Os textos que o `spec.md` não muda são os de `docs/web/reference/paginas-de-conta.md`: o cadastro, o alerta de email não verificado e os avisos de hoje. As datas aparecem em `dd/mm/aaaa`.
- O erro de formulário aparece no campo e, quando é do servidor, no alerta do topo do formulário ou dentro do diálogo, nunca num toast (`docs/web/reference/componentes.md`, Erros de formulário).
- Fundamentos e Marca não mudam (`.mass-spec/002-redesign-saas/spec.md`, Premissas, Design no Figma).

## Ações ⚠️ previstas

Nenhuma.
