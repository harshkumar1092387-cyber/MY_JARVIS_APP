import React, { useState } from 'react';
import { SystemStatus, PhoneAction } from '../types';
import {
  X,
  Camera,
  Image as ImageIcon,
  Folder,
  Flashlight,
  AlarmClock,
  Globe,
  Bell,
  Phone,
  MessageSquare,
  Activity,
  Plus,
  Trash2,
  CheckCircle2,
  PhoneOff,
  Send,
  Zap,
} from 'lucide-react';

interface PhoneControlModalProps {
  isOpen: boolean;
  activeView:
    | 'launcher'
    | 'flashlight'
    | 'alarms'
    | 'notifications'
    | 'call'
    | 'sms'
    | 'system'
    | 'gallery'
    | 'files'
    | null;
  systemStatus: SystemStatus;
  activeAction?: PhoneAction | null;
  onClose: () => void;
  onToggleFlashlight: () => void;
  onAddAlarm: (time: string, label: string) => void;
  onDeleteAlarm: (id: string) => void;
  onAddReminder: (text: string, time: string) => void;
  onConfirmAction: (actionId: string) => void;
  onCancelAction: (actionId: string) => void;
  onOpenCamera: () => void;
}

export const PhoneControlModal: React.FC<PhoneControlModalProps> = ({
  isOpen,
  activeView,
  systemStatus,
  activeAction,
  onClose,
  onToggleFlashlight,
  onAddAlarm,
  onDeleteAlarm,
  onAddReminder,
  onConfirmAction,
  onCancelAction,
  onOpenCamera,
}) => {
  const [newAlarmTime, setNewAlarmTime] = useState('08:00');
  const [newAlarmLabel, setNewAlarmLabel] = useState('JARVIS Protocol');
  const [callActive, setCallActive] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);

  // SMS draft
  const [smsContact, setSmsContact] = useState(activeAction?.payload?.contactName || 'Pepper Potts');
  const [smsNumber, setSmsNumber] = useState(activeAction?.payload?.phoneNumber || '+1 (555) 019-2834');
  const [smsText, setSmsText] = useState(activeAction?.payload?.smsText || 'JARVIS status report: All systems operational.');
  const [smsSent, setSmsSent] = useState(false);

  if (!isOpen || !activeView) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 font-mono animate-fade-in">
      <div className="w-full max-w-lg bg-slate-900 border border-cyan-500/30 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-4 border-b border-cyan-500/20 bg-slate-950 flex items-center justify-between">
          <div className="flex items-center gap-2 text-cyan-400 font-bold uppercase text-xs tracking-wider">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            <span>Android Subsystem: {activeView}</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded bg-slate-800 text-cyan-400 hover:text-cyan-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* View Content */}
        <div className="flex-1 overflow-y-auto p-5 text-xs text-cyan-200">
          {/* App Launcher Grid */}
          {activeView === 'launcher' && (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-4 py-2">
              <button
                onClick={() => {
                  onClose();
                  onOpenCamera();
                }}
                className="flex flex-col items-center gap-2 p-3 rounded-xl bg-slate-950/60 border border-cyan-500/20 hover:border-cyan-400 hover:bg-cyan-950/40 transition-all text-cyan-300"
              >
                <Camera className="w-7 h-7 text-cyan-400" />
                <span>Camera</span>
              </button>

              <button
                onClick={() => onToggleFlashlight()}
                className={`flex flex-col items-center gap-2 p-3 rounded-xl border transition-all ${
                  systemStatus.flashlightOn
                    ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                    : 'bg-slate-950/60 border-cyan-500/20 text-cyan-300 hover:border-cyan-400'
                }`}
              >
                <Flashlight className="w-7 h-7 text-amber-400" />
                <span>Torch {systemStatus.flashlightOn ? '(ON)' : '(OFF)'}</span>
              </button>

              <button
                onClick={() => {}}
                className="flex flex-col items-center gap-2 p-3 rounded-xl bg-slate-950/60 border border-cyan-500/20 hover:border-cyan-400 hover:bg-cyan-950/40 transition-all text-cyan-300"
              >
                <ImageIcon className="w-7 h-7 text-blue-400" />
                <span>Gallery</span>
              </button>

              <button
                onClick={() => {}}
                className="flex flex-col items-center gap-2 p-3 rounded-xl bg-slate-950/60 border border-cyan-500/20 hover:border-cyan-400 hover:bg-cyan-950/40 transition-all text-cyan-300"
              >
                <Folder className="w-7 h-7 text-yellow-400" />
                <span>Files</span>
              </button>

              <button
                onClick={() => {}}
                className="flex flex-col items-center gap-2 p-3 rounded-xl bg-slate-950/60 border border-cyan-500/20 hover:border-cyan-400 hover:bg-cyan-950/40 transition-all text-cyan-300"
              >
                <AlarmClock className="w-7 h-7 text-emerald-400" />
                <span>Alarms</span>
              </button>

              <button
                onClick={() => {}}
                className="flex flex-col items-center gap-2 p-3 rounded-xl bg-slate-950/60 border border-cyan-500/20 hover:border-cyan-400 hover:bg-cyan-950/40 transition-all text-cyan-300"
              >
                <Bell className="w-7 h-7 text-purple-400" />
                <span>Notifications</span>
              </button>

              <button
                onClick={() => {}}
                className="flex flex-col items-center gap-2 p-3 rounded-xl bg-slate-950/60 border border-cyan-500/20 hover:border-cyan-400 hover:bg-cyan-950/40 transition-all text-cyan-300"
              >
                <Phone className="w-7 h-7 text-emerald-500" />
                <span>Phone Call</span>
              </button>

              <button
                onClick={() => {}}
                className="flex flex-col items-center gap-2 p-3 rounded-xl bg-slate-950/60 border border-cyan-500/20 hover:border-cyan-400 hover:bg-cyan-950/40 transition-all text-cyan-300"
              >
                <MessageSquare className="w-7 h-7 text-sky-400" />
                <span>SMS Messages</span>
              </button>
            </div>
          )}

          {/* Flashlight Simulator */}
          {activeView === 'flashlight' && (
            <div className="flex flex-col items-center gap-6 py-6 text-center">
              <div
                className={`w-32 h-32 rounded-full flex items-center justify-center transition-all ${
                  systemStatus.flashlightOn
                    ? 'bg-amber-300 shadow-[0_0_80px_rgba(252,211,77,0.9)] animate-pulse'
                    : 'bg-slate-950 border-2 border-cyan-500/30'
                }`}
              >
                <Zap
                  className={`w-16 h-16 ${
                    systemStatus.flashlightOn ? 'text-slate-950' : 'text-cyan-500/50'
                  }`}
                />
              </div>

              <div>
                <h3 className="text-base font-bold text-cyan-300">
                  Flashlight Torch {systemStatus.flashlightOn ? 'Active' : 'Standby'}
                </h3>
                <p className="text-cyan-500/70 mt-1">
                  Controlled natively by JARVIS voice command or manual trigger.
                </p>
              </div>

              <button
                onClick={onToggleFlashlight}
                className={`px-6 py-3 rounded-xl font-bold uppercase tracking-wider transition-all shadow-lg ${
                  systemStatus.flashlightOn
                    ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                    : 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
                }`}
              >
                {systemStatus.flashlightOn ? 'Turn Flashlight OFF' : 'Turn Flashlight ON'}
              </button>
            </div>
          )}

          {/* Alarms & Reminders */}
          {activeView === 'alarms' && (
            <div className="space-y-6">
              {/* Add New Alarm */}
              <div className="bg-slate-950/80 p-3 rounded-xl border border-cyan-500/20 space-y-3">
                <h4 className="font-bold text-cyan-400 flex items-center gap-1.5">
                  <Plus className="w-4 h-4" /> Create New Alarm
                </h4>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="time"
                    value={newAlarmTime}
                    onChange={(e) => setNewAlarmTime(e.target.value)}
                    className="bg-slate-900 border border-cyan-500/30 rounded p-2 text-cyan-100"
                  />
                  <input
                    type="text"
                    value={newAlarmLabel}
                    onChange={(e) => setNewAlarmLabel(e.target.value)}
                    placeholder="Alarm label..."
                    className="bg-slate-900 border border-cyan-500/30 rounded p-2 text-cyan-100"
                  />
                </div>
                <button
                  onClick={() => onAddAlarm(newAlarmTime, newAlarmLabel)}
                  className="w-full py-2 rounded bg-cyan-500 text-slate-950 font-bold hover:bg-cyan-400"
                >
                  Set Alarm
                </button>
              </div>

              {/* Active Alarms List */}
              <div className="space-y-2">
                <h4 className="font-bold text-cyan-400">Active Device Alarms</h4>
                {systemStatus.activeAlarms.length === 0 ? (
                  <p className="text-cyan-500/50 italic text-center py-4">No active alarms set.</p>
                ) : (
                  systemStatus.activeAlarms.map((a) => (
                    <div
                      key={a.id}
                      className="flex items-center justify-between p-3 rounded-lg bg-slate-950/60 border border-cyan-500/20"
                    >
                      <div>
                        <span className="text-sm font-bold text-cyan-300">{a.time}</span>
                        <span className="text-cyan-500/70 ml-2">({a.label})</span>
                      </div>
                      <button
                        onClick={() => onDeleteAlarm(a.id)}
                        className="text-red-400 hover:text-red-200 p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Simulated Phone Call Confirmation / Screen */}
          {activeView === 'call' && (
            <div className="flex flex-col items-center justify-center py-6 gap-6 text-center">
              <div className="w-24 h-24 rounded-full bg-emerald-500/20 border-2 border-emerald-400/50 flex items-center justify-center animate-pulse">
                <Phone className="w-12 h-12 text-emerald-400" />
              </div>

              <div>
                <h3 className="text-lg font-bold text-cyan-200">
                  {activeAction?.payload?.contactName || 'Pepper Potts'}
                </h3>
                <p className="text-cyan-400/80 mt-0.5">
                  {activeAction?.payload?.phoneNumber || '+1 (555) 019-2834'}
                </p>
                <p className="text-xs text-amber-400 mt-2 font-bold uppercase">
                  Confirmation Required before dialing
                </p>
              </div>

              <div className="flex items-center gap-4 w-full">
                <button
                  onClick={() => {
                    if (activeAction) onConfirmAction(activeAction.id);
                    setCallActive(true);
                  }}
                  className="flex-1 py-3 rounded-xl bg-emerald-500 text-slate-950 font-bold hover:bg-emerald-400 flex items-center justify-center gap-2"
                >
                  <Phone className="w-5 h-5" /> Confirm Call
                </button>
                <button
                  onClick={() => {
                    if (activeAction) onCancelAction(activeAction.id);
                    onClose();
                  }}
                  className="py-3 px-5 rounded-xl bg-slate-800 text-red-400 border border-red-500/30 hover:bg-red-950/50"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Simulated SMS Composer / Confirmation */}
          {activeView === 'sms' && (
            <div className="space-y-4 py-2">
              <div className="p-3 rounded-xl bg-slate-950/80 border border-cyan-500/30 space-y-3">
                <div>
                  <label className="text-cyan-400/80 text-[10px] uppercase">Recipient Contact</label>
                  <input
                    type="text"
                    value={smsContact}
                    onChange={(e) => setSmsContact(e.target.value)}
                    className="w-full bg-slate-900 border border-cyan-500/30 rounded p-2 text-cyan-100"
                  />
                </div>

                <div>
                  <label className="text-cyan-400/80 text-[10px] uppercase">Phone Number</label>
                  <input
                    type="text"
                    value={smsNumber}
                    onChange={(e) => setSmsNumber(e.target.value)}
                    className="w-full bg-slate-900 border border-cyan-500/30 rounded p-2 text-cyan-100"
                  />
                </div>

                <div>
                  <label className="text-cyan-400/80 text-[10px] uppercase">Message Payload</label>
                  <textarea
                    rows={3}
                    value={smsText}
                    onChange={(e) => setSmsText(e.target.value)}
                    className="w-full bg-slate-900 border border-cyan-500/30 rounded p-2 text-cyan-100"
                  />
                </div>
              </div>

              {smsSent ? (
                <div className="p-3 bg-emerald-500/20 border border-emerald-500/40 rounded-xl text-emerald-300 font-bold flex items-center justify-center gap-2">
                  <CheckCircle2 className="w-5 h-5" /> SMS Dispatched Successfully
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => {
                      if (activeAction) onConfirmAction(activeAction.id);
                      setSmsSent(true);
                      setTimeout(() => onClose(), 1500);
                    }}
                    className="flex-1 py-3 rounded-xl bg-cyan-500 text-slate-950 font-bold hover:bg-cyan-400 flex items-center justify-center gap-2"
                  >
                    <Send className="w-4 h-4" /> Confirm & Send SMS
                  </button>
                  <button
                    onClick={() => {
                      if (activeAction) onCancelAction(activeAction.id);
                      onClose();
                    }}
                    className="py-3 px-5 rounded-xl bg-slate-800 text-red-400 border border-red-500/30"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Notifications Reader */}
          {activeView === 'notifications' && (
            <div className="space-y-3">
              <h4 className="font-bold text-cyan-400 uppercase tracking-wider border-b border-cyan-500/20 pb-1">
                Device Notifications Log
              </h4>

              {systemStatus.notifications.map((n) => (
                <div
                  key={n.id}
                  className="p-3 rounded-xl bg-slate-950/70 border border-cyan-500/20 flex flex-col gap-1"
                >
                  <div className="flex items-center justify-between font-bold text-cyan-300">
                    <span>
                      [{n.app}] {n.title}
                    </span>
                    <span className="text-[10px] text-cyan-500/70">{n.time}</span>
                  </div>
                  <p className="text-cyan-400/80 text-[11px]">{n.text}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
