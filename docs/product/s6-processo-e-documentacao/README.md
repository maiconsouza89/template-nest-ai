# S6 · Processo e documentação

- **Depende de:** S5
- **Decisões:** Q21, Q22, Q23, Q24
- **Escopo do commit:** `arch` para as regras, `docs` para o resto

## Objetivo

Ajustar o que cerca o código ao tamanho que ele tem agora. Uma regra de arquitetura existe para pegar o que nenhum outro check pega. Uma doc de referência mora junto do módulo que explica. O checklist de revisão aponta para a explicação, sem repeti-la.

## Escopo

**Regras de arquitetura (Q21)**
- Ficam 11 regras em `.dependency-cruiser.cjs`:
  - `feature-public-files-only` e `infra-not-to-feature`;
  - `controller-not-to-data`, `service-not-to-http-or-driver`, `repository-not-to-upper-layers` e `data-access-only-in-data-files`;
  - `no-circular`, `no-orphans`, `not-to-dev-dep`, `not-to-test-code` e `no-non-package-json`.
- Saem `not-to-unresolvable`, `test-libs-only-in-tests`, `no-class-validator` e `no-deprecated-core`. O `errors-not-to-nest` já saiu na S2.
- O `arch:graph` regera `docs/reference/arquitetura.mmd`.

**Documentação (Q22)**
- Referências: uma por módulo de `src/` mais os assuntos transversais.

  | Fica | Absorve |
  |---|---|
  | `configuracao.md` | — |
  | `banco-de-dados.md` | `paginacao.md` |
  | `pipeline-http.md` | `erros.md`, `seguranca-http.md`, `limite-de-requisicoes.md`, `openapi.md`, `logs.md` e `inicializacao.md` |
  | `email.md` | — |
  | `saude.md` | — |
  | `autenticacao.md` | `verificacao-de-email.md` e `redefinicao-de-senha.md` |
  | `autorizacao.md`, `usuarios.md` e `tarefas.md` | — |
  | `testes.md` | — |
  | `arquitetura.md` (novo) | `regras-de-arquitetura.md` e `antipatterns.md` |
  | `entrega.md` (novo) | `imagem-docker.md` e `integracao-continua.md` |

- How-tos (17):
  - `verificar-email-no-ambiente-local.md` e `redefinir-senha-no-ambiente-local.md` viram `testar-emails-no-ambiente-local.md`;
  - `configurar-o-merge-por-squash.md` e `exigir-o-ci-antes-do-merge.md` viram `configurar-o-repositorio-no-github.md`.
- Todos os links de `docs/`, `README.md`, `CONTRIBUTING.md`, `AGENTS.md`, `REVIEW.md`, glossário e ADRs apontam para os nomes novos.

**Checklist de revisão (Q23)**
- `REVIEW.md` com umas 40 linhas:
  - só os itens que nenhuma ferramenta verifica, um por linha, cada um com o link para a seção de `arquitetura.md` que explica;
  - os casos aceitos revistos. Os que deixaram de existir com S1 a S5 saem.

**Fluxo de entrega (Q24)**
- `AGENTS.md`: confirmar que a lista de comandos e as referências a `docs/` estão certas depois das mudanças. As quatro etapas do fluxo ficam. Com a S1, os comandos já mudaram.

**Fecho do roadmap**
- `docs/product/` sai do repositório, como saiu o roadmap da construção (#28). O que tiver ficado de fora vira issue.

## Orientações

- **Regras:** cada regra que fica corresponde a um item de `.claude/skills/nestjs-feature/references/structure.md` ou a uma higiene que o `tsc` e o oxlint não pegam. Uma regra que sai tem de estar coberta por outro check, ou proteger um erro que ninguém comete por acidente. Confira o motivo de cada uma no ADR 0005.
- **Mover docs:** use `git mv` no arquivo que fica, para o histórico seguir. Juntar dois documentos não é concatenar: siga a skill `documentation-writer` (Diátaxis), com uma seção por assunto e sem repetir o que outra referência já diz.
- **Links:** procure `](` e os nomes antigos com `grep -rn` em todo o repositório antes de abrir o PR. Um link quebrado na doc é tão ruim quanto um teste quebrado.
- **Glossário:** cada termo aponta para a referência nova. Termos que só existiam por uma doc que sumiu são revistos.
- **`REVIEW.md`:** quem lê é o revisor, humano ou o `/code-review`. Cada item é uma pergunta que se responde olhando o diff.

## Critérios de aceite

- [ ] `.dependency-cruiser.cjs` tem exatamente as 11 regras listadas, e `npm run lint` passa.
- [ ] `docs/reference/` tem 12 documentos, mais o `arquitetura.mmd`. `docs/how-to/` tem 17.
- [ ] Nenhum link interno quebrado: todo link para um `.md` em `docs/`, `README.md`, `CONTRIBUTING.md`, `AGENTS.md` e `REVIEW.md` aponta para um arquivo que existe.
- [ ] `REVIEW.md` tem até umas 40 linhas, e cada item tem um link para `arquitetura.md`.
- [ ] O `AGENTS.md` lista os comandos que existem no `package.json`.
- [ ] O ADR 0005 está coerente com as 11 regras: atualizado ou substituído pela skill `adr-writer`.
- [ ] `docs/product/` não existe, e o `CHANGELOG` registra a simplificação inteira com links para as referências novas.

## Documentação

Esta tarefa é a própria documentação. A entrada no `CHANGELOG` resume as seis tarefas como uma simplificação do template, sem citar os IDs deste roadmap.
