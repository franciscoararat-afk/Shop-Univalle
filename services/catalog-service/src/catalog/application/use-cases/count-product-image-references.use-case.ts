import { InvalidProductError } from '../../domain/entities/product.entity.js';
import type { ProductRepository } from '../../domain/ports/product.repository.js';

export class CountProductImageReferencesUseCase {
	constructor(private readonly productRepository: ProductRepository) {}

	async count(imageUrl: string, excludeId?: string): Promise<number> {
		if (typeof imageUrl !== 'string' || !imageUrl.trim()) {
			throw new InvalidProductError('La imagen no es válida');
		}
		return this.productRepository.countImageReferences(imageUrl.trim(), excludeId);
	}

	async isSafeToDelete(
		productId: string,
		imageUrl: string,
		profileId: string,
	): Promise<{ found: boolean; safeToDelete: boolean }> {
		if (typeof imageUrl !== 'string' || !imageUrl.trim()) {
			throw new InvalidProductError('La imagen anterior no es válida');
		}
		const product = await this.productRepository.findById(productId, profileId, true);
		if (!product) {
			return { found: false, safeToDelete: false };
		}
		if (product.imageUrl === imageUrl.trim()) {
			return { found: true, safeToDelete: false };
		}
		const references = await this.productRepository.countImageReferences(
			imageUrl.trim(),
			productId,
		);
		return { found: true, safeToDelete: references === 0 };
	}
}
