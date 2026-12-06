import type { ProductSuggestion } from '../entities/product-suggestion.js';

export interface CatalogReader {
  products(profileId?: string): Promise<ProductSuggestion[]>;
}

export const CATALOG_READER = Symbol('CATALOG_READER');
