import { useEffect, useRef, useState } from 'react'
import { deletePreferences, getPreferences, getRecommendations, savePreferences } from '../../api/recommendationsApi'
import type { Product } from '../../types/product'
import './RecommendationsPanel.css'

interface Props {
  accessToken: string
  categories: string[]
  onOpenStore: (profileId: string) => void
}

function normalizeCategory(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('es')
    .trim()
}

function formatPrice(value: number) {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(value).replace(/[\u00a0\u202f]/g, ' ')
}

function fallbackColor(category: string) {
  const colors: Record<string, string> = {
    tecnologia: '#e5eefb',
    libros: '#f5ecde',
    ropa: '#f9e8eb',
    accesorios: '#e3f2eb',
    papeleria: '#eee8fa',
    otros: '#f2e9e4',
  }
  return colors[normalizeCategory(category)] ?? '#eceef2'
}

export default function RecommendationsPanel({ accessToken, categories, onOpenStore }: Props) {
  const [enabled, setEnabled] = useState(false)
  const [selected, setSelected] = useState<string[]>([])
  const [items, setItems] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [drawer, setDrawer] = useState(false)
  const [showAll, setShowAll] = useState(false)
  const row = useRef<HTMLDivElement>(null)
  const drawerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const preferences = await getPreferences(accessToken)
        if (!active) return
        setEnabled(preferences.enabled)
        setSelected(preferences.categories)
        setReady(true)
        if (preferences.enabled) {
          const result = await getRecommendations(accessToken)
          if (active) setItems(result.items)
        }
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'No se pudieron cargar las recomendaciones.')
      } finally {
        if (active) setLoading(false)
      }
    }
    void load()
    return () => { active = false }
  }, [accessToken])

  useEffect(() => {
    if (!drawer) return
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const panel = drawerRef.current
    panel?.querySelector<HTMLElement>('button')?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawer(false)
      if (event.key !== 'Tab' || !panel) return
      const controls = panel.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled)')
      const first = controls[0]
      const last = controls[controls.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      previous?.focus()
    }
  }, [drawer])

  async function save() {
    setBusy(true)
    setError('')
    try {
      const saved = await savePreferences(accessToken, selected)
      setSelected(saved.categories)
      setEnabled(true)
      const result = await getRecommendations(accessToken)
      setItems(result.items)
      setDrawer(false)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudieron guardar las preferencias.')
    } finally {
      setBusy(false)
    }
  }

  async function disable() {
    setBusy(true)
    setError('')
    try {
      await deletePreferences(accessToken)
      setEnabled(false)
      setSelected([])
      setItems([])
      setDrawer(false)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudieron borrar las preferencias.')
    } finally {
      setBusy(false)
    }
  }

  async function refresh() {
    setBusy(true)
    setError('')
    try {
      const result = await getRecommendations(accessToken)
      setItems(result.items)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudieron cargar las recomendaciones.')
    } finally {
      setBusy(false)
    }
  }

  const choices = [...categories]
  for (const category of selected) {
    if (!choices.some((value) => normalizeCategory(value) === normalizeCategory(category))) choices.push(category)
  }

  return (
    <section className="recommendations" aria-labelledby="recommendations-title">
      <header className="recommendations__header">
        <div className="recommendations__heading">
          <h2 id="recommendations-title">Recomendados para ti</h2>
          <p>Según tus intereses y algo de variedad</p>
        </div>
        <div className="recommendations__toolbar">
          <button type="button" className="recommendations__button recommendations__customize" onClick={() => setDrawer(true)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><circle cx="16" cy="7" r="2" /><circle cx="8" cy="17" r="2" /></svg>
            Personalizar
          </button>
          <button type="button" className="recommendations__see-all" onClick={() => setShowAll((value) => !value)}>
            {showAll ? 'Ver carrusel' : 'Ver todos'}
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </button>
          {!showAll && (
            <div className="recommendations__arrows">
              <button type="button" aria-label="Productos anteriores" onClick={() => row.current?.scrollBy({ left: -440, behavior: 'smooth' })}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg>
              </button>
              <button type="button" aria-label="Productos siguientes" onClick={() => row.current?.scrollBy({ left: 440, behavior: 'smooth' })}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>
              </button>
            </div>
          )}
        </div>
      </header>

      {drawer && (
        <div className="recommendations__backdrop" onClick={(event) => { if (event.target === event.currentTarget) setDrawer(false) }}>
          <div ref={drawerRef} className="recommendations__drawer" role="dialog" aria-modal="true" aria-labelledby="recommendations-drawer-title">
            <button type="button" className="recommendations__close" onClick={() => setDrawer(false)} aria-label="Cerrar personalización">×</button>
            <h3 id="recommendations-drawer-title">Personalizar recomendaciones</h3>
            <p>Elige hasta 10 categorías para ajustar los productos que ves.</p>
            {loading ? <p role="status">Cargando preferencias…</p> : ready && (
              <>
                <fieldset disabled={busy} className="recommendations__categories">
                  <legend>Categorías de interés ({selected.length}/10)</legend>
                  {choices.map((category) => {
                    const checked = selected.some((value) => normalizeCategory(value) === normalizeCategory(category))
                    return (
                      <label key={category} className={checked ? 'is-selected' : ''}>
                        <input type="checkbox" checked={checked} disabled={!checked && selected.length >= 10}
                          onChange={() => setSelected((current) => checked
                            ? current.filter((value) => normalizeCategory(value) !== normalizeCategory(category))
                            : [...current, category])} />
                        {category}
                      </label>
                    )
                  })}
                </fieldset>
                <div className="recommendations__drawer-actions">
                  <button type="button" className="recommendations__save" disabled={busy} onClick={() => void save()}>{busy ? 'Guardando…' : enabled ? 'Guardar cambios' : 'Guardar y activar'}</button>
                  {enabled && <button type="button" className="recommendations__remove" disabled={busy} onClick={() => void disable()}>Desactivar recomendaciones</button>}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {error && <p className="recommendations__error" role="alert">{error}</p>}
      {loading ? (
        <div className="recommendations__carousel" aria-label="Cargando recomendaciones">
          {Array.from({ length: 5 }, (_, index) => <div key={index} className="recommendations__skeleton" />)}
        </div>
      ) : items.length ? (
        <div ref={row} className={showAll ? 'recommendations__grid' : 'recommendations__carousel'} aria-label="Productos recomendados">
          {items.map((item) => {
            const hasImage = item.imageUrl && !item.imageUrl.includes('producto_default.webp')
            return (
              <article className="recommendations__card" key={item.id}>
                <div className="recommendations__image" style={{ backgroundColor: fallbackColor(item.category) }}>
                  {hasImage
                    ? <img src={item.imageUrl} alt="" loading="lazy" />
                    : <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="#667085" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="5" width="16" height="14" rx="3" /><circle cx="9" cy="10" r="1.5" /><path d="m4 16 5-4 4 3 3-2 4 3" /></svg>}
                  <span className="recommendations__favorite" aria-hidden="true">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>
                  </span>
                </div>
                <div className="recommendations__card-body">
                  <span className="recommendations__category">{item.category}</span>
                  <h3>{item.name}</h3>
                  <strong className="recommendations__price">{formatPrice(item.price)}</strong>
                  {item.profileId && <button type="button" className="recommendations__seller" onClick={() => onOpenStore(item.profileId!)}>Ver tienda</button>}
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="recommendations__empty">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="5" width="16" height="14" rx="3" /><path d="M8 10h.01M4 16l5-4 4 3 3-2 4 3" /></svg>
          <div>
            <strong>{enabled ? 'Aún no hay productos recomendados' : 'Personaliza tus recomendaciones'}</strong>
            <p>{enabled ? 'Intenta actualizar o vuelve más tarde.' : 'Elige tus categorías de interés para empezar.'}</p>
          </div>
          {!enabled && <button type="button" onClick={() => setDrawer(true)}>Elegir categorías</button>}
          {enabled && <button type="button" disabled={busy} onClick={() => void refresh()}>{busy ? 'Actualizando…' : 'Actualizar'}</button>}
        </div>
      )}
    </section>
  )
}
