// The app stores garden photos in Cloudinary. Here the photo stays in the page.
export const uploadImage = async (photo: string) => ({ url: photo, publicId: 'sample', success: true });
