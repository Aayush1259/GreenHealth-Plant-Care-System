'use client';

import { signInAnonymously } from 'firebase/auth';
import { auth } from '@/lib/firebase';

/**
 * ID token to send with an AI request. Signed-in users send their own; visitors
 * get a guest (anonymous) Firebase account so the server can verify every call
 * and rate-limit it per user. Returns undefined if no token can be obtained; the
 * server then explains that the page needs a refresh or a sign-in.
 */
export async function getAiToken(): Promise<string | undefined> {
  try {
    // Wait for a saved session first: a guest sign-in now would replace the real account.
    await auth.authStateReady();
    const user = auth.currentUser ?? (await signInAnonymously(auth)).user;
    return await user.getIdToken();
  } catch (error) {
    console.error('Could not get a sign-in token for AI requests:', error);
    return undefined;
  }
}
