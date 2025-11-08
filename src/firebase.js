// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getDatabase } from "firebase/database";

// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyCEubE71n0AqAsXSSqLlRYlXKUuyqq3hJ8",
  authDomain: "collegebusmanagementsyst-13e84.firebaseapp.com",
  databaseURL: "https://collegebusmanagementsyst-13e84-default-rtdb.firebaseio.com",
  projectId: "collegebusmanagementsyst-13e84",
  storageBucket: "collegebusmanagementsyst-13e84.appspot.com",
  messagingSenderId: "501226385705",
  appId: "1:501226385705:web:d45766bbf1fb5b324cc738",
  measurementId: "G-5DS5JELWPR"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getDatabase(app);
