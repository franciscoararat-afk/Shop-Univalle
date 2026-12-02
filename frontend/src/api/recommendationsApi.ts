import type { Product } from '../types/product'

export interface RecommendationPreferences {
  enabled: boolean
  categories: string[]
  consentedAt: string | null
}

async function request<T>(token: string, path: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch(`/api/recommendations${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (!response.ok) {
    const result: unknown = await response.json().catch(() => null)
    const message = result && typeof result === 'object' && 'message' in result
      ? result.message : undefined
    throw new Error(
      Array.isArray(message)
        ? message.join(' ')
        : typeof message === 'string'
          ? message
          : 'No se pudo completar la solicitud de recomendaciones.',
    )
  }
  return response.json() as Promise<T>
}

export const getPreferences = (token: string) =>
  request<RecommendationPreferences>(token, '/preferences')
export const savePreferences = (token: string, categories: string[]) =>
  request<RecommendationPreferences>(token, '/preferences', 'PUT', { consent: true, categories })
export const deletePreferences = (token: string) =>
  request<RecommendationPreferences>(token, '/preferences', 'DELETE')
export const getRecommendations = (token: string) =>
  request<{ personalized: boolean; items: Product[] }>(token, '')
