import { Link } from "react-router-dom";
import { recipePath } from "@/lib/recipeSlug";
import { drinkPath } from "@/lib/drinkSlug";

const groups: { label: string; items: string[]; drinks?: boolean }[] = [
  { label: "Appetizers & Finger Foods", items: ["Baked Brie with Cranberries & Pecans", "Cranberry Brie Puff Pastry Bites", "Classic Deviled Eggs", "Jalapeño Popper Wontons", "Grape Jelly Cocktail Meatballs"] },
  { label: "Dips to Share", items: ["Buffalo Chicken Dip", "Spinach Artichoke Dip", "Jalapeño Popper Dip", "Whipped Feta Dip"] },
  {
    label: "Potluck Sides",
    items: [
      "Ultimate Baked Mac and Cheese",
      "Classic Scalloped Potatoes",
      "Maple Bacon Roasted Brussels Sprouts",
      "Soft Butter Dinner Rolls",
    ],
  },
  { label: "For the Holiday Table", items: ["Cranberry Glazed Holiday Ham"] },
  { label: "Desserts & Sweet Treats", items: ["Classic Gingerbread Cookies", "Holiday Sugar Cookies", "Layered Peppermint Bark", "Fudgy Chocolate Brownies", "Dutch Apple Crumb Pie"] },
  { label: "Drinks", drinks: true, items: ["Cranberry Apple Holiday Punch", "Mulled Apple Cider", "Virgin Eggnog", "Maple Bourbon Old Fashioned", "Spiked Apple Cider"] },
];

export function ThanksgivingMenu() {
  return (
    <details aria-labelledby="holiday-party-heading" className="group rounded-2xl border border-border/50 bg-card p-4 shadow-soft lg:col-span-2">
      <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-3">
        <span>
          <h2 id="holiday-party-heading" className="font-serif text-xl font-semibold text-foreground">🎉 Holiday Party Recipes</h2>
          <span className="block text-sm text-muted-foreground mt-1">Bring a dish or host the party with festive bites, sides, sweets, and drinks.</span>
        </span>
        <span className="shrink-0 rounded-full bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground group-open:hidden">See menu</span>
        <span className="hidden shrink-0 text-sm font-medium text-muted-foreground group-open:inline">Hide</span>
      </summary>
      <div className="mt-3 space-y-3">
        {groups.map((g) => (
          <div key={g.label}>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1.5">{g.label}</p>
            <div className="flex flex-wrap gap-2">
              {g.items.map((title) => (
                <Link
                  key={title}
                  to={g.drinks ? drinkPath({ title }) : recipePath({ title })}
                  className="inline-flex min-h-10 items-center rounded-full border border-border bg-background px-3 text-sm font-medium text-foreground hover:bg-accent hover:text-accent-foreground"
                >
                  {title}
                </Link>
              ))}
            </div>
            {g.drinks && (
              <Link
                to="/?mode=drink&holiday=1"
                className="mt-2 inline-flex min-h-10 items-center rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                Find more drinks →
              </Link>
            )}
          </div>
        ))}
      </div>
    </details>
  );
}
