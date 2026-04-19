import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyD3pizcxJcMat5pBFM58MFDE-xgTL-zCgA",
  authDomain: "secretgpv-fde71.firebaseapp.com",
  projectId: "secretgpv-fde71",
  storageBucket: "secretgpv-fde71.firebasestorage.app",
  messagingSenderId: "61852584011",
  appId: "1:61852584011:web:57e856588fc45ca1efa5ce",
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();
