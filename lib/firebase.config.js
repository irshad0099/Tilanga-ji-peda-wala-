// Firebase web config for push notifications (project "tilangaji-ab514").
// These values are public by design — Firebase sends them to every browser —
// so they live in code, not in env. The server key (service account) is a
// secret and stays in env as FIREBASE_SERVICE_ACCOUNT.

export const firebaseConfig = {
  apiKey: "AIzaSyD6wa3BDNqylkAw5NHg5YlZBuXcu_Chmfc",
  authDomain: "tilangaji-ab514.firebaseapp.com",
  projectId: "tilangaji-ab514",
  storageBucket: "tilangaji-ab514.firebasestorage.app",
  messagingSenderId: "263838301984",
  appId: "1:263838301984:web:a595e2a3be9cf34cc02145",
};

// Web Push certificate (public key) from Firebase → Project settings →
// Cloud Messaging → Web Push certificates.
export const firebaseVapidKey = "BKJmBCYhsWLwdys6cBtVCd0XIf9eec34r0_EtgT__fQg5SfsyyG3SAhf1POobOa6SJK__zjOqs-4tjBR-6x_ZLw";
