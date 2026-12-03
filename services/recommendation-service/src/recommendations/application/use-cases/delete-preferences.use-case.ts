import type { PreferencesRepository } from '../../domain/ports/preferences.repository.js';

export class DeletePreferencesUseCase {
  constructor(private readonly preferences: PreferencesRepository) {}

  async execute(userId: string) {
    await this.preferences.delete(userId);
    return { enabled: false, categories: [], consentedAt: null };
  }
}
