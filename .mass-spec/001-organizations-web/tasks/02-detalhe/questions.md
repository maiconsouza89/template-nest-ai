# Perguntas e instruções: 001-organizations-web / 02-detalhe

Escrito só pelo comando `question`. Não edite à mão.

## Q-02-001 · decisao · implement
- **Quando:** 2026-12-09T05:32:08Z
- **Texto:** Aceito: OrganizationDetail recebe children como função da organização, e cada seção das outras tasks entra no page.tsx chamando essa função, em vez de OrganizationDetail desenhar as seções. Mantém o lugar das seções do contrato de 02-detalhe sem um fluxo importar outro (docs/web/reference/arquitetura.md, Fluxos de uma feature). Os planos da onda 2 usam essa forma.

## Q-02-002 · decisao · implement
- **Quando:** 2026-12-09T05:32:08Z
- **Texto:** Aceito: OrganizationDetail faz a checagem real com getAuthenticatedApi() e o 401 da chamada (redirect para endSessionPath), sem getCurrentUser(). É o padrão do passo 2 de docs/web/how-to/proteger-uma-pagina.md para um componente que chama uma rota fechada.
