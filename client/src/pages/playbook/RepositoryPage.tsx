import { useBrand } from "@/lib/brand-context";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  FolderOpen,
  FileText,
  StickyNote,
  Mic,
  Search,
  Swords,
  Palette,
  Upload,
  ArrowRight,
  Megaphone,
  Cpu,
} from "lucide-react";

const documentCategories = [
  { name: "Product Documents", icon: FileText, count: 0 },
  { name: "Meeting Notes", icon: StickyNote, count: 0 },
  { name: "Customer Recordings", icon: Mic, count: 0 },
  { name: "Market Research", icon: Search, count: 0 },
  { name: "Competitor Analysis", icon: Swords, count: 0 },
  { name: "Content Assets", icon: Palette, count: 0 },
];

const marketingOutputs = [
  "Content variants",
  "Targeting insights",
  "Campaign inputs",
];

const productOutputs = [
  "Requirements",
  "Feature inputs",
  "Backlog items",
];

export default function RepositoryPage() {
  const { activeBrand } = useBrand();

  return (
    <div className="h-full overflow-auto p-4 space-y-4">
      <h1 className="sr-only">Central Repository</h1>
      <Card data-testid="repository-header">
        <CardHeader>
          <div className="flex items-center gap-2 flex-wrap">
            <FolderOpen className="text-muted-foreground" />
            <CardTitle className="text-xl" data-testid="text-repository-title">
              Central Repository
            </CardTitle>
            <Badge variant="outline" data-testid="badge-brand">{activeBrand.name}</Badge>
          </div>
          <CardDescription data-testid="text-repository-description">
            All inputs centralized for both marketing and product AI
          </CardDescription>
        </CardHeader>
      </Card>

      <div>
        <h2 className="text-lg font-semibold mb-4">Document Categories</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {documentCategories.map((cat, i) => (
            <Card key={i} className="" data-testid={`card-category-${i}`}>
              <CardContent className="p-4 flex items-center gap-3">
                <div className="p-2 rounded-md bg-muted">
                  <cat.icon className="h-5 w-5 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-sm font-medium">{cat.name}</p>
                  <p className="text-xs text-muted-foreground">{cat.count} documents</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <Card data-testid="repository-upload-area">
        <CardHeader>
          <CardTitle className="text-lg">Upload Area</CardTitle>
        </CardHeader>
        <CardContent>
          <div
            className="border-2 border-dashed rounded-md p-8 flex flex-col items-center gap-3 text-center"
            data-testid="dropzone-upload"
          >
            <Upload className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm font-medium">Drop files here or click to browse</p>
            <p className="text-xs text-muted-foreground">Supported formats: PDF, DOC, TXT, MP3, MP4</p>
            <Button variant="outline" data-testid="button-browse-files">
              Browse Files
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card data-testid="repository-flywheel">
        <CardHeader>
          <CardTitle className="text-lg">Dual-Output Flywheel</CardTitle>
          <CardDescription>
            Centralized inputs feed both marketing and product AI simultaneously
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center gap-4">
            <Badge variant="secondary" className="text-sm px-4 py-1" data-testid="badge-input">
              Input (Repository)
            </Badge>

            <div className="flex items-center gap-2">
              <ArrowRight className="h-5 w-5 text-muted-foreground rotate-[135deg]" />
              <ArrowRight className="h-5 w-5 text-muted-foreground rotate-45" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
              <Card data-testid="card-marketing-output">
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Megaphone className="h-5 w-5 text-muted-foreground" />
                    <CardTitle className="text-base">Marketing AI Output</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {marketingOutputs.map((item, i) => (
                      <li key={i} className="flex items-center gap-2 text-sm text-muted-foreground" data-testid={`item-marketing-output-${i}`}>
                        <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>

              <Card data-testid="card-product-output">
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Cpu className="h-5 w-5 text-muted-foreground" />
                    <CardTitle className="text-base">Product AI Output</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {productOutputs.map((item, i) => (
                      <li key={i} className="flex items-center gap-2 text-sm text-muted-foreground" data-testid={`item-product-output-${i}`}>
                        <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
