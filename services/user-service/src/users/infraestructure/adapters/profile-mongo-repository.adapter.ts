import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import {
	DEFAULT_PROFILE_IMAGE,
	ProfileEntity,
	type ValidatedProfilePatch,
} from '../../domain/entities/profile.entity.js';
import type { ProfileRepository } from '../../domain/ports/repositories/profile.repository.js';
import { ProfileMongoDocument } from '../persistence/user-mongo.schema.js';

@Injectable()
export class ProfileMongoRepositoryAdapter implements ProfileRepository {
	constructor(
		@InjectModel(ProfileMongoDocument.name)
		private readonly profileModel: Model<ProfileMongoDocument>,
	) {}

	async findAll(includeInactive = false): Promise<ProfileEntity[]> {
		const filter = includeInactive ? {} : { active: true };
		const profiles = await this.profileModel
			.find(filter)
			.sort({ nickname: 1 })
			.lean()
			.exec();
		return profiles.map((doc) => this.toEntity(doc));
	}

	async findByUserId(
		userId: string,
		activeOnly = false,
	): Promise<ProfileEntity | null> {
		const filter = activeOnly ? { userId, active: true } : { userId };
		const profile = await this.profileModel.findOne(filter).lean().exec();
		return profile ? this.toEntity(profile) : null;
	}

	async findOrCreateForUser(
		userId: string,
		fallbackNickname: string,
	): Promise<ProfileEntity> {
		const profile = await this.profileModel
			.findOneAndUpdate(
				{ userId },
				{
					$setOnInsert: {
						userId,
						nickname: fallbackNickname,
						address: '',
						shippingCost: 0,
						imageUrl: DEFAULT_PROFILE_IMAGE,
						active: true,
					},
				},
				{ new: true, upsert: true },
			)
			.lean()
			.exec();
		return this.toEntity(profile as ProfileMongoDocument);
	}

	async updateByUserId(
		userId: string,
		patch: ValidatedProfilePatch,
	): Promise<ProfileEntity | null> {
		const profile = await this.profileModel
			.findOneAndUpdate(
				{ userId },
				{ $set: patch },
				{ new: true, runValidators: true },
			)
			.lean()
			.exec();
		return profile ? this.toEntity(profile) : null;
	}

	async setActive(
		userId: string,
		active: boolean,
	): Promise<ProfileEntity | null> {
		const profile = await this.profileModel
			.findOneAndUpdate(
				{ userId },
				{ $set: { active } },
				{ new: true },
			)
			.lean()
			.exec();
		return profile ? this.toEntity(profile) : null;
	}

	async countImageReferencesExcludingUser(
		imageUrl: string,
		excludeUserId: string,
	): Promise<number> {
		return this.profileModel
			.countDocuments({
				imageUrl,
				userId: { $ne: excludeUserId },
			})
			.exec();
	}

	private toEntity(profile: ProfileMongoDocument): ProfileEntity {
		return new ProfileEntity(
			profile.userId,
			profile.nickname,
			profile.address ?? '',
			profile.shippingCost ?? 0,
			profile.imageUrl || DEFAULT_PROFILE_IMAGE,
			profile.active ?? true,
		);
	}
}
