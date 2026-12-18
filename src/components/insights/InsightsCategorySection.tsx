import { useGroceryStore } from "@/store/grocery-store";
import { useMemo } from "react";
import { Text, View } from "react-native";

const categoryColors: Record<string, string> = {
  Produce: "#74c49a",
  "Grains & Pulses": "#e6b86a",
  Spices: "#f08c75",
  Dairy: "#8ec5ff",
  Bakery: "#f3bc84",
  Pantry: "#b69cff",
  Snacks: "#f3a1bd",
  Household: "#7dd3c8",
};

/** Displays item counts grouped and sorted by grocery category with horizontal ratio bars. */
export default function InsightsCategorySection() {
  const items = useGroceryStore((state) => state.items);
  const total = items.length;

  const categoryEntries = useMemo(() => {
    const counts = items.reduce<Record<string, number>>((acc, item) => {
      acc[item.category] = (acc[item.category] ?? 0) + 1;
      return acc;
    }, {});
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [items]);

  return (
    <View className="rounded-3xl border border-border bg-card p-4">
      <View className="flex-row items-center justify-between">
        <Text className="text-sm font-semibold text-foreground">
          Items by category
        </Text>
        <Text className="text-xs uppercase tracking-[1px] text-muted-foreground">
          {categoryEntries.length} groups
        </Text>
      </View>

      {categoryEntries.map(([category, count]) => {
        const widthPercent = total
          ? Math.max(10, Math.round((count / total) * 100))
          : 10;

        return (
          <View key={category} className="mt-3">
            <View className="mb-1 flex-row items-center justify-between gap-2">
              <Text
                numberOfLines={1}
                className="flex-1 text-sm font-medium text-foreground"
              >
                {category}
              </Text>
              <Text className="text-sm text-muted-foreground">{count}</Text>
            </View>
            <View className="overflow-hidden rounded-full bg-secondary">
              <View
                className="h-2 rounded-full"
                style={{
                  width: `${widthPercent}%` as `${number}%`,
                  backgroundColor: categoryColors[category] ?? "#8aa397",
                }}
              />
            </View>
          </View>
        );
      })}

      {categoryEntries.length === 0 ? (
        <View className="mt-3 rounded-2xl bg-muted px-4 py-3">
          <Text className="text-sm text-muted-foreground">
            Add items to reveal your category mix.
          </Text>
        </View>
      ) : null}
    </View>
  );
}
