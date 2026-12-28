import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  sendPasswordResetEmail,
  sendEmailVerification,
  setPersistence,
  browserLocalPersistence,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Keep users signed in across page refreshes (safe fallback if storage is restricted)
const persistenceReady: Promise<void> = setPersistence(auth, browserLocalPersistence).catch(
  () => undefined,
);

export const googleAuthProvider = new GoogleAuthProvider();
googleAuthProvider.setCustomParameters({ prompt: 'select_account' });

export async function signInWithGoogle() {
  await persistenceReady;
  return signInWithPopup(auth, googleAuthProvider);
}

export async function signInWithEmail(email: string, password: string) {
  await persistenceReady;
  return signInWithEmailAndPassword(auth, email, password);
}

export async function signUpWithEmail(fullName: string, email: string, password: string) {
  await persistenceReady;
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  const trimmedName = fullName.trim();
  if (trimmedName) {
    await updateProfile(credential.user, { displayName: trimmedName });
    // Refresh token so the backend receives the updated displayName claim immediately
    const freshToken = await credential.user.getIdToken(true);
    try {
      await fetch('/api/profile', {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${freshToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ fullName: trimmedName }),
      });
    } catch {
      // Non-fatal: profile bootstrap also syncs from the refreshed token
    }
  }
  try {
    await sendEmailVerification(credential.user);
  } catch {
    // Non-fatal if verification email cannot be dispatched right away
  }
  return credential;
}

export const requestPasswordReset = (email: string) => sendPasswordResetEmail(auth, email);
export const logOut = () => signOut(auth);

export async function authFetch(
  input: string,
  init: RequestInit = {},
  organizationId?: string | null,
): Promise<Response> {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in to continue.');
  }
  const token = await user.getIdToken();
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  if (organizationId) {
    headers.set('X-Organization-Id', organizationId);
  }
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(input, { ...init, headers });
}
