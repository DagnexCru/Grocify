import { useGroceryStore } from "@/store/grocery-store";
import { FontAwesome6 } from "@expo/vector-icons";
import { useMemo } from "react";
import { Text, useColorScheme, View } from "react-native";

/** Displays pending, completed, total item counts and overall completion rate progress bar. */
export default function InsightsStatsSection() {
  const items = useGroceryStore((state) => state.items);
  const isDark = useColorScheme() === "dark";

  const { totalItems, completedItems, pendingItems, completionRate } =
    useMemo(() => {
      const total = items.length;
      const completed = items.filter((item) => item.purchased).length;
      const pending = total - completed;
      const rate = total ? Math.round((completed / total) * 100) : 0;
      return {
        totalItems: total,
        completedItems: completed,
        pendingItems: pending,
        completionRate: Math.min(100, Math.max(0, rate)),
      };
    }, [items]);

  const tileIconColor = isDark ? "#0A2416" : "#FFFFFF";
  const barWidth =
    completionRate === 0 ? "0%" : `${Math.max(4, completionRate)}%`;

  return (
    <>
      <View className="flex-row gap-2">
        <View className="flex-1 rounded-3xl border border-border bg-card p-4">
          <View className="h-8 w-8 items-center justify-center rounded-xl bg-primary">
            <FontAwesome6 name="clock" size={16} color={tileIconColor} />
          </View>
          <Text className="mt-3 text-xs uppercase tracking-[1px] text-muted-foreground">
            Pending
          </Text>
          <Text className="mt-1 text-3xl font-extrabold text-foreground">
            {pendingItems}
          </Text>
        </View>

        <View className="flex-1 rounded-3xl border border-border bg-card p-4">
          <View className="h-8 w-8 items-center justify-center rounded-xl bg-primary">
            <FontAwesome6 name="check" size={16} color={tileIconColor} />
          </View>
          <Text className="mt-3 text-xs uppercase tracking-[1px] text-muted-foreground">
            Completed
          </Text>
          <Text className="mt-1 text-3xl font-extrabold text-foreground">
            {completedItems}
          </Text>
        </View>

        <View className="flex-1 rounded-3xl border border-border bg-card p-4">
          <View className="h-8 w-8 items-center justify-center rounded-xl bg-primary">
            <FontAwesome6 name="layer-group" size={16} color={tileIconColor} />
          </View>
          <Text className="mt-3 text-xs uppercase tracking-[1px] text-muted-foreground">
            Total
          </Text>
          <Text className="mt-1 text-3xl font-extrabold text-foreground">
            {totalItems}
          </Text>
        </View>
      </View>

      <View className="rounded-3xl border border-border bg-card p-4">
        <View className="flex-row items-center justify-between">
          <Text className="text-sm font-semibold text-foreground">
            Completion rate
          </Text>
          <Text className="text-sm font-semibold text-primary">
            {completionRate}%
          </Text>
        </View>
        <View
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: 100, now: completionRate }}
          className="mt-3 overflow-hidden rounded-full bg-secondary"
        >
          <View
            className="h-3 rounded-full bg-ring"
            style={{ width: barWidth as `${number}%` }}
          />
        </View>
      </View>
    </>
  );
}
