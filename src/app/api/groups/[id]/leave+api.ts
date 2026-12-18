import {
  forbiddenResponse,
  handleApiError,
  requireAuth,
} from "@/lib/server/api-helpers";
import { isGroupMember, leaveGroup } from "@/lib/server/db-actions";

export async function POST(request: Request, { id }: { id: string }) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;

  try {
    const member = await isGroupMember(id, auth.userId);
    if (!member) {
      return forbiddenResponse();
    }

    const result = await leaveGroup(id, auth.userId);
    if (!result.ok) {
      return Response.json(
        { error: "You cannot leave your only list." },
        { status: 400 }
      );
    }

    return Response.json({ ok: true });
  } catch (error) {
    return handleApiError(
      "POST /api/groups/[id]/leave",
      error,
      "Failed to leave group"
    );
  }
}
