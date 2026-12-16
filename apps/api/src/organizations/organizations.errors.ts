import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';

/** Also what an organization the user is not a member of is: its existence is not revealed. */
export class OrganizationNotFoundError extends NotFoundException {
  constructor(cause?: unknown) {
    super('Organization not found.', {
      errorCode: 'organization_not_found',
      cause,
    });
  }
}

export class MemberNotFoundError extends NotFoundException {
  constructor() {
    super('Member not found.', { errorCode: 'member_not_found' });
  }
}

/** An organization always keeps an owner. */
export class LastOwnerError extends ConflictException {
  constructor() {
    super('The organization would be left without an owner.', {
      errorCode: 'last_owner',
    });
  }
}

/**
 * The account is the only owner of an organization with other members: it
 * cannot be deleted, or the organization would be left without an owner.
 * Not `last_owner`, which is about one organization: this is the account's.
 */
export class SoleOwnerError extends ConflictException {
  constructor() {
    super(
      'The account is the only owner of organizations with other members.',
      { errorCode: 'sole_owner' },
    );
  }
}

/** Transferring the ownership to an owner: they would gain nothing. */
export class AlreadyOwnerError extends ConflictException {
  constructor() {
    super('The member is already an owner of the organization.', {
      errorCode: 'already_owner',
    });
  }
}

export class AlreadyMemberError extends ConflictException {
  constructor() {
    super('The email already belongs to a member of the organization.', {
      errorCode: 'already_member',
    });
  }
}

/** Also what a cancelled, replaced or accepted invitation is: it is gone. */
export class InvitationNotFoundError extends NotFoundException {
  constructor() {
    super('Invitation not found.', { errorCode: 'invitation_not_found' });
  }
}

// One answer for an unknown, expired, cancelled, replaced or used token: it
// does not tell them apart.
export class InvalidInvitationTokenError extends UnprocessableEntityException {
  constructor() {
    super('The invitation token is invalid or has expired.', {
      errorCode: 'invalid_invitation_token',
    });
  }
}

/** The invitation is for another email than the account's: it is not spent. */
export class InvitationEmailMismatchError extends ForbiddenException {
  constructor() {
    super('The invitation is for another email address.', {
      errorCode: 'invitation_email_mismatch',
    });
  }
}

/** The invitation was not saved: the email could not be sent. Try again. */
export class EmailDeliveryFailedError extends ServiceUnavailableException {
  constructor(cause: unknown) {
    super('The invitation email could not be sent. Try again.', {
      errorCode: 'email_delivery_failed',
      cause,
    });
  }
}
