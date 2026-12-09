# Briefing: verificar `integration`, rodada 01

Você é o verificador desta unidade da spec `001-organizations-web`. Você não a implementou e julga só pelo que executar: este arquivo é tudo o que você recebe.

- Pasta de trabalho: `/home/ubuntu/projects/pessoal/template-nest-ai`
- Commit a avaliar: `8ab1a680f29283ff14a059d9a42b6ee6ac38b2ff` (o diff da unidade: `git diff 083936555d662e60065b28ab7bc25ace800d27d5 8ab1a680f29283ff14a059d9a42b6ee6ac38b2ff`)
- Cenários: CA-01, CA-02, CA-03, CA-04, CA-05, CA-06, CA-07, CA-08, CA-09, CA-10, CA-11, CA-12, CA-13, CA-14, CA-15, CA-16, CA-17, CA-18, CA-19, CA-20, CA-21, CA-22, CA-23, CA-24, CA-25, CA-26, CA-27, CA-28, CA-29, CA-30

## O que conferir

Para cada cenário:

1. Há um teste que exercita de fato o Dado / Quando / Então. Teste enfraquecido, trivial ou desviado reprova o cenário.
2. O teste passa, rodado por você.
3. O cenário também se comporta assim por fora do teste, quando dá para exercitá-lo (chamar o comando ou o endpoint, abrir a tela).

Para a unidade:

4. O **Contrato** foi respeitado: formatos, rotas, erros e cada exemplo. Se o contrato aponta um arquivo em formato de máquina, o gerado bate com ele.
5. Os **Limites** foram respeitados. No diff: os testes que existiam continuam lá, sem pular nem afirmar menos; toda ação ⚠️ está em **Ações ⚠️ previstas** ou em **Decisões e respostas**; nada fora do escopo.
6. As **Convenções** foram seguidas. Só a violação de uma regra escrita no repositório reprova; o resto vira observação.
7. Todos os comandos de **Checks** passam, rodados por você.
- Documentação e changelog que o fluxo de entrega do repositório pede foram atualizados.

## O que escrever

Você escreve só em `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/001-organizations-web`: `reviews/`, `evidence/` e `report.md`. Código, testes e `state.json` ficam como estão, e o commit avaliado continua sendo o `HEAD`.

1. **Evidência**, uma ou mais por cenário, rodada de `/home/ubuntu/projects/pessoal/template-nest-ai`:

   ```bash
   python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py evidence --task integration --scenario CA-NN -- <comando que mostra o cenário atendido>
   ```

   O comando vai como você o digitaria no terminal; se tiver pipe, `&&` ou redirecionamento, passe-o inteiro entre aspas, como um argumento só. Evidência é algo executado: o comando grava a saída, o commit e a data. Um cenário só é **atendido** com uma evidência de saída 0. O que só se vê (uma tela) entra com `--attach <arquivo> --note "<o que mostra>"`.

2. **Veredito**, em `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/001-organizations-web/reviews/round-01.md`, neste formato (as linhas de veredito são lidas por script; escolha um dos três valores em cada uma):

   ```markdown
   # Rodada 01 de integration

   ## Veredito

   - CA-01: atendido | não atendido | parcial
- CA-02: atendido | não atendido | parcial
- CA-03: atendido | não atendido | parcial
- CA-04: atendido | não atendido | parcial
- CA-05: atendido | não atendido | parcial
- CA-06: atendido | não atendido | parcial
- CA-07: atendido | não atendido | parcial
- CA-08: atendido | não atendido | parcial
- CA-09: atendido | não atendido | parcial
- CA-10: atendido | não atendido | parcial
- CA-11: atendido | não atendido | parcial
- CA-12: atendido | não atendido | parcial
- CA-13: atendido | não atendido | parcial
- CA-14: atendido | não atendido | parcial
- CA-15: atendido | não atendido | parcial
- CA-16: atendido | não atendido | parcial
- CA-17: atendido | não atendido | parcial
- CA-18: atendido | não atendido | parcial
- CA-19: atendido | não atendido | parcial
- CA-20: atendido | não atendido | parcial
- CA-21: atendido | não atendido | parcial
- CA-22: atendido | não atendido | parcial
- CA-23: atendido | não atendido | parcial
- CA-24: atendido | não atendido | parcial
- CA-25: atendido | não atendido | parcial
- CA-26: atendido | não atendido | parcial
- CA-27: atendido | não atendido | parcial
- CA-28: atendido | não atendido | parcial
- CA-29: atendido | não atendido | parcial
- CA-30: atendido | não atendido | parcial

   ## Achados

   <para cada cenário não atendido ou parcial e cada falha dos itens 4 a 7: o esperado, o observado e a evidência da falha, completos o bastante para alguém corrigir sem falar com você. Uma falha dos itens 4 a 7 torna "não atendido" o cenário que ela afeta; se afeta todos, todos.>

   ## Observações de convenção

   <o que não reprova>
   ```

