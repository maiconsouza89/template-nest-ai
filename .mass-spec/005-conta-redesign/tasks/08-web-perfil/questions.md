# Perguntas e instruções: 005-conta-redesign / 08-web-perfil

Escrito só pelo comando `question`. Não edite à mão.

## Q-08-001 · pergunta · implement
- **Quando:** 2026-12-16T19:29:44Z
- **Texto:** Textos do alerta do formulário do Perfil (plan.md, Desenho: texto que o quadro traz e nenhum documento dá → perguntar). (1) O quadro 'account-profile / invalid / 1440' (404:11158) traz o título 'Corrija o campo para salvar o perfil'; nem o spec.md (Aba Perfil, Área da conta no web) nem docs/web/reference/paginas-de-conta.md (Conta) dão esse texto (só o report.md da 01-design o lista). (2) O título do alerta de erro do formulário (API fora, erro não ligado ao campo) não aparece em quadro nem documento; usei 'Não foi possível salvar o perfil', no molde de 'Não foi possível salvar o nome' da organização (docs/web/reference/organizacoes.md). Já implementei com os dois textos e tudo passa; opções: A) aceitar os dois como estão (recomendado); B) dar outros textos. Também para registro (não bloqueia): o quadro põe o selo 'Email não verificado' e o badge 'Administrador do sistema' no cabeçalho da área (ao lado do email e do nome), e o campo Email só leitura dentro do formulário, antes do Salvar; segui o quadro, e por isso a view AccountProfile só compõe o formulário e a data, e o Person ganhou os slots opcionais nameEnd/emailEnd.
- **Bloqueia:** sim
- **Resposta:** A (usuário): valem os dois textos, 'Corrija o campo para salvar o perfil' (o do quadro 404:11158) e 'Não foi possível salvar o perfil'. A posição dos selos no cabeçalho e do Email só leitura no formulário, seguindo o quadro, fica registrada sem objeção.
- **Respondida em:** 2026-12-16T19:30:36Z
