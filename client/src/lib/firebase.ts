// Importa o núcleo do Firebase
import { initializeApp } from "firebase/app";
// Importa o Banco de Dados (Firestore) e a Autenticação (Auth)
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

// As chaves da sua "casa" no Firebase
const firebaseConfig = {
  apiKey: "AIzaSyByhvtXgqUSqgWE4hhgisrjdPGhISDo04M",
  authDomain: "agendapro-7d97a.firebaseapp.com",
  projectId: "agendapro-7d97a",
  storageBucket: "agendapro-7d97a.firebasestorage.app",
  messagingSenderId: "675269855262",
  appId: "1:675269855262:web:5492f23fdec6340966860f"
};

// Inicializa o Firebase
const app = initializeApp(firebaseConfig);

// Exporta o banco de dados e o login para usarmos no site
export const db = getFirestore(app);
export const auth = getAuth(app);