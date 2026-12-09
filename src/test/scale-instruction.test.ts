import { describe, it, expect } from "vitest";
import { scaleInstruction } from "@/lib/scaleInstruction";

describe("scaleInstruction", () => {
  it("doubles amounts in steps", () => {
    expect(scaleInstruction("Cream 1 cup softened butter with 1 cup sugar.", 2)).toBe("Cream 2 cup softened butter with 2 cup sugar.");
    expect(scaleInstruction("Whisk 3 cups flour, 2 tsp baking powder, and 1/2 tsp salt.", 2)).toBe("Whisk 6 cups flour, 4 tsp baking powder, and 1 tsp salt.");
    expect(scaleInstruction("Beat in 1 egg and 2 tsp vanilla extract.", 2)).toBe("Beat in 2 egg and 4 tsp vanilla extract.");
  });
  it("leaves temperatures, times and sizes alone", () => {
    const s = "Roll dough to 1/4 inch thickness. Bake at 350°F for 8-10 minutes.";
    expect(scaleInstruction(s, 2)).toBe(s);
  });
  it("halves mixed fractions", () => {
    expect(scaleInstruction("Add 1 1/2 cups milk.", 0.5)).toBe("Add 3/4 cups milk.");
  });
});
