import * as admin from 'firebase-admin';
import path from 'path';
import { config } from '../config';

if (!admin.apps.length) {
  const serviceAccountPath = path.resolve(__dirname, '../../firebase-service-account.json');

  admin.initializeApp({
    credential: admin.credential.cert(serviceAccountPath),
    storageBucket: config.firebase.storageBucket,
  });
}

export const db = admin.firestore();
export const auth = admin.auth();
export const bucket = admin.storage().bucket();
export default admin;
