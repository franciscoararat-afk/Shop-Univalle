import { useEffect, useState, type FormEvent } from 'react'
import { deleteProductImage, uploadProductImage } from '../../api/uploadsApi'
import { DEFAULT_PRODUCT_IMAGE, type Product } from '../../types/product'
import {
  FIXED_CATEGORIES,
  buildProductDescription,
  getCategoryConfig,
  parseProductMetadata,
} from '../../utils/productAttributes'
import './CatalogPage.css'

interface MyProductsPageProps {
  accessToken: string
  userName?: string
  role?: string
  bagCount?: number
  onBack?: () => void
  onOpenProfile?: () => void
  onOpenHistory?: () => void
  onOpenCreateProduct?: () => void
  onOpenCart?: () => void
  onOpenModeration?: () => void
  onLogout?: () => void
  onChanged?: () => void
}

async function manageProductRequest(
  path: string,
  accessToken: string,
  method: 'PATCH' | 'DELETE',
  body?: unknown,
) {
  const response = await fetch(path, {
    method,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })
  if (response.ok) return
  let message = 'No se pudo completar la operación.'
  try {
    const result = (await response.json()) as { message?: string | string[] }
    if (Array.isArray(result.message)) message = result.message.join(' ')
    else if (result.message) message = result.message
  } catch {
    // Keep default message when response body is empty.
  }
  throw new Error(message)
}

function isUploadedProductImage(imageUrl: string): boolean {
  try {
    const parsed = new URL(imageUrl, window.location.origin)
    return parsed.pathname.startsWith('/uploads/products/')
  } catch {
    return false
  }
}

