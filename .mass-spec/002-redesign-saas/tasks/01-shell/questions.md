# Perguntas e instruções: 002-redesign-saas / 01-shell

Escrito só pelo comando `question`. Não edite à mão.

## Q-01-001 · decisao · implement
- **Quando:** 2026-12-14T14:06:11Z
- **Texto:** Regressão da 01-shell falhou em pnpm test:e2e (web), de forma intermitente: task-edit.e2e-spec.ts CA-28 (4 de 7 execuções do arquivo) abre com o diálogo 'Escolha a organização', e CA-27 falhou uma vez no axe (document-title). Hipótese: signIn de support.ts espera header(page) conter a conta, e header agora é o sidebar, que mostra a conta antes de a escolha da organização terminar. O CLI não reabre verified para fixing; disparo um implementador de correção na task, fora do loop de rodadas (orchestrate.md, Merges, passo 3), e só marco merged com todos os checks passando. A correção não passa pelo verificador da task: o verificador de integração a confere.

## Q-01-002 · pergunta · implement
- **Quando:** 2026-12-14T14:38:22Z
- **Texto:** A correção da regressão (cc99ba8) mudou o helper sidebar de support.ts de page.locator('[data-sidebar="sidebar"]'), como o contract.md da 01-shell define, para page.getByRole('complementary', { name: 'Menu lateral' }), porque o seletor CSS enxerga o sidebar atrás do diálogo de escolha da organização e fazia signIn retornar cedo. Aceitar o desvio e atualizar o contract.md, ou manter o seletor do contrato e corrigir de outro jeito?
- **Opções:** A) aceitar e atualizar o contract.md | B) manter o contrato e corrigir signIn de outro jeito
- **Recomendada:** A
- **Resposta:** A) Aceitar o desvio e atualizar o contract.md
- **Respondida em:** 2026-12-14T14:59:53Z
- **Impacto:** tasks/01-shell/contract.md
