import { describe, expect, it, jest } from '@jest/globals';
import { DeletePreferencesUseCase } from './delete-preferences.use-case.js';
import { GetPreferencesUseCase } from './get-preferences.use-case.js';
import { GetRecommendationsUseCase } from './get-recommendations.use-case.js';
import { SavePreferencesUseCase } from './save-preferences.use-case.js';
import { InvalidCategoriesError, type Preferences } from '../../domain/entities/preferences.entity.js';
import type { CatalogReader } from '../../domain/ports/catalog.reader.js';
import type { PreferencesRepository } from '../../domain/ports/preferences.repository.js';

function setup(initial: Preferences | null = null) {
  let stored = initial;
  const preferences: PreferencesRepository = {
    find: jest.fn<PreferencesRepository['find']>(async () => stored),
    save: jest.fn<PreferencesRepository['save']>(async (value) => { stored = value; }),
    delete: jest.fn<PreferencesRepository['delete']>(async () => { stored = null; }),
  };
  const catalog: CatalogReader = {
    products: jest.fn<CatalogReader['products']>(async () => [
      { id: '1', name: 'Libro', category: 'Libros', price: 10, stock: 1 },
      { id: '2', name: 'Camisa', category: 'Ropa', price: 20, stock: 2 },
      { id: '3', name: 'Agotado', category: 'Libros', price: 30, stock: 0 },
      { id: '4', name: 'Inactivo', category: 'Libros', price: 30, stock: 1, active: false },
      { id: '5', name: 'Cuaderno', category: 'Papeleria', price: 15, stock: 3 },
    ]),
  };
  const getRecommendations = new GetRecommendationsUseCase(preferences, catalog);
  const getPreferences = new GetPreferencesUseCase(preferences);
  const savePreferences = new SavePreferencesUseCase(preferences);
  const deletePreferences = new DeletePreferencesUseCase(preferences);
  const service = {
    getRecommendations: (userId: string) => getRecommendations.execute(userId),
    getPreferences: (userId: string) => getPreferences.execute(userId),
    savePreferences: (userId: string, categories: unknown) => savePreferences.execute(userId, categories),
    deletePreferences: (userId: string) => deletePreferences.execute(userId),
  };
  return { service, preferences, catalog };
}

describe('Casos de uso de recomendaciones', () => {
  it('does not contact catalog without consent', async () => {
    const { service, catalog } = setup();
    await expect(service.getRecommendations('u')).resolves.toEqual({ personalized: false, items: [] });
    expect(catalog.products).not.toHaveBeenCalled();
  });

  it('saves validated categories and recommends available matching products', async () => {
    const { service } = setup();
    await service.savePreferences('u', [' Ropa ', 'Libros', 'ropa']);
    const result = await service.getRecommendations('u');
    expect(result.items.map((item) => item.id)).toEqual(['2', '1']);
    expect((await service.getPreferences('u')).categories).toEqual(['Ropa', 'Libros']);
  });

  it('matches categories regardless of accent differences', async () => {
    const { service } = setup();
    await service.savePreferences('u', ['Papelería']);
    const result = await service.getRecommendations('u');
    expect(result.items.map((item) => item.id)).toEqual(['5']);
  });

  it('rejects invalid categories without saving', async () => {
    const { service, preferences } = setup();
    await expect(service.savePreferences('u', [''])).rejects.toBeInstanceOf(InvalidCategoriesError);
    await expect(service.savePreferences('u', Array(11).fill('a'))).rejects.toBeInstanceOf(InvalidCategoriesError);
    expect(preferences.save).not.toHaveBeenCalled();
  });

  it('deletes preferences and stops requesting catalog after withdrawal', async () => {
    const { service, catalog } = setup({ userId: 'u', categories: [], consentedAt: new Date() });
    await service.deletePreferences('u');
    await expect(service.getRecommendations('u')).resolves.toEqual({ personalized: false, items: [] });
    expect(catalog.products).not.toHaveBeenCalled();
  });

  it('returns more than 20 matching products for the view-all grid', async () => {
    const preferences: PreferencesRepository = {
      find: async () => ({ userId: 'u', categories: [], consentedAt: new Date() }),
      save: async () => undefined,
      delete: async () => undefined,
    };
    const catalog: CatalogReader = {
      products: async () => Array.from({ length: 25 }, (_, index) => ({
        id: String(index),
        name: `Producto ${index}`,
        category: 'Tecnología',
        price: 1000,
        stock: 1,
      })),
    };
    const result = await new GetRecommendationsUseCase(preferences, catalog).execute('u');
    expect(result.items).toHaveLength(25);
  });
});
