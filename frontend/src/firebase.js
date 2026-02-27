import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const app = initializeApp({
  apiKey: "AIzaSyDWuJNtlT6y-Wx2qlOO5uoca5_g7jcocMQ",
  authDomain: "intellidocs-50fcb.firebaseapp.com",
  projectId: "intellidocs-50fcb",
  storageBucket: "intellidocs-50fcb.firebasestorage.app",
  messagingSenderId: "940677549867",
  appId: "1:940677549867:web:9a3921cc950bced784bf6e"
});

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export default app;
