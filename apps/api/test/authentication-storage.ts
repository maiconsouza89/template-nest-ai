import { AuthenticationStorage } from '@nestjs/authentication';
import type { Provider } from '@nestjs/common';

/**
 * The `AuthenticationStorage` a store registers itself in, for a test that
 * builds the store without the `AuthenticationModule`.
 */
export function authenticationStorageProvider(): Provider {
  return {
    provide: AuthenticationStorage,
    useValue: new AuthenticationStorage({
      contracts: [],
      allowInMemoryStorage: true,
    }),
  };
}
