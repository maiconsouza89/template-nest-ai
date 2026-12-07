# Fatia 5: aceitar um convite com a conta que já tem

Parte da [spec da autenticação no web](README.md) (decisões 16, 17, 19 e 21). Quem recebe um convite e já tem conta abre o link, vê de qual organização é o convite, entra (ou sai da conta errada) e aceita.

Quem ainda não tem conta é tratado na [fatia 6](fatia-6-criar-conta-a-partir-de-convite.md). Até lá, a página sem sessão oferece só **Entrar**, com o texto "Entre com a conta de `<email>` para aceitar"; a fatia 6 acrescenta **Criar conta**.

Título: `feat(organizations): accept an invitation in the web`.

## Mudanças

**API: preview do convite** (decisão 16)

- **`POST /organizations/invitations/preview`**, pública (`@Public()`), com o body `{ token }` (o mesmo schema do aceite, de 1 a 512 caracteres).
- **200** com `{ organizationName, email, role, expiresAt }`, sem gastar o convite. O `email` é o endereço convidado, para o web preenchê-lo no login e no cadastro.
- **422 `invalid_invitation_token`** para token desconhecido, vencido, cancelado, substituído ou já usado: o mesmo erro do aceite, sem distinguir os casos.
- **Limite próprio:** 10 por minuto, por IP, para ninguém testar tokens em massa.
- **`POST` e não `GET`**, como o aceite: um leitor de links não a dispara.
- **Mapper e OpenAPI:** um schema de resposta com `.meta({ id, example })`, e `pnpm generate` para o documento e os tipos do web.
- **Testes:** e2e da resposta, do 422 em cada caso, do convite que continua pendente depois do preview, e do limite. O que a consulta lê fica no teste de integração do repositório.
- **Documentação:** `docs/api/reference/organizacoes.md` (a rota, a tabela de rotas e o "Aceitar") e `docs/api/reference/pipeline-http.md` (o limite novo na tabela).

**Web: `/accept-invitation?token=`** (`app/accept-invitation/page.tsx`), pública no proxy (decisão 17)

A página chama o preview a cada requisição e decide pelo resultado e pela sessão:

| Estado | O que a página mostra |
|---|---|
| Preview com 422 | "Este convite não vale mais. Peça um novo a quem convidou." |
| Sem sessão | "Você foi convidado para **`<organização>`** como `<papel>`" e o botão **Entrar**, que vai para `/login?next=<esta página>` com o email do convite preenchido. |
| Com sessão, mesmo email | O mesmo texto e o botão **Aceitar convite**. |
| Com sessão, outro email | "Este convite é para `<email do convite>`, e você entrou como `<email da sessão>`." Botão **Sair e continuar**: faz logout e volta para esta página. |

- **Aceitar:** uma Server Action com `POST /organizations/invitations/accept`. Com 200, vai para `/account` com o alerta de sucesso "Você entrou na `<organização>`". 403 `invitation_email_mismatch` e 422 mostram as mensagens dos estados acima. Abrir a página nunca aceita nada.
- **`/login?email=`:** o login aceita o email preenchido pela query, para o caminho do convite. Só preenche o campo.
- **Papel:** `admin` aparece como "administrador" e `member` como "membro", como no email do convite.
- **`features/invitations/`:** o preview, o aceite e os componentes da página.
- **Proxy:** `/accept-invitation` entra nas rotas públicas.
- **`next.config.ts`:** `Referrer-Policy: no-referrer` em `/accept-invitation` (decisão 19).

**Testes**

- **E2E:** a API falsa ganha o preview e o aceite. Os cenários abaixo. O axe roda em `/accept-invitation`, em cada estado.

**Documentação**

- **`docs/web/reference/paginas-de-conta.md`:** a página do convite e os estados.
- **`CHANGELOG`**.

## Critérios de aceite

```gherkin
# language: pt
Funcionalidade: Aceitar um convite com a conta que já tenho
  Como alguém convidado para uma organização
  Quero ver de qual organização é o convite e aceitá-lo
  Para trabalhar nela com o papel que me deram

  Contexto:
    Dado que existe a conta "ana@example.com", dona da organização "Acme"
    E que existe a conta "bia@example.com" com a senha "senha-da-bia-123"
    E que "ana@example.com" convidou "bia@example.com" para a "Acme" como membro

  Cenário: Abrir o convite sem estar logado
    Dado que estou sem sessão
    Quando abro o link do email de convite enviado para "bia@example.com"
    Então vejo "Você foi convidado para Acme como membro"
    E vejo o botão "Entrar"
    E o convite continua pendente

  Cenário: Entrar e aceitar
    Dado que estou sem sessão
    E abri o link do email de convite
    Quando clico em "Entrar"
    Então estou na página "/login" com o campo "Email" preenchido com "bia@example.com"
    Quando preencho "Senha" com "senha-da-bia-123"
    E clico em "Entrar"
    Então estou de volta na página do convite
    E vejo o botão "Aceitar convite"
    Quando clico em "Aceitar convite"
    Então estou na página "/account"
    E vejo o alerta de sucesso "Você entrou na Acme"
    E "bia@example.com" é membro da "Acme"

  Cenário: Abrir o convite logado não aceita nada sozinho
    Dado que entrei como "bia@example.com"
    Quando abro o link do email de convite
    Então vejo o botão "Aceitar convite"
    E o convite continua pendente

  Cenário: Logado com a conta errada
    Dado que entrei como "ana@example.com"
    Quando abro o link do email de convite enviado para "bia@example.com"
    Então vejo "Este convite é para bia@example.com, e você entrou como ana@example.com"
    Quando clico em "Sair e continuar"
    Então estou sem sessão na página do convite
    E vejo o botão "Entrar"

  Cenário: Convite já usado, cancelado ou vencido
    Dado que o convite para "bia@example.com" foi cancelado
    Quando abro o link do email de convite
    Então vejo "Este convite não vale mais. Peça um novo a quem convidou."
    E não vejo o botão "Aceitar convite"

  Cenário: O convite é aceito uma vez só
    Dado que entrei como "bia@example.com"
    E aceitei o convite
    Quando abro o mesmo link de novo
    Então vejo "Este convite não vale mais. Peça um novo a quem convidou."

  Cenário: Aceitar marca o email como verificado
    Dado que o email de "bia@example.com" não está verificado
    E que entrei como "bia@example.com"
    Quando aceito o convite
    Então não vejo mais o selo "Email não verificado" em "/account"

  Cenário: A página do convite não vaza o token
    Quando abro o link do email de convite
    Então a resposta traz o header "Referrer-Policy: no-referrer"

  Cenário: O preview não gasta o convite e tem limite
    Dado que o preview foi pedido 10 vezes no último minuto deste IP
    Quando peço o preview de novo
    Então a API responde 429
    E o convite continua pendente
```

O cenário do limite do preview é validado pelo e2e da API, não pela interface.
