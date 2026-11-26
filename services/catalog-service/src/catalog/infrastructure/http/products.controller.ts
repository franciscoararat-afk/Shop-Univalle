import {
	BadRequestException,
	Body,
	Controller,
	Delete,
	Get,
	NotFoundException,
	Param,
	Patch,
	Post,
	Query,
	Req,
	UseGuards,
} from '@nestjs/common';
import { AdjustProductStockUseCase } from '../../application/use-cases/adjust-product-stock.use-case.js';
import { CountProductImageReferencesUseCase } from '../../application/use-cases/count-product-image-references.use-case.js';
import { CreateProductUseCase } from '../../application/use-cases/create-product.use-case.js';
import { GetProductUseCase } from '../../application/use-cases/get-product.use-case.js';
import { ListProductsUseCase } from '../../application/use-cases/list-products.use-case.js';
import { SetProductActiveUseCase } from '../../application/use-cases/set-product-active.use-case.js';
import { UpdateProductUseCase } from '../../application/use-cases/update-product.use-case.js';
import {
	InvalidProductError,
	type ProductData,
} from '../../domain/entities/product.entity.js';
import { CategoryNotFoundError } from '../../application/errors/category.errors.js';
import type { Request } from 'express';
import { AdminAuthGuard, CatalogAuthGuard } from './admin-auth.guard.js';

interface AuthenticatedProductRequest extends Request {
	user: { sub: string; email: string; role: string };
}

@Controller('products')
export class ProductsController {
	constructor(
		private readonly createProduct: CreateProductUseCase,
		private readonly getProduct: GetProductUseCase,
		private readonly listProducts: ListProductsUseCase,
		private readonly setProductActive: SetProductActiveUseCase,
		private readonly updateProduct: UpdateProductUseCase,
		private readonly adjustProductStock: AdjustProductStockUseCase,
		private readonly countProductImageReferences: CountProductImageReferencesUseCase,
	) {}

	@Get()
	findAll(@Query('profileId') profileId?: string) {
		return this.listProducts.execute(profileId);
	}

	@Get('manage')
	@UseGuards(CatalogAuthGuard)
	listForManagement(
		@Req() request: AuthenticatedProductRequest,
	) {
		return this.listProducts.execute(request.user.sub, true);
	}

	@Get('moderation')
	@UseGuards(AdminAuthGuard)
	listForModeration() {
		return this.listProducts.execute(undefined, true);
	}

	@Get('image-references')
	@UseGuards(CatalogAuthGuard)
	async countImageReferences(
		@Query('imageUrl') imageUrl: string,
	) {
		try {
			return { references: await this.countProductImageReferences.count(imageUrl) };
		} catch (error) {
			if (error instanceof InvalidProductError) {
				throw new BadRequestException(error.message);
			}
			throw error;
		}
	}

	@Get(':id')
	async findOne(@Param('id') id: string) {
		const product = await this.getProduct.execute(id);
		if (!product) {
			throw new NotFoundException('Product not found');
		}
		return product;
	}

	@Post()
	@UseGuards(CatalogAuthGuard)
	async create(
		@Body() input: ProductData,
		@Req() request: AuthenticatedProductRequest,
	) {
		try {
			return await this.createProduct.execute(input, request.user.sub);
		} catch (error) {
			if (error instanceof InvalidProductError) {
				throw new BadRequestException(error.message);
			}
			if (error instanceof CategoryNotFoundError) {
				throw new BadRequestException(error.message);
			}
			throw error;
		}
	}

	@Patch(':id/status')
	@UseGuards(AdminAuthGuard)
	async setStatus(
		@Param('id') id: string,
		@Body() input: { active?: unknown },
	) {
		if (typeof input.active !== 'boolean') {
			throw new BadRequestException('El estado activo debe ser verdadero o falso');
		}
		const product = await this.setProductActive.execute(id, input.active);
		if (!product) {
			throw new NotFoundException('Product not found');
		}
		return product;
	}

	@Patch(':id/restore')
	@UseGuards(CatalogAuthGuard)
	async restore(
		@Param('id') id: string,
		@Req() request: AuthenticatedProductRequest,
	) {
		const product = await this.setProductActive.execute(id, true, request.user.sub);
		if (!product) throw new NotFoundException('Product not found');
		return product;
	}

	@Delete(':id/moderation')
	@UseGuards(AdminAuthGuard)
	async removeForModeration(@Param('id') id: string) {
		const product = await this.setProductActive.execute(id, false);
		if (!product) throw new NotFoundException('Product not found');
		return product;
	}

	@Patch(':id/stock')
	@UseGuards(CatalogAuthGuard)
	async adjustStock(
		@Param('id') id: string,
		@Body() input: { delta?: unknown },
	) {
		try {
			const product = await this.adjustProductStock.execute(
				id,
				Number(input?.delta),
			);
			if (!product) throw new NotFoundException('Product not found');
			return product;
		} catch (error) {
			if (error instanceof InvalidProductError) {
				throw new BadRequestException(error.message);
			}
			throw error;
		}
	}

	@Patch(':id')
	@UseGuards(CatalogAuthGuard)
	async update(
		@Param('id') id: string,
		@Body() input: Partial<ProductData>,
		@Req() request: AuthenticatedProductRequest,
	) {
		try {
			const product = await this.updateProduct.execute(id, input, request.user.sub);
			if (!product) throw new NotFoundException('Product not found');
			return product;
		} catch (error) {
			if (error instanceof InvalidProductError || error instanceof CategoryNotFoundError) {
				throw new BadRequestException(error.message);
			}
			throw error;
		}
	}

	@Delete(':id')
	@UseGuards(CatalogAuthGuard)
	async remove(
		@Param('id') id: string,
		@Req() request: AuthenticatedProductRequest,
	) {
		const product = await this.setProductActive.execute(id, false, request.user.sub);
		if (!product) throw new NotFoundException('Product not found');
		return product;
	}

	@Delete(':id/image')
	@UseGuards(CatalogAuthGuard)
	async cleanupImage(
		@Param('id') id: string,
		@Body() input: { imageUrl?: unknown },
		@Req() request: AuthenticatedProductRequest,
	) {
		if (typeof input.imageUrl !== 'string' || !input.imageUrl) {
			throw new BadRequestException('La imagen anterior no es válida');
		}
		try {
			const result = await this.countProductImageReferences.isSafeToDelete(
				id,
				input.imageUrl,
				request.user.sub,
			);
			if (!result.found) {
				throw new NotFoundException('Product not found');
			}
			return { safeToDelete: result.safeToDelete };
		} catch (error) {
			if (error instanceof InvalidProductError) {
				throw new BadRequestException(error.message);
			}
			throw error;
		}
	}
}