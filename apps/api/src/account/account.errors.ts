import { BadRequestException, NotFoundException } from '@nestjs/common';

// Ending the session of the request is signing out, which the logout does,
// with its cookie.
export class CurrentSessionError extends BadRequestException {
  constructor() {
    super('The session of the request is ended by signing out.', {
      errorCode: 'current_session',
    });
  }
}

// One answer for a session of another account, one that ended and one that
// never existed: it does not tell them apart.
export class SessionNotFoundError extends NotFoundException {
  constructor() {
    super('Session not found.', { errorCode: 'session_not_found' });
  }
}
