import type { Feature } from '../data/places'
/** Type-only boundary. Implementations and permissions belong to future integrations. */
export interface PreviewSource<T> {
  feature: Feature
  list(signal: AbortSignal): Promise<readonly T[]>
}
export interface PublicListing {
  id: string
  title: string
  locality: string
  source: 'demo' | 'organizer' | 'verified'
  confirmedAt?: string
}
export interface PublicPoint extends PublicListing {
  coordinates: [longitude: number, latitude: number]
}
