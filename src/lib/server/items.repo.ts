import type { GroceryPriority, GroceryUnit } from "@/types/grocery";
import { and, desc, eq } from "drizzle-orm";
import { db } from "./db/client";
import { groceryItems } from "./db/schema";

export type { GroceryPriority, GroceryUnit };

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
