type NamedItem = { id: string; title: string; description?: string; ingredients?: string[]; instructions?: string[] };

/** Preserve existing title URLs; allocate a separate URL to every colliding entry. */
export function createSlugRegistry<T extends NamedItem>(items: T[], slugify: (value: string) => string) {
  const bySlug = new Map<string, T>();
  const byObject = new WeakMap<object, string>();
  const bySignature = new Map<string, string>();
  const byIdentity = new Map<string, string>();
  const reserved = new Set(items.map(item => slugify(item.title)));
  const signature = (item: Partial<NamedItem>) => JSON.stringify([
    item.id, item.title, item.description, item.ingredients, item.instructions,
  ]);

  for (const item of items) {
    const base = slugify(item.title);
    let slug = base;
    if (bySlug.has(slug)) {
      const suffix = `${base}-${slugify(item.id) || "variant"}`;
      slug = suffix;
      let number = 2;
      while (bySlug.has(slug) || reserved.has(slug)) slug = `${suffix}-${number++}`;
    }
    bySlug.set(slug, item);
    byObject.set(item, slug);
    const key = signature(item);
    if (!bySignature.has(key)) bySignature.set(key, slug);
    const identity = JSON.stringify([item.id, item.title]);
    if (!byIdentity.has(identity)) byIdentity.set(identity, slug);
  }

  return {
    get: (slug: string) => bySlug.get(slug),
    slugs: () => [...bySlug.keys()],
    slugFor: (item: Pick<NamedItem, "title"> & Partial<NamedItem>) =>
      byObject.get(item) ?? bySignature.get(signature(item)) ??
      byIdentity.get(JSON.stringify([item.id, item.title])) ?? slugify(item.title),
  };
}