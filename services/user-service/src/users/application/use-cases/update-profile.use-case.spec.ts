import { describe, expect, it, jest } from '@jest/globals';
import {
	ProfileDomainError,
	ProfileEntity,
} from '../../domain/entities/profile.entity.js';
import type { ProfileRepository } from '../../domain/ports/repositories/profile.repository.js';
import { UpdateProfileUseCase } from './update-profile.use-case.js';

describe('UpdateProfileUseCase', () => {
	const savedProfile = new ProfileEntity(
		'user-1',
		'Tienda Ingeniería UV',
		'Campus Meléndez',
		5000,
		'/uploads/profile/1795500000-123.png',
		true,
	);

	const repository: ProfileRepository = {
		findAll: jest.fn(async () => [savedProfile]),
		findByUserId: jest.fn(async () => savedProfile),
		findOrCreateForUser: jest.fn(async () => savedProfile),
		updateByUserId: jest.fn(async () => savedProfile),
		setActive: jest.fn(async () => savedProfile),
		countImageReferencesExcludingUser: jest.fn(async () => 0),
	};

	const useCase = new UpdateProfileUseCase(repository);

	it('accepts uploaded /uploads/profile/* images and updates valid fields', async () => {
		const updated = await useCase.execute('user-1', {
			nickname: 'Tienda Ingeniería UV',
			shippingCost: 5000,
			imageUrl: '/uploads/profile/1795500000-123.png',
		});

		expect(updated.nickname).toBe('Tienda Ingeniería UV');
		expect(updated.imageUrl).toBe('/uploads/profile/1795500000-123.png');
		expect(repository.updateByUserId).toHaveBeenCalledWith('user-1', {
			nickname: 'Tienda Ingeniería UV',
			shippingCost: 5000,
			imageUrl: '/uploads/profile/1795500000-123.png',
		});
	});

	it('rejects negative shipping cost and invalid image paths', async () => {
		await expect(
			useCase.execute('user-1', { shippingCost: -100 }),
		).rejects.toThrow(ProfileDomainError);

		await expect(
			useCase.execute('user-1', { imageUrl: 'https://evil.example/a.png' }),
		).rejects.toThrow(ProfileDomainError);
	});
});
