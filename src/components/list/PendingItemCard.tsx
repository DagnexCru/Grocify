import EditItemModal from "@/components/list/EditItemModal";
import { GroceryItem, GroceryPriority, useGroceryStore } from "@/store/grocery-store";
import { FontAwesome6 } from "@expo/vector-icons";
import { useState } from "react";
import { Text, TouchableOpacity, useColorScheme, View } from "react-native";

const priorityPillBg: Record<GroceryPriority, string> = {
  low: "bg-priority-low",
  medium: "bg-priority-medium",
  high: "bg-priority-high",
};

const priorityPillText: Record<GroceryPriority, string> = {
  low: "text-priority-low-foreground",
  medium: "text-priority-medium-foreground",
  high: "text-priority-high-foreground",
};

/** Interactive card for a single pending grocery item with purchase toggle, quantity controls, and delete. */
export default function PendingItemCard({ item }: { item: GroceryItem }) {
  const removeItem = useGroceryStore((state) => state.removeItem);
  const updateQuantity = useGroceryStore((state) => state.updateQuantity);
  const togglePurchased = useGroceryStore((state) => state.togglePurchased);

  const isDark = useColorScheme() === "dark";
  const [isMutating, setIsMutating] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);

  const stepperIconColor = isDark ? "#A7C4B5" : "#3B5A4A";
  const trashIconColor = isDark ? "#F87171" : "#D45F58";
  const canDecrement = item.quantity > 1 && !isMutating;

  const runMutation = async (fn: () => Promise<void>) => {
    if (isMutating) return;
    setIsMutating(true);
    try {
      await fn();
    } finally {
      setIsMutating(false);
    }
  };

  const pillBg = priorityPillBg[item.priority] ?? priorityPillBg.medium;
  const pillText = priorityPillText[item.priority] ?? priorityPillText.medium;
  const unitLabel = item.unit || "pcs";
  const unitPrice = item.price_etb ?? 0;
  const lineTotalEtb = item.quantity * unitPrice;

  return (
    <View className="rounded-3xl border border-border bg-card p-4">
      <View className="flex-row items-start gap-3">
        <TouchableOpacity
          accessibilityRole="checkbox"
          accessibilityLabel={`Mark ${item.name} as purchased`}
          accessibilityState={{ checked: false }}
          activeOpacity={0.75}
          disabled={isMutating}
          className="mt-1 size-6 items-center justify-center rounded-full border-2 border-border bg-card"
          onPress={() => runMutation(() => togglePurchased(item.id))}
        />

        <View className="flex-1">
          <View className="flex-row items-center justify-between gap-2">
            <Text
              numberOfLines={2}
              className="flex-1 text-lg font-semibold text-card-foreground"
            >
              {item.name}
            </Text>
            <View className={`rounded-full px-3 py-1 ${pillBg}`}>
              <Text className={`text-xs font-bold uppercase ${pillText}`}>
                {item.priority}
              </Text>
            </View>
          </View>

          <View className="mt-2 flex-row flex-wrap items-center gap-2">
            <View className="rounded-full bg-secondary px-3 py-1">
              <Text className="text-xs font-semibold text-secondary-foreground">
                {item.category}
              </Text>
            </View>

            {unitPrice > 0 ? (
              <View className="rounded-full bg-muted px-3 py-1">
                <Text className="text-xs font-bold text-foreground">
                  {lineTotalEtb.toLocaleString()} ETB
                  {item.quantity > 1
                    ? ` (${unitPrice.toLocaleString()}/${unitLabel})`
                    : ""}
                </Text>
              </View>
            ) : null}
          </View>

          <View className="mt-3 flex-row items-center gap-2">
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={`Decrease ${item.name} quantity`}
              activeOpacity={0.75}
              disabled={!canDecrement}
              className={`h-8 w-8 items-center justify-center rounded-xl border border-border bg-muted ${
                !canDecrement ? "opacity-40" : "opacity-100"
              }`}
              onPress={() =>
                runMutation(() =>
                  updateQuantity(item.id, Math.max(1, item.quantity - 1))
                )
              }
            >
              <FontAwesome6 name="minus" size={12} color={stepperIconColor} />
            </TouchableOpacity>

            <Text className="min-w-12 text-center text-sm font-bold text-foreground">
              {item.quantity} {unitLabel}
            </Text>

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={`Increase ${item.name} quantity`}
              activeOpacity={0.75}
              disabled={isMutating}
              className="h-8 w-8 items-center justify-center rounded-xl border border-border bg-muted"
              onPress={() =>
                runMutation(() => updateQuantity(item.id, item.quantity + 1))
              }
            >
              <FontAwesome6 name="plus" size={12} color={stepperIconColor} />
            </TouchableOpacity>
          </View>
        </View>

        <View className="gap-2">
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={`Edit ${item.name}`}
            activeOpacity={0.75}
            disabled={isMutating}
            className="h-9 w-9 items-center justify-center rounded-xl bg-secondary"
            onPress={() => setIsEditOpen(true)}
          >
            <FontAwesome6 name="pen" size={12} color={stepperIconColor} />
          </TouchableOpacity>

          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={`Delete ${item.name}`}
            activeOpacity={0.75}
            disabled={isMutating}
            className="h-9 w-9 items-center justify-center rounded-xl bg-destructive"
            onPress={() => runMutation(() => removeItem(item.id))}
          >
            <FontAwesome6 name="trash" size={13} color={trashIconColor} />
          </TouchableOpacity>
        </View>
      </View>

      {isEditOpen ? (
        <EditItemModal
          item={item}
          visible={isEditOpen}
          onClose={() => setIsEditOpen(false)}
        />
      ) : null}
    </View>
  );
}
