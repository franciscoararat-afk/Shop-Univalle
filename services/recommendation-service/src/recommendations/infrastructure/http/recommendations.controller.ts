import { BadRequestException, Body, Controller, Delete, Get, Put, Req, UseGuards } from '@nestjs/common';
import { DeletePreferencesUseCase } from '../../application/use-cases/delete-preferences.use-case.js';
import { GetPreferencesUseCase } from '../../application/use-cases/get-preferences.use-case.js';
import { GetRecommendationsUseCase } from '../../application/use-cases/get-recommendations.use-case.js';
import { SavePreferencesUseCase } from '../../application/use-cases/save-preferences.use-case.js';
import { InvalidCategoriesError } from '../../domain/entities/preferences.entity.js';
import { AuthGuard, type AuthenticatedRequest } from './auth.guard.js';

@Controller('recommendations')
@UseGuards(AuthGuard)
export class RecommendationsController {
  constructor(
    private readonly getRecommendations: GetRecommendationsUseCase,
    private readonly getPreferences: GetPreferencesUseCase,
    private readonly savePreferences: SavePreferencesUseCase,
    private readonly deletePreferences: DeletePreferencesUseCase,
  ) {}

  @Get()
  get(@Req() request: AuthenticatedRequest) {
    return this.getRecommendations.execute(request.user.sub);
  }

  @Get('preferences')
  preferences(@Req() request: AuthenticatedRequest) {
    return this.getPreferences.execute(request.user.sub);
  }

  @Put('preferences')
  async save(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    if (!body || typeof body !== 'object' || Array.isArray(body) ||
        (body as Record<string, unknown>).consent !== true) {
      throw new BadRequestException('Debes aceptar el uso de preferencias');
    }
    try {
      return await this.savePreferences.execute(request.user.sub, (body as Record<string, unknown>).categories);
    } catch (error) {
      if (error instanceof InvalidCategoriesError) throw new BadRequestException(error.message);
      throw error;
    }
  }

  @Delete('preferences')
  delete(@Req() request: AuthenticatedRequest) {
    return this.deletePreferences.execute(request.user.sub);
  }
}
