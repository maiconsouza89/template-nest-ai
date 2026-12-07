# Autenticação no web

Spec aprovada em 2026-12-07. Leva ao web os fluxos de conta que a API já oferece: entrar, sair, continuar logado, criar conta, confirmar o email, recuperar a senha e aceitar um convite. É entregue em seis fatias verticais, depois deste pull request, que é só de documentação.

**Base:** a [pesquisa](../../research/web-autenticacao/relatorio.md) e uma sessão de perguntas com o mantenedor em 2026-12-07.

**Onde cada coisa está:**

- este arquivo traz o que vale para todas as fatias: objetivo, vocabulário, decisões, estrutura, como uma fatia é validada, riscos e pendências;
- cada fatia tem um arquivo próprio, com as mudanças e os critérios de aceite em cenários BDD.

## Objetivo

Ao fim da sexta fatia, um usuário do web consegue:

- entrar, sair e continuar logado por até 30 dias sem perceber as renovações, inclusive com várias abas abertas;
- criar uma conta, entrar direto e confirmar o email pelo link;
- recuperar a senha pelo link, sendo deslogado de todos os aparelhos;
- aceitar um convite para uma organização, com a conta que já tem ou criando uma a partir do convite.

A API só é chamada pelo servidor do web, como manda o [ADR 0018](../../../adr/0018-usar-nextjs-self-hosted-como-web-chamando-a-api-so-do-servidor.md), e os tokens nunca chegam ao JavaScript do navegador.

## Fora do escopo

