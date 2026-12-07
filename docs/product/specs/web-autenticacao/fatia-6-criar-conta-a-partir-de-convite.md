# Fatia 6: criar conta a partir de um convite

Parte da [spec da autenticação no web](README.md) (decisões 13, 14 e 15). Quem recebe um convite e não tem conta se cadastra pelo link e entra já como membro da organização do convite, com o email verificado e sem criar uma organização própria.

Título: `feat(auth): sign up from an invitation`.

## Mudanças

**API: cadastro a convite** (decisão 15)

- **`registerSchema`** (`apps/api/src/auth/auth.schemas.ts`) passa a aceitar uma de duas formas, nunca as duas nem nenhuma:
  - `{ email, password, organizationName }`, o cadastro de hoje, sem mudança;
  - `{ email, password, invitationToken }`, com o token de 1 a 512 caracteres, como no aceite.
- **Com `invitationToken`:**
  1. **Tudo ou nada.** A conta, o aceite do convite e o vínculo com o papel do convite são gravados num único `@Transactional()`. Um token desconhecido, vencido, cancelado, substituído ou já usado responde 422 `invalid_invitation_token`, e a conta não é criada.
  2. **O email tem que ser o do convite**, comparado em minúsculas, como no aceite. Outro email responde 403 `invitation_email_mismatch`; a conta não é criada e o convite não é gasto.
  3. **A conta nasce com `emailVerified: true`**, porque o token prova que o endereço é dela. O email de verificação não é enviado.
  4. **Nenhuma organização é criada.**
  5. **O resto não muda:** 409 `email_already_registered` para email já cadastrado, o limite de 10 por minuto por IP e a resposta 201 com a conta.
- **Onde:** o `AuthService.register` escolhe o caminho pela forma do body. O do convite chama um método novo do `OrganizationsService`, que cria a conta e gasta o convite na mesma transação, reaproveitando o `DELETE ... RETURNING` do aceite. Consultar a skill `nestjs-data` para a transação entre as duas features, como em [Gravar por duas features numa transação](../../../api/how-to/gravar-por-duas-features-numa-transacao.md).
- **OpenAPI:** o body do cadastro com as duas formas, e `pnpm generate`.
- **Testes:**
  - unidade: o schema aceita cada forma e recusa as duas juntas e nenhuma;
  - integração: tudo ou nada (a falha de cada escrita não deixa conta nem gasta o convite); dois cadastros simultâneos com o mesmo token criam uma conta só, e o outro recebe 422;
  - e2e: cada item da lista acima, inclusive a conta sem organização e sem email de verificação.
- **Documentação:** `docs/api/reference/autenticacao.md` (o cadastro com as duas formas) e `docs/api/reference/organizacoes.md` (o convite também se aceita no cadastro, e a conta pode não ter organização própria).

**Web**

- **`/accept-invitation`**, sem sessão, ganha o botão **Criar conta**, que vai para `/register?invitation=<token>`. O texto passa a "Entre ou crie uma conta com `<email>` para aceitar".
- **`/register?invitation=`:**
  - a página chama o preview; com 422, mostra "Este convite não vale mais. Peça um novo a quem convidou.";
  - com o preview, mostra "Crie sua conta para entrar na **`<organização>`**", o campo "Email" preenchido com o email do convite e travado (`readOnly`), o campo "Senha" e **nenhum** campo de organização;
  - Server Action: `POST /auth/register` com `invitationToken`, depois o login automático (decisões 13 e 14), e vai para `/account` com o alerta de sucesso "Você entrou na `<organização>`";
  - 409: "Já existe uma conta com este email", com o link **Entrar** que volta para o convite (`/login?next=/accept-invitation?token=…&email=…`);
  - 403 e 422 mostram as mensagens do convite.
- **`/account`:** uma conta sem organização própria não mostra nada sobre organizações nesta spec; a página da organização é do próximo passo do roteiro.

