import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { create } from "zustand";

export type GroceryCategory =
  | "Produce"
  | "Dairy"
  | "Bakery"
  | "Pantry"
  | "Snacks"
  | "Grains & Pulses"
  | "Spices"
  | "Household";
export type GroceryPriority = "low" | "medium" | "high";
export type GroceryUnit = "pcs" | "kg" | "liter";
export type GroupRole = "owner" | "member";

export type GroceryItem = {
  id: string;
  group_id?: string | null;
  created_by?: string | null;
  name: string;
  category: GroceryCategory;
  quantity: number;
  unit: GroceryUnit;
  price_etb: number;
  purchased: boolean;
  priority: GroceryPriority;
  updated_at?: number;
};

export type GroceryGroup = {
  id: string;
  name: string;
  invite_code: string;
  created_by: string;
  created_at: number;
  role: GroupRole;
  member_count: number;
};

export type GroupMember = {
  userId: string;
  role: GroupRole;
  joinedAt: number;
  displayName: string;
  email: string | null;
  imageUrl: string | null;
};

export type CreateItemInput = {
  name: string;
  category: GroceryCategory;
  quantity: number;
  unit: GroceryUnit;
  price_etb: number;
  priority: GroceryPriority;
};

type ItemsResponse = { items: GroceryItem[]; groupId?: string };
type ItemResponse = { item: GroceryItem };
type GroupsResponse = { groups: GroceryGroup[] };
type GroupResponse = { group: GroceryGroup };
type GroupMembersResponse = { members: GroupMember[] };
type OkResponse = { ok: boolean };
type ErrorPayload = { error?: string };

const ACTIVE_GROUP_STORAGE_KEY = "grocify_active_group_id";

async function readSavedGroupId(): Promise<string | null> {
  try {
    if (Platform.OS === "web") {
      return typeof window !== "undefined"
        ? window.localStorage.getItem(ACTIVE_GROUP_STORAGE_KEY)
        : null;
    }
    return await SecureStore.getItemAsync(ACTIVE_GROUP_STORAGE_KEY);
  } catch {
    return null;
  }
}

async function persistGroupId(groupId: string | null): Promise<void> {
  try {
    if (Platform.OS === "web") {
      if (typeof window === "undefined") return;
      if (groupId) {
        window.localStorage.setItem(ACTIVE_GROUP_STORAGE_KEY, groupId);
      } else {
        window.localStorage.removeItem(ACTIVE_GROUP_STORAGE_KEY);
      }
      return;
    }
    if (groupId) {
      await SecureStore.setItemAsync(ACTIVE_GROUP_STORAGE_KEY, groupId);
    } else {
      await SecureStore.deleteItemAsync(ACTIVE_GROUP_STORAGE_KEY);
    }
  } catch {
    // Ignore storage write failures; in-memory state still works.
  }
}

type GroceryStore = {
  items: GroceryItem[];
  groups: GroceryGroup[];
  activeGroupId: string | null;
  isLoading: boolean;
  isGroupsLoading: boolean;
  error: string | null;
  loadWorkspace: () => Promise<void>;
  loadGroups: () => Promise<string | null>;
  setActiveGroup: (groupId: string) => Promise<void>;
  createGroup: (name: string) => Promise<GroceryGroup>;
  joinGroup: (inviteCode: string) => Promise<GroceryGroup>;
  fetchGroupMembers: (groupId: string) => Promise<GroupMember[]>;
  loadItems: (groupIdOverride?: string) => Promise<void>;
  addItem: (input: CreateItemInput) => Promise<GroceryItem | void>;
  updateQuantity: (id: string, quantity: number) => Promise<void>;
  togglePurchased: (id: string) => Promise<void>;
  removeItem: (id: string) => Promise<void>;
  clearPurchased: () => Promise<void>;
  resetStore: () => void;
};

function normalizeQuantity(quantity: number): number {
  if (!Number.isFinite(quantity)) {
    return 1;
  }
  return Math.max(1, Math.floor(quantity));
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong";
}

const API_BASE_URL = (process.env.EXPO_PUBLIC_API_URL ?? "").replace(/\/+$/, "");

let authTokenGetter: (() => Promise<string | null>) | null = null;

/** Registers a Clerk token getter so all API calls attach Authorization: Bearer <token>. */
export function setAuthTokenGetter(
  getter: (() => Promise<string | null>) | null
) {
  authTokenGetter = getter;
}

/** Sends a JSON API request, extracting server error messages before throwing. */
async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const token = authTokenGetter ? await authTokenGetter() : null;
  const headers = new Headers(init?.headers);
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const targetUrl = url.startsWith("http") ? url : `${API_BASE_URL}${url}`;
  const res = await fetch(targetUrl, { ...init, headers });
  let raw: unknown = null;

  try {
    raw = await res.json();
  } catch {
    // Non-JSON response (e.g., 502 HTML or empty body) handled by res.ok check.
  }

  if (!res.ok) {
    const serverError =
      raw &&
      typeof raw === "object" &&
      "error" in raw &&
      typeof (raw as ErrorPayload).error === "string"
        ? (raw as ErrorPayload).error
        : null;

    throw new Error(serverError || `Request failed (${res.status})`);
  }

  return raw as T;
}

