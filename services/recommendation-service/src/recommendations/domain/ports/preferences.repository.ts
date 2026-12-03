import type { Preferences } from '../entities/preferences.entity.js';

export interface PreferencesRepository {
  find(userId: string): Promise<Preferences | null>;
  save(preferences: Preferences): Promise<void>;
  delete(userId: string): Promise<void>;
}

export const PREFERENCES_REPOSITORY = Symbol('PREFERENCES_REPOSITORY');
