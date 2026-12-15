import { Inject, Injectable } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { Mailer } from '@nestjs/mail';
import { organizationsConfig } from '../config/organizations.config.js';

export interface MemberRemovedMail {
  to: string;
  organizationName: string;
  removedBy: string;
}

export interface OwnershipTransferredMail {
  to: string;
  organizationId: string;
  organizationName: string;
  transferredBy: string;
}

/**
 * Tells a member of a change to their membership. A notice: the change holds
 * whether it is sent or not.
 */
@Injectable()
export class OrganizationMembershipMailer {
  constructor(
    private readonly mailer: Mailer,
    @Inject(organizationsConfig.KEY)
    private readonly config: ConfigType<typeof organizationsConfig>,
  ) {}

  async sendMemberRemoved(mail: MemberRemovedMail): Promise<void> {
    await this.mailer.send({
      to: mail.to,
      subject: `Você foi removido da ${mail.organizationName}`,
      template: 'organization-member-removed',
      context: {
        organizationName: mail.organizationName,
        removedBy: mail.removedBy,
      },
    });
  }

  /** Links to the page of the organization: `ORGANIZATION_URL/<id>`. */
  async sendOwnershipTransferred(
    mail: OwnershipTransferredMail,
  ): Promise<void> {
    await this.mailer.send({
      to: mail.to,
      subject: `Você agora é proprietário da ${mail.organizationName}`,
      template: 'organization-ownership-transferred',
      context: {
        url: `${this.config.organizationUrl}/${encodeURIComponent(mail.organizationId)}`,
        organizationName: mail.organizationName,
        transferredBy: mail.transferredBy,
      },
    });
  }
}
