import { CARD_DATABASE } from "./cardData";
import { CardInstance } from "./types";

export interface EnemyModifiers {
  hpMultiplier: number;
  permanentDodgeChance: number;
  permanentDamageReduction: number;
  permanentAttackBonus: number;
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
  let numEnemies = 1;
  let rarities = ["Common"];
  
  if (waveNumber <= 3) {
    numEnemies = Math.floor(Math.random() * 2) + 1;
    rarities = ["Common", "Uncommon"];
  } else if (waveNumber <= 6) {
    numEnemies = Math.floor(Math.random() * 2) + 2;
    rarities = ["Common", "Uncommon", "Rare"];
  } else {
    numEnemies = Math.floor(Math.random() * 2) + 3;
    rarities = ["Uncommon", "Rare", "Epic", "Legendary"];
  }

  const allCards = Object.values(CARD_DATABASE);
  const slots: CardInstance[] = [];
  
  for (let i = 0; i < numEnemies; i++) {
    const validCards = allCards.filter(c => rarities.includes(c.rarity));
    const def = validCards[Math.floor(Math.random() * validCards.length)] || allCards[0];
    
    const scale = waveNumber > 3 ? 1 + ((waveNumber - 3) * 0.1) : 1;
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
      stunned: false,
      slowed: false,
      hasRevived: false,
      isDead: false,
      permanentDodgeChance: modifiers.permanentDodgeChance,
      permanentDamageReduction: modifiers.permanentDamageReduction,
      permanentAttackBonus: modifiers.permanentAttackBonus,
    });
  }

  return slots;
}
