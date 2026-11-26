import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import {
	InvalidProductError,
	ProductEntity,
} from '../../domain/entities/product.entity.js';
import type { ProductRepository } from '../../domain/ports/product.repository.js';
import { AdjustProductStockUseCase } from './adjust-product-stock.use-case.js';

describe('AdjustProductStockUseCase', () => {
	const existing = new ProductEntity(
		'prod-1',
		'Camiseta UV',
		'Algodón',
		'/img.png',
		'Ropa',
		45000,
		2,
		'cat-ropa',
		'seller-1',
		true,
	);

	const products: ProductRepository = {
		findAll: jest.fn(),
		findById: jest.fn(async () => existing),
		findByCategoryId: jest.fn(),
		countImageReferences: jest.fn(),
		updateCategoryName: jest.fn(),
		save: jest.fn(),
		update: jest.fn(),
		setActive: jest.fn(),
		adjustStock: jest.fn(),
	};

	const useCase = new AdjustProductStockUseCase(products);

	beforeEach(() => {
		jest.clearAllMocks();
	});

	it('decrements stock atomically when inventory is available', async () => {
		const updated = new ProductEntity(
			existing.id,
			existing.name,
			existing.description,
			existing.imageUrl,
			existing.category,
			existing.price,
			0,
			existing.categoryId,
			existing.profileId,
			existing.active,
		);
		jest.mocked(products.adjustStock).mockResolvedValueOnce(updated);

		const result = await useCase.execute('prod-1', -2);
		expect(result?.stock).toBe(0);
		expect(products.adjustStock).toHaveBeenCalledWith('prod-1', -2);
	});

	it('throws InvalidProductError when requested decrement exceeds available stock', async () => {
		jest.mocked(products.adjustStock).mockResolvedValueOnce(null);
		jest.mocked(products.findById).mockResolvedValueOnce(existing);

		await expect(useCase.execute('prod-1', -5)).rejects.toThrow(
			InvalidProductError,
		);
	});

	it('rejects zero or non-integer stock deltas', async () => {
		await expect(useCase.execute('prod-1', 0)).rejects.toThrow(
			InvalidProductError,
		);
		await expect(useCase.execute('prod-1', 1.5)).rejects.toThrow(
			InvalidProductError,
		);
	});
});
