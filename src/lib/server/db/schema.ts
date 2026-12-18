import {
  bigint,
  boolean,
  index,
  integer,
  pgTable,
  text,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const groups = pgTable("groups", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  invite_code: text("invite_code").notNull().unique(),
  created_by: text("created_by").notNull(),
  created_at: bigint("created_at", { mode: "number" }).notNull(),
});

export const groupMembers = pgTable(
  "group_members",
  {
    id: text("id").primaryKey(),
    group_id: text("group_id")
      .notNull()
      .references(() => groups.id, { onDelete: "cascade" }),
    user_id: text("user_id").notNull(),
    role: text("role").notNull().default("member"),
    joined_at: bigint("joined_at", { mode: "number" }).notNull(),
  },
  (table) => [
    uniqueIndex("group_members_group_user_idx").on(
      table.group_id,
      table.user_id
    ),
    index("group_members_user_idx").on(table.user_id),
  ]
);

export const groceryItems = pgTable(
  "grocery_items",
  {
    id: text("id").primaryKey(),
    group_id: text("group_id").references(() => groups.id, {
      onDelete: "cascade",
    }),
    created_by: text("created_by"),
    name: text("name").notNull(),
    category: text("category").notNull(),
    quantity: integer("quantity").notNull().default(1),
    unit: text("unit").notNull().default("pcs"),
    price_etb: integer("price_etb").notNull().default(0),
    purchased: boolean("purchased").notNull().default(false),
    priority: text("priority").notNull().default("medium"),
    updated_at: bigint("updated_at", { mode: "number" }).notNull(),
  },
  (table) => [index("grocery_items_group_idx").on(table.group_id)]
);
