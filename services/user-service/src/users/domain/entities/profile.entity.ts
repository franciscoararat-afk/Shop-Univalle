export class ProfileDomainError extends Error {}

export const DEFAULT_PROFILE_IMAGE = '/assets/default_profile/perfil_default.webp';

const VALID_UPLOADED_PROFILE_IMAGE_PATTERNS = [
	/^\/uploads\/profile\/[a-zA-Z0-9._-]+\.(?:png|jpe?g|webp|gif)$/i,
	/^\/uploads\/assets\/user_perfiles_img\/[a-f0-9-]+\.(?:png|jpe?g|webp)$/i,
];

export interface ProfileUpdateInput {
	nickname?: unknown;
	address?: unknown;
	shippingCost?: unknown;
	imageUrl?: unknown;
}

export interface ValidatedProfilePatch {
	nickname?: string;
	address?: string;
	shippingCost?: number;
	imageUrl?: string;
}

export class ProfileEntity {
	constructor(
		public readonly userId: string,
		public readonly nickname: string,
		public readonly address: string = '',
		public readonly shippingCost: number = 0,
		public readonly imageUrl: string = DEFAULT_PROFILE_IMAGE,
		public readonly active: boolean = true,
	) {}

	static isValidImageUrl(value: string): boolean {
		if (!value || value.length > 500) {
			return false;
		}
		if (value === DEFAULT_PROFILE_IMAGE) {
			return true;
		}
		return VALID_UPLOADED_PROFILE_IMAGE_PATTERNS.some((pattern) =>
			pattern.test(value),
		);
	}

	static validatePatch(input: ProfileUpdateInput): ValidatedProfilePatch {
		if (!input || typeof input !== 'object') {
			throw new ProfileDomainError('Indica al menos un dato para actualizar');
		}

		const patch: ValidatedProfilePatch = {};

		if (input.nickname !== undefined) {
			if (
				typeof input.nickname !== 'string' ||
				!input.nickname.trim() ||
				input.nickname.trim().length > 60
			) {
				throw new ProfileDomainError(
					'El apodo debe tener entre 1 y 60 caracteres',
				);
			}
			patch.nickname = input.nickname.trim();
		}

		if (input.address !== undefined) {
			if (
				typeof input.address !== 'string' ||
				input.address.trim().length > 240
			) {
				throw new ProfileDomainError(
					'La dirección no puede superar 240 caracteres',
				);
			}
			patch.address = input.address.trim();
		}

		if (input.shippingCost !== undefined) {
			if (
				typeof input.shippingCost !== 'number' ||
				!Number.isSafeInteger(input.shippingCost) ||
				input.shippingCost < 0
			) {
				throw new ProfileDomainError(
					'El costo de envío debe ser un valor entero no negativo',
				);
			}
			patch.shippingCost = input.shippingCost;
		}

		if (input.imageUrl !== undefined) {
			if (
				typeof input.imageUrl !== 'string' ||
				!ProfileEntity.isValidImageUrl(input.imageUrl)
			) {
				throw new ProfileDomainError('La imagen de perfil no es válida');
			}
			patch.imageUrl = input.imageUrl;
		}

		if (Object.keys(patch).length === 0) {
			throw new ProfileDomainError('Indica al menos un dato para actualizar');
		}

		return patch;
	}

	toResponse() {
		return {
			id: this.userId,
			userId: this.userId,
			nickname: this.nickname,
			address: this.address,
			shippingCost: this.shippingCost,
			imageUrl: this.imageUrl || DEFAULT_PROFILE_IMAGE,
			active: this.active,
		};
	}
}
