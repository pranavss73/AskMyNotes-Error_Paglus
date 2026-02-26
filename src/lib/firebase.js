// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getAuth } from "firebase/auth";

// Your web app's Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyDOsSlIubBbt6EYVF9WGvx8uvroN41McGE",
    authDomain: "scratch-that-code.firebaseapp.com",
    projectId: "scratch-that-code",
    storageBucket: "scratch-that-code.firebasestorage.app",
    messagingSenderId: "30412958856",
    appId: "1:30412958856:web:e112e1f148811081a9033d",
    measurementId: "G-7SVCLLCVHK"
};

// Initialize Firebase App
const app = initializeApp(firebaseConfig);

// Initialize Services
export const analytics = getAnalytics(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const auth = getAuth(app);

export default app;
