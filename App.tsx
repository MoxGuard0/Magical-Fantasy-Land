import { Switch, Route, Router as WouterRouter } from "wouter";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import MainMenu from "@/pages/main-menu";
import BattleScreen from "@/pages/battle-screen";
import GachaScreen from "@/pages/gacha-screen";

function Router() {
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
  return (
    <TooltipProvider>
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
        <Router />
      </WouterRouter>
      <Toaster />
    </TooltipProvider>
  );
}

export default App;