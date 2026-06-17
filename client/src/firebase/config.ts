import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: 'AIzaSyAkL71kfjb48hKdRreVgrcB6Z5WvnT9Ar0',
  authDomain: 'touoiexamtutor.firebaseapp.com',
  projectId: 'touoiexamtutor',
  storageBucket: 'touoiexamtutor.firebasestorage.app',
  messagingSenderId: '98258250084',
  appId: '1:98258250084:web:5d43a8a4fb83f554d33271',
  measurementId: 'G-TTYKM4QSED',
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
