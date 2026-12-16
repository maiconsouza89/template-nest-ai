# Relatório de `01-design`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 2, commit `5d4898f3bcc417d05040acc5adcb78338b2f359a`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-41 | O design cobre os cenários e os estados | `evidence/figma/check_ca41_round02.py` sobre `evidence/figma/inventory-round-02.json`, a leitura do arquivo Figma pelo MCP; mais as capturas de cada quadro | atendido | `evidence/CA-41.md`: a execução 41, com saída 0, e as capturas das execuções 2 a 40 (rodada 01) e 42 a 44 (rodada 02) |

## Quadros

Os quadros ficam no arquivo Figma `andaime-ai` (fileKey `8SjHWJkycDnfMhSkUfLpI2`). As tasks do web e a `05-api-exclusao` abrem cada quadro pelo node id.

As Sections se chamam "Conta · área, cadastro e pessoas": `403:13466` em Telas no computador e `406:17303` em Telas no celular.

| Quadro | Node id | Cenários |
|---|---|---|
| `account-profile / default / 1440` | `403:13467` | CA-24 |
| `account-profile / no-name / 1440` | `404:10976` | CA-26, CA-27 (AN) |
| `account-profile / saved / 1440` | `404:11071` | CA-25 |
| `account-profile / invalid / 1440` | `404:11158` | Q15 |
| `account-profile / submitting / 1440` | `404:11274` | Q19 |
| `account-profile / unverified / 1440` | `404:11375` | Q-002 |
| `account-profile / system-admin / 1440` | `404:11490` | CA-28 |
| `account-security / default / 1440` | `405:11323` | CA-31, CA-33 |
| `account-security / changed / 1440` | `406:12367` | CA-31 |
| `account-security / wrong-password / 1440` | `406:12480` | CA-32 |
| `account-security / mismatch / 1440` | `406:12622` | Q4 |
| `account-security / only-this / 1440` | `406:12764` | CA-34 |
| `account-security / end-session / 1440` | `406:12899` | CA-34 |
| `account-security / end-others / 1440` | `406:12992` | CA-35 |
| `account-security / no-javascript / 1440` | `406:13073` | CA-39 |
| `account-danger / default / 1440` | `406:13413` | Zona de perigo sem bloqueio |
| `account-danger / blocked / 1440` | `406:13514` | CA-36 |
| `account-danger / confirm / 1440` | `406:13628` | CA-38 |
| `account-danger / confirm-orgs / 1440` | `406:13704` | CA-37 |
| `account-danger / wrong-password / 1440` | `406:13784` | CA-38 |
| `account-danger / blocked-in-dialog / 1440` | `406:13865` | o 409 dentro do diálogo |
| `register / default / 1440` | `406:14177` | CA-22 |
| `register / invalid / 1440` | `406:14215` | Q19 |
| `register-invitation / default / 1440` | `406:14268` | CA-23 |
| `login / account-deleted / 1440` | `406:14302` | CA-37 |
| `home / named / 1440` | `406:14346` | CA-25 |
| `user-menu / named / 1440` | `406:14409` | CA-24, CA-25 |
| `user-menu / no-name / 1440` | `406:14502` | CA-26 |
| `organization-members / names / 1440` | `406:14595` | CA-27, CA-29 |
| `organization-invitations / deleted-inviter / 1440` | `406:15504` | CA-30 |
| `account-profile / default / 390` | `406:17304` | celular |
| `account-security / default / 390` | `406:17359` | celular, CA-33 |
| `account-danger / default / 390` | `407:1731` | celular |
| `account-danger / confirm-orgs / 390` | `407:1839` | celular, CA-37 |
| `register / default / 390` | `407:2035` | celular, CA-22 |
| Componente `Person` (`state=named\|no-name\|deleted`) | `403:13465` | CA-27, CA-29, CA-30 |
| E-mail `account-deleted / default` | `331:179` | Q10, CA-41 |
| E-mail `account-deleted / with-organizations` | `408:133` | Q10, CA-41 |
| E-mail `organization-invitation` | `331:114` | Q14 |

O tema escuro não tem quadro próprio. Pelo "Conventions" (`154:7`), é o mesmo quadro com o modo Dark da coleção Semantic escolhido na página. As duas páginas de telas estão com ele.

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador na worktree, no commit `5d4898f`, com o código de saída de cada um gravado à parte:

