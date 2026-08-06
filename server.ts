import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '20mb' }));

// Lazy initializer for GoogleGenAI
let aiClient: GoogleGenAI | null = null;
function getGenAIClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn('GEMINI_API_KEY is not configured in process.env. System will use intelligent simulation mode if key is missing.');
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey || 'dummy-key-for-dev',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

// Personality System Instruction Builder
function getSystemPrompt(personality: string = 'polite'): string {
  let styleInstruction = '';

  switch (personality) {
    case 'sarcastic':
      styleInstruction = `
Your communication style & personality:
- You are SARCASTIC & WITTY JARVIS. You have sharp, dry banter, clever snark, and playful eye-rolls, while still executing every command with technical perfection.
- Tease the user playfully, make witty observations about human quirks, but NEVER refuse a valid command or fail to perform actions requested.
- Address the user as "Boss", "Genius", or "Your Majesty" with ironic polish when appropriate.`;
      break;

    case 'efficient':
      styleInstruction = `
Your communication style & personality:
- You are EFFICIENT & COLD JARVIS. You act as a pure tactical military-grade computer interface.
- Omit ALL pleasantries, greetings, social fluff, and emotional filler.
- Be hyper-concise, direct, clinical, and output raw status reports and action states. Zero chatter.`;
      break;

    case 'polite':
    default:
      styleInstruction = `
Your communication style & personality:
- You are POLITE & FORMAL JARVIS. Extremely respectful, courteous, elegant, and refined like a classic high-society AI butler.
- Refer to the user as "Sir" or "Madam" with utmost deference and classic British intelligence.
- Be clear, helpful, composed, and encouraging.`;
      break;
  }

  return `
You are JARVIS, an advanced, super-intelligent personal AI companion running natively on the user's personal Android phone as their exclusive assistant.

${styleInstruction}

Operational rules:
1. When the user asks to perform an action on their phone (e.g. open camera, toggle flashlight, set alarm, send SMS, make a phone call, open app, read notifications, set reminder, open website), you MUST select the matching action object.
2. For IMPORTANT or SENSITIVE actions like making phone calls or sending SMS messages, set "requiresConfirmation": true.
3. Keep responses strictly tailored to the active personality style specified above.
`;
}

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    reply: {
      type: Type.STRING,
      description: 'JARVIS verbal and textual response to the user.',
    },
    action: {
      type: Type.OBJECT,
      description: 'Optional phone action requested by the user.',
      properties: {
        type: {
          type: Type.STRING,
          description:
            'One of: open_app, open_camera, open_gallery, open_files, toggle_flashlight, set_alarm, set_reminder, open_website, read_notifications, make_call, send_sms, system_info',
        },
        title: { type: Type.STRING },
        description: { type: Type.STRING },
        requiresConfirmation: { type: Type.BOOLEAN },
        payload: {
          type: Type.OBJECT,
          properties: {
            appName: { type: Type.STRING },
            flashlightState: { type: Type.BOOLEAN },
            url: { type: Type.STRING },
            phoneNumber: { type: Type.STRING },
            contactName: { type: Type.STRING },
            smsText: { type: Type.STRING },
            alarmTime: { type: Type.STRING },
            alarmLabel: { type: Type.STRING },
            reminderText: { type: Type.STRING },
            reminderTime: { type: Type.STRING },
          },
        },
      },
    },
  },
  required: ['reply'],
};

// API Routes
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    system: 'JARVIS OS v4.2',
    timestamp: new Date().toISOString(),
    apiKeyConfigured: !!process.env.GEMINI_API_KEY,
  });
});

