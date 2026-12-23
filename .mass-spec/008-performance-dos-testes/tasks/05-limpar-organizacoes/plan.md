# Plano de 05-limpar-organizacoes

## Desenho

- **E2E da área** (só estes mudam): `apps/web/test/e2e/organization-*.e2e-spec.ts` (14 arquivos), `organizations-list.e2e-spec.ts`, `active-organization*.e2e-spec.ts` (3) e `invitations.e2e-spec.ts`.
- **Vitest da área**: `apps/web/src/features/organizations/`, `invitations/` e `active-organization/`, só arquivos `*.spec.ts(x)`. As ações de `organizations/` já têm `actions.spec.ts`. Faltam, e esta task cria (CA-17): `apps/web/src/features/invitations/actions.spec.ts` e `apps/web/src/features/active-organization/actions.spec.ts`.
- **Regra que decide**: `docs/web/reference/testes.md`, seção "O que vai em cada camada" (contrato da `03-regra-e-varreduras`).
- **Leituras do axe**: `tasks/03-regra-e-varreduras/evidence/axe-inventory-after.md`, na pasta da spec. O dono vale por combinação (página, estado, tema, largura), não por página; nenhuma leitura sai nesta task.
- **Evidências**, em `evidence/` da task: `inventory.md` (passo 1), `removed.md` (a tabela da limpeza) e `breaks/<n>.txt` (a saída da prova que falha em cada quebra).
- **Documentação**: `docs/web/reference/testes.md`, a tabela dos `actions.spec.ts` e o que mais mudar, e uma entrada em `docs/CHANGELOG.md`.
- **Ambiente**: todo comando do e2e do web roda com `E2E_WORKERS=1 E2E_WEB_PORT=3950 E2E_FAKE_API_PORT=4950` (`breakdown.md`, Recursos compartilhados: outras duas limpezas rodam ao mesmo tempo nesta máquina). Antes do primeiro e2e, apague `apps/web/.next` (`.mass-spec/context.md`, Lições).

## Passos

1. **Inventário.** Rode `pnpm --filter web exec playwright test --list` filtrado pelos arquivos da área e anote o total (o `spec.md` contou 174 antes das entregas anteriores). Em `evidence/inventory.md`, uma linha por teste da área: arquivo, nome, a regra que ele prova em uma frase, e a classe pela regra das camadas: **fica** (caminho feliz de uma ação; o erro escolhido do formulário; foco, teclado, layout, acessibilidade, sem JavaScript; Server Component assíncrono) ou **candidato a sair** (outra mensagem de erro da API, outra validação, redirecionamento ou aviso que a Server Action decide; ou a mesma regra já provada por outro e2e). Para cada candidato, a prova que fica: o teste do Vitest ou o outro e2e, com arquivo e nome. Cada formulário mantém um erro no e2e: diga qual.
2. **CA-17, antes de tirar qualquer e2e dessas duas ações.** Crie os dois arquivos do Desenho, no molde de `apps/web/src/features/organizations/leave/actions.spec.ts` (mesmos mocks de `next/navigation`, `next/headers` e do cliente da API). Cada `describe` leva `CA-17` no nome. Para cada ação exportada de `invitations/actions.ts` e de `active-organization/actions.ts`: um teste do sucesso (o que grava, para onde redireciona) e um para cada recusa da API que o código trata (leia os `switch`/`if` sobre o problema devolvido; cada ramo ganha um teste). Um ramo sem teste é achado. `pnpm --filter web test` passa.
3. **Fechar as provas que faltam.** Para um candidato sem prova no Vitest, escreva o caso no `actions.spec.ts` (ou no spec do componente) que já cobre aquela ação. Se a regra só pode ser provada no navegador, o teste volta para **fica**. Nenhum e2e sai sem prova: isso seria uma ação ⚠️ que este plano não prevê.
4. **A quebra de cada candidato.** Um por vez: quebre a regra no código de `apps/web/src/` (não num teste), rode a prova que fica e guarde a saída da falha em `evidence/breaks/<n>.txt`; desfaça a quebra com `git checkout -- <arquivo>`. Se a prova não falha, ela não prova a regra: corrija a prova ou devolva o e2e para **fica**. Uma quebra pode servir a vários candidatos da mesma regra. Ao fim, `git status --short -- apps/web/src` só mostra arquivos `*.spec.*`.
5. **Retirar.** Apague os e2e candidatos. Um teste que prova várias regras perde só os passos das regras retiradas, se as outras ficam; uma função de apoio do arquivo que ficou sem uso sai; `support.ts` e arquivos de outra área não mudam. Um teste que fica com o ID de um cenário antigo (`CA-xx`) mantém o ID no nome. Nenhuma asserção dos que ficam é afrouxada, nenhum `skip`, nenhum retry.
6. **A tabela.** `evidence/removed.md`, no formato de `breakdown.md`, Decisões transversais: uma linha por teste retirado, com a regra, a prova que fica e a quebra que a fez falhar (com o arquivo de `evidence/breaks/`). No topo, o total de testes da área antes e depois, pelo `--list`. Este é o cenário CA-16: não há teste com o ID no nome; a prova é a tabela com as saídas.
7. **Documentação.** A entrada do changelog (`### <data> — <título>`, sob `## Não lançado`) diz quantos e2e saíram da área e aponta para a regra em `testes.md`. Um `actions.spec.ts` novo entra na tabela "Hoje têm" de `testes.md`. Corrija em `docs/web/` qualquer frase que cite um teste retirado (`grep` pelo nome do arquivo e do teste).
8. **Fluxo de entrega e checks** (`AGENTS.md`): `/simplify`, `/code-review`, depois `pnpm lint`, `pnpm lint:docs`, `pnpm build`, `pnpm test`, `pnpm test:int` e `pnpm test:e2e`, com o ambiente do Desenho. No retorno: o total de e2e da área antes e depois, e o tempo dos arquivos da área antes e depois, com 1 worker.
9. **Do orquestrador, depois do retorno**: atualizar a branch com a integração, push, pull request em rascunho com a tabela de `removed.md` no corpo, e 3 execuções do CI do mesmo commit, uma por vez, com a mediana comparada à da entrega anterior (5 min 23 s na `03-regra-e-varreduras`).

## Convenções

- Uma regra, uma prova, e o que fica em cada camada: `docs/web/reference/testes.md`, "O que vai em cada camada".
- Antes de remover um e2e, apontar o teste que fica e mostrar que ele falha com a regra quebrada; registrar a tabela: `spec.md`, Limites.
- O `actions.spec.ts` fica ao lado do `actions.ts`, no projeto `node` do Vitest: `docs/web/reference/testes.md`, parágrafo sobre o `actions.spec.ts`.

## Ações ⚠️ previstas

Nenhuma. O código de `apps/web/src/` que não é teste termina igual ao que começou; nenhuma dependência entra; nenhum e2e sai sem outra prova.
