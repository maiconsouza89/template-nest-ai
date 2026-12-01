import { Mailer } from '@nestjs/mail';
import type { NestNodeApplication } from '@nestjs/platform-node';
import { AppModule } from '../src/app.module.js';
import { createTestApp, mailbox } from './create-test-app.js';

describe('Mail (e2e)', () => {
  let app: NestNodeApplication;

  beforeAll(async () => {
    app = await createTestApp({ imports: [AppModule] });
  });

  afterAll(async () => {
    await app.close();
  });

  it('keeps what the app sends in memory, with its links', async () => {
    await app.get(Mailer).send({
      to: 'ada@example.com',
      subject: 'Confirme o seu email',
      template: 'email-verification',
      context: {
        url: 'https://app.example.com/verify?token=abc',
        expiresIn: '24 horas',
      },
    });

    const mail = mailbox(app).assertSent({
      to: 'ada@example.com',
      template: 'email-verification',
    });
    expect(mail.link('/verify').searchParams.get('token')).toBe('abc');
  });
});
