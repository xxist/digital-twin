// UPDATE: Add your project links here — the chat UI renders these as clickable cards
// when the AI mentions a project by name
export const PROJECT_LINKS: Record<string, { url: string; thumbnail?: string; description?: string }> = {
  'Project Alpha': { url: '#', description: 'AI-powered analytics dashboard' },
  'Project Beta': { url: '#', description: 'Design system & component library' },
  'Project Gamma': { url: '#', description: 'E-commerce mobile app' },
};

export const CONFIG = {
  MAX_MESSAGE_LENGTH: 2000,
  MAX_JD_LENGTH: 10000,
  MAX_CHAT_HISTORY: 20,
  MAX_VISIBLE_MESSAGES: 50,
  RATE_LIMIT_CHAT: 20, // per minute
  RATE_LIMIT_TTS: 10,
  RATE_LIMIT_JD: 5,
  RATE_LIMIT_TRANSCRIBE: 10,
  RATE_LIMIT_SESSION: 30,
  RATE_LIMIT_ANALYTICS: 10,
  RATE_LIMIT_MESSAGES: 60,
  TTS_PROVIDER: process.env.NEXT_PUBLIC_TTS_PROVIDER || "cartesia",
  ENABLE_VOICE: process.env.NEXT_PUBLIC_ENABLE_VOICE === "true",
  ENABLE_AVATAR: process.env.NEXT_PUBLIC_ENABLE_AVATAR === "true",
  ENABLE_PERSISTENCE: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
} as const;