**Testes**

- **E2E:** a API falsa aceita as duas formas do cadastro. Os cenários abaixo. O axe roda em `/register?invitation=`.

**Documentação**

- **`docs/web/reference/paginas-de-conta.md`:** o cadastro a convite e o botão novo em `/accept-invitation`.
- **Glossário:** entra **Cadastro a convite**; **Convite** passa a dizer que se aceita também no cadastro.
- **`CHANGELOG`**.

## Critérios de aceite

```gherkin
# language: pt
Funcionalidade: Criar conta a partir de um convite
  Como alguém convidado que ainda não tem conta
  Quero me cadastrar pelo link do convite
  Para entrar direto na organização, sem criar uma minha

  Contexto:
    Dado que existe a conta "ana@example.com", dona da organização "Acme"
    E que "ana@example.com" convidou "edu@example.com" para a "Acme" como administrador
    E que não existe conta para "edu@example.com"

  Cenário: Criar conta pelo convite
    Dado que estou sem sessão
    E abri o link do email de convite enviado para "edu@example.com"
    Quando clico em "Criar conta"
    Então vejo "Crie sua conta para entrar na Acme"
    E o campo "Email" mostra "edu@example.com" e não pode ser editado
    E não vejo o campo "Nome da organização"
    Quando preencho "Senha" com "senha-do-edu-123"
    E clico em "Criar conta"
    Então estou na página "/account"
    E vejo o alerta de sucesso "Você entrou na Acme"
    E não vejo o selo "Email não verificado"
    E "edu@example.com" é administrador da "Acme"
    E "edu@example.com" não é dono de nenhuma organização
    E o Mailpit não recebeu email de verificação para "edu@example.com"

  Cenário: Convite que não vale mais
    Dado que o convite para "edu@example.com" foi cancelado
    Quando abro a página "/register?invitation=<token do convite>"
    Então vejo "Este convite não vale mais. Peça um novo a quem convidou."
    E não vejo o botão "Criar conta"

  Cenário: O convite é cancelado enquanto a pessoa preenche o cadastro
    Dado que abri a página de cadastro do convite
    E que o convite foi cancelado depois disso
    Quando preencho "Senha" com "senha-do-edu-123"
    E clico em "Criar conta"
    Então vejo "Este convite não vale mais. Peça um novo a quem convidou."
    E não existe conta para "edu@example.com"

  Cenário: A conta já existe
    Dado que existe a conta "edu@example.com"
    E abri a página de cadastro do convite
    Quando preencho "Senha" com "senha-do-edu-123"
    E clico em "Criar conta"
    Então vejo um alerta de erro com "Já existe uma conta com este email"
    Quando clico em "Entrar"
    Então estou na página "/login" com o campo "Email" preenchido com "edu@example.com"
    E, depois de entrar, volto para a página do convite

  Cenário: A API recusa um email diferente do convite
    Quando o cadastro é enviado à API com o token do convite de "edu@example.com" e o email "outro@example.com"
    Então a API responde 403 "invitation_email_mismatch"
    E não existe conta para "outro@example.com"
    E o convite continua pendente

  Cenário: Dois cadastros simultâneos com o mesmo convite
    Quando dois cadastros com o token do convite de "edu@example.com" chegam à API ao mesmo tempo
    Então só uma conta é criada
    E o outro cadastro recebe 422 "invalid_invitation_token"

  Cenário: O cadastro comum continua igual
    Dado que estou sem sessão na página "/register"
    Então vejo o campo "Nome da organização"
    Quando me cadastro como "fabi@example.com" com a organização "Estúdio da Fabi"
    Então "fabi@example.com" é dona da organização "Estúdio da Fabi"
```

Os cenários "A API recusa um email diferente do convite" e "Dois cadastros simultâneos com o mesmo convite" não têm caminho pela interface, que trava o email: são validados pelos testes e2e e de integração da API.
