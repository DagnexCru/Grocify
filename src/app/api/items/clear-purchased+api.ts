import {
  handleApiError,
  requireAuth,
  resolveAuthorizedGroupId,
} from "@/lib/server/api-helpers";
import { clearPurchasedItems } from "@/lib/server/db-actions";

export async function POST(request: Request) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;

  let requestedGroupId: string | undefined;
  try {
    const rawText = await request.text();
    if (rawText.trim()) {
      const parsed: unknown = JSON.parse(rawText);
      if (
        !parsed ||
        typeof parsed !== "object" ||
        Array.isArray(parsed) ||
        ("groupId" in parsed &&
          parsed.groupId !== undefined &&
          typeof parsed.groupId !== "string")
      ) {
        return Response.json(
          { error: "Invalid request body." },
          { status: 400 }
        );
      }
      if ("groupId" in parsed && typeof parsed.groupId === "string") {
        requestedGroupId = parsed.groupId;
      }
    }
  } catch {
    return Response.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  try {
    const groupAuth = await resolveAuthorizedGroupId(
      auth.userId,
      requestedGroupId
    );
    if (!groupAuth.ok) return groupAuth.response;

    await clearPurchasedItems(groupAuth.groupId);
    return Response.json({ ok: true });
  } catch (error) {
    return handleApiError(
      "POST /api/items/clear-purchased",
      error,
      "Failed to clear completed items"
    );
  }
}
