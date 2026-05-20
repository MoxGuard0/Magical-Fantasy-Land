import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation } from 'wouter';
import { ArrowLeft, Sparkles, Check, Users } from 'lucide-react';
import {
  loadGachaState,
  saveGachaState,
  doPulls,
  getRatesAtCurrentPity,
  PULL_COST,
  HARD_PITY_4,
  HARD_PITY_5,
  SOFT_PITY_START,
  PullResult,
  GachaState,
  DUPE_REFUND,
} from '@/game/gacha';
import {
  ALL_CHARACTERS,
  CharacterDef,
  loadOwnedCharacters,
  loadActiveCharIds,
  saveActiveCharIds,
  getCharacterBoostMult,
  MAX_CHAR_COPIES,
} from '@/game/characters';

const STAR_STYLES: Record<number, { label: string; color: string; glow: string; bg: string; border: string }> = {
  3: {
    label: '3★',
    color: 'text-blue-300',
    glow: '0 0 20px rgba(147,197,253,0.6)',
    bg: 'bg-blue-950/50',
    border: 'border-blue-600/60',
  },
  4: {
    label: '4★',
    color: 'text-purple-300',
    glow: '0 0 30px rgba(168,85,247,0.8)',
    bg: 'bg-purple-950/60',
    border: 'border-purple-500/70',
  },
  5: {
    label: '5★',
    color: 'text-amber-300',
    glow: '0 0 50px rgba(245,158,11,1), 0 0 100px rgba(245,158,11,0.4)',
    bg: 'bg-amber-950/60',
    border: 'border-amber-400/80',
  },
};

