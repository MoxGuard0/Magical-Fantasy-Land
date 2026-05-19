export interface CharacterPassiveEffect {
  elementalAttackPct?: Partial<Record<string, number>>;
  globalAttackPct?: number;
  globalCritBonus?: number;
  globalDodgePct?: number;
  globalDRFlat?: number;
  earthBonusDR?: number;
  legendaryDropBonus?: number;
  perLegendaryElemPct?: { elements: string[]; pct: number };
  enemyDamageTakenPct?: number;
  reviveWeakestAfterWave?: boolean;
  doubleCritElements?: string[];
}

export interface CharacterDef {
  id: string;
  name: string;
  title: string;
  stars: 3 | 4 | 5;
  element?: string;
  passiveText: string;
  passive: CharacterPassiveEffect;
  portraitGradient: string;
  portraitIcon: string;
}

export const CHARACTER_DATABASE: Record<string, CharacterDef> = {
  kira: {
    id: 'kira',
    name: 'Kira',
    title: 'Flame Dancer',
    stars: 3,
    element: 'Fire',
    passiveText: 'Fire cards deal +15% more damage.',
    passive: { elementalAttackPct: { Fire: 0.15 } },
    portraitGradient: 'from-orange-900 via-red-800 to-orange-950',
    portraitIcon: '🔥',
  },
  bron: {
    id: 'bron',
    name: 'Bron',
    title: 'Earthwalker',
    stars: 3,
    element: 'Earth',
    passiveText: 'Earth cards deal +15% more damage.',
    passive: { elementalAttackPct: { Earth: 0.15 } },
    portraitGradient: 'from-stone-800 via-green-900 to-stone-950',
    portraitIcon: '🪨',
  },
  nessa: {
    id: 'nessa',
    name: 'Nessa',
    title: 'Tidecaller',
    stars: 3,
    element: 'Water',
    passiveText: 'Water cards deal +15% more damage.',
    passive: { elementalAttackPct: { Water: 0.15 } },
    portraitGradient: 'from-blue-900 via-teal-800 to-blue-950',
    portraitIcon: '💧',
  },
  zyla: {
    id: 'zyla',
    name: 'Zyla',
    title: 'Stormcaller',
    stars: 3,
    element: 'Air',
    passiveText: 'Air and Lightning cards deal +15% more damage.',
    passive: { elementalAttackPct: { Air: 0.15, Lightning: 0.15 } },
    portraitGradient: 'from-sky-800 via-slate-700 to-sky-950',
    portraitIcon: '💨',
  },
  dravhen: {
    id: 'dravhen',
    name: 'Dravhen',
    title: 'Warblade',
    stars: 4,
    passiveText: 'All cards deal +10% more damage and gain +5% crit chance.',
    passive: { globalAttackPct: 0.10, globalCritBonus: 0.05 },
    portraitGradient: 'from-red-900 via-amber-800 to-red-950',
    portraitIcon: '⚔️',
  },
  caelyx: {
    id: 'caelyx',
    name: 'Caelyx',
    title: 'Arcanist',
    stars: 4,
    passiveText: 'All cards gain +12% dodge chance and +6 damage reduction.',
    passive: { globalDodgePct: 0.12, globalDRFlat: 6 },
    portraitGradient: 'from-purple-900 via-indigo-800 to-purple-950',
    portraitIcon: '🔮',
  },
  torren: {
    id: 'torren',
    name: 'Torren',
    title: 'Ironlord',
    stars: 4,
    element: 'Earth',
    passiveText: 'All cards gain +20 damage reduction. Earth cards gain an additional +8.',
    passive: { globalDRFlat: 20, earthBonusDR: 8 },
    portraitGradient: 'from-zinc-800 via-amber-900 to-zinc-950',
    portraitIcon: '🛡️',
  },
  seraphiel: {
    id: 'seraphiel',
    name: 'Seraphiel',
    title: 'Lightbringer',
    stars: 5,
    passiveText: 'Legendary card reward chance +10%. Each Legendary card in your deck grants all cards +5% Fire and Water attack damage.',
    passive: {
      legendaryDropBonus: 0.10,
      perLegendaryElemPct: { elements: ['Fire', 'Water'], pct: 0.05 },
    },
    portraitGradient: 'from-amber-700 via-yellow-600 to-amber-900',
    portraitIcon: '✨',
  },
  malachar: {
    id: 'malachar',
    name: 'Malachar',
    title: 'Voidborn',
    stars: 5,
    passiveText: 'Enemies take 15% increased damage. After each wave, your weakest card is fully revived.',
    passive: {
      enemyDamageTakenPct: 0.15,
      reviveWeakestAfterWave: true,
    },
    portraitGradient: 'from-violet-950 via-purple-900 to-black',
    portraitIcon: '💀',
  },
  azenrath: {
    id: 'azenrath',
    name: 'Azenrath',
    title: 'Stormlord',
    stars: 5,
    element: 'Lightning',
    passiveText: 'Lightning and Air cards deal double damage on crits. All cards gain +8% crit chance.',
    passive: {
      doubleCritElements: ['Lightning', 'Air'],
      globalCritBonus: 0.08,
    },
    portraitGradient: 'from-yellow-700 via-sky-600 to-yellow-900',
    portraitIcon: '⚡',
  },
};

