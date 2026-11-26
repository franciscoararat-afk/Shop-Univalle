import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types, type HydratedDocument, type Model } from 'mongoose';
import { DEFAULT_PRODUCT_IMAGE, ProductEntity } from '../../domain/entities/product.entity.js';
import type { ProductRepository } from '../../domain/ports/product.repository.js';
import { ProductMongoDocument } from '../persistence/product-mongo.schema.js';

const DEFAULT_PRODUCTS: ProductEntity[] = [];

@Injectable()
export class ProductMongoRepositoryAdapter implements ProductRepository {
  private readonly memoryProducts = new Map<string, ProductEntity>(
    DEFAULT_PRODUCTS.map((p) => [p.id!, p]),
  );

  constructor(
    @InjectModel(ProductMongoDocument.name)
    private readonly productModel: Model<ProductMongoDocument>,
  ) {}

  private isMongoConnected(): boolean {
    return Number(this.productModel?.db?.readyState) === 1;
  }

  async findAll(profileId?: string, includeInactive = false): Promise<ProductEntity[]> {
    if (!this.isMongoConnected()) {
      const products = Array.from(this.memoryProducts.values());
      return products.filter((product) =>
        (!profileId || product.profileId === profileId) &&
        (includeInactive || product.active),
      );
    }

    try {
      const filter = {
        ...(profileId ? { profileId } : {}),
        ...(!includeInactive ? { active: true } : {}),
      };
      const records = await this.productModel.find(filter).sort({ name: 1 }).exec();
      if (records.length === 0) {
        return [];
      }
      return records.map((record) => this.toEntity(record));
    } catch {
      return [];
    }
  }

  async findById(
    id: string,
    profileId?: string,
    includeInactive = false,
  ): Promise<ProductEntity | null> {
    if (!this.isMongoConnected()) {
      const product = this.memoryProducts.get(id);
      return product &&
        (!profileId || product.profileId === profileId) &&
        (includeInactive || product.active)
        ? product
        : null;
    }

    if (!Types.ObjectId.isValid(id)) {
      const product = this.memoryProducts.get(id);
      return product &&
        (!profileId || product.profileId === profileId) &&
        (includeInactive || product.active)
        ? product
        : null;
    }

    try {
      const record = await this.productModel.findOne({
        _id: id,
        ...(profileId ? { profileId } : {}),
        ...(!includeInactive ? { active: true } : {}),
      }).exec();
      const fallback = this.memoryProducts.get(id);
      return record
        ? this.toEntity(record)
        : fallback &&
            (!profileId || fallback.profileId === profileId) &&
            (includeInactive || fallback.active)
          ? fallback
          : null;
    } catch {
      const product = this.memoryProducts.get(id);
      return product &&
        (!profileId || product.profileId === profileId) &&
        (includeInactive || product.active)
        ? product
        : null;
    }
  }

  async findByCategoryId(id: string, profileId?: string): Promise<number> {
    if (!this.isMongoConnected()) {
      return Array.from(this.memoryProducts.values()).filter(
        (p) => p.categoryId === id && (!profileId || p.profileId === profileId),
      ).length;
    }
    try {
      return await this.productModel.countDocuments({
        categoryId: id,
        ...(profileId ? { profileId } : {}),
      }).exec();
    } catch {
      return 0;
    }
  }

  async countImageReferences(imageUrl: string, excludeId?: string): Promise<number> {
    if (!this.isMongoConnected()) {
      return Array.from(this.memoryProducts.values()).filter(
        (product) => product.imageUrl === imageUrl && (!excludeId || product.id !== excludeId),
      ).length;
    }
    if (excludeId && !Types.ObjectId.isValid(excludeId)) return 0;
    return this.productModel.countDocuments({
      imageUrl,
      ...(excludeId ? { _id: { $ne: excludeId } } : {}),
    }).exec();
  }

  async updateCategoryName(categoryId: string, name: string, profileId?: string): Promise<void> {
    for (const [key, p] of this.memoryProducts.entries()) {
      if (p.categoryId === categoryId && (!profileId || p.profileId === profileId)) {
        this.memoryProducts.set(
          key,
          new ProductEntity(
            p.id,
            p.name,
            p.description,
            p.imageUrl,
            name,
            p.price,
            p.stock,
            p.categoryId,
            p.profileId,
            p.active,
          ),
        );
      }
    }

    if (this.isMongoConnected()) {
      try {
        await this.productModel
          .updateMany(
            { categoryId, ...(profileId ? { profileId } : {}) },
            { $set: { category: name } },
          )
          .exec();
      } catch {
        // ignore
      }
    }
  }

