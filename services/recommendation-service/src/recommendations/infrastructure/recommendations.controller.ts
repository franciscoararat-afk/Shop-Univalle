import { BadRequestException, Body, Controller, Delete, Get, Put, Req, UseGuards } from '@nestjs/common';
import { RecommendationsService } from '../application/recommendations.service.js';
import { InvalidCategoriesError } from '../domain/recommendations.js';
import { AuthGuard, type AuthenticatedRequest } from './auth.guard.js';

@Controller('recommendations')
@UseGuards(AuthGuard)
export class RecommendationsController {
  constructor(private readonly service: RecommendationsService) {}

  @Get()
  get(@Req() request: AuthenticatedRequest) {
    return this.service.getRecommendations(request.user.sub);
  }

  @Get('preferences')
  preferences(@Req() request: AuthenticatedRequest) {
    return this.service.getPreferences(request.user.sub);
  }

  @Put('preferences')
  async save(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    if (!body || typeof body !== 'object' || Array.isArray(body) ||
        (body as Record<string, unknown>).consent !== true) {
      throw new BadRequestException('Debes aceptar el uso de preferencias');
    }
    try {
      return await this.service.savePreferences(request.user.sub, (body as Record<string, unknown>).categories);
    } catch (error) {
      if (error instanceof InvalidCategoriesError) throw new BadRequestException(error.message);
      throw error;
    }
  }

  @Delete('preferences')
  delete(@Req() request: AuthenticatedRequest) {
    return this.service.deletePreferences(request.user.sub);
  }
}