export const ALL_CHARACTERS = Object.values(CHARACTER_DATABASE);

export function getCharactersByStars(stars: 3 | 4 | 5): CharacterDef[] {
  return ALL_CHARACTERS.filter(c => c.stars === stars);
}

export function loadOwnedCharacters(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem('darkRealm_ownedChars') ?? '{}');
  } catch {
    return {};
  }
}

export function saveOwnedCharacters(owned: Record<string, number>): void {
  localStorage.setItem('darkRealm_ownedChars', JSON.stringify(owned));
}

export function loadActiveCharId(): string {
  return localStorage.getItem('darkRealm_activeChar') ?? '';
}

export function saveActiveCharId(id: string): void {
  localStorage.setItem('darkRealm_activeChar', id);
}

export function getActiveCharacter(): CharacterDef | null {
  const id = loadActiveCharId();
  if (!id) return null;
  return CHARACTER_DATABASE[id] ?? null;
}

export function addCharacterPull(charId: string): { isNew: boolean; count: number } {
  const owned = loadOwnedCharacters();
  const isNew = !owned[charId];
  owned[charId] = (owned[charId] ?? 0) + 1;
  saveOwnedCharacters(owned);
  return { isNew, count: owned[charId] };
}

export function pickCharacterByStars(stars: 3 | 4 | 5): CharacterDef {
  const pool = getCharactersByStars(stars);
  return pool[Math.floor(Math.random() * pool.length)];
}

export function applyCharacterPassive(
  card: import('./types').CardInstance,
  passive: CharacterPassiveEffect,
  allPlayerSlots: (import('./types').CardInstance | null)[]
): void {
  let attackMult = 1.0;

  if (passive.elementalAttackPct && card.element) {
    const pct = passive.elementalAttackPct[card.element] ?? 0;
    attackMult *= (1 + pct);
  }

  if (passive.globalAttackPct) {
    attackMult *= (1 + passive.globalAttackPct);
  }

  if (passive.perLegendaryElemPct && card.element) {
    const { elements, pct } = passive.perLegendaryElemPct;
    if (elements.includes(card.element)) {
      const legendaryCount = allPlayerSlots.filter(c => c?.rarity === 'Legendary').length;
      attackMult *= (1 + pct * legendaryCount);
    }
  }

  card.characterAttackMult = attackMult;

  if (passive.globalCritBonus) {
    card.permanentCritBonus = (card.permanentCritBonus ?? 0) + passive.globalCritBonus;
  }

  if (passive.globalDodgePct) {
    card.permanentDodgeChance = (card.permanentDodgeChance ?? 0) + passive.globalDodgePct;
  }

  if (passive.globalDRFlat) {
    card.permanentDamageReduction = (card.permanentDamageReduction ?? 0) + passive.globalDRFlat;
  }

  if (passive.earthBonusDR && card.element === 'Earth') {
    card.permanentDamageReduction = (card.permanentDamageReduction ?? 0) + passive.earthBonusDR;
  }

  if (passive.doubleCritElements && card.element && passive.doubleCritElements.includes(card.element)) {
    card.characterDoubleCrit = true;
  }
}
