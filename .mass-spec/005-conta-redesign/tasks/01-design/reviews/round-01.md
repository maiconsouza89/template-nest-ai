# Rodada 01 de 01-design

## Veredito

- CA-41: não atendido

## Achados

### 1. O link "Acme" do CA-36 não aparece no quadro da Zona de perigo bloqueada (itens 1 e 4: cobertura do cenário e contrato)

- **Esperado:** o CA-36 diz que "o cartão 'Excluir conta' mostra 'Você é o único proprietário destas organizações. Transfira a propriedade ou exclua cada uma antes de excluir a sua conta.' e o link 'Acme', que leva a '/organizations/<id>/danger'". O `contract.md` pede, para `account-danger / blocked / 1440`, "o alerta do único proprietário com o link 'Acme', 'Excluir conta' desabilitado".
- **Observado:** no quadro `account-danger / blocked / 1440` (`406:13514`), o texto "Acme" existe: é a `description` do `SoleOwnerAlert`, sublinhada e na cor `destructive`. Só que não aparece. O `SoleOwnerAlert` tem 52px de altura e `clipsContent`. O `content` dentro dele tem 62px, e "Acme" fica em y=42..62, 19px abaixo da borda do alerta. O `absoluteRenderBounds` do texto é nulo, e na captura o alerta só mostra a frase. O texto e o botão desabilitado (`DeleteButton{variant=destructive,size=sm,state=disabled}`) estão certos. No diálogo `account-danger / blocked-in-dialog / 1440` (`406:13865`), o mesmo alerta tem 100px, e "Acme" aparece.
- **Evidência:** `evidence/CA-41.md`, execução 1 (`check_ca41.py`, saída 1): `FAIL CA-36: o cartão com o alerta do único proprietário, o link 'Acme' visível e 'Excluir conta' desabilitado (406:13514)` e `FAIL nenhum texto passa da borda do quadro nem de um ancestral que corta (account-danger / blocked / 1440 (406:13514): 'Acme' cortado)`. A captura é a execução 2 (`evidence/CA-41-02-406-13514.png`).
- **Para corrigir:** no `SoleOwnerAlert` de `406:13514`, deixar a altura abraçar o conteúdo (vertical `HUG`, como no diálogo) ou tirar a altura fixa de 52px. Depois, conferir que "Acme" aparece abaixo da frase e que o cartão cresce junto.

### 2. O espaço entre os campos da troca de senha não usa variável (item 6: convenção da área)

- **Esperado:** a convenção "design no Figma" do `.mass-spec/context.md` (Convenções) manda o verificador conferir "as convenções do frame 'Conventions' (… variáveis para cores e espaços)". O "Conventions" (`154:7`), Montagem e página, pede que os quadros tenham "o preenchimento, o respiro e o espaço ligados a Tokens". O `plan.md`, passo 9, pede "não tem cor nem espaço solto fora das variáveis".
- **Observado:** o quadro `fields` dentro de `ChangePasswordForm` tem `itemSpacing` 20 sem variável em todos os quadros da aba Segurança: os 8 de 1440 (`405:11323`, onde o nó é `405:11421`; `406:12367`, `406:12480`, `406:12622`, `406:12764`, `406:12899`, `406:12992` e `406:13073`) e o de 390 (`406:17359`, nó `406:17399`). O mesmo `fields` do `ProfileForm` (`404:11175`) tem os mesmos 20px, mas ligados a `spacing/5` (`VariableID:25:8`). Nenhum outro quadro tem cor, respiro, espaço, raio ou texto solto.
- **Evidência:** `evidence/CA-41.md`, execução 1: nove linhas `FAIL Conventions: account-security / … sem cor, espaço, respiro, raio ou texto fora das variáveis e estilos (fields(…):itemSpacing=20)`.
- **Para corrigir:** ligar o `itemSpacing` do `fields` do `ChangePasswordForm` à variável `spacing/5` nos nove quadros.

Pela regra do briefing, a falha do item 4 (achado 1) e a do item 6 (achado 2) tornam o CA-41 "não atendido".

### O que passou

Conferido pelo `evidence/figma/check_ca41.py` sobre o `evidence/figma/inventory.json`. O inventário é uma leitura do arquivo Figma pelo MCP, só leitura, feita por mim nesta rodada. A conferência é a execução 1, com 11 falhas: as do achado 1 (2) e as do achado 2 (9). As outras conferências passaram. Também olhei as 39 capturas (execuções 2 a 40), todas no tema Escuro (Observação 2).

