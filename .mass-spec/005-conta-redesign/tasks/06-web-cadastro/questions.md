# Perguntas e instruções: 005-conta-redesign / 06-web-cadastro

Escrito só pelo comando `question`. Não edite à mão.

## Q-06-001 · pergunta · plan
- **Quando:** 2026-12-16T16:00:12Z
- **Texto:** No cadastro, um nome só de espaços mostra qual mensagem?
- **Opções:** A: vai à API e o 400 vira 'Use um nome de 1 a 100 caracteres' (convenção atual do cadastro); 'Informe o seu nome' só com o campo vazio | B: aparar no web e mostrar 'Informe o seu nome', como no Perfil
- **Recomendada:** A
- **Resposta:** A: o nome só de espaços vai à API e o 400 vira 'Use um nome de 1 a 100 caracteres' no campo; 'Informe o seu nome' só com o campo vazio.
- **Respondida em:** 2026-12-16T17:18:17Z
- **Impacto:** tasks/06-web-cadastro/plan.md

## Q-06-002 · pergunta · plan
- **Quando:** 2026-12-16T19:07:37Z
- **Texto:** (Reregistrada: a primeira Q-06-002 ficou na worktree da 06, removida no merge.) O quadro register / invalid / 1440 (406:14215) mostra 'Corrija o campo para criar a conta', no singular; o formulário mantém 'Corrija os campos para criar a conta'. Qual vale?
- **Opções:** A: manter o plural do código | B: seguir o quadro, no singular
- **Recomendada:** A
- **Resposta:** A: vale o plural do código, 'Corrija os campos para criar a conta'; o quadro 406:14215 do Figma fica divergente até ser ajustado.
- **Respondida em:** 2026-12-16T19:07:37Z
- **Impacto:** apps/web (título do alerta do cadastro) ou o quadro 406:14215 do Figma