3. **Relatório**, só se todos os cenários ficaram atendidos: rode `python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py report` e preencha as colunas e seções vazias do `report.md` gerado. Preencha também **O que revisar** e **Lições**.

## Retorno

Três linhas: o veredito por cenário e o caminho do arquivo da rodada.

## Unidade

Unidade: a integração inteira. Cenários: todos os do spec.md, abaixo.

### CA-01: Link de organizações no cabeçalho

```gherkin
Dado que ana@example.com está logada
Quando ela abre a página inicial
Então o cabeçalho tem o link "Organizações", que leva a /organizations
```

### CA-02: Listar as organizações com o papel

```gherkin
Dado que ana@example.com é proprietária da Acme e membro da Globex
Quando ela abre /organizations
Então a página lista "Acme" com o papel "proprietário" e "Globex" com o papel "membro"
E cada nome é um link para /organizations/<id da organização>
```

### CA-03: Paginar a lista de organizações

```gherkin
Dado que ana@example.com é membro de 21 organizações
Quando ela abre /organizations
Então a página lista 20 organizações e o link "Próxima página"
E o link leva a /organizations?cursor=<id da 20ª>, que lista só a 21ª e não tem o link "Próxima página"
```

### CA-04: Nenhuma organização

```gherkin
Dado que carla@example.com não é membro de nenhuma organização
Quando ela abre /organizations
Então a página mostra "Você não é membro de nenhuma organização."
```

### CA-05: Ver uma organização

```gherkin
Dado que ana@example.com é proprietária da Acme
Quando ela abre /organizations/<id da Acme>
Então a página tem o título "Acme" e mostra "Seu papel: proprietário"
```

### CA-06: Organização não encontrada

```gherkin
Dado que bia@example.com não é membro da Globex
Quando ela abre /organizations/<id da Globex>, ou /organizations/<um UUID que não existe>, ou /organizations/abc
Então a página mostra "Organização não encontrada" e tem a meta robots "noindex"
E não diz se a organização existe
```

### CA-07: Listar os membros

```gherkin
Dado que a Acme tem ana@example.com como proprietária, desde 01/12/2026, e bia@example.com como membro
Quando ana@example.com abre /organizations/<id da Acme>
Então a seção "Membros" lista ana@example.com com "proprietário" e "01/12/2026", e bia@example.com com "membro"
```

### CA-08: Paginar os membros

```gherkin
Dado que a Acme tem 21 membros
Quando ana@example.com abre /organizations/<id da Acme>
Então a seção "Membros" lista 20 e o link "Mais membros"
E o link leva a /organizations/<id da Acme>?membersCursor=<userId do 20º>, que lista só o 21º
```

### CA-09: Renomear a organização

```gherkin
Dado que ana@example.com é proprietária da Acme
Quando ela troca o nome para "Acme Brasil" e clica em "Salvar nome"
Então a página mostra o título "Acme Brasil" e o alerta "Nome da organização alterado"
```

### CA-10: Recusar nome vazio

```gherkin
Dado que ana@example.com é proprietária da Acme
Quando ela apaga o nome e clica em "Salvar nome"
Então o campo Nome mostra "Informe o nome da organização"
E a organização continua "Acme"
```

### CA-11: O membro só vê e sai

```gherkin
Dado que bia@example.com é membro da Acme
Quando ela abre /organizations/<id da Acme>
Então a página mostra o nome, os membros e o botão "Sair da organização"
E não mostra o formulário de nome, o de convite, a seção "Convites pendentes", a mudança de papel nem o botão "Remover"
```

### CA-12: O admin gere só os membros

```gherkin
Dado que a Acme tem ana@example.com como proprietária, bia@example.com como administradora e caio@example.com como membro
Quando bia@example.com abre /organizations/<id da Acme>
Então o botão "Remover" aparece só na linha de caio@example.com
E nenhuma linha tem a mudança de papel
E o convite oferece só o papel "membro"
```

### CA-13: Mudar o papel de um membro

```gherkin
Dado que ana@example.com é proprietária da Acme e bia@example.com é membro
Quando ana escolhe "administrador" na linha de bia@example.com e clica em "Mudar papel"
Então a linha de bia@example.com mostra "administrador"
E a página mostra o alerta "Papel de bia@example.com alterado"
```

