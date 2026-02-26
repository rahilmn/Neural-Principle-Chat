import { useLocation, Link } from "wouter";
import {
  Brain,
  Network,
  Building2,
  Users,
  UsersRound,
  Handshake,
  Megaphone,
  Settings,
  BookOpen,
  Rss,
  CalendarDays,
  Calendar,
  Filter,
  GitBranch,
  LifeBuoy,
  HeartPulse,
  Workflow,
  Mail,
  FileText,
  Package,
  Receipt,
  TrendingUp,
  Target,
  ListTodo,
  CheckSquare,
  List,
  BarChart3,
  Inbox,
  Goal,
  FileBarChart,
  FormInput,
  ShoppingCart,
  Globe,
  Route,
  Tags,
  Phone,
  Video,
  Webhook,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
} from "@/components/ui/sidebar";

const kgItems = [
  { title: "Workbench", url: "/", icon: Brain },
  { title: "Graph Explorer", url: "/graph", icon: Network },
  { title: "Ontology", url: "/ontology", icon: BookOpen },
  { title: "News Feed", url: "/rss", icon: Rss },
];

const salesItems = [
  { title: "Leads", url: "/crm/leads", icon: Inbox },
  { title: "Companies", url: "/crm/companies", icon: Building2 },
  { title: "Contacts", url: "/crm/contacts", icon: Users },
  { title: "Cold Calling", url: "/crm/cold-calling", icon: Phone },
  { title: "Meetings", url: "/crm/meetings", icon: Video },
  { title: "Deals", url: "/crm/deals", icon: Handshake },
  { title: "Activities", url: "/crm/activities", icon: CalendarDays },
  { title: "Calendar", url: "/crm/calendar", icon: Calendar },
  { title: "Tasks", url: "/crm/tasks", icon: CheckSquare },
  { title: "Lists", url: "/crm/lists", icon: List },
  { title: "Pipelines", url: "/crm/pipelines", icon: GitBranch },
  { title: "Quotes", url: "/crm/quotes", icon: Receipt },
  { title: "Products", url: "/crm/products", icon: Package },
  { title: "Forecasting", url: "/crm/forecasting", icon: TrendingUp },
  { title: "E-commerce", url: "/crm/ecommerce", icon: ShoppingCart },
];

const marketingItems = [
  { title: "Campaigns", url: "/crm/campaigns", icon: Megaphone },
  { title: "Sequences", url: "/crm/sequences", icon: ListTodo },
  { title: "Templates", url: "/crm/templates", icon: FileText },
  { title: "Segments", url: "/crm/segments", icon: Filter },
  { title: "Workflows", url: "/crm/workflows", icon: Workflow },
  { title: "Lead Scoring", url: "/crm/lead-scoring", icon: Target },
  { title: "Signup Forms", url: "/crm/signup-forms", icon: FormInput },
  { title: "Landing Pages", url: "/crm/landing-pages", icon: Globe },
  { title: "Journeys", url: "/crm/journeys", icon: Route },
  { title: "Tags", url: "/crm/tags", icon: Tags },
];

const analyticsItems = [
  { title: "Dashboard", url: "/crm/analytics", icon: BarChart3 },
  { title: "Goals", url: "/crm/goals", icon: Goal },
  { title: "Reports", url: "/crm/reports", icon: FileBarChart },
];

const serviceItems = [
  { title: "Support Tickets", url: "/crm/support-tickets", icon: LifeBuoy },
  { title: "Customer Health", url: "/crm/customer-health", icon: HeartPulse },
];

const integrationsItems = [
  { title: "Webhooks", url: "/crm/webhooks", icon: Webhook },
];

const systemItems = [
  { title: "Settings", url: "/settings", icon: Settings },
  { title: "Workspace", url: "/settings/workspace", icon: UsersRound },
];

export function AppSidebar() {
  const [location] = useLocation();

  const isActive = (url: string) =>
    location === url || location.startsWith(url + "/");

  const renderItems = (items: typeof kgItems) =>
    items.map((item) => (
      <SidebarMenuItem key={item.title}>
        <SidebarMenuButton
          asChild
          tooltip={item.title}
          data-active={isActive(item.url)}
          data-testid={`nav-${item.title.toLowerCase().replace(/\s+/g, "-")}`}
        >
          <Link href={item.url}>
            <item.icon className="h-4 w-4" />
            <span>{item.title}</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    ));

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="p-3 border-b border-sidebar-border">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 shrink-0 rounded-md bg-primary flex items-center justify-center">
            <Network className="h-4 w-4 text-primary-foreground" />
          </div>
          <div className="overflow-hidden">
            <p className="text-sm font-semibold leading-none truncate" data-testid="text-app-name">Powerweave</p>
            <p className="text-[10px] text-muted-foreground leading-tight mt-0.5 truncate">Unified Ontology</p>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Knowledge Graph</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {renderItems(kgItems)}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Sales</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {renderItems(salesItems)}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Marketing</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {renderItems(marketingItems)}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Analytics</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {renderItems(analyticsItems)}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Service</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {renderItems(serviceItems)}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Integrations</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {renderItems(integrationsItems)}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>System</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {renderItems(systemItems)}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
