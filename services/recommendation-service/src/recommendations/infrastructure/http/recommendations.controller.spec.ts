import { describe, expect, it, jest } from '@jest/globals';
import { BadRequestException } from '@nestjs/common';
import { RecommendationsController } from './recommendations.controller.js';
import { DeletePreferencesUseCase } from '../../application/use-cases/delete-preferences.use-case.js';
import { GetPreferencesUseCase } from '../../application/use-cases/get-preferences.use-case.js';
import { GetRecommendationsUseCase } from '../../application/use-cases/get-recommendations.use-case.js';
import { SavePreferencesUseCase } from '../../application/use-cases/save-preferences.use-case.js';
import type { AuthenticatedRequest } from './auth.guard.js';
import type { CatalogReader } from '../../domain/ports/catalog.reader.js';
import type { PreferencesRepository } from '../../domain/ports/preferences.repository.js';

describe('RecommendationsController', () => {
  it('requires explicit consent and saves only the authenticated subject', async () => {
    const save = jest.fn<PreferencesRepository['save']>(async () => undefined);
    const repository: PreferencesRepository = {
      save,
      find: async () => null,
      delete: async () => undefined,
    };
    const catalog: CatalogReader = { products: async () => [] };
    const controller = new RecommendationsController(
      new GetRecommendationsUseCase(repository, catalog),
      new GetPreferencesUseCase(repository),
      new SavePreferencesUseCase(repository),
      new DeletePreferencesUseCase(repository),
    );
    const request = { user: { sub: 'authenticated-user' } } as AuthenticatedRequest;
    await expect(controller.save(request, { categories: [] })).rejects.toBeInstanceOf(BadRequestException);
    expect(save).not.toHaveBeenCalled();
    await controller.save(request, { consent: true, categories: ['Libros'], userId: 'other-user' });
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ userId: 'authenticated-user' }));
  });
});
