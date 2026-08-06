export type OrbState = 'idle' | 'listening' | 'thinking' | 'speaking';

export type ActionType =
  | 'open_app'
  | 'open_camera'
  | 'open_gallery'
  | 'open_files'
  | 'toggle_flashlight'
  | 'set_alarm'
  | 'set_reminder'
  | 'open_website'
  | 'read_notifications'
  | 'make_call'
  | 'send_sms'
  | 'system_info';

export interface PhoneAction {
  id: string;
  type: ActionType;
  title: string;
  description: string;
  payload?: {
    appName?: string;
    flashlightState?: boolean;
    url?: string;
    phoneNumber?: string;
    contactName?: string;
    smsText?: string;
    alarmTime?: string;
    alarmLabel?: string;
    reminderText?: string;
    reminderTime?: string;
    notifications?: Array<{ id: string; app: string; title: string; time: string }>;
  };
  requiresConfirmation: boolean;
  status: 'pending' | 'confirmed' | 'cancelled' | 'executed';
  createdAt: number;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  text: string;
  timestamp: number;
  imageUrl?: string;
  audioUrl?: string;
  action?: PhoneAction;
}

export interface SystemStatus {
  batteryLevel: number;
  isCharging: boolean;
  flashlightOn: boolean;
  activeAlarms: Array<{ id: string; time: string; label: string; enabled: boolean }>;
  reminders: Array<{ id: string; text: string; time: string; completed: boolean }>;
  notifications: Array<{ id: string; app: string; title: string; text: string; time: string; read: boolean }>;
  permissions: {
    mic: boolean;
    camera: boolean;
    notifications: boolean;
    phone: boolean;
    sms: boolean;
    storage: boolean;
  };
}

export type PersonalityPreset = 'polite' | 'sarcastic' | 'efficient';

export interface JarvisSettings {
  personality: PersonalityPreset;
  voiceModel: 'jarvis_ai' | 'fish_audio_neural' | 'fish_audio_cyber' | 'fish_audio_deep' | 'standard';
  autoSpeak: boolean;
  voiceSpeed: number;
  voicePitch: number;
  selectedVoiceName: string;
  soundEffects: boolean;
  requireConfirmationForCalls: boolean;
  requireConfirmationForSms: boolean;
  useServerTts: boolean;
  futuristicUiMode: boolean;
  customGeminiApiKey?: string;
  wakeWordEnabled?: boolean;
}
