import type {
	ProfileEntity,
	ValidatedProfilePatch,
} from '../../entities/profile.entity.js';

export const PROFILE_REPOSITORY = Symbol('PROFILE_REPOSITORY');

export interface ProfileRepository {
	findAll(includeInactive?: boolean): Promise<ProfileEntity[]>;
	findByUserId(userId: string, activeOnly?: boolean): Promise<ProfileEntity | null>;
	findOrCreateForUser(userId: string, fallbackNickname: string): Promise<ProfileEntity>;
	updateByUserId(
		userId: string,
		patch: ValidatedProfilePatch,
	): Promise<ProfileEntity | null>;
	setActive(userId: string, active: boolean): Promise<ProfileEntity | null>;
	countImageReferencesExcludingUser(
		imageUrl: string,
		excludeUserId: string,
	): Promise<number>;
}
