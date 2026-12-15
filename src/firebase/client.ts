import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  User,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import {
  getDownloadURL,
  getStorage,
  ref as storageRef,
  uploadBytes,
} from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const storage = getStorage(app);

export const ADMIN_EMAIL = 'a.r.r.orroro@gmail.com';

export function isBootstrapAdminEmail(email?: string | null): boolean {
  return Boolean(email && email.trim().toLowerCase() === ADMIN_EMAIL);
}

export async function signInAdminWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

function optimizeImageForStorage(
  file: File
): Promise<{ blob: Blob; contentType: string; ext: string }> {
  const fallbackExt =
    file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  const fallbackContentType = file.type || 'image/jpeg';

  if (
    typeof document === 'undefined' ||
    file.type === 'image/svg+xml' ||
    file.type === 'image/gif' ||
    file.size <= 700 * 1024
  ) {
    return Promise.resolve({
      blob: file,
      contentType: fallbackContentType,
      ext: fallbackExt.slice(0, 6) || 'jpg',
    });
  }

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const maxDim = 1600;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          resolve({
            blob: file,
            contentType: fallbackContentType,
            ext: fallbackExt.slice(0, 6) || 'jpg',
          });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const outType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        const outExt = outType === 'image/png' ? 'png' : 'jpg';
        canvas.toBlob(
          (compressed) => {
            URL.revokeObjectURL(objectUrl);
            if (compressed && compressed.size > 0 && compressed.size < file.size) {
              resolve({ blob: compressed, contentType: outType, ext: outExt });
            } else {
              resolve({
                blob: file,
                contentType: fallbackContentType,
                ext: fallbackExt.slice(0, 6) || 'jpg',
              });
            }
          },
          outType,
          0.86
        );
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve({
          blob: file,
          contentType: fallbackContentType,
          ext: fallbackExt.slice(0, 6) || 'jpg',
        });
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({
        blob: file,
        contentType: fallbackContentType,
        ext: fallbackExt.slice(0, 6) || 'jpg',
      });
    };
    img.src = objectUrl;
  });
}

export async function uploadImageToFirebaseStorage(
  file: File,
  itemId: string,
  folder: 'products' | 'looks' = 'products'
): Promise<string> {
  const isImageFile =
    file.type.startsWith('image/') ||
    /\.(png|jpe?g|webp|avif|gif|svg)$/i.test(file.name);
  if (!isImageFile) {
    throw new Error('Please choose a valid image file.');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Image file must be 15 MB or smaller.');
  }

  const safeId =
    itemId
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'item';

  const { blob, contentType, ext } = await optimizeImageForStorage(file);
  const path = `${folder}/${safeId}-${Date.now().toString(36)}.${ext}`;
  const fileReference = storageRef(storage, path);

  await uploadBytes(fileReference, blob, {
    contentType,
    cacheControl: 'public,max-age=31536000',
  });

  return getDownloadURL(fileReference);
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function subscribeFirebaseAuth(
  callback: (state: { authReady: boolean; user: User | null }) => void
): () => void {
  return onAuthStateChanged(auth, (user) => {
    callback({ authReady: true, user });
  });
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

testConnection();
