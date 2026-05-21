import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useLocation } from 'wouter';
import { Sword, Shield, Star, Sparkles, Play, LogOut, BookOpen } from 'lucide-react';
import { AnimatePresence } from 'framer-motion';
import HelpModal from '@/components/HelpModal';
import { audio } from '@/game/audio';
import { loadGachaState } from '@/game/gacha';
import { getActiveCharacters, CharacterDef, loadOwnedCharacters, getCharacterBoostMult } from '@/game/characters';
import { loadRun, clearRun } from '@/game/runSave';
import { getUsername, clearSession } from '@/game/userStore';

const STAR_STYLES: Record<number, { color: string; glow: string; bg: string; border: string }> = {
  3: { color: 'text-blue-300', glow: '0 0 12px rgba(96,165,250,0.4)', bg: 'bg-blue-950/40', border: 'border-blue-700/50' },
  4: { color: 'text-purple-300', glow: '0 0 16px rgba(168,85,247,0.5)', bg: 'bg-purple-950/40', border: 'border-purple-600/60' },
  5: { color: 'text-amber-300', glow: '0 0 24px rgba(245,158,11,0.6)', bg: 'bg-amber-950/40', border: 'border-amber-500/70' },
};

const SLOT_COLORS = ['text-green-300', 'text-cyan-300', 'text-violet-300'];

