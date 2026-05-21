import { CARD_DATABASE } from "./cardData";
import { CardInstance } from "./types";

export interface EnemyModifiers {
  hpMultiplier: number;
  permanentDodgeChance: number;
  permanentDamageReduction: number;
  permanentAttackBonus: number;
}

/**
 * Picks a rarity using weighted random based on wave number.
 * Rarities are introduced gradually:
 *   Common    : waves 1-10 (gone by wave 10)
 *   Uncommon  : waves 1+ (peaks ~wave 7, always present until wave ~14)
 *   Rare      : starts wave 4, peaks wave 12+
 *   Epic      : starts wave 10, grows slowly
 *   Legendary : starts wave 16, grows slowly
 */
function pickRarity(wave: number): string {
  const weights: [string, number][] = [
    ['Common',    Math.max(0, 72 - wave * 7)],
    ['Uncommon',  Math.max(0, Math.min(42, wave * 6))],
    ['Rare',      Math.max(0, Math.min(50, wave * 5 - 15))],
    ['Epic',      Math.max(0, Math.min(38, wave * 4 - 36))],
    ['Legendary', Math.max(0, Math.min(22, wave * 3 - 45))],
  ];

  const total = weights.reduce((sum, [, w]) => sum + w, 0);
  if (total === 0) return 'Uncommon';

  let roll = Math.random() * total;
  for (const [rarity, weight] of weights) {
    roll -= weight;
    if (roll <= 0) return rarity;
  }
  return 'Uncommon';
}

/**
 * How many enemies appear per wave — grows slowly.
 *   Waves  1-3 : 1-2
 *   Waves  4-8 : 2-3
 *   Waves  9-15: 2-4
 *   Waves 16+  : 3-4
 */
function enemyCount(wave: number): number {
  if (wave <= 3)  return Math.floor(Math.random() * 2) + 1;   // 1-2
  if (wave <= 8)  return Math.floor(Math.random() * 2) + 2;   // 2-3
  if (wave <= 15) return Math.floor(Math.random() * 3) + 2;   // 2-4
  return          Math.floor(Math.random() * 2) + 3;           // 3-4
}

export function generateEnemyWave(
  waveNumber: number,
  modifiers: EnemyModifiers = {
    hpMultiplier: 1,
    permanentDodgeChance: 0,
    permanentDamageReduction: 0,
    permanentAttackBonus: 0,
  }
): CardInstance[] {
  const allCards = Object.values(CARD_DATABASE);
  const numEnemies = enemyCount(waveNumber);
  const slots: CardInstance[] = [];

  for (let i = 0; i < numEnemies; i++) {
    const rarity = pickRarity(waveNumber);
    const validCards = allCards.filter(c => c.rarity === rarity);
    // Fallback: if no cards match (shouldn't happen), pick any card
    const pool = validCards.length > 0 ? validCards : allCards;
    const def = pool[Math.floor(Math.random() * pool.length)];

    const scale = waveNumber > 3 ? 1 + (waveNumber - 3) * 0.1 : 1;
    const maxHp = Math.floor(def.maxHp * scale * modifiers.hpMultiplier);

    slots.push({
      instanceId: `enemy_${waveNumber}_${i}_${Math.random().toString(36).substring(7)}`,
      defId: def.id,
      name: def.name,
      maxHp,
      currentHp: maxHp,
      attackText: def.attackText,
      passiveText: def.passiveText,
      rarity: def.rarity,
      element: def.element,
      isPlayer: false,
      attackBonus: modifiers.permanentAttackBonus,
      damageReduction: modifiers.permanentDamageReduction,
      critChanceBonus: 0,
      critDamageBonus: 0,
      dodgeChance: modifiers.permanentDodgeChance,
      poisonStacks: 0,
      burnStacks: 0,
      stunned: false,
      slowStacks: 0,
      frozenTurns: 0,
      reflectDamage: 0,
      hasRevived: false,
      isDead: false,
      permanentDodgeChance: modifiers.permanentDodgeChance,
      permanentDamageReduction: modifiers.permanentDamageReduction,
      permanentAttackBonus: modifiers.permanentAttackBonus,
      permanentCritBonus: 0,
      permanentCritDamageBonus: 0,
      characterAttackMult: 1,
      characterDoubleCrit: false,
      damageTakenMult: 1,
    });
  }

  return slots;
}
