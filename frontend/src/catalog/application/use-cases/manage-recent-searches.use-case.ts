import type { RecentSearchesPort } from '../../domain/ports/recent-searches.port'

export class ManageRecentSearchesUseCase {
  constructor(private readonly recentSearches: RecentSearchesPort) {}

  list(scope: string) {
    return this.recentSearches.list(scope)
  }

  save(scope: string, query: string) {
    const normalizedQuery = query.trim()
    return normalizedQuery
      ? this.recentSearches.save(scope, normalizedQuery)
      : this.recentSearches.list(scope)
  }

  remove(scope: string, query: string) {
    return this.recentSearches.remove(scope, query)
  }
}
