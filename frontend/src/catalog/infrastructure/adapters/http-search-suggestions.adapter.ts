import type { SearchSuggestion } from '../../domain/entities/search-suggestion'
import type { SearchSuggestionsPort } from '../../domain/ports/search-suggestions.port'

function isSearchSuggestion(value: unknown): value is SearchSuggestion {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'string' &&
    'name' in value &&
    typeof value.name === 'string' &&
    'category' in value &&
    typeof value.category === 'string'
  )
}

export class HttpSearchSuggestionsAdapter implements SearchSuggestionsPort {
  async find(
    query: string,
    profileId?: string,
    signal?: AbortSignal,
  ): Promise<SearchSuggestion[]> {
    const params = new URLSearchParams({ q: query })
    if (profileId) params.set('profileId', profileId)
    const url = `/api/search/suggestions?${params.toString()}`
    if (import.meta.env.DEV) {
      console.log('[catalog-search] request', { url })
    }
    const response = await fetch(url, {
      signal,
    })
    if (import.meta.env.DEV) {
      console.log('[catalog-search] HTTP response', {
        status: response.status,
        ok: response.ok,
      })
    }
    if (!response.ok) {
      throw new Error(
        `No se pudieron cargar las sugerencias de productos (HTTP ${response.status}).`,
      )
    }

    const result: unknown = await response.json()
    if (import.meta.env.DEV) {
      console.log('[catalog-search] response payload', {
        isArray: Array.isArray(result),
        count: Array.isArray(result) ? result.length : undefined,
        keys:
          typeof result === 'object' && result !== null && !Array.isArray(result)
            ? Object.keys(result)
            : undefined,
      })
    }
    if (!Array.isArray(result) || !result.every(isSearchSuggestion)) {
      throw new Error('La respuesta de sugerencias no es válida.')
    }
    return result
  }
}
