import CompletedItems from "@/components/list/CompletedItems";
import ListHeroCard from "@/components/list/ListHeroCard";
import PendingItemCard from "@/components/list/PendingItemCard";
import TabScreenBackground from "@/components/TabScreenBackground";
import { useGroceryStore } from "@/store/grocery-store";
import { cssInterop } from "nativewind";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  Text,
  TouchableOpacity,
  useColorScheme,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

cssInterop(SafeAreaView, { className: "style" });

export default function ListScreen() {
  const items = useGroceryStore((state) => state.items);
  const isLoading = useGroceryStore((state) => state.isLoading);
  const isOffline = useGroceryStore((state) => state.isOffline);
  const pendingSyncCount = useGroceryStore((state) => state.pendingSyncCount);
  const error = useGroceryStore((state) => state.error);
  const loadItems = useGroceryStore((state) => state.loadItems);
  const loadWorkspace = useGroceryStore((state) => state.loadWorkspace);

  const isDark = useColorScheme() === "dark";
  const [isRefreshing, setIsRefreshing] = useState(false);

  const pendingItems = useMemo(
    () => items.filter((item) => !item.purchased),
    [items]
  );

  const handleRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    try {
      await loadWorkspace();
    } finally {
      setIsRefreshing(false);
    }
  };

  const spinnerColor = isDark ? "#34D399" : "#15803D";

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["top"]}>
      <TabScreenBackground />

      <FlatList
        className="flex-1"
        data={pendingItems}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <PendingItemCard item={item} />}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20, paddingBottom: 112, gap: 14 }}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={spinnerColor}
            colors={["#198744"]}
          />
        }
        ListHeaderComponent={
          <View className="gap-3.5">
            <ListHeroCard />

            {isOffline || pendingSyncCount > 0 ? (
              <View className="flex-row items-center justify-between gap-3 rounded-2xl border border-border bg-secondary px-4 py-3">
                <Text className="flex-1 text-xs font-semibold text-secondary-foreground">
                  {isOffline
                    ? "Offline mode · Showing saved list"
                    : "Pending changes waiting to sync"}
                  {pendingSyncCount > 0
                    ? ` (${pendingSyncCount} pending)`
                    : ""}
                </Text>
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => void handleRefresh()}
                  className="rounded-xl bg-primary px-3 py-1.5"
                >
                  <Text className="text-xs font-bold text-primary-foreground">
                    Sync
                  </Text>
                </TouchableOpacity>
              </View>
            ) : null}

            {error ? (
              <View className="flex-row items-center justify-between gap-3 rounded-2xl border border-destructive-foreground/30 bg-destructive px-4 py-3">
                <Text className="flex-1 text-sm text-destructive-foreground">
                  {error}
                </Text>
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => void loadItems()}
                  className="rounded-xl bg-card px-3 py-1.5"
                >
                  <Text className="text-xs font-semibold text-foreground">
                    Retry
                  </Text>
                </TouchableOpacity>
              </View>
            ) : null}

            <View className="flex-row items-center justify-between px-1">
              <Text className="text-sm font-semibold uppercase tracking-[1px] text-muted-foreground">
                Shopping items
              </Text>
              <Text className="text-sm text-muted-foreground">
                {pendingItems.length} active
              </Text>
            </View>
          </View>
        }
        ListEmptyComponent={
          isLoading && items.length === 0 ? (
            <View className="items-center justify-center py-10">
              <ActivityIndicator size="large" color={spinnerColor} />
              <Text className="mt-3 text-sm text-muted-foreground">
                Loading your grocery list...
              </Text>
            </View>
          ) : (
            <View className="items-center rounded-3xl border border-border bg-card p-6">
              <Text className="text-base font-semibold text-card-foreground">
                No pending items
              </Text>
              <Text className="mt-1 text-center text-sm text-muted-foreground">
                Add new groceries from the Planner tab or pull down to refresh.
              </Text>
            </View>
          )
        }
        ListFooterComponent={<CompletedItems />}
      />
    </SafeAreaView>
  );
}
