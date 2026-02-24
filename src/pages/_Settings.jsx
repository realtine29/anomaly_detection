/* global __firebase_config, __app_id */
import React, { useState, useEffect } from 'react';
import { 
    User, Lock, Bell, Mail, Key, LogOut, Settings as SettingsIcon,
    AlertTriangle, ChevronRight, X, ShieldCheck, Monitor, Trash2, Loader2
} from "lucide-react";
import { initializeApp, getApps } from "firebase/app";
import { 
    getAuth, 
    reauthenticateWithCredential, 
    updatePassword, 
    EmailAuthProvider,
    signInAnonymously,
    deleteUser,
    onAuthStateChanged
} from "firebase/auth";
import { getFirestore, doc, setDoc, onSnapshot } from "firebase/firestore";
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { deleteDoc } from "firebase/firestore";

// --- Robust Firebase Initialization ---
let firebaseConfig;
let isConfigPlaceholder = false; // INAYOS: Define placeholder variable

try {
  if (typeof __firebase_config !== 'undefined' && __firebase_config) {
    firebaseConfig = typeof __firebase_config === 'string' ? JSON.parse(__firebase_config) : __firebase_config;
  } else {
    firebaseConfig = {
      apiKey: "AIzaSyBkzsnfMCkjb57ZGOtAxtwYlQO6DIcitys",
      authDomain: "anomalydetection-18e91.firebaseapp.com",
      projectId: "anomalydetection-18e91",
      storageBucket: "anomalydetection-18e91.firebasestorage.app",
      messagingSenderId: "659795367154",
      appId: "1:659795367154:web:d76596f4acb6ee49f82c6b"
    };

    // INAYOS: Check if API key is a placeholder
    if (firebaseConfig.apiKey.includes("REPLACE")) {
        isConfigPlaceholder = true;
    }
  }
} catch (e) {
  firebaseConfig = { apiKey: "error" };
}

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : "anomalydetection-18e91";

// ------------------------------------
// 1. FIREBASE PASSWORD MODAL (No changes here)
// ------------------------------------
const ChangePasswordModal = ({ isOpen, onClose }) => {
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmNewPassword, setConfirmNewPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const user = auth.currentUser;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (newPassword !== confirmNewPassword) return toast.error("New passwords do not match!");
        if (newPassword.length < 6) return toast.error("Password must be at least 6 characters.");
        
        setIsLoading(true);
        try {
            const credential = EmailAuthProvider.credential(user.email, currentPassword);
            await reauthenticateWithCredential(user, credential);
            await updatePassword(user, newPassword);
            
            toast.success("Password updated successfully!");
            onClose();
            setCurrentPassword('');
            setNewPassword('');
            setConfirmNewPassword('');
        } catch (error) {
            toast.error(error.code === 'auth/wrong-password' ? "Incorrect current password." : "Failed to update password.");
        } finally {
            setIsLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden">
                <div className="p-6 border-b flex justify-between items-center bg-gray-50">
                    <h3 className="text-xl font-bold text-gray-800">Change Password</h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={24} /></button>
                </div>
                <form onSubmit={handleSubmit} className="p-8 space-y-4">
                    <label className="block text-xs font-bold text-gray-400 uppercase">Current Password</label>
                    <input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required className="w-full p-3 border-2 border-gray-100 rounded-xl focus:border-violet-500 outline-none" />
                    <div className="border-t pt-4 space-y-4">
                        <label className="block text-xs font-bold text-gray-400 uppercase">New Password</label>
                        <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required className="w-full p-3 border-2 border-gray-100 rounded-xl focus:border-violet-500 outline-none" />
                        <label className="block text-xs font-bold text-gray-400 uppercase">Confirm New Password</label>
                        <input type="password" value={confirmNewPassword} onChange={(e) => setConfirmNewPassword(e.target.value)} required className="w-full p-3 border-2 border-gray-100 rounded-xl focus:border-violet-500 outline-none" />
                    </div>
                    <button type="submit" disabled={isLoading} className="w-full py-4 bg-violet-600 text-white rounded-2xl font-bold hover:bg-violet-700 transition mt-4">
                        {isLoading ? "Updating..." : "Update Password"}
                    </button>
                </form>
            </div>
        </div>
    );
};

