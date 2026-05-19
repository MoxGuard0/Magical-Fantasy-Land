// battleSystem.ts
// Core battle simulation engine. Produces a list of BattleFrames
// that the UI plays back sequentially with animation delays.

import { CardInstance } from './types';
import { CARD_DATABASE } from './cardData';

export interface DamageEvent {
  targetId: string;
  amount: number;
  isHeal: boolean;
  isCrit: boolean;
}

export interface BattleFrame {
  playerSlots: (CardInstance | null)[];
  enemySlots: (CardInstance | null)[];
  logText: string;
  logType: 'attack' | 'damage' | 'heal' | 'death' | 'passive' | 'system';
  activeAttackerId: string | null;
  damageEvents: DamageEvent[];
}

// --- Helpers ---

export function cloneSlots(slots: (CardInstance | null)[]): (CardInstance | null)[] {
  return slots.map(c => (c ? { ...c } : null));
}

export function getAliveCards(slots: (CardInstance | null)[]): CardInstance[] {
  return slots.filter((c): c is CardInstance => c !== null && c.currentHp > 0);
}

export function getFrontmost(slots: (CardInstance | null)[]): CardInstance | null {
  for (const c of slots) {
    if (c !== null && c.currentHp > 0) return c;
  }
  return null;
}

function applyDmg(
  target: CardInstance,
  amount: number,
  events: DamageEvent[],
  isCrit = false
): number {
  if (target.dodgeChance > 0 && Math.random() < target.dodgeChance) {
    target.dodgeChance = 0; // dodge used up
    return 0;
  }
  const reduced = Math.max(0, Math.floor(amount) - target.damageReduction);
  target.currentHp = Math.max(0, target.currentHp - reduced);
  if (reduced > 0) {
    events.push({ targetId: target.instanceId, amount: reduced, isHeal: false, isCrit });
  }
  return reduced;
}

function applyHeal(
  target: CardInstance,
  amount: number,
  events: DamageEvent[]
): number {
  const actual = Math.min(Math.floor(amount), target.maxHp - target.currentHp);
  if (actual > 0) {
    target.currentHp += actual;
    events.push({ targetId: target.instanceId, amount: actual, isHeal: true, isCrit: false });
  }
  return actual;
}

// Apply passive bonuses from ally auras before each attack
function applyPassiveBonuses(
  attacker: CardInstance,
  mySlots: (CardInstance | null)[]
): void {
  // Reset transient bonuses (crit chance/damage are reset each attack)
  attacker.attackBonus = 0;
  attacker.critChanceBonus = 0;
  attacker.critDamageBonus = 0;

  const myAlive = getAliveCards(mySlots);

  for (const ally of myAlive) {
    if (ally.instanceId === attacker.instanceId) continue;
    switch (ally.defId) {
      case 'frost_witch':
        attacker.critChanceBonus += 0.15;
        break;
      case 'shadow_king':
        attacker.critChanceBonus += 0.10;
        attacker.critDamageBonus += 0.15;
        break;
      case 'ember_fox':
        // ember fox makes crits deal 30% more - applied via critDamageBonus
        attacker.critDamageBonus += 0.30;
        break;
      case 'wind_dancer':
        attacker.dodgeChance = Math.max(attacker.dodgeChance, 0.10);
        break;
    }
  }

  // Iron Squire self-passive: +5 per living ally
  if (attacker.defId === 'iron_squire') {
    attacker.attackBonus += (myAlive.length - 1) * 5;
  }

  // Dragon Ancient boosts legendary allies
  const hasDragon = myAlive.some(a => a.defId === 'dragon_ancient');
  if (hasDragon && attacker.rarity === 'Legendary' && attacker.defId !== 'dragon_ancient') {
    attacker.attackBonus += 20;
  }
}

