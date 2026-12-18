import {
  GroceryCategory,
  GroceryItem,
  GroceryPriority,
  GroceryUnit,
  useGroceryStore,
} from "@/store/grocery-store";
import { FontAwesome6 } from "@expo/vector-icons";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  useColorScheme,
  View,
} from "react-native";

const categories: GroceryCategory[] = [
  "Produce",
  "Grains & Pulses",
  "Spices",
  "Dairy",
  "Bakery",
  "Pantry",
  "Snacks",
  "Household",
];

const units: GroceryUnit[] = ["pcs", "kg", "liter"];
const priorities: GroceryPriority[] = ["low", "medium", "high"];

type EditItemModalProps = {
  item: GroceryItem;
  visible: boolean;
  onClose: () => void;
};

/** Modal for editing an existing grocery item's name, quantity, ETB price, unit, category, and priority. */
export default function EditItemModal({
  item,
  visible,
  onClose,
}: EditItemModalProps) {
  const updateItem = useGroceryStore((state) => state.updateItem);
  const isDark = useColorScheme() === "dark";

  const [name, setName] = useState(item.name);
  const [quantity, setQuantity] = useState(String(item.quantity));
  const [priceEtb, setPriceEtb] = useState(
    item.price_etb > 0 ? String(item.price_etb) : ""
  );
  const [unit, setUnit] = useState<GroceryUnit>(item.unit || "pcs");
  const [category, setCategory] = useState<GroceryCategory>(item.category);
  const [priority, setPriority] = useState<GroceryPriority>(item.priority);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const closeColor = isDark ? "#9DB8AA" : "#486856";
  const placeholderColor = isDark ? "#769184" : "#8AA397";
  const primaryTextIcon = isDark ? "#0A2416" : "#FFFFFF";

  const handleSave = async () => {
    if (isSaving) return;

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Please enter an item name.");
      return;
    }

    const parsedQty = Number(quantity || "1");
    if (!Number.isFinite(parsedQty) || parsedQty < 1) {
      setError("Quantity must be at least 1.");
      return;
    }

    const parsedPrice = Number(priceEtb);
    if (!priceEtb.trim() || !Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setError("Please enter a valid price in ETB (greater than 0).");
      return;
    }

    setError(null);
    setIsSaving(true);
    try {
      await updateItem(item.id, {
        name: trimmedName,
        quantity: Math.max(1, Math.floor(parsedQty)),
        price_etb: Math.round(parsedPrice),
        unit,
        category,
        priority,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update item.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1 justify-center bg-black/55 px-5 py-10"
      >
        <Pressable className="absolute inset-0" onPress={onClose} />

        <View className="max-h-[85%] overflow-hidden rounded-3xl border border-border bg-card p-5">
          <View className="flex-row items-center justify-between gap-3">
            <Text className="text-lg font-extrabold text-foreground">
              Edit Item
            </Text>
            <TouchableOpacity
              onPress={onClose}
              disabled={isSaving}
              className="h-9 w-9 items-center justify-center rounded-full bg-muted"
            >
              <FontAwesome6 name="xmark" size={14} color={closeColor} />
            </TouchableOpacity>
          </View>

          <ScrollView
            className="mt-4"
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ gap: 14 }}
          >
            <View>
              <Text className="text-xs font-semibold uppercase tracking-[0.8px] text-muted-foreground">
                Item Name
              </Text>
              <TextInput
                value={name}
                onChangeText={(t) => {
                  setName(t);
                  if (error) setError(null);
                }}
                placeholder="Item name"
                placeholderTextColor={placeholderColor}
                className="mt-1.5 rounded-2xl border border-border bg-muted px-4 py-3 text-base text-foreground"
              />
            </View>

            <View className="flex-row gap-3">
              <View className="flex-1">
                <Text className="text-xs font-semibold uppercase tracking-[0.8px] text-muted-foreground">
                  Quantity
                </Text>
                <TextInput
                  value={quantity}
                  onChangeText={(t) => setQuantity(t.replace(/[^0-9]/g, ""))}
                  keyboardType="number-pad"
                  placeholder="1"
                  placeholderTextColor={placeholderColor}
                  className="mt-1.5 rounded-2xl border border-border bg-muted px-4 py-3 text-base text-foreground"
                />
              </View>

              <View className="flex-1">
                <Text className="text-xs font-semibold uppercase tracking-[0.8px] text-muted-foreground">
                  Price / unit (ETB)
                </Text>
                <TextInput
                  value={priceEtb}
                  onChangeText={(t) => {
                    setPriceEtb(t.replace(/[^0-9]/g, ""));
                    if (error) setError(null);
                  }}
                  keyboardType="number-pad"
                  placeholder="0"
                  placeholderTextColor={placeholderColor}
                  className="mt-1.5 rounded-2xl border border-border bg-muted px-4 py-3 text-base text-foreground"
                />
              </View>
            </View>

            <View>
              <Text className="text-xs font-semibold uppercase tracking-[0.8px] text-muted-foreground">
                Unit
              </Text>
              <View className="mt-1.5 flex-row gap-2">
                {units.map((u) => {
                  const active = u === unit;
                  return (
                    <TouchableOpacity
                      key={u}
                      activeOpacity={0.8}
                      onPress={() => setUnit(u)}
                      className={`flex-1 items-center rounded-2xl py-2.5 ${
                        active ? "bg-primary" : "bg-secondary"
                      }`}
                    >
                      <Text
                        className={`text-sm font-semibold ${
                          active
                            ? "text-primary-foreground"
                            : "text-secondary-foreground"
                        }`}
                      >
                        {u}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View>
              <Text className="text-xs font-semibold uppercase tracking-[0.8px] text-muted-foreground">
                Category
              </Text>
              <View className="mt-1.5 flex-row flex-wrap gap-2">
                {categories.map((c) => {
                  const active = c === category;
                  return (
                    <TouchableOpacity
                      key={c}
                      activeOpacity={0.8}
                      onPress={() => setCategory(c)}
                      className={`rounded-full px-3.5 py-1.5 ${
                        active ? "bg-primary" : "bg-secondary"
                      }`}
                    >
                      <Text
                        className={`text-xs font-semibold ${
                          active
                            ? "text-primary-foreground"
                            : "text-secondary-foreground"
                        }`}
                      >
                        {c}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View>
              <Text className="text-xs font-semibold uppercase tracking-[0.8px] text-muted-foreground">
                Priority
              </Text>
              <View className="mt-1.5 flex-row gap-2">
                {priorities.map((p) => {
                  const active = p === priority;
                  return (
                    <TouchableOpacity
                      key={p}
                      activeOpacity={0.8}
                      onPress={() => setPriority(p)}
                      className={`flex-1 items-center rounded-2xl py-2.5 ${
                        active ? "bg-primary" : "bg-secondary"
                      }`}
                    >
                      <Text
                        className={`text-sm font-semibold capitalize ${
                          active
                            ? "text-primary-foreground"
                            : "text-secondary-foreground"
                        }`}
                      >
                        {p}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {error ? (
              <View className="rounded-2xl bg-destructive px-3.5 py-2.5">
                <Text className="text-xs font-medium text-destructive-foreground">
                  {error}
                </Text>
              </View>
            ) : null}

            <TouchableOpacity
              activeOpacity={0.85}
              disabled={isSaving}
              onPress={() => void handleSave()}
              className="mt-1 flex-row items-center justify-center rounded-2xl bg-primary py-3.5"
            >
              {isSaving ? (
                <ActivityIndicator size="small" color={primaryTextIcon} />
              ) : (
                <Text className="text-sm font-bold text-primary-foreground">
                  Save Changes
                </Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
