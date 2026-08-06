import React, { useState, useEffect, useRef } from 'react';
import { JarvisOrb } from './components/JarvisOrb';
import { PhoneHUD } from './components/PhoneHUD';
import { MicButton } from './components/MicButton';
import { ChatHistoryDrawer } from './components/ChatHistoryDrawer';
import { SettingsModal } from './components/SettingsModal';
import { PhoneControlModal } from './components/PhoneControlModal';
import { CameraModal } from './components/CameraModal';
import { GeminiOverlayPopup } from './components/GeminiOverlayPopup';
import { Message, OrbState, SystemStatus, JarvisSettings, PhoneAction } from './types';
import {
  loadChatHistory,
  saveChatHistory,
  loadSettings,
  saveSettings,
  loadSystemStatus,
  saveSystemStatus,
} from './lib/storage';
import { speechEngine } from './lib/speech';
import { soundFx } from './lib/soundFx';

export default function App() {
  // Application State
  const [orbState, setOrbState] = useState<OrbState>('idle');
  const [micVolume, setMicVolume] = useState<number>(0);
  const [isListening, setIsListening] = useState<boolean>(false);
  const [transcript, setTranscript] = useState<string>('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [settings, setSettings] = useState<JarvisSettings>(loadSettings());
  const [systemStatus, setSystemStatus] = useState<SystemStatus>(loadSystemStatus());

  // Active Modals & Views
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isCameraOpen, setIsCameraOpen] = useState<boolean>(false);
  const [isGeminiOverlayOpen, setIsGeminiOverlayOpen] = useState<boolean>(false);
  const [isDeviceUnlocked, setIsDeviceUnlocked] = useState<boolean>(true);
  const [phoneControlView, setPhoneControlView] = useState<
    | 'launcher'
    | 'flashlight'
    | 'alarms'
    | 'notifications'
    | 'call'
    | 'sms'
    | 'system'
    | 'gallery'
    | 'files'
    | null
  >(null);
  const [activeAction, setActiveAction] = useState<PhoneAction | null>(null);

  // Real Device Geolocation Telemetry State
  const [deviceLocation, setDeviceLocation] = useState<{
    city: string;
    region: string;
    country: string;
    countryFlag: string;
    latitude: number | null;
    longitude: number | null;
    status: 'locating' | 'active' | 'denied' | 'fallback';
  }>({
    city: 'Detecting Location...',
    region: 'GPS Scanning',
    country: '',
    countryFlag: '📍',
    latitude: null,
    longitude: null,
    status: 'locating',
  });

  // Dynamic Time-Based Greeting
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return 'Good Morning, Sir';
    if (hour >= 12 && hour < 18) return 'Good Afternoon, Sir';
    if (hour >= 18 && hour < 22) return 'Good Evening, Sir';
    return 'Good Night, Sir';
  };

  // Sync Real Battery Telemetry from browser
  useEffect(() => {
    if (typeof window !== 'undefined' && 'getBattery' in navigator) {
      (navigator as any)
        .getBattery()
        .then((battery: any) => {
          const updateBatteryInfo = () => {
            setSystemStatus((prev) => ({
              ...prev,
              batteryLevel: Math.round(battery.level * 100),
              isCharging: battery.charging,
            }));
          };
          updateBatteryInfo();
          battery.addEventListener('levelchange', updateBatteryInfo);
          battery.addEventListener('chargingchange', updateBatteryInfo);
          return () => {
            battery.removeEventListener('levelchange', updateBatteryInfo);
            battery.removeEventListener('chargingchange', updateBatteryInfo);
          };
        })
        .catch(() => {});
    }
  }, []);

  // Sync Real Geolocation Telemetry from browser
  const requestLocationUpdate = () => {
    if (typeof window !== 'undefined' && 'geolocation' in navigator) {
      setDeviceLocation((prev) => ({ ...prev, city: 'Locating GPS...', status: 'locating' }));
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const { latitude, longitude } = pos.coords;
          setDeviceLocation((prev) => ({
            ...prev,
            latitude,
            longitude,
            status: 'active',
          }));

          try {
            const res = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
            );
            if (res.ok) {
              const data = await res.json();
              const addr = data.address || {};
              const city =
                addr.city ||
                addr.town ||
                addr.village ||
                addr.suburb ||
                addr.county ||
                'Current City';
              const region = addr.state || addr.region || addr.country || 'Detected Region';
              const countryCode = (addr.country_code || '').toUpperCase();

              const flag = countryCode
                ? countryCode
                    .toUpperCase()
                    .replace(/./g, (char) => String.fromCodePoint(char.charCodeAt(0) + 127397))
                : '📍';

              setDeviceLocation({
                city,
                region,
                country: addr.country || '',
                countryFlag: flag,
                latitude,
                longitude,
                status: 'active',
              });
            }
          } catch {
            setDeviceLocation((prev) => ({
              ...prev,
              city: 'Detected Coordinates',
              region: 'GPS Active',
              status: 'active',
            }));
          }
        },
        () => {
          setDeviceLocation({
            city: 'Location Permission Pending',
            region: 'Click to enable GPS',
            country: '',
            countryFlag: '📍',
            latitude: 12.9716,
            longitude: 77.5946,
            status: 'denied',
          });
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    }
  };

  useEffect(() => {
    requestLocationUpdate();
  }, []);

  // Initial Load
  useEffect(() => {
    const savedMsgs = loadChatHistory();
    if (savedMsgs.length === 0) {
      const welcomeMsg: Message = {
        id: `welcome_${Date.now()}`,
        role: 'assistant',
        text: 'JARVIS protocol initialized. Good day, sir. All core system modules are online and operating at peak performance. How may I assist you today?',
        timestamp: Date.now(),
      };
      setMessages([welcomeMsg]);
      saveChatHistory([welcomeMsg]);
    } else {
      setMessages(savedMsgs);
    }
  }, []);

  // Background Wake Word Detection ("Hey JARVIS")
  useEffect(() => {
    if (!settings.wakeWordEnabled || typeof window === 'undefined') return;

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) return;

    let rec: any = null;
    let isStoppedIntentionally = false;

    try {
      rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-US';

      rec.onresult = (event: any) => {
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const phrase = (event.results[i][0].transcript || '').toLowerCase().trim();
          if (
            phrase.includes('hey jarvis') ||
            phrase.includes('jarvis') ||
            phrase.includes('ok jarvis') ||
            phrase.includes('hi jarvis')
          ) {
            setIsGeminiOverlayOpen(true);
            if (settings.soundEffects) soundFx.playBeep(950, 0.15);
            break;
          }
        }
      };

      rec.onend = () => {
        if (!isStoppedIntentionally && settings.wakeWordEnabled) {
          try {
            rec.start();
          } catch {
            // Ignore restart errors
          }
        }
      };

      rec.start();
    } catch (e) {
      console.warn('Wake word listener initialization:', e);
    }

    return () => {
      isStoppedIntentionally = true;
      if (rec) {
        try {
          rec.stop();
        } catch {}
      }
    };
  }, [settings.wakeWordEnabled, settings.soundEffects]);

  // Sync Storage
  useEffect(() => {
    saveChatHistory(messages);
  }, [messages]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveSystemStatus(systemStatus);
  }, [systemStatus]);

  // Execute Phone Action Logic
  const handleExecuteAction = (action: PhoneAction) => {
    action.status = 'executed';

    if (action.type === 'toggle_flashlight') {
      const newState = action.payload?.flashlightState ?? !systemStatus.flashlightOn;
      setSystemStatus((prev) => ({ ...prev, flashlightOn: newState }));
      if (settings.soundEffects) soundFx.playActionConfirmed();
    } else if (action.type === 'open_camera') {
      setIsCameraOpen(true);
      if (settings.soundEffects) soundFx.playActivate();
    } else if (action.type === 'set_alarm') {
      const newAlarm = {
        id: `alm_${Date.now()}`,
        time: action.payload?.alarmTime || '07:00',
        label: action.payload?.alarmLabel || 'JARVIS Protocol',
        enabled: true,
      };
      setSystemStatus((prev) => ({
        ...prev,
        activeAlarms: [...prev.activeAlarms, newAlarm],
      }));
      if (settings.soundEffects) soundFx.playActionConfirmed();
    } else if (action.type === 'make_call') {
      setActiveAction(action);
      setPhoneControlView('call');
    } else if (action.type === 'send_sms') {
      setActiveAction(action);
      setPhoneControlView('sms');
    } else if (action.type === 'open_gallery') {
      setPhoneControlView('launcher');
    } else if (action.type === 'open_app') {
      setPhoneControlView('launcher');
    } else if (action.type === 'read_notifications') {
      setPhoneControlView('notifications');
    }
  };

  // Process User Input through Backend
  const handleProcessUserCommand = async (userText: string, imageBase64?: string) => {
    if (!userText.trim() && !imageBase64) return;

    if (settings.soundEffects) soundFx.playBeep(800, 0.1);

    // Stop speaking if currently speaking
    speechEngine.stopSpeaking();

    // Append User Message
    const userMsg: Message = {
      id: `msg_user_${Date.now()}`,
      role: 'user',
      text: userText,
      timestamp: Date.now(),
      imageUrl: imageBase64,
    };

    setMessages((prev) => [...prev, userMsg]);
    setOrbState('thinking');

    try {
      let endpoint = '/api/chat';
      let payload: any = {
        prompt: userText,
        history: messages,
        permissions: systemStatus.permissions,
        personality: settings.personality,
        systemStatus,
        location: deviceLocation,
        customApiKey: settings.customGeminiApiKey,
      };

      if (imageBase64) {
        endpoint = '/api/analyze-image';
        payload = {
          imageBase64,
          prompt: userText || 'Analyze this image and report key observations.',
          personality: settings.personality,
          customApiKey: settings.customGeminiApiKey,
        };
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      const replyText = data.reply || 'Request processed, sir.';

      // Construct Assistant Response
      const assistantMsg: Message = {
        id: `msg_jarvis_${Date.now()}`,
        role: 'assistant',
        text: replyText,
        timestamp: Date.now(),
        action: data.action,
      };

      setMessages((prev) => [...prev, assistantMsg]);

      // Check if action requires confirmation or auto-execution
      if (data.action) {
        if (data.action.requiresConfirmation) {
          setActiveAction(data.action);
          if (data.action.type === 'make_call') setPhoneControlView('call');
          else if (data.action.type === 'send_sms') setPhoneControlView('sms');
        } else {
          handleExecuteAction(data.action);
        }
      }

      // Speak Response
      if (settings.autoSpeak) {
        setOrbState('speaking');
        await speechEngine.speak(replyText, {
          rate: settings.voiceSpeed,
          pitch: settings.voicePitch,
          voiceName: settings.selectedVoiceName,
          voiceModel: settings.voiceModel,
          onEnd: () => setOrbState('idle'),
        });
      } else {
        setOrbState('idle');
      }
    } catch (err: any) {
      console.error('Error processing command:', err);
      const errorMsg: Message = {
        id: `msg_err_${Date.now()}`,
        role: 'assistant',
        text: 'I encountered an offline interruption. All internal emergency routines are operating normally.',
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, errorMsg]);
      setOrbState('idle');
    }
  };

  // STT Voice Trigger Logic
  const handleStartListening = async () => {
    if (isListening) return;

    if (settings.soundEffects) soundFx.playActivate();
    setIsListening(true);
    setOrbState('listening');
    setTranscript('');

    speechEngine.startListening({
      onStart: () => {
        setIsListening(true);
        setOrbState('listening');
      },
      onVolumeChange: (vol) => {
        setMicVolume(vol);
      },
      onResult: (text, isFinal) => {
        setTranscript(text);
        if (isFinal && text.trim()) {
          speechEngine.stopListening();
          setIsListening(false);
          handleProcessUserCommand(text);
        }
      },
      onError: (err) => {
        setIsListening(false);
        setOrbState('idle');
        if (settings.soundEffects) soundFx.playDeactivate();
      },
      onEnd: () => {
        setIsListening(false);
        if (orbState === 'listening') {
          setOrbState('idle');
        }
      },
    });
  };

  const handleStopListening = () => {
    speechEngine.stopListening();
    setIsListening(false);
    setOrbState('idle');
    if (settings.soundEffects) soundFx.playDeactivate();
    if (transcript.trim()) {
      handleProcessUserCommand(transcript);
    }
  };

  // Confirm Action Handler
  const handleConfirmAction = (actionId: string) => {
    if (settings.soundEffects) soundFx.playActionConfirmed();
    setMessages((prev) =>
      prev.map((m) => {
        if (m.action?.id === actionId) {
          return {
            ...m,
            action: { ...m.action, status: 'confirmed' },
          };
        }
        return m;
      })
    );
  };

  // Cancel Action Handler
  const handleCancelAction = (actionId: string) => {
    if (settings.soundEffects) soundFx.playDeactivate();
    setMessages((prev) =>
      prev.map((m) => {
        if (m.action?.id === actionId) {
          return {
            ...m,
            action: { ...m.action, status: 'cancelled' },
          };
        }
        return m;
      })
    );
  };

  const latestAssistantMessage = [...messages].reverse().find((m) => m.role === 'assistant');

  return (
    <div className="relative min-h-screen w-full bg-[#050505] text-cyan-400 font-mono flex flex-col justify-between overflow-x-hidden p-3 sm:p-5 gap-4 selection:bg-cyan-500 selection:text-[#050505]">
      {/* Background Grid & Cyberpunk Lighting */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#082f4912_1px,transparent_1px),linear-gradient(to_bottom,#082f4912_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Header: System Status Bar */}
      <PhoneHUD
        systemStatus={systemStatus}
        onToggleFlashlight={() =>
          handleExecuteAction({
            id: 'act_fl',
            type: 'toggle_flashlight',
            title: 'Flashlight',
            description: '',
            requiresConfirmation: false,
            status: 'executed',
            createdAt: Date.now(),
          })
        }
        onOpenAppLauncher={() => setPhoneControlView('launcher')}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenHistory={() => setIsHistoryOpen(true)}
        onOpenNotifications={() => setPhoneControlView('notifications')}
        onOpenCamera={() => setIsCameraOpen(true)}
        onOpenGeminiOverlay={() => setIsGeminiOverlayOpen(true)}
      />

      {/* Main Bento Sci-Fi Dashboard Grid matching reference image */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 z-10 max-w-7xl mx-auto w-full my-auto p-2 sm:p-4">
        {/* LEFT COLUMN (3 Cols): Location, System Status, Activity Monitor */}
        <div className="lg:col-span-3 flex flex-col gap-4">
          {/* 1. Location Card */}
          <div className="bg-[#030d0e]/80 border border-cyan-500/30 rounded-xl p-3.5 backdrop-blur-md shadow-lg font-mono">
            <div className="flex items-center justify-between border-b border-cyan-900/50 pb-1.5 mb-2.5">
              <div className="flex items-center gap-1.5 text-[10px] text-cyan-400 font-bold uppercase tracking-widest">
                <span className="text-red-400">📍</span> DEVICE LOCATION
              </div>
              <button
                onClick={requestLocationUpdate}
                title="Refresh GPS Location"
                className="text-[9px] text-cyan-400/80 hover:text-cyan-100 hover:underline cursor-pointer"
              >
                ↻ REFRESH
              </button>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-cyan-100 flex items-center gap-2">
                  <span>{deviceLocation.countryFlag}</span> {deviceLocation.city}
                </p>
                <p className="text-[10px] text-cyan-500">{deviceLocation.region}</p>
              </div>
              <div className="text-right">
                <span className={`inline-block px-1.5 py-0.5 rounded text-[8px] font-mono border ${
                  deviceLocation.status === 'active'
                    ? 'bg-emerald-950/80 border-emerald-600 text-emerald-300'
                    : 'bg-cyan-950 border-cyan-800 text-cyan-400'
                }`}>
                  {deviceLocation.status === 'active' ? 'GPS ACTIVE' : 'SCANNING'}
                </span>
              </div>
            </div>
            <div className="mt-2 text-[9px] text-cyan-400/90 bg-cyan-950/50 p-1.5 rounded border border-cyan-900/40 font-mono">
              {deviceLocation.latitude && deviceLocation.longitude
                ? `LAT ${deviceLocation.latitude.toFixed(4)} / LONG ${deviceLocation.longitude.toFixed(4)}`
                : 'LAT 12.9716 / LONG 77.5946'}
            </div>
          </div>

          {/* 2. System Status Grid Card */}
          <div className="bg-[#030d0e]/80 border border-cyan-500/30 rounded-xl p-3.5 backdrop-blur-md shadow-lg font-mono">
            <div className="text-[10px] text-cyan-400 font-bold uppercase tracking-widest border-b border-cyan-900/50 pb-1.5 mb-2.5 flex items-center justify-between">
              <span>SYSTEM TELEMETRY</span>
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-cyan-950/40 border border-cyan-900/40 p-2 rounded-lg flex flex-col justify-between">
                <span className="text-[9px] text-cyan-500 font-bold">BATTERY</span>
                <span className="text-cyan-100 font-bold text-xs flex items-center gap-1 mt-1">
                  {systemStatus.isCharging ? '⚡' : '🔋'} {systemStatus.batteryLevel}%
                </span>
                <span className="text-[8px] text-emerald-400 mt-0.5">
                  {systemStatus.isCharging ? 'CHARGING' : 'BATTERY'}
                </span>
              </div>
              <div className="bg-cyan-950/40 border border-cyan-900/40 p-2 rounded-lg flex flex-col justify-between">
                <span className="text-[9px] text-cyan-500 font-bold">NETWORK</span>
                <span className="text-emerald-400 font-bold text-xs mt-1">ONLINE</span>
                <span className="text-[8px] text-cyan-600 mt-0.5">ESTABLISHED</span>
              </div>
              <div className="bg-cyan-950/40 border border-cyan-900/40 p-2 rounded-lg flex flex-col justify-between">
                <span className="text-[9px] text-cyan-500 font-bold">TORCH/LIGHT</span>
                <span className={systemStatus.flashlightOn ? 'text-amber-300 font-bold text-xs mt-1' : 'text-cyan-400 font-bold text-xs mt-1'}>
                  {systemStatus.flashlightOn ? 'ACTIVE (ON)' : 'STANDBY'}
                </span>
              </div>
              <div className="bg-cyan-950/40 border border-cyan-900/40 p-2 rounded-lg flex flex-col justify-between">
                <span className="text-[9px] text-cyan-500 font-bold">JARVIS CORE</span>
                <span className="text-cyan-300 font-bold text-xs mt-1">READY</span>
              </div>
            </div>
          </div>

          {/* 3. Activity Monitor Card */}
          <div className="bg-[#030d0e]/80 border border-cyan-500/30 rounded-xl p-3.5 backdrop-blur-md shadow-lg font-mono flex-1 flex flex-col justify-between">
            <div>
              <div className="text-[10px] text-cyan-400 font-bold uppercase tracking-widest border-b border-cyan-900/50 pb-1.5 mb-2.5 flex items-center justify-between">
                <span>ACTIVITY MONITOR</span>
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
              </div>

              {/* Status Badge */}
              <div className="bg-cyan-950/60 border border-cyan-400/50 p-2.5 rounded-lg text-center mb-3">
                <p className="text-xs font-bold text-cyan-200 tracking-wider flex items-center justify-center gap-2">
                  <span>💡</span> {orbState === 'listening' ? 'LISTENING' : orbState === 'speaking' ? 'SPEAKING' : 'STANDBY'}
                </p>
              </div>

              {/* Activity Log List */}
              <div className="space-y-1.5 text-[10px]">
                <div className="flex items-center justify-between text-cyan-300/80">
                  <span>{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                  <span className="text-emerald-400">JARVIS ACTIVE</span>
                </div>
                <div className="flex items-center justify-between text-cyan-500">
                  <span>GPS SYNC</span>
                  <span className="text-cyan-400">{deviceLocation.status.toUpperCase()}</span>
                </div>
                <div className="flex items-center justify-between text-cyan-600">
                  <span>POWER TELEMETRY</span>
                  <span className="text-emerald-400/80">{systemStatus.batteryLevel}% SYNCED</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* CENTER COLUMN (6 Cols): Title, Glass Orb, HUD Speech Box, Terminal Log */}
        <div className="lg:col-span-6 relative flex flex-col items-center justify-between bg-[#020b0c]/60 border border-cyan-500/20 rounded-2xl p-4 sm:p-6 backdrop-blur-md shadow-2xl min-h-[500px]">
          {/* Title Banner */}
          <div className="text-center z-10 pt-1">
            <h1 className="text-3xl sm:text-5xl font-bold tracking-[0.25em] text-white drop-shadow-[0_0_25px_rgba(34,211,238,0.7)] font-sans uppercase">
              J.A.R.V.I.S.
            </h1>
            <p className="text-[10px] text-cyan-400 tracking-[0.4em] uppercase font-mono mt-1">
              INTELLIGENCE & DEVICE CONTROL SYSTEM
            </p>
          </div>

          {/* Central 3D Glass Plasma Fluid Orb */}
          <div className="my-auto py-2 z-10 flex items-center justify-center">
            <JarvisOrb
              state={orbState}
              volume={micVolume}
              size={290}
              voiceModel={settings.voiceModel}
              onClick={() => {
                if (orbState === 'speaking') {
                  speechEngine.stopSpeaking();
                  setOrbState('idle');
                } else if (isListening) {
                  handleStopListening();
                } else {
                  handleStartListening();
                }
              }}
            />
          </div>

          {/* Subtitle / HUD Greeting Speech Box (Matching Image) */}
          <div className="w-full max-w-md bg-[#030d0e]/90 border border-cyan-400/40 rounded-xl p-3.5 text-center z-10 backdrop-blur-md shadow-[0_0_20px_rgba(6,182,212,0.15)] my-2">
            <h2 className="text-lg sm:text-xl font-bold text-cyan-200 tracking-wide font-sans">
              {getGreeting()}
            </h2>
            <p className="text-xs text-cyan-400/80 font-mono italic mt-0.5">
              {latestAssistantMessage ? latestAssistantMessage.text : 'At your service, sir.'}
            </p>
            <span className="text-[9px] text-cyan-600 font-mono tracking-widest uppercase block mt-1">
              — J A R V I S —
            </span>
          </div>

          {/* Bottom Terminal Log Box (SYSTEM_LOG // J.A.R.V.I.S) */}
          <div className="w-full bg-[#02090a]/90 border border-cyan-500/30 rounded-xl p-3 text-left font-mono text-xs z-10">
            <div className="text-[9px] text-cyan-500 font-bold uppercase tracking-wider mb-1 flex items-center justify-between">
              <span>⚙ SYSTEM_LOG // J.A.R.V.I.S</span>
              <span className="text-[8px] text-emerald-400">LIVE SPEECH STREAM</span>
            </div>
            <p className="text-cyan-200 text-[11px] leading-snug line-clamp-2">
              <span className="text-red-400 font-bold">▶ USER &gt;</span>{' '}
              {transcript || (messages.length > 0 ? messages[messages.length - 1].text : 'Awaiting voice command...')}
            </p>
          </div>

          {/* Mic Button & Command Bar */}
          <div className="w-full mt-3 z-10">
            <MicButton
              orbState={orbState}
              isListening={isListening}
              transcript={transcript}
              onStartListening={handleStartListening}
              onStopListening={handleStopListening}
              onSendMessage={(text, img) => handleProcessUserCommand(text, img)}
            />
          </div>
        </div>

        {/* RIGHT COLUMN (3 Cols): System Status Checklist, System Info Clock & Weather */}
        <div className="lg:col-span-3 flex flex-col gap-4">
          {/* 1. System Status Indicator List */}
          <div className="bg-[#030d0e]/80 border border-cyan-500/30 rounded-xl p-3.5 backdrop-blur-md shadow-lg font-mono">
            <div className="text-[10px] text-cyan-400 font-bold uppercase tracking-widest border-b border-cyan-900/50 pb-1.5 mb-2.5 flex items-center justify-between">
              <span>SYSTEM STATUS</span>
              <span className="text-[9px] text-cyan-500">7 MODULES</span>
            </div>
            <div className="space-y-1.5 text-[10px]">
              <div className="flex items-center justify-between text-cyan-200">
                <span>SYSTEM ONLINE</span>
                <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
              </div>
              <div className="flex items-center justify-between text-cyan-200">
                <span>JARVIS ACTIVE</span>
                <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
              </div>
              <div className="flex items-center justify-between text-cyan-200">
                <span>MICROPHONE</span>
                <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
              </div>
              <div className="flex items-center justify-between text-cyan-200">
                <span>MIC PERMISSION</span>
                <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
              </div>
              <div className="flex items-center justify-between text-cyan-200">
                <span>TTS SPEECH SYNTH</span>
                <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
              </div>
              <div className="flex items-center justify-between text-cyan-200">
                <span>WAKE DETECTED</span>
                <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
              </div>
              <div className="flex items-center justify-between text-cyan-200">
                <span>API CONNECTION</span>
                <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
              </div>
            </div>
          </div>

          {/* 2. System Info Card (Digital Clock, Weather, Location, Uptime) */}
          <div className="bg-[#030d0e]/80 border border-cyan-500/30 rounded-xl p-3.5 backdrop-blur-md shadow-lg font-mono flex-1 flex flex-col justify-between">
            <div>
              <div className="text-[10px] text-cyan-400 font-bold uppercase tracking-widest border-b border-cyan-900/50 pb-1.5 mb-2.5 flex items-center justify-between">
                <span>SYSTEM_INFO</span>
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
              </div>

              {/* Large Clock Display */}
              <div className="my-3 text-center bg-cyan-950/40 p-3 rounded-xl border border-cyan-900/50">
                <div className="text-3xl font-bold text-cyan-200 tracking-wider">
                  {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}
                </div>
                <div className="text-[10px] text-cyan-400 uppercase tracking-widest mt-1">
                  {new Date().toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }).toUpperCase()}
                </div>
              </div>

              {/* Weather Widget */}
              <div className="flex items-center justify-between bg-cyan-950/30 p-2.5 rounded-lg border border-cyan-900/40 text-xs mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-lg">☀️</span>
                  <div>
                    <span className="font-bold text-cyan-100">30°C</span>
                    <p className="text-[9px] text-cyan-500">CLEAR</p>
                  </div>
                </div>
                <div className="text-right text-[10px] text-cyan-400">
                  {deviceLocation.countryFlag} {deviceLocation.city}
                </div>
              </div>
            </div>

            {/* Footer Uptime Stats */}
            <div className="pt-2 border-t border-cyan-900/40 flex justify-between text-[10px] text-cyan-500">
              <div>
                UPTIME: <span className="text-cyan-200 font-bold">12h</span>
              </div>
              <div>
                COMMANDS: <span className="text-cyan-200 font-bold">{messages.length}</span>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer System Lines */}
      <footer className="w-full flex justify-between items-center text-[9px] text-cyan-800 uppercase tracking-widest pt-2 border-t border-cyan-900/30 z-10 px-2">
        <div className="w-32 h-[1px] bg-gradient-to-r from-cyan-400/60 to-transparent" />
        <span>JARVIS Personal Android Core • Encrypted Hyperlink Protocol v4.2.0</span>
        <div className="w-32 h-[1px] bg-gradient-to-l from-cyan-400/60 to-transparent" />
      </footer>

      {/* Drawers and Modals */}
      <ChatHistoryDrawer
        isOpen={isHistoryOpen}
        messages={messages}
        onClose={() => setIsHistoryOpen(false)}
        onClearHistory={() => setMessages([])}
        onConfirmAction={handleConfirmAction}
        onCancelAction={handleCancelAction}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        settings={settings}
        systemStatus={systemStatus}
        onClose={() => setIsSettingsOpen(false)}
        onSaveSettings={setSettings}
        onUpdatePermissions={(permissions) => setSystemStatus((prev) => ({ ...prev, permissions }))}
      />

      <PhoneControlModal
        isOpen={!!phoneControlView}
        activeView={phoneControlView}
        systemStatus={systemStatus}
        activeAction={activeAction}
        onClose={() => {
          setPhoneControlView(null);
          setActiveAction(null);
        }}
        onToggleFlashlight={() =>
          setSystemStatus((prev) => ({ ...prev, flashlightOn: !prev.flashlightOn }))
        }
        onAddAlarm={(time, label) =>
          setSystemStatus((prev) => ({
            ...prev,
            activeAlarms: [
              ...prev.activeAlarms,
              { id: `alm_${Date.now()}`, time, label, enabled: true },
            ],
          }))
        }
        onDeleteAlarm={(id) =>
          setSystemStatus((prev) => ({
            ...prev,
            activeAlarms: prev.activeAlarms.filter((a) => a.id !== id),
          }))
        }
        onAddReminder={(text, time) =>
          setSystemStatus((prev) => ({
            ...prev,
            reminders: [
              ...prev.reminders,
              { id: `rem_${Date.now()}`, text, time, completed: false },
            ],
          }))
        }
        onConfirmAction={(actionId) => {
          handleConfirmAction(actionId);
          setPhoneControlView(null);
        }}
        onCancelAction={(actionId) => {
          handleCancelAction(actionId);
          setPhoneControlView(null);
        }}
        onOpenCamera={() => setIsCameraOpen(true)}
      />

      <CameraModal
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onAnalyzeImage={(img, prompt) => handleProcessUserCommand(prompt || 'Analyze image', img)}
      />

      <GeminiOverlayPopup
        isOpen={isGeminiOverlayOpen}
        isUnlocked={isDeviceUnlocked}
        onClose={() => setIsGeminiOverlayOpen(false)}
        settings={settings}
        systemStatus={systemStatus}
        deviceLocation={deviceLocation}
        onSendMessage={async (promptText) => {
          await handleProcessUserCommand(promptText);
        }}
        onToggleFlashlight={() =>
          setSystemStatus((prev) => ({ ...prev, flashlightOn: !prev.flashlightOn }))
        }
        onToggleLock={() => setIsDeviceUnlocked((prev) => !prev)}
      />
    </div>
  );
}
