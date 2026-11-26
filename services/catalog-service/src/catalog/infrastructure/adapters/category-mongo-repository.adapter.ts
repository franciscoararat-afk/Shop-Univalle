import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types, type HydratedDocument, type Model } from 'mongoose';
import { CategoryEntity } from '../../domain/entities/category.entity.js';
import type { CategoryRepository } from '../../domain/ports/category.repository.js';
import { CategoryMongoDocument } from '../persistence/category-mongo.schema.js';

export const FIXED_CATALOG_CATEGORIES: CategoryEntity[] = [
	new CategoryEntity(
		'cat-ropa',
		'Ropa',
		'Prendas de vestir institucionales y moda universitaria (tallas XS, S, M, L, XL, XXL)',
		true,
		null,
	),
	new CategoryEntity(
		'cat-accesorios',
		'Accesorios',
		'Cadenas, relojes, bolsos, gorras y complementos (Oro, Plata, Cobre, Acero, etc.)',
		true,
		null,
	),
	new CategoryEntity(
		'cat-libros',
		'Libros',
		'Libros académicos, guías y literatura (Matemáticas, Naturales, Sociales, Ingeniería, etc.)',
		true,
		null,
	),
	new CategoryEntity(
		'cat-papeleria',
		'Papelería',
		'Cuadernos, agendas, marcadores, kits escolares y dibujo técnico',
		true,
		null,
	),
	new CategoryEntity(
		'cat-tecnologia',
		'Tecnología',
		'Dispositivos, periféricos, electrónica y accesorios de cómputo',
		true,
		null,
	),
	new CategoryEntity(
		'cat-comida',
		'Comida',
		'Alimentos, combos, repostería, snacks y opciones saludables del campus',
		true,
		null,
	),
	new CategoryEntity(
		'cat-bebida',
		'Bebida',
		'Bebidas frías, calientes, jugos naturales, café y refrescos',
		true,
		null,
	),
	new CategoryEntity(
		'cat-deportes',
		'Deportes y Bienestar',
		'Implementos deportivos, entrenamiento, gimnasio y vida saludable',
		true,
		null,
	),
	new CategoryEntity(
		'cat-otros',
		'Otros',
		'Otros artículos y productos de la comunidad universitaria',
		true,
		null,
	),
];

function normalizeCategoryKey(name: string): string {
	return name
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.trim()
		.toLocaleLowerCase('es');
}

@Injectable()
export class CategoryMongoRepositoryAdapter implements CategoryRepository {
	constructor(
		@InjectModel(CategoryMongoDocument.name)
		private readonly categoryModel: Model<CategoryMongoDocument>,
	) {}

	async findAll(includeInactive = false, profileId?: string): Promise<CategoryEntity[]> {
		const fixedList = [...FIXED_CATALOG_CATEGORIES];
		const seenKeys = new Set(fixedList.map((c) => normalizeCategoryKey(c.name)));

		try {
			const filter = {
				...(includeInactive ? {} : { active: true }),
				...(profileId ? { profileId } : {}),
			};
			const records = await this.categoryModel.find(filter).sort({ name: 1 }).exec();
			for (const record of records) {
				const entity = this.toEntity(record);
				const key = normalizeCategoryKey(entity.name);
				if (!seenKeys.has(key)) {
					seenKeys.add(key);
					fixedList.push(entity);
				}
			}
		} catch {
			// Fallback gracefully to fixed catalog categories if Mongo query fails.
		}

		return fixedList;
	}

	async findById(id: string, profileId?: string): Promise<CategoryEntity | null> {
		const fixed = FIXED_CATALOG_CATEGORIES.find((cat) => cat.id === id);
		if (fixed) {
			return fixed;
		}
		if (!Types.ObjectId.isValid(id)) {
			return null;
		}
		const record = await this.categoryModel.findOne({
			_id: id,
			...(profileId ? { profileId } : {}),
		}).exec();
		return record ? this.toEntity(record) : null;
	}

	async findByName(name: string, profileId?: string): Promise<CategoryEntity | null> {
		const key = normalizeCategoryKey(name);
		const fixed = FIXED_CATALOG_CATEGORIES.find(
			(cat) => normalizeCategoryKey(cat.name) === key,
		);
		if (fixed) {
			return fixed;
		}
		const record = await this.categoryModel.findOne({
			nameKey: name.trim().toLocaleLowerCase('es'),
			...(profileId ? { profileId } : {}),
		}).exec();
		return record ? this.toEntity(record) : null;
	}

	async save(category: CategoryEntity): Promise<CategoryEntity> {
		const record = await this.categoryModel.create({
			name: category.name,
			nameKey: category.name.toLocaleLowerCase('es'),
			description: category.description,
			active: category.active,
			profileId: category.profileId ?? '',
		});
		return this.toEntity(record);
	}

	async update(category: CategoryEntity): Promise<CategoryEntity | null> {
		if (!category.id || !Types.ObjectId.isValid(category.id)) {
			throw new Error('Identificador de categoría inválido');
		}
		const record = await this.categoryModel.findByIdAndUpdate(
			category.id,
			{
				name: category.name,
				nameKey: category.name.toLocaleLowerCase('es'),
				description: category.description,
				active: category.active,
				profileId: category.profileId,
			},
			{ new: true, runValidators: true },
		).exec();
		if (!record) {
			return null;
		}
		return this.toEntity(record);
	}

	private toEntity(record: HydratedDocument<CategoryMongoDocument>): CategoryEntity {
		return new CategoryEntity(
			String(record._id),
			record.name,
			record.description,
			record.active,
			record.profileId ?? null,
		);
	}
}
