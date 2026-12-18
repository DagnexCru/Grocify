import {
  clearAllOfflineCache,
  enqueueOfflineMutation,
  readCachedGroups,
  readCachedItems,
  readOfflineQueue,
  writeCachedGroups,
  writeCachedItems,
  writeOfflineQueue,
} from "@/lib/offline-cache";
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

function isNetworkError(error: unknown): boolean {
  if (error instanceof TypeError) return true;
  if (!(error instanceof Error)) return false;
  const msg = error.message.toLowerCase();
  return (
    msg.includes("network request failed") ||
    msg.includes("failed to fetch") ||
    msg.includes("fetch failed") ||
    msg.includes("failed to connect") ||
    msg.includes("connectexception") ||
    msg.includes("econnrefused") ||
    msg.includes("enetunreach") ||
    msg.includes("networkerror") ||
    msg.includes("aborted") ||
    msg.includes("timeout") ||
    msg.includes("offline")
  );
}

type GroceryStore = {
  items: GroceryItem[];
  groups: GroceryGroup[];
  activeGroupId: string | null;
  isLoading: boolean;
  isGroupsLoading: boolean;
  isOffline: boolean;
  pendingSyncCount: number;
  error: string | null;
  loadWorkspace: () => Promise<void>;
  loadGroups: () => Promise<string | null>;
  setActiveGroup: (groupId: string) => Promise<void>;
  createGroup: (name: string) => Promise<GroceryGroup>;
  joinGroup: (inviteCode: string) => Promise<GroceryGroup>;
  leaveGroup: (groupId: string) => Promise<void>;
  fetchGroupMembers: (groupId: string) => Promise<GroupMember[]>;
  syncPendingQueue: () => Promise<void>;
  loadItems: (groupIdOverride?: string) => Promise<void>;
  addItem: (input: CreateItemInput) => Promise<GroceryItem | void>;
  updateItem: (
    id: string,
    updates: Partial<CreateItemInput>
  ) => Promise<GroceryItem | void>;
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
  let token: string | null = null;
  if (authTokenGetter) {
    try {
      token = await authTokenGetter();
    } catch {
      token = null;
    }
  }

  const headers = new Headers(init?.headers);
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);
  const targetUrl = url.startsWith("http") ? url : `${API_BASE_URL}${url}`;

  let res: Response;
  try {
    res = await fetch(targetUrl, {
      ...init,
      headers,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeoutId);
  }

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
  isOffline: false,
  pendingSyncCount: 0,
  error: null,

  syncPendingQueue: async () => {
    const queue = await readOfflineQueue();
    set({ pendingSyncCount: queue.length });
    if (queue.length === 0) return;

    const tempIdMap = new Map<string, string>();
    const remaining = [...queue];

    for (const mutation of queue) {
      try {
        if (mutation.type === "add") {
          const payload = await requestJson<ItemResponse>("/api/items", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              groupId: mutation.groupId,
              name: mutation.input.name,
              category: mutation.input.category,
              quantity: normalizeQuantity(mutation.input.quantity),
              unit: mutation.input.unit,
              price_etb: Math.max(0, Math.round(mutation.input.price_etb || 0)),
              priority: mutation.input.priority,
            }),
          });
          tempIdMap.set(mutation.tempId, payload.item.id);
        } else if (mutation.type === "update") {
          const targetId = tempIdMap.get(mutation.itemId) ?? mutation.itemId;
          await requestJson<ItemResponse>(`/api/items/${targetId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(mutation.updates),
          });
        } else if (mutation.type === "delete") {
          const targetId = tempIdMap.get(mutation.itemId) ?? mutation.itemId;
          await requestJson<OkResponse>(`/api/items/${targetId}`, {
            method: "DELETE",
          });
        } else if (mutation.type === "clearPurchased") {
          await requestJson<OkResponse>("/api/items/clear-purchased", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ groupId: mutation.groupId }),
          });
        }

        remaining.shift();
        await writeOfflineQueue(remaining);
        set({ pendingSyncCount: remaining.length, isOffline: false });
      } catch (error) {
        if (isNetworkError(error)) {
          set({ isOffline: true });
          break;
        }
        // Drop non-retryable 4xx/server errors so the queue does not stall forever.
        remaining.shift();
        await writeOfflineQueue(remaining);
        set({ pendingSyncCount: remaining.length });
      }
    }
  },

  loadGroups: async () => {
    set({ isGroupsLoading: true });
    if (get().groups.length === 0) {
      const cachedGroups = await readCachedGroups();
      if (cachedGroups.length > 0) {
        const savedId = await readSavedGroupId();
        const resolved =
          savedId && cachedGroups.some((g) => g.id === savedId)
            ? savedId
            : cachedGroups[0].id;
        set({ groups: cachedGroups, activeGroupId: resolved });
      }
    }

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

      set({ groups, activeGroupId: resolvedId, isOffline: false });
      await writeCachedGroups(groups);
      await persistGroupId(resolvedId);
      return resolvedId;
    } catch (error) {
      if (isNetworkError(error)) {
        set({ isOffline: true });
        return get().activeGroupId;
      }
      console.error("Error loading groups:", error);
      set({ error: getErrorMessage(error) });
      return get().activeGroupId;
    } finally {
      set({ isGroupsLoading: false });
    }
  },

  loadWorkspace: async () => {
    await get().syncPendingQueue();
    const groupId = await get().loadGroups();
    if (groupId) {
      await get().loadItems(groupId);
    }
  },

  setActiveGroup: async (groupId) => {
    if (!groupId || groupId === get().activeGroupId) return;
    const cached = await readCachedItems(groupId);
    set({ activeGroupId: groupId, items: cached, error: null });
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
    const nextGroups = [...get().groups, created];
    set({
      groups: nextGroups,
      activeGroupId: created.id,
      items: [],
      error: null,
      isOffline: false,
    });
    await writeCachedGroups(nextGroups);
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
    const exists = get().groups.some((g) => g.id === joined.id);
    const nextGroups = exists
      ? get().groups.map((g) => (g.id === joined.id ? joined : g))
      : [...get().groups, joined];

    set({
      groups: nextGroups,
      activeGroupId: joined.id,
      items: [],
      error: null,
      isOffline: false,
    });
    await writeCachedGroups(nextGroups);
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

  leaveGroup: async (groupId) => {
    await requestJson<OkResponse>(
      `/api/groups/${encodeURIComponent(groupId)}/leave`,
      { method: "POST" }
    );

    const remaining = get().groups.filter((g) => g.id !== groupId);
    const nextActiveId =
      get().activeGroupId === groupId
        ? (remaining[0]?.id ?? null)
        : get().activeGroupId;

    set({
      groups: remaining,
      activeGroupId: nextActiveId,
      items: get().activeGroupId === groupId ? [] : get().items,
      error: null,
    });
    await writeCachedGroups(remaining);
    await persistGroupId(nextActiveId);
    if (nextActiveId) {
      await get().loadItems(nextActiveId);
    }
  },

  loadItems: async (groupIdOverride) => {
    set({ isLoading: true, error: null });
    let targetGroupId = groupIdOverride ?? get().activeGroupId;

    if (targetGroupId && get().items.length === 0) {
      const cached = await readCachedItems(targetGroupId);
      if (cached.length > 0) {
        set({ items: cached });
      }
    }

    try {
      if (!targetGroupId) {
        targetGroupId = await get().loadGroups();
      }
      const query = targetGroupId
        ? `?groupId=${encodeURIComponent(targetGroupId)}`
        : "";
      const payload = await requestJson<ItemsResponse>(`/api/items${query}`);
      const resolvedGroupId = targetGroupId ?? payload.groupId ?? null;
      set({
        items: payload.items,
        activeGroupId: get().activeGroupId ?? resolvedGroupId,
        isOffline: false,
      });
      if (resolvedGroupId) {
        await writeCachedItems(resolvedGroupId, payload.items);
      }
    } catch (error) {
      if (isNetworkError(error)) {
        set({ isOffline: true, error: null });
        return;
      }
      console.error("Error loading items:", error);
      set({ error: getErrorMessage(error) });
    } finally {
      set({ isLoading: false });
    }
  },

  addItem: async (input) => {
    set({ error: null });
    let targetGroupId = get().activeGroupId;
    if (!targetGroupId) {
      targetGroupId = await get().loadGroups();
    }
    if (!targetGroupId) return;

    const normalizedQty = normalizeQuantity(input.quantity);
    const normalizedPrice = Math.max(0, Math.round(input.price_etb || 0));
    const tempId = `offline-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const optimisticItem: GroceryItem = {
      id: tempId,
      group_id: targetGroupId,
      name: input.name.trim(),
      category: input.category,
      quantity: normalizedQty,
      unit: input.unit,
      price_etb: normalizedPrice,
      purchased: false,
      priority: input.priority,
      updated_at: Date.now(),
    };

    const nextItems = [optimisticItem, ...get().items];
    set({ items: nextItems });
    await writeCachedItems(targetGroupId, nextItems);

    try {
      const payload = await requestJson<ItemResponse>("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          groupId: targetGroupId,
          name: input.name,
          category: input.category,
          quantity: normalizedQty,
          unit: input.unit,
          price_etb: normalizedPrice,
          priority: input.priority,
        }),
      });

      const syncedItems = get().items.map((item) =>
        item.id === tempId ? payload.item : item
      );
      set({ items: syncedItems, isOffline: false });
      await writeCachedItems(targetGroupId, syncedItems);
      return payload.item;
    } catch (error) {
      if (isNetworkError(error)) {
        const count = await enqueueOfflineMutation({
          id: `mut-${Date.now()}`,
          type: "add",
          groupId: targetGroupId,
          tempId,
          input: {
            ...input,
            quantity: normalizedQty,
            price_etb: normalizedPrice,
          },
          createdAt: Date.now(),
        });
        set({ isOffline: true, pendingSyncCount: count, error: null });
        return optimisticItem;
      }
      console.error("Error adding item:", error);
      set({ error: getErrorMessage(error) });
    }
  },

  updateItem: async (id, updates) => {
    set({ error: null });
    const body: Record<string, unknown> = {};
    if (updates.name !== undefined) body.name = updates.name.trim();
    if (updates.category !== undefined) body.category = updates.category;
    if (updates.priority !== undefined) body.priority = updates.priority;
    if (updates.unit !== undefined) body.unit = updates.unit;
    if (updates.quantity !== undefined) {
      body.quantity = normalizeQuantity(updates.quantity);
    }
    if (updates.price_etb !== undefined) {
      body.price_etb = Math.max(0, Math.round(updates.price_etb));
    }

    const optimisticItems = get().items.map((item) =>
      item.id === id
        ? {
            ...item,
            ...(updates.name !== undefined ? { name: updates.name.trim() } : {}),
            ...(updates.category !== undefined ? { category: updates.category } : {}),
            ...(updates.priority !== undefined ? { priority: updates.priority } : {}),
            ...(updates.unit !== undefined ? { unit: updates.unit } : {}),
            ...(updates.quantity !== undefined
              ? { quantity: normalizeQuantity(updates.quantity) }
              : {}),
            ...(updates.price_etb !== undefined
              ? { price_etb: Math.max(0, Math.round(updates.price_etb)) }
              : {}),
            updated_at: Date.now(),
          }
        : item
    );
    set({ items: optimisticItems });
    const groupId = get().activeGroupId;
    if (groupId) await writeCachedItems(groupId, optimisticItems);

    try {
      const payload = await requestJson<ItemResponse>(`/api/items/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const syncedItems = get().items.map((item) =>
        item.id === id ? payload.item : item
      );
      set({ items: syncedItems, isOffline: false });
      if (groupId) await writeCachedItems(groupId, syncedItems);
      return payload.item;
    } catch (error) {
      if (isNetworkError(error)) {
        const count = await enqueueOfflineMutation({
          id: `mut-${Date.now()}`,
          type: "update",
          itemId: id,
          updates,
          createdAt: Date.now(),
        });
        set({ isOffline: true, pendingSyncCount: count, error: null });
        return optimisticItems.find((item) => item.id === id);
      }
      throw error;
    }
  },

  updateQuantity: async (id, quantity) => {
    const nextQuantity = normalizeQuantity(quantity);
    set({ error: null });

    const optimisticItems = get().items.map((item) =>
      item.id === id ? { ...item, quantity: nextQuantity } : item
    );
    set({ items: optimisticItems });
    const groupId = get().activeGroupId;
    if (groupId) await writeCachedItems(groupId, optimisticItems);

    try {
      const payload = await requestJson<ItemResponse>(`/api/items/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quantity: nextQuantity }),
      });

      const syncedItems = get().items.map((item) =>
        item.id === id ? payload.item : item
      );
      set({ items: syncedItems, isOffline: false });
      if (groupId) await writeCachedItems(groupId, syncedItems);
    } catch (error) {
      if (isNetworkError(error)) {
        const count = await enqueueOfflineMutation({
          id: `mut-${Date.now()}`,
          type: "update",
          itemId: id,
          updates: { quantity: nextQuantity },
          createdAt: Date.now(),
        });
        set({ isOffline: true, pendingSyncCount: count, error: null });
        return;
      }
      console.error("Error updating quantity:", error);
      set({ error: getErrorMessage(error) });
    }
  },

  togglePurchased: async (id) => {
    const currentItem = get().items.find((item) => item.id === id);
    if (!currentItem) return;

    const nextPurchased = !currentItem.purchased;
    set({ error: null });

    const optimisticItems = get().items.map((item) =>
      item.id === id ? { ...item, purchased: nextPurchased } : item
    );
    set({ items: optimisticItems });
    const groupId = get().activeGroupId;
    if (groupId) await writeCachedItems(groupId, optimisticItems);

    try {
      const payload = await requestJson<ItemResponse>(`/api/items/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ purchased: nextPurchased }),
      });

      const syncedItems = get().items.map((item) =>
        item.id === id ? payload.item : item
      );
      set({ items: syncedItems, isOffline: false });
      if (groupId) await writeCachedItems(groupId, syncedItems);
    } catch (error) {
      if (isNetworkError(error)) {
        const count = await enqueueOfflineMutation({
          id: `mut-${Date.now()}`,
          type: "update",
          itemId: id,
          updates: { purchased: nextPurchased },
          createdAt: Date.now(),
        });
        set({ isOffline: true, pendingSyncCount: count, error: null });
        return;
      }
      console.error("Error toggling purchased:", error);
      set({ error: getErrorMessage(error) });
    }
  },

  removeItem: async (id) => {
    set({ error: null });
    const optimisticItems = get().items.filter((item) => item.id !== id);
    set({ items: optimisticItems });
    const groupId = get().activeGroupId;
    if (groupId) await writeCachedItems(groupId, optimisticItems);

    try {
      await requestJson<OkResponse>(`/api/items/${id}`, { method: "DELETE" });
      set({ isOffline: false });
    } catch (error) {
      if (isNetworkError(error)) {
        const count = await enqueueOfflineMutation({
          id: `mut-${Date.now()}`,
          type: "delete",
          itemId: id,
          createdAt: Date.now(),
        });
        set({ isOffline: true, pendingSyncCount: count, error: null });
        return;
      }
      console.error("Error removing item:", error);
      set({ error: getErrorMessage(error) });
    }
  },

  clearPurchased: async () => {
    set({ error: null });
    const targetGroupId = get().activeGroupId;
    const optimisticItems = get().items.filter((item) => !item.purchased);
    set({ items: optimisticItems });
    if (targetGroupId) await writeCachedItems(targetGroupId, optimisticItems);

    try {
      await requestJson<OkResponse>("/api/items/clear-purchased", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ groupId: targetGroupId ?? undefined }),
      });
      set({ isOffline: false });
    } catch (error) {
      if (isNetworkError(error) && targetGroupId) {
        const count = await enqueueOfflineMutation({
          id: `mut-${Date.now()}`,
          type: "clearPurchased",
          groupId: targetGroupId,
          createdAt: Date.now(),
        });
        set({ isOffline: true, pendingSyncCount: count, error: null });
        return;
      }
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
      isOffline: false,
      pendingSyncCount: 0,
      error: null,
    });
    void persistGroupId(null);
    void clearAllOfflineCache();
  },
}));
