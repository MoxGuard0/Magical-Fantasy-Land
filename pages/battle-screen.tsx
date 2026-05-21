import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation } from 'wouter';
import { Skull, Trophy, SkipForward, Swords, X, BookOpen } from 'lucide-react';
import HelpModal from '@/components/HelpModal';
import { CardInstance, CardDef, LogEntry, EnemyChip, ChipType } from '@/game/types';
import { saveRun, loadRun, clearRun } from '@/game/runSave';
import { CARD_DATABASE, STARTER_CARDS } from '@/game/cardData';
import {
  simulateBattle,
  createCardInstance,
  pickRewardCardId,
  BattleFrame,
  DamageEvent,
  cloneSlots,
} from '@/game/battleSystem';
import { generateEnemyWave, EnemyModifiers } from '@/game/enemyGenerator';
import { audio } from '@/game/audio';
import { addStars, starsForWave } from '@/game/gacha';
import { getActiveCharacters, applyCharacterPassive, CharacterDef, loadOwnedCharacters, getCharacterBoostMult, CHARACTER_DATABASE } from '@/game/characters';

// --- Chip System ---
const CHIP_POOL: EnemyChip[] = [
  { type: 'vitality', icon: '🩸', label: 'Blood Chip', description: '+2.5% enemy max HP' },
  { type: 'specter', icon: '👻', label: 'Specter Chip', description: '+2.5% chance to not take damage' },
  { type: 'bastion', icon: '🛡', label: 'Bastion Chip', description: '+2.5% enemy damage reduction' },
  { type: 'wrath', icon: '⚔', label: 'Wrath Chip', description: '+2.5% enemy attack damage' },
];

function pickRandomChip(): EnemyChip {
  return CHIP_POOL[Math.floor(Math.random() * CHIP_POOL.length)];
}

function chipsToModifiers(chips: EnemyChip[]): EnemyModifiers {
  const vitality = chips.filter(c => c.type === 'vitality').length;
  const specter  = chips.filter(c => c.type === 'specter').length;
  const bastion  = chips.filter(c => c.type === 'bastion').length;
  const wrath    = chips.filter(c => c.type === 'wrath').length;
  return {
    hpMultiplier: 1 + vitality * 0.025,
    permanentDodgeChance: specter * 0.025,
    permanentDamageReduction: bastion,
    permanentAttackBonus: wrath * 2,
  };
}

function ChipBar({ chips }: { chips: EnemyChip[] }) {
  if (chips.length === 0) return null;

  const grouped = CHIP_POOL.map(def => ({
    ...def,
    count: chips.filter(c => c.type === def.type).length,
  })).filter(g => g.count > 0);

  return (
    <motion.div
      className="flex items-center justify-center gap-2 px-4 py-1.5 bg-red-950/40 border-b border-red-900/40 flex-wrap"
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <span className="text-[10px] font-mono tracking-widest text-red-400/70 uppercase mr-1">Enemy Chips</span>
      {grouped.map(chip => (
        <motion.div
          key={chip.type}
          className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-900/50 border border-red-700/50"
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          title={chip.description}
        >
          <span className="text-sm leading-none">{chip.icon}</span>
          <span className="text-[10px] text-red-200 font-semibold">{chip.label}</span>
          {chip.count > 1 && (
            <span className="text-[9px] font-bold text-red-400 ml-0.5">×{chip.count}</span>
          )}
          <span className="text-[9px] text-red-400/80 ml-1">{chip.description}</span>
        </motion.div>
      ))}
    </motion.div>
  );
}

// --- Element icons ---
const ELEMENT_ICONS: Record<string, string> = {
  Fire:      '🔥',
  Water:     '💧',
  Earth:     '🪨',
  Air:       '💨',
  Nature:    '🌿',
  Lightning: '⚡',
  Ice:       '❄️',
  Metal:     '⚙️',
};

// --- Rarity config ---
const RARITY = {
  Common:    { border: 'border-green-700',  bg: 'bg-green-950/40',  glow: '0 0 12px rgba(34,197,94,0.4)' },
  Uncommon:  { border: 'border-blue-600',   bg: 'bg-blue-950/40',   glow: '0 0 12px rgba(59,130,246,0.4)' },
  Rare:      { border: 'border-red-700',    bg: 'bg-red-950/40',    glow: '0 0 12px rgba(239,68,68,0.4)' },
  Epic:      { border: 'border-purple-600', bg: 'bg-purple-950/40', glow: '0 0 18px rgba(168,85,247,0.5)' },
  Legendary: { border: 'border-amber-500',  bg: 'bg-amber-950/40',  glow: '0 0 22px rgba(245,158,11,0.6)' },
};

type Phase = 'prepare' | 'battling' | 'reward' | 'gameover';

interface FloatingNumber {
  id: string;
  targetId: string;
  amount: number;
  isHeal: boolean;
  isCrit: boolean;
}

function restoreCard(c: CardInstance): CardInstance {
  return {
    ...c,
    currentHp: c.maxHp,
    poisonStacks: 0,
    burnStacks: 0,
    stunned: false,
    slowStacks: 0,
    frozenTurns: 0,
    reflectDamage: 0,
    dodgeChance: 0,
    damageReduction: 0,
    attackBonus: 0,
    critChanceBonus: 0,
    critDamageBonus: 0,
    hasRevived: false,
    isDead: false,
  };
}

