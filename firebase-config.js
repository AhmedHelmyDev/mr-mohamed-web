// Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.6.1/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/9.6.1/firebase-analytics.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/9.6.1/firebase-firestore.js";

// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyApvbzh8ADzbdZt9M3Nkxp5sKvIf7VDfUc",
  authDomain: "mrmohamed-arabic.firebaseapp.com",
  projectId: "mrmohamed-arabic",
  storageBucket: "mrmohamed-arabic.firebasestorage.app",
  messagingSenderId: "214746382359",
  appId: "1:214746382359:web:e33d8d79f8d58327859c52",
  measurementId: "G-GMM3FSH7CW"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const db = getFirestore(app);

export { db, analytics };
