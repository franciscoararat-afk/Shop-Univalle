import type { SearchSuggestion } from '../entities/search-suggestion'

export interface SearchSuggestionsPort {
  find(
    query: string,
    profileId?: string,
    signal?: AbortSignal,
  ): Promise<SearchSuggestion[]>
}
