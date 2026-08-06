import React, { useState, useEffect } from 'react';
import {
  Battery,
  BatteryCharging,
  Wifi,
  Flashlight,
  Bell,
  Settings,
  History,
  Grid,
  Camera,
  ShieldCheck,
  ShieldAlert,
  Sparkles,
  Bot,
  Key,
} from 'lucide-react';
import { SystemStatus } from '../types';

interface PhoneHUDProps {
  systemStatus: SystemStatus;
  onToggleFlashlight: () => void;
  onOpenAppLauncher: () => void;
  onOpenSettings: () => void;
  onOpenHistory: () => void;
  onOpenNotifications: () => void;
  onOpenCamera: () => void;
  onOpenGeminiOverlay: () => void;
}

export const PhoneHUD: React.FC<PhoneHUDProps> = ({
  systemStatus,
  onToggleFlashlight,
  onOpenAppLauncher,
  onOpenSettings,
  onOpenHistory,
  onOpenNotifications,
  onOpenCamera,
  onOpenGeminiOverlay,
}) => {
  const [currentTime, setCurrentTime] = useState<string>('');
  const [currentDate, setCurrentDate] = useState<string>('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
      setCurrentDate(
        now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })
      );
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const unreadCount = systemStatus.notifications.filter((n) => !n.read).length;

  return (
    <header className="w-full bg-[#050505]/90 border-b border-cyan-900/50 backdrop-blur-md px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between text-cyan-400 font-mono select-none sticky top-0 z-30 shadow-2xl gap-2">
      {/* Left: J.A.R.V.I.S. Futuristic Box Logo */}
      <div className="flex items-center gap-3">
        <div className="px-4 py-1.5 rounded-lg bg-cyan-950/80 border border-cyan-400/80 text-cyan-200 font-bold tracking-[0.25em] text-sm shadow-[0_0_15px_rgba(34,211,238,0.3)] flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
          J.A.R.V.I.S.
        </div>
        <div className="hidden lg:flex items-center gap-2 text-[10px] text-cyan-600 tracking-wider">
          <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full" />
          <span>CORE ONLINE</span>
        </div>
      </div>

      {/* Right: Navigation Tabs matching image (HOME, DASHBOARD, SETTINGS, ABOUT) & Phone Tools */}
      <div className="flex items-center gap-2 sm:gap-4 text-xs tracking-widest uppercase">
        <div className="flex items-center gap-1.5 sm:gap-3 font-semibold text-[11px] text-cyan-400/80">
          <button
            onClick={() => onOpenHistory()}
            className="px-2.5 py-1 rounded-md hover:text-cyan-200 hover:bg-cyan-900/30 transition-all cursor-pointer"
          >
            HOME
          </button>
          <button
            onClick={() => onOpenAppLauncher()}
            className="px-2.5 py-1 rounded-md hover:text-cyan-200 hover:bg-cyan-900/30 transition-all cursor-pointer"
          >
            DASHBOARD
          </button>
          <button
            onClick={onOpenSettings}
            className="px-2.5 py-1 rounded-md text-cyan-300 hover:text-cyan-100 hover:bg-cyan-900/40 transition-all cursor-pointer border border-cyan-500/30"
          >
            SETTINGS
          </button>
          <button
            onClick={onOpenNotifications}
            className="px-2.5 py-1 rounded-md hover:text-cyan-200 hover:bg-cyan-900/30 transition-all cursor-pointer"
          >
            ABOUT
          </button>
        </div>
      </div>

      {/* Center Clock / Time */}
      <div className="flex items-center gap-2 bg-cyan-950/30 border border-cyan-900/40 rounded-lg px-3 py-1 text-xs font-bold text-cyan-200">
        <span className="text-cyan-400">{currentTime}</span>
        <span className="text-[10px] text-cyan-600 font-normal hidden sm:inline">
          {currentDate}
        </span>
      </div>

      {/* Quick Phone Controls & Telemetry Actions */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        {/* HEY JARVIS GEMINI OVERLAY ACTIVATOR BUTTON */}
        <button
          onClick={onOpenGeminiOverlay}
          className="px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg bg-gradient-to-r from-cyan-500/20 via-purple-500/20 to-cyan-500/20 border border-cyan-400 text-cyan-200 hover:text-white hover:border-cyan-300 transition-all font-bold text-[10px] sm:text-xs flex items-center gap-1.5 shadow-[0_0_15px_rgba(34,211,238,0.3)] animate-pulse cursor-pointer"
          title="Trigger Gemini Pop-Up Overlay ('Hey JARVIS')"
        >
          <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
          <span>HEY JARVIS</span>
        </button>

        {/* Flashlight Quick Toggle */}
        <button
          onClick={onToggleFlashlight}
          className={`p-1.5 sm:p-2 rounded-lg border transition-all ${
            systemStatus.flashlightOn
              ? 'bg-amber-500/20 border-amber-400 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.5)]'
              : 'bg-cyan-950/40 border-cyan-900/50 text-cyan-400/80 hover:border-cyan-400/50 hover:text-cyan-200'
          }`}
          title={systemStatus.flashlightOn ? 'Turn Flashlight Off' : 'Turn Flashlight On'}
        >
          <Flashlight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        </button>

        {/* Camera Quick Button */}
        <button
          onClick={onOpenCamera}
          className="p-1.5 sm:p-2 rounded-lg bg-cyan-950/40 border border-cyan-900/50 text-cyan-400/80 hover:border-cyan-400/50 hover:text-cyan-200 transition-all"
          title="Open Optical Camera / Vision Analyzer"
        >
          <Camera className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        </button>

        {/* App Launcher */}
        <button
          onClick={onOpenAppLauncher}
          className="p-1.5 sm:p-2 rounded-lg bg-cyan-950/40 border border-cyan-900/50 text-cyan-400/80 hover:border-cyan-400/50 hover:text-cyan-200 transition-all"
          title="Open Android Apps Drawer"
        >
          <Grid className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        </button>

        {/* Notifications */}
        <button
          onClick={onOpenNotifications}
          className="relative p-1.5 sm:p-2 rounded-lg bg-cyan-950/40 border border-cyan-900/50 text-cyan-400/80 hover:border-cyan-400/50 hover:text-cyan-200 transition-all"
          title="Notifications Reader"
        >
          <Bell className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 px-1.5 py-0.5 text-[9px] font-bold bg-cyan-400 text-slate-950 rounded-full animate-bounce">
              {unreadCount}
            </span>
          )}
        </button>

        {/* Chat History Panel */}
        <button
          onClick={onOpenHistory}
          className="p-1.5 sm:p-2 rounded-lg bg-cyan-950/40 border border-cyan-900/50 text-cyan-400/80 hover:border-cyan-400/50 hover:text-cyan-200 transition-all"
          title="Chat History Panel"
        >
          <History className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        </button>

        {/* Settings */}
        <button
          onClick={onOpenSettings}
          className="p-1.5 sm:p-2 rounded-lg bg-cyan-950/40 border border-cyan-900/50 text-cyan-400/80 hover:border-cyan-400/50 hover:text-cyan-200 transition-all"
          title="JARVIS & System Settings"
        >
          <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        </button>

        {/* Signal & Battery Indicator */}
        <div className="hidden sm:flex items-center gap-2 text-xs text-cyan-400/90 pl-2 border-l border-cyan-900/50">
          <Wifi className="w-3.5 h-3.5 text-cyan-400/70" />
          <div className="flex items-center gap-1">
            {systemStatus.isCharging ? (
              <BatteryCharging className="w-4 h-4 text-emerald-400" />
            ) : (
              <Battery className="w-4 h-4 text-cyan-400" />
            )}
            <span className="text-[11px]">{systemStatus.batteryLevel}%</span>
          </div>
        </div>
      </div>
    </header>
  );
};
