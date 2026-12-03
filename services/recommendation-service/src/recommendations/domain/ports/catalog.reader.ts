import type { CatalogProduct } from '../entities/catalog-product.js';

export interface CatalogReader {
  products(): Promise<CatalogProduct[]>;
}

export const CATALOG_READER = Symbol('CATALOG_READER');
