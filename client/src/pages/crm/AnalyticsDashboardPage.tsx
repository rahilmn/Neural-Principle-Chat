import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Mail,
  Phone,
  BarChart3,
  Users,
  TrendingUp,
  ArrowRight,
  Zap,
} from "lucide-react";

function FunnelBar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div className="flex items-center gap-3">
      <span className="text-sm w-20 text-right text-muted-foreground">{label}</span>
      <div className="flex-1 h-8 bg-muted rounded overflow-hidden">
        <div
          className={`h-full ${color} rounded flex items-center px-2 text-xs text-white font-medium transition-all`}
          style={{ width: `${Math.max(pct, 2)}%` }}
        >
          {value}
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, description }: { title: string; value: string | number; icon: any; description?: string }) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
            <Icon className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="text-2xl font-bold" data-testid={`stat-${title.toLowerCase().replace(/\s/g, "-")}`}>{value}</p>
            <p className="text-xs text-muted-foreground">{title}</p>
            {description && <p className="text-xs text-muted-foreground mt-0.5">{description}</p>}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function AnalyticsDashboardPage() {
  const [tab, setTab] = useState("overview");

  const { data: emailFunnel } = useQuery<any>({
    queryKey: ["/api/analytics/email-funnel"],
  });

  const { data: callFunnel } = useQuery<any>({
    queryKey: ["/api/analytics/call-funnel"],
  });

  const { data: activitySummary } = useQuery<any>({
    queryKey: ["/api/analytics/activity-summary"],
  });

  const { data: repLeaderboard = [] } = useQuery<any[]>({
    queryKey: ["/api/analytics/rep-leaderboard"],
  });

  const { data: sequencePerf = [] } = useQuery<any[]>({
    queryKey: ["/api/analytics/sequence-performance"],
  });

  const { data: pipelineSummary } = useQuery<any>({
    queryKey: ["/api/analytics/pipeline-summary"],
  });

  const ef = emailFunnel || { sent: 0, opened: 0, clicked: 0, replied: 0, bounced: 0 };
  const cf = callFunnel || { total: 0, connected: 0, noAnswer: 0, voicemail: 0, busy: 0 };
  const as2 = activitySummary || { total: 0, byType: {} };
  const ps = pipelineSummary || { totalDeals: 0, byStage: {} };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-analytics-title">Analytics Dashboard</h1>
        <p className="text-muted-foreground text-sm">Sales intelligence and performance metrics</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard title="Total Activities" value={as2.total} icon={Zap} />
        <StatCard title="Emails Sent" value={ef.sent} icon={Mail} />
        <StatCard title="Calls Made" value={cf.total} icon={Phone} />
        <StatCard title="Total Deals" value={ps.totalDeals} icon={TrendingUp} />
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="overview" data-testid="tab-overview">Overview</TabsTrigger>
          <TabsTrigger value="email" data-testid="tab-email">Email Funnel</TabsTrigger>
          <TabsTrigger value="calls" data-testid="tab-calls">Call Funnel</TabsTrigger>
          <TabsTrigger value="pipeline" data-testid="tab-pipeline">Pipeline</TabsTrigger>
          <TabsTrigger value="sequences" data-testid="tab-sequences">Sequences</TabsTrigger>
          <TabsTrigger value="leaderboard" data-testid="tab-leaderboard">Leaderboard</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4 mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader><CardTitle className="text-base flex items-center gap-2"><Mail className="h-4 w-4" /> Email Performance</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                <FunnelBar label="Sent" value={ef.sent} max={ef.sent} color="bg-blue-500" />
                <FunnelBar label="Opened" value={ef.opened} max={ef.sent} color="bg-green-500" />
                <FunnelBar label="Clicked" value={ef.clicked} max={ef.sent} color="bg-yellow-500" />
                <FunnelBar label="Replied" value={ef.replied} max={ef.sent} color="bg-purple-500" />
                <FunnelBar label="Bounced" value={ef.bounced} max={ef.sent} color="bg-red-500" />
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-base flex items-center gap-2"><Phone className="h-4 w-4" /> Call Performance</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                <FunnelBar label="Dialed" value={cf.total} max={cf.total} color="bg-blue-500" />
                <FunnelBar label="Connected" value={cf.connected} max={cf.total} color="bg-green-500" />
                <FunnelBar label="No Answer" value={cf.noAnswer} max={cf.total} color="bg-yellow-500" />
                <FunnelBar label="Voicemail" value={cf.voicemail} max={cf.total} color="bg-orange-500" />
                <FunnelBar label="Busy" value={cf.busy} max={cf.total} color="bg-red-500" />
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader><CardTitle className="text-base flex items-center gap-2"><BarChart3 className="h-4 w-4" /> Activity Breakdown</CardTitle></CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {Object.entries(as2.byType as Record<string, number>).map(([type, count]) => (
                  <Badge key={type} variant="secondary" className="text-sm" data-testid={`badge-activity-${type}`}>
                    {type}: {count}
                  </Badge>
                ))}
                {Object.keys(as2.byType).length === 0 && (
                  <p className="text-sm text-muted-foreground">No activities recorded</p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="email" className="mt-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Email Funnel</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <FunnelBar label="Sent" value={ef.sent} max={ef.sent} color="bg-blue-500" />
              <div className="flex items-center justify-center"><ArrowRight className="h-4 w-4 text-muted-foreground" /></div>
              <FunnelBar label="Opened" value={ef.opened} max={ef.sent} color="bg-green-500" />
              <div className="flex items-center justify-center"><ArrowRight className="h-4 w-4 text-muted-foreground" /></div>
              <FunnelBar label="Clicked" value={ef.clicked} max={ef.sent} color="bg-yellow-500" />
              <div className="flex items-center justify-center"><ArrowRight className="h-4 w-4 text-muted-foreground" /></div>
              <FunnelBar label="Replied" value={ef.replied} max={ef.sent} color="bg-purple-500" />
              <div className="mt-4 text-sm text-muted-foreground">
                <p>Open Rate: {ef.sent > 0 ? ((ef.opened / ef.sent) * 100).toFixed(1) : 0}%</p>
                <p>Click Rate: {ef.sent > 0 ? ((ef.clicked / ef.sent) * 100).toFixed(1) : 0}%</p>
                <p>Reply Rate: {ef.sent > 0 ? ((ef.replied / ef.sent) * 100).toFixed(1) : 0}%</p>
                <p>Bounce Rate: {ef.sent > 0 ? ((ef.bounced / ef.sent) * 100).toFixed(1) : 0}%</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="calls" className="mt-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Call Funnel</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <FunnelBar label="Dialed" value={cf.total} max={cf.total} color="bg-blue-500" />
              <FunnelBar label="Connected" value={cf.connected} max={cf.total} color="bg-green-500" />
              <FunnelBar label="No Answer" value={cf.noAnswer} max={cf.total} color="bg-yellow-500" />
              <FunnelBar label="Voicemail" value={cf.voicemail} max={cf.total} color="bg-orange-500" />
              <FunnelBar label="Busy" value={cf.busy} max={cf.total} color="bg-red-500" />
              <div className="mt-4 text-sm text-muted-foreground">
                <p>Connect Rate: {cf.total > 0 ? ((cf.connected / cf.total) * 100).toFixed(1) : 0}%</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="pipeline" className="mt-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Pipeline Summary</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-3">
                {Object.entries(ps.byStage as Record<string, { count: number; totalValue: number }>).map(([stage, data]) => (
                  <div key={stage} className="flex items-center justify-between p-3 rounded bg-muted" data-testid={`pipeline-stage-${stage}`}>
                    <div>
                      <p className="font-medium capitalize">{stage.replace(/_/g, " ")}</p>
                      <p className="text-xs text-muted-foreground">{data.count} deals</p>
                    </div>
                    <Badge variant="secondary">${(data.totalValue || 0).toLocaleString()}</Badge>
                  </div>
                ))}
                {Object.keys(ps.byStage).length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-4">No deals in pipeline</p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sequences" className="mt-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Sequence Performance</CardTitle></CardHeader>
            <CardContent>
              {sequencePerf.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">No sequence data</p>
              ) : (
                <div className="space-y-3">
                  {sequencePerf.map((s: any) => (
                    <div key={s.campaignId} className="flex items-center justify-between p-3 rounded bg-muted" data-testid={`sequence-perf-${s.campaignId}`}>
                      <div>
                        <p className="font-medium">{s.name}</p>
                        <p className="text-xs text-muted-foreground">{s.enrolled} enrolled</p>
                      </div>
                      <div className="flex gap-2">
                        <Badge variant="secondary">Open: {(s.openRate * 100).toFixed(0)}%</Badge>
                        <Badge variant="outline">Reply: {(s.replyRate * 100).toFixed(0)}%</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="leaderboard" className="mt-4">
          <Card>
            <CardHeader><CardTitle className="text-base flex items-center gap-2"><Users className="h-4 w-4" /> Rep Leaderboard</CardTitle></CardHeader>
            <CardContent>
              {repLeaderboard.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">No activity data</p>
              ) : (
                <div className="space-y-2">
                  {repLeaderboard.map((rep: any, idx: number) => (
                    <div key={rep.repId} className="flex items-center justify-between p-3 rounded bg-muted" data-testid={`rep-${rep.repId}`}>
                      <div className="flex items-center gap-3">
                        <span className="text-lg font-bold text-muted-foreground w-6">#{idx + 1}</span>
                        <div>
                          <p className="font-medium">Rep #{rep.repId || "Unassigned"}</p>
                          <div className="flex gap-1 mt-1">
                            {Object.entries(rep.types as Record<string, number>).map(([type, count]) => (
                              <Badge key={type} variant="outline" className="text-xs">{type}: {count}</Badge>
                            ))}
                          </div>
                        </div>
                      </div>
                      <Badge variant="secondary">{rep.count} activities</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
