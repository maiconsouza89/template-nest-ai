# Briefing: verificar `02-web`, rodada 01

Você é o verificador desta unidade da spec `002-criar-organizacao`. Você não a implementou e julga só pelo que executar: este arquivo é tudo o que você recebe.

- Pasta de trabalho: `/home/ubuntu/projects/pessoal/template-nest-ai`
- Commit a avaliar: `34ea794e6a4e4418d1b5b4bfb3b7c789ca21e3fc` (o diff da unidade: `git diff 30c350ec770553ccf61613744adccc7144a4fcc8 34ea794e6a4e4418d1b5b4bfb3b7c789ca21e3fc`)
- Cenários: CA-06, CA-07, CA-08, CA-09, CA-10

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

Você escreve só em `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/002-criar-organizacao/tasks/02-web`: `reviews/`, `evidence/` e `report.md`. Código, testes e `state.json` ficam como estão, e o commit avaliado continua sendo o `HEAD`.

1. **Evidência**, uma ou mais por cenário, rodada de `/home/ubuntu/projects/pessoal/template-nest-ai`:

   ```bash
   python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py evidence --task 02-web --scenario CA-NN -- <comando que mostra o cenário atendido>
   ```

   O comando vai como você o digitaria no terminal; se tiver pipe, `&&` ou redirecionamento, passe-o inteiro entre aspas, como um argumento só. Evidência é algo executado: o comando grava a saída, o commit e a data. Um cenário só é **atendido** com uma evidência de saída 0. O que só se vê (uma tela) entra com `--attach <arquivo> --note "<o que mostra>"`.

2. **Veredito**, em `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/002-criar-organizacao/tasks/02-web/reviews/round-01.md`, neste formato (as linhas de veredito são lidas por script; escolha um dos três valores em cada uma):

   ```markdown
   # Rodada 01 de 02-web

   ## Veredito

   - CA-06: atendido | não atendido | parcial
- CA-07: atendido | não atendido | parcial
- CA-08: atendido | não atendido | parcial
- CA-09: atendido | não atendido | parcial
- CA-10: atendido | não atendido | parcial

   ## Achados

   <para cada cenário não atendido ou parcial e cada falha dos itens 4 a 7: o esperado, o observado e a evidência da falha, completos o bastante para alguém corrigir sem falar com você. Uma falha dos itens 4 a 7 torna "não atendido" o cenário que ela afeta; se afeta todos, todos.>

   ## Observações de convenção

   <o que não reprova>
   ```

3. **Relatório**, só se todos os cenários ficaram atendidos: rode `python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py report --task 02-web` e preencha as colunas e seções vazias do `report.md` gerado. 

## Retorno

Três linhas: o veredito por cenário e o caminho do arquivo da rodada.

## Unidade

# 02-web: Criar organização pelo web

## Entrega

A página `/organizations/new` e o link **Criar organização** em `/organizations`, inclusive na lista vazia: quem não tem organização cria uma pelo web e cai na página dela, como proprietário.

## Cenários

### CA-06: Link para criar na lista vazia

```gherkin
Dado que carla@example.com está logada e não é membro de nenhuma organização
Quando ela abre /organizations
Então a página mostra "Você não é membro de nenhuma organização."
E tem o link "Criar organização", que leva a /organizations/new
```

### CA-07: Criar uma organização pelo web

```gherkin
Dado que ana@example.com está logada, com o email verificado, em /organizations/new
Quando ela preenche "Nome" com "Globex" e clica em "Criar organização"
Então ela está em /organizations/<id da Globex>, com o alerta "Organização Globex criada"
```

### CA-08: Nome em branco no web

```gherkin
Dado que ana@example.com está em /organizations/new
Quando ela envia o formulário com "Nome" só com espaços
Então o campo "Nome" mostra "Informe o nome da organização"
E ela continua em /organizations/new
```

### CA-09: Email não verificado no web

```gherkin
Dado que carla@example.com está logada, com o email não verificado, em /organizations/new
Quando ela preenche "Nome" com "Globex" e clica em "Criar organização"
Então a página mostra o alerta "Confirme seu email para criar uma organização." com um link para /account
E ela continua em /organizations/new
```

### CA-10: Limite de criações no web

```gherkin
Dado que a API responde 429 too_many_requests à criação
Quando ana@example.com envia o formulário de /organizations/new
Então a página mostra o alerta "Muitas tentativas. Aguarde um minuto e tente de novo."
E ela continua em /organizations/new
```

## Dependências

- `01-api`, do tipo `merge`: usa o cliente gerado com a rota nova (`apps/web/src/lib/api/schema.d.ts`), que só existe depois do merge dela.

## Limites da task

- Não muda a API nem os arquivos gerados; se a rota precisar mudar, leve ao orquestrador.
- A API falsa (`apps/web/test/fake-api.ts`) ganha `POST /organizations` com as respostas do contrato de `01-api`, e um controle para responder 429 na próxima criação.
- Não muda o texto "Você não é membro de nenhuma organização." nem as outras páginas de organizações além do link.


## Contrato

Sem contrato: a 02-web é a última task e não expõe nada a outra.


## Limites

