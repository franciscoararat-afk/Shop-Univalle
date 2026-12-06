export interface RecentSearchesPort {
  list(scope: string): string[]
  save(scope: string, query: string): string[]
  remove(scope: string, query: string): string[]
}