// --- Card View Component ---
interface CardViewProps {
  card: CardInstance;
  isActive: boolean;
  floatingNumbers: FloatingNumber[];
  onRemoveNumber: (id: string) => void;
  isEnemy?: boolean;
  // prepare-phase only
  canDrag?: boolean;
  onDiscard?: () => void;
  onDragStart?: () => void;
  onDragOver?: (e: React.DragEvent) => void;
  onDrop?: () => void;
  isDragOver?: boolean;
}

function CardView({
  card, isActive, floatingNumbers, onRemoveNumber, isEnemy,
  canDrag, onDiscard, onDragStart, onDragOver, onDrop, isDragOver,
}: CardViewProps) {
  const r = RARITY[card.rarity];
  const artUrl = `/card-art/${card.defId}.png`;

  const hpPct = card.currentHp / card.maxHp;
  const hpColor = hpPct > 0.6 ? 'text-green-400' : hpPct > 0.3 ? 'text-yellow-400' : 'text-red-400';

  return (
    <motion.div
      layout
      data-testid={`card-${card.instanceId}`}
      draggable={canDrag}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      className={`relative rounded-xl border-2 ${r.border} ${r.bg} overflow-hidden flex flex-col cursor-default select-none
        ${isDragOver ? 'scale-105 brightness-125' : ''}
        ${canDrag ? 'cursor-grab active:cursor-grabbing' : ''}`}
      style={{
        boxShadow: isActive
          ? `${r.glow}, 0 0 40px rgba(255,255,255,0.1)`
          : isDragOver
          ? `${r.glow}, 0 0 20px rgba(255,255,255,0.15)`
          : r.glow,
        width: '175px',
        minHeight: '290px',
        transition: 'filter 0.15s, transform 0.15s',
      }}
      initial={{ opacity: 0, scale: 0.7, y: isEnemy ? -20 : 20 }}
      animate={{
        opacity: 1,
        scale: isActive ? 1.05 : 1,
        y: 0,
        x: isActive ? (isEnemy ? 14 : -14) : 0,
      }}
      exit={{ opacity: 0, scale: 0.4, y: isEnemy ? -30 : 30 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
    >
      {/* Dead card overlay */}
      {card.isDead && (
        <div className="absolute inset-0 z-20 rounded-xl bg-black/70 flex flex-col items-center justify-center gap-1 pointer-events-none">
          <Skull className="w-8 h-8 text-red-800/80" />
          <span className="text-red-900/80 text-[9px] font-mono tracking-widest uppercase">Defeated</span>
        </div>
      )}

      {/* Discard button (prepare phase only, non-enemy) */}
      {onDiscard && (
        <button
          data-testid={`discard-${card.instanceId}`}
          onClick={e => { e.stopPropagation(); onDiscard(); }}
          className="absolute top-1.5 right-1.5 z-30 w-5 h-5 rounded-full bg-black/70 hover:bg-red-700
                     flex items-center justify-center text-muted-foreground hover:text-white transition-colors"
        >
          <X className="w-3 h-3" />
        </button>
      )}

      {/* Active glow ring */}
      {isActive && (
        <motion.div
          className="absolute inset-0 z-10 border-2 border-white/40 rounded-xl pointer-events-none"
          animate={{ opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 0.6, repeat: Infinity }}
        />
      )}

      {/* Name + HP row at very top */}
      <div className="flex items-center px-2.5 pt-2 pb-1.5 gap-2" style={{ minWidth: 0 }}>
        <p
          className="text-white font-bold text-[11px] leading-tight cinzel flex-1"
          style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}
        >
          {card.name}
          {card.element && (
            <span className="ml-1 text-[12px]" title={card.element}>
              {ELEMENT_ICONS[card.element]}
            </span>
          )}
        </p>
        <span className={`text-[11px] font-bold font-mono flex-shrink-0 ${hpColor}`} style={{ whiteSpace: 'nowrap' }}>
          ♥ {Math.floor(card.currentHp)}
        </span>
      </div>

      {/* Card art */}
      <div className="relative overflow-hidden mx-2 rounded-md" style={{ height: '95px' }}>
        <img
          src={artUrl}
          alt={card.name}
          className="w-full h-full object-cover"
          draggable={false}
          onError={e => { (e.currentTarget as HTMLImageElement).src = '/card-art/placeholder.svg'; }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/50 rounded-md" />
      </div>

      {/* Attack section */}
      <div className="px-2.5 pt-2 pb-1">
        <p className="text-[8px] font-bold tracking-widest text-orange-400/70 uppercase mb-0.5">⚔ Attack</p>
        <p className="text-[10px] text-orange-100 leading-snug">{card.attackText}</p>
      </div>

      {/* Divider */}
      <div className="mx-2.5 my-1.5 border-t border-white/10" />

      {/* Passive section */}
      <div className="px-2.5 pb-2.5 flex-1">
        <p className="text-[8px] font-bold tracking-widest text-purple-400/70 uppercase mb-0.5">✦ Passive</p>
        <p className="text-[10px] text-purple-200/90 leading-snug">{card.passiveText}</p>
      </div>

      {/* Status badges */}
      {(card.poisonStacks > 0 || card.burnStacks > 0 || card.stunned || (card.slowStacks ?? 0) > 0 || (card.frozenTurns ?? 0) > 0 || (card.reflectDamage ?? 0) > 0 || card.damageReduction > 0 || card.attackBonus > 0) && (
        <div className="absolute bottom-2 left-2 right-2 flex gap-1 flex-wrap">
          {card.damageReduction > 0 && (
            <div className="px-1.5 h-4 rounded-full bg-blue-800/90 flex items-center text-[8px] font-bold text-blue-200 gap-0.5">
              🛡 {Math.floor(card.damageReduction)}
            </div>
          )}
          {card.attackBonus > 0 && (
            <div className="px-1.5 h-4 rounded-full bg-orange-800/90 flex items-center text-[8px] font-bold text-orange-200 gap-0.5">
              ⚔ +{Math.floor(card.attackBonus)}
            </div>
          )}
          {card.poisonStacks > 0 && (
            <div className="px-1.5 h-4 rounded-full bg-green-800/80 flex items-center text-[8px] font-bold text-green-200">
              ☠ {card.poisonStacks}
            </div>
          )}
          {(card.burnStacks ?? 0) > 0 && (
            <div className="px-1.5 h-4 rounded-full bg-red-700/90 flex items-center text-[8px] font-bold text-red-200">
              🔥 {card.burnStacks}
            </div>
          )}
          {card.stunned && (
            <div className="px-1.5 h-4 rounded-full bg-yellow-700/80 flex items-center text-[8px] font-bold text-yellow-200">
              ⚡ Stun
            </div>
          )}
          {(card.slowStacks ?? 0) > 0 && (
            <div className="px-1.5 h-4 rounded-full bg-purple-800/80 flex items-center text-[8px] font-bold text-purple-200 gap-0.5">
              🌀 {card.slowStacks}
            </div>
          )}
          {(card.frozenTurns ?? 0) > 0 && (
            <div className="px-1.5 h-4 rounded-full bg-sky-700/90 flex items-center text-[8px] font-bold text-sky-100">
              🧊 ×{card.frozenTurns}
            </div>
          )}
          {(card.reflectDamage ?? 0) > 0 && (
            <div className="px-1.5 h-4 rounded-full bg-violet-800/90 flex items-center text-[8px] font-bold text-violet-200">
              ↩ {card.reflectDamage}
            </div>
          )}
        </div>
      )}

      {/* Floating damage / heal numbers */}
      <AnimatePresence>
        {floatingNumbers.map(fn => (
          <motion.div
            key={fn.id}
            className={`absolute left-1/2 top-1/4 z-50 font-black pointer-events-none drop-shadow-lg
              ${fn.isHeal ? 'text-green-400' : fn.isCrit ? 'text-yellow-300' : 'text-red-400'}
              ${fn.isCrit ? 'text-2xl' : 'text-lg'}`}
            style={{ translateX: '-50%' }}
            initial={{ opacity: 1, y: 0 }}
            animate={{ opacity: 0, y: -60 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.1, ease: 'easeOut' }}
            onAnimationComplete={() => onRemoveNumber(fn.id)}
          >
            {fn.isHeal ? '+' : '-'}{fn.amount}
          </motion.div>
        ))}
      </AnimatePresence>
    </motion.div>
  );
}

// --- Empty Slot (droppable) ---
interface EmptySlotProps {
  label: string;
  onDragOver?: (e: React.DragEvent) => void;
  onDrop?: () => void;
  isDragOver?: boolean;
}

function EmptySlot({ label, onDragOver, onDrop, isDragOver }: EmptySlotProps) {
  return (
    <div
      onDragOver={onDragOver}
      onDrop={onDrop}
      className={`rounded-xl border-2 border-dashed flex items-center justify-center text-xs transition-all duration-150
        ${isDragOver
          ? 'border-purple-400/60 bg-purple-900/20 scale-105'
          : 'border-muted/30 text-muted-foreground/30'
        }`}
      style={{ width: '175px', minHeight: '290px' }}
    >
      {isDragOver ? (
        <span className="text-purple-400/60 font-semibold">Drop here</span>
      ) : label}
    </div>
  );
}

// --- Log Entry ---
function LogLine({ entry }: { entry: LogEntry }) {
  const colors: Record<string, string> = {
    attack:  'text-orange-300',
    damage:  'text-red-400',
    heal:    'text-green-400',
    death:   'text-red-500 font-semibold',
    passive: 'text-purple-400',
    system:  'text-amber-300 font-semibold',
  };
  return (
    <motion.p
      className={`text-xs leading-tight ${colors[entry.type] ?? 'text-foreground'}`}
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.2 }}
    >
      {entry.text}
    </motion.p>
  );
}