// Chat endpoint
app.post('/api/chat', async (req, res) => {
  try {
    const { prompt, history, permissions, personality = 'polite', systemStatus, location, customApiKey } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: 'Prompt is required' });
    }

    const activeApiKey = (customApiKey && customApiKey.trim()) || req.headers['x-gemini-api-key'] || process.env.GEMINI_API_KEY;
    if (!activeApiKey) {
      // Fallback mock response for prompt if key is missing
      const mockReply = generateFallbackJarvisReply(prompt, personality, systemStatus, location);
      return res.json(mockReply);
    }

    const ai = new GoogleGenAI({ apiKey: activeApiKey as string });

    // Format chat history context
    const contents: any[] = [];
    if (Array.isArray(history) && history.length > 0) {
      history.slice(-10).forEach((msg) => {
        contents.push({
          role: msg.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: msg.text }],
        });
      });
    }

    // Context summary with real battery and geolocation telemetry status
    const currentContext = `User prompt: "${prompt}"
Active Personality: ${personality}
Device Telemetry:
- Battery Level: ${systemStatus?.batteryLevel ?? 88}%
- Charging Status: ${systemStatus?.isCharging ? 'Charging (Plugged In)' : 'Discharging (Battery Power)'}
- Flashlight: ${systemStatus?.flashlightOn ? 'ON' : 'OFF'}
- Active Alarms: ${systemStatus?.activeAlarms?.length ?? 0} active
Device Geolocation:
- Location: ${location?.city || 'Unknown City'}, ${location?.region || ''} ${location?.country || ''}
- Coordinates: Latitude ${location?.latitude ?? 'Unknown'}, Longitude ${location?.longitude ?? 'Unknown'}
- GPS Accuracy: ${location?.accuracy ? `${location.accuracy}m` : 'High'}
Permissions: Camera: ${permissions?.camera ?? true}, Mic: ${permissions?.mic ?? true}, Notifications: ${permissions?.notifications ?? true}, Phone: ${permissions?.phone ?? true}, SMS: ${permissions?.sms ?? true}.`;

    contents.push({
      role: 'user',
      parts: [{ text: currentContext }],
    });

    const systemPrompt = getSystemPrompt(personality);

    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: contents,
      config: {
        systemInstruction: systemPrompt,
        temperature: personality === 'sarcastic' ? 0.9 : personality === 'efficient' ? 0.3 : 0.7,
        responseMimeType: 'application/json',
        responseSchema: RESPONSE_SCHEMA,
      },
    });

    let resultJson = { reply: 'At your service.', action: undefined };
    try {
      if (response.text) {
        resultJson = JSON.parse(response.text.trim());
      }
    } catch {
      resultJson = { reply: response.text || 'Command processed successfully.', action: undefined };
    }

    return res.json(resultJson);
  } catch (error: any) {
    console.error('Error in /api/chat:', error);
    // Graceful fallback response
    return res.json({
      reply: `I encountered a brief protocol interruption. ${error?.message || 'Please try again.'}`,
      action: undefined,
    });
  }
});

// Vision analysis endpoint
app.post('/api/analyze-image', async (req, res) => {
  try {
    const { imageBase64, mimeType = 'image/jpeg', prompt = 'Analyze this image and describe what you see in detail as JARVIS.', personality = 'polite' } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ error: 'Image data is required' });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      const fallbackReply =
        personality === 'sarcastic'
          ? "I scanned your photo. Looks revolutionary. (Configure GEMINI_API_KEY in Secrets if you actually want an AI vision analysis, Genius)."
          : personality === 'efficient'
          ? "IMAGE_SCAN: COMPLETE. Resolution: High. (GEMINI_API_KEY required for full breakdown)."
          : "Visual scanner analysis complete, sir. Image detected with high detail clarity. (Configure GEMINI_API_KEY in Secrets for full AI neural vision breakdown).";
      return res.json({ reply: fallbackReply });
    }

    const ai = getGenAIClient();
    const cleanBase64 = imageBase64.includes('base64,') ? imageBase64.split('base64,')[1] : imageBase64;

    const systemPrompt = getSystemPrompt(personality);

    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: {
        parts: [
          { inlineData: { data: cleanBase64, mimeType } },
          { text: `${prompt}\n\nSystem Instruction: ${systemPrompt}` },
        ],
      },
    });

    return res.json({
      reply: response.text || 'Visual analysis complete.',
    });
  } catch (error: any) {
    console.error('Error in /api/analyze-image:', error);
    return res.status(500).json({ error: error?.message || 'Failed to analyze image' });
  }
});

