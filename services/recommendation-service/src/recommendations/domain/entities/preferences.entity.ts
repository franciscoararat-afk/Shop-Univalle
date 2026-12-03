export interface Preferences {
  userId: string;
  categories: string[];
  consentedAt: Date;
}

export class InvalidCategoriesError extends Error {}

export function normalizeCategoryName(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('es')
    .trim();
}

export function normalizeCategories(value: unknown): string[] {
  if (!Array.isArray(value) || value.length > 10) {
    throw new InvalidCategoriesError('Selecciona hasta 10 categorías');
  }
  const categories: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string' || !item.trim() || item.trim().length > 80) {
      throw new InvalidCategoriesError('Cada categoría debe tener entre 1 y 80 caracteres');
    }
    const category = item.trim();
    if (!categories.some((existing) => normalizeCategoryName(existing) === normalizeCategoryName(category))) {
      categories.push(category);
    }
  }
  return categories;
}
