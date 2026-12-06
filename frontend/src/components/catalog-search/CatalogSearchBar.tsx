import { useEffect, useRef, useState } from 'react'
import type { SearchSuggestion } from '../../catalog/domain/entities/search-suggestion'
import { GetSearchSuggestionsUseCase } from '../../catalog/application/use-cases/get-search-suggestions.use-case'
import { ManageRecentSearchesUseCase } from '../../catalog/application/use-cases/manage-recent-searches.use-case'
import { HttpSearchSuggestionsAdapter } from '../../catalog/infrastructure/adapters/http-search-suggestions.adapter'
import { LocalStorageRecentSearchesAdapter } from '../../catalog/infrastructure/adapters/local-storage-recent-searches.adapter'
import './CatalogSearchBar.css'

const getSuggestions = new GetSearchSuggestionsUseCase(
  new HttpSearchSuggestionsAdapter(),
)
const recentSearches = new ManageRecentSearchesUseCase(
  new LocalStorageRecentSearchesAdapter(),
)

interface CatalogSearchBarProps {
  value: string
  scope: string
  profileId: string | null
  onChange: (value: string) => void
}

function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : 'No se pudo completar la búsqueda.'
}

export default function CatalogSearchBar({
  value,
  scope,
  profileId,
  onChange,
}: CatalogSearchBarProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [recent, setRecent] = useState<string[]>([])
  const [recentError, setRecentError] = useState('')
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)
  const query = value.trim()

  useEffect(() => {
    try {
      setRecent(recentSearches.list(scope))
      setRecentError('')
    } catch (error) {
      setRecentError(errorMessage(error))
    }
  }, [scope])

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false)
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  useEffect(() => {
    if (!isOpen || !query) {
      setSuggestions([])
      setLoading(false)
      if (!query) setMessage('')
      return
    }
    if (query.length < 2) {
      setSuggestions([])
      setLoading(false)
      setMessage('Escribe al menos 2 caracteres para ver sugerencias.')
      return
    }

    const controller = new AbortController()
    setSuggestions([])
    setLoading(true)
    setMessage('')
    const timeout = window.setTimeout(() => {
      if (import.meta.env.DEV) {
        console.log('[catalog-search] debounced query', { query, profileId })
      }
      void getSuggestions
        .execute(query, profileId ?? undefined, controller.signal)
        .then(setSuggestions)
        .catch((error: unknown) => {
          if (!controller.signal.aborted) {
            setMessage(errorMessage(error))
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false)
        })
    }, 300)

    return () => {
      window.clearTimeout(timeout)
      controller.abort()
    }
  }, [isOpen, profileId, query])

  const commitSearch = (search: string) => {
    try {
      setRecent(recentSearches.save(scope, search))
      setRecentError('')
      return true
    } catch (error) {
      setRecentError(errorMessage(error))
      return false
    }
  }

  const selectSearch = (search: string) => {
    onChange(search)
    setIsOpen(!commitSearch(search))
  }

  const removeSearch = (search: string) => {
    try {
      setRecent(recentSearches.remove(scope, search))
      setRecentError('')
    } catch (error) {
      setRecentError(errorMessage(error))
    }
  }

  return (
    <div className="uv-search-control-container" ref={rootRef}>
      <form
        className="uv-search-input-wrap"
        onSubmit={(event) => {
          event.preventDefault()
          setIsOpen(query ? !commitSearch(query) : false)
        }}
      >
        <span className="uv-search-icon" aria-hidden="true">
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
        </span>
        <input
          type="search"
          className="uv-search-input"
          placeholder="Buscar por producto, vendedor, categoría, talla o característica..."
          value={value}
          onFocus={() => setIsOpen(true)}
          onChange={(event) => {
            onChange(event.target.value)
            setIsOpen(true)
          }}
          aria-label="Buscar productos, vendedores o categorías"
          aria-expanded={isOpen}
          aria-controls="uv-search-suggestions"
          aria-autocomplete="list"
          aria-haspopup="listbox"
          autoComplete="off"
          onKeyDown={(event) => {
            if (event.key === 'Escape' && isOpen) {
              event.preventDefault()
              setIsOpen(false)
            }
          }}
        />
        {value && (
          <button
            type="button"
            className="uv-search-clear-btn"
            onClick={() => {
              onChange('')
              setIsOpen(true)
            }}
            aria-label="Limpiar búsqueda"
          >
            Limpiar
          </button>
        )}
      </form>

      {isOpen && (
        <div
          className="uv-search-menu"
          id="uv-search-suggestions"
          role="listbox"
          aria-label={query ? 'Sugerencias de productos' : 'Búsquedas recientes'}
        >
          {!query ? (
            <>
              <div className="uv-search-menu-heading">Búsquedas recientes</div>
              {recentError ? (
                <p className="uv-search-menu-error" role="alert">{recentError}</p>
              ) : recent.length > 0 ? (
                <ul>
                  {recent.map((item) => (
                    <li key={item} className="uv-search-menu-item">
                      <button
                        type="button"
                        className="uv-search-option"
                        role="option"
                        onClick={() => selectSearch(item)}
                      >
                        <span aria-hidden="true">◷</span>
                        <span>{item}</span>
                      </button>
                      <button
                        type="button"
                        className="uv-search-remove"
                        aria-label={`Eliminar búsqueda reciente ${item}`}
                        onClick={() => removeSearch(item)}
                      >
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="uv-search-menu-empty">Aún no tienes búsquedas recientes.</p>
              )}
            </>
          ) : (
            <>
              <div className="uv-search-menu-heading">Sugerencias</div>
              {loading ? (
                <p className="uv-search-menu-status" role="status">
                  Buscando productos…
                </p>
              ) : suggestions.length > 0 ? (
                <ul>
                  {suggestions.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        className="uv-search-option"
                        role="option"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => selectSearch(item.name)}
                      >
                        <span className="uv-search-option-icon" aria-hidden="true">⌕</span>
                        <span>
                          <strong>{item.name}</strong>
                          <small>{item.category}</small>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : message ? (
                <p className="uv-search-menu-status" role="status">{message}</p>
              ) : (
                <p className="uv-search-menu-empty">No encontramos coincidencias.</p>
              )}
            </>
          )}
          {query && message && !loading && suggestions.length > 0 && (
            <p className="uv-search-menu-error" role="alert">{message}</p>
          )}
          {query && recentError && (
            <p className="uv-search-menu-error" role="alert">{recentError}</p>
          )}
        </div>
      )}
    </div>
  )
}
