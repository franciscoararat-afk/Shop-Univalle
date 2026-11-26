import {
	BadRequestException,
	Body,
	Controller,
	Delete,
	Get,
	NotFoundException,
	Param,
	Patch,
	Req,
	UseGuards,
} from '@nestjs/common';
import { CleanupProfileImageUseCase } from '../../application/use-cases/cleanup-profile-image.use-case.js';
import { GetMyProfileUseCase } from '../../application/use-cases/get-my-profile.use-case.js';
import { GetPublicProfileUseCase } from '../../application/use-cases/get-public-profile.use-case.js';
import { ListProfilesUseCase } from '../../application/use-cases/list-profiles.use-case.js';
import { SetProfileStatusUseCase } from '../../application/use-cases/set-profile-status.use-case.js';
import { UpdateProfileUseCase } from '../../application/use-cases/update-profile.use-case.js';
import {
	ProfileDomainError,
	type ProfileUpdateInput,
} from '../../domain/entities/profile.entity.js';
import type { AuthenticatedRequest } from './user-auth.guard.js';
import {
	AdministrativeGuard,
	UserAuthGuard,
} from './user-auth.guard.js';

@Controller('profiles')
export class ProfilesController {
	constructor(
		private readonly listProfiles: ListProfilesUseCase,
		private readonly getMyProfile: GetMyProfileUseCase,
		private readonly getPublicProfileUseCase: GetPublicProfileUseCase,
		private readonly updateProfile: UpdateProfileUseCase,
		private readonly setProfileStatus: SetProfileStatusUseCase,
		private readonly cleanupProfileImage: CleanupProfileImageUseCase,
	) {}

	@Get()
	async listShops() {
		const profiles = await this.listProfiles.execute(false);
		return profiles.map((profile) => profile.toResponse());
	}

	@Get('me')
	@UseGuards(UserAuthGuard)
	async getMine(@Req() request: AuthenticatedRequest) {
		const profile = await this.getMyProfile.execute(
			request.user.sub,
			request.user.email,
		);
		return profile.toResponse();
	}

	@Patch('me')
	@UseGuards(UserAuthGuard)
	async updateMine(
		@Req() request: AuthenticatedRequest,
		@Body() input: ProfileUpdateInput,
	) {
		try {
			const profile = await this.updateProfile.execute(request.user.sub, input);
			return profile.toResponse();
		} catch (error) {
			this.handleDomainError(error);
		}
	}

	@Delete('me/image')
	@UseGuards(UserAuthGuard)
	async cleanupImage(
		@Req() request: AuthenticatedRequest,
		@Body() input: { imageUrl?: unknown },
	) {
		try {
			return await this.cleanupProfileImage.execute(
				request.user.sub,
				input?.imageUrl,
			);
		} catch (error) {
			this.handleDomainError(error);
		}
	}

	@Get('manage')
	@UseGuards(AdministrativeGuard)
	async listForModeration() {
		const profiles = await this.listProfiles.execute(true);
		return profiles.map((profile) => profile.toResponse());
	}

	@Get(':id')
	async getPublicProfile(@Param('id') userId: string) {
		const profile = await this.getPublicProfileUseCase.execute(userId);
		if (!profile) {
			throw new NotFoundException('La tienda no está disponible');
		}
		return profile.toResponse();
	}

	@Patch(':id/status')
	@UseGuards(AdministrativeGuard)
	async setStatus(
		@Param('id') userId: string,
		@Body() input: { active?: unknown },
	) {
		try {
			const profile = await this.setProfileStatus.execute(
				userId,
				input?.active,
			);
			return profile.toResponse();
		} catch (error) {
			this.handleDomainError(error);
		}
	}

	private handleDomainError(error: unknown): never {
		if (error instanceof ProfileDomainError) {
			throw new BadRequestException(error.message);
		}
		throw error;
	}
}
