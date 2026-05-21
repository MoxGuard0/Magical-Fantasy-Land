import { CardDef } from "./types";

export const CARD_DATABASE: Record<string, CardDef> = {
  // --- Fire ---
  ember_monk: {
    id: "ember_monk",
    name: "Ember Monk",
    maxHp: 85,
    rarity: "Common",
    element: "Fire",
    attackText: "Deal 24 damage. If target is poisoned, deal +12 damage.",
    passiveText: "Fire allies gain +2 attack.",
  },
  magma_brute: {
    id: "magma_brute",
    name: "Magma Brute",
    maxHp: 155,
    rarity: "Uncommon",
    element: "Fire",
    attackText: "Deal 32 damage to frontmost enemy. Gain 8 armor.",
    passiveText: "Earth allies gain +10 max HP.",
  },
  inferno_witch: {
    id: "inferno_witch",
    name: "Inferno Witch",
    maxHp: 95,
    rarity: "Rare",
    element: "Fire",
    attackText: "Deal 18 damage to all enemies and apply 1 poison.",
    passiveText: "Whenever an enemy dies, gain +4 attack.",
  },
  phoenix_knight: {
    id: "phoenix_knight",
    name: "Phoenix Knight",
    maxHp: 130,
    rarity: "Epic",
    element: "Fire",
    attackText: "Deal 30 damage and heal self for 20.",
    passiveText: "The first time this dies, revive with 40 HP.",
  },
  steam_engineer: {
    id: "steam_engineer",
    name: "Steam Engineer",
    maxHp: 110,
    rarity: "Uncommon",
    element: "Fire",
    attackText: "Deal 24 damage and heal all allies for 6.",
    passiveText: "Fire and Water allies gain +2 attack.",
  },
  ash_tempest: {
    id: "ash_tempest",
    name: "Ash Tempest",
    maxHp: 125,
    rarity: "Legendary",
    element: "Fire",
    attackText: "Deal 30 damage to all enemies. Burned enemies are stunned.",
    passiveText: "Fire and Air allies gain +4 attack.",
  },

  // --- Water ---
  tidal_priest: {
    id: "tidal_priest",
    name: "Tidal Priest",
    maxHp: 100,
    rarity: "Common",
    element: "Water",
    attackText: "Deal 20 damage and heal weakest ally for 16.",
    passiveText: "Water allies heal 4 HP each turn.",
  },
  frost_sniper: {
    id: "frost_sniper",
    name: "Frost Sniper",
    maxHp: 80,
    rarity: "Uncommon",
    element: "Water",
    attackText: "Deal 38 damage. 25% chance to stun.",
    passiveText: "Air allies gain +5% crit chance.",
  },
  river_serpent: {
    id: "river_serpent",
    name: "River Serpent",
    maxHp: 120,
    rarity: "Rare",
    element: "Water",
    attackText: "Deal 26 damage and splash 12 damage to another enemy.",
    passiveText: "Whenever you heal, gain +2 attack.",
  },
  monsoon_sage: {
    id: "monsoon_sage",
    name: "Monsoon Sage",
    maxHp: 105,
    rarity: "Epic",
    element: "Water",
    attackText: "Heal all allies for 12 and stun a random enemy.",
    passiveText: "Water and Air allies gain +10% dodge chance.",
  },

  // --- Earth ---
  stone_guardian: {
    id: "stone_guardian",
    name: "Stone Guardian",
    maxHp: 140,
    rarity: "Common",
    element: "Earth",
    attackText: "Deal 18 damage and gain 10 armor.",
    passiveText: "Earth allies gain +3 armor each turn.",
  },
  quake_titan: {
    id: "quake_titan",
    name: "Quake Titan",
    maxHp: 210,
    rarity: "Epic",
    element: "Earth",
    attackText: "Deal 42 damage to frontmost enemy and 14 to all others.",
    passiveText: "Earth allies deal +4 damage.",
  },
  obsidian_turtle: {
    id: "obsidian_turtle",
    name: "Fallen",
    maxHp: 200,
    rarity: "Rare",
    element: "Earth",
    attackText: "Deal 16 damage and reflect 12 damage next hit.",
    passiveText: "Earth and Water allies gain +6 armor.",
  },

  // --- Air ---
  storm_rogue: {
    id: "storm_rogue",
    name: "Storm Rogue",
    maxHp: 85,
    rarity: "Common",
    element: "Air",
    attackText: "Deal 28 damage. 30% chance to attack again.",
    passiveText: "Air allies gain +8% dodge chance.",
  },
  skycaller: {
    id: "skycaller",
    name: "Skycaller",
    maxHp: 95,
    rarity: "Rare",
    element: "Air",
    attackText: "Deal 22 damage to all enemies. 20% stun chance on each.",
    passiveText: "Whenever an enemy is stunned, gain +3 attack.",
  },
  zephyr_fox: {
    id: "zephyr_fox",
    name: "Zephyr Fox",
    maxHp: 70,
    rarity: "Uncommon",
    element: "Air",
    attackText: "Deal 20 damage and gain 50% dodge chance.",
    passiveText: "Air allies gain +2 attack.",
  },

  // --- Nature ---
  vine_walker: {
    id: "vine_walker",
    name: "Life\'s assistant",
    maxHp: 110,
    rarity: "Common",
    element: "Nature",
    attackText: "Deal 18 damage and apply 1 poison. Heal self for 8.",
    passiveText: "Nature allies gain +12 max HP.",
  },
  crystal_druid: {
    id: "crystal_druid",
    name: "Crystal Druid",
    maxHp: 115,
    rarity: "Uncommon",
    element: "Nature",
    attackText: "Deal 24 damage and heal all allies for 8.",
    passiveText: "Whenever an ally heals, gain +5 armor.",
  },
  grave_moss: {
    id: "grave_moss",
    name: "Rot Rider",
    maxHp: 135,
    rarity: "Rare",
    element: "Nature",
    attackText: "Deal 18 damage and apply 3 poison.",
    passiveText: "When any unit dies, heal self for 10.",
  },
  ancient_treant: {
    id: "ancient_treant",
    name: "Ancient Treant",
    maxHp: 180,
    rarity: "Epic",
    element: "Nature",
    attackText: "Heal all allies for 16 and deal 18 damage. Gain 10 armor.",
    passiveText: "Nature allies gain +4 attack and +5 max HP.",
  },
  worldbloom: {
    id: "worldbloom",
    name: "Worldbloom",
    maxHp: 160,
    rarity: "Legendary",
    element: "Nature",
    attackText: "Heal all allies for 20 and deal 20 damage to all enemies.",
    passiveText: "All elemental allies gain +2 attack and +5 max HP.",
  },

  // --- Lightning ---
  spark_runner: {
    id: "spark_runner",
    name: "Spark Runner",
    maxHp: 80,
    rarity: "Common",
    element: "Lightning",
    attackText: "Deal 22 damage. 30% chance to attack a second time.",
    passiveText: "Lightning allies gain +5% crit chance.",
  },
  volt_archer: {
    id: "volt_archer",
    name: "Volt Archer",
    maxHp: 90,
    rarity: "Uncommon",
    element: "Lightning",
    attackText: "Deal 32 damage. If target is stunned, deal +16 damage.",
    passiveText: "Air allies gain +2 attack.",
  },
  storm_herald: {
    id: "storm_herald",
    name: "Storm Herald",
    maxHp: 100,
    rarity: "Rare",
    element: "Lightning",
    attackText: "Deal 20 damage to all enemies. 30% stun chance on each.",
    passiveText: "Lightning and Air allies gain +6% crit chance.",
  },
  thunder_alchemist: {
    id: "thunder_alchemist",
    name: "Thunder Ritualist",
    maxHp: 100,
    rarity: "Epic",
    element: "Lightning",
    attackText: "Deal 26 damage. If target is poisoned or stunned, deal +18.",
    passiveText: "Fire, Water, and Air allies gain +1 attack.",
  },

  // --- Ice ---
  frost_sprite: {
    id: "frost_sprite",
    name: "Frost Maiden",
    maxHp: 90,
    rarity: "Common",
    element: "Ice",
    attackText: "Deal 18 damage and apply 2 Slow stacks (−20% damage).",
    passiveText: "Ice allies gain +8 max HP.",
  },
  glacier_knight: {
    id: "glacier_knight",
    name: "Glacier Knight",
    maxHp: 150,
    rarity: "Uncommon",
    element: "Ice",
    attackText: "Deal 28 damage and gain 12 armor. 20% chance to stun target.",
    passiveText: "Earth and Ice allies gain +5 armor.",
  },
  blizzard_wraith: {
    id: "blizzard_wraith",
    name: "Blizzard Wraith",
    maxHp: 105,
    rarity: "Rare",
    element: "Ice",
    attackText: "Deal 22 damage to all enemies and apply 3 Slow stacks each (−30% damage).",
    passiveText: "Ice and Air allies gain +5% dodge chance.",
  },
  permafrost_titan: {
    id: "permafrost_titan",
    name: "Permafrost Titan",
    maxHp: 195,
    rarity: "Epic",
    element: "Ice",
    attackText: "Deal 36 damage and gain 20 armor. Freeze target for 1 turn.",
    passiveText: "Ice and Earth allies gain +8 armor and +4 damage reduction.",
  },

  // --- Metal ---
  iron_sentinel: {
    id: "iron_sentinel",
    name: "Iron Sentinel",
    maxHp: 145,
    rarity: "Common",
    element: "Metal",
    attackText: "Deal 20 damage and gain 15 armor.",
    passiveText: "Metal allies gain +4 armor each turn.",
  },
  steel_lancer: {
    id: "steel_lancer",
    name: "Steel Lancer",
    maxHp: 120,
    rarity: "Uncommon",
    element: "Metal",
    attackText: "Deal 35 damage to frontmost enemy. Gain +8% crit chance.",
    passiveText: "Metal allies deal +3 damage.",
  },
  forge_golem: {
    id: "forge_golem",
    name: "Forge Golem",
    maxHp: 175,
    rarity: "Rare",
    element: "Metal",
    attackText: "Deal 24 damage and reflect 18 damage on the next hit taken.",
    passiveText: "All allies gain +3 armor.",
  },
  titanplate_juggernaut: {
    id: "titanplate_juggernaut",
    name: "Titanplate Juggernaut",
    maxHp: 230,
    rarity: "Epic",
    element: "Metal",
    attackText: "Deal 40 damage. Gain 25 armor. Immune to stun this turn.",
    passiveText:
      "Metal and Earth allies gain +6 armor and +5 damage reduction.",
  },

  // --- Ice Legendary ---
  ice_queen: {
    id: "ice_queen",
    name: "Ice Queen",
    maxHp: 160,
    rarity: "Legendary",
    element: "Ice",
    attackText: "Deal 30 damage to the frontmost enemy and freeze them. Deal 12 to all others.",
    passiveText: "Ice allies gain +8 attack and +15% crit chance. Non-Ice allies lose 5 attack.",
  },

  // --- No Element: Pure (unaffected by elemental auras like Worldbloom) ---
  iron_squire: {
    id: "iron_squire",
    name: "War Squire",
    maxHp: 100,
    rarity: "Common",
    attackText: "Deal 22 damage, plus 5 for each living ally.",
    passiveText: "Each living ally raises this card's attack by +5.",
  },

  null_warden: {
    id: "null_warden",
    name: "Null Warden",
    maxHp: 165,
    rarity: "Common",
    attackText: "Deal 20 damage and fortify self with 18 armor.",
    passiveText: "All allies gain +4 damage reduction.",
  },

  bone_archer: {
    id: "bone_archer",
    name: "Bone Archer",
    maxHp: 85,
    rarity: "Uncommon",
    attackText: "Deal 20 damage. On a critical hit, deal 10 extra damage.",
    passiveText: "Heals 10 HP whenever an enemy is slain.",
  },

  goblin_thief: {
    id: "goblin_thief",
    name: "Goblin Thief",
    maxHp: 80,
    rarity: "Uncommon",
    attackText: "Deal 18 damage and steal 12 HP from the target.",
    passiveText: "Heals 5 HP whenever any unit on the field dies.",
  },

  vampire_knight: {
    id: "vampire_knight",
    name: "Vampire Knight",
    maxHp: 125,
    rarity: "Rare",
    attackText: "Deal 26 damage and drain 16 HP from target.",
    passiveText: "When below 50% HP, all ally attacks gain lifesteal.",
  },

  stone_golem: {
    id: "stone_golem",
    name: "Runic Golem",
    maxHp: 195,
    rarity: "Rare",
    attackText: "Deal 16 damage and gain 20 armor.",
    passiveText: "When an ally falls, all surviving allies heal 20 HP.",
  },

  dragon_ancient: {
    id: "dragon_ancient",
    name: "Dragon Ancient",
    maxHp: 190,
    rarity: "Epic",
    attackText:
      "Deal 40 damage. Legendary allies gain +20 attack while this is alive.",
    passiveText: "Legendary allies gain +20 attack.",
  },

  // --- No Element: Interacts with elemental allies (but has no element itself) ---
  elemental_herald: {
    id: "elemental_herald",
    name: "Elemental Herald",
    maxHp: 95,
    rarity: "Common",
    attackText:
      "Deal 18 damage, plus 4 per different element type among your allies.",
    passiveText: "Elemental allies gain +3 attack.",
  },

  prism_ward: {
    id: "prism_ward",
    name: "Prism Ward",
    maxHp: 135,
    rarity: "Uncommon",
    attackText: "Deal 22 damage. Gain 5 armor for each living elemental ally.",
    passiveText: "At the start of each wave, all allies heal 10 HP.",
  },

  void_absorber: {
    id: "void_absorber",
    name: "Void Absorber",
    maxHp: 145,
    rarity: "Rare",
    attackText:
      "Deal 24 damage. Heal self for 8 for each living elemental ally.",
    passiveText: "Allies gain +8% crit chance.",
  },

  nullstone_golem: {
    id: "nullstone_golem",
    name: "Nullstone Golem",
    maxHp: 200,
    rarity: "Epic",
    attackText:
      "Deal 30 damage, plus 8 per unique element type among living allies.",
    passiveText: "Whenever an ally dies, permanently gain +5 attack.",
  },

  aether_sage: {
    id: "aether_sage",
    name: "Aether Sage",
    maxHp: 110,
    rarity: "Legendary",
    attackText:
      "Deal 20 damage to all enemies, plus 10 per living elemental ally.",
    passiveText: "At the start of each wave, deal 15 damage to all enemies.",
  },
};

export const STARTER_CARDS = ["ember_monk", "stone_guardian", "tidal_priest"];
