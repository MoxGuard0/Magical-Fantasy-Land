import { CardDef } from "./types";

export const CARD_DATABASE: Record<string, CardDef> = {
  ember_monk: {
    id: 'ember_monk',
    name: 'Ember Monk',
    maxHp: 85,
    rarity: 'Common',
    element: 'Fire',
    attackText: 'Deal 24 damage. If target is poisoned, deal +12 damage.',
    passiveText: 'Fire allies gain +2 attack.',
  },

  magma_brute: {
    id: 'magma_brute',
    name: 'Magma Brute',
    maxHp: 155,
    rarity: 'Uncommon',
    element: 'Fire',
    attackText: 'Deal 32 damage to frontmost enemy. Gain 8 armor.',
    passiveText: 'Earth allies gain +10 max HP.',
  },

  inferno_witch: {
    id: 'inferno_witch',
    name: 'Inferno Witch',
    maxHp: 95,
    rarity: 'Rare',
    element: 'Fire',
    attackText: 'Deal 18 damage to all enemies and apply 1 poison.',
    passiveText: 'Whenever an enemy dies, gain +4 attack.',
  },

  phoenix_knight: {
    id: 'phoenix_knight',
    name: 'Phoenix Knight',
    maxHp: 130,
    rarity: 'Epic',
    element: 'Fire',
    attackText: 'Deal 30 damage and heal self for 20.',
    passiveText: 'The first time this dies, revive with 40 HP.',
  },

  tidal_priest: {
    id: 'tidal_priest',
    name: 'Tidal Priest',
    maxHp: 100,
    rarity: 'Common',
    element: 'Water',
    attackText: 'Deal 20 damage and heal weakest ally for 16.',
    passiveText: 'Water allies heal 4 HP each turn.',
  },

  frost_sniper: {
    id: 'frost_sniper',
    name: 'Frost Sniper',
    maxHp: 80,
    rarity: 'Uncommon',
    element: 'Water',
    attackText: 'Deal 38 damage. 25% chance to stun.',
    passiveText: 'Air allies gain +5% crit chance.',
  },

  river_serpent: {
    id: 'river_serpent',
    name: 'River Serpent',
    maxHp: 120,
    rarity: 'Rare',
    element: 'Water',
    attackText: 'Deal 26 damage and splash 12 damage to another enemy.',
    passiveText: 'Whenever you heal, gain +2 attack.',
  },

  monsoon_sage: {
    id: 'monsoon_sage',
    name: 'Monsoon Sage',
    maxHp: 105,
    rarity: 'Epic',
    element: 'Water',
    attackText: 'Heal all allies for 12 and stun a random enemy.',
    passiveText: 'Water and Air allies gain +10% dodge chance.',
  },

  stone_guardian: {
    id: 'stone_guardian',
    name: 'Stone Guardian',
    maxHp: 180,
    rarity: 'Common',
    element: 'Earth',
    attackText: 'Deal 20 damage and gain 15 armor.',
    passiveText: 'Earth allies gain +5 armor each turn.',
  },

  crystal_druid: {
    id: 'crystal_druid',
    name: 'Crystal Druid',
    maxHp: 115,
    rarity: 'Uncommon',
    element: 'Nature',
    attackText: 'Deal 24 damage and heal all allies for 8.',
    passiveText: 'Whenever an ally heals, gain +5 armor.',
  },

  quake_titan: {
    id: 'quake_titan',
    name: 'Quake Titan',
    maxHp: 210,
    rarity: 'Epic',
    element: 'Earth',
    attackText: 'Deal 42 damage to frontmost enemy and 14 to all others.',
    passiveText: 'Earth allies deal +4 damage.',
  },

  grave_moss: {
    id: 'grave_moss',
    name: 'Grave Moss',
    maxHp: 135,
    rarity: 'Rare',
    element: 'Nature',
    attackText: 'Deal 18 damage and apply 3 poison.',
    passiveText: 'When any unit dies, heal self for 10.',
  },

  storm_rogue: {
    id: 'storm_rogue',
    name: 'Storm Rogue',
    maxHp: 85,
    rarity: 'Common',
    element: 'Air',
    attackText: 'Deal 28 damage. 30% chance to attack again.',
    passiveText: 'Air allies gain +8% dodge chance.',
  },

  skycaller: {
    id: 'skycaller',
    name: 'Skycaller',
    maxHp: 95,
    rarity: 'Rare',
    element: 'Air',
    attackText: 'Deal 22 damage to all enemies. 20% stun chance on each.',
    passiveText: 'Whenever an enemy is stunned, gain +3 attack.',
  },

  zephyr_fox: {
    id: 'zephyr_fox',
    name: 'Zephyr Fox',
    maxHp: 70,
    rarity: 'Uncommon',
    element: 'Air',
    attackText: 'Deal 20 damage and gain 50% dodge chance.',
    passiveText: 'Air allies gain +2 attack.',
  },

  thunder_alchemist: {
    id: 'thunder_alchemist',
    name: 'Thunder Alchemist',
    maxHp: 100,
    rarity: 'Epic',
    element: 'Lightning',
    attackText: 'Deal 26 damage. If target is poisoned or stunned, deal +18.',
    passiveText: 'Fire, Water, and Air allies gain +1 attack.',
  },

  obsidian_turtle: {
    id: 'obsidian_turtle',
    name: 'Obsidian Turtle',
    maxHp: 200,
    rarity: 'Rare',
    element: 'Earth',
    attackText: 'Deal 16 damage and reflect 12 damage next hit.',
    passiveText: 'Earth and Water allies gain +6 armor.',
  },

  steam_engineer: {
    id: 'steam_engineer',
    name: 'Steam Engineer',
    maxHp: 110,
    rarity: 'Uncommon',
    element: 'Fire',
    attackText: 'Deal 24 damage and heal all allies for 6.',
    passiveText: 'Fire and Water allies gain +2 attack.',
  },

  ash_tempest: {
    id: 'ash_tempest',
    name: 'Ash Tempest',
    maxHp: 125,
    rarity: 'Legendary',
    element: 'Fire',
    attackText: 'Deal 30 damage to all enemies. Burned enemies are stunned.',
    passiveText: 'Fire and Air allies gain +4 attack.',
  },

  worldbloom: {
    id: 'worldbloom',
    name: 'Worldbloom',
    maxHp: 160,
    rarity: 'Legendary',
    element: 'Nature',
    attackText: 'Heal all allies for 20 and deal 20 damage to all enemies.',
    passiveText: 'All elemental allies gain +2 attack and +5 max HP.',
  },
};

export const STARTER_CARDS = ['ember_monk', 'stone_guardian', 'tidal_priest'];
