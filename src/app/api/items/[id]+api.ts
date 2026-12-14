import {
  handleApiError,
  parseJsonBody,
  requireAuth,
} from "@/lib/server/api-helpers";
import {
  deleteGroceryItem,
  setGroceryItemPurchased,
  updateGroceryItemQuantity,
} from "@/lib/server/db-actions";

export async function PATCH(request: Request, { id }: { id: string }) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonBody(request);
  if (!parsed.ok) return parsed.response;

  const { quantity, purchased } = parsed.data;

  if (quantity === undefined && purchased === undefined) {
    return Response.json(
      { error: "Provide either quantity or purchased to update." },
      { status: 400 }
    );
  }

  if (
    quantity !== undefined &&
    (typeof quantity !== "number" || !Number.isFinite(quantity))
  ) {
    return Response.json(
      { error: "Quantity must be a valid number." },
      { status: 400 }
    );
  }

  if (purchased !== undefined && typeof purchased !== "boolean") {
    return Response.json(
      { error: "Purchased must be a boolean." },
      { status: 400 }
    );
  }

  try {
    const item =
      quantity !== undefined
        ? await updateGroceryItemQuantity(id, quantity)
        : await setGroceryItemPurchased(id, purchased as boolean);

    if (!item) {
      return Response.json({ error: "Item not found." }, { status: 404 });
    }

    return Response.json({ item });
  } catch (error) {
    return handleApiError("PATCH /api/items/[id]", error, "Failed to update item");
  }
}

export async function DELETE(request: Request, { id }: { id: string }) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;

  try {
    const deleted = await deleteGroceryItem(id);

    if (!deleted.length) {
      return Response.json({ error: "Item not found." }, { status: 404 });
    }

    return Response.json({ ok: true });
  } catch (error) {
    return handleApiError("DELETE /api/items/[id]", error, "Failed to delete item");
  }
}
