import { expect, type Page } from '@playwright/test';
import type { FakeApiState, FakeAuthReport } from '../fake-api';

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

/** The refresh token families and the requests the fake API received. */
export async function readAuth(): Promise<FakeAuthReport> {
  return (await fakeApi('/__auth', 'GET')).json() as Promise<FakeAuthReport>;
}

// With Cache Components, the previous page stays hidden in the DOM after a
// navigation in the browser: only match what is visible.
export const visibleText = (page: Page, text: string) =>
  page.getByText(text, { exact: true }).filter({ visible: true });
