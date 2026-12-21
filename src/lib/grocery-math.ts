import type {
  GroceryItem,
  GroceryPriority,
  GroceryUnit,
} from "../types/grocery";

export function normalizeQuantity(quantity: number): number {
  if (!Number.isFinite(quantity)) {
    return 1;
  }
  return Math.max(1, Math.floor(quantity));
}

export function normalizePriority(priority: string): GroceryPriority {
  const normalized = priority.trim().toLowerCase();
  if (normalized === "high" || normalized === "medium" || normalized === "low") {
    return normalized;
  }
  return "medium";
}

export function normalizeUnit(unit?: string): GroceryUnit {
  const normalized = (unit ?? "").trim().toLowerCase();
  if (normalized === "kg" || normalized === "liter" || normalized === "pcs") {
    return normalized;
  }
  return "pcs";
}

export function normalizePriceEtb(price?: number): number {
  if (price === undefined || !Number.isFinite(price)) {
    return 0;
  }
  return Math.max(0, Math.round(price));
}

export type GroceryBudgetStats = {
  totalItems: number;
  completedCount: number;
  pendingCount: number;
  completionRate: number;
  estimatedEtb: number;
  spentEtb: number;
  remainingEtb: number;
  budgetRate: number;
};

/** Computes counts, completion rate, and ETB budget breakdown for a list of grocery items. */
export function calculateGroceryStats(
  items: Pick<GroceryItem, "quantity" | "price_etb" | "purchased">[]
): GroceryBudgetStats {
  const totalItems = items.length;
  let completedCount = 0;
  let estimatedEtb = 0;
  let spentEtb = 0;

  for (const item of items) {
    const lineTotal = item.quantity * (item.price_etb ?? 0);
    estimatedEtb += lineTotal;
    if (item.purchased) {
      completedCount += 1;
      spentEtb += lineTotal;
    }
  }

  const pendingCount = totalItems - completedCount;
  const completionRate = totalItems
    ? Math.min(100, Math.max(0, Math.round((completedCount / totalItems) * 100)))
    : 0;
  const budgetRate =
    estimatedEtb > 0
      ? Math.min(100, Math.max(0, Math.round((spentEtb / estimatedEtb) * 100)))
      : 0;

  return {
    totalItems,
    completedCount,
    pendingCount,
    completionRate,
    estimatedEtb,
    spentEtb,
    remainingEtb: Math.max(0, estimatedEtb - spentEtb),
    budgetRate,
  };
}