// ------------------------------------
// 2. DELETE CONFIRMATION MODAL (No changes here)
// ------------------------------------
const DeleteAccountModal = ({ isOpen, onClose }) => {
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleDelete = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    const auth = getAuth();
    const user = auth.currentUser;

    if (!user) {
      toast.error("No user is currently logged in.");
      setIsLoading(false);
      return;
    }

    try {
      // 1️⃣ Re-authenticate the user
      const credential = EmailAuthProvider.credential(user.email, password);
      await reauthenticateWithCredential(user, credential);

      // 2️⃣ Delete Firestore user document (optional)
      const userDocRef = doc(db, "users", user.uid); // Change collection path if different
      await deleteDoc(userDocRef);

      // 3️⃣ Delete the Firebase Authentication account
      await deleteUser(user);

      toast.success("Your account and data have been permanently deleted.");
      onClose();

      // Optional: redirect to login page
      // window.location.href = "/login";
    } catch (error) {
      console.error("Delete account error:", error);
      if (error.code === "auth/wrong-password") {
        toast.error("Incorrect password. Please try again.");
      } else if (error.code === "auth/requires-recent-login") {
        toast.error("Please log in again before deleting your account.");
      } else {
        toast.error("Failed to delete account: " + error.message);
      }
    }

    setIsLoading(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden text-center">
        <div className="p-6 bg-red-50 border-b flex justify-between items-center">
          <h3 className="text-xl font-bold text-red-700">Delete Account</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={24} />
          </button>
        </div>
        <form onSubmit={handleDelete} className="p-8 space-y-4">
          <p className="text-gray-600 text-sm italic">
            Enter your password to confirm permanent deletion.
          </p>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="w-full p-3 border-2 border-red-50 rounded-xl focus:border-red-500 outline-none"
            placeholder="Current Password"
          />
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-4 bg-red-600 text-white rounded-2xl font-bold hover:bg-red-700 transition"
          >
            {isLoading ? "Deleting..." : "Permanently Delete"}
          </button>
        </form>
      </div>
    </div>
  );
};
// ------------------------------------
// 3. DETECTION SETTINGS (FUNCTIONAL)
// ------------------------------------
const DetectionSettings = ({ config, onToggle }) => (
    <div className="space-y-6 animate-fade-in pb-10">
        <h2 className="text-2xl font-bold text-gray-800 tracking-tight">AI Detection Settings</h2>
        <div className="p-6 bg-white rounded-3xl shadow-sm border border-gray-100">
            <h3 className="text-lg font-bold mb-4 text-violet-600 flex items-center gap-2 uppercase tracking-widest text-[10px]">
                <ShieldCheck size={16}/> Behavioral Analysis
            </h3>
            <SettingToggle 
                title="Stealing" 
                description="Monitor for shoplifting or suspicious item handling." 
                isEnabled={config.stealing} 
                onChange={() => onToggle('stealing')} 
            />
            <SettingToggle 
                title="Loitering Detection" 
                description="Alert when individuals stay in a zone for too long." 
                isEnabled={config.loitering} 
                onChange={() => onToggle('loitering')} 
            />
            <SettingToggle 
                title="Pacing Detection" 
                description="Monitor repetitive back-and-forth movement." 
                isEnabled={config.pacing} 
                onChange={() => onToggle('pacing')} 
            />
            <SettingToggle 
                title="Suspicious/Scanning" 
                description="Identify scanning of environment or exits." 
                isEnabled={config.scanning} 
                onChange={() => onToggle('scanning')} 
            />
        </div>

        <div className="p-6 bg-white rounded-3xl shadow-sm border border-gray-100">
            <h3 className="text-lg font-bold mb-4 text-violet-600 flex items-center gap-2 uppercase tracking-widest text-[10px]">
                <Bell size={16}/> Alert Channels
            </h3>
            <SettingToggle 
                title="Immediate Email Notifications" 
                description="Send snapshots to your registered email." 
                isEnabled={config.emailNotifications} 
                onChange={() => onToggle('emailNotifications')} 
            />
        </div>
    </div>
);

