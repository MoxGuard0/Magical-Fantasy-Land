import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, BookOpen, Zap, Users } from 'lucide-react';
import { CharacterDef } from '@/game/characters';

const STATUS_EFFECTS = [
  {
    icon: '☠',
    name: 'Poison',
    color: 'text-green-400',
    bg: 'bg-green-950/40',
    border: 'border-green-800/50',
    desc: 'Deals damage every round equal to the number of stacks. Stacks accumulate each time Poison is applied.',
  },
  {
    icon: '🔥',
    name: 'Burn',
    color: 'text-orange-400',
    bg: 'bg-orange-950/40',
    border: 'border-orange-800/50',
    desc: 'Deals 8 damage per stack at the start of each round. Multiple applications stack.',
  },
  {
    icon: '🧊',
    name: 'Freeze',
    color: 'text-cyan-400',
    bg: 'bg-cyan-950/40',
    border: 'border-cyan-800/50',
    desc: 'Locks a unit out of attacking for 2 turns. The number of turns remaining is shown as 🧊×N.',
  },
  {
    icon: '⚡',
    name: 'Stun',
    color: 'text-yellow-400',
    bg: 'bg-yellow-950/40',
    border: 'border-yellow-800/50',
    desc: 'Skips the unit\'s next attack entirely.',
  },
  {
    icon: '🌀',
    name: 'Slow',
    color: 'text-purple-400',
    bg: 'bg-purple-950/40',
    border: 'border-purple-800/50',
    desc: 'Reduces the unit\'s outgoing damage by 10% per stack (max 9 stacks = −90%). Decays by 1 stack each turn. Stacks accumulate with repeated application.',
  },
  {
    icon: '↩',
    name: 'Reflect',
    color: 'text-pink-400',
    bg: 'bg-pink-950/40',
    border: 'border-pink-800/50',
    desc: 'The next hit taken is reflected back to the attacker. Consumed on use.',
  },
  {
    icon: '🛡',
    name: 'Armor',
    color: 'text-slate-300',
    bg: 'bg-slate-900/40',
    border: 'border-slate-700/50',
    desc: 'Flat damage reduction applied to every hit taken. Higher armor = less damage received.',
  },
  {
    icon: '⚔',
    name: 'Attack Bonus',
    color: 'text-red-400',
    bg: 'bg-red-950/40',
    border: 'border-red-800/50',
    desc: 'Flat bonus added to every attack this unit makes.',
  },
];

const RARITY_COLORS: Record<string, string> = {
  3: 'text-blue-300',
  4: 'text-purple-300',
  5: 'text-amber-400',
};

const STAR_LABELS: Record<number, string> = {
  3: '3★',
  4: '4★',
  5: '5★',
};

interface Props {
  onClose: () => void;
  activeCharacters?: CharacterDef[];
}

export default function HelpModal({ onClose, activeCharacters = [] }: Props) {
  const [tab, setTab] = useState<'effects' | 'characters'>('effects');

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        className="bg-[#0f0f1a] border border-white/10 rounded-2xl shadow-2xl w-full max-w-md flex flex-col max-h-[85vh]"
        initial={{ scale: 0.88, opacity: 0, y: 16 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.88, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 24 }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-purple-400" />
            <span className="cinzel font-bold text-white text-base">Field Guide</span>
          </div>
          <button
            onClick={onClose}
            className="text-white/40 hover:text-white/80 transition-colors p-1 rounded-lg hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex px-5 pt-3 gap-2 shrink-0">
          <button
            onClick={() => setTab('effects')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors
              ${tab === 'effects'
                ? 'bg-purple-700/60 text-purple-200 border border-purple-500/50'
                : 'text-white/40 hover:text-white/70 border border-transparent hover:border-white/10'}`}
          >
            <Zap className="w-3 h-3" />
            Status Effects
          </button>
          <button
            onClick={() => setTab('characters')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors
              ${tab === 'characters'
                ? 'bg-purple-700/60 text-purple-200 border border-purple-500/50'
                : 'text-white/40 hover:text-white/70 border border-transparent hover:border-white/10'}`}
          >
            <Users className="w-3 h-3" />
            Your Characters
            {activeCharacters.length > 0 && (
              <span className="ml-0.5 bg-purple-600/50 text-purple-300 rounded-full w-4 h-4 flex items-center justify-center text-[9px] font-bold">
                {activeCharacters.length}
              </span>
            )}
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-2.5 scrollbar-thin scrollbar-track-transparent scrollbar-thumb-white/10">
          <AnimatePresence mode="wait">
            {tab === 'effects' && (
              <motion.div
                key="effects"
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 8 }}
                transition={{ duration: 0.15 }}
                className="space-y-2"
              >
                {STATUS_EFFECTS.map(effect => (
                  <div
                    key={effect.name}
                    className={`flex gap-3 items-start rounded-xl border px-3.5 py-3 ${effect.bg} ${effect.border}`}
                  >
                    <span className="text-xl leading-none mt-0.5 shrink-0">{effect.icon}</span>
                    <div>
                      <p className={`text-xs font-bold mb-0.5 ${effect.color}`}>{effect.name}</p>
                      <p className="text-[11px] text-white/60 leading-relaxed">{effect.desc}</p>
                    </div>
                  </div>
                ))}
              </motion.div>
            )}

            {tab === 'characters' && (
              <motion.div
                key="characters"
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.15 }}
                className="space-y-2"
              >
                {activeCharacters.length === 0 ? (
                  <div className="text-center py-10 text-white/30 text-sm">
                    <Users className="w-8 h-8 mx-auto mb-3 opacity-30" />
                    No characters active.<br />
                    <span className="text-xs">Set your characters from the main menu.</span>
                  </div>
                ) : (
                  activeCharacters.map(char => (
                    <div
                      key={char.id}
                      className="flex gap-3 items-start rounded-xl border border-white/10 bg-white/5 px-3.5 py-3"
                    >
                      <div className={`w-10 h-10 shrink-0 rounded-lg bg-gradient-to-br ${char.portraitGradient}
                                      flex items-center justify-center text-xl border border-white/10`}>
                        {char.portraitIcon}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <p className="text-xs font-bold text-white">{char.name}</p>
                          <span className={`text-[10px] font-bold ${RARITY_COLORS[char.stars] ?? 'text-white/50'}`}>
                            {STAR_LABELS[char.stars]}
                          </span>
                          {char.element && (
                            <span className="text-[10px] text-white/40">{char.element}</span>
                          )}
                        </div>
                        <p className="text-[10px] text-white/50 italic mb-1">{char.title}</p>
                        <p className="text-[11px] text-white/70 leading-relaxed">{char.passiveText}</p>
                      </div>
                    </div>
                  ))
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  );
}
