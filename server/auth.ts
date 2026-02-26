import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import bcrypt from "bcryptjs";
import type { Express, RequestHandler } from "express";
import { storage } from "./storage";
import pg from "pg";

declare global {
  namespace Express {
    interface User {
      id: string;
      email: string;
      displayName: string | null;
      avatarUrl: string | null;
      authProvider: string;
      isActive: boolean;
    }
  }
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

async function ensureSessionTable(): Promise<void> {
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS "session" (
        "sid" varchar NOT NULL COLLATE "default",
        "sess" json NOT NULL,
        "expire" timestamp(6) NOT NULL,
        CONSTRAINT "session_pkey" PRIMARY KEY ("sid") NOT DEFERRABLE INITIALLY IMMEDIATE
      );
    `);
    await pool.query(`
      CREATE INDEX IF NOT EXISTS "IDX_session_expire" ON "session" ("expire");
    `);
  } finally {
    await pool.end();
  }
}

export async function setupAuth(app: Express): Promise<void> {
  await ensureSessionTable();

  const PgStore = connectPgSimple(session);

  const sessionMiddleware = session({
    store: new PgStore({
      conString: process.env.DATABASE_URL,
    }),
    secret: process.env.SESSION_SECRET!,
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
      maxAge: 30 * 24 * 60 * 60 * 1000,
      sameSite: "lax",
    },
  });

  app.use(sessionMiddleware);
  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(
    new LocalStrategy(
      { usernameField: "email", passwordField: "password" },
      async (email, password, done) => {
        try {
          const isEmail = email.includes("@");
          const user = isEmail
            ? await storage.getUserByEmail(email)
            : await storage.getUserByUsername(email);
          if (!user) return done(null, false, { message: "Invalid credentials" });
          if (!user.password) return done(null, false, { message: "This account uses Google sign-in" });
          if (!user.isActive) return done(null, false, { message: "Account is deactivated" });
          const valid = await verifyPassword(password, user.password);
          if (!valid) return done(null, false, { message: "Invalid credentials" });
          return done(null, {
            id: user.id,
            email: user.email,
            displayName: user.displayName,
            avatarUrl: user.avatarUrl,
            authProvider: user.authProvider,
            isActive: user.isActive,
          });
        } catch (err) {
          return done(err);
        }
      }
    )
  );

  passport.serializeUser((user, done) => {
    done(null, user.id);
  });

  passport.deserializeUser(async (id: string, done) => {
    try {
      const user = await storage.getUserById(id);
      if (!user || !user.isActive) return done(null, false);
      done(null, {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        avatarUrl: user.avatarUrl,
        authProvider: user.authProvider,
        isActive: user.isActive,
      });
    } catch (err) {
      done(err);
    }
  });
}

export const requireAuth: RequestHandler = (req, res, next) => {
  if (req.isAuthenticated()) return next();
  res.status(401).json({ message: "Authentication required" });
};

export async function getActiveWorkspaceId(req: any): Promise<number | null> {
  if (!req.user?.id) return null;
  let requestedId: number | null = null;
  if (req.query?.workspaceId) requestedId = Number(req.query.workspaceId);
  else if (req.headers?.["x-workspace-id"]) requestedId = Number(req.headers["x-workspace-id"]);

  try {
    const memberships = await storage.getWorkspaceMemberships(req.user.id);
    if (requestedId != null && !isNaN(requestedId)) {
      const isMember = memberships.some((m: any) => m.workspaceId === requestedId);
      if (isMember) return requestedId;
    }
    if (memberships.length > 0) return memberships[0].workspaceId;
  } catch {}
  return null;
}

export const requireWorkspaceMember: RequestHandler = async (req, res, next) => {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ message: "Authentication required" });
  }
  const workspaceId = Number(req.params.workspaceId || req.params.id);
  if (!workspaceId) return res.status(400).json({ message: "Workspace ID required" });
  try {
    const members = await storage.getWorkspaceMembers(workspaceId);
    const member = members.find((m: any) => m.userId === req.user!.id && m.status === "active");
    if (!member) return res.status(403).json({ message: "Not a member of this workspace" });
    next();
  } catch (err) {
    next(err);
  }
};

export function requireWorkspaceRole(...roles: string[]): RequestHandler {
  return async (req, res, next) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Authentication required" });
    }
    const workspaceId = Number(req.params.workspaceId || req.params.id);
    if (!workspaceId) return res.status(400).json({ message: "Workspace ID required" });
    try {
      const members = await storage.getWorkspaceMembers(workspaceId);
      const member = members.find((m: any) => m.userId === req.user!.id && m.status === "active");
      if (!member) return res.status(403).json({ message: "Not a member of this workspace" });
      if (roles.length > 0 && !roles.includes(member.role)) {
        return res.status(403).json({ message: `Requires role: ${roles.join(" or ")}` });
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}
