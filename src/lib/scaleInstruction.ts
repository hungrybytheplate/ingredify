// Scales quantities in instruction text (e.g. "1 1/2 cups", "2 tsp", "1 egg")
// while leaving temperatures, times and sizes (°F, minutes, inches) untouched.
const UNITS =
  "cups?|c\\.|tablespoons?|tbsps?|teaspoons?|tsps?|pounds?|lbs?|ounces?|oz|grams?|g|kg|ml|liters?|l|quarts?|pints?|gallons?|cloves?|large|medium|small|eggs?|egg yolks?|egg whites?|sticks?|slices?|cans?|packages?|pinch(?:es)?|dash(?:es)?|sprigs?|bunch(?:es)?|heads?|stalks?|whole|handfuls?|scoops?|bananas?|apples?|lemons?|limes?|oranges?|onions?|potatoes?|tomatoes?|carrots?|jalape(?:n|ñ)os?|avocados?|peppers?|shallots?|leaves|fillets?|breasts?|thighs?|tortillas?|wrappers?|pieces?";

const NUM = "(\\d+\\s+\\d+\\/\\d+|\\d+\\/\\d+|\\d+(?:\\.\\d+)?)";
const RE = new RegExp(`(^|[^\\d/.°-])${NUM}(\\s*(?:-|to)\\s*${NUM})?(\\s*)(?=(?:${UNITS})\\b)`, "gi");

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

export function scaleInstruction(text: string, multiplier: number): string {
  if (multiplier === 1) return text;
  return text.replace(RE, (_m, pre, a, range, b, sp) => {
    const first = formatQuantity(parse(a) * multiplier);
    const second = range ? range.replace(b, formatQuantity(parse(b) * multiplier)) : "";
    return `${pre}${first}${second}${sp}`;
  });
}
