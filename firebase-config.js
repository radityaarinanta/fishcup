
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, collection, getDocs, onSnapshot, addDoc, updateDoc, doc, deleteDoc, query, where, increment, getDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, onAuthStateChanged, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

const firebaseConfig = {
    apiKey: "AIzaSyATaN6CMGt0V_PGJf-2zcwFAFBeMznGRRQ",
    authDomain: "fishcup-d5b81.firebaseapp.com",
    projectId: "fishcup-d5b81",
    storageBucket: "fishcup-d5b81.firebasestorage.app",
    messagingSenderId: "442016350076",
    appId: "1:442016350076:web:44ce8d69069b0b8bc1eef9",
    measurementId: "G-40T1PZK7DK"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

export { db, auth, collection, getDocs, onSnapshot, addDoc, updateDoc, doc, deleteDoc, query, where, increment, getDoc, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, onAuthStateChanged, sendPasswordResetEmail };
