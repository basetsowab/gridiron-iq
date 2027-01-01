import { type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Route, Router as WouterRouter, Switch, useLocation } from 'wouter';
import { AppShell } from '@/components/app-shell';
import { ErrorBoundary } from '@/components/error-boundary';
import { PageFallback } from '@/components/error-fallback';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import ComparePage from '@/pages/compare';
import DataPage from '@/pages/data';
import ModelsPage from '@/pages/models';
import NotFound from '@/pages/not-found';
import OverviewPage from '@/pages/overview';
import PlayerPage from '@/pages/player';
import PlayersPage from '@/pages/players';
import SettingsPage from '@/pages/settings';
import TeamPage from '@/pages/team';
import TeamsPage from '@/pages/teams';
import TradePage from '@/pages/trade';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      refetchOnWindowFocus: false,
      retry: (count, error) => (error as { status?: number }).status !== 404 && count < 2,
    },
  },
});

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location} FallbackComponent={PageFallback}>{children}</ErrorBoundary>;
}

function Router() {
  return (
    <AppShell>
      <RoutedErrorBoundary>
        <Switch>
          <Route path="/" component={OverviewPage} />
          <Route path="/players" component={PlayersPage} />
          <Route path="/players/:id" component={PlayerPage} />
          <Route path="/compare" component={ComparePage} />
          <Route path="/teams" component={TeamsPage} />
          <Route path="/teams/:id" component={TeamPage} />
          <Route path="/data" component={DataPage} />
          <Route path="/trade" component={TradePage} />
          <Route path="/settings" component={SettingsPage} />
          <Route path="/models" component={ModelsPage} />
          <Route component={NotFound} />
        </Switch>
      </RoutedErrorBoundary>
    </AppShell>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
