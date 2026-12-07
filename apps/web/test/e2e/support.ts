import { type BrowserContext, expect, type Page } from '@playwright/test';
import {
  FAKE_ACCOUNTS,
  type FakeApiState,
  type FakeAuthReport,
} from '../fake-api';

export const SESSION_COOKIE = '__Host-Http-session';
export const ANA = 'ana@example.com';
export const BIA = 'bia@example.com';

type Account = keyof typeof FAKE_ACCOUNTS;

/** What drives the fake API from a test: the routes under `/__`. */
async function fakeApi(path: string, method: string, body?: unknown) {
  const response = await fetch(`${process.env.FAKE_API_URL}${path}`, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  expect(response.ok).toBe(true);
  return response;
}

export async function setApiState(state: FakeApiState): Promise<void> {
  await fakeApi('/__state', 'POST', { state });
}

/** Forgets the tokens, the families and the requests of the tests before. */
export async function resetAuth(): Promise<void> {
  await fakeApi('/__auth', 'DELETE');
}

/** How many seconds the access tokens issued from now on last. */
export async function setAccessTokenLifetime(expiresIn: number): Promise<void> {
  await fakeApi('/__auth', 'POST', { expiresIn });
}

/** Revokes every refresh token family, as a password reset does. */
export async function revokeFamilies(): Promise<void> {
  await fakeApi('/__auth/revoke', 'POST');
}

/** The refresh token families and the requests the fake API received. */
export async function readAuth(): Promise<FakeAuthReport> {
  return (await fakeApi('/__auth', 'GET')).json() as Promise<FakeAuthReport>;
}

// With Cache Components, the previous page stays hidden in the DOM after a
// navigation in the browser: only match what is visible.
export const visibleText = (page: Page, text: string) =>
  page.getByText(text, { exact: true }).filter({ visible: true });

export const header = (page: Page) => page.getByRole('banner');

// The login form.
export const email = (page: Page) => page.getByLabel('Email');
export const password = (page: Page) => page.getByLabel('Senha');
export const submit = (page: Page) =>
  page.getByRole('button', { name: 'Entrar' });

/** Fills the login form of the page the browser is on, and submits it. */
export async function fillLogin(
  page: Page,
  account: Account,
  secret: string = FAKE_ACCOUNTS[account],
) {
  await email(page).fill(account);
  await password(page).fill(secret);
  await submit(page).click();
}

/** Signs in through the form, from the page the browser is on or `/login`. */
export async function signIn(page: Page, account: Account = ANA) {
  if (!new URL(page.url(), 'http://x').pathname.startsWith('/login')) {
    await page.goto('/login');
  }
  await fillLogin(page, account);
  await expect(header(page)).toContainText(account);
}

export const sessionCookie = async (context: BrowserContext) =>
  (await context.cookies()).find((cookie) => cookie.name === SESSION_COOKIE);

/** The requests the fake API received on `path`. */
export const requestsTo = async (path: string) =>
  (await readAuth()).requests.filter((request) => request.path === path);