### CA-14: Deixar de ser proprietário com confirmação

```gherkin
Dado que a Acme tem ana@example.com e caio@example.com como proprietários
Quando ana escolhe "membro" na própria linha, clica em "Mudar papel" e confirma em "Deixar de ser proprietário da Acme?"
Então a linha de ana@example.com mostra "membro"
E a página não mostra mais a mudança de papel nem o formulário de convite
```

### CA-15: Recusar o rebaixamento do último proprietário

```gherkin
Dado que ana@example.com é a única proprietária da Acme
Quando ela escolhe "administrador" na própria linha, clica em "Mudar papel" e confirma
Então a página mostra o alerta "A organização precisa de outro proprietário. Promova outro membro antes."
E a linha de ana@example.com continua "proprietário"
```

### CA-16: Remover pede confirmação

```gherkin
Dado que ana@example.com é proprietária da Acme e bia@example.com é membro
Quando ana clica em "Remover" na linha de bia@example.com
Então a página mostra "Remover bia@example.com da Acme?" com os botões "Remover" e "Voltar"
E bia@example.com continua na lista de membros
```

### CA-17: Remover um membro

```gherkin
Dado que ana@example.com está na confirmação "Remover bia@example.com da Acme?"
Quando ela clica em "Remover"
Então bia@example.com não está mais na lista de membros
E a página mostra o alerta "bia@example.com foi removido da organização"
```

### CA-18: Voltar da confirmação não muda nada

```gherkin
Dado que ana@example.com está na confirmação "Remover bia@example.com da Acme?"
Quando ela clica em "Voltar"
Então a página volta a /organizations/<id da Acme> sem alerta
E bia@example.com continua na lista de membros
```

### CA-19: Sair da organização

```gherkin
Dado que bia@example.com é membro da Acme
Quando ela clica em "Sair da organização" e confirma em "Sair da Acme?"
Então ela está em /organizations, com o alerta "Você saiu da Acme"
E a Acme não está na lista
```

### CA-20: Recusar a saída do último proprietário

```gherkin
Dado que ana@example.com é a única proprietária da Acme
Quando ela clica em "Sair da organização" e confirma
Então a página mostra o alerta "A organização precisa de outro proprietário. Promova outro membro antes."
E ela continua em /organizations/<id da Acme>, como proprietária
```

### CA-21: Convidar

```gherkin
Dado que ana@example.com é proprietária da Acme
Quando ela preenche o email "carla@example.com", escolhe "administrador" e clica em "Convidar"
Então a página mostra o alerta "Convite enviado para carla@example.com"
E a seção "Convites pendentes" lista carla@example.com com "administrador"
```

### CA-22: Recusar convite para quem já é membro

```gherkin
Dado que bia@example.com é membro da Acme
Quando ana@example.com convida "bia@example.com"
Então o campo Email mostra "Este email já é de um membro da organização"
E nenhum convite novo aparece em "Convites pendentes"
```

### CA-23: Falha no envio do convite

```gherkin
Dado que a API responde 503 email_delivery_failed ao convite
Quando ana@example.com convida "carla@example.com"
Então a página mostra o alerta "Não foi possível enviar o convite. Tente de novo."
E o email continua preenchido no formulário
```

### CA-24: Listar os convites pendentes

```gherkin
Dado que a Acme tem um convite pendente para carla@example.com, como membro, que vence em 15/12/2026
Quando ana@example.com abre /organizations/<id da Acme>
Então a seção "Convites pendentes" lista carla@example.com com "membro" e "vence em 15/12/2026"
```

### CA-25: Paginar os convites

```gherkin
Dado que a Acme tem 21 convites pendentes
Quando ana@example.com abre /organizations/<id da Acme>
Então a seção "Convites pendentes" lista 20 e o link "Mais convites"
E o link leva a /organizations/<id da Acme>?invitationsCursor=<id do 20º>, que lista só o 21º
```

### CA-26: Cancelar um convite

```gherkin
Dado que a Acme tem um convite pendente para carla@example.com
Quando ana@example.com clica em "Cancelar" nele e confirma em "Cancelar o convite para carla@example.com?"
Então carla@example.com não está mais em "Convites pendentes"
E a página mostra o alerta "Convite para carla@example.com cancelado"
```

### CA-27: Exigir email verificado

```gherkin
Dado que ana@example.com é proprietária da Acme e o email dela não está verificado
Quando ela troca o nome e clica em "Salvar nome"
Então a página mostra o alerta "Confirme seu email para mudar a organização.", com o link "Ir para a conta" para /account
E a organização continua "Acme"
```

