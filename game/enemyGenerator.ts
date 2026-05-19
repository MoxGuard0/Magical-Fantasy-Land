import { CARD_DATABASE } from "./cardData";
import { CardInstance } from "./types";

export function generateEnemyWave(waveNumber: number): CardInstance[] {
  let numEnemies = 1;
  let rarities = ["Common"];
  
  if (waveNumber <= 3) {
    numEnemies = Math.floor(Math.random() * 2) + 1; // 1-2
    rarities = ["Common", "Uncommon"];
  } else if (waveNumber <= 6) {
    numEnemies = Math.floor(Math.random() * 2) + 2; // 2-3
    rarities = ["Common", "Uncommon", "Rare"];
  } else {
    numEnemies = Math.floor(Math.random() * 2) + 3; // 3-4
    rarities = ["Uncommon", "Rare", "Epic", "Legendary"];
  }

  const allCards = Object.values(CARD_DATABASE);
  const slots: CardInstance[] = [];
  
  for (let i = 0; i < numEnemies; i++) {
    const validCards = allCards.filter(c => rarities.includes(c.rarity));
    const def = validCards[Math.floor(Math.random() * validCards.length)] || allCards[0];
    
    const scale = waveNumber > 3 ? 1 + ((waveNumber - 3) * 0.1) : 1;
    const maxHp = Math.floor(def.maxHp * scale);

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
      attackBonus: 0,
      damageReduction: 0,
      critChanceBonus: 0,
      critDamageBonus: 0,
      dodgeChance: 0,
      poisonStacks: 0,
      stunned: false,
      slowed: false,
      hasRevived: false,
      isDead: false,
    });
  }

  return slots;
}