export default function MainMenu() {
  const [, setLocation] = useLocation();
  const [quartzStars, setQuartzStars] = useState(0);
  const [activeCharacters, setActiveCharacters] = useState<CharacterDef[]>([]);
  const [ownedChars, setOwnedChars] = useState<Record<string, number>>({});
  const [savedWave, setSavedWave] = useState<number | null>(null);
  const [username, setUsername] = useState('');
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    setQuartzStars(loadGachaState().quartzStars);
    setActiveCharacters(getActiveCharacters());
    setOwnedChars(loadOwnedCharacters());
    const saved = loadRun();
    setSavedWave(saved ? saved.wave : null);
    setUsername(getUsername());
  }, []);

  function handleLogout() {
    clearSession();
    setLocation('/');
    window.location.reload();
  }

  function handleStart() {
    clearRun();
    audio.init();
    audio.playVictory();
    setLocation('/battle');
  }

  function handleContinue() {
    audio.init();
    audio.playVictory();
    setLocation('/battle');
  }

  function handlePull() {
    setLocation('/gacha');
  }

  const rules = [
    {
      icon: <Sword className="w-5 h-5 text-red-400" />,
      title: 'Auto Battle',
      desc: 'Cards attack automatically in slot order. Plan your lineup wisely.',
    },
    {
      icon: <Shield className="w-5 h-5 text-blue-400" />,
      title: 'Build Your Deck',
      desc: 'Earn new cards each wave. Max 4 cards on the field at once.',
    },
    {
      icon: <Star className="w-5 h-5 text-amber-400" />,
      title: 'Synergy Wins',
      desc: 'Passives stack and chain. Find combos that shatter enemy waves.',
    },
  ];


  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center relative overflow-hidden select-none">
      <div className="absolute inset-0 bg-gradient-to-b from-purple-950/25 via-background to-background pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(139,92,246,0.12)_0%,transparent_70%)] pointer-events-none" />

      {/* Floating orbs */}
      {[...Array(6)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full opacity-10 pointer-events-none"
          style={{
            width: `${40 + i * 20}px`,
            height: `${40 + i * 20}px`,
            background: i % 2 === 0 ? 'radial-gradient(circle, #7c3aed, transparent)' : 'radial-gradient(circle, #d97706, transparent)',
            left: `${10 + i * 14}%`,
            top: `${15 + (i % 3) * 25}%`,
          }}
          animate={{ y: [0, -20, 0], scale: [1, 1.15, 1] }}
          transition={{ duration: 4 + i, repeat: Infinity, ease: 'easeInOut', delay: i * 0.7 }}
        />
      ))}

      <div className="relative z-10 flex flex-col items-center gap-8 px-6 max-w-3xl w-full">
        {/* Title */}
        <motion.div
          className="text-center space-y-3"
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
        >
          <motion.p
            className="text-xs font-mono tracking-[0.35em] text-amber-400/80 uppercase"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
          >
            Auto Battler Roguelite Gacha Card Game
          </motion.p>
          <motion.h1
            className="cinzel text-6xl md:text-8xl font-black text-foreground leading-none"
            style={{ textShadow: '0 0 50px rgba(139,92,246,0.7), 0 0 100px rgba(139,92,246,0.3)' }}
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2, duration: 0.6, ease: 'easeOut' }}
          >
            Dark Realm
          </motion.h1>
          <motion.p
            className="text-muted-foreground text-base md:text-lg tracking-wide"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.55 }}
          >
            Build your deck. Survive the waves. Conquer the darkness.
          </motion.p>
        </motion.div>

        {/* Username + Quartz Stars row */}
        <motion.div
          className="flex items-center gap-3 flex-wrap justify-center"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.65 }}
        >
          {/* Quartz Stars */}
          <div className="flex items-center gap-2 bg-amber-950/40 border border-amber-700/40 rounded-full px-5 py-2">
            <span className="text-amber-400 text-base">✦</span>
            <span className="text-amber-300 font-bold font-mono">{quartzStars.toLocaleString()}</span>
            <span className="text-amber-400/60 text-xs ml-1">Quartz Stars</span>
          </div>

          {/* Username + Logout */}
          {username && (
            <div className="flex items-center gap-2 bg-purple-950/40 border border-purple-700/40 rounded-full pl-4 pr-1.5 py-1.5">
              <span className="text-purple-300/70 text-[10px] tracking-widest uppercase font-bold">⚔</span>
              <span className="text-purple-200 text-xs font-bold font-mono">{username}</span>
              <button
                onClick={handleLogout}
                title="Log out"
                className="ml-1 flex items-center gap-1 text-purple-400/60 hover:text-red-400 transition-colors
                           bg-white/5 hover:bg-red-900/30 rounded-full px-2 py-1 text-[10px] font-semibold"
              >
                <LogOut className="w-3 h-3" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          )}
        </motion.div>

        {/* Action buttons */}
        <motion.div
          className="flex gap-4 flex-wrap justify-center items-center"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.75 }}
        >
          {savedWave !== null && (
            <motion.button
              data-testid="button-continue-run"
              onClick={handleContinue}
              className="group relative px-10 py-4 bg-green-800/70 hover:bg-green-700 text-white cinzel font-bold text-xl rounded-lg
                         border border-green-600/40 overflow-hidden transition-all duration-200"
              style={{ boxShadow: '0 0 24px rgba(34,197,94,0.35), 0 4px 20px rgba(0,0,0,0.5)' }}
              whileHover={{ scale: 1.05, boxShadow: '0 0 44px rgba(34,197,94,0.6), 0 4px 20px rgba(0,0,0,0.5)' }}
              whileTap={{ scale: 0.96 }}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.7 }}
            >
              <span className="relative z-10 flex items-center gap-2">
                <Play className="w-5 h-5" />
                Continue — Wave {savedWave}
              </span>
              <motion.div
                className="absolute inset-0 bg-gradient-to-r from-green-500/0 via-green-400/15 to-green-500/0"
                animate={{ x: ['-100%', '100%'] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'linear' }}
              />
            </motion.button>
          )}

          <motion.button
            data-testid="button-start-run"
            onClick={handleStart}
            className="group relative px-14 py-4 bg-purple-700 hover:bg-purple-600 text-white cinzel font-bold text-xl rounded-lg
                       border border-purple-500/40 overflow-hidden transition-all duration-200"
            style={{ boxShadow: '0 0 30px rgba(139,92,246,0.4), 0 4px 20px rgba(0,0,0,0.6)' }}
            whileHover={{ scale: 1.05, boxShadow: '0 0 50px rgba(139,92,246,0.7), 0 4px 20px rgba(0,0,0,0.6)' }}
            whileTap={{ scale: 0.96 }}
          >
            <span className="relative z-10">{savedWave !== null ? 'New Run' : 'Begin Run'}</span>
            <motion.div
              className="absolute inset-0 bg-gradient-to-r from-purple-500/0 via-purple-400/20 to-purple-500/0"
              animate={{ x: ['-100%', '100%'] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
            />
          </motion.button>

          <motion.button
            data-testid="button-pull"
            onClick={handlePull}
            className="group relative px-10 py-4 bg-amber-800/70 hover:bg-amber-700 text-white cinzel font-bold text-xl rounded-lg
                       border border-amber-600/40 overflow-hidden transition-all duration-200"
            style={{ boxShadow: '0 0 20px rgba(245,158,11,0.3), 0 4px 20px rgba(0,0,0,0.5)' }}
            whileHover={{ scale: 1.05, boxShadow: '0 0 40px rgba(245,158,11,0.55), 0 4px 20px rgba(0,0,0,0.5)' }}
            whileTap={{ scale: 0.96 }}
          >
            <span className="relative z-10 flex items-center gap-2">
              <Sparkles className="w-5 h-5" />
              Pull
            </span>
            <motion.div
              className="absolute inset-0 bg-gradient-to-r from-amber-500/0 via-amber-400/15 to-amber-500/0"
              animate={{ x: ['-100%', '100%'] }}
              transition={{ duration: 2.5, repeat: Infinity, ease: 'linear' }}
            />
          </motion.button>

          <motion.button
            onClick={() => setShowHelp(true)}
            className="flex items-center gap-2 px-5 py-4 bg-purple-950/50 hover:bg-purple-900/60 text-purple-300
                       cinzel font-bold text-base rounded-lg border border-purple-700/40 hover:border-purple-500/60
                       transition-all duration-200"
            style={{ boxShadow: '0 0 12px rgba(139,92,246,0.15)' }}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
          >
            <BookOpen className="w-5 h-5" />
            Guide
          </motion.button>
        </motion.div>

        {/* How to play */}
        <motion.div
          className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.95 }}
        >
          {rules.map((r, i) => (
            <motion.div
              key={r.title}
              className="bg-card border border-card-border rounded-lg p-4 space-y-2"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.0 + i * 0.1 }}
            >
              <div className="flex items-center gap-2">
                {r.icon}
                <span className="font-semibold text-foreground text-sm">{r.title}</span>
              </div>
              <p className="text-muted-foreground text-xs leading-relaxed">{r.desc}</p>
            </motion.div>
          ))}
        </motion.div>

        {/* Active characters card */}
        <motion.div
          className="w-full rounded-lg border border-border bg-card overflow-hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.3 }}
        >
          {activeCharacters.length > 0 ? (
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-mono tracking-widest text-muted-foreground/50 uppercase">Active Characters</p>
                <button
                  onClick={() => setLocation('/gacha')}
                  className="text-[10px] text-purple-400/70 hover:text-purple-300 transition-colors"
                >
                  Change →
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {activeCharacters.map((char, idx) => {
                  const copies = ownedChars[char.id] ?? 1;
                  const boostPct = Math.round((getCharacterBoostMult(copies) - 1) * 100);
                  const s = STAR_STYLES[char.stars];
                  return (
                    <div
                      key={char.id}
                      className={`flex flex-col rounded-xl border-2 overflow-hidden ${s.border} ${s.bg}`}
                      style={{ boxShadow: s.glow }}
                    >
                      <div className={`relative w-full h-36 bg-gradient-to-b ${char.portraitGradient} flex items-center justify-center`}>
                        <span className="text-4xl">{char.portraitIcon}</span>
                        <img
                          src={`/character_art/${char.id}.png`}
                          alt={char.name}
                          className="absolute inset-0 w-full h-full object-cover object-top"
                          onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                        />
                        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/60 to-transparent pointer-events-none" />
                      </div>
                      <div className="p-2">
                        <div className="flex items-center gap-1 flex-wrap mb-0.5">
                          <span className={`cinzel font-black text-[10px] leading-tight ${s.color}`}>{char.name}</span>
                          <span className={`text-[8px] font-mono font-bold border rounded px-0.5 ${SLOT_COLORS[idx]}`}
                            style={{ borderColor: 'currentColor', opacity: 0.7 }}>
                            #{idx + 1}
                          </span>
                          {boostPct > 0 && (
                            <span className="text-[8px] text-blue-400 font-mono bg-blue-950/50 border border-blue-700/40 px-0.5 rounded">
                              +{boostPct}%
                            </span>
                          )}
                        </div>
                        <p className="text-[8px] text-muted-foreground/70 leading-snug line-clamp-2">{char.passiveText}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 py-6 px-4">
              <span className="text-2xl opacity-30">👤</span>
              <p className="text-xs text-muted-foreground/50 font-semibold">No characters selected</p>
              <p className="text-[10px] text-muted-foreground/30 text-center">Pull and equip up to 3 characters to gain passive bonuses in every run.</p>
              <button
                onClick={() => setLocation('/gacha')}
                className="mt-1 text-xs text-purple-400/70 hover:text-purple-300 transition-colors"
              >
                Go to Summon →
              </button>
            </div>
          )}
        </motion.div>
      </div>

      <AnimatePresence>
        {showHelp && (
          <HelpModal
            onClose={() => setShowHelp(false)}
            activeCharacters={activeCharacters}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
