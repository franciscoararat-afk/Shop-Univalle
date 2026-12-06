import { Injectable, Logger, type OnApplicationBootstrap } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import type { Preferences } from '../../domain/entities/preferences.entity.js';

@Injectable()
export class PreferencesInitializer implements OnApplicationBootstrap {
  private readonly logger = new Logger(PreferencesInitializer.name);

  constructor(
    @InjectModel('RecommendationPreferences')
    private readonly model: Pick<Model<Preferences>, 'init'>,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    if ((process.env.NODE_ENV ?? 'development') !== 'development') return;
    await this.model.init();
    this.logger.log('Colección de preferencias de recomendaciones disponible.');
  }
}
