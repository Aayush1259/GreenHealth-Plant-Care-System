import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let forwardedFor = '203.0.113.7';
vi.mock('next/headers', () => ({
  headers: async () => new Headers({ 'x-forwarded-for': forwardedFor }),
}));

vi.mock('@/ai/auth', () => ({ verifyIdToken: async () => ({ uid: 'u', anonymous: true }) }));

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

describe('file signatures', () => {
  it('rejects a data URL that claims to be an image but is not', async () => {
    const { assertSafeImage, AiGuardError } = await freshGuard();
    const html = 'data:image/png;base64,' + Buffer.from('<html><script>alert(1)</script></html>').toString('base64');
    expect(() => assertSafeImage(html)).toThrow(AiGuardError);
  });

  it('accepts real JPEG, PNG and WebP headers', async () => {
    const { assertSafeImage } = await freshGuard();
    const b64 = (bytes: number[]) => Buffer.from(bytes).toString('base64');
    expect(() => assertSafeImage('data:image/jpeg;base64,' + b64([0xff, 0xd8, 0xff, 0xe0, 0, 0x10]))).not.toThrow();
    expect(() => assertSafeImage(tinyPng)).not.toThrow();
    const webp = Buffer.concat([Buffer.from('RIFF'), Buffer.from([0, 0, 0, 0]), Buffer.from('WEBPVP8 ')]);
    expect(() => assertSafeImage('data:image/webp;base64,' + webp.toString('base64'))).not.toThrow();
  });
});

describe('requireUser', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('needs a token by default', async () => {
    const { requireUser } = await freshGuard();
    await expect(requireUser(undefined)).rejects.toMatchObject({ code: 'unauthenticated' });
  });

  it('returns the verified uid', async () => {
    const { requireUser } = await freshGuard();
    await expect(requireUser('any-valid')).resolves.toBe('u');
  });

  it('can be relaxed for local testing only', async () => {
    vi.stubEnv('AI_REQUIRE_SIGN_IN', 'false');
    const { requireUser } = await freshGuard();
    await expect(requireUser(undefined)).resolves.toBeNull();
  });
});