import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "./db/client";
import { groceryItems, groupMembers, groups } from "./db/schema";

export type GroceryPriority = "low" | "medium" | "high";
export type GroceryUnit = "pcs" | "kg" | "liter";
export type GroupRole = "owner" | "member";

export type GroupSummary = {
  id: string;
  name: string;
  invite_code: string;
  created_by: string;
  created_at: number;
  role: GroupRole;
  member_count: number;
};

export type CreateGroceryItemInput = {
  groupId: string;
  userId: string;
  name: string;
  category: string;
  quantity: number;
  unit?: GroceryUnit | (string & {});
  price_etb?: number;
  priority: GroceryPriority | (string & {});
};

const INVITE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function normalizeQuantity(quantity: number): number {
  if (!Number.isFinite(quantity)) {
    return 1;
  }
  return Math.max(1, Math.floor(quantity));
}

function normalizePriority(priority: string): GroceryPriority {
  const normalized = priority.trim().toLowerCase();
  if (normalized === "high" || normalized === "medium" || normalized === "low") {
    return normalized;
  }
  return "medium";
}

function normalizeUnit(unit?: string): GroceryUnit {
  const normalized = (unit ?? "").trim().toLowerCase();
  if (normalized === "kg" || normalized === "liter" || normalized === "pcs") {
    return normalized;
  }
  return "pcs";
}

function normalizePriceEtb(price?: number): number {
  if (price === undefined || !Number.isFinite(price)) {
    return 0;
  }
  return Math.max(0, Math.round(price));
}

function generateInviteCode(length = 6): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let code = "";
  for (let i = 0; i < length; i++) {
    code += INVITE_ALPHABET[bytes[i] % INVITE_ALPHABET.length];
  }
  return code;
}

function normalizeInviteCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function normalizeRole(role: string): GroupRole {
  return role === "owner" ? "owner" : "member";
}

/** Inserts a new group + owner membership, retrying on rare invite_code collisions. */
async function insertGroupWithOwner(userId: string, name: string) {
  const now = Date.now();
  const groupId = crypto.randomUUID();

  for (let attempt = 0; attempt < 5; attempt++) {
    const inviteCode = generateInviteCode(6);
    try {
      const inserted = await db
        .insert(groups)
        .values({
          id: groupId,
          name,
          invite_code: inviteCode,
          created_by: userId,
          created_at: now,
        })
        .returning();

      const group = inserted[0];
      await db.insert(groupMembers).values({
        id: crypto.randomUUID(),
        group_id: group.id,
        user_id: userId,
        role: "owner",
        joined_at: now,
      });

      return group;
    } catch (error) {
      if (attempt === 4) {
        throw error;
      }
    }
  }

  throw new Error("Failed to generate a unique invite code.");
}

/** Returns true if the user belongs to the specified group. */
export const isGroupMember = async (
  groupId: string,
  userId: string
): Promise<boolean> => {
  const rows = await db
    .select({ id: groupMembers.id })
    .from(groupMembers)
    .where(
      and(eq(groupMembers.group_id, groupId), eq(groupMembers.user_id, userId))
    )
    .limit(1);

  return rows.length > 0;
};

/** Ensures the signed-in user has at least one personal group ("My List") and returns its id. */
export const ensureDefaultGroup = async (userId: string): Promise<string> => {
  const existing = await db
    .select({ group_id: groupMembers.group_id })
    .from(groupMembers)
    .where(eq(groupMembers.user_id, userId))
    .orderBy(asc(groupMembers.joined_at))
    .limit(1);

  if (existing.length > 0) {
    return existing[0].group_id;
  }

  const created = await insertGroupWithOwner(userId, "My List");
  return created.id;
};

