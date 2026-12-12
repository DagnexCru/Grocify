import { handleApiError } from "@/lib/server/api-helpers";
import { clearPurchasedItems } from "@/lib/server/db-actions";

export async function POST() {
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
