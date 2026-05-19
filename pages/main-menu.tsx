import { motion } from 'framer-motion';
import { useLocation } from 'wouter';
import { Sword, Shield, Star } from 'lucide-react';
import { audio } from '@/game/audio';

export default function MainMenu() {
  const [, setLocation] = useLocation();

  function handleStart() {
    audio.init();
    audio.playVictory();
    setLocation('/battle');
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
    { name: 'Common', color: 'text-green-400', bar: 'bg-green-500', pct: '60%' },
    { name: 'Uncommon', color: 'text-blue-400', bar: 'bg-blue-500', pct: '25%' },
    { name: 'Rare', color: 'text-red-400', bar: 'bg-red-500', pct: '10%' },
    { name: 'Epic', color: 'text-purple-400', bar: 'bg-purple-500', pct: '4%' },
    { name: 'Legendary', color: 'text-amber-400', bar: 'bg-amber-500', pct: '1%' },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center relative overflow-hidden select-none">
      {/* Atmospheric background layers */}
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
          animate={{
            y: [0, -20, 0],
            scale: [1, 1.15, 1],
          }}
          transition={{
            duration: 4 + i,
            repeat: Infinity,
            ease: 'easeInOut',
            delay: i * 0.7,
          }}
        />
      ))}

      <div className="relative z-10 flex flex-col items-center gap-10 px-6 max-w-3xl w-full">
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
            style={{
              textShadow: '0 0 50px rgba(139,92,246,0.7), 0 0 100px rgba(139,92,246,0.3)',
            }}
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

        {/* Start button */}
        <motion.button
          data-testid="button-start-run"
          onClick={handleStart}
          className="group relative px-14 py-4 bg-purple-700 hover:bg-purple-600 text-white cinzel font-bold text-xl rounded-lg
                     border border-purple-500/40 overflow-hidden
                     transition-all duration-200"
          style={{ boxShadow: '0 0 30px rgba(139,92,246,0.4), 0 4px 20px rgba(0,0,0,0.6)' }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.75 }}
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

        {/* Rarity chart */}
        <motion.div
          className="w-full bg-card border border-card-border rounded-lg p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.3 }}
        >
          <p className="text-xs font-mono tracking-widest text-muted-foreground uppercase mb-3">
            Rarity Chances
          </p>
          <div className="space-y-2">
            {rarities.map(r => (
              <div key={r.name} className="flex items-center gap-3">
                <span className={`text-xs font-semibold w-20 ${r.color}`}>{r.name}</span>
                <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                  <motion.div
                    className={`h-full ${r.bar} rounded-full`}
                    initial={{ width: 0 }}
                    animate={{ width: r.pct }}
                    transition={{ delay: 1.4, duration: 0.8, ease: 'easeOut' }}
                  />
                </div>
                <span className="text-xs text-muted-foreground w-8 text-right">{r.pct}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
