import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let address = '203.0.113.7';
vi.mock('next/headers', () => ({ headers: async () => new Headers({ 'x-forwarded-for': address }) }));
vi.mock('@/ai/auth', () => ({ verifyIdToken: async () => ({ uid: 'u', anonymous: true }) }));

/** Each import is a new server copy with empty memory, as on Vercel. */
async function newServerCopy() {
  vi.resetModules();
  return (await import('./guard')).checkAiQuota;
}

/** Stands in for Redis and does what the script in shared-limits.ts does. */
function fakeRedis() {
  const counts = new Map<string, number>();
  const calls: unknown[][] = [];
  vi.stubGlobal('fetch', async (_url: string, init: RequestInit) => {
    const command = JSON.parse(String(init.body)) as unknown[];
    calls.push(command);
    const n = Number(command[2]);
    const keys = command.slice(3, 3 + n) as string[];
    const args = command.slice(3 + n).map(Number);
    const full = keys.findIndex((k, i) => (counts.get(k) ?? 0) >= args[i * 2]);
    if (full < 0) keys.forEach((k) => counts.set(k, (counts.get(k) ?? 0) + 1));
    return Response.json({ result: full + 1 });
  });
  return calls;
}

beforeEach(() => {
  address = '203.0.113.7';
  vi.stubEnv('AI_RATE_LIMIT_PER_HOUR', '3');
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

/** One visitor, nine photos, spread over three server copies. */
async function ninePhotos() {
  const copies = [await newServerCopy(), await newServerCopy(), await newServerCopy()];
  let allowed = 0;
  for (let i = 0; i < 9; i++) await copies[i % 3]().then(() => allowed++, () => undefined);
  return allowed;
}

describe('limits across server copies', () => {
  it('memory alone lets one visitor use the full limit on every copy', async () => {
    expect(await ninePhotos()).toBe(9);
  });

  describe('with Redis', () => {
    beforeEach(() => {
      vi.stubEnv('UPSTASH_REDIS_REST_URL', 'https://redis.example');
      vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', 'token');
    });

    it('holds the limit across every copy, and never sends an address', async () => {
      const calls = fakeRedis();
      expect(await ninePhotos()).toBe(3);
      expect(JSON.stringify(calls)).not.toContain(address);
    });

    it('stops everyone at the daily cap', async () => {
      vi.stubEnv('AI_DAILY_CAP', '1');
      fakeRedis();
      await (await newServerCopy())();
      address = '203.0.113.8';
      await expect((await newServerCopy())()).rejects.toMatchObject({ code: 'daily_limit' });
    });

    it('still limits in memory when Redis is down', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      vi.stubGlobal('fetch', async () => { throw new Error('timeout'); });
      const check = await newServerCopy();
      for (let i = 0; i < 3; i++) await check();
      await expect(check()).rejects.toMatchObject({ code: 'rate_limited' });
    });
  });
});

it('a flood of new addresses does not reset the limits of others', async () => {
  vi.stubEnv('AI_DAILY_CAP', '100000');
  const check = await newServerCopy();
  for (let i = 0; i < 3; i++) await check();
  for (let i = 0; i < 10_001; i++) {
    address = `flood-${i}`;
    await check();
  }
  address = '203.0.113.7';
  await expect(check()).rejects.toMatchObject({ code: 'rate_limited' });
});