// ------------------------------------
// 4. UI HELPERS (No changes here)
// ------------------------------------
const SettingListItem = ({ icon, title, value, onClick, isAction = false, buttonClass = 'text-violet-600' }) => (
    <button onClick={onClick} className={`w-full flex justify-between items-center p-4 rounded-2xl transition-all ${isAction ? 'hover:bg-gray-50' : ''}`} disabled={!isAction}>
        <div className="flex items-center gap-4 text-left">
            <div className={`${isAction ? buttonClass : 'text-gray-400'} p-2 bg-gray-50 rounded-xl`}>{icon}</div>
            <div><p className="font-bold text-gray-800 text-sm">{title}</p><p className="text-xs text-gray-500">{value}</p></div>
        </div>
        {isAction && <ChevronRight size={16} className="text-gray-300" />}
    </button>
);

const SettingToggle = ({ title, description, isEnabled, onChange }) => (
    <div className="flex justify-between items-center py-4 border-b border-gray-50 last:border-0">
        <div><p className="font-bold text-sm text-gray-800">{title}</p><p className="text-xs text-gray-500">{description}</p></div>
        <label className="relative inline-flex items-center cursor-pointer">
            <input type="checkbox" checked={isEnabled} onChange={onChange} className="sr-only peer" />
            <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:bg-violet-600 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full shadow-inner"></div>
        </label>
    </div>
);

