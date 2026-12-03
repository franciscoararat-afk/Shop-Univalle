import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import type { Preferences } from '../../domain/entities/preferences.entity.js';
import type { PreferencesRepository } from '../../domain/ports/preferences.repository.js';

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
