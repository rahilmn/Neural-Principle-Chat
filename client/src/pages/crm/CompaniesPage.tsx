import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Company } from "@shared/schema";
import { BRANDS } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Building2, Plus, Globe, MapPin, Users as UsersIcon, Search } from "lucide-react";

function CreateCompanyDialog({ onCreated }: { onCreated: () => void }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [domain, setDomain] = useState("");
  const [industry, setIndustry] = useState("");
  const [hqCountry, setHqCountry] = useState("");
  const [hqCity, setHqCity] = useState("");
  const [revenue, setRevenue] = useState("");
  const [employeeCount, setEmployeeCount] = useState("");

  const mutation = useMutation({
    mutationFn: async () => {
      const body: Record<string, unknown> = { name };
      if (domain) body.domain = domain;
      if (industry) body.industry = industry;
      if (hqCountry) body.hqCountry = hqCountry;
      if (hqCity) body.hqCity = hqCity;
      if (revenue) body.revenue = revenue;
      if (employeeCount) body.employeeCount = parseInt(employeeCount);
      await apiRequest("POST", "/api/companies", body);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/companies"] });
      toast({ title: "Company created" });
      setOpen(false);
      setName("");
      setDomain("");
      setIndustry("");
      setHqCountry("");
      setHqCity("");
      setRevenue("");
      setEmployeeCount("");
      onCreated();
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button data-testid="button-create-company">
          <Plus className="h-4 w-4 mr-1" />
          Add Company
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Company</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <Input
            placeholder="Company name *"
            value={name}
            onChange={(e) => setName(e.target.value)}
            data-testid="input-company-name"
          />
          <Input
            placeholder="Domain (e.g. example.com)"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            data-testid="input-company-domain"
          />
          <Input
            placeholder="Industry"
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
            data-testid="input-company-industry"
          />
          <div className="flex gap-2">
            <Input
              placeholder="HQ Country"
              value={hqCountry}
              onChange={(e) => setHqCountry(e.target.value)}
              data-testid="input-company-country"
            />
            <Input
              placeholder="HQ City"
              value={hqCity}
              onChange={(e) => setHqCity(e.target.value)}
              data-testid="input-company-city"
            />
          </div>
          <div className="flex gap-2">
            <Input
              placeholder="Revenue"
              value={revenue}
              onChange={(e) => setRevenue(e.target.value)}
              data-testid="input-company-revenue"
            />
            <Input
              placeholder="Employees"
              type="number"
              value={employeeCount}
              onChange={(e) => setEmployeeCount(e.target.value)}
              data-testid="input-company-employees"
            />
          </div>
          <Button
            className="w-full"
            onClick={() => mutation.mutate()}
            disabled={!name.trim() || mutation.isPending}
            data-testid="button-submit-company"
          >
            {mutation.isPending ? "Creating..." : "Create Company"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function CompaniesPage() {
  const [search, setSearch] = useState("");
  const { data: companies = [], isLoading } = useQuery<Company[]>({
    queryKey: ["/api/companies"],
  });

  const filtered = companies.filter((c) =>
    !search || c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.industry?.toLowerCase().includes(search.toLowerCase()) ||
    c.domain?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-4 space-y-4 h-full overflow-auto">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h1 className="text-lg font-semibold" data-testid="text-page-title">Companies</h1>
          <p className="text-sm text-muted-foreground">{companies.length} total</p>
        </div>
        <CreateCompanyDialog onCreated={() => {}} />
      </div>

      <div className="relative">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search companies..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
          data-testid="input-search-companies"
        />
      </div>

      {isLoading ? (
        <div className="text-sm text-muted-foreground">Loading...</div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            <Building2 className="h-8 w-8 mx-auto mb-2 opacity-40" />
            <p>No companies found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {filtered.map((company) => (
            <Card key={company.id} className="hover-elevate" data-testid={`card-company-${company.id}`}>
              <CardContent className="p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-sm truncate" data-testid={`text-company-name-${company.id}`}>{company.name}</p>
                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
                      {company.domain && (
                        <span className="flex items-center gap-1">
                          <Globe className="h-3 w-3" />
                          {company.domain}
                        </span>
                      )}
                      {company.hqCountry && (
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {company.hqCity ? `${company.hqCity}, ` : ""}{company.hqCountry}
                        </span>
                      )}
                      {company.employeeCount && (
                        <span className="flex items-center gap-1">
                          <UsersIcon className="h-3 w-3" />
                          {company.employeeCount}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    {company.industry && <Badge variant="secondary" className="text-[10px]">{company.industry}</Badge>}
                    {company.sourceSystem && company.sourceSystem !== "manual" && (
                      <Badge variant="outline" className="text-[10px]">{company.sourceSystem}</Badge>
                    )}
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
