import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { UserPlus, Shield, Users, Crown, Eye, Trash2, Mail, Loader2, Clock } from "lucide-react";

interface WorkspaceMember {
  id: number;
  workspaceId: number;
  userId: string;
  role: string;
  status: string;
  createdAt: string;
  user: { id: string; email: string; displayName: string | null; avatarUrl: string | null } | null;
}

interface WorkspaceInvite {
  id: number;
  workspaceId: number;
  email: string;
  role: string;
  token: string;
  expiresAt: string;
  acceptedAt: string | null;
  createdAt: string;
}

function roleIcon(role: string) {
  switch (role) {
    case "admin": return <Crown className="h-3 w-3" />;
    case "member": return <Users className="h-3 w-3" />;
    case "guest": return <Eye className="h-3 w-3" />;
    default: return <Shield className="h-3 w-3" />;
  }
}

function roleBadgeVariant(role: string): "default" | "secondary" | "outline" {
  switch (role) {
    case "admin": return "default";
    case "member": return "secondary";
    default: return "outline";
  }
}

export default function WorkspaceSettingsPage() {
  const { user, currentWorkspace, refetch: refetchAuth } = useAuth();
  const { toast } = useToast();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("member");
  const [workspaceName, setWorkspaceName] = useState("");

  const wsId = currentWorkspace?.workspace.id;
  const isAdmin = currentWorkspace?.role === "admin";

  const membersQuery = useQuery<WorkspaceMember[]>({
    queryKey: ["/api/workspaces", wsId, "members"],
    queryFn: async () => {
      const res = await fetch(`/api/workspaces/${wsId}/members`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load members");
      return res.json();
    },
    enabled: !!wsId,
  });

  const invitesQuery = useQuery<WorkspaceInvite[]>({
    queryKey: ["/api/workspaces", wsId, "invites"],
    queryFn: async () => {
      const res = await fetch(`/api/workspaces/${wsId}/invites`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load invites");
      return res.json();
    },
    enabled: !!wsId && isAdmin,
  });

  const inviteMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/workspaces/${wsId}/invite`, { email: inviteEmail, role: inviteRole });
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Invite sent" });
      setInviteOpen(false);
      setInviteEmail("");
      setInviteRole("member");
      queryClient.invalidateQueries({ queryKey: ["/api/workspaces", wsId, "invites"] });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const updateRoleMutation = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: string }) => {
      await apiRequest("PATCH", `/api/workspaces/${wsId}/members/${userId}`, { role });
    },
    onSuccess: () => {
      toast({ title: "Role updated" });
      queryClient.invalidateQueries({ queryKey: ["/api/workspaces", wsId, "members"] });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const removeMemberMutation = useMutation({
    mutationFn: async (userId: string) => {
      await apiRequest("DELETE", `/api/workspaces/${wsId}/members/${userId}`);
    },
    onSuccess: () => {
      toast({ title: "Member removed" });
      queryClient.invalidateQueries({ queryKey: ["/api/workspaces", wsId, "members"] });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const updateWorkspaceMutation = useMutation({
    mutationFn: async (name: string) => {
      await apiRequest("PATCH", `/api/workspaces/${wsId}`, { name });
    },
    onSuccess: () => {
      toast({ title: "Workspace updated" });
      refetchAuth();
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  if (!wsId) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        No workspace found
      </div>
    );
  }

  const members = membersQuery.data || [];
  const invites = (invitesQuery.data || []).filter(i => !i.acceptedAt);

  return (
    <div className="h-full overflow-auto p-6 max-w-4xl mx-auto space-y-6" data-testid="workspace-settings-page">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-workspace-title">Workspace Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage your workspace, members, and roles
        </p>
      </div>

      <Tabs defaultValue="members">
        <TabsList data-testid="tabs-workspace-settings">
          <TabsTrigger value="general" data-testid="tab-general">General</TabsTrigger>
          <TabsTrigger value="members" data-testid="tab-members">Members ({members.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="space-y-4 mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Workspace Info</CardTitle>
              <CardDescription>Update your workspace name and settings</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Name</Label>
                <div className="flex gap-2">
                  <Input
                    defaultValue={currentWorkspace?.workspace.name}
                    onChange={(e) => setWorkspaceName(e.target.value)}
                    disabled={!isAdmin}
                    data-testid="input-workspace-name"
                  />
                  {isAdmin && (
                    <Button
                      onClick={() => workspaceName && updateWorkspaceMutation.mutate(workspaceName)}
                      disabled={!workspaceName || updateWorkspaceMutation.isPending}
                      data-testid="button-save-workspace"
                    >
                      Save
                    </Button>
                  )}
                </div>
              </div>
              <div className="space-y-2">
                <Label>Slug</Label>
                <Input value={currentWorkspace?.workspace.slug} disabled data-testid="input-workspace-slug" />
              </div>
              <div className="space-y-2">
                <Label>Your Role</Label>
                <Badge variant={roleBadgeVariant(currentWorkspace?.role || "member")} className="gap-1" data-testid="badge-user-role">
                  {roleIcon(currentWorkspace?.role || "member")}
                  {currentWorkspace?.role}
                </Badge>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>My Account</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-center gap-3">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={user?.avatarUrl || undefined} />
                  <AvatarFallback>{user?.displayName?.[0]?.toUpperCase() || "?"}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-sm font-medium" data-testid="text-account-name">{user?.displayName}</p>
                  <p className="text-xs text-muted-foreground" data-testid="text-account-email">{user?.email}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="members" className="space-y-4 mt-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Members</CardTitle>
                <CardDescription>{members.length} member{members.length !== 1 ? "s" : ""} in this workspace</CardDescription>
              </div>
              {isAdmin && (
                <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm" className="gap-1" data-testid="button-invite-member">
                      <UserPlus className="h-4 w-4" />
                      Invite
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Invite a Member</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="invite-email">Email</Label>
                        <Input
                          id="invite-email"
                          type="email"
                          placeholder="colleague@example.com"
                          value={inviteEmail}
                          onChange={(e) => setInviteEmail(e.target.value)}
                          data-testid="input-invite-email"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Role</Label>
                        <Select value={inviteRole} onValueChange={setInviteRole}>
                          <SelectTrigger data-testid="select-invite-role">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="admin">Admin</SelectItem>
                            <SelectItem value="member">Member</SelectItem>
                            <SelectItem value="guest">Guest</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <Button
                        className="w-full"
                        onClick={() => inviteMutation.mutate()}
                        disabled={!inviteEmail || inviteMutation.isPending}
                        data-testid="button-send-invite"
                      >
                        {inviteMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Mail className="h-4 w-4 mr-2" />}
                        Send Invite
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              )}
            </CardHeader>
            <CardContent>
              {membersQuery.isLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : (
                <div className="space-y-2">
                  {members.map((m) => {
                    const memberInitials = m.user?.displayName
                      ? m.user.displayName.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)
                      : m.user?.email?.[0]?.toUpperCase() || "?";
                    return (
                      <div key={m.id} className="flex items-center justify-between py-2 px-3 rounded-md hover:bg-muted/50" data-testid={`member-row-${m.userId}`}>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={m.user?.avatarUrl || undefined} />
                            <AvatarFallback className="text-xs">{memberInitials}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="text-sm font-medium">{m.user?.displayName || m.user?.email || "Unknown"}</p>
                            <p className="text-xs text-muted-foreground">{m.user?.email}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {isAdmin && m.userId !== user?.id ? (
                            <>
                              <Select
                                value={m.role}
                                onValueChange={(role) => updateRoleMutation.mutate({ userId: m.userId, role })}
                              >
                                <SelectTrigger className="h-7 w-24 text-xs" data-testid={`select-role-${m.userId}`}>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="admin">Admin</SelectItem>
                                  <SelectItem value="member">Member</SelectItem>
                                  <SelectItem value="guest">Guest</SelectItem>
                                </SelectContent>
                              </Select>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-destructive"
                                onClick={() => removeMemberMutation.mutate(m.userId)}
                                data-testid={`button-remove-${m.userId}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </>
                          ) : (
                            <Badge variant={roleBadgeVariant(m.role)} className="gap-1">
                              {roleIcon(m.role)}
                              {m.role}
                            </Badge>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {isAdmin && invites.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Pending Invites</CardTitle>
                <CardDescription>{invites.length} pending invitation{invites.length !== 1 ? "s" : ""}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {invites.map((inv) => (
                    <div key={inv.id} className="flex items-center justify-between py-2 px-3 rounded-md bg-muted/30" data-testid={`invite-row-${inv.id}`}>
                      <div className="flex items-center gap-3">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-sm">{inv.email}</p>
                          <p className="text-xs text-muted-foreground">
                            Expires {new Date(inv.expiresAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <Badge variant={roleBadgeVariant(inv.role)} className="gap-1">
                        {roleIcon(inv.role)}
                        {inv.role}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
