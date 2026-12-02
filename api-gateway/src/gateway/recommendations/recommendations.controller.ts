import { Body, Controller, Delete, Get, Headers, HttpException, HttpStatus, Logger, Put } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';

@Controller('api/recommendations')
export class RecommendationsController {
  private readonly logger = new Logger(RecommendationsController.name);
  private readonly url: string;

  constructor(private readonly http: HttpService, config: ConfigService) {
    this.url = (config.get<string>('RECOMMENDATIONS_SERVICE_URL') ?? 'http://localhost:3005').replace(/\/+$/, '');
  }

  @Get()
  get(@Headers('authorization') authorization?: string) {
    return this.forward('get', '', authorization);
  }

  @Get('preferences')
  preferences(@Headers('authorization') authorization?: string) {
    return this.forward('get', '/preferences', authorization);
  }

  @Put('preferences')
  save(@Body() body: unknown, @Headers('authorization') authorization?: string) {
    return this.forward('put', '/preferences', authorization, body);
  }

  @Delete('preferences')
  delete(@Headers('authorization') authorization?: string) {
    return this.forward('delete', '/preferences', authorization);
  }

  private async forward(method: 'get' | 'put' | 'delete', path: string, authorization?: string, data?: unknown) {
    try {
      const response = await firstValueFrom(this.http.request({
        method,
        url: `${this.url}/recommendations${path}`,
        headers: authorization ? { authorization } : undefined,
        data,
        timeout: 8000,
      }));
      return response.data;
    } catch (error) {
      if (typeof error === 'object' && error !== null && 'response' in error &&
          error.response && typeof error.response === 'object' &&
          'status' in error.response && typeof error.response.status === 'number' &&
          'data' in error.response) {
        throw new HttpException(error.response.data as Record<string, unknown> | string, error.response.status);
      }
      this.logger.error(
        'No se pudo contactar el servicio de recomendaciones',
        error instanceof Error ? error.stack : String(error),
      );
      throw new HttpException('No se pudo contactar el servicio de recomendaciones', HttpStatus.BAD_GATEWAY);
    }
  }
}
