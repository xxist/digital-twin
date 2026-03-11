export const PERSONAS = {
  default: {
    id: 'default',
    name: 'Casual Professional',
    mood: 'neutral' as const,
    tone: 'casual-professional',
    temperature: 0.7,
    promptModifier: '',
  },
  enthusiastic: {
    id: 'enthusiastic',
    name: 'Enthusiastic',
    mood: 'happy' as const,
    tone: 'energetic',
    temperature: 0.8,
    promptModifier:
      'Be more enthusiastic and energetic in your responses. Use exclamation points occasionally. Show genuine excitement about design and technology topics.',
  },
  formal: {
    id: 'formal',
    name: 'Formal',
    mood: 'neutral' as const,
    tone: 'formal',
    temperature: 0.5,
    promptModifier:
      'Be more formal and measured in your responses. Use precise, professional language. Avoid casual expressions and colloquialisms.',
  },
} as const;

export type PersonaId = keyof typeof PERSONAS;

export function getPersona(id?: string): (typeof PERSONAS)[PersonaId] {
  if (id && id in PERSONAS) return PERSONAS[id as PersonaId];
  return PERSONAS.default;
}

export function getRandomPersona(): PersonaId {
  const ids = Object.keys(PERSONAS) as PersonaId[];
  return ids[Math.floor(Math.random() * ids.length)];
}
