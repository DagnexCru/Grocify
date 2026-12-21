import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isNetworkError } from "../src/lib/api-client.ts";
import {
  calculateGroceryStats,
  normalizePriceEtb,
  normalizePriority,
  normalizeQuantity,
  normalizeUnit,
} from "../src/lib/grocery-math.ts";
import { validateGroceryItemForm } from "../src/lib/validation/grocery.ts";

describe("validateGroceryItemForm", () => {
  it("rejects empty or whitespace-only item name", () => {
    const result = validateGroceryItemForm({
      name: "   ",
      quantity: "2",
      priceEtb: "100",
    });
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.field, "name");
    }
  });

  it("rejects missing or zero ETB price", () => {
    const emptyPrice = validateGroceryItemForm({
      name: "Milk",
      quantity: "1",
      priceEtb: "",
    });
    assert.equal(emptyPrice.ok, false);
    if (!emptyPrice.ok) assert.equal(emptyPrice.field, "price_etb");

    const zeroPrice = validateGroceryItemForm({
      name: "Milk",
      quantity: "1",
      priceEtb: "0",
    });
    assert.equal(zeroPrice.ok, false);
    if (!zeroPrice.ok) assert.equal(zeroPrice.field, "price_etb");
  });

  it("rejects quantity less than 1", () => {
    const result = validateGroceryItemForm({
      name: "Teff",
      quantity: "0",
      priceEtb: "120",
    });
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.field, "quantity");
  });

  it("returns normalized values for valid input", () => {
    const result = validateGroceryItemForm({
      name: "  Teff Flour  ",
      quantity: "5",
      priceEtb: "120",
    });
    assert.deepEqual(result, {
      ok: true,
      name: "Teff Flour",
      quantity: 5,
      price_etb: 120,
    });
  });
});

describe("isNetworkError", () => {
  it("detects Android ConnectException and aborted timeouts", () => {
    assert.equal(
      isNetworkError(
        new Error(
          "fetch failed: java.net.ConnectException: Failed to connect to /10.110.157.212:8081"
        )
      ),
      true
    );
    assert.equal(isNetworkError(new Error("Request aborted")), true);
    assert.equal(isNetworkError(new TypeError("Network request failed")), true);
  });

  it("does not treat server HTTP errors as network errors", () => {
    assert.equal(isNetworkError(new Error("Unauthorized")), false);
    assert.equal(isNetworkError(new Error("Request failed (403)")), false);
    assert.equal(isNetworkError(new Error("Item not found.")), false);
  });
});

describe("grocery-math normalizers", () => {
  it("normalizes quantity cleanly", () => {
    assert.equal(normalizeQuantity(0), 1);
    assert.equal(normalizeQuantity(-5), 1);
    assert.equal(normalizeQuantity(Number.NaN), 1);
    assert.equal(normalizeQuantity(3.9), 3);
  });

  it("normalizes price_etb cleanly", () => {
    assert.equal(normalizePriceEtb(undefined), 0);
    assert.equal(normalizePriceEtb(-10), 0);
    assert.equal(normalizePriceEtb(99.6), 100);
  });

  it("normalizes unit and priority with safe defaults", () => {
    assert.equal(normalizeUnit("KG"), "kg");
    assert.equal(normalizeUnit("liter"), "liter");
    assert.equal(normalizeUnit("unknown"), "pcs");

    assert.equal(normalizePriority("HIGH"), "high");
    assert.equal(normalizePriority("invalid"), "medium");
  });
});

describe("calculateGroceryStats", () => {
  it("computes counts and ETB budget totals accurately", () => {
    const stats = calculateGroceryStats([
      { quantity: 2, price_etb: 150, purchased: true }, // 300 spent
      { quantity: 5, price_etb: 120, purchased: false }, // 600 pending
      { quantity: 1, price_etb: 100, purchased: false }, // 100 pending
    ]);

    assert.deepEqual(stats, {
      totalItems: 3,
      completedCount: 1,
      pendingCount: 2,
      completionRate: 33,
      estimatedEtb: 1000,
      spentEtb: 300,
      remainingEtb: 700,
      budgetRate: 30,
    });
  });

  it("handles empty list without division by zero", () => {
    assert.deepEqual(calculateGroceryStats([]), {
      totalItems: 0,
      completedCount: 0,
      pendingCount: 0,
      completionRate: 0,
      estimatedEtb: 0,
      spentEtb: 0,
      remainingEtb: 0,
      budgetRate: 0,
    });
  });
});
