import {
  AuthenticationStorage,
  InMemorySessionStore,
} from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';

/**
 * The session store of an app that has no sessions: users sign in with
 * bearer tokens, and nothing here ever creates a session. It exists because
 * the password reset of `@nestjs/authentication` ends the sessions of the
 * user, and in production the package refuses to start without a registered
 * store to end them in. It stays empty, so being in memory loses nothing.
 *
 * An app that adds session cookies replaces it with a store on the database.
 */
@Injectable()
export class EmptySessionStore extends InMemorySessionStore {
  constructor(storage: AuthenticationStorage) {
    super();
    storage.registerSource({ sessions: this });
  }
}
