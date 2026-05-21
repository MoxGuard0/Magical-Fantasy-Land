// battleSystem.ts
// Core battle simulation engine. Produces a list of BattleFrames
// that the UI plays back sequentially with animation delays.

import { CardInstance } from './types';
import { CARD_DATABASE } from './cardData';
import { CharacterPassiveEffect } from './characters';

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
    target.dodgeChance = target.permanentDodgeChance ?? 0;
    return 0;
  }
  const scaled = Math.floor(amount * (target.damageTakenMult ?? 1));
  const reduced = Math.max(0, scaled - Math.floor(target.damageReduction * 0.5));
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
    // River Serpent: gain +2 permanent attack whenever it heals
    if (target.defId === 'river_serpent') {
      target.permanentAttackBonus = (target.permanentAttackBonus ?? 0) + 2;
      target.attackBonus += 2;
    }
  }
  return actual;
}

// Trigger stun-based passives (Skycaller: +3 attack whenever an enemy is stunned)
function triggerStunPassives(mySlots: (CardInstance | null)[]): void {
  for (const a of getAliveCards(mySlots)) {
    if (a.defId === 'skycaller') {
      a.permanentAttackBonus = (a.permanentAttackBonus ?? 0) + 3;
      a.attackBonus += 3;
    }
  }
}

