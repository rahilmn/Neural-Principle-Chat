import bcrypt from "bcryptjs";
import { db } from "./db";
import { users, workspaces, workspaceMembers } from "@shared/schema";
import { eq } from "drizzle-orm";
import crypto from "crypto";

const QA_USERS = [
  "raphael",
  "michaelangelo",
  "donatello",
  "leonardo",
  "powerweave",
  "skunkworks",
];

const PASSWORD = "yodagoesskinnydipping";

export async function seedQAUsers() {
  const hashed = await bcrypt.hash(PASSWORD, 12);

  for (const username of QA_USERS) {
    const email = `${username}@qa.juice.local`;
    const displayName = username.charAt(0).toUpperCase() + username.slice(1);

    const existing = await db.select().from(users).where(eq(users.email, email));
    if (existing.length > 0) {
      console.log(`QA user "${username}" already exists, skipping`);
      continue;
    }

    const [user] = await db.insert(users).values({
      email,
      password: hashed,
      username,
      displayName,
      authProvider: "local",
      isActive: true,
      emailVerified: true,
    }).returning();

    const slug = `${username}-workspace-${crypto.randomBytes(4).toString("hex")}`;
    const [workspace] = await db.insert(workspaces).values({
      name: `${displayName}'s Workspace`,
      slug,
      ownerId: user.id,
    }).returning();

    await db.insert(workspaceMembers).values({
      workspaceId: workspace.id,
      userId: user.id,
      role: "admin",
      joinedAt: new Date(),
      status: "active",
    });

    console.log(`Created QA user "${username}" with workspace "${workspace.name}" (id: ${workspace.id})`);
  }

  console.log("QA user seeding complete");
}
