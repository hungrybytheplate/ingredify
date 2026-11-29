import { sampleDrinks, type Drink } from "../data/drinks";
import { slugify } from "./recipeSlug";
import { createSlugRegistry } from "./uniqueSlugRegistry";

const registry = createSlugRegistry(sampleDrinks, slugify);

export function getDrinkBySlug(slug: string): Drink | undefined {
  return registry.get(slug);
}

export function drinkPath(drink: Pick<Drink, "title"> & Partial<Drink>): string {
  return `/drink/${registry.slugFor(drink)}`;
}

export function allDrinkSlugs(): string[] {
  return registry.slugs();
}
