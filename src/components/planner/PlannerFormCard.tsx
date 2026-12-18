import {
  GroceryCategory,
  GroceryPriority,
  GroceryUnit,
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
  "Grains & Pulses",
  "Spices",
  "Dairy",
  "Bakery",
  "Pantry",
  "Snacks",
  "Household",
];

const units: { value: GroceryUnit; label: string }[] = [
  { value: "pcs", label: "pcs" },
  { value: "kg", label: "kg" },
  { value: "liter", label: "liter" },
];

const priorities: GroceryPriority[] = ["low", "medium", "high"];

const categoryIcons: Record<GroceryCategory, string> = {
  Produce: "leaf",
  "Grains & Pulses": "wheat-awn",
  Spices: "pepper-hot",
  Dairy: "cow",
  Bakery: "bread-slice",
  Pantry: "box-open",
  Snacks: "cookie-bite",
  Household: "house",
};

const priorityIcons: Record<GroceryPriority, string> = {
  low: "seedling",
  medium: "compass",
  high: "bolt",
};

/** Form card for planning and submitting new grocery items with ETB price, unit, and validation. */
export default function PlannerFormCard() {
  const error = useGroceryStore((state) => state.error);
  const addItem = useGroceryStore((state) => state.addItem);

  const isDark = useColorScheme() === "dark";
  const nameInputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const quantityInputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const priceInputRef = useRef<ComponentRef<typeof TextInput>>(null);

  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [unit, setUnit] = useState<GroceryUnit>("pcs");
  const [priceEtb, setPriceEtb] = useState("");
  const [category, setCategory] = useState<GroceryCategory>("Produce");
  const [priority, setPriority] = useState<GroceryPriority>("medium");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const inputIconColor = isDark ? "#9DB8AA" : "#5B7567";
  const placeholderColor = isDark ? "#769184" : "#8AA397";
  const activeIconColor = isDark ? "#0A2416" : "#FFFFFF";
  const inactiveIconColor = isDark ? "#C4DDD0" : "#486856";

  const handleNameChange = (value: string) => {
    setName(value);
    if (validationError) setValidationError(null);
    if (successMessage) setSuccessMessage(null);
  };

  const handleQuantityChange = (value: string) => {
    setQuantity(value.replace(/[^0-9]/g, ""));
    if (validationError) setValidationError(null);
  };

  const handlePriceChange = (value: string) => {
    setPriceEtb(value.replace(/[^0-9]/g, ""));
    if (validationError) setValidationError(null);
  };

  const createItem = async () => {
    if (isSubmitting) return;

    const trimmedName = name.trim();
    if (!trimmedName) {
      setSuccessMessage(null);
      setValidationError("Please enter an item name before adding.");
      nameInputRef.current?.focus();
      return;
    }

    const parsedQty = Number(quantity || "1");
    if (!Number.isFinite(parsedQty) || parsedQty < 1) {
      setSuccessMessage(null);
      setValidationError("Quantity must be at least 1.");
      quantityInputRef.current?.focus();
      return;
    }

    const parsedPrice = Number(priceEtb);
    if (!priceEtb.trim() || !Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setSuccessMessage(null);
      setValidationError("Please enter a valid price in ETB (greater than 0).");
      priceInputRef.current?.focus();
      return;
    }

    setValidationError(null);
    setIsSubmitting(true);
    setSuccessMessage(null);

    try {
      const normalizedQty = Math.max(1, Math.floor(parsedQty));
      const normalizedPrice = Math.max(0, Math.round(parsedPrice));
      const created = await addItem({
        name: trimmedName,
        category,
        priority,
        quantity: normalizedQty,
        unit,
        price_etb: normalizedPrice,
      });

      if (created) {
        setName("");
        setQuantity("1");
        setPriceEtb("");
        setUnit("pcs");
        setCategory("Produce");
        setPriority("medium");
        setSuccessMessage(`Added "${created.name}" to your grocery list.`);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const displayError = validationError || error;

  return (
    <View className="rounded-3xl border border-border bg-card p-4">
      {/* NAME */}
      <Text className="text-sm font-semibold text-foreground">Item name</Text>
      <View
        className={`mt-2 flex-row items-center rounded-2xl border bg-muted px-4 py-3 ${
          validationError && !name.trim()
            ? "border-destructive-foreground"
            : "border-border"
        }`}
      >
        <FontAwesome6 name="bag-shopping" size={13} color={inputIconColor} />
        <TextInput
          ref={nameInputRef}
          value={name}
          onChangeText={handleNameChange}
          placeholder="Ex: Teff Flour, Red Onions, Coffee"
          placeholderTextColor={placeholderColor}
          returnKeyType="next"
          onSubmitEditing={() => quantityInputRef.current?.focus()}
          className="ml-3 flex-1 text-base text-foreground"
        />
      </View>

      {/* QUANTITY & PRICE (ETB) */}
      <View className="mt-4 flex-row gap-3">
        <View className="flex-1">
          <Text className="text-sm font-semibold text-foreground">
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
              returnKeyType="next"
              onSubmitEditing={() => priceInputRef.current?.focus()}
              className="ml-3 flex-1 text-base text-foreground"
            />
          </View>
        </View>

        <View className="flex-1">
          <Text className="text-sm font-semibold text-foreground">
            Price / unit (ETB)
          </Text>
          <View
            className={`mt-2 flex-row items-center rounded-2xl border bg-muted px-4 py-3 ${
              validationError && (!priceEtb.trim() || Number(priceEtb) <= 0)
                ? "border-destructive-foreground"
                : "border-border"
            }`}
          >
            <Text className="text-xs font-extrabold text-muted-foreground">
              ETB
            </Text>
            <TextInput
              ref={priceInputRef}
              value={priceEtb}
              onChangeText={handlePriceChange}
              keyboardType="number-pad"
              placeholder="0"
              placeholderTextColor={placeholderColor}
              returnKeyType="done"
              className="ml-2.5 flex-1 text-base text-foreground"
            />
          </View>
        </View>
      </View>

      {/* UNIT */}
      <Text className="mt-4 text-sm font-semibold text-foreground">Unit</Text>
      <View className="mt-2 flex-row gap-2">
        {units.map((option) => {
          const active = option.value === unit;
          return (
            <TouchableOpacity
              key={option.value}
              activeOpacity={0.75}
              onPress={() => setUnit(option.value)}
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
                {option.label}
              </Text>
            </TouchableOpacity>
          );
        })}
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
        disabled={isSubmitting}
        onPress={createItem}
        className="mt-5 flex-row items-center justify-center rounded-2xl bg-primary py-3.5"
      >
        {isSubmitting ? (
          <ActivityIndicator size="small" color={activeIconColor} />
        ) : (
          <FontAwesome6 name="plus" size={14} color={activeIconColor} />
        )}
        <Text className="ml-2 text-base font-semibold text-primary-foreground">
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

      {displayError ? (
        <View className="mt-3 rounded-2xl border border-destructive-foreground/30 bg-destructive px-3 py-2.5">
          <Text className="text-center text-sm font-medium text-destructive-foreground">
            {displayError}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
