/**
 * Progresión de conjuros por clase y nivel (reglas 2024 / SRD 5.2.1).
 * Funciones puras: sin Angular, se pueden probar con node.
 */

export interface SpellcastingProfile {
  /** Lista de conjuros de la que elige (slug de /content/spells?class=). */
  listClass: string;
  /** Trucos que conoce a este nivel. */
  cantrips: number;
  /** Conjuros de nivel 1+ que puede tener preparados. */
  prepared: number;
  /** Nivel de conjuro más alto al que tiene acceso. */
  maxSpellLevel: number;
  /** Espacios de conjuro por nivel de conjuro. */
  slots: Record<number, number>;
  /** El brujo recupera sus espacios con un descanso corto y todos son del mismo nivel. */
  pactMagic: boolean;
}

const norm = (s: string | undefined | null) =>
  (s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

const byLevel = (values: number[]) => (level: number) => values[Math.min(Math.max(level, 1), 20) - 1] ?? 0;

// Espacios de un lanzador completo por nivel de personaje: [n1..n9]
const FULL_SLOTS = [
  [2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2],
  [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 3, 1, 1, 1, 1], [4, 3, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 2, 1, 1],
];
// Paladín y explorador (nivel de lanzador = la mitad, redondeando hacia arriba)
const HALF_SLOTS = [
  [2], [2], [3], [3], [4, 2], [4, 2], [4, 3], [4, 3], [4, 3, 2], [4, 3, 2], [4, 3, 3], [4, 3, 3], [4, 3, 3, 1],
  [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2], [4, 3, 3, 3, 2],
];
// Caballero arcano / embaucador arcano (desde el nivel 3)
const THIRD_SLOTS = [
  [], [], [2], [3], [3], [3], [4, 2], [4, 2], [4, 2], [4, 3], [4, 3], [4, 3], [4, 3, 2], [4, 3, 2], [4, 3, 2],
  [4, 3, 3], [4, 3, 3], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 1],
];

const FULL_PREPARED = [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22];
const tiered = (base: number) => byLevel(Array.from({ length: 20 }, (_, i) => base + (i + 1 >= 4 ? 1 : 0) + (i + 1 >= 10 ? 1 : 0)));

const toSlots = (row: number[]): Record<number, number> =>
  Object.fromEntries(row.map((n, i) => [i + 1, n]).filter(([, n]) => n > 0));

function full(listClass: string, cantrips: (l: number) => number, prepared: number[], level: number): SpellcastingProfile {
  const row = FULL_SLOTS[level - 1];
  return { listClass, cantrips: cantrips(level), prepared: byLevel(prepared)(level), maxSpellLevel: row.length, slots: toSlots(row), pactMagic: false };
}

/** Devuelve el perfil de lanzador o null si el personaje no lanza conjuros. */
export function getSpellcastingProfile(className: string, subclass: string | undefined | null, rawLevel: number): SpellcastingProfile | null {
  const level = Math.min(Math.max(Math.floor(rawLevel) || 1, 1), 20);
  const c = norm(className);
  const sub = norm(subclass);

  if (c.includes('mago')) {
    return full('wizard', tiered(3), [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 18, 19, 21, 22, 23, 24, 25], level);
  }
  if (c.includes('hechicero')) {
    return full('sorcerer', tiered(4), [2, 4, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22], level);
  }
  if (c.includes('bardo')) return full('bard', tiered(2), FULL_PREPARED, level);
  if (c.includes('clerigo')) return full('cleric', tiered(3), FULL_PREPARED, level);
  if (c.includes('druida')) return full('druid', tiered(2), FULL_PREPARED, level);

  if (c.includes('brujo')) {
    const slotLevel = level >= 9 ? 5 : level >= 7 ? 4 : level >= 5 ? 3 : level >= 3 ? 2 : 1;
    const count = level >= 17 ? 4 : level >= 11 ? 3 : level >= 2 ? 2 : 1;
    return {
      listClass: 'warlock',
      cantrips: tiered(2)(level),
      prepared: byLevel([2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15])(level),
      maxSpellLevel: slotLevel,
      slots: { [slotLevel]: count },
      pactMagic: true,
    };
  }

  if (c.includes('paladin') || c.includes('explorador')) {
    const row = HALF_SLOTS[level - 1];
    return {
      listClass: c.includes('paladin') ? 'paladin' : 'ranger',
      cantrips: 0,
      prepared: byLevel([2, 3, 4, 5, 6, 6, 7, 7, 9, 9, 10, 10, 11, 11, 12, 12, 14, 14, 15, 15])(level),
      maxSpellLevel: row.length,
      slots: toSlots(row),
      pactMagic: false,
    };
  }

  // Subclases que lanzan conjuros de la lista del mago
  const isEldritchKnight = c.includes('guerrero') && sub.includes('arcano');
  const isArcaneTrickster = c.includes('picaro') && sub.includes('arcano');
  if ((isEldritchKnight || isArcaneTrickster) && level >= 3) {
    const row = THIRD_SLOTS[level - 1];
    return {
      listClass: 'wizard',
      cantrips: isArcaneTrickster ? (level >= 10 ? 4 : 3) : (level >= 10 ? 3 : 2),
      prepared: byLevel([0, 0, 3, 4, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 11, 11, 11, 12, 13])(level),
      maxSpellLevel: row.length,
      slots: toSlots(row),
      pactMagic: false,
    };
  }

  return null;
}

/** Cuántos trucos y conjuros le faltan por elegir con su selección actual. */
export function pendingChoices(profile: SpellcastingProfile, chosen: { level: number }[]) {
  const cantrips = chosen.filter((s) => s.level === 0).length;
  const prepared = chosen.filter((s) => s.level > 0).length;
  return {
    cantripsChosen: cantrips,
    preparedChosen: prepared,
    cantripsLeft: Math.max(0, profile.cantrips - cantrips),
    preparedLeft: Math.max(0, profile.prepared - prepared),
    cantripsOver: Math.max(0, cantrips - profile.cantrips),
    preparedOver: Math.max(0, prepared - profile.prepared),
  };
}
