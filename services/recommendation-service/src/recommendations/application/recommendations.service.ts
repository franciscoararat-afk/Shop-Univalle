import { Inject, Injectable } from '@nestjs/common';
import {
  CATALOG_READER,
  PREFERENCES_REPOSITORY,
  normalizeCategoryName,
  normalizeCategories,
  type CatalogReader,
  type PreferencesRepository,
} from '../domain/recommendations.js';

@Injectable()
export class RecommendationsService {
  constructor(
    @Inject(PREFERENCES_REPOSITORY) private readonly preferences: PreferencesRepository,
    @Inject(CATALOG_READER) private readonly catalog: CatalogReader,
  ) {}

  async getPreferences(userId: string) {
    const preferences = await this.preferences.find(userId);
    return {
      enabled: preferences !== null,
      categories: preferences?.categories ?? [],
      consentedAt: preferences?.consentedAt ?? null,
    };
  }

  async savePreferences(userId: string, categories: unknown) {
    const preferences = {
      userId,
      categories: normalizeCategories(categories),
      consentedAt: new Date(),
    };
    await this.preferences.save(preferences);
    return { enabled: true, categories: preferences.categories, consentedAt: preferences.consentedAt };
  }

  async deletePreferences(userId: string) {
    await this.preferences.delete(userId);
    return { enabled: false, categories: [], consentedAt: null };
  }

  async getRecommendations(userId: string) {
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
