import { expect } from '@playwright/test';

/**
 * Calls the HTTP API of the Mailpit of the journeys, documented by it at
 * `/api/v1/`.
 */
async function mailpit(path: string, init?: RequestInit): Promise<Response> {
  const response = await fetch(
    `${process.env.JOURNEY_MAILPIT_URL}/api/v1${path}`,
    init,
  );
  expect(response.ok).toBe(true);
  return response;
}

/** Deletes every email. */
export async function emptyMailbox(): Promise<void> {
  await mailpit('/messages', { method: 'DELETE' });
}

/** The id of the newest email to `to`, if there is one. */
async function newestEmailTo(to: string): Promise<string | undefined> {
  const query = new URLSearchParams({ query: `to:"${to}"`, limit: '1' });
  const { messages } = (await (await mailpit(`/search?${query}`)).json()) as {
    messages: { ID: string }[];
  };
  return messages[0]?.ID;
}

/**
 * The link to a page of the web in the newest email to `to`. Waits for the
 * email: the page may answer before it arrives.
 */
export async function linkEmailedTo(to: string): Promise<string> {
  await expect.poll(() => newestEmailTo(to), `an email to ${to}`).toBeDefined();
  const id = await newestEmailTo(to);
  const { Text: text } = (await (await mailpit(`/message/${id}`)).json()) as {
    Text: string;
  };
  const link = text
    .split(/\s+/)
    .find((word) => word.startsWith(`${process.env.JOURNEY_WEB_URL}/`));
  if (!link) throw new Error(`No link to the web in the email:\n${text}`);
  return link;
}
