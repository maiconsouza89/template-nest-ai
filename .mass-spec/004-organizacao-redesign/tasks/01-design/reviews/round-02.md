# Rodada 02 de 01-design

## Veredito

- CA-36: atendido

## Achados

Nenhum. Os dois achados da rodada 01 estão resolvidos:

1. **CA-32 (achado 1).** O quadro `organization-general / no-javascript / 1440` (`385:8499`) saiu, e nenhum quadro da aba Geral tem o aviso. O quadro novo `organization-members / no-javascript / 1440` (`396:11526`) é a aba Membros do `owner`, com a aba **Membros** marcada. Nele, "Para gerenciar a organização, ligue o JavaScript do navegador." fica entre as abas e a busca (y 19298 < 19358 < 19402), acima da tabela Membro, Papel e Desde com as 20 linhas e **Carregar mais**. **Convidar** e os menus "⋯" continuam como em `organization-members / owner / 1440`, pela Q-01-001. Isso bate com a linha nova do `contract.md`, com o CA-32 e com o contrato da `05-web-area` (Aviso sem JavaScript, acima do conteúdo da aba; a aba Geral não o usa).
2. **Página "Organização não encontrada" (achado 2).** O quadro `organization / not-found / 1440` (`385:8279`) mostra "Organização não encontrada", "Ela não existe ou você não é membro dela." e o link **Ver suas organizações**, sem "Ver as tarefas", com o ícone de organização no lugar do de tarefas. Esses textos são os de `docs/web/reference/organizacoes.md`.

### O que passou

Conferido pelo `evidence/figma/check_ca36_round02.py` sobre o `evidence/figma/inventory-round-02.json`. O inventário é uma leitura nova do arquivo Figma pelo MCP, só leitura, feita por mim nesta rodada. A conferência corresponde à execução 49 de `evidence/CA-36.md`: saída 0, nenhuma falha. As capturas dos dois quadros corrigidos são as execuções 50 e 51. As capturas da rodada 01 (execuções 2 a 47) continuam valendo para os quadros que não mudaram. Os textos, as instâncias e as linhas desses quadros foram relidos, e são os mesmos.

- **Contrato:** 36 quadros de 1440 e 8 de 390, nem mais nem menos, na grafia do "Conventions" (Observação 1).
- **Cenários:** cada cenário de CA-12 a CA-35 que mostra uma tela tem um quadro com os rótulos do cenário escritos do mesmo jeito. A tabela cenário → quadro → node id é a da rodada 01, com o CA-32 em `396:11526`. O CA-33 fica fora (Observação 6).
- **Estados da Q19:** lista, formulário, área e diálogos, como na rodada 01.
- **Conventions:** nenhum nó desanexado. Nenhum preenchimento, contorno, respiro, espaço, raio ou texto fica sem variável ou estilo, nem dentro das instâncias. Nenhum quadro fixa um modo. As larguras são 1440 e 390, e as alturas mínimas, 900 e 844. As duas páginas de telas estão com o modo Dark da coleção Semantic.
- **Texto mais largo:** o nome e os emails longos aparecem cortados com reticências, também no quadro novo. Nenhum texto passa da borda da `TableCell` nem do quadro.
- **CA-35:** todos os pares de texto da coleção Semantic têm contraste de pelo menos 5,6 no Claro e 4,93 no Escuro.
- **E-mails:** `member-removed` (`331:254`) e `ownership-transferred` (`331:214`) têm os assuntos e os textos de Premissas, E-mails.
- **Limites:** o diff `1e2f9d3..6ef4792` só toca `.mass-spec/004-organizacao-redesign/tasks/01-design/`. Nenhum arquivo do repositório nem teste mudou, e não há ação ⚠️. As páginas Componentes, Marca, Fundamentos, Arquivo e E-mails, e as outras seções das telas, não têm nó com id a partir de `380:`. O Dialog (`123:387`) e o DropdownMenu (`128:843`) já existiam.
- **Checks**, rodados por mim na worktree, no commit `6ef4792`, todos com saída 0:
  - `pnpm lint`, refeito sem cache como `pnpm exec turbo run lint check-types lint:arch --force`, com 6 tasks e 0 em cache, mais `pnpm exec prettier --check .`.
  - `pnpm build`, como `pnpm exec turbo run build --force`, depois de apagar `apps/web/.next`.
  - `pnpm test`, refeito com `--force`: API com 121 testes, web com 644.
  - `pnpm test:int`: 9 arquivos e 77 testes.
  - `pnpm test:e2e`, com `E2E_WEB_PORT=3913 E2E_FAKE_API_PORT=4913`: API com 7 arquivos e 193 testes, web com 295 testes Playwright.

## Observações de convenção

1. **Quadros escuros e quadro da rota sem `default`.** Os cinco quadros `... / 1440 / dark` do contrato não existem, e os quadros das rotas não levam `default` no nome (`organizations / 1440`, `dialog-invite / 1440` etc.). É o que o "Conventions" (`154:7`) manda, e o contrato aceita a grafia dele. O `report.md` registra a diferença.
2. **Páginas no modo Dark.** As páginas Telas no computador e Telas no celular estão com o modo Dark da coleção Semantic escolhido na página. As capturas saíram no escuro, e quem abrir o arquivo no gate verá tudo no escuro.
3. **O aviso sem JavaScript é um parágrafo simples** (`p`, texto com estilo), sem Alert, entre as abas e a busca. O contrato da `05-web-area` só pede o `<noscript>` com o texto acima do conteúdo da aba, então não há conflito. Vale o usuário confirmar no gate, junto com a Q-01-001: **Convidar** e os menus "⋯" continuam visíveis sem JavaScript, mas não funcionam.
4. **O `contract.md` mudou no commit do implementador.** A troca da linha `organization-general / no-javascript` pela `organization-members / no-javascript` é a decisão Q-01-001, registrada pelo orquestrador. O commit `6ef4792` também traz os arquivos da rodada 01 do verificador (`reviews/round-01.md`, `evidence/`).
5. **Textos sem fonte no repositório** (lista da Observação 4 da rodada 01), que as tasks do web vão copiar. Vale o usuário confirmar no gate.
6. **CA-33 sem quadro.** A O14 do brief tira o bug #79 do Figma, e o contrato não o lista. Não contei isso contra a task.
7. **O que o contrato descreve e o quadro não abre:**
   - em `organization-members / admin / 1440`, o menu do `admin` não está aberto;
   - não há quadro da busca com resultado (CA-21);
   - não há quadro da Zona de perigo depois de transferir (CA-27).

   Nada disso mudou desde a rodada 01.
8. **Botões de cancelar dos diálogos:** **Cancelar**, e **Voltar** no de cancelar convite. Na aba Zona de perigo do celular, "Zona de perigo" encosta na borda direita das abas. No `organization-danger / no-eligible / 1440`, a explicação do cartão sem botão fica quase sem respiro embaixo. Nos quadros, Bia é `owner`; nos CA-16 e CA-17 ela é `member`. São as Observações 5, 8, 9 e 10 da rodada 01, sem mudança.
9. **Versão nomeada antes da edição.** O MCP do Figma não lê o histórico de versões. O retorno do implementador cita "antes da rodada 02 da fatia de organização (01-design)" e "fatia de organização, rodada 02 (01-design)", mas não pude confirmar.
10. **Teste do cenário.** A task é só de Figma, então não há teste no repositório. O teste do CA-36 é o `evidence/figma/check_ca36_round02.py` sobre o inventário lido do arquivo, mais as capturas.