| Check | Como rodou | Resultado |
|---|---|---|
| `pnpm lint` | também sem cache: `pnpm exec turbo run lint check-types lint:arch --force` (6 tasks, 0 em cache) e `pnpm exec prettier --check .` | 0 |
| `pnpm build` | `pnpm exec turbo run build --force`, depois de apagar `apps/web/.next` (2 tasks, 0 em cache) | 0 |
| `pnpm test` | também com `turbo run test --force`: API com 15 arquivos, web com 113 | 0 |
| `pnpm test:int` | 9 arquivos | 0 |
| `pnpm test:e2e` | `E2E_WEB_PORT=3921 E2E_FAKE_API_PORT=4921`: API com 7 arquivos e 222 testes, web com 354 testes Playwright | 0 |

A task não muda código. O diff `0c45684..5d4898f` só toca a pasta da task, e os checks confirmam que o repositório continua passando.

## Desvios do contrato ou do plano

Nenhum reprova. Vão para o gate do design:

- **Quadros `/ dark`:** os três do contrato não existem. O "Conventions" manda o tema escuro ser o mesmo quadro, com o modo Dark escolhido na página, e o contrato manda seguir o "Conventions".
- **`default` no nome:** os quadros das rotas mantêm `/ default /`, embora o "Conventions" diga que "o quadro da rota continua sem o estado". Uma razão para manter é não repetir o nome `register / 1440` da Section de Autenticação.
- **`Person` criado, não ajustado:** não havia componente da pessoa. O `Person` (`403:13465`) foi criado e só é usado nos dois quadros novos de organização. As telas de tarefas e de organização que já existiam continuam mostrando só o email. O Avatar não mudou, porque já tinha duas letras.
- **E-mail `account-deleted / default`:** o quadro `331:179` já existia e foi ajustado. Só o `408:133` é novo.

## Observações de convenção

- **Cenários com parte da tela sem quadro**, porque o contrato não os lista:
  - "Outras sessões encerradas" (CA-35);
  - "Informe o seu nome" no cadastro a convite (CA-23);
  - "Minha organização" no seletor depois do cadastro (CA-22);
  - os avatares de "Ana" e "Ana Maria Souza" (CA-27).
- **Sem JavaScript:** em `406:13073`, **Encerrar** e **Encerrar as outras** continuam na tela, como na Q-01-001 da fatia de organização.
- **Textos que o design criou sem fonte no repositório:**
  - "Senha", "Sessões ativas", "Último acesso há … · Iniciada em …" e o badge "Esta sessão";
  - "Corrija o campo para salvar o perfil" e "Corrija o campo para alterar a senha";
  - as descrições dos diálogos e do cartão de exclusão;
  - as frases do e-mail "Sua conta foi excluída".

  As tasks do web e a `05-api-exclusao` vão copiá-los dos quadros.
- **E-mails `member-removed` (`331:254`) e `ownership-transferred` (`331:214`):** ainda citam só "ana@example.com". A Premissa "Nome nos emails" e o contrato da `02-api-nome` pedem "Ana Souza (ana@example.com)", e o contrato desta task não os lista. Pela Lição "Texto de um quadro do Figma implementado antes do gate", decidir no gate se os quadros mudam ou se a diferença fica registrada.
- **Diálogo no celular** (`407:1839`): o overlay quase esconde a página na captura.
- **Nome longo:** o texto do nome de 98 caracteres tem um espaço no fim no Figma. Ele não aparece na tela, porque o texto é cortado.
- **Versão nomeada antes da edição:** o MCP do Figma não lê o histórico, então o verificador não confirmou. O implementador diz que salvou versões antes e depois de cada rodada.

## Pendências

- O gate do design: o usuário aprova os quadros no arquivo Figma antes da onda 2 (`breakdown.md`, Plano de integração), e decide os pontos de **Desvios** e de **Observações de convenção** acima.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

- **Rodada 01** (`62a9223`): não atendido.
  - O link "Acme" do `account-danger / blocked / 1440` era cortado pelo `SoleOwnerAlert`, com 52px fixos e `clipsContent`.
  - O `itemSpacing` do `fields` do `ChangePasswordForm` não estava ligado a variável nos 9 quadros da aba Segurança.
- **Rodada 02** (`5d4898f`): atendido.
  - O `SoleOwnerAlert` passou a abraçar o conteúdo e agora tem 80px, e "Acme" aparece sublinhado.
  - O espaço dos campos foi ligado a `spacing/5` nos 9 quadros.
  - Nada mais mudou no arquivo.
