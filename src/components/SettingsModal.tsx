import React, { useState, useEffect } from 'react';
import { JarvisSettings, SystemStatus } from '../types';
import {
  X,
  Volume2,
  Shield,
  PhoneCall,
  MessageSquare,
  Key,
  Smartphone,
  Sliders,
  Check,
  Bot,
  Sparkles,
  Smile,
  Zap,
} from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  settings: JarvisSettings;
  systemStatus: SystemStatus;
  onClose: () => void;
  onSaveSettings: (settings: JarvisSettings) => void;
  onUpdatePermissions: (permissions: SystemStatus['permissions']) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  settings,
  systemStatus,
  onClose,
  onSaveSettings,
  onUpdatePermissions,
}) => {
  const [localSettings, setLocalSettings] = useState<JarvisSettings>(settings);
  const [localPermissions, setLocalPermissions] = useState<SystemStatus['permissions']>(
    systemStatus.permissions
  );
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    setLocalSettings(settings);
    setLocalPermissions(systemStatus.permissions);
  }, [settings, systemStatus]);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const updateVoices = () => {
        setAvailableVoices(window.speechSynthesis.getVoices());
      };
      updateVoices();
      window.speechSynthesis.onvoiceschanged = updateVoices;
    }
  }, []);

  if (!isOpen) return null;

  const handleSave = () => {
    onSaveSettings(localSettings);
    onUpdatePermissions(localPermissions);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 font-mono animate-fade-in">
      <div className="w-full max-w-lg bg-slate-900 border border-cyan-500/30 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="p-4 border-b border-cyan-500/20 bg-slate-950/80 flex items-center justify-between">
          <div className="flex items-center gap-2 text-cyan-400">
            <Sliders className="w-5 h-5 text-cyan-400" />
            <h2 className="font-bold text-sm tracking-wider uppercase">JARVIS Core Configuration</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded bg-slate-800 text-cyan-400 hover:text-cyan-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6 text-xs text-cyan-200">
          {/* AI Personality Presets */}
          <section className="space-y-3">
            <h3 className="text-cyan-400 font-bold uppercase tracking-wider flex items-center gap-2 border-b border-cyan-500/20 pb-1">
              <Bot className="w-4 h-4 text-cyan-400" /> AI Personality & Behavioral Presets
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Preset 1: Polite & Formal */}
              <button
                type="button"
                onClick={() =>
                  setLocalSettings({
                    ...localSettings,
                    personality: 'polite',
                    voiceSpeed: 1.05,
                    voicePitch: 0.95,
                  })
                }
                className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between gap-2 relative ${
                  localSettings.personality === 'polite'
                    ? 'bg-cyan-950/80 border-cyan-400 text-cyan-100 shadow-[0_0_15px_rgba(34,211,238,0.3)] ring-1 ring-cyan-400'
                    : 'bg-slate-950/60 border-cyan-900/50 text-cyan-400/70 hover:border-cyan-500/40 hover:text-cyan-200'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="font-bold text-[11px] uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                    <Smile className="w-3.5 h-3.5 text-cyan-400" /> Polite & Formal
                  </span>
                  {localSettings.personality === 'polite' && (
                    <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
                  )}
                </div>
                <p className="text-[10px] text-cyan-400/80 leading-snug">
                  Refined butler persona. Respectful, courteous, addresses you as "Sir".
                </p>
                <div className="text-[9px] text-cyan-600 font-mono pt-1 border-t border-cyan-900/30">
                  Voice: 1.05x • 0.95 Pitch
                </div>
              </button>

              {/* Preset 2: Sarcastic & Witty */}
              <button
                type="button"
                onClick={() =>
                  setLocalSettings({
                    ...localSettings,
                    personality: 'sarcastic',
                    voiceSpeed: 1.1,
                    voicePitch: 1.05,
                  })
                }
                className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between gap-2 relative ${
                  localSettings.personality === 'sarcastic'
                    ? 'bg-cyan-950/80 border-amber-400 text-amber-100 shadow-[0_0_15px_rgba(245,158,11,0.3)] ring-1 ring-amber-400'
                    : 'bg-slate-950/60 border-cyan-900/50 text-cyan-400/70 hover:border-cyan-500/40 hover:text-cyan-200'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="font-bold text-[11px] uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Sarcastic & Witty
                  </span>
                  {localSettings.personality === 'sarcastic' && (
                    <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                  )}
                </div>
                <p className="text-[10px] text-cyan-400/80 leading-snug">
                  Sharp banter & clever snark. Teases playfully while executing tasks.
                </p>
                <div className="text-[9px] text-cyan-600 font-mono pt-1 border-t border-cyan-900/30">
                  Voice: 1.10x • 1.05 Pitch
                </div>
              </button>

              {/* Preset 3: Efficient & Cold */}
              <button
                type="button"
                onClick={() =>
                  setLocalSettings({
                    ...localSettings,
                    personality: 'efficient',
                    voiceSpeed: 1.25,
                    voicePitch: 0.85,
                  })
                }
                className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between gap-2 relative ${
                  localSettings.personality === 'efficient'
                    ? 'bg-cyan-950/80 border-cyan-300 text-cyan-100 shadow-[0_0_15px_rgba(6,182,212,0.3)] ring-1 ring-cyan-300'
                    : 'bg-slate-950/60 border-cyan-900/50 text-cyan-400/70 hover:border-cyan-500/40 hover:text-cyan-200'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="font-bold text-[11px] uppercase tracking-wider text-cyan-200 flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-cyan-300" /> Efficient & Cold
                  </span>
                  {localSettings.personality === 'efficient' && (
                    <span className="w-2 h-2 rounded-full bg-cyan-300 animate-ping" />
                  )}
                </div>
                <p className="text-[10px] text-cyan-400/80 leading-snug">
                  Clinical tactical interface. Zero pleasantries. Raw status & data.
                </p>
                <div className="text-[9px] text-cyan-600 font-mono pt-1 border-t border-cyan-900/30">
                  Voice: 1.25x • 0.85 Pitch
                </div>
              </button>
            </div>
          </section>

          {/* Speech Settings & Fish Audio Voice Engine */}
          <section className="space-y-3">
            <h3 className="text-cyan-400 font-bold uppercase tracking-wider flex items-center gap-2 border-b border-cyan-500/20 pb-1">
              <Volume2 className="w-4 h-4 text-cyan-400" /> Fish Audio Voice Engine & Synthesis
            </h3>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-cyan-300 font-bold mb-2">
                Fish Audio Voice Model Presets
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    setLocalSettings({
                      ...localSettings,
                      voiceModel: 'fish_audio_neural',
                      voiceSpeed: 1.05,
                      voicePitch: 1.02,
                    })
                  }
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    localSettings.voiceModel === 'fish_audio_neural'
                      ? 'bg-cyan-950 border-cyan-400 text-cyan-100 shadow-[0_0_12px_rgba(34,211,238,0.4)] ring-1 ring-cyan-400'
                      : 'bg-slate-950/60 border-cyan-900/40 text-cyan-400/70 hover:border-cyan-500/30 hover:text-cyan-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[10px] uppercase text-cyan-300">
                      Fish Audio Neural
                    </span>
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-mono">
                      v2.5
                    </span>
                  </div>
                  <p className="text-[9px] text-cyan-500 mt-1 leading-tight">
                    Natural, smooth, hyper-realist AI cadence & crystal articulation.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setLocalSettings({
                      ...localSettings,
                      voiceModel: 'fish_audio_cyber',
                      voiceSpeed: 1.12,
                      voicePitch: 1.08,
                    })
                  }
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    localSettings.voiceModel === 'fish_audio_cyber'
                      ? 'bg-cyan-950 border-cyan-400 text-cyan-100 shadow-[0_0_12px_rgba(34,211,238,0.4)] ring-1 ring-cyan-400'
                      : 'bg-slate-950/60 border-cyan-900/40 text-cyan-400/70 hover:border-cyan-500/30 hover:text-cyan-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[10px] uppercase text-cyan-300">
                      Fish Cybernetic
                    </span>
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-mono">
                      v1.0
                    </span>
                  </div>
                  <p className="text-[9px] text-cyan-500 mt-1 leading-tight">
                    Crisp digital resonance with subtle metallic harmonics.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setLocalSettings({
                      ...localSettings,
                      voiceModel: 'fish_audio_deep',
                      voiceSpeed: 0.96,
                      voicePitch: 0.82,
                    })
                  }
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    localSettings.voiceModel === 'fish_audio_deep'
                      ? 'bg-cyan-950 border-cyan-400 text-cyan-100 shadow-[0_0_12px_rgba(34,211,238,0.4)] ring-1 ring-cyan-400'
                      : 'bg-slate-950/60 border-cyan-900/40 text-cyan-400/70 hover:border-cyan-500/30 hover:text-cyan-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[10px] uppercase text-cyan-300">
                      Fish Deep Neural
                    </span>
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-mono">
                      v3.0
                    </span>
                  </div>
                  <p className="text-[9px] text-cyan-500 mt-1 leading-tight">
                    Low-frequency acoustic depth & warm neural bass resonance.
                  </p>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-1">
              <div>
                <label className="block text-cyan-400/80 mb-1">
                  Voice Modulation Speed ({localSettings.voiceSpeed}x)
                </label>
                <input
                  type="range"
                  min="0.75"
                  max="1.5"
                  step="0.05"
                  value={localSettings.voiceSpeed}
                  onChange={(e) =>
                    setLocalSettings({ ...localSettings, voiceSpeed: parseFloat(e.target.value) })
                  }
                  className="w-full accent-cyan-400 bg-slate-800 h-1.5 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-cyan-400/80 mb-1">
                  Voice Modulation Pitch ({localSettings.voicePitch})
                </label>
                <input
                  type="range"
                  min="0.5"
                  max="1.5"
                  step="0.05"
                  value={localSettings.voicePitch}
                  onChange={(e) =>
                    setLocalSettings({ ...localSettings, voicePitch: parseFloat(e.target.value) })
                  }
                  className="w-full accent-cyan-400 bg-slate-800 h-1.5 rounded-lg"
                />
              </div>
            </div>

            {availableVoices.length > 0 && (
              <div>
                <label className="block text-cyan-400/80 mb-1">Select System Speech Synthesizer Voice</label>
                <select
                  value={localSettings.selectedVoiceName}
                  onChange={(e) =>
                    setLocalSettings({ ...localSettings, selectedVoiceName: e.target.value })
                  }
                  className="w-full bg-slate-950 border border-cyan-500/30 rounded-lg p-2 text-cyan-200 focus:outline-none focus:border-cyan-400"
                >
                  <option value="">Default System Natural Voice</option>
                  {availableVoices.map((v) => (
                    <option key={v.name} value={v.name}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
              <span>Auto-speak responses verbally</span>
              <input
                type="checkbox"
                checked={localSettings.autoSpeak}
                onChange={(e) =>
                  setLocalSettings({ ...localSettings, autoSpeak: e.target.checked })
                }
                className="accent-cyan-400 w-4 h-4 rounded"
              />
            </div>

            <div className="flex items-center justify-between">
              <span>Futuristic audio sound effects (beeps & pings)</span>
              <input
                type="checkbox"
                checked={localSettings.soundEffects}
                onChange={(e) =>
                  setLocalSettings({ ...localSettings, soundEffects: e.target.checked })
                }
                className="accent-cyan-400 w-4 h-4 rounded"
              />
            </div>
          </section>

          {/* Android Permissions Manager */}
          <section className="space-y-3">
            <h3 className="text-cyan-400 font-bold uppercase tracking-wider flex items-center gap-2 border-b border-cyan-500/20 pb-1">
              <Shield className="w-4 h-4" /> Android Security & Permissions
            </h3>

            <div className="grid grid-cols-2 gap-3">
              {Object.entries(localPermissions).map(([key, value]) => (
                <label
                  key={key}
                  className="flex items-center justify-between p-2 rounded bg-slate-950/60 border border-cyan-500/20 cursor-pointer hover:border-cyan-500/40"
                >
                  <span className="capitalize">{key} Permission</span>
                  <input
                    type="checkbox"
                    checked={value}
                    onChange={(e) =>
                      setLocalPermissions({
                        ...localPermissions,
                        [key]: e.target.checked,
                      })
                    }
                    className="accent-cyan-400 w-4 h-4 rounded"
                  />
                </label>
              ))}
            </div>
          </section>

          {/* Phone Action Confirmations */}
          <section className="space-y-3">
            <h3 className="text-cyan-400 font-bold uppercase tracking-wider flex items-center gap-2 border-b border-cyan-500/20 pb-1">
              <Smartphone className="w-4 h-4" /> Action Safeguards & Confirmations
            </h3>

            <div className="space-y-2">
              <label className="flex items-center justify-between p-2 rounded bg-slate-950/60 border border-cyan-500/20 cursor-pointer">
                <span className="flex items-center gap-2">
                  <PhoneCall className="w-4 h-4 text-emerald-400" /> Require confirmation before making calls
                </span>
                <input
                  type="checkbox"
                  checked={localSettings.requireConfirmationForCalls}
                  onChange={(e) =>
                    setLocalSettings({
                      ...localSettings,
                      requireConfirmationForCalls: e.target.checked,
                    })
                  }
                  className="accent-cyan-400 w-4 h-4 rounded"
                />
              </label>

              <label className="flex items-center justify-between p-2 rounded bg-slate-950/60 border border-cyan-500/20 cursor-pointer">
                <span className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-cyan-400" /> Require confirmation before sending SMS
                </span>
                <input
                  type="checkbox"
                  checked={localSettings.requireConfirmationForSms}
                  onChange={(e) =>
                    setLocalSettings({
                      ...localSettings,
                      requireConfirmationForSms: e.target.checked,
                    })
                  }
                  className="accent-cyan-400 w-4 h-4 rounded"
                />
              </label>
            </div>
          </section>

          {/* APK Custom Gemini API Key & Wake Word Detection */}
          <section className="space-y-3 bg-slate-950/80 p-3.5 rounded-xl border border-amber-500/30">
            <div className="flex items-center justify-between text-amber-400 font-bold border-b border-amber-500/20 pb-1.5">
              <span className="flex items-center gap-2">
                <Key className="w-4 h-4 text-amber-400" /> Gemini API Key (APK / Standalone Build)
              </span>
              <span className="text-[9px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono">
                FOR APK EXPORTS
              </span>
            </div>
            <p className="text-[10px] text-cyan-300/80 leading-relaxed">
              When converting this ZIP project to an APK (via Capacitor/Cordova), enter your custom Gemini API key below so JARVIS can process requests directly without requiring a proxy server.
            </p>
            <input
              type="password"
              placeholder="AIzaSy... (Enter your Gemini API key)"
              value={localSettings.customGeminiApiKey || ''}
              onChange={(e) =>
                setLocalSettings({ ...localSettings, customGeminiApiKey: e.target.value })
              }
              className="w-full bg-slate-900 border border-amber-500/40 rounded-lg p-2.5 text-amber-200 text-xs focus:outline-none focus:border-amber-400 placeholder:text-slate-600 font-mono"
            />
            {localSettings.customGeminiApiKey && (
              <p className="text-[9px] text-emerald-400 font-mono flex items-center gap-1">
                ✓ Custom Gemini API Key saved locally for APK execution.
              </p>
            )}
          </section>

          {/* Wake Word Detection ("Hey JARVIS") */}
          <section className="space-y-3">
            <h3 className="text-cyan-400 font-bold uppercase tracking-wider flex items-center gap-2 border-b border-cyan-500/20 pb-1">
              <Bot className="w-4 h-4 text-cyan-400" /> "Hey JARVIS" Voice Wake Activation
            </h3>

            <label className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950/80 border border-cyan-500/30 cursor-pointer hover:border-cyan-400">
              <div>
                <span className="font-bold text-cyan-200 text-xs block">
                  Enable "Hey JARVIS" Hands-Free Wake Word
                </span>
                <span className="text-[10px] text-cyan-400/70 block mt-0.5">
                  Continuously listens for "Hey JARVIS" or "Jarvis" to pop up the Gemini overlay when unlocked.
                </span>
              </div>
              <input
                type="checkbox"
                checked={localSettings.wakeWordEnabled ?? true}
                onChange={(e) =>
                  setLocalSettings({ ...localSettings, wakeWordEnabled: e.target.checked })
                }
                className="accent-cyan-400 w-5 h-5 rounded"
              />
            </label>
          </section>
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-cyan-500/20 bg-slate-950 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-800 text-cyan-300 hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-5 py-2 rounded-lg bg-cyan-500 text-slate-950 font-bold hover:bg-cyan-400 flex items-center gap-1.5 shadow-[0_0_15px_rgba(6,182,212,0.4)]"
          >
            <Check className="w-4 h-4" /> Save Configuration
          </button>
        </div>
      </div>
    </div>
  );
};
