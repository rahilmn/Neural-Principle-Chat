import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Contact, Company } from "@shared/schema";
import { PERSONA_TYPES } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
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
import { Users, Plus, Mail, Briefcase, Search } from "lucide-react";

function CreateContactDialog({ onCreated }: { onCreated: () => void }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [designation, setDesignation] = useState("");
  const [department, setDepartment] = useState("");
  const [personaType, setPersonaType] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [phone, setPhone] = useState("");

  const { data: companies = [] } = useQuery<Company[]>({
    queryKey: ["/api/companies"],
  });

  const mutation = useMutation({
    mutationFn: async () => {
      const body: Record<string, unknown> = { name };
      if (email) body.email = email;
      if (designation) body.designation = designation;
      if (department) body.department = department;
      if (personaType) body.personaType = personaType;
      if (companyId) body.companyId = parseInt(companyId);
      if (phone) body.phone = phone;
      await apiRequest("POST", "/api/contacts", body);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      toast({ title: "Contact created" });
      setOpen(false);
      setName("");
      setEmail("");
      setDesignation("");
      setDepartment("");
      setPersonaType("");
      setCompanyId("");
      setPhone("");
      onCreated();
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button data-testid="button-create-contact">
          <Plus className="h-4 w-4 mr-1" />
          Add Contact
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Contact</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <Input
            placeholder="Full name *"
            value={name}
            onChange={(e) => setName(e.target.value)}
            data-testid="input-contact-name"
          />
          <Input
            placeholder="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            data-testid="input-contact-email"
          />
          <div className="flex gap-2">
            <Input
              placeholder="Designation/Title"
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              data-testid="input-contact-designation"
            />
            <Input
              placeholder="Department"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              data-testid="input-contact-department"
            />
          </div>
          <Select value={personaType} onValueChange={setPersonaType}>
            <SelectTrigger data-testid="select-contact-persona">
              <SelectValue placeholder="Persona type" />
            </SelectTrigger>
            <SelectContent>
              {PERSONA_TYPES.map((p) => (
                <SelectItem key={p} value={p}>{p}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={companyId} onValueChange={setCompanyId}>
            <SelectTrigger data-testid="select-contact-company">
              <SelectValue placeholder="Company (optional)" />
            </SelectTrigger>
            <SelectContent>
              {companies.map((c) => (
                <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            placeholder="Phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            data-testid="input-contact-phone"
          />
          <Button
            className="w-full"
            onClick={() => mutation.mutate()}
            disabled={!name.trim() || mutation.isPending}
            data-testid="button-submit-contact"
          >
            {mutation.isPending ? "Creating..." : "Create Contact"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function ContactsPage() {
  const [search, setSearch] = useState("");
  const { data: contacts = [], isLoading } = useQuery<Contact[]>({
    queryKey: ["/api/contacts"],
  });
  const { data: companies = [] } = useQuery<Company[]>({
    queryKey: ["/api/companies"],
  });

  const companyMap = new Map(companies.map((c) => [c.id, c.name]));

  const filtered = contacts.filter((c) =>
    !search || c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.email?.toLowerCase().includes(search.toLowerCase()) ||
    c.designation?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-4 space-y-4 h-full overflow-auto">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h1 className="text-lg font-semibold" data-testid="text-page-title">Contacts</h1>
          <p className="text-sm text-muted-foreground">{contacts.length} total</p>
        </div>
        <CreateContactDialog onCreated={() => {}} />
      </div>

      <div className="relative">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search contacts..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
          data-testid="input-search-contacts"
        />
      </div>

      {isLoading ? (
        <div className="text-sm text-muted-foreground">Loading...</div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            <Users className="h-8 w-8 mx-auto mb-2 opacity-40" />
            <p>No contacts found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {filtered.map((contact) => (
            <Card key={contact.id} className="hover-elevate" data-testid={`card-contact-${contact.id}`}>
              <CardContent className="p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-sm truncate" data-testid={`text-contact-name-${contact.id}`}>{contact.name}</p>
                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
                      {contact.email && (
                        <span className="flex items-center gap-1">
                          <Mail className="h-3 w-3" />
                          {contact.email}
                        </span>
                      )}
                      {contact.designation && (
                        <span className="flex items-center gap-1">
                          <Briefcase className="h-3 w-3" />
                          {contact.designation}
                        </span>
                      )}
                      {contact.companyId && companyMap.has(contact.companyId) && (
                        <span className="text-xs">{companyMap.get(contact.companyId)}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    {contact.personaType && <Badge variant="secondary" className="text-[10px]">{contact.personaType}</Badge>}
                    {contact.department && <Badge variant="outline" className="text-[10px]">{contact.department}</Badge>}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
