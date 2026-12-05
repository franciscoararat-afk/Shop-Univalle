import type { SearchSuggestionsPort } from '../../domain/ports/search-suggestions.port'

export class GetSearchSuggestionsUseCase {
  constructor(private readonly suggestions: SearchSuggestionsPort) {}

  execute(query: string, profileId?: string, signal?: AbortSignal) {
    return this.suggestions.find(query, profileId, signal)
  }
}
