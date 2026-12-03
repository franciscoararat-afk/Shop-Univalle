import { normalizeCategories } from '../../domain/entities/preferences.entity.js';
import type { PreferencesRepository } from '../../domain/ports/preferences.repository.js';

export class SavePreferencesUseCase {
  constructor(private readonly preferences: PreferencesRepository) {}

  async execute(userId: string, categories: unknown) {
    const preferences = {
      userId,
      categories: normalizeCategories(categories),
      consentedAt: new Date(),
    };
    await this.preferences.save(preferences);
    return { enabled: true, categories: preferences.categories, consentedAt: preferences.consentedAt };
  }
}