// ------------------------------------
// MAIN COMPONENT
// ------------------------------------
const App = () => {
    const [activeTab, setActiveTab] = useState('Detection');
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState(null);
    const [error, setError] = useState(null); // INAYOS: Add error state
    const [config, setConfig] = useState({
        stealing: true,
        loitering: true,
        pacing: true,
        scanning: true,
        emailNotifications: true
    });

    const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const navigate = useNavigate();

    // INAYOS: Integrated and fixed authentication and settings sync
    useEffect(() => {
        const initAuth = async () => {
            if (isConfigPlaceholder) {
                setError("Firebase configuration is missing or incomplete.");
                setLoading(false);
                return;
            }

            // Siguraduhing hindi guest login kung naka-admin session na
            if (!auth.currentUser) {
                try {
                    await signInAnonymously(auth);
                    console.log(">> Connected as Guest");
                } catch (e) {
                    console.error("Auth Error:", e);
                    setError("Database Authentication Failed.");
                }
            }
        };

        initAuth();

        const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
            setUser(currentUser);
            if (currentUser) {
                // Subscribe sa system settings collection
                const settingsRef = doc(db, "artifacts", appId, "public", "data", "settings", "system");
                const unsubscribeSettings = onSnapshot(settingsRef, (docSnap) => {
                    if (docSnap.exists()) {
                        setConfig(docSnap.data());
                    }
                    setLoading(false);
                }, (error) => {
                    console.error("Settings Sync Error:", error);
                    setLoading(false);
                });
                return () => unsubscribeSettings();
            }
        });

        return () => unsubscribeAuth();
    }, []);

    const handleToggle = async (key) => {
        if (!user) return toast.error("Connection lost. Please refresh.");
        
        const newConfig = { ...config, [key]: !config[key] };
        setConfig(newConfig); // Optimistic Update

        try {
            const settingsRef = doc(db, "artifacts", appId, "public", "data", "settings", "system");
            await setDoc(settingsRef, newConfig);
            toast.success("Preferences saved.");
        } catch (error) {
            console.error("Save Error:", error);
            toast.error("Access Denied: Check Firestore Rules.");
            setConfig(config); // Revert UI
        }
    };

    const handleLogout = () => {
        auth.signOut().then(() => {
            toast.success("Logged out.");
            navigate('/admin-login');
        });
    };

    const tabs = [
        { 
            name: 'Detection', 
            icon: <Monitor size={18} />, 
            content: <DetectionSettings config={config} onToggle={handleToggle} /> 
        },
        { 
            name: 'Account', 
            icon: <User size={18} />, 
            content: (
                <div className="space-y-6 animate-fade-in pb-10">
                    <h2 className="text-2xl font-bold text-gray-800 tracking-tight">Profile Details</h2>
                    <div className="p-6 bg-white rounded-3xl shadow-sm border border-gray-100">
                        <SettingListItem icon={<User size={18} />} title="Username" value={user?.displayName || "Administrator"} isAction={true} onClick={() => toast.info("Profile updates coming soon.")} />
                        <SettingListItem icon={<Mail size={18} />} title="Email" value={user?.email || "Local Admin"} />
                    </div>
                </div>
            )
        },
        { 
            name: 'Security', 
            icon: <Lock size={18} />, 
            content: (
                <div className="space-y-6 animate-fade-in pb-10">
                    <h2 className="text-2xl font-bold text-gray-800 tracking-tight">Security & Privacy</h2>
                    <div className="p-6 bg-white rounded-3xl shadow-sm border border-gray-100">
                        <SettingListItem icon={<Key size={18} />} title="Change Password" value="Update your login credentials." isAction={true} onClick={() => setIsPasswordModalOpen(true)} />
                    </div>
                    <div className="p-6 bg-red-50 rounded-3xl border border-red-100">
                        <h3 className="text-lg font-bold mb-4 text-red-700 flex items-center gap-2 uppercase tracking-widest text-[10px]"><AlertTriangle size={16} /> Danger Zone</h3>
                        <SettingListItem icon={<LogOut size={18} />} title="Log Out" value="End all active sessions." isAction={true} onClick={handleLogout} buttonClass="text-red-600 hover:bg-red-100" />
                        <SettingListItem icon={<Trash2 size={18} />} title="Delete Account" value="Permanently remove your data." isAction={true} onClick={() => setIsDeleteModalOpen(true)} buttonClass="text-red-600 hover:bg-red-100" />
                    </div>
                </div>
            )
        },
    ];

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center h-screen text-gray-400 bg-gray-50">
                <Loader2 className="animate-spin mb-4 text-violet-500" size={48} />
                <p className="font-bold uppercase tracking-widest text-[10px] opacity-70">Synchronizing Preferences...</p>
            </div>
        );
    }

    return (
        <div className="p-8 bg-gray-50 h-screen overflow-hidden font-sans">
            <div className="max-w-4xl mx-auto flex flex-col h-full">
                
                {/* INAYOS: Error Banner (para sa visual feedback) */}
                {error && (
                    <div className="mb-6 p-4 bg-red-100 text-red-700 rounded-2xl flex items-center gap-3 font-bold text-sm border border-red-200">
                        <AlertTriangle size={20} /> {error}
                    </div>
                )}

                <div className="flex items-center gap-4 mb-8">
                    <div className="p-4 bg-violet-600 rounded-[1.5rem] text-white shadow-xl shadow-violet-100">
                        <SettingsIcon size={28} />
                    </div>
                    <div>
                        <h1 className="text-3xl font-black text-gray-800 tracking-tight">System Settings</h1>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em]">Anomaly Detection v1.0</p>
                    </div>
                </div>

                <div className="flex bg-white p-2 rounded-[1.2rem] shadow-sm border border-gray-100 mb-8 flex-shrink-0">
                    {tabs.map((tab) => (
                        <button 
                            key={tab.name} 
                            onClick={() => setActiveTab(tab.name)} 
                            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm transition-all ${activeTab === tab.name ? 'bg-violet-600 text-white shadow-lg' : 'text-gray-500 hover:bg-gray-50'}`}
                        >
                            {tab.icon} {tab.name}
                        </button>
                    ))}
                </div>

                <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
                    {tabs.find(t => t.name === activeTab)?.content}
                </div>
            </div>

            <ChangePasswordModal isOpen={isPasswordModalOpen} onClose={() => setIsPasswordModalOpen(false)} />
            <DeleteAccountModal isOpen={isDeleteModalOpen} onClose={() => setIsDeleteModalOpen(false)} />
        </div>
    );
};

export default App;