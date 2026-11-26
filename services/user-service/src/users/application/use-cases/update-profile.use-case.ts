import {
	ProfileDomainError,
	ProfileEntity,
	type ProfileUpdateInput,
} from '../../domain/entities/profile.entity.js';
import type { ProfileRepository } from '../../domain/ports/repositories/profile.repository.js';

export class UpdateProfileUseCase {
	constructor(private readonly profileRepository: ProfileRepository) {}

	async execute(
		userId: string,
		input: ProfileUpdateInput,
	): Promise<ProfileEntity> {
		const patch = ProfileEntity.validatePatch(input);
		const updated = await this.profileRepository.updateByUserId(userId, patch);
		if (!updated) {
			throw new ProfileDomainError('El perfil de tienda aún no está creado');
		}
		return updated;
	}
}