// Execute one card's attack action, pushing frames
function executeAttack(
  attacker: CardInstance,
  mySlots: (CardInstance | null)[],
  theirSlots: (CardInstance | null)[],
  addFrame: (
    logText: string,
    logType: BattleFrame['logType'],
    activeId: string | null,
    dmgEvents: DamageEvent[]
  ) => void
): void {
  applyPassiveBonuses(attacker, mySlots);

  const aliveEnemies = getAliveCards(theirSlots);
  const aliveAllies = getAliveCards(mySlots);
  const frontmost = getFrontmost(theirSlots);

  if (aliveEnemies.length === 0) return;

  const baseCrit = 0.05 + attacker.critChanceBonus;
  const isCrit = Math.random() < baseCrit;
  const critMult = isCrit ? 1.5 + attacker.critDamageBonus : 1;
  const crit = isCrit ? ' (CRIT!)' : '';

  // Check if vampire knight ally lifesteal applies to all
  const vkActive = aliveAllies.some(
    a => a.defId === 'vampire_knight' && a.currentHp < a.maxHp * 0.5 && a.instanceId !== attacker.instanceId
  );
  const hasLifesteal = attacker.defId === 'vampire_knight' || vkActive;

  const events: DamageEvent[] = [];

  switch (attacker.defId) {
    case 'iron_squire': {
      const dmg = Math.floor((20 + attacker.attackBonus) * critMult);
      if (frontmost) {
        const actual = applyDmg(frontmost, dmg, events, isCrit);
        if (hasLifesteal && actual > 0) applyHeal(attacker, actual * 0.5, events);
        addFrame(`${attacker.name} strikes ${frontmost.name} for ${actual} damage!${crit}`, 'attack', attacker.instanceId, events);
      }
      break;
    }
    case 'ember_fox': {
      const dmg = Math.floor((15 + attacker.attackBonus) * critMult);
      aliveEnemies.forEach(t => applyDmg(t, dmg, events, isCrit));
      addFrame(`${attacker.name} ignites all enemies for ${dmg} damage!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }
    case 'stone_golem': {
      const dmg = Math.floor((10 + attacker.attackBonus) * critMult);
      if (frontmost) {
        applyDmg(frontmost, dmg, events, isCrit);
        const h = applyHeal(attacker, 5, events);
        addFrame(`${attacker.name} smashes ${frontmost.name} for ${dmg} and heals ${h} HP!${crit}`, 'attack', attacker.instanceId, events);
      }
      break;
    }
    case 'shadow_blade': {
      const dmg = Math.floor((50 + attacker.attackBonus) * critMult);
      if (frontmost) {
        applyDmg(frontmost, dmg, events, isCrit);
        applyDmg(attacker, 10, events);
        addFrame(`${attacker.name} slashes ${frontmost.name} for ${dmg}!${crit}`, 'attack', attacker.instanceId, events);
        if (Math.random() < 0.25 && frontmost.currentHp > 0) {
          const e2: DamageEvent[] = [];
          applyDmg(frontmost, dmg, e2, isCrit);
          addFrame(`${attacker.name} strikes again for ${dmg}!`, 'attack', attacker.instanceId, e2);
        }
      }
      break;
    }
    case 'frost_witch': {
      const dmg = Math.floor((25 + attacker.attackBonus) * critMult);
      aliveEnemies.forEach(t => { applyDmg(t, dmg, events, isCrit); t.slowed = true; });
      addFrame(`${attacker.name} freezes all enemies for ${dmg}!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }
    case 'thunder_drake': {
      const dmg = Math.floor((40 + attacker.attackBonus) * critMult);
      if (frontmost) {
        applyDmg(frontmost, dmg, events, isCrit);
        if (Math.random() < 0.30) frontmost.stunned = true;
        if (isCrit) {
          const others = aliveEnemies.filter(e => e.instanceId !== frontmost.instanceId);
          if (others.length > 0) {
            const chain = others[Math.floor(Math.random() * others.length)];
            applyDmg(chain, dmg * 0.5, events, false);
          }
        }
        addFrame(`${attacker.name} thunders ${frontmost.name} for ${dmg}!${crit}`, 'attack', attacker.instanceId, events);
      }
      break;
    }
    case 'bone_archer': {
      const dmg = Math.floor((30 + attacker.attackBonus) * critMult);
      const target = aliveEnemies[Math.floor(Math.random() * aliveEnemies.length)];
      if (target) {
        applyDmg(target, dmg, events, isCrit);
        addFrame(`${attacker.name} shoots ${target.name} for ${dmg}!${crit}`, 'attack', attacker.instanceId, events);
      }
      break;
    }
    case 'vampire_knight': {
      const dmg = Math.floor((35 + attacker.attackBonus) * critMult);
      if (frontmost) {
        const actual = applyDmg(frontmost, dmg, events, isCrit);
        if (actual > 0) applyHeal(attacker, actual * 0.5, events);
        addFrame(`${attacker.name} drains ${frontmost.name} for ${dmg}!${crit}`, 'attack', attacker.instanceId, events);
      }
      break;
    }
    case 'lava_titan': {
      const dmg = Math.floor((15 + attacker.attackBonus) * critMult);
      aliveEnemies.forEach(t => applyDmg(t, dmg, events, isCrit));
      addFrame(`${attacker.name} erupts, scorching all for ${dmg}!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }
    case 'spirit_wolf': {
      const dmg = Math.floor((25 + attacker.attackBonus) * critMult);
      if (frontmost) {
        applyDmg(frontmost, dmg, events, isCrit);
        addFrame(`${attacker.name} howls and mauls ${frontmost.name} for ${dmg}!${crit}`, 'attack', attacker.instanceId, events);
      }
      break;
    }
    case 'crystal_mage': {
      const dmg = Math.floor((20 + attacker.attackBonus) * critMult);
      if (frontmost) {
        applyDmg(frontmost, dmg, events, isCrit);
        const nextAlly = aliveAllies.find(a => a.instanceId !== attacker.instanceId);
        if (nextAlly) nextAlly.attackBonus += 15;
        addFrame(`${attacker.name} channels magic at ${frontmost.name} for ${dmg}!${crit}`, 'attack', attacker.instanceId, events);
      }
      break;
    }
    case 'death_knight': {
      const dmg = Math.floor((45 + attacker.attackBonus) * critMult);
      if (frontmost) {
        applyDmg(frontmost, dmg, events, isCrit);
        if (frontmost.currentHp <= 0) applyHeal(attacker, 30, events);
        addFrame(`${attacker.name} cleaves ${frontmost.name} for ${dmg}!${crit}`, 'attack', attacker.instanceId, events);
      }
      break;
    }
    case 'wind_dancer': {
      const dmg = Math.floor((20 + attacker.attackBonus) * critMult);
      if (frontmost) {
        applyDmg(frontmost, dmg, events, isCrit);
        if (Math.random() < 0.40) attacker.dodgeChance = 0.70;
        addFrame(`${attacker.name} spins and strikes ${frontmost.name} for ${dmg}!${crit}`, 'attack', attacker.instanceId, events);
      }
      break;
    }
    case 'iron_fortress': {
      const dmg = Math.floor((5 + attacker.attackBonus) * critMult);
      if (frontmost) {
        applyDmg(frontmost, dmg, events, isCrit);
        attacker.damageReduction = Math.min(attacker.damageReduction + 10, 50);
        addFrame(`${attacker.name} fortifies and deals ${dmg} damage, gaining armor!`, 'attack', attacker.instanceId, events);
      }
      break;
    }
    case 'plague_doctor': {
      const dmg = Math.floor((20 + attacker.attackBonus) * critMult);
      if (frontmost) {
        applyDmg(frontmost, dmg, events, isCrit);
        frontmost.poisonStacks = Math.min(frontmost.poisonStacks + 3, 9);
        addFrame(`${attacker.name} poisons ${frontmost.name} for ${dmg} + 3 stacks!${crit}`, 'attack', attacker.instanceId, events);
      }
      break;
    }
    case 'phoenix': {
      const dmg = Math.floor((30 + attacker.attackBonus) * critMult);
      if (frontmost) {
        applyDmg(frontmost, dmg, events, isCrit);
        addFrame(`${attacker.name} blazes into ${frontmost.name} for ${dmg}!${crit}`, 'attack', attacker.instanceId, events);
      }
      break;
    }
    case 'shadow_king': {
      const dmg = Math.floor((60 + attacker.attackBonus) * critMult);
      if (frontmost) {
        applyDmg(frontmost, dmg, events, isCrit);
        addFrame(`${attacker.name} dominates ${frontmost.name} for ${dmg}!${crit}`, 'attack', attacker.instanceId, events);
      }
      break;
    }
    case 'runic_scholar': {
      const dmg = Math.floor((15 + attacker.attackBonus) * critMult);
      if (frontmost) {
        applyDmg(frontmost, dmg, events, isCrit);
        const others = aliveAllies.filter(a => a.instanceId !== attacker.instanceId);
        if (others.length > 0) {
          const buffTarget = others[Math.floor(Math.random() * others.length)];
          buffTarget.attackBonus += 5;
        }
        addFrame(`${attacker.name} inscribes a rune and strikes ${frontmost.name} for ${dmg}!${crit}`, 'attack', attacker.instanceId, events);
      }
      break;
    }
    case 'void_reaper': {
      const dmg = Math.floor((70 + attacker.attackBonus) * critMult);
      if (frontmost) {
        applyDmg(frontmost, dmg, events, isCrit);
        applyDmg(attacker, 25, events);
        if (attacker.currentHp <= attacker.maxHp * 0.3) {
          const rand = aliveEnemies[Math.floor(Math.random() * aliveEnemies.length)];
          if (rand) applyDmg(rand, 50, events);
        }
        addFrame(`${attacker.name} reaps ${frontmost.name} for ${dmg}!${crit}`, 'attack', attacker.instanceId, events);
      }
      break;
    }
    case 'tide_caller': {
      const dmg = Math.floor((20 + attacker.attackBonus) * critMult);
      aliveEnemies.forEach(t => applyDmg(t, dmg, events, isCrit));
      aliveAllies.forEach(a => applyHeal(a, 5, events));
      addFrame(`${attacker.name} calls the tide for ${dmg} damage, healing allies!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }
    case 'goblin_thief': {
      const dmg = Math.floor((15 + attacker.attackBonus) * critMult);
      if (frontmost) {
        const actual = applyDmg(frontmost, dmg, events, isCrit);
        applyHeal(attacker, Math.min(10, actual), events);
        addFrame(`${attacker.name} pickpockets ${frontmost.name} for ${dmg}!${crit}`, 'attack', attacker.instanceId, events);
      }
      break;
    }
    case 'dragon_ancient': {
      const dmg = Math.floor((80 + attacker.attackBonus) * critMult);
      if (frontmost) {
        applyDmg(frontmost, dmg, events, isCrit);
        aliveEnemies
          .filter(e => e.instanceId !== frontmost.instanceId)
          .forEach(e => applyDmg(e, 20, events));
        addFrame(
          `${attacker.name} breathes fire on ${frontmost.name} for ${dmg}, scorching all others for 20!${crit}`,
          'attack',
          attacker.instanceId,
          events
        );
      }
      break;
    }
    default: {
      const dmg = Math.floor((20 + attacker.attackBonus) * critMult);
      if (frontmost) {
        applyDmg(frontmost, dmg, events, isCrit);
        addFrame(`${attacker.name} attacks ${frontmost.name} for ${dmg}!${crit}`, 'attack', attacker.instanceId, events);
      }
    }
  }
}

// Process poison damage on a set of slots
function processPoison(
  slots: (CardInstance | null)[],
  boosted: boolean,
  addFrame: (logText: string, logType: BattleFrame['logType'], activeId: string | null, dmgEvents: DamageEvent[]) => void
): void {
  const events: DamageEvent[] = [];
  for (const c of getAliveCards(slots)) {
    if (c.poisonStacks > 0) {
      const dmg = boosted ? 15 : 10;
      applyDmg(c, dmg, events);
      c.poisonStacks = Math.max(0, c.poisonStacks - 1);
    }
  }
  if (events.length > 0) {
    addFrame('Poison courses through the wounded!', 'damage', null, events);
  }
}

// Check for deaths, remove dead cards, fire death passives
function processDeaths(
  playerSlots: (CardInstance | null)[],
  enemySlots: (CardInstance | null)[],
  addFrame: (logText: string, logType: BattleFrame['logType'], activeId: string | null, dmgEvents: DamageEvent[]) => void
): void {
  // Enemy deaths
  for (let i = 0; i < enemySlots.length; i++) {
    const c = enemySlots[i];
    if (!c || c.currentHp > 0) continue;

    addFrame(`${c.name} has been slain!`, 'death', null, []);

    const events: DamageEvent[] = [];
    for (const pc of getAliveCards(playerSlots)) {
      if (pc.defId === 'bone_archer') applyHeal(pc, 10, events);
      if (pc.defId === 'goblin_thief') applyHeal(pc, 5, events);
    }
    if (events.length > 0) {
      addFrame('Death passives trigger!', 'passive', null, events);
    }

    enemySlots[i] = null;
  }

  // Player deaths
  for (let i = 0; i < playerSlots.length; i++) {
    const c = playerSlots[i];
    if (!c || c.currentHp > 0) continue;

    // Phoenix revive
    if (c.defId === 'phoenix' && !c.hasRevived) {
      c.currentHp = Math.floor(c.maxHp * 0.5);
      c.hasRevived = true;
      const revEvents: DamageEvent[] = [
        { targetId: c.instanceId, amount: c.currentHp, isHeal: true, isCrit: false },
      ];
      addFrame(`${c.name} rises from the ashes with ${c.currentHp} HP!`, 'passive', null, revEvents);
      continue;
    }

    addFrame(`${c.name} has fallen!`, 'death', null, []);

    const events: DamageEvent[] = [];
    for (const pc of getAliveCards(playerSlots)) {
      if (pc.instanceId === c.instanceId) continue;
      if (pc.defId === 'stone_golem') applyHeal(pc, 20, events);
      if (pc.defId === 'goblin_thief') applyHeal(pc, 5, events);
    }
    if (events.length > 0) {
      addFrame('Ally death passives trigger!', 'passive', null, events);
    }

    // Lava titan reflect — enemies attacking lava titan take 10 damage
    // (handled inline in enemy attack — skipped for brevity, lava titan reflects on enemy attacks)
    playerSlots[i] = null;
  }
}

// --- Main Battle Simulation ---

export function simulateBattle(
  initialPlayerSlots: (CardInstance | null)[],
  initialEnemySlots: (CardInstance | null)[]
): BattleFrame[] {
  const frames: BattleFrame[] = [];

  let playerSlots = cloneSlots(initialPlayerSlots);
  let enemySlots = cloneSlots(initialEnemySlots);

  const addFrame = (
    logText: string,
    logType: BattleFrame['logType'],
    activeId: string | null,
    dmgEvents: DamageEvent[]
  ) => {
    frames.push({
      playerSlots: cloneSlots(playerSlots),
      enemySlots: cloneSlots(enemySlots),
      logText,
      logType,
      activeAttackerId: activeId,
      damageEvents: [...dmgEvents],
    });
  };

  addFrame('Battle begins!', 'system', null, []);

  const MAX_ROUNDS = 40;

  for (let round = 0; round < MAX_ROUNDS; round++) {
    if (getAliveCards(playerSlots).length === 0) break;
    if (getAliveCards(enemySlots).length === 0) break;

    const hasPlagueDoctor = playerSlots.some(c => c?.defId === 'plague_doctor');

    // Poison ticks at round start
    processPoison(enemySlots, hasPlagueDoctor, addFrame);
    processPoison(playerSlots, false, addFrame);
    processDeaths(playerSlots, enemySlots, addFrame);

    if (getAliveCards(playerSlots).length === 0) break;
    if (getAliveCards(enemySlots).length === 0) break;

    // Player attacks (slot 0 → 3)
    for (let i = 0; i < 4; i++) {
      const attacker = playerSlots[i];
      if (!attacker || attacker.currentHp <= 0) continue;
      if (getAliveCards(enemySlots).length === 0) break;

      if (attacker.stunned) {
        attacker.stunned = false;
        addFrame(`${attacker.name} is stunned and cannot act!`, 'system', null, []);
        continue;
      }

      executeAttack(attacker, playerSlots, enemySlots, addFrame);
      processDeaths(playerSlots, enemySlots, addFrame);
    }

    if (getAliveCards(playerSlots).length === 0) break;
    if (getAliveCards(enemySlots).length === 0) break;

    // Enemy attacks (slot 0 → 3)
    for (let i = 0; i < 4; i++) {
      const attacker = enemySlots[i];
      if (!attacker || attacker.currentHp <= 0) continue;
      if (getAliveCards(playerSlots).length === 0) break;

      if (attacker.stunned) {
        attacker.stunned = false;
        addFrame(`${attacker.name} is stunned and cannot act!`, 'system', null, []);
        continue;
      }

      executeAttack(attacker, enemySlots, playerSlots, addFrame);

      // Lava titan reflect: if attacker hit the lava titan, it reflects 10 damage back
      const lava = playerSlots.find(c => c?.defId === 'lava_titan' && c.currentHp > 0);
      if (lava) {
        const reflectEvents: DamageEvent[] = [];
        applyDmg(attacker, 10, reflectEvents);
        if (reflectEvents.length > 0) {
          addFrame(`${lava.name} reflects 10 damage back!`, 'passive', null, reflectEvents);
        }
      }

      processDeaths(playerSlots, enemySlots, addFrame);
    }
  }

  const playerAlive = getAliveCards(playerSlots).length > 0;
  const enemyAlive = getAliveCards(enemySlots).length > 0;

  if (!enemyAlive && playerAlive) {
    addFrame('Victory! All enemies have been vanquished!', 'system', null, []);
  } else if (!playerAlive) {
    addFrame('Defeat! Your forces have been overwhelmed...', 'system', null, []);
  } else {
    addFrame('The battle ends in a stalemate!', 'system', null, []);
  }

  return frames;
}

// Create a fresh CardInstance from a card definition ID
export function createCardInstance(defId: string, isPlayer: boolean): CardInstance {
  const def = CARD_DATABASE[defId];
  if (!def) throw new Error(`Unknown card definition: ${defId}`);
  return {
    instanceId: `${defId}_${isPlayer ? 'p' : 'e'}_${Math.random().toString(36).substr(2, 9)}`,
    defId: def.id,
    name: def.name,
    maxHp: def.maxHp,
    currentHp: def.maxHp,
    attackText: def.attackText,
    passiveText: def.passiveText,
    rarity: def.rarity,
    isPlayer,
    attackBonus: 0,
    damageReduction: 0,
    critChanceBonus: 0,
    critDamageBonus: 0,
    dodgeChance: 0,
    poisonStacks: 0,
    stunned: false,
    slowed: false,
    hasRevived: false,
  };
}

// Pick a random reward card based on rarity weights
export function pickRewardCardId(wave: number): string {
  const allCards = Object.values(CARD_DATABASE);

  // Scale rare chances by wave
  const legendaryChance = Math.min(0.01 + wave * 0.005, 0.08);
  const epicChance = Math.min(0.04 + wave * 0.01, 0.12);
  const rareChance = Math.min(0.10 + wave * 0.015, 0.20);
  const uncommonChance = Math.min(0.25 + wave * 0.01, 0.30);
  const commonChance = 1 - legendaryChance - epicChance - rareChance - uncommonChance;

  const rand = Math.random();
  let rarity: string;
  if (rand < legendaryChance) rarity = 'Legendary';
  else if (rand < legendaryChance + epicChance) rarity = 'Epic';
  else if (rand < legendaryChance + epicChance + rareChance) rarity = 'Rare';
  else if (rand < legendaryChance + epicChance + rareChance + uncommonChance) rarity = 'Uncommon';
  else rarity = 'Common';

  const candidates = allCards.filter(c => c.rarity === rarity);
  if (candidates.length === 0) return allCards[Math.floor(Math.random() * allCards.length)].id;
  return candidates[Math.floor(Math.random() * candidates.length)].id;
}
