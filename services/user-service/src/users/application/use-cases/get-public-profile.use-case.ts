import type { ProfileEntity } from '../../domain/entities/profile.entity.js';
import type { ProfileRepository } from '../../domain/ports/repositories/profile.repository.js';

export class GetPublicProfileUseCase {
	constructor(private readonly profileRepository: ProfileRepository) {}

	execute(userId: string): Promise<ProfileEntity | null> {
		return this.profileRepository.findByUserId(userId, true);
	}
}
