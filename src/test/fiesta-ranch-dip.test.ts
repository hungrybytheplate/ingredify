import { describe, expect, it } from "vitest";
import { sampleRecipes } from "@/data/recipes";
import { pantryItems, fridgeItems, spiceItems } from "@/data/ingredients";
import { getRecipeBySlug, recipePath } from "@/lib/recipeSlug";
import { scaleIngredientAmount, scaleInstruction } from "@/lib/scaleInstruction";

const dip = sampleRecipes.find(recipe => recipe.id === "fiesta-ranch-dip");

describe("Fiesta Ranch Dip", () => {
  it("provides measured, registered ingredients and a unique recipe page", () => {
    expect(dip).toBeDefined();
    if (!dip) return;
    const ids = new Set([...pantryItems, ...fridgeItems, ...spiceItems].flatMap(category => category.items).map(item => item.id));
    expect(dip.servings).toBe(8);
    expect(dip.ingredients.every(id => ids.has(id))).toBe(true);
    expect(dip.ingredientAmounts?.map(item => item.id).sort()).toEqual([...dip.ingredients].sort());
    expect(recipePath(dip)).toBe("/recipe/fiesta-ranch-dip");
    expect(getRecipeBySlug("fiesta-ranch-dip")).toBe(dip);
  });
  it("doubles sour cream and mayonnaise consistently with instructions", () => {
    expect(dip).toBeDefined();
    if (!dip) return;
    expect(dip.ingredientAmounts?.find(item => item.id === "sour-cream")?.amount).toBe("1");
    expect(dip.ingredientAmounts?.find(item => item.id === "mayonnaise")?.amount).toBe("0.5");
    expect(scaleIngredientAmount("0.5", "cup", 2)).toBe("1 cup");
    expect(scaleInstruction(dip.instructions[1], 2)).toContain("2 cups sour cream, 1 cup mayonnaise, and 2 tablespoons tomato paste");
  });
  it("scales optional milk but preserves chilling and storage times", () => {
    expect(dip).toBeDefined();
    if (!dip) return;
    expect(scaleIngredientAmount("1–2", "tbsp, optional, to thin", 2)).toBe("2–4 tbsp, optional, to thin");
    expect(scaleInstruction(dip.instructions[4], 2)).toContain("2–4 tablespoons milk");
    expect(scaleInstruction(dip.instructions[3], 2)).toBe(dip.instructions[3]);
    expect(scaleInstruction(dip.instructions[5], 2)).toBe(dip.instructions[5]);
  });
});