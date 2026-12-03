import { normalizeCategoryName } from '../../domain/entities/preferences.entity.js';
import type { CatalogReader } from '../../domain/ports/catalog.reader.js';
import type { PreferencesRepository } from '../../domain/ports/preferences.repository.js';

export class GetRecommendationsUseCase {
  constructor(
    private readonly preferences: PreferencesRepository,
    private readonly catalog: CatalogReader,
  ) {}

  async execute(userId: string) {
    const preferences = await this.preferences.find(userId);
    if (!preferences) return { personalized: false, items: [] };
    const products = await this.catalog.products();
    const categories = preferences.categories.map(normalizeCategoryName);
    const items = products
      .filter((product) => product.active !== false && product.stock > 0)
      .filter((product) => categories.length === 0 || categories.includes(normalizeCategoryName(product.category)))
      .sort((a, b) => categories.indexOf(normalizeCategoryName(a.category)) - categories.indexOf(normalizeCategoryName(b.category)))
      .slice(0, 20);
    return { personalized: true, items };
  }
}
