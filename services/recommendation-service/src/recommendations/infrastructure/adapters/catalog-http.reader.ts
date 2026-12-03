import { BadGatewayException, Injectable, Logger } from '@nestjs/common';
import type { CatalogProduct } from '../../domain/entities/catalog-product.js';
import type { CatalogReader } from '../../domain/ports/catalog.reader.js';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isCatalogProduct(value: unknown): value is CatalogProduct {
  return isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.category === 'string' &&
    typeof value.price === 'number' && Number.isFinite(value.price) && value.price >= 0 &&
    typeof value.stock === 'number' && Number.isSafeInteger(value.stock) && value.stock >= 0 &&
    (value.active === undefined || typeof value.active === 'boolean') &&
    (value.description === undefined || typeof value.description === 'string') &&
    (value.imageUrl === undefined || typeof value.imageUrl === 'string') &&
    (value.profileId === undefined || value.profileId === null || typeof value.profileId === 'string');
}

@Injectable()
export class HttpCatalogReader implements CatalogReader {
  private readonly logger = new Logger(HttpCatalogReader.name);

  async products(): Promise<CatalogProduct[]> {
    const url = (process.env.CATALOG_SERVICE_URL ?? 'http://localhost:3002').replace(/\/+$/, '');
    try {
      const response = await fetch(`${url}/products`, { signal: AbortSignal.timeout(5000) });
      if (!response.ok) throw new Error(`Catálogo respondió ${response.status}`);
      const data: unknown = await response.json();
      if (!Array.isArray(data) || !data.every(isCatalogProduct)) {
        throw new Error('Respuesta inválida del catálogo');
      }
      return data.map((product) => ({
        id: product.id,
        name: product.name,
        category: product.category,
        price: product.price,
        stock: product.stock,
        ...(product.description === undefined ? {} : { description: product.description }),
        ...(product.imageUrl === undefined ? {} : { imageUrl: product.imageUrl }),
        ...(product.profileId === undefined ? {} : { profileId: product.profileId }),
        ...(product.active === undefined ? {} : { active: product.active }),
      }));
    } catch (error) {
      this.logger.error(
        'No se pudieron consultar los productos del catálogo',
        error instanceof Error ? error.stack : String(error),
      );
      throw new BadGatewayException('No se pudieron consultar los productos del catálogo');
    }
  }
}
