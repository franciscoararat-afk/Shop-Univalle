import type { RecentSearchesPort } from '../../domain/ports/recent-searches.port'

const MAX_RECENT_SEARCHES = 8

function normalize(query: string) {
  return query
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('es')
    .trim()
}

export class LocalStorageRecentSearchesAdapter implements RecentSearchesPort {
  list(scope: string): string[] {
    const stored = window.localStorage.getItem(this.key(scope))
    if (stored === null) return []

    const parsed: unknown = JSON.parse(stored)
    if (!Array.isArray(parsed) || !parsed.every((item) => typeof item === 'string')) {
      throw new Error('El historial de búsquedas guardado no es válido.')
    }
    return parsed.slice(0, MAX_RECENT_SEARCHES)
  }

  save(scope: string, query: string): string[] {
    const searches = this.list(scope).filter(
      (item) => normalize(item) !== normalize(query),
    )
    const updated = [query, ...searches].slice(0, MAX_RECENT_SEARCHES)
    window.localStorage.setItem(this.key(scope), JSON.stringify(updated))
    return updated
  }

  remove(scope: string, query: string): string[] {
    const updated = this.list(scope).filter(
      (item) => normalize(item) !== normalize(query),
    )
    window.localStorage.setItem(this.key(scope), JSON.stringify(updated))
    return updated
  }

  private key(scope: string) {
    return `shop-univalle:recent-searches:${scope}`
  }
}
