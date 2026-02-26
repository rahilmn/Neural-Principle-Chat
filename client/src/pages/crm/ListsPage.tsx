import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormField, FormItem, FormControl, FormLabel } from "@/components/ui/form";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { List, Plus, Search, Users, Trash2, UserPlus, X } from "lucide-react";

const listFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  listType: z.string().default("static"),
});

type ListFormValues = z.infer<typeof listFormSchema>;

function CreateListDialog({ onCreated }: { onCreated: () => void }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);

  const form = useForm<ListFormValues>({
    resolver: zodResolver(listFormSchema),
    defaultValues: { name: "", description: "", listType: "static" },
  });

  const createMutation = useMutation({
    mutationFn: async (values: ListFormValues) => {
      await apiRequest("POST", "/api/contact-lists", values);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contact-lists"] });
      toast({ title: "List created" });
      form.reset();
      setOpen(false);
      onCreated();
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button data-testid="button-create-list"><Plus className="h-4 w-4 mr-1" />New List</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create Contact List</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit((v) => createMutation.mutate(v))} className="space-y-4">
            <FormField control={form.control} name="name" render={({ field }) => (
              <FormItem>
                <FormLabel>Name</FormLabel>
                <FormControl><Input {...field} data-testid="input-list-name" placeholder="List name" /></FormControl>
              </FormItem>
            )} />
            <FormField control={form.control} name="description" render={({ field }) => (
              <FormItem>
                <FormLabel>Description</FormLabel>
                <FormControl><Input {...field} data-testid="input-list-description" placeholder="Optional description" /></FormControl>
              </FormItem>
            )} />
            <FormField control={form.control} name="listType" render={({ field }) => (
              <FormItem>
                <FormLabel>Type</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger data-testid="select-list-type"><SelectValue /></SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="static">Static</SelectItem>
                    <SelectItem value="dynamic">Dynamic</SelectItem>
                  </SelectContent>
                </Select>
              </FormItem>
            )} />
            <Button type="submit" disabled={createMutation.isPending} data-testid="button-submit-list">
              Create List
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function ListDetailView({ listId, onClose }: { listId: number; onClose: () => void }) {
  const { toast } = useToast();

  const { data: list } = useQuery<any>({
    queryKey: ["/api/contact-lists", listId],
  });

  const { data: members = [] } = useQuery<any[]>({
    queryKey: ["/api/contact-lists", listId, "members"],
    queryFn: async () => {
      const res = await fetch(`/api/contact-lists/${listId}/members`);
      if (!res.ok) throw new Error("Failed to fetch members");
      return res.json();
    },
  });

  const { data: allContacts = [] } = useQuery<any[]>({
    queryKey: ["/api/contacts"],
  });

  const addMembersMutation = useMutation({
    mutationFn: async (contactIds: number[]) => {
      await apiRequest("POST", `/api/contact-lists/${listId}/members`, { contactIds });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contact-lists", listId, "members"] });
      queryClient.invalidateQueries({ queryKey: ["/api/contact-lists"] });
      toast({ title: "Contacts added" });
    },
  });

  const removeMemberMutation = useMutation({
    mutationFn: async (contactId: number) => {
      await apiRequest("DELETE", `/api/contact-lists/${listId}/members/${contactId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contact-lists", listId, "members"] });
      queryClient.invalidateQueries({ queryKey: ["/api/contact-lists"] });
      toast({ title: "Contact removed" });
    },
  });

  const memberIds = members.map((m: any) => m.id);
  const availableContacts = allContacts.filter(c => !memberIds.includes(c.id));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold" data-testid="text-list-name">{list?.name || "Loading..."}</h2>
          <p className="text-sm text-muted-foreground">{list?.description}</p>
        </div>
        <Button variant="ghost" size="sm" onClick={onClose} data-testid="button-close-detail">
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <Badge variant="secondary">{members.length} members</Badge>
        <Badge variant="outline">{list?.listType || "static"}</Badge>
      </div>

      {availableContacts.length > 0 && (
        <div>
          <Button
            variant="outline"
            size="sm"
            data-testid="button-add-all-contacts"
            onClick={() => addMembersMutation.mutate(availableContacts.slice(0, 10).map(c => c.id))}
            disabled={addMembersMutation.isPending}
          >
            <UserPlus className="h-4 w-4 mr-1" />
            Add Contacts
          </Button>
        </div>
      )}

      <div className="space-y-1">
        {members.map((contact: any) => (
          <div
            key={contact.id}
            className="flex items-center justify-between p-2 rounded hover:bg-muted"
            data-testid={`list-member-${contact.id}`}
          >
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm">{contact.firstName} {contact.lastName}</span>
              {contact.email && <span className="text-xs text-muted-foreground">{contact.email}</span>}
            </div>
            <Button
              variant="ghost"
              size="sm"
              data-testid={`button-remove-member-${contact.id}`}
              onClick={() => removeMemberMutation.mutate(contact.id)}
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        ))}
        {members.length === 0 && (
          <p className="text-sm text-muted-foreground py-4">No members detected.</p>
        )}
      </div>
    </div>
  );
}

export default function ListsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedListId, setSelectedListId] = useState<number | null>(null);

  const { data: lists = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/contact-lists"],
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/contact-lists/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contact-lists"] });
      setSelectedListId(null);
    },
  });

  const filtered = lists.filter(
    (l: any) =>
      l.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      l.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="h-full overflow-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-heading" data-testid="text-lists-title">Contact Lists</h1>
          <p className="text-muted-foreground text-sm">{lists.length} lists</p>
        </div>
        <CreateListDialog onCreated={() => {}} />
      </div>

      <div className="flex gap-4">
        <div className={selectedListId ? "w-1/2" : "w-full"}>
          <div className="relative mb-4">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search lists..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
              data-testid="input-search-lists"
            />
          </div>

          {isLoading ? (
            <div className="py-12 text-muted-foreground">Loading lists\u2026</div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-muted-foreground" data-testid="text-no-lists">
              No contact lists detected.
            </div>
          ) : (
            <div className="space-y-2">
              {filtered.map((list: any) => (
                <Card
                  key={list.id}
                  className={`cursor-pointer transition-colors ${selectedListId === list.id ? "ring-2 ring-primary" : ""}`}
                  onClick={() => setSelectedListId(list.id)}
                  data-testid={`card-list-${list.id}`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <List className="h-5 w-5 text-muted-foreground" />
                        <div>
                          <p className="font-medium" data-testid={`text-list-name-${list.id}`}>{list.name}</p>
                          {list.description && (
                            <p className="text-xs text-muted-foreground">{list.description}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary">{list.contactCount || 0} contacts</Badge>
                        <Badge variant="outline">{list.listType}</Badge>
                        <Button
                          variant="ghost"
                          size="sm"
                          data-testid={`button-delete-list-${list.id}`}
                          onClick={(e) => { e.stopPropagation(); deleteMutation.mutate(list.id); }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {selectedListId && (
          <div className="w-1/2 border rounded-lg p-4">
            <ListDetailView listId={selectedListId} onClose={() => setSelectedListId(null)} />
          </div>
        )}
      </div>
    </div>
  );
}
