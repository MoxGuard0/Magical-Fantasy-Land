import { useState, useEffect } from 'react';
import { Switch, Route, Router as WouterRouter, useLocation } from 'wouter';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import MainMenu from '@/pages/main-menu';
import BattleScreen from '@/pages/battle-screen';
import GachaScreen from '@/pages/gacha-screen';
import AuthScreen from '@/pages/auth-screen';
import { getSession, initUser, setAllData } from '@/game/userStore';
import { findUserByUsername } from '@/game/airtableApi';

type AppState = 'loading' | 'auth' | 'ready';

function GameRouter() {
  return (
    <Switch>
      <Route path="/" component={MainMenu} />
      <Route path="/battle" component={BattleScreen} />
      <Route path="/gacha" component={GachaScreen} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  const [appState, setAppState] = useState<AppState>('loading');

  useEffect(() => {
    async function bootstrap() {
      const session = getSession();
      if (!session) {
        setAppState('auth');
        return;
      }
      // Session exists — reload fresh data from Airtable
      try {
        const record = await findUserByUsername(session.username);
        if (!record || record.id !== session.recordId) {
          setAppState('auth');
          return;
        }
        initUser({ username: session.username, recordId: record.id }, record.fields.data ?? null);
      } catch {
        // Network error — still proceed with cached data so the game stays playable offline
        setAllData(null);
      }
      setAppState('ready');
    }
    bootstrap();
  }, []);

  return (
    <TooltipProvider>
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
        {appState === 'loading' && (
          <div className="min-h-screen bg-[#0a0a14] flex items-center justify-center"
            style={{ background: 'radial-gradient(ellipse at 50% 30%, #1a0a2e 0%, #0a0a14 70%)' }}
          >
            <div className="text-center space-y-3">
              <p className="text-4xl font-black tracking-wider cinzel text-white/30 animate-pulse">
                Dark Realm
              </p>
              <p className="text-purple-400/40 text-xs tracking-widest uppercase">Loading…</p>
            </div>
          </div>
        )}
        {appState === 'auth' && (
          <AuthScreen onSuccess={() => setAppState('ready')} />
        )}
        {appState === 'ready' && <GameRouter />}
      </WouterRouter>
      <Toaster />
    </TooltipProvider>
  );
}

export default App;
