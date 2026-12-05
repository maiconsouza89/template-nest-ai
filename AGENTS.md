# AGENTS.md

## Projeto
API em NestJS, template para workflow de desenvolvimento com IA. ESM, Vitest, PostgreSQL com Drizzle, validação com Zod.

## Comandos

```bash
docker compose up -d        # PostgreSQL e Mailpit locais
pnpm start:dev              # app em watch

# checks da entrega
pnpm lint                   # oxlint, tsc, regras de arquitetura e formatação
pnpm build
pnpm test                   # unitários
pnpm test:int               # integração (PostgreSQL em container; precisa de Docker)
pnpm test:e2e               # e2e (PostgreSQL em container; precisa de Docker)
```

Os demais scripts estão no `package.json`; cada um é explicado no documento de `docs/` do assunto.

## Arquitetura
Modular por feature: cada feature é um módulo Nest em `src/<feature>/` com controller, service, repositório, schemas e testes juntos, e outra feature só usa o que ele exporta. Siga SOLID: o controller cuida de HTTP, o service da regra de negócio, o repositório do acesso a dados; dependa de abstrações injetadas por token e provider do Nest. Pondere YAGNI em toda mudança: escreva só o que a tarefa pede hoje, e cada abstração, opção ou ponto de extensão entra quando um uso real o pede. `src/tasks/` é a feature de referência: para criar uma feature, copie-a seguindo `docs/how-to/criar-uma-feature.md`.

O detalhe de cada módulo e de cada convenção (configuração, erros, logs, banco, testes...) está em `docs/`:
- `docs/reference/`: um documento por módulo ou assunto. Leia o do que a tarefa toca antes de mexer nele.
- `docs/how-to/`: receitas de tarefas recorrentes (variável de ambiente, erro de domínio, migration, teste com banco...).
- `docs/reference/arquitetura.md`: as fronteiras que o `pnpm lint` verifica.
- `docs/adr/`: o porquê das decisões.
- `docs/glossario.md`: os termos do projeto.

## Fontes de consulta
Em toda tarefa que toca código Nest, carregue antes as skills do Nest que cobrem a tarefa (`nestjs`, `nestjs-feature`, `nestjs-data`, `nestjs-auth`, `nestjs-testing`, `nestjs-production`). Antes de adicionar uma biblioteca, veja se há pacote first-party do Nest (skill `nestjs`, `references/docs-map.md`). Quando as fontes divergirem, vale a primeira:
1. Skills oficiais do Nest (instale ou atualize com `pnpm dlx @nestjs/skills add --agent claude`). Para o Drizzle, a skill oficial `drizzle`, que vem do `drizzle-kit` instalado e que o `pnpm install` liga em `.claude/skills/`.
2. Context7 (MCP `context7`: `resolve-library-id`, depois `query-docs`).
3. Documentação oficial na web (índice: https://docs.nestjs.com/llms.txt).

O código fica alinhado às recomendações dessas fontes. Quando um motivo concreto justificar divergir delas, leve a decisão ao usuário antes de implementar: o que a fonte recomenda, o que você propõe, por que compensa e o custo de cada caminho.

Consulte o Context7 antes de adicionar ou atualizar uma biblioteca e antes de usar uma API dela que o repositório ainda não usa; ao adicionar, confira a versão estável mais recente; ao migrar de versão ou corrigir erro de biblioteca, leia o guia de migração antes. O código do repositório mostra a API da versão instalada. Sem a biblioteca no Context7, use a web e diga isso.

## Fluxo de entrega
No Claude Code, numa entrega de implementação (código novo ou alterado), antes de reportar como pronta:

1. Rode a skill `/simplify` sobre as mudanças.
2. Depois rode a skill `/code-review` sobre as mudanças.
3. Depois rode a skill `/documentation-writer` para registrar a evolução em `docs/` (veja Documentação). Tire tipo, público, objetivo e escopo da própria mudança; pergunte ao usuário só o que ela não responder.
4. Por fim, rode os checks da seção Comandos e só encerre com todos passando. Se um falhar, corrija e rode todos de novo.

Se uma etapa não se aplicar, diga na mensagem final qual foi pulada e por quê. Os checks não se pulam: se um não puder rodar no ambiente (por exemplo, sem Docker), diga qual e por quê, e não reporte a entrega como pronta.

## Documentação
Toda evolução fica em `docs/`, segundo o Diátaxis:
- `docs/tutorials/`, `docs/how-to/`, `docs/reference/`, `docs/explanation/`: atualize os documentos afetados e crie os que faltarem. Módulo, comando ou convenção nova ganha seu lugar aqui.
- `docs/adr/`: decisão de arquitetura ou tecnologia difícil de reverter (skill `adr-writer`).
- `docs/CHANGELOG.md`: uma entrada por entrega (`### <data> — <título>`), com o que mudou e links para os documentos tocados, sob `## Não lançado` (crie o título se não existir).
- `docs/glossario.md`: use os termos dele e acrescente os novos.
- `docs/product/`: pesquisas (`research/`) e specs (`specs/`) feitas antes de implementar uma mudança grande. Registram a decisão do momento e não são atualizadas depois da entrega; o estado atual fica nas pastas acima. Ao implementar uma spec, siga-a e leve ao usuário o que precisar mudar nela.

Este `AGENTS.md` só muda quando o fluxo de trabalho muda; o resto da evolução do projeto vai para `docs/`.

## Commits
Conventional Commits em inglês (`<tipo>(<escopo>): <descrição>`); tipos, escopos, `!`/`BREAKING CHANGE:` e versões no `CONTRIBUTING.md`.
