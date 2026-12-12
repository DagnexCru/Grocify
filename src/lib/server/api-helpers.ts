export type JsonObject = Record<string, unknown>;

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
