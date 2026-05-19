// passives.ts
// Defines passive trigger metadata for each card.
// Actual passive logic is executed inline in battleSystem.ts for clarity.

export type PassiveTrigger =
  | 'ON_ALLY_DEATH'
  | 'ON_ENEMY_DEATH'
  | 'ON_ATTACK'
  | 'ON_TAKE_DAMAGE'
  | 'ON_KILL'
  | 'ON_TURN_START'
  | 'ON_LOW_HP';

// Maps a card's defId to the passive triggers it responds to
export const PASSIVE_TRIGGERS: Record<string, PassiveTrigger[]> = {
  iron_squire:    ['ON_ATTACK'],
  ember_fox:      ['ON_ATTACK'],
  stone_golem:    ['ON_ALLY_DEATH'],
  shadow_blade:   ['ON_ATTACK'],
  frost_witch:    ['ON_TURN_START'],
  thunder_drake:  ['ON_ATTACK'],
  bone_archer:    ['ON_ENEMY_DEATH'],
  vampire_knight: ['ON_ATTACK', 'ON_LOW_HP'],
  lava_titan:     ['ON_TAKE_DAMAGE'],
  spirit_wolf:    ['ON_ATTACK'],
  crystal_mage:   ['ON_ATTACK'],
  death_knight:   ['ON_KILL'],
  wind_dancer:    ['ON_ATTACK', 'ON_TURN_START'],
  iron_fortress:  ['ON_ATTACK'],
  plague_doctor:  ['ON_ATTACK'],
  phoenix:        ['ON_LOW_HP'],
  shadow_king:    ['ON_TURN_START'],
  runic_scholar:  ['ON_ATTACK', 'ON_TURN_START'],
  void_reaper:    ['ON_ATTACK', 'ON_LOW_HP'],
  tide_caller:    ['ON_ATTACK'],
  goblin_thief:   ['ON_ENEMY_DEATH', 'ON_ALLY_DEATH'],
  dragon_ancient: ['ON_ATTACK'],
};
