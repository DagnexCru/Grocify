import PlannerFormCard from "@/components/planner/PlannerFormCard";
import PlannerHeroImage from "@/components/planner/PlannerHeroImage";
import TabScreenBackground from "@/components/TabScreenBackground";
import { useGroceryStore } from "@/store/grocery-store";
import { FontAwesome6 } from "@expo/vector-icons";
import { cssInterop } from "nativewind";
import { useMemo, useState } from "react";
import { RefreshControl, Text, useColorScheme, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { SafeAreaView } from "react-native-safe-area-context";

cssInterop(SafeAreaView, { className: "style" });

export default function PlannerScreen() {
  const items = useGroceryStore((state) => state.items);
  const loadWorkspace = useGroceryStore((state) => state.loadWorkspace);
  const isDark = useColorScheme() === "dark";
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    try {
      await loadWorkspace();
    } finally {
      setIsRefreshing(false);
    }
  };

  const { pendingCount, highPriorityCount, totalQuantity } = useMemo(() => {
    const pending = items.filter((item) => !item.purchased);
    return {
      pendingCount: pending.length,
      highPriorityCount: pending.filter((item) => item.priority === "high")
        .length,
      totalQuantity: pending.reduce((sum, item) => sum + item.quantity, 0),
    };
  }, [items]);

  const wandIconColor = isDark ? "#0A2416" : "#FFFFFF";

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["top"]}>
      <TabScreenBackground />

      <KeyboardAwareScrollView
        style={{ flex: 1 }}
        bottomOffset={80}
        contentContainerStyle={{ padding: 20, paddingBottom: 112, gap: 14 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={isDark ? "#34D399" : "#15803D"}
            colors={["#198744"]}
          />
        }
      >
        <View className="gap-4 rounded-3xl border border-border bg-card/70 p-5">
          <View className="flex-row items-start justify-between">
            <View className="flex-1 pr-4">
              <Text className="text-xs font-semibold uppercase tracking-[1.2px] text-muted-foreground">
                Grocery planner
              </Text>
              <Text className="mt-1 text-3xl font-bold leading-9 text-foreground">
                Plan smarter, shop calmer.
              </Text>
              <Text className="mt-2 text-sm leading-5 text-muted-foreground">
                Organize your next grocery run with categories, quantities, and
                priority in one place.
              </Text>
            </View>

            <View className="h-12 w-12 items-center justify-center rounded-2xl bg-primary">
              <FontAwesome6
                name="wand-magic-sparkles"
                size={18}
                color={wandIconColor}
              />
            </View>
          </View>

          <View className="flex-row gap-2">
            <View className="flex-1 rounded-2xl border border-border bg-background/80 p-3">
              <Text className="text-xs font-medium uppercase tracking-[1px] text-muted-foreground">
                Pending
              </Text>
              <Text className="mt-1 text-xl font-bold text-foreground">
                {pendingCount}
              </Text>
            </View>

            <View className="flex-1 rounded-2xl border border-border bg-background/80 p-3">
              <Text className="text-xs font-medium uppercase tracking-[1px] text-muted-foreground">
                High Priority
              </Text>
              <Text className="mt-1 text-xl font-bold text-foreground">
                {highPriorityCount}
              </Text>
            </View>

            <View className="flex-1 rounded-2xl border border-border bg-background/80 p-3">
              <Text className="text-xs font-medium uppercase tracking-[1px] text-muted-foreground">
                Units
              </Text>
              <Text className="mt-1 text-xl font-bold text-foreground">
                {totalQuantity}
              </Text>
            </View>
          </View>
        </View>

        <PlannerHeroImage />

        <View className="px-1">
          <Text className="text-sm font-semibold uppercase tracking-[1px] text-muted-foreground">
            Build your list
          </Text>
          <Text className="mt-1 text-sm text-muted-foreground">
            Add items with the right quantity, category, and urgency.
          </Text>
        </View>

        <PlannerFormCard />
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
}
