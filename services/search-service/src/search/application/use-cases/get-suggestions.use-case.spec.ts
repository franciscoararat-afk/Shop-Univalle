import { describe, expect, it, jest } from '@jest/globals';
import type { ProductSuggestion } from '../../domain/entities/product-suggestion.js';
import type { CatalogReader } from '../../domain/ports/catalog.reader.js';
import { GetSuggestionsUseCase } from './get-suggestions.use-case.js';

const products: ProductSuggestion[] = [
  { id: '1', name: 'Portátil UV', category: 'Tecnología', description: 'Equipo', profileId: null, active: true },
  { id: '2', name: 'Póster UV', category: 'Papelería', description: 'Decoración', profileId: null, active: true },
  { id: '3', name: 'Portátil inactivo', category: 'Tecnología', description: '', profileId: null, active: false },
];

describe('GetSuggestionsUseCase', () => {
  it('finds partial, accent-insensitive matches and excludes inactive products', async () => {
    const catalog: CatalogReader = {
      products: jest.fn(async () => products),
    };
    const useCase = new GetSuggestionsUseCase(catalog);

    await expect(useCase.execute('po')).resolves.toEqual([
      { id: '1', name: 'Portátil UV', category: 'Tecnología' },
      { id: '2', name: 'Póster UV', category: 'Papelería' },
    ]);
  });

  it('passes profile filtering to the catalog and caps results at eight', async () => {
    const manyProducts = Array.from({ length: 10 }, (_, index) => ({
      ...products[0],
      id: String(index),
      name: `Portátil ${index}`,
    }));
    const catalog: CatalogReader = {
      products: jest.fn(async () => manyProducts),
    };
    const useCase = new GetSuggestionsUseCase(catalog);

    await expect(useCase.execute('por', 'store-1')).resolves.toHaveLength(8);
    expect(catalog.products).toHaveBeenCalledWith('store-1');
  });

  it('does not request catalog products for a one-character query', async () => {
    const catalog: CatalogReader = {
      products: jest.fn(async () => products),
    };
    const useCase = new GetSuggestionsUseCase(catalog);

    await expect(useCase.execute(' p ')).resolves.toEqual([]);
    expect(catalog.products).not.toHaveBeenCalled();
  });
});