function StarRow({ stars }: { stars: number }) {
  const s = STAR_STYLES[stars];
  return (
    <div className="flex gap-0.5 justify-center">
      {Array.from({ length: stars }).map((_, i) => (
        <motion.span
          key={i}
          className={`text-xl ${s.color}`}
          initial={{ opacity: 0, scale: 0.3, rotate: -30 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{ delay: 0.3 + i * 0.08, type: 'spring', stiffness: 400, damping: 15 }}
        >
          ★
        </motion.span>
      ))}
    </div>
  );
}

function CharacterPortrait({
  character,
  size = 'md',
  dimmed = false,
}: {
  character: CharacterDef;
  size?: 'sm' | 'md' | 'lg';
  dimmed?: boolean;
}) {
  const sizeClass = size === 'sm' ? 'w-16 h-20' : size === 'lg' ? 'w-full h-44' : 'w-full h-32';
  const iconSize = size === 'sm' ? 'text-3xl' : 'text-5xl';
  return (
    <div className={`relative ${sizeClass} rounded-lg overflow-hidden flex-shrink-0 ${dimmed ? 'opacity-30 grayscale' : ''}`}>
      {/* Gradient + icon as fallback background */}
      <div className={`absolute inset-0 bg-gradient-to-b ${character.portraitGradient} flex items-center justify-center`}>
        <span className={iconSize}>{character.portraitIcon}</span>
      </div>
      {/* PNG art on top */}
      <img
        src={`/character_art/${character.id}.png`}
        alt={character.name}
        className="absolute inset-0 w-full h-full object-cover object-top"
        onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
      />
      {/* Subtle bottom fade */}
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/60 to-transparent pointer-events-none" />
    </div>
  );
}

function PullCard({ result, index }: { result: PullResult; index: number }) {
  const s = STAR_STYLES[result.stars];
  return (
    <motion.div
      className={`relative rounded-xl border-2 ${s.border} ${s.bg} overflow-hidden flex flex-col items-center gap-2 p-3`}
      style={{ boxShadow: s.glow, width: '150px', minHeight: '240px' }}
      initial={{ opacity: 0, scale: 0.5, y: 40 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ delay: index * 0.07, type: 'spring', stiffness: 280, damping: 20 }}
    >
      {result.stars === 5 && (
        <motion.div
          className="absolute inset-0 pointer-events-none"
          animate={{ opacity: [0.4, 0.8, 0.4] }}
          transition={{ duration: 1.5, repeat: Infinity }}
          style={{ background: 'radial-gradient(ellipse at center, rgba(245,158,11,0.2) 0%, transparent 70%)' }}
        />
      )}
      {result.stars === 4 && (
        <motion.div
          className="absolute inset-0 pointer-events-none"
          animate={{ opacity: [0.3, 0.6, 0.3] }}
          transition={{ duration: 2, repeat: Infinity }}
          style={{ background: 'radial-gradient(ellipse at center, rgba(168,85,247,0.15) 0%, transparent 70%)' }}
        />
      )}

      <StarRow stars={result.stars} />

      <div className={`w-full h-36 rounded-lg overflow-hidden relative bg-gradient-to-b ${result.character.portraitGradient} flex items-center justify-center`}>
        <span className="text-5xl">{result.character.portraitIcon}</span>
        <img
          src={`/character_art/${result.character.id}.png`}
          alt={result.character.name}
          className="absolute inset-0 w-full h-full object-cover object-top"
          onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
        />
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/60 to-transparent pointer-events-none" />
      </div>

      <div className="text-center">
        <p className={`cinzel font-bold text-[12px] leading-tight ${s.color}`}>{result.character.name}</p>
        <p className="text-[9px] text-muted-foreground/70">{result.character.title}</p>
      </div>

      <div className="w-full border-t border-white/10 pt-1.5 flex-1">
        <p className="text-[9px] text-muted-foreground/80 text-center leading-snug line-clamp-3">
          {result.character.passiveText}
        </p>
      </div>

      {result.isNew && (
        <div className="w-full bg-green-950/60 border border-green-700/50 rounded px-2 py-1 text-center">
          <p className="text-[9px] text-green-300 font-semibold">New!</p>
        </div>
      )}
      {result.isBoost && (
        <div className="w-full bg-blue-950/60 border border-blue-700/50 rounded px-2 py-1 text-center">
          <p className="text-[9px] text-blue-300 font-semibold">
            Boosted! ×{result.newCopyCount}/{MAX_CHAR_COPIES}
          </p>
          <p className="text-[8px] text-blue-400/70">
            +{Math.round((getCharacterBoostMult(result.newCopyCount) - 1) * 100)}% passive
          </p>
        </div>
      )}
      {result.wasAtMax && (
        <div className="w-full bg-amber-950/60 border border-amber-700/50 rounded px-2 py-1 text-center">
          <p className="text-[9px] text-amber-300 font-semibold">Max copies! +{result.dupStarsRefund} ✦</p>
        </div>
      )}
    </motion.div>
  );
}

function PityBar({
  label,
  current,
  max,
  softStart,
  color,
  guaranteeLabel,
}: {
  label: string;
  current: number;
  max: number;
  softStart?: number;
  color: string;
  guaranteeLabel: string;
}) {
  const pct = Math.min((current / max) * 100, 100);
  const softPct = softStart ? (softStart / max) * 100 : undefined;
  return (
    <div className="w-full space-y-1.5">
      <div className="flex items-center justify-between">
        <span className={`text-xs font-semibold ${color}`}>{label}</span>
        <span className="text-xs text-muted-foreground/70 font-mono">
          {current} / {max} — {guaranteeLabel}
        </span>
      </div>
      <div className="relative h-2 bg-muted/40 rounded-full overflow-hidden">
        {softPct !== undefined && (
          <div
            className="absolute top-0 bottom-0 bg-amber-500/20 rounded-full"
            style={{ left: `${softPct}%`, right: 0 }}
          />
        )}
        <motion.div
          className={`h-full rounded-full ${color.replace('text-', 'bg-')}`}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        />
      </div>
      {softPct !== undefined && current >= (softStart ?? 999) && (
        <p className="text-[10px] text-amber-400/80 font-semibold">
          ✦ Soft pity active — 5★ chance increasing each pull
        </p>
      )}
    </div>
  );
}

function CrystalOrb({ pulling }: { pulling: boolean }) {
  return (
    <motion.div
      className="relative w-28 h-28 flex items-center justify-center"
      animate={pulling ? { rotate: 360 } : { rotate: 0 }}
      transition={pulling ? { duration: 0.8, repeat: Infinity, ease: 'linear' } : { duration: 0.3 }}
    >
      <motion.div
        className="absolute inset-0 rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(139,92,246,0.6) 0%, rgba(245,158,11,0.2) 50%, transparent 70%)' }}
        animate={pulling
          ? { scale: [1, 1.3, 1], opacity: [0.7, 1, 0.7] }
          : { scale: [1, 1.05, 1], opacity: [0.5, 0.8, 0.5] }}
        transition={{ duration: pulling ? 0.6 : 3, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="text-5xl select-none"
        animate={pulling ? { scale: [1, 1.2, 0.9, 1.1, 1] } : { y: [0, -4, 0] }}
        transition={{ duration: pulling ? 0.5 : 2.5, repeat: Infinity, ease: 'easeInOut' }}
      >
        💎
      </motion.div>
      {pulling && (
        <>
          {[...Array(6)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-1.5 h-1.5 rounded-full bg-amber-400"
              style={{ top: '50%', left: '50%' }}
              animate={{
                x: Math.cos((i / 6) * Math.PI * 2) * 55,
                y: Math.sin((i / 6) * Math.PI * 2) * 55,
                opacity: [1, 0],
                scale: [1, 0.3],
              }}
              transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.1 }}
            />
          ))}
        </>
      )}
    </motion.div>
  );
}