/** Lists all groups the user is a member of, auto-creating "My List" on first visit. */
export const listUserGroups = async (
  userId: string
): Promise<GroupSummary[]> => {
  await ensureDefaultGroup(userId);

  const memberships = await db
    .select({
      id: groups.id,
      name: groups.name,
      invite_code: groups.invite_code,
      created_by: groups.created_by,
      created_at: groups.created_at,
      role: groupMembers.role,
      joined_at: groupMembers.joined_at,
    })
    .from(groupMembers)
    .innerJoin(groups, eq(groupMembers.group_id, groups.id))
    .where(eq(groupMembers.user_id, userId))
    .orderBy(asc(groupMembers.joined_at));

  if (!memberships.length) {
    return [];
  }

  const groupIds = memberships.map((m) => m.id);
  const countRows = await db
    .select({
      group_id: groupMembers.group_id,
      member_count: sql<number>`cast(count(*) as int)`,
    })
    .from(groupMembers)
    .where(inArray(groupMembers.group_id, groupIds))
    .groupBy(groupMembers.group_id);

  const countsByGroup = new Map(
    countRows.map((row) => [row.group_id, Number(row.member_count) || 1])
  );

  return memberships.map((m) => ({
    id: m.id,
    name: m.name,
    invite_code: m.invite_code,
    created_by: m.created_by,
    created_at: m.created_at,
    role: normalizeRole(m.role),
    member_count: countsByGroup.get(m.id) ?? 1,
  }));
};

/** Creates a new shared grocery group owned by the requesting user. */
export const createGroup = async (
  userId: string,
  rawName: string
): Promise<GroupSummary> => {
  const name = rawName.trim();
  if (!name) {
    throw new Error("Group name is required.");
  }
  if (name.length > 40) {
    throw new Error("Group name must be 40 characters or fewer.");
  }

  const group = await insertGroupWithOwner(userId, name);
  return {
    id: group.id,
    name: group.name,
    invite_code: group.invite_code,
    created_by: group.created_by,
    created_at: group.created_at,
    role: "owner",
    member_count: 1,
  };
};

/** Joins an existing group by invite code (idempotent if already a member). */
export const joinGroupByInviteCode = async (
  userId: string,
  rawInviteCode: string
): Promise<GroupSummary | null> => {
  const inviteCode = normalizeInviteCode(rawInviteCode);
  if (!inviteCode) {
    return null;
  }

  const found = await db
    .select()
    .from(groups)
    .where(eq(groups.invite_code, inviteCode))
    .limit(1);

  if (!found.length) {
    return null;
  }

  const group = found[0];
  await db
    .insert(groupMembers)
    .values({
      id: crypto.randomUUID(),
      group_id: group.id,
      user_id: userId,
      role: "member",
      joined_at: Date.now(),
    })
    .onConflictDoNothing({
      target: [groupMembers.group_id, groupMembers.user_id],
    });

  const members = await db
    .select({
      user_id: groupMembers.user_id,
      role: groupMembers.role,
    })
    .from(groupMembers)
    .where(eq(groupMembers.group_id, group.id));

  const currentMember = members.find((m) => m.user_id === userId);

  return {
    id: group.id,
    name: group.name,
    invite_code: group.invite_code,
    created_by: group.created_by,
    created_at: group.created_at,
    role: normalizeRole(currentMember?.role ?? "member"),
    member_count: members.length,
  };
};

/** Removes a user from a group unless it is their only remaining group. */
export const leaveGroup = async (
  groupId: string,
  userId: string
): Promise<{ ok: true } | { ok: false; reason: "last_group" }> => {
  const memberships = await db
    .select({ group_id: groupMembers.group_id })
    .from(groupMembers)
    .where(eq(groupMembers.user_id, userId));

  if (memberships.length <= 1) {
    return { ok: false, reason: "last_group" };
  }

  await db
    .delete(groupMembers)
    .where(
      and(eq(groupMembers.group_id, groupId), eq(groupMembers.user_id, userId))
    );

  return { ok: true };
};