| Cenário | Quadro no computador (node id) | No celular |
|---|---|---|
| CA-22 | `register / default / 1440` (`406:14177`): Nome, Email e Senha, sem "Nome da organização" | `register / default / 390` (`407:2035`) |
| CA-23 | `register-invitation / default / 1440` (`406:14268`): Nome e Senha, "eva@example.com" fixo com "O email do convite." | — |
| CA-24 | `account-profile / default / 1440` (`403:13467`): "AS", "Ana Souza", "ana@example.com", abas com Perfil marcada; `user-menu / named / 1440` (`406:14409`) | `account-profile / default / 390` (`406:17304`) |
| CA-25 | `account-profile / saved / 1440` (`404:11071`), "Perfil salvo"; `home / named / 1440` (`406:14346`), "Olá, Ana!" com o email embaixo | — |
| CA-26 | `account-profile / no-name / 1440` (`404:10976`): "Sem nome" em cinza, "AN", Nome vazio, **Salvar** desabilitado; `user-menu / no-name / 1440` (`406:14502`), com "Olá!" | — |
| CA-27 | Person (`403:13465`) e as linhas de `406:14595` e `406:15504`: "AS", "AN" (sem nome, ana.souza@), "BI" (sem nome, bia@), "MN" (nome longo) | — |
| CA-28 | `account-profile / system-admin / 1440` (`404:11490`): badge "Administrador do sistema"; o padrão sem papel | — |
| CA-29 | `organization-members / names / 1440` (`406:14595`): Ana Souza e ana@example.com; "Sem nome" e bia@example.com | — |
| CA-30 | `organization-invitations / deleted-inviter / 1440` (`406:15504`): "Conta excluída", sem email, em "Convidado por" | — |
| CA-31 | `account-security / default / 1440` (`405:11323`) e `account-security / changed / 1440` (`406:12367`) | `account-security / default / 390` (`406:17359`) |
| CA-32 | `account-security / wrong-password / 1440` (`406:12480`) | — |
| CA-33 | `account-security / default / 1440` (`405:11323`): "Esta sessão" sem botão no topo; "Chrome no Windows", "há 5 minutos" e **Encerrar** na segunda linha | `406:17359`: itens empilhados, **Encerrar** embaixo |
| CA-34 | `account-security / end-session / 1440` (`406:12899`) e `account-security / only-this / 1440` (`406:12764`) | — |
| CA-35 | `account-security / end-others / 1440` (`406:12992`) (Observação 4) | — |
| CA-36 | `account-danger / blocked / 1440` (`406:13514`): **sem o link "Acme"** (achado 1) | — |
| CA-37 | `account-danger / confirm-orgs / 1440` (`406:13704`) e `login / account-deleted / 1440` (`406:14302`) | `account-danger / confirm-orgs / 390` (`407:1839`) |
| CA-38 | `account-danger / confirm / 1440` (`406:13628`) e `account-danger / wrong-password / 1440` (`406:13784`) | — |
| CA-39 | `account-security / no-javascript / 1440` (`406:13073`): o formulário, as duas sessões e o aviso | — |
| CA-40 | não é tela: é o axe do web (Observação 8) | — |

- **Contrato:** há 30 quadros de 1440 e 5 de 390, nem mais nem menos. Os três `… / 1440 / dark` do contrato não existem, pela regra do "Conventions" (Observação 1). Também estão no arquivo: `account-danger / blocked-in-dialog / 1440` (`406:13865`), com o 409 dentro do diálogo e "Acme" visível; `account-profile / invalid / 1440` (`404:11158`); `account-profile / submitting / 1440` (`404:11274`); `account-profile / unverified / 1440` (`404:11375`), com o selo e **Reenviar**; `account-security / mismatch / 1440` (`406:12622`); `account-danger / default / 1440` (`406:13413`); `register / invalid / 1440` (`406:14215`); e `account-danger / default / 390` (`407:1731`). Os e-mails são `account-deleted / default` (`331:179`), `account-deleted / with-organizations` (`408:133`) e `organization-invitation` (`331:114`), com "Ana Souza (ana@example.com) convidou você para entrar na organização Acme como membro.".
- **Email "Sua conta foi excluída":** o título, que é o assunto, como nos outros e-mails do arquivo, é "Sua conta foi excluída". O texto diz "A conta e os dados dela foram apagados.". A variante com organizações lista "Solo".
- **Estados da Q19 (spec 002):**
  - Formulários do Perfil, da senha e do cadastro: padrão, inválido, com o `FormAlert` e o erro no campo, enviando e erro do servidor (422 no campo).
  - Área: avisos de sucesso, sem nome, email não verificado, administrador e só esta sessão.
  - Diálogos: padrão, erro dentro dele e bloqueado.
  - No celular: o padrão das três abas, do cadastro e do diálogo de exclusão. As sessões viram itens empilhados, sem tabela. O diálogo segue o `stacked`, com as ações empilhadas e a principal em cima.
