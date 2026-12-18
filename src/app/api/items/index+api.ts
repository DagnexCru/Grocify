import {
  handleApiError,
  parseJsonBody,
  requireAuth,
  resolveAuthorizedGroupId,
} from "@/lib/server/api-helpers";
import { createGroceryItem, listGroceryItems } from "@/lib/server/db-actions";

export async function GET(request: Request) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;

  try {
    const url = new URL(request.url);
    const requestedGroupId = url.searchParams.get("groupId");
    const groupAuth = await resolveAuthorizedGroupId(
      auth.userId,
      requestedGroupId
    );
    if (!groupAuth.ok) return groupAuth.response;

    const items = await listGroceryItems(groupAuth.groupId);
    return Response.json({ items, groupId: groupAuth.groupId });
  } catch (error) {
    return handleApiError("GET /api/items", error, "Failed to fetch items");
  }
}

export async function POST(request: Request) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonBody(request);
  if (!parsed.ok) return parsed.response;

  const { name, category, quantity, priority, groupId } = parsed.data;

  if (groupId !== undefined && typeof groupId !== "string") {
    return Response.json(
      { error: "groupId must be a string." },
      { status: 400 }
    );
  }

  if (
    typeof name !== "string" ||
    !name.trim() ||
    typeof category !== "string" ||
    !category.trim() ||
    typeof priority !== "string" ||
    !priority.trim()
  ) {
    return Response.json(
      { error: "Please provide all required fields." },
      { status: 400 }
    );
  }

  let normalizedQuantity = 1;
  if (quantity !== undefined) {
    if (typeof quantity !== "number" || !Number.isFinite(quantity)) {
      return Response.json(
        { error: "Quantity must be a valid number." },
        { status: 400 }
      );
    }
    normalizedQuantity = quantity;
  }

  try {
    const groupAuth = await resolveAuthorizedGroupId(auth.userId, groupId);
    if (!groupAuth.ok) return groupAuth.response;

    const item = await createGroceryItem({
      groupId: groupAuth.groupId,
      userId: auth.userId,
      name,
      category,
      quantity: normalizedQuantity,
      priority,
    });
    return Response.json({ item }, { status: 201 });
  } catch (error) {
    return handleApiError("POST /api/items", error, "Failed to create item");
  }
}
