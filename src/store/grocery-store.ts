import { create } from "zustand";

export type GroceryCategory =
  | "Produce"
  | "Dairy"
  | "Bakery"
  | "Pantry"
  | "Snacks";
export type GroceryPriority = "low" | "medium" | "high";

export type GroceryItem = {
  id: string;
  name: string;
  category: GroceryCategory;
  quantity: number;
  purchased: boolean;
  priority: GroceryPriority;
  updated_at?: number;
};

export type CreateItemInput = {
  name: string;
  category: GroceryCategory;
  quantity: number;
  priority: GroceryPriority;
};

type ItemsResponse = { items: GroceryItem[] };
type ItemResponse = { item: GroceryItem };
type OkResponse = { ok: boolean };
type ErrorPayload = { error?: string };

type GroceryStore = {
  items: GroceryItem[];
  isLoading: boolean;
  error: string | null;
  loadItems: () => Promise<void>;
  addItem: (input: CreateItemInput) => Promise<GroceryItem | void>;
  updateQuantity: (id: string, quantity: number) => Promise<void>;
  togglePurchased: (id: string) => Promise<void>;
  removeItem: (id: string) => Promise<void>;
  clearPurchased: () => Promise<void>;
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
  isLoading: false,
  error: null,

  loadItems: async () => {
    set({ isLoading: true, error: null });
    try {
      const payload = await requestJson<ItemsResponse>("/api/items");
      set({ items: payload.items });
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
      const payload = await requestJson<ItemResponse>("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: input.name,
          category: input.category,
          quantity: normalizeQuantity(input.quantity),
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
      await requestJson<OkResponse>("/api/items/clear-purchased", {
        method: "POST",
      });
      set((state) => ({
        items: state.items.filter((item) => !item.purchased),
      }));
    } catch (error) {
      console.error("Error clearing purchased:", error);
      set({ error: getErrorMessage(error) });
    }
  },
}));
