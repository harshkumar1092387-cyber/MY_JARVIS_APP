import React, { useState, useRef } from 'react';
import { Mic, MicOff, Send, Image as ImageIcon, Sparkles } from 'lucide-react';
import { OrbState } from '../types';

interface MicButtonProps {
  orbState: OrbState;
  isListening: boolean;
  transcript: string;
  onStartListening: () => void;
  onStopListening: () => void;
  onSendMessage: (text: string, imageBase64?: string) => void;
}

export const MicButton: React.FC<MicButtonProps> = ({
  orbState,
  isListening,
  transcript,
  onStartListening,
  onStopListening,
  onSendMessage,
}) => {
  const [inputText, setInputText] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSend = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputText.trim() && !selectedImage) return;
    onSendMessage(inputText, selectedImage || undefined);
    setInputText('');
    setSelectedImage(null);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="w-full max-w-xl mx-auto px-4 flex flex-col items-center gap-3 z-20">
      {/* Live STT Transcript overlay banner */}
      {isListening && (
        <div className="w-full bg-cyan-950/80 border border-cyan-500/40 rounded-xl p-3 backdrop-blur-md text-cyan-200 text-xs font-mono flex items-center gap-2 shadow-[0_0_20px_rgba(6,182,212,0.3)] animate-fade-in">
          <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
          <span className="text-cyan-400 font-bold uppercase">Listening:</span>
          <span className="italic truncate flex-1">{transcript || 'Say something to JARVIS...'}</span>
        </div>
      )}

      {/* Selected Image Preview Chip */}
      {selectedImage && (
        <div className="w-full bg-slate-900/90 border border-cyan-500/30 rounded-lg p-2 flex items-center justify-between text-xs text-cyan-300">
          <div className="flex items-center gap-2 overflow-hidden">
            <img src={selectedImage} alt="Attachment" className="w-8 h-8 rounded object-cover border border-cyan-500/40" />
            <span className="truncate">Image attached for vision analysis</span>
          </div>
          <button
            onClick={() => setSelectedImage(null)}
            className="text-cyan-400 hover:text-red-400 font-bold px-2 py-0.5"
          >
            ✕
          </button>
        </div>
      )}

      {/* Primary Interaction Dock */}
      <div className="w-full bg-[#050505]/90 border border-cyan-900/50 rounded-2xl p-2 backdrop-blur-md flex items-center gap-2 shadow-2xl">
        {/* Hidden File Input */}
        <input
          type="file"
          ref={fileInputRef}
          accept="image/*"
          className="hidden"
          onChange={handleImageUpload}
        />

        {/* Vision Attachment Button */}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="p-2.5 rounded-xl bg-cyan-950/30 border border-cyan-900/50 text-cyan-400 hover:border-cyan-400 hover:bg-cyan-900/40 transition-all"
          title="Attach Image for Vision Analysis"
        >
          <ImageIcon className="w-5 h-5" />
        </button>

        {/* Text Input */}
        <form onSubmit={handleSend} className="flex-1 flex items-center">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={isListening ? 'Listening to voice command...' : 'Awaiting prompt or state command...'}
            disabled={isListening}
            className="w-full bg-transparent px-3 py-2 text-xs sm:text-sm text-cyan-100 placeholder-cyan-600 focus:outline-none font-mono"
          />
        </form>

        {/* Microphone Toggle Button */}
        <button
          type="button"
          onClick={isListening ? onStopListening : onStartListening}
          className={`p-3 rounded-xl border transition-all relative group flex items-center justify-center ${
            isListening
              ? 'bg-red-500/20 border-red-500 text-red-400 shadow-[0_0_20px_rgba(239,68,68,0.5)] animate-pulse'
              : 'bg-cyan-400 text-[#050505] font-bold shadow-[0_0_20px_rgba(34,211,238,0.4)] hover:scale-105 active:scale-95'
          }`}
          title={isListening ? 'Stop Voice Input' : 'Start Voice Input'}
        >
          {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>

        {/* Send Button */}
        <button
          type="button"
          onClick={() => handleSend()}
          disabled={!inputText.trim() && !selectedImage}
          className={`p-3 rounded-xl border transition-all ${
            inputText.trim() || selectedImage
              ? 'bg-cyan-950 border-cyan-400 text-cyan-200 font-bold shadow-[0_0_15px_rgba(6,182,212,0.4)] hover:bg-cyan-900'
              : 'bg-cyan-950/20 border-cyan-900/30 text-cyan-700 cursor-not-allowed'
          }`}
          title="Send Command to JARVIS"
        >
          <Send className="w-5 h-5" />
        </button>
      </div>

      {/* Suggested Quick Commands */}
      <div className="flex items-center justify-center gap-2 flex-wrap text-[11px] font-mono text-cyan-400/70">
        <span className="flex items-center gap-1 text-cyan-500/50">
          <Sparkles className="w-3 h-3" /> Quick:
        </span>
        <button
          onClick={() => onSendMessage('Turn on the flashlight')}
          className="hover:text-cyan-300 hover:underline"
        >
          "Turn on flashlight"
        </button>
        <span>•</span>
        <button
          onClick={() => onSendMessage('Set an alarm for 7:00 AM')}
          className="hover:text-cyan-300 hover:underline"
        >
          "Set alarm for 7 AM"
        </button>
        <span>•</span>
        <button
          onClick={() => onSendMessage('Open the camera')}
          className="hover:text-cyan-300 hover:underline"
        >
          "Open camera"
        </button>
        <span>•</span>
        <button
          onClick={() => onSendMessage('Call Pepper Potts')}
          className="hover:text-cyan-300 hover:underline"
        >
          "Call Pepper"
        </button>
      </div>
    </div>
  );
};
