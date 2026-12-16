# Rodada 01 de integration

## Veredito

- CA-01: atendido
- CA-02: atendido
- CA-03: atendido
- CA-04: não atendido
- CA-05: atendido
- CA-06: atendido
- CA-07: atendido
- CA-08: não atendido
- CA-09: atendido
- CA-10: atendido
- CA-11: atendido
- CA-12: atendido
- CA-13: atendido
- CA-14: atendido
- CA-15: atendido
- CA-16: atendido
- CA-17: atendido
- CA-18: atendido
- CA-19: atendido
- CA-20: atendido
- CA-21: atendido
- CA-22: atendido
- CA-23: atendido
- CA-24: atendido
- CA-25: atendido
- CA-26: atendido
- CA-27: atendido
- CA-28: atendido
- CA-29: atendido
- CA-30: atendido
- CA-31: atendido
- CA-32: atendido
- CA-33: atendido
- CA-34: atendido
- CA-35: atendido
- CA-36: atendido

## Achados

### 1. Os textos dos dois e-mails não seguem os quadros aprovados (item 5, Limites): CA-04 e CA-08

O `Então` dos dois cenários vale: o teste e2e da API e a pilha real com o Mailpit mostram o assunto certo, o email de quem fez a ação e, na transferência, o link `/organizations/<id>` (`evidence/CA-04.md` e `evidence/CA-08.md`, execuções 1 e 2, saída 0). O que reprova é o Limite "✅ Sempre: seguir os frames aprovados no Figma. Uma diferença que a implementação exija volta para você antes de entrar." (`spec.md`, Limites).

- **Esperado:** os templates com os textos dos quadros da página E-mails, aprovados no gate da onda 2 (Q-012). É também o que o plano da `03-api-propriedade` manda: "com os textos dos frames de e-mail aprovados na `01-design`" (`tasks/03-api-propriedade/plan.md`, linha 28). Se a implementação quisesse outro texto, a diferença iria ao usuário antes. Não há pergunta sobre isso em `questions.md`, e o relatório da `03` registra que a comparação não foi feita: "Os textos dos e-mails não foram comparados aos frames da página E-mails do Figma" (`tasks/03-api-propriedade/report.md`, linha 59).
- **Observado**, no `HEAD` `32f95ed`:
  - `apps/api/src/mail/templates/organization-ownership-transferred.html`. O título e o botão batem. Os dois parágrafos não:

    | Quadro `331:214` | Template |
    |---|---|
    | "ana@example.com **passou a você** a propriedade da organização Acme." | "{{ transferredBy }} **transferiu a você** a propriedade da organização {{ organizationName }}." |
    | "Como proprietário, você gerencia os membros, os convites e a organização, e pode transferir a propriedade ou excluir a organização." | "Como proprietário, você pode gerenciar os membros e os convites, transferir a propriedade e excluir a organização." |

  - `apps/api/src/mail/templates/organization-member-removed.html`. O título e o primeiro parágrafo batem. O segundo não:

    | Quadro `331:254` | Template |
    |---|---|
    | "Você não vê mais as tarefas da Acme. Para voltar, peça um novo convite a um proprietário ou administrador da organização." | "Você não tem mais acesso às tarefas, aos membros e aos convites dela. Se acha que foi um engano, fale com quem removeu você." |

