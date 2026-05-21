export type Rarity = "Common" | "Uncommon" | "Rare" | "Epic" | "Legendary";
export type Element = "Fire" | "Water" | "Earth" | "Air" | "Nature" | "Lightning" | "Ice" | "Metal";

export interface CardDef {
  id: string;
  name: string;
  maxHp: number;
  attackText: string;
  passiveText: string;
  rarity: Rarity;
  element?: Element;
}

export interface CardInstance {
  instanceId: string;
  defId: string;
  name: string;
  maxHp: number;
  currentHp: number;
  attackText: string;
  passiveText: string;
  rarity: Rarity;
  element?: Element;
  isPlayer: boolean;
  attackBonus: number;
  damageReduction: number;
  critChanceBonus: number;
  critDamageBonus: number;
  dodgeChance: number;
  poisonStacks: number;
  burnStacks: number;
  stunned: boolean;
  slowStacks: number;
  frozenTurns: number;
  reflectDamage: number;
  hasRevived: boolean;
  isDead: boolean;
  permanentDodgeChance: number;
  permanentDamageReduction: number;
  permanentAttackBonus: number;
  permanentCritBonus: number;
  permanentCritDamageBonus: number;
  characterAttackMult: number;
  characterDoubleCrit: boolean;
  damageTakenMult: number;
}

export interface LogEntry {
  id: string;
  text: string;
  type: "attack" | "damage" | "heal" | "death" | "passive" | "system";
}

export interface GameState {
  playerSlots: (CardInstance | null)[];
  enemySlots: (CardInstance | null)[];
  wave: number;
  logs: LogEntry[];
  phase: "menu" | "battle" | "reward" | "gameover" | "victory";
  activeTurnIndex: number;
  deck: string[];
}

export type ChipType = 'vitality' | 'specter' | 'bastion' | 'wrath';

export interface EnemyChip {
  type: ChipType;
  icon: string;
  label: string;
  description: string;
}

export interface RunSaveData {
  wave: number;
  playerSlots: (CardInstance | null)[];
  enemyChips: EnemyChip[];
  runStarsEarned: number;
  savedAt: number;
  activeCharacterIds?: string[];
}
