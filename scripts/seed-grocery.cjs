const { neon } = require("@neondatabase/serverless");
const crypto = require("node:crypto");

const databaseUrl = process.env.DATABASE_URL;


if (!databaseUrl) {
  throw new Error(
    "DATABASE_URL is required. Run with `npm run seed:grocery` (uses Node --env-file=.env)."
  );
}

const sql = neon(databaseUrl);

const seedItems = [
  { name: "Bananas", category: "Produce", quantity: 6, priority: "medium", purchased: false },
  { name: "Avocado", category: "Produce", quantity: 3, priority: "high", purchased: false },
  { name: "Greek Yogurt", category: "Dairy", quantity: 2, priority: "medium", purchased: true },
  { name: "Cheddar Cheese", category: "Dairy", quantity: 1, priority: "low", purchased: false },
  { name: "Sourdough Bread", category: "Bakery", quantity: 1, priority: "high", purchased: false },
  { name: "Pasta", category: "Pantry", quantity: 2, priority: "medium", purchased: false },
  { name: "Tomato Sauce", category: "Pantry", quantity: 2, priority: "medium", purchased: true },
  { name: "Granola Bars", category: "Snacks", quantity: 8, priority: "medium", purchased: false },
  { name: "Dark Chocolate", category: "Snacks", quantity: 2, priority: "low", purchased: false },
  { name: "Eggs", category: "Dairy", quantity: 12, priority: "high", purchased: false },
];

async function seed() {
  const existing = await sql`SELECT COUNT(*)::int AS count FROM grocery_items`;
  const count = existing[0]?.count ?? 0;

  if (count > 0) {
    console.log(
      `Seed skipped: grocery_items already contains ${count} items.`
    );
    return;
  }

  for (const item of seedItems) {
    await sql`
      INSERT INTO grocery_items (id, name, category, quantity, purchased, priority, updated_at)
      VALUES (
        ${crypto.randomUUID()},
        ${item.name},
        ${item.category},
        ${item.quantity},
        ${item.purchased},
        ${item.priority},
        ${Date.now()}
      )
    `;
  }

  console.log(`Seed complete: inserted ${seedItems.length} grocery items.`);
}

seed().catch((error) => {
  console.error(
    "Seed failed. Make sure you ran `npm run db:push` first:",
    error.message || error
  );
  process.exit(1);
});