### CA-28: Ação negada por papel que mudou

```gherkin
Dado que bia@example.com abriu a Acme como administradora e depois foi rebaixada a membro
Quando ela clica em "Remover" na linha de caio@example.com e confirma
Então a página mostra o alerta "Você não tem mais permissão para isso."
E a página mostra a Acme como membro, sem o botão "Remover"
```

### CA-29: Alvo que não existe mais

```gherkin
Dado que ana@example.com está na confirmação "Remover bia@example.com da Acme?" e bia@example.com já saiu da Acme
Quando ana clica em "Remover"
Então a página mostra o alerta "bia@example.com não está mais na organização."
E a lista de membros não tem bia@example.com
```

### CA-30: Pedir JavaScript

```gherkin
Dado que o navegador está com o JavaScript desligado
E ana@example.com é proprietária da Acme
Quando ela abre /organizations e depois /organizations/<id da Acme>
Então cada página mostra "Para ver e gerir as organizações, ligue o JavaScript do navegador."
```

## Contrato

Os contratos de cada task estão em `tasks/<task>/contract.md`, nesta pasta de spec; confira os que os cenários exercitam.

## Limites

- ✅ Sempre: cada página nova chama `getCurrentUser()` ou usa `getAuthenticatedApi()` com o tratamento do 401 ([Sessão](../../docs/web/reference/sessao.md)); o e2e roda o axe em cada página nova, com e sem erro, sem violação; `pnpm generate` não muda nada (a API não muda).
- ⚠️ Pergunte antes: mudar uma rota, um schema ou uma resposta da API; mudar uma página ou um fluxo que já existe no web (cadastro, aceite de convite, `/account`), além de acrescentar o link no cabeçalho; adicionar uma dependência ou um componente shadcn novo.
- 🚫 Nunca: chamar a API do navegador; mostrar o `detail` em inglês de um problema; decidir uma permissão só no web sem a API decidir também.

## Decisões transversais

- **Uma feature, `organizations`, com um fluxo por pasta** (ADR 0022): `list/`, `detail/`, `rename/`, `remove-member/`, `invite/` (convidar e cancelar), `change-role/`, `leave/`. Na raiz da feature: `organization.ts` (`roleLabel`, tipos), `organization-abilities.ts` e `organization-problems.ts`. Não importa de `invitations` nem de `auth`; o rótulo "administrador"/"membro" se repete de propósito.
- **Páginas**: `src/app/organizations/page.tsx` e `src/app/organizations/[organizationId]/page.tsx`, só compondo o que a feature exporta. Ambas fechadas (fora de `route-access.ts`), com `getCurrentUser()`.
- **Rótulos dos papéis**: `owner` "proprietário", `admin` "administrador", `member` "membro". Datas com `Intl.DateTimeFormat('pt-BR')`, `dd/mm/aaaa`.
- **Paginação**: 20 por página; cursores na URL, `?cursor=` em `/organizations`, `?membersCursor=` e `?invitationsCursor=` no detalhe; links "Próxima página", "Mais membros" e "Mais convites".
- **Visibilidade por papel**: só por `organization-abilities.ts` (contrato de `02-detalhe`); nenhuma task decide o papel com `if` solto num componente.
- **Ações**: Server Actions com `getAuthenticatedApi()` e `endRefusedSession()` no 401; estado e mensagens pelo contrato de `03-renomear`; o `detail` da API nunca vai para a tela.
- **Confirmação**: `ConfirmCard` e os parâmetros do contrato de `04-remover`; "Voltar" é um link para a página sem parâmetros.
- **Avisos depois de redirecionar**: pelos caminhos de `src/lib/navigation.ts`; o email ou o nome do alvo vai na query e aparece só como texto. Uma query forjada só mostra um texto falso de sucesso, sem efeito: aceitável, como o "Você entrou na `<organização>`", que busca o nome na API, não daria para fazer aqui depois de o alvo sair.
- **Depois de um erro de estado** (`forbidden`, `member_not_found`, `invitation_not_found`): a página recarrega a organização e as listas da API antes de mostrar o alerta, para mostrar o estado de agora.
- **Contas dos testes**: ana e bia, de `FAKE_ACCOUNTS`; caio e carla entram como membros sem precisar de login, salvo onde o cenário pede.

## Convenções

Não se aplica.

## Ações ⚠️ previstas

Nenhuma.

## Decisões e respostas

