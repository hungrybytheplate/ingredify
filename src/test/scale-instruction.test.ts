import { describe, it, expect } from "vitest";
import { scaleInstruction, parseQuantity } from "@/lib/scaleInstruction";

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
  it.each(["½", "1/2", "1⁄2", "0.5"])("scales %s consistently with the ingredient list", amount => {
    expect(scaleInstruction(`Add ${amount} cup milk.`, 2)).toBe("Add 1 cup milk.");
    expect(scaleIngredientAmount(amount, "cup", 2)).toBe("1 cup");
  });
  it.each(["1½", "1 ½", "1 1/2"])("handles mixed fraction %s", amount => {
    expect(parseQuantity(amount)).toBe(1.5);
    expect(scaleInstruction(`Add ${amount} cups milk.`, 0.5)).toBe("Add 3/4 cup milk.");
    expect(scaleIngredientAmount(amount, "cups", 0.5)).toBe("3/4 cup");
  });
  it("keeps eighth fractions precise rather than rounding to decimals", () => {
    expect(scaleInstruction("Add ¼ tsp salt and ⅜ cup oil.", 0.5)).toBe("Add 1/8 tsp salt and 3/16 cup oil.");
    expect(scaleIngredientAmount("⅛", "cup", 3)).toBe("3/8 cup");
    expect(scaleIngredientAmount("0.04", "tsp", 1)).toBe("0.04 tsp");
  });
  it("preserves fractional sizes, temperatures and times", () => {
    const text = "Add ½ cup milk. Cut ¼-inch slices and roll to ½ inch. Bake at 350°F for 8–10 minutes; rest ½ hour.";
    expect(scaleInstruction(text, 2)).toBe("Add 1 cup milk. Cut ¼-inch slices and roll to ½ inch. Bake at 350°F for 8–10 minutes; rest ½ hour.");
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
  it("scales ranges without treating them as a single amount", () => {
    expect(scaleIngredientAmount("½–¾", "cup", 2)).toBe("1–1 1/2 cups");
    expect(scaleInstruction("Add ½–¾ cup milk.", 2)).toBe("Add 1–1 1/2 cups milk.");
    expect(scaleIngredientAmount("to taste", "", 2)).toBe("to taste");
  });
});
