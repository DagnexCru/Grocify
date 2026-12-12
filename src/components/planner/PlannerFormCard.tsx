import {
  GroceryCategory,
  GroceryPriority,
  useGroceryStore,
} from "@/store/grocery-store";
import { FontAwesome6 } from "@expo/vector-icons";
import { ComponentRef, useRef, useState } from "react";
import {
  ActivityIndicator,
  Text,
  TextInput,
  TouchableOpacity,
  useColorScheme,
  View,
} from "react-native";

const categories: GroceryCategory[] = [
  "Produce",
  "Dairy",
  "Bakery",
  "Pantry",
  "Snacks",
];

const priorities: GroceryPriority[] = ["low", "medium", "high"];

const categoryIcons: Record<GroceryCategory, string> = {
  Produce: "leaf",
  Dairy: "cow",
  Bakery: "bread-slice",
  Pantry: "box-open",
  Snacks: "cookie-bite",
};

const priorityIcons: Record<GroceryPriority, string> = {
  low: "seedling",
  medium: "compass",
  high: "bolt",
};

/** Form card for planning and submitting new grocery items to the backend store. */
export default function PlannerFormCard() {
  const error = useGroceryStore((state) => state.error);
  const addItem = useGroceryStore((state) => state.addItem);

  const isDark = useColorScheme() === "dark";
  const quantityInputRef = useRef<ComponentRef<typeof TextInput>>(null);

  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [category, setCategory] = useState<GroceryCategory>("Produce");
  const [priority, setPriority] = useState<GroceryPriority>("medium");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const canCreate = name.trim().length > 0 && !isSubmitting;

  const inputIconColor = isDark ? "#9DB8AA" : "#5B7567";
  const placeholderColor = isDark ? "#769184" : "#8AA397";
  const activeIconColor = isDark ? "#0A2416" : "#FFFFFF";
  const inactiveIconColor = isDark ? "#C4DDD0" : "#486856";
  const disabledIconColor = isDark ? "#6F8A7C" : "#7A9386";

  const handleNameChange = (value: string) => {
    setName(value);
    if (successMessage) setSuccessMessage(null);
  };

  const handleQuantityChange = (value: string) => {
    // Strip any non-numeric characters (handles paste and keyboard quirks).
    setQuantity(value.replace(/[^0-9]/g, ""));
  };

  const createItem = async () => {
    if (!canCreate) return;
    setIsSubmitting(true);
    setSuccessMessage(null);

    try {
      const normalizedQty = Math.max(1, Number(quantity) || 1);
      const created = await addItem({
        name: name.trim(),
        category,
        priority,
        quantity: normalizedQty,
      });

      if (created) {
        setName("");
        setQuantity("1");
        setCategory("Produce");
        setPriority("medium");
        setSuccessMessage(`Added "${created.name}" to your grocery list.`);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View className="rounded-3xl border border-border bg-card p-4">
      {/* NAME */}
      <Text className="text-sm font-semibold text-foreground">Item name</Text>
      <View className="mt-2 flex-row items-center rounded-2xl border border-border bg-muted px-4 py-3">
        <FontAwesome6 name="bag-shopping" size={13} color={inputIconColor} />
        <TextInput
          value={name}
          onChangeText={handleNameChange}
          placeholder="Ex: Blueberries"
          placeholderTextColor={placeholderColor}
          returnKeyType="next"
          onSubmitEditing={() => quantityInputRef.current?.focus()}
          className="ml-3 flex-1 text-base text-foreground"
        />
      </View>

      {/* QUANTITY */}
      <Text className="mt-4 text-sm font-semibold text-foreground">
        Quantity
      </Text>
      <View className="mt-2 flex-row items-center rounded-2xl border border-border bg-muted px-4 py-3">
        <FontAwesome6 name="hashtag" size={13} color={inputIconColor} />
        <TextInput
          ref={quantityInputRef}
          value={quantity}
          onChangeText={handleQuantityChange}
          keyboardType="number-pad"
          placeholder="1"
          placeholderTextColor={placeholderColor}
          returnKeyType="done"
          className="ml-3 flex-1 text-base text-foreground"
        />
      </View>

      {/* CATEGORIES */}
      <Text className="mt-4 text-sm font-semibold text-foreground">
        Category
      </Text>
      <View className="mt-2 flex-row flex-wrap gap-2">
        {categories.map((option) => {
          const active = option === category;
          return (
            <TouchableOpacity
              key={option}
              activeOpacity={0.75}
              onPress={() => setCategory(option)}
              className={`flex-row items-center rounded-full px-4 py-2 ${
                active ? "bg-primary" : "bg-secondary"
              }`}
            >
              <FontAwesome6
                name={categoryIcons[option]}
                size={12}
                color={active ? activeIconColor : inactiveIconColor}
              />
              <Text
                className={`ml-2 text-sm font-semibold ${
                  active
                    ? "text-primary-foreground"
                    : "text-secondary-foreground"
                }`}
              >
                {option}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* PRIORITY */}
      <Text className="mt-4 text-sm font-semibold text-foreground">
        Priority
      </Text>
      <View className="mt-2 flex-row gap-2">
        {priorities.map((option) => {
          const active = option === priority;
          return (
            <TouchableOpacity
              key={option}
              activeOpacity={0.75}
              onPress={() => setPriority(option)}
              className={`flex-1 flex-row items-center justify-center gap-2 rounded-2xl py-2.5 ${
                active ? "bg-primary" : "bg-secondary"
              }`}
            >
              <FontAwesome6
                name={priorityIcons[option]}
                size={12}
                color={active ? activeIconColor : inactiveIconColor}
              />
              <Text
                className={`text-sm font-semibold capitalize ${
                  active
                    ? "text-primary-foreground"
                    : "text-secondary-foreground"
                }`}
              >
                {option}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <TouchableOpacity
        activeOpacity={0.8}
        disabled={!canCreate}
        onPress={createItem}
        className={`mt-5 flex-row items-center justify-center rounded-2xl py-3.5 ${
          canCreate ? "bg-primary" : "bg-muted"
        }`}
      >
        {isSubmitting ? (
          <ActivityIndicator size="small" color={activeIconColor} />
        ) : (
          <FontAwesome6
            name="plus"
            size={14}
            color={canCreate ? activeIconColor : disabledIconColor}
          />
        )}
        <Text
          className={`ml-2 text-base font-semibold ${
            canCreate ? "text-primary-foreground" : "text-muted-foreground"
          }`}
        >
          {isSubmitting ? "Adding..." : "Add to Grocery List"}
        </Text>
      </TouchableOpacity>

      {successMessage ? (
        <View className="mt-3 rounded-2xl border border-primary/30 bg-secondary px-3 py-2.5">
          <Text className="text-center text-sm font-medium text-secondary-foreground">
            {successMessage}
          </Text>
        </View>
      ) : null}

      {error ? (
        <View className="mt-3 rounded-2xl border border-destructive-foreground/30 bg-destructive px-3 py-2.5">
          <Text className="text-center text-sm font-medium text-destructive-foreground">
            {error}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
