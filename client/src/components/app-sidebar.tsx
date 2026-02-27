import { useState } from "react";
import { useLocation, Link } from "wouter";
import JuiceLogo from "@/components/JuiceLogo";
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
  ChevronRight,
  Lightbulb,
  Crosshair,
  LayoutGrid,
  PieChart,
  Database,
  Layers,
  Pencil,
  Rocket,
  RefreshCw,
  Shield,
  ShieldOff,
  FolderOpen,
  Activity,
  Server,
  type LucideIcon,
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
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
  SidebarHeader,
} from "@/components/ui/sidebar";
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from "@/components/ui/collapsible";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useBrand } from "@/lib/brand-context";

interface NavItem {
  title: string;
  url: string;
  icon: LucideIcon;
}

interface NavSubGroup {
  label: string;
  icon: LucideIcon;
  items: NavItem[];
}

const foundationItems: NavItem[] = [
  { title: "Product Definition", url: "/playbook/product", icon: Lightbulb },
  { title: "Market Definition", url: "/playbook/market", icon: Crosshair },
  { title: "PMF Matrix", url: "/playbook/pmf", icon: LayoutGrid },
  { title: "Market Sizing", url: "/playbook/market-sizing", icon: PieChart },
];

const executionSubGroups: NavSubGroup[] = [
  {
    label: "Databases",
    icon: Database,
    items: [
      { title: "Companies", url: "/crm/companies", icon: Building2 },
      { title: "Contacts", url: "/crm/contacts", icon: Users },
      { title: "Leads", url: "/crm/leads", icon: Inbox },
      { title: "Lists", url: "/crm/lists", icon: List },
      { title: "E-commerce", url: "/crm/ecommerce", icon: ShoppingCart },
    ],
  },
  {
    label: "Segmentation",
    icon: Filter,
    items: [
      { title: "Segments", url: "/crm/segments", icon: Filter },
      { title: "Lead Scoring", url: "/crm/lead-scoring", icon: Target },
      { title: "Tags", url: "/crm/tags", icon: Tags },
    ],
  },
  {
    label: "Content & Messaging",
    icon: Pencil,
    items: [
      { title: "Templates", url: "/crm/templates", icon: FileText },
      { title: "Sequences", url: "/crm/sequences", icon: ListTodo },
      { title: "Landing Pages", url: "/crm/landing-pages", icon: Globe },
      { title: "Signup Forms", url: "/crm/signup-forms", icon: FormInput },
    ],
  },
  {
    label: "Campaigns",
    icon: Rocket,
    items: [
      { title: "Campaigns", url: "/crm/campaigns", icon: Megaphone },
      { title: "Workflows", url: "/crm/workflows", icon: Workflow },
      { title: "Journeys", url: "/crm/journeys", icon: Route },
    ],
  },
  {
    label: "Sales Operations",
    icon: Handshake,
    items: [
      { title: "Cold Calling", url: "/crm/cold-calling", icon: Phone },
      { title: "Meetings", url: "/crm/meetings", icon: Video },
      { title: "Deals", url: "/crm/deals", icon: Handshake },
      { title: "Pipelines", url: "/crm/pipelines", icon: GitBranch },
      { title: "Quotes", url: "/crm/quotes", icon: Receipt },
      { title: "Products", url: "/crm/products", icon: Package },
      { title: "Activities", url: "/crm/activities", icon: CalendarDays },
      { title: "Email Log", url: "/crm/email-log", icon: FileText },
      { title: "Calendar", url: "/crm/calendar", icon: Calendar },
      { title: "Tasks", url: "/crm/tasks", icon: CheckSquare },
      { title: "Forecasting", url: "/crm/forecasting", icon: TrendingUp },
      { title: "Suppression Lists", url: "/crm/suppression", icon: ShieldOff },
      { title: "Sync Conflicts", url: "/crm/sync-conflicts", icon: RefreshCw },
      { title: "ISP Config", url: "/crm/isp-config", icon: Server },
    ],
  },
  {
    label: "Analytics & Refinement",
    icon: BarChart3,
    items: [
      { title: "Dashboard", url: "/crm/analytics", icon: BarChart3 },
      { title: "Reports", url: "/crm/reports", icon: FileBarChart },
      { title: "Goals", url: "/crm/goals", icon: Goal },
      { title: "Refinement Loop", url: "/playbook/refinement", icon: RefreshCw },
      { title: "Enrichment Queue", url: "/crm/enrichment-queue", icon: Layers },
      { title: "Engagement", url: "/crm/engagement", icon: Activity },
      { title: "Data Quality", url: "/crm/data-quality", icon: BarChart3 },
    ],
  },
];

const intelligenceItems: NavItem[] = [
  { title: "Workbench", url: "/workbench", icon: Brain },
  { title: "Graph Explorer", url: "/graph", icon: Network },
  { title: "Ontology", url: "/ontology", icon: BookOpen },
  { title: "News Feed", url: "/rss", icon: Rss },
];

