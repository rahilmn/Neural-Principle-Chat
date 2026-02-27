import { useState, useCallback, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Upload,
  FileSpreadsheet,
  ArrowRight,
  ArrowLeft,
  Check,
  AlertCircle,
  X,
  Download,
  Loader2,
} from "lucide-react";

interface ImportWizardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entityType: string;
  entityLabel: string;
  invalidateKeys: string[];
}

interface UploadResult {
  uploadId: string;
  fileName: string;
  fileSize: number;
  totalRows: number;
  headers: string[];
  delimiter: string;
  preview: Record<string, any>[];
  parseErrors: any[];
}

interface ValidationResult {
  totalRows: number;
  sampledRows: number;
  validRows: number;
  errorRows: number;
  errors: { row: number; field: string; message: string }[];
  mappedPreview: Record<string, any>[];
  targetFields: string[];
  requiredFields: string[];
}

interface ImportResult {
  jobId: number;
  status: string;
  totalRows: number;
  created: number;
  updated: number;
  skipped: number;
  errorCount: number;
  errors: { row: number; message: string }[];
}

const ENTITY_TARGET_FIELDS: Record<string, { required: string[]; optional: string[] }> = {
  contacts: {
    required: ["name"],
    optional: ["email", "phone", "designation", "company", "companyId", "lifecycleStage", "address", "city", "state", "country", "linkedinUrl", "notes", "industry", "website"],
  },
  companies: {
    required: ["name"],
    optional: ["domain", "industry", "size", "revenue", "phone", "address", "city", "state", "country", "website", "linkedinUrl", "description", "foundedYear"],
  },
  deals: {
    required: ["title"],
    optional: ["amount", "currency", "stage", "probability", "closeDate", "contactId", "companyId", "pipelineId", "description", "source", "priority"],
  },
  products: {
    required: ["name"],
    optional: ["description", "sku", "unitPrice", "currency", "category", "isActive", "taxRate", "imageUrl"],
  },
  activities: {
    required: ["activityType"],
    optional: ["subject", "notes", "dueDate", "contactId", "companyId", "dealId", "completed", "priority"],
  },
};

