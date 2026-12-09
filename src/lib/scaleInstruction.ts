// Scales quantities in instruction text (e.g. "1 1/2 cups", "2 tsp", "1 egg")
// while leaving temperatures, times and sizes (°F, minutes, inches) untouched.
const UNITS =
  "cups?|c\\.|tablespoons?|tbsps?|teaspoons?|tsps?|pounds?|lbs?|ounces?|oz|grams?|g|kg|ml|liters?|l|quarts?|pints?|gallons?|cloves?|large|medium|small|egg yolks?|egg whites?|eggs?|sticks?|slices?|cans?|packages?|pinch(?:es)?|dash(?:es)?|sprigs?|bunch(?:es)?|heads?|stalks?|whole|handfuls?|scoops?|bananas?|apples?|lemons?|limes?|oranges?|onions?|potatoes?|tomatoes?|carrots?|jalape(?:n|ñ)os?|avocados?|peppers?|shallots?|leaf|leaves|fillets?|breasts?|thighs?|tortillas?|wrappers?|pieces?";

const VULGAR_FRACTIONS: Record<string, number> = {
  "¼": 1 / 4, "½": 1 / 2, "¾": 3 / 4, "⅐": 1 / 7, "⅑": 1 / 9, "⅒": 1 / 10,
  "⅓": 1 / 3, "⅔": 2 / 3, "⅕": 1 / 5, "⅖": 2 / 5, "⅗": 3 / 5, "⅘": 4 / 5,
  "⅙": 1 / 6, "⅚": 5 / 6, "⅛": 1 / 8, "⅜": 3 / 8, "⅝": 5 / 8, "⅞": 7 / 8,
};
export const QUANTITY_PATTERN = `(?:\\d+\\s+\\d+[/⁄]\\d+|\\d+[/⁄]\\d+|(?:\\d+\\s*)?[${Object.keys(VULGAR_FRACTIONS).join("")}]|\\d+(?:\\.\\d+)?)`;
const NUM = `(${QUANTITY_PATTERN})`;
const RE = new RegExp(`(^|[^\\d/.°–-])${NUM}(\\s*(?:-|–|to)\\s*${NUM})?(\\s*)(${UNITS})(?![a-z])`, "gi");

export const parseQuantity = (s: string): number => {
  const t = s.trim().replace(/⁄/g, "/");
  const vulgar = t.match(/^(\d*)\s*([¼½¾⅐⅑⅒⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞])$/);
  if (vulgar) return Number(vulgar[1]) + VULGAR_FRACTIONS[vulgar[2]];
  const mixed = t.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) return +mixed[1] + +mixed[2] / +mixed[3];
  const frac = t.match(/^(\d+)\/(\d+)$/);
  if (frac) return +frac[1] / +frac[2];
  return /^\d+(?:\.\d+)?$/.test(t) ? Number(t) : NaN;
};

const FRACS: [number, string][] = Object.entries(VULGAR_FRACTIONS).map(([, value]) => {
  const denominator = [2, 3, 4, 5, 6, 7, 8, 9, 10].find(d => Math.abs(value * d - Math.round(value * d)) < 1e-9) ?? 1;
  return [value, `${Math.round(value * denominator)}/${denominator}`];
});
for (let numerator = 1; numerator < 16; numerator += 2) FRACS.push([numerator / 16, `${numerator}/16`]);

export const formatQuantity = (n: number): string => {
  const whole = Math.floor(n + 1e-9);
  const rest = n - whole;
  if (rest < 1e-9) return String(whole);
  if (rest > 1 - 1e-9) return String(whole + 1);
  const f = FRACS.find(([v]) => Math.abs(v - rest) < 1e-9);
  if (f) return whole ? `${whole} ${f[1]}` : f[1];
  return String(Math.round(n * 1000) / 1000);
};

// Singular/plural pairs for countable unit words; abbreviations (tsp, oz, g) never change.
const PLURALS: Record<string, string> = {
  cup: "cups", tablespoon: "tablespoons", teaspoon: "teaspoons", pound: "pounds", ounce: "ounces",
  gram: "grams", liter: "liters", quart: "quarts", pint: "pints", gallon: "gallons", clove: "cloves",
  egg: "eggs", "egg yolk": "egg yolks", "egg white": "egg whites", stick: "sticks", slice: "slices",
  can: "cans", package: "packages", pinch: "pinches", dash: "dashes", sprig: "sprigs", bunch: "bunches",
  head: "heads", stalk: "stalks", handful: "handfuls", scoop: "scoops", banana: "bananas", apple: "apples",
  lemon: "lemons", lime: "limes", orange: "oranges", onion: "onions", potato: "potatoes", tomato: "tomatoes",
  carrot: "carrots", "jalapeño": "jalapeños", jalapeno: "jalapenos", avocado: "avocados", pepper: "peppers",
  shallot: "shallots", leaf: "leaves", fillet: "fillets", breast: "breasts", thigh: "thighs",
  tortilla: "tortillas", wrapper: "wrappers", piece: "pieces",
};
const SINGULARS = Object.fromEntries(Object.entries(PLURALS).map(([a, b]) => [b, a]));

const matchCase = (src: string, out: string) => (src[0] === src[0].toUpperCase() ? out[0].toUpperCase() + out.slice(1) : out);

export function fitUnit(unit: string, qty: number): string {
  const key = unit.toLowerCase();
  const plural = qty > 1 + 1e-9;
  if (plural && PLURALS[key]) return matchCase(unit, PLURALS[key]);
  if (!plural && SINGULARS[key]) return matchCase(unit, SINGULARS[key]);
  return unit;
}

export function scaleInstruction(text: string, multiplier: number): string {
  if (multiplier === 1) return text;
  return text.replace(RE, (_m, pre, a, range, b, sp, unit) => {
    const firstN = parseQuantity(a) * multiplier;
    const lastN = range ? parseQuantity(b) * multiplier : firstN;
    const first = formatQuantity(firstN);
    const second = range ? range.replace(b, formatQuantity(lastN)) : "";
    return `${pre}${first}${second}${sp}${fitUnit(unit, lastN)}`;
  });
}

// Scales an ingredient-list amount and fits the unit's first word to the new quantity,
// so the list reads the same way as the scaled steps ("1 1/2 cups", "1/4 tsp").
export function scaleIngredientAmount(amount: string, unit: string, multiplier: number): string {
  const n = parseQuantity(amount);
  if (!Number.isFinite(n)) {
    const range = amount.match(new RegExp(`^(${QUANTITY_PATTERN})\\s*(-|–|to)\\s*(${QUANTITY_PATTERN})$`));
    if (range) {
      const first = parseQuantity(range[1]) * multiplier;
      const last = parseQuantity(range[3]) * multiplier;
      const fitted = unit.replace(/^([A-Za-zñ]+(?: (?:yolk|white)s?)?)/, w => fitUnit(w, last));
      return `${formatQuantity(first)}${range[2] === "to" ? " to " : range[2]}${formatQuantity(last)} ${fitted}`.trim();
    }
    return `${amount} ${unit}`.trim();
  }
  const q = n * multiplier;
  const fitted = unit.replace(/^([A-Za-zñ]+(?: (?:yolk|white)s?)?)/, (w) => fitUnit(w, q));
  return `${formatQuantity(q)} ${fitted}`.trim();
}