- **Gestão de organizações, membros, convites e tarefas no web:** o próximo passo do roteiro.
- **Hospedar o web na Vercel:** veja a decisão 10 e as [Pendências](#pendências).
- **Testes de jornada**, que rodam o web contra a API real: veja [Pendências](#pendências).

## Vocabulário

Termos que esta spec usa. Cada um entra no [glossário](../../../glossario.md) quando o que ele nomeia existir: **Fatia** com esta spec, **Sessão** na fatia 1 e **Cadastro a convite** na fatia 6.

- **Sessão**: o login de um navegador no web: um cookie criptografado com o access token e o refresh token, que corresponde a uma família de refresh tokens. Termina no logout, quando a família é revogada ou quando o refresh token vence. _Não confundir_ com o session store do `@nestjs/authentication`: a API não tem sessões.
- **Cadastro a convite**: o cadastro feito a partir do link de um convite. Cria a conta já como membro da organização do convite, com o email verificado e sem organização própria.
- **Fatia**: uma entrega vertical que leva um fluxo do começo ao fim (API, web, testes e documentos) e é validada pelos cenários dela.

## Fatias

| # | Arquivo | O usuário consegue | Muda a API |
|---|---|---|---|
| 1 | [Entrar e sair](fatia-1-entrar-e-sair.md) | Entrar com uma conta que existe, ver `/account` e sair. Quando o access token vence, volta ao login | não |
| 2 | [Continuar logado](fatia-2-continuar-logado.md) | Ficar logado por até 30 dias, com várias abas | não |
| 3 | [Criar conta e confirmar o email](fatia-3-criar-conta-e-confirmar-o-email.md) | Cadastrar-se, entrar direto e confirmar o email pelo link | só o `.env.example` |
| 4 | [Recuperar a senha](fatia-4-recuperar-a-senha.md) | Trocar uma senha esquecida e ser avisado por email | sim |
| 5 | [Aceitar um convite com a conta que já tem](fatia-5-aceitar-convite-com-conta.md) | Ver de qual organização é o convite e aceitá-lo | sim |
| 6 | [Criar conta a partir de um convite](fatia-6-criar-conta-a-partir-de-convite.md) | Cadastrar-se pelo link já como membro, sem criar organização | sim |

**Ordem:** 1 → 2, depois 3 e 4 em qualquer ordem, depois 5 → 6. Cada fatia depende só das anteriores na cadeia dela.

**Uma fatia está pronta quando:**

1. a API e o web mudaram juntos, num pull request só;
2. os cenários da fatia passam no [roteiro de validação](#como-uma-fatia-é-validada);
3. os testes automatizados de cada camada passam (veja [Testes](#testes));
4. os documentos de `docs/`, o glossário e o `CHANGELOG` foram atualizados;
5. os checks do `AGENTS.md` passam.

## Decisões

| # | Decisão | Por quê |
|---|---|---|
| 1 | **Escopo:** login, logout, cadastro, verificação de email, "esqueci a senha" e redefinição, aceite de convite e uma página `/account` fechada | Os links dos três emails da API são variáveis obrigatórias e hoje não levam a lugar nenhum. `/account` é o exemplo de rota fechada |
| 2 | **Um cookie só, `__Host-Http-session`, com um JWE** (`jose`, `alg: 'dir'`, `enc: 'A256GCM'`) que guarda o access token, o refresh token, o vencimento do access e o da sessão. `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, sem `Domain` | O RFC 10017 manda criptografar os tokens guardados no cookie (SHOULD) e dá os atributos. O exemplo do guia do Next só assina (`SignJWT`). [Pesquisa](../../research/web-autenticacao/relatorio.md#onde-guardar-os-tokens). ADR 0021 |
| 3 | **`SameSite=Lax`**, e não o `Strict` que o RFC 10017 prefere | Com `Strict`, quem chega por um link de email parece deslogado na primeira página. A defesa contra CSRF fica com as Server Actions, que só aceitam `POST` e conferem o `Origin` contra o `Host`. ADR 0021 |
| 4 | **O cookie dura o mesmo que o refresh token** (30 dias, renovados a cada troca; a família tem o teto de 90 dias da API). Um refresh recusado apaga o cookie e leva ao login | RFC 10017 §6.1.2.2 |
| 5 | **`SESSION_SECRET`**: base64 de exatamente 32 bytes, validada no boot pelo `env.ts`, lida só em runtime. Um segredo só: trocá-lo desloga todo mundo | Mesmo modelo da `API_URL`. Aceitar dois segredos ao mesmo tempo fica nas [Pendências](#pendências) |
| 6 | **Uma troca de refresh token por vez (single-flight)**, em memória, por refresh token: a troca em andamento e o resultado dela ficam guardados por cerca de 30 s, e as requisições paralelas recebem o mesmo par | O `@nestjs/authentication` revoga a família quando duas trocas do mesmo token chegam juntas, por desenho, e deixa ao cliente fazer uma troca por vez. [Pesquisa](../../research/web-autenticacao/relatorio.md#a-corrida-do-refresh). ADR 0021 |
| 7 | **O single-flight só vale dentro de uma instância do web.** Com várias, o load balancer usa sticky session | É o limite da decisão 6. A alternativa, uma janela de tolerância na API, fica nas [Pendências](#pendências) |
| 8 | **O proxy só faz a checagem otimista**: descriptografa o cookie, sem rede, e redireciona quem não tem sessão. A renovação roda em `/session/refresh` (Route Handler), para onde a página redireciona quando o access token vence, e nas Server Actions | A documentação do proxy: "not intended for slow data fetching" e "should not be used as a full session management" solution. Só Server Functions, Route Handlers e o proxy gravam cookie. ADR 0021 |
| 9 | **O web repassa o `X-Forwarded-For` que recebe** em toda chamada à API, e a API confia no web por `TRUST_PROXY` | Sem isso, o limite por IP da API vale para todos os usuários juntos. O App Router não expõe o endereço da conexão. ADR 0021 |
| 10 | **Plataforma suportada: AWS com ALB**, ou qualquer hospedagem com proxy na frente do web e rede previsível. A Vercel fica registrada como não suportada para a autenticação | Na Vercel, a API não tem como confiar no web (IPs de saída dinâmicos), e o single-flight quase nunca junta duas requisições. [Pesquisa](../../research/web-autenticacao/relatorio.md#o-ip-do-cliente-e-o-limite-por-ip-da-api). ADR 0021 |
| 11 | **Fechado por padrão.** O proxy roda em todas as rotas, salvo os arquivos estáticos, com uma lista fixa de rotas públicas; todo o resto exige sessão. A checagem real é `getCurrentUser()`, que toda página e toda Server Action fechada chama | Mesmo modelo da API (`@Public()`), e o que o guia de autenticação do Next descreve |
| 12 | **O parâmetro `next`** só aceita um caminho interno: começa com `/`, não começa com `//` e não tem `\`. Qualquer outro valor vira `/account` | Evita usar o login para mandar o usuário a outro site |
| 13 | **Login automático depois do cadastro.** O 409 `email_already_registered` continua revelando quais emails têm conta, um desvio consciente da OWASP, contido pelo limite de 10 cadastros por minuto por IP | Fechar essa brecha e logar automaticamente não cabem juntos. [Pesquisa](../../research/web-autenticacao/relatorio.md#cadastro-com-login-automático). A resposta genérica fica nas [Pendências](#pendências) |
| 14 | **O login e o cadastro sempre gravam um cookie novo**, e revogam antes a família de uma sessão anterior | Contra fixação de sessão (OWASP Session Management) |
| 15 | **Cadastro a convite na API:** `POST /auth/register` aceita `organizationName` **ou** `invitationToken`. Com o token, a conta e o aceite são tudo ou nada, o email tem que ser o do convite, a conta nasce com o email verificado e sem organização própria | Sem isso, um convidado sem conta teria de criar uma organização que não pediu. Fatia 6 |
| 16 | **Preview do convite na API:** `POST /organizations/invitations/preview`, público, com limite de 10 por minuto por IP, devolve a organização, o email, o papel e o vencimento sem gastar o convite | A página mostra de qual organização é o convite e trava o email no cadastro. `POST` para um leitor de links não dispará-lo. Fatia 5 |
| 17 | **Ações dos links de email exigem um clique:** confirmar o email e aceitar o convite são Server Actions disparadas por um botão, nunca ao abrir a página | Renderizar uma página não deve mudar estado: um prefetch ou um leitor de links gastaria o token |
| 18 | **Redefinição de senha sem login automático**, com o cookie apagado e um email "Sua senha foi alterada" enviado pela API | OWASP Forgot Password. A API já revoga todas as famílias. Fatia 4 |
| 19 | **`Referrer-Policy: no-referrer`** em `/reset-password`, `/verify-email` e `/accept-invitation`, pelos headers do `next.config.ts` | Essas páginas recebem um token na URL (OWASP Forgot Password) |
| 20 | **A API é a fonte das regras dos campos.** O navegador repete só os limites nos atributos HTML; a Server Action confere com Zod só a forma e as regras que só existem no web | As regras não divergem quando a API mudar. Um 400 `validation_error` vira erro no campo de `errors[].path` |
| 21 | **Erros sem os balões do navegador:** `noValidate` no `<form>`. Erro de campo: mensagem inline (`Field` com `data-invalid`, `FieldError`, `aria-invalid`) e uma entrada no `Alert` do topo com link para o campo. Erro do formulário: só o `Alert`. Sucesso que muda de página: `Alert` de sucesso no destino. Estado da conta: `Badge`. Toast nunca para erro | WCAG 3.3.1, GOV.UK, NN/g e MDN. [Pesquisa](../../research/web-autenticacao/relatorio.md#erros-de-formulário) |
| 22 | **A checagem no navegador** roda ao sair do campo e ao enviar, nunca enquanto o usuário digita, com mensagens em pt-BR. Sem JavaScript, o formulário vai ao servidor e mostra os mesmos erros | NN/g. O formulário funciona sem JavaScript |
| 23 | **shadcn/ui com Base UI**, em `apps/web/src/components/ui/`, com `components.json` no `apps/web`. A skill `shadcn` entra em `apps/web/.claude/skills/` e o MCP `shadcn` no `.mcp.json` da raiz. Os componentes entram conforme as fatias pedem | O Base UI é o padrão atual da CLI e da documentação. Nada vai para `packages/`: só o web usa. ADR 0020 |
| 24 | **A sessão mora em `src/lib/session/`** (`server-only`): o cookie, o single-flight, `getSession()`, `getCurrentUser()` e `getAuthenticatedApi()`. A regra `api-client-only-in-features` passa a aceitar também `src/lib/session/` | A sessão é usada por várias features, que não podem importar umas às outras. É a camada de acesso a dados do guia de autenticação do Next |
| 25 | **Caminhos em inglês** e interface em pt-BR (veja [Páginas](#páginas)). O `.env.example` da API aponta os três links de email para `http://localhost:3000` | Mesma convenção do `/health` e do código |
| 26 | **Dois ADRs**, que entram como `proposed` neste pull request: o 0020 (shadcn/ui com Base UI) passa a `accepted` na fatia 1, e o 0021 (sessão do web) na fatia 2, quando a renovação existir. O cadastro a convite e o 409 do cadastro não viram ADR: são regras de domínio e vão para a referência da API | Só esses dois passam nos três testes do [README dos ADRs](../../../adr/README.md) |

## Páginas

| Página | Caminho | Acesso | Fatia |
|---|---|---|---|
| Login | `/login` | só sem sessão | 1 |
| Conta | `/account` | exige sessão | 1 |
| Logout | Server Action, sem página | exige sessão | 1 |
| Renovação | `/session/refresh` (Route Handler) | pública | 2 |
| Cadastro | `/register` | só sem sessão | 3 |
| Verificar o email | `/verify-email?token=` | pública | 3 |
| Esqueci a senha | `/forgot-password` | pública | 4 |
| Redefinir a senha | `/reset-password?token=` | pública | 4 |
| Aceitar convite | `/accept-invitation?token=` | pública; a página decide pelo preview e pela sessão | 5 |
| Cadastro a convite | `/register?invitation=` | só sem sessão | 6 |

As páginas que já existem, `/` e `/health`, continuam públicas. "Só sem sessão" quer dizer que, com sessão, o proxy manda para `/account`.

## Estrutura

Ao fim da fatia 6, o que muda em `apps/web/src/`:

```
src/
├── proxy.ts                     checagem otimista: getSession() e a lista de rotas públicas
├── app/
│   ├── account/page.tsx
│   ├── accept-invitation/page.tsx
│   ├── forgot-password/page.tsx
│   ├── login/page.tsx
│   ├── register/page.tsx
│   ├── reset-password/page.tsx
│   ├── session/refresh/route.ts
│   └── verify-email/page.tsx
├── components/ui/               componentes do shadcn/ui
├── features/
│   ├── account/                 conteúdo de /account
│   ├── auth/                    formulários e Server Actions dos fluxos de conta, menu do usuário
│   └── invitations/             preview e aceite do convite
└── lib/
    └── session/                 server-only: cookie JWE, single-flight, getSession(),
                                 getCurrentUser(), getAuthenticatedApi()
```

Na API, as mudanças ficam em `apps/api/src/auth/` e `apps/api/src/organizations/`, mais um template de email em `apps/api/src/mail/templates/`.

## Como uma fatia é validada

Cada fatia traz os critérios de aceite em cenários BDD, em Gherkin em português (`Funcionalidade`, `Cenário`, `Dado`, `Quando`, `Então`). Os cenários descrevem o que o usuário vê, não como o código faz.

Antes de dar a fatia como pronta, o agente executa cada cenário contra a pilha real:

1. `docker compose up -d`, que sobe o PostgreSQL e o Mailpit;
2. `pnpm db:migrate` e `pnpm dev`;
3. o que o `Contexto` e os `Dado` pedem e a interface ainda não faz (uma conta antes da fatia 3, um convite antes da gestão de convites no web) é preparado pela API, no Swagger UI em `http://localhost:4000/docs`;
4. um navegador controlado pelo MCP `chrome-devtools`, ou pela skill `next-dev-loop`; os links de email são abertos pelo Mailpit, em `http://localhost:8025`.

Um passo que só a API faz (um cadastro com o email trocado, dois pedidos simultâneos) é validado pelo teste da API que o cobre, e a fatia diz qual.

A descrição do pull request registra o resultado de cada cenário: o que foi feito, o que apareceu e, quando ajudar, uma captura de tela.

Um cenário marcado `@api-falsa` depende de esperar um vencimento (o access token, um link) ou de forçar uma corrida. Ele é validado só no e2e do web, com a API falsa e prazos curtos, e não entra no roteiro manual. Todos os cenários, marcados ou não, também viram testes automatizados na camada mais barata que os prova.

Quando a camada de testes de jornada existir, esses cenários viram os primeiros testes dela.

## Testes

Cada regra é testada uma vez, na camada mais barata que a prova, como em [Estratégia de testes](../../../api/explanation/estrategia-de-testes.md). O que cada fatia acrescenta está no arquivo dela.

- **Web, unidade (Vitest):** o cookie, a validação do `next`, o single-flight, a decisão do proxy (uma função pura) e o mapa de erros da API.
- **Web, e2e (Playwright):** contra o build de produção e a API falsa de `apps/web/test/fake-api.ts`, que ganha as rotas de autenticação **com estado** (refresh de uso único, reuso que revoga a família, `expiresIn` configurável) e usa os tipos do `schema.d.ts`. O `@axe-core/playwright` confere a acessibilidade de cada página de formulário, com e sem erro.
- **Web, imagem:** o teste de fumaça confere que uma `SESSION_SECRET` inválida encerra o processo com código 1.
- **API:** as três camadas de hoje (unidade, integração e e2e) para cada mudança na API.

## Riscos

| Risco | O que fazer |
|---|---|
| Várias instâncias do web sem sticky session: a corrida do refresh volta, e o usuário faz login de novo | Sticky session no load balancer, documentado no guia de produção do web |
| Web exposto sem proxy na frente: o cliente escreve o `X-Forwarded-For` que quiser e escapa do limite da API | O guia de produção do web exige o proxy. Com CloudFront, as faixas dele entram no `TRUST_PROXY` |
| Domínio na frente do web diferente do `Host` que o web recebe: as Server Actions recusam o `Origin` | `serverActions.allowedOrigins` no `next.config.ts`, documentado no guia de produção |
| Troca da `SESSION_SECRET` desloga todo mundo | Documentado. Dois segredos ao mesmo tempo nas [Pendências](#pendências) |
| A API falsa diverge da API real | Ela usa os tipos do `schema.d.ts`, e os cenários de cada fatia rodam contra a API real |

## Pendências

O que esta spec registra e não resolve, cada um com o gatilho:

- **Janela de tolerância de reuso** no `@nestjs/authentication`, como a da Auth0 e a da Okta: pedir ao pacote. Resolve a corrida com várias instâncias sem sticky session.
- **Resposta genérica no cadastro**, contra a descoberta de quem tem conta: o cadastro responde sempre 202 e manda ao dono de um email já cadastrado um aviso "alguém tentou criar uma conta com este endereço". Quando um projeto derivado precisar esconder quem tem conta. Exige abrir mão do login automático.
- **Dois segredos de sessão ao mesmo tempo**, o atual e o anterior, pela função que escolhe a chave no `jwtDecrypt`: quando trocar a `SESSION_SECRET` sem deslogar ninguém for preciso.
- **Suporte à Vercel:** o IP do cliente num header assinado com um segredo compartilhado com a API, e a janela de tolerância de reuso.
- **Testes de jornada:** um pacote `e2e/` com o build da API e do web, PostgreSQL e Mailpit em container e um `X-Forwarded-For` por teste. Os cenários das fatias viram os primeiros testes.
- **A página da organização** e a gestão de membros, convites e tarefas no web: o próximo passo do roteiro.
