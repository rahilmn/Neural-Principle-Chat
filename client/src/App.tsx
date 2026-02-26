import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import NotFound from "@/pages/not-found";
import Workbench from "@/pages/Workbench";
import GraphExplorer from "@/pages/GraphExplorer";
import OntologyPage from "@/pages/OntologyPage";
import SettingsPage from "@/pages/SettingsPage";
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

function Router() {
  return (
    <Switch>
      <Route path="/" component={Workbench} />
      <Route path="/graph" component={GraphExplorer} />
      <Route path="/ontology" component={OntologyPage} />
      <Route path="/rss" component={RssNewsFeed} />
      <Route path="/settings" component={SettingsPage} />
      <Route path="/crm/companies/:id" component={CompaniesPage} />
      <Route path="/crm/companies" component={CompaniesPage} />
      <Route path="/crm/contacts/:id" component={ContactsPage} />
      <Route path="/crm/contacts" component={ContactsPage} />
      <Route path="/crm/deals/:id" component={DealsPage} />
      <Route path="/crm/deals" component={DealsPage} />
      <Route path="/crm/campaigns" component={CampaignsPage} />
      <Route path="/crm/activities" component={ActivitiesPage} />
      <Route path="/crm/segments" component={SegmentsPage} />
      <Route path="/crm/pipelines" component={PipelinesPage} />
      <Route path="/crm/support-tickets" component={SupportTicketsPage} />
      <Route path="/crm/customer-health" component={CustomerHealthPage} />
      <Route path="/crm/workflows" component={WorkflowsPage} />
      <Route path="/crm/sequences" component={SequencesPage} />
      <Route path="/crm/templates" component={TemplatesPage} />
      <Route path="/crm/products" component={ProductsPage} />
      <Route path="/crm/quotes" component={QuotesPage} />
      <Route path="/crm/forecasting" component={ForecastingPage} />
      <Route path="/crm/lead-scoring" component={LeadScoringPage} />
      <Route path="/crm/tasks" component={TasksPage} />
      <Route path="/crm/lists" component={ListsPage} />
      <Route path="/crm/analytics" component={AnalyticsDashboardPage} />
      <Route path="/crm/leads" component={LeadsInboxPage} />
      <Route path="/crm/calendar" component={CalendarPage} />
      <Route path="/crm/goals" component={GoalsPage} />
      <Route path="/crm/reports" component={ReportsPage} />
      <Route path="/crm/signup-forms" component={SignupFormsPage} />
      <Route path="/crm/ecommerce" component={EcommercePage} />
      <Route path="/crm/landing-pages" component={LandingPagesPage} />
      <Route path="/crm/journeys" component={JourneysPage} />
      <Route path="/crm/tags" component={TagsPage} />
      <Route path="/crm/cold-calling" component={ColdCallingPage} />
      <Route path="/crm/meetings" component={MeetingsPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  const style = {
    "--sidebar-width": "14rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <SidebarProvider style={style as React.CSSProperties}>
          <div className="flex h-screen w-full">
            <AppSidebar />
            <div className="flex flex-col flex-1 min-w-0">
              <header className="flex items-center h-10 px-2 border-b border-border gap-2 flex-shrink-0">
                <SidebarTrigger data-testid="button-sidebar-toggle" />
                <span className="text-xs text-muted-foreground">Powerweave Ontology Workbench</span>
              </header>
              <main className="flex-1 overflow-hidden">
                <Router />
              </main>
            </div>
          </div>
        </SidebarProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
