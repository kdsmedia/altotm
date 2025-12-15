import { initializeApp } from "firebase/app";
import { getDatabase, ref, set, onValue, push, onChildAdded, DatabaseReference, off, remove } from "firebase/database";
import { getAuth, signInAnonymously } from "firebase/auth";
import { ProjectFiles } from "../types";

// Konfigurasi dari index.html Anda
const firebaseConfig = {
  apiKey: "AIzaSyAQFsFnz69VfZqD3NP1umgTg45hYLRMS1w",
  authDomain: "laci-222f3.firebaseapp.com",
  projectId: "laci-222f3",
  storageBucket: "laci-222f3.firebasestorage.app",
  messagingSenderId: "827067069702",
  appId: "1:827067069702:web:c47f107a4db1dd22af1a87",
  measurementId: "G-2PK6YWR4HV"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const auth = getAuth(app);

// Kita gunakan ID proyek statis untuk demo ini agar persisten
// Di produksi, ini bisa dinamis berdasarkan URL (misal: ?project=abc)
const PROJECT_ID = "demo-android-forge";

export const initFirebase = async () => {
  try {
    await signInAnonymously(auth);
    console.log("Connected to Firebase");
  } catch (error: any) {
    // Fix for "auth/admin-restricted-operation":
    // This happens if Anonymous Auth is disabled in Firebase Console.
    // We fall back to unauthenticated access (relies on open DB rules).
    if (error.code === 'auth/admin-restricted-operation' || error.code === 'auth/operation-not-allowed') {
      console.warn("Firebase Anonymous Auth is disabled. Proceeding with unauthenticated access.");
      console.warn("Ensure Realtime Database rules are set to public: { \"rules\": { \".read\": true, \".write\": true } }");
    } else {
      console.error("Firebase Auth Error", error);
    }
  }
};

// --- FILE SYNC ---

export const saveFileToFirebase = (path: string, content: string) => {
  // Encode path karena Firebase tidak suka simbol tertentu di key
  // Use robust encoding for unicode support
  const safePath = btoa(unescape(encodeURIComponent(path))); 
  const fileRef = ref(db, `projects/${PROJECT_ID}/files/${safePath}`);
  set(fileRef, content).catch(err => console.warn("Sync failed (Permission?):", err.message));
};

export const deleteFileFromFirebase = (path: string) => {
  const safePath = btoa(unescape(encodeURIComponent(path)));
  const fileRef = ref(db, `projects/${PROJECT_ID}/files/${safePath}`);
  remove(fileRef).catch(err => console.warn("Delete failed:", err.message));
};

export const clearProjectFiles = () => {
  const filesRef = ref(db, `projects/${PROJECT_ID}/files`);
  remove(filesRef).catch(err => console.warn("Clear failed:", err.message));
};

export const subscribeToFiles = (callback: (files: ProjectFiles) => void) => {
  const filesRef = ref(db, `projects/${PROJECT_ID}/files`);
  return onValue(filesRef, (snapshot) => {
    const data = snapshot.val();
    if (data) {
      const decodedFiles: ProjectFiles = {};
      Object.keys(data).forEach(key => {
        try {
            const originalPath = decodeURIComponent(escape(atob(key)));
            decodedFiles[originalPath] = data[key];
        } catch (e) {
            console.warn("Failed to decode path", key);
        }
      });
      callback(decodedFiles);
    } else {
      callback({});
    }
  }, (error) => {
      console.warn("Firebase Read Error:", error.message);
  });
};

// --- TERMINAL / LOGS ---

export interface TerminalLog {
  id: string;
  type: 'command' | 'output' | 'info';
  content: string;
  timestamp: number;
  user: string;
}

export const sendCommandToFirebase = (command: string) => {
  const logsRef = ref(db, `projects/${PROJECT_ID}/terminal`);
  push(logsRef, {
    type: 'command',
    content: command,
    timestamp: Date.now(),
    user: 'User-' + Math.floor(Math.random() * 1000)
  }).catch(err => console.warn("Command failed (Permission?):", err.message));

  // Simulasi respons sistem (Real-time bot response)
  setTimeout(() => {
    push(logsRef, {
        type: 'output',
        content: `Executing: ${command}...\nDone. (Synced to Cloud)`,
        timestamp: Date.now(),
        user: 'System'
      }).catch(() => {}); // Ignore simulation errors
  }, 500);
};

export const subscribeToTerminal = (callback: (log: TerminalLog) => void) => {
  const logsRef = ref(db, `projects/${PROJECT_ID}/terminal`);
  // Hanya ambil child yang baru ditambahkan
  const listener = onChildAdded(logsRef, (snapshot) => {
    const val = snapshot.val();
    callback({ ...val, id: snapshot.key });
  }, (error) => {
     console.warn("Terminal Sync Error:", error.message);
  });
  
  return () => off(logsRef, 'child_added', listener);
};

export const clearTerminal = () => {
    const logsRef = ref(db, `projects/${PROJECT_ID}/terminal`);
    set(logsRef, null).catch(err => console.warn("Clear failed:", err.message));
}