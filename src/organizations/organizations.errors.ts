import { ConflictException, NotFoundException } from '@nestjs/common';

/** Also what an organization the user is not a member of is: its existence is not revealed. */
export class OrganizationNotFoundError extends NotFoundException {
  constructor() {
    super('Organization not found.', { errorCode: 'organization_not_found' });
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