// Apply passive bonuses from ally auras before each attack
function applyPassiveBonuses(
  attacker: CardInstance,
  mySlots: (CardInstance | null)[],
  events: DamageEvent[]
): void {
  // Reset transient bonuses each attack so passive auras don't stack infinitely
  attacker.attackBonus = attacker.permanentAttackBonus ?? 0;
  attacker.critChanceBonus = attacker.permanentCritBonus ?? 0;
  attacker.critDamageBonus = attacker.permanentCritDamageBonus ?? 0;
  attacker.damageReduction = attacker.permanentDamageReduction ?? 0;
  attacker.dodgeChance = Math.max(attacker.dodgeChance, attacker.permanentDodgeChance ?? 0);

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
        attacker.critDamageBonus += 0.30;
        break;
      case 'wind_dancer':
        attacker.dodgeChance = Math.max(attacker.dodgeChance, 0.10);
        break;
      case 'ember_monk':
        if (attacker.element === 'Fire') attacker.attackBonus += 2;
        break;
      case 'magma_brute':
        if (attacker.element === 'Earth') attacker.maxHp += 10;
        break;
      case 'tidal_priest':
        if (attacker.element === 'Water') applyHeal(attacker, 4, events);
        break;
      case 'frost_sniper':
        if (attacker.element === 'Air') attacker.critChanceBonus += 0.05;
        break;
      case 'monsoon_sage':
        if (attacker.element === 'Water' || attacker.element === 'Air')
          attacker.dodgeChance = Math.min(attacker.dodgeChance + 0.10, 0.75);
        break;
      case 'stone_guardian':
        if (attacker.element === 'Earth') attacker.damageReduction += 3;
        break;
      case 'quake_titan':
        if (attacker.element === 'Earth') attacker.attackBonus += 4;
        break;
      case 'storm_rogue':
        if (attacker.element === 'Air')
          attacker.dodgeChance = Math.min(attacker.dodgeChance + 0.08, 0.75);
        break;
      case 'zephyr_fox':
        if (attacker.element === 'Air') attacker.attackBonus += 2;
        break;
      case 'thunder_alchemist':
        if (attacker.element === 'Fire' || attacker.element === 'Water' || attacker.element === 'Air')
          attacker.attackBonus += 1;
        break;
      case 'obsidian_turtle':
        if (attacker.element === 'Earth' || attacker.element === 'Water')
          attacker.damageReduction += 6;
        break;
      case 'steam_engineer':
        if (attacker.element === 'Fire' || attacker.element === 'Water')
          attacker.attackBonus += 2;
        break;
      case 'ash_tempest':
        if (attacker.element === 'Fire' || attacker.element === 'Air')
          attacker.attackBonus += 4;
        break;
      case 'worldbloom':
        if (attacker.element) {
          attacker.attackBonus += 2;
          attacker.maxHp += 5;
        }
        break;
      case 'elemental_herald':
        if (attacker.element) {
          attacker.attackBonus += 3;
        }
        break;
      case 'ice_queen':
        if (attacker.element === 'Ice') {
          attacker.attackBonus += 8;
          attacker.critChanceBonus += 0.15;
        } else {
          attacker.attackBonus -= 5;
        }
        break;
      case 'null_warden':
        attacker.damageReduction += 4;
        break;
      case 'void_absorber':
        attacker.critChanceBonus += 0.08;
        break;
      // --- New auras ---
      case 'ancient_treant':
        if (attacker.element === 'Nature') attacker.attackBonus += 4;
        break;
      case 'vine_walker':
        if (attacker.element === 'Nature') attacker.maxHp += 12;
        break;
      case 'steel_lancer':
        if (attacker.element === 'Metal') attacker.attackBonus += 3;
        break;
      case 'iron_sentinel':
        if (attacker.element === 'Metal') attacker.damageReduction += 4;
        break;
      case 'forge_golem':
        attacker.damageReduction += 3;
        break;
      case 'titanplate_juggernaut':
        if (attacker.element === 'Metal' || attacker.element === 'Earth')
          attacker.damageReduction += 11;
        break;
      case 'glacier_knight':
        if (attacker.element === 'Earth' || attacker.element === 'Ice')
          attacker.damageReduction += 5;
        break;
      case 'blizzard_wraith':
        if (attacker.element === 'Ice' || attacker.element === 'Air')
          attacker.dodgeChance = Math.min(attacker.dodgeChance + 0.05, 0.75);
        break;
      case 'permafrost_titan':
        if (attacker.element === 'Ice' || attacker.element === 'Earth')
          attacker.damageReduction += 12;
        break;
      case 'volt_archer':
        if (attacker.element === 'Air') attacker.attackBonus += 2;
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
  const events: DamageEvent[] = [];

  applyPassiveBonuses(attacker, mySlots, events);

  const aliveEnemies = getAliveCards(theirSlots);
  const aliveAllies = getAliveCards(mySlots);
  const frontmost = getFrontmost(theirSlots);

  if (aliveEnemies.length === 0) return;

  const baseCrit = 0.05 + attacker.critChanceBonus;
  const isCrit = Math.random() < baseCrit;
  const doubleCritBonus = attacker.characterDoubleCrit && isCrit ? 2 : 1;
  const slowReduction = Math.max(0, 1 - Math.min(9, attacker.slowStacks ?? 0) * 0.10);
  const critMult = (isCrit ? (1.5 + attacker.critDamageBonus) * doubleCritBonus : 1) * (attacker.characterAttackMult ?? 1) * slowReduction;
  const crit = isCrit ? ' (CRIT!)' : '';

  // VK ally lifesteal: computed here so we know before the attack
  const vkActive = aliveAllies.some(
    a => a.defId === 'vampire_knight' && a.currentHp < a.maxHp * 0.5 && a.instanceId !== attacker.instanceId
  );

  switch (attacker.defId) {
    // --- Fire ---
    case 'ember_monk': {
      let dmg = 24 + attacker.attackBonus;
      if (frontmost && frontmost.poisonStacks > 0) dmg += 12;
      dmg = Math.floor(dmg * critMult);
      if (frontmost) applyDmg(frontmost, dmg, events, isCrit);
      addFrame(`${attacker.name} strikes with burning fists for ${dmg}!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    case 'magma_brute': {
      const dmg = Math.floor((32 + attacker.attackBonus) * critMult);
      if (frontmost) applyDmg(frontmost, dmg, events, isCrit);
      attacker.damageReduction += 8;
      addFrame(`${attacker.name} crushes ${frontmost?.name} with magma fists!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    case 'inferno_witch': {
      const dmg = Math.floor((18 + attacker.attackBonus) * critMult);
      aliveEnemies.forEach(t => {
        applyDmg(t, dmg, events, isCrit);
        t.poisonStacks = Math.min(t.poisonStacks + 1, 9);
      });
      addFrame(`${attacker.name} engulfs the enemy team in flames!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    case 'phoenix_knight': {
      const dmg = Math.floor((30 + attacker.attackBonus) * critMult);
      if (frontmost) applyDmg(frontmost, dmg, events, isCrit);
      applyHeal(attacker, 20, events);
      addFrame(`${attacker.name} erupts in phoenix fire!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    case 'steam_engineer': {
      const dmg = Math.floor((24 + attacker.attackBonus) * critMult);
      if (frontmost) applyDmg(frontmost, dmg, events, isCrit);
      aliveAllies.forEach(a => applyHeal(a, 6, events));
      addFrame(`${attacker.name} vents restorative steam!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    case 'ash_tempest': {
      const dmg = Math.floor((30 + attacker.attackBonus) * critMult);
      aliveEnemies.forEach(e => {
        applyDmg(e, dmg, events, isCrit);
        e.burnStacks = Math.min((e.burnStacks ?? 0) + 1, 5);
      });
      // Burned enemies get stunned
      aliveEnemies.filter(e => e.burnStacks > 0 && e.currentHp > 0).forEach(e => {
        e.stunned = true;
        triggerStunPassives(mySlots);
      });
      addFrame(`${attacker.name} blankets the battlefield in ash and fire!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    // --- Water ---
    case 'tidal_priest': {
      const dmg = Math.floor((20 + attacker.attackBonus) * critMult);
      if (frontmost) applyDmg(frontmost, dmg, events, isCrit);
      const weakest = [...aliveAllies].sort((a, b) => a.currentHp - b.currentHp)[0];
      if (weakest) applyHeal(weakest, 16, events);
      addFrame(`${attacker.name} restores the tides of life!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    case 'frost_sniper': {
      const dmg = Math.floor((38 + attacker.attackBonus) * critMult);
      if (frontmost) {
        applyDmg(frontmost, dmg, events, isCrit);
        if (Math.random() < 0.25) {
          frontmost.stunned = true;
          triggerStunPassives(mySlots);
        }
      }
      addFrame(`${attacker.name} fires an icy bolt!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    case 'river_serpent': {
      const dmg = Math.floor((26 + attacker.attackBonus) * critMult);
      if (frontmost) applyDmg(frontmost, dmg, events, isCrit);
      const secondary = aliveEnemies.find(e => e.instanceId !== frontmost?.instanceId);
      if (secondary) applyDmg(secondary, 12, events, false);
      addFrame(`${attacker.name} floods the battlefield!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    case 'monsoon_sage': {
      aliveAllies.forEach(a => applyHeal(a, 12, events));
      const randomEnemy = aliveEnemies[Math.floor(Math.random() * aliveEnemies.length)];
      if (randomEnemy) {
        randomEnemy.stunned = true;
        triggerStunPassives(mySlots);
      }
      addFrame(`${attacker.name} summons a violent monsoon!`, 'attack', attacker.instanceId, events);
      break;
    }

    // --- Earth ---
    case 'stone_guardian': {
      const dmg = Math.floor((20 + attacker.attackBonus) * critMult);
      if (frontmost) applyDmg(frontmost, dmg, events, isCrit);
      attacker.damageReduction += 15;
      addFrame(`${attacker.name} fortifies itself with stone armor!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    case 'quake_titan': {
      const mainDmg = Math.floor((42 + attacker.attackBonus) * critMult);
      if (frontmost) applyDmg(frontmost, mainDmg, events, isCrit);
      aliveEnemies
        .filter(e => e.instanceId !== frontmost?.instanceId)
        .forEach(e => applyDmg(e, 14, events, false));
      addFrame(`${attacker.name} shakes the battlefield apart!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    case 'obsidian_turtle': {
      const dmg = Math.floor((16 + attacker.attackBonus) * critMult);
      if (frontmost) applyDmg(frontmost, dmg, events, isCrit);
      attacker.damageReduction += 12;
      attacker.reflectDamage = 12;
      addFrame(`${attacker.name} hardens its shell — reflects the next hit!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    // --- Air ---
    case 'storm_rogue': {
      const dmg = Math.floor((28 + attacker.attackBonus) * critMult);
      if (frontmost) applyDmg(frontmost, dmg, events, isCrit);
      if (frontmost && Math.random() < 0.30) {
        applyDmg(frontmost, Math.floor((18 + attacker.attackBonus) * critMult), events, isCrit);
      }
      addFrame(`${attacker.name} strikes with blinding speed!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    case 'skycaller': {
      const dmg = Math.floor((22 + attacker.attackBonus) * critMult);
      aliveEnemies.forEach(e => {
        applyDmg(e, dmg, events, isCrit);
        if (Math.random() < 0.20) {
          e.stunned = true;
          triggerStunPassives(mySlots);
        }
      });
      addFrame(`${attacker.name} unleashes a thunderstorm!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    case 'zephyr_fox': {
      const dmg = Math.floor((20 + attacker.attackBonus) * critMult);
      if (frontmost) applyDmg(frontmost, dmg, events, isCrit);
      attacker.dodgeChance = 0.5;
      addFrame(`${attacker.name} dances through the wind!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    // --- Nature ---
    case 'vine_walker': {
      const dmg = Math.floor((18 + attacker.attackBonus) * critMult);
      if (frontmost) {
        applyDmg(frontmost, dmg, events, isCrit);
        frontmost.poisonStacks = Math.min(frontmost.poisonStacks + 1, 9);
      }
      applyHeal(attacker, 8, events);
      addFrame(`${attacker.name} lashes out with toxic vines!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    case 'crystal_druid': {
      const dmg = Math.floor((24 + attacker.attackBonus) * critMult);
      if (frontmost) applyDmg(frontmost, dmg, events, isCrit);
      aliveAllies.forEach(a => applyHeal(a, 8, events));
      // Crystal Druid passive: gain +5 armor whenever allies heal
      attacker.permanentDamageReduction = (attacker.permanentDamageReduction ?? 0) + 5;
      attacker.damageReduction += 5;
      addFrame(`${attacker.name} channels restorative crystal magic!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    case 'grave_moss': {
      const dmg = Math.floor((18 + attacker.attackBonus) * critMult);
      if (frontmost) {
        applyDmg(frontmost, dmg, events, isCrit);
        frontmost.poisonStacks = Math.min(frontmost.poisonStacks + 3, 9);
      }
      addFrame(`${attacker.name} infects ${frontmost?.name} with decay!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    case 'ancient_treant': {
      const dmg = Math.floor((18 + attacker.attackBonus) * critMult);
      if (frontmost) applyDmg(frontmost, dmg, events, isCrit);
      aliveAllies.forEach(a => applyHeal(a, 16, events));
      attacker.damageReduction += 10;
      addFrame(`${attacker.name} channels the ancient forest's power!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    case 'worldbloom': {
      aliveEnemies.forEach(e => applyDmg(e, 20, events, isCrit));
      aliveAllies.forEach(a => applyHeal(a, 20, events));
      addFrame(`${attacker.name} awakens elemental life itself!`, 'attack', attacker.instanceId, events);
      break;
    }

    // --- Lightning ---
    case 'spark_runner': {
      const dmg = Math.floor((22 + attacker.attackBonus) * critMult);
      if (frontmost) {
        applyDmg(frontmost, dmg, events, isCrit);
        if (Math.random() < 0.30) {
          applyDmg(frontmost, Math.floor((22 + attacker.attackBonus) * critMult), events, isCrit);
        }
      }
      addFrame(`${attacker.name} dashes with electric speed!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    case 'volt_archer': {
      let voltDmg = 32 + attacker.attackBonus;
      if (frontmost && (frontmost.stunned || (frontmost.frozenTurns ?? 0) > 0)) voltDmg += 16;
      voltDmg = Math.floor(voltDmg * critMult);
      if (frontmost) applyDmg(frontmost, voltDmg, events, isCrit);
      addFrame(`${attacker.name} fires a charged bolt!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    case 'storm_herald': {
      const dmg = Math.floor((20 + attacker.attackBonus) * critMult);
      let anyStunned = false;
      aliveEnemies.forEach(e => {
        applyDmg(e, dmg, events, isCrit);
        if (Math.random() < 0.30) {
          e.stunned = true;
          anyStunned = true;
        }
      });
      if (anyStunned) triggerStunPassives(mySlots);
      addFrame(`${attacker.name} calls down a raging storm!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    case 'thunder_alchemist': {
      let dmg = 26 + attacker.attackBonus;
      if (frontmost && (frontmost.poisonStacks > 0 || frontmost.stunned || frontmost.burnStacks > 0 || (frontmost.frozenTurns ?? 0) > 0)) {
        dmg += 18;
      }
      dmg = Math.floor(dmg * critMult);
      if (frontmost) applyDmg(frontmost, dmg, events, isCrit);
      addFrame(`${attacker.name} detonates unstable energy!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    // --- Ice ---
    case 'frost_sprite': {
      const dmg = Math.floor((18 + attacker.attackBonus) * critMult);
      if (frontmost) {
        applyDmg(frontmost, dmg, events, isCrit);
        frontmost.slowStacks = Math.min(9, (frontmost.slowStacks ?? 0) + 2);
      }
      addFrame(`${attacker.name} chills ${frontmost?.name} to the bone!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    case 'glacier_knight': {
      const dmg = Math.floor((28 + attacker.attackBonus) * critMult);
      if (frontmost) {
        applyDmg(frontmost, dmg, events, isCrit);
        if (Math.random() < 0.20) {
          frontmost.stunned = true;
          triggerStunPassives(mySlots);
        }
      }
      attacker.damageReduction += 12;
      addFrame(`${attacker.name} charges with glacial force!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    case 'blizzard_wraith': {
      const dmg = Math.floor((22 + attacker.attackBonus) * critMult);
      aliveEnemies.forEach(e => {
        applyDmg(e, dmg, events, isCrit);
        e.slowStacks = Math.min(9, (e.slowStacks ?? 0) + 3);
      });
      addFrame(`${attacker.name} unleashes a freezing blizzard — all slowed!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    case 'permafrost_titan': {
      const dmg = Math.floor((36 + attacker.attackBonus) * critMult);
      if (frontmost) {
        applyDmg(frontmost, dmg, events, isCrit);
        frontmost.frozenTurns = 2;
        triggerStunPassives(mySlots);
      }
      attacker.damageReduction += 20;
      addFrame(`${attacker.name} encases ${frontmost?.name} in permafrost!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    case 'ice_queen': {
      const dmg = Math.floor((30 + attacker.attackBonus) * critMult);
      if (frontmost) {
        applyDmg(frontmost, dmg, events, isCrit);
        frontmost.frozenTurns = 2;
        triggerStunPassives(mySlots);
      }
      aliveEnemies
        .filter(e => e.instanceId !== frontmost?.instanceId)
        .forEach(e => applyDmg(e, 12, events, false));
      addFrame(`${attacker.name} encases the battlefield in ice!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    // --- Metal ---
    case 'iron_sentinel': {
      const dmg = Math.floor((20 + attacker.attackBonus) * critMult);
      if (frontmost) applyDmg(frontmost, dmg, events, isCrit);
      attacker.damageReduction += 15;
      addFrame(`${attacker.name} locks down with iron plating!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    case 'steel_lancer': {
      const dmg = Math.floor((35 + attacker.attackBonus) * critMult);
      if (frontmost) applyDmg(frontmost, dmg, events, isCrit);
      attacker.critChanceBonus += 0.08;
      addFrame(`${attacker.name} drives a steel lance through the front line!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    case 'forge_golem': {
      const dmg = Math.floor((24 + attacker.attackBonus) * critMult);
      if (frontmost) applyDmg(frontmost, dmg, events, isCrit);
      attacker.reflectDamage = 18;
      addFrame(`${attacker.name} charges its forge-metal shell — reflects next hit!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    case 'titanplate_juggernaut': {
      const dmg = Math.floor((40 + attacker.attackBonus) * critMult);
      if (frontmost) applyDmg(frontmost, dmg, events, isCrit);
      attacker.damageReduction += 25;
      addFrame(`${attacker.name} advances with unstoppable force!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    // --- No Element: Pure ---
    case 'iron_squire': {
      const allyCount = aliveAllies.filter(a => a.instanceId !== attacker.instanceId).length;
      const dmg = Math.floor((22 + attacker.attackBonus + allyCount * 5) * critMult);
      if (frontmost) applyDmg(frontmost, dmg, events, isCrit);
      addFrame(`${attacker.name} rallies from ally strength for ${dmg} damage!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    case 'null_warden': {
      const dmg = Math.floor((20 + attacker.attackBonus) * critMult);
      if (frontmost) applyDmg(frontmost, dmg, events, isCrit);
      attacker.damageReduction += 18;
      addFrame(`${attacker.name} holds the line with iron will!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    case 'bone_archer': {
      const dmg = Math.floor((20 + attacker.attackBonus) * critMult);
      let totalDmg = dmg;
      if (isCrit) totalDmg += 10;
      if (frontmost) applyDmg(frontmost, totalDmg, events, isCrit);
      addFrame(`${attacker.name} fires a spectral arrow!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    case 'goblin_thief': {
      const dmg = Math.floor((18 + attacker.attackBonus) * critMult);
      if (frontmost) {
        applyDmg(frontmost, dmg, events, isCrit);
        applyHeal(attacker, 12, events);
      }
      addFrame(`${attacker.name} pickpockets vitality from ${frontmost?.name}!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    case 'vampire_knight': {
      const dmg = Math.floor((26 + attacker.attackBonus) * critMult);
      if (frontmost) {
        applyDmg(frontmost, dmg, events, isCrit);
        applyHeal(attacker, 16, events);
      }
      addFrame(`${attacker.name} drains ${frontmost?.name}'s life force!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    case 'stone_golem': {
      const dmg = Math.floor((16 + attacker.attackBonus) * critMult);
      if (frontmost) applyDmg(frontmost, dmg, events, isCrit);
      attacker.damageReduction += 20;
      addFrame(`${attacker.name} slams with crushing weight!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    case 'dragon_ancient': {
      const dmg = Math.floor((40 + attacker.attackBonus) * critMult);
      if (frontmost) applyDmg(frontmost, dmg, events, isCrit);
      addFrame(`${attacker.name} unleashes ancient draconic fury!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    // --- No Element: Elemental-Interacting ---
    case 'elemental_herald': {
      const elementTypes = new Set(
        aliveAllies.filter(a => a.instanceId !== attacker.instanceId && a.element).map(a => a.element)
      );
      const bonus = elementTypes.size * 4;
      const dmg = Math.floor((18 + attacker.attackBonus + bonus) * critMult);
      if (frontmost) applyDmg(frontmost, dmg, events, isCrit);
      addFrame(
        `${attacker.name} channels ${elementTypes.size} element${elementTypes.size !== 1 ? 's' : ''} for ${dmg} damage!${crit}`,
        'attack', attacker.instanceId, events
      );
      break;
    }

    case 'prism_ward': {
      const dmg = Math.floor((22 + attacker.attackBonus) * critMult);
      if (frontmost) applyDmg(frontmost, dmg, events, isCrit);
      const elementalAllyCount = aliveAllies.filter(a => a.instanceId !== attacker.instanceId && a.element).length;
      const armorGain = elementalAllyCount * 5;
      attacker.damageReduction += armorGain;
      addFrame(
        `${attacker.name} absorbs elemental auras for +${armorGain} armor!${crit}`,
        'attack', attacker.instanceId, events
      );
      break;
    }

    case 'void_absorber': {
      const dmg = Math.floor((24 + attacker.attackBonus) * critMult);
      if (frontmost) applyDmg(frontmost, dmg, events, isCrit);
      const elementalAlliesCount = aliveAllies.filter(a => a.instanceId !== attacker.instanceId && a.element).length;
      if (elementalAlliesCount > 0) applyHeal(attacker, 8 * elementalAlliesCount, events);
      addFrame(`${attacker.name} siphons elemental essence!${crit}`, 'attack', attacker.instanceId, events);
      break;
    }

    case 'nullstone_golem': {
      const elemTypes = new Set(
        aliveAllies.filter(a => a.instanceId !== attacker.instanceId && a.element).map(a => a.element)
      );
      const bonus = elemTypes.size * 8;
      const dmg = Math.floor((30 + attacker.attackBonus + bonus) * critMult);
      if (frontmost) applyDmg(frontmost, dmg, events, isCrit);
      addFrame(
        `${attacker.name} resonates with ${elemTypes.size} element${elemTypes.size !== 1 ? 's' : ''} for ${dmg} damage!${crit}`,
        'attack', attacker.instanceId, events
      );
      break;
    }

    case 'aether_sage': {
      const elementalCount = aliveAllies.filter(a => a.instanceId !== attacker.instanceId && a.element).length;
      const dmg = Math.floor((20 + attacker.attackBonus + elementalCount * 10) * critMult);
      aliveEnemies.forEach(e => applyDmg(e, dmg, events, isCrit));
      addFrame(
        `${attacker.name} channels ${elementalCount} elemental allies for ${dmg} to all enemies!${crit}`,
        'attack', attacker.instanceId, events
      );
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

  // VK ally lifesteal: if VK is below 50% HP, all non-VK allies heal 12 after their attack
  if (vkActive && attacker.defId !== 'vampire_knight') {
    const lsEvents: DamageEvent[] = [];
    applyHeal(attacker, 12, lsEvents);
    if (lsEvents.length > 0) {
      addFrame(`${attacker.name} feeds on dark vitality!`, 'heal', attacker.instanceId, lsEvents);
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

// Process burn damage on a set of slots
function processBurn(
  slots: (CardInstance | null)[],
  addFrame: (logText: string, logType: BattleFrame['logType'], activeId: string | null, dmgEvents: DamageEvent[]) => void
): void {
  const events: DamageEvent[] = [];
  for (const c of getAliveCards(slots)) {
    if ((c.burnStacks ?? 0) > 0) {
      const dmg = c.burnStacks * 8;
      applyDmg(c, dmg, events);
      c.burnStacks = Math.max(0, c.burnStacks - 1);
    }
  }
  if (events.length > 0) {
    addFrame('Flames scorch the burned!', 'damage', null, events);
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
      // Inferno Witch: gain +4 permanent attack whenever an enemy dies
      if (pc.defId === 'inferno_witch') {
        pc.permanentAttackBonus = (pc.permanentAttackBonus ?? 0) + 4;
        pc.attackBonus += 4;
      }
      // Grave Moss: heal self 10 HP whenever any unit dies
      if (pc.defId === 'grave_moss') {
        applyHeal(pc, 10, events);
      }
    }
    if (events.length > 0) {
      addFrame('Death passives trigger!', 'passive', null, events);
    }

    enemySlots[i] = null;
  }

  // Player deaths
  for (let i = 0; i < playerSlots.length; i++) {
    const c = playerSlots[i];
    if (!c || c.currentHp > 0 || c.isDead) continue;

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

    // Phoenix Knight revive
    if (c.defId === 'phoenix_knight' && !c.hasRevived) {
      c.hasRevived = true;
      c.currentHp = 40;
      addFrame(`${c.name} rises from the ashes!`, 'heal', c.instanceId, []);
      continue;
    }

    addFrame(`${c.name} has fallen!`, 'death', null, []);

    const events: DamageEvent[] = [];
    for (const pc of getAliveCards(playerSlots)) {
      if (pc.instanceId === c.instanceId) continue;
      if (pc.defId === 'stone_golem') applyHeal(pc, 20, events);
      if (pc.defId === 'goblin_thief') applyHeal(pc, 5, events);
      // Grave Moss: heal self 10 HP whenever any unit dies
      if (pc.defId === 'grave_moss') applyHeal(pc, 10, events);
      // Nullstone Golem: permanently gains +5 attack whenever any ally dies
      if (pc.defId === 'nullstone_golem') {
        pc.permanentAttackBonus = (pc.permanentAttackBonus ?? 0) + 5;
        pc.attackBonus += 5;
      }
    }

    if (events.length > 0) {
      addFrame('Ally death passives trigger!', 'passive', null, events);
    }

    // Mark as dead but keep in slot so UI can show the grayed-out card
    c.isDead = true;
  }
}

// --- Wave-Start Passive Phase ---

interface ActiveCharPassive {
  passive: CharacterPassiveEffect;
  boostMult: number;
}

function processWaveStart(
  playerSlots: (CardInstance | null)[],
  enemySlots: (CardInstance | null)[],
  addFrame: (logText: string, logType: BattleFrame['logType'], activeId: string | null, dmgEvents: DamageEvent[]) => void,
  activeCharPassives: ActiveCharPassive[] = []
): void {
  const playerAlive = getAliveCards(playerSlots);
  const enemyAlive = getAliveCards(enemySlots);
  const events: DamageEvent[] = [];

  // Apply character wave-start passives
  for (const { passive, boostMult } of activeCharPassives) {
    if (passive.waveStartHeal) {
      const healAmount = Math.round(passive.waveStartHeal * boostMult);
      playerAlive.forEach(a => applyHeal(a, healAmount, events));
    }
    if (passive.waveStartPoisonAll) {
      const stacks = Math.round(passive.waveStartPoisonAll * boostMult);
      const poisonEvents: DamageEvent[] = [];
      enemyAlive.forEach(e => {
        e.poisonStacks = Math.min(e.poisonStacks + stacks, 9);
        poisonEvents.push({ targetId: e.instanceId, amount: 0, isHeal: false, isCrit: false });
      });
      if (poisonEvents.length > 0) {
        addFrame('A toxic miasma poisons all enemies before battle!', 'passive', null, []);
      }
    }
  }

  for (const card of playerAlive) {
    switch (card.defId) {
      case 'tidal_priest': {
        playerAlive.forEach(a => applyHeal(a, 10, events));
        break;
      }
      case 'crystal_druid': {
        playerAlive.forEach(a => applyHeal(a, 8, events));
        break;
      }
      case 'worldbloom': {
        playerAlive.forEach(a => {
          a.maxHp += 5;
          applyHeal(a, 15, events);
        });
        break;
      }
      case 'monsoon_sage': {
        playerAlive.forEach(a => applyHeal(a, 12, events));
        break;
      }
      case 'steam_engineer': {
        playerAlive.forEach(a => applyHeal(a, 8, events));
        break;
      }
      case 'prism_ward': {
        playerAlive.forEach(a => applyHeal(a, 10, events));
        break;
      }
      case 'aether_sage': {
        const sageEvents: DamageEvent[] = [];
        enemyAlive.forEach(e => applyDmg(e, 15, sageEvents));
        if (sageEvents.length > 0) {
          addFrame(`${card.name} blasts the enemy lines before battle begins!`, 'passive', card.instanceId, sageEvents);
        }
        break;
      }
      case 'skycaller': {
        if (enemyAlive.length > 0) {
          const target = enemyAlive[Math.floor(Math.random() * enemyAlive.length)];
          target.stunned = true;
          triggerStunPassives(playerSlots);
          addFrame(`${card.name} stuns ${target.name} before the battle begins!`, 'passive', card.instanceId, []);
        }
        break;
      }
      case 'inferno_witch': {
        const poisonEvents: DamageEvent[] = [];
        enemyAlive.forEach(e => {
          e.poisonStacks = Math.min(e.poisonStacks + 1, 9);
          poisonEvents.push({ targetId: e.instanceId, amount: 0, isHeal: false, isCrit: false });
        });
        if (poisonEvents.length > 0) {
          addFrame(`${card.name} poisons all enemies before battle!`, 'passive', card.instanceId, []);
        }
        break;
      }
      case 'grave_moss': {
        const frontEnemy = getFrontmost(enemySlots);
        if (frontEnemy) {
          frontEnemy.poisonStacks = Math.min(frontEnemy.poisonStacks + 2, 9);
          addFrame(`${card.name} poisons ${frontEnemy.name} before battle!`, 'passive', card.instanceId, []);
        }
        break;
      }
    }
  }

  if (events.length > 0) {
    addFrame('Wave-start passives activate!', 'passive', null, events);
  }
}

// --- Main Battle Simulation ---

export function simulateBattle(
  initialPlayerSlots: (CardInstance | null)[],
  initialEnemySlots: (CardInstance | null)[],
  activeCharPassives: ActiveCharPassive[] = []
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
  processWaveStart(playerSlots, enemySlots, addFrame, activeCharPassives);

  const MAX_ROUNDS = 40;

  for (let round = 0; round < MAX_ROUNDS; round++) {
    if (getAliveCards(playerSlots).length === 0) break;
    if (getAliveCards(enemySlots).length === 0) break;

    const hasPlagueDoctor = playerSlots.some(c => c?.defId === 'plague_doctor');

    // DoT ticks at round start
    processPoison(enemySlots, hasPlagueDoctor, addFrame);
    processPoison(playerSlots, false, addFrame);
    processBurn(enemySlots, addFrame);
    processBurn(playerSlots, addFrame);
    processDeaths(playerSlots, enemySlots, addFrame);

    if (getAliveCards(playerSlots).length === 0) break;
    if (getAliveCards(enemySlots).length === 0) break;

    // Doom timer: after round 10 all cards take escalating damage
    if (round >= 10) {
      const doomLevel = round - 9;
      const doomPct = doomLevel * 0.10;
      const doomEvents: DamageEvent[] = [];
      for (const c of [...getAliveCards(playerSlots), ...getAliveCards(enemySlots)]) {
        const dmg = Math.max(1, Math.floor(c.maxHp * doomPct));
        c.currentHp = Math.max(0, c.currentHp - dmg);
        doomEvents.push({ targetId: c.instanceId, amount: dmg, isHeal: false, isCrit: false });
      }
      addFrame(
        `⚠ Doom Tide rises! All cards take ${doomLevel * 10}% max HP damage!`,
        'damage',
        null,
        doomEvents
      );
      processDeaths(playerSlots, enemySlots, addFrame);
      if (getAliveCards(playerSlots).length === 0) break;
      if (getAliveCards(enemySlots).length === 0) break;
    }

    // Player attacks (slot 0 → 3)
    for (let i = 0; i < 4; i++) {
      const attacker = playerSlots[i];
      if (!attacker || attacker.currentHp <= 0) continue;
      if (getAliveCards(enemySlots).length === 0) break;

      // Titanplate Juggernaut: immune to stun/freeze on its turn
      if (attacker.defId === 'titanplate_juggernaut') {
        attacker.stunned = false;
        attacker.frozenTurns = 0;
        attacker.slowStacks = 0;
      }

      // Frozen check (lasts multiple turns)
      if ((attacker.frozenTurns ?? 0) > 0) {
        attacker.frozenTurns--;
        addFrame(`${attacker.name} is frozen solid and cannot act!`, 'system', null, []);
        continue;
      }

      // Stunned check
      if (attacker.stunned) {
        attacker.stunned = false;
        addFrame(`${attacker.name} is stunned and cannot act!`, 'system', null, []);
        continue;
      }

      // Slow: decay 1 stack, damage reduction is applied inside executeAttack via critMult
      if ((attacker.slowStacks ?? 0) > 0) {
        attacker.slowStacks--;
      }

      executeAttack(attacker, playerSlots, enemySlots, addFrame);

      // Reflect: if the frontmost enemy has reflect, it bounces damage back
      const hitEnemy = getFrontmost(enemySlots);
      if (hitEnemy && (hitEnemy.reflectDamage ?? 0) > 0 && hitEnemy.currentHp > 0) {
        const reflAmt = hitEnemy.reflectDamage;
        hitEnemy.reflectDamage = 0;
        const reflEvents: DamageEvent[] = [];
        applyDmg(attacker, reflAmt, reflEvents);
        if (reflEvents.length > 0) {
          addFrame(`${hitEnemy.name} reflects ${reflAmt} damage back!`, 'passive', null, reflEvents);
        }
      }

      processDeaths(playerSlots, enemySlots, addFrame);
    }

    if (getAliveCards(playerSlots).length === 0) break;
    if (getAliveCards(enemySlots).length === 0) break;

    // Enemy attacks (slot 0 → 3)
    for (let i = 0; i < 4; i++) {
      const attacker = enemySlots[i];
      if (!attacker || attacker.currentHp <= 0) continue;
      if (getAliveCards(playerSlots).length === 0) break;

      // Titanplate Juggernaut (enemy): immune to stun/freeze on its turn
      if (attacker.defId === 'titanplate_juggernaut') {
        attacker.stunned = false;
        attacker.frozenTurns = 0;
        attacker.slowStacks = 0;
      }

      // Frozen check
      if ((attacker.frozenTurns ?? 0) > 0) {
        attacker.frozenTurns--;
        addFrame(`${attacker.name} is frozen solid and cannot act!`, 'system', null, []);
        continue;
      }

      // Stunned check
      if (attacker.stunned) {
        attacker.stunned = false;
        addFrame(`${attacker.name} is stunned and cannot act!`, 'system', null, []);
        continue;
      }

      // Slow: decay 1 stack, damage reduction applied inside executeAttack via critMult
      if ((attacker.slowStacks ?? 0) > 0) {
        attacker.slowStacks--;
      }

      executeAttack(attacker, enemySlots, playerSlots, addFrame);

      // Reflect: if the frontmost player card has reflect, bounce damage back
      const hitPlayer = getFrontmost(playerSlots);
      if (hitPlayer && (hitPlayer.reflectDamage ?? 0) > 0 && hitPlayer.currentHp > 0) {
        const reflAmt = hitPlayer.reflectDamage;
        hitPlayer.reflectDamage = 0;
        const reflEvents: DamageEvent[] = [];
        applyDmg(attacker, reflAmt, reflEvents);
        if (reflEvents.length > 0) {
          addFrame(`${hitPlayer.name} reflects ${reflAmt} damage back!`, 'passive', null, reflEvents);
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
    element: def.element,
    isPlayer,
    attackBonus: 0,
    damageReduction: 0,
    critChanceBonus: 0,
    critDamageBonus: 0,
    dodgeChance: 0,
    poisonStacks: 0,
    burnStacks: 0,
    stunned: false,
    slowStacks: 0,
    frozenTurns: 0,
    reflectDamage: 0,
    hasRevived: false,
    isDead: false,
    permanentDodgeChance: 0,
    permanentDamageReduction: 0,
    permanentAttackBonus: 0,
    permanentCritBonus: 0,
    permanentCritDamageBonus: 0,
    characterAttackMult: 1.0,
    characterDoubleCrit: false,
    damageTakenMult: 1.0,
  };
}

// Pick a random reward card based on rarity weights
export function pickRewardCardId(wave: number, legendaryBonusMult = 0): string {
  const allCards = Object.values(CARD_DATABASE);

  const legendaryChance = Math.min((0.01 + wave * 0.005) * (1 + legendaryBonusMult), 0.12);
  const epicChance = Math.min(0.04 + wave * 0.01, 0.12);
  const rareChance = Math.min(0.10 + wave * 0.015, 0.20);
  const uncommonChance = Math.min(0.25 + wave * 0.01, 0.30);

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
