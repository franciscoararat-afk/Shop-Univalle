import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Schema, type Model } from 'mongoose';
import type { Preferences, PreferencesRepository } from '../domain/recommendations.js';

export const PreferencesSchema = new Schema<Preferences>({
  userId: { type: String, required: true, unique: true },
  categories: { type: [String], required: true },
  consentedAt: { type: Date, required: true },
}, { collection: 'recommendation_preferences', versionKey: false });

@Injectable()
export class MongoPreferencesRepository implements PreferencesRepository {
  constructor(@InjectModel('RecommendationPreferences') private readonly model: Model<Preferences>) {}

  async find(userId: string): Promise<Preferences | null> {
    return this.model.findOne({ userId }).lean().exec();
  }

  async save(preferences: Preferences): Promise<void> {
    await this.model.updateOne({ userId: preferences.userId }, { $set: preferences }, { upsert: true }).exec();
  }

  async delete(userId: string): Promise<void> {
    await this.model.deleteOne({ userId }).exec();
  }
}
