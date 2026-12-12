const prefix = '#riders-link=';
const tokenPattern = /^[a-f0-9]{64}$/;
const datePattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/;
export const RIDERS_COMMAND_STORAGE_KEY = 'riders-command-link-v1';
export const RIDERS_COMMAND_ENDPOINT = 'https://bizbize-riders-api.ahmedkadiri99-33c.workers.dev/v1/command/upcoming';

export function ridersLinkFragment(hash: string): string | null | undefined {
  if (!hash.startsWith(prefix)) return undefined;
  const token = hash.slice(prefix.length);
  return tokenPattern.test(token) ? token : null;
}

export function isRidersCommandToken(value: string | null): value is string {
  return value !== null && tokenPattern.test(value);
}

export function parseUpcomingRidersDate(data: unknown, now = Date.now()): string | null {
  if (!data || typeof data !== 'object' || !('startsAt' in data)) return null;
  const startsAt = data.startsAt;
  if (typeof startsAt !== 'string' || !datePattern.test(startsAt) || !(Date.parse(startsAt) > now)) return null;
  return startsAt;
}

export async function requestUpcomingRidersDate(token: string, signal: AbortSignal) {
  if (!isRidersCommandToken(token)) return { startsAt: null, invalid: true } as const;
  const response = await fetch(RIDERS_COMMAND_ENDPOINT, {
    method: 'GET',
    headers: { Authorization: 'Bearer ' + token },
    credentials: 'omit',
    cache: 'no-store',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
    signal,
  });
  if (response.status === 401) return { startsAt: null, invalid: true } as const;
  if (!response.ok) return { startsAt: null, invalid: false } as const;
  return { startsAt: parseUpcomingRidersDate(await response.json()), invalid: false } as const;
}