// --- Reward Card Preview ---
function RewardCardPreview({ def }: { def: CardDef }) {
  const r = RARITY[def.rarity];
  return (
    <motion.div
      className={`rounded-xl border-2 ${r.border} ${r.bg} overflow-hidden flex flex-col`}
      style={{ boxShadow: r.glow, width: '175px' }}
      initial={{ scale: 0.7, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
    >
      <div className="flex items-center justify-between px-2.5 pt-2 pb-1.5 gap-1">
        <p className="cinzel font-bold text-foreground text-[11px] truncate flex-1">{def.name}</p>
        <span className="text-[11px] font-bold font-mono text-green-400 whitespace-nowrap">♥ {def.maxHp}</span>
      </div>
      <div className="mx-2 rounded-md overflow-hidden" style={{ height: '90px' }}>
        <img
          src={`/card-art/${def.id}.png`}
          alt={def.name}
          className="w-full h-full object-cover"
          draggable={false}
          onError={e => { (e.currentTarget as HTMLImageElement).src = '/card-art/placeholder.svg'; }}
        />
      </div>
      <div className="px-2.5 pt-2 pb-1">
        <p className="text-[8px] font-bold tracking-widest text-orange-400/70 uppercase mb-0.5">⚔ Attack</p>
        <p className="text-orange-100 text-[10px] leading-snug">{def.attackText}</p>
      </div>
      <div className="mx-2.5 my-1 border-t border-white/10" />
      <div className="px-2.5 pb-2.5">
        <p className="text-[8px] font-bold tracking-widest text-purple-400/70 uppercase mb-0.5">✦ Passive</p>
        <p className="text-purple-200/90 text-[10px] leading-snug">{def.passiveText}</p>
      </div>
    </motion.div>
  );
}

// --- Small card for "replace" UI in reward modal ---
function MiniCard({ card, onClick }: { card: CardInstance; onClick: () => void }) {
  const r = RARITY[card.rarity];
  return (
    <button
      onClick={onClick}
      className={`rounded-lg border-2 ${r.border} ${r.bg} overflow-hidden flex flex-col hover:brightness-125 transition-all duration-150 hover:scale-105`}
      style={{ boxShadow: r.glow, width: '110px' }}
    >
      <img
        src={`/card-art/${card.defId}.png`}
        alt={card.name}
        className="w-full object-cover"
        style={{ height: '60px' }}
        draggable={false}
        onError={e => { (e.currentTarget as HTMLImageElement).src = '/card-art/placeholder.svg'; }}
      />
      <div className="px-1.5 py-1.5">
        <p className="cinzel font-bold text-white text-[9px] leading-tight truncate">{card.name}</p>
        <p className="text-muted-foreground text-[8px] mt-0.5">♥ {card.maxHp}</p>
      </div>
    </button>
  );
}

// --- Game Over / Score Screen ---
function getRank(waves: number): { label: string; color: string } {
  if (waves === 0) return { label: 'F', color: 'text-gray-500' };
  if (waves < 5)   return { label: 'D', color: 'text-red-400' };
  if (waves < 12)  return { label: 'C', color: 'text-orange-400' };
  if (waves < 22)  return { label: 'B', color: 'text-yellow-400' };
  if (waves < 35)  return { label: 'A', color: 'text-green-400' };
  return               { label: 'S', color: 'text-amber-400' };
}

function GameOverScreen({ wave, starsEarned, onRestart, onMenu }: { wave: number; starsEarned: number; onRestart: () => void; onMenu: () => void }) {
  const wavesCleared = wave - 1;
  const rank = getRank(wavesCleared);

  const [prevBest, setPrevBest] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);

  useEffect(() => {
    const stored = parseInt(localStorage.getItem('darkRealm_highScore') ?? '0', 10);
    setPrevBest(stored);
    if (wavesCleared > stored) {
      localStorage.setItem('darkRealm_highScore', String(wavesCleared));
      setIsNewBest(true);
    }
  }, [wavesCleared]);

  return (
    <motion.div
      className="flex flex-col items-center gap-6 text-center px-6 max-w-sm w-full"
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.8, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 20 }}
    >
      <Skull className="w-16 h-16 text-red-600" style={{ filter: 'drop-shadow(0 0 18px rgba(220,38,38,0.7))' }} />

      <h2
        className="cinzel text-5xl font-black text-red-500"
        style={{ textShadow: '0 0 40px rgba(220,38,38,0.7)' }}
      >
        Defeated
      </h2>

      {/* Score card */}
      <div className="w-full rounded-xl border border-white/10 bg-black/40 px-6 py-5 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="text-left">
            <p className="text-muted-foreground/60 text-xs font-mono tracking-widest uppercase mb-1">Waves Survived</p>
            <p className="cinzel text-4xl font-black text-white">{wavesCleared}</p>
          </div>
          <div className="text-right">
            <p className="text-muted-foreground/60 text-xs font-mono tracking-widest uppercase mb-1">Rank</p>
            <p className={`cinzel text-4xl font-black ${rank.color}`}>{rank.label}</p>
          </div>
        </div>

        <div className="h-px bg-white/10" />

        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground/60 text-xs font-mono">Best Run</span>
          <span className="font-bold text-amber-400 font-mono">
            {Math.max(wavesCleared, prevBest)} waves
          </span>
        </div>

        {starsEarned > 0 && (
          <motion.div
            className="flex items-center justify-between"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <span className="text-muted-foreground/60 text-xs font-mono">Stars Earned</span>
            <span className="font-bold text-amber-400 font-mono flex items-center gap-1">
              +{starsEarned.toLocaleString()} ✦
            </span>
          </motion.div>
        )}

        {isNewBest && wavesCleared > 0 && (
          <motion.p
            className="text-amber-400 text-xs font-bold tracking-widest uppercase"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            ★ New Personal Best! ★
          </motion.p>
        )}
      </div>

      <p className="text-muted-foreground/50 text-sm">The darkness reclaims the realm...</p>

      <div className="flex gap-4 w-full">
        <motion.button
          data-testid="button-restart"
          onClick={onRestart}
          className="flex-1 py-3 bg-purple-700 hover:bg-purple-600 text-white cinzel font-bold text-base
                     rounded-lg border border-purple-500/40 transition-all duration-150"
          style={{ boxShadow: '0 0 20px rgba(139,92,246,0.4)' }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          Try Again
        </motion.button>
        <motion.button
          data-testid="button-goto-menu"
          onClick={onMenu}
          className="flex-1 py-3 bg-muted hover:bg-secondary text-muted-foreground hover:text-foreground
                     font-semibold rounded-lg border border-border transition-all duration-150"
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.95 }}
        >
          Main Menu
        </motion.button>
      </div>
    </motion.div>
  );
}

