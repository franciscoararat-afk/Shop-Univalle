import {
	InvalidProductError,
	type ProductEntity,
} from '../../domain/entities/product.entity.js';
import type { ProductRepository } from '../../domain/ports/product.repository.js';

export class AdjustProductStockUseCase {
	constructor(private readonly productRepository: ProductRepository) {}

	async execute(id: string, delta: number): Promise<ProductEntity | null> {
		if (typeof id !== 'string' || !id.trim()) {
			throw new InvalidProductError('El identificador del producto es obligatorio');
		}
		if (typeof delta !== 'number' || !Number.isSafeInteger(delta) || delta === 0) {
			throw new InvalidProductError(
				'El ajuste de inventario debe ser un número entero distinto de cero',
			);
		}

		const updated = await this.productRepository.adjustStock(id.trim(), delta);
		if (updated) {
			return updated;
		}

		const existing = await this.productRepository.findById(id.trim(), undefined, true);
		if (!existing) {
			return null;
		}
		if (delta < 0 && !existing.active) {
			throw new InvalidProductError(
				`El producto "${existing.name}" no está disponible actualmente`,
			);
		}
		if (delta < 0 && existing.stock < Math.abs(delta)) {
			throw new InvalidProductError(
				`Stock insuficiente para "${existing.name}": solo hay ${existing.stock} unidad(es) disponible(s)`,
			);
		}
		return null;
	}
}
