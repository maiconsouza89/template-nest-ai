import { InMemoryMailTransport, Mailer, MailTransport } from '@nestjs/mail';
import { Test, type TestingModule } from '@nestjs/testing';
import { AppConfigModule } from '../config/config.module.js';
import { AppMailModule } from './mail.module.js';

describe('AppMailModule', () => {
  let moduleRef: TestingModule;
  let mailer: Mailer;
  let mailbox: InMemoryMailTransport;

  beforeEach(async () => {
    mailbox = new InMemoryMailTransport();
    moduleRef = await Test.createTestingModule({
      imports: [AppConfigModule, AppMailModule],
    })
      .overrideProvider(MailTransport)
      .useValue(mailbox)
      .compile();
    mailer = moduleRef.get(Mailer, { strict: false });
  });

  afterEach(async () => {
    vi.useRealTimers();
    await moduleRef.close();
  });

  it('sends from MAIL_FROM', async () => {
    await mailer.send({
      to: 'ada@example.com',
      subject: 'Hello',
      text: 'Hi, Ada.',
    });

    const mail = mailbox.assertSent({ to: 'ada@example.com' });
    expect(mail.from).toEqual({
      name: 'Test',
      address: 'no-reply@example.com',
    });
  });

  it.each([
    ['email-verification', 'Confirme o seu email'],
    ['password-reset', 'Redefina a sua senha'],
  ])('renders the %s template in pt-BR', async (template, heading) => {
    const url = 'https://app.example.com/confirm?token=a&next=<b>';

    const message = await mailer.render({
      subject: heading,
      template,
      context: { url, expiresIn: '24 horas' },
    });

    expect(message.html).toContain('<html lang="pt-BR">');
    expect(message.html).toContain(heading);
    expect(message.html).toContain('O link vale por 24 horas');
    // The value is escaped where it lands in the HTML and intact in the text.
    expect(message.html).toContain(
      'href="https://app.example.com/confirm?token=a&amp;next=&lt;b&gt;"',
    );
    expect(message.text).toContain(url);
  });

  it('gives up after the third failed attempt', async () => {
    vi.useFakeTimers();
    for (const attempt of [1, 2, 3, 4]) {
      mailbox.failNext(new Error(`connection reset ${attempt}`));
    }

    const sending = mailer.send({
      to: 'ada@example.com',
      subject: 'Hello',
      text: 'Hi',
    });
    const outcome = expect(sending).rejects.toThrow('connection reset 3');
    await vi.runAllTimersAsync();

    await outcome;
    expect(mailbox.mails).toHaveLength(0);
  });
});
