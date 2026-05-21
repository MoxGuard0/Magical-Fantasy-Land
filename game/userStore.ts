import { RunSaveData } from './types';
import { updateUserData } from './airtableApi';

export interface UserData {
  quartzStars: number;
  pity4: number;
  pity5: number;
  ownedChars: Record<string, number>;
  activeChars: string[];
  runSave: RunSaveData | null;
}

interface Session {
  username: string;
  recordId: string;
}

const SESSION_KEY = 'darkRealm_session';

const DEFAULT_DATA: UserData = {
  quartzStars: 0,
  pity4: 0,
  pity5: 0,
  ownedChars: {},
  activeChars: [],
  runSave: null,
};

let _data: UserData = { ...DEFAULT_DATA };
let _session: Session | null = null;
let _syncTimer: ReturnType<typeof setTimeout> | null = null;
let _retryTimer: ReturnType<typeof setTimeout> | null = null;
let _retryCount = 0;
const MAX_RETRIES = 4;
const RETRY_DELAYS = [2_000, 5_000, 15_000, 30_000];

export function parseUserData(raw: string | undefined | null): UserData {
  if (!raw) return { ...DEFAULT_DATA };
  try {
    const p = JSON.parse(raw);
    return {
      quartzStars: typeof p.quartzStars === 'number' ? p.quartzStars : 0,
      pity4: typeof p.pity4 === 'number' ? p.pity4 : 0,
      pity5: typeof p.pity5 === 'number' ? p.pity5 : 0,
      ownedChars: p.ownedChars && typeof p.ownedChars === 'object' ? p.ownedChars : {},
      activeChars: Array.isArray(p.activeChars) ? p.activeChars : [],
      runSave: p.runSave ?? null,
    };
  } catch {
    return { ...DEFAULT_DATA };
  }
}

export function initUser(session: Session, rawData: string | undefined | null): void {
  _session = session;
  _data = parseUserData(rawData);
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function getSession(): Session | null {
  if (_session) return _session;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Session;
  } catch {
    return null;
  }
}

export function clearSession(): void {
  _session = null;
  _data = { ...DEFAULT_DATA };
  if (_syncTimer) clearTimeout(_syncTimer);
  localStorage.removeItem(SESSION_KEY);
}

export function isLoggedIn(): boolean {
  return getSession() !== null;
}

export function getUsername(): string {
  return _session?.username ?? getSession()?.username ?? '';
}

export function setAllData(raw: string | undefined | null): void {
  _data = parseUserData(raw);
}

async function syncNow(): Promise<void> {
  const session = _session ?? getSession();
  if (!session) return;
  try {
    await updateUserData(session.recordId, JSON.stringify(_data));
    _retryCount = 0;
    if (_retryTimer) { clearTimeout(_retryTimer); _retryTimer = null; }
  } catch (err) {
    console.error(`[userStore] Airtable sync failed (attempt ${_retryCount + 1}):`, err);
    if (_retryCount < MAX_RETRIES) {
      const delay = RETRY_DELAYS[_retryCount];
      _retryCount++;
      if (_retryTimer) clearTimeout(_retryTimer);
      _retryTimer = setTimeout(() => { _retryTimer = null; syncNow(); }, delay);
    } else {
      console.error('[userStore] Max retries reached — progress may not be saved.');
    }
  }
}

function scheduleSync(): void {
  if (_syncTimer) clearTimeout(_syncTimer);
  // A new change cancels any pending retry — syncNow will be called fresh
  if (_retryTimer) { clearTimeout(_retryTimer); _retryTimer = null; _retryCount = 0; }
  _syncTimer = setTimeout(() => { _syncTimer = null; syncNow(); }, 800);
}

// --- Quartz Stars ---
export function getQuartzStars(): number {
  return _data.quartzStars;
}
export function setQuartzStars(n: number): void {
  _data.quartzStars = Math.max(0, n);
  scheduleSync();
}

// --- Pity Counters ---
export function getPity4(): number { return _data.pity4; }
export function getPity5(): number { return _data.pity5; }
export function savePity(pity4: number, pity5: number): void {
  _data.pity4 = pity4;
  _data.pity5 = pity5;
  scheduleSync();
}

// --- Full gacha state save (stars + pity at once) ---
export function saveGachaAll(quartzStars: number, pity4: number, pity5: number): void {
  _data.quartzStars = Math.max(0, quartzStars);
  _data.pity4 = pity4;
  _data.pity5 = pity5;
  scheduleSync();
}

// --- Owned Characters ---
export function getOwnedChars(): Record<string, number> {
  return { ..._data.ownedChars };
}
export function setOwnedChars(owned: Record<string, number>): void {
  _data.ownedChars = owned;
  scheduleSync();
}

// --- Active Characters ---
export function getActiveCharIds(): string[] {
  return [...(_data.activeChars ?? [])];
}
export function setActiveCharIds(ids: string[]): void {
  _data.activeChars = ids.slice(0, 3);
  scheduleSync();
}

// --- Run Save ---
export function getRunSave(): RunSaveData | null {
  return _data.runSave ?? null;
}
export function setRunSave(save: RunSaveData | null): void {
  _data.runSave = save;
  scheduleSync();
}