- **Evidência da falha:** `evidence/CA-04.md` e `evidence/CA-08.md`, execução 3: `python3 -I .mass-spec/004-organizacao-redesign/evidence/support/check_email_texts.py ownership-transferred` e `... member-removed`. As duas saem com 1. O script preenche o template com "Acme" e "ana@example.com" e procura nele cada texto do quadro, como o inventário da `01-design` o leu. Os textos dos quadros também estão nas capturas lidas ao vivo nesta rodada: `evidence/CA-36-03-figma-email-ownership-transferred.png` e `evidence/CA-36-04-figma-email-member-removed.png`. O e-mail real também aparece no Mailpit, em `evidence/CA-04.md` e `evidence/CA-08.md`, execução 2, linha `text:`.
- **Para corrigir**, um dos dois caminhos:
  - **Os templates passam a usar os textos dos quadros.** Em `organization-ownership-transferred.html`, `<p>{{ transferredBy }} passou a você a propriedade da organização {{ organizationName }}.</p>` e `<p>Como proprietário, você gerencia os membros, os convites e a organização, e pode transferir a propriedade ou excluir a organização.</p>`. Em `organization-member-removed.html`, `<p>Você não vê mais as tarefas da {{ organizationName }}. Para voltar, peça um novo convite a um proprietário ou administrador da organização.</p>`. Nenhum teste nem documento cita o texto de hoje (`grep` em `apps/` e `docs/`). Depois, `check_email_texts.py` sai com 0 nos dois, os testes `CA-04` e `CA-08` de `apps/api/test/organizations.e2e-spec.ts` continuam passando, e os checks rodam de novo.
  - **Ou o texto de hoje fica,** com a diferença levada ao usuário e a resposta registrada em `questions.md`.

## O que conferi

- **Cenários (itens 1 a 3).** Li o teste de cada cenário: todos seguem o Dado / Quando / Então, e nenhum é enfraquecido. Rodei cada um no `HEAD` `32f95ed`, e cada evidência tem a execução com saída 0 e o teste de fato executado, sem "0 tests":
  - `CA-01` a `CA-11`: `apps/api/test/organizations.e2e-spec.ts`, pelo nome do teste. O arquivo tem também os `CA-01` a `CA-04` de uma spec anterior.
  - `CA-12` a `CA-35`: os e2e do web contra a API falsa, nas portas 3901 e 4901, livres antes. O `CA-33` cobre `invitations` e `sign-up-from-invitation`, com 3 testes; o `CA-35` cobre os dois temas, com 2.
  - `CA-23`: também o teste de view com a data literal, 22/12/2026 (`invitation-table.spec.tsx`). O e2e usa datas relativas a hoje, como pede a lição do `context.md`.
  - **Por fora do teste**, todos de `CA-01` a `CA-35` rodaram contra a pilha real (`evidence/support/exercise.mjs`, gravado por `record.sh real`, todos com saída 0):
    - a API do build (`dist/main`), com o PostgreSQL e o Mailpit do `docker compose`, migrada com `pnpm db:migrate`;
    - o web do build de produção (`next start`, porta 3000);
    - contas criadas pela API e verificadas pelo Mailpit;
    - o "Dado" montado no banco: organizações, vínculos e o instante de entrada de cada um.
  - Casos da pilha real com montagem própria:
    - `CA-05`: uma segunda API, na porta 4001, com o SMTP numa porta fechada. A API responde 200, os papéis mudam no banco e o log registra o `MailConnectionError`.
    - `CA-33`: um segundo web, na porta 3002, cuja API é um proxy (`preview-503-proxy.mjs`) que responde 503 só ao preview.
    - `CA-32`: num navegador sem JavaScript, com o login pelo formulário. A captura está anexada.
    - `CA-35`: o axe nas quatro abas, em `/organizations` e nos quatro diálogos, a 1440px e a 390px, nos temas Claro e Escuro. Nenhuma violação.
  - `CA-04` e `CA-08`: os dois e-mails conferidos no Mailpit, como pede o `breakdown.md`, Evidências previstas: assunto, email de quem fez a ação e link. Nenhum e-mail chegou a quem transferiu nem a quem saiu.
  - `CA-36`: li o Figma de novo, só leitura, pelo `get_metadata`, em 2026-12-15: as seções `384:4071` e `387:11915` e os quadros de e-mail `331:214` e `331:254`.
    - Os 36 quadros de 1440 e os 8 de 390 têm os mesmos node ids e nomes do `inventory-round-02.json`, que a verificação da `01-design` conferiu, e do `report.md` dela. A largura de cada um bate com o nome (`evidence/support/check_figma_live.py`, 0 falhas). O `check_ca36_round02.py` rodou de novo sobre o inventário, com saída 0.
    - Os dois e-mails do Figma têm os assuntos e os textos de Premissas, E-mails. As capturas estão anexadas.
  - Comparação visual da pilha real com os quadros: `/organizations` 1440 (`384:4072`), Membros 1440 (`385:8531`), Membros 390 (`387:12365`) e Zona de perigo 1440 (`385:8595`). A composição, os textos e os botões são os mesmos. As capturas estão anexadas em `CA-30`, `CA-15`, `CA-34` e `CA-27`, e as dos quadros em `evidence/support/figma-*.png`.
