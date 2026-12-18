import { createClerkClient, verifyToken } from "@clerk/backend";
import { ensureDefaultGroup, isGroupMember } from "./db-actions";

export type JsonObject = Record<string, unknown>;

type AuthResult =
  | { ok: true; userId: string }
  | { ok: false; response: Response };

/** Returns a configured Clerk Backend client using CLERK_SECRET_KEY. */
export function getClerkClient() {
  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!secretKey) {
    throw new Error("Missing CLERK_SECRET_KEY environment variable");
  }
  return createClerkClient({ secretKey });
}

/** Verifies the Clerk Bearer token on incoming API requests, returning 401 when missing or invalid. */
export async function requireAuth(request: Request): Promise<AuthResult> {
  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!secretKey) {
    return {
      ok: false,
      response: handleApiError(
        "requireAuth",
        new Error("Missing CLERK_SECRET_KEY environment variable"),
        "Server authentication is not configured."
      ),
    };
  }

  const authHeader = request.headers.get("authorization");
  const token = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  if (!token) {
    return {
      ok: false,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  try {
    const payload = await verifyToken(token, { secretKey });
    if (!payload.sub) {
      return {
        ok: false,
        response: Response.json({ error: "Unauthorized" }, { status: 401 }),
      };
    }
    return { ok: true, userId: payload.sub };
  } catch {
    return {
      ok: false,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
}

/** Returns a standardized 403 Forbidden response when a user lacks group access. */
export function forbiddenResponse(
  message = "You do not have access to this group."
): Response {
  return Response.json({ error: message }, { status: 403 });
}

type GroupAuthResult =
  | { ok: true; groupId: string }
  | { ok: false; response: Response };

/**
 * Resolves and verifies the target groupId for a signed-in user.
 * When groupId is provided, enforces membership (403 if not a member);
 * when omitted, falls back to the user's default personal group.
 */
export async function resolveAuthorizedGroupId(
  userId: string,
  requestedGroupId?: string | null
): Promise<GroupAuthResult> {
  const trimmed = requestedGroupId?.trim();
  if (trimmed) {
    const member = await isGroupMember(trimmed, userId);
    if (!member) {
      return { ok: false, response: forbiddenResponse() };
    }
    return { ok: true, groupId: trimmed };
  }

  const defaultGroupId = await ensureDefaultGroup(userId);
  return { ok: true, groupId: defaultGroupId };
}

type ParseJsonResult =
  | { ok: true; data: JsonObject }
  | { ok: false; response: Response };

/** Safely parses a JSON object body, returning 400 Bad Request on malformed payloads. */
export async function parseJsonBody(request: Request): Promise<ParseJsonResult> {
  try {
    const raw: unknown = await request.json();

    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return {
        ok: false,
        response: Response.json(
          { error: "Request body must be a JSON object." },
          { status: 400 }
        ),
      };
    }

    return { ok: true, data: raw as JsonObject };
  } catch {
    return {
      ok: false,
      response: Response.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      ),
    };
  }
}

/** Logs the full error on the server terminal/cloud logs and returns a safe 500 JSON response. */
export function handleApiError(
  scope: string,
  error: unknown,
  fallbackMessage: string
): Response {
  console.error(`[${scope}]`, error);
  return Response.json({ error: fallbackMessage }, { status: 500 });
}
