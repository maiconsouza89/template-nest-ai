/**
 * The timeout of a call to a route of the photo or of the logo. The API
 * waits on the bucket for up to 15 s (3 attempts of 5 s) before it answers,
 * also with a 204 or a 503 `storage_unavailable`: the web waits longer, so
 * it reads that answer instead of giving up first.
 */
export const STORAGE_CALL_TIMEOUT_MS = 20_000;
