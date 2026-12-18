import {
  handleApiError,
  parseJsonBody,
  requireAuth,
} from "@/lib/server/api-helpers";
import { createGroup, listUserGroups } from "@/lib/server/db-actions";

export async function GET(request: Request) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;

  try {
    const groups = await listUserGroups(auth.userId);
    return Response.json({ groups });
  } catch (error) {
    return handleApiError("GET /api/groups", error, "Failed to load groups");
  }
}

export async function POST(request: Request) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonBody(request);
  if (!parsed.ok) return parsed.response;

  const { name } = parsed.data;
  if (typeof name !== "string" || !name.trim()) {
    return Response.json(
      { error: "Group name is required." },
      { status: 400 }
    );
  }

  if (name.trim().length > 40) {
    return Response.json(
      { error: "Group name must be 40 characters or fewer." },
      { status: 400 }
    );
  }

  try {
    const group = await createGroup(auth.userId, name);
    return Response.json({ group }, { status: 201 });
  } catch (error) {
    return handleApiError("POST /api/groups", error, "Failed to create group");
  }
}