- Q-003 (decisao): O repositório guarda as specs de mudança grande em docs/product/specs/ (AGENTS.md, seção Documentação), e a skill as guarda em .mass-spec/. Como o repositório prevalece: a spec é escrita e conduzida em .mass-spec/ e, na fase integrate, o spec.md aprovado é copiado para docs/product/specs/organizations-web/README.md junto com a documentação da entrega. O fluxo de entrega do AGENTS.md (/simplify, /code-review, /documentation-writer e checks) vale para cada task.
- Q-004 (instrucao): Resposta do usuário a Q-003: a spec fica só em .mass-spec/ (versionada); nada vai para docs/product/specs/. O fluxo de entrega do AGENTS.md (/simplify, /code-review, /documentation-writer e checks) continua valendo em cada task.
- Q-013 (pergunta): Destino dos merges das tasks: A, uma branch da spec (spec/001-organizations-web), que vira um PR para o usuário aprovar; B, direto na branch principal. → A: branch da spec, criada a partir da branch atual
- Q-015 (decisao): Com Q-014, CA-30 deixa de ser de 04-remover (remover sem JavaScript) e passa a 09-acoes-por-papel (o aviso de JavaScript em /organizations e /organizations/<id>), que fecha as páginas; 04-remover fica com CA-16 a CA-18 e 09 com 5 cenários, no teto.
- Q-017 (instrucao): O usuário aprovou a onda 2 e pediu para não implementar ainda: não criar worktree, não disparar implementador nem fazer transition --to implement até ele pedir.
- Q-018 (decisao): Regressão do merge da 03-renomear: o e2e do web falhou duas vezes com 'Failed to find Server Action' porque o build do web veio do cache do Turborepo (cache hit de um .next/ gerado na worktree da task, com o mesmo hash). Com 'pnpm turbo run build --filter web --force' antes do e2e, os 135 testes do web e os 164 da API passam. Nas regressões desta spec o build do web roda com --force. O defeito é do cache compartilhado entre worktrees, não do código da task; fica para o usuário decidir a correção no repositório.
- Q-019 (decisao): Pendências das verificações da onda 2 que vão para o plano de 09-acoes-por-papel (onda 4), a única task com a feature inteira nas áreas: (1) remove-member/remove-member-action.tsx mantém só membersCursor nos links 'Remover' e 'Voltar' e perde invitationsCursor, contra o contrato da 04 ('mantendo os cursores da página'); (2) rename/actions.ts não chama refresh() no 403 forbidden, contra a decisão transversal 'Depois de um erro de estado', e CA-28 precisa cobrir a renomeação; (3) as tasks da onda 3 leem os dois cursores cada uma no seu arquivo, e a 09 extrai um helper único na raiz da feature. Nos planos da onda 3, 06 e 08 mudam navigation.ts, detail/organization-notice.tsx e page.tsx, e a 08 muda organization-problems.ts, além das áreas do breakdown.json: é o que o contrato da 04 previa ('OrganizationNotice para todas as ações confirmadas'); no merge ficam as linhas de todas.
- Q-021 (decisao): Observações dos verificadores da onda 3 para o plano de 09-acoes-por-papel: (1) ChangeRoleAction e RemoveMemberAction chamam a API sem await connection() próprio (apps/web/AGENTS.md pede; hoje ficam dinâmicas por renderizarem dentro de OrganizationMembers); (2) com ?remove=<id> aberto na linha de outro membro, a confirmação de remoção e o select de papel aparecem juntos; (3) a API falsa não revoga os convites enviados por quem é rebaixado ou sai, e a API real revoga; (4) sem teste: saída com 404 organization_not_found leva à lista com 'Você saiu da …'; (5) o e2e de CA-26 só exercita a proprietária, sem teste de tela do admin.

## Checks

<!-- Os comandos de verificação de uma entrega (lint, build, testes), um por linha, como o repositório os define. Preenchido ao iniciar a implementação. Vai inteiro para os briefings. -->

Da raiz do repositório (`AGENTS.md`, Comandos; `CONTRIBUTING.md`). O e2e roda sob o lock de máquina do `breakdown.md` (Recursos isolados), porque as portas 3901 e 4901 são fixas:

```bash
pnpm lint
pnpm build
pnpm test
pnpm test:int
flock /tmp/mass-spec-web-e2e.lock pnpm test:e2e
```

`pnpm test:int` e o e2e da API precisam de Docker. Antes do primeiro e2e do web numa máquina: `pnpm --filter web exec playwright install --only-shell chromium`. Numa worktree nova: `pnpm install` antes de tudo.