- **Contrato (item 4).** O `apps/api/openapi.json` bate com os contratos:
  - `OrganizationResponse` com `memberCount` e `ownerCount`, inteiros e obrigatórios, e o exemplo do contrato da `02`;
  - `InvitationResponse` com `invitedBy` `{ id, email }`, obrigatório, e o exemplo do contrato;
  - `GET /members` com `q` (até 200) e `cursor` como texto, sem `format: uuid`;
  - `POST /{organizationId}/transfer`, com `{ userId }` e 200 `OrganizationResponse`;
  - `DELETE /{organizationId}`, com 204.

  `already_owner` e `member_not_found` estão no Catálogo de `pipeline-http.md`. A tabela de erros do contrato da `03`, as respostas da API falsa e os nomes e exportações do contrato da `05` (`OrganizationTab`, `readOrganization`, `organizationTabPath`, `canManageOwnership`, `roleBadgeLabel`, `OrganizationNoScript`, `OrganizationAvatar`, `not-found.tsx` um nível acima) existem e são cobertos pelos testes. Os avisos dos contratos da `06`, da `07` e da `08` aparecem nos testes e na pilha real. `ORGANIZATION_URL` está em `env.schema.ts`, `.env.example` e `organizations.config.ts`. `pnpm generate` no commit não muda nenhum arquivo.
- **Limites (item 5)**, salvo o Achado 1:
  - **Testes que saíram:** só testes de código que saiu ou mudou de lugar, com substituto. São eles `confirm-card` (Q-016), `step-down`, `member-row`, `organization-members-view` e `list-members.api` de `detail/` (agora em `members/`), `left-notice` (agora `organization-list-notice`) e `organization-cursors`. Nenhum `skip`, `only`, `fixme` ou `todo` novo.
  - **Dependências:** nenhuma nova (`package.json` sem mudança).
  - **Migration:** uma só, a da `02`, só com o índice.
  - **Ações ⚠️:** todas as do diff estão nas Ações ⚠️ previstas dos planos ou em Decisões e respostas:
    - o cursor opaco (`02`);
    - `ORGANIZATION_URL` (`03`);
    - a rota bloqueante e o `not-found.tsx` (`05`);
    - os textos novos e o Salvar desabilitado (`07` e `08`);
    - o `alert-dialog.tsx` e o `ConfirmCard` (`09`, Q-015 e Q-016).
  - **Fora dessas listas:** a mudança do `dialog.tsx` (commit `16af8e0`, onda 3) não está nas Ações ⚠️ previstas da `07` nem da `08`. Não é de um tipo ⚠️ dos Limites, foi levada ao usuário na Q-015 e está documentada em `componentes.md`.
  - **E-mails:** saem depois da transação. `removeMember` e `transferOwnership` chamam `notify()` fora dos métodos `@Transactional()` `writeRemoval` e `writeTransfer`.