function ProductManagementCard({
  product,
  accessToken,
  onChanged,
  onFeedback,
}: {
  product: Product
  accessToken: string
  onChanged: () => void
  onFeedback: (message: string, isError?: boolean) => void
}) {
  const initialConfig = getCategoryConfig(product.category)
  const initialParsed = parseProductMetadata(
    product.description,
    product.category,
  )
  const [name, setName] = useState(product.name)
  const [description, setDescription] = useState(initialParsed.cleanDescription)
  const [selectedOptions, setSelectedOptions] = useState<string[]>(
    initialParsed.sizes,
  )
  const [attrPrimary, setAttrPrimary] = useState(
    initialParsed.specs[0]?.value ?? '',
  )
  const [attrSecondary, setAttrSecondary] = useState(
    initialParsed.specs[1]?.value ?? '',
  )
  const [imageUrl, setImageUrl] = useState(
    product.imageUrl || DEFAULT_PRODUCT_IMAGE,
  )
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [categoryId, setCategoryId] = useState(initialConfig.id)
  const [price, setPrice] = useState(String(product.price))
  const [stock, setStock] = useState(String(product.stock))
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const cfg = getCategoryConfig(product.category)
    const parsed = parseProductMetadata(product.description, product.category)
    setName(product.name)
    setDescription(parsed.cleanDescription)
    setSelectedOptions(parsed.sizes)
    setAttrPrimary(parsed.specs[0]?.value ?? '')
    setAttrSecondary(parsed.specs[1]?.value ?? '')
    setImageUrl(product.imageUrl || DEFAULT_PRODUCT_IMAGE)
    setImageFile(null)
    setCategoryId(cfg.id)
    setPrice(String(product.price))
    setStock(String(product.stock))
  }, [product])

  const currentConfig = getCategoryConfig(categoryId)

  const toggleOption = (opt: string) => {
    setSelectedOptions((prev) =>
      prev.includes(opt) ? prev.filter((item) => item !== opt) : [...prev, opt],
    )
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    onFeedback('')
    try {
      const savedImageUrl = imageFile
        ? await uploadProductImage(accessToken, imageFile)
        : imageUrl.trim() || DEFAULT_PRODUCT_IMAGE

      const attributes: Record<string, string> = {}
      if (attrPrimary.trim()) {
        attributes[currentConfig.primaryField.key] = attrPrimary.trim()
      }
      if (attrSecondary.trim()) {
        attributes[currentConfig.secondaryField.key] = attrSecondary.trim()
      }

      const validSelected = selectedOptions.filter((opt) =>
        currentConfig.options.includes(opt),
      )

      const fullDescription = buildProductDescription(description, {
        categoryName: currentConfig.name,
        selectedOptions: validSelected,
        attributes,
      })

      await manageProductRequest(
        `/api/products/${encodeURIComponent(product.id)}`,
        accessToken,
        'PATCH',
        {
          name: name.trim(),
          description: fullDescription,
          imageUrl: savedImageUrl,
          categoryId: currentConfig.id,
          price: Number(price),
          stock: Number(stock),
        },
      )
      onChanged()
      onFeedback(`Cambios guardados en "${name.trim()}".`)
      if (
        product.imageUrl &&
        isUploadedProductImage(product.imageUrl) &&
        product.imageUrl !== savedImageUrl
      ) {
        const deleted = await deleteProductImage(
          accessToken,
          product.id,
          product.imageUrl,
        )
        if (!deleted) {
          onFeedback(
            'El producto se guardó; la imagen anterior se conserva porque aún está en uso.',
          )
        }
      }
    } catch (error) {
      onFeedback(
        error instanceof Error
          ? error.message
          : 'No se pudo actualizar el producto.',
        true,
      )
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    if (
      !window.confirm(`¿Eliminar el producto "${product.name}" del catálogo?`)
    )
      return
    setSaving(true)
    onFeedback('')
    try {
      if (product.imageUrl && isUploadedProductImage(product.imageUrl)) {
        await manageProductRequest(
          `/api/products/${encodeURIComponent(product.id)}`,
          accessToken,
          'PATCH',
          { imageUrl: DEFAULT_PRODUCT_IMAGE },
        )
        onChanged()
        await deleteProductImage(accessToken, product.id, product.imageUrl)
      }
      await manageProductRequest(
        `/api/products/${encodeURIComponent(product.id)}`,
        accessToken,
        'DELETE',
      )
      onChanged()
      onFeedback(`Producto "${product.name}" eliminado del catálogo.`)
    } catch (error) {
      onFeedback(
        error instanceof Error
          ? error.message
          : 'No se pudo eliminar el producto.',
        true,
      )
    } finally {
      setSaving(false)
    }
  }

  async function restore() {
    setSaving(true)
    onFeedback('')
    try {
      await manageProductRequest(
        `/api/products/${encodeURIComponent(product.id)}/restore`,
        accessToken,
        'PATCH',
      )
      onChanged()
      onFeedback(`Producto "${product.name}" reactivado en el catálogo.`)
    } catch (error) {
      onFeedback(
        error instanceof Error
          ? error.message
          : 'No se pudo reactivar el producto.',
        true,
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      className="uv-crud-product-card"
      onSubmit={(event) => void save(event)}
    >
      <div className="uv-crud-product-top">
        <img
          src={imageUrl}
          alt={product.name}
          className="uv-crud-product-thumb"
          onError={(event) => {
            if (
              event.currentTarget.src !==
              new URL(DEFAULT_PRODUCT_IMAGE, window.location.href).href
            ) {
              event.currentTarget.src = DEFAULT_PRODUCT_IMAGE
            }
          }}
        />
        <div className="uv-crud-product-main-fields">
          <div className="uv-crud-grid-2">
            <label className="uv-crud-field">
              <span>Nombre del producto</span>
              <input
                required
                maxLength={120}
                disabled={!product.active || saving}
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </label>
            <label className="uv-crud-field">
              <span>Categoría</span>
              <select
                required
                disabled={!product.active || saving}
                value={categoryId}
                onChange={(event) => {
                  setCategoryId(event.target.value)
                  setSelectedOptions([])
                }}
              >
                {FIXED_CATEGORIES.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="uv-crud-field">
            <span>Descripción principal</span>
            <input
              maxLength={800}
              disabled={!product.active || saving}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </label>

          {/* Dynamic Category Characteristics Chips */}
          <div className="uv-crud-field">
            <span>{currentConfig.optionLabel}</span>
            <div className="uv-size-chips-row">
              {currentConfig.options.map((opt) => {
                const active = selectedOptions.includes(opt)
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={!product.active || saving}
                    className={`uv-size-chip ${active ? 'active' : ''}`}
                    onClick={() => toggleOption(opt)}
                  >
                    {opt}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="uv-crud-grid-2">
            <label className="uv-crud-field">
              <span>{currentConfig.primaryField.label}</span>
              <input
                maxLength={120}
                disabled={!product.active || saving}
                value={attrPrimary}
                placeholder={currentConfig.primaryField.placeholder}
                onChange={(e) => setAttrPrimary(e.target.value)}
              />
            </label>
            <label className="uv-crud-field">
              <span>{currentConfig.secondaryField.label}</span>
              <input
                maxLength={120}
                disabled={!product.active || saving}
                value={attrSecondary}
                placeholder={currentConfig.secondaryField.placeholder}
                onChange={(e) => setAttrSecondary(e.target.value)}
              />
            </label>
          </div>

          <div className="uv-crud-grid-4">
            <label className="uv-crud-field">
              <span>Precio (COP)</span>
              <input
                required
                type="number"
                min="1"
                step="1"
                disabled={!product.active || saving}
                value={price}
                onChange={(event) => setPrice(event.target.value)}
              />
            </label>
            <label className="uv-crud-field">
              <span>Existencias</span>
              <input
                required
                type="number"
                min="0"
                step="1"
                disabled={!product.active || saving}
                value={stock}
                onChange={(event) => setStock(event.target.value)}
              />
            </label>
            <label className="uv-crud-field">
              <span>URL de imagen</span>
              <input
                disabled={!product.active || saving || Boolean(imageFile)}
                value={imageUrl}
                onChange={(event) => setImageUrl(event.target.value)}
              />
            </label>
            <label className="uv-crud-field">
              <span>Reemplazar archivo</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                disabled={!product.active || saving}
                onChange={(event) =>
                  setImageFile(event.target.files?.[0] ?? null)
                }
              />
            </label>
          </div>
        </div>
      </div>

      <div className="uv-crud-product-footer">
        <span
          className={`uv-status-badge ${product.active ? 'active' : 'inactive'}`}
        >
          {product.active ? 'Publicado' : 'Eliminado'}
        </span>

        <div className="uv-crud-row-actions">
          {product.active ? (
            <>
              <button
                className="uv-crud-btn secondary"
                type="button"
                disabled={
                  saving || (imageUrl === DEFAULT_PRODUCT_IMAGE && !imageFile)
                }
                onClick={() => {
                  setImageUrl(DEFAULT_PRODUCT_IMAGE)
                  setImageFile(null)
                }}
              >
                Imagen por defecto
              </button>
              <button
                className="uv-crud-btn primary"
                type="submit"
                disabled={saving}
              >
                {saving ? 'Guardando…' : 'Guardar cambios'}
              </button>
              <button
                className="uv-crud-btn danger"
                type="button"
                disabled={saving}
                onClick={() => void remove()}
              >
                Eliminar
              </button>
            </>
          ) : (
            <button
              className="uv-crud-btn secondary"
              type="button"
              disabled={saving}
              onClick={() => void restore()}
            >
              Reactivar producto
            </button>
          )}
        </div>
      </div>
    </form>
  )
}

type StatusFilter = 'all' | 'active' | 'inactive'

function MyProductsPage({
  accessToken,
  userName = 'Usuario',
  role = 'ESTUDIANTE',
  bagCount = 0,
  onBack,
  onOpenProfile,
  onOpenHistory,
  onOpenCreateProduct,
  onOpenCart,
  onOpenModeration,
  onLogout,
  onChanged,
}: MyProductsPageProps) {
  const [managedProducts, setManagedProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [feedback, setFeedback] = useState<{
    text: string
    isError: boolean
  } | null>(null)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')

  const isAdmin = role === 'ADMINISTRATIVO' || role === 'ADMINISTRADOR'
  const roleLabel = isAdmin
    ? 'Administrador'
    : role === 'DOCENTE'
      ? 'Docente'
      : 'Estudiante'

  async function refreshManagedProducts() {
    try {
      const response = await fetch('/api/products/manage', {
        headers: { Authorization: `Bearer ${accessToken}` },
      })
      if (!response.ok) {
        const result = (await response.json()) as { message?: string }
        throw new Error(
          result.message || 'No se pudieron consultar tus productos.',
        )
      }
      const result = (await response.json()) as unknown
      if (!Array.isArray(result))
        throw new Error('La respuesta de productos no es válida.')
      setManagedProducts(result as Product[])
      setLoadError('')
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : 'No se pudieron consultar tus productos.'
      setLoadError(msg)
    }
  }

  useEffect(() => {
    let active = true
    setLoading(true)
    fetch('/api/products/manage', {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
      .then(async (response) => {
        const data = (await response.json()) as unknown
        if (!response.ok)
          throw new Error('No se pudieron consultar tus productos.')
        if (!Array.isArray(data))
          throw new Error('La respuesta de productos no es válida.')
        if (active) {
          setManagedProducts(data as Product[])
          setLoadError('')
        }
      })
      .catch((error: unknown) => {
        if (!active) return
        setLoadError(
          error instanceof Error
            ? error.message
            : 'No se pudo cargar tu inventario.',
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [accessToken])

  const activeCount = managedProducts.filter((p) => p.active !== false).length
  const inactiveCount = managedProducts.length - activeCount
  const totalUnitsInStock = managedProducts
    .filter((p) => p.active !== false)
    .reduce((sum, p) => sum + (p.stock || 0), 0)

  const filteredProducts = managedProducts.filter((product) => {
    if (statusFilter === 'active') return product.active !== false
    if (statusFilter === 'inactive') return product.active === false
    return true
  })

  return (
    <div className="uv-catalog-page">
      {/* Unified Top Header */}
      <header className="uv-catalog-header">
        <button type="button" className="uv-header-brand" onClick={onBack}>
          <img
            src="/assets/univalle-logo.png"
            alt="Logo Universidad del Valle"
            className="uv-header-logo-img"
          />
          <span className="uv-header-title">TIENDA UNIVALLE</span>
        </button>

        <div className="uv-header-center">
          <button type="button" className="uv-header-tab" onClick={onBack}>
            CATÁLOGO
          </button>
          {onOpenProfile && (
            <button
              type="button"
              className="uv-header-tab"
              onClick={onOpenProfile}
            >
              MI PERFIL
            </button>
          )}
          {onOpenHistory && (
            <button
              type="button"
              className="uv-header-tab"
              onClick={onOpenHistory}
            >
              HISTORIAL
            </button>
          )}
          <button type="button" className="uv-header-tab active">
            MIS PRODUCTOS
          </button>
          {onOpenCreateProduct && (
            <button
              type="button"
              className="uv-header-tab"
              onClick={onOpenCreateProduct}
            >
              CREAR PRODUCTO
            </button>
          )}
          {isAdmin && onOpenModeration && (
            <button
              type="button"
              className="uv-header-tab"
              onClick={onOpenModeration}
            >
              MODERACIÓN
            </button>
          )}
        </div>

        <div className="uv-header-right">
          <span className={`uv-role-pill ${isAdmin ? 'admin' : ''}`}>
            {roleLabel} · {userName}
          </span>

          {onOpenProfile && (
            <button
              type="button"
              className="uv-header-icon-btn"
              onClick={onOpenProfile}
              aria-label="Mi perfil"
              title="Mi perfil y direcciones"
            >
              <svg
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            </button>
          )}

          {onOpenCart && (
            <button
              type="button"
              className="uv-header-bag-btn"
              onClick={onOpenCart}
              aria-label={`Ver carrito con ${bagCount} artículos`}
              title="Abrir carrito de compras"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 0 1-8 0" />
              </svg>
              {bagCount > 0 ? (
                <span className="uv-header-bag-count">{bagCount}</span>
              ) : (
                <span className="uv-header-bag-dot" />
              )}
            </button>
          )}

          {onLogout && (
            <button type="button" className="uv-header-link" onClick={onLogout}>
              CERRAR SESIÓN
            </button>
          )}
        </div>
      </header>

      <main className="uv-catalog-main">
        {/* Hero Header */}
        <div className="uv-subpage-hero">
          <div>
            <p className="uv-subpage-eyebrow">
              INVENTARIO DE MI TIENDA · {roleLabel.toUpperCase()}
            </p>
            <h1 className="uv-subpage-title">Mis Productos</h1>
            <p className="uv-subpage-desc">
              Administra tus publicaciones activas, actualiza precios,
              características por categoría, imágenes y existencias disponibles.
            </p>
          </div>
          {onOpenCreateProduct && (
            <button
              type="button"
              className="uv-admin-btn"
              onClick={onOpenCreateProduct}
            >
              + Crear Nuevo Producto
            </button>
          )}
        </div>

        {/* Summary KPI Strip */}
        <div className="uv-mod-stats-grid">
          <div className="uv-mod-stat-card">
            <span className="uv-mod-stat-label">TOTAL PRODUCTOS</span>
            <strong className="uv-mod-stat-value">
              {managedProducts.length}
            </strong>
            <span className="uv-mod-stat-sub">Registrados en tu tienda</span>
          </div>
          <div className="uv-mod-stat-card">
            <span className="uv-mod-stat-label">PUBLICADOS ACTIVOS</span>
            <strong className="uv-mod-stat-value">{activeCount}</strong>
            <span className="uv-mod-stat-sub">
              {inactiveCount} eliminados / inactivos
            </span>
          </div>
          <div className="uv-mod-stat-card">
            <span className="uv-mod-stat-label">UNIDADES EN INVENTARIO</span>
            <strong className="uv-mod-stat-value">{totalUnitsInStock}</strong>
            <span className="uv-mod-stat-sub">Disponibles para venta</span>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="uv-mod-controls-bar">
          <div className="uv-mod-tabs">
            <button
              type="button"
              className={`uv-mod-tab ${statusFilter === 'all' ? 'active' : ''}`}
              onClick={() => setStatusFilter('all')}
            >
              Todos ({managedProducts.length})
            </button>
            <button
              type="button"
              className={`uv-mod-tab ${statusFilter === 'active' ? 'active' : ''}`}
              onClick={() => setStatusFilter('active')}
            >
              Publicados ({activeCount})
            </button>
            <button
              type="button"
              className={`uv-mod-tab ${statusFilter === 'inactive' ? 'active' : ''}`}
              onClick={() => setStatusFilter('inactive')}
            >
              Eliminados ({inactiveCount})
            </button>
          </div>
        </div>

        {feedback && feedback.text && (
          <div
            className={`uv-crud-feedback ${feedback.isError ? 'error' : ''}`}
            role={feedback.isError ? 'alert' : 'status'}
          >
            <span>{feedback.text}</span>
            <button
              type="button"
              className="uv-crud-feedback-close"
              onClick={() => setFeedback(null)}
            >
              ✕
            </button>
          </div>
        )}

        <section className="uv-crud-section">
          {loading ? (
            <div className="uv-empty-catalog">
              <strong>Cargando tus productos...</strong>
            </div>
          ) : loadError ? (
            <p className="uv-crud-empty" role="alert">
              {loadError}
            </p>
          ) : filteredProducts.length === 0 ? (
            <div className="uv-empty-catalog">
              <strong>
                {managedProducts.length === 0
                  ? 'Aún no has publicado productos en tu tienda'
                  : 'No hay productos en este estado'}
              </strong>
              <p>
                {managedProducts.length === 0
                  ? 'Dirígete a "Crear Producto" para publicar tu primer artículo en el catálogo.'
                  : 'Prueba cambiando el filtro superior para ver tus demás productos.'}
              </p>
            </div>
          ) : (
            <div className="uv-crud-list">
              {filteredProducts.map((product) => (
                <ProductManagementCard
                  key={product.id}
                  product={product}
                  accessToken={accessToken}
                  onChanged={() => {
                    onChanged?.()
                    void refreshManagedProducts()
                  }}
                  onFeedback={(text, isError = false) =>
                    setFeedback(text ? { text, isError } : null)
                  }
                />
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}

export default MyProductsPage
