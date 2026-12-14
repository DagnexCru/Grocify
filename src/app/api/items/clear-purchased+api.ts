import { handleApiError, requireAuth } from "@/lib/server/api-helpers";
import { clearPurchasedItems } from "@/lib/server/db-actions";

export async function POST(request: Request) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;

  try {
    await clearPurchasedItems();
    return Response.json({ ok: true });
  } catch (error) {
    return handleApiError(
      "POST /api/items/clear-purchased",
      error,
      "Failed to clear completed items"
    );
  }
}
