import type { PreferencesRepository } from '../../domain/ports/preferences.repository.js';

export class GetPreferencesUseCase {
  constructor(private readonly preferences: PreferencesRepository) {}

  async execute(userId: string) {
    const preferences = await this.preferences.find(userId);
    return {
      enabled: preferences !== null,
      categories: preferences?.categories ?? [],
      consentedAt: preferences?.consentedAt ?? null,
    };
  }
}
