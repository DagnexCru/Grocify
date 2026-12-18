import {
  handleApiError,
  parseJsonBody,
  requireAuth,
} from "@/lib/server/api-helpers";
import { joinGroupByInviteCode } from "@/lib/server/db-actions";

export async function POST(request: Request) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonBody(request);
  if (!parsed.ok) return parsed.response;

  const { inviteCode } = parsed.data;
  if (typeof inviteCode !== "string" || !inviteCode.trim()) {
    return Response.json(
      { error: "Invite code is required." },
      { status: 400 }
    );
  }

  try {
    const group = await joinGroupByInviteCode(auth.userId, inviteCode);
    if (!group) {
      return Response.json(
        { error: "No group found with that invite code." },
        { status: 404 }
      );
    }

    return Response.json({ group });
  } catch (error) {
    return handleApiError(
      "POST /api/groups/join",
      error,
      "Failed to join group"
    );
  }
}
