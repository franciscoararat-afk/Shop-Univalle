import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { GetSuggestionsUseCase } from '../../application/use-cases/get-suggestions.use-case.js';

@Controller('search')
export class SearchController {
  constructor(private readonly getSuggestions: GetSuggestionsUseCase) {}

  @Get('suggestions')
  async suggestions(
    @Query('q') query: string,
    @Query('profileId') profileId?: string,
  ) {
    if (process.env.NODE_ENV !== 'production') {
      console.log('[search-service] incoming suggestion query', {
        query,
        profileId,
      });
    }
    if (typeof query !== 'string' || query.trim().length < 2) {
      throw new BadRequestException('La búsqueda debe tener al menos 2 caracteres');
    }
    const suggestions = await this.getSuggestions.execute(query, profileId);
    if (process.env.NODE_ENV !== 'production') {
      console.log('[search-service] suggestion result', {
        count: suggestions.length,
        names: suggestions.map(({ name }) => name),
      });
    }
    return suggestions;
  }
}
