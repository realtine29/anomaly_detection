import { initializeApp, deleteApp, getApp } from "firebase/app";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  collection,
  getDocs,
  deleteDoc,
  updateDoc,
  query,
  where
} from "firebase/firestore";
import { toast } from "react-toastify";
import { getAuth } from "firebase/auth";



const firebaseConfig = {
  apiKey: "AIzaSyBkzsnfMCkjb57ZGOtAxtwYlQO6DIcitys",
  authDomain: "anomalydetection-18e91.firebaseapp.com",
  projectId: "anomalydetection-18e91",
  storageBucket: "anomalydetection-18e91.firebasestorage.app",
  messagingSenderId: "659795367154",
  appId: "1:659795367154:web:d76596f4acb6ee49f82c6b"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// 1. Admin Registration Logic
const adminRegister = async (username, email, password) => {
  try {
    const { getAuth, createUserWithEmailAndPassword, updateProfile } =
      await import("firebase/auth");

    const auth = getAuth(app);

    const userCredential = await createUserWithEmailAndPassword(
      auth,
      email,
      password
    );

    const user = userCredential.user;

    await updateProfile(user, { displayName: username });

    await setDoc(doc(db, "users", user.uid), {
      uid: user.uid,
      username,
      email,
      createdAt: new Date(),
      role: "admin",
    });

    await new Promise(res => setTimeout(res, 500));

    toast.success("Admin account created!");
    return { user, role: "admin" }; // ✅ IMPORTANT
  } catch (error) {
    toast.error(error.message);
    return null;
  }
};


// 2. Create User (Secondary App Method to stay logged in as Admin)
const createUserEntry = async (userData, password) => {
  let secondaryApp;
  try {
    const { getAuth, createUserWithEmailAndPassword, updateProfile, signOut } = await import("firebase/auth");
    try {
      secondaryApp = getApp("Secondary");
    } catch (e) {
      secondaryApp = initializeApp(firebaseConfig, "Secondary");
    }
    const secondaryAuth = getAuth(secondaryApp);
    const userCredential = await createUserWithEmailAndPassword(secondaryAuth, userData.email, password);
    const user = userCredential.user;

    await updateProfile(user, { displayName: userData.username });
    
    // Tiny delay to ensure Auth trigger finishes
    await new Promise(res => setTimeout(res, 1000));

    await setDoc(doc(db, "users", user.uid), {
      uid: user.uid,
      username: userData.username,
      email: userData.email,
      createdAt: new Date(),
      role: userData.role || 'user'
    });

    await signOut(secondaryAuth);
    await deleteApp(secondaryApp);
    toast.success(`User "${userData.username}" created!`);
    return true;
  } catch (error) {
    if (secondaryApp) try { await deleteApp(secondaryApp); } catch (e) {}
    toast.error(error.message);
    return false;
  }
};

// 3. Login with Role Retrieval
const login = async (email, password) => {
  try {
    const { getAuth, signInWithEmailAndPassword, signOut } = await import("firebase/auth");
    const auth = getAuth(app);
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    
    const userDoc = await getDoc(doc(db, "users", user.uid));
    
    if (userDoc.exists()) {
      const userData = userDoc.data();
      toast.success("Welcome back!");
      // Returning role is critical for the UI to hide/show buttons
      return { user, role: userData.role || 'user' }; 
    } else {
      await signOut(auth);
      toast.error("User profile not found.");
      return null;
    }
  } catch (error) {
    toast.error("Invalid credentials.");
    return null;
  }
};

// 4. Secure Account Deletion (Self-Service)
const deleteAccount = async (currentPassword) => {
  try {
    const { getAuth, deleteUser, EmailAuthProvider, reauthenticateWithCredential } = await import("firebase/auth");
    const auth = getAuth(app);
    const user = auth.currentUser;

    if (!user) {
      toast.error("No active session.");
      return false;
    }

    // A. Re-authenticate (Required for sensitive actions)
    const credential = EmailAuthProvider.credential(user.email, currentPassword);
    await reauthenticateWithCredential(user, credential);

    // B. Security Check: Prevent admins from deleting themselves via this path
    const userDoc = await getDoc(doc(db, "users", user.uid));
    if (userDoc.exists() && userDoc.data().role === 'admin') {
        toast.error("Admin accounts cannot be deleted here.");
        return false;
    }

    // C. Delete Firestore Data FIRST
    await deleteDoc(doc(db, "users", user.uid));
    
    // D. Delete Auth Account
    await deleteUser(user);
    
    toast.success("Account deleted.");
    return true;
  } catch (error) {
    if (error.code === 'auth/wrong-password') toast.error("Incorrect password.");
    else toast.error("Deletion failed. Contact support.");
    return false;
  }
};

// 5. Utility Functions
const logout = async () => {
  try {
    const { getAuth, signOut } = await import("firebase/auth");
    const auth = getAuth(app);
    await signOut(auth);
    toast.success("Logged out.");
  } catch (error) {
    toast.error("Logout failed.");
  }
};

const forgotPassword = async (email) => {
  try {
    const { getAuth, sendPasswordResetEmail } = await import("firebase/auth");
    const auth = getAuth(app);
    await sendPasswordResetEmail(auth, email);
    toast.success("Reset link sent to your email!");
  } catch (error) {
    toast.error(error.message);
  }
};

const updateUserPassword = async (currentPassword, newPassword) => {
  try {
    const { getAuth, updatePassword, EmailAuthProvider, reauthenticateWithCredential } = await import("firebase/auth");
    const auth = getAuth(app);
    const user = auth.currentUser;
    if (user) {
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, credential);
      await updatePassword(user, newPassword);
      toast.success("Password updated!");
      return true;
    }
  } catch (error) {
    toast.error(error.message);
    return false;
  }
};

const getAllUsers = async () => {
  try {
    const querySnapshot = await getDocs(collection(db, "users"));
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) { return []; }
};

const updateUserEntry = async (userId, newData) => {
  try {
    await updateDoc(doc(db, "users", userId), newData);
    toast.success("User updated!");
    return true;
  } catch (error) { return false; }
};

const deleteUserEntry = async (userId) => {
  try {
    await deleteDoc(doc(db, "users", userId));
    toast.success("User removed from system.");
    return true;
  } catch (error) { return false; }
};

const getToken = async () => {
  const auth = getAuth();
  const user = auth.currentUser;
  if (!user) throw new Error("No user logged in");
  return await user.getIdToken();
};


// Check if any admin exists in Firestore
const checkIfAdminExists = async () => {
  try {
    const q = query(collection(db, "users"), where("role", "==", "admin"));
    const snapshot = await getDocs(q);
    return !snapshot.empty; // true if admin exists
  } catch (error) {
    console.error("Error checking admin existence:", error);
    return false; // fail-safe
  }
};


export {
  app,
  db,
  login,
  adminRegister,
  logout,
  forgotPassword,
  getToken,
  deleteAccount,
  updateUserPassword,
  getAllUsers,
  createUserEntry,
  updateUserEntry,
  deleteUserEntry,
  checkIfAdminExists 
};