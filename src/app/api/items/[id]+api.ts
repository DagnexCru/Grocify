import {
  forbiddenResponse,
  handleApiError,
  parseJsonBody,
  requireAuth,
} from "@/lib/server/api-helpers";
import {
  deleteGroceryItem,
  getGroceryItemById,
  isGroupMember,
  updateGroceryItemFields,
} from "@/lib/server/db-actions";

export async function PATCH(request: Request, { id }: { id: string }) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonBody(request);
  if (!parsed.ok) return parsed.response;

  const { quantity, purchased, price_etb, unit } = parsed.data;

  if (
    quantity === undefined &&
    purchased === undefined &&
    price_etb === undefined &&
    unit === undefined
  ) {
    return Response.json(
      { error: "Provide at least one field to update." },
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

  if (
    price_etb !== undefined &&
    (typeof price_etb !== "number" ||
      !Number.isFinite(price_etb) ||
      price_etb < 0)
  ) {
    return Response.json(
      { error: "Price (ETB) must be a valid non-negative number." },
      { status: 400 }
    );
  }

  if (
    unit !== undefined &&
    (typeof unit !== "string" ||
      !["pcs", "kg", "liter"].includes(unit.trim().toLowerCase()))
  ) {
    return Response.json(
      { error: "Unit must be pcs, kg, or liter." },
      { status: 400 }
    );
  }

  try {
    const existing = await getGroceryItemById(id);
    if (!existing) {
      return Response.json({ error: "Item not found." }, { status: 404 });
    }

    if (
      !existing.group_id ||
      !(await isGroupMember(existing.group_id, auth.userId))
    ) {
      return forbiddenResponse();
    }

    const item = await updateGroceryItemFields(id, existing.group_id, {
      quantity: quantity as number | undefined,
      purchased: purchased as boolean | undefined,
      price_etb: price_etb as number | undefined,
      unit: unit as string | undefined,
    });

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
    const existing = await getGroceryItemById(id);
    if (!existing) {
      return Response.json({ error: "Item not found." }, { status: 404 });
    }

    if (
      !existing.group_id ||
      !(await isGroupMember(existing.group_id, auth.userId))
    ) {
      return forbiddenResponse();
    }

    const deleted = await deleteGroceryItem(id, existing.group_id);

    if (!deleted.length) {
      return Response.json({ error: "Item not found." }, { status: 404 });
    }

    return Response.json({ ok: true });
  } catch (error) {
    return handleApiError("DELETE /api/items/[id]", error, "Failed to delete item");
  }
}
