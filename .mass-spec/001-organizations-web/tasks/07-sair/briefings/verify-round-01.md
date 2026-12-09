# Briefing: verificar `07-sair`, rodada 01

Você é o verificador desta unidade da spec `001-organizations-web`. Você não a implementou e julga só pelo que executar: este arquivo é tudo o que você recebe.

- Pasta de trabalho: `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/001-organizations-web/07-sair`
- Commit a avaliar: `d196de05461a8f92575c737cccf818eb76cc0941` (o diff da unidade: `git diff 471395919e0b72e527222c4dc638bc27a00f8223 d196de05461a8f92575c737cccf818eb76cc0941`)
- Cenários: CA-19, CA-20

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


## O que escrever

Você escreve só em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/001-organizations-web/07-sair/.mass-spec/001-organizations-web/tasks/07-sair`: `reviews/`, `evidence/` e `report.md`. Código, testes e `state.json` ficam como estão, e o commit avaliado continua sendo o `HEAD`.

1. **Evidência**, uma ou mais por cenário, rodada de `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/001-organizations-web/07-sair`:

   ```bash
   python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py evidence --task 07-sair --scenario CA-NN -- <comando que mostra o cenário atendido>
   ```

   O comando vai como você o digitaria no terminal; se tiver pipe, `&&` ou redirecionamento, passe-o inteiro entre aspas, como um argumento só. Evidência é algo executado: o comando grava a saída, o commit e a data. Um cenário só é **atendido** com uma evidência de saída 0. O que só se vê (uma tela) entra com `--attach <arquivo> --note "<o que mostra>"`.

2. **Veredito**, em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/001-organizations-web/07-sair/.mass-spec/001-organizations-web/tasks/07-sair/reviews/round-01.md`, neste formato (as linhas de veredito são lidas por script; escolha um dos três valores em cada uma):

   ```markdown
   # Rodada 01 de 07-sair

   ## Veredito

   - CA-19: atendido | não atendido | parcial
- CA-20: atendido | não atendido | parcial

   ## Achados

   <para cada cenário não atendido ou parcial e cada falha dos itens 4 a 7: o esperado, o observado e a evidência da falha, completos o bastante para alguém corrigir sem falar com você. Uma falha dos itens 4 a 7 torna "não atendido" o cenário que ela afeta; se afeta todos, todos.>

   ## Observações de convenção

   <o que não reprova>
   ```

3. **Relatório**, só se todos os cenários ficaram atendidos: rode `python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py report --task 07-sair` e preencha as colunas e seções vazias do `report.md` gerado. 

## Retorno

Três linhas: o veredito por cenário e o caminho do arquivo da rodada.

## Unidade

# 07-sair: Sair da organização

## Entrega

Qualquer membro sai da organização, depois de confirmar, e volta à lista com o aviso; o último proprietário não consegue sair.

## Cenários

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

## Dependências

- `01-lista`, por `merge`: o aviso aparece na lista.
- `04-remover`, por `merge`: o passo de confirmação.

## Limites da task

- Sair não exige email verificado: não há alerta de email aqui.


## Contrato

# Contrato de 07-sair

## Expõe

### Aviso em `/organizations` depois de sair

Em `src/lib/navigation.ts`, grupo `/organizations`:

```ts
leftOrganizationPath('Acme')
// '/organizations?notice=left-organization&name=Acme'
// a lista mostra o alerta "Você saiu da Acme"
```

### API falsa

```http
DELETE /api/v1/organizations/:organizationId/membership
204
404 organization_not_found
409 last_owner
```

## Consome

- `01-lista`: a página `/organizations`.
- `04-remover`: `ConfirmCard` e o parâmetro `?leave=1`.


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

- A API só se chama do servidor, por um `*.api.ts` da feature que recebe o cliente e devolve `ApiAnswer`; quem cria o cliente é a Server Action (`apps/web/AGENTS.md`, Regras do app; `docs/web/reference/arquitetura.md`, A divisão dentro de uma feature).
- Server Action fechada: `getAuthenticatedApi()` e, no 401, `endRefusedSession(<caminho da página>)` (`apps/web/AGENTS.md`, Regras do app; `docs/web/how-to/proteger-uma-pagina.md`, passo 3). O modelo é `apps/web/src/features/organizations/remove-member/actions.ts`.
- Feature com fluxos em subpastas, cada um com o seu `actions.ts`; um fluxo não importa outro; o que dois dividem fica na raiz da feature; uma feature não importa outra; sem barril (`docs/web/reference/arquitetura.md`, Fluxos de uma feature; ADR 0022). A página compõe os fluxos (Q-02-001).
- Visibilidade por papel só por `organization-abilities.ts`; o `detail` da API nunca vai para a tela; mensagens por `problemMessage` com `ORGANIZATION_PROBLEMS` (`breakdown.md`, Decisões transversais; `apps/web/src/lib/api/problems.ts`).
- Confirmação: `ConfirmCard` com o texto montado dos dados da API, nunca da query, e "Voltar" como link (contrato de `04-remover`).
- Caminho com aviso fica em `src/lib/navigation.ts`, no grupo da página de destino (`docs/web/reference/arquitetura.md`, Caminhos com aviso ou com token).
- Um componente que lê a API chama `await connection()` antes e fica dentro de `<Suspense>` (`apps/web/AGENTS.md`, Regras do app).
- Arquivos de dados testados no Vitest contra a API falsa, em cada resposta que quem usa distingue; views e helpers síncronos com o Testing Library ou em teste puro (`docs/web/reference/testes.md`, Unidade).
- e2e em série (`test.describe.configure({ mode: 'serial' })`), seletores visíveis, axe na página com e sem erro (`docs/web/reference/testes.md`, e2e e Acessibilidade). A API falsa só importa tipos do schema e responde com eles; cada task acrescenta as rotas num bloco `// <task>` no fim do handler e no cabeçalho de comentários (`docs/web/reference/testes.md`, API falsa; `breakdown.md`, Pontos de conflito).
- O e2e roda sob o lock, com as portas 3901 e 4901 livres: `flock /tmp/mass-spec-web-e2e.lock pnpm test:e2e` (`breakdown.md`, Recursos isolados).
- Interface em pt-BR, código e comentários em inglês (`apps/web/AGENTS.md`).
- Antes de escrever código Next, a documentação empacotada em `apps/web/node_modules/next/dist/docs/` (`apps/web/AGENTS.md`, Fontes de consulta).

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
