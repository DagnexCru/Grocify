import type {
  CreateItemInput,
  GroceryGroup,
  GroceryItem,
} from "@/store/grocery-store";
import AsyncStorage from "@react-native-async-storage/async-storage";

const GROUPS_CACHE_KEY = "grocify_cache_groups_v1";
const ITEMS_CACHE_PREFIX = "grocify_cache_items_v1_";
const QUEUE_CACHE_KEY = "grocify_offline_queue_v1";

export type OfflineMutation =
  | {
      id: string;
      type: "add";
      groupId: string;
      tempId: string;
      input: CreateItemInput;
      createdAt: number;
    }
  | {
      id: string;
      type: "update";
      itemId: string;
      updates: Partial<CreateItemInput> & { purchased?: boolean };
      createdAt: number;
    }
  | {
      id: string;
      type: "delete";
      itemId: string;
      createdAt: number;
    }
  | {
      id: string;
      type: "clearPurchased";
      groupId: string;
      createdAt: number;
    };

export async function readCachedGroups(): Promise<GroceryGroup[]> {
  try {
    const raw = await AsyncStorage.getItem(GROUPS_CACHE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as GroceryGroup[]) : [];
  } catch {
    return [];
  }
}

export async function writeCachedGroups(groups: GroceryGroup[]): Promise<void> {
  try {
    await AsyncStorage.setItem(GROUPS_CACHE_KEY, JSON.stringify(groups));
  } catch {
    // Ignore storage write errors.
  }
}

export async function readCachedItems(groupId: string): Promise<GroceryItem[]> {
  try {
    const raw = await AsyncStorage.getItem(`${ITEMS_CACHE_PREFIX}${groupId}`);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as GroceryItem[]) : [];
  } catch {
    return [];
  }
}

export async function writeCachedItems(
  groupId: string,
  items: GroceryItem[]
): Promise<void> {
  try {
    await AsyncStorage.setItem(
      `${ITEMS_CACHE_PREFIX}${groupId}`,
      JSON.stringify(items)
    );
  } catch {
    // Ignore storage write errors.
  }
}

export async function readOfflineQueue(): Promise<OfflineMutation[]> {
  try {
    const raw = await AsyncStorage.getItem(QUEUE_CACHE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OfflineMutation[]) : [];
  } catch {
    return [];
  }
}

export async function writeOfflineQueue(
  queue: OfflineMutation[]
): Promise<void> {
  try {
    await AsyncStorage.setItem(QUEUE_CACHE_KEY, JSON.stringify(queue));
  } catch {
    // Ignore storage write errors.
  }
}

export async function enqueueOfflineMutation(
  mutation: OfflineMutation
): Promise<number> {
  const queue = await readOfflineQueue();
  queue.push(mutation);
  await writeOfflineQueue(queue);
  return queue.length;
}

export async function clearAllOfflineCache(): Promise<void> {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const grocifyKeys = keys.filter(
      (k) =>
        k === GROUPS_CACHE_KEY ||
        k === QUEUE_CACHE_KEY ||
        k.startsWith(ITEMS_CACHE_PREFIX)
    );
    if (grocifyKeys.length > 0) {
      await AsyncStorage.multiRemove(grocifyKeys);
    }
  } catch {
    // Ignore storage clear errors.
  }
}
