import multer from "multer";
import Papa from "papaparse";
import type { Request, Response } from "express";
import crypto from "node:crypto";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = [".csv", ".tsv", ".txt"];
    const ext = file.originalname.toLowerCase().slice(file.originalname.lastIndexOf("."));
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error("Only CSV, TSV, and TXT files are allowed"));
    }
  },
});

export const uploadMiddleware = upload.single("file");

const uploadStore = new Map<string, { rows: any[]; headers: string[]; fileName: string; createdAt: number; userId: string; workspaceId: number }>();

setInterval(() => {
  const now = Date.now();
  for (const [key, val] of uploadStore) {
    if (now - val.createdAt > 30 * 60 * 1000) uploadStore.delete(key);
  }
}, 5 * 60 * 1000);

const ENTITY_FIELDS: Record<string, { required: string[]; optional: string[]; label: string }> = {
  contacts: {
    required: ["name"],
    optional: ["email", "phone", "designation", "company", "companyId", "lifecycleStage", "address", "city", "state", "country", "linkedinUrl", "notes", "industry", "website"],
    label: "Contacts",
  },
  companies: {
    required: ["name"],
    optional: ["domain", "industry", "size", "revenue", "phone", "address", "city", "state", "country", "website", "linkedinUrl", "description", "foundedYear"],
    label: "Companies",
  },
  deals: {
    required: ["title"],
    optional: ["amount", "currency", "stage", "probability", "closeDate", "contactId", "companyId", "pipelineId", "description", "source", "priority"],
    label: "Deals",
  },
  products: {
    required: ["name"],
    optional: ["description", "sku", "unitPrice", "currency", "category", "isActive", "taxRate", "imageUrl"],
    label: "Products",
  },
  activities: {
    required: ["activityType"],
    optional: ["subject", "notes", "dueDate", "contactId", "companyId", "dealId", "completed", "priority"],
    label: "Activities",
  },
  notes: {
    required: ["content", "entityType", "entityId"],
    optional: ["title", "isPinned"],
    label: "Notes",
  },
};

export function getEntityFields() {
  return ENTITY_FIELDS;
}

export function handleUpload(req: Request, res: Response) {
  if (!req.file) {
    return res.status(400).json({ message: "No file uploaded" });
  }

  const buffer = req.file.buffer;
  const text = buffer.toString("utf-8");

  const result = Papa.parse(text, {
    header: true,
    skipEmptyLines: true,
    dynamicTyping: true,
    transformHeader: (h: string) => h.trim(),
  });

  if (result.errors.length > 0 && result.data.length === 0) {
    return res.status(400).json({
      message: "Failed to parse CSV",
      errors: result.errors.slice(0, 10),
    });
  }

  const headers = result.meta.fields || [];
  const rows = result.data as any[];
  const uploadId = crypto.randomUUID();

  const userId = (req as any).user?.id || "";
  const workspaceId = (req as any).activeWorkspaceId || 0;

  uploadStore.set(uploadId, {
    rows,
    headers,
    fileName: req.file.originalname,
    createdAt: Date.now(),
    userId,
    workspaceId,
  });

  const preview = rows.slice(0, 10);

  res.json({
    uploadId,
    fileName: req.file.originalname,
    fileSize: buffer.length,
    totalRows: rows.length,
    headers,
    delimiter: result.meta.delimiter,
    preview,
    parseErrors: result.errors.slice(0, 5),
  });
}

export function handleValidate(req: Request, res: Response) {
  const { uploadId, entityType, columnMapping } = req.body;

  if (!uploadId || !entityType) {
    return res.status(400).json({ message: "uploadId and entityType are required" });
  }

  const stored = uploadStore.get(uploadId);
  if (!stored) {
    return res.status(404).json({ message: "Upload not found or expired. Please upload again." });
  }

  const currentUserId = (req as any).user?.id || "";
  if (stored.userId && stored.userId !== currentUserId) {
    return res.status(403).json({ message: "Upload belongs to a different user" });
  }

  const entityDef = ENTITY_FIELDS[entityType];
  if (!entityDef) {
    return res.status(400).json({ message: `Unsupported entity type: ${entityType}` });
  }

  const mapping: Record<string, string> = columnMapping || {};
  const hasMapping = Object.keys(mapping).length > 0;

  const sampleSize = Math.min(stored.rows.length, 100);
  const sampleRows = stored.rows.slice(0, sampleSize);
  const errors: { row: number; field: string; message: string }[] = [];
  let validCount = 0;

  for (let i = 0; i < sampleRows.length; i++) {
    const rawRow = sampleRows[i];
    let row = rawRow;

    if (hasMapping) {
      row = {};
      for (const [sourceCol, targetCol] of Object.entries(mapping)) {
        if (rawRow[sourceCol] !== undefined && rawRow[sourceCol] !== null && rawRow[sourceCol] !== "") {
          (row as any)[targetCol] = rawRow[sourceCol];
        }
      }
    }

    let rowValid = true;
    for (const required of entityDef.required) {
      const val = row[required];
      if (val === undefined || val === null || val === "") {
        errors.push({ row: i + 1, field: required, message: `Required field "${required}" is missing or empty` });
        rowValid = false;
      }
    }

    if (entityType === "contacts" && row.email) {
      const emailStr = String(row.email);
      if (!emailStr.includes("@") || !emailStr.includes(".")) {
        errors.push({ row: i + 1, field: "email", message: `Invalid email format: "${emailStr}"` });
        rowValid = false;
      }
    }

    if (entityType === "deals" && row.amount !== undefined && row.amount !== null && row.amount !== "") {
      const amount = Number(row.amount);
      if (isNaN(amount)) {
        errors.push({ row: i + 1, field: "amount", message: `Invalid amount: "${row.amount}" is not a number` });
        rowValid = false;
      }
    }

    if (entityType === "products" && row.unitPrice !== undefined && row.unitPrice !== null && row.unitPrice !== "") {
      const price = Number(row.unitPrice);
      if (isNaN(price)) {
        errors.push({ row: i + 1, field: "unitPrice", message: `Invalid price: "${row.unitPrice}" is not a number` });
        rowValid = false;
      }
    }

    if (rowValid) validCount++;
  }

  const mappedPreview = sampleRows.slice(0, 5).map((rawRow: any) => {
    if (!hasMapping) return rawRow;
    const mapped: any = {};
    for (const [sourceCol, targetCol] of Object.entries(mapping)) {
      if (rawRow[sourceCol] !== undefined) mapped[targetCol] = rawRow[sourceCol];
    }
    return mapped;
  });

  res.json({
    totalRows: stored.rows.length,
    sampledRows: sampleSize,
    validRows: validCount,
    errorRows: sampleSize - validCount,
    errors: errors.slice(0, 50),
    mappedPreview,
    entityType,
    entityLabel: entityDef.label,
    targetFields: [...entityDef.required, ...entityDef.optional],
    requiredFields: entityDef.required,
  });
}

export function getStoredUpload(uploadId: string) {
  return uploadStore.get(uploadId);
}

export function clearStoredUpload(uploadId: string) {
  uploadStore.delete(uploadId);
}
