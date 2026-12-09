// Scales quantities in instruction text (e.g. "1 1/2 cups", "2 tsp", "1 egg")
// while leaving temperatures, times and sizes (°F, minutes, inches) untouched.
const UNITS =
  "cups?|c\\.|tablespoons?|tbsps?|teaspoons?|tsps?|pounds?|lbs?|ounces?|oz|grams?|g|kg|ml|liters?|l|quarts?|pints?|gallons?|cloves?|large|medium|small|egg yolks?|egg whites?|eggs?|sticks?|slices?|cans?|packages?|pinch(?:es)?|dash(?:es)?|sprigs?|bunch(?:es)?|heads?|stalks?|whole|handfuls?|scoops?|bananas?|apples?|lemons?|limes?|oranges?|onions?|potatoes?|tomatoes?|carrots?|jalape(?:n|ñ)os?|avocados?|peppers?|shallots?|leaf|leaves|fillets?|breasts?|thighs?|tortillas?|wrappers?|pieces?";

const NUM = "(\\d+\\s+\\d+\\/\\d+|\\d+\\/\\d+|\\d+(?:\\.\\d+)?)";
const RE = new RegExp(`(^|[^\\d/.°-])${NUM}(\\s*(?:-|to)\\s*${NUM})?(\\s*)(${UNITS})(?![a-z])`, "gi");

const parse = (s: string): number => {
  const t = s.trim();
  const mixed = t.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) return +mixed[1] + +mixed[2] / +mixed[3];
  const frac = t.match(/^(\d+)\/(\d+)$/);
  if (frac) return +frac[1] / +frac[2];
  return parseFloat(t);
};

const FRACS: [number, string][] = [[0.25, "1/4"], [1 / 3, "1/3"], [0.5, "1/2"], [2 / 3, "2/3"], [0.75, "3/4"]];

export const formatQuantity = (n: number): string => {
  const whole = Math.floor(n + 1e-9);
  const rest = n - whole;
  if (rest < 0.05) return String(whole);
  if (rest > 0.95) return String(whole + 1);
  const f = FRACS.find(([v]) => Math.abs(v - rest) < 0.05);
  if (f) return whole ? `${whole} ${f[1]}` : f[1];
  return String(Math.round(n * 10) / 10);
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
    const firstN = parse(a) * multiplier;
    const lastN = range ? parse(b) * multiplier : firstN;
    const first = formatQuantity(firstN);
    const second = range ? range.replace(b, formatQuantity(lastN)) : "";
    return `${pre}${first}${second}${sp}${fitUnit(unit, lastN)}`;
  });
}

// Scales an ingredient-list amount and fits the unit's first word to the new quantity,
// so the list reads the same way as the scaled steps ("1 1/2 cups", "1/4 tsp").
export function scaleIngredientAmount(amount: string, unit: string, multiplier: number): string {
  const n = parseFloat(amount);
  if (isNaN(n)) return `${amount} ${unit}`.trim();
  const q = n * multiplier;
  const fitted = unit.replace(/^([A-Za-zñ]+(?: (?:yolk|white)s?)?)/, (w) => fitUnit(w, q));
  return `${formatQuantity(q)} ${fitted}`.trim();
}
