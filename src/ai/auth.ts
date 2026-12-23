/**
 * Verifies Firebase ID tokens on the server, without the Admin SDK.
 *
 * Tokens are checked against Google's published signing keys, our project id as
 * audience and issuer, and the expiry. Guests get an anonymous Firebase account,
 * so every AI call still carries a verified identity.
 */
import { createRemoteJWKSet, jwtVerify, UnsecuredJWT } from 'jose';
import { usingEmulator } from '@/lib/emulator';

const GOOGLE_KEYS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'),
);

export interface VerifiedUser {
  uid: string;
  anonymous: boolean;
}

export async function verifyIdToken(token: string): Promise<VerifiedUser> {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) throw new Error('NEXT_PUBLIC_FIREBASE_PROJECT_ID is not set');
  const claims = { issuer: `https://securetoken.google.com/${projectId}`, audience: projectId };
  // The local emulator does not sign its tokens. usingEmulator() is never true for a real project.
  const { payload } = usingEmulator()
    ? UnsecuredJWT.decode(token, claims)
    : await jwtVerify(token, GOOGLE_KEYS, { ...claims, algorithms: ['RS256'] });
  if (typeof payload.sub !== 'string' || payload.sub.length === 0) throw new Error('Token has no subject');
  const provider = (payload.firebase as { sign_in_provider?: string } | undefined)?.sign_in_provider;
  return { uid: payload.sub, anonymous: provider === 'anonymous' };
}
