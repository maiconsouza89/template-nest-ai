# Rodada 02 de 01-design

## Veredito

- CA-41: atendido

## Achados

Nenhum. Os dois achados da rodada 01 foram corrigidos no arquivo Figma, e nada mais mudou.

### Achado 1 da rodada 01: o link "Acme" do CA-36

- **Esperado:** no quadro `account-danger / blocked / 1440` (`406:13514`), o alerta do único proprietário mostra a frase do `spec.md` e, abaixo dela, o link "Acme". O botão **Excluir conta** fica desabilitado.
- **Observado:** o `SoleOwnerAlert` agora abraça o conteúdo (vertical `HUG`). Ele tem 80px, e o `content` tem 62px. O texto "Acme" tem `absoluteRenderBounds`, vem sublinhado, com a cor ligada a variável (`VariableID:24:17`), e nenhum ancestral o corta. O cartão `DeleteAccount` cresce junto (`HUG`, 220px). O botão é `DeleteButton<Button>{variant=destructive,size=sm,state=disabled}`. No diálogo `406:13865`, o mesmo alerta continua com 100px, e "Acme" também aparece.
- **Evidência:** `evidence/CA-41.md`, execução 41: `ok CA-36` e `ok nenhum texto passa da borda do quadro nem de um ancestral que corta`. A captura é a execução 42 (`CA-41-42-r02-406-13514.png`).

### Achado 2 da rodada 01: o espaço entre os campos da troca de senha

- **Esperado:** o `itemSpacing` do `fields` do `ChangePasswordForm` ligado a variável nos 9 quadros da aba Segurança.
- **Observado:** nos 8 quadros de 1440 e no de 390, nenhum nó fora de instância tem cor, respiro, espaço, raio ou texto solto. O espaço continua com 20px (`spacing/5`), então a tela não muda.
- **Evidência:** `evidence/CA-41.md`, execução 41: as nove linhas `ok Conventions: account-security / … sem cor, espaço, respiro, raio ou texto fora das variáveis e estilos`. As capturas são as execuções 43 (`405:11323`) e 44 (`406:17359`).

### Como conferi

Li de novo o arquivo inteiro pelo MCP do Figma, só leitura (`use_figma`), em 2026-12-16. Não usei o inventário da rodada 01. A leitura está em `evidence/figma/inventory-round-02.json`.

A conferência é o `evidence/figma/check_ca41_round02.py`, com as mesmas verificações do `check_ca41.py` da rodada 01. No CA-36, ela confere também que o alerta abraça o conteúdo e que "Acme" é desenhado sublinhado.

Antes de rodar, testei o script contra uma cópia do inventário com os dois defeitos da rodada 01 de volta: o alerta com 52px, "Acme" cortado e um `itemSpacing` solto. Ele acusou 3 falhas, então não está enfraquecido. Na leitura nova, a execução 41 saiu com 0 falhas.

O que vale para o CA-41, como na rodada 01 (`reviews/round-01.md`, "O que passou"), e confirmado nesta leitura:

- **Contrato:** 30 quadros de 1440 e 5 de 390, nem mais nem menos. Os nomes e os node ids não mudaram, e a tabela cenário → quadro da rodada 01 continua valendo. O CA-36 passa a ter o link visível.
- **Componentes:** `Person` (`403:13465`) com `state=named|no-name|deleted`. "Sem nome" usa `muted-foreground`, e "Conta excluída" vem sem email nem avatar.
- **E-mails:**
  - `account-deleted / default` (`331:179`) e `account-deleted / with-organizations` (`408:133`) têm o assunto "Sua conta foi excluída" e o texto "A conta e os dados dela foram apagados.". O segundo traz a lista com "Solo".
  - O convite (`331:114`) diz "Ana Souza (ana@example.com) convidou você para entrar na organização Acme como membro.".
