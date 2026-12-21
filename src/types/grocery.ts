export type GroceryCategory =
  | "Produce"
  | "Dairy"
  | "Bakery"
  | "Pantry"
  | "Snacks"
  | "Grains & Pulses"
  | "Spices"
  | "Household";

export type GroceryPriority = "low" | "medium" | "high";
export type GroceryUnit = "pcs" | "kg" | "liter";
export type GroupRole = "owner" | "member";

export type GroceryItem = {
  id: string;
  group_id?: string | null;
  created_by?: string | null;
  name: string;
  category: GroceryCategory;
  quantity: number;
  unit: GroceryUnit;
  price_etb: number;
  purchased: boolean;
  priority: GroceryPriority;
  updated_at?: number;
};

export type GroceryGroup = {
  id: string;
  name: string;
  invite_code: string;
  created_by: string;
  created_at: number;
  role: GroupRole;
  member_count: number;
};

export type GroupMember = {
  userId: string;
  role: GroupRole;
  joinedAt: number;
  displayName: string;
  email: string | null;
  imageUrl: string | null;
};

export type CreateItemInput = {
  name: string;
  category: GroceryCategory;
  quantity: number;
  unit: GroceryUnit;
  price_etb: number;
  priority: GroceryPriority;
};
