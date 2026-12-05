import { BadGatewayException, Injectable, Logger } from '@nestjs/common';
import type { ProductSuggestion } from '../../domain/entities/product-suggestion.js';
import type { CatalogReader } from '../../domain/ports/catalog.reader.js';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isProduct(value: unknown): value is ProductSuggestion {
  return isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.category === 'string' &&
    typeof value.description === 'string' &&
    (value.profileId === null || typeof value.profileId === 'string') &&
    typeof value.active === 'boolean';
}

@Injectable()
export class HttpCatalogReader implements CatalogReader {
  private readonly logger = new Logger(HttpCatalogReader.name);

  async products(profileId?: string): Promise<ProductSuggestion[]> {
    const baseUrl = (
      process.env.CATALOG_SERVICE_URL ?? 'http://localhost:3002'
    ).replace(/\/+$/, '');
    const params = new URLSearchParams();
    if (profileId) params.set('profileId', profileId);

    try {
      const suffix = params.size > 0 ? `?${params.toString()}` : '';
      const url = `${baseUrl}/products${suffix}`;
      if (process.env.NODE_ENV !== 'production') {
        console.log('[search-service] catalog request', { url });
      }
      const response = await fetch(url, {
        signal: AbortSignal.timeout(5000),
      });
      if (process.env.NODE_ENV !== 'production') {
        console.log('[search-service] catalog HTTP response', {
          status: response.status,
          ok: response.ok,
        });
      }
      if (!response.ok) {
        throw new Error(`Catálogo respondió ${response.status}`);
      }

      const data: unknown = await response.json();
      if (process.env.NODE_ENV !== 'production') {
        console.log('[search-service] catalog payload', {
          isArray: Array.isArray(data),
          count: Array.isArray(data) ? data.length : undefined,
          keys:
            typeof data === 'object' && data !== null && !Array.isArray(data)
              ? Object.keys(data)
              : undefined,
        });
      }
      if (!Array.isArray(data) || !data.every(isProduct)) {
        throw new Error('Respuesta inválida del catálogo');
      }
      return data.map((product) => ({
        id: product.id,
        name: product.name,
        category: product.category,
        description: product.description ?? '',
        profileId: product.profileId ?? null,
        active: product.active ?? true,
      }));
    } catch (error) {
      this.logger.error(
        'No se pudieron consultar los productos del catálogo',
        error instanceof Error ? error.stack : String(error),
      );
      throw new BadGatewayException(
        'No se pudieron consultar los productos del catálogo',
      );
    }
  }
}
