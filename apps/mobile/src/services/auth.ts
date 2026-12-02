import auth, {
  FirebaseAuthTypes,
  GoogleAuthProvider,
} from '@react-native-firebase/auth';
import {
  GoogleSignin,
  statusCodes,
  isSuccessResponse,
} from '@react-native-google-signin/google-signin';

export type User = FirebaseAuthTypes.User;

export const GOOGLE_WEB_CLIENT_ID =
  '948776556057-k7njbrv2m3d88f23irtpgjq71pl0g046.apps.googleusercontent.com';

let googleConfigured = false;
export function configureGoogleSignIn() {
  if (googleConfigured) return;
  GoogleSignin.configure({
    webClientId: GOOGLE_WEB_CLIENT_ID,
    offlineAccess: false,
  });
  googleConfigured = true;
}

export function getAuthErrorMessage(err: any): string {
  const code = err?.code || '';
  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Invalid email or password. Please check and try again.';
    case 'auth/email-already-in-use':
      return 'Unable to complete registration with those details. Please sign in or reset your password if needed.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection.';
    case 'auth/user-disabled':
      return 'This account has been disabled.';
    case statusCodes.SIGN_IN_CANCELLED:
      return 'Google Sign-In was cancelled.';
    case statusCodes.IN_PROGRESS:
      return 'Google Sign-In is already in progress.';
    case statusCodes.PLAY_SERVICES_NOT_AVAILABLE:
      return 'Google Play Services is unavailable or outdated on this device.';
    default:
      return err?.message || 'Authentication failed. Please try again.';
  }
}

/** Sign in with email and password */
export async function signInWithEmail(email: string, password: string) {
  return auth().signInWithEmailAndPassword(email.trim(), password);
}

/** Create account with email and password */
export async function signUpWithEmail(
  email: string,
  password: string,
  displayName: string
) {
  const cred = await auth().createUserWithEmailAndPassword(email.trim(), password);
  if (displayName.trim()) {
    await cred.user.updateProfile({ displayName: displayName.trim() });
    await cred.user.reload();
  }
  return cred;
}

/** Update user profile display name */
export async function updateUserDisplayName(displayName: string) {
  const user = auth().currentUser;
  if (!user) throw new Error('No authenticated user.');
  await user.updateProfile({ displayName: displayName.trim() });
  await user.reload();
  return auth().currentUser;
}

/** Send password reset email */
export async function sendPasswordReset(email: string) {
  return auth().sendPasswordResetEmail(email.trim());
}

/** Sign in with Google ID token */
export async function signInWithGoogle(idToken: string) {
  const googleCredential = GoogleAuthProvider.credential(idToken);
  return auth().signInWithCredential(googleCredential);
}

/** Native Google Sign-In flow via Play Services */
export async function signInWithGoogleNative() {
  configureGoogleSignIn();
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const response = await GoogleSignin.signIn();
  if (!isSuccessResponse(response)) {
    return null;
  }
  const idToken = response.data.idToken;
  if (!idToken) {
    throw new Error('Google Sign-In succeeded but returned no ID token.');
  }
  const googleCredential = GoogleAuthProvider.credential(idToken);
  return auth().signInWithCredential(googleCredential);
}

/** Sign out */
export async function signOut() {
  try {
    await GoogleSignin.signOut();
  } catch {
    // Ignore if user wasn't signed in with Google
  }
  return auth().signOut();
}

/** Subscribe to auth state changes */
export function onAuthStateChanged(
  callback: (user: FirebaseAuthTypes.User | null) => void
) {
  return auth().onAuthStateChanged(callback);
}

/** Get current user */
export function getCurrentUser() {
  return auth().currentUser;
}
