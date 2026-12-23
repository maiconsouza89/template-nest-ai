import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { Page } from '@playwright/test';
import { fillSignUp } from '../e2e/support';
import { emptyMailbox, linkEmailedTo } from './mailbox';

// Every table of the app; the record of the migrations is in another schema.
const EMPTY_TABLES = `DO $$ BEGIN EXECUTE (
  SELECT 'TRUNCATE ' || string_agg(format('%I.%I', schemaname, tablename), ', ')
  FROM pg_tables WHERE schemaname = 'public'
); END $$`;

/**
 * Deletes every account, with all it has, and every email: each journey
 * starts from nothing, and so does the retry of one that failed. The
 * database is reached through its container, so it is never another one.
 */
export async function emptyStack(): Promise<void> {
  await Promise.all([
    emptyMailbox(),
    promisify(execFile)('docker', [
      'compose',
      `--project-name=${process.env.JOURNEY_COMPOSE_PROJECT}`,
      'exec',
      '-T',
      'postgres',
      'psql',
      '--username=app',
      '--dbname=app',
      `--command=${EMPTY_TABLES}`,
    ]),
  ]);
}

/**
 * Signs `account` up through the form and confirms the email by the link it brings:
 * ends signed in, on the step "Organização" of the getting started. Not
 * `signIn()` of the e2e, which opens the session in the fake API.
 */
export async function signUpAndConfirm(
  page: Page,
  account: string,
  name: string,
): Promise<void> {
  await page.goto('/register');
  await fillSignUp(page, { account, name });
  await page.waitForURL('/account');
  await page.goto(await linkEmailedTo(account));
  await page.getByRole('button', { name: 'Confirmar email' }).click();
  await page.waitForURL('/getting-started?step=organization');
}
