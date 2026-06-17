import * as admin from 'firebase-admin';
import path from 'path';
import { config } from '../config';

if (!admin.apps.length) {
  if (process.env.FUNCTION_TARGET || process.env.K_SERVICE) {
    // Running as Firebase Cloud Function — use built-in credentials
    admin.initializeApp({ storageBucket: config.storageBucket });
  } else {
    // Running locally — use service account key file
    const serviceAccountPath = path.resolve(__dirname, '../../firebase-service-account.json');
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccountPath),
      storageBucket: config.storageBucket,
    });
  }
}

export const db = admin.firestore();
export const auth = admin.auth();
export const bucket = admin.storage().bucket();
export default admin;
