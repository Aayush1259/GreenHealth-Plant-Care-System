import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let forwardedFor = '203.0.113.7';
vi.mock('next/headers', () => ({
  headers: async () => new Headers({ 'x-forwarded-for': forwardedFor }),
}));

const tinyPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

async function freshGuard() {
  vi.resetModules();
  return import('./guard');
}

describe('assertSafeImage', () => {
  beforeEach(() => vi.stubEnv('NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME', 'greenhealth'));
  afterEach(() => vi.unstubAllEnvs());

  it('accepts small image data URLs and allowed https hosts', async () => {
    const { assertSafeImage } = await freshGuard();
    expect(assertSafeImage(tinyPng)).toBe(tinyPng);
    expect(() => assertSafeImage('https://res.cloudinary.com/greenhealth/image/upload/v1/leaf.jpg')).not.toThrow();
    expect(() => assertSafeImage('https://images.pexels.com/photos/1/leaf.jpeg')).not.toThrow();
  });

  it.each([
    ['empty', ''],
    ['not a string', 42],
    ['plain http', 'http://res.cloudinary.com/greenhealth/a.jpg'],
    ['another host', 'https://evil.example/a.jpg'],
    ['internal address', 'https://169.254.169.254/latest/meta-data'],
    ['someone else’s Cloudinary', 'https://res.cloudinary.com/other-account/image/upload/a.jpg'],
    ['non-image data URL', 'data:text/html;base64,PGgxPmhpPC9oMT4='],
    ['file URL', 'file:///etc/passwd'],
  ])('rejects %s', async (_label, url) => {
    const { assertSafeImage, AiGuardError } = await freshGuard();
    expect(() => assertSafeImage(url)).toThrow(AiGuardError);
  });

  it('rejects data URLs over 5 MB', async () => {
    const { assertSafeImage } = await freshGuard();
    const big = 'data:image/jpeg;base64,' + 'A'.repeat(7_100_000);
    expect(() => assertSafeImage(big)).toThrow(/5 MB/);
  });
});

describe('checkAiQuota', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('can be switched off', async () => {
    vi.stubEnv('AI_ENABLED', 'false');
    const { checkAiQuota } = await freshGuard();
    await expect(checkAiQuota()).rejects.toMatchObject({ code: 'disabled' });
  });

  it('limits each visitor per hour', async () => {
    vi.stubEnv('AI_RATE_LIMIT_PER_HOUR', '2');
    const { checkAiQuota } = await freshGuard();
    forwardedFor = '198.51.100.1';
    await checkAiQuota();
    await checkAiQuota();
    await expect(checkAiQuota()).rejects.toMatchObject({ code: 'rate_limited' });
    forwardedFor = '198.51.100.2'; // a different visitor is not affected
    await expect(checkAiQuota()).resolves.toBeUndefined();
  });

  it('stops everyone at the daily cap', async () => {
    vi.stubEnv('AI_DAILY_CAP', '2');
    const { checkAiQuota } = await freshGuard();
    forwardedFor = '192.0.2.1';
    await checkAiQuota();
    forwardedFor = '192.0.2.2';
    await checkAiQuota();
    forwardedFor = '192.0.2.3';
    await expect(checkAiQuota()).rejects.toMatchObject({ code: 'daily_limit' });
  });
});