export const useGroceryStore = create<GroceryStore>()((set, get) => ({
  items: [],
  groups: [],
  activeGroupId: null,
  isLoading: false,
  isGroupsLoading: false,
  error: null,

  loadGroups: async () => {
    set({ isGroupsLoading: true });
    try {
      const payload = await requestJson<GroupsResponse>("/api/groups");
      const groups = payload.groups;
      const currentActive = get().activeGroupId;
      const savedGroupId = currentActive ? null : await readSavedGroupId();

      const preferredId = currentActive ?? savedGroupId;
      const resolvedId =
        preferredId && groups.some((g) => g.id === preferredId)
          ? preferredId
          : (groups[0]?.id ?? null);

      set({ groups, activeGroupId: resolvedId });
      await persistGroupId(resolvedId);
      return resolvedId;
    } catch (error) {
      console.error("Error loading groups:", error);
      set({ error: getErrorMessage(error) });
      return get().activeGroupId;
    } finally {
      set({ isGroupsLoading: false });
    }
  },

  loadWorkspace: async () => {
    const groupId = await get().loadGroups();
    if (groupId) {
      await get().loadItems(groupId);
    }
  },

  setActiveGroup: async (groupId) => {
    if (!groupId || groupId === get().activeGroupId) return;
    set({ activeGroupId: groupId, items: [], error: null });
    await persistGroupId(groupId);
    await get().loadItems(groupId);
  },

  createGroup: async (name) => {
    const payload = await requestJson<GroupResponse>("/api/groups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim() }),
    });

    const created = payload.group;
    set((state) => ({
      groups: [...state.groups, created],
      activeGroupId: created.id,
      items: [],
      error: null,
    }));
    await persistGroupId(created.id);
    return created;
  },

  joinGroup: async (inviteCode) => {
    const payload = await requestJson<GroupResponse>("/api/groups/join", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ inviteCode: inviteCode.trim() }),
    });

    const joined = payload.group;
    set((state) => {
      const exists = state.groups.some((g) => g.id === joined.id);
      return {
        groups: exists
          ? state.groups.map((g) => (g.id === joined.id ? joined : g))
          : [...state.groups, joined],
        activeGroupId: joined.id,
        items: [],
        error: null,
      };
    });
    await persistGroupId(joined.id);
    await get().loadItems(joined.id);
    return joined;
  },

  fetchGroupMembers: async (groupId) => {
    const payload = await requestJson<GroupMembersResponse>(
      `/api/groups/${encodeURIComponent(groupId)}/members`
    );
    return payload.members;
  },

  loadItems: async (groupIdOverride) => {
    set({ isLoading: true, error: null });
    try {
      let targetGroupId = groupIdOverride ?? get().activeGroupId;
      if (!targetGroupId) {
        targetGroupId = await get().loadGroups();
      }
      const query = targetGroupId
        ? `?groupId=${encodeURIComponent(targetGroupId)}`
        : "";
      const payload = await requestJson<ItemsResponse>(`/api/items${query}`);
      set((state) => ({
        items: payload.items,
        activeGroupId: state.activeGroupId ?? payload.groupId ?? null,
      }));
    } catch (error) {
      console.error("Error loading items:", error);
      set({ error: getErrorMessage(error) });
    } finally {
      set({ isLoading: false });
    }
  },

  addItem: async (input) => {
    set({ error: null });
    try {
      let targetGroupId = get().activeGroupId;
      if (!targetGroupId) {
        targetGroupId = await get().loadGroups();
      }

      const payload = await requestJson<ItemResponse>("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          groupId: targetGroupId ?? undefined,
          name: input.name,
          category: input.category,
          quantity: normalizeQuantity(input.quantity),
          unit: input.unit,
          price_etb: Math.max(0, Math.round(input.price_etb || 0)),
          priority: input.priority,
        }),
      });

      set((state) => ({ items: [payload.item, ...state.items] }));
      return payload.item;
    } catch (error) {
      console.error("Error adding item:", error);
      set({ error: getErrorMessage(error) });
    }
  },

  updateQuantity: async (id, quantity) => {
    const nextQuantity = normalizeQuantity(quantity);
    set({ error: null });

    try {
      const payload = await requestJson<ItemResponse>(`/api/items/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quantity: nextQuantity }),
      });

      set((state) => ({
        items: state.items.map((item) => (item.id === id ? payload.item : item)),
      }));
    } catch (error) {
      console.error("Error updating quantity:", error);
      set({ error: getErrorMessage(error) });
    }
  },

  togglePurchased: async (id) => {
    const currentItem = get().items.find((item) => item.id === id);
    if (!currentItem) return;

    const nextPurchased = !currentItem.purchased;
    set({ error: null });

    try {
      const payload = await requestJson<ItemResponse>(`/api/items/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ purchased: nextPurchased }),
      });

      set((state) => ({
        items: state.items.map((item) => (item.id === id ? payload.item : item)),
      }));
    } catch (error) {
      console.error("Error toggling purchased:", error);
      set({ error: getErrorMessage(error) });
    }
  },

  removeItem: async (id) => {
    set({ error: null });
    try {
      await requestJson<OkResponse>(`/api/items/${id}`, { method: "DELETE" });
      set((state) => ({
        items: state.items.filter((item) => item.id !== id),
      }));
    } catch (error) {
      console.error("Error removing item:", error);
      set({ error: getErrorMessage(error) });
    }
  },

  clearPurchased: async () => {
    set({ error: null });
    try {
      const targetGroupId = get().activeGroupId;
      await requestJson<OkResponse>("/api/items/clear-purchased", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ groupId: targetGroupId ?? undefined }),
      });
      set((state) => ({
        items: state.items.filter((item) => !item.purchased),
      }));
    } catch (error) {
      console.error("Error clearing purchased:", error);
      set({ error: getErrorMessage(error) });
    }
  },

  resetStore: () => {
    set({
      items: [],
      groups: [],
      activeGroupId: null,
      isLoading: false,
      isGroupsLoading: false,
      error: null,
    });
    void persistGroupId(null);
  },
}));
