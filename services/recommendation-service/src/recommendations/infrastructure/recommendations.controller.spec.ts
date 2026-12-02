import { describe, expect, it, jest } from '@jest/globals';
import { BadRequestException } from '@nestjs/common';
import { RecommendationsController } from './recommendations.controller.js';
import { RecommendationsService } from '../application/recommendations.service.js';
import type { AuthenticatedRequest } from './auth.guard.js';
import type { CatalogReader, PreferencesRepository } from '../domain/recommendations.js';

describe('RecommendationsController', () => {
  it('requires explicit consent and saves only the authenticated subject', async () => {
    const save = jest.fn<PreferencesRepository['save']>(async () => undefined);
    const repository: PreferencesRepository = {
      save,
      find: async () => null,
      delete: async () => undefined,
    };
    const catalog: CatalogReader = { products: async () => [] };
    const controller = new RecommendationsController(new RecommendationsService(repository, catalog));
    const request = { user: { sub: 'authenticated-user' } } as AuthenticatedRequest;
    await expect(controller.save(request, { categories: [] })).rejects.toBeInstanceOf(BadRequestException);
    expect(save).not.toHaveBeenCalled();
    await controller.save(request, { consent: true, categories: ['Libros'], userId: 'other-user' });
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ userId: 'authenticated-user' }));
  });
});
