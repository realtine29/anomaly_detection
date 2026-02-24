/*global __firebase_config,*/
// __app_id 
import React, { useEffect, useState, useRef } from "react";
import { 
  Bell, AlertTriangle, Loader2, Trash2, Clock, Video, CloudOff, RefreshCw, ShieldAlert
} from "lucide-react";
import { initializeApp, getApps } from "firebase/app";
import { getAuth, signInAnonymously, onAuthStateChanged } from "firebase/auth";
import {
  getFirestore,
  collection,
  query,
  onSnapshot,
  doc,
  deleteDoc,
  limit,
} from "firebase/firestore";

// --- Robust Firebase Initialization ---
let firebaseConfig;
let isConfigPlaceholder = false;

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
    
    if (firebaseConfig.apiKey.includes("REPLACE")) {
        isConfigPlaceholder = true;
    }
  }
} catch (e) {
  console.error("Firebase Config Parse Error:", e);
  firebaseConfig = { apiKey: "error" };
}

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
const auth = getAuth(app);
const db = getFirestore(app);
//const appId = typeof __app_id !== 'undefined' ? __app_id : 'anomalydetection-18e91';

const App = () => {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [error, setError] = useState(null);

  const alertRefs = useRef({});

useEffect(() => {
  const initAuth = async () => {
    if (isConfigPlaceholder) return;

    // CHECK MUNA KUNG MAY USER NA:
    // Kung wala pang user na naka-login, saka lang mag-a-anonymous login
    if (!auth.currentUser) {
      try {
        await signInAnonymously(auth);
        console.log(">> Logged in as Guest (Anonymous)");
      } catch (e) {
        console.error("Auth Error:", e);
        setError("Database Authentication Failed.");
      }
    } else {
      console.log(">> User already logged in:", auth.currentUser.uid);
    }
  };

  initAuth();
  const unsubscribe = onAuthStateChanged(auth, setUser);
  return () => unsubscribe();
}, []);

  useEffect(() => {
    if (!user) return;

    setLoading(true);
    setError(null);

    // INAYOS NA PATH: Direkta na sa "detections" collection para mag-match sa backend mo
    const alertsRef = collection(db, "detections");
    
    const q = query(alertsRef, limit(50));

    const unsubscribe = onSnapshot(q, (snapshot) => {
        const data = snapshot.docs.map((doc) => {
          const docData = doc.data();
          let timeLabel = "Processing...";
          
          if (docData.timestamp && typeof docData.timestamp.toDate === 'function') {
            timeLabel = docData.timestamp.toDate().toLocaleString();
          } else if (docData.timestamp instanceof Date) {
            timeLabel = docData.timestamp.toLocaleString();
          }

          return {
            id: doc.id,
            ...docData,
            formattedTime: timeLabel,
            action: docData.type || docData.action || "Detection",
            video: docData.video_url || docData.clipUrl || null
          };
        });

        const sorted = data.sort((a, b) => {
            const timeA = (a.timestamp && typeof a.timestamp.toMillis === 'function') ? a.timestamp.toMillis() : 0;
            const timeB = (b.timestamp && typeof b.timestamp.toMillis === 'function') ? b.timestamp.toMillis() : 0;
            return timeB - timeA;
          });

        setAlerts(sorted);
        setLoading(false);
        setError(null); 
      }, (err) => {
        console.error("Firestore Error:", err);
        if (err.code === 'permission-denied') {
            setError("Access Denied: Missing Firestore permissions para sa 'detections' collection.");
        } else {
            setError("Unable to reach cloud storage. Check your internet connection.");
        }
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  const handleDelete = async (alertId) => {
    if (!user) return;
    if (!window.confirm("Delete this security alert from the cloud?")) return;
    
    try {
      // INAYOS NA PATH: Nagbubura na ngayon sa tamang folder ("detections")
      await deleteDoc(doc(db, "detections", alertId));
    } catch (err) {
      console.error("Delete failed:", err);
      if (err.code === 'permission-denied') {
        alert("Permission denied: Check your Firestore Rules for 'detections' collection.");
      }
    }
  };

  const getStyle = (type) => {
    const t = (type || "").toLowerCase();
    if (t.includes("fighting") || t.includes("pose")) return { icon: <AlertTriangle className="text-red-500" />, bg: "bg-red-50", border: "border-red-500" };
    if (t.includes("stealing")) return { icon: <Bell className="text-purple-500" />, bg: "bg-purple-50", border: "border-purple-500" };
    if (t.includes("scanning")) return { icon: <Clock className="text-pink-500" />, bg: "bg-pink-50", border: "border-pink-500" };
    return { icon: <Clock className="text-blue-500" />, bg: "bg-blue-50", border: "border-blue-500" };
  };

  return (
    <div className="p-8 bg-gray-50 min-h-screen font-sans">
      <div className="max-w-5xl mx-auto">
        
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <div className="p-4 bg-violet-600 rounded-3xl text-white shadow-lg">
              <Bell size={28} />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-800 tracking-tight">Alert Logs</h1>
              <p className="text-gray-500 text-xs font-bold uppercase tracking-widest opacity-70">Video Clips</p>
            </div>
          </div>
          <button 
            onClick={() => window.location.reload()}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-2xl text-sm font-bold text-gray-700 hover:bg-gray-50 transition-all hover:shadow-sm"
          >
            <RefreshCw size={18} className={loading ? "animate-spin" : ""} /> Sync
          </button>
        </div>

        {error && (
            <div className="mb-6 p-5 bg-white border-l-8 border-red-500 rounded-3xl shadow-xl flex items-start gap-4">
                <div className="p-2 bg-red-100 rounded-xl text-red-600">
                    <ShieldAlert size={28} />
                </div>
                <div>
                    <p className="font-bold uppercase tracking-tight text-xs text-red-600 mb-1">Database Permission Error</p>
                    <p className="text-gray-600 text-sm leading-relaxed">{error}</p>
                </div>
            </div>
        )}

        <div className="bg-white rounded-[2.5rem] shadow-sm border border-gray-100 overflow-hidden min-h-[60vh]">
          <div className="h-[75vh] overflow-y-auto p-4 custom-scrollbar">
            {loading && !error ? (
              <div className="flex flex-col items-center justify-center h-full text-gray-400">
                <Loader2 className="animate-spin mb-3 text-violet-500" size={40} />
                <p className="text-xs font-bold uppercase tracking-tighter">Establishing Cloud Connection...</p>
              </div>
            ) : alerts.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full py-20 text-gray-400">
                <CloudOff size={48} className="mb-4 opacity-20" />
                <p className="text-center font-bold uppercase text-sm tracking-tight text-gray-300">No Alerts Found</p>
                <div className="text-[11px] mt-4 max-w-xs text-center leading-relaxed bg-gray-50 p-4 rounded-2xl border border-gray-100">
                    <p className="font-bold text-gray-600 mb-1 italic">Troubleshooting:</p>
                    1. Enable <span className="text-violet-500 font-bold">Anonymous Auth</span> in Firebase.<br/>
                    2. Check if your backend says <span className="text-green-600 font-bold italic">"Alert sent to Firebase"</span>.<br/>
                    3. Verify rules allow read for <code className="text-[10px]">request.auth != null</code>.
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {alerts.map((alert) => {
                    const { icon, bg, border } = getStyle(alert.action);

                    return (
                    <div
                        key={alert.id}
                        ref={(el) => (alertRefs.current[alert.id] = el)}
                        className={`flex flex-col md:flex-row items-center gap-6 p-8 border ${border} rounded-[2rem] transition-all bg-white hover:shadow-md`}
                    >
                        <div className="flex-1 space-y-3">
                        <div className="flex items-center gap-3">
                            <div className={`p-2.5 rounded-xl ${bg}`}>{icon}</div>
                            <span className="font-extrabold text-gray-800 text-xl tracking-tight capitalize">{alert.action}</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-gray-400 font-mono font-bold">
                            <Clock size={12} /> {alert.formattedTime}
                        </div>
                        <p className="text-sm text-gray-500 leading-relaxed font-medium">
                            Device: <span className="text-gray-700 font-bold">{alert.camera_name || "Tapo_TC200C"}</span>
                        </p>
                        </div>

                        <div className="w-full md:w-96">
                        {alert.video ? (
                            <div className="relative group overflow-hidden rounded-[1.5rem] shadow-xl border-4 border-white">
                                <video 
                                    src={alert.video} 
                                    controls 
                                    className="w-full aspect-video object-cover bg-black" 
                                />
                                <div className="absolute top-3 left-3 bg-violet-600/90 text-white text-[9px] px-2 py-1 rounded-lg font-black uppercase tracking-widest backdrop-blur-sm shadow-sm">
                                    Cloud Evidence
                                </div>
                            </div>
                        ) : (
                            <div className="aspect-video rounded-[1.5rem] bg-gray-100 flex flex-col items-center justify-center text-gray-300 border-2 border-dashed border-gray-200">
                                <Video size={32} className="mb-2" />
                                <span className="text-[10px] font-black uppercase tracking-widest">Video Processing...</span>
                            </div>
                        )}
                        </div>

                        <div className="flex items-center">
                        <button 
                            onClick={() => handleDelete(alert.id)} 
                            className="p-4 text-gray-300 hover:text-red-500 transition-all hover:bg-red-50 rounded-2xl group border border-transparent hover:border-red-100"
                            title="Delete Permanently"
                        >
                            <Trash2 size={24} className="group-hover:scale-110 transition-transform" />
                        </button>
                        </div>
                    </div>
                    );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;