# Saída da conferência do passo 13 (verificador de fluxos)

Arquivo `andaime-ai` (`8SjHWJkycDnfMhSkUfLpI2`), lido só por `use_figma` e `get_screenshot`, sem edição, em 2026-12-18.

## walk_sections.js (22:5 e 22:6)

A árvore de seções transcrita em `observed-sections.json` (ids na ordem de x). Primeiro nível de 22:5: `154:7 Conventions` (quadro) e as seções
`527:26549 Autenticação`, `527:26555 Convites`, `527:26558 Shell`, `527:26564 Tarefas`, `527:26570 Organizações`, `527:26577 Conta`,
`527:26581 Paleta de comandos`, `527:26584 Primeiros passos`. Primeiro nível de 22:6: `527:29375 Autenticação`, `527:29381 Convites`,
`527:29384 Shell`, `527:29389 Tarefas`, `527:29395 Organizações`, `527:29402 Conta`, `527:29406 Primeiros passos` (sem Paleta: o celular não tem quadro de paleta).

## check_step13.js, 22:5 (Telas no computador)

```
problems: []            overlaps: []            oldSections: []
counts: {frames: 157, framesInSections: 157}    idNameHash: 3bd88946    dupNames: []
detached: 0             textOut: []             fieldFails: []          controlFails: [] (só no celular)
moldCounts: {AuthSplit: 37, ShellFrame: 118, "-": 2}   noMold: [171:289, 342:3269]  (not-found e error, fora dos dois moldes)
flows: 30 seções de fluxo, todas com sameY = true; primeiro de cada uma:
  Entrar login/default · Criar conta register/default · Confirmar o email verify-email/default · Esqueci forgot-password/default
  Redefinir reset-password/default · Cadastro a convite register-invitation/default · Aceitar convite accept-invitation/default
  Início home/default · Menu lateral home/collapse-sidebar · Menu da conta e tema home/account-menu · Seletor home/organization-menu
  404 e erro not-found/default · Lista tasks/with-data · Criar tarefa task-new/default (… tasks/toast por último) · Ver tarefa task-detail/default
  Editar task-detail/edit · Excluir task-detail/delete-dialog · Lista (org) organizations-list/default · Criar organização new-organization/default
  Geral e logo organization-general/owner · Membros organization-members/owner · Convites da org. organization-invitations/owner
  Zona de perigo (org) organization-danger/owner · Perfil e foto account-profile/default · Segurança account-security/default
  Zona de perigo (conta) account-danger/default · Paleta command-palette/empty · Atalhos command-palette/shortcuts
  Etapas getting-started/organization · Cartão no menu lateral shell/getting-started-1
trails (GettingStartedSteps, conjunto 523:2577, layoutMode HORIZONTAL; marcadores com y relativo ao quadro):
  463:21762 organization   current=organization, labels=all  y 336/336/336/336  x 513<643<773<903  done,current,pending,pending  caixa 460,336,520×52  centro 720 = coluna 720  dentro do quadro
  463:21835 invitations    current=invitations, labels=all   y 234×4             x 513<643<773<903  done,done,current,pending     caixa 460,234,520×52  centro 720 = 720
  463:21938 invalid-email  current=invitations, labels=all   y 194×4             x 513<643<773<903  done,done,current,pending     caixa 460,194,520×52  centro 720 = 720
  463:22048 task           current=task, labels=all          y 304×4             x 513<643<773<903  done,done,done,current        caixa 460,304,520×52  centro 720 = 720
  aboveForm/overlapSiblings desta execução: false/["GettingStartedSteps"], porque o filtro incluía a própria trilha (corrigido no script);
  recalculado em compare.py a partir de siblings: a trilha fica acima de todo o formulário nos quatro.
textos visíveis (CA-55 a CA-66):
  463:21762 Email confirmado · 2 · Organização · 3 · Convites · 4 · Primeira tarefa · Organização · Nome da organização · Minha organização · Continuar
  463:21835 … · Convites · Emails · bruno@acme.com.br, carla@acme.com.br · Até 10 emails, separados por vírgula ou por linha. · Papel · Membro · Enviar convites · Voltar · Pular por agora
  463:21938 … · Convites · Corrija o campo para enviar os convites · Confira os emails: carla@ · Emails · bruno@acme.com.br, carla@ · Confira os emails: carla@ · Papel · Membro · Enviar convites · Voltar · Pular por agora
  463:22048 … · Primeira tarefa · Título · Revisar o contrato do fornecedor · Criar tarefa · Voltar · Pular por agora
```

## check_step13.js, 22:6 (Telas no celular)

```
problems: []            overlaps: []            oldSections: []
counts: {frames: 62, framesInSections: 62}      idNameHash: 34888b5d    dupNames: []
detached: 0             fieldFails: []          controlFails: []
textOut: [464:2077 "Concluída", 464:2077 "3"]   (o chip sob a borda esmaecida, CA-26; igual à rodada 02 e ao gate-fix-2)
moldCounts: {AuthSplit: 32, "-": 30}  — os 30 sem AuthSplit: 28 com o quadro SidebarInset (Topbar) do celular e 172:300 / 343:1520 com AuthLayout (lido à parte; igual à rodada 02)
flows: 27 seções de fluxo, todas com sameY = true; o estado padrão (ou o da rota) primeiro em todas
trails:
  464:2891 invitations/390  current=invitations, labels=current  y 88×4  x 54.8<140.3<225.8<311.3  done,done,current,pending
           só "Convites" com nome; caixa 24,88,342×52; centro 195 = coluna 195; dentro do quadro; formulário a partir de y 160
  textos: Andaime · 3 · Convites · 4 · Convites · Emails · bruno@acme.com.br, carla@acme.com.br · Até 10 emails, separados por vírgula ou por linha. · Papel · Membro · Enviar convites · Voltar · Pular por agora
```

## Componentes (22:4), leitura à parte

```
523:2577 GettingStartedSteps (COMPONENT_SET, em 523:2309 "Getting Started Steps", página Componentes)
  523:2343 current=organization, labels=all      HORIZONTAL 520×52
  523:2381 current=organization, labels=current  HORIZONTAL 342×52
  523:2419 current=invitations, labels=all       HORIZONTAL 520×52
  523:2458 current=invitations, labels=current   HORIZONTAL 342×52
  523:2497 current=task, labels=all              HORIZONTAL 520×52
  523:2537 current=task, labels=current          HORIZONTAL 342×52
523:2342 GettingStartedStep (COMPONENT_SET): state=done (523:2314), state=current (523:2324), state=pending (523:2333)
Rótulos das variantes labels=current (x, y, largura, altura relativos à variante; textAutoResize):
  523:2381 "Organização"      86,32  86×20 HEIGHT
  523:2458 "Convites"        171,32  86×20 HEIGHT
  523:2537 "Primeira tarefa" 257,32  86×40 HEIGHT   ← quebra em duas linhas e vai até y 72 numa variante de 52px (e até x 343 numa de 342)
```

## Conventions (154:7)

Lido por texto: tem as regras novas "Página" (uma Section por funcionalidade, uma por fluxo, as listas do contrato, o celular sem a Section do fluxo sem quadro),
"Estados" (uma linha por fluxo, estado padrão primeiro, diálogos no fluxo que os abre, `tasks / toast` fechando Criar tarefa) e "Primeiros passos"
(GettingStartedSteps horizontal acima do title, 520px centrada com a coluna de 380px no computador, labels=current no celular).

## compare.py

Ver `compare.out`.
