/**
 * True only when the app runs against the local Firebase emulator.
 *
 * Both conditions are needed: the switch in the environment, and a project id that
 * starts with "demo-". Firebase reserves that prefix for projects that do not exist
 * online, so this can never turn on for the real project, even by mistake.
 */
export function usingEmulator(): boolean {
  return (
    process.env.NEXT_PUBLIC_FIREBASE_EMULATOR === 'true' &&
    (process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? '').startsWith('demo-')
  );
}
