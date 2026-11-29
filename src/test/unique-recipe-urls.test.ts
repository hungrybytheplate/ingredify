import { describe, expect, it } from "vitest";
import { sampleRecipes } from "../data/recipes";
import { sampleDrinks } from "../data/drinks";
import { allRecipeSlugs, getRecipeBySlug, recipePath, slugify } from "../lib/recipeSlug";
import { allDrinkSlugs, getDrinkBySlug, drinkPath } from "../lib/drinkSlug";
import { createSlugRegistry } from "../lib/uniqueSlugRegistry";

describe("unique recipe URLs", () => {
  it("gives every food recipe a unique URL that resolves to that exact recipe", () => {
    const paths = sampleRecipes.map(recipePath);
    expect(new Set(paths).size).toBe(sampleRecipes.length);
    expect(allRecipeSlugs()).toHaveLength(sampleRecipes.length);
    sampleRecipes.forEach(recipe => expect(getRecipeBySlug(recipePath(recipe).slice(8))).toBe(recipe));
  });

  it("gives every drink a unique URL that resolves to that exact drink", () => {
    const paths = sampleDrinks.map(drinkPath);
    expect(new Set(paths).size).toBe(sampleDrinks.length);
    expect(allDrinkSlugs()).toHaveLength(sampleDrinks.length);
    sampleDrinks.forEach(drink => expect(getDrinkBySlug(drinkPath(drink).slice(7))).toBe(drink));
  });

  it("preserves existing title URLs and avoids collisions with suffixes", () => {
    const items = [
      { id: "one", title: "Party Dip" },
      { id: "two", title: "Party Dip" },
      { id: "two", title: "Party Dip" },
      { id: "three", title: "Party Dip Two" },
    ];
    const registry = createSlugRegistry(items, slugify);
    expect(items.map(registry.slugFor)).toEqual([
      "party-dip", "party-dip-two-2", "party-dip-two-3", "party-dip-two",
    ]);
    expect(recipePath({ title: "Jalapeño Popper Wontons" })).toBe("/recipe/jalapeno-popper-wontons");
  });
});