export default function ImportWizard({ open, onOpenChange, entityType, entityLabel, invalidateKeys }: ImportWizardProps) {
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  const [uploadResult, setUploadResult] = useState<UploadResult | null>(null);
  const [columnMapping, setColumnMapping] = useState<Record<string, string>>({});
  const [validationResult, setValidationResult] = useState<ValidationResult | null>(null);
  const [duplicateHandling, setDuplicateHandling] = useState("update");
  const [skipErrors, setSkipErrors] = useState(true);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const resetState = useCallback(() => {
    setStep(1);
    setUploadResult(null);
    setColumnMapping({});
    setValidationResult(null);
    setDuplicateHandling("update");
    setSkipErrors(true);
    setImportResult(null);
    setDragOver(false);
  }, []);

  const handleClose = useCallback(() => {
    onOpenChange(false);
    setTimeout(resetState, 300);
  }, [onOpenChange, resetState]);

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/etl/upload", {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: "Upload failed" }));
        throw new Error(err.message);
      }
      return res.json() as Promise<UploadResult>;
    },
    onSuccess: (data) => {
      setUploadResult(data);
      const fields = ENTITY_TARGET_FIELDS[entityType];
      if (fields) {
        const autoMap: Record<string, string> = {};
        const allTargets = [...fields.required, ...fields.optional];
        for (const header of data.headers) {
          const lower = header.toLowerCase().replace(/[_\s-]+/g, "");
          for (const target of allTargets) {
            const targetLower = target.toLowerCase().replace(/[_\s-]+/g, "");
            if (lower === targetLower || lower.includes(targetLower) || targetLower.includes(lower)) {
              if (!Object.values(autoMap).includes(target)) {
                autoMap[header] = target;
                break;
              }
            }
          }
        }
        setColumnMapping(autoMap);
      }
      setStep(2);
    },
    onError: (err: Error) => {
      toast({ title: "Upload failed", description: err.message, variant: "destructive" });
    },
  });

  const validateMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/etl/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          uploadId: uploadResult?.uploadId,
          entityType,
          columnMapping,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: "Validation failed" }));
        throw new Error(err.message);
      }
      return res.json() as Promise<ValidationResult>;
    },
    onSuccess: (data) => {
      setValidationResult(data);
    },
    onError: (err: Error) => {
      toast({ title: "Validation failed", description: err.message, variant: "destructive" });
    },
  });

  const importMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/etl/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          uploadId: uploadResult?.uploadId,
          entityType,
          columnMapping,
          duplicateHandling,
          skipErrors,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: "Import failed" }));
        throw new Error(err.message);
      }
      return res.json() as Promise<ImportResult>;
    },
    onSuccess: (data) => {
      setImportResult(data);
      setStep(4);
      for (const key of invalidateKeys) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
      toast({
        title: "Import complete",
        description: `Created: ${data.created}, Updated: ${data.updated}, Skipped: ${data.skipped}`,
      });
    },
    onError: (err: Error) => {
      toast({ title: "Import failed", description: err.message, variant: "destructive" });
    },
  });

  const handleFileDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const file = e.dataTransfer.files[0];
      if (file) uploadMutation.mutate(file);
    },
    [uploadMutation]
  );

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) uploadMutation.mutate(file);
      e.target.value = "";
    },
    [uploadMutation]
  );

  const updateMapping = (csvHeader: string, targetField: string) => {
    setColumnMapping((prev) => {
      const next = { ...prev };
      if (targetField === "__skip__") {
        delete next[csvHeader];
      } else {
        next[csvHeader] = targetField;
      }
      return next;
    });
    setValidationResult(null);
  };

  const fields = ENTITY_TARGET_FIELDS[entityType] || { required: [], optional: [] };
  const allTargetFields = [...fields.required, ...fields.optional];
  const mappedTargets = new Set(Object.values(columnMapping));
  const requiredMapped = fields.required.every((f) => mappedTargets.has(f));

  const downloadErrorReport = () => {
    if (!importResult?.errors?.length) return;
    const csv = "Row,Error\n" + importResult.errors.map((e) => `${e.row},"${e.message.replace(/"/g, '""')}"`).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `import-errors-${entityType}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) handleClose(); else onOpenChange(v); }}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle data-testid="text-import-wizard-title">
            Import {entityLabel}
          </DialogTitle>
        </DialogHeader>

        <div className="flex items-center gap-2 mb-4" data-testid="import-wizard-steps">
          {[
            { num: 1, label: "Upload" },
            { num: 2, label: "Map Columns" },
            { num: 3, label: "Settings" },
            { num: 4, label: "Results" },
          ].map((s, i) => (
            <div key={s.num} className="flex items-center gap-2">
              {i > 0 && <div className="w-8 h-px bg-border" />}
              <div
                className={`flex items-center gap-1.5 text-sm ${
                  step === s.num
                    ? "text-[#FF5A1F] font-medium"
                    : step > s.num
                    ? "text-emerald-500"
                    : "text-muted-foreground"
                }`}
              >
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs border ${
                    step === s.num
                      ? "border-[#FF5A1F] bg-[#FF5A1F]/10 text-[#FF5A1F]"
                      : step > s.num
                      ? "border-emerald-500 bg-emerald-500/10 text-emerald-500"
                      : "border-border text-muted-foreground"
                  }`}
                >
                  {step > s.num ? <Check className="h-3 w-3" /> : s.num}
                </div>
                {s.label}
              </div>
            </div>
          ))}
        </div>

        {step === 1 && (
          <div className="space-y-4">
            <div
              className={`border-2 border-dashed rounded-md p-8 text-center transition-colors ${
                dragOver ? "border-[#FF5A1F] bg-[#FF5A1F]/5" : "border-border"
              }`}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleFileDrop}
              data-testid="dropzone-upload"
            >
              {uploadMutation.isPending ? (
                <div className="flex flex-col items-center gap-3">
                  <Loader2 className="h-10 w-10 animate-spin text-[#FF5A1F]" />
                  <p className="text-sm text-muted-foreground">Uploading and parsing CSV...</p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3">
                  <Upload className="h-10 w-10 text-muted-foreground" />
                  <div>
                    <p className="font-medium">Drag and drop your CSV file here</p>
                    <p className="text-sm text-muted-foreground mt-1">or click to browse</p>
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                    data-testid="button-browse-file"
                  >
                    <FileSpreadsheet className="h-4 w-4 mr-2" />
                    Browse Files
                  </Button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv,.tsv,.txt"
                    className="hidden"
                    onChange={handleFileSelect}
                    data-testid="input-file-upload"
                  />
                  <p className="text-xs text-muted-foreground">CSV, TSV, or TXT files up to 50MB</p>
                </div>
              )}
            </div>
          </div>
        )}

        {step === 2 && uploadResult && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="h-4 w-4 text-[#FF5A1F]" />
                <span className="font-medium" data-testid="text-file-name">{uploadResult.fileName}</span>
                <Badge variant="outline" data-testid="text-row-count">{uploadResult.totalRows} rows</Badge>
                <Badge variant="outline">{formatFileSize(uploadResult.fileSize)}</Badge>
              </div>
            </div>

            <div className="space-y-1">
              <p className="text-sm font-medium">Column Mapping</p>
              <p className="text-xs text-muted-foreground">
                Map your CSV columns to {entityLabel.toLowerCase()} fields. Required fields are marked with *.
              </p>
            </div>

            <div className="border rounded-md overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[45%]">CSV Column</TableHead>
                    <TableHead className="w-[10%]"></TableHead>
                    <TableHead className="w-[45%]">Maps To</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {uploadResult.headers.map((header) => (
                    <TableRow key={header}>
                      <TableCell className="font-mono text-sm" data-testid={`text-csv-header-${header}`}>
                        {header}
                        {uploadResult.preview[0] && (
                          <span className="block text-xs text-muted-foreground truncate max-w-[200px]">
                            e.g. {String(uploadResult.preview[0][header] ?? "")}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <ArrowRight className="h-4 w-4 text-muted-foreground" />
                      </TableCell>
                      <TableCell>
                        <Select
                          value={columnMapping[header] || "__skip__"}
                          onValueChange={(v) => updateMapping(header, v)}
                        >
                          <SelectTrigger className="h-8 text-sm" data-testid={`select-mapping-${header}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="__skip__">
                              <span className="text-muted-foreground">Skip this column</span>
                            </SelectItem>
                            {allTargetFields.map((f) => (
                              <SelectItem
                                key={f}
                                value={f}
                                disabled={mappedTargets.has(f) && columnMapping[header] !== f}
                              >
                                {f}
                                {fields.required.includes(f) ? " *" : ""}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {!requiredMapped && (
              <div className="flex items-center gap-2 text-sm text-amber-500" data-testid="text-required-warning">
                <AlertCircle className="h-4 w-4" />
                Required fields not mapped: {fields.required.filter((f) => !mappedTargets.has(f)).join(", ")}
              </div>
            )}

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => validateMutation.mutate()}
                disabled={validateMutation.isPending || !requiredMapped}
                data-testid="button-validate"
              >
                {validateMutation.isPending ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <Check className="h-3 w-3 mr-1" />}
                Validate
              </Button>
              {validationResult && (
                <span className="text-xs text-muted-foreground" data-testid="text-validation-summary">
                  {validationResult.validRows}/{validationResult.sampledRows} rows valid
                  {validationResult.errorRows > 0 && (
                    <span className="text-amber-500"> ({validationResult.errorRows} with errors)</span>
                  )}
                </span>
              )}
            </div>

            {validationResult && validationResult.errors.length > 0 && (
              <div className="border border-amber-500/30 rounded-md p-3 max-h-[120px] overflow-y-auto">
                <p className="text-xs font-medium text-amber-500 mb-1">Validation Errors (sample)</p>
                {validationResult.errors.slice(0, 10).map((e, i) => (
                  <p key={i} className="text-xs text-muted-foreground">
                    Row {e.row}: {e.message}
                  </p>
                ))}
              </div>
            )}

            {validationResult && validationResult.mappedPreview.length > 0 && (
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">Preview (mapped data)</p>
                <div className="border rounded-md overflow-x-auto max-h-[150px]">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        {Object.keys(validationResult.mappedPreview[0]).map((k) => (
                          <TableHead key={k} className="text-xs whitespace-nowrap">{k}</TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {validationResult.mappedPreview.slice(0, 5).map((row, i) => (
                        <TableRow key={i}>
                          {Object.values(row).map((v, j) => (
                            <TableCell key={j} className="text-xs truncate max-w-[150px]">
                              {String(v ?? "")}
                            </TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6">
            <div className="space-y-3">
              <div>
                <p className="text-sm font-medium mb-1">Duplicate Handling</p>
                <p className="text-xs text-muted-foreground mb-2">
                  What should happen when a record already exists?
                </p>
                <Select value={duplicateHandling} onValueChange={setDuplicateHandling}>
                  <SelectTrigger data-testid="select-duplicate-handling">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="update">Update existing records</SelectItem>
                    <SelectItem value="skip">Skip duplicates</SelectItem>
                    <SelectItem value="create_new">Always create new</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <p className="text-sm font-medium mb-1">Error Handling</p>
                <p className="text-xs text-muted-foreground mb-2">
                  What should happen when a row has errors?
                </p>
                <Select value={skipErrors ? "skip" : "stop"} onValueChange={(v) => setSkipErrors(v === "skip")}>
                  <SelectTrigger data-testid="select-error-handling">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="skip">Skip rows with errors and continue</SelectItem>
                    <SelectItem value="stop">Stop import on first error</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="border rounded-md p-3 space-y-2">
              <p className="text-sm font-medium">Import Summary</p>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="text-muted-foreground">File</div>
                <div data-testid="text-summary-file">{uploadResult?.fileName}</div>
                <div className="text-muted-foreground">Entity Type</div>
                <div>{entityLabel}</div>
                <div className="text-muted-foreground">Total Rows</div>
                <div data-testid="text-summary-rows">{uploadResult?.totalRows}</div>
                <div className="text-muted-foreground">Mapped Columns</div>
                <div>{Object.keys(columnMapping).length} of {uploadResult?.headers.length}</div>
                <div className="text-muted-foreground">Duplicate Strategy</div>
                <div>{duplicateHandling === "update" ? "Update existing" : duplicateHandling === "skip" ? "Skip duplicates" : "Create new"}</div>
              </div>
            </div>
          </div>
        )}

        {step === 4 && importResult && (
          <div className="space-y-4">
            <div className="text-center py-4">
              <div className="w-12 h-12 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto mb-3">
                <Check className="h-6 w-6 text-emerald-500" />
              </div>
              <p className="font-medium text-lg" data-testid="text-import-complete">Import Complete</p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="border rounded-md p-3 text-center">
                <p className="text-2xl font-bold text-emerald-500" data-testid="text-created-count">{importResult.created}</p>
                <p className="text-xs text-muted-foreground">Created</p>
              </div>
              <div className="border rounded-md p-3 text-center">
                <p className="text-2xl font-bold text-blue-500" data-testid="text-updated-count">{importResult.updated}</p>
                <p className="text-xs text-muted-foreground">Updated</p>
              </div>
              <div className="border rounded-md p-3 text-center">
                <p className="text-2xl font-bold text-muted-foreground" data-testid="text-skipped-count">{importResult.skipped}</p>
                <p className="text-xs text-muted-foreground">Skipped</p>
              </div>
              <div className="border rounded-md p-3 text-center">
                <p className={`text-2xl font-bold ${importResult.errorCount > 0 ? "text-red-500" : "text-muted-foreground"}`} data-testid="text-error-count">
                  {importResult.errorCount}
                </p>
                <p className="text-xs text-muted-foreground">Errors</p>
              </div>
            </div>

            {importResult.errors.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-red-500">Errors</p>
                  <Button variant="outline" size="sm" onClick={downloadErrorReport} data-testid="button-download-errors">
                    <Download className="h-3 w-3 mr-1" />
                    Download Error Report
                  </Button>
                </div>
                <div className="border border-red-500/30 rounded-md p-3 max-h-[150px] overflow-y-auto">
                  {importResult.errors.slice(0, 20).map((e, i) => (
                    <p key={i} className="text-xs text-muted-foreground">
                      <span className="text-red-400">Row {e.row}:</span> {e.message}
                    </p>
                  ))}
                  {importResult.errors.length > 20 && (
                    <p className="text-xs text-muted-foreground mt-1">
                      ...and {importResult.errors.length - 20} more errors
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-between pt-2 border-t">
          <div>
            {step > 1 && step < 4 && (
              <Button variant="ghost" size="sm" onClick={() => setStep(step - 1)} data-testid="button-back">
                <ArrowLeft className="h-4 w-4 mr-1" />
                Back
              </Button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={handleClose} data-testid="button-cancel-import">
              {step === 4 ? "Close" : "Cancel"}
            </Button>
            {step === 2 && (
              <Button
                size="sm"
                onClick={() => setStep(3)}
                disabled={!requiredMapped}
                data-testid="button-next-settings"
              >
                Next
                <ArrowRight className="h-4 w-4 ml-1" />
              </Button>
            )}
            {step === 3 && (
              <Button
                size="sm"
                onClick={() => importMutation.mutate()}
                disabled={importMutation.isPending}
                data-testid="button-start-import"
              >
                {importMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                    Importing...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4 mr-1" />
                    Start Import
                  </>
                )}
              </Button>
            )}
            {step === 4 && (
              <Button size="sm" onClick={() => { resetState(); }} data-testid="button-import-another">
                Import Another File
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
