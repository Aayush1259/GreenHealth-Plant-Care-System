import { afterEach, describe, expect, it, vi } from 'vitest';
import { UnsecuredJWT } from 'jose';
import { verifyIdToken } from './auth';

const unsigned = (projectId: string) =>
  new UnsecuredJWT({ firebase: { sign_in_provider: 'password' } })
    .setSubject('user-1')
    .setIssuer(`https://securetoken.google.com/${projectId}`)
    .setAudience(projectId)
    .setExpirationTime('1h')
    .encode();

const setup = (projectId: string, emulator: string) => {
  vi.stubEnv('NEXT_PUBLIC_FIREBASE_PROJECT_ID', projectId);
  vi.stubEnv('NEXT_PUBLIC_FIREBASE_EMULATOR', emulator);
};

afterEach(() => vi.unstubAllEnvs());

describe('unsigned emulator tokens', () => {
  it('work only for a local demo project with the emulator switched on', async () => {
    setup('demo-greenhealth', 'true');
    expect((await verifyIdToken(unsigned('demo-greenhealth'))).uid).toBe('user-1');
  });
  it('are refused for a real project, even with the switch on', async () => {
    setup('real-project', 'true');
    await expect(verifyIdToken(unsigned('real-project'))).rejects.toThrow();
  });
  it('are refused when the switch is off', async () => {
    setup('demo-greenhealth', '');
    await expect(verifyIdToken(unsigned('demo-greenhealth'))).rejects.toThrow();
  });
});
