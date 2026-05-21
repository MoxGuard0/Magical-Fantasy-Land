import { CharacterDef, pickCharacterByStars, addCharacterPull, MAX_CHAR_COPIES } from './characters';

export const PULL_COST = 100;
export const SOFT_PITY_START = 65;
export const HARD_PITY_5 = 80;
export const HARD_PITY_4 = 10;

export type StarRating = 3 | 4 | 5;

export interface PullResult {
  character: CharacterDef;
  stars: StarRating;
  isNew: boolean;
  isBoost: boolean;
  wasAtMax: boolean;
  dupStarsRefund: number;
  newCopyCount: number;
}

export interface GachaState {
  quartzStars: number;
  pity4Counter: number;
  pity5Counter: number;
}

export const DUPE_REFUND = 50;

export function starsForWave(wave: number): number {
  return Math.floor(15 * Math.pow(1.18, wave - 1));
}

export function loadGachaState(): GachaState {
  return {
    quartzStars: parseInt(localStorage.getItem('darkRealm_quartzStars') ?? '0', 10),
    pity4Counter: parseInt(localStorage.getItem('darkRealm_pity4') ?? '0', 10),
    pity5Counter: parseInt(localStorage.getItem('darkRealm_pity5') ?? '0', 10),
  };
}

export function saveGachaState(state: GachaState): void {
  localStorage.setItem('darkRealm_quartzStars', String(state.quartzStars));
  localStorage.setItem('darkRealm_pity4', String(state.pity4Counter));
  localStorage.setItem('darkRealm_pity5', String(state.pity5Counter));
}

export function addStars(wave: number): number {
  const earned = starsForWave(wave);
  const current = parseInt(localStorage.getItem('darkRealm_quartzStars') ?? '0', 10);
  localStorage.setItem('darkRealm_quartzStars', String(current + earned));
  return earned;
}

function rollStars(pity4: number, pity5: number): StarRating {
  if (pity5 >= HARD_PITY_5) return 5;
  if (pity4 >= HARD_PITY_4) return 4;

  let rate5 = 0.008;
  if (pity5 >= SOFT_PITY_START) {
    rate5 += (pity5 - SOFT_PITY_START + 1) * 0.05;
  }
  rate5 = Math.min(rate5, 1);
  const rate4 = 0.06;

  const roll = Math.random();
  if (roll < rate5) return 5;
  if (roll < rate5 + rate4) return 4;
  return 3;
}

export function doPulls(
  state: GachaState,
  count: 1 | 10
): { results: PullResult[]; newState: GachaState } {
  const totalCost = PULL_COST * count;
  if (state.quartzStars < totalCost) throw new Error('Not enough quartz stars');

  let p4 = state.pity4Counter;
  let p5 = state.pity5Counter;
  const results: PullResult[] = [];
  let starsRefundTotal = 0;

  for (let i = 0; i < count; i++) {
    p4++;
    p5++;

    const stars = rollStars(p4, p5);
    const character = pickCharacterByStars(stars);
    const { isNew, count: newCopyCount, wasAtMax } = addCharacterPull(character.id);
    const isBoost = !isNew && !wasAtMax;
    const dupStarsRefund = wasAtMax ? DUPE_REFUND : 0;
    starsRefundTotal += dupStarsRefund;
    results.push({ character, stars, isNew, isBoost, wasAtMax, dupStarsRefund, newCopyCount });

    if (stars === 5) {
      p5 = 0;
      p4 = 0;
    } else if (stars === 4) {
      p4 = 0;
    }
  }

  const newState: GachaState = {
    quartzStars: state.quartzStars - totalCost + starsRefundTotal,
    pity4Counter: p4,
    pity5Counter: p5,
  };

  return { results, newState };
}

export function getRatesAtCurrentPity(pity5Counter: number): {
  rate3: number;
  rate4: number;
  rate5: number;
  inSoftPity: boolean;
} {
  let rate5 = 0.008;
  const inSoftPity = pity5Counter >= SOFT_PITY_START;
  if (inSoftPity) {
    rate5 += (pity5Counter - SOFT_PITY_START + 1) * 0.05;
  }
  rate5 = Math.min(rate5, 1);
  const rate4 = 0.06;
  const rate3 = Math.max(0, 1 - rate5 - rate4);
  return { rate3, rate4, rate5, inSoftPity };
}