const SLOT_COLORS = ['text-green-300', 'text-cyan-300', 'text-violet-300'];
const SLOT_BADGES = ['bg-green-900/70 border-green-600/50', 'bg-cyan-900/70 border-cyan-600/50', 'bg-violet-900/70 border-violet-600/50'];

function InventoryTab({
  ownedChars,
  activeCharIds,
  onSelect,
}: {
  ownedChars: Record<string, number>;
  activeCharIds: string[];
  onSelect: (id: string) => void;
}) {
  const starGroups: (3 | 4 | 5)[] = [5, 4, 3];

  return (
    <div className="w-full space-y-6">
      <div className="flex items-center justify-between px-1">
        <p className="text-[10px] text-muted-foreground/50">Select up to 3 characters. All their passives apply.</p>
        <p className={`text-[10px] font-mono font-bold ${activeCharIds.length === 3 ? 'text-amber-400' : 'text-muted-foreground/50'}`}>
          {activeCharIds.length}/3 active
        </p>
      </div>
      {starGroups.map(stars => {
        const chars = ALL_CHARACTERS.filter(c => c.stars === stars);
        const s = STAR_STYLES[stars];
        return (
          <div key={stars}>
            <p className={`text-xs font-mono tracking-widest uppercase mb-3 ${s.color}`}>
              {stars}★ Characters
            </p>
            <div className="grid grid-cols-2 gap-3">
              {chars.map(char => {
                const owned = ownedChars[char.id] ?? 0;
                const slotIndex = activeCharIds.indexOf(char.id);
                const isActive = slotIndex !== -1;
                const isOwned = owned > 0;
                const boostMult = getCharacterBoostMult(owned);
                const boostPct = Math.round((boostMult - 1) * 100);
                const atMax = owned >= MAX_CHAR_COPIES;
                return (
                  <motion.button
                    key={char.id}
                    onClick={() => isOwned && onSelect(char.id)}
                    disabled={!isOwned}
                    className={`relative flex flex-col rounded-xl border-2 text-left transition-all overflow-hidden
                      ${isActive
                        ? `${s.border} ${s.bg}`
                        : isOwned
                          ? 'border-border bg-card/60 hover:border-border/80 hover:bg-card/80'
                          : 'border-border/30 bg-card/20 cursor-not-allowed'
                      }`}
                    style={isActive ? { boxShadow: s.glow } : {}}
                    whileHover={isOwned ? { scale: 1.02 } : {}}
                    whileTap={isOwned ? { scale: 0.98 } : {}}
                  >
                    <CharacterPortrait character={char} size="lg" dimmed={!isOwned} />

                    <div className="p-2.5 flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
                        <span className={`text-xs font-bold cinzel ${isOwned ? s.color : 'text-muted-foreground/40'}`}>
                          {char.name}
                        </span>
                        {owned > 1 && (
                          <span className={`text-[9px] border px-1 rounded font-mono ${atMax ? 'bg-amber-900/60 border-amber-700/50 text-amber-300' : 'bg-blue-900/60 border-blue-700/50 text-blue-300'}`}>
                            ×{owned}{atMax ? ' MAX' : ''}
                          </span>
                        )}
                        {boostPct > 0 && (
                          <span className="text-[9px] bg-blue-950/60 border border-blue-700/40 text-blue-400 px-1 rounded font-mono">
                            +{boostPct}%
                          </span>
                        )}
                      </div>
                      <p className={`text-[9px] mb-1 ${isOwned ? 'text-muted-foreground/60' : 'text-muted-foreground/25'}`}>
                        {char.title}
                      </p>
                      <p className={`text-[9px] leading-snug line-clamp-2 ${isOwned ? 'text-muted-foreground/80' : 'text-muted-foreground/20'}`}>
                        {char.passiveText}
                      </p>
                    </div>

                    {isActive && (
                      <div className={`absolute top-2 right-2 flex items-center justify-center w-5 h-5 rounded-full border ${SLOT_BADGES[slotIndex]}`}>
                        <span className={`text-[9px] font-bold ${SLOT_COLORS[slotIndex]}`}>{slotIndex + 1}</span>
                      </div>
                    )}
                    {!isOwned && (
                      <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-black/40">
                        <span className="text-[10px] text-muted-foreground/60 font-mono tracking-widest">NOT OBTAINED</span>
                      </div>
                    )}
                  </motion.button>
                );
              })}
            </div>
          </div>
        );
      })}
      <p className="text-[10px] text-muted-foreground/40 text-center">
        Duplicate characters up to ×{MAX_CHAR_COPIES} boost passives (+2% each). At max copies, get {DUPE_REFUND} ✦ refund instead.
      </p>
    </div>
  );
}

