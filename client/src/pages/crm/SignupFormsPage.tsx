import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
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
import {
  Plus,
  Search,
  Trash2,
  Edit,
  Code,
  FileText,
  Send,
  X,
} from "lucide-react";

const FORM_TYPES = ["embedded", "popup", "landing"] as const;

interface FieldDef {
  name: string;
  type: string;
  label: string;
  required: boolean;
}

interface SignupFormData {
  title: string;
  formType: string;
  fields: FieldDef[];
  autoTags: string;
  doubleOptIn: boolean;
  redirectUrl: string;
  isActive: boolean;
}

const emptyForm: SignupFormData = {
  title: "",
  formType: "embedded",
  fields: [],
  autoTags: "",
  doubleOptIn: false,
  redirectUrl: "",
  isActive: true,
};

function buildBody(form: SignupFormData) {
  const body: Record<string, unknown> = {
    title: form.title,
    formType: form.formType,
    fields: form.fields,
    doubleOptIn: form.doubleOptIn,
    isActive: form.isActive,
  };
  if (form.autoTags) body.autoTags = form.autoTags.split(",").map((t) => t.trim()).filter(Boolean);
  if (form.redirectUrl) body.redirectUrl = form.redirectUrl;
  return body;
}

function FieldsBuilder({ fields, onChange }: { fields: FieldDef[]; onChange: (f: FieldDef[]) => void }) {
  const [name, setName] = useState("");
  const [type, setType] = useState("text");
  const [label, setLabel] = useState("");
  const [required, setRequired] = useState(false);

  const addField = () => {
    if (!name || !label) return;
    onChange([...fields, { name, type, label, required }]);
    setName("");
    setType("text");
    setLabel("");
    setRequired(false);
  };

  return (
    <div className="space-y-2">
      <Label className="text-sm">Form Fields</Label>
      {fields.length > 0 && (
        <div className="space-y-1">
          {fields.map((f, i) => (
            <div key={i} className="flex items-center gap-2 text-xs flex-wrap">
              <Badge variant="secondary" data-testid={`badge-field-${i}`}>
                {f.label} ({f.type}){f.required ? " *" : ""}
              </Badge>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onChange(fields.filter((_, j) => j !== i))}
                data-testid={`button-remove-field-${i}`}
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          ))}
        </div>
      )}
      <div className="flex gap-2 flex-wrap items-end">
        <div className="flex-1 min-w-[100px]">
          <Label className="text-xs">Name</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="email" data-testid="input-field-name" />
        </div>
        <div className="flex-1 min-w-[100px]">
          <Label className="text-xs">Type</Label>
          <Select value={type} onValueChange={setType}>
            <SelectTrigger data-testid="select-field-type"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="text">Text</SelectItem>
              <SelectItem value="email">Email</SelectItem>
              <SelectItem value="tel">Tel</SelectItem>
              <SelectItem value="number">Number</SelectItem>
              <SelectItem value="select">Select</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex-1 min-w-[100px]">
          <Label className="text-xs">Label</Label>
          <Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Email Address" data-testid="input-field-label" />
        </div>
        <div className="flex items-center gap-1">
          <Checkbox checked={required} onCheckedChange={(v) => setRequired(!!v)} data-testid="checkbox-field-required" />
          <Label className="text-xs">Req</Label>
        </div>
        <Button size="sm" onClick={addField} disabled={!name || !label} data-testid="button-add-field">
          <Plus className="h-3 w-3 mr-1" />Add
        </Button>
      </div>
    </div>
  );
}

