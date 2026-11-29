import { sampleRecipes, type Recipe } from "../data/recipes";
import { createSlugRegistry } from "./uniqueSlugRegistry";

/** URL-friendly slug from a recipe title, e.g. "Jalapeño Popper Wontons" -> "jalapeno-popper-wontons". */
export function slugify(title: string): string {
  return title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const registry = createSlugRegistry(sampleRecipes, slugify);

export function getRecipeBySlug(slug: string): Recipe | undefined {
  return registry.get(slug);
}

export function recipePath(recipe: Pick<Recipe, "title"> & Partial<Recipe>): string {
  return `/recipe/${registry.slugFor(recipe)}`;
}

export function allRecipeSlugs(): string[] {
  return registry.slugs();
}