const governanceItems: NavItem[] = [
  { title: "RACI & AI Workload", url: "/playbook/raci", icon: Shield },
  { title: "Repository", url: "/playbook/repository", icon: FolderOpen },
  { title: "Support Tickets", url: "/crm/support-tickets", icon: LifeBuoy },
  { title: "Customer Health", url: "/crm/customer-health", icon: HeartPulse },
  { title: "Webhooks", url: "/crm/webhooks", icon: Webhook },
  { title: "Settings", url: "/settings", icon: Settings },
  { title: "Workspace", url: "/settings/workspace", icon: UsersRound },
];

function SubGroupCollapsible({
  subGroup,
  isActive,
}: {
  subGroup: NavSubGroup;
  isActive: (url: string) => boolean;
}) {
  const hasActiveChild = subGroup.items.some((item) => isActive(item.url));
  const [manualToggle, setManualToggle] = useState<boolean | null>(null);
  const open = manualToggle !== null ? manualToggle : hasActiveChild;

  return (
    <Collapsible open={open} onOpenChange={setManualToggle}>
      <SidebarMenuItem>
        <CollapsibleTrigger asChild>
          <SidebarMenuButton
            className="w-full justify-between text-xs font-medium text-muted-foreground"
            data-testid={`nav-subgroup-${subGroup.label.toLowerCase().replace(/\s+/g, "-")}`}
          >
            <span className="flex items-center gap-2">
              <subGroup.icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{subGroup.label}</span>
            </span>
            <ChevronRight
              className={`h-3 w-3 transition-transform duration-200 ${open ? "rotate-90" : ""}`}
              aria-hidden="true"
            />
          </SidebarMenuButton>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <SidebarMenuSub>
            {subGroup.items.map((item) => (
              <SidebarMenuSubItem key={item.title}>
                <SidebarMenuSubButton
                  asChild
                  data-active={isActive(item.url)}
                  className={isActive(item.url) ? "sidebar-active-accent" : ""}
                  data-testid={`nav-${item.title.toLowerCase().replace(/\s+/g, "-")}`}
                >
                  <Link href={item.url}>
                    <item.icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{item.title}</span>
                  </Link>
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            ))}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  );
}

export function AppSidebar() {
  const [location] = useLocation();
  const { brands, activeBrand, setActiveBrand } = useBrand();

  const isActive = (url: string) => {
    if (url === "/") return location === "/";
    return location === url || location.startsWith(url + "/");
  };

  const renderItems = (items: NavItem[]) =>
    items.map((item) => {
      const active = isActive(item.url);
      return (
        <SidebarMenuItem key={item.title}>
          <SidebarMenuButton
            asChild
            tooltip={item.title}
            data-active={active}
            className={active ? "sidebar-active-accent" : ""}
            data-testid={`nav-${item.title.toLowerCase().replace(/\s+/g, "-")}`}
          >
            <Link href={item.url}>
              <item.icon className="h-4 w-4" aria-hidden="true" />
              <span>{item.title}</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
      );
    });

  return (
    <Sidebar collapsible="icon" role="navigation" aria-label="Main navigation">
      <SidebarHeader className="p-3 border-b border-sidebar-border space-y-2">
        <div className="flex items-center gap-2">
          <JuiceLogo size={28} />

          <div className="overflow-hidden">
            <p className="text-sm font-semibold leading-none truncate" data-testid="text-app-name">Juice</p>
            <p className="text-[10px] text-muted-foreground leading-tight mt-0.5 truncate">Intelligent CRM</p>
          </div>
        </div>
        <div className="group-data-[collapsible=icon]:hidden" data-tour-step="brand-selector">
          <Select
            value={activeBrand.id}
            onValueChange={(val) => {
              const brand = brands.find((b) => b.id === val);
              if (brand) setActiveBrand(brand);
            }}
          >
            <SelectTrigger
              className="h-7 text-xs w-full"
              data-testid="select-brand"
            >
              <SelectValue placeholder="Select brand" />
            </SelectTrigger>
            <SelectContent>
              {brands.map((b) => (
                <SelectItem key={b.id} value={b.id} data-testid={`brand-option-${b.id}`}>
                  <span className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: b.color }}
                    />
                    {b.name}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup data-tour-step="part-foundation">
          <SidebarGroupLabel className="text-[10px] uppercase tracking-wider text-muted-foreground/60 font-[var(--font-serif)]">
            I — Foundation
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {renderItems(foundationItems)}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup data-tour-step="part-execution">
          <SidebarGroupLabel className="text-[10px] uppercase tracking-wider text-muted-foreground/60 font-[var(--font-serif)]">
            II — Execution
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {executionSubGroups.map((sg) => (
                <SubGroupCollapsible
                  key={sg.label}
                  subGroup={sg}
                  isActive={isActive}
                />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup data-tour-step="part-intelligence">
          <SidebarGroupLabel className="text-[10px] uppercase tracking-wider text-muted-foreground/60 font-[var(--font-serif)]">
            III — Intelligence
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {renderItems(intelligenceItems)}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup data-tour-step="part-governance">
          <SidebarGroupLabel className="text-[10px] uppercase tracking-wider text-muted-foreground/60 font-[var(--font-serif)]">
            IV — Governance
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {renderItems(governanceItems)}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
