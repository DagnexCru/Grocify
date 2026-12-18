import {
  forbiddenResponse,
  getClerkClient,
  handleApiError,
  requireAuth,
} from "@/lib/server/api-helpers";
import { isGroupMember, listGroupMembershipRows } from "@/lib/server/db-actions";

export type GroupMemberProfile = {
  userId: string;
  role: "owner" | "member";
  joinedAt: number;
  displayName: string;
  email: string | null;
  imageUrl: string | null;
};

export async function GET(request: Request, { id }: { id: string }) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;

  try {
    const member = await isGroupMember(id, auth.userId);
    if (!member) {
      return forbiddenResponse();
    }

    const rows = await listGroupMembershipRows(id);
    const userIds = rows.map((row) => row.user_id);

    const userMap = new Map<
      string,
      { displayName: string; email: string | null; imageUrl: string | null }
    >();

    if (userIds.length > 0) {
      try {
        const clerk = getClerkClient();
        const { data: users } = await clerk.users.getUserList({
          userId: userIds,
          limit: 100,
        });

        for (const user of users) {
          const email =
            user.emailAddresses.find((e) => e.id === user.primaryEmailAddressId)
              ?.emailAddress ??
            user.emailAddresses[0]?.emailAddress ??
            null;
          const fullName = [user.firstName, user.lastName]
            .filter(Boolean)
            .join(" ")
            .trim();
          const displayName =
            fullName ||
            user.username ||
            (email ? email.split("@")[0] : null) ||
            "Member";

          userMap.set(user.id, {
            displayName,
            email,
            imageUrl: user.imageUrl || null,
          });
        }
      } catch (clerkError) {
        // Fallback gracefully to basic member labels if Clerk API is temporarily unreachable.
        console.warn("[GET /api/groups/[id]/members] Clerk lookup failed:", clerkError);
      }
    }

    const members: GroupMemberProfile[] = rows.map((row) => {
      const profile = userMap.get(row.user_id);
      return {
        userId: row.user_id,
        role: row.role === "owner" ? "owner" : "member",
        joinedAt: row.joined_at,
        displayName:
          profile?.displayName ??
          (row.user_id === auth.userId ? "You" : "Member"),
        email: profile?.email ?? null,
        imageUrl: profile?.imageUrl ?? null,
      };
    });

    return Response.json({ members });
  } catch (error) {
    return handleApiError(
      "GET /api/groups/[id]/members",
      error,
      "Failed to load group members"
    );
  }
}
