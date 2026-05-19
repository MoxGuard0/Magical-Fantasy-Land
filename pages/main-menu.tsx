import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useLocation } from 'wouter';
import { Sword, Shield, Star, Sparkles } from 'lucide-react';
import { audio } from '@/game/audio';
import { loadGachaState } from '@/game/gacha';

export default function MainMenu() {
  const [, setLocation] = useLocation();
  const [quartzStars, setQuartzStars] = useState(0);

  useEffect(() => {
    setQuartzStars(loadGachaState().quartzStars);
  }, []);

  function handleStart() {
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

  const rarities = [
    { name: '3★ Common', color: 'text-yellow-300', bar: 'bg-yellow-500', pct: '93.2%' },
    { name: '4★ Rare', color: 'text-purple-300', bar: 'bg-purple-500', pct: '6.0%' },
    { name: '5★ Legendary', color: 'text-amber-300', bar: 'bg-amber-500', pct: '0.8%' },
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
            Auto Battler Roguelike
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

        {/* Quartz Stars display */}
        <motion.div
          className="flex items-center gap-2 bg-amber-950/40 border border-amber-700/40 rounded-full px-5 py-2"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.65 }}
        >
          <span className="text-amber-400 text-base">✦</span>
          <span className="text-amber-300 font-bold font-mono">{quartzStars.toLocaleString()}</span>
          <span className="text-amber-400/60 text-xs ml-1">Quartz Stars</span>
        </motion.div>

        {/* Action buttons */}
        <motion.div
          className="flex gap-4 flex-wrap justify-center"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.75 }}
        >
          <motion.button
            data-testid="button-start-run"
            onClick={handleStart}
            className="group relative px-14 py-4 bg-purple-700 hover:bg-purple-600 text-white cinzel font-bold text-xl rounded-lg
                       border border-purple-500/40 overflow-hidden transition-all duration-200"
            style={{ boxShadow: '0 0 30px rgba(139,92,246,0.4), 0 4px 20px rgba(0,0,0,0.6)' }}
            whileHover={{ scale: 1.05, boxShadow: '0 0 50px rgba(139,92,246,0.7), 0 4px 20px rgba(0,0,0,0.6)' }}
            whileTap={{ scale: 0.96 }}
          >
            <span className="relative z-10">Begin Run</span>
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

        {/* Gacha rarity chart */}
        <motion.div
          className="w-full bg-card border border-card-border rounded-lg p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.3 }}
        >
          <p className="text-xs font-mono tracking-widest text-muted-foreground uppercase mb-3">
            Summon Rates
          </p>
          <div className="space-y-2">
            {rarities.map(r => (
              <div key={r.name} className="flex items-center gap-3">
                <span className={`text-xs font-semibold w-28 ${r.color}`}>{r.name}</span>
                <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                  <motion.div
                    className={`h-full ${r.bar} rounded-full`}
                    initial={{ width: 0 }}
                    animate={{ width: r.pct }}
                    transition={{ delay: 1.4, duration: 0.8, ease: 'easeOut' }}
                  />
                </div>
                <span className="text-xs text-muted-foreground w-10 text-right">{r.pct}</span>
              </div>
            ))}
          </div>
          <p className="text-[10px] text-muted-foreground/50 mt-3">
            Pity: 4★ guaranteed at 10 pulls · 5★ guaranteed at 80 pulls · Soft pity begins at 65
          </p>
        </motion.div>
      </div>
    </div>
  );
}
