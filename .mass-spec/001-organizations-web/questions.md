# Perguntas e instruções: 001-organizations-web

Escrito só pelo comando `question`. Não edite à mão.

## Q-001 · brief · discover
- **Quando:** 2026-12-09T05:01:03Z
- **Texto:** criar o restante de organizations

## Q-002 · pergunta · discover
- **Quando:** 2026-12-09T05:01:03Z
- **Texto:** .mass-spec/ é versionada no git?
- **Opções:** sim | não
- **Recomendada:** sim
- **Resposta:** sim
- **Respondida em:** 2026-12-09T05:01:03Z
- **Impacto:** config.json

## Q-003 · decisao · discover
- **Quando:** 2026-12-09T05:01:29Z
- **Texto:** O repositório guarda as specs de mudança grande em docs/product/specs/ (AGENTS.md, seção Documentação), e a skill as guarda em .mass-spec/. Como o repositório prevalece: a spec é escrita e conduzida em .mass-spec/ e, na fase integrate, o spec.md aprovado é copiado para docs/product/specs/organizations-web/README.md junto com a documentação da entrega. O fluxo de entrega do AGENTS.md (/simplify, /code-review, /documentation-writer e checks) vale para cada task.
- **Opções:** copiar a spec aprovada para docs/product/specs na integração | manter só em .mass-spec/
- **Recomendada:** copiar a spec aprovada para docs/product/specs na integração
- **Impacto:** spec.md (Premissas), integrate

## Q-004 · instrucao · discover
- **Quando:** 2026-12-09T05:02:06Z
- **Texto:** Resposta do usuário a Q-003: a spec fica só em .mass-spec/ (versionada); nada vai para docs/product/specs/. O fluxo de entrega do AGENTS.md (/simplify, /code-review, /documentation-writer e checks) continua valendo em cada task.
- **Impacto:** spec.md (Premissas), integrate

## Q-005 · pergunta · specify
- **Quando:** 2026-12-09T05:02:37Z
- **Texto:** Escopo: o que entra em 'o restante de organizations'? A API já tem as 12 rotas de organizações; o web só tem cadastro e aceite de convite. Faltam no web: listar, ver, renomear, membros, papéis, remover, sair, convidar, listar e cancelar convites. Na API não existem criar organização depois do cadastro nem excluir organização.
- **Opções:** só as telas do web para as rotas que existem | telas + criar organização (API e web) | telas + criar + excluir organização (API e web)
- **Recomendada:** só as telas do web para as rotas que existem
- **Resposta:** só as telas do web para as rotas que existem; a API não muda
- **Respondida em:** 2026-12-09T05:03:56Z
- **Impacto:** spec.md (Objetivo, Fora do escopo, Cenários)

## Q-006 · pergunta · specify
- **Quando:** 2026-12-09T05:02:37Z
- **Texto:** Onde ficam as telas de organizações no web?
- **Opções:** páginas próprias /organizations (lista) e /organizations/[id] (detalhe com membros e convites), com link no cabeçalho | uma seção dentro de /account
- **Recomendada:** páginas próprias /organizations e /organizations/[id]
- **Resposta:** páginas próprias /organizations (lista) e /organizations/[id] (detalhe com membros e convites), com link no cabeçalho
- **Respondida em:** 2026-12-09T05:03:56Z
- **Impacto:** spec.md (Cenários)

## Q-007 · pergunta · specify
- **Quando:** 2026-12-09T05:02:37Z
- **Texto:** Ações que o papel de quem vê não permite (ex.: member vendo 'Remover'):
- **Opções:** escondidas; a API continua decidindo | mostradas desabilitadas
- **Recomendada:** escondidas; a API continua decidindo
- **Resposta:** escondidas; a API continua decidindo
- **Respondida em:** 2026-12-09T05:03:57Z
- **Impacto:** spec.md (Cenários)

## Q-008 · pergunta · specify
- **Quando:** 2026-12-09T05:02:37Z
- **Texto:** Ações destrutivas (remover membro, sair, cancelar convite, rebaixar a si mesmo) pedem confirmação?
- **Opções:** sim, num segundo passo que funciona sem JavaScript | não, o clique já executa
- **Recomendada:** sim, num segundo passo que funciona sem JavaScript
- **Resposta:** sim, num segundo passo que funciona sem JavaScript
- **Respondida em:** 2026-12-09T05:03:57Z
- **Impacto:** spec.md (Cenários, Limites)

## Q-009 · gate · specify
- **Quando:** 2026-12-09T05:05:47Z
- **Texto:** Aprovar o spec.md de 001-organizations-web: páginas /organizations e /organizations/[id] no web, 30 cenários (CA-01 a CA-30), sem mudar a API.
- **Gate:** spec
- **Resposta:** sim
- **Respondida em:** 2026-12-09T05:07:44Z

