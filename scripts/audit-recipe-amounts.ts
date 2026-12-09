/// <reference types="node" />
import { sampleRecipes, type Recipe } from "../src/data/recipes";
import { pantryItems } from "../src/data/ingredients";
import { parseQuantity, QUANTITY_PATTERN, formatQuantity, fitUnit } from "../src/lib/scaleInstruction";
import { writeFileSync } from "node:fs";

const names = new Map(pantryItems.flatMap(category => category.items).map(item => [item.id, item.name]));
const normalize = (text: string) => text.toLowerCase().replace(/[-–]/g, " ").replace(/\s+/g, " ").trim();
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const aliases = (id: string) => [...new Set([id.replace(/-/g, " "), names.get(id) ?? "", ...(id === "flour" ? ["all purpose flour"] : []), ...(id === "berries" ? ["mixed berries", "fresh berries"] : []), ...(id === "oats" ? ["rolled oats"] : [])])]
  .filter(Boolean).flatMap(name => [normalize(name), normalize(name).replace(/eggs\b/g, "egg")]);
const unitPattern = "tablespoons?|tbsp|teaspoons?|tsp|cups?|ounces?|oz|pounds?|lbs?|grams?|g|kilograms?|kg|milliliters?|ml|liters?|l|cloves?|sticks?|slices?|cans?|packages?|eggs?|large|medium|small|sprigs?|stalks?|heads?|bunches|bunch";
const quantityRegex = () => new RegExp(`(?<![\\d/.°–-])(${QUANTITY_PATTERN})\\s+(${unitPattern})\\b`, "gi");
const units: Record<string, [string, number]> = {
  teaspoon: ["volume", 1], tsp: ["volume", 1], tablespoon: ["volume", 3], tbsp: ["volume", 3], cup: ["volume", 48],
  gram: ["mass", 1], g: ["mass", 1], kilogram: ["mass", 1000], kg: ["mass", 1000],
  ounce: ["mass", 28.349523125], oz: ["mass", 28.349523125], pound: ["mass", 453.59237], lb: ["mass", 453.59237],
  milliliter: ["metric-volume", 1], ml: ["metric-volume", 1], liter: ["metric-volume", 1000], l: ["metric-volume", 1000],
};
function unitValue(raw: string): [string, number] {
  const word = normalize(raw).split(/[ ,(]/)[0].replace(/s$/, "");
  return units[word] ?? [word === "egg" || ["large", "medium", "small", ""].includes(word) ? "count" : word, 1];
}
export interface Use { step: number; amount: number; unit: string; text: string; context: string }
export interface Finding { recipe: string; id: string; ingredient: string; listed: string; total: string; reason: string; uses: Use[]; unmeasured: { step: number; text: string }[] }

export function auditMultiStepAmounts(recipes: Recipe[]): { findings: Finding[]; checked: number; matching: number } {
  const findings: Finding[] = [];
  let checked = 0, matching = 0;
  for (const recipe of recipes) {
    const byIngredient = new Map<string, Use[]>();
    const candidates = recipe.ingredients.flatMap(id => aliases(id).map(alias => ({ id, alias }))).sort((a, b) => b.alias.length - a.alias.length);
    recipe.instructions.forEach((text, index) => {
      const matches = [...text.matchAll(quantityRegex())];
      for (let i = 0; i < matches.length; i++) {
        const match = matches[i];
        const start = (match.index ?? 0) + match[0].length;
        const end = Math.min(matches[i + 1]?.index ?? text.length, start + 90);
        const tail = normalize(text.slice(start, end).split(/[.;:]/)[0]);
        // Only connect the nearest ingredient in a measured phrase, not later ingredients in a sentence.
        const identified = candidates.map(candidate => ({ ...candidate, position: tail.search(new RegExp(`\\b${escape(candidate.alias)}\\b`)) }))
          .filter(candidate => candidate.position >= 0 && candidate.position < 35)
          .sort((a, b) => a.position - b.position || b.alias.length - a.alias.length)[0];
        let id = identified?.id;
        if (/^eggs?$/i.test(match[2]) && recipe.ingredients.includes("eggs")) id = "eggs";
        if (!id) continue;
        // Reject a distant noun beyond a conjunction: e.g. "1 cup water and stir in flour".
        if (identified) {
          const prefix = tail.slice(0, identified.position).trim();
          const allowed = /^(?:(?:of|the|a|layer|fresh|freshly|frozen|soft|softened|melted|cold|warm|hot|chopped|finely|grated|shredded|diced|sliced|minced|beaten|large|medium|small|dried|ground|rolled|greek|unsalted|salted|extra|virgin|each|more|remaining|reserved|very|arborio)\s*)*$/;
          if (!allowed.test(prefix)) continue;
          const after = tail.slice(identified.position + identified.alias.length);
          if (/^\s*(?:water|juice|zest|mixture|ricotta mixture)\b/.test(after)) continue;
        }
        const use: Use = { step: index + 1, amount: parseQuantity(match[1]), unit: match[2], text, context: tail };
        byIngredient.set(id, [...(byIngredient.get(id) ?? []), use]);
      }
    });
    for (const [id, uses] of byIngredient) {
      const ingredientAliases = aliases(id);
      const unmeasured = recipe.instructions.flatMap((text, index) => !uses.some(use => use.step === index + 1)
        && ingredientAliases.some(alias => {
          const value = normalize(text);
          const aliasPattern = escape(alias);
          const mention = value.match(new RegExp(`\\b${aliasPattern}\\b`));
          if (!mention || /\b(brown|powdered|coconut|cream)\s*$/.test(value.slice(Math.max(0, (mention.index ?? 0) - 20), mention.index))) return false;
          return new RegExp(`\\b(?:more|extra|additional|remaining|reserved|another)\\b[^.;]{0,35}\\b${aliasPattern}\\b|\\b(?:add|adding|sprinkle|dot|drizzle|melt|mix|whisk)\\b[^.;]{0,25}\\b${aliasPattern}\\b`, "i").test(value);
        })
        ? [{ step: index + 1, text }] : []);
      if (new Set([...uses.map(use => use.step), ...unmeasured.map(use => use.step)]).size < 2) continue;
      checked++;
      const listed = recipe.ingredientAmounts?.find(item => item.id === id);
      const base = listed ? unitValue(listed.unit) : unitValue(uses[0].unit);
      const compatible = uses.every(use => unitValue(use.unit)[0] === base[0]);
      const sum = compatible ? uses.reduce((total, use) => total + use.amount * unitValue(use.unit)[1], 0) / base[1] : NaN;
      const listedNumber = listed ? parseQuantity(listed.amount) : NaN;
      const uncertain = uses.some(use => /\b(per|each|remaining|reserved|divided|optional|if|or|about|additional)\b/i.test(use.text));
      const equals = Number.isFinite(sum) && Number.isFinite(listedNumber) && Math.abs(sum - listedNumber) < 0.001;
      if (equals && !uncertain && !unmeasured.length) { matching++; continue; }
      const totalUnit = (listed?.unit || uses[0].unit).split(/[ ,(]/)[0];
      findings.push({ recipe: recipe.title, id: recipe.id, ingredient: id, listed: listed ? `${listed.amount} ${listed.unit}` : "No amount listed", total: compatible ? `${formatQuantity(sum)} ${fitUnit(totalUnit, sum)}` : "Incompatible units; cannot total safely", reason: !listed ? "Ingredient-list amount missing" : !Number.isFinite(listedNumber) ? "Compound or nonnumeric listed amount needs manual review" : !compatible ? "Units need review" : uncertain ? "Possible repeated, optional, remaining, or per-serving amount; do not assume additive" : sum > listedNumber + 0.001 ? "Measured step sum exceeds listed amount" : unmeasured.length ? "Other steps mention this ingredient without a matched measurement; extra use or repeated reference needs review" : "Measured step sum is below listed amount; other uses may be unmeasured", uses, unmeasured });
    }
  }
  return { findings, checked, matching };
}

export function fractionRecipes(recipes: Recipe[]) {
  const fraction = /[¼½¾⅐⅑⅒⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]/;
  return recipes.filter(recipe => recipe.instructions.some(text => fraction.test(text)) || recipe.ingredientAmounts?.some(item => fraction.test(item.amount)));
}

export function renderReport(recipes: Recipe[]): string {
  const audit = auditMultiStepAmounts(recipes);
  const fractions = fractionRecipes(recipes);
  audit.findings.sort((a, b) => {
    const priority = (finding: Finding) => finding.reason.includes("exceeds") ? 0 : finding.reason.includes("missing") || finding.reason.includes("nonnumeric") ? 1 : 2;
    return priority(a) - priority(b);
  });
  const lines = ["# Recipe fractions and multi-step amounts review", "", `Reviewed ${recipes.length} recipes. ${fractions.length} contain ½-style fractions (including sizes and other non-ingredient values).`, "", "Fraction scaling now shares one parser for ingredient lists and instructions, including ½, 1½, 1 ½ and 1/2. Temperatures, times and dimensions are not scaled. Missing ingredient-list measurements are not invented.", "", `Detected ${audit.checked} ingredient/recipe pairs mentioned across multiple steps with at least one measured use: ${audit.matching} have matching comparable totals without ambiguity, and ${audit.findings.length} are flagged below.`, "", "## How to read the flags", "", "These are review candidates, not confirmed errors. Totals assume measured uses are additive; repeated descriptions, reserved amounts, optional alternatives, per-serving portions and unmeasured uses can make that assumption wrong. Only like units are converted (US cup = 16 tbsp = 48 tsp; mass units use standard conversions). Metric and US volume are not mixed. The wording-based audit may miss indirect references, count-only ingredients, ranges and amounts written in words. Unmeasured references are shown separately and never added to the total. No recipe amounts were changed by this audit.", "", "## Multi-step review flags", ""];
  lines.push("## Quick review index", "", "Listed totals and detected step sums are shown separately; missing uses and optional branches can affect totals.", "", "| # | Recipe | Ingredient | Listed amount | Detected sum |", "|---|---|---|---|---|");
  audit.findings.forEach((finding, index) => lines.push(`| ${index + 1} | ${finding.recipe} | ${finding.ingredient.replace(/-/g, " ")} | ${finding.listed} | ${finding.total} |`));
  lines.push("", "## Step-by-step evidence", "");
  audit.findings.forEach((finding, index) => {
    lines.push(`### ${index + 1}. ${finding.recipe} — ${finding.ingredient.replace(/-/g, " ")}`, "", `- Recipe ID: \`${finding.id}\``, `- Ingredient list: **${finding.listed}**`, `- Sum of detected measured uses: **${finding.total}**`, `- Review reason: ${finding.reason}`, "");
    for (const use of finding.uses) lines.push(`- Step ${use.step} (${formatQuantity(use.amount)} ${use.unit}): ${use.text}`);
    for (const use of finding.unmeasured) lines.push(`- Step ${use.step} (reference without a matched amount; not included in sum): ${use.text}`);
    lines.push("");
  });
  lines.push("## Recipes containing ½-style fractions", "", "This inventory includes fractions that represent ingredient amounts, thicknesses, fill levels or times; only supported ingredient amounts are scaled.", "");
  fractions.forEach((recipe, index) => lines.push(`${index + 1}. ${recipe.title} (\`${recipe.id}\`)`));
  return lines.join("\n") + "\n";
}

if (process.argv[1]?.endsWith("audit-recipe-amounts.ts")) {
  const destination = process.argv[2] ?? "/tmp/recipe-fractions-and-multistep-review.md";
  writeFileSync(destination, renderReport(sampleRecipes));
  const result = auditMultiStepAmounts(sampleRecipes);
  console.log(JSON.stringify({ recipes: sampleRecipes.length, fractionRecipes: fractionRecipes(sampleRecipes).length, checked: result.checked, matching: result.matching, flags: result.findings.length, destination }));
}