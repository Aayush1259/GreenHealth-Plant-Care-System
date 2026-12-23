import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { firestore } from '@/lib/firebase';
import { uploadImage } from '@/lib/cloudinary-client';
import { recordUserActivity } from '@/services/activity-service';

export type Plant = {
  id: string;
  name: string;
  species: string;
  imageUrl: string;
  createdAt: any;
  userEmail: string;
};

/** Saves a plant to the user's garden. If the photo cannot be stored, the plant is still saved without it. */
export async function savePlant(
  user: User,
  { name, species, photo }: { name: string; species: string; photo?: string },
): Promise<{ plant: Plant; photoFailed: boolean }> {
  if (!user.email) throw new Error('This account has no email');
  let imageUrl = '';
  let photoFailed = false;
  if (photo) {
    const upload = photo.startsWith('https://') ? { success: true, url: photo } : await uploadImage(photo);
    imageUrl = upload.success ? upload.url : '';
    photoFailed = !upload.success;
  }
  const data = { userEmail: user.email, name: name.trim(), species: species.trim(), imageUrl };
  const ref = await addDoc(collection(firestore, 'plants'), { ...data, createdAt: serverTimestamp() });
  await recordUserActivity(user, {
    type: 'garden_add',
    title: `Added ${data.name} to garden`,
    description: data.species ? `Species: ${data.species}` : undefined,
    relatedId: ref.id,
    iconType: 'flower',
  });
  return { plant: { id: ref.id, ...data, createdAt: new Date() }, photoFailed };
}
