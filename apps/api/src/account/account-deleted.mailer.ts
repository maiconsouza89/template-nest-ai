import { Injectable } from '@nestjs/common';
import { Mailer } from '@nestjs/mail';

export interface AccountDeletedMail {
  to: string;
  /** The names of the organizations deleted with the account, if any. */
  deletedOrganizations: string[];
}

const dateFormat = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeZone: 'UTC',
});
const timeFormat = new Intl.DateTimeFormat('pt-BR', {
  timeStyle: 'short',
  timeZone: 'UTC',
});

/**
 * Tells the address of a deleted account that it was deleted. A notice: the
 * deletion holds whether it is sent or not.
 */
@Injectable()
export class AccountDeletedMailer {
  constructor(private readonly mailer: Mailer) {}

  async send(mail: AccountDeletedMail): Promise<void> {
    const deletedAt = new Date();
    await this.mailer.send({
      to: mail.to,
      subject: 'Sua conta foi excluída',
      template: 'account-deleted',
      context: {
        // "13/12/2026 15:42 (UTC)", as the frame of the design.
        deletedAt: `${dateFormat.format(deletedAt)} ${timeFormat.format(deletedAt)} (UTC)`,
        deletedOrganizations: mail.deletedOrganizations,
      },
    });
  }
}