## Q-010 · gate · breakdown
- **Quando:** 2026-12-09T05:11:00Z
- **Texto:** Aprovar o breakdown de 001-organizations-web: 9 tasks em 4 ondas, contratos de 01 a 05, pontos de conflito, lock do e2e e decisões transversais.
- **Gate:** breakdown
- **Resposta:** sim, aprovado
- **Respondida em:** 2026-12-09T05:12:08Z

## Q-011 · pergunta · plan
- **Quando:** 2026-12-09T05:12:39Z
- **Texto:** CA-06 pede status HTTP 404. Com Cache Components, notFound() numa checagem feita na requisição roda depois de o shell sair, e a resposta fica 200 com <meta name=robots content=noindex> (node_modules/next/dist/docs/app/api-reference/file-conventions/loading.md, Status codes). O 404 real exigiria o proxy chamar a API, o que apps/web/AGENTS.md proíbe (o proxy só olha o cookie). Proposta: trocar 'com o status HTTP 404' por 'e a página tem a meta robots noindex'.
- **Opções:** trocar por noindex | manter o 404 e deixar o proxy chamar a API
- **Recomendada:** trocar por noindex
- **Resposta:** trocar por noindex
- **Respondida em:** 2026-12-09T05:13:20Z
- **Impacto:** spec.md CA-06

## Q-012 · gate · plan
- **Quando:** 2026-12-09T05:14:22Z
- **Texto:** Aprovar contratos e planos da onda 1: 01-lista e 02-detalhe.
- **Gate:** wave-1
- **Resposta:** sim
- **Respondida em:** 2026-12-09T05:14:41Z

## Q-013 · pergunta · implement
- **Quando:** 2026-12-09T05:15:03Z
- **Texto:** Destino dos merges das tasks: A, uma branch da spec (spec/001-organizations-web), que vira um PR para o usuário aprovar; B, direto na branch principal.
- **Opções:** A | B
- **Recomendada:** A
- **Define:** destination=A
- **Resposta:** A: branch da spec, criada a partir da branch atual
- **Respondida em:** 2026-12-09T05:15:14Z
- **Impacto:** state.json destination

## Q-014 · pergunta · plan
- **Quando:** 2026-12-09T05:41:26Z
- **Texto:** CA-30 e o critério 'as ações funcionam sem JavaScript' não são possíveis: com Cache Components, o que depende da API (papel, membros, convites) chega por streaming dentro de <Suspense>, e sem JavaScript fica escondido (docs/web/reference/testes.md, e2e: 'Sem JavaScript, o que chega por streaming fica escondido'; apps/web/AGENTS.md: componente dinâmico dentro de <Suspense>). /verify-email e /accept-invitation já resolvem com um aviso para ligar o JavaScript. Proposta: a página de organização precisa de JavaScript e, sem ele, mostra o aviso, como essas; a confirmação continua um passo na URL, sem diálogo; CA-30 passa a 'Sem JavaScript, /organizations/<id> mostra o aviso para ligar o JavaScript'; o critério de sucesso e a premissa de Q-008 perdem 'sem JavaScript'.
- **Opções:** páginas pedem JavaScript, com aviso | manter o requisito (exigiria mudar as regras do web)
- **Recomendada:** páginas pedem JavaScript, com aviso
- **Resposta:** páginas pedem JavaScript, com aviso, como /verify-email; a confirmação continua um passo na URL
- **Respondida em:** 2026-12-09T12:55:06Z
- **Impacto:** spec.md CA-30, Critérios de sucesso, Premissas

## Q-015 · decisao · plan
- **Quando:** 2026-12-09T12:55:06Z
- **Texto:** Com Q-014, CA-30 deixa de ser de 04-remover (remover sem JavaScript) e passa a 09-acoes-por-papel (o aviso de JavaScript em /organizations e /organizations/<id>), que fecha as páginas; 04-remover fica com CA-16 a CA-18 e 09 com 5 cenários, no teto.

## Q-016 · gate · plan
- **Quando:** 2026-12-09T12:56:42Z
- **Texto:** Aprovar contratos e planos da onda 2: 03-renomear, 04-remover (confirmação na linha, memberActions), 05-convidar.
- **Gate:** wave-2
- **Resposta:** sim
- **Respondida em:** 2026-12-09T12:58:04Z

## Q-017 · instrucao · plan
- **Quando:** 2026-12-09T12:58:04Z
- **Texto:** O usuário aprovou a onda 2 e pediu para não implementar ainda: não criar worktree, não disparar implementador nem fazer transition --to implement até ele pedir.

