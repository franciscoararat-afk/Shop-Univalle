import type { ProfileEntity } from '../../domain/entities/profile.entity.js';
import type { ProfileRepository } from '../../domain/ports/repositories/profile.repository.js';

export class GetMyProfileUseCase {
	constructor(private readonly profileRepository: ProfileRepository) {}

	execute(userId: string, email: string): Promise<ProfileEntity> {
		const fallbackName = email.split('@')[0] || 'Mi Tienda';
		return this.profileRepository.findOrCreateForUser(userId, fallbackName);
	}
}
