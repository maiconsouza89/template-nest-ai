# Email

Referência do envio de email: a configuração, o comportamento do envio, os templates e como os testes leem o que foi enviado.

## Configuração

| Variável | Descrição |
|---|---|
| `SMTP_URL` | Servidor SMTP: `smtp://usuário:senha@host:587` ou `smtps://usuário:senha@host:465`. Usuário e senha em percent-encoding. |
| `MAIL_FROM` | Remetente de todos os emails: `no-reply@example.com` ou `Nome <no-reply@example.com>`. |

As duas são obrigatórias e ficam no namespace `mail` (`smtpUrl` e `from`). Veja [Configuração](configuracao.md). Um `MAIL_FROM` que não é um endereço derruba o boot.

`smtps://` e a porta 465 usam TLS desde o primeiro byte. Com `smtp://`, a conexão sobe para TLS com STARTTLS, e um servidor que não o oferece é recusado, exceto em `localhost`. Um servidor sem TLS, como o Mailpit, só funciona quando alcançado por `localhost`, não por outro nome de host.

A URL não aceita caminho nem query string: com eles a aplicação não sobe.

## Módulo

`AppMailModule`, em `apps/api/src/mail/mail.module.ts`, registra o `MailModule` do `@nestjs/mail` (versão exata 1.0.0) e é importado pelo `AppModule`. O `Mailer` é global: qualquer provider o injeta sem importar o módulo.

```ts
import { Injectable } from '@nestjs/common';
import { Mailer } from '@nestjs/mail';

@Injectable()
export class ExampleService {
  constructor(private readonly mailer: Mailer) {}
}
```

## Envio

| Comportamento | Detalhe |
|---|---|
| Transporte | SMTP, uma conexão por mensagem. |
| Tentativas | 3 por envio, contando a primeira. É o padrão do `@nestjs/mail`, como a espera entre elas. |
| Espera entre tentativas | Até 1 segundo depois da primeira falha e até 2 segundos depois da segunda (com jitter). |
| Erros sem nova tentativa | Os que repetir não resolve: mensagem inválida (`MailMessageError`), template com erro (`MailTemplateError`), resposta SMTP 5xx. |
| Depois da última tentativa | `mailer.send()` rejeita com o erro da última tentativa. |
| Prazos por tentativa | 5 segundos para conectar, 5 para a saudação do servidor, 10 para a resposta de cada comando e 30 para transmitir a mensagem. |
| Resultado | `{ messageId, accepted, response, attempts }`. |
| Versão em texto | Derivada do HTML quando o template não tem arquivo `.txt`. |

O envio é feito dentro da chamada: quem dá `await` em `mailer.send()` espera as tentativas. Não há fila nem reenvio depois que o processo termina.

O que a rota faz quando o envio falha depende do email. O convite não serve sem ele: a rota apaga o convite e responde 503; veja [Convidar](organizacoes.md#convidar). Um aviso, como o de senha alterada, o de conta excluída, o de membro removido e o de propriedade transferida, não desfaz a mudança: a falha vai para o log, e a rota responde o sucesso; veja [Emails de aviso](organizacoes.md#emails-de-aviso).

## Templates

Os templates ficam em `apps/api/src/mail/templates/` e são copiados para `dist/mail/templates/` no build (`assets` do `apps/api/nest-cli.json`). O texto é em pt-BR.

| Arquivo | Papel | Contexto |
|---|---|---|
| `layout.html` | Envolve o HTML de todo email; o corpo entra em `{{{ body }}}`. | |
| `email-verification.html` | Confirmação de email, enviado no cadastro e no reenvio. Veja [Verificação de email](autenticacao.md#verificação-de-email). | `url`, `expiresInHours` |
| `password-reset.html` | Redefinição de senha. Veja [Redefinição de senha](autenticacao.md#redefinição-de-senha). | `url`, `expiresInHours` |
| `password-changed.html` | Aviso de senha alterada, com o assunto `Sua senha foi alterada`, depois de uma redefinição ou de uma [troca de senha](autenticacao.md#troca-de-senha). Sem link. Veja [O aviso de senha alterada](autenticacao.md#o-aviso-de-senha-alterada). | `changedAt` (data e hora já formatadas, em UTC) |
| `account-deleted.html` | Aviso de conta excluída, com o assunto `Sua conta foi excluída`, enviado ao endereço que a conta tinha. Sem link. Lista as organizações excluídas junto, quando há. Veja [Conta](conta.md#o-email-da-exclusão). | `deletedAt` (data e hora já formatadas, em UTC), `deletedOrganizations` (os nomes; a lista pode vir vazia) |
| `organization-invitation.html` | Convite para uma organização, com o assunto `Convite para <organização>`. Veja [Convites](organizacoes.md#convites). | `url`, `organizationName`, `invitedBy` (quem convidou, pelo `personLabel`), `role` (`administrador` ou `membro`), `expiresInDays` |
| `organization-member-removed.html` | Aviso a quem foi removido de uma organização por um `owner` ou `admin`, com o assunto `Você foi removido da <organização>`. Sem link. Veja [Emails de aviso](organizacoes.md#emails-de-aviso). | `organizationName`, `removedBy` (quem removeu, pelo `personLabel`) |
| `organization-ownership-transferred.html` | Aviso ao novo `owner` de uma organização, com o assunto `Você agora é proprietário da <organização>` e o botão **Abrir a organização**. Veja [Emails de aviso](organizacoes.md#emails-de-aviso). | `url` (`ORGANIZATION_URL/<id>`), `organizationName`, `transferredBy` (quem transferiu, pelo `personLabel`) |
| `partials/link-fallback.html` | Endereço do link por extenso, para quando o botão não funciona. | `url` |

Quem fez a mudança vai escrito pelo `personLabel`, de `apps/api/src/users/users.service.ts`: `Ana Souza (ana@example.com)` para a conta com nome e só o email para a conta sem. O nome não identifica ninguém, e quem recebe o email não tem a quem perguntar: por isso o endereço vai sempre. Veja [A pessoa nos emails](usuarios.md#a-pessoa-nos-emails).

`expiresInHours` é o prazo do link em horas, um número, e `expiresInDays`, em dias; cada template escreve o prazo depois do partial (`O link vale por 24 h`, `O convite vale por 7 dias`).

### Sintaxe

| Forma | Efeito |
|---|---|
| `{{ valor }}` | Escreve o valor com escape de HTML. |
| `{{{ valor }}}` | Escreve o valor sem escape. Só para HTML confiável. |
| `{{> nome }}` | Inclui `partials/nome.html`, com o mesmo contexto. |
| `{{#if valor}} ... {{else}} ... {{/if}}` | Condicional. |
| `{{#each lista}} ... {{/each}}` | Repetição. |

Não há helpers nem expressões: o contexto chega pronto, com datas e valores já formatados. Um valor ausente no contexto é escrito como vazio, sem erro.

Um arquivo `nome.txt` ao lado de `nome.html` define a versão em texto do email.

A pasta fica fora do Prettier (`.prettierignore`, na raiz): os estilos inline ficam numa linha só, e um template novo segue os vizinhos. Formatar a pasta quebra as expressões no meio e muda todos os arquivos sem mudar o email.

Com `NODE_ENV=development` os templates são relidos a cada email, e uma edição aparece sem reiniciar a aplicação. Nos outros ambientes ficam em cache.

## Ambiente local

O serviço `mailpit` do `docker-compose.yml` recebe todo email enviado em desenvolvimento e não entrega nenhum.

| Parâmetro | Valor |
|---|---|
| SMTP | `127.0.0.1:1025`, ou a porta de `MAILPIT_SMTP_PORT` |
| Caixa de entrada (web) | `http://localhost:8025`, ou a porta de `MAILPIT_UI_PORT` |
| URL correspondente | `smtp://localhost:1025` (a do `apps/api/.env.example`) |

`MAILPIT_SMTP_PORT` e `MAILPIT_UI_PORT` são lidas só pelo Docker Compose, do shell ou de um `.env` na raiz do repositório, opcional e só para as portas. Ao mudar a porta SMTP, use a mesma em `SMTP_URL`.

## Nos testes

`createTestApp`, de `apps/api/test/create-test-app.ts`, troca o transporte SMTP por um `InMemoryMailTransport`: nenhum teste e2e abre conexão SMTP. A função `mailbox(app)` devolve esse transporte.

| Membro | O que faz |
|---|---|
| `mails` | Todos os emails enviados, do mais antigo ao mais novo. |
| `assertSent(query)` | Devolve o email mais recente que casa com a consulta; lança erro, listando o que foi enviado, se não houver. |
| `assertNotSent(query)` | Lança erro se algum email casar. |
| `find(query)` e `filter(query)` | O mais recente, ou todos os que casam. |
| `failNext(error)` | Faz o próximo envio falhar com o erro dado. |
| `clear()` | Esquece os emails e as falhas pendentes. |

A caixa dura enquanto a aplicação de teste existir. Numa suíte que compartilha uma aplicação entre os testes, chame `mailbox(app).clear()` no `beforeEach`; sem isso, `assertSent` pode casar com o email de um teste anterior.

A consulta aceita `to` (casa também com cc e bcc), `subject` (texto ou expressão regular), `template`, `mail` (a classe de email) ou uma função.

Cada email tem `from`, `to`, `subject`, `html`, `text`, `template` e o método `link(trecho)`, que devolve como `URL` o primeiro link do corpo que contém o trecho.

Num teste unitário, a troca é feita com `overrideProvider(MailTransport).useValue(new InMemoryMailTransport())`.

## Arquivos

| Arquivo | Papel |
|---|---|
| `apps/api/src/config/mail.config.ts` | Namespace `mail`. |
| `apps/api/src/mail/mail.module.ts` | `AppMailModule`: transporte, com os prazos, remetente e templates. |
| `apps/api/src/mail/templates/` | Templates, layout e parciais. |
| `apps/api/test/create-test-app.ts` | `createTestApp` e `mailbox`. |
| `docker-compose.yml` | Serviço `mailpit`. |

Para enviar um email novo, veja [Enviar um email](../how-to/enviar-email.md).
