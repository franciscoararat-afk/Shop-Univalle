import { describe, expect, it, jest } from '@jest/globals';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import type { AxiosRequestConfig } from 'axios';
import { of } from 'rxjs';
import { RecommendationsController } from './recommendations.controller';

describe('RecommendationsController', () => {
  it('forwards credentials and preference data to the service', async () => {
    const request = jest.fn((_config: AxiosRequestConfig) =>
      of({ data: { enabled: true } }),
    );
    const controller = new RecommendationsController(
      { request } as unknown as HttpService,
      { get: () => 'http://recommendations:3000' } as unknown as ConfigService,
    );
    const data = { consent: true, categories: ['Libros'] };
    await expect(controller.save(data, 'Bearer token')).resolves.toEqual({ enabled: true });
    expect(request).toHaveBeenCalledWith(expect.objectContaining({
      method: 'put',
      url: 'http://recommendations:3000/recommendations/preferences',
      headers: { authorization: 'Bearer token' },
      data,
    }));
  });
});
