import { useGroceryStore } from "@/store/grocery-store";
import { FontAwesome6 } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import { Text, TouchableOpacity, useColorScheme, View } from "react-native";

/** Renders purchased grocery items below the active list with undo-check and delete actions. */
export default function CompletedItems() {
  const items = useGroceryStore((state) => state.items);
  const removeItem = useGroceryStore((state) => state.removeItem);
  const togglePurchased = useGroceryStore((state) => state.togglePurchased);

  const isDark = useColorScheme() === "dark";
  const [busyId, setBusyId] = useState<string | null>(null);

  const completedItems = useMemo(
    () => items.filter((item) => item.purchased),
    [items]
  );

  if (!completedItems.length) return null;

  const trashIconColor = isDark ? "#F87171" : "#D45F58";
  const checkIconColor = isDark ? "#0A2416" : "#FFFFFF";

  const handleAction = async (id: string, fn: () => Promise<void>) => {
    if (busyId === id) return;
    setBusyId(id);
    try {
      await fn();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <View className="mt-3 rounded-3xl border border-border bg-secondary p-4">
      <Text className="text-sm font-semibold uppercase tracking-[1px] text-secondary-foreground">
        Completed
      </Text>

      {completedItems.map((item) => {
        const isBusy = busyId === item.id;

        return (
          <View
            key={item.id}
            className="mt-3 flex-row items-center justify-between gap-2 rounded-2xl border border-border bg-card px-3 py-2"
          >
            <View className="flex-1 flex-row items-center gap-2.5">
              <TouchableOpacity
                accessibilityRole="checkbox"
                accessibilityLabel={`Mark ${item.name} as pending`}
                accessibilityState={{ checked: true }}
                activeOpacity={0.75}
                disabled={isBusy}
                onPress={() => handleAction(item.id, () => togglePurchased(item.id))}
                className="h-6 w-6 items-center justify-center rounded-full bg-primary"
              >
                <FontAwesome6 name="check" size={12} color={checkIconColor} />
              </TouchableOpacity>
              <View className="flex-1">
                <Text
                  numberOfLines={2}
                  className="text-base text-muted-foreground line-through"
                >
                  {item.name}
                </Text>
                <Text className="text-xs text-muted-foreground">
                  {item.quantity} {item.unit || "pcs"}
                  {(item.price_etb ?? 0) > 0
                    ? ` · ${(item.quantity * (item.price_etb ?? 0)).toLocaleString()} ETB`
                    : ""}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={`Delete ${item.name}`}
              activeOpacity={0.75}
              disabled={isBusy}
              onPress={() => handleAction(item.id, () => removeItem(item.id))}
              className="h-8 w-8 items-center justify-center rounded-xl bg-destructive"
            >
              <FontAwesome6 name="trash" size={12} color={trashIconColor} />
            </TouchableOpacity>
          </View>
        );
      })}
    </View>
  );
}
