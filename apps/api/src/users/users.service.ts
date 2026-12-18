import { Injectable } from '@nestjs/common';
import { Transactional } from '@nestjs-cls/transactional';
import { mapPage, type Page, type PageParams } from '../database/page.js';
import {
  ImageStorageService,
  type SavedImageKey,
} from '../storage/image-storage.service.js';
import { UserNotFoundError } from './users.errors.js';
import { type NewUser, UsersRepository } from './users.repository.js';
import type { User } from './users.table.js';

export type { NewUser };

/** The row without the password hash; also what `@CurrentUser()` gives a handler. */
export type UserAccount = Omit<User, 'passwordHash'>;

/** What checking or resetting a password needs, and nothing else gets. */
export type UserCredentials = Pick<User, 'id' | 'email' | 'passwordHash'>;

/** Emails are stored and looked up in one form, so casing never makes two accounts. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * How an email names a person: by the name and the address, or by the
 * address alone when the account has no name. The address is always there:
 * a name does not tell two people apart.
 */
export function personLabel({
  name,
  email,
}: Pick<UserAccount, 'name' | 'email'>): string {
  return name ? `${name} (${email})` : email;
}

// Named fields, so a secret column added to the table later stays inside the
// feature until it is listed here.
function toUserAccount(user: User): UserAccount {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    emailVerified: user.emailVerified,
    role: user.role,
    photoKey: user.photoKey,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function toUserCredentials(user: User): UserCredentials {
  return { id: user.id, email: user.email, passwordHash: user.passwordHash };
}

@Injectable()
export class UsersService {
  constructor(
    private readonly users: UsersRepository,
    private readonly images: ImageStorageService,
  ) {}

  async create(user: NewUser): Promise<UserAccount> {
    const created = await this.users.create({
      email: normalizeEmail(user.email),
      passwordHash: user.passwordHash,
      name: user.name,
      emailVerified: user.emailVerified,
    });
    return toUserAccount(created);
  }

  /** `name` as the schema left it: trimmed, not empty. */
  async rename(id: string, name: string): Promise<UserAccount> {
    const user = await this.users.setName(id, name);
    if (!user) throw new UserNotFoundError();
    return toUserAccount(user);
  }

  /**
   * Stores `image` as the photo of the account, in place of the one it had,
   * whose file is deleted. Throws `InvalidImageError` for a file that is no
   * JPEG, PNG or WebP.
   */
  setPhoto(id: string, image: Buffer): Promise<UserAccount> {
    return this.images.replace('photo', image, (key) =>
      this.writePhotoKey(id, key),
    );
  }

  /** Takes the photo away, if any, and deletes its file. */
  removePhoto(id: string): Promise<UserAccount> {
    return this.images.remove((key) => this.writePhotoKey(id, key));
  }

  @Transactional()
  private async writePhotoKey(
    id: string,
    key: string | null,
  ): Promise<SavedImageKey<UserAccount>> {
    const written = await this.users.setPhotoKey(id, key);
    if (!written) throw new UserNotFoundError();
    return {
      previousKey: written.previousKey,
      saved: toUserAccount(written.user),
    };
  }

  async findById(id: string): Promise<UserAccount | undefined> {
    const user = await this.users.findById(id);
    return user && toUserAccount(user);
  }

  async list(page: PageParams): Promise<Page<UserAccount>> {
    return mapPage(await this.users.findPage(page), toUserAccount);
  }

  async findCredentialsByEmail(
    email: string,
  ): Promise<UserCredentials | undefined> {
    const user = await this.users.findByEmail(normalizeEmail(email));
    return user && toUserCredentials(user);
  }

  async findCredentialsById(id: string): Promise<UserCredentials | undefined> {
    const user = await this.users.findById(id);
    return user && toUserCredentials(user);
  }

  setPasswordHash(id: string, passwordHash: string): Promise<void> {
    return this.users.setPasswordHash(id, passwordHash);
  }

  /** `false` when the hash is no longer `currentHash`: changed meanwhile. */
  replacePasswordHash(
    id: string,
    currentHash: string,
    passwordHash: string,
  ): Promise<boolean> {
    return this.users.replacePasswordHash(id, currentHash, passwordHash);
  }

  /** Resolves `false` when `email` is no longer the address of the user. */
  markEmailVerified(id: string, email: string): Promise<boolean> {
    return this.users.setEmailVerified(id, normalizeEmail(email));
  }

  /**
   * Deletes the account for good; `undefined` when it is gone already.
   * Resolves the key of its photo, as the deleted row held it: delete its
   * file with `ImageStorageService.discard` once that is committed. Call
   * `OrganizationsService.leaveAllForDeletion` first, in the same
   * transaction: a membership the delete cascades to has no owner check.
   */
  delete(id: string): Promise<{ photoKey: string | null } | undefined> {
    return this.users.delete(id);
  }

  async promoteToAdmin(email: string): Promise<UserAccount> {
    const user = await this.users.setRoleByEmail(
      normalizeEmail(email),
      'admin',
    );
    if (!user) throw new UserNotFoundError();
    return toUserAccount(user);
  }
}
