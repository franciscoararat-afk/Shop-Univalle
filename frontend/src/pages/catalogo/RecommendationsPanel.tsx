import { useEffect, useState } from 'react'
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

export default function RecommendationsPanel({ accessToken, categories, onOpenStore }: Props) {
  const [enabled, setEnabled] = useState(false)
  const [selected, setSelected] = useState<string[]>([])
  const [items, setItems] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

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

  async function save() {
    setBusy(true)
    setError('')
    try {
      const saved = await savePreferences(accessToken, selected)
      setSelected(saved.categories)
      setEnabled(true)
      setItems([])
      try {
        const result = await getRecommendations(accessToken)
        setItems(result.items)
      } catch (cause) {
        setError(cause instanceof Error
          ? `Tus preferencias se guardaron, pero no se pudieron cargar las recomendaciones: ${cause.message}`
          : 'Tus preferencias se guardaron, pero no se pudieron cargar las recomendaciones.')
      }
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
      <h2 id="recommendations-title">Recomendaciones para ti</h2>
      <p>Elige tus categorías. Solo guardamos tu selección al activar; puedes borrarla cuando quieras. No registramos clics ni compras.</p>
      {loading && <p role="status">Cargando preferencias…</p>}
      {ready && !loading && (
        <>
          <fieldset disabled={busy}>
            <legend>Categorías de interés (máximo 10; ninguna muestra productos generales)</legend>
            {choices.map((category) => {
              const checked = selected.some((value) => normalizeCategory(value) === normalizeCategory(category))
              return (
                <label key={category}>
                  <input type="checkbox" checked={checked} disabled={!checked && selected.length >= 10}
                    onChange={() => setSelected((current) => checked
                      ? current.filter((value) => normalizeCategory(value) !== normalizeCategory(category))
                      : [...current, category])} />
                  {category}
                </label>
              )
            })}
          </fieldset>
          <div className="recommendations__actions">
            <button type="button" disabled={busy} onClick={() => void save()}>{enabled ? 'Guardar selección' : 'Aceptar y activar'}</button>
            {enabled && <button type="button" disabled={busy} onClick={() => void disable()}>Desactivar y borrar preferencias</button>}
          </div>
          {enabled && (
            <div className="recommendations__results">
              <h3>Productos recomendados</h3>
              {!items.length ? <p>{selected.length ? 'No hay productos disponibles en las categorías elegidas.' : 'No hay productos disponibles en el catálogo.'}</p> : items.map((item) => (
                <article key={item.id}>
                  {item.imageUrl && <img src={item.imageUrl} alt="" loading="lazy" />}
                  <strong>{item.name}</strong> · {item.category} · {new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(item.price)}
                  {item.profileId && <button type="button" onClick={() => onOpenStore(item.profileId!)}>Ver tienda</button>}
                </article>
              ))}
              <button type="button" disabled={busy} onClick={() => void refresh()}>
                {busy ? 'Actualizando…' : 'Actualizar recomendaciones'}
              </button>
            </div>
          )}
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  )
}
