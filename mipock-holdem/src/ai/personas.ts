import type { AiStyle, PersonaId } from '../engine/types'

export type Persona = {
  id: PersonaId
  vpip: number
  aggression: number
  bluff: number
}

export const PERSONAS: Record<PersonaId, Persona> = {
  tight: { id: 'tight', vpip: 0.28, aggression: 0.25, bluff: 0.08 },
  loose: { id: 'loose', vpip: 0.55, aggression: 0.35, bluff: 0.15 },
  maniac: { id: 'maniac', vpip: 0.7, aggression: 0.65, bluff: 0.3 },
}

export function personasForStyle(style: AiStyle, aiCount: number): Persona[] {
  if (style === 'tight') return Array.from({ length: aiCount }, () => PERSONAS.tight)
  if (style === 'loose') return Array.from({ length: aiCount }, () => PERSONAS.loose)
  const ids: PersonaId[] = ['tight', 'loose', 'maniac']
  return Array.from({ length: aiCount }, (_, i) => PERSONAS[ids[i % ids.length]!])
}
