import { AppShell } from '@/components/layout/AppShell';
import { useAppStore } from '@/stores/app';
import { OnboardingPage } from '@/pages/OnboardingPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { WipePage } from '@/pages/WipePage';
import { CompletePage } from '@/pages/CompletePage';

const DASHBOARD_PAGES = {
  dashboard: DashboardPage,
  servers: DashboardPage, // Same view, filtered later
  dms: DashboardPage,
  history: DashboardPage,
  settings: SettingsPage,
  wipe: WipePage,
  complete: CompletePage,
} as const;

export function App() {
  const { currentPage, hasCompletedOnboarding } = useAppStore();

  // Show onboarding if not completed
  if (!hasCompletedOnboarding || currentPage === 'onboarding') {
    return <OnboardingPage />;
  }

  // Dashboard layout with sidebar
  const Page = DASHBOARD_PAGES[currentPage] ?? DashboardPage;

  return (
    <AppShell>
      <Page />
    </AppShell>
  );
}
