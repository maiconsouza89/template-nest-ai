# Fatia Conta do redesign: perfil com nome, troca de senha, sessões ativas e exclusão da conta

## Objetivo

Dar à conta o que um SaaS B2B oferece para cuidar dela mesma e levar a página da conta ao visual do redesign. Hoje a conta não tem nome, e toda pessoa aparece pelo email. A senha só muda pelo link de "Esqueci a senha". Ninguém vê em quais navegadores está logado, e não há como excluir a conta. Esta spec desenha o fluxo no arquivo Figma `andaime-ai` e dá à conta uma área com as abas Perfil, Segurança e Zona de perigo. Ela cria o nome da conta, que passa a aparecer em toda parte onde uma pessoa aparece, a troca de senha com sessão aberta, a lista de sessões ativas com o encerramento delas e a exclusão da conta, com o email "Sua conta foi excluída". Também tira o nome da organização do cadastro. As decisões vêm da conversa com você antes desta spec (`questions.md`, entrada `brief`, Q1 a Q19, e Q-002 a Q-006) e do roteiro da [spec 002](../002-redesign-saas/questions.md) (brief, Q12, Q17, Q20 e Q22, e Q-008).

## Público

- Toda conta, no web, no computador e no celular: quem quer pôr o nome, trocar a senha, ver e encerrar os próprios logins ou apagar a conta.
- Quem se cadastra, com ou sem convite: o cadastro passa a pedir o nome e deixa de pedir o nome da organização.
- Os membros de uma organização, que passam a ver os outros pelo nome.
- Quem parte do template: o nome da conta e as sessões ativas são a base de um SaaS, e a área da conta segue o molde da área da organização.

## Critérios de sucesso

- O fluxo da conta existe no Figma, no computador e no celular, com os estados da Q19 da 002, e você o aprovou antes de o código começar.
- Toda pessoa aparece pelo nome, com o email embaixo, e a conta sem nome aparece como "Sem nome", nunca com o email no lugar do nome.
- A conta troca a senha sem sair, e os outros logins dela caem.
- A conta vê em que navegadores está logada e encerra qualquer outro login.
- A conta se exclui sem deixar nenhuma organização sem `owner` e sem apagar o trabalho de outras pessoas, a não ser o das organizações em que era a única integrante.
- As páginas da conta seguem os frames aprovados.

## Fora do escopo

- Avatar com imagem: entra na fatia de upload (Q1).
- Trocar o email da conta (Q1).
- Segunda etapa de login (2FA) e login social (Q1; [spec 002](../002-redesign-saas/questions.md), brief, Q12).
- Exclusão de uma conta por outra pessoa, inclusive por um administrador do sistema (Q1).
- Busca de membros pelo nome: continua só pelo email (Q3).
- Mostrar o IP de uma sessão (Q5).
- Email ao encerrar uma sessão, e email aos membros quando uma conta é excluída (Q6, Q10).
- Lixeira ou prazo para desfazer a exclusão da conta.
- Mudança no comando `users:promote`, que não cria contas (`apps/api/src/users/users.cli.ts`). O brief supunha um CLI que cria contas (Q16, Q18); ele não muda.

## Premissas

### Design no Figma

- O design é uma task desta spec, a primeira, e as tasks de código esperam o gate dele. As regras estão em `.mass-spec/context.md`, Convenções, "design no Figma".
- O fluxo é desenhado nas páginas "Telas no computador" (1440) e "Telas no celular" (390), numa seção "Conta", seguindo o frame "Conventions" do arquivo. Os componentes já existem na página Componentes (Tabs, Avatar, Badge, Alert, Alert Dialog, Dialog, Input, Button, Card).
- Os frames que a task de design entrega:
  - **Perfil**: padrão com nome; sem nome; email não verificado, com o alerta e **Reenviar**; administrador do sistema, com o badge; aviso "Perfil salvo"; nome inválido; enviando.
  - **Segurança**: trocar a senha no padrão, com a senha atual errada e com o aviso "Senha alterada"; a lista de sessões com esta e outras duas, uma delas "Dispositivo desconhecido"; só esta sessão, sem **Encerrar as outras**; os diálogos **Encerrar** e **Encerrar as outras**.
  - **Zona de perigo**: sem bloqueio; bloqueada, com as organizações; o diálogo de exclusão sem organizações a excluir, com organizações a excluir e com a senha errada.
  - **Sem JavaScript**: a aba Segurança com o aviso.
  - **Cadastro**: o cadastro normal com Nome, Email e Senha; o cadastro a convite com Nome e Senha.
  - **Login**: com o aviso "Sua conta foi excluída".
  - **Pessoas**: o menu da conta com nome e com "Sem nome"; o Início com "Olá, Ana!"; uma linha da tabela de membros com nome e outra com "Sem nome"; a coluna "Convidado por" com "Conta excluída".
  - **Celular**: o padrão de cada aba, a lista de sessões e o diálogo de exclusão.
  - **Modo Dark**: um frame de cada aba.
  - **E-mails**: o email "Sua conta foi excluída" (Q20 da [spec 002](../002-redesign-saas/questions.md)), com e sem organizações excluídas, e o email do convite com "Ana Souza (ana@example.com)".
