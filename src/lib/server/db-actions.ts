import { desc, eq } from "drizzle-orm";
import { db } from "./db/client";
import { groceryItems } from "./db/schema";

export type GroceryPriority = "low" | "medium" | "high";

export type CreateGroceryItemInput = {
  name: string;
  category: string;
  quantity: number;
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

/** Fetches all grocery items sorted with the most recently updated item first. */
export const listGroceryItems = async () => {
  const rows = await db
    .select()
    .from(groceryItems)
    .orderBy(desc(groceryItems.updated_at));

  return rows;
};

/** Inserts a new grocery item after normalizing text, quantity, and priority fields. */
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
      name,
      category,
      quantity: normalizeQuantity(input.quantity),
      purchased: false,
      priority: normalizePriority(input.priority),
      updated_at: Date.now(),
    })
    .returning();

  return rows[0];
};

/** Marks a grocery item as purchased or unpurchased and bumps its updated timestamp. */
export const setGroceryItemPurchased = async (
  id: string,
  purchased: boolean
) => {
  const rows = await db
    .update(groceryItems)
    .set({ purchased, updated_at: Date.now() })
    .where(eq(groceryItems.id, id))
    .returning();

  if (!rows.length) return null;
  return rows[0];
};

/** Updates an item's quantity (clamped to integer >= 1) and bumps its updated timestamp. */
export const updateGroceryItemQuantity = async (
  id: string,
  quantity: number
) => {
  const rows = await db
    .update(groceryItems)
    .set({
      quantity: normalizeQuantity(quantity),
      updated_at: Date.now(),
    })
    .where(eq(groceryItems.id, id))
    .returning();

  if (!rows.length) return null;
  return rows[0];
};

/** Deletes a single grocery item by id and returns deleted id records. */
export const deleteGroceryItem = async (id: string) => {
  return db
    .delete(groceryItems)
    .where(eq(groceryItems.id, id))
    .returning({ id: groceryItems.id });
};

/** Deletes all items marked as purchased and returns deleted id records. */
export const clearPurchasedItems = async () => {
  return db
    .delete(groceryItems)
    .where(eq(groceryItems.purchased, true))
    .returning({ id: groceryItems.id });
};
