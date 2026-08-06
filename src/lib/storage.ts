import { Message, SystemStatus, JarvisSettings } from '../types';

const CHAT_STORAGE_KEY = 'jarvis_chat_history_v1';
const SETTINGS_STORAGE_KEY = 'jarvis_settings_v1';
const SYSTEM_STATUS_KEY = 'jarvis_system_status_v1';

export const defaultSettings: JarvisSettings = {
  personality: 'polite',
  voiceModel: 'jarvis_ai',
  autoSpeak: true,
  voiceSpeed: 1.05,
  voicePitch: 0.95,
  selectedVoiceName: 'Natural',
  soundEffects: true,
  requireConfirmationForCalls: true,
  requireConfirmationForSms: true,
  useServerTts: false,
  futuristicUiMode: true,
  customGeminiApiKey: '',
  wakeWordEnabled: true,
};

export const defaultSystemStatus: SystemStatus = {
  batteryLevel: 94,
  isCharging: false,
  flashlightOn: false,
  activeAlarms: [
    { id: '1', time: '07:00', label: 'Morning Protocol', enabled: true },
    { id: '2', time: '22:30', label: 'System Backup', enabled: false },
  ],
  reminders: [
    { id: 'r1', text: 'Review security diagnostics', time: '14:00', completed: false },
    { id: 'r2', text: 'Charge phone battery', time: '20:00', completed: false },
  ],
  notifications: [
    { id: 'n1', app: 'Calendar', title: 'Strategy Briefing', text: 'Meeting in 30 minutes', time: '10:00 AM', read: false },
    { id: 'n2', app: 'Messages', title: 'System Alert', text: 'New software patch available', time: '09:15 AM', read: false },
    { id: 'n3', app: 'Battery', title: 'Optimization Complete', text: 'Background tasks optimized', time: '08:00 AM', read: true },
  ],
  permissions: {
    mic: true,
    camera: true,
    notifications: true,
    phone: true,
    sms: true,
    storage: true,
  },
};

export function loadChatHistory(): Message[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CHAT_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveChatHistory(messages: Message[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages.slice(-100)));
  } catch {
    // Ignore quota errors
  }
}

export function loadSettings(): JarvisSettings {
  if (typeof window === 'undefined') return defaultSettings;
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    return raw ? { ...defaultSettings, ...JSON.parse(raw) } : defaultSettings;
  } catch {
    return defaultSettings;
  }
}

export function saveSettings(settings: JarvisSettings) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}

export function loadSystemStatus(): SystemStatus {
  if (typeof window === 'undefined') return defaultSystemStatus;
  try {
    const raw = localStorage.getItem(SYSTEM_STATUS_KEY);
    return raw ? { ...defaultSystemStatus, ...JSON.parse(raw) } : defaultSystemStatus;
  } catch {
    return defaultSystemStatus;
  }
}

export function saveSystemStatus(status: SystemStatus) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SYSTEM_STATUS_KEY, JSON.stringify(status));
  } catch {
    // Ignore
  }
}