export default function GachaScreen() {
  const [, setLocation] = useLocation();
  const [tab, setTab] = useState<'summon' | 'inventory'>('summon');
  const [gachaState, setGachaState] = useState<GachaState>(loadGachaState);
  const [ownedChars, setOwnedChars] = useState<Record<string, number>>({});
  const [activeCharIds, setActiveCharIds] = useState<string[]>([]);
  const [pulling, setPulling] = useState(false);
  const [results, setResults] = useState<PullResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setGachaState(loadGachaState());
    setOwnedChars(loadOwnedCharacters());
    setActiveCharIds(loadActiveCharIds());
  }, []);

  const rates = getRatesAtCurrentPity(gachaState.pity5Counter);

  function handleSelectChar(id: string) {
    let newIds: string[];
    if (activeCharIds.includes(id)) {
      newIds = activeCharIds.filter(x => x !== id);
    } else if (activeCharIds.length < 3) {
      newIds = [...activeCharIds, id];
    } else {
      newIds = [...activeCharIds.slice(1), id];
    }
    saveActiveCharIds(newIds);
    setActiveCharIds(newIds);
  }

  async function handlePull(count: 1 | 10) {
    if (pulling) return;
    setError(null);
    if (gachaState.quartzStars < PULL_COST * count) {
      setError(`Not enough Quartz Stars. Need ${PULL_COST * count} ✦`);
      return;
    }
    setPulling(true);
    setResults(null);
    await new Promise(r => setTimeout(r, count === 1 ? 900 : 600));

    const { results: res, newState } = doPulls(gachaState, count);
    saveGachaState(newState);
    setGachaState(newState);
    setOwnedChars(loadOwnedCharacters());
    setResults(res);
    setPulling(false);
  }

  const canPull1 = gachaState.quartzStars >= PULL_COST;
  const canPull10 = gachaState.quartzStars >= PULL_COST * 10;

  const highestStar = results ? Math.max(...results.map(r => r.stars)) : 0;
  const resultStyle = STAR_STYLES[highestStar] ?? STAR_STYLES[3];

  const activeChars = ALL_CHARACTERS.filter(c => activeCharIds.includes(c.id));

  return (
    <div className="min-h-screen bg-background flex flex-col items-center relative overflow-hidden select-none">
      <div className="absolute inset-0 bg-gradient-to-b from-purple-950/30 via-background to-background pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(139,92,246,0.15)_0%,transparent_60%)] pointer-events-none" />

      {/* Header */}
      <div className="relative z-10 w-full flex items-center justify-between px-6 py-3 border-b border-border bg-card/40 backdrop-blur-sm">
        <button
          onClick={() => setLocation('/')}
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
        <h1 className="cinzel font-black text-xl text-foreground">Quartz Summon</h1>
        <div className="flex items-center gap-1.5 bg-amber-950/50 border border-amber-700/40 rounded-full px-3 py-1">
          <span className="text-amber-400 text-sm">✦</span>
          <span className="text-amber-300 font-bold font-mono text-sm">
            {gachaState.quartzStars.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="relative z-10 w-full flex border-b border-border">
        {(['summon', 'inventory'] as const).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-semibold transition-all
              ${tab === t
                ? 'text-foreground border-b-2 border-purple-400 bg-card/30'
                : 'text-muted-foreground hover:text-foreground/70'
              }`}
          >
            {t === 'summon' ? <Sparkles className="w-3.5 h-3.5" /> : <Users className="w-3.5 h-3.5" />}
            {t === 'summon' ? 'Summon' : `Inventory (${Object.keys(ownedChars).filter(k => ownedChars[k] > 0).length}/${ALL_CHARACTERS.length})`}
          </button>
        ))}
      </div>

      <div className="relative z-10 w-full max-w-2xl flex flex-col items-center gap-5 px-4 py-5">

        {tab === 'summon' && (
          <>
            {/* Active characters banner */}
            {activeChars.length > 0 && (
              <motion.div
                className="w-full space-y-2"
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <p className="text-[10px] font-mono tracking-widest text-muted-foreground/50 uppercase">Active Characters</p>
                <div className="grid grid-cols-3 gap-2">
                  {activeChars.map((char, idx) => {
                    const copies = ownedChars[char.id] ?? 1;
                    const boostPct = Math.round((getCharacterBoostMult(copies) - 1) * 100);
                    return (
                      <motion.div
                        key={char.id}
                        className={`flex flex-col rounded-xl border-2 overflow-hidden ${STAR_STYLES[char.stars].border} ${STAR_STYLES[char.stars].bg}`}
                        style={{ boxShadow: STAR_STYLES[char.stars].glow }}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: idx * 0.05 }}
                      >
                        <CharacterPortrait character={char} size="lg" />
                        <div className="p-2">
                          <div className="flex items-center gap-1 flex-wrap mb-0.5">
                            <span className={`cinzel font-bold text-[10px] leading-tight ${STAR_STYLES[char.stars].color}`}>{char.name}</span>
                            <span className={`text-[8px] font-mono border rounded px-0.5 ${SLOT_BADGES[idx]} ${SLOT_COLORS[idx]}`}>#{idx + 1}</span>
                            {boostPct > 0 && (
                              <span className="text-[8px] text-blue-400 font-mono">+{boostPct}%</span>
                            )}
                          </div>
                          <p className="text-[8px] text-muted-foreground/60 leading-snug line-clamp-2">{char.passiveText}</p>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {/* Crystal + pull buttons */}
            <motion.div
              className="flex flex-col items-center gap-4"
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <CrystalOrb pulling={pulling} />

              <div className="flex gap-3">
                <motion.button
                  onClick={() => handlePull(1)}
                  disabled={!canPull1 || pulling}
                  className="px-6 py-2.5 bg-purple-700 hover:bg-purple-600 disabled:opacity-40 disabled:cursor-not-allowed
                             text-white cinzel font-bold rounded-lg border border-purple-500/40 text-sm transition-all"
                  style={{ boxShadow: canPull1 ? '0 0 20px rgba(139,92,246,0.4)' : 'none' }}
                  whileHover={canPull1 ? { scale: 1.04 } : {}}
                  whileTap={canPull1 ? { scale: 0.96 } : {}}
                >
                  <span className="flex items-center gap-2">
                    <Sparkles className="w-3.5 h-3.5" />
                    Pull × 1
                    <span className="text-amber-300 text-xs">({PULL_COST} ✦)</span>
                  </span>
                </motion.button>

                <motion.button
                  onClick={() => handlePull(10)}
                  disabled={!canPull10 || pulling}
                  className="px-6 py-2.5 bg-amber-800/80 hover:bg-amber-700 disabled:opacity-40 disabled:cursor-not-allowed
                             text-white cinzel font-bold rounded-lg border border-amber-600/40 text-sm transition-all"
                  style={{ boxShadow: canPull10 ? '0 0 20px rgba(245,158,11,0.35)' : 'none' }}
                  whileHover={canPull10 ? { scale: 1.04 } : {}}
                  whileTap={canPull10 ? { scale: 0.96 } : {}}
                >
                  <span className="flex items-center gap-2">
                    <Sparkles className="w-3.5 h-3.5" />
                    Pull × 10
                    <span className="text-amber-300 text-xs">({PULL_COST * 10} ✦)</span>
                  </span>
                </motion.button>
              </div>

              {error && (
                <motion.p
                  className="text-red-400 text-sm font-semibold"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  {error}
                </motion.p>
              )}

              {pulling && (
                <motion.p
                  className="text-purple-300/80 text-sm font-mono tracking-widest uppercase animate-pulse"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  Summoning...
                </motion.p>
              )}
            </motion.div>

            {/* Pity trackers */}
            <motion.div
              className="w-full bg-card/60 border border-border rounded-xl p-4 space-y-4"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
            >
              <p className="text-xs font-mono tracking-widest text-muted-foreground uppercase">Pity Progress</p>
              <PityBar
                label="4★ Guaranteed"
                current={gachaState.pity4Counter}
                max={HARD_PITY_4}
                color="text-purple-400"
                guaranteeLabel={`${HARD_PITY_4 - gachaState.pity4Counter} pulls away`}
              />
              <PityBar
                label="5★ Guaranteed"
                current={gachaState.pity5Counter}
                max={HARD_PITY_5}
                softStart={SOFT_PITY_START}
                color="text-amber-400"
                guaranteeLabel={`${HARD_PITY_5 - gachaState.pity5Counter} pulls away`}
              />
            </motion.div>

            {/* Rates */}
            <motion.div
              className="w-full bg-card/40 border border-border/60 rounded-xl p-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.35 }}
            >
              <p className="text-xs font-mono tracking-widest text-muted-foreground uppercase mb-3">Current Rates</p>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: '3★', rate: rates.rate3, color: 'text-blue-300', barColor: 'bg-blue-500/60' },
                  { label: '4★', rate: rates.rate4, color: 'text-purple-300', barColor: 'bg-purple-500' },
                  { label: '5★', rate: rates.rate5, color: 'text-amber-300', barColor: 'bg-amber-500' },
                ].map(r => (
                  <div key={r.label} className="flex flex-col items-center gap-1.5">
                    <span className={`text-xs font-bold ${r.color}`}>{r.label}</span>
                    <span className={`text-sm font-mono font-bold ${r.color}`}>
                      {(r.rate * 100).toFixed(1)}%
                    </span>
                    <div className="w-full h-1 bg-muted/40 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${r.barColor}`}
                        style={{ width: `${Math.min(r.rate * 100 * 3, 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              {rates.inSoftPity && (
                <motion.p
                  className="text-amber-400/90 text-[11px] font-semibold text-center mt-3"
                  animate={{ opacity: [0.7, 1, 0.7] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                >
                  ✦ Soft pity active — 5★ chance has increased
                </motion.p>
              )}
            </motion.div>

            <motion.p
              className="text-muted-foreground/40 text-xs text-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              Earn ✦ Quartz Stars by clearing waves. Higher waves give exponentially more stars.
            </motion.p>
          </>
        )}

        {tab === 'inventory' && (
          <motion.div
            className="w-full"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {Object.keys(ownedChars).filter(k => ownedChars[k] > 0).length === 0 ? (
              <div className="flex flex-col items-center gap-3 py-12 text-center">
                <span className="text-4xl opacity-30">👤</span>
                <p className="text-muted-foreground/50 text-sm">No characters yet.</p>
                <p className="text-muted-foreground/30 text-xs">Head to the Summon tab and do some pulls!</p>
              </div>
            ) : (
              <InventoryTab
                ownedChars={ownedChars}
                activeCharIds={activeCharIds}
                onSelect={handleSelectChar}
              />
            )}
          </motion.div>
        )}
      </div>

      {/* Pull Results Overlay */}
      <AnimatePresence>
        {results && !pulling && (
          <motion.div
            className="fixed inset-0 z-50 flex flex-col items-center justify-start overflow-y-auto bg-black/85 backdrop-blur-sm py-10"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setResults(null)}
          >
            {highestStar >= 5 && (
              <motion.div
                className="absolute inset-0 pointer-events-none"
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 0.6, 0.3] }}
                transition={{ duration: 1.5 }}
                style={{ background: 'radial-gradient(ellipse at center, rgba(245,158,11,0.25) 0%, transparent 60%)' }}
              />
            )}
            {highestStar === 4 && (
              <motion.div
                className="absolute inset-0 pointer-events-none"
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 0.5, 0.25] }}
                transition={{ duration: 1.5 }}
                style={{ background: 'radial-gradient(ellipse at center, rgba(168,85,247,0.2) 0%, transparent 60%)' }}
              />
            )}

            <motion.div
              className="relative z-10 flex flex-col items-center gap-4 max-w-5xl w-full px-4"
              onClick={e => e.stopPropagation()}
            >
              <motion.p
                className={`cinzel font-black text-2xl ${resultStyle.color}`}
                style={{ textShadow: resultStyle.glow }}
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: 'spring', stiffness: 300, damping: 18 }}
              >
                {highestStar === 5 ? '✦ Legendary Summon! ✦' : highestStar === 4 ? '★ Rare Summon! ★' : 'Summon Results'}
              </motion.p>

              <div className="flex flex-wrap justify-center gap-3">
                {results.map((r, i) => (
                  <PullCard key={i} result={r} index={i} />
                ))}
              </div>

              {results.some(r => r.wasAtMax) && (
                <motion.p
                  className="text-amber-300/80 text-xs font-semibold"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.5 }}
                >
                  Max copies refunded: +{results.reduce((s, r) => s + r.dupStarsRefund, 0)} ✦ Quartz Stars
                </motion.p>
              )}
              {results.some(r => r.isBoost) && (
                <motion.p
                  className="text-blue-300/80 text-xs font-semibold"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.5 }}
                >
                  Duplicates boosted passive strength!
                </motion.p>
              )}

              <motion.button
                onClick={() => { setResults(null); setTab('inventory'); }}
                className="mt-1 px-8 py-2.5 bg-purple-700/60 hover:bg-purple-600 text-purple-200 hover:text-white
                           font-semibold rounded-lg border border-purple-500/40 text-sm transition-all"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: results.length * 0.07 + 0.3 }}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
              >
                View Inventory
              </motion.button>
              <motion.button
                onClick={() => setResults(null)}
                className="px-8 py-2 bg-muted hover:bg-secondary text-muted-foreground hover:text-foreground
                           font-semibold rounded-lg border border-border text-sm transition-all"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: results.length * 0.07 + 0.4 }}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
              >
                Continue
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
