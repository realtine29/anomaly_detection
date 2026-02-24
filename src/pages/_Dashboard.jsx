import React, { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";

// Inline SVG Icons
const IconVideo = ({ className }) => (
  <svg stroke="currentColor" fill="currentColor" strokeWidth="0" viewBox="0 0 576 512" className={className} height="1em" width="1em" xmlns="http://www.w3.org/2000/svg">
    <path d="M336.2 64H47.8C21.4 64 0 85.4 0 111.8v288.4C0 426.6 21.4 448 47.8 448h288.4c26.4 0 47.8-21.4 47.8-47.8V111.8c0-26.4-21.4-47.8-47.8-47.8zm189.4 37.7L416 177.3v157.4l109.6 75.5c21.2 14.6 50.4-.3 50.4-25.8V127.5c0-25.5-29.2-40.4-50.4-25.8z"></path>
  </svg>
);

const IconExclamation = ({ className }) => (
  <svg stroke="currentColor" fill="currentColor" strokeWidth="0" viewBox="0 0 576 512" className={className} height="1em" width="1em" xmlns="http://www.w3.org/2000/svg">
    <path d="M569.517 440.013C587.975 472.007 564.806 512 527.94 512H48.054c-36.937 0-59.999-40.055-41.577-71.987L246.423 23.985c18.467-32.009 64.72-31.951 83.154 0l239.94 416.028zM288 354c-14.912 0-27 12.088-27 27s12.088 27 27 27 27-12.088 27-27-12.088-27-27-27zm-.611-190l-8.41 128c-.815 12.39 9.079 23 21.465 23h23.112c12.386 0 22.28-10.61 21.465-23l-8.41-128c-.765-11.625-10.403-21-22.057-21h-25.148c-11.654 0-21.292 9.375-22.057 21z"></path>
  </svg>
);

const IconVolume = ({ isMuted, className }) => (
  <svg stroke="currentColor" fill="currentColor" strokeWidth="0" viewBox="0 0 576 512" className={className} height="1em" width="1em" xmlns="http://www.w3.org/2000/svg">
    {isMuted ? (
      <path d="M150.7 136.1C137.4 141.2 128 154.5 128 169.6v172.8c0 15.1 9.4 28.4 22.7 33.5s28.1 1 38.6-10.4l91.4-98.8H352c17.7 0 32-14.3 32-32V176c0-17.7-14.3-32-32-32H280.7l-91.4-98.8c-10.5-11.4-25.3-15.5-38.6-10.4zM432 256c0-53.5-24.8-101.1-63.1-131.7c-5.9-4.7-14.5-3.8-19.2 2.1s-3.8 14.5 2.1 19.2C384.4 172.5 400 212.4 400 256s-15.6 83.5-48.2 109.4c-5.9 4.7-6.8 13.3-2.1 19.2s13.3 6.8 19.2 2.1c38.3-30.6 63.1-78.2 63.1-131.7z" />
    ) : (
      <path d="M215.03 71.05L126.06 160H24c-13.26 0-24 10.74-24 24v144c0 13.25 10.74 24 24 24h102.06l88.97 88.95c15.15 15.15 40.97 4.48 40.97-16.96V88.02c0-21.46-25.82-32.12-40.97-16.97zM480 256c0-63.53-32.06-121.94-85.77-156.24-11.19-7.14-26.03-3.82-33.12 7.37s-3.78 26.02 7.41 33.12C407.2 165.46 432 208.58 432 256s-24.8 90.54-63.47 115.75c-11.19 7.14-14.5 22.02-7.41 33.12 7.1 11.19 21.93 14.55 33.12 7.37C447.94 377.94 480 319.53 480 256z" />
    )}
  </svg>
);

/**
 * AUDIO SETUP:
 * File placed in /public folder. 
 */
const alertAudio = new Audio("/freesound_community-siren-alert-96052.mp3");

export default function Dashboard() {
  const [time, setTime] = useState(new Date());
  const [alerts, setAlerts] = useState([]);
  const [cameraName, setCameraName] = useState("");
  const [isMuted, setIsMuted] = useState(true); // Default to muted for browser policy compliance
  
  // Use a ref to track the last seen alert timestamp to handle static list lengths (e.g. limit 50)
  const lastAlertTimestampRef = useRef(null);
  const navigate = useNavigate();

  // 1. Auto-update time every second
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // 2. Fetch Camera Name for Livestream
  useEffect(() => {
    const fetchCamera = async () => {
      try {
        const response = await fetch("http://localhost:5000/cameras");
        const data = await response.json();
        if (data.cameras && data.cameras.length > 0) {
          setCameraName(data.cameras[0]);
        }
      } catch (error) {
        console.error("Error fetching camera list:", error);
      }
    };
    fetchCamera();
  }, []);

  // 3. Poll for Alerts from Backend
  useEffect(() => {
    const fetchAlerts = async () => {
      try {
        const response = await fetch("http://localhost:5000/logs");
        if (!response.ok) return;
        
        const data = await response.json();
        // The backend returns them newest-first. We want them in that order for the UI.
        const newestAlert = data[0];

        // --- SOUND NOTIFICATION LOGIC ---
        // Check if we have a newest alert and if it's different from the one we last played sound for
        if (newestAlert && lastAlertTimestampRef.current !== null && newestAlert.timestamp !== lastAlertTimestampRef.current) {
          if (!isMuted) {
            alertAudio.currentTime = 0; // Reset to start
            alertAudio.play().catch((err) => {
              console.warn("Audio playback failed. Please interact with the page first.", err);
            });
          }
        }

        // Always update the ref so we only play sound ONCE per new alert
        if (newestAlert) {
          lastAlertTimestampRef.current = newestAlert.timestamp;
        }

        setAlerts(data); // Display newest first
      } catch (error) {
        console.error("Error fetching alerts:", error);
      }
    };

    // Initial fetch to populate the ref (no sound on load)
    fetchAlerts();
    
    const alertInterval = setInterval(fetchAlerts, 2000);
    return () => clearInterval(alertInterval);
  }, [isMuted]);

  const handleToggleMute = () => {
    const newMuteStatus = !isMuted;
    setIsMuted(newMuteStatus);
    
    // Crucial: Warm up the audio object on interaction so the browser allows play() calls later
    if (!newMuteStatus) {
      alertAudio.play().then(() => {
        alertAudio.pause();
        alertAudio.currentTime = 0;
      }).catch(e => console.log("Audio warmup failed", e));
    }
  };

  const formattedDate = time.toLocaleDateString("en-US", {
    weekday: "long", month: "long", day: "numeric", year: "numeric",
  });
  const formattedTime = time.toLocaleTimeString("en-US", {
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  });

  const getAlertStyle = (type) => {
    const t = (type || "").toLowerCase();
    if (t.includes("stealing") || t.includes("crime")) return "bg-red-50 border-red-500 text-red-700 font-bold";
    if (t.includes("loitering")) return "bg-blue-50 border-blue-500 text-blue-700";
    if (t.includes("pacing")) return "bg-orange-50 border-orange-500 text-orange-700";
    if (t.includes("scanning")) return "bg-pink-50 border-pink-500 text-pink-700";
    return "bg-gray-50 border-gray-500 text-gray-700";
  };

  return (
    <div className="max-w-1xl mx-auto p-6 h-screen overflow-y-auto bg-gray-50">
      {/* Header Section */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-5xl font-bold flex items-center gap-5 text-gray-800">
          <IconVideo className="text-violet-500" /> My Camera
        </h1>

        {/* Mute Toggle Button */}
        <button 
          onClick={handleToggleMute}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl border transition-all ${
            isMuted ? 'bg-gray-200 text-gray-500 border-gray-300' : 'bg-violet-100 text-violet-700 border-violet-200 shadow-sm ring-2 ring-violet-500/20'
          }`}
        >
          <IconVolume isMuted={isMuted} className="w-5 h-5" />
          <span className="font-semibold text-sm">{isMuted ? "Alerts Muted" : "Alert Sounds On"}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Side: Live Camera Feed */}
        <div className="lg:col-span-2 border rounded-2xl shadow-lg bg-white overflow-hidden hover:shadow-xl transition-all">
          <div className="px-4 py-2 border-b flex justify-between items-center bg-gray-50">
            <span className="text-sm text-green-600 font-medium flex items-center gap-2">
              <span className="animate-pulse w-2 h-2 bg-red-500 rounded-full"></span>
              Live Stream {cameraName && `- ${cameraName}`}
            </span>
          </div>

          <div className="h-[450px] w-full bg-black flex justify-center items-center p-1">
            {cameraName ? (
              <img
                src={`http://localhost:5000/video/${cameraName}`}
                alt="Live Camera Feed"
                className="w-full h-full object-contain rounded-lg"
                onError={(e) => {
                  e.target.src = "https://via.placeholder.com/640x360?text=Camera+Disconnected";
                }}
              />
            ) : (
              <p className="text-white italic text-sm animate-pulse">Waiting for camera stream...</p>
            )}
          </div>
        </div>

        {/* Right Side - Calendar + Clock + Alerts */}
        <div className="flex flex-col gap-6">
          <div className="border rounded-2xl shadow-lg bg-white p-6 flex flex-col items-center">
            <h2 className="text-lg font-semibold text-gray-700 mb-3">Date & Time</h2>
            <div className="text-4xl font-bold text-violet-600 mb-4 tabular-nums tracking-tight">
              {formattedTime}
            </div>
            <div className="border rounded-xl bg-gray-50 p-4 text-center w-full">
              <p className="text-gray-700 font-medium">{formattedDate}</p>
            </div>
          </div>

          <div className="border rounded-2xl shadow-lg bg-white p-4 flex flex-col h-[380px]">
            <h2 className="text-lg font-semibold text-gray-700 mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <IconExclamation className="text-orange-500" /> Recent Alerts
              </div>
              <span className="text-xs bg-gray-100 px-2 py-1 rounded-full text-gray-500">{alerts.length} Total</span>
            </h2>

            <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
              {alerts.length === 0 ? (
                <p className="text-gray-400 text-center py-10 italic text-sm">
                  No anomalies detected yet.
                </p>
              ) : (
                <ul className="space-y-3">
                  {alerts.map((alert, index) => (
                    <li
                      key={index}
                      onClick={() => navigate("/alert", { state: { alertIdToFocus: alert.file } })}
                      className={`p-3 border-l-4 rounded-r-md shadow-sm cursor-pointer hover:scale-[1.01] transition-transform ${getAlertStyle(alert.type)}`}
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex flex-col">
                          <span className="font-bold text-sm uppercase">{alert.type}</span>
                          <span className="text-[10px] font-mono font-bold mt-0.5">
                            Confidence: {alert.accuracy ? (alert.accuracy * 100).toFixed(0) + "%" : "N/A"}
                          </span>
                        </div>
                        <span className="text-[10px] opacity-70 font-mono">
                          {alert.timestamp || "Live"}
                        </span>
                      </div>
                      
                      <div className="flex justify-between items-center mt-2 border-t border-black/5 pt-1">
                        <p className="text-[10px] opacity-80 truncate">Cam: {alert.camera_name || "N/A"}</p>
                        <span className="text-[10px] bg-white/50 px-1.5 py-0.5 rounded-full">
                          👤 Suspects: {alert.suspects || 1}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}