/**
 * Counts AI calls in Redis, so every server copy shares the same limits.
 *
 * Vercel runs many short-lived copies of the app. With counts kept in memory, each copy
 * allows the full limit, and a restart sets it back to zero. Works with any Redis that has
 * the Upstash REST API. Without the two settings, guard.ts counts in memory.
 */

/** Adds one to every count, unless one of them is already full. Runs as one step inside Redis. */
const TAKE = `
for i = 1, #KEYS do
  if tonumber(redis.call('GET', KEYS[i]) or '0') >= tonumber(ARGV[i * 2 - 1]) then return i end
end
for i = 1, #KEYS do
  if redis.call('INCR', KEYS[i]) == 1 then redis.call('EXPIRE', KEYS[i], ARGV[i * 2]) end
end
return 0`;

export interface Count {
  key: string;
  max: number;
  seconds: number;
}

export function sharedLimitsOn(): boolean {
  return Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);
}

/** Takes one place in every count. Returns null when allowed, or the first count that is full. */
export async function takeShared(counts: Count[]): Promise<Count | null> {
  const response = await fetch(process.env.UPSTASH_REDIS_REST_URL!, {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN}` },
    body: JSON.stringify(['EVAL', TAKE, counts.length, ...counts.map((c) => c.key), ...counts.flatMap((c) => [c.max, c.seconds])]),
    cache: 'no-store',
    signal: AbortSignal.timeout(2_000),
  });
  if (!response.ok) throw new Error(`Redis answered ${response.status}`);
  const { result } = (await response.json()) as { result?: unknown };
  if (typeof result !== 'number') throw new Error('Redis gave no count');
  return result === 0 ? null : counts[result - 1];
}
