import { initializeApp } from 'firebase/app';
import { getDatabase } from 'firebase/database';

// Firebase configuration for TrueEmotion real-time chat
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyD7c4HNATY9S6he669a_t8JvK91cPIWiP8",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "truetickman.firebaseapp.com",
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL || "https://truetickman-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "truetickman",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "truetickman.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "252053223346",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:252053223346:web:ba143c98cef41b9b5896ab",
  measurementId: "G-0EDNDNY1XR"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Realtime Database and get a reference to the service
export const database = getDatabase(app);

export default app;