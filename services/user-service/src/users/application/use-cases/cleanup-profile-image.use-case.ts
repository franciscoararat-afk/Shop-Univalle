import {
	DEFAULT_PROFILE_IMAGE,
	ProfileDomainError,
} from '../../domain/entities/profile.entity.js';
import type { ProfileRepository } from '../../domain/ports/repositories/profile.repository.js';

export class CleanupProfileImageUseCase {
	constructor(private readonly profileRepository: ProfileRepository) {}

	async execute(
		userId: string,
		imageUrl: unknown,
	): Promise<{ safeToDelete: boolean }> {
		if (
			typeof imageUrl !== 'string' ||
			!imageUrl ||
			imageUrl === DEFAULT_PROFILE_IMAGE
		) {
			throw new ProfileDomainError('La imagen anterior no es válida');
		}
		const profile = await this.profileRepository.findByUserId(userId, false);
		if (!profile) {
			throw new ProfileDomainError('El perfil de tienda aún no está creado');
		}
		if (profile.imageUrl === imageUrl) {
			return { safeToDelete: false };
		}
		const references =
			await this.profileRepository.countImageReferencesExcludingUser(
				imageUrl,
				userId,
			);
		return { safeToDelete: references === 0 };
	}
}
