import { describe, it, expect } from "vitest";
import { scaleInstruction } from "@/lib/scaleInstruction";

describe("scaleInstruction", () => {
  it("doubles amounts in steps", () => {
    expect(scaleInstruction("Cream 1 cup softened butter with 1 cup sugar.", 2)).toBe("Cream 2 cups softened butter with 2 cups sugar.");
    expect(scaleInstruction("Whisk 3 cups flour, 2 tsp baking powder, and 1/2 tsp salt.", 2)).toBe("Whisk 6 cups flour, 4 tsp baking powder, and 1 tsp salt.");
    expect(scaleInstruction("Beat in 1 egg and 2 tsp vanilla extract.", 2)).toBe("Beat in 2 eggs and 4 tsp vanilla extract.");
  });
  it("leaves temperatures, times and sizes alone", () => {
    const s = "Roll dough to 1/4 inch thickness. Bake at 350°F for 8-10 minutes.";
    expect(scaleInstruction(s, 2)).toBe(s);
  });
  it("keeps abbreviations and leaves as written", () => {
    expect(scaleInstruction("Add 1 tbsp oil and 2 oz cheese.", 3)).toBe("Add 3 tbsp oil and 6 oz cheese.");
    expect(scaleInstruction("Add 1 leaf and 2 cloves garlic, cook 5 minutes.", 0.5)).toBe("Add 1/2 leaf and 1 clove garlic, cook 5 minutes.");
  });
  it("pluralizes multi-word units", () => {
    expect(scaleInstruction("Whisk 1 egg yolk.", 2)).toBe("Whisk 2 egg yolks.");
  });
  it("halves mixed fractions", () => {
    expect(scaleInstruction("Add 1 1/2 cups milk.", 0.5)).toBe("Add 3/4 cup milk.");
  });
});

import { scaleIngredientAmount } from "@/lib/scaleInstruction";
describe("scaleIngredientAmount", () => {
  it("uses fractions and fitting units", () => {
    expect(scaleIngredientAmount("3", "cups", 0.5)).toBe("1 1/2 cups");
    expect(scaleIngredientAmount("1", "cup, softened", 0.5)).toBe("1/2 cup, softened");
    expect(scaleIngredientAmount("1", "cup, softened", 2)).toBe("2 cups, softened");
    expect(scaleIngredientAmount("0.5", "tsp", 0.5)).toBe("1/4 tsp");
  });
});
