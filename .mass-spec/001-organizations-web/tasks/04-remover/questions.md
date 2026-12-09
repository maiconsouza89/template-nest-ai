# Perguntas e instruções: 001-organizations-web / 04-remover

Escrito só pelo comando `question`. Não edite à mão.

## Q-04-001 · decisao · implement
- **Quando:** 2026-12-09T13:47:59Z
- **Texto:** A revisão automática de segurança do commit f031bcd apontou, com severidade média, falsificação de conteúdo em detail/organization-notice.tsx: o e-mail dos avisos 'member-removed' e 'member_not_found' vem da query sem validação, então um link forjado mostra um texto inventado no alerta. Mantido como está, sem correção: é o comportamento que as Decisões transversais do breakdown.md aprovado descrevem ('Avisos depois de redirecionar': a query forjada só mostra um texto falso, sem efeito) e o contrato da task repete. O React escapa o texto, não há XSS. Fica para o usuário revisar no gate final; as alternativas sugeridas pela revisão são validar formato e tamanho do e-mail, assinar os parâmetros ou usar um cookie flash.
