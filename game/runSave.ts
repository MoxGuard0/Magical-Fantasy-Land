import { RunSaveData } from './types';

const SAVE_KEY = 'darkRealm_runSave';

export function saveRun(data: Omit<RunSaveData, 'savedAt'>): void {
  const payload: RunSaveData = { ...data, savedAt: Date.now() };
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
  } catch {
    // storage full or unavailable — silently ignore
  }
}

export function loadRun(): RunSaveData | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as RunSaveData;
    if (typeof parsed.wave !== 'number' || !Array.isArray(parsed.playerSlots)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearRun(): void {
  localStorage.removeItem(SAVE_KEY);
}

export function hasSavedRun(): boolean {
  return loadRun() !== null;
}
