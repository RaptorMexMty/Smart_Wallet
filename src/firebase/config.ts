'use client';
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import { getStorage, FirebaseStorage } from 'firebase/storage';

export const firebaseConfig = {
  "projectId": "studio-3948768551-3c04f",
  "appId": "1:1025753810710:web:53dba84f85f53358567237",
  "apiKey": "AIzaSyDswCtZfsKNGF3dCGNOvouFAxhhwogvyyg",
  "authDomain": "studio-3948768551-3c04f.firebaseapp.com",
  "measurementId": "",
  "messagingSenderId": "1025753810710",
  "storageBucket": "studio-3948768551-3c04f.appspot.com"
};

let app: FirebaseApp;
let auth: Auth;
let firestore: Firestore;
let storage: FirebaseStorage;

if (typeof window !== 'undefined' && !getApps().length) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  firestore = getFirestore(app);
  storage = getStorage(app);
} else if (typeof window !== 'undefined') {
  app = getApp();
  auth = getAuth(app);
  firestore = getFirestore(app);
  storage = getStorage(app);
}

// @ts-ignore
export { app, auth, firestore, storage };
