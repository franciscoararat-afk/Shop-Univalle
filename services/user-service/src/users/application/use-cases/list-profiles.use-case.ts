import type { ProfileEntity } from '../../domain/entities/profile.entity.js';
import type { ProfileRepository } from '../../domain/ports/repositories/profile.repository.js';

export class ListProfilesUseCase {
	constructor(private readonly profileRepository: ProfileRepository) {}

	execute(includeInactive = false): Promise<ProfileEntity[]> {
		return this.profileRepository.findAll(includeInactive);
	}
}
