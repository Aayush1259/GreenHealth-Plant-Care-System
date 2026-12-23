/** Plain-language versions of the Firebase sign-in errors people can actually act on. */
const MESSAGES: Record<string, string> = {
  'auth/invalid-credential': 'That email and password do not match. Please try again.',
  'auth/wrong-password': 'That email and password do not match. Please try again.',
  'auth/user-not-found': 'That email and password do not match. Please try again.',
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/email-already-in-use': 'There is already an account with this email. Try signing in instead.',
  'auth/weak-password': 'Please choose a password with at least 6 characters.',
  'auth/too-many-requests': 'Too many tries. Please wait a few minutes and try again.',
  'auth/network-request-failed': 'No connection. Check your internet and try again.',
  'auth/popup-closed-by-user': 'The Google window was closed before sign-in finished.',
  'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups and try again.',
};

export function authMessage(error: unknown): string {
  const code = (error as { code?: string } | null)?.code ?? '';
  return MESSAGES[code] ?? 'Something went wrong. Please try again.';
}

/** Only ever send people to a page of this app after login, never to another site. */
export function safeNext(next: string | null): string {
  return next && /^\/[a-z-]*$/.test(next) && next !== '/login' ? next : '/';
}
