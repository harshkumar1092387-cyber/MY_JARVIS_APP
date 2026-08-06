import React, { useState } from 'react';
import { Message } from '../types';
import { Volume2, Trash2, Download, Search, X, CheckCircle, AlertTriangle, ShieldAlert } from 'lucide-react';
import { speechEngine } from '../lib/speech';

interface ChatHistoryDrawerProps {
  isOpen: boolean;
  messages: Message[];
  onClose: () => void;
  onClearHistory: () => void;
  onConfirmAction: (actionId: string) => void;
  onCancelAction: (actionId: string) => void;
}

export const ChatHistoryDrawer: React.FC<ChatHistoryDrawerProps> = ({
  isOpen,
  messages,
  onClose,
  onClearHistory,
  onConfirmAction,
  onCancelAction,
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  if (!isOpen) return null;

  const filteredMessages = messages.filter((m) =>
    m.text.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleExport = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(messages, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `jarvis_session_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex justify-end animate-fade-in">
      <div className="w-full max-w-md bg-slate-950 border-l border-cyan-500/30 h-full flex flex-col shadow-2xl font-mono">
        {/* Panel Header */}
        <div className="p-4 border-b border-cyan-500/20 flex items-center justify-between bg-slate-900/60">
          <div className="flex items-center gap-2 text-cyan-400">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
            <h2 className="font-bold uppercase tracking-wider text-sm">JARVIS Log Terminal</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleExport}
              className="p-1.5 rounded bg-slate-800 border border-cyan-500/30 text-cyan-400 hover:text-cyan-200"
              title="Export Conversation Logs"
            >
              <Download className="w-4 h-4" />
            </button>
            <button
              onClick={onClearHistory}
              className="p-1.5 rounded bg-slate-800 border border-cyan-500/30 text-red-400 hover:text-red-200"
              title="Clear Terminal Logs"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded bg-slate-800 border border-cyan-500/30 text-cyan-400 hover:text-cyan-200"
              title="Close Terminal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <div className="p-3 border-b border-cyan-500/10 bg-slate-900/30">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-cyan-500/60 absolute left-3" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search chat transcript..."
              className="w-full pl-9 pr-3 py-1.5 bg-slate-900 border border-cyan-500/20 rounded-lg text-xs text-cyan-100 placeholder-cyan-500/50 focus:outline-none focus:border-cyan-400"
            />
          </div>
        </div>

        {/* Messages List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {filteredMessages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-cyan-500/50 text-xs text-center p-6 space-y-2">
              <span>NO LOGS FOUND</span>
              <span className="text-[10px]">Start speaking or typing commands to populate session memory.</span>
            </div>
          ) : (
            filteredMessages.map((msg) => (
              <div
                key={msg.id}
                className={`p-3 rounded-xl border flex flex-col gap-1.5 text-xs ${
                  msg.role === 'user'
                    ? 'bg-slate-900/90 border-cyan-500/20 text-cyan-100 ml-6'
                    : msg.role === 'system'
                    ? 'bg-amber-950/40 border-amber-500/30 text-amber-200'
                    : 'bg-cyan-950/40 border-cyan-500/40 text-cyan-200 mr-4'
                }`}
              >
                {/* Header info */}
                <div className="flex items-center justify-between text-[10px] text-cyan-400/70 border-b border-cyan-500/10 pb-1">
                  <span className="font-bold uppercase tracking-wider">
                    {msg.role === 'user' ? 'YOU' : msg.role === 'system' ? 'SYSTEM' : 'JARVIS'}
                  </span>
                  <div className="flex items-center gap-2">
                    <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    {msg.role === 'assistant' && (
                      <button
                        onClick={() => speechEngine.speak(msg.text)}
                        className="text-cyan-400 hover:text-cyan-200"
                        title="Replay Voice Response"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Attached Image if any */}
                {msg.imageUrl && (
                  <img
                    src={msg.imageUrl}
                    alt="Scan Attachment"
                    className="w-full max-h-48 object-cover rounded border border-cyan-500/30 my-1"
                  />
                )}

                {/* Message Text */}
                <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>

                {/* Phone Action Confirmation Badge / Trigger */}
                {msg.action && (
                  <div className="mt-2 p-2.5 rounded-lg bg-slate-900/90 border border-cyan-500/30 text-xs flex flex-col gap-2">
                    <div className="flex items-center justify-between font-bold text-cyan-300">
                      <span className="flex items-center gap-1.5">
                        <ShieldAlert className="w-4 h-4 text-amber-400" />
                        {msg.action.title}
                      </span>
                      <span
                        className={`text-[9px] px-1.5 py-0.5 rounded uppercase font-bold ${
                          msg.action.status === 'confirmed' || msg.action.status === 'executed'
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : msg.action.status === 'cancelled'
                            ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                            : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        }`}
                      >
                        {msg.action.status}
                      </span>
                    </div>

                    <p className="text-[11px] text-cyan-400/80">{msg.action.description}</p>

                    {/* Confirmation Action Buttons */}
                    {msg.action.status === 'pending' && msg.action.requiresConfirmation && (
                      <div className="flex items-center gap-2 mt-1">
                        <button
                          onClick={() => onConfirmAction(msg.action!.id)}
                          className="flex-1 py-1.5 px-3 rounded bg-emerald-500 text-slate-950 font-bold hover:bg-emerald-400 text-xs flex items-center justify-center gap-1"
                        >
                          <CheckCircle className="w-3.5 h-3.5" /> Confirm & Run
                        </button>
                        <button
                          onClick={() => onCancelAction(msg.action!.id)}
                          className="py-1.5 px-3 rounded bg-slate-800 text-red-400 border border-red-500/30 hover:bg-red-950/40 text-xs"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