// --- Pick N unique random common cards ---
function pickRandomCommons(count: number): string[] {
  const commons = Object.values(CARD_DATABASE)
    .filter(c => c.rarity === 'Common')
    .map(c => c.id);
  const shuffled = [...commons].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(count, shuffled.length));
}

// --- Main Battle Screen ---
export default function BattleScreen() {
  const [, setLocation] = useLocation();

  const [phase, setPhase] = useState<Phase>('prepare');
  const [wave, setWave] = useState(1);
  const [runStarsEarned, setRunStarsEarned] = useState(0);
  const [enemyChips, setEnemyChips] = useState<EnemyChip[]>([]);
  const [playerSlots, setPlayerSlots] = useState<(CardInstance | null)[]>([null, null, null, null]);
  const [enemySlots, setEnemySlots] = useState<(CardInstance | null)[]>([null, null, null, null]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [activeAttackerId, setActiveAttackerId] = useState<string | null>(null);
  const [floatingNumbers, setFloatingNumbers] = useState<FloatingNumber[]>([]);
  const [rewardDef, setRewardDef] = useState<CardDef | null>(null);
  const [frames, setFrames] = useState<BattleFrame[]>([]);
  const [frameIndex, setFrameIndex] = useState(0);
  const [replacingCard, setReplacingCard] = useState(false);

  // Drag state
  const [dragFromIndex, setDragFromIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const [activeCharacters, setActiveCharacters] = useState<CharacterDef[]>([]);

  const logEndRef = useRef<HTMLDivElement>(null);
  const logContainerRef = useRef<HTMLDivElement>(null);

  // Initialize — resume saved run or start fresh
  useEffect(() => {
    const saved = loadRun();
    if (saved) {
      setWave(saved.wave);
      setPlayerSlots(saved.playerSlots);
      setEnemyChips(saved.enemyChips);
      setRunStarsEarned(saved.runStarsEarned);
      if (saved.activeCharacterIds && saved.activeCharacterIds.length > 0) {
        const restoredChars = saved.activeCharacterIds
          .map((id: string) => CHARACTER_DATABASE[id])
          .filter(Boolean) as CharacterDef[];
        setActiveCharacters(restoredChars);
      } else {
        setActiveCharacters(getActiveCharacters());
      }
    } else {
      setPlayerSlots([...pickRandomCommons(3).map(id => createCardInstance(id, true)), null]);
      setActiveCharacters(getActiveCharacters());
    }
    setPhase('prepare');
  }, []);

  // Auto-scroll log — scroll only within the container, not the whole page
  useEffect(() => {
    const el = logContainerRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [logs]);

  const addLog = useCallback((text: string, type: LogEntry['type']) => {
    if (!text) return;
    setLogs(prev => [
      ...prev.slice(-30),
      { id: `log_${Date.now()}_${Math.random()}`, text, type },
    ]);
  }, []);

  function addFloating(events: DamageEvent[]) {
    if (events.length === 0) return;
    setFloatingNumbers(prev => [
      ...prev,
      ...events.map(e => ({
        id: `fn_${Date.now()}_${e.targetId}_${Math.random()}`,
        targetId: e.targetId,
        amount: e.amount,
        isHeal: e.isHeal,
        isCrit: e.isCrit,
      })),
    ]);
  }

  function removeNumber(id: string) {
    setFloatingNumbers(prev => prev.filter(n => n.id !== id));
  }

  // Frame playback
  useEffect(() => {
    if (phase !== 'battling') return;
    if (frameIndex >= frames.length) return;

    const frame = frames[frameIndex];
    setPlayerSlots(cloneSlots(frame.playerSlots));
    setEnemySlots(cloneSlots(frame.enemySlots));
    setActiveAttackerId(frame.activeAttackerId);
    if (frame.logType !== 'attack') addLog(frame.logText, frame.logType);
    addFloating(frame.damageEvents);

    if (frame.logType === 'death') audio.playDeath();

    const isLast = frameIndex === frames.length - 1;
    const delay = frame.logType === 'system' || frame.logText === '' ? 120 : 640;

    const timer = setTimeout(() => {
      if (isLast) {
        const playerAlive = frame.playerSlots.some(c => c && c.currentHp > 0);
        setActiveAttackerId(null);
        if (playerAlive) {
          audio.playVictory();
          const earned = addStars(wave);

          setRunStarsEarned(prev => prev + earned);
          const legendaryBonus = activeCharacters.reduce((sum, c) => sum + (c.passive.legendaryDropBonus ?? 0), 0);
          const rewardId = pickRewardCardId(wave, legendaryBonus);
          setRewardDef(CARD_DATABASE[rewardId] ?? null);
          setEnemyChips(prev => [...prev, pickRandomChip()]);

          // Revive weakest/dead card after wave (any active char with this passive)
          if (activeCharacters.some(c => c.passive.reviveWeakestAfterWave)) {
            setPlayerSlots(prev => {
              const updated = prev.map(c => c ? { ...c } : null);
              const dead = updated.filter(c => c && c.isDead);
              const alive = updated.filter(c => c && !c.isDead && c.currentHp > 0);
              const toRevive = dead.length > 0
                ? dead.reduce((a, b) => (a && b && a.maxHp <= b.maxHp ? a : b))
                : alive.length > 0
                  ? alive.reduce((a, b) => (a && b && a.currentHp <= b.currentHp ? a : b))
                  : null;
              if (toRevive) {
                const idx = updated.findIndex(c => c?.instanceId === toRevive.instanceId);
                if (idx >= 0 && updated[idx]) {
                  updated[idx] = { ...updated[idx]!, currentHp: updated[idx]!.maxHp, isDead: false };
                }
              }
              return updated;
            });
          }

          setPhase('reward');
        } else {
          clearRun();
          setPhase('gameover');
        }
      } else {
        setFrameIndex(prev => prev + 1);
      }
    }, delay);

    return () => clearTimeout(timer);
  }, [phase, frameIndex, frames, wave, addLog]);

  // --- Drag handlers ---
  function handleDragStart(i: number) {
    setDragFromIndex(i);
  }

  function handleDragOver(e: React.DragEvent, i: number) {
    e.preventDefault();
    setDragOverIndex(i);
  }

  function handleDrop(toIndex: number) {
    if (dragFromIndex === null || dragFromIndex === toIndex) {
      setDragFromIndex(null);
      setDragOverIndex(null);
      return;
    }
    setPlayerSlots(prev => {
      const next = [...prev];
      const tmp = next[dragFromIndex];
      next[dragFromIndex] = next[toIndex];
      next[toIndex] = tmp;
      return next;
    });
    setDragFromIndex(null);
    setDragOverIndex(null);
  }

  function handleDragEnd() {
    setDragFromIndex(null);
    setDragOverIndex(null);
  }

  // --- Game actions ---
  function handleDiscard(index: number) {
    setPlayerSlots(prev => {
      const next = [...prev];
      next[index] = null;
      return next;
    });
  }

  function handleStartWave() {
    const enemies = generateEnemyWave(wave, chipsToModifiers(enemyChips));
    const newEnemySlots: (CardInstance | null)[] = [null, null, null, null];
    enemies.forEach((e, i) => {
      if (i < 4) newEnemySlots[i] = e;
    });

    // Apply character passives to player cards (all active characters stack)
    const boostedPlayerSlots = playerSlots.map(c => c ? { ...c } : null);
    const ownedChars = loadOwnedCharacters();
    if (activeCharacters.length > 0) {
      for (const card of boostedPlayerSlots) {
        if (!card) continue;
        card.permanentCritBonus = 0;
        card.permanentCritDamageBonus = 0;
        card.characterAttackMult = 1.0;
        card.characterDoubleCrit = false;
        card.permanentDodgeChance = 0;
        card.permanentDamageReduction = 0;
        for (const char of activeCharacters) {
          const copies = ownedChars[char.id] ?? 1;
          const boostMult = getCharacterBoostMult(copies);
          applyCharacterPassive(card, char.passive, boostedPlayerSlots, boostMult);
        }
      }
    }

    // Apply enemy damage taken mult (combined from all active chars)
    const totalEnemyDamageTaken = activeCharacters.reduce((acc, c) => {
      return c.passive.enemyDamageTakenPct ? acc * (1 + c.passive.enemyDamageTakenPct) : acc;
    }, 1.0);
    if (totalEnemyDamageTaken > 1.0) {
      for (const e of newEnemySlots) {
        if (e) e.damageTakenMult = totalEnemyDamageTaken;
      }
    }

    setEnemySlots(newEnemySlots);
    setPlayerSlots(boostedPlayerSlots);
    setLogs([]);
    setFloatingNumbers([]);
    const charPassives = activeCharacters.map(char => ({
      passive: char.passive,
      boostMult: getCharacterBoostMult(ownedChars[char.id] ?? 1),
    }));
    const battleFrames = simulateBattle(boostedPlayerSlots, newEnemySlots, charPassives);
    setFrames(battleFrames);
    setFrameIndex(0);
    setPhase('battling');
  }

  function finishReward(newSlots: (CardInstance | null)[]) {
    const restoredSlots = newSlots.map(c => (c ? restoreCard(c) : null));
    saveRun({ wave: wave + 1, playerSlots: restoredSlots, enemyChips, runStarsEarned, activeCharacterIds: activeCharacters.map(c => c.id) });
    setPlayerSlots(restoredSlots);
    setRewardDef(null);
    setReplacingCard(false);
    setWave(prev => prev + 1);
    setEnemySlots([null, null, null, null]);
    setPhase('prepare');
  }

  function handleTakeReward() {
    if (!rewardDef) { finishReward(playerSlots); return; }
    const emptyIdx = playerSlots.findIndex(s => s === null);
    if (emptyIdx >= 0) {
      const newSlots = [...playerSlots];
      newSlots[emptyIdx] = createCardInstance(rewardDef.id, true);
      addLog(`${rewardDef.name} joins the battle!`, 'system');
      finishReward(newSlots);
    } else {
      // Deck full — enter replace mode
      setReplacingCard(true);
    }
  }

  function handleReplaceCard(replaceIndex: number) {
    if (!rewardDef) return;
    const newSlots = [...playerSlots];
    newSlots[replaceIndex] = createCardInstance(rewardDef.id, true);
    addLog(`${rewardDef.name} replaces a card!`, 'system');
    finishReward(newSlots);
  }

  function handleSkipReward() {
    addLog('Reward skipped.', 'system');
    const restoredSlots = playerSlots.map(c => (c ? restoreCard(c) : null));
    saveRun({ wave: wave + 1, playerSlots: restoredSlots, enemyChips, runStarsEarned, activeCharacterIds: activeCharacters.map(c => c.id) });
    setPlayerSlots(restoredSlots);
    setRewardDef(null);
    setReplacingCard(false);
    setWave(prev => prev + 1);
    setEnemySlots([null, null, null, null]);
    setPhase('prepare');
  }

  function handleRestart() {
    clearRun();
    setWave(1);
    setRunStarsEarned(0);
    setEnemyChips([]);
    setLogs([]);
    setFloatingNumbers([]);
    setFrames([]);
    setFrameIndex(0);
    setActiveAttackerId(null);
    setEnemySlots([null, null, null, null]);
    setRewardDef(null);
    setReplacingCard(false);
    setPlayerSlots([...pickRandomCommons(3).map(id => createCardInstance(id, true)), null]);
    setPhase('prepare');
  }

  const totalCards = playerSlots.filter(Boolean).length;
  const deckFull = playerSlots.every(s => s !== null);
  const [showHelp, setShowHelp] = useState(false);

  return (
    <div className="min-h-screen bg-background flex flex-col overflow-hidden select-none">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-3 border-b border-border bg-card/60 backdrop-blur-sm">
        <button
          data-testid="button-main-menu"
          onClick={() => setLocation('/')}
          className="text-muted-foreground hover:text-foreground text-sm transition-colors"
        >
          Main Menu
        </button>
        <div className="cinzel text-center">
          <span className="text-amber-400 font-bold text-lg">Wave {wave}</span>
          <span className="text-muted-foreground text-xs ml-3">{totalCards} / 4 Cards</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-xs text-muted-foreground font-mono">
            {phase === 'battling' ? (
              <span className="text-red-400 animate-pulse">BATTLING</span>
            ) : phase === 'prepare' ? (
              <span className="text-green-400">READY</span>
            ) : phase === 'reward' ? (
              <span className="text-amber-400">REWARD</span>
            ) : (
              <span className="text-red-600">GAME OVER</span>
            )}
          </div>
          <button
            onClick={() => setShowHelp(true)}
            title="Field Guide"
            className="flex items-center gap-1 px-2 py-1 rounded-lg bg-purple-900/30 hover:bg-purple-800/50
                       border border-purple-700/30 hover:border-purple-500/50 text-purple-300/70 hover:text-purple-200
                       transition-all text-xs font-semibold"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Guide</span>
          </button>
        </div>
      </div>

      {/* Active characters bar */}
      {activeCharacters.length > 0 && (
        <div className="flex items-center gap-2 px-4 py-1 bg-purple-950/30 border-b border-purple-900/30 flex-wrap">
          {activeCharacters.map((char, idx) => {
            const owned = loadOwnedCharacters();
            const copies = owned[char.id] ?? 1;
            const boostPct = Math.round((getCharacterBoostMult(copies) - 1) * 100);
            return (
              <div key={char.id} className="flex items-center gap-1.5 min-w-0">
                {idx > 0 && <span className="text-muted-foreground/30 text-[10px]">|</span>}
                <div className={`w-5 h-5 rounded bg-gradient-to-b ${char.portraitGradient} flex items-center justify-center flex-shrink-0`}>
                  <span className="text-[10px]">{char.portraitIcon}</span>
                </div>
                <span className="text-[10px] font-bold cinzel text-purple-300/80">{char.name}</span>
                {boostPct > 0 && (
                  <span className="text-[9px] text-blue-400/80 font-mono">+{boostPct}%</span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Enemy Chip Bar */}
      <ChipBar chips={enemyChips} />

      <div className="flex flex-1 overflow-hidden min-h-0">
        {/* Arena */}
        <div className="flex-1 flex flex-col justify-center gap-3 px-4 py-2 relative">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(100,50,200,0.06)_0%,transparent_70%)] pointer-events-none" />

          {/* Enemy row */}
          <div>
            <p className="text-xs font-mono text-red-400/60 tracking-widest uppercase mb-1.5 text-center">Enemies</p>
            <div className="flex justify-center gap-2 flex-wrap min-h-[60px]">
              <AnimatePresence>
                {enemySlots.map((card, i) =>
                  card ? (
                    <CardView
                      key={card.instanceId}
                      card={card}
                      isActive={card.instanceId === activeAttackerId}
                      floatingNumbers={floatingNumbers.filter(fn => fn.targetId === card.instanceId)}
                      onRemoveNumber={removeNumber}
                      isEnemy
                    />
                  ) : phase === 'battling' ? (
                    <EmptySlot key={`ee-${i}`} label="" />
                  ) : null
                )}
              </AnimatePresence>
              {phase === 'prepare' && (
                <div className="flex items-center text-muted-foreground/40 text-sm">
                  Enemies will appear when battle starts
                </div>
              )}
            </div>
          </div>

          {/* VS divider */}
          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-border" />
            <motion.div
              animate={phase === 'battling' ? { scale: [1, 1.2, 1] } : {}}
              transition={{ duration: 1, repeat: Infinity }}
            >
              <Swords className="w-5 h-5 text-muted-foreground/50" />
            </motion.div>
            <div className="flex-1 h-px bg-border" />
          </div>

          {/* Player row */}
          <div>
            <div className="flex items-center justify-center gap-2 mb-1.5">
              <p className="text-xs font-mono text-blue-400/60 tracking-widest uppercase">Your Cards</p>
              {phase === 'prepare' && (
                <span className="text-[10px] text-muted-foreground/50">(drag to reorder · × to discard)</span>
              )}
            </div>
            <div
              className="flex justify-center gap-2 flex-wrap"
              onDragEnd={handleDragEnd}
            >
              <AnimatePresence>
                {playerSlots.map((card, i) =>
                  card ? (
                    <CardView
                      key={card.instanceId}
                      card={card}
                      isActive={card.instanceId === activeAttackerId}
                      floatingNumbers={floatingNumbers.filter(fn => fn.targetId === card.instanceId)}
                      onRemoveNumber={removeNumber}
                      canDrag={phase === 'prepare'}
                      onDiscard={phase === 'prepare' ? () => handleDiscard(i) : undefined}
                      onDragStart={phase === 'prepare' ? () => handleDragStart(i) : undefined}
                      onDragOver={phase === 'prepare' ? e => handleDragOver(e, i) : undefined}
                      onDrop={phase === 'prepare' ? () => handleDrop(i) : undefined}
                      isDragOver={dragOverIndex === i && dragFromIndex !== i}
                    />
                  ) : (
                    <EmptySlot
                      key={`pe-${i}`}
                      label={`Slot ${i + 1}`}
                      onDragOver={phase === 'prepare' ? e => handleDragOver(e, i) : undefined}
                      onDrop={phase === 'prepare' ? () => handleDrop(i) : undefined}
                      isDragOver={dragOverIndex === i}
                    />
                  )
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Action */}
          <div className="flex justify-center">
            {phase === 'prepare' && (
              <motion.button
                data-testid="button-start-wave"
                onClick={handleStartWave}
                disabled={totalCards === 0}
                className="px-10 py-3 bg-red-700 hover:bg-red-600 disabled:opacity-40 disabled:cursor-not-allowed
                           text-white cinzel font-bold text-base rounded-lg border border-red-500/40 transition-all duration-150"
                style={{ boxShadow: '0 0 20px rgba(220,38,38,0.3)' }}
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
              >
                Start Wave {wave}
              </motion.button>
            )}
          </div>
        </div>

        {/* Battle log */}
        <div className="w-64 flex flex-col border-l border-border bg-card/40 self-stretch">
          <div className="px-3 py-2 border-b border-border flex-shrink-0">
            <p className="text-xs font-mono text-muted-foreground tracking-widest uppercase">Battle Log</p>
          </div>
          <div ref={logContainerRef} className="overflow-y-auto px-3 py-2 space-y-1.5 min-h-0 flex-1">
            {logs.length === 0 && (
              <p className="text-muted-foreground/40 text-xs italic">No events yet...</p>
            )}
            {logs.map(entry => <LogLine key={entry.id} entry={entry} />)}
          </div>
        </div>
      </div>

      {/* Reward Modal */}
      <AnimatePresence>
        {phase === 'reward' && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="bg-card border border-card-border rounded-2xl p-7 flex flex-col items-center gap-5 shadow-2xl max-w-lg w-full mx-4"
              initial={{ scale: 0.75, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 280, damping: 22 }}
            >
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-400" />
                <h2 className="cinzel font-bold text-xl text-foreground">Wave {wave - 1} Complete!</h2>
              </div>

              {/* Guide button inside reward modal */}
              <button
                onClick={() => setShowHelp(true)}
                className="absolute top-4 right-14 flex items-center gap-1 px-2 py-1 rounded-lg
                           bg-purple-900/30 hover:bg-purple-800/50 border border-purple-700/30
                           text-purple-300/60 hover:text-purple-200 transition-all text-[11px] font-semibold"
              >
                <BookOpen className="w-3 h-3" />
                Guide
              </button>

              {rewardDef && !replacingCard && (
                <>
                  <p className="text-muted-foreground text-sm -mb-1">Card reward offered:</p>
                  <RewardCardPreview def={rewardDef} />
                  <div className="flex gap-3 w-full">
                    <button
                      data-testid="button-take-reward"
                      onClick={handleTakeReward}
                      className="flex-1 py-2.5 bg-purple-700 hover:bg-purple-600 text-white font-semibold
                                 rounded-lg border border-purple-500/40 transition-all duration-150 text-sm"
                    >
                      {deckFull ? 'Replace a Card' : 'Take Card'}
                    </button>
                    <button
                      data-testid="button-skip-reward"
                      onClick={handleSkipReward}
                      className="flex-1 py-2.5 bg-muted hover:bg-secondary text-muted-foreground hover:text-foreground
                                 font-semibold rounded-lg border border-border transition-all duration-150 text-sm
                                 flex items-center justify-center gap-1"
                    >
                      <SkipForward className="w-3.5 h-3.5" />
                      Skip
                    </button>
                  </div>
                </>
              )}

              {rewardDef && replacingCard && (
                <>
                  <p className="text-sm text-muted-foreground text-center">
                    Deck is full. Click a card to <span className="text-red-400 font-semibold">discard</span> it and take the reward.
                  </p>
                  <div className="flex gap-3 flex-wrap justify-center">
                    {playerSlots.map((card, i) =>
                      card ? (
                        <MiniCard key={card.instanceId} card={card} onClick={() => handleReplaceCard(i)} />
                      ) : null
                    )}
                  </div>
                  <button
                    onClick={() => setReplacingCard(false)}
                    className="text-xs text-muted-foreground hover:text-foreground transition-colors underline"
                  >
                    Back
                  </button>
                </>
              )}

              {!rewardDef && (
                <button
                  onClick={handleSkipReward}
                  className="px-8 py-2.5 bg-purple-700 hover:bg-purple-600 text-white font-semibold rounded-lg transition-all duration-150"
                >
                  Continue
                </button>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Help Modal */}
      <AnimatePresence>
        {showHelp && (
          <HelpModal
            onClose={() => setShowHelp(false)}
            activeCharacters={activeCharacters}
          />
        )}
      </AnimatePresence>

      {/* Game Over */}
      <AnimatePresence>
        {phase === 'gameover' && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <GameOverScreen wave={wave} starsEarned={runStarsEarned} onRestart={handleRestart} onMenu={() => setLocation('/')} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
