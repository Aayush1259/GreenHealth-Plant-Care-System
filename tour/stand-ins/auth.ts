// One made-up person is always signed in. Nothing is sent anywhere.
const person = {
  uid: 'sample',
  email: 'sam@example.com',
  displayName: 'Sam',
  photoURL: '',
  isAnonymous: false,
  providerData: [{ providerId: 'password' }],
  getIdToken: async () => 'sample',
};
export const auth = { currentUser: person as typeof person | null, authStateReady: async () => {} };

type Listener = (user: typeof person | null) => void;
let listener: Listener = () => {};
export const onAuthStateChanged = (_: unknown, tell: Listener) => {
  listener = tell;
  queueMicrotask(() => tell(auth.currentUser));
  return () => {};
};
export const signOut = async () => {
  auth.currentUser = null;
  listener(null);
};
export const signInAnonymously = async () => ({ user: person });
export const updateProfile = async (_: unknown, changes: Partial<typeof person>) => void Object.assign(person, changes);

const notHere = async () => {
  throw new Error('Not part of the tour');
};
export const signInWithEmailAndPassword = notHere;
export const createUserWithEmailAndPassword = notHere;
export const signInWithPopup = notHere;
export const sendPasswordResetEmail = notHere;
export const updatePassword = notHere;
export const reauthenticateWithCredential = notHere;
export const EmailAuthProvider = { credential: () => ({}) };
export class GoogleAuthProvider {}