- **Convenções (item 6).**
  - **API:**
    - erros com `errorCode` no Catálogo;
    - a resposta pelo mapper, com `.meta`;
    - o template com `link-fallback`;
    - o commit da quebra é `feat(organizations)!:`, com `BREAKING CHANGE:`;
    - o escopo dos commits é a pasta tocada.
  - **Web:**
    - os componentes mudados à mão têm comentário e estão em "O que o template mudou";
    - os avisos estão em `navigation.ts`;
    - o axe roda com diálogos e menus abertos;
    - o `pnpm lint` passa sem cache, com o dependency-cruiser.
- **Checks (item 7)**, rodados por mim na raiz, no `HEAD` `32f95ed`, depois de apagar `apps/web/.next`, com o código de saída de cada um gravado à parte. Todos saíram com 0.

  | Check | Resultado |
  |---|---|
  | `pnpm exec turbo run lint check-types lint:arch --force` | 0 |
  | `pnpm exec prettier --check .` | 0 |
  | `pnpm lint` | 0 |
  | `pnpm exec turbo run build --force` | 0 |
  | `pnpm build` | 0 |
  | `pnpm test` | 0. API: 15 arquivos, 135 testes. Web: 113 arquivos, 836 testes. |
  | `pnpm test:int` | 0. 9 arquivos, 88 testes. |
  | `pnpm test:e2e` | 0. API: 7 arquivos, 222 testes. Web: 354 testes Playwright. |
  | `pnpm generate` | 0, sem diferença no código. |

- **Documentação.**
  - **Documentos:** estão atualizados todos os do Plano de integração do `breakdown.md`: `docs/api/reference/organizacoes.md`, `email.md`, o Catálogo de `pipeline-http.md`, `docs/web/reference/organizacoes.md`, `organizacao-ativa.md`, `paginas-de-conta.md`, `arquitetura.md`, `componentes.md` e `testes.md`.
  - **Glossário:** tem **Transferência de propriedade**, **Zona de perigo**, **Área da organização** e a **Organização** atualizada.
  - **Changelog:** a entrada de `docs/CHANGELOG.md` está sob "Não lançado", com a quebra de `invitedBy`, o cursor, a migration e a variável nova.
  - **ADR:** a decisão da Q-010 está no ADR 0024.

## Observações de convenção

1. **`apps/web/AGENTS.md`** ainda enuncia "Um componente dinâmico fica dentro de `<Suspense>`" sem a exceção da área da organização. A exceção está nas Convenções do `context.md`, no ADR 0024 e em `docs/web/reference/arquitetura.md`. A Q-021 deixa a decisão para o gate final.
2. **O `!` da entrega:** o commit da quebra (`c9e4d117`) leva `!` e `BREAKING CHANGE:`, mas o commit de documentação da integração (`32f95ed`) não. Com o squash da `main`, o título do PR precisa do `!` (`breakdown.md`, Plano de integração, "o commit com `!`").
3. **Abas no celular:** a 390px, a faixa das abas rola na horizontal e corta "Zona de perigo" na borda (`evidence/CA-34-03-real-members-owner-390.png`). É a pendência do design, "'Zona de perigo' encostada na borda das abas no celular", aceita na Q-012. No código ficou com rolagem.
4. **`CA-34`:** o e2e confere a tabela com `toBeHidden()`. Ela existe no HTML, escondida pelo CSS abaixo de 768px, e não é lida por leitor de tela. Na pilha real, a tabela também não aparece.
5. **Sem JavaScript**, o `getByText` do Playwright não achou o texto do `<noscript>` na pilha real, embora a página o mostre (captura de `CA-32`). Conferi pelo `innerText` do `main`. O e2e do repositório o acha pelo `visibleText`.
6. **Evidência na pilha real:** o `next start` avisa que não combina com `output: standalone`, mas serve a página. O aviso já existia, e a lição da spec `001-tasks` o usa assim.
7. **Ordem de leitura do Figma:** os quadros de telas estão no modo Dark da página. A comparação visual foi entre o tema Claro do web e o Escuro do quadro, como na verificação da `01-design`.
