import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { firestore } from '@/lib/firebase';
import { User } from 'firebase/auth';
import { Timestamp } from 'firebase/firestore';

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  createdAt: Timestamp;
  plantPreferences?: string[];
  gardenZone?: string;
  expertise?: 'beginner' | 'intermediate' | 'advanced';
  pushNotifications?: boolean;
  lastLogin?: any;
  role?: 'user' | 'admin';
}

export const createUserDocument = async (user: User, additionalData?: Partial<UserProfile>): Promise<void> => {
  if (!user) return;

  const userRef = doc(firestore, 'users', user.uid);
  const snapshot = await getDoc(userRef);

  // Only create a new document if it doesn't exist
  if (!snapshot.exists()) {
    const { email, displayName, photoURL } = user;
    
    try {
      await setDoc(userRef, {
        uid: user.uid,
        email,
        displayName: displayName || additionalData?.displayName || '',
        photoURL: photoURL || additionalData?.photoURL || '',
        createdAt: serverTimestamp(),
        ...(additionalData || {})
      });
    } catch (error) {
      console.error('Error creating user document', error);
      throw error;
    }
  }
};

export const getUserProfile = async (uid: string): Promise<UserProfile | null> => {
  try {
    const userDoc = await getDoc(doc(firestore, 'users', uid));
    
    if (userDoc.exists()) {
      return userDoc.data() as UserProfile;
    }
    
    return null;
  } catch (error) {
    console.error('Error fetching user profile:', error);
    throw error;
  }
};

export const updateUserProfile = async (uid: string, data: Partial<UserProfile>): Promise<void> => {
  try {
    // Remove undefined values
    const cleanData = Object.entries(data).reduce((acc, [key, value]) => {
      if (value !== undefined) {
        acc[key] = value;
      }
      return acc;
    }, {} as Record<string, any>);
    
    await updateDoc(doc(firestore, 'users', uid), {
      ...cleanData,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    console.error('Error updating user profile:', error);
    throw error;
  }
};
