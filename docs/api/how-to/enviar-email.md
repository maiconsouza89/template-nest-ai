# Enviar um email

Como acrescentar um email novo à aplicação: criar o template, enviá-lo de um service e testar o envio. O exemplo envia um aviso de senha alterada.

1. Crie o template em `apps/api/src/mail/templates/password-changed.html`, em pt-BR. Só o corpo: o `layout.html` envolve o resultado.

   ```html
   <h1 style="font-size: 20px;">A sua senha foi alterada</h1>
   <p>A senha da conta {{ email }} foi alterada em {{ changedAt }}.</p>
   <p>Se não foi você, redefina a senha agora.</p>
   ```

   Use `{{ valor }}` para todo valor do contexto. Passe datas e números já formatados: o template não tem helpers.

2. Injete o `Mailer` no service e envie, nomeando o template e passando o contexto:

   ```ts
   import { Injectable } from '@nestjs/common';
   import { Mailer } from '@nestjs/mail';

   @Injectable()
   export class ExampleService {
     constructor(private readonly mailer: Mailer) {}

     async notifyPasswordChanged(email: string, changedAt: string) {
       await this.mailer.send({
         to: email,
         subject: 'A sua senha foi alterada',
         template: 'password-changed',
         context: { email, changedAt },
       });
     }
   }
   ```

   O remetente é o de `MAIL_FROM`. O `await` espera as tentativas de envio e lança o erro da última se todas falharem.

3. Veja o email no ambiente local. Com `docker compose up -d` e a aplicação rodando, dispare o envio e abra `http://localhost:8025`.

4. Teste o envio num teste e2e, lendo o email com `mailbox(app)`:

   ```ts
   import { createTestApp, mailbox } from './create-test-app.js';

   const mail = mailbox(app).assertSent({
     to: 'ada@example.com',
     template: 'password-changed',
   });
   expect(mail.text).toContain('foi alterada em');
   ```

   Para um email com link, `mail.link('/reset')` devolve a `URL`, e `searchParams.get('token')` lê o token dela.

## Valor ausente no contexto

Um valor que o template usa e o contexto não traz é escrito como vazio, sem erro: um `href="{{ url }}"` sem `url` vira um botão que não leva a lugar nenhum. Cubra no teste os valores que importam, como o link.

Os comportamentos do envio, a sintaxe dos templates e os métodos da caixa de teste estão em [Email](../reference/email.md).