function FormFields({ form, setForm }: { form: SignupFormData; setForm: (f: SignupFormData) => void }) {
  return (
    <div className="space-y-3">
      <div>
        <Label className="text-sm">Title *</Label>
        <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Newsletter Signup" data-testid="input-form-title" />
      </div>
      <div>
        <Label className="text-sm">Form Type</Label>
        <Select value={form.formType} onValueChange={(v) => setForm({ ...form, formType: v })}>
          <SelectTrigger data-testid="select-form-type"><SelectValue /></SelectTrigger>
          <SelectContent>
            {FORM_TYPES.map((t) => (
              <SelectItem key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <FieldsBuilder fields={form.fields} onChange={(fields) => setForm({ ...form, fields })} />
      <div>
        <Label className="text-sm">Auto Tags (comma-separated)</Label>
        <Input value={form.autoTags} onChange={(e) => setForm({ ...form, autoTags: e.target.value })} placeholder="newsletter, website" data-testid="input-auto-tags" />
      </div>
      <div className="flex items-center gap-2">
        <Checkbox checked={form.doubleOptIn} onCheckedChange={(v) => setForm({ ...form, doubleOptIn: !!v })} data-testid="checkbox-double-opt-in" />
        <Label className="text-sm">Double Opt-In</Label>
      </div>
      <div>
        <Label className="text-sm">Redirect URL</Label>
        <Input value={form.redirectUrl} onChange={(e) => setForm({ ...form, redirectUrl: e.target.value })} placeholder="https://example.com/thank-you" data-testid="input-redirect-url" />
      </div>
    </div>
  );
}

function AddFormDialog({ onCreated }: { onCreated: () => void }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<SignupFormData>({ ...emptyForm });

  const mutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/signup-forms", buildBody(form));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/signup-forms"] });
      toast({ title: "Signup form created" });
      setOpen(false);
      setForm({ ...emptyForm });
      onCreated();
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setForm({ ...emptyForm }); }}>
      <DialogTrigger asChild>
        <Button data-testid="button-add-signup-form"><Plus className="h-4 w-4 mr-1" />Add Form</Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Create Signup Form</DialogTitle></DialogHeader>
        <FormFields form={form} setForm={setForm} />
        <Button className="w-full" onClick={() => mutation.mutate()} disabled={mutation.isPending || !form.title} data-testid="button-submit-signup-form">
          {mutation.isPending ? "Creating..." : "Create Form"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

function EditFormDialog({ signupForm, onUpdated }: { signupForm: any; onUpdated: () => void }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<SignupFormData>({ ...emptyForm });

  const handleOpen = (v: boolean) => {
    if (v) {
      setForm({
        title: signupForm.title || "",
        formType: signupForm.formType || "embedded",
        fields: Array.isArray(signupForm.fields) ? signupForm.fields : [],
        autoTags: Array.isArray(signupForm.autoTags) ? signupForm.autoTags.join(", ") : "",
        doubleOptIn: !!signupForm.doubleOptIn,
        redirectUrl: signupForm.redirectUrl || "",
        isActive: signupForm.isActive !== false,
      });
    }
    setOpen(v);
  };

  const mutation = useMutation({
    mutationFn: async () => {
      await apiRequest("PATCH", `/api/signup-forms/${signupForm.id}`, buildBody(form));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/signup-forms"] });
      toast({ title: "Signup form updated" });
      setOpen(false);
      onUpdated();
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" data-testid={`button-edit-form-${signupForm.id}`}><Edit className="h-4 w-4" /></Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Edit Signup Form</DialogTitle></DialogHeader>
        <FormFields form={form} setForm={setForm} />
        <Button className="w-full" onClick={() => mutation.mutate()} disabled={mutation.isPending || !form.title} data-testid="button-update-signup-form">
          {mutation.isPending ? "Updating..." : "Update Form"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

function EmbedCodeDialog({ signupForm }: { signupForm: any }) {
  const [open, setOpen] = useState(false);
  const fields = Array.isArray(signupForm.fields) ? signupForm.fields : [];
  const embedCode = `<form action="/api/signup-forms/${signupForm.id}/submit" method="POST">
${fields.map((f: FieldDef) => `  <label>${f.label}${f.required ? " *" : ""}
    <input type="${f.type}" name="${f.name}"${f.required ? " required" : ""} />
  </label>`).join("\n")}
  <button type="submit">Subscribe</button>
</form>`;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" data-testid={`button-embed-code-${signupForm.id}`}><Code className="h-4 w-4" /></Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Embed Code</DialogTitle></DialogHeader>
        <Textarea readOnly value={embedCode} className="font-mono text-xs min-h-[150px]" data-testid="textarea-embed-code" />
      </DialogContent>
    </Dialog>
  );
}

function SubmitTestDialog({ signupForm }: { signupForm: any }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");

  const mutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/signup-forms/${signupForm.id}/submit`, { email, name });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/signup-forms"] });
      toast({ title: "Test submission sent" });
      setOpen(false);
      setEmail("");
      setName("");
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setEmail(""); setName(""); } }}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" data-testid={`button-test-submit-${signupForm.id}`}><Send className="h-4 w-4" /></Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Test Submit</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="text-sm">Email *</Label>
            <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="test@example.com" type="email" data-testid="input-test-email" />
          </div>
          <div>
            <Label className="text-sm">Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="John Doe" data-testid="input-test-name" />
          </div>
          <Button className="w-full" onClick={() => mutation.mutate()} disabled={mutation.isPending || !email} data-testid="button-confirm-test-submit">
            {mutation.isPending ? "Submitting..." : "Submit Test"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

const formTypeColors: Record<string, string> = {
  embedded: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  popup: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200",
  landing: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
};

export default function SignupFormsPage() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");

  const { data: forms = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/signup-forms"],
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/signup-forms/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/signup-forms"] });
      toast({ title: "Signup form deleted" });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const filtered = forms.filter((f: any) => {
    if (!search) return true;
    return (f.title || "").toLowerCase().includes(search.toLowerCase());
  });

  return (
    <div className="p-6 space-y-6 overflow-y-auto h-full">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-signup-forms-title">Signup Forms</h1>
          <p className="text-muted-foreground text-sm">{filtered.length} form{filtered.length !== 1 ? "s" : ""}</p>
        </div>
        <AddFormDialog onCreated={() => {}} />
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search forms..."
          className="pl-9"
          data-testid="input-search-forms"
        />
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">Loading signup forms...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground" data-testid="text-no-forms">
          No signup forms found
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((sf: any) => (
            <Card key={sf.id} data-testid={`card-form-${sf.id}`}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                      <span className="font-medium truncate" data-testid={`text-form-title-${sf.id}`}>
                        {sf.title}
                      </span>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${formTypeColors[sf.formType] || ""}`} data-testid={`badge-form-type-${sf.id}`}>
                        {sf.formType}
                      </span>
                      <Badge variant={sf.isActive ? "default" : "secondary"} data-testid={`badge-active-${sf.id}`}>
                        {sf.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
                      <span data-testid={`text-submit-count-${sf.id}`}>{sf.submitCount || 0} submissions</span>
                      {sf.doubleOptIn && <span>Double opt-in</span>}
                      {Array.isArray(sf.fields) && <span>{sf.fields.length} field{sf.fields.length !== 1 ? "s" : ""}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <EmbedCodeDialog signupForm={sf} />
                    <SubmitTestDialog signupForm={sf} />
                    <EditFormDialog signupForm={sf} onUpdated={() => {}} />
                    <Button
                      variant="ghost"
                      size="icon"
                      data-testid={`button-delete-form-${sf.id}`}
                      onClick={() => deleteMutation.mutate(sf.id)}
                      disabled={deleteMutation.isPending}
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
  );
}
