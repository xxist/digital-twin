export type Locale = 'en' | 'es' | 'fr' | 'de' | 'ja' | 'zh';

export const LOCALE_NAMES: Record<Locale, string> = {
  en: 'English',
  es: 'Español',
  fr: 'Français',
  de: 'Deutsch',
  ja: '日本語',
  zh: '中文',
};

const translations: Record<Locale, Record<string, string>> = {
  en: {
    'chat.placeholder': 'Ask me anything...',
    'chat.send': 'Send',
    'chat.stop': 'Stop',
    'chat.emptyState': "Start a conversation with the AI digital twin.",
    'chat.tryAsking': 'Try asking',
    'hero.tagline': 'Ask me anything about my experience, projects, or design philosophy.',
    'hero.startChat': 'Start a Conversation',
    'hero.analyzeJD': 'Analyze a Job Description',
    'jd.title': 'Analyze Job Description',
    'jd.analyze': 'Analyze Fit',
    'jd.placeholder': 'Paste a job description here...',
    'calendar.cta': 'Want to chat live? Book a time \u2192',
    'calendar.book': 'Book a Call',
  },
  es: {
    'chat.placeholder': 'Pregúntame cualquier cosa...',
    'chat.send': 'Enviar',
    'chat.stop': 'Detener',
    'chat.emptyState': 'Inicia una conversación con el gemelo IA digital.',
    'chat.tryAsking': 'Intenta preguntar',
    'hero.tagline': 'Pregúntame sobre mi experiencia, proyectos o filosofía de diseño.',
    'hero.startChat': 'Iniciar Conversación',
    'hero.analyzeJD': 'Analizar Descripción del Puesto',
    'jd.title': 'Analizar Descripción del Puesto',
    'jd.analyze': 'Analizar Ajuste',
    'jd.placeholder': 'Pega una descripción del puesto aquí...',
    'calendar.cta': '¿Quieres charlar en vivo? Reserva un horario \u2192',
    'calendar.book': 'Reservar una Llamada',
  },
  fr: {
    'chat.placeholder': "Demandez-moi n'importe quoi...",
    'chat.send': 'Envoyer',
    'chat.stop': 'Arrêter',
    'chat.emptyState': 'Démarrez une conversation avec le jumeau IA digital.',
    'chat.tryAsking': 'Essayez de demander',
    'hero.tagline': 'Posez-moi des questions sur mon expérience, mes projets ou ma philosophie de design.',
    'hero.startChat': 'Démarrer une Conversation',
    'hero.analyzeJD': "Analyser une Offre d'Emploi",
    'jd.title': "Analyser une Offre d'Emploi",
    'jd.analyze': "Analyser l'Adéquation",
    'jd.placeholder': 'Collez une description de poste ici...',
    'calendar.cta': 'Envie de discuter en direct ? Réservez un créneau \u2192',
    'calendar.book': 'Réserver un Appel',
  },
  de: {
    'chat.placeholder': 'Frag mich etwas...',
    'chat.send': 'Senden',
    'chat.stop': 'Stoppen',
    'chat.emptyState': 'Starte ein Gespräch mit dem KI-Zwilling.',
    'chat.tryAsking': 'Versuche zu fragen',
    'hero.tagline': 'Frag mich über meine Erfahrung, Projekte oder Designphilosophie.',
    'hero.startChat': 'Gespräch Starten',
    'hero.analyzeJD': 'Stellenbeschreibung Analysieren',
    'jd.title': 'Stellenbeschreibung Analysieren',
    'jd.analyze': 'Passung Analysieren',
    'jd.placeholder': 'Stellenbeschreibung hier einfügen...',
    'calendar.cta': 'Möchtest du live chatten? Buche einen Termin \u2192',
    'calendar.book': 'Anruf Buchen',
  },
  ja: {
    'chat.placeholder': '何でも聞いてください...',
    'chat.send': '送信',
    'chat.stop': '停止',
    'chat.emptyState': 'AIデジタルツインと会話を始めましょう。',
    'chat.tryAsking': '質問してみてください',
    'hero.tagline': '経験、プロジェクト、デザイン哲学について何でも聞いてください。',
    'hero.startChat': '会話を始める',
    'hero.analyzeJD': '求人情報を分析',
    'jd.title': '求人情報を分析',
    'jd.analyze': '適合度を分析',
    'jd.placeholder': '求人情報をここに貼り付けてください...',
    'calendar.cta': 'ライブで話しませんか？予約する \u2192',
    'calendar.book': '通話を予約',
  },
  zh: {
    'chat.placeholder': '随便问我什么...',
    'chat.send': '发送',
    'chat.stop': '停止',
    'chat.emptyState': '与AI数字分身开始对话。',
    'chat.tryAsking': '试着问',
    'hero.tagline': '问我关于我的经验、项目或设计理念的任何问题。',
    'hero.startChat': '开始对话',
    'hero.analyzeJD': '分析职位描述',
    'jd.title': '分析职位描述',
    'jd.analyze': '分析匹配度',
    'jd.placeholder': '在此粘贴职位描述...',
    'calendar.cta': '想要实时聊天？预约时间 \u2192',
    'calendar.book': '预约通话',
  },
};

let currentLocale: Locale = 'en';

export function setLocale(locale: Locale) {
  currentLocale = locale;
  if (typeof window !== 'undefined') {
    localStorage.setItem('locale', locale);
  }
}

export function getLocale(): Locale {
  return currentLocale;
}

export function initLocale(): Locale {
  if (typeof window === 'undefined') return 'en';
  const stored = localStorage.getItem('locale') as Locale | null;
  if (stored && stored in LOCALE_NAMES) {
    currentLocale = stored;
    return stored;
  }
  const browserLang = navigator.language.split('-')[0] as Locale;
  if (browserLang in LOCALE_NAMES) {
    currentLocale = browserLang;
    return browserLang;
  }
  return 'en';
}

export function t(key: string): string {
  return translations[currentLocale]?.[key] || translations.en[key] || key;
}
