export type GroceryFormValidationResult =
  | {
      ok: true;
      name: string;
      quantity: number;
      price_etb: number;
    }
  | {
      ok: false;
      field: "name" | "quantity" | "price_etb";
      message: string;
    };

/** Shared validation for creating and editing grocery items (name, quantity >= 1, price_etb > 0). */
export function validateGroceryItemForm(input: {
  name: string;
  quantity: string;
  priceEtb: string;
}): GroceryFormValidationResult {
  const trimmedName = input.name.trim();
  if (!trimmedName) {
    return {
      ok: false,
      field: "name",
      message: "Please enter an item name before adding.",
    };
  }

  const parsedQty = Number(input.quantity || "1");
  if (!Number.isFinite(parsedQty) || parsedQty < 1) {
    return {
      ok: false,
      field: "quantity",
      message: "Quantity must be at least 1.",
    };
  }

  const parsedPrice = Number(input.priceEtb);
  if (
    !input.priceEtb.trim() ||
    !Number.isFinite(parsedPrice) ||
    parsedPrice <= 0
  ) {
    return {
      ok: false,
      field: "price_etb",
      message: "Please enter a valid price in ETB (greater than 0).",
    };
  }

  return {
    ok: true,
    name: trimmedName,
    quantity: Math.max(1, Math.floor(parsedQty)),
    price_etb: Math.round(parsedPrice),
  };
}
