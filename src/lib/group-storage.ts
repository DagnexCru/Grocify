import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const ACTIVE_GROUP_STORAGE_KEY = "grocify_active_group_id";

export async function readSavedGroupId(): Promise<string | null> {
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

export async function persistGroupId(groupId: string | null): Promise<void> {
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
