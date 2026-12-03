import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { BadGatewayException } from '@nestjs/common';
import { HttpCatalogReader } from './catalog-http.reader.js';

describe('HttpCatalogReader', () => {
  const previousUrl = process.env.CATALOG_SERVICE_URL;

  afterEach(() => {
    jest.restoreAllMocks();
    if (previousUrl === undefined) delete process.env.CATALOG_SERVICE_URL;
    else process.env.CATALOG_SERVICE_URL = previousUrl;
  });

  it('reads only the supported fields from the catalog API', async () => {
    process.env.CATALOG_SERVICE_URL = 'http://catalog:3000/';
    const fetch = jest.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify([{
        id: 'p1',
        name: 'Libro',
        category: 'Libros',
        price: 12000,
        stock: 4,
        active: true,
        internalField: 'not forwarded',
      }]), { status: 200 }),
    );

    await expect(new HttpCatalogReader().products()).resolves.toEqual([{
      id: 'p1',
      name: 'Libro',
      category: 'Libros',
      price: 12000,
      stock: 4,
      active: true,
    }]);
    expect(fetch).toHaveBeenCalledWith(
      'http://catalog:3000/products',
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it('rejects invalid responses instead of silently returning no products', async () => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify([{ id: 'broken', price: 'not-a-number' }]), { status: 200 }),
    );

    await expect(new HttpCatalogReader().products()).rejects.toBeInstanceOf(BadGatewayException);
  });
});
