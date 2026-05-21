import { RunSaveData } from './types';
import { getRunSave, setRunSave } from './userStore';

export function saveRun(data: Omit<RunSaveData, 'savedAt'>): void {
  setRunSave({ ...data, savedAt: Date.now() });
}

export function loadRun(): RunSaveData | null {
  const save = getRunSave();
  if (!save) return null;
  if (typeof save.wave !== 'number' || !Array.isArray(save.playerSlots)) return null;
  return save;
}

export function clearRun(): void {
  setRunSave(null);
}

export function hasSavedRun(): boolean {
  return loadRun() !== null;
}