- Fundamentos e Marca não mudam.

### Nome da conta

- A conta ganha um nome, que pode faltar: as contas criadas antes desta entrega ficam sem nome até a pessoa preenchê-lo (Q2).
- O nome tem os espaços das pontas removidos e de 1 a 100 caracteres, e duas contas podem ter o mesmo nome (Q2). É a regra do nome de uma organização (`apps/api/src/organizations/organizations.schemas.ts`).
- Depois de preenchido, o nome não volta a ficar vazio (Q15).
- `GET /users/me` e os usuários de `GET /users` passam a trazer `name`, `null` na conta sem nome (Q3).
- Toda pessoa que a API devolve dentro de outro recurso passa a trazer `name`, ao lado do `id` e do email: o `author` e o `assignee` da tarefa, o `invitedBy` do convite e cada membro da organização (Q3). O campo se soma ao que existe, sem quebrar o contrato.

### Cadastro

- O cadastro normal passa a ter Nome, Email e Senha, nessa ordem; o campo "Nome da organização" sai (Q16).
- Na API, `name` passa a ser obrigatório no `POST /auth/register`, com ou sem convite: sem ele, a resposta é 400 `validation_error`. **É uma quebra de contrato**: o commit leva `!` (Q16).
- `organizationName` passa a ser opcional. Sem ele, a organização do cadastro se chama "Minha organização" e pode ser renomeada depois, na aba Geral (Q16). Com ele, nada muda.
- O cadastro a convite passa a ter Nome e Senha, com o email do convite fixo, como hoje ([Cadastro a convite](../../docs/web/reference/paginas-de-conta.md#cadastro-a-convite)) (Q16).

### Pessoas no web

- Toda pessoa aparece com o nome em cima e o email embaixo, menor: no menu da conta, no cabeçalho da área da conta, na tabela e na lista de membros, no autor e no responsável de uma tarefa, em "Convidado por", no campo Responsável e no seletor de "Transferir a propriedade" (Q3).
- Sem nome, a linha do nome mostra "Sem nome", em cinza, e o email continua embaixo (Q2, Q3).
- Uma conta excluída continua aparecendo como "Conta excluída", sem email, onde já aparece hoje (autor de uma tarefa), e passa a aparecer assim também em "Convidado por" (Q8).
- O avatar de uma pessoa tem sempre duas letras, em maiúsculas (Q11 a Q13):

| Nome | Avatar |
|---|---|
| "Ana" | AN, as duas primeiras letras |
| "Ana Souza" | AS, a inicial da primeira e da última palavra |
| "Ana Maria Souza" | AS |
| sem nome, `ana.souza@example.com` | AN, as duas primeiras letras do email |

- O Início diz "Olá, `<primeira palavra do nome>`!", ou "Olá!" sem nome, com o email embaixo, como hoje (Q11).

### Nome nos emails

- Os emails que citam uma pessoa passam a citá-la como "Ana Souza (ana@example.com)", e só pelo email quando ela não tem nome, sem "Sem nome": o convite, "Você foi removido da `<organização>`" e "Você agora é proprietário da `<organização>`" (Q14).
- A saudação dos emails à própria conta continua sem nome (Q14).

### Área da conta no web

- Uma rota por aba, com um cabeçalho comum: o avatar, o nome, ou "Sem nome", e o email, e as abas (Q1).

| Aba | URL |
|---|---|
| Perfil | `/account` |
| Segurança | `/account/security` |
| Zona de perigo | `/account/danger` |

- O item **Conta** do menu da conta continua abrindo `/account`.
- A área segue o molde da área da organização: é uma rota bloqueante, os formulários do nome e da senha funcionam sem JavaScript, e a lista de sessões aparece sem ele ([Rota bloqueante](../../docs/web/reference/arquitetura.md#rota-bloqueante); ADR 0024) (Q-004).
- **Encerrar**, **Encerrar as outras** e **Excluir conta** são diálogos e precisam de JavaScript. Sem ele, a área mostra "Para gerenciar a conta, ligue o JavaScript do navegador." (Q-004).
- Os avisos de sucesso são um alerta no topo da aba, vindo de `?notice=`, como na área da organização ([Avisos da página](../../docs/web/reference/organizacoes.md#avisos-da-página)). Os erros do servidor aparecem no campo do formulário ou dentro do diálogo, que continua aberto.
- Nenhuma ação da conta exige o email verificado (Q-003).

### Aba Perfil

- O campo **Nome**, com o botão **Salvar**, desabilitado enquanto o nome não muda. Depois de salvar, o aviso "Perfil salvo", e o nome novo no cabeçalho e no menu da conta (Q15).
- O campo vazio, ou só com espaços, mostra "Informe o seu nome" e não salva (Q15).
- O **Email**, só para leitura, com a nota "Ainda não é possível trocar o email." (Q15).
- "Conta criada em `<dd/mm/aaaa>`" (Q15).
- O selo "Email não verificado", o alerta "Confirme seu email" com **Reenviar** e os avisos "Email confirmado" e "Você entrou na `<organização>`" continuam como hoje ([Conta](../../docs/web/reference/paginas-de-conta.md#conta)) (Q-002).
- O papel no sistema deixa de aparecer para quem é `user`; quem é `admin` vê o badge "Administrador do sistema" (Q-002).

### Trocar a senha

- Rota nova: `POST /users/me/password`, com `{ currentPassword, newPassword }`, 204 (Q17).
- A nova senha segue a regra do cadastro: de 12 a 128 caracteres, sem regra de composição (`apps/api/src/auth/auth.schemas.ts`). Pode ser igual à atual (Q-006).
- A senha atual errada responde 422 `invalid_password`, e nada muda (Q4).
- Depois da troca, a sessão de quem trocou continua, com um ID novo, e todas as outras sessões da conta terminam. Sai o email "senha alterada", o mesmo da [redefinição de senha](../../docs/api/reference/autenticacao.md#redefinição-de-senha) (Q4).
- No web, a aba Segurança tem o formulário com **Senha atual**, **Nova senha** e **Confirmar nova senha**, e o botão **Alterar senha**. A confirmação diferente mostra "As senhas não conferem" no campo; o 422 mostra "Senha atual incorreta" no campo da senha atual. Depois de trocar, o aviso "Senha alterada" (Q4).

### Sessões ativas

- O web passa a repassar à API o user agent do navegador no login e nos dois cadastros, os momentos em que uma sessão começa. A API grava, na sessão, o user agent e o IP (Q5).
- Rota nova: `GET /users/me/sessions`, 200, com `{ items }`, sem paginação: uma conta tem poucas sessões vivas, e a mais antiga vence em 7 dias (Q17). Cada item traz:
  - `id`, o ID da sessão;
  - `browser` e `os`, o nome do navegador e do sistema que a API lê do user agent, `null` quando ela não reconhece;
  - `createdAt`, quando a sessão começou, e `lastActiveAt`, o último acesso;
  - `current`, `true` na sessão da própria requisição.
- O IP não aparece na resposta (Q5).
- A lista traz só as sessões vivas, e a da própria requisição vem primeiro; as outras vêm do último acesso mais recente ao mais antigo (Q5).
- Rota nova: `DELETE /users/me/sessions/:sessionId`, 204, que encerra uma sessão. A da própria requisição responde 400 `current_session`; a de outra conta, ou uma que já terminou, responde 404 `session_not_found` (Q6, Q17).
- Rota nova: `DELETE /users/me/sessions`, 204, que encerra todas as sessões da conta menos a da própria requisição (Q6, Q17).
- Encerrar uma sessão não manda email (Q6).
- No web, a aba Segurança mostra, abaixo da senha, a lista de sessões. Cada linha mostra "`<navegador>` no `<sistema>`", ou "Dispositivo desconhecido" quando falta um dos dois, o último acesso ("há 5 minutos") e a data em que a sessão começou. A sessão do navegador que vê leva o badge **Esta sessão** e não tem botão. As outras têm **Encerrar** (Q5, Q6).
- **Encerrar** abre o diálogo de alerta "Encerrar a sessão do `<navegador> no <sistema>`?". Depois, o aviso "Sessão encerrada" (Q6).
- **Encerrar as outras**, acima da lista, só aparece quando há outra sessão. Abre o diálogo de alerta "Encerrar as outras sessões?". Depois, o aviso "Outras sessões encerradas" (Q6).
- O navegador cuja sessão foi encerrada cai no login na requisição seguinte, como numa [sessão recusada](../../docs/web/reference/sessao.md).

### Excluir a conta (API)

- Rota nova: `GET /users/me/deletion`, 200, com `{ blockingOrganizations, organizationsToDelete }`, cada item `{ id, name }` (Q19):
  - `blockingOrganizations`: as organizações de que a conta é o único `owner` e que têm outros membros;
  - `organizationsToDelete`: as organizações de que a conta é a única integrante.
- Rota nova: `DELETE /users/me`, com `{ password }`, 204 (Q7, Q17).
- A senha errada responde 422 `invalid_password`, e nada muda (Q7).
- Com alguma organização que bloqueia, a resposta é 409 `sole_owner`, sem a lista, e nada muda; quem chama lê as organizações que bloqueiam pela prévia (Q9, Q-008).
- A exclusão, numa transação só e sob a trava de cada organização envolvida, como na [exclusão da organização](../../docs/api/reference/organizacoes.md#excluir-a-organização) (Q9):
  - exclui as organizações de que a conta é a única integrante, com as tarefas e os convites delas;
  - tira a conta das outras organizações, e as tarefas em que ela era a responsável ficam sem responsável, como já acontece quando um membro sai ([Tarefas](../../docs/api/reference/tarefas.md#quando-um-membro-sai));
  - mantém os convites pendentes que a conta enviou, com `invitedBy: null` (Q8);
  - mantém as tarefas que a conta criou, sem autor, como já acontece;
  - encerra todas as sessões da conta.
- **O `invitedBy` do convite passa a poder ser `null`. É uma quebra de contrato**: o commit leva `!` (Q8).
- O administrador do sistema exclui a própria conta como qualquer outra, mesmo sendo o último; quem opera a API promove outra conta com `users:promote` (Q18; [Comando `users:promote`](../../docs/api/reference/usuarios.md#comando-userspromote)).
- O email da conta excluída fica livre para um cadastro novo.

### Excluir a conta (web)

- A aba Zona de perigo tem o cartão **Excluir conta**, com o botão destrutivo (Q9).
- Com organizações que bloqueiam, o cartão mostra o alerta "Você é o único proprietário destas organizações. Transfira a propriedade ou exclua cada uma antes de excluir a sua conta.", com o nome de cada uma levando à Zona de perigo dela (`/organizations/<id>/danger`), e o botão **Excluir conta** desabilitado (Q9).
- Sem bloqueio, **Excluir conta** abre o diálogo que diz que a conta será apagada para sempre e pede a **Senha**. Com organizações a excluir, o diálogo as lista: "Estas organizações, em que você é o único membro, serão excluídas junto, com as tarefas delas:" (Q7, Q9).
- A senha errada mostra "Senha incorreta" dentro do diálogo, que continua aberto (Q7).
- O 409 `sole_owner`, quando a situação mudou depois de a página abrir, faz o web ler a prévia de novo e mostrar dentro do diálogo as organizações que bloqueiam, com o texto do alerta do cartão (Q19, Q-008).
- Depois da exclusão, o cookie da sessão é apagado e o navegador vai para `/login`, com o aviso "Sua conta foi excluída" (Q9).

### Email "Sua conta foi excluída"

- Sai para o email da conta excluída, depois da exclusão ser gravada, com o assunto "Sua conta foi excluída" (Q10).
- Diz que a conta e os dados dela foram apagados e, quando houver, lista as organizações excluídas junto (Q10).
- É um [email de aviso](../../docs/api/reference/organizacoes.md#emails-de-aviso): se o envio falha, a falha vai para o log, e a exclusão continua valendo, com o 204 (Q10).
- Ninguém mais recebe email pela exclusão (Q10).

### Limites de requisição

- `POST /users/me/password` e `DELETE /users/me`: 10 por minuto, contados por usuário. As outras rotas novas ficam com o limite padrão ([Limites](../../docs/api/reference/pipeline-http.md#limites)) (Q-005).

### Documentação e glossário

- Entram no [glossário](../../docs/glossario.md) os termos **Nome da conta**, **Sessão ativa**, **Exclusão da conta** e **Administrador do sistema**. O termo **Papel** passa a **Papel no sistema**, com a definição dizendo que toda permissão do produto vem do papel na organização (Q18). As mudanças caem na fase `integrate`.

## Domínio e armadilhas

- **"Sem nome" não é o email.** A conta sem nome é uma conta antiga, que nunca preencheu; mostrar o email no lugar faria parecer que ela tem um nome. Nos emails, onde quem recebe não tem a quem perguntar, o email identifica a pessoa.
- **O nome não identifica ninguém.** Duas contas podem se chamar "Ana Souza"; por isso o email aparece sempre embaixo, e a busca de membros continua pelo email.
- **A sessão nasce no servidor do web, não no navegador.** O user agent que a API vê é o do Node; sem o repasse do web, toda sessão seria "Dispositivo desconhecido". O user agent é o que o cliente declara, e serve para a pessoa reconhecer as próprias sessões, não para provar nada.
- **Encerrar a própria sessão é sair.** Por isso a sessão do navegador que vê não tem **Encerrar**: o logout já existe e cuida do cookie.
- **Trocar a senha derruba os outros, não quem trocou.** Quem troca a senha porque desconfia de alguém quer os outros logins fora, sem perder o próprio.
- **A exclusão apaga o trabalho alheio só onde não há outros.** A organização de uma integrante só vai junto com as tarefas; onde há outros membros, a conta só sai, e as tarefas, os convites e a organização ficam.
- **O único `owner` bloqueia, o único integrante não.** Uma organização com outros membros e sem outro `owner` ficaria sem dono; uma organização só da conta não tem a quem servir.
- **A prévia da exclusão pode envelhecer.** Entre abrir a página e confirmar, alguém pode entrar numa organização de um membro só, ou um `owner` sair; por isso a exclusão confere tudo de novo, sob a trava, e responde 409, e o web lê a prévia de novo.
- **O convite é da organização, não de quem o enviou.** Ele continua valendo depois que quem convidou sai ou tem a conta excluída.
- **O administrador do sistema não manda em nenhuma organização.** O papel no sistema só serve para operar a API.

## Limites

- ✅ Sempre: seguir os frames aprovados no Figma. Uma diferença que a implementação exija volta para você antes de entrar.
- ✅ Sempre: texto visível e rótulo acessível em pt-BR, com os termos do [glossário](../../docs/glossario.md).
- ✅ Sempre: depois de mudar uma rota, `pnpm generate`; o `apps/api/openapi.json` e o `schema.d.ts` do web andam juntos.
- ✅ Sempre: o email "Sua conta foi excluída" sai depois de a exclusão ser gravada, nunca dentro da transação.
- ✅ Sempre: a exclusão da conta e a troca de senha conferem a senha na API, nunca só no web.
- ⚠️ Pergunte antes: mudar a forma de uma resposta ou de uma rota além do que está em Premissas.
- ⚠️ Pergunte antes: adicionar uma dependência, inclusive uma biblioteca que leia o user agent, ou ao web uma que não seja um componente shadcn ou uma dependência que ele traga.
- ⚠️ Pergunte antes: mudar Fundamentos ou Marca no Figma.
- ⚠️ Pergunte antes: mudar o comportamento das páginas de autenticação, de tarefas ou de organizações além do que está em Premissas.
- 🚫 Nunca: deixar uma organização com membros e sem `owner`, inclusive no meio de uma exclusão de conta.
- 🚫 Nunca: devolver o IP, o user agent bruto ou o token de uma sessão numa resposta.
- 🚫 Nunca: desfazer uma exclusão de conta porque o email falhou.
- 🚫 Nunca: editar o Figma sem uma versão nomeada salva antes, no histórico do arquivo.
- 🚫 Nunca: mudar ou apagar o que está na página Arquivo do Figma.

## Cenários

### CA-01: Cadastro com nome e sem nome de organização

```gherkin
Dado nenhuma conta com o email "ana@example.com"
Quando alguém chama "POST /auth/register" com "name": "Ana Souza", o email e uma senha, sem "organizationName"
Então a API responde 201
E "GET /users/me" traz "name": "Ana Souza"
E "GET /organizations" traz uma organização só, "Minha organização", com Ana como "owner"
```

### CA-02: O cadastro sem nome é recusado

```gherkin
Dado nenhuma conta com o email "ana@example.com"
Quando alguém chama "POST /auth/register" com o email, uma senha e "organizationName": "Acme", sem "name"
Então a API responde 400 com o código "validation_error"
E nenhuma conta é criada
```

### CA-03: Alterar o nome

```gherkin
Dado a conta "ana@example.com" sem nome
Quando Ana chama "PATCH /users/me" com "name": "  Ana Souza  "
Então a API responde 200 com "name": "Ana Souza"
E "GET /users/me" traz "name": "Ana Souza"
```

### CA-04: O nome não volta a vazio

```gherkin
Dado a conta "ana@example.com" com o nome "Ana Souza"
Quando Ana chama "PATCH /users/me" com "name": "   "
Então a API responde 400 com o código "validation_error"
E o nome continua "Ana Souza"
```

### CA-05: O nome das pessoas nas respostas

```gherkin
Dado a organização "Acme" com "ana@example.com", de nome "Ana Souza", como owner, e "bia@example.com", sem nome, como member, uma tarefa criada por Ana com Bia como responsável e um convite enviado por Ana
Quando um owner lê a tarefa, a lista de membros e a lista de convites
Então a tarefa traz "author" com "name": "Ana Souza" e "assignee" com "name": null
E o membro Ana traz "name": "Ana Souza", o membro Bia traz "name": null, e o convite traz "invitedBy" com "name": "Ana Souza"
```

### CA-06: Trocar a senha encerra as outras sessões

```gherkin
Dado a conta "ana@example.com" logada em dois navegadores, A e B
Quando Ana, no navegador A, chama "POST /users/me/password" com a senha atual e uma nova
Então a API responde 204
E a sessão do navegador A continua valendo, e a do navegador B recebe 401
E o login com a nova senha é aceito, e com a antiga é recusado
```

### CA-07: O email da senha alterada

```gherkin
Dado a conta "ana@example.com"
Quando Ana troca a senha por "POST /users/me/password"
Então a caixa de "ana@example.com" recebe o email "senha alterada", o mesmo da redefinição de senha
```

### CA-08: A senha atual errada

```gherkin
Dado a conta "ana@example.com" logada em dois navegadores, A e B
Quando Ana, no navegador A, chama "POST /users/me/password" com uma senha atual errada
Então a API responde 422 com o código "invalid_password"
E o login com a senha de antes é aceito, e a sessão do navegador B continua valendo
```

### CA-09: O limite de tentativas de senha

```gherkin
Dado a conta "ana@example.com"
Quando Ana chama "POST /users/me/password" 11 vezes em menos de um minuto, de dois IPs diferentes, com a senha atual errada
Então a 11ª chamada recebe 429 com o cabeçalho "Retry-After"
```

### CA-10: A lista de sessões

```gherkin
Dado a conta "ana@example.com" logada no navegador A, com o user agent do Chrome no Windows, e no navegador B, com um user agent que a API não reconhece
Quando Ana, no navegador B, chama "GET /users/me/sessions"
Então a resposta traz duas sessões, a do navegador B primeiro, com "current": true, "browser": null e "os": null
E a do navegador A com "current": false, "browser": "Chrome" e "os": "Windows"
E nenhuma traz o IP nem o user agent
```

### CA-11: Encerrar uma sessão

```gherkin
Dado a conta "ana@example.com" logada nos navegadores A e B
Quando Ana, no navegador A, chama "DELETE /users/me/sessions/<id da sessão B>"
Então a API responde 204
E a sessão do navegador B recebe 401, e a do navegador A continua valendo
```

### CA-12: Encerrar a sessão de outra conta ou a própria

```gherkin
Dado as contas "ana@example.com", logada no navegador A, e "bia@example.com", logada no navegador B
Quando Ana chama "DELETE /users/me/sessions/<id da sessão B>" e depois "DELETE /users/me/sessions/<id da sessão A>"
Então a primeira chamada responde 404 com o código "session_not_found", e a sessão de Bia continua valendo
E a segunda responde 400 com o código "current_session", e a sessão de Ana continua valendo
```

### CA-13: Encerrar as outras sessões

```gherkin
Dado a conta "ana@example.com" logada nos navegadores A, B e C
Quando Ana, no navegador A, chama "DELETE /users/me/sessions"
Então a API responde 204
E "GET /users/me/sessions" traz só a sessão do navegador A
```

### CA-14: A prévia da exclusão

```gherkin
Dado "ana@example.com" único owner da "Acme", com o member "bia@example.com"; única integrante da "Solo"; e owner da "Beta" junto com "caio@example.com"
Quando Ana chama "GET /users/me/deletion"
Então a resposta traz "blockingOrganizations" só com a "Acme" e "organizationsToDelete" só com a "Solo"
```

### CA-15: Excluir a conta

```gherkin
Dado "ana@example.com" única integrante da "Solo", com uma tarefa; e member da "Beta", de que "caio@example.com" é owner, com uma tarefa criada por Ana e com Ana como responsável e um convite para "eva@example.com" enviado por Ana
Quando Ana chama "DELETE /users/me" com a senha certa
Então a API responde 204, e a sessão de Ana recebe 401
E a "Solo" não existe mais, nem a tarefa dela
E a "Beta" continua, sem Ana entre os membros, com a tarefa sem autor e sem responsável, e o convite para "eva@example.com" pendente, com "invitedBy": null
```

### CA-16: O único owner bloqueia a exclusão

```gherkin
Dado "ana@example.com" único owner da "Acme", com o member "bia@example.com"
Quando Ana chama "DELETE /users/me" com a senha certa
Então a API responde 409 com o código "sole_owner"
E a conta, as sessões e a organização de Ana continuam como estavam
```

### CA-17: A senha errada não exclui

```gherkin
Dado a conta "ana@example.com"
Quando Ana chama "DELETE /users/me" com uma senha errada
Então a API responde 422 com o código "invalid_password"
E a conta e a sessão de Ana continuam valendo
```

### CA-18: Ninguém entra numa organização que está sendo excluída

```gherkin
Dado "ana@example.com" única integrante da "Solo", e um convite pendente da "Solo" para "bia@example.com", que tem conta
Quando Ana exclui a conta e Bia aceita o convite ao mesmo tempo
Então ou o aceite vem antes, e a exclusão responde 409 "sole_owner" com a "Solo", ou a exclusão vem antes, e o aceite não deixa Bia membro de nenhuma organização "Solo"
E em nenhum caso fica uma organização com membros e sem owner
```

### CA-19: O email da conta excluída

```gherkin
Dado "ana@example.com" única integrante da "Solo"
Quando Ana exclui a conta
Então a caixa de "ana@example.com" recebe um email com o assunto "Sua conta foi excluída", que traz "Solo"
E nenhuma outra caixa recebe email
```

### CA-20: O envio que falha não desfaz a exclusão

```gherkin
Dado a conta "ana@example.com" e o envio de emails falhando
Quando Ana chama "DELETE /users/me" com a senha certa
Então a API responde 204
E o login de "ana@example.com" é recusado
```

### CA-21: O nome de quem convida no email do convite

```gherkin
Dado a organização "Acme" com "ana@example.com", de nome "Ana Souza", e "bia@example.com", sem nome, como owners
Quando Ana convida "eva@example.com" e Bia convida "caio@example.com"
Então o email de "eva@example.com" traz "Ana Souza (ana@example.com)"
E o de "caio@example.com" traz "bia@example.com", sem "Sem nome"
```

### CA-22: O cadastro no web

```gherkin
Dado o navegador em "/register"
Quando alguém preenche "Nome" com "Ana Souza", o email e a senha e clica em "Criar conta"
Então o formulário não tem o campo "Nome da organização"
E o navegador vai para "/account", e o seletor de organização mostra "Minha organização"
```

### CA-23: O cadastro a convite pede o nome

```gherkin
Dado um convite válido da "Acme" para "eva@example.com", que não tem conta
Quando ela abre "/register?invitation=<token>"
Então o formulário tem os campos "Nome" e "Senha", com "eva@example.com" fixo
E enviar sem o nome mostra "Informe o seu nome" no campo
```

### CA-24: As abas da área da conta

```gherkin
Dado a conta "ana@example.com", de nome "Ana Souza", com sessão
Quando Ana escolhe "Conta" no menu da conta
Então o navegador vai para "/account", com o cabeçalho "Ana Souza", "ana@example.com" e o avatar "AS"
E as abas "Perfil", "Segurança" e "Zona de perigo", com "Perfil" marcada
```

### CA-25: Salvar o nome no Perfil

```gherkin
Dado a conta "ana@example.com" sem nome
Quando Ana preenche "Nome" com "Ana Souza" na aba "Perfil" e clica em "Salvar"
Então a aba mostra o aviso "Perfil salvo"
E o cabeçalho e o menu da conta mostram "Ana Souza", e o Início mostra "Olá, Ana!"
```

### CA-26: A conta sem nome

```gherkin
Dado a conta "ana.souza@example.com" sem nome
Quando ela abre "/account" e o Início
Então o cabeçalho e o menu da conta mostram "Sem nome" e "ana.souza@example.com", com o avatar "AN"
E o Início mostra "Olá!"
E o botão "Salvar" fica desabilitado enquanto o campo "Nome" não muda
```

### CA-27: As duas letras do avatar

```gherkin
Dado as pessoas "Ana", "Ana Souza", "Ana Maria Souza" e uma sem nome com o email "bia@example.com"
Quando o avatar de cada uma é desenhado
Então os avatares mostram "AN", "AS", "AS" e "BI"
```

### CA-28: O papel no sistema no Perfil

```gherkin
Dado a conta "ana@example.com", admin do sistema, e a conta "bia@example.com", user
Quando cada uma abre "/account"
Então a página de Ana mostra o badge "Administrador do sistema"
E a de Bia não mostra papel nenhum
```

### CA-29: Pessoas com e sem nome na organização

```gherkin
Dado a organização "Acme" com "ana@example.com", de nome "Ana Souza", e "bia@example.com", sem nome
Quando um membro abre "/organizations/<id>/members" numa janela de 1440px
Então a linha de Ana mostra "Ana Souza" com "ana@example.com" embaixo
E a linha de Bia mostra "Sem nome" com "bia@example.com" embaixo
```

### CA-30: O convite de uma conta excluída

```gherkin
Dado a organização "Acme" com um convite pendente para "eva@example.com" enviado por uma conta que foi excluída
Quando um owner abre "/organizations/<id>/invitations"
Então a linha de "eva@example.com" mostra "Conta excluída" em "Convidado por"
```

### CA-31: Trocar a senha pelo web

```gherkin
Dado a conta "ana@example.com" com sessão
Quando Ana preenche "Senha atual", "Nova senha" e "Confirmar nova senha" na aba "Segurança" e clica em "Alterar senha"
Então a aba mostra o aviso "Senha alterada"
E Ana continua com sessão
```

### CA-32: A senha atual errada no web

```gherkin
Dado a conta "ana@example.com" com sessão
Quando Ana preenche "Senha atual" com uma senha errada, a nova e a confirmação, e clica em "Alterar senha"
Então o campo "Senha atual" mostra "Senha atual incorreta"
E nenhum aviso de sucesso aparece
```

### CA-33: As sessões na aba Segurança

```gherkin
Dado a conta "ana@example.com" logada neste navegador e em outro, com o user agent do Chrome no Windows, usado há 5 minutos
Quando Ana abre "/account/security"
Então a primeira linha da lista tem o badge "Esta sessão" e nenhum botão
E a segunda mostra "Chrome no Windows", "há 5 minutos" e o botão "Encerrar"
```

### CA-34: Encerrar uma sessão pelo web

```gherkin
Dado a conta "ana@example.com" logada neste navegador e em outro, com o Chrome no Windows
Quando Ana clica em "Encerrar" na linha "Chrome no Windows" e confirma no diálogo "Encerrar a sessão do Chrome no Windows?"
Então a aba mostra o aviso "Sessão encerrada"
E a lista mostra só a linha "Esta sessão", sem o botão "Encerrar as outras"
```

### CA-35: Encerrar as outras pelo web

```gherkin
Dado a conta "ana@example.com" logada neste navegador e em outros dois
Quando Ana clica em "Encerrar as outras" e confirma no diálogo "Encerrar as outras sessões?"
Então a aba mostra o aviso "Outras sessões encerradas"
E a lista mostra só a linha "Esta sessão"
```

### CA-36: A Zona de perigo bloqueada

```gherkin
Dado "ana@example.com" único owner da "Acme", com o member "bia@example.com"
Quando Ana abre "/account/danger"
Então o cartão "Excluir conta" mostra "Você é o único proprietário destas organizações. Transfira a propriedade ou exclua cada uma antes de excluir a sua conta." e o link "Acme", que leva a "/organizations/<id>/danger"
E o botão "Excluir conta" fica desabilitado
```

### CA-37: Excluir a conta pelo web

```gherkin
Dado "ana@example.com" única integrante da "Solo"
Quando Ana clica em "Excluir conta", vê no diálogo a "Solo" entre as organizações excluídas junto, digita a senha e confirma
Então o navegador vai para "/login" com o aviso "Sua conta foi excluída"
E abrir "/account" leva ao login
```

### CA-38: A senha errada no diálogo de exclusão

```gherkin
Dado a conta "ana@example.com" sem organizações que bloqueiam
Quando Ana clica em "Excluir conta", digita uma senha errada e confirma
Então o diálogo continua aberto, com "Senha incorreta"
E Ana continua com sessão
```

### CA-39: A área da conta sem JavaScript

```gherkin
Dado um navegador sem JavaScript, com a sessão de "ana@example.com" logada também em outro navegador
Quando ele abre "/account/security"
Então a página mostra o formulário de trocar a senha, a lista com as duas sessões e "Para gerenciar a conta, ligue o JavaScript do navegador."
```

### CA-40: Acessibilidade da área da conta

```gherkin
Dado a conta "ana@example.com" com sessão em dois navegadores e owner de uma organização junto com outro owner
Quando o axe roda nas três abas, no cadastro e no cadastro a convite, a 1440px e a 390px, e com os diálogos "Encerrar", "Encerrar as outras" e "Excluir conta" abertos, nos temas Claro e Escuro
Então o axe não aponta nenhuma violação
```

### CA-41: O design cobre os cenários e os estados

```gherkin
Dado o fluxo da conta desenhado no arquivo "andaime-ai"
Quando o verificador confere os frames contra este spec.md
Então cada cenário de CA-22 a CA-40 que mostra uma tela tem um frame que o mostra, e os frames de Premissas, Design no Figma, existem, no computador e no celular
E o email "Sua conta foi excluída" tem o assunto e o conteúdo de Premissas, Email "Sua conta foi excluída"
```
