import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { serveStatic } from "./static";
import { createServer } from "http";
import { setupAuth } from "./auth";
import { ioLoggerMiddleware } from "./intelligence/io-logger";
import { checkRaci } from "./intelligence/raci";
import { enforcePolicy } from "./intelligence/policy";
import { pool } from "./db";

const app = express();
const httpServer = createServer(app);

declare module "http" {
  interface IncomingMessage {
    rawBody: unknown;
  }
}

app.use(
  express.json({
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  }),
);

app.use(express.urlencoded({ extended: false }));
app.set("trust proxy", 1);

export function log(message: string, source = "express") {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  console.log(`${formattedTime} [${source}] ${message}`);
}

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      log(logLine);
    }
  });

  next();
});

app.use(ioLoggerMiddleware());

app.use("/api", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userRole = (req as any).user?.role ?? "member";
    const pathParts = req.path.replace(/^\//, "").split("/");
    const resourceType = pathParts[0] ?? "unknown";
    const action = req.method === "GET" ? "read" : req.method === "DELETE" ? "delete" : req.method === "PATCH" || req.method === "PUT" ? "update" : "create";
    const workspaceId = (req as any).workspaceId ?? null;
    const raciResult = await checkRaci(resourceType, action, userRole, workspaceId);
    (req as any).raciResult = raciResult;
    if (raciResult && raciResult.denied === true) {
      return res.status(403).json({ message: "Access denied by RACI policy", reason: raciResult.reason });
    }
  } catch {
  }
  next();
});

app.use("/api", async (req: Request, res: Response, next: NextFunction) => {
  if (req.method !== "POST" && req.method !== "PATCH" && req.method !== "PUT" && req.method !== "DELETE") {
    return next();
  }
  try {
    const pathParts = req.path.replace(/^\//, "").split("/");
    const resourceType = pathParts[0] ?? "unknown";
    const action = req.method === "DELETE" ? "delete" : req.method === "PATCH" || req.method === "PUT" ? "update" : "create";
    const entityId = pathParts[1] ?? "new";
    const userId = (req as any).user?.id ?? null;
    const workspaceId = (req as any).workspaceId ?? null;
    const policyResult = await enforcePolicy(resourceType, action, entityId, req.body ?? {}, userId, workspaceId);
    (req as any).policyResult = policyResult;
    if (policyResult && policyResult.blocked === true && policyResult.severity === "error") {
      return res.status(422).json({ message: "Blocked by policy rule", violations: policyResult.violations });
    }
  } catch {
  }
  next();
});

async function enablePgVector() {
  try {
    await pool.query("CREATE EXTENSION IF NOT EXISTS vector");
    log("pgvector extension enabled", "intelligence");
  } catch (err: any) {
    log(`pgvector extension check: ${err.message}`, "intelligence");
  }
}

(async () => {
  await enablePgVector();
  await setupAuth(app);
  await registerRoutes(httpServer, app);

  app.use((err: any, _req: Request, res: Response, next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    console.error("Internal Server Error:", err);

    if (res.headersSent) {
      return next(err);
    }

    return res.status(status).json({ message });
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (process.env.NODE_ENV === "production") {
    serveStatic(app);
  } else {
    const { setupVite } = await import("./vite");
    await setupVite(httpServer, app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = parseInt(process.env.PORT || "5000", 10);
  httpServer.listen(
    {
      port,
      host: "0.0.0.0",
      reusePort: true,
    },
    () => {
      log(`serving on port ${port}`);
    },
  );
})();
