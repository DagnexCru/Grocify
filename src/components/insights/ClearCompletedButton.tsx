import { useGroceryStore } from "@/store/grocery-store";
import { FontAwesome6 } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  Text,
  TouchableOpacity,
  useColorScheme,
  View,
} from "react-native";

/** Button with a theme-matched confirmation modal before clearing all purchased grocery items. */
export default function ClearCompletedButton() {
  const items = useGroceryStore((state) => state.items);
  const error = useGroceryStore((state) => state.error);
  const clearPurchased = useGroceryStore((state) => state.clearPurchased);

  const isDark = useColorScheme() === "dark";
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isClearing, setIsClearing] = useState(false);

  const completedCount = useMemo(
    () => items.filter((item) => item.purchased).length,
    [items]
  );

  const isDisabled = completedCount === 0 || isClearing;
  const spinnerColor = isDark ? "#0A2416" : "#FFFFFF";
  const trashIconColor = isDark ? "#F87171" : "#D45F58";

  const handleClose = () => {
    if (isClearing) return;
    setIsConfirmOpen(false);
  };

  const handleConfirmClear = async () => {
    if (isClearing) return;
    setIsClearing(true);
    try {
      await clearPurchased();
      setIsConfirmOpen(false);
    } finally {
      setIsClearing(false);
    }
  };

  return (
    <View className="gap-2">
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Clear completed items"
        activeOpacity={0.8}
        disabled={isDisabled}
        onPress={() => setIsConfirmOpen(true)}
        className={`flex-row items-center justify-center gap-2 rounded-2xl py-3.5 ${
          isDisabled ? "bg-muted" : "bg-primary"
        }`}
      >
        {isClearing ? (
          <ActivityIndicator size="small" color={spinnerColor} />
        ) : null}
        <Text
          className={`text-center text-base font-semibold ${
            isDisabled ? "text-muted-foreground" : "text-primary-foreground"
          }`}
        >
          {isClearing
            ? "Clearing..."
            : completedCount > 0
              ? `Clear completed items (${completedCount})`
              : "Clear completed items"}
        </Text>
      </TouchableOpacity>

      {error ? (
        <Text className="text-center text-xs text-destructive-foreground">
          {error}
        </Text>
      ) : null}

      <Modal
        transparent
        visible={isConfirmOpen}
        animationType="fade"
        statusBarTranslucent
        onRequestClose={handleClose}
      >
        <View className="flex-1 items-center justify-center bg-black/65 px-6">
          <Pressable onPress={handleClose} className="absolute inset-0" />
          <View className="w-full max-w-sm rounded-3xl border border-border bg-card p-6">
            <View className="h-12 w-12 items-center justify-center rounded-2xl bg-destructive">
              <FontAwesome6 name="trash" size={18} color={trashIconColor} />
            </View>

            <Text className="mt-4 text-xl font-bold text-card-foreground">
              Clear completed items?
            </Text>
            <Text className="mt-2 text-sm leading-5 text-muted-foreground">
              This will permanently remove {completedCount} completed{" "}
              {completedCount === 1 ? "item" : "items"} from your grocery list.
            </Text>

            <View className="mt-6 flex-row gap-3">
              <TouchableOpacity
                activeOpacity={0.75}
                disabled={isClearing}
                onPress={handleClose}
                className="flex-1 items-center justify-center rounded-2xl bg-secondary py-3"
              >
                <Text className="text-sm font-semibold text-secondary-foreground">
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                disabled={isClearing}
                onPress={() => void handleConfirmClear()}
                className="flex-1 flex-row items-center justify-center gap-2 rounded-2xl bg-destructive py-3"
              >
                {isClearing ? (
                  <ActivityIndicator size="small" color={trashIconColor} />
                ) : null}
                <Text className="text-sm font-semibold text-destructive-foreground">
                  {isClearing ? "Clearing..." : "Clear"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
