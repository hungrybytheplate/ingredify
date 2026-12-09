import { describe, expect, it } from "vitest";
import { auditMultiStepAmounts } from "../../scripts/audit-recipe-amounts";
import type { Recipe } from "@/data/recipes";

const recipe = (instructions: string[], amount = "1", unit = "cup"): Recipe => ({
  id: "test", title: "Test", description: "", mealType: "dinner", cookTime: "10 min", servings: 2,
  ingredients: ["butter"], ingredientAmounts: [{ id: "butter", amount, unit }], instructions, matchedIngredients: [],
});
describe("multi-step amount review", () => {
  it("sums vulgar fractions across steps without flagging matching totals", () => {
    expect(auditMultiStepAmounts([recipe(["Melt ½ cup butter.", "Add ½ cup butter to the sauce."])]).matching).toBe(1);
  });
  it("flags a measured sum above the ingredient list", () => {
    const results = auditMultiStepAmounts([recipe(["Melt ½ cup butter.", "Add ¾ cup butter to the sauce."])]);
    expect(results.findings[0]?.total).toBe("1 1/4 cups");
    expect(results.findings[0]?.reason).toBe("Measured step sum exceeds listed amount");
  });
  it("converts tablespoons and teaspoons to cups before comparing", () => {
    expect(auditMultiStepAmounts([recipe(["Melt 8 tablespoons butter.", "Add 24 teaspoons butter."])]).matching).toBe(1);
  });
  it("flags reserved or remaining quantities instead of assuming they are extra", () => {
    expect(auditMultiStepAmounts([recipe(["Melt ½ cup butter.", "Add remaining ½ cup butter."])]).findings[0]?.reason).toContain("do not assume additive");
  });
  it("does not convert mass to volume without an ingredient density", () => {
    expect(auditMultiStepAmounts([recipe(["Melt ½ cup butter.", "Add 50 grams butter."])]).findings[0]?.reason).toBe("Units need review");
  });
  it("flags an unmeasured extra use instead of claiming the total matches", () => {
    const result = auditMultiStepAmounts([recipe(["Melt 1 cup butter.", "Dot with more butter before baking."])]);
    expect(result.findings[0]?.unmeasured[0]?.step).toBe(2);
    expect(result.matching).toBe(0);
  });
  it("does not attribute pasta water or brown sugar to the base ingredient", () => {
    const pasta = { ...recipe(["Reserve 1 cup pasta water.", "Add ½ cup pasta water."]), ingredients: ["pasta"] };
    const sugar = { ...recipe(["Add ½ cup sugar.", "Mix ½ cup brown sugar."]), ingredients: ["sugar"] };
    expect(auditMultiStepAmounts([pasta]).checked).toBe(0);
    expect(auditMultiStepAmounts([sugar]).checked).toBe(0);
  });
});