import {
  Controller,
  Get,
  HttpException,
  HttpStatus,
  Logger,
  Query,
} from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';

@Controller('api/search')
export class SearchController {
  private readonly logger = new Logger(SearchController.name);
  private readonly searchUrl: string;

  constructor(
    private readonly http: HttpService,
    config: ConfigService,
  ) {
    this.searchUrl = (
      config.get<string>('SEARCH_SERVICE_URL') ?? 'http://localhost:3006'
    ).replace(/\/+$/, '');
  }

  @Get('suggestions')
  suggestions(
    @Query('q') query: string,
    @Query('profileId') profileId?: string,
  ) {
    const params = new URLSearchParams({ q: query ?? '' });
    if (profileId) params.set('profileId', profileId);
    return this.forward(`/search/suggestions?${params.toString()}`);
  }

  private async forward(path: string) {
    try {
      const response = await firstValueFrom(
        this.http.get(`${this.searchUrl}${path}`, { timeout: 8000 }),
      );
      return response.data;
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'response' in error &&
        error.response &&
        typeof error.response === 'object' &&
        'status' in error.response &&
        typeof error.response.status === 'number' &&
        'data' in error.response
      ) {
        throw new HttpException(
          error.response.data as Record<string, unknown> | string,
          error.response.status,
        );
      }
      this.logger.error(
        'No se pudo contactar el servicio de búsqueda',
        error instanceof Error ? error.stack : String(error),
      );
      throw new HttpException(
        'No se pudo contactar el servicio de búsqueda',
        HttpStatus.BAD_GATEWAY,
      );
    }
  }
}
