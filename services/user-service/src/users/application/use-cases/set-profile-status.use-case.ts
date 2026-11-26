import {
	ProfileDomainError,
	type ProfileEntity,
} from '../../domain/entities/profile.entity.js';
import type { ProfileRepository } from '../../domain/ports/repositories/profile.repository.js';

export class SetProfileStatusUseCase {
	constructor(private readonly profileRepository: ProfileRepository) {}

	async execute(userId: string, active: unknown): Promise<ProfileEntity> {
		if (typeof active !== 'boolean') {
			throw new ProfileDomainError(
				'El estado activo debe ser verdadero o falso',
			);
		}
		const updated = await this.profileRepository.setActive(userId, active);
		if (!updated) {
			throw new ProfileDomainError('No se encontró el perfil indicado');
		}
		return updated;
	}
}
