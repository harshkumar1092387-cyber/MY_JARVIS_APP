import React, { useState, useEffect, useRef } from 'react';
import { JarvisSettings, SystemStatus } from '../types';
import {
  Mic,
  MicOff,
  X,
  Sparkles,
  Lock,
  Unlock,
  BatteryCharging,
  MapPin,
  Lightbulb,
  PhoneCall,
  Bot,
  Send,
  Volume2,
  Key,
} from 'lucide-react';

interface GeminiOverlayPopupProps {
  isOpen: boolean;
  isUnlocked: boolean;
  onClose: () => void;
  settings: JarvisSettings;
  systemStatus: SystemStatus;
  deviceLocation: {
    city: string;
    region: string;
    countryFlag: string;
    latitude: number | null;
    longitude: number | null;
  };
  onSendMessage: (text: string) => Promise<string | void>;
  onToggleFlashlight: () => void;
  onToggleLock: () => void;
}

export const GeminiOverlayPopup: React.FC<GeminiOverlayPopupProps> = ({
  isOpen,
  isUnlocked,
  onClose,
  settings,
  systemStatus,
  deviceLocation,
  onSendMessage,
  onToggleFlashlight,
  onToggleLock,
}) => {
  const [inputText, setInputText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [aiReply, setAiReply] = useState<string | null>(null);
  const [isThinking, setIsThinking] = useState(false);
  const [recognition, setRecognition] = useState<any>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Initialize speech recognition for overlay
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

      if (SpeechRecognition) {
        const rec = new SpeechRecognition();
        rec.continuous = false;
        rec.interimResults = true;
        rec.lang = 'en-US';

        rec.onresult = (event: any) => {
          let currentTranscript = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            currentTranscript += event.results[i][0].transcript;
          }
          setTranscript(currentTranscript);
          setInputText(currentTranscript);
        };

        rec.onend = () => {
          setIsListening(false);
        };

        rec.onerror = (e: any) => {
          console.error('Overlay recognition error:', e);
          setIsListening(false);
        };

        setRecognition(rec);
      }
    }
  }, []);

  // Auto-focus input when opened
  useEffect(() => {
    if (isOpen && isUnlocked) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 300);
    }
  }, [isOpen, isUnlocked]);

  if (!isOpen) return null;

  const toggleVoiceListening = () => {
    if (!recognition) {
      alert('Speech recognition is not supported in this browser.');
      return;
    }

    if (isListening) {
      recognition.stop();
      setIsListening(false);
    } else {
      setTranscript('');
      setAiReply(null);
      try {
        recognition.start();
        setIsListening(true);
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleSend = async (textToSend?: string) => {
    const prompt = textToSend || inputText;
    if (!prompt.trim()) return;

    if (!isUnlocked) {
      setAiReply('Device is locked. Unlock device to execute system actions.');
      return;
    }

    setIsThinking(true);
    setAiReply(null);

    try {
      const reply = await onSendMessage(prompt);
      if (reply) {
        setAiReply(reply);
      } else {
        setAiReply('Action executed successfully, sir.');
      }
    } catch {
      setAiReply('Processing error. Please verify network connection or API Key.');
    } finally {
      setIsThinking(false);
      setInputText('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center pointer-events-auto bg-slate-950/60 backdrop-blur-sm p-3 sm:p-6 animate-fade-in font-sans">
      {/* Click outside to dismiss */}
      <div className="absolute inset-0" onClick={onClose} />

      {/* Gemini Floating Bottom Drawer / Popup Container */}
      <div className="relative w-full max-w-xl bg-[#030f13]/95 border border-cyan-400/50 rounded-3xl shadow-[0_0_50px_rgba(34,211,238,0.25)] overflow-hidden flex flex-col transition-all duration-300 transform translate-y-0 z-10 backdrop-blur-xl">
        {/* Top Handle & Header Bar */}
        <div className="pt-2 pb-1 px-4 flex flex-col items-center border-b border-cyan-500/20 bg-gradient-to-r from-cyan-950/40 via-slate-900/60 to-cyan-950/40">
          <div className="w-12 h-1 rounded-full bg-cyan-400/40 mb-2 cursor-pointer hover:bg-cyan-300" onClick={onClose} />

          <div className="w-full flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-full bg-cyan-500/20 border border-cyan-400/50 shadow-[0_0_10px_rgba(34,211,238,0.4)]">
                <Sparkles className="w-4 h-4 text-cyan-300 animate-pulse" />
              </div>
              <div>
                <span className="font-bold text-xs tracking-wider text-white uppercase font-mono flex items-center gap-1.5">
                  JARVIS Gemini Overlay
                  <span className="text-[9px] px-1.5 py-0.2 rounded bg-cyan-950 border border-cyan-700 text-cyan-300">
                    AI POPUP
                  </span>
                </span>
                <span className="text-[10px] text-cyan-400/70 font-mono block">
                  Hands-Free Assistant Active
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 font-mono">
              {/* Lock Status Toggle */}
              <button
                type="button"
                onClick={onToggleLock}
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 border transition-all ${
                  isUnlocked
                    ? 'bg-emerald-950/80 border-emerald-500 text-emerald-300 hover:bg-emerald-900'
                    : 'bg-red-950/80 border-red-500 text-red-300 hover:bg-red-900 animate-bounce'
                }`}
              >
                {isUnlocked ? (
                  <>
                    <Unlock className="w-3 h-3 text-emerald-400" /> UNLOCKED
                  </>
                ) : (
                  <>
                    <Lock className="w-3 h-3 text-red-400" /> LOCKED
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onClose}
                className="p-1 rounded-full text-cyan-400 hover:text-white hover:bg-cyan-900/50 transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Device Lock Warning Screen */}
        {!isUnlocked ? (
          <div className="p-6 text-center space-y-4 font-mono bg-red-950/20 border-b border-red-900/30">
            <div className="w-12 h-12 rounded-full bg-red-900/40 border border-red-500/50 flex items-center justify-center mx-auto text-red-400 animate-pulse">
              <Lock className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-red-200 uppercase tracking-widest">
                Device Is Currently Locked
              </h3>
              <p className="text-xs text-red-300/80 mt-1 max-w-sm mx-auto leading-relaxed">
                JARVIS hands-free overlay features and device control execution require the device to be unlocked.
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleLock}
              className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold shadow-[0_0_15px_rgba(239,68,68,0.4)] transition-all inline-flex items-center gap-2"
            >
              <Unlock className="w-4 h-4" /> Tap to Unlock Device
            </button>
          </div>
        ) : (
          /* Unlocked Content */
          <div className="p-4 sm:p-5 space-y-4">
            {/* Reactive Glowing Orb / Wave Line */}
            <div className="flex items-center justify-center py-2">
              <div className="relative flex items-center justify-center">
                {/* Outer Glow Ring */}
                <div
                  className={`w-16 h-16 rounded-full border-2 transition-all duration-500 flex items-center justify-center ${
                    isListening
                      ? 'border-cyan-400 shadow-[0_0_35px_rgba(34,211,238,0.8)] scale-110 bg-cyan-500/20'
                      : isThinking
                      ? 'border-amber-400 shadow-[0_0_35px_rgba(245,158,11,0.8)] animate-spin bg-amber-500/20'
                      : 'border-cyan-500/40 shadow-[0_0_15px_rgba(6,182,212,0.3)] bg-cyan-950/40'
                  }`}
                >
                  <Bot
                    className={`w-8 h-8 ${
                      isListening
                        ? 'text-cyan-200 animate-bounce'
                        : isThinking
                        ? 'text-amber-300 animate-pulse'
                        : 'text-cyan-400'
                    }`}
                  />
                </div>
              </div>
            </div>

            {/* Live Transcript or AI Reply */}
            <div className="min-h-[50px] bg-slate-950/80 border border-cyan-500/30 rounded-2xl p-3 text-center flex flex-col items-center justify-center shadow-inner">
              {isListening ? (
                <div className="space-y-1">
                  <div className="text-[10px] text-cyan-400 font-mono font-bold tracking-widest uppercase flex items-center justify-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" /> Listening...
                  </div>
                  <p className="text-xs text-cyan-100 font-medium italic">
                    "{transcript || 'Say something... "Hey JARVIS, turn on flashlight"'}"
                  </p>
                </div>
              ) : isThinking ? (
                <div className="text-xs text-amber-300 font-mono font-bold flex items-center gap-2">
                  <Sparkles className="w-4 h-4 animate-spin text-amber-400" /> JARVIS is processing telemetry & response...
                </div>
              ) : aiReply ? (
                <div className="space-y-1 text-left w-full">
                  <span className="text-[9px] text-cyan-400 font-mono font-bold uppercase tracking-wider block">
                    JARVIS RESPONSE
                  </span>
                  <p className="text-xs text-cyan-100 leading-relaxed font-sans">{aiReply}</p>
                </div>
              ) : (
                <p className="text-xs text-cyan-300/80 font-mono">
                  "Hey JARVIS" active. Speak a command or select a quick action below.
                </p>
              )}
            </div>

            {/* Quick System Action Chips */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono">
              <button
                type="button"
                onClick={() => handleSend('What is my battery level and charging status?')}
                className="p-2 rounded-xl bg-cyan-950/60 border border-cyan-800 hover:border-cyan-400 text-[10px] text-cyan-200 hover:text-white flex items-center gap-1.5 transition-all"
              >
                <BatteryCharging className="w-3.5 h-3.5 text-emerald-400" />
                <span>Battery Status</span>
              </button>

              <button
                type="button"
                onClick={() => handleSend('Where am I located right now?')}
                className="p-2 rounded-xl bg-cyan-950/60 border border-cyan-800 hover:border-cyan-400 text-[10px] text-cyan-200 hover:text-white flex items-center gap-1.5 transition-all"
              >
                <MapPin className="w-3.5 h-3.5 text-red-400" />
                <span>GPS Location</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onToggleFlashlight();
                  handleSend(systemStatus.flashlightOn ? 'Turn off flashlight' : 'Turn on flashlight');
                }}
                className="p-2 rounded-xl bg-cyan-950/60 border border-cyan-800 hover:border-cyan-400 text-[10px] text-cyan-200 hover:text-white flex items-center gap-1.5 transition-all"
              >
                <Lightbulb className={`w-3.5 h-3.5 ${systemStatus.flashlightOn ? 'text-amber-300' : 'text-cyan-400'}`} />
                <span>{systemStatus.flashlightOn ? 'Torch OFF' : 'Torch ON'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleSend('Show active alarms and system status')}
                className="p-2 rounded-xl bg-cyan-950/60 border border-cyan-800 hover:border-cyan-400 text-[10px] text-cyan-200 hover:text-white flex items-center gap-1.5 transition-all"
              >
                <Bot className="w-3.5 h-3.5 text-cyan-400" />
                <span>System Check</span>
              </button>
            </div>

            {/* Input Bar with Mic & Send */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-2 bg-slate-950/90 border border-cyan-500/40 rounded-full p-1.5 pl-4 shadow-lg focus-within:border-cyan-400"
            >
              <input
                ref={inputRef}
                type="text"
                placeholder="Ask JARVIS or type a command..."
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                className="flex-1 bg-transparent text-xs text-white placeholder-cyan-600 focus:outline-none"
              />

              <button
                type="button"
                onClick={toggleVoiceListening}
                className={`p-2 rounded-full transition-all ${
                  isListening
                    ? 'bg-red-500 text-white animate-pulse shadow-[0_0_15px_rgba(239,68,68,0.6)]'
                    : 'bg-cyan-950 border border-cyan-700 text-cyan-300 hover:bg-cyan-900'
                }`}
                title="Voice Input"
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>

              <button
                type="submit"
                disabled={!inputText.trim() || isThinking}
                className="p-2 rounded-full bg-cyan-500 text-slate-950 hover:bg-cyan-400 disabled:opacity-40 disabled:hover:bg-cyan-500 transition-all font-bold"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>

            {/* Telemetry Footer */}
            <div className="flex items-center justify-between text-[9px] font-mono text-cyan-500/80 pt-1 border-t border-cyan-950">
              <span>🔋 Battery: {systemStatus.batteryLevel}%</span>
              <span>📍 {deviceLocation.city}</span>
              <span>⚡ API Key: {settings.customGeminiApiKey ? 'Custom APK Key' : 'Server Default'}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
