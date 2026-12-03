import { Schema } from 'mongoose';
import type { Preferences } from '../../domain/entities/preferences.entity.js';

export const PreferencesSchema = new Schema<Preferences>({
  userId: { type: String, required: true, unique: true },
  categories: { type: [String], required: true },
  consentedAt: { type: Date, required: true },
}, { collection: 'recommendation_preferences', versionKey: false });
