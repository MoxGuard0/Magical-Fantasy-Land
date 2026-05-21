import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { findUserByUsername, createUser } from '@/game/airtableApi';
import { initUser, parseUserData } from '@/game/userStore';

interface AuthScreenProps {
  onSuccess: () => void;
}

export default function AuthScreen({ onSuccess }: AuthScreenProps) {
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleLogin() {
    const u = username.trim();
    const p = password.trim();
    if (!u || !p) { setError('Enter a username and password.'); return; }
    setLoading(true);
    setError('');
    try {
      const record = await findUserByUsername(u);
      if (!record) { setError('No account found with that username.'); return; }
      if (record.fields.Password !== p) { setError('Incorrect password.'); return; }
      initUser({ username: u, recordId: record.id }, record.fields.Data ?? null);
      onSuccess();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Connection error. Try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister() {
    const u = username.trim();
    const p = password.trim();
    if (!u || !p) { setError('Enter a username and password.'); return; }
    if (u.length < 3) { setError('Username must be at least 3 characters.'); return; }
    if (p.length < 4) { setError('Password must be at least 4 characters.'); return; }
    setLoading(true);
    setError('');
    try {
      const existing = await findUserByUsername(u);
      if (existing) { setError('That username is already taken.'); return; }
      const defaultData = JSON.stringify(parseUserData(null));
      const record = await createUser(u, p, defaultData);
      initUser({ username: u, recordId: record.id }, defaultData);
      onSuccess();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Connection error. Try again.');
    } finally {
      setLoading(false);
    }
  }

  function handleKey(e: React.KeyboardEvent) {
    if (e.key === 'Enter') tab === 'login' ? handleLogin() : handleRegister();
  }

  return (
    <div className="min-h-screen bg-[#0a0a14] flex flex-col items-center justify-center px-4"
      style={{ background: 'radial-gradient(ellipse at 50% 30%, #1a0a2e 0%, #0a0a14 70%)' }}
    >
      {/* Title */}
      <motion.div
        className="mb-10 text-center"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <p className="text-[10px] tracking-[0.4em] text-purple-400/60 uppercase mb-2 cinzel">
          Auto Battler Roguelite Gacha Card Game
        </p>
        <h1 className="text-5xl font-black tracking-wider cinzel text-white"
          style={{ textShadow: '0 0 40px rgba(168,85,247,0.5), 0 0 80px rgba(88,28,135,0.3)' }}
        >
          Dark Realm
        </h1>
      </motion.div>

      {/* Card */}
      <motion.div
        className="w-full max-w-sm rounded-2xl border border-purple-900/50 bg-black/60 backdrop-blur-sm p-8"
        style={{ boxShadow: '0 0 60px rgba(88,28,135,0.2), inset 0 1px 0 rgba(255,255,255,0.05)' }}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.15 }}
      >
        {/* Tabs */}
        <div className="flex rounded-lg bg-white/5 p-1 mb-6">
          {(['login', 'register'] as const).map(t => (
            <button
              key={t}
              onClick={() => { setTab(t); setError(''); }}
              className={`flex-1 py-1.5 text-sm font-semibold rounded-md transition-all duration-200 cinzel
                ${tab === t
                  ? 'bg-purple-700/70 text-white shadow-lg'
                  : 'text-purple-300/60 hover:text-purple-200'}`}
            >
              {t === 'login' ? 'Login' : 'Register'}
            </button>
          ))}
        </div>

        {/* Fields */}
        <div className="space-y-3">
          <div>
            <label className="text-[10px] tracking-widest text-purple-300/50 uppercase font-bold mb-1 block">
              Username
            </label>
            <input
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              onKeyDown={handleKey}
              placeholder="Enter username"
              autoComplete="username"
              className="w-full rounded-lg border border-purple-800/40 bg-white/5 px-3 py-2.5
                text-white text-sm placeholder:text-white/20 focus:outline-none
                focus:border-purple-500/70 focus:ring-1 focus:ring-purple-500/30 transition-colors"
              disabled={loading}
            />
          </div>
          <div>
            <label className="text-[10px] tracking-widest text-purple-300/50 uppercase font-bold mb-1 block">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              onKeyDown={handleKey}
              placeholder="Enter password"
              autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
              className="w-full rounded-lg border border-purple-800/40 bg-white/5 px-3 py-2.5
                text-white text-sm placeholder:text-white/20 focus:outline-none
                focus:border-purple-500/70 focus:ring-1 focus:ring-purple-500/30 transition-colors"
              disabled={loading}
            />
          </div>
        </div>

        {/* Error */}
        <AnimatePresence>
          {error && (
            <motion.p
              className="mt-3 text-red-400 text-xs text-center"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              {error}
            </motion.p>
          )}
        </AnimatePresence>

        {/* Submit */}
        <button
          onClick={tab === 'login' ? handleLogin : handleRegister}
          disabled={loading}
          className="mt-5 w-full py-2.5 rounded-lg font-bold text-sm cinzel tracking-widest
            bg-purple-700 hover:bg-purple-600 disabled:opacity-50 disabled:cursor-not-allowed
            text-white transition-all duration-200 uppercase"
          style={{ boxShadow: '0 0 20px rgba(126,34,206,0.4)' }}
        >
          {loading ? '...' : tab === 'login' ? 'Enter the Realm' : 'Create Account'}
        </button>
      </motion.div>

      <p className="mt-6 text-white/15 text-[10px] tracking-widest">
        Your progress is saved to your account
      </p>
    </div>
  );
}
