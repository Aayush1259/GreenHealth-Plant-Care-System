// Import the functions you need from the SDKs you need
import { initializeApp, getApps, FirebaseApp } from "firebase/app";
import { getAnalytics, Analytics, isSupported } from "firebase/analytics";
import { getAuth, Auth } from "firebase/auth";
import { getFirestore, Firestore } from "firebase/firestore";
import { getStorage, FirebaseStorage } from "firebase/storage";

// Firebase web app configuration, read from NEXT_PUBLIC_FIREBASE_* (see .env.example).
// These values are public by design; access is controlled by Firestore rules and
// by restricting the API key to the app's domains in Google Cloud.
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Initialize Firebase
let firebaseApp: FirebaseApp;
let analytics: Analytics | undefined;
let auth: Auth;
let firestore: Firestore;
let storage: FirebaseStorage;

// Check if Firebase app has already been initialized
if (typeof window !== 'undefined' && getApps().length === 0) {
  try {
    firebaseApp = initializeApp(firebaseConfig);
    // Only initialize analytics on the client side if supported
    isSupported().then(supported => {
      if (supported) {
        analytics = getAnalytics(firebaseApp);
      } else {
        console.log('Analytics not supported in this environment');
      }
    }).catch(err => {
      console.error('Analytics initialization error:', err);
    });
    
    auth = getAuth(firebaseApp);
    firestore = getFirestore(firebaseApp);
    storage = getStorage(firebaseApp);
  } catch (e) {
    console.error('Firebase initialization error', e);
  }
} else if (typeof window !== 'undefined' && getApps().length > 0) {
  // If already initialized, use that one
  firebaseApp = getApps()[0];
  auth = getAuth(firebaseApp);
  firestore = getFirestore(firebaseApp);
  storage = getStorage(firebaseApp);
} else {
  // Server-side, initialize but don't use analytics
  firebaseApp = initializeApp(firebaseConfig);
  auth = getAuth(firebaseApp);
  firestore = getFirestore(firebaseApp);
  storage = getStorage(firebaseApp);
}

// Export the app instance and services
export { firebaseApp, auth, firestore, storage, analytics }; 