- **Conventions:** nenhum nó tem `detachedInfo`, e nenhum quadro fixa modo. As larguras são 1440 e 390, e as alturas mínimas, 900 e 844. As Sections novas ficam abaixo das existentes, com o preenchimento ligado a variável. Fora o achado 2, nada fica solto fora das variáveis e dos estilos.
- **Texto mais largo:** o nome de 98 caracteres "Mariana Albuquerque … Lacerda Netto" e os emails `mariana.albuquerque.figueiredo@consultoria-exemplo.com.br` e `roberta.vasconcelos.nogueira@consultoria-exemplo.com.br` aparecem cortados com reticências. "Dispositivo desconhecido", "Safari no iPhone" e "há 59 minutos" cabem no computador e no celular. Fora o "Acme" do achado 1, nenhum texto passa da borda do quadro nem de um ancestral que corta.
- **Limites:**
  - O diff `0c45684..62a9223` só toca `.mass-spec/005-conta-redesign/tasks/01-design/`: o briefing de implementação e o `state.json`. Nenhum arquivo do repositório nem teste mudou.
  - O plano não prevê ação ⚠️, e não houve nenhuma.
  - Marca, Fundamentos e Arquivo não têm nó criado nesta fatia, nenhum com id a partir de `400:`. As outras Sections das duas páginas de telas também não.
  - Na Componentes, o único nó novo é o quadro `Person` (`403:13429`), com o conjunto `403:13465`. Na E-mails, o único quadro novo é `408:133`.
- **Checks**, rodados por mim na worktree, no commit `62a9223`, todos com saída 0:
  - `pnpm lint`, sem cache, como `pnpm exec turbo run lint check-types lint:arch --force` (6 tasks, 0 em cache), mais `pnpm exec prettier --check .`.
  - `pnpm build`, como `pnpm exec turbo run build --force`, depois de apagar `apps/web/.next`.
  - `pnpm test`, com `--force`: API com 15 arquivos e 135 testes, web com 113 arquivos e 836 testes.
  - `pnpm test:int`: 9 arquivos e 88 testes.
  - `pnpm test:e2e`, com `E2E_WEB_PORT=3921 E2E_FAKE_API_PORT=4921`, porque há outras worktrees da onda rodando: API com 7 arquivos e 222 testes, web com 354 testes Playwright. Só o `web:build` veio do cache, e era o build forçado logo antes, no mesmo commit.

## Observações de convenção

