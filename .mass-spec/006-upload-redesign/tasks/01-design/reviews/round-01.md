# Rodada 01 de 01-design

## Veredito

- CA-48: atendido

## Achados

Nenhum que reprove. Os pontos que vale levar ao gate da onda 2 estão em Observações de convenção. O primeiro deles, o ícone de sucesso nos alertas de erro, convém corrigir antes de o web seguir os quadros.

### Como conferi

Li o arquivo `andaime-ai` (`8SjHWJkycDnfMhSkUfLpI2`) pelo MCP do Figma, só para ler (`use_figma` e `get_screenshot`), em 2026-12-17. Não escrevi nada no arquivo. O que li está em `evidence/figma/inventory.json`:

- de cada quadro: os textos visíveis, as instâncias e as variantes, os nós desanexados, os modos fixados, os valores fora das variáveis, as imagens e os textos cortados;
- o conteúdo dos blocos de envio e dos diálogos de recorte, com as instâncias aninhadas;
- os componentes;
- os nós criados nesta fatia em cada página.

A conferência é o `evidence/figma/check_ca48.py`, que compara o inventário com o `spec.md` (CA-30 a CA-47 e Premissas, Design no Figma), com o `contract.md` e com o "Conventions" (`154:7`). Antes de confiar no script, rodei-o contra duas cópias do inventário com defeitos plantados:

- um quadro a menos;
- um valor solto;
- a moldura do logo redonda;
- "Remover" no `member`;
- "Salvar" no lugar de "Salvando…";
- um nó novo na Fundamentos.

O script acusou cada um deles e saiu com 1. Com o inventário verdadeiro, saiu com 0: é a execução 1 de `evidence/CA-48.md`. As execuções 2 a 26 são as capturas dos 23 quadros e de dois componentes, todas no tema Escuro, que é o modo da página.

### O que passou

- **Contrato:** 19 quadros de 1440 e 4 de 390, nem mais nem menos, nas Sections "Upload · foto da conta e logo da organização":
  - `426:14566`, em Telas no computador;
  - `426:19922`, em Telas no celular.

  Cada quadro tem 1440 × 900 (390 × 844) ou mais de altura. Nenhum tem nó desanexado nem modo fixado. Fora das instâncias, nenhum tem cor, respiro, espaço, raio ou texto solto. Nenhum texto passa da borda do quadro nem de um ancestral que corta.
- **Componentes:**
  - O Avatar (`104:266`) tem 12 variantes: `size` default, sm e lg × `image` false e true × `shape` circle e square.
  - O componente novo ImageCropper (`426:1472`) tem as variantes `shape=circle` e `shape=square`. Cada uma tem a área com o quadriculado, a imagem, o véu, a moldura (elipse ou retângulo de 260px) e o zoom com o Slider novo (`426:1427`).
- **Cenários:**

  | Cenário | Quadros | O que o quadro mostra |
  |---|---|---|
  | CA-30 | `426:14567`, `426:14783`, `426:14659`, `426:17624` | "Enviar foto", o diálogo de recorte, "Foto salva" e a foto no bloco, no cabeçalho e no menu da conta |
  | CA-31 | `426:14964`, `426:16231` | "Salvando…" no botão em `state=loading` |
  | CA-32 | `426:14659`, `426:19923` | "Trocar foto", "Remover" e a nota, sem "Enviar foto" |
  | CA-33 | `426:15425` | "Foto removida" e "AS", sem "Remover" |
  | CA-34 | `426:15332` | a mensagem do navegador no bloco, com o `ImageUpload` em `state=invalid` e sem diálogo |
  | CA-35 | `426:15147` | a mensagem do 422 no `FormAlert` destructive, com o diálogo aberto |
  | CA-36 | `426:16421` | a mensagem do 503, igual ao CA-35 |
  | CA-37 | `426:15524` | o aviso no lugar dos botões e da nota |
  | CA-38 | `426:14783`, `426:20000` | a foto de 300 × 300 em FILL cobrindo a moldura redonda de 260 |
  | CA-39 | `426:16043`, `426:20203` | o logo de 260 × 65 em FIT, inteiro na moldura quadrada de 260, sobre o quadriculado, que continua visível no escuro |
  | CA-40 | `426:15818`, `426:15922`, `426:17624` | "Enviar logo", "Logo salvo" e o logo no cabeçalho e no seletor |
  | CA-41 | `426:16617` | "Logo removido" e as iniciais no cabeçalho |
  | CA-42 | `426:16727` | o bloco só com o logo, sem botões nem nota |
  | CA-43 | `426:15613` | a frase do JavaScript no lugar dos botões, com o formulário do Nome |
  | CA-44 e CA-45 | `426:16813`, `426:17687` | Ana com foto e Bia com "BI"; a Acme com o logo na lista |

  CA-46 e CA-47 não mostram tela própria: o texto alternativo e o axe são do web.
- **Premissas, Design no Figma:**
  - os estados do Perfil e da Geral listados ali;
  - as amostras;
  - no celular, o padrão de cada aba e os dois diálogos de recorte;
  - o tema Dark de todos, pelo modo da página.

  A foto de exemplo é uma ilustração, sem pessoa real reconhecível.
- **Limites:**
  - Capa, Marca, Fundamentos, E-mails e Arquivo não têm nó com id de prefixo 409 ou mais.
  - Nas páginas de telas, os 610 e os 91 nós novos estão todos dentro das Sections Upload.
  - Na Componentes, os nós novos estão só no Avatar e no ImageUpload (prefixo 424) e no Slider e no ImageCropper (prefixo 426).
  - O commit `2d2bdfb` é vazio (`git diff 2c73922 2d2bdfb` não mostra nada), então nenhum arquivo nem teste do repositório mudou.
  - O plano não prevê ação ⚠️, e não houve nenhuma.