  async save(product: ProductEntity): Promise<ProductEntity> {
    if (!this.isMongoConnected()) {
      const id = product.id ?? `uv-prod-${Date.now()}`;
      const saved = new ProductEntity(
        id,
        product.name,
        product.description,
        product.imageUrl,
        product.category,
        product.price,
        product.stock,
        product.categoryId,
        product.profileId,
        product.active,
      );
      this.memoryProducts.set(id, saved);
      return saved;
    }

    const record = await this.productModel.create({
      name: product.name,
      description: product.description,
      imageUrl: product.imageUrl,
      category: product.category,
      categoryId: product.categoryId,
      price: product.price,
      stock: product.stock,
      profileId: product.profileId ?? '',
      active: product.active,
    });

    return this.toEntity(record);
  }

  async update(product: ProductEntity, profileId: string): Promise<ProductEntity | null> {
    if (!product.id) return null;
    if (!this.isMongoConnected()) {
      const existing = this.memoryProducts.get(product.id);
      if (!existing || existing.profileId !== profileId) return null;
      const updated = new ProductEntity(
        product.id,
        product.name,
        product.description,
        product.imageUrl,
        product.category,
        product.price,
        product.stock,
        product.categoryId,
        product.profileId,
        product.active,
      );
      this.memoryProducts.set(product.id, updated);
      return updated;
    }
    if (!Types.ObjectId.isValid(product.id)) return null;
    const record = await this.productModel.findOneAndUpdate(
      { _id: product.id, profileId },
      {
        $set: {
          name: product.name,
          description: product.description,
          imageUrl: product.imageUrl,
          category: product.category,
          categoryId: product.categoryId,
          price: product.price,
          stock: product.stock,
        },
      },
      { new: true, runValidators: true },
    ).exec();
    return record ? this.toEntity(record) : null;
  }

  async setActive(
    id: string,
    active: boolean,
    profileId?: string,
  ): Promise<ProductEntity | null> {
    if (!this.isMongoConnected()) {
      const product = this.memoryProducts.get(id);
      if (!product || (profileId && product.profileId !== profileId)) return null;
      const updated = new ProductEntity(
        product.id,
        product.name,
        product.description,
        product.imageUrl,
        product.category,
        product.price,
        product.stock,
        product.categoryId,
        product.profileId,
        active,
      );
      this.memoryProducts.set(id, updated);
      return updated;
    }
    if (!Types.ObjectId.isValid(id)) return null;
    const record = await this.productModel
      .findOneAndUpdate(
        { _id: id, ...(profileId ? { profileId } : {}) },
        { $set: { active } },
        { new: true, runValidators: true },
      )
      .exec();
    return record ? this.toEntity(record) : null;
  }

  async adjustStock(id: string, delta: number): Promise<ProductEntity | null> {
    if (!Number.isSafeInteger(delta) || delta === 0) {
      return null;
    }

    if (!this.isMongoConnected()) {
      const product = this.memoryProducts.get(id);
      if (!product) return null;
      if (delta < 0 && (!product.active || product.stock < Math.abs(delta))) {
        return null;
      }
      const nextStock = product.stock + delta;
      if (nextStock < 0) return null;
      const updated = new ProductEntity(
        product.id,
        product.name,
        product.description,
        product.imageUrl,
        product.category,
        product.price,
        nextStock,
        product.categoryId,
        product.profileId,
        product.active,
      );
      this.memoryProducts.set(id, updated);
      return updated;
    }

    if (!Types.ObjectId.isValid(id)) return null;

    const filter =
      delta < 0
        ? { _id: id, active: true, stock: { $gte: Math.abs(delta) } }
        : { _id: id };

    const record = await this.productModel
      .findOneAndUpdate(
        filter,
        { $inc: { stock: delta } },
        { new: true, runValidators: true },
      )
      .exec();
    return record ? this.toEntity(record) : null;
  }

  private toEntity(
    record: HydratedDocument<ProductMongoDocument>,
  ): ProductEntity {
    return new ProductEntity(
      String(record._id),
      record.name,
      record.description,
      record.imageUrl || DEFAULT_PRODUCT_IMAGE,
      record.category,
      record.price,
      record.stock,
      record.categoryId ?? null,
      record.profileId ?? null,
      record.active ?? true,
    );
  }
}
