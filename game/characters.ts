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
  globalCritDamageBonus?: number;
  iceCritDamageBonus?: number;
  waveStartHeal?: number;
  waveStartPoisonAll?: number;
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

export const MAX_CHAR_COPIES = 12;
export const CHAR_BOOST_PER_COPY = 0.02;

export function getCharacterBoostMult(copies: number): number {
  const extra = Math.max(0, Math.min(copies - 1, MAX_CHAR_COPIES - 1));
  return 1 + extra * CHAR_BOOST_PER_COPY;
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

  sylvara: {
    id: 'sylvara',
    name: 'Sylvara',
    title: 'Thornweaver',
    stars: 3,
    element: 'Nature',
    passiveText: 'Nature cards deal +15% more damage.',
    passive: { elementalAttackPct: { Nature: 0.15 } },
    portraitGradient: 'from-green-800 via-emerald-700 to-green-950',
    portraitIcon: '🌿',
  },

  velnara: {
    id: 'velnara',
    name: 'Velnara',
    title: 'Bolt Dancer',
    stars: 3,
    element: 'Lightning',
    passiveText: 'Lightning cards deal +15% more damage.',
    passive: { elementalAttackPct: { Lightning: 0.15 } },
    portraitGradient: 'from-yellow-800 via-amber-600 to-yellow-950',
    portraitIcon: '⚡',
  },

  crystalis: {
    id: 'crystalis',
    name: 'Crystalis',
    title: 'Frostborn',
    stars: 3,
    element: 'Ice',
    passiveText: 'Ice cards deal +15% more damage.',
    passive: { elementalAttackPct: { Ice: 0.15 } },
    portraitGradient: 'from-cyan-800 via-sky-700 to-cyan-950',
    portraitIcon: '❄️',
  },

  ironfang: {
    id: 'ironfang',
    name: 'Ironfang',
    title: 'Forgeborn',
    stars: 3,
    element: 'Metal',
    passiveText: 'Metal cards deal +15% more damage.',
    passive: { elementalAttackPct: { Metal: 0.15 } },
    portraitGradient: 'from-slate-700 via-zinc-600 to-slate-900',
    portraitIcon: '⚙️',
  },

  carlotta: {
    id: 'carlotta',
    name: 'Carlotta',
    title: 'Glacial Sovereign',
    stars: 5,
    element: 'Ice',
    passiveText: 'Ice cards deal +30% more damage and deal double damage on crits. All cards gain +0.5× crit damage.',
    passive: {
      elementalAttackPct: { Ice: 0.30 },
      doubleCritElements: ['Ice'],
      globalCritDamageBonus: 0.5,
    },
    portraitGradient: 'from-cyan-700 via-sky-500 to-indigo-900',
    portraitIcon: '🧊',
  },

  cantarella: {
    id: 'cantarella',
    name: 'Cantarella',
    title: 'Abyssal Siren',
    stars: 5,
    element: 'Water',
    passiveText: 'Water cards deal +30% more damage. At wave start, heal all allies for 12 HP and apply 2 poison stacks to all enemies.',
    passive: {
      elementalAttackPct: { Water: 0.30 },
      waveStartHeal: 12,
      waveStartPoisonAll: 2,
    },
    portraitGradient: 'from-blue-800 via-teal-600 to-blue-950',
    portraitIcon: '🐙',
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

export function loadActiveCharIds(): string[] {
  try {
    const stored = localStorage.getItem('darkRealm_activeChars');
    if (stored) return JSON.parse(stored);
    const legacy = localStorage.getItem('darkRealm_activeChar');
    if (legacy) return [legacy];
    return [];
  } catch {
    return [];
  }
}

export function saveActiveCharIds(ids: string[]): void {
  localStorage.setItem('darkRealm_activeChars', JSON.stringify(ids.slice(0, 3)));
}

export function getActiveCharacters(): CharacterDef[] {
  const ids = loadActiveCharIds();
  return ids.map(id => CHARACTER_DATABASE[id]).filter(Boolean) as CharacterDef[];
}

export function loadActiveCharId(): string {
  return loadActiveCharIds()[0] ?? '';
}

export function saveActiveCharId(id: string): void {
  saveActiveCharIds(id ? [id] : []);
}

export function getActiveCharacter(): CharacterDef | null {
  return getActiveCharacters()[0] ?? null;
}

export function addCharacterPull(charId: string): { isNew: boolean; count: number; wasAtMax: boolean } {
  const owned = loadOwnedCharacters();
  const isNew = !owned[charId];
  const prevCount = owned[charId] ?? 0;
  const wasAtMax = prevCount >= MAX_CHAR_COPIES;
  if (!wasAtMax) {
    owned[charId] = prevCount + 1;
    saveOwnedCharacters(owned);
  }
  return { isNew, count: wasAtMax ? prevCount : owned[charId], wasAtMax };
}

export function pickCharacterByStars(stars: 3 | 4 | 5): CharacterDef {
  const pool = getCharactersByStars(stars);
  return pool[Math.floor(Math.random() * pool.length)];
}

export function applyCharacterPassive(
  card: import('./types').CardInstance,
  passive: CharacterPassiveEffect,
  allPlayerSlots: (import('./types').CardInstance | null)[],
  boostMult: number = 1.0
): void {
  let attackMult = 1.0;

  if (passive.elementalAttackPct && card.element) {
    const pct = (passive.elementalAttackPct[card.element] ?? 0) * boostMult;
    attackMult *= (1 + pct);
  }

  if (passive.globalAttackPct) {
    attackMult *= (1 + passive.globalAttackPct * boostMult);
  }

  if (passive.perLegendaryElemPct && card.element) {
    const { elements, pct } = passive.perLegendaryElemPct;
    if (elements.includes(card.element)) {
      const legendaryCount = allPlayerSlots.filter(c => c?.rarity === 'Legendary').length;
      attackMult *= (1 + pct * boostMult * legendaryCount);
    }
  }

  card.characterAttackMult = (card.characterAttackMult ?? 1.0) * attackMult;

  if (passive.globalCritBonus) {
    card.permanentCritBonus = (card.permanentCritBonus ?? 0) + passive.globalCritBonus * boostMult;
  }

  if (passive.globalDodgePct) {
    card.permanentDodgeChance = (card.permanentDodgeChance ?? 0) + passive.globalDodgePct * boostMult;
  }

  if (passive.globalDRFlat) {
    card.permanentDamageReduction = (card.permanentDamageReduction ?? 0) + passive.globalDRFlat * boostMult;
  }

  if (passive.earthBonusDR && card.element === 'Earth') {
    card.permanentDamageReduction = (card.permanentDamageReduction ?? 0) + passive.earthBonusDR * boostMult;
  }

  if (passive.doubleCritElements && card.element && passive.doubleCritElements.includes(card.element)) {
    card.characterDoubleCrit = true;
  }

  if (passive.globalCritDamageBonus) {
    card.permanentCritDamageBonus = (card.permanentCritDamageBonus ?? 0) + passive.globalCritDamageBonus * boostMult;
  }

  if (passive.iceCritDamageBonus && card.element === 'Ice') {
    card.permanentCritDamageBonus = (card.permanentCritDamageBonus ?? 0) + passive.iceCritDamageBonus * boostMult;
  }
}
