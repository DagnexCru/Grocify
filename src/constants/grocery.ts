import type {
  GroceryCategory,
  GroceryPriority,
  GroceryUnit,
} from "@/types/grocery";

export const GROCERY_CATEGORIES: GroceryCategory[] = [
  "Produce",
  "Grains & Pulses",
  "Spices",
  "Dairy",
  "Bakery",
  "Pantry",
  "Snacks",
  "Household",
];

export const GROCERY_UNITS: GroceryUnit[] = ["pcs", "kg", "liter"];

export const GROCERY_PRIORITIES: GroceryPriority[] = ["low", "medium", "high"];

export const CATEGORY_ICONS: Record<GroceryCategory, string> = {
  Produce: "leaf",
  "Grains & Pulses": "wheat-awn",
  Spices: "pepper-hot",
  Dairy: "cow",
  Bakery: "bread-slice",
  Pantry: "box-open",
  Snacks: "cookie-bite",
  Household: "house",
};

export const CATEGORY_COLORS: Record<string, string> = {
  Produce: "#74c49a",
  "Grains & Pulses": "#e6b86a",
  Spices: "#f08c75",
  Dairy: "#8ec5ff",
  Bakery: "#f3bc84",
  Pantry: "#b69cff",
  Snacks: "#f3a1bd",
  Household: "#7dd3c8",
};

export const PRIORITY_ICONS: Record<GroceryPriority, string> = {
  low: "seedling",
  medium: "compass",
  high: "bolt",
};