1. **Nomes com `default` e sem os quadros escuros.** O "Conventions" (`154:7`) diz que "o quadro da rota continua sem o estado" e que o tema escuro é "o mesmo quadro, com o modo Dark da coleção Semantic escolhido na página, sem quadro duplicado". O contrato diz que vale a grafia do "Conventions". Os três quadros `/ dark` não existem, como manda o "Conventions". Já os quadros das rotas mantêm `/ default /`: `account-profile / default / 1440`, `register / default / 1440`, `register-invitation / default / 1440` etc. Na fatia da organização, o quadro da rota saiu sem `default`. O implementador avisou os dois desvios. A regra escrita no repositório (`.mass-spec/context.md`) fala só em `página / estado / 1440`, então não reprovo. O `report.md` deve registrar a grafia usada, e vale o usuário escolher no gate. Uma razão para manter `default` em `register / default / 1440` é não repetir o nome do quadro `register / 1440` da Section de Autenticação.
2. **Páginas no modo Dark.** As páginas Telas no computador e Telas no celular estão com o modo Dark da coleção Semantic (`VariableCollectionId:24:2` = `24:1`), e as capturas saíram no escuro. Não fiz capturas no Claro para não editar o arquivo. Os e-mails fixam um modo, como os e-mails que já existiam.
3. **Person criado, não ajustado.** O `task.md` supunha um componente da pessoa que "já existe". Não havia: as telas de tarefas e de organização usam Avatar e textos soltos. O implementador criou o conjunto `Person` (`403:13465`), com `state=named|no-name|deleted`. Ele só é usado nos dois quadros novos de organização, com 20 e 5 instâncias. As telas de tarefas e de organização que já existiam continuam mostrando só o email, e o cabeçalho da conta e o menu da conta usam o Avatar e o `UserMenu`, não o Person. O Avatar não mudou, porque já tinha duas letras ("AB").
4. **Cenários com parte da tela sem quadro, porque o contrato não os lista:**
   - CA-35: o aviso "Outras sessões encerradas". O `only-this` mostra "Sessão encerrada", do CA-34.
   - CA-23: "Informe o seu nome" no cadastro a convite. Há só o `register / invalid`, do cadastro normal.
   - CA-22: o seletor com "Minha organização" depois do cadastro.
   - CA-27: as pessoas "Ana" (AN) e "Ana Maria Souza" (AS). O "Ana Maria Souza" aparece só no campo do `submitting`.

   Não contei nada disso contra a task. Se o usuário quiser os quadros, é mudança de contrato.
5. **Sem JavaScript, os botões continuam.** Em `406:13073`, **Encerrar as outras** e **Encerrar** aparecem, embora precisem de JavaScript. É a mesma escolha da Q-01-001 da fatia de organização, e vale o usuário confirmar no gate.
6. **Textos sem fonte no repositório**, que as tasks do web e a `05-api-exclusao` vão copiar. O implementador listou parte deles. Vale o usuário confirmar no gate:
   - "Senha" (título da seção), "Sessões ativas", "Último acesso há … · Iniciada em …" e "Esta sessão" como badge à direita;
   - "Corrija o campo para salvar o perfil" e "Corrija o campo para alterar a senha";
   - "O Chrome no Windows volta para o login na próxima página que abrir." e "Os outros navegadores voltam para o login na próxima página que abrirem. Esta sessão continua.";
   - "Apaga a sua conta e os dados dela para sempre. Não dá para desfazer." e "A sua conta e os dados dela serão apagados para sempre. Não dá para desfazer.";
   - no e-mail, "A sua conta foi excluída em 13/12/2026 15:42 (UTC).", "Você pode criar uma conta nova com este email quando quiser." e "Se não foi você quem excluiu a conta, alguém entrou nela com a sua senha. …".
7. **Os e-mails "removido" e "propriedade transferida" não mudaram.** Pela Premissa "Nome nos emails" e pelo contrato da `02-api-nome` ("Pessoa citada num email"), os dois passam a citar "Ana Souza (ana@example.com)". Os quadros `member-removed` (`331:254`) e `ownership-transferred` (`331:214`) ainda dizem "ana@example.com removeu você…" e "ana@example.com passou a você…". O contrato desta task só pede o convite, então não reprovo. Mas, pela Lição "Texto de um quadro do Figma implementado antes do gate", a `02-api-nome` vai ficar diferente desses quadros. Vale atualizar os dois ou registrar a diferença no gate.
8. **CA-40 (acessibilidade)** é o axe no web. No design, Fundamentos não mudou, e os pares de texto da coleção Semantic são os conferidos na 004: pelo menos 5,6 no Claro e 4,93 no Escuro. "Sem nome" usa `muted-foreground`, o par mais baixo.
9. **O diálogo no celular** (`407:1839`) cobre a página com o overlay a ponto de ela não aparecer na captura. No computador, a página aparece escurecida.
10. **Versão nomeada antes da edição.** O MCP do Figma não lê o histórico de versões. O retorno do implementador diz que salvou versões antes e depois, mas não pude confirmar.
11. **Teste do cenário.** A task é só de Figma, então não há teste no repositório. O teste do CA-41 é o `evidence/figma/check_ca41.py` sobre o inventário lido do arquivo, mais as capturas.
