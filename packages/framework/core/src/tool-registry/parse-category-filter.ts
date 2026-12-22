import type { ParsedCategoryFilter } from './types.js';

/** Разбирает список исключений «категория» и «категория:подкатегория» через запятую. */
export function parseCategoryFilter(value: string | undefined): ParsedCategoryFilter | undefined {
  const categories = new Set<string>();
  const categoriesWithSubcategories = new Map<string, Set<string>>();

  for (const entry of (value ?? '').split(',')) {
    const [category, subcategory, extra] = entry
      .split(':', 3)
      .map((part) => part.trim().toLowerCase());
    if (!category || extra !== undefined || subcategory === '') {
      continue;
    }
    if (subcategory === undefined) {
      categories.add(category);
      continue;
    }
    const group = categoriesWithSubcategories.get(category) ?? new Set<string>();
    group.add(subcategory);
    categoriesWithSubcategories.set(category, group);
  }

  if (categories.size === 0 && categoriesWithSubcategories.size === 0) {
    return undefined;
  }
  return { categories, categoriesWithSubcategories, includeAll: false };
}
