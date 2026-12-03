import { Inject, Injectable } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { Mailer } from '@nestjs/mail';
import { organizationsConfig } from '../config/organizations.config.js';
import type { InvitationRole } from './organizations.table.js';

const ROLE_NAMES: Record<InvitationRole, string> = {
  admin: 'administrador',
  member: 'membro',
};

export interface InvitationMail {
  to: string;
  token: string;
  role: InvitationRole;
  organizationName: string;
  invitedBy: string;
}

/** Mails the link of an invitation: the page of `ORGANIZATION_INVITATION_URL`. */
@Injectable()
export class OrganizationInvitationMailer {
  constructor(
    private readonly mailer: Mailer,
    @Inject(organizationsConfig.KEY)
    private readonly config: ConfigType<typeof organizationsConfig>,
  ) {}

  async send(mail: InvitationMail): Promise<void> {
    const url = new URL(this.config.invitationUrl);
    url.searchParams.set('token', mail.token);
    await this.mailer.send({
      to: mail.to,
      subject: `Convite para ${mail.organizationName}`,
      template: 'organization-invitation',
      context: {
        url: url.toString(),
        organizationName: mail.organizationName,
        invitedBy: mail.invitedBy,
        role: ROLE_NAMES[mail.role],
        expiresInDays: this.config.invitationTtlDays,
      },
    });
  }
}