/** Returns raw membership rows for a group ordered with owners first. */
export const listGroupMembershipRows = async (groupId: string) => {
  return db
    .select({
      id: groupMembers.id,
      user_id: groupMembers.user_id,
      role: groupMembers.role,
      joined_at: groupMembers.joined_at,
    })
    .from(groupMembers)
    .where(eq(groupMembers.group_id, groupId))
    .orderBy(asc(groupMembers.joined_at));
};

/** Fetches all grocery items for an authorized group sorted most recently updated first. */
export const listGroceryItems = async (groupId: string) => {
  return db
    .select()
    .from(groceryItems)
    .where(eq(groceryItems.group_id, groupId))
    .orderBy(desc(groceryItems.updated_at));
};

/** Fetches a single grocery item by id (used to verify group ownership before mutations). */
export const getGroceryItemById = async (id: string) => {
  const rows = await db
    .select()
    .from(groceryItems)
    .where(eq(groceryItems.id, id))
    .limit(1);

  return rows[0] ?? null;
};

/** Inserts a new grocery item scoped to the target group and creator. */
export const createGroceryItem = async (input: CreateGroceryItemInput) => {
  const name = input.name.trim();
  const category = input.category.trim();

  if (!name) {
    throw new Error("Item name is required.");
  }
  if (!category) {
    throw new Error("Item category is required.");
  }

  const rows = await db
    .insert(groceryItems)
    .values({
      id: crypto.randomUUID(),
      group_id: input.groupId,
      created_by: input.userId,
      name,
      category,
      quantity: normalizeQuantity(input.quantity),
      unit: normalizeUnit(input.unit),
      price_etb: normalizePriceEtb(input.price_etb),
      purchased: false,
      priority: normalizePriority(input.priority),
      updated_at: Date.now(),
    })
    .returning();

  return rows[0];
};

/** Updates one or more mutable fields of a grocery item within its group. */
export const updateGroceryItemFields = async (
  id: string,
  groupId: string,
  updates: {
    name?: string;
    category?: string;
    priority?: string;
    quantity?: number;
    purchased?: boolean;
    price_etb?: number;
    unit?: string;
  }
) => {
  const patch: {
    name?: string;
    category?: string;
    priority?: GroceryPriority;
    quantity?: number;
    purchased?: boolean;
    price_etb?: number;
    unit?: GroceryUnit;
    updated_at: number;
  } = {
    updated_at: Date.now(),
  };

  if (updates.name !== undefined) {
    const trimmed = updates.name.trim();
    if (!trimmed) throw new Error("Item name cannot be empty.");
    patch.name = trimmed;
  }
  if (updates.category !== undefined) {
    const trimmed = updates.category.trim();
    if (!trimmed) throw new Error("Item category cannot be empty.");
    patch.category = trimmed;
  }
  if (updates.priority !== undefined) {
    patch.priority = normalizePriority(updates.priority);
  }
  if (updates.quantity !== undefined) {
    patch.quantity = normalizeQuantity(updates.quantity);
  }
  if (updates.purchased !== undefined) {
    patch.purchased = updates.purchased;
  }
  if (updates.price_etb !== undefined) {
    patch.price_etb = normalizePriceEtb(updates.price_etb);
  }
  if (updates.unit !== undefined) {
    patch.unit = normalizeUnit(updates.unit);
  }

  const rows = await db
    .update(groceryItems)
    .set(patch)
    .where(and(eq(groceryItems.id, id), eq(groceryItems.group_id, groupId)))
    .returning();

  return rows[0] ?? null;
};

/** Deletes a single grocery item by id within its group. */
export const deleteGroceryItem = async (id: string, groupId: string) => {
  return db
    .delete(groceryItems)
    .where(and(eq(groceryItems.id, id), eq(groceryItems.group_id, groupId)))
    .returning({ id: groceryItems.id });
};

/** Deletes all purchased items within the specified group. */
export const clearPurchasedItems = async (groupId: string) => {
  return db
    .delete(groceryItems)
    .where(
      and(
        eq(groceryItems.group_id, groupId),
        eq(groceryItems.purchased, true)
      )
    )
    .returning({ id: groceryItems.id });
};