## Q-018 · decisao · implement
- **Quando:** 2026-12-09T14:23:30Z
- **Texto:** Regressão do merge da 03-renomear: o e2e do web falhou duas vezes com 'Failed to find Server Action' porque o build do web veio do cache do Turborepo (cache hit de um .next/ gerado na worktree da task, com o mesmo hash). Com 'pnpm turbo run build --filter web --force' antes do e2e, os 135 testes do web e os 164 da API passam. Nas regressões desta spec o build do web roda com --force. O defeito é do cache compartilhado entre worktrees, não do código da task; fica para o usuário decidir a correção no repositório.

## Q-019 · decisao · plan
- **Quando:** 2026-12-09T14:40:04Z
- **Texto:** Pendências das verificações da onda 2 que vão para o plano de 09-acoes-por-papel (onda 4), a única task com a feature inteira nas áreas: (1) remove-member/remove-member-action.tsx mantém só membersCursor nos links 'Remover' e 'Voltar' e perde invitationsCursor, contra o contrato da 04 ('mantendo os cursores da página'); (2) rename/actions.ts não chama refresh() no 403 forbidden, contra a decisão transversal 'Depois de um erro de estado', e CA-28 precisa cobrir a renomeação; (3) as tasks da onda 3 leem os dois cursores cada uma no seu arquivo, e a 09 extrai um helper único na raiz da feature. Nos planos da onda 3, 06 e 08 mudam navigation.ts, detail/organization-notice.tsx e page.tsx, e a 08 muda organization-problems.ts, além das áreas do breakdown.json: é o que o contrato da 04 previa ('OrganizationNotice para todas as ações confirmadas'); no merge ficam as linhas de todas.

## Q-020 · gate · plan
- **Quando:** 2026-12-09T14:40:04Z
- **Texto:** Contratos e planos da onda 3: 06-papeis (CA-13 a CA-15), 07-sair (CA-19, CA-20) e 08-cancelar-convite (CA-26). Implementador: claude opus-5-5 medium effort; verificador: claude opus-5-5 high effort.
- **Gate:** wave-3
- **Resposta:** sim
- **Respondida em:** 2026-12-09T14:51:16Z

## Q-021 · decisao · implement
- **Quando:** 2026-12-09T15:20:51Z
- **Texto:** Observações dos verificadores da onda 3 para o plano de 09-acoes-por-papel: (1) ChangeRoleAction e RemoveMemberAction chamam a API sem await connection() próprio (apps/web/AGENTS.md pede; hoje ficam dinâmicas por renderizarem dentro de OrganizationMembers); (2) com ?remove=<id> aberto na linha de outro membro, a confirmação de remoção e o select de papel aparecem juntos; (3) a API falsa não revoga os convites enviados por quem é rebaixado ou sai, e a API real revoga; (4) sem teste: saída com 404 organization_not_found leva à lista com 'Você saiu da …'; (5) o e2e de CA-26 só exercita a proprietária, sem teste de tela do admin.

## Q-022 · gate · plan
- **Quando:** 2026-12-09T15:22:17Z
- **Texto:** Contrato e plano da onda 4: 09-acoes-por-papel (CA-11, CA-12, CA-28, CA-29, CA-30). Implementador: claude opus-5-5 medium effort; verificador: claude opus-5-5 high effort.
- **Gate:** wave-4
- **Resposta:** Aprovo (Recomendado)
- **Respondida em:** 2026-12-09T15:29:55Z

## Q-023 · pergunta · plan
- **Quando:** 2026-12-09T15:22:20Z
- **Texto:** A onda 4 tem uma task só (09-acoes-por-papel): ela roda numa worktree própria ou na worktree principal, direto na branch spec/001-organizations-web?
- **Opções:** worktree principal | worktree própria
- **Recomendada:** worktree principal
- **Define:** single_worktree=own
- **Resposta:** Worktree própria (Recomendado)
- **Respondida em:** 2026-12-09T15:29:55Z

## Q-024 · gate · integrate
- **Quando:** 2026-12-09T16:03:58Z
- **Texto:** Entrega final da spec 001-organizations-web: 30 cenários atendidos na integração (report.md), documentação em docs/, branch spec/001-organizations-web pronta para o PR. Quais lições do report.md sobem ao context.md?
- **Gate:** final
- **Resposta:** Aprovo (Recomendado). Lições: 'Sugira' — o orquestrador sugeriu e gravou as quatro do report.md no context.md (cache do Turborepo, checks sem cache, datas de cenário, pendências com teste).
- **Respondida em:** 2026-12-09T16:05:28Z