- **Conventions:**
  - Nenhum nó tem `detachedInfo`, e nenhum quadro fixa modo.
  - As páginas Telas no computador e Telas no celular ficam com o modo Dark da coleção Semantic.
  - As Sections novas têm o preenchimento ligado a variável.
  - Nenhum quadro tem cor solta, nem dentro de instância.
- **Texto mais largo:** o nome de 98 caracteres e os emails longos aparecem cortados com reticências. "Dispositivo desconhecido", "Safari no iPhone" e "há 59 minutos" cabem no computador e no celular. Nenhum texto passa da borda do quadro nem de um ancestral que corta.
- **Limites:**
  - O diff `0c45684..5d4898f` só toca `.mass-spec/005-conta-redesign/tasks/01-design/`: briefings, evidências, a revisão da rodada 01 e o `state.json`. Nenhum arquivo do repositório nem teste mudou.
  - O plano não prevê ação ⚠️, e não houve nenhuma.
  - Marca (`22:2`), Fundamentos (`22:3`) e Arquivo (`321:2848`) não têm nó com id a partir de `400:`.
  - As outras Sections das páginas de telas também não têm. Na Componentes, o único nó novo é o quadro `Person` (`403:13429`). Na E-mails, o único quadro novo é `408:133`.
- **Checks**, rodados por mim na worktree, no commit `5d4898f`, cada código de saída gravado à parte, todos com 0:
  - `pnpm lint`, e também sem cache: `pnpm exec turbo run lint check-types lint:arch --force` (6 tasks, 0 em cache) e `pnpm exec prettier --check .`.
  - `pnpm build`, como `pnpm exec turbo run build --force`, depois de apagar `apps/web/.next` (2 tasks, 0 em cache).
  - `pnpm test`, também com `turbo run test --force`: API com 15 arquivos, web com 113 arquivos.
  - `pnpm test:int`: 9 arquivos.
  - `pnpm test:e2e`, com `E2E_WEB_PORT=3921 E2E_FAKE_API_PORT=4921`, com as portas conferidas livres antes: API com 7 arquivos e 222 testes, web com 354 testes Playwright. Só o `web:build` veio do cache, e era o build forçado logo antes, no mesmo commit.

## Observações de convenção

1. As observações 1 a 11 da rodada 01 (`reviews/round-01.md`) continuam valendo, e nenhuma reprova. Vale levá-las ao gate:
   - os nomes com `default` e sem os quadros `/ dark`;
   - as páginas no modo Dark;
   - o `Person` criado, e não ajustado, e usado só nos dois quadros novos de organização;
   - as partes de cenário sem quadro: "Outras sessões encerradas", "Informe o seu nome" no cadastro a convite, "Minha organização" no seletor, e "Ana" e "Ana Maria Souza" no avatar;
   - os botões que continuam sem JavaScript;
   - os textos sem fonte no repositório;
   - os e-mails "removido" e "propriedade transferida" ainda sem "Ana Souza (ana@example.com)";
   - o CA-40, que é do web;
   - o overlay do diálogo no celular;
   - a versão nomeada, que não consigo confirmar.
2. **Versão nomeada da rodada 02.** O implementador diz que salvou versões antes e depois da correção. O MCP do Figma não lê o histórico de versões, então não pude confirmar.
3. **Espaço no fim do nome longo.** No texto do nome de 98 caracteres, em `406:14595` e `406:15504`, o Figma guarda "… Lacerda Netto " com um espaço no fim. Não aparece na tela, porque o texto é cortado com reticências. A regra do nome tira os espaços das pontas, então vale tirar o espaço se o quadro for copiado como dado de exemplo. A conferência compara o nome sem os espaços das pontas.
4. **Capturas.** Nesta rodada fiz captura só dos 3 quadros que mudaram: `406:13514`, `405:11323` e `406:17359`. As capturas dos outros quadros são as da rodada 01, e a leitura desta rodada mostra os mesmos textos, instâncias e tamanhos.
