import { useState, useEffect } from "react";
import { Switch, Route, useLocation, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { AuthProvider, useAuth } from "@/lib/auth";
import { BrandProvider } from "@/lib/brand-context";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { LogOut, Loader2 } from "lucide-react";
import { TourProvider } from "@/components/onboarding/TourProvider";
import { TourOverlay } from "@/components/onboarding/TourOverlay";
import WelcomeDialog from "@/components/onboarding/WelcomeDialog";
import OnboardingChecklist from "@/components/onboarding/OnboardingChecklist";
import NotFound from "@/pages/not-found";
import AuthPage from "@/pages/AuthPage";
import LandingPage from "@/pages/LandingPage";
import Workbench from "@/pages/Workbench";
import GraphExplorer from "@/pages/GraphExplorer";
import OntologyPage from "@/pages/OntologyPage";
import SettingsPage from "@/pages/SettingsPage";
import WorkspaceSettingsPage from "@/pages/WorkspaceSettingsPage";
import CompaniesPage from "@/pages/crm/CompaniesPage";
import ContactsPage from "@/pages/crm/ContactsPage";
import DealsPage from "@/pages/crm/DealsPage";
import CampaignsPage from "@/pages/crm/CampaignsPage";
import ActivitiesPage from "@/pages/crm/ActivitiesPage";
import SegmentsPage from "@/pages/crm/SegmentsPage";
import PipelinesPage from "@/pages/crm/PipelinesPage";
import SupportTicketsPage from "@/pages/crm/SupportTicketsPage";
import CustomerHealthPage from "@/pages/crm/CustomerHealthPage";
import WorkflowsPage from "@/pages/crm/WorkflowsPage";
import SequencesPage from "@/pages/crm/SequencesPage";
import TemplatesPage from "@/pages/crm/TemplatesPage";
import ProductsPage from "@/pages/crm/ProductsPage";
import QuotesPage from "@/pages/crm/QuotesPage";
import ForecastingPage from "@/pages/crm/ForecastingPage";
import LeadScoringPage from "@/pages/crm/LeadScoringPage";
import RssNewsFeed from "@/pages/RssNewsFeed";
import TasksPage from "@/pages/crm/TasksPage";
import ListsPage from "@/pages/crm/ListsPage";
import AnalyticsDashboardPage from "@/pages/crm/AnalyticsDashboardPage";
import LeadsInboxPage from "@/pages/crm/LeadsInboxPage";
import CalendarPage from "@/pages/crm/CalendarPage";
import GoalsPage from "@/pages/crm/GoalsPage";
import ReportsPage from "@/pages/crm/ReportsPage";
import SignupFormsPage from "@/pages/crm/SignupFormsPage";
import EcommercePage from "@/pages/crm/EcommercePage";
import LandingPagesPage from "@/pages/crm/LandingPagesPage";
import JourneysPage from "@/pages/crm/JourneysPage";
import TagsPage from "@/pages/crm/TagsPage";
import ColdCallingPage from "@/pages/crm/ColdCallingPage";
import MeetingsPage from "@/pages/crm/MeetingsPage";
import WebhooksPage from "@/pages/crm/WebhooksPage";
import EnrichmentQueuePage from "@/pages/crm/EnrichmentQueuePage";
import SuppressionPage from "@/pages/crm/SuppressionPage";
import EmailLogPage from "@/pages/crm/EmailLogPage";
import SyncConflictsPage from "@/pages/crm/SyncConflictsPage";
import EngagementPage from "@/pages/crm/EngagementPage";
import DataQualityPage from "@/pages/crm/DataQualityPage";
import IspConfigPage from "@/pages/crm/IspConfigPage";
import ProductDefinitionPage from "@/pages/playbook/ProductDefinitionPage";
import MarketDefinitionPage from "@/pages/playbook/MarketDefinitionPage";
import PmfMatrixPage from "@/pages/playbook/PmfMatrixPage";
import MarketSizingPage from "@/pages/playbook/MarketSizingPage";
import RefinementPage from "@/pages/playbook/RefinementPage";
import RaciPage from "@/pages/playbook/RaciPage";
import RepositoryPage from "@/pages/playbook/RepositoryPage";

function ProtectedRoute({ component: Component }: { component: React.ComponentType<any> }) {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (!isAuthenticated) return <Redirect to="/auth" />;
  return <Component />;
}

function AppRouter() {
  return (
    <Switch>
      <Route path="/auth" component={AuthPage} />
      <Route path="/workbench">{() => <ProtectedRoute component={Workbench} />}</Route>
      <Route path="/graph">{() => <ProtectedRoute component={GraphExplorer} />}</Route>
      <Route path="/ontology">{() => <ProtectedRoute component={OntologyPage} />}</Route>
      <Route path="/rss">{() => <ProtectedRoute component={RssNewsFeed} />}</Route>
      <Route path="/settings">{() => <ProtectedRoute component={SettingsPage} />}</Route>
      <Route path="/settings/workspace">{() => <ProtectedRoute component={WorkspaceSettingsPage} />}</Route>
      <Route path="/crm/companies/:id">{() => <ProtectedRoute component={CompaniesPage} />}</Route>
      <Route path="/crm/companies">{() => <ProtectedRoute component={CompaniesPage} />}</Route>
      <Route path="/crm/contacts/:id">{() => <ProtectedRoute component={ContactsPage} />}</Route>
      <Route path="/crm/contacts">{() => <ProtectedRoute component={ContactsPage} />}</Route>
      <Route path="/crm/deals/:id">{() => <ProtectedRoute component={DealsPage} />}</Route>
      <Route path="/crm/deals">{() => <ProtectedRoute component={DealsPage} />}</Route>
      <Route path="/crm/campaigns">{() => <ProtectedRoute component={CampaignsPage} />}</Route>
      <Route path="/crm/activities">{() => <ProtectedRoute component={ActivitiesPage} />}</Route>
      <Route path="/crm/segments">{() => <ProtectedRoute component={SegmentsPage} />}</Route>
      <Route path="/crm/pipelines">{() => <ProtectedRoute component={PipelinesPage} />}</Route>
      <Route path="/crm/support-tickets">{() => <ProtectedRoute component={SupportTicketsPage} />}</Route>
      <Route path="/crm/customer-health">{() => <ProtectedRoute component={CustomerHealthPage} />}</Route>
      <Route path="/crm/workflows">{() => <ProtectedRoute component={WorkflowsPage} />}</Route>
      <Route path="/crm/sequences">{() => <ProtectedRoute component={SequencesPage} />}</Route>
      <Route path="/crm/templates">{() => <ProtectedRoute component={TemplatesPage} />}</Route>
      <Route path="/crm/products">{() => <ProtectedRoute component={ProductsPage} />}</Route>
      <Route path="/crm/quotes">{() => <ProtectedRoute component={QuotesPage} />}</Route>
      <Route path="/crm/forecasting">{() => <ProtectedRoute component={ForecastingPage} />}</Route>
      <Route path="/crm/lead-scoring">{() => <ProtectedRoute component={LeadScoringPage} />}</Route>
      <Route path="/crm/tasks">{() => <ProtectedRoute component={TasksPage} />}</Route>
      <Route path="/crm/lists">{() => <ProtectedRoute component={ListsPage} />}</Route>
      <Route path="/crm/analytics">{() => <ProtectedRoute component={AnalyticsDashboardPage} />}</Route>
      <Route path="/crm/leads">{() => <ProtectedRoute component={LeadsInboxPage} />}</Route>
      <Route path="/crm/calendar">{() => <ProtectedRoute component={CalendarPage} />}</Route>
      <Route path="/crm/goals">{() => <ProtectedRoute component={GoalsPage} />}</Route>
      <Route path="/crm/reports">{() => <ProtectedRoute component={ReportsPage} />}</Route>
      <Route path="/crm/signup-forms">{() => <ProtectedRoute component={SignupFormsPage} />}</Route>
      <Route path="/crm/ecommerce">{() => <ProtectedRoute component={EcommercePage} />}</Route>
      <Route path="/crm/landing-pages">{() => <ProtectedRoute component={LandingPagesPage} />}</Route>
      <Route path="/crm/journeys">{() => <ProtectedRoute component={JourneysPage} />}</Route>
      <Route path="/crm/tags">{() => <ProtectedRoute component={TagsPage} />}</Route>
      <Route path="/crm/cold-calling">{() => <ProtectedRoute component={ColdCallingPage} />}</Route>
      <Route path="/crm/meetings">{() => <ProtectedRoute component={MeetingsPage} />}</Route>
      <Route path="/crm/webhooks">{() => <ProtectedRoute component={WebhooksPage} />}</Route>
      <Route path="/crm/enrichment-queue">{() => <ProtectedRoute component={EnrichmentQueuePage} />}</Route>
      <Route path="/crm/suppression">{() => <ProtectedRoute component={SuppressionPage} />}</Route>
      <Route path="/crm/email-log">{() => <ProtectedRoute component={EmailLogPage} />}</Route>
      <Route path="/crm/sync-conflicts">{() => <ProtectedRoute component={SyncConflictsPage} />}</Route>
      <Route path="/crm/engagement">{() => <ProtectedRoute component={EngagementPage} />}</Route>
      <Route path="/crm/data-quality">{() => <ProtectedRoute component={DataQualityPage} />}</Route>
      <Route path="/crm/isp-config">{() => <ProtectedRoute component={IspConfigPage} />}</Route>
      <Route path="/playbook/product">{() => <ProtectedRoute component={ProductDefinitionPage} />}</Route>
      <Route path="/playbook/market">{() => <ProtectedRoute component={MarketDefinitionPage} />}</Route>
      <Route path="/playbook/pmf">{() => <ProtectedRoute component={PmfMatrixPage} />}</Route>
      <Route path="/playbook/market-sizing">{() => <ProtectedRoute component={MarketSizingPage} />}</Route>
      <Route path="/playbook/refinement">{() => <ProtectedRoute component={RefinementPage} />}</Route>
      <Route path="/playbook/raci">{() => <ProtectedRoute component={RaciPage} />}</Route>
      <Route path="/playbook/repository">{() => <ProtectedRoute component={RepositoryPage} />}</Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function AuthenticatedLayout() {
  const { user, isAuthenticated, isLoading, logout, refetch } = useAuth();
  const [location] = useLocation();
  const [showWelcome, setShowWelcome] = useState(false);
  const [welcomeChecked, setWelcomeChecked] = useState(false);

  useEffect(() => {
    if (user && !welcomeChecked) {
      setWelcomeChecked(true);
      const progress = user.onboardingProgress;
      if (progress === null || progress === undefined || progress === 0) {
        setShowWelcome(true);
      }
    }
  }, [user, welcomeChecked]);

  const handleWelcomeClose = async (startTour: boolean) => {
    setShowWelcome(false);
    try {
      await fetch("/api/auth/me/onboarding", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ progress: startTour ? 10 : 50 }),
      });
      refetch();
    } catch {}
  };

  if (location === "/auth") return <AppRouter />;

  if (location === "/") return <LandingPage />;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <Loader2 className="h-10 w-10 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!isAuthenticated) return <AppRouter />;

  const style = {
    "--sidebar-width": "14rem",
    "--sidebar-width-icon": "3rem",
  };

  const initials = user?.displayName
    ? user.displayName.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)
    : user?.email?.[0]?.toUpperCase() || "?";

  const showChecklist = user && (user.onboardingProgress === null || user.onboardingProgress === undefined || user.onboardingProgress < 100);

  return (
    <TourProvider>
      <SidebarProvider style={style as React.CSSProperties}>
        <div className="flex h-screen w-full">
          <AppSidebar />
          <div className="flex flex-col flex-1 min-w-0">
            <header className="flex items-center h-10 px-2 border-b border-border gap-2 flex-shrink-0">
              <SidebarTrigger data-testid="button-sidebar-toggle" />
              <span className="text-xs text-muted-foreground">Juice</span>
              <div className="ml-auto flex items-center gap-2">
                <Avatar className="h-6 w-6" data-testid="avatar-user">
                  <AvatarImage src={user?.avatarUrl || undefined} />
                  <AvatarFallback className="text-[10px]">{initials}</AvatarFallback>
                </Avatar>
                <span className="text-xs text-muted-foreground hidden sm:inline" data-testid="text-user-name">
                  {user?.displayName || user?.email}
                </span>
                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={logout} data-testid="button-logout" title="Log out" aria-label="Log out">
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </div>
            </header>
            <main className="flex-1 overflow-hidden">
              <AppRouter />
            </main>
          </div>
        </div>
      </SidebarProvider>
      <WelcomeDialog open={showWelcome} onClose={handleWelcomeClose} />
      <TourOverlay />
      {showChecklist && <OnboardingChecklist onUpdateProgress={async (progress) => {
        try {
          await fetch("/api/auth/me/onboarding", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ progress }),
          });
          refetch();
        } catch {}
      }} />}
    </TourProvider>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <BrandProvider>
          <AuthProvider>
            <AuthenticatedLayout />
            <Toaster />
          </AuthProvider>
        </BrandProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
