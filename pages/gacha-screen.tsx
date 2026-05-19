import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation } from 'wouter';
import { ArrowLeft, Sparkles } from 'lucide-react';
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
} from '@/game/gacha';
import { CardDef } from '@/game/types';

// --- Star display ---
const STAR_STYLES: Record<number, { label: string; color: string; glow: string; bg: string; border: string }> = {
  3: {
    label: '3★',
    color: 'text-yellow-300',
    glow: '0 0 20px rgba(253,224,71,0.6)',
    bg: 'bg-yellow-950/50',
    border: 'border-yellow-600/60',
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

// --- Single pull result card ---
function PullCard({ result, index }: { result: PullResult; index: number }) {
  const s = STAR_STYLES[result.stars];
  return (
    <motion.div
      className={`relative rounded-xl border-2 ${s.border} ${s.bg} overflow-hidden flex flex-col items-center gap-2 p-4`}
      style={{ boxShadow: s.glow, width: '160px', minHeight: '220px' }}
      initial={{ opacity: 0, scale: 0.5, y: 40 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ delay: index * 0.07, type: 'spring', stiffness: 280, damping: 20 }}
    >
      {result.stars === 5 && (
        <motion.div
          className="absolute inset-0 pointer-events-none"
          animate={{ opacity: [0.4, 0.8, 0.4] }}
          transition={{ duration: 1.5, repeat: Infinity }}
          style={{
            background: 'radial-gradient(ellipse at center, rgba(245,158,11,0.2) 0%, transparent 70%)',
          }}
        />
      )}
      {result.stars === 4 && (
        <motion.div
          className="absolute inset-0 pointer-events-none"
          animate={{ opacity: [0.3, 0.6, 0.3] }}
          transition={{ duration: 2, repeat: Infinity }}
          style={{
            background: 'radial-gradient(ellipse at center, rgba(168,85,247,0.15) 0%, transparent 70%)',
          }}
        />
      )}
      <StarRow stars={result.stars} />
      <div className="w-full rounded-md overflow-hidden" style={{ height: '80px' }}>
        <img
          src={`/card-art/${result.card.id}.png`}
          alt={result.card.name}
          className="w-full h-full object-cover"
          onError={e => { (e.currentTarget as HTMLImageElement).src = '/card-art/placeholder.svg'; }}
        />
      </div>
      <p className={`cinzel font-bold text-[11px] text-center leading-tight ${s.color}`}>
        {result.card.name}
      </p>
      <p className="text-[9px] text-muted-foreground/70 text-center">{result.card.rarity}</p>
      <div className="w-full border-t border-white/10 pt-1.5">
        <p className="text-[9px] text-orange-300/80 text-center leading-snug line-clamp-2">
          {result.card.attackText}
        </p>
      </div>
    </motion.div>
  );
}

// --- Pity progress bar ---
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

// --- Spinning crystal animation ---
function CrystalOrb({ pulling }: { pulling: boolean }) {
  return (
    <motion.div
      className="relative w-32 h-32 flex items-center justify-center"
      animate={pulling ? { rotate: 360 } : { rotate: 0 }}
      transition={pulling ? { duration: 0.8, repeat: Infinity, ease: 'linear' } : { duration: 0.3 }}
    >
      <motion.div
        className="absolute inset-0 rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(139,92,246,0.6) 0%, rgba(245,158,11,0.2) 50%, transparent 70%)',
        }}
        animate={
          pulling
            ? { scale: [1, 1.3, 1], opacity: [0.7, 1, 0.7] }
            : { scale: [1, 1.05, 1], opacity: [0.5, 0.8, 0.5] }
        }
        transition={{ duration: pulling ? 0.6 : 3, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="text-6xl select-none"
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
                x: Math.cos((i / 6) * Math.PI * 2) * 60,
                y: Math.sin((i / 6) * Math.PI * 2) * 60,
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

// --- Main GachaScreen ---
export default function GachaScreen() {
  const [, setLocation] = useLocation();
  const [gachaState, setGachaState] = useState<GachaState>(loadGachaState);
  const [pulling, setPulling] = useState(false);
  const [results, setResults] = useState<PullResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setGachaState(loadGachaState());
  }, []);

  const rates = getRatesAtCurrentPity(gachaState.pity5Counter);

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
    setResults(res);
    setPulling(false);
  }

  const canPull1 = gachaState.quartzStars >= PULL_COST;
  const canPull10 = gachaState.quartzStars >= PULL_COST * 10;

  const highestStar = results ? Math.max(...results.map(r => r.stars)) : 0;
  const resultStyle = STAR_STYLES[highestStar] ?? STAR_STYLES[3];

  return (
    <div className="min-h-screen bg-background flex flex-col items-center relative overflow-hidden select-none">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-purple-950/30 via-background to-background pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(139,92,246,0.15)_0%,transparent_60%)] pointer-events-none" />

      {/* Header */}
      <div className="relative z-10 w-full flex items-center justify-between px-6 py-4 border-b border-border bg-card/40 backdrop-blur-sm">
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

      <div className="relative z-10 w-full max-w-3xl flex flex-col items-center gap-6 px-4 py-6">

        {/* Crystal + pull buttons */}
        <motion.div
          className="flex flex-col items-center gap-5"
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
          className="w-full bg-card/60 border border-border rounded-xl p-5 space-y-4"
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

        {/* Current rates */}
        <motion.div
          className="w-full bg-card/40 border border-border/60 rounded-xl p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.35 }}
        >
          <p className="text-xs font-mono tracking-widest text-muted-foreground uppercase mb-3">Current Rates</p>
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: '3★', rate: rates.rate3, color: 'text-yellow-300', barColor: 'bg-yellow-500/60' },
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

        {/* Earn stars hint */}
        <motion.p
          className="text-muted-foreground/40 text-xs text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          Earn ✦ Quartz Stars by clearing waves in battle. Higher waves give exponentially more stars.
        </motion.p>
      </div>

      {/* Pull Results Overlay */}
      <AnimatePresence>
        {results && !pulling && (
          <motion.div
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/85 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setResults(null)}
          >
            {/* Glow bg for high rarity */}
            {highestStar >= 5 && (
              <motion.div
                className="absolute inset-0 pointer-events-none"
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 0.6, 0.3] }}
                transition={{ duration: 1.5 }}
                style={{
                  background: 'radial-gradient(ellipse at center, rgba(245,158,11,0.25) 0%, transparent 60%)',
                }}
              />
            )}
            {highestStar === 4 && (
              <motion.div
                className="absolute inset-0 pointer-events-none"
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 0.5, 0.25] }}
                transition={{ duration: 1.5 }}
                style={{
                  background: 'radial-gradient(ellipse at center, rgba(168,85,247,0.2) 0%, transparent 60%)',
                }}
              />
            )}

            <motion.div
              className="relative z-10 flex flex-col items-center gap-5 max-w-5xl w-full px-4"
              onClick={e => e.stopPropagation()}
            >
              <motion.p
                className={`cinzel font-black text-2xl ${resultStyle.color}`}
                style={{ textShadow: resultStyle.glow }}
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: 'spring', stiffness: 300, damping: 18 }}
              >
                {highestStar === 5 ? '✦ Legendary Summon! ✦' : highestStar === 4 ? '★ Rare Find! ★' : 'Summon Results'}
              </motion.p>

              <div className="flex flex-wrap justify-center gap-3">
                {results.map((r, i) => (
                  <PullCard key={i} result={r} index={i} />
                ))}
              </div>

              <motion.button
                onClick={() => setResults(null)}
                className="mt-2 px-8 py-2.5 bg-muted hover:bg-secondary text-muted-foreground hover:text-foreground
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
