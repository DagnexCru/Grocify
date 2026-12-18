import { useGroceryStore } from "@/store/grocery-store";
import { FontAwesome6 } from "@expo/vector-icons";
import { useMemo } from "react";
import { Text, useColorScheme, View } from "react-native";

/** Displays pending/completed/total counts, completion rate, and ETB budget breakdown. */
export default function InsightsStatsSection() {
  const items = useGroceryStore((state) => state.items);
  const isDark = useColorScheme() === "dark";

  const {
    totalItems,
    completedItems,
    pendingItems,
    completionRate,
    estimatedEtb,
    spentEtb,
    remainingEtb,
    budgetRate,
  } = useMemo(() => {
    const total = items.length;
    let completed = 0;
    let est = 0;
    let spent = 0;

    for (const item of items) {
      const lineTotal = item.quantity * (item.price_etb ?? 0);
      est += lineTotal;
      if (item.purchased) {
        completed += 1;
        spent += lineTotal;
      }
    }

    const pending = total - completed;
    const rate = total ? Math.round((completed / total) * 100) : 0;
    const bRate = est > 0 ? Math.round((spent / est) * 100) : 0;

    return {
      totalItems: total,
      completedItems: completed,
      pendingItems: pending,
      completionRate: Math.min(100, Math.max(0, rate)),
      estimatedEtb: est,
      spentEtb: spent,
      remainingEtb: Math.max(0, est - spent),
      budgetRate: Math.min(100, Math.max(0, bRate)),
    };
  }, [items]);

  const tileIconColor = isDark ? "#0A2416" : "#FFFFFF";
  const barWidth =
    completionRate === 0 ? "0%" : `${Math.max(4, completionRate)}%`;
  const budgetBarWidth =
    budgetRate === 0 ? "0%" : `${Math.max(4, budgetRate)}%`;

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

      {/* ETB BUDGET TRACKER */}
      <View className="rounded-3xl border border-border bg-card p-4">
        <View className="flex-row items-center justify-between">
          <Text className="text-sm font-semibold text-foreground">
            ETB Budget Tracker
          </Text>
          <Text className="text-sm font-bold text-primary">
            {budgetRate}% spent
          </Text>
        </View>

        <View className="mt-3 flex-row gap-2">
          <View className="flex-1 rounded-2xl border border-border bg-background p-3">
            <Text className="text-[11px] uppercase tracking-[0.8px] text-muted-foreground">
              Estimated
            </Text>
            <Text className="mt-1 text-base font-extrabold text-foreground">
              {estimatedEtb.toLocaleString()} ETB
            </Text>
          </View>

          <View className="flex-1 rounded-2xl border border-border bg-background p-3">
            <Text className="text-[11px] uppercase tracking-[0.8px] text-muted-foreground">
              Spent
            </Text>
            <Text className="mt-1 text-base font-extrabold text-primary">
              {spentEtb.toLocaleString()} ETB
            </Text>
          </View>

          <View className="flex-1 rounded-2xl border border-border bg-background p-3">
            <Text className="text-[11px] uppercase tracking-[0.8px] text-muted-foreground">
              Remaining
            </Text>
            <Text className="mt-1 text-base font-extrabold text-foreground">
              {remainingEtb.toLocaleString()} ETB
            </Text>
          </View>
        </View>

        <View
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: 100, now: budgetRate }}
          className="mt-3 overflow-hidden rounded-full bg-secondary"
        >
          <View
            className="h-3 rounded-full bg-primary"
            style={{ width: budgetBarWidth as `${number}%` }}
          />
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