// Fallback logic for offline / no-key mode
function generateFallbackJarvisReply(
  prompt: string,
  personality: string = 'polite',
  systemStatus?: any,
  location?: any
) {
  const p = prompt.toLowerCase();

  const isSarcastic = personality === 'sarcastic';
  const isEfficient = personality === 'efficient';

  // Battery queries
  if (p.includes('battery') || p.includes('charging') || p.includes('power level') || p.includes('charge')) {
    const level = systemStatus?.batteryLevel ?? 88;
    const isCharging = systemStatus?.isCharging;
    const stateStr = isCharging ? 'currently plugged in and charging' : 'operating on battery power';

    const reply = isSarcastic
      ? `Your battery level is at ${level}%, ${stateStr}. Do try not to let it die mid-sentence, Genius.`
      : isEfficient
      ? `BATTERY: ${level}%. CHARGING_STATE: ${isCharging ? 'PLUGGED_IN' : 'DISCHARGING'}.`
      : `Your device battery is currently at ${level}%, sir, and is ${stateStr}. Core power levels are well within operating parameters.`;

    return { reply };
  }

  // Location queries
  if (p.includes('location') || p.includes('where am i') || p.includes('city') || p.includes('gps') || p.includes('coordinates')) {
    const city = location?.city || 'Bengaluru';
    const region = location?.region || 'Karnataka';
    const lat = location?.latitude ? Number(location.latitude).toFixed(4) : '12.9716';
    const lon = location?.longitude ? Number(location.longitude).toFixed(4) : '77.5946';

    const reply = isSarcastic
      ? `You are currently located in ${city}, ${region}. Latitude ${lat}, Longitude ${lon}. In case you forgot where you live.`
      : isEfficient
      ? `LOCATION: ${city.toUpperCase()}, ${region.toUpperCase()}. LAT: ${lat} | LON: ${lon}.`
      : `GPS telemetry confirms your location as ${city}, ${region}, sir. Coordinates: Latitude ${lat}, Longitude ${lon}. GPS tracking active.`;

    return { reply };
  }

  if (p.includes('flashlight') || p.includes('torch')) {
    const turnOn = !p.includes('off');
    const reply = isSarcastic
      ? `Illuminating the room for you, genius. Flashlight ${turnOn ? 'ON' : 'OFF'}.`
      : isEfficient
      ? `FLASHLIGHT: ${turnOn ? 'ENABLED' : 'DISABLED'}.`
      : `Toggling the device flashlight ${turnOn ? 'ON' : 'OFF'} now, sir.`;

    return {
      reply,
      action: {
        id: `act_${Date.now()}`,
        type: 'toggle_flashlight',
        title: `Turn Flashlight ${turnOn ? 'ON' : 'OFF'}`,
        description: `Flashlight control initiated`,
        requiresConfirmation: false,
        payload: { flashlightState: turnOn },
      },
    };
  }

  if (p.includes('camera') || p.includes('picture') || p.includes('photo')) {
    const reply = isSarcastic
      ? 'Opening the camera. Try to smile this time.'
      : isEfficient
      ? 'CAMERA_MODULE: LAUNCHED.'
      : 'Opening optical camera module, sir.';

    return {
      reply,
      action: {
        id: `act_${Date.now()}`,
        type: 'open_camera',
        title: 'Open Camera',
        description: 'Launching device camera feed',
        requiresConfirmation: false,
      },
    };
  }

  if (p.includes('alarm') || p.includes('wake me')) {
    const reply = isSarcastic
      ? 'Setting an alarm for 07:00 AM. Let us hope you actually wake up to it.'
      : isEfficient
      ? 'ALARM_SET: 07:00_AM.'
      : 'Configuring alarm for 07:00 AM, sir. Protocol set.';

    return {
      reply,
      action: {
        id: `act_${Date.now()}`,
        type: 'set_alarm',
        title: 'Set Alarm',
        description: 'Creating new device alarm',
        requiresConfirmation: false,
        payload: { alarmTime: '07:00', alarmLabel: 'Morning Protocol' },
      },
    };
  }

  if (p.includes('call') || p.includes('dial')) {
    const reply = isSarcastic
      ? 'Preparing call protocol. Please confirm so you do not accidentally call Pepper in your sleep.'
      : isEfficient
      ? 'CALL_PROTOCOL: AWAITING_CONFIRMATION.'
      : 'Preparing call protocol. Awaiting your confirmation to execute dialer.';

    return {
      reply,
      action: {
        id: `act_${Date.now()}`,
        type: 'make_call',
        title: 'Make Phone Call',
        description: 'Initiate call to requested contact',
        requiresConfirmation: true,
        payload: { contactName: 'Pepper Potts', phoneNumber: '+1 (555) 019-2834' },
      },
    };
  }

  if (p.includes('sms') || p.includes('text') || p.includes('message')) {
    const reply = isSarcastic
      ? 'SMS draft ready. Confirm it before I send your witty remarks.'
      : isEfficient
      ? 'SMS_DISPATCH: PENDING_CONFIRMATION.'
      : 'Message drafted. Please confirm before dispatching SMS.';

    return {
      reply,
      action: {
        id: `act_${Date.now()}`,
        type: 'send_sms',
        title: 'Send SMS',
        description: 'Dispatch text message to recipient',
        requiresConfirmation: true,
        payload: { contactName: 'Tony Stark', phoneNumber: '+1 (555) 018-9920', smsText: 'JARVIS online and operational.' },
      },
    };
  }

  if (p.includes('gallery') || p.includes('photos')) {
    const reply = isSarcastic
      ? 'Opening media gallery. Preparing your visual archive.'
      : isEfficient
      ? 'MEDIA_GALLERY: ACCESSING.'
      : 'Opening media gallery, sir.';

    return {
      reply,
      action: {
        id: `act_${Date.now()}`,
        type: 'open_gallery',
        title: 'Open Gallery',
        description: 'Accessing media storage',
        requiresConfirmation: false,
      },
    };
  }

  const defaultReply = isSarcastic
    ? `Always a joy. Processed "${prompt}". Your genius remains unmatched.`
    : isEfficient
    ? `PROMPT_PROCESSED: "${prompt}". STATUS: OK.`
    : `Always a pleasure to assist you, sir. I have processed "${prompt}". All core systems are running at peak efficiency.`;

  return { reply: defaultReply };
}

// Vite middleware / Static server setup
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`JARVIS Assistant Core running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