- **Checks**, rodados por mim na worktree, no commit `2d2bdfb`, depois de `pnpm install --frozen-lockfile`:
  - `pnpm lint`: 0, com 6 tasks e 0 em cache.
  - `pnpm build`: 0, com 2 tasks e 0 em cache.
  - `pnpm test`: 0. Na web, 132 arquivos e 950 testes.
  - `pnpm test:int`: 0, com 9 arquivos e 101 testes.
  - `pnpm test:e2e`, com `E2E_WEB_PORT=3961 E2E_FAKE_API_PORT=4961` e as portas conferidas livres antes: 0. Na API, 10 arquivos e 272 testes; na web, 421 testes do Playwright.

    Na primeira vez, o e2e da web falhou sem rodar nenhum teste, porque faltava o navegador do Playwright da versão instalada (`chromium_headless_shell-1259`). Instalei-o como manda `docs/web/reference/testes.md` (`pnpm --filter web exec playwright install --only-shell chromium`) e rodei de novo. O problema era do ambiente, não do código.

## Observações de convenção

1. **Ícone de sucesso nos alertas de erro.** Em `account-profile / dialog-error / 1440` (`426:15147`) e `organization-general / dialog-error / 1440` (`426:16421`), o `FormAlert` destructive mostra a camada `icon-wrap` com o `Icon/circle-check`. É o ✓ de sucesso, ao lado de uma mensagem de erro (capturas nas execuções 6 e 15).

   Os `FormAlert` dos quadros aprovados não mostram ícone. É assim em `account-profile / invalid / 1440` (`404:11231`) e no `dialog-invite / error / 1440`. O `apps/web/src/components/form/form-alert.tsx` também não tem ícone. Nenhuma regra escrita fala do ícone, então isto não reprova. Mas o web segue os quadros, então vale esconder o `icon-wrap` nas duas instâncias antes do gate, ou avisar as tasks do web para seguir o `form-alert.tsx`.
2. **"Cancelar" desabilitado ao salvar.** Nos dois quadros `saving` (`426:14964`, `426:16231`), além de "Salvando…", o **Cancelar** fica `state=disabled`. O `spec.md` (CA-31, Envio no web) só fala do Salvar. É comportamento novo, para você decidir no gate.
3. **Textos sem fonte no `spec.md`:** os títulos dos diálogos, "Recortar a foto" e "Recortar o logo". O implementador já os apontou.
4. **Grafia dos nomes.** Dois nomes seguem o "Conventions", que o contrato manda seguir:
   - `shell / with-images / 1440` é `home / with-images / 1440`, porque a rota `/` com sessão é a `home`;
   - `organizations-list / with-logo / 1440` é `organizations / with-logo / 1440`.
5. **Tema escuro.** Os três quadros `/ dark` do contrato não existem como quadros. O "Conventions" manda o modo Dark da coleção Semantic na página, sem quadro duplicado, e as duas páginas estão nesse modo, como na 004 e na 005.

   Por isso as capturas saíram todas no tema Escuro. Não fiz captura no Claro, porque ela pediria fixar um modo no quadro, e o verificador só lê o arquivo.
6. **Desvios do plano que não reprovam** (o plano lista só três convenções, e nenhuma é esta):
   - No celular, o bloco fica lado a lado, e não empilhado (passo 7). Ele cabe: o bloco mais largo, "Trocar logo" e "Remover", tem 315px numa coluna de 342px.
   - **Cancelar** e **Salvar** ficam no `dialog-footer` do Dialog, e não dentro do ImageCropper. A descrição do componente diz isso.
   - O bloco é o componente `ImageUpload` (`328:1224`), que já existia e ganhou os textos do `spec.md` e os estados `invalid`, `unverified`, `no-javascript` e `read-only`. O contrato lista só o Avatar e o Recorte de imagem como componentes. O `ImageUpload` ajustado é uma peça a mais que o web vai ler.
   - O caso mais largo do passo 9 não foi desenhado:
     - o nome de 100 caracteres no cabeçalho com o avatar grande;
     - as mensagens de erro no diálogo a 390. O celular não tem quadro de erro, o que o contrato também não pede.

     As mensagens cabem a 1440, e o nome longo da aba Membros continua cortado com reticências.
7. **Dados herdados dos quadros de origem**, sem regra que reprove:
   - Nas abas da organização (`426:15818` a `426:16617`) e na lista de organizações (`426:17687`), o menu da conta mostra "A" e só o email, sem o nome. Os quadros vêm da 004. Nos quadros da conta e na `home`, o menu mostra "Ana Souza".
   - No `unverified` (`426:15524`), a conta é Ana (`ana@example.com`), e não Bia, como no CA-37. Ao lado do selo "Email não verificado", o email do cabeçalho quebra em duas linhas ("ana@example." / "com"), como já acontece no quadro aprovado `404:11375`.
8. **Aviso no celular.** Em `account-profile / with-photo / 390` (`426:19923`), o aviso "Foto salva" fica mais alto que o texto, com uma faixa vazia embaixo (execução 21). Os quadros de 1440 não têm isso.
9. **Versão nomeada.** O implementador diz que salvou "antes da fatia de upload". O MCP do Figma não lê o histórico de versões, então não pude confirmar.