- ✅ Sempre: `pnpm generate` depois de mudar a rota, com `apps/api/openapi.json` e os tipos do web no commit; o e2e roda o axe em `/organizations/new`, com e sem erro, sem violação; a página nova trata o 401 como as outras ([Sessão](../../docs/web/reference/sessao.md)).
- ⚠️ Pergunte antes: mudar uma rota, um schema ou uma resposta da API que já existe; mudar o cadastro, o aceite de convite ou a saída da organização; adicionar uma dependência ou um componente shadcn novo; criar migração de banco.
- 🚫 Nunca: chamar a API do navegador; mostrar o `detail` em inglês de um problema; criar a organização sem o vínculo de `owner` na mesma transação.

## Decisões transversais

- Rota: `POST /api/v1/organizations`, body `{ name }`, resposta 201 com `OrganizationResponse` e `role: "owner"`; erros 400 `validation_error` (campo `name`), 403 `email_unverified`, 429 `too_many_requests`, 401 sem sessão. Formato completo no contrato de `01-api`.
- Regras do nome: as mesmas do rename e do cadastro (1 a 100 caracteres depois de `trim`), num schema só no `organizations.schemas.ts`, sem duplicar a regra.
- Organização e vínculo `owner` gravados num mesmo `@Transactional()`; o service reaproveita `OrganizationsRepository.create` e `OrganizationsRepository.addMember(..., 'owner')`, como `createWithOwner`.
- Limite: `@Throttle({ default: { limit: 10, ttl: 10 * 60_000 } })`, igual ao do convite.
- Web: página `/organizations/new` (título "Criar organização"), link "Criar organização" em `/organizations` também na lista vazia; campo "Nome" com `RENAME_MESSAGES` e `RENAME_LIMITS`; botão "Criar organização"; sucesso redireciona para `/organizations/<id>` com o aviso "Organização <nome> criada", pelo mecanismo de `?notice=` que a página da organização já usa (`OrganizationNotice`, `navigation.ts`).
- Web: `email_unverified` da criação mostra "Confirme seu email para criar uma organização." com o link para `/account` (como `unverified` de `refusedState`); `too_many_requests`, o texto comum de `@/lib/api/problems`.
- Commits: escopo `api/organizations` na `01-api` e `web/organizations` na `02-web` (`CONTRIBUTING.md`).

## Convenções

- A API só se chama do servidor, por um `*.api.ts` da feature que recebe o cliente; a ação cria o cliente com `getAuthenticatedApi()` e trata o 401 com `endRefusedSession()` (`apps/web/AGENTS.md`, Regras do app; `docs/web/how-to/chamar-uma-rota-da-api.md`; `docs/web/how-to/proteger-uma-pagina.md`).
- A página é fechada e faz a checagem real com `getCurrentUser()`, num componente com `await connection()`, dentro de `<Suspense>` (`apps/web/AGENTS.md`, Regras do app; `docs/web/reference/sessao.md`).
- O formulário fica fora de `<Suspense>` e mostra os erros pelo padrão de `FormAlert`/`FormField`/`useFieldChecks` (`apps/web/AGENTS.md`, Regras do app; `docs/web/reference/componentes.md#erros-de-formulário`).
- Nunca o `detail` da API: as mensagens saem de um mapa por código, por `problemMessage()` (`docs/web/reference/componentes.md#erros-de-formulário`; `spec.md`, Limites).
- Rota nova: `page.tsx` em `src/app/`, lógica em `src/features/`; imports `app` → `features` → `components` e `lib`, sem arquivo barril; uma feature não importa outra (`apps/web/AGENTS.md`; `docs/web/reference/arquitetura.md`, Pastas, Fluxos de uma feature e Regras do dependency-cruiser).
- Caminho com aviso em `src/lib/navigation.ts`, agrupado pela página de destino; o sucesso que muda de página aparece na página de destino (`docs/web/reference/arquitetura.md#caminhos-com-aviso-ou-com-token`).
- Antes de escrever código Next, a documentação empacotada em `apps/web/node_modules/next/dist/docs/` (`apps/web/AGENTS.md`, Fontes de consulta); a skill `shadcn` para o formulário.
- Testes: Vitest para `*.api.ts`, ações e views; Playwright contra a API falsa, com axe na página nova, com e sem erro (`docs/web/reference/testes.md`, Unidade, e2e, Acessibilidade e API falsa; `spec.md`, Limites).
- Interface em pt-BR, código em inglês (`apps/web/AGENTS.md`, Projeto).
- Commit em Conventional Commits, inglês, escopo `web/organizations` (`CONTRIBUTING.md`, Escopos), por exemplo `feat(web/organizations): create an organization`.

## Ações ⚠️ previstas

Nenhuma. A task não muda a API, o cadastro, o aceite de convite nem a saída; não adiciona dependência nem componente shadcn (usa os de `src/components/` que o rename já usa); não cria migração.

## Decisões e respostas

- Q-002 (instrucao): Ajuste da 001 vira a spec 002 de continuação, que referencia a 001 (a 001 está done e congelada). Solução escolhida: rota POST /organizations na API (quem cria vira proprietário) e, no web, 'Criar organização' a partir da lista, para qualquer usuário logado (não só quem está sem organização).
- Q-010 (instrucao): Usuário aprovou a onda 1, mas pediu para não implementar agora: a spec fica em plan, sem transition para implement nem disparo, até ele pedir.
- Q-011 (pergunta): A Q-010 mandava não implementar até você pedir. Chamar /mass-spec-ai agora é o pedido para implementar a onda 1 (01-api)? → Sim, implementar.
- Q-012 (pergunta): Destino dos merges da spec 002? → A: branch da spec.
- Q-013 (pergunta): A onda 1 tem uma task só (01-api): roda na worktree principal ou numa worktree própria? → Worktree principal.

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
