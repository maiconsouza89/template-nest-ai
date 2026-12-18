# Plano de 01-design

## Desenho

Tudo acontece no arquivo Figma `andaime-ai` (fileKey `8SjHWJkycDnfMhSkUfLpI2`), pelo MCP do Figma; nenhum arquivo do repositório muda fora da pasta da spec.

| Página | O que muda |
|---|---|
| Componentes (`22:4`) | O Avatar ganha a variante com imagem, nos tamanhos que existem, redonda para a conta e quadrada arredondada para a organização; o `Person` (`403:13465`) passa a aceitar o Avatar com imagem. Componente novo **Image Cropper** ("Recorte de imagem"): a área com o fundo quadriculado, a moldura redonda ou quadrada (propriedade `shape`), o controle de zoom (um Slider; se a página não tem, entra com o estilo dos campos) e os botões **Cancelar** e **Salvar**, dentro do Dialog (`123:387`). |
| Telas no computador (`22:5`) | Seção nova "Upload · foto da conta e logo da organização", com os frames 1440 do contrato. |
| Telas no celular (`22:6`) | Seção nova com o mesmo nome, com os frames 390 do contrato. |

Os frames partem dos aprovados: a aba Perfil de `account-profile / default / 1440` (`403:13467`) e `/ 390` (`406:17304`), da seção "Conta · área, cadastro e pessoas"; a aba Geral de `organization-general / owner / 1440` (`385:8255`), `/ member / 1440` (`385:8467`) e `/ owner / 390` (`387:12150`), da seção "Organização · lista, criação, área e diálogos" (`384:4071`). O bloco da imagem entra acima do campo Nome, sem mudar o resto da aba.

Dados de exemplo, os dos cenários do `spec.md`: "Ana Souza", `ana@example.com` (avatar "AS", e uma foto de rosto de banco de imagens livre ou gerada, sem pessoa real reconhecível); "Bia" sem foto; a organização "Acme", com um logo largo (um wordmark de 4:1, opaco) para o recorte do logo e o mesmo logo encaixado no avatar quadrado. Para o caso mais largo: o nome de 100 caracteres no cabeçalho com o avatar grande, e as mensagens de erro inteiras no diálogo a 390.

## Passos

1. **Preparar.**
   - Carregar as skills `figma:figma-use`, obrigatória antes de todo `use_figma`, e `figma:figma-generate-design`; `create_session` com o fileKey.
   - Ler o frame "Conventions" (`154:7`), as duas seções de origem, o Avatar, o `Person` e o Dialog, com `get_metadata` e `get_screenshot`.

   Ao fim: a grafia dos nomes dos frames está confirmada contra o contrato, inclusive a dos frames Dark (nas specs 004 e 005, o "Conventions" pedia o modo Dark da coleção Semantic na página, sem frame duplicado: vale a dele, e a diferença vai para o retorno).
2. **Versão nomeada.** Salvar no histórico do arquivo a versão "antes da fatia de upload" (`save_file_version`), antes de qualquer edição. Ao fim: a versão existe, e o retorno traz o nome.
3. **Componentes.** A variante com imagem do Avatar e o Image Cropper, com as variáveis da coleção Semantic. Conferir, por amostragem, que as telas que usam o Avatar continuam inteiras. Ao fim: o retorno lista as variantes e os frames conferidos.
4. **Aba Perfil no computador.** Os nove frames `account-profile / *` do contrato. O bloco: o avatar grande, os botões ao lado ("Enviar foto", ou "Trocar foto" e "Remover"), a nota embaixo; o erro do navegador (CA-34) embaixo da nota, no estilo do erro de campo; o aviso sem verificação (CA-37) no lugar dos botões; a frase sem JavaScript (CA-43) no lugar dos botões. O diálogo de recorte da foto com a moldura redonda, e "Salvando…" desabilitado no frame `saving`.
5. **Aba Geral no computador.** Os sete frames `organization-general / *` do contrato, com o mesmo bloco, a moldura quadrada e o logo largo inteiro sobre o quadriculado no `crop-logo`; o `member` sem botões e sem a nota.
6. **Amostras.** `organization-members / with-photos / 1440`, `shell / with-images / 1440` e `organizations-list / with-logo / 1440`, a partir dos frames aprovados dessas telas, com a foto de Ana, as iniciais de Bia e o logo da Acme.
7. **Celular.** Os quatro frames 390: o bloco empilhado (avatar em cima, botões embaixo, em largura cheia se não couberem lado a lado) e o diálogo de recorte ocupando a largura, com o zoom e os botões embaixo.
8. **Tema escuro.** Os três frames Dark do contrato, como o "Conventions" manda montar o modo Dark; o quadriculado tem de continuar visível no escuro.
9. **Conferir antes de devolver.** Para cada frame do contrato, conferir que:
   - existe, com o nome do contrato ou a grafia do "Conventions";
   - usa instâncias, sem desanexar;
   - não tem cor nem espaço solto fora das variáveis;
   - os textos estão em pt-BR, iguais aos do `spec.md` (Envio no web), com os termos do `docs/glossario.md`;
   - o texto mais largo cabe (Lições, "Desenhar e conferir o caso mais largo de cada célula").

   Nenhum frame fica fora do contrato. Ao fim: o retorno traz a tabela frame → node id → cenários, que o orquestrador grava no `report.md`.

## Convenções

- Os nomes, as larguras, a montagem de página e o tema escuro seguem o frame "Conventions" (`154:7`) (`.mass-spec/context.md`, Convenções, "design no Figma").
- O erro do servidor aparece dentro do diálogo, que continua aberto, nunca num toast; o aviso de sucesso é o alerta no topo da aba (`docs/web/reference/componentes.md`, Erros de formulário; `docs/web/reference/organizacoes.md`, Avisos da página).
- Fundamentos, Marca e E-mails não mudam (`spec.md`, Premissas, Design no Figma).

## Ações ⚠️ previstas

Nenhuma